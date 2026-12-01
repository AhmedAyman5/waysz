/**
 * World "lobby" of the act `hotel` — "You own it. We run it.": we come through the revolving door into a grand lobby
 * built from light. Everything is drawn with gold lines (our own geometry): a marble floor grid, two colonnades with
 * arches, a coffered ceiling, a grand staircase under a tall arched window, a reception desk. A skylight throws
 * volumetric shafts of light (sheets + the finish pass's god rays) with dust floating in them; the polished floor
 * mirrors the lights. Three pillars of warm light stand across the hall — the guest, the team, the investment — and
 * come on one after the other with the scroll (hotel.pillars). The staged line (hotel.staged) opens the skylight fully.
 * The lines draw themselves from the door inward the first time the lobby is seen.
 * Part 2: the floor is polished dark marble (a shader over the mirrored lines: more reflection at grazing angles), a
 * chandelier of gold lines and candle points hangs in the middle of the hall, each pillar ARRIVES (it pours down from the
 * ceiling, lands with a ring of light over the marble and a small dip of the camera), and the camera cranes up toward the
 * skylight and the chandelier with the staged line.
 */
import {
  AdditiveBlending, BackSide, BufferAttribute, DoubleSide, BufferGeometry, Group, LineSegments, Mesh,
  PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import { hotel } from '../bridge';
import type { HotelKit, HotelView, HotelWorld } from './hotel-kit';
import { clamp, ease, handheld, lens, lineBuffer, mix, seeded, smooth } from './hotel-kit';
import {
  dustFragment, dustVertex, glowFragment, glowVertex, lineFragment, lineVertex, marbleFragment, marbleVertex, skyFragment,
  skyVertex, sparkFragment, sparkVertex,
} from '../shaders/hotel.glsl';

const HALL = { x: 4.8, z0: 7, z1: -22, ceil: 10.6 };
const COLS = [6, 2, -2, -6, -10, -14, -18];
const SKY = { x: 2.3, z0: -13.5, z1: -1.5 };
const PILLAR_Z = -7.5, PILLAR_X = [-2.7, 0, 2.7];
const CH = { y: 8.0, z: -11.5 };                                    // the chandelier: over the hall, before the stairs' window

export function createLobbyWorld(kit: HotelKit): HotelWorld {
  const { own, lin } = kit;
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 120);
  const cGold = lin('--color-area-hotels');
  const cWarm = lin('--color-area-hotels', ['--color-accent', 55]);
  const cNavy = lin('--color-bg');
  const cCool = lin('--color-ink', ['--color-area-hotels', 60]);

  // the dark around the light
  const skyMat = own(new ShaderMaterial({
    vertexShader: skyVertex, fragmentShader: skyFragment, side: BackSide, depthWrite: false, depthTest: false,
    uniforms: {
      uRoom: { value: cNavy.clone().multiplyScalar(0.22) }, uLamp: { value: cWarm }, uLampDir: { value: new Vector3(0, 1, -0.4).normalize() },
      uTop: { value: cNavy }, uLow: { value: cNavy }, uOpen: { value: 0 }, uTime: kit.time,
      uDusk: { value: 0 }, uNight: { value: 0 }, uHorizon: { value: cNavy }, uCity: { value: cNavy },
    },
  }));
  const sky = new Mesh(own(new SphereGeometry(80, 24, 12)), skyMat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  // ---------- the architecture, in lines (aOrder: from the door inward, low to high) ----------
  const lb = lineBuffer();
  const depthOrder = (z: number, y = 0) => clamp(((HALL.z0 - z) / (HALL.z0 - HALL.z1)) * 0.62 + (y / HALL.ceil) * 0.3);
  // floor: marble joints
  for (let x = -HALL.x; x <= HALL.x + 0.01; x += 1.2) lb.seg([x, 0, HALL.z0], [x, 0, HALL.z1], 0, 0.62);
  for (let z = HALL.z0; z >= HALL.z1 - 0.01; z -= 1.2) lb.seg([-HALL.x, 0, z], [HALL.x, 0, z], depthOrder(z));
  // a border inlay round the pillars' place
  lb.path([[-4, 0.01, PILLAR_Z + 1.6], [4, 0.01, PILLAR_Z + 1.6], [4, 0.01, PILLAR_Z - 1.6], [-4, 0.01, PILLAR_Z - 1.6]], 0.3, 0.42, true);
  // columns: eight flutes each, base and capital rings
  const ringAt = (cx: number, cz: number, r: number, y: number, o: number) => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]); }
    lb.path(pts, o, o + 0.03, true);
  };
  const square = (cx: number, cz: number, h: number, y: number, o: number) =>
    lb.path([[cx - h, y, cz - h], [cx + h, y, cz - h], [cx + h, y, cz + h], [cx - h, y, cz + h]], o, o + 0.02, true);
  for (const sx of [-1, 1]) for (const z of COLS) {
    const x = sx * HALL.x, o = depthOrder(z);
    square(x, z, 0.45, 0, o); square(x, z, 0.45, 0.35, o);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      lb.seg([x + Math.cos(a) * 0.3, 0.35, z + Math.sin(a) * 0.3], [x + Math.cos(a) * 0.27, 7.6, z + Math.sin(a) * 0.27], o, o + 0.18);
    }
    ringAt(x, z, 0.3, 0.5, o + 0.04); ringAt(x, z, 0.29, 7.5, o + 0.18);
    square(x, z, 0.46, 7.75, o + 0.2); square(x, z, 0.5, 8.0, o + 0.22);
  }
  // arches between the columns, and the cornice
  for (const sx of [-1, 1]) {
    for (let k = 0; k < COLS.length - 1; k++) {
      const za = COLS[k], zb = COLS[k + 1], zc = (za + zb) / 2, r = (za - zb) / 2, pts: [number, number, number][] = [];
      for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI; pts.push([sx * HALL.x, 8.0 + Math.sin(a) * r * 0.62, zc + Math.cos(a) * r]); }
      lb.path(pts, depthOrder(za, 8) , depthOrder(zb, 9));
    }
    lb.seg([sx * HALL.x, HALL.ceil, HALL.z0], [sx * HALL.x, HALL.ceil, HALL.z1], 0.5, 0.85);
    lb.seg([sx * HALL.x, 8.0, HALL.z0], [sx * HALL.x, 8.0, HALL.z1], 0.45, 0.8);
  }
  // the ceiling: beams across at every column, coffers between
  for (const z of COLS) lb.seg([-HALL.x, HALL.ceil, z], [HALL.x, HALL.ceil, z], depthOrder(z, HALL.ceil));
  for (let x = -HALL.x + 1.2; x < HALL.x; x += 2.4) lb.seg([x, HALL.ceil, HALL.z0], [x, HALL.ceil, HALL.z1], 0.6, 0.95);
  // the skylight's frame and glazing bars
  lb.path([[-SKY.x, HALL.ceil - 0.02, SKY.z1], [SKY.x, HALL.ceil - 0.02, SKY.z1], [SKY.x, HALL.ceil - 0.02, SKY.z0], [-SKY.x, HALL.ceil - 0.02, SKY.z0]], 0.55, 0.7, true);
  // the grand staircase at the end, under a tall arched window
  const steps = 16, sw = 3.2, z0 = -19, rise = 0.24, run = 0.34;
  for (let i = 0; i < steps; i++) {
    const y = i * rise, z = z0 - i * run, o = 0.6 + i * 0.012;
    lb.seg([-sw, y + rise, z], [sw, y + rise, z], o);
    lb.seg([-sw, y + rise, z], [-sw, y + rise, z - run], o);
    lb.seg([sw, y + rise, z], [sw, y + rise, z - run], o);
  }
  for (const sx of [-1, 1]) {                                          // handrails
    lb.seg([sx * (sw + 0.15), 1.0, z0 + 0.2], [sx * (sw + 0.15), steps * rise + 1.0, z0 - steps * run], 0.62, 0.86);
    for (let i = 0; i <= steps; i += 2) lb.seg([sx * (sw + 0.15), i * rise, z0 - i * run], [sx * (sw + 0.15), i * rise + 1.0, z0 - i * run], 0.64 + i * 0.012);
  }
  const wz = z0 - steps * run - 0.6, win: [number, number, number][] = [];
  win.push([-2.2, 4.2, wz]);
  for (let i = 0; i <= 20; i++) { const a = Math.PI - (i / 20) * Math.PI; win.push([Math.cos(a) * 2.2, 8.6 + Math.sin(a) * 2.2, wz]); }
  win.push([2.2, 4.2, wz]);
  lb.path(win, 0.82, 0.98, true);
  for (const x of [-1.1, 0, 1.1]) lb.seg([x, 4.2, wz], [x, 8.6 + Math.sqrt(Math.max(4.84 - x * x, 0)), wz], 0.9);
  for (const y of [5.6, 7.0, 8.4]) lb.seg([-2.2, y, wz], [2.2, y, wz], 0.92);
  // the reception desk (a long, low, rounded block) on the left, before the stairs
  const desk = (y: number, o: number) => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; pts.push([-3.6 + Math.cos(a) * 0.5, y, -14.2 + Math.sin(a) * 0.5]); }
    for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + (i / 12) * Math.PI; pts.push([-3.6 + Math.cos(a) * 0.5, y, -10.8 + Math.sin(a) * 0.5]); }
    lb.path(pts, o, o + 0.06, true);
  };
  desk(0.02, 0.5); desk(1.1, 0.56); desk(1.18, 0.58);
  // the three pillars' outlines (they glow when they are on)
  for (const x of PILLAR_X) {
    lb.path([[x - 0.18, 0, PILLAR_Z], [x - 0.18, 6.2, PILLAR_Z], [x + 0.18, 6.2, PILLAR_Z], [x + 0.18, 0, PILLAR_Z]], 0.36, 0.5);
    square(x, PILLAR_Z, 0.5, 0.02, 0.34); square(x, PILLAR_Z, 0.36, 0.25, 0.36);
  }
  // the chandelier: a stem from the ceiling, three rings of arms, drops of crystal hanging from them
  lb.seg([0, HALL.ceil, CH.z], [0, CH.y + 0.9, CH.z], 0.7, 0.74);
  const candles: number[] = [];
  [[1.6, 0], [1.1, -0.55], [0.6, -1.05]].forEach(([r, dy], ring) => {
    const y = CH.y + dy, pts: [number, number, number][] = [];
    const arms = 10 - ring * 2;
    for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; pts.push([Math.cos(a) * r, y, CH.z + Math.sin(a) * r]); }
    lb.path(pts, 0.74 + ring * 0.04, 0.8 + ring * 0.04, true);
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + ring * 0.3, x = Math.cos(a) * r, z = CH.z + Math.sin(a) * r;
      lb.seg([0, y + 0.5, CH.z], [x, y, z], 0.76 + ring * 0.04);
      lb.seg([x, y, z], [x, y - 0.35 - (i % 2) * 0.2, z], 0.82 + ring * 0.04);       // a drop of crystal
      candles.push(x, y + 0.12, z);
    }
  });
  const lineGeo = own(new BufferGeometry());
  lineGeo.setAttribute('position', new BufferAttribute(new Float32Array(lb.pos), 3));
  lineGeo.setAttribute('aOrder', new BufferAttribute(new Float32Array(lb.ord), 1));
  const lineMat = own(new ShaderMaterial({
    vertexShader: lineVertex, fragmentShader: lineFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uColor: { value: cGold }, uDraw: { value: 0 }, uGain: { value: 1.35 }, uFar: { value: 40 }, uFloorFade: { value: 1 } },
  }));
  const lines = new LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;
  lines.renderOrder = 3;
  // the polished floor mirrors the architecture: the same lines, upside down, dimmer, under a dark glossy floor
  const mirrorMat = own(lineMat.clone());
  mirrorMat.uniforms.uGain.value = 0.35;
  mirrorMat.uniforms.uFloorFade.value = 0;
  const mirror = new LineSegments(lineGeo, mirrorMat);
  mirror.scale.y = -1;
  mirror.frustumCulled = false;
  mirror.renderOrder = 0;
  scene.add(lines, mirror);

  const floorMat = own(new ShaderMaterial({
    vertexShader: marbleVertex, fragmentShader: marbleFragment, transparent: true, depthWrite: false,
    uniforms: {
      uBase: { value: cNavy.clone().multiplyScalar(0.1) }, uVein: { value: cCool.clone().multiplyScalar(0.5) },
      uSheen: { value: cWarm }, uSheenZ: { value: CH.z - 2 }, uSheenOn: { value: 0 },
    },
  }));
  const floor = new Mesh(own(new PlaneGeometry(40, 60)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.005, -6);
  floor.renderOrder = 1;
  scene.add(floor);

  // ---------- light: the skylight, its shafts, the pools, the three pillars ----------
  const glow = (kind: number, color = cWarm, gain = 1) => own(new ShaderMaterial({
    vertexShader: glowVertex, fragmentShader: glowFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    side: DoubleSide, defines: { KIND: kind },
    uniforms: { uColor: { value: color.clone() }, uGain: { value: gain }, uTime: kit.time, uSeed: { value: 0 }, uReveal: { value: 1 } },
  }));
  const skylightMat = glow(2, cCool.clone().lerp(cWarm, 0.25), 1.2);
  const skylight = new Mesh(own(new PlaneGeometry(SKY.x * 2, Math.abs(SKY.z0 - SKY.z1))), skylightMat);
  skylight.rotation.x = Math.PI / 2;
  skylight.position.set(0, HALL.ceil + 0.05, (SKY.z0 + SKY.z1) / 2);
  skylight.renderOrder = 4;
  scene.add(skylight);

  const shafts = new Group();
  const shaftMats: ShaderMaterial[] = [];
  const rnd = seeded(5);
  for (let i = 0; i < 9; i++) {
    const m = glow(0, cCool, 1);
    m.uniforms.uSeed.value = rnd();
    shaftMats.push(m);
    const s = new Mesh(own(new PlaneGeometry(1.6 + rnd() * 1.4, HALL.ceil)), m);
    s.position.set(-SKY.x + 0.4 + rnd() * (SKY.x * 2 - 0.8), HALL.ceil / 2, SKY.z1 - 0.6 - (i / 8) * (SKY.z1 - SKY.z0 - 1.2));
    s.rotation.z = 0.12;                                               // the light falls a little sideways
    s.renderOrder = 5;
    shafts.add(s);
  }
  scene.add(shafts);
  const poolMat = glow(1, cCool, 0.5);
  const pool = new Mesh(own(new PlaneGeometry(SKY.x * 3.2, (SKY.z0 - SKY.z1) * -1.2)), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0.6, 0.02, (SKY.z0 + SKY.z1) / 2);
  pool.renderOrder = 2;
  scene.add(pool);

  type Pillar = { col: ShaderMaterial; pool: ShaderMaterial; mirror: ShaderMaterial; ring: ShaderMaterial; hit: number; armed: boolean };
  const pillars: Pillar[] = PILLAR_X.map((x) => {
    const col = glow(3, cWarm, 0), pl = glow(1, cWarm, 0), mi = glow(3, cWarm, 0), rg = glow(5, cWarm, 1.6);
    const c = new Mesh(own(new PlaneGeometry(1.6, 6.4)), col);
    c.position.set(x, 3.2, PILLAR_Z); c.renderOrder = 6;
    const m = new Mesh(own(new PlaneGeometry(1.6, 6.4)), mi);
    m.position.set(x, -3.2, PILLAR_Z); m.scale.y = -1; m.renderOrder = 0;
    const p = new Mesh(own(new PlaneGeometry(4.4, 4.4)), pl);
    p.rotation.x = -Math.PI / 2; p.position.set(x, 0.02, PILLAR_Z); p.renderOrder = 2;
    const r = new Mesh(own(new PlaneGeometry(9, 9)), rg);
    r.rotation.x = -Math.PI / 2; r.position.set(x, 0.03, PILLAR_Z); r.renderOrder = 2;
    rg.uniforms.uReveal.value = 0;
    scene.add(c, m, p, r);
    return { col, pool: pl, mirror: mi, ring: rg, hit: -10, armed: true };
  });

  // ---------- the chandelier's light: its heart, its candles, their reflection in the marble ----------
  const heartMat = glow(4, cWarm, 0);
  const heart = new Mesh(own(new PlaneGeometry(7, 7)), heartMat);
  heart.position.set(0, CH.y - 0.2, CH.z); heart.renderOrder = 6;
  const heartMirrorMat = own(heartMat.clone());
  const heartMirror = new Mesh(heart.geometry, heartMirrorMat);
  heartMirror.position.set(0, -(CH.y - 0.2), CH.z); heartMirror.renderOrder = 0;
  scene.add(heart, heartMirror);
  const candleGeo = own(new BufferGeometry());
  const candleSeed = new Float32Array(candles.length / 3).map(() => rnd());
  candleGeo.setAttribute('position', new BufferAttribute(new Float32Array(candles), 3));
  candleGeo.setAttribute('aSeed', new BufferAttribute(candleSeed, 1));
  const candleMat = own(new ShaderMaterial({
    vertexShader: sparkVertex, fragmentShader: sparkFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uColor: { value: cWarm.clone().multiplyScalar(2.2) }, uGain: { value: 0 }, uTime: kit.time, uSize: { value: 40 }, uTwinkle: { value: 0.35 } },
  }));
  const candlePts = new Points(candleGeo, candleMat);
  candlePts.frustumCulled = false; candlePts.renderOrder = 7;
  const candleMirror = new Points(candleGeo, candleMat);
  candleMirror.scale.y = -1; candleMirror.frustumCulled = false; candleMirror.renderOrder = 0;
  scene.add(candlePts, candleMirror);

  // ---------- dust in the shafts ----------
  const dustCount = 1600;
  const dPos = new Float32Array(dustCount * 3), dSeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dPos.set([(rnd() - 0.5) * SKY.x * 2.6, rnd() * HALL.ceil, SKY.z1 + 1 - rnd() * (SKY.z1 - SKY.z0 + 4)], i * 3);
    dSeed[i] = rnd();
  }
  const dustGeo = own(new BufferGeometry());
  dustGeo.setAttribute('position', new BufferAttribute(dPos, 3));
  dustGeo.setAttribute('aSeed', new BufferAttribute(dSeed, 1));
  const dustMat = own(new ShaderMaterial({
    vertexShader: dustVertex, fragmentShader: dustFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uColor: { value: cCool.clone().multiplyScalar(1.4) }, uTime: kit.time, uSize: { value: 60 }, uHeight: { value: HALL.ceil }, uGain: { value: 1 } },
  }));
  const dust = new Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  dust.renderOrder = 7;
  scene.add(dust);

  // =====================================================================================
  let seen = -1;                                                       // time the lobby was first drawn
  let firstFrame = true;
  const camPos = new Vector3(), camAim = new Vector3(), goalP = new Vector3(), goalT = new Vector3();
  const L = lens({ dof: 0.32, focus: 0.45, band: 0.3, warm: 0.62, streak: 0.55 });
  const rayAt = new Vector3(0, HALL.ceil + 0.1, (SKY.z0 + SKY.z1) / 2);

  const world: HotelWorld = {
    scene, camera, rays: { at: rayAt, on: 0 }, bloom: 0.9, exposure: 1.0, envIntensity: 0, lens: L,

    update(t, dt, view: HotelView) {
      const poster = hotel.poster === 'lobby';
      if (seen < 0) seen = t;
      lineMat.uniforms.uDraw.value = poster ? 1.001 : smooth(clamp((t - seen) / 3.2)) * 1.001;
      mirrorMat.uniforms.uDraw.value = lineMat.uniforms.uDraw.value;

      const staged = poster ? 1 : clamp(hotel.staged);
      const light = 0.55 + staged * 0.35;
      skylightMat.uniforms.uGain.value = 0.75 + staged * 0.8;
      shaftMats.forEach((m) => { m.uniforms.uGain.value = light; });
      poolMat.uniforms.uGain.value = 0.35 + staged * 0.35;
      dustMat.uniforms.uGain.value = 0.8 + staged * 0.5;
      world.rays!.on = (0.32 + staged * 0.3) * (poster ? 1 : smooth(clamp((t - seen) / 1.6)));

      // the pillars ARRIVE: each one pours down from the ceiling, lands — a ring of light runs out over the marble, the
      // pool flares and settles, the camera dips a little under the weight
      const lit = poster ? 3 : clamp(hotel.pillars, 0, 3);
      let dip = 0;
      pillars.forEach((p, i) => {
        const pour = poster ? 1 : smooth(clamp((lit - i) / 0.55));
        if (pour > 0.97 && p.armed) { p.armed = false; p.hit = t; }
        if (pour < 0.5) p.armed = true;
        const age = t - p.hit;
        const flash = age >= 0 && age < 1.6 ? Math.exp(-age * 3.2) : 0;
        p.col.uniforms.uReveal.value = pour;
        p.col.uniforms.uGain.value = (pour > 0 ? 1.35 : 0) * (1 + flash * 0.8);
        p.pool.uniforms.uGain.value = pour >= 0.97 ? 0.45 + flash * 1.4 : 0;
        p.mirror.uniforms.uGain.value = pour * 0.35;
        p.mirror.uniforms.uReveal.value = pour;
        p.ring.uniforms.uReveal.value = age >= 0 && age < 1.2 ? age / 1.2 : 0;
        dip += age >= 0 && age < 1 ? Math.exp(-age * 5) * Math.sin(age * 22) * 0.05 : 0;
      });
      // the chandelier glows with the hall: a little at first, fully when the staged line opens the skylight
      const ch = poster ? 1 : clamp(lit / 3) * 0.6 + staged * 0.4;
      heartMat.uniforms.uGain.value = 0.25 + ch * 0.75;
      heartMirrorMat.uniforms.uGain.value = (0.25 + ch * 0.75) * 0.3;
      candleMat.uniforms.uGain.value = 0.35 + ch * 0.9;
      floorMat.uniforms.uSheenOn.value = 0.4 + ch * 0.6;

      // the walk: in through the door, toward the pillars and the stairs
      // the walk in through the door, toward the pillars — then, with the staged line, a crane up toward the light
      const w = poster ? 0.55 : clamp(hotel.walk);
      const crane = poster ? 0.35 : smooth(staged);
      const compact = view.aspect < 0.85;
      goalP.set(Math.sin(w * Math.PI) * 0.6 * hotel.side, mix(1.6, 2.2, w) + crane * 2.6, mix(compact ? 11.5 : 9.5, compact ? 2.4 : 0.5, smooth(w)));
      goalT.set(0, mix(4.4, 5.2, w) + crane * 2.4, -20);
      const k = firstFrame || poster ? 1 : ease(dt, 0.45);
      firstFrame = false;
      camPos.lerp(goalP, k); camAim.lerp(goalT, k);
      const hh = handheld(t, poster ? 0 : 1);
      camera.position.set(camPos.x + hh.x * 0.06, camPos.y + hh.y * 0.04 + dip, camPos.z);
      camera.lookAt(camAim);
      camera.rotateZ(hh.roll * 0.005);
      camera.fov = compact ? 64 : 50;
      camera.aspect = view.aspect;
      camera.updateProjectionMatrix();
      sky.position.copy(camera.position);
      dustMat.uniforms.uSize.value = view.height * 0.016;
      candleMat.uniforms.uSize.value = view.height * 0.05;
    },

    dispose() {},
  };
  return world;
}
