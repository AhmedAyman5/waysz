/**
 * The six landmarks of "The City of Ways" (act `city`, docs/home-creative-treatment.md §3 row 1.3) and everything that
 * glows: built in code from primitives, merged so the whole city stays a dozen draw calls.
 *   solids  ONE merged mesh (stone, glass, light, metal, the hotel's facade, the code tower, the dome, the runway) —
 *           kind + district per vertex (aM), spinning parts (the revolving door) turn in the vertex shader
 *   scales  the legal district's scales of light: a beam and two pans (three small meshes: the act tilts them)
 *   lights  ONE instanced set of billboards: runway, approach flashers, the aircraft, beacons, floods, motes
 *   beams   ONE instanced set of light cones: the dome's searchlights, the hub's pillar
 *   glyphs  ONE instanced set: code rising through the software tower, letters crossing the translation bridge
 * World layout: city-plan.ts (DISTRICTS, HUB, RUNWAY). Colours are linear (the act reads the tokens).
 */
import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, Euler, Float32BufferAttribute,
  InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Matrix4, PlaneGeometry,
  Quaternion, SphereGeometry, Vector3,
} from 'three';
import { DISTRICTS, HUB, RUNWAY, seeded, type V2 } from './city-plan';

export const KIND = { stone: 0, glass: 1, light: 2, metal: 3, hotel: 4, code: 5, dome: 6, runway: 7 } as const;
const [LEGAL, TRAVEL, EVENTS, SOFTWARE, TRANSLATION, HOTELS] = [0, 1, 2, 3, 4, 5];
type V3 = [number, number, number];

/** local x → (cos a, sin a) on the ground (the same turn the building shader uses) */
function place(x: number, y: number, z: number, a = 0, s: V3 = [1, 1, 1], tiltX = 0, tiltZ = 0) {
  return new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(tiltX, -a, tiltZ, 'YXZ')), new Vector3(...s));
}
/** a rod between two points */
function rodMatrix(a: V3, b: V3, r: number) {
  const va = new Vector3(...a), vb = new Vector3(...b);
  const d = vb.clone().sub(va);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize());
  return new Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, new Vector3(r, d.length(), r));
}

class Solids {
  pos: number[] = []; nor: number[] = []; m: number[] = []; piv: number[] = [];
  add(g: BufferGeometry, at: Matrix4, kind: number, d: number, em = 0, flat = false, spin = 0, pivot: V3 = [0, 0, 0]) {
    const geo = g.index ? g.toNonIndexed() : g.clone();
    g.dispose();
    geo.applyMatrix4(at);
    if (flat) geo.computeVertexNormals();
    const p = geo.attributes.position.array, n = geo.attributes.normal.array;
    for (let i = 0; i < p.length; i++) { this.pos.push(p[i]); this.nor.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) { this.m.push(kind, d, em, spin); this.piv.push(...pivot); }
    geo.dispose();
  }
  box(c: V3, s: V3, kind: number, d: number, em = 0, a = 0) { this.add(new BoxGeometry(1, 1, 1), place(c[0], c[1], c[2], a, s), kind, d, em); }
  rod(a: V3, b: V3, r: number, kind: number, d: number, em = 0, seg = 8) { this.add(new CylinderGeometry(1, 1, 1, seg), rodMatrix(a, b, r), kind, d, em); }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('aM', new Float32BufferAttribute(this.m, 4));
    g.setAttribute('aP', new Float32BufferAttribute(this.piv, 3));
    return g;
  }
}

/** billboards of light */
class Lights {
  a0: number[] = []; a1: number[] = []; a2: number[] = [];
  add(p: V3, size: number, c: Color, mode: number, ph = 0, rate = 0, district = -1, extra = 0, k = 1) {
    this.a0.push(p[0], p[1], p[2], size);
    this.a1.push(c.r * k, c.g * k, c.b * k, mode);
    this.a2.push(ph, rate, district, extra);
  }
}

export interface Palette {
  district: Color[];
  white: Color; warm: Color; accent: Color; red: Color; green: Color; blue: Color;
}

const at = (i: number) => DISTRICTS[i].at as V2;

export function buildLandmarks(pal: Palette, tall: [number, number, number][]) {
  const S = new Solids();
  const L = new Lights();
  const rnd = seeded(7331);

  // ------------------------------------------------ legal: the courthouse ------------------------------------------------
  const [lx, lz] = at(LEGAL);
  [[7.4, 5.4], [7.0, 5.0], [6.6, 4.6]].forEach(([w, d], i) => S.box([lx, 0.11 + i * 0.22, lz], [w, 0.22, d], KIND.stone, LEGAL));
  const top = 0.66, colH = 2.5;
  const columns: V2[] = [];
  for (let i = 0; i < 8; i++) { const x = -2.85 + (i * 5.7) / 7; columns.push([x, 2.0], [x, -2.0]); }
  for (let i = 0; i < 4; i++) { const z = -1.2 + i * 0.8; columns.push([-2.85, z], [2.85, z]); }
  columns.forEach(([x, z]) => {
    S.add(new CylinderGeometry(0.14, 0.17, colH, 12), place(lx + x, top + colH / 2, lz + z), KIND.stone, LEGAL);
    S.box([lx + x, top + 0.06, lz + z], [0.42, 0.12, 0.42], KIND.stone, LEGAL);
    S.box([lx + x, top + colH - 0.06, lz + z], [0.42, 0.12, 0.42], KIND.stone, LEGAL);
  });
  S.box([lx, top + colH / 2, lz], [4.8, colH, 3.0], KIND.stone, LEGAL);
  S.box([lx, top + 0.8, lz + 1.53], [1.0, 1.6, 0.06], KIND.light, LEGAL, 1.1);                  // the open door, lit within
  S.box([lx, top + colH + 0.25, lz], [6.3, 0.5, 4.6], KIND.stone, LEGAL);
  S.box([lx, top + colH + 0.01, lz + 2.31], [6.32, 0.05, 0.05], KIND.light, LEGAL, 0.8);       // a line of light under the frieze
  // the pediment: a triangular prism, its ridge running front to back
  S.add(new CylinderGeometry(1, 1, 1, 3), place(lx, top + colH + 0.5 + 0.333, lz, 0, [3.64, 4.6, 0.667], -Math.PI / 2), KIND.stone, LEGAL, 0, true);
  const pedTop = top + colH + 0.5 + 1.0;
  // the scales of light: a post standing on the roof, the beam and pans are their own meshes (the act tilts them)
  const pivot: V3 = [lx, pedTop + 3.9, lz + 0.4];
  S.rod([lx, pedTop - 0.05, lz + 0.4], [lx, pivot[1] - 0.05, lz + 0.4], 0.05, KIND.light, LEGAL, 2.2);
  S.add(new CylinderGeometry(0.45, 0.6, 0.12, 24), place(lx, pedTop + 0.02, lz + 0.4), KIND.light, LEGAL, 1.2);
  S.add(new SphereGeometry(0.13, 16, 10), place(...pivot), KIND.light, LEGAL, 3.0);
  S.add(new SphereGeometry(0.08, 12, 8), place(pivot[0], pivot[1] + 0.42, pivot[2], 0, [1, 1.8, 1]), KIND.light, LEGAL, 3.0);
  const ARM = 2.7, CHAIN = 1.8;
  const beam = new Solids();
  beam.add(new BoxGeometry(ARM * 2, 0.07, 0.07), new Matrix4(), KIND.light, LEGAL, 2.4);
  beam.add(new SphereGeometry(0.09, 10, 8), place(-ARM, 0, 0), KIND.light, LEGAL, 3.0);
  beam.add(new SphereGeometry(0.09, 10, 8), place(ARM, 0, 0), KIND.light, LEGAL, 3.0);
  const pan = new Solids();
  pan.add(new SphereGeometry(0.75, 28, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), place(0, -CHAIN, 0, 0, [1, 0.42, 1]), KIND.light, LEGAL, 1.5);
  for (let k = 0; k < 3; k++) {
    const an = (k / 3) * Math.PI * 2;
    pan.rod([0, 0, 0], [Math.cos(an) * 0.7, -CHAIN, Math.sin(an) * 0.7], 0.015, KIND.light, LEGAL, 2.0, 5);
  }
  for (let i = 0; i < 6; i++) {                                                                 // floodlights at the steps
    const x = lx - 3.2 + (i * 6.4) / 5;
    L.add([x, 0.12, lz + 2.95], 0.09, pal.warm, 0, 0, 0, LEGAL, 0, 0.8);
  }

  // ---------------------------------------- immigration, study & visa: terminal + runway ----------------------------------------
  const ra = RUNWAY.a, rb = RUNWAY.b;
  const rlen = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]);
  const dir: V2 = [(rb[0] - ra[0]) / rlen, (rb[1] - ra[1]) / rlen];
  const perp: V2 = [-dir[1], dir[0]];
  const ang = Math.atan2(dir[1], dir[0]);
  const run = { x: ra[0] - dir[0] * 0.8, z: ra[1] - dir[1] * 0.8, angle: ang, length: rlen + 1.6 };
  const onRun = (t: number, side: number): V2 => [run.x + dir[0] * t + perp[0] * side, run.z + dir[1] * t + perp[1] * side];
  const mid = onRun(run.length / 2, 0);
  S.box([mid[0], 0.015, mid[1]], [run.length, 0.03, 1.4], KIND.runway, TRAVEL, 0, ang);
  const twy = onRun(run.length / 2, 1.7);
  S.box([twy[0], 0.012, twy[1]], [run.length * 0.8, 0.024, 0.5], KIND.runway, TRAVEL, 0, ang);
  const [tx, tz] = at(TRAVEL);
  const tc: V2 = [tx + perp[0] * 0.6, tz + perp[1] * 0.6];
  S.box([tc[0], 0.6, tc[1]], [9.0, 1.2, 2.0], KIND.glass, TRAVEL, 0, ang);
  S.add(new CylinderGeometry(1, 1, 1, 24, 1, false, 0, Math.PI), place(tc[0], 1.2, tc[1], ang, [0.6, 9.3, 1.18], 0, Math.PI / 2), KIND.metal, TRAVEL);
  [-1, 1].forEach((s) => {                                                       // the departure halls, lit through their glass
    const p: V2 = [tc[0] + perp[0] * 1.02 * s, tc[1] + perp[1] * 1.02 * s];
    S.box([p[0], 0.62, p[1]], [8.6, 0.7, 0.03], KIND.light, 6, 0.32, ang);
  });
  [-2.6, 0, 2.6].forEach((o) => {
    const p: V2 = [tc[0] + dir[0] * o - perp[0] * 1.65, tc[1] + dir[1] * o - perp[1] * 1.65];
    S.box([p[0], 0.45, p[1]], [0.26, 0.26, 1.3], KIND.metal, TRAVEL, 0, ang);
  });
  const tw: V2 = [tx + dir[0] * 5.4 + perp[0] * 1.3, tz + dir[1] * 5.4 + perp[1] * 1.3];
  S.add(new CylinderGeometry(0.22, 0.34, 4.6, 14), place(tw[0], 2.3, tw[1]), KIND.stone, TRAVEL);
  S.add(new CylinderGeometry(0.72, 0.56, 0.72, 14), place(tw[0], 4.96, tw[1]), KIND.light, TRAVEL, 0.9);
  S.add(new CylinderGeometry(0.8, 0.8, 0.1, 14), place(tw[0], 5.37, tw[1]), KIND.metal, TRAVEL);
  S.rod([tw[0], 5.4, tw[1]], [tw[0], 6.3, tw[1]], 0.03, KIND.metal, TRAVEL);
  L.add([tw[0], 6.35, tw[1]], 0.1, pal.red, 6, rnd() * 6, 1.4, -1, 0, 2.2);
  // runway edge lights, thresholds, the running approach flashers
  for (let t = 0.5; t < run.length - 0.3; t += 1.0) for (const s of [-0.74, 0.74]) {
    const p = onRun(t, s);
    L.add([p[0], 0.06, p[1]], 0.06, pal.white, 0, 0, 0, TRAVEL, 0, 0.9);
  }
  for (let i = 0; i < 7; i++) {
    const s = -0.6 + i * 0.2;
    const g = onRun(0.35, s), r = onRun(run.length - 0.35, s);
    L.add([g[0], 0.06, g[1]], 0.06, pal.green, 0, 0, 0, TRAVEL, 0, 1.6);
    L.add([r[0], 0.06, r[1]], 0.06, pal.red, 0, 0, 0, TRAVEL, 0, 1.6);
  }
  for (let k = 1; k <= 9; k++) {
    const p = onRun(-k * 0.9, 0);
    L.add([p[0], 0.08, p[1]], 0.08, pal.white, 2, (9 - k) * 0.06, 0.7, TRAVEL, 0, 1.4);
  }
  for (let t = 1.0; t < run.length * 0.8; t += 1.6) {
    const p = onRun(run.length * 0.1 + t, 1.7 - 0.3);
    L.add([p[0], 0.05, p[1]], 0.05, pal.blue, 0, 0, 0, TRAVEL, 0, 1.2);
  }
  // the aircraft (mode 3, positioned by the shader along the runway): nav, strobes, beacon, landing lights
  L.add([0, 0.0, 0], 0.1, pal.red, 3, -0.04, 0, TRAVEL, -0.36, 2.6);
  L.add([0, 0.0, 0], 0.1, pal.green, 3, -0.04, 0, TRAVEL, 0.36, 2.6);
  L.add([0, 0.0, 0], 0.12, pal.white, 3, -0.04, 1.1, TRAVEL, -0.37, 3.0);
  L.add([0, 0.0, 0], 0.12, pal.white, 3, -0.04, 1.1, TRAVEL, 0.37, 3.0);
  L.add([0, 0.03, 0], 0.09, pal.white, 3, -0.34, 0, TRAVEL, 0, 1.8);
  L.add([0, 0.06, 0], 0.1, pal.red, 3, 0.0, 0.75, TRAVEL, 0, 2.4);
  L.add([0, -0.02, 0], 0.2, pal.warm, 3, 0.3, -1, TRAVEL, 0.07, 3.0);
  L.add([0, -0.02, 0], 0.2, pal.warm, 3, 0.3, -1, TRAVEL, -0.07, 3.0);

  // ------------------------------------------ exhibitions & conferences: the dome ------------------------------------------
  const [ex, ez] = at(EVENTS);
  const dome: V3 = [ex, 0.4, ez];
  S.add(new SphereGeometry(3.0, 54, 18, 0, Math.PI * 2, 0, Math.PI / 2), place(...dome), KIND.dome, EVENTS);
  S.add(new CylinderGeometry(3.12, 3.25, 0.4, 54), place(ex, 0.2, ez), KIND.stone, EVENTS);
  S.add(new CylinderGeometry(3.14, 3.14, 0.05, 54, 1, true), place(ex, 0.43, ez), KIND.light, EVENTS, 1.6);
  S.add(new CylinderGeometry(0.45, 0.55, 0.22, 24), place(ex, 3.45, ez), KIND.light, EVENTS, 2.0);
  S.box([ex, 0.45, ez + 3.15], [1.7, 0.9, 0.9], KIND.light, EVENTS, 0.5);
  S.box([ex, 1.24, ez + 3.35], [2.4, 0.08, 1.3], KIND.metal, EVENTS);
  S.box([ex, 1.19, ez + 3.35], [2.2, 0.02, 1.1], KIND.light, EVENTS, 1.4);
  for (let i = 0; i < 28; i++) {
    const an = (i / 28) * Math.PI * 2;
    L.add([ex + Math.cos(an) * 3.45, 0.1, ez + Math.sin(an) * 3.45], 0.07, pal.district[EVENTS].clone().lerp(pal.white, 0.4), 0, 0, 0, EVENTS, 0, 1.2);
  }
  L.add([ex, 3.62, ez], 0.09, pal.red, 6, 2.0, 1.6, -1, 0, 2.0);

  // ---------------------------------------------- software & technology: the code tower ----------------------------------------------
  const [sx, sz] = at(SOFTWARE);
  const towerH = 13.0, crown = 1.0 + towerH;
  S.box([sx, 0.5, sz], [5.0, 1.0, 5.0], KIND.glass, SOFTWARE);
  S.box([sx, 1.01, sz], [5.04, 0.04, 5.04], KIND.light, SOFTWARE, 1.0);
  S.add(new CylinderGeometry(1.6, 1.6, towerH, 8), place(sx, 1.0 + towerH / 2, sz), KIND.code, SOFTWARE, 0, true);
  for (let k = 0; k < 8; k += 2) {
    const an = (k / 8) * Math.PI * 2;
    S.box([sx + Math.sin(an) * 1.62, 1.0 + towerH / 2, sz + Math.cos(an) * 1.62], [0.07, towerH, 0.07], KIND.light, SOFTWARE, 1.3);
  }
  S.add(new CylinderGeometry(1.64, 1.64, 0.14, 8), place(sx, crown + 0.07, sz), KIND.light, SOFTWARE, 2.2, true);
  S.add(new CylinderGeometry(1.3, 1.6, 0.5, 8), place(sx, crown + 0.39, sz), KIND.metal, SOFTWARE, 0, true);
  S.rod([sx, crown + 0.6, sz], [sx, crown + 3.4, sz], 0.05, KIND.metal, SOFTWARE);
  L.add([sx, crown + 3.5, sz], 0.1, pal.red, 6, 0.7, 1.3, -1, 0, 2.2);
  for (let i = 0; i < 4; i++) {
    const an = (i / 4) * Math.PI * 2 + 0.4;
    L.add([sx + Math.cos(an) * 2.7, 1.1, sz + Math.sin(an) * 2.7], 0.08, pal.district[SOFTWARE], 0, 0, 0, SOFTWARE, 0, 1.4);
  }

  // ------------------------------------- certified translation & interpreting: two towers and their bridge -------------------------------------
  const [qx, qz] = at(TRANSLATION);
  const towers: [number, number][] = [[qx - 3.3, 9.0], [qx + 3.1, 10.4]];
  towers.forEach(([x, h]) => {
    S.box([x, h / 2, qz], [1.9, h, 1.9], KIND.glass, TRANSLATION);
    S.box([x, h - 0.05, qz], [1.95, 0.1, 1.95], KIND.light, TRANSLATION, 1.5);
    S.box([x, h + 0.18, qz], [1.7, 0.36, 1.7], KIND.metal, TRANSLATION);
    [-1, 1].forEach((s) => S.box([x + s * 0.96, h / 2, qz + 0.96], [0.05, h, 0.05], KIND.light, TRANSLATION, 0.8));
  });
  const bx0 = towers[0][0] + 0.95, bx1 = towers[1][0] - 0.95, by = 6.6;
  S.box([(bx0 + bx1) / 2, by, qz], [bx1 - bx0, 0.55, 0.9], KIND.glass, TRANSLATION);
  [by + 0.29, by - 0.29].forEach((y) => S.box([(bx0 + bx1) / 2, y, qz + 0.46], [bx1 - bx0, 0.04, 0.04], KIND.light, TRANSLATION, 1.8));
  L.add([towers[1][0], 10.75, qz], 0.09, pal.red, 6, 3.1, 1.5, -1, 0, 2.0);
  const bridge = { a: [towers[0][0], by + 0.7, qz] as V3, b: [towers[1][0], by + 0.7, qz] as V3 };

  // ---------------------------------------- hotel management & operation: the grand hotel ----------------------------------------
  const [hx, hz] = at(HOTELS);
  const hotelH = 6.6, base = 0.6, floorH = 0.55, floors = Math.floor((hotelH - base) / floorH);
  S.box([hx, hotelH / 2, hz], [5.6, hotelH, 2.2], KIND.hotel, HOTELS);
  [-1, 1].forEach((s) => {
    S.box([hx + s * 3.8, 2.2, hz + 0.3], [2.0, 4.4, 2.0], KIND.hotel, HOTELS);
    S.box([hx + s * 3.8, 4.55, hz + 0.3], [2.1, 0.3, 2.1], KIND.metal, HOTELS);
    S.box([hx + s * 3.8, 4.41, hz + 0.3], [2.12, 0.04, 2.12], KIND.light, HOTELS, 1.1);
  });
  S.box([hx, hotelH + 0.1, hz], [5.7, 0.2, 2.3], KIND.metal, HOTELS);
  S.box([hx, hotelH + 0.01, hz], [5.72, 0.05, 2.32], KIND.light, HOTELS, 1.3);
  // the crown: a setback storey, its own band of light, a lantern on top
  S.box([hx, hotelH + 0.2 + 0.7, hz], [3.0, 1.4, 1.6], KIND.hotel, HOTELS);
  S.box([hx, hotelH + 1.62, hz], [3.1, 0.06, 1.7], KIND.light, HOTELS, 1.6);
  S.box([hx, hotelH + 1.75, hz], [3.1, 0.2, 1.7], KIND.metal, HOTELS);
  S.add(new CylinderGeometry(0.28, 0.42, 0.9, 16), place(hx, hotelH + 2.3, hz), KIND.light, HOTELS, 0.8);
  S.rod([hx, hotelH + 2.75, hz], [hx, hotelH + 3.4, hz], 0.03, KIND.metal, HOTELS);
  const face = hz + 1.1;
  S.box([hx, 1.08, face + 0.7], [2.4, 0.08, 1.4], KIND.metal, HOTELS);
  S.box([hx, 1.03, face + 0.7], [2.2, 0.02, 1.2], KIND.light, HOTELS, 1.5);
  [-1, 1].forEach((s) => S.rod([hx + s * 1.1, 0, face + 1.3], [hx + s * 1.1, 1.06, face + 1.3], 0.03, KIND.metal, HOTELS));
  S.box([hx, 0.45, face + 0.01], [2.2, 0.8, 0.04], KIND.light, HOTELS, 0.9);                       // the lobby's glow
  const door: V3 = [hx, 0.42, face + 0.35];
  S.add(new BoxGeometry(0.9, 0.76, 0.035), place(...door), KIND.light, HOTELS, 0.55, false, 0.9, door);
  S.add(new BoxGeometry(0.035, 0.76, 0.9), place(...door), KIND.light, HOTELS, 0.55, false, 0.9, door);
  S.add(new CylinderGeometry(0.5, 0.5, 0.06, 24), place(door[0], 0.83, door[2]), KIND.metal, HOTELS);
  for (let i = 0; i < 6; i++) {
    const x = hx - 2.5 + i;
    L.add([x, 0.14, face + 2.3], 0.08, pal.warm, 0, 0, 0, HOTELS, 0, 1.0);
  }

  // --------------------------------------------------- the hub, the city's beacons, motes ---------------------------------------------------
  L.add([HUB[0], 0.9, HUB[1]], 0.45, pal.accent, 5, 0, 0, -1, 0, 1.6);
  for (let i = 0; i < 16; i++) {
    const an = (i / 16) * Math.PI * 2;
    L.add([HUB[0] + Math.cos(an) * 2.4, 0.08, HUB[1] + Math.sin(an) * 2.4], 0.07, pal.accent, 5, 0, 0, -1, 0, 0.8);
  }
  L.add([0, 0.5, 0], 0.7, pal.warm, 7, 0, 0, -1, 0, 1.6);                                         // the journey's destination flare
  tall.forEach(([x, h, z]) => L.add([x, h + 0.12, z], 0.07, pal.red, 6, rnd() * 6, 1.2 + rnd(), -1, 0, 1.8));
  for (let i = 0; i < 320; i++) {
    const c = pal.warm.clone().lerp(pal.accent, rnd());
    L.add([-38 + rnd() * 76, 0.8 + rnd() * 8, -28 + rnd() * 54], 0.035 + rnd() * 0.03, c, 4, rnd(), rnd() * 0.8, -1, 0, 0.9);
  }

  // ------------------------------------------------------------- beams -------------------------------------------------------------
  const B0: number[] = [], B1: number[] = [], B2: number[] = [];
  const beamAdd = (o: V3, len: number, r0: number, r1: number, yaw: number, tilt: number, sweep: number, rate: number, ph: number, kind: number) => {
    B0.push(o[0], o[1], o[2], len); B1.push(r0, r1, yaw, tilt); B2.push(sweep, rate, ph, kind);
  };
  for (let i = 0; i < 6; i++) {
    const an = (i / 6) * Math.PI * 2 + 0.3;
    beamAdd([ex + Math.cos(an) * 3.7, 0.3, ez + Math.sin(an) * 3.7], 26, 0.06, 1.1, Math.PI / 2 - an, 0.28, 0.45, 0.32 + i * 0.04, i / 6 + 0.02, EVENTS);
  }
  beamAdd([HUB[0], 0.2, HUB[1]], 40, 0.2, 0.06, 0, 0, 0, 0, 0, 7);

  // ------------------------------------------------------------- glyphs -------------------------------------------------------------
  const G0: number[] = [], G1: number[] = [], G2: number[] = [];
  for (let i = 0; i < 420; i++) {
    G0.push(sx, 1.2 + rnd() * (crown - 2), sz, 0.24 + rnd() * 0.14);
    G1.push(0, Math.floor(rnd() * 18), 0, rnd());
    G2.push(0.045 + rnd() * 0.04, 1.85 + rnd() * 0.9, rnd() * Math.PI * 2, 0);
  }
  for (let i = 0; i < 64; i++) {
    const arabic = 24 + Math.floor(rnd() * 24), latin = 48 + Math.floor(rnd() * 16);
    const toLatin = i % 2 === 0;
    G0.push(0, 0, 0, 0.46 + rnd() * 0.14);
    G1.push(toLatin ? 1 : 2, toLatin ? arabic : latin, toLatin ? latin : arabic, (i >> 1) / 32 + rnd() * 0.01);
    G2.push(0.085, (toLatin ? 0.35 : -0.35) + (rnd() - 0.5) * 0.25, 0, 0);
  }

  // ------------------------------------------------------------ geometry ------------------------------------------------------------
  const quad = new PlaneGeometry(1, 1);
  const instanced = (attrs: Record<string, [number[], number]>, base: BufferGeometry = quad) => {
    const g = new InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    if (base.attributes.uv) g.setAttribute('uv', base.attributes.uv);
    if (base.attributes.normal) g.setAttribute('normal', base.attributes.normal);
    let count = 0;
    Object.entries(attrs).forEach(([name, [data, size]]) => {
      g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(data), size));
      count = data.length / size;
    });
    g.instanceCount = count;
    return g;
  };
  const cone = new CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0);

  return {
    solids: S.geometry(),
    scales: { beam: beam.geometry(), pan: pan.geometry(), pivot, arm: ARM },
    lights: instanced({ aL0: [L.a0, 4], aL1: [L.a1, 4], aL2: [L.a2, 4] }),
    beams: instanced({ aB0: [B0, 4], aB1: [B1, 4], aB2: [B2, 4] }, cone),
    glyphs: instanced({ aG0: [G0, 4], aG1: [G1, 4], aG2: [G2, 4] }),
    dispose() { quad.dispose(); cone.dispose(); },
    run, dome, bridge,
    tower: { x: sx, z: sz, crown },
    hotel: { base, floorH, floors },
    /** what the camera frames at each district (centre of interest and its height) */
    focus: [
      [lx, 4.8, lz], [tc[0] + dir[0] * 1.5, 1.6, tc[1] + dir[1] * 1.5], [ex, 3.4, ez],
      [sx, 9.5, sz], [qx, 6.6, qz], [hx, 4.2, hz],
    ] as V3[],
  };
}

/** the glyph atlas: 8 × 8 cells — 0–23 code marks · 24–47 Arabic letters · 48–63 Latin letters (single letters, no words) */
export async function glyphAtlas() {
  const CODE = ['{', '}', '<', '>', '/', ';', '=', '(', ')', '[', ']', '0', '1', '+', '*', '&', '|', '#', ':', '.', '!', '?', '$', '%'];
  const ARABIC = ['ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ر', 'ز', 'س', 'ش', 'ص', 'ط', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'ي'];
  const LATIN = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'R', 'S', 'T', 'Y'];
  const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
  try { await document.fonts.load(`700 48px ${family}`, 'بA'); } catch { /* the fallback face draws them */ }
  const N = 8, C = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N * C;
  const g = canvas.getContext('2d')!;
  g.fillStyle = 'rgb(0 0 0)';
  g.fillRect(0, 0, N * C, N * C);
  g.fillStyle = 'rgb(255 255 255)';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  [...CODE, ...ARABIC, ...LATIN].forEach((ch, i) => {
    g.font = i < 24 ? '700 40px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' : `700 44px ${family}`;
    g.fillText(ch, (i % N) * C + C / 2, Math.floor(i / N) * C + C / 2 + (i >= 24 && i < 48 ? 4 : 2));
  });
  const tex = new CanvasTexture(canvas);
  tex.flipY = false;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  return tex;
}
