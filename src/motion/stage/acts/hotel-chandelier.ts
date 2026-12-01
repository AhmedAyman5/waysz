/**
 * World "chandelier" of the act `hotel` — chapter 7 «ماذا تكسب حين تسلّمنا مفتاح فندقك؟»: a great crystal chandelier in a
 * dark ballroom, seen from below. Six tiers on brass rings round a turned brass column; from each ring hang strands of
 * crystal drops and swags of beads — several thousand instances (one draw), each swinging on its own anchor in the
 * vertex shader (shaders/hotel-suite.glsl.ts). Each gain lights ONE tier (hotel.tiers 0…6, the top first): its candles
 * come on, its crystals catch fire. The pointer (a finger: a drag) moves through it — the crystals near it swing away and
 * ring down, flashing as they turn (hotel.touch). Behind: a ballroom's far lights as bokeh. Every device gets all of it.
 */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CylinderGeometry, Group, InstancedBufferAttribute,
  InstancedBufferGeometry, LatheGeometry, Mesh, MeshStandardMaterial, OctahedronGeometry, PerspectiveCamera, Plane, PointLight,
  Points, Raycaster, Scene, ShaderMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three';
import { hotel, HOTEL_TIERS } from '../bridge';
import type { HotelKit, HotelView, HotelWorld } from './hotel-kit';
import { clamp, ease, handheld, lens, mix, seeded, smooth } from './hotel-kit';
import { crystalFragment, crystalVertex } from '../shaders/hotel-suite.glsl';
import { skyFragment, skyVertex, sparkFragment, sparkVertex } from '../shaders/hotel.glsl';

// the six tiers, top to bottom: ring radius, height
const TIERS: [number, number][] = [[0.6, 2.7], [1.05, 2.05], [1.5, 1.35], [1.85, 0.6], [1.55, -0.15], [0.95, -0.85]];

export function createChandelierWorld(kit: HotelKit): HotelWorld {
  const { own, lin, linRoot } = kit;
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.05, 200);
  const rnd = seeded(77);
  const cNavy = lin('--color-bg');
  const cGold = lin('--color-area-hotels');
  const cWarm = linRoot('--color-accent', ['--color-area-hotels', 45]);
  const cCool = lin('--color-ink', ['--color-focus', 80]);

  // ---------- the ballroom: dark, warm high up, far lights as bokeh ----------
  const roomMat = own(new ShaderMaterial({
    vertexShader: skyVertex, fragmentShader: skyFragment, side: BackSide, depthWrite: false, depthTest: false,
    uniforms: {
      uRoom: { value: cNavy.clone().multiplyScalar(0.12).lerp(cWarm, 0.03) }, uLamp: { value: cWarm }, uLampDir: { value: new Vector3(0, 1, 0) },
      uTop: { value: cNavy }, uLow: { value: cNavy }, uOpen: { value: 0 }, uTime: kit.time,
      uDusk: { value: 0 }, uNight: { value: 0 }, uHorizon: { value: cNavy }, uCity: { value: cNavy },
    },
  }));
  const room = new Mesh(own(new SphereGeometry(90, 24, 12)), roomMat);
  room.renderOrder = -10; room.frustumCulled = false;
  scene.add(room);
  const far: number[] = [], farSeed: number[] = [];
  for (let i = 0; i < 140; i++) {
    const a = rnd() * Math.PI * 2, r = 16 + rnd() * 14;
    far.push(Math.cos(a) * r, -1 + rnd() * 9, Math.sin(a) * r - 6);
    farSeed.push(rnd());
  }
  const farGeo = own(new BufferGeometry());
  farGeo.setAttribute('position', new BufferAttribute(new Float32Array(far), 3));
  farGeo.setAttribute('aSeed', new BufferAttribute(new Float32Array(farSeed), 1));
  const farMat = own(new ShaderMaterial({
    vertexShader: sparkVertex, fragmentShader: sparkFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uColor: { value: cWarm.clone().multiplyScalar(0.5) }, uGain: { value: 0.6 }, uTime: kit.time, uSize: { value: 300 }, uTwinkle: { value: 0.3 } },
  }));
  const farPts = new Points(farGeo, farMat);
  farPts.frustumCulled = false; farPts.renderOrder = -5;
  scene.add(farPts);

  // ---------- the brass frame: a turned column, six rings, arms, candle cups ----------
  const brass = own(new MeshStandardMaterial({ color: cGold.clone().multiplyScalar(0.85), roughness: 0.28, metalness: 1, envMapIntensity: 1.3 }));
  const frame = new Group();
  scene.add(frame);
  const profile: Vector2[] = [];
  const prof = [[0.0, 3.9], [0.05, 3.9], [0.05, 3.2], [0.14, 3.05], [0.08, 2.85], [0.2, 2.5], [0.09, 2.1], [0.24, 1.6], [0.1, 1.0], [0.3, 0.4], [0.12, -0.3], [0.22, -0.9], [0.06, -1.3], [0.1, -1.45], [0.0, -1.6]];
  prof.forEach(([r, y]) => profile.push(new Vector2(r, y)));
  frame.add(new Mesh(own(new LatheGeometry(profile.reverse(), 32)), brass));
  const chain = new Mesh(own(new CylinderGeometry(0.02, 0.02, 12, 6)), brass);
  chain.position.y = 3.9 + 6;
  frame.add(chain);
  const armGeo = own(new CylinderGeometry(0.012, 0.012, 1, 6));
  const cupGeo = own(new CylinderGeometry(0.035, 0.02, 0.06, 10));
  const candles: number[] = [], candleTier: number[] = [], candleSeed: number[] = [];
  TIERS.forEach(([r, y], t) => {
    const ring = new Mesh(own(new TorusGeometry(r, 0.022, 8, 96)), brass);
    ring.rotation.x = Math.PI / 2; ring.position.y = y;
    frame.add(ring);
    const arms = Math.round(r * 6) + 4;
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + t * 0.4;
      const end = new Vector3(Math.cos(a) * r, y + 0.02, Math.sin(a) * r), start = new Vector3(0, y + 0.25, 0);
      const arm = new Mesh(armGeo, brass);
      arm.position.copy(start).add(end).multiplyScalar(0.5);
      arm.scale.y = start.distanceTo(end);
      arm.lookAt(end); arm.rotateX(Math.PI / 2);
      frame.add(arm);
      const cup = new Mesh(cupGeo, brass);
      cup.position.set(end.x, y + 0.05, end.z);
      frame.add(cup);
      candles.push(end.x, y + 0.13, end.z); candleTier.push(t); candleSeed.push(rnd());
    }
  });

  // ---------- the crystals: strands of drops from every ring, swags of beads between them, a cascade inside ----------
  const anchor: number[] = [], drop: number[] = [], seed: number[] = [], tier: number[] = [], size: number[] = [];
  const add = (x: number, y: number, z: number, d: number, s: number, t: number) => { anchor.push(x, y, z); drop.push(d); seed.push(rnd()); tier.push(t); size.push(s); };
  TIERS.forEach(([r, y], t) => {
    const strands = Math.round(r * 34);
    for (let i = 0; i < strands; i++) {
      const a = (i / strands) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      const n = 4 + Math.round(rnd() * 3) + (t === 3 ? 2 : 0);
      for (let k = 0; k < n; k++) add(x, y - 0.02, z, 0.05 + k * 0.085, k === n - 1 ? 0.045 : 0.022, t);
      // a swag of beads to the next strand: a sagging curve
      const a2 = ((i + 1) / strands) * Math.PI * 2;
      for (let k = 1; k < 6; k++) {
        const u = k / 6, aa = mix(a, a2, u), sag = Math.sin(u * Math.PI) * 0.16;
        add(Math.cos(aa) * r * 1.005, y - 0.03, Math.sin(aa) * r * 1.005, 0.02 + sag, 0.014, t);
      }
    }
  });
  for (let i = 0; i < 90; i++) {                                      // the cascade round the column, from the top ring down
    const a = rnd() * Math.PI * 2, r = 0.25 + rnd() * 0.45;
    const n = 8 + Math.round(rnd() * 8);
    for (let k = 0; k < n; k++) add(Math.cos(a) * r, 2.6, Math.sin(a) * r, 0.1 + k * 0.17, k === n - 1 ? 0.04 : 0.02, Math.min(Math.floor((k / n) * 4) + 1, 5));
  }
  const gemGeo = own(new InstancedBufferGeometry());
  const oct = new OctahedronGeometry(1, 0);
  gemGeo.index = oct.index;
  gemGeo.setAttribute('position', oct.getAttribute('position'));
  gemGeo.setAttribute('aAnchor', new InstancedBufferAttribute(new Float32Array(anchor), 3));
  gemGeo.setAttribute('aDrop', new InstancedBufferAttribute(new Float32Array(drop), 1));
  gemGeo.setAttribute('aSeed', new InstancedBufferAttribute(new Float32Array(seed), 1));
  gemGeo.setAttribute('aTier', new InstancedBufferAttribute(new Float32Array(tier), 1));
  gemGeo.setAttribute('aSize', new InstancedBufferAttribute(new Float32Array(size), 1));
  gemGeo.instanceCount = drop.length;
  const L0 = new Vector3(0.4, 0.7, 0.6).normalize(), L1 = new Vector3(-0.6, 0.4, 0.7).normalize(), L2 = new Vector3(0.1, -0.2, 1).normalize(), L3 = new Vector3(-0.3, 0.9, -0.3).normalize();
  const lit = new Array(HOTEL_TIERS).fill(0);
  const gemMat = own(new ShaderMaterial({
    vertexShader: crystalVertex, fragmentShader: crystalFragment,
    uniforms: {
      uTime: kit.time, uPush: { value: 0 }, uPointer: { value: new Vector3(99, 99, 99) }, uLit: { value: lit },
      uWarm: { value: cWarm }, uCool: { value: cCool }, uDark: { value: cNavy.clone().multiplyScalar(0.18) }, uGlint: { value: cWarm.clone().lerp(lin('--color-ink'), 0.6) },
      uL0: { value: L0 }, uL1: { value: L1 }, uL2: { value: L2 }, uL3: { value: L3 },
    },
  }));
  const gems = new Mesh(gemGeo, gemMat);
  gems.frustumCulled = false;
  scene.add(gems);

  // the candles: their flames (points) and a warm light for the brass
  const candleGeo = own(new BufferGeometry());
  candleGeo.setAttribute('position', new BufferAttribute(new Float32Array(candles), 3));
  candleGeo.setAttribute('aSeed', new BufferAttribute(new Float32Array(candleSeed), 1));
  const candleTiers = Float32Array.from(candleTier);
  const flameGain = new Float32Array(candleTier.length);
  candleGeo.setAttribute('aGain', new BufferAttribute(flameGain, 1));
  const candleMat = own(new ShaderMaterial({
    vertexShader: sparkVertex.replace('attribute float aSeed;', 'attribute float aSeed;\nattribute float aGain;').replace('vA = mix(', 'vA = aGain * mix('),
    fragmentShader: sparkFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uColor: { value: cWarm.clone().multiplyScalar(3) }, uGain: { value: 1 }, uTime: kit.time, uSize: { value: 30 }, uTwinkle: { value: 0.3 } },
  }));
  const flames = new Points(candleGeo, candleMat);
  flames.frustumCulled = false; flames.renderOrder = 5;
  scene.add(flames);
  const heart = new PointLight(cWarm, 0, 9, 1.6);
  heart.position.set(0, 1.0, 0.6);
  const key = new PointLight(cCool, 6, 14, 2);
  key.position.set(3, 5, 5);
  scene.add(heart, key);

  // =====================================================================================
  const ray = new Raycaster(), plane = new Plane(new Vector3(0, 0, 1), 0), hit = new Vector3(), ndc = new Vector2();
  const camPos = new Vector3(), camAim = new Vector3(), goalP = new Vector3(), goalT = new Vector3();
  const L = lens({ dof: 0.55, focus: 0.55, band: 0.26, warm: 0.7, streak: 0.95 });
  let push = 0, first = true;

  const world: HotelWorld = {
    scene, camera, rays: null, bloom: 1.1, exposure: 1.0, envIntensity: 0.6, lens: L,

    update(t, dt, view: HotelView) {
      const poster = hotel.poster === 'chandelier';
      const tiers = poster ? HOTEL_TIERS : clamp(hotel.tiers, 0, HOTEL_TIERS);
      let sum = 0;
      for (let i = 0; i < HOTEL_TIERS; i++) { lit[i] = smooth(clamp(tiers - i)); sum += lit[i]; }
      for (let i = 0; i < flameGain.length; i++) flameGain[i] = lit[candleTiers[i]];
      candleGeo.attributes.aGain.needsUpdate = true;
      heart.intensity = sum * 2.2;

      // the camera: below and before it, a slow turn as the tiers light, a little higher at the end
      const compact = view.aspect < 0.85;
      const k6 = tiers / HOTEL_TIERS;
      const ang = (poster ? 0.15 : -0.25 + k6 * 0.5 + Math.sin(t * 0.05) * 0.05) * hotel.side;
      const dist = compact ? 10.5 : 8.2;
      goalP.set(Math.sin(ang) * dist, mix(-1.6, -0.6, k6), Math.cos(ang) * dist);
      goalT.set(compact ? 0 : -hotel.side * 0.0, mix(1.25, 1.05, k6), 0);
      const kc = first || poster ? 1 : ease(dt, 0.6);
      first = false;
      camPos.lerp(goalP, kc); camAim.lerp(goalT, kc);
      const hh = handheld(t, poster ? 0 : 1);
      camera.position.set(camPos.x + hh.x * 0.04, camPos.y + hh.y * 0.03, camPos.z);
      camera.lookAt(camAim);
      camera.rotateZ(hh.roll * 0.004);
      camera.fov = compact ? 50 : 42;
      camera.aspect = view.aspect;
      // wide screens: the chandelier stands away from the words (the text is on the reading side)
      camera.setViewOffset(view.width, view.height, compact ? 0 : -0.2 * hotel.side * view.width, compact ? 0.16 * view.height : 0, view.width, view.height);
      room.position.copy(camera.position);

      // the pointer moves through it: where it meets the chandelier's plane, and how fast it moves (rings down)
      const touch = hotel.touch;
      if (touch.on) {
        camera.updateMatrixWorld();
        ndc.set(touch.x, touch.y);
        ray.setFromCamera(ndc, camera);
        plane.normal.copy(camera.position).setY(0).normalize();
        if (ray.ray.intersectPlane(plane, hit)) gemMat.uniforms.uPointer.value.lerp(hit, ease(dt, 0.08));
      }
      push = Math.max(push * Math.exp(-dt / 1.4), clamp(touch.v));
      touch.v *= Math.exp(-dt / 0.15);
      gemMat.uniforms.uPush.value = push;
      candleMat.uniforms.uSize.value = view.height * 0.035;
      farMat.uniforms.uSize.value = view.height * 2.2;
      L.focus = compact ? 0.62 : 0.52;
    },

    dispose() {},
  };
  return world;
}
