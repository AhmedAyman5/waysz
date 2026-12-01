/**
 * World "model" of the act `hotel` — the owner's project, from a drawing to a living hotel at night.
 * Everything is our own procedural geometry: no model file, no texture file (the HDRI is the shared dusk-env.hdr).
 *
 *   stage 'hero'        a dark drafting table under ONE warm lamp (a spot light with a real shadow map). Gold blueprint
 *                       lines draw themselves on a sheet of dark drafting film: the plan, then the front elevation, which
 *                       stands up off the paper; the maquette (matte white, brass floor plates and corner posts, dark
 *                       glass) rises floor by floor out of it. The pointer carries the lamp (the shadows move with it);
 *                       a finger turns the model. With the scroll night falls and the windows light up, room by room.
 *   stage 'properties'  the same maquette on a turntable at night under the stars, a moon low in the sky; it sinks into
 *                       the turntable and the next property rises: a hotel tower → serviced apartments → villas by a sea
 *                       with real moving water and the moon's path on it.
 * The hero's build plays once by itself (≈ 6 s) when the world is first drawn; scrolling can only hurry it (hotel.build).
 * Windows: ~2 400 instanced quads with their own shader (the wake wave, a short flare when a room lights up).
 * All of it on every device (quality policy).
 */
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry,
  DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedBufferAttribute, InstancedMesh, LineSegments, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Quaternion, RepeatWrapping, Scene,
  ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, SpotLight, SRGBColorSpace, TorusGeometry, Vector3, Fog,
} from 'three';
import { hotel, HOTEL_PROPERTIES } from '../bridge';
import type { HotelKit, HotelView, HotelWorld } from './hotel-kit';
import { clamp, ease, handheld, lens, lineBuffer, mix, seeded, smooth, softDisc } from './hotel-kit';
import {
  lineFragment, lineVertex, moonFragment, moonVertex, skyFragment, skyVertex, waterFragment, waterVertex, windowFragment,
  windowVertex,
} from '../shaders/hotel.glsl';

// ---------- the three properties (world units ≈ the scale of a real architect's maquette; the table is y = 0) ----------
type Block = { x: number; z: number; w: number; d: number; y0: number; floors: number; fh: number; win: number; ry?: number; delay?: number; crown?: boolean };
const villas: Block[] = [];
for (let i = 0; i < 6; i++) {                                          // round the shore, facing the sea
  const a = Math.PI * (1.12 + (i / 5) * 0.76);
  villas.push({ x: Math.cos(a) * 1.32, z: Math.sin(a) * 1.32 - 0.05, w: 0.4, d: 0.32, y0: 0, floors: 2, fh: 0.12, win: 0.09, ry: Math.atan2(-Math.cos(a), -Math.sin(a)), delay: i * 0.05 });
}
villas.push({ x: 0, z: -0.38, w: 1.05, d: 0.46, y0: 0, floors: 1, fh: 0.17, win: 0.11, delay: 0.32 });   // the clubhouse
const PROPS: Block[][] = [
  // a hotel: a podium of public rooms (lobby, restaurants, the ballroom) and the tower of rooms above it
  [
    { x: 0, z: 0.1, w: 2.7, d: 1.6, y0: 0, floors: 2, fh: 0.17, win: 0.13 },
    { x: -0.05, z: -0.06, w: 1.15, d: 0.82, y0: 0.34, floors: 15, fh: 0.13, win: 0.075, crown: true },
  ],
  // serviced apartments: two residential slabs round a garden court, joined by a low lobby
  [
    { x: -0.8, z: -0.12, w: 0.6, d: 1.9, y0: 0, floors: 9, fh: 0.13, win: 0.08 },
    { x: 0.82, z: 0.18, w: 0.6, d: 1.7, y0: 0, floors: 7, fh: 0.13, win: 0.08, delay: 0.1 },
    { x: 0.02, z: 0.62, w: 1.0, d: 0.46, y0: 0, floors: 2, fh: 0.14, win: 0.1, delay: 0.05 },
  ],
  // a resort by the sea: low villas along the shore round a clubhouse
  villas,
];
const TABLE_TOP = 0.12;                                                // the turntable's top (stage 'properties')
const PAPER = { x: 0.25, z: 1.0, w: 6.6, d: 5.0 };

// ---------- camera: one node per moment, wide and compact (portrait) screens ----------
type Node = { p: [number, number, number]; t: [number, number, number]; shift: number; rise: number };
const N = (p: Node['p'], t: Node['t'], shift = 0, rise = 0): Node => ({ p, t, shift, rise });
const WIDE = {
  plan: N([1.3, 7.8, 7.0], [0.25, 0, 1.25], 0.17),
  model: N([5.2, 3.1, 8.6], [0, 1.2, 0], 0.2),
  night: N([-3.6, 2.6, 8.9], [0, 1.25, 0], 0.2),
  props: N([0.7, 2.7, 9.6], [0, 0.8, 0], 0.21),
  poster: N([4.8, 3.0, 8.9], [0, 1.2, 0], 0.2),
};
const COMPACT: typeof WIDE = {
  plan: N([1.1, 12.5, 9.4], [0.25, 0, 1.3], 0, 0.2),
  model: N([7.5, 4.4, 12.8], [0, 1.25, 0], 0, 0.25),
  night: N([-5.3, 3.7, 13.0], [0, 1.3, 0], 0, 0.25),
  props: N([0.9, 4.2, 14.6], [0, 0.95, 0], 0, 0.16),
  poster: N([7.1, 4.3, 12.8], [0, 1.25, 0], 0, 0.25),
};

export function createModelWorld(kit: HotelKit): HotelWorld {
  const { own, lin } = kit;
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 200);

  // colours: every one starts from a semantic token, in linear light
  const cWhite = lin('--color-ink', ['--color-area-hotels', 92]);       // the maquette's matte white (warm)
  const cBrass = lin('--color-area-hotels', ['--color-accent', 70]);
  const cGold = lin('--color-area-hotels');
  const cNavy = lin('--color-bg');
  // lamplight behind the curtains: the site's warm amber (read outside the page scope, where the accent is champagne)
  const cWarm = kit.linRoot('--color-accent', ['--color-area-hotels', 55]);
  const cLampLight = lin('--color-area-hotels-soft', ['--color-accent', 80]);
  const cWood = lin('--color-bg', ['--color-accent', 84]).multiplyScalar(0.42);
  const cFilm = lin('--color-bg', ['--color-focus', 92]).multiplyScalar(0.9);
  const cMoon = lin('--color-ink', ['--color-focus', 90]);

  // ---------- room / night sky ----------
  const skyMat = own(new ShaderMaterial({
    vertexShader: skyVertex, fragmentShader: skyFragment, side: BackSide, depthWrite: false, depthTest: false,
    uniforms: {
      uRoom: { value: cNavy.clone().multiplyScalar(0.16) }, uLamp: { value: cLampLight }, uLampDir: { value: new Vector3(0.4, 0.5, 0.3).normalize() },
      uTop: { value: cNavy.clone().multiplyScalar(0.5) }, uLow: { value: cNavy.clone().lerp(lin('--color-focus'), 0.12).multiplyScalar(0.9) },
      uOpen: { value: 0 }, uTime: kit.time,
      uDusk: { value: 1 }, uNight: { value: 0 }, uHorizon: { value: kit.linRoot('--color-accent', ['--color-area-hotels', 72]) }, uCity: { value: cWarm },
    },
  }));
  const sky = new Mesh(own(new SphereGeometry(90, 48, 24)), skyMat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  // ---------- lights ----------
  const lamp = new SpotLight(cLampLight, 90, 0, 0.5, 0.85, 2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.bias = -0.0005;
  lamp.shadow.normalBias = 0.015;
  lamp.shadow.camera.near = 1; lamp.shadow.camera.far = 14;
  lamp.target.position.set(0, 0.6, 0.3);
  const hemi = new HemisphereLight(lin('--color-focus', ['--color-bg', 40]), cWood, 0.22);
  const moonLight = new DirectionalLight(lin('--color-focus', ['--color-ink', 50]), 0);
  moonLight.position.set(-5, 6, -7);
  const rim = new PointLight(cGold, 2, 12, 2);
  rim.position.set(-1.6, 3.2, -2.6);
  scene.add(lamp, lamp.target, hemi, moonLight, rim);
  const fog = new Fog(cNavy.clone().multiplyScalar(0.16), 11, 30);      // the table melts into the dark room
  scene.fog = fog;

  // ---------- the table, the sheet of drafting film, a brass scale ruler and a pencil ----------
  const noise = own(noiseTexture());
  const wood = own(new MeshStandardMaterial({ color: cWood, roughness: 0.6, metalness: 0, bumpMap: noise, bumpScale: 0.4, envMapIntensity: 0.25 }));
  const table = new Mesh(own(new PlaneGeometry(40, 40)), wood);
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  scene.add(table);

  const sheet = own(sheetTexture());                                    // its printed grid glows faintly in the lamp light
  const filmMat = own(new MeshStandardMaterial({
    color: cFilm, roughness: 0.82, metalness: 0, envMapIntensity: 0.25, emissive: cGold, emissiveMap: sheet, emissiveIntensity: 0.16,
  }));
  const paper = new Mesh(own(new PlaneGeometry(PAPER.w, PAPER.d)), filmMat);
  paper.rotation.x = -Math.PI / 2;
  paper.position.set(PAPER.x, 0.003, PAPER.z);
  paper.receiveShadow = true;
  scene.add(paper);

  const brass = own(new MeshStandardMaterial({ color: cBrass, metalness: 1, roughness: 0.3, envMapIntensity: 1.1 }));
  const props = new Group();                                           // things on the table (hero only)
  const ruler = new Mesh(own(new BoxGeometry(2.4, 0.03, 0.16)), brass);
  ruler.position.set(-2.15, 0.018, 2.75); ruler.rotation.y = 0.32;
  ruler.castShadow = ruler.receiveShadow = true;
  const pencil = new Mesh(own(new CylinderGeometry(0.022, 0.022, 1.3, 6)), own(new MeshStandardMaterial({ color: cNavy.clone().multiplyScalar(0.6), roughness: 0.4 })));
  pencil.rotation.set(0, 0, Math.PI / 2); pencil.rotation.y = -0.5;
  pencil.position.set(2.55, 0.026, 2.55);
  pencil.castShadow = true;
  props.add(ruler, pencil, paper);
  scene.add(props);

  // ---------- the maquette ----------
  const root = new Group();                                            // turns (finger, turntable) and sits on the turntable
  scene.add(root);
  const white = own(new MeshStandardMaterial({ color: cWhite, roughness: 0.78, metalness: 0, envMapIntensity: 0.55 }));
  const glassFrame = cNavy.clone().multiplyScalar(0.35);
  const winMat = own(new ShaderMaterial({
    vertexShader: windowVertex, fragmentShader: windowFragment,
    uniforms: {
      uWake: { value: 0 }, uWarm: { value: cWarm }, uWhite: { value: lin('--color-ink', ['--color-area-hotels', 70]) },
      uGlass: { value: cNavy.clone().multiplyScalar(0.5) }, uSky: { value: lin('--color-focus', ['--color-bg', 30]).multiplyScalar(0.25) },
      uFrame: { value: glassFrame },
    },
  }));

  // one record per instance: how it grows. kind 0 = a floor (grows from its base) · 1 = appears when its floor is done
  type Inst = { prop: number; order: number; span: number; grow: boolean; pos: Vector3; q: Quaternion; s: Vector3 };
  const cores: Inst[] = [], plates: Inst[] = [], roofs: Inst[] = [], posts: Inst[] = [], wins: Inst[] = [];
  const winSeed: number[] = [], winLevel: number[] = [], winFirst: number[] = [];
  const heights = PROPS.map((blocks) => Math.max(...blocks.map((b) => b.y0 + b.floors * b.fh + (b.delay ?? 0))));
  const rnd = seeded(41);
  const up = new Vector3(0, 1, 0), tmp = new Vector3();
  PROPS.forEach((blocks, p) => blocks.forEach((b) => {
    const ry = b.ry ?? 0, qb = new Quaternion().setFromAxisAngle(up, ry);
    const at = (lx: number, ly: number, lz: number) => tmp.set(lx, ly, lz).applyQuaternion(qb).add(new Vector3(b.x, 0, b.z)).clone();
    const H = b.floors * b.fh, delay = b.delay ?? 0;
    for (let f = 0; f < b.floors; f++) {
      const base = b.y0 + f * b.fh, order = base + delay;
      cores.push({ prop: p, order, span: b.fh, grow: true, pos: at(0, base + b.fh / 2, 0), q: qb, s: new Vector3(b.w - 0.05, b.fh * 0.985, b.d - 0.05) });
      const top = f === b.floors - 1;                                   // the roof is white; every floor below gets a brass band
      (top ? roofs : plates).push({ prop: p, order, span: b.fh, grow: false, pos: at(0, base + b.fh + (top ? 0.004 : 0), 0), q: qb, s: new Vector3(b.w + 0.024, top ? 0.022 : 0.012, b.d + 0.024) });
      // windows on the four faces of this floor
      for (const [nx, nz, len, off] of [[0, 1, b.w, b.d / 2], [0, -1, b.w, b.d / 2], [1, 0, b.d, b.w / 2], [-1, 0, b.d, b.w / 2]] as const) {
        const n = Math.max(1, Math.floor((len - 0.06) / b.win));
        const faceQ = new Quaternion().setFromAxisAngle(up, Math.atan2(nx, nz)).premultiply(qb);
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) / n - 0.5;
          const lx = nz !== 0 ? u * (len - 0.06) : nx * (off - 0.022);
          const lz = nz !== 0 ? nz * (off - 0.022) : -u * (len - 0.06) * nx;
          wins.push({ prop: p, order, span: b.fh, grow: false, pos: at(lx, base + b.fh * 0.5, lz), q: faceQ, s: new Vector3(b.win * 0.62, b.fh * (b.floors <= 2 && b.fh > 0.15 ? 0.66 : 0.56), 1) });
          winSeed.push(rnd());
          winLevel.push((base + b.fh / 2) / heights[p]);
          // the first light of the night: one room on the tower's front, two thirds up (a held beat before the cascade)
          winFirst.push(p === 0 && b.crown && nx === 0 && nz === 1 && f === 9 && k === Math.floor(n / 2) - 1 ? 1 : 0);
        }
      }
    }
    // brass corner posts: they grow with the block
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      posts.push({ prop: p, order: b.y0 + delay, span: H, grow: true, pos: at(sx * (b.w / 2 - 0.004), b.y0 + H / 2, sz * (b.d / 2 - 0.004)), q: qb, s: new Vector3(0.022, H, 0.022) });
    }
    if (b.crown) {                                                     // the crown: four brass fins over the tower
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        plates.push({ prop: p, order: b.y0 + H + delay, span: 0.12, grow: false, pos: at(sx * b.w * 0.3, b.y0 + H + 0.09, sz * b.d * 0.3), q: qb, s: new Vector3(0.026, 0.16, b.d * 0.34) });
      }
    }
  }));

  const unitBox = own(new BoxGeometry(1, 1, 1));
  const coreMesh = new InstancedMesh(unitBox, white, cores.length);
  const plateMesh = new InstancedMesh(unitBox, brass, plates.length);
  const roofMesh = new InstancedMesh(unitBox, white, roofs.length);
  const postMesh = new InstancedMesh(unitBox, brass, posts.length);
  const winGeo = own(new PlaneGeometry(1, 1));
  winGeo.setAttribute('aSeed', new InstancedBufferAttribute(new Float32Array(winSeed), 1));
  winGeo.setAttribute('aLevel', new InstancedBufferAttribute(new Float32Array(winLevel), 1));
  winGeo.setAttribute('aFirst', new InstancedBufferAttribute(new Float32Array(winFirst), 1));
  const winMesh = new InstancedMesh(winGeo, winMat, wins.length);
  for (const m of [coreMesh, plateMesh, roofMesh, postMesh, winMesh]) { m.frustumCulled = false; root.add(m); }
  roofMesh.castShadow = roofMesh.receiveShadow = true;
  coreMesh.castShadow = coreMesh.receiveShadow = true;
  plateMesh.castShadow = plateMesh.receiveShadow = true;
  postMesh.castShadow = true;

  const groups: [InstancedMesh, Inst[]][] = [[coreMesh, cores], [plateMesh, plates], [roofMesh, roofs], [postMesh, posts], [winMesh, wins]];
  const mtx = new Matrix4(), zero = new Matrix4().makeScale(0, 0, 0), sv = new Vector3(), pv = new Vector3();
  const rise = [-1, -1, -1];                                           // what each property shows now (−1: not set yet)
  const setRise = (p: number, r: number) => {
    if (Math.abs(rise[p] - r) < 1e-4) return;
    rise[p] = r;
    const reach = r * (heights[p] + 0.3);
    for (const [mesh, list] of groups) {
      let touched = false;
      list.forEach((it, i) => {
        if (it.prop !== p) return;
        const k = clamp((reach - it.order) / it.span);
        if (it.grow) {
          if (k <= 0) mesh.setMatrixAt(i, zero);
          else {
            pv.copy(it.pos); pv.y += (it.s.y * (k - 1)) / 2;           // grows up from its base
            mesh.setMatrixAt(i, mtx.compose(pv, it.q, sv.copy(it.s).setY(it.s.y * k)));
          }
        } else mesh.setMatrixAt(i, k >= 1 ? mtx.compose(it.pos, it.q, it.s) : zero);
        touched = true;
      });
      if (touched) mesh.instanceMatrix.needsUpdate = true;
    }
  };
  for (let p = 0; p < HOTEL_PROPERTIES; p++) setRise(p, 0);

  // contact shadows (no light reaches under a model: a soft dark disc, like a real photograph of a maquette)
  const blobTex = own(new CanvasTexture(softDisc(0.6)));
  const blobMat = own(new MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  const blob = new Mesh(own(new PlaneGeometry(1, 1)), blobMat);
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; blob.scale.set(4.2, 3.2, 1);
  root.add(blob);

  // ---------- the blueprint: the plan on the film, the front elevation that stands up ----------
  const lineMat = (gain: number) => own(new ShaderMaterial({
    vertexShader: lineVertex, fragmentShader: lineFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uColor: { value: cGold }, uDraw: { value: 0 }, uGain: { value: gain }, uFar: { value: 60 }, uFloorFade: { value: 0 } },
  }));
  const planMat = lineMat(2.2), elevMat = lineMat(2.2);
  const toGeo = (lb: ReturnType<typeof lineBuffer>) => {
    const g = own(new BufferGeometry());
    g.setAttribute('position', new BufferAttribute(new Float32Array(lb.pos), 3));
    g.setAttribute('aOrder', new BufferAttribute(new Float32Array(lb.ord), 1));
    return g;
  };
  const plan = new LineSegments(toGeo(planLines()), planMat);
  plan.position.y = 0.007;
  plan.frustumCulled = false;
  const front = PROPS[0][0].z + PROPS[0][0].d / 2;
  const elev = new LineSegments(toGeo(elevationLines()), elevMat);
  elev.frustumCulled = false;
  const elevPivot = new Group();
  elevPivot.position.set(0, 0.008, front + 0.002);
  elevPivot.add(elev);
  props.add(plan, elevPivot);

  // ---------- the turntable, the sea, the moon (stage 'properties') ----------
  const table2 = new Group();
  const lacquer = own(new MeshStandardMaterial({ color: cNavy.clone().multiplyScalar(0.5), roughness: 0.25, metalness: 0.2, envMapIntensity: 0.6 }));
  const plinth = new Mesh(own(new CylinderGeometry(2.05, 2.12, TABLE_TOP - 0.02, 96)), lacquer);
  plinth.position.y = -0.01 - (TABLE_TOP - 0.02) / 2;
  const disc = new Mesh(own(new CylinderGeometry(1.96, 1.96, 0.02, 96)), white);
  disc.position.y = -0.01;
  const ring = new Mesh(own(new TorusGeometry(1.97, 0.018, 8, 128)), brass);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.004;
  disc.receiveShadow = plinth.receiveShadow = true;
  table2.add(plinth, disc, ring);
  root.add(table2);

  const moonDir = new Vector3(-0.22, 0.24, -1).normalize();
  const waterMat = own(new ShaderMaterial({
    vertexShader: waterVertex, fragmentShader: waterFragment, side: DoubleSide,
    uniforms: {
      uDeep: { value: cNavy.clone().multiplyScalar(0.35) }, uTop: { value: cNavy.clone().multiplyScalar(0.5) },
      uLow: { value: cNavy.clone().lerp(lin('--color-focus'), 0.2) }, uMoon: { value: cMoon }, uMoonDir: { value: moonDir }, uTime: kit.time,
    },
  }));
  const shore = new Shape();
  const R = 1.93, steps = 48;
  const shoreZ = (x: number) => 0.18 + Math.sin(x * 2.4 + 0.6) * 0.07 + Math.sin(x * 5.1) * 0.025;
  shore.moveTo(-Math.sqrt(R * R - shoreZ(-R) ** 2) * 0.999, shoreZ(-R));
  for (let i = 0; i <= steps; i++) {
    const x = -R + (2 * R * i) / steps;
    const z = shoreZ(x);
    if (x * x + z * z < R * R) shore.lineTo(x, z);
  }
  const a0 = Math.atan2(shoreZ(R), Math.sqrt(R * R - shoreZ(R) ** 2));
  shore.absarc(0, 0, R, a0, Math.PI - Math.atan2(shoreZ(-R), Math.sqrt(R * R - shoreZ(-R) ** 2)), false);
  const waterGeo = own(new ShapeGeometry(shore, 64));
  waterGeo.rotateX(Math.PI / 2);                                       // shape y → world z (toward the camera)
  const water = new Mesh(waterGeo, waterMat);
  water.position.y = -0.06;
  root.add(water);

  const moonMat = own(new ShaderMaterial({
    vertexShader: moonVertex, fragmentShader: moonFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uColor: { value: cMoon }, uGain: { value: 0 } },
  }));
  const moon = new Mesh(own(new PlaneGeometry(1, 1)), moonMat);
  // the visible moon stands low in the frame, on the side of its path on the water (a maquette's licence: the path on
  // the near water needs a higher moon than the frame can show)
  moon.position.set(-7.5, 3.6, -30);
  moon.scale.setScalar(14);
  moon.renderOrder = -5;
  scene.add(moon);

  // =====================================================================================
  // state
  // =====================================================================================
  let build = 0, started = false, firstFrame = true;
  const lampAt = new Vector3(2.6, 5.0, 2.4), lampGoal = new Vector3(), camPos = new Vector3(), camAim = new Vector3();
  const goal = { p: new Vector3(), t: new Vector3(), shift: 0, rise: 0 };
  const cam = { shift: 0.2, rise: 0 };
  const a3 = new Vector3();
  const blend = (A: Node, B: Node, f: number) => {
    goal.p.set(...A.p).lerp(a3.set(...B.p), f);
    goal.t.set(...A.t).lerp(a3.set(...B.t), f);
    goal.shift = mix(A.shift, B.shift, f); goal.rise = mix(A.rise, B.rise, f);
  };
  let spin = 0, turn = 0;
  const entrance = new Vector3(0, 0.32, 0.95), pj = new Vector3(), rel = new Vector3();
  /** the operator: turn the camera round its aim (radians), move it nearer (×k), raise or lower it */
  const orbit = (ang: number, k: number, dy: number) => {
    rel.copy(goal.p).sub(goal.t);
    const c = Math.cos(ang), sn = Math.sin(ang);
    rel.set(rel.x * c + rel.z * sn, rel.y, -rel.x * sn + rel.z * c).multiplyScalar(k);
    goal.p.copy(goal.t).add(rel);
    goal.p.y = Math.max(goal.p.y + dy, 0.45);
  };
  const L = lens({ warm: 0.72 });

  const world: HotelWorld = {
    scene, camera, rays: null, bloom: 0.95, exposure: 1.05, envIntensity: 0.3, lens: L,

    update(t, dt, view: HotelView) {
      const poster = hotel.poster;
      const K = hotel.compact ? COMPACT : WIDE;
      const propsStage = hotel.stage === 'properties' || poster === 'hotel' || poster === 'apartments' || poster === 'resorts';
      if (!started) { started = true; build = poster ? 1 : 0; }
      build = poster ? 1 : Math.max(Math.min(build + dt / 6.2, 1), hotel.build);
      const night = poster === 'model' ? 0.42 : propsStage ? 1 : hotel.night;
      const wake = poster === 'model' ? 0.34 : propsStage ? 1 : hotel.wake;

      // ---- the build: plan → elevation → it stands up → floors rise → the drawing fades ----
      planMat.uniforms.uDraw.value = smooth(clamp(build / 0.3)) * 1.001;
      elevMat.uniforms.uDraw.value = smooth(clamp((build - 0.16) / 0.3)) * 1.001;
      const stand = smooth(clamp((build - 0.45) / 0.14));
      elevPivot.rotation.x = (Math.PI / 2) * (1 - stand);
      const floors = smooth(clamp((build - 0.55) / 0.42));
      elevMat.uniforms.uGain.value = 2.2 * (1 - smooth(clamp((build - 0.72) / 0.26)));
      planMat.uniforms.uGain.value = mix(2.2, 0.55, smooth(clamp((build - 0.7) / 0.3))) * mix(1, 0.6, night);

      // ---- which property stands: the hero's tower, or the turntable's morph ----
      if (!propsStage) { setRise(0, floors); setRise(1, 0); setRise(2, 0); } else {
        const p = poster === 'hotel' ? 0 : poster === 'apartments' ? 1 : poster === 'resorts' ? 2 : clamp(hotel.property, 0, HOTEL_PROPERTIES - 1);
        const i = Math.min(Math.floor(p), HOTEL_PROPERTIES - 1), f = p - i;
        for (let k = 0; k < HOTEL_PROPERTIES; k++) {
          setRise(k, k === i ? smooth(clamp(1 - f * 2.2)) : k === i + 1 ? smooth(clamp(f * 2.2 - 1.2)) : 0);
        }
      }
      winMat.uniforms.uWake.value = wake;
      props.visible = !propsStage;
      table.visible = !propsStage;                                     // the turntable floats in the night
      fog.near = propsStage ? 60 : 11; fog.far = propsStage ? 120 : 30;
      table2.visible = propsStage;
      root.position.y = propsStage ? TABLE_TOP : 0;
      const seaUp = propsStage ? smooth(clamp(rise[2] * 1.4)) : 0;
      water.visible = seaUp > 0.001;
      water.position.y = mix(-0.06, 0.004, seaUp);
      blob.visible = !propsStage;

      // ---- turning: a finger (hero) · the turntable (properties) ----
      const k = 1 - Math.exp(-dt / 0.3);
      spin += (hotel.spin - spin) * k;
      if (propsStage) turn += dt * 0.11;
      root.rotation.y = poster ? (propsStage ? -0.35 : 0) : propsStage ? turn + spin - 0.35 : Math.sin(t * 0.12) * 0.06 + spin;

      // ---- light: the lamp follows the pointer; night dims it and brings the moon ----
      const px = hotel.pointer.on ? hotel.pointer.x : Math.sin(t * 0.19) * 0.35;
      const py = hotel.pointer.on ? hotel.pointer.y : Math.cos(t * 0.13) * 0.25;
      lampGoal.set(2.2 + px * 2.6 * hotel.side, 4.3 - Math.abs(px) * 0.4, 2.3 - py * 2.2);   // low: long, soft shadows
      if (poster) lampGoal.set(2.4, 5.0, 2.5);
      lampAt.lerp(lampGoal, firstFrame || poster ? 1 : 1 - Math.exp(-dt / 0.35));
      lamp.position.copy(lampAt);
      lamp.intensity = mix(150, propsStage ? 18 : 44, night);
      hemi.intensity = mix(0.1, 0.3, night);
      moonLight.intensity = mix(0, propsStage ? 1.2 : 0.55, night);
      rim.intensity = mix(4, 9, night);
      world.envIntensity = mix(0.16, 0.1, night);
      skyMat.uniforms.uOpen.value = propsStage ? 1 : 0;
      skyMat.uniforms.uDusk.value = propsStage ? 0 : 1;
      skyMat.uniforms.uNight.value = night;
      moonMat.uniforms.uGain.value = propsStage ? 1 : 0;
      moon.lookAt(camera.position);

      // ---- camera ----
      if (poster === 'model') blend(K.poster, K.poster, 0);
      else if (propsStage) blend(K.props, K.props, 0);
      else {
        const toModel = smooth(clamp((build - 0.36) / 0.5));
        if (toModel < 1) blend(K.plan, K.model, toModel);
        else blend(K.model, K.night, smooth(clamp(hotel.night)));
      }
      if (poster && propsStage) { goal.shift = 0; goal.rise = 0; }     // the property stills are centred (their figure crops them)
      // the operator (hero, once the model stands): a slow push-in and orbit with the scroll, a drift of its own and the
      // pointer's parallax; then, while the revolving door turns, a dolly down to the entrance
      if (!poster && !propsStage) {
        const built = smooth(clamp((build - 0.6) / 0.4));
        const push = smooth(clamp(hotel.push)), dolly = smooth(clamp(hotel.dolly));
        const ppx = hotel.pointer.on ? hotel.pointer.x : 0, ppy = hotel.pointer.on ? hotel.pointer.y : 0;
        orbit((0.36 * push + Math.sin(t * 0.07) * 0.07 + ppx * 0.1) * built, mix(1, 0.8, push) * mix(1, 0.4, dolly), (-0.55 * push - ppy * 0.3) * built);
        if (dolly > 0) {
          goal.t.lerp(entrance, dolly);
          goal.p.y = mix(goal.p.y, 0.75, dolly * 0.8);
          goal.shift *= 1 - dolly; goal.rise *= 1 - dolly;
        }
      }
      goal.p.x *= hotel.side; goal.t.x *= hotel.side;
      const kc = firstFrame || poster ? 1 : ease(dt, 0.5);
      firstFrame = false;
      camPos.lerp(goal.p, kc); camAim.lerp(goal.t, kc);
      cam.shift += (goal.shift - cam.shift) * kc; cam.rise += (goal.rise - cam.rise) * kc;
      const hh = handheld(t, poster ? 0 : 1);
      camera.position.set(camPos.x + hh.x * 0.05, camPos.y + hh.y * 0.035, camPos.z);
      camera.lookAt(camAim);
      camera.rotateZ(hh.roll * 0.006);
      camera.aspect = view.aspect;
      camera.setViewOffset(view.width, view.height, -cam.shift * hotel.side * view.width, cam.rise * view.height, view.width, view.height);
      sky.position.copy(camera.position);

      // ---- the lens: the model sharp in a band, the table and the far room soft (a photograph of a maquette) ----
      camera.updateMatrixWorld();
      const yTop = pj.set(0, propsStage ? 1.5 : 2.45, 0).project(camera).y;
      const yBot = pj.set(0, 0, propsStage ? 0 : 0.95).project(camera).y;
      L.focus = (yTop + yBot) * 0.25 + 0.5;
      L.band = Math.abs(yTop - yBot) * 0.27 + 0.04;
      L.dof = propsStage ? 0.4 : 0.75 * smooth(clamp((build - 0.5) / 0.4));
      L.streak = mix(0.2, 0.75, night);
    },

    dispose() {
      lamp.shadow.map?.dispose();
    },
  };
  return world;

  // ---------- drawings ----------
  /** the plan: outlines of the podium and the tower (walls drawn twice), the column grid, dimension lines, a north point */
  function planLines() {
    const lb = lineBuffer();
    const y = 0;
    const rect = (b: Block, inset: number, o0: number, o1: number) => {
      const x0 = b.x - b.w / 2 + inset, x1 = b.x + b.w / 2 - inset, z0 = b.z - b.d / 2 + inset, z1 = b.z + b.d / 2 - inset;
      lb.path([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], o0, o1, true);
    };
    const [pod, tower] = PROPS[0];
    rect(pod, 0, 0, 0.22); rect(pod, 0.04, 0.12, 0.3);
    rect(tower, 0, 0.26, 0.4); rect(tower, 0.035, 0.32, 0.46);
    // structural grid: small crosses
    let o = 0.46;
    for (let gx = -1.2; gx <= 1.21; gx += 0.4) for (let gz = -0.6; gz <= 0.81; gz += 0.35) {
      const s = 0.035;
      lb.seg([gx - s, y, gz + 0.1], [gx + s, y, gz + 0.1], o); lb.seg([gx, y, gz + 0.1 - s], [gx, y, gz + 0.1 + s], o);
      o += 0.004;
    }
    // dimension lines along the front and the side, with ticks
    const zf = pod.z + pod.d / 2 + 0.28, x0 = pod.x - pod.w / 2, x1 = pod.x + pod.w / 2;
    lb.seg([x0, y, zf], [x1, y, zf], 0.62, 0.74);
    for (const x of [x0, x0 + pod.w * 0.3, x1 - pod.w * 0.3, x1]) lb.seg([x - 0.04, y, zf + 0.04], [x + 0.04, y, zf - 0.04], 0.74);
    const xs = x1 + 0.28, z0 = pod.z - pod.d / 2, z1 = pod.z + pod.d / 2;
    lb.seg([xs, y, z0], [xs, y, z1], 0.66, 0.78);
    for (const z of [z0, z1]) lb.seg([xs - 0.04, y, z - 0.04], [xs + 0.04, y, z + 0.04], 0.78);
    // a north point in the corner
    const cx = -2.35, cz = -0.9, r = 0.22, ring: [number, number, number][] = [];
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; ring.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]); }
    lb.path(ring, 0.8, 0.92, true);
    lb.path([[cx, y, cz + r * 0.8], [cx, y, cz - r * 1.5], [cx + 0.06, y, cz - r * 1.1]], 0.92, 1);
    // the section line across the tower (A — A)
    for (let i = 0; i < 10; i++) {
      const xa = -1.75 + i * 0.36;
      lb.seg([xa, y, -0.06], [xa + 0.2, y, -0.06], 0.86 + i * 0.012);
    }
    return lb;
  }

  /** the front elevation (drawn in the x–y plane: x across, y up): podium, tower, every floor, mullions, the crown */
  function elevationLines() {
    const lb = lineBuffer();
    const [pod, tower] = PROPS[0];
    const H = tower.y0 + tower.floors * tower.fh;
    lb.seg([-1.7, 0, 0], [1.7, 0, 0], 0, 0.08);
    const box = (x0: number, x1: number, y0: number, y1: number, o0: number, o1: number) =>
      lb.path([[x0, y0, 0], [x0, y1, 0], [x1, y1, 0], [x1, y0, 0]], o0, o1);
    box(pod.x - pod.w / 2, pod.x + pod.w / 2, 0, pod.y0 + pod.floors * pod.fh, 0.06, 0.2);
    const tx0 = tower.x - tower.w / 2, tx1 = tower.x + tower.w / 2;
    box(tx0, tx1, tower.y0, H, 0.18, 0.36);
    for (let f = 1; f < tower.floors; f++) { const y = tower.y0 + f * tower.fh; lb.seg([tx0, y, 0], [tx1, y, 0], 0.36 + f * 0.016); }
    for (let f = 1; f < pod.floors; f++) { const y = f * pod.fh; lb.seg([pod.x - pod.w / 2, y, 0], [pod.x + pod.w / 2, y, 0], 0.4); }
    for (let i = 1; i < 8; i++) { const x = tx0 + (i / 8) * tower.w; lb.seg([x, tower.y0, 0], [x, H, 0], 0.62 + i * 0.02, 0.7 + i * 0.02); }
    for (let i = 1; i < 10; i++) { const x = pod.x - pod.w / 2 + (i / 10) * pod.w; lb.seg([x, 0, 0], [x, pod.fh * pod.floors, 0], 0.66 + i * 0.012); }
    // crown fins
    for (const sx of [-1, 1]) lb.seg([tower.x + sx * tower.w * 0.3, H, 0], [tower.x + sx * tower.w * 0.3, H + 0.22, 0], 0.9, 0.98);
    // the entrance canopy
    lb.path([[-0.42, 0.17, 0], [-0.42, 0.21, 0.0], [0.42, 0.21, 0], [0.42, 0.17, 0]], 0.94, 1);
    return lb;
  }
}

/** value noise (tiled): roughness of the table's lacquered wood */
function noiseTexture() {
  const size = 128, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const rnd = seeded(7);
  const grid = Float32Array.from({ length: 16 * 64 }, rnd);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    // long grain: stretched along x
    const fx = (x / size) * 16, fy = (y / size) * 64, x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = smooth(fx - x0), ty = smooth(fy - y0);
    const at = (i: number, j: number) => grid[(j % 64) * 16 + (i % 16)];
    const v = mix(mix(at(x0, y0), at(x0 + 1, y0), tx), mix(at(x0, y0 + 1), at(x0 + 1, y0 + 1), tx), ty);
    const c = Math.round(110 + v * 120);
    img.data.set([c, c, c, 255], (y * size + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

/** the sheet of drafting film: a faint printed grid, a double border and an empty title block (no text, no name) */
function sheetTexture() {
  const w = 1320, h = 1000, canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgb(0 0 0)';                                        // an emissive mask: black = no glow
  ctx.fillRect(0, 0, w, h);
  const line = (alpha: number) => `rgb(255 255 255 / ${alpha})`;
  ctx.strokeStyle = line(0.1); ctx.lineWidth = 1;
  for (let x = 60; x < w - 60; x += 20) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, h - 60); ctx.stroke(); }
  for (let y = 60; y < h - 60; y += 20) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(w - 60, y); ctx.stroke(); }
  ctx.strokeStyle = line(0.22);
  for (let x = 60; x < w - 60; x += 100) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, h - 60); ctx.stroke(); }
  for (let y = 60; y < h - 60; y += 100) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(w - 60, y); ctx.stroke(); }
  ctx.strokeStyle = line(0.5); ctx.lineWidth = 3; ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.lineWidth = 1.5; ctx.strokeRect(52, 52, w - 104, h - 104);
  // title block (bottom corner): ruled boxes, empty
  ctx.strokeStyle = line(0.45);
  const bx = w - 52 - 330, by = h - 52 - 130;
  ctx.strokeRect(bx, by, 330, 130);
  for (const y of [by + 44, by + 88]) { ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + 330, y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(bx + 210, by); ctx.lineTo(bx + 210, by + 130); ctx.stroke();
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
