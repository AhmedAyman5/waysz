/**
 * World "resort" of the act `hotel` — chapter 5 «نبدأ معك من حيث أنت»: ONE seaside resort through one day, in the
 * maquette's language (matte white plaster, brass bands, dark glass), at full scale on a real shore:
 *   dawn      a project on paper      — the first light, a rose-amber horizon, a few rooms still lit
 *   morning   pre-opening              — a high sun, crisp shadows of the palms on the white terraces, a bright sea
 *   sunset    opening & operation      — the sun low over the water, long shadows, its path of glitter, rooms waking
 *   night     repositioning            — the resort RE-LIT: a wave of light runs along the shore (windows, path lamps,
 *                                         the pool, the jetty), stars, the moon on the water
 * hotel.day (0…3) moves the light between the keyframes; hotel.stroll walks the camera along the shore.
 * Sky + sea: shaders/hotel-day.glsl.ts (one sky function, mirrored by the water). The sun is a directional light with a
 * real shadow map. Everything is our own geometry; every device gets all of it (quality policy).
 */
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry,
  DirectionalLight, DoubleSide, HemisphereLight, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh,
  MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Points, Quaternion, Scene, ShaderMaterial, SphereGeometry,
  TubeGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hotel } from '../bridge';
import type { HotelKit, HotelView, HotelWorld } from './hotel-kit';
import { clamp, ease, handheld, lens, mix, seeded, smooth } from './hotel-kit';
import { resortSkyFragment, resortSkyVertex, seaFragment, seaVertex } from '../shaders/hotel-day.glsl';
import { sparkFragment, sparkVertex, windowFragment, windowVertex } from '../shaders/hotel.glsl';

type Key = { el: number; az: number; zen: Color; hor: Color; sun: Color; sunI: number; hemi: number; wake: number; stars: number; exp: number; warm: number; streak: number };
const deg = Math.PI / 180;

export function createResortWorld(kit: HotelKit): HotelWorld {
  const { own, lin, linRoot } = kit;
  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, 0.1, 900);
  const rnd = seeded(23);

  // ---------- colours (semantic tokens, linear) ----------
  const cNavy = lin('--color-bg');
  const cSkyBlue = lin('--color-focus');
  const cInk = lin('--color-ink');
  const cGold = lin('--color-area-hotels');
  const cAmber = linRoot('--color-accent');
  const cWarm = linRoot('--color-accent', ['--color-area-hotels', 55]);
  const cWhite = lin('--color-ink', ['--color-area-hotels', 90]);
  const cBrass = lin('--color-area-hotels', ['--color-bg', 78]);
  const cSand = lin('--color-area-hotels', ['--color-ink', 42]).multiplyScalar(0.9);   // pale gold sand, a step below the white
  const mixC = (a: Color, b: Color, t: number, k = 1) => a.clone().lerp(b, t).multiplyScalar(k);

  // the four keyframes of the day (sun elevation / azimuth in degrees; azimuth + = away from the text side)
  const KEYS: Key[] = [
    { el: 3, az: 6, zen: mixC(cNavy, cSkyBlue, 0.35, 0.55), hor: mixC(cAmber, cInk, 0.4, 0.62), sun: mixC(cAmber, cInk, 0.3, 1.6), sunI: 1.1, hemi: 0.4, wake: 0.22, stars: 0.2, exp: 0.92, warm: 0.7, streak: 0.6 },
    { el: 30, az: 14, zen: mixC(cSkyBlue, cNavy, 0.18, 0.8), hor: mixC(cInk, cSkyBlue, 0.4, 0.8), sun: mixC(cInk, cGold, 0.25, 2.0), sunI: 1.7, hemi: 0.55, wake: 0, stars: 0, exp: 0.82, warm: 0.45, streak: 0.25 },
    { el: 2.2, az: 16, zen: mixC(cNavy, cSkyBlue, 0.4, 0.6), hor: mixC(cAmber, cGold, 0.2, 1.25), sun: mixC(cAmber, cGold, 0.12, 3.0), sunI: 1.6, hemi: 0.4, wake: 0.55, stars: 0.05, exp: 0.95, warm: 0.85, streak: 0.9 },
    { el: -14, az: 16, zen: mixC(cNavy, cSkyBlue, 0.1, 0.4), hor: mixC(cNavy, cSkyBlue, 0.3, 0.6), sun: mixC(cAmber, cGold, 0.3, 0.6), sunI: 0, hemi: 0.14, wake: 1, stars: 1, exp: 1.12, warm: 0.6, streak: 0.7 },
  ];

  // ---------- sky ----------
  const skyU = {
    uZenith: { value: new Color() }, uHorizon: { value: new Color() }, uSunColor: { value: new Color() }, uMoonColor: { value: mixC(cInk, cSkyBlue, 0.15, 1.2) },
    uSunDir: { value: new Vector3(0, 0.1, -1) }, uMoonDir: { value: new Vector3(0.3, 0.32, -1).normalize() },
    uStars: { value: 0 }, uMoon: { value: 0 }, uSunUp: { value: 1 }, uTime: kit.time, uSkyTime: kit.time, uCloud: { value: new Color() },
  };
  const skyMat = own(new ShaderMaterial({ vertexShader: resortSkyVertex, fragmentShader: resortSkyFragment, side: BackSide, depthWrite: false, depthTest: false, uniforms: skyU }));
  const sky = new Mesh(own(new SphereGeometry(600, 48, 24)), skyMat);
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);

  // ---------- the sea ----------
  const seaMat = own(new ShaderMaterial({
    vertexShader: seaVertex, fragmentShader: seaFragment,
    uniforms: {
      ...skyU,
      uDeep: { value: mixC(cNavy, cSkyBlue, 0.3, 0.5) }, uShelf: { value: mixC(cSkyBlue, cInk, 0.35, 0.6) }, uFoam: { value: cInk.clone() },
      uLights: { value: cWarm.clone().multiplyScalar(1.4) }, uNightLights: { value: 0 },
    },
  }));
  const sea = new Mesh(own(new PlaneGeometry(900, 500, 1, 1)), seaMat);
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0, -248);
  scene.add(sea);

  // ---------- light ----------
  const sun = new DirectionalLight(new Color(), 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 80 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const moonLight = new DirectionalLight(mixC(cSkyBlue, cInk, 0.5), 0);
  const hemi = new HemisphereLight(new Color(), cSand.clone().multiplyScalar(0.4), 0.6);
  scene.add(sun, sun.target, moonLight, hemi);

  // ---------- the land: a white plaster shore that slopes into the sea, a terrace above the beach ----------
  const landGeo = own(new PlaneGeometry(80, 40, 160, 80));
  landGeo.rotateX(-Math.PI / 2);
  const lp = landGeo.attributes.position as BufferAttribute;
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getZ(i) + 19;                        // z from −1 (under water) to 39
    const beach = smooth(clamp((z + 0.8) / 3.2)) * 0.32 - 0.08;
    const terrace = smooth(clamp((z - 2.8) / 0.5)) * 0.3;               // the terrace's step above the beach
    lp.setY(i, beach + terrace + Math.sin(x * 0.23) * 0.03 * clamp(z - 6));
    lp.setZ(i, z);
  }
  landGeo.computeVertexNormals();
  const plaster = own(new MeshStandardMaterial({ color: cSand, roughness: 0.9, metalness: 0, envMapIntensity: 0.35 }));
  const land = new Mesh(landGeo, plaster);
  land.receiveShadow = true;
  scene.add(land);

  // ---------- the resort: villas along the terrace, a clubhouse with its pool, a jetty ----------
  const white = own(new MeshStandardMaterial({ color: cWhite, roughness: 0.78, metalness: 0, envMapIntensity: 0.45 }));
  const brass = own(new MeshStandardMaterial({ color: cBrass, roughness: 0.32, metalness: 1, envMapIntensity: 1.1 }));
  const unit = own(new BoxGeometry(1, 1, 1));
  type Box = { p: [number, number, number]; s: [number, number, number]; ry?: number; brass?: boolean };
  const boxes: Box[] = [];
  const wins: { x: number; y: number; z: number; w: number; h: number; ry: number }[] = [];   // ry = the way it faces
  const glazing = (cx: number, cz: number, y: number, n: number, gap: number, w: number, h: number, ry: number, depth: number) => {
    for (let k = 0; k < n; k++) {
      const u = (k - (n - 1) / 2) * gap;
      const nx = Math.sin(ry), nz = Math.cos(ry);                     // the face's normal
      wins.push({ x: cx + u * nz + nx * (depth + 0.004), y, z: cz - u * nx + nz * (depth + 0.004), w, h, ry });
    }
  };
  const villaX = [-11, -8.2, -5.4, 5.6, 8.4, 11.2];
  const Y0 = 0.54;                                                     // terrace height
  villaX.forEach((x, i) => {
    const z = 4.6 + (i % 2) * 0.9, ry = (x < 0 ? 1 : -1) * 0.12;
    boxes.push({ p: [x, Y0 + 0.36, z], s: [1.8, 0.72, 1.3], ry });
    boxes.push({ p: [x, Y0 + 0.77, z + 0.05], s: [2.2, 0.08, 1.7], ry });                  // the roof slab, overhanging
    boxes.push({ p: [x, Y0 + 0.72, z + 0.05], s: [2.22, 0.025, 1.72], ry, brass: true });  // its brass band
    glazing(x, z, Y0 + 0.36, 3, 0.52, 0.4, 0.5, Math.PI + ry, 0.65);    // to the sea
    glazing(x, z, Y0 + 0.36, 3, 0.52, 0.36, 0.42, ry, 0.65);            // to the gardens (the camera's side)
  });
  // the clubhouse: two levels, a long brass-banded roof, glass all along the sea front
  boxes.push({ p: [0, Y0 + 0.5, 6.4], s: [5.6, 1.0, 2.2] }, { p: [0.4, Y0 + 1.25, 6.7], s: [3.4, 0.5, 1.6] });
  boxes.push({ p: [0, Y0 + 1.04, 6.4], s: [6.0, 0.08, 2.6] }, { p: [0, Y0 + 1.0, 6.4], s: [6.02, 0.025, 2.62], brass: true });
  boxes.push({ p: [0.4, Y0 + 1.54, 6.7], s: [3.8, 0.07, 2.0] }, { p: [0.4, Y0 + 1.5, 6.7], s: [3.82, 0.02, 2.02], brass: true });
  glazing(0, 6.4, Y0 + 0.46, 9, 0.6, 0.48, 0.7, Math.PI, 1.1);
  glazing(0, 6.4, Y0 + 0.46, 9, 0.6, 0.44, 0.6, 0, 1.1);
  glazing(0.4, 6.7, Y0 + 1.24, 5, 0.6, 0.44, 0.36, Math.PI, 0.8);
  glazing(0.4, 6.7, Y0 + 1.24, 5, 0.6, 0.44, 0.36, 0, 0.8);
  // the pool deck and its rim, before the clubhouse
  boxes.push({ p: [0, Y0 + 0.02, 3.6], s: [4.6, 0.06, 2.0] });
  // the jetty: a white deck on brass posts, out over the water
  const JX = 3.4;
  for (let k = 0; k < 9; k++) {
    boxes.push({ p: [JX, 0.36, 1.2 - k * 1.15], s: [0.9, 0.06, 1.12] });
    if (k % 2 === 0) for (const sx of [-1, 1]) boxes.push({ p: [JX + sx * 0.42, 0.16, 1.2 - k * 1.15], s: [0.06, 0.6, 0.06], brass: true });
  }
  boxes.push({ p: [JX, 0.38, -9.6], s: [2.2, 0.06, 1.6] });            // its platform at the end
  const whiteBoxes = boxes.filter((b) => !b.brass), brassBoxes = boxes.filter((b) => b.brass);
  const place = (mesh: InstancedMesh, list: Box[]) => {
    const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0);
    list.forEach((b, i) => mesh.setMatrixAt(i, m.compose(new Vector3(...b.p), q.setFromAxisAngle(up, b.ry ?? 0), new Vector3(...b.s))));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  };
  place(new InstancedMesh(unit, white, whiteBoxes.length), whiteBoxes);
  place(new InstancedMesh(unit, brass, brassBoxes.length), brassBoxes);

  // the pool: still water that mirrors the sky by day and glows from below at night
  const poolMat = own(new MeshStandardMaterial({ color: mixC(cSkyBlue, cInk, 0.35), roughness: 0.05, metalness: 0.1, envMapIntensity: 1.4, emissive: mixC(cSkyBlue, cInk, 0.2), emissiveIntensity: 0 }));
  const pool = new Mesh(own(new PlaneGeometry(3.6, 1.3)), poolMat);
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, Y0 + 0.056, 3.6);
  scene.add(pool);

  // the windows: the maquette's own shader (curtains, warm rooms); their "level" is where they stand along the shore,
  // so at night the light runs along the resort from one end to the other — the resort re-lit
  const winMat = own(new ShaderMaterial({
    vertexShader: windowVertex, fragmentShader: windowFragment,
    uniforms: {
      uWake: { value: 0 }, uWarm: { value: cWarm }, uWhite: { value: lin('--color-ink', ['--color-area-hotels', 70]) },
      uGlass: { value: cNavy.clone().multiplyScalar(0.5) }, uSky: { value: mixC(cSkyBlue, cNavy, 0.4, 0.4) }, uFrame: { value: cNavy.clone().multiplyScalar(0.35) },
    },
  }));
  const winGeo = own(new PlaneGeometry(1, 1));
  const xs = wins.map((w) => w.x), x0 = Math.min(...xs), x1 = Math.max(...xs);
  winGeo.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from(wins, () => rnd()), 1));
  winGeo.setAttribute('aLevel', new InstancedBufferAttribute(Float32Array.from(wins, (w) => (hotel.side > 0 ? w.x - x0 : x1 - w.x) / (x1 - x0)), 1));
  winGeo.setAttribute('aFirst', new InstancedBufferAttribute(new Float32Array(wins.length), 1));
  const winMesh = new InstancedMesh(winGeo, winMat, wins.length);
  {
    const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0);
    wins.forEach((w, i) => winMesh.setMatrixAt(i, m.compose(new Vector3(w.x, w.y, w.z), q.setFromAxisAngle(up, w.ry), new Vector3(w.w, w.h, 1))));
  }
  winMesh.frustumCulled = false;
  scene.add(winMesh);

  // ---------- palms: brass-ringed white trunks, long fronds — the maquette's trees ----------
  const palmGeo = (() => {
    const parts: BufferGeometry[] = [];
    const curve = new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(0.08, 0.9, 0.02), new Vector3(0.28, 1.8, 0.05), new Vector3(0.55, 2.55, 0.08)]);
    const trunk = new TubeGeometry(curve, 24, 0.055, 7, false);
    parts.push(trunk);
    const top = curve.getPoint(1);
    for (let f = 0; f < 14; f++) {
      const a = (f / 14) * Math.PI * 2 + rnd() * 0.3, len = 0.95 + rnd() * 0.4, droop = 0.7 + rnd() * 0.4;
      const pos: number[] = [], idx: number[] = [];
      const steps = 12;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps, w = Math.sin(Math.PI * Math.min(t * 1.1, 1)) * 0.24 * (1 - t * 0.35);
        const r = t * len, y = Math.sin(t * Math.PI * 0.55) * 0.35 - t * t * droop;
        const cx = top.x + Math.cos(a) * r, cz = top.z + Math.sin(a) * r, cy = top.y + y;
        const nx = -Math.sin(a) * w, nz = Math.cos(a) * w;
        pos.push(cx - nx, cy - w * 0.25, cz - nz, cx, cy + 0.02, cz, cx + nx, cy - w * 0.25, cz + nz);
        if (k < steps) { const b = k * 3; idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5); }
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      parts.push(g.toNonIndexed());
    }
    const flat = parts.map((p) => {
      const g = p.index ? p.toNonIndexed() : p;
      for (const name of Object.keys(g.attributes)) if (name !== 'position') g.deleteAttribute(name);   // same attributes for all
      return g;
    });
    const merged = mergeGeometries(flat, false)!;
    merged.computeVertexNormals();
    parts.forEach((p) => p.dispose());
    return own(merged);
  })();
  const palmMat = own(new MeshStandardMaterial({ color: cWhite, roughness: 0.85, metalness: 0, side: DoubleSide, envMapIntensity: 0.4 }));
  const PALMS: [number, number, number, number][] = [];               // x, z, scale, turn
  for (let i = 0; i < 18; i++) {
    const x = -14 + i * 1.65 + (rnd() - 0.5) * 0.9;
    if (Math.abs(x - JX) < 0.8) continue;
    PALMS.push([x, 1.6 + rnd() * 1.3 + (Math.abs(x) < 3 ? 0.4 : 0), 0.85 + rnd() * 0.45, rnd() * Math.PI * 2]);
  }
  const palms = new InstancedMesh(palmGeo, palmMat, PALMS.length);
  palms.castShadow = palms.receiveShadow = true;
  palms.frustumCulled = false;
  scene.add(palms);
  const ringGeo = own(new CylinderGeometry(0.075, 0.075, 0.05, 10));
  const rings = new InstancedMesh(ringGeo, brass, PALMS.length);
  rings.frustumCulled = false;
  scene.add(rings);
  const pm = new Matrix4(), pq = new Quaternion(), pe = new Vector3(), ps = new Vector3(), up = new Vector3(0, 1, 0), tilt = new Quaternion(), ax = new Vector3();
  const setPalms = (t: number, wind: number) => {
    PALMS.forEach(([x, z, s, turn], i) => {
      const yAt = 0.24 + smooth(clamp((z - 2.8) / 0.5)) * 0.3;
      pq.setFromAxisAngle(up, turn);
      ax.set(Math.cos(turn), 0, Math.sin(turn));
      tilt.setFromAxisAngle(ax, Math.sin(t * 0.9 + i * 1.3) * 0.02 * wind);
      pq.premultiply(tilt);
      palms.setMatrixAt(i, pm.compose(pe.set(x, yAt, z), pq, ps.setScalar(s)));
      rings.setMatrixAt(i, pm.compose(pe.set(x, yAt + 0.4 * s, z), pq, ps.setScalar(s)));
    });
    palms.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
  };
  setPalms(0, 0);

  // ---------- the night's lamps: along the paths, on the jetty, round the pool ----------
  const lamps: number[] = [], lampSeed: number[] = [];
  for (let x = -13; x <= 13; x += 1.3) { lamps.push(x + (rnd() - 0.5) * 0.3, 0.62, 3.1 + (rnd() - 0.5) * 0.2); lampSeed.push(rnd()); }
  for (let k = 0; k < 9; k += 2) for (const sx of [-1, 1]) { lamps.push(JX + sx * 0.42, 0.52, 1.2 - k * 1.15); lampSeed.push(rnd()); }
  for (let k = 0; k < 6; k++) { lamps.push(-1.8 + k * 0.72, Y0 + 0.12, 2.55); lampSeed.push(rnd()); }
  const lampGeo = own(new BufferGeometry());
  lampGeo.setAttribute('position', new BufferAttribute(new Float32Array(lamps), 3));
  lampGeo.setAttribute('aSeed', new BufferAttribute(new Float32Array(lampSeed), 1));
  const lampMat = own(new ShaderMaterial({
    vertexShader: sparkVertex, fragmentShader: sparkFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uColor: { value: cWarm.clone().multiplyScalar(3) }, uGain: { value: 0 }, uTime: kit.time, uSize: { value: 40 }, uTwinkle: { value: 0.15 } },
  }));
  const lampPts = new Points(lampGeo, lampMat);
  lampPts.frustumCulled = false; lampPts.renderOrder = 5;
  scene.add(lampPts);

  // =====================================================================================
  const camPos = new Vector3(), camAim = new Vector3(), goalP = new Vector3(), goalT = new Vector3();
  const sunDir = new Vector3();
  const L = lens({ dof: 0.3, band: 0.2, warm: 0.6, streak: 0.5 });
  let first = true;
  const lerpKey = (d: number) => {
    const i = Math.min(Math.floor(d), 2), f = smooth(clamp(d - i));
    const A = KEYS[i], B = KEYS[i + 1];
    return {
      el: mix(A.el, B.el, f), az: mix(A.az, B.az, f), sunI: mix(A.sunI, B.sunI, f), hemi: mix(A.hemi, B.hemi, f),
      wake: mix(A.wake, B.wake, f), stars: mix(A.stars, B.stars, f), exp: mix(A.exp, B.exp, f), warm: mix(A.warm, B.warm, f),
      streak: mix(A.streak, B.streak, f), A, B, f,
    };
  };

  const world: HotelWorld = {
    scene, camera, rays: null, bloom: 0.85, exposure: 1, envIntensity: 0.35, lens: L,

    update(t, dt, view: HotelView) {
      const poster = hotel.poster;
      const posterDay = poster === 'dawn' ? 0 : poster === 'morning' ? 1 : poster === 'sunset' ? 2 : poster === 'night' ? 3 : -1;
      const day = posterDay >= 0 ? posterDay : clamp(hotel.day, 0, 3);
      const k = lerpKey(day);
      skyU.uZenith.value.copy(k.A.zen).lerp(k.B.zen, k.f);
      skyU.uHorizon.value.copy(k.A.hor).lerp(k.B.hor, k.f);
      skyU.uSunColor.value.copy(k.A.sun).lerp(k.B.sun, k.f);
      skyU.uCloud.value.copy(skyU.uZenith.value).lerp(skyU.uHorizon.value, 0.55).multiplyScalar(0.85);
      const side = hotel.side;
      sunDir.set(Math.sin(k.az * deg) * Math.cos(k.el * deg) * side, Math.sin(k.el * deg), -Math.cos(k.az * deg) * Math.cos(k.el * deg)).normalize();
      skyU.uSunDir.value.copy(sunDir);
      const up = smooth(clamp((k.el + 4) / 8));                       // the sun above the horizon
      skyU.uSunUp.value = up;
      skyU.uStars.value = k.stars;
      skyU.uMoon.value = smooth(clamp(day - 2.2));
      skyU.uMoonDir.value.set(0.42 * side, 0.3, -1).normalize();

      sun.color.copy(skyU.uSunColor.value).multiplyScalar(1 / Math.max(skyU.uSunColor.value.r, skyU.uSunColor.value.g, skyU.uSunColor.value.b, 0.01));
      sun.intensity = k.sunI * up;
      sun.position.copy(sunDir).multiplyScalar(40).add(sun.target.position);
      moonLight.position.copy(skyU.uMoonDir.value).multiplyScalar(40);
      moonLight.intensity = skyU.uMoon.value * 0.5;
      hemi.color.copy(skyU.uZenith.value).lerp(skyU.uHorizon.value, 0.4);
      hemi.intensity = k.hemi;
      world.envIntensity = mix(0.08, 0.4, up);
      world.exposure = k.exp;

      // the light of the resort: rooms, lamps, the pool, the lights on the water
      const night = smooth(clamp(day - 2.15) / 0.85);
      winMat.uniforms.uWake.value = k.wake;
      lampMat.uniforms.uGain.value = night * 1.1 + smooth(clamp(day - 1.7)) * 0.25 * (1 - night);
      poolMat.emissiveIntensity = night * 2.4;
      seaMat.uniforms.uNightLights.value = night;
      setPalms(t, 1);

      // the camera strolls along the shore, low and calm; the pointer leans it a little
      const s = posterDay >= 0 ? [0.1, 0.4, 0.7, 0.95][posterDay] : clamp(hotel.stroll);
      const compact = view.aspect < 0.9;
      const px = hotel.pointer.on && !compact ? hotel.pointer.x : 0;
      // from the gardens behind the resort, over its roofs, out to the sea and the sun
      // (portrait screens: further back and higher, the picture lifted into the upper part — the words are below it)
      goalP.set(side * mix(-4.5, 4.5, s) * (compact ? 0.4 : 1) + px * 0.5, compact ? 7 : 6.4, compact ? 30 : 19.5);
      goalT.set(side * mix(-2.4, 3.2, s) * (compact ? 0.4 : 1) + side * (compact ? 0 : 2.4), compact ? 0 : 1.6, compact ? -6 : -10);
      const kc = first || posterDay >= 0 ? 1 : ease(dt, 0.6);
      first = false;
      camPos.lerp(goalP, kc); camAim.lerp(goalT, kc);
      const hh = handheld(t, posterDay >= 0 ? 0 : 1);
      camera.position.set(camPos.x + hh.x * 0.04, camPos.y + hh.y * 0.03, camPos.z);
      camera.lookAt(camAim);
      camera.rotateZ(hh.roll * 0.004);
      camera.fov = compact ? 46 : 36;
      camera.aspect = view.aspect;
      camera.setViewOffset(view.width, view.height, 0, compact ? 0.2 * view.height : 0, view.width, view.height);
      sky.position.copy(camera.position);
      sun.target.position.set(camPos.x * 0.5, 0, 3);
      sun.target.updateMatrixWorld();
      lampMat.uniforms.uSize.value = view.height * 0.05;

      L.focus = compact ? 0.62 : 0.4; L.band = compact ? 0.22 : 0.3;
      L.warm = k.warm; L.streak = k.streak; L.dof = 0.4;
    },

    dispose() { sun.shadow.map?.dispose(); },
  };
  return world;
}
