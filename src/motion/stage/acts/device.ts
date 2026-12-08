/**
 * Act "device" — Software page, «تطبيقات الموبايل», "An App Assembles" (views/software/Mobile.astro, scenes/software-mobile.ts).
 * A phone of our own, generic design (a satin graphite slab with soft corners, a black glass front, no notch, no logo,
 * no brand shape) floats over a pool of light. Its screen builds itself with the scroll: every card, field, button and
 * icon flies in from in front of the glass and clicks into place, screen after screen —
 *   sign-in → map (it arrives as a wireframe first, then fills with colour: UI / UX) → payment → success.
 * Then the phone fans out into a row of its four screens with a tablet behind them (an admin dashboard assembling), and
 * app icons drift out round it into a small constellation; a band of light runs down every screen (an update).
 * Beats of device.x (raw scroll 0…6, eased here; −1…0 = the section arriving):
 *   −1…0 the phone rises and turns, its screen powers on · 0.25–1.25 sign-in · 1.75–2.1 it leaves · 1.9–2.7 map,
 *   2.45–2.95 the wireframe fills · 2.85–3.15 it leaves · 2.95–3.55 payment · 3.55–3.8 it leaves · 3.6–4.05 success ·
 *   4.05–4.85 the fan · 4.35–5.3 the tablet and its dashboard · 5.0–5.7 the constellation · 5.55–6 the update sweep
 * The whole UI of the five devices is ONE instanced draw (shaders/device.glsl.ts); the fan, the tablet and the icons are
 * a handful more: 8 draws in all. Framing: CSS decides it (device.box). Depth: the studio's shared target (studio.ts).
 * Every device gets all of it (quality policy). The act is decorative: every word lives in the DOM.
 */
import {
  BufferAttribute, BufferGeometry, CustomBlending, Group, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry,
  InstancedMesh, DirectionalLight, HemisphereLight, LineSegments, Matrix4, Mesh, MeshPhysicalMaterial, NormalBlending,
  OneFactor, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, Vector3, ZeroFactor, type Color,
  type WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Act } from '../stage';
import { device } from '../bridge';
import * as G from '../shaders/device.glsl';
import { motesFragment, motesVertex } from '../shaders/robot.glsl';
import { boxAt, createFinish, distanceFor, drawWorld, studioEnv, studioFirstDraw, studioRelease, studioTarget, studioUse, warmUp } from './studio';
import { breathe, token } from './util';

const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);
const span = (x: number, a: number, b: number) => clamp((x - a) / (b - a));

const FOV = 26;
const STAR_SHRINK = 0.74;                                  // the devices step back a little for the constellation
const PHONE = { w: 1.0, h: 2.06, d: 0.09, glass: [0.97, 2.03], screen: [0.92, 1.98], pts: [360, 780] } as const;
const TABLET = { w: 2.9, h: 2.08, d: 0.08, glass: [2.86, 2.04], screen: [2.78, 1.96], pts: [1024, 717] } as const;

const light = {
  transparent: true, depthWrite: false, blending: CustomBlending,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
} as const;

// ---------- palette (uPal): indices used by the layouts ----------
const BG = 0, SURFACE = 1, INK = 2, MUTED = 3, AMBER = 4, CYAN = 5, TEAL = 6, SKY = 7, ROSE = 8, GOLD = 9;
// kinds
const FILL = 0, OUTLINE = 1, GRAD = 2, MAP = 3, CHECK = 4, BARS = 5, DONUT = 6;
type El = [x: number, y: number, w: number, h: number, r: number, kind: number, a: number, b?: number];

/** the four phone screens + the tablet's dashboard, in points (x, y = top-left), shapes only */
function layouts(): El[][] {
  const status: El[] = [[24, 18, 30, 6, 3, FILL, MUTED], [300, 18, 14, 6, 3, FILL, MUTED], [318, 18, 14, 6, 3, FILL, MUTED], [336, 18, 10, 6, 3, FILL, MUTED]];
  const home: El = [120, 762, 120, 5, 3, FILL, INK];
  const signIn: El[] = [
    ...status,
    [144, 118, 72, 72, 20, GRAD, AMBER, CYAN],
    [100, 222, 160, 16, 8, FILL, INK], [120, 250, 120, 8, 4, FILL, MUTED],
    [32, 308, 296, 52, 14, OUTLINE, MUTED], [48, 326, 16, 16, 8, FILL, MUTED], [76, 330, 120, 8, 4, FILL, MUTED],
    [32, 376, 296, 52, 14, OUTLINE, MUTED], [48, 394, 16, 16, 8, FILL, MUTED], [76, 398, 84, 8, 4, FILL, MUTED],
    [228, 442, 100, 7, 3, FILL, CYAN],
    [32, 478, 296, 54, 27, FILL, AMBER], [140, 501, 80, 8, 4, FILL, BG],
    [32, 566, 116, 2, 1, FILL, MUTED], [212, 566, 116, 2, 1, FILL, MUTED],
    [112, 596, 48, 48, 24, OUTLINE, MUTED], [200, 596, 48, 48, 24, OUTLINE, MUTED], [128, 612, 16, 16, 8, FILL, INK], [216, 612, 16, 16, 4, FILL, INK],
    [110, 690, 140, 8, 4, FILL, MUTED],
    home,
  ];
  const map: El[] = [
    [0, 0, 360, 780, 0, MAP, BG],
    [20, 56, 320, 48, 24, FILL, SURFACE], [36, 72, 16, 16, 8, OUTLINE, MUTED], [62, 76, 140, 8, 4, FILL, MUTED], [300, 64, 32, 32, 16, GRAD, AMBER, ROSE],
    [20, 116, 80, 30, 15, FILL, SURFACE], [108, 116, 92, 30, 15, FILL, SURFACE], [208, 116, 70, 30, 15, FILL, SURFACE],
    [36, 128, 48, 6, 3, FILL, MUTED], [124, 128, 60, 6, 3, FILL, MUTED], [224, 128, 38, 6, 3, FILL, MUTED],
    [82, 286, 50, 50, 25, OUTLINE, CYAN], [96, 300, 22, 22, 11, FILL, CYAN],
    [228, 420, 46, 46, 23, OUTLINE, AMBER], [238, 430, 26, 26, 13, FILL, AMBER],
    [12, 560, 336, 208, 24, FILL, SURFACE], [160, 572, 40, 5, 3, FILL, MUTED],
    [32, 596, 44, 44, 22, GRAD, CYAN, TEAL], [88, 600, 140, 10, 5, FILL, INK], [88, 620, 100, 8, 4, FILL, MUTED], [262, 600, 66, 26, 13, FILL, TEAL],
    [32, 676, 296, 52, 26, FILL, AMBER], [140, 698, 80, 8, 4, FILL, BG],
    home,
  ];
  const rows: El[] = [];
  for (let i = 0; i < 3; i++) {
    const y = 336 + i * 58;
    rows.push([28, y, 304, 48, 14, FILL, SURFACE], [40, y + 10, 28, 28, 14, GRAD, [CYAN, AMBER, ROSE][i], [TEAL, GOLD, AMBER][i]],
      [80, y + 13, 120, 8, 4, FILL, INK], [80, y + 28, 70, 6, 3, FILL, MUTED], [272, y + 18, 48, 9, 4, FILL, INK]);
  }
  const payment: El[] = [
    ...status,
    [24, 56, 32, 32, 16, OUTLINE, MUTED], [120, 66, 120, 12, 6, FILL, INK],
    [28, 116, 304, 186, 20, GRAD, AMBER, ROSE], [52, 156, 40, 30, 7, FILL, GOLD],
    [52, 228, 52, 10, 5, FILL, INK], [114, 228, 52, 10, 5, FILL, INK], [176, 228, 52, 10, 5, FILL, INK], [238, 228, 52, 10, 5, FILL, INK],
    [52, 266, 100, 8, 4, FILL, INK], [272, 260, 36, 22, 6, OUTLINE, INK],
    ...rows,
    [28, 524, 304, 2, 1, FILL, MUTED], [28, 544, 80, 10, 5, FILL, MUTED], [240, 540, 92, 16, 8, FILL, INK],
    [28, 640, 304, 56, 28, FILL, AMBER], [118, 661, 14, 14, 4, FILL, BG], [142, 664, 96, 9, 4, FILL, BG],
    home,
  ];
  const confetti: El[] = [[70, 200, 10, 10, 2, FILL, AMBER], [276, 188, 8, 8, 4, FILL, CYAN], [62, 320, 8, 8, 4, FILL, ROSE], [288, 316, 10, 10, 2, FILL, GOLD],
    [110, 160, 6, 6, 3, FILL, TEAL], [244, 150, 8, 8, 2, FILL, AMBER], [96, 372, 6, 6, 3, FILL, CYAN], [262, 366, 8, 8, 4, FILL, ROSE]];
  const success: El[] = [
    ...status,
    [100, 190, 160, 160, 80, OUTLINE, TEAL], [120, 210, 120, 120, 60, CHECK, TEAL, BG],
    ...confetti,
    [90, 384, 180, 18, 9, FILL, INK], [70, 418, 220, 8, 4, FILL, MUTED], [110, 434, 140, 8, 4, FILL, MUTED],
    [28, 476, 304, 110, 18, FILL, SURFACE], [48, 502, 120, 8, 4, FILL, MUTED], [240, 498, 72, 10, 5, FILL, INK], [48, 542, 100, 8, 4, FILL, MUTED], [240, 538, 72, 10, 5, FILL, INK],
    [28, 640, 304, 56, 28, OUTLINE, INK], [140, 664, 80, 9, 4, FILL, INK],
    home,
  ];
  const dash: El[] = [
    [0, 0, 200, 717, 0, FILL, SURFACE], [24, 28, 36, 36, 10, GRAD, AMBER, CYAN], [72, 40, 90, 10, 5, FILL, INK],
    ...[0, 1, 2, 3, 4].map((i): El => [36, 112 + i * 44, 110 - (i % 3) * 18, 9, 4, FILL, MUTED]),
    [12, 140, 176, 36, 10, OUTLINE, AMBER],
    [232, 24, 300, 40, 20, FILL, SURFACE], [252, 40, 120, 8, 4, FILL, MUTED], [952, 24, 40, 40, 20, GRAD, ROSE, AMBER],
    ...[0, 1, 2, 3].flatMap((i): El[] => [[232 + i * 192, 88, 176, 104, 16, FILL, SURFACE], [252 + i * 192, 108, 60, 8, 4, FILL, MUTED],
      [252 + i * 192, 130, 90, 18, 9, FILL, INK], [252 + i * 192, 164, 120, 8, 4, FILL, [CYAN, AMBER, TEAL, ROSE][i]]]),
    [232, 212, 500, 300, 18, FILL, SURFACE], [252, 232, 140, 10, 5, FILL, INK], [252, 262, 460, 230, 6, BARS, CYAN, AMBER],
    [748, 212, 244, 300, 18, FILL, SURFACE], [790, 244, 160, 160, 80, DONUT, CYAN, AMBER],
    ...[0, 1, 2].map((i): El => [790, 430 + i * 24, 120 - i * 20, 8, 4, FILL, [CYAN, AMBER, GOLD][i]]),
    [232, 528, 760, 166, 18, FILL, SURFACE],
    ...[0, 1, 2].flatMap((i): El[] => [[252, 556 + i * 44, 28, 28, 14, GRAD, [TEAL, AMBER, CYAN][i], SKY], [296, 566 + i * 44, 200, 8, 4, FILL, INK],
      [700, 566 + i * 44, 120, 8, 4, FILL, MUTED], [900, 562 + i * 44, 70, 16, 8, FILL, [TEAL, AMBER, CYAN][i]]]),
  ];
  return [signIn, map, payment, success, dash];
}

export async function createDeviceAct(host: HTMLElement): Promise<Act> {
  const keep: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => { keep.push(x); return x; };
  studioUse();
  const dir = getComputedStyle(host).direction === 'rtl' ? -1 : 1;

  const lin = (c: Color) => c.clone().convertSRGBToLinear();
  const tk = (name: string, m?: [string, number]) => token(name, host, m);
  const amber = tk('--color-accent'), cyan = tk('--color-area-software');
  // the screens' own palette — linear, like the light of the target they are drawn into (the finish pass maps it back)
  const pal = [
    tk('--color-bg'), tk('--color-surface'), tk('--color-ink'), tk('--color-ink-muted'), amber, cyan,
    tk('--hue-software'), tk('--color-focus'), tk('--color-area-events'), tk('--color-area-hotels'),
  ].map(lin);

  const world = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  // ---------- light ----------
  const key = new DirectionalLight(lin(tk('--color-ink', ['--color-accent', 88])), 1.1);
  key.position.set(-dir * 4, 5, 7);
  const rimWarm = new DirectionalLight(lin(amber), 2.4);
  rimWarm.position.set(dir * 6, 3, -5);
  const rimCool = new DirectionalLight(lin(cyan), 1.6);
  rimCool.position.set(-dir * 6, -1, -3);
  world.add(key, rimWarm, rimCool, new HemisphereLight(lin(tk('--color-focus')), lin(tk('--color-bg')), 0.15));

  // ---------- the rig: everything the box frames ----------
  const rig = new Group();
  world.add(rig);
  const devices = [0, 1, 2, 3, 4].map(() => { const g = new Group(); rig.add(g); return g; });

  // the bodies: a satin graphite slab with two side keys and one small lens on the back (generic)
  const metal = own(new MeshPhysicalMaterial({ color: lin(tk('--color-bg', ['--color-ink', 80])).multiplyScalar(0.8), metalness: 0.85, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.1 }));
  const slab = (w: number, h: number, d: number, keys: boolean) => {
    const parts: BufferGeometry[] = [new RoundedBoxGeometry(w, h, d, 5, 0.12)];
    if (keys) {
      parts.push(new RoundedBoxGeometry(0.02, 0.22, 0.04, 2, 0.008).translate(w / 2 + 0.006, 0.42, 0));
      parts.push(new RoundedBoxGeometry(0.02, 0.13, 0.04, 2, 0.008).translate(-w / 2 - 0.006, 0.5, 0));
      parts.push(new RoundedBoxGeometry(0.16, 0.16, 0.02, 3, 0.07).translate(-w / 2 + 0.2, h / 2 - 0.2, -d / 2 - 0.006));
    }
    const out = mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g; }), false)!;
    parts.forEach((g) => g.dispose());
    return own(out);
  };
  const phones = new InstancedMesh(slab(PHONE.w, PHONE.h, PHONE.d, true), metal, 4);
  await breathe();                                             // built over a few frames: no long task
  const tabletBody = new Mesh(slab(TABLET.w, TABLET.h, TABLET.d, false), metal);
  devices[4].add(tabletBody);
  world.add(phones);

  await breathe();                                             // built over a few frames: no long task
  // the glass of the five devices: one instanced draw
  const glassGeo = own(new InstancedBufferGeometry());
  const quad = own(new PlaneGeometry(1, 1));
  glassGeo.index = quad.index;
  glassGeo.setAttribute('position', quad.getAttribute('position'));
  glassGeo.setAttribute('uv', quad.getAttribute('uv'));
  const sizes = [0, 1, 2, 3, 4].map((i) => (i < 4 ? PHONE : TABLET));
  glassGeo.setAttribute('aSize', new InstancedBufferAttribute(Float32Array.from(sizes.flatMap((s) => [...s.glass])), 2));
  glassGeo.setAttribute('aScreen', new InstancedBufferAttribute(Float32Array.from(sizes.flatMap((s) => [...s.screen])), 2));
  glassGeo.setAttribute('aDev', new InstancedBufferAttribute(Float32Array.from([0, 1, 2, 3, 4]), 1));
  glassGeo.instanceCount = 5;
  const devMats = [0, 1, 2, 3, 4].map(() => new Matrix4());       // where each screen's UI is drawn (hidden = scale 0)
  const bodyMats = [0, 1, 2, 3, 4].map(() => new Matrix4());      // where each device's glass is drawn
  const uDev = { value: devMats };
  const uTime = { value: 0 };
  const glassMat = own(new ShaderMaterial({
    vertexShader: G.glassVertex, fragmentShader: G.glassFragment, transparent: true, depthWrite: true, blending: NormalBlending,
    uniforms: { uBody: { value: bodyMats }, uTime, uPower: { value: [0, 0, 0, 0, 0] }, uSweep: { value: 0 }, uBg: { value: pal[BG].clone().multiplyScalar(1.6) }, uGlow: { value: lin(cyan) }, uSheen: { value: lin(tk('--color-ink')) } },
  }));
  const glass = new Mesh(glassGeo, glassMat);
  glass.renderOrder = 2;
  world.add(glass);

  await breathe();                                             // built over a few frames: no long task
  // the UI: every element of every screen, one instanced draw
  const L = layouts();
  const rects: number[] = [], looks: number[] = [], metas: number[] = [];
  L.forEach((els, s) => {
    const dev = s < 4 ? PHONE : TABLET;
    const [pw, ph] = dev.pts, [sw, sh] = dev.screen;
    els.forEach(([x, y, w, h, r, kind, a, b = a], i) => {
      const k = sw / pw;
      rects.push(((x + w / 2) / pw - 0.5) * sw, (0.5 - (y + h / 2) / ph) * sh, w * k, h * (sh / ph));
      looks.push(r * k, kind, a, b);
      const start = (i / els.length) * 0.68;
      metas.push(s, start, start + 0.32, i);
    });
  });
  const ELEMENTS = rects.length / 4;
  const elGeo = own(new InstancedBufferGeometry());
  elGeo.index = quad.index;
  elGeo.setAttribute('position', quad.getAttribute('position'));
  elGeo.setAttribute('uv', quad.getAttribute('uv'));
  elGeo.setAttribute('aRect', new InstancedBufferAttribute(Float32Array.from(rects), 4));
  elGeo.setAttribute('aLook', new InstancedBufferAttribute(Float32Array.from(looks), 4));
  elGeo.setAttribute('aMeta', new InstancedBufferAttribute(Float32Array.from(metas), 4));
  elGeo.instanceCount = ELEMENTS;
  const build = [0, 0, 0, 0, 0], leave = [0, 0, 0, 0, 0], wire = [0, 0, 0, 0, 0];
  const elMat = own(new ShaderMaterial({
    vertexShader: G.elementVertex, fragmentShader: G.elementFragment, transparent: true, depthWrite: false, blending: NormalBlending,
    uniforms: { uDev, uTime, uBuild: { value: build }, uLeave: { value: leave }, uWire: { value: wire }, uRoute: { value: 0 }, uPal: { value: pal } },
  }));
  const elements = new Mesh(elGeo, elMat);
  elements.renderOrder = 3;
  world.add(elements);

  await breathe();                                             // built over a few frames: no long task
  // the constellation of app icons + its lines
  const ICONS = 16;
  const targets = new Float32Array(ICONS * 3), iconData = new Float32Array(ICONS * 4);
  const pairs = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15, 0, 1, 5, 9, 13, 3, 11];
  const iconGeo = own(new InstancedBufferGeometry());
  iconGeo.index = quad.index;
  iconGeo.setAttribute('position', quad.getAttribute('position'));
  iconGeo.setAttribute('uv', quad.getAttribute('uv'));
  iconGeo.setAttribute('aTarget', new InstancedBufferAttribute(targets, 3));
  iconGeo.setAttribute('aIcon', new InstancedBufferAttribute(iconData, 4));
  iconGeo.instanceCount = ICONS;
  const COLORS: [number, number][] = [[AMBER, ROSE], [CYAN, TEAL], [TEAL, SKY], [ROSE, AMBER], [GOLD, AMBER], [SKY, CYAN], [AMBER, GOLD], [CYAN, SKY]];
  for (let i = 0; i < ICONS; i++) { const [a, b] = COLORS[i % COLORS.length]; iconData.set([a, b, i % 5, ((i * 7) % ICONS) / ICONS], i * 4); }
  const iconMat = own(new ShaderMaterial({
    vertexShader: G.iconVertex, fragmentShader: G.iconFragment, transparent: true, depthWrite: false, blending: NormalBlending,
    uniforms: { uTime, uSpread: { value: 0 }, uSize: { value: 0.3 }, uPal: { value: pal } },
  }));
  const icons = new Mesh(iconGeo, iconMat);
  icons.renderOrder = 6;
  rig.add(icons);
  const lineGeo = own(new BufferGeometry());
  const lineTarget = new Float32Array(pairs.length * 3), lineSeed = new Float32Array(pairs.length);
  lineGeo.setAttribute('position', new BufferAttribute(new Float32Array(pairs.length * 3), 3));
  lineGeo.setAttribute('aTarget', new BufferAttribute(lineTarget, 3));
  lineGeo.setAttribute('aSeed', new BufferAttribute(lineSeed, 1));
  const lineMat = own(new ShaderMaterial({ vertexShader: G.starLineVertex, fragmentShader: G.starLineFragment, ...light, uniforms: { uTime, uSpread: { value: 0 }, uOn: { value: 0 }, uColor: { value: lin(cyan).multiplyScalar(0.9) } } }));
  const lines = new LineSegments(lineGeo, lineMat);
  lines.renderOrder = 5;
  rig.add(lines);

  // the pool of light under the device, and motes
  const poolMat = own(new ShaderMaterial({ vertexShader: G.planeVertex, fragmentShader: G.poolFragment, ...light, uniforms: { uColor: { value: lin(cyan).multiplyScalar(0.22) }, uWarm: { value: lin(amber).multiplyScalar(0.12) }, uOn: { value: 0 } } }));
  const pool = new Mesh(own(new PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2)), poolMat);
  pool.position.y = -1.55;
  pool.renderOrder = 1;
  rig.add(pool);
  const MOTES = 220;
  const mPos = new Float32Array(MOTES * 3), mSeed = new Float32Array(MOTES);
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < MOTES; i++) { mPos.set([(rnd() - 0.5) * 7, rnd() * 5, (rnd() - 0.5) * 3 - 0.5], i * 3); mSeed[i] = rnd(); }
  const moteGeo = own(new BufferGeometry());
  moteGeo.setAttribute('position', new BufferAttribute(mPos, 3));
  moteGeo.setAttribute('aSeed', new BufferAttribute(mSeed, 1));
  const moteMat = own(new ShaderMaterial({ vertexShader: motesVertex, fragmentShader: motesFragment, ...light, uniforms: { uColor: { value: lin(cyan).lerp(lin(amber), 0.4).multiplyScalar(1.2) }, uTime, uOn: { value: 0.6 }, uSize: { value: 40 }, uHeight: { value: 5 } } }));
  const motes = new Points(moteGeo, moteMat);
  motes.renderOrder = 7;
  rig.add(motes);

  // ---------- the pass ----------
  const finish = createFinish(host, own);
  const FU = finish.material.uniforms;
  let target: WebGLRenderTarget | null = null;
  let ready = false, width = 2, height = 2, cssW = 1, cssH = 1;

  // ---------- layout ----------
  let px1 = 100;                                       // CSS px per world unit for one phone
  let fanSpacing = 1.22, fanTurn = 0.22, compact = false;
  let fanScale = 0.6;
  const v1 = new Vector3();
  const layout = () => {
    const box = device.poster ? { x: 0, y: 0, w: cssW, h: cssH } : device.box;
    compact = box.w / box.h < 1.05;
    px1 = Math.min((box.h * 0.8) / PHONE.h, (box.w * 0.9) / (PHONE.w * 1.6));
    const d = distanceFor(camera, 1, px1, cssH);
    boxAt(camera, box, cssW, cssH, d, v1);
    rig.position.copy(v1);
    // the fan: four phones (overlapping like cards on portrait screens) with the tablet behind and above them
    fanSpacing = compact ? 0.66 : 1.2;
    fanTurn = compact ? 0.42 : 0.2;
    const rowW = PHONE.w + fanSpacing * 3 + 0.4, rowH = PHONE.h + 1.25;
    fanScale = Math.min((box.w * 0.94) / (rowW * px1), (box.h * 0.92) / (rowH * px1), 1);
    // icons round the devices: a ring at the edge of the box (rig-local units at the constellation's scale)
    const unit = px1 * fanScale * STAR_SHRINK;
    const rx = (box.w / 2 / unit) * 0.9, ry = (box.h / 2 / unit) * 0.86;
    for (let i = 0; i < ICONS; i++) {
      const a = (i / ICONS) * Math.PI * 2 + 0.2, k = 0.88 + ((i * 5) % 3) * 0.06;
      targets.set([Math.cos(a) * rx * k, Math.sin(a) * ry * k + 0.15, -0.3 + ((i * 3) % 4) * 0.2], i * 3);
    }
    for (let i = 0; i < pairs.length; i++) { lineTarget.set(targets.subarray(pairs[i] * 3, pairs[i] * 3 + 3), i * 3); lineSeed[i] = iconData[pairs[i] * 4 + 3]; }
    (iconGeo.getAttribute('aTarget') as InstancedBufferAttribute).needsUpdate = true;
    (lineGeo.getAttribute('aTarget') as BufferAttribute).needsUpdate = true;
    (lineGeo.getAttribute('aSeed') as BufferAttribute).needsUpdate = true;
    iconMat.uniforms.uSize.value = (compact ? 34 : 46) / px1;      // ≈ the size of an app icon on screen, in world units
    FU.uGlowAtA.value.set((box.x + box.w * 0.5) / cssW, 1 - (box.y + box.h * 0.55) / cssH, (box.h / cssH) * 0.38);
    FU.uGlowAtB.value.set((box.x + box.w * 0.5) / cssW, 1 - (box.y + box.h * 0.95) / cssH, (box.h / cssH) * 0.22);
  };
  const laid = new Float32Array(6);
  const relayout = () => {
    const b = device.box, now = [b.x, b.y, b.w, b.h, cssW, cssH];
    if (now.every((v, i) => Math.abs(v - laid[i]) < 0.5)) return;
    laid.set(now);
    layout();
  };

  // ---------- state ----------
  let xs = device.poster ? 2.95 : device.x;           // the eased scroll
  const tilt = { x: 0, y: 0 };
  const hidden = new Matrix4().makeScale(0, 0, 0);

  return {
    host,
    scene: finish.scene,
    camera: finish.camera,
    ready: () => ready,

    async prepare(renderer: WebGLRenderer) {
      const env = await studioEnv(renderer);
      world.environment = env;
      world.environmentIntensity = 0.5;
      await warmUp(renderer, world, camera);
      target = await studioFirstDraw(renderer, host, world, camera);
      FU.tScene.value = target.texture;
      if (target.texture.type !== HalfFloatType) FU.uExposure.value = 1.15;
      ready = true;
    },

    update(t, deltaMs) {
      const dt = Math.min(deltaMs, 50) / 1000;
      uTime.value = t;
      FU.uTime.value = t;
      relayout();
      const goal = device.poster ? 2.95 : device.x;
      xs += (goal - xs) * ease(dt, 0.16);
      const x = xs;

      // ---------- the beats ----------
      const arrive = smooth(span(x, -1, -0.05));
      build[0] = span(x, 0.25, 1.25); leave[0] = span(x, 1.75, 2.1);
      build[1] = span(x, 1.9, 2.7); leave[1] = span(x, 2.85, 3.15); wire[1] = 1 - span(x, 2.45, 2.95);
      build[2] = span(x, 2.95, 3.55); leave[2] = span(x, 3.55, 3.8);
      build[3] = span(x, 3.6, 4.05); leave[3] = 0;
      const fan = smooth(span(x, 4.05, 4.85));
      const tab = smooth(span(x, 4.35, 5.0));
      build[4] = span(x, 4.55, 5.3); leave[4] = 0;
      const stars = span(x, 5.0, 5.7);
      // in the fan every screen comes back to its own phone, built
      for (let s = 0; s < 3; s++) leave[s] *= 1 - fan;
      if (device.poster) { build.fill(0); leave.fill(0); build[1] = 1; wire[1] = 0; }
      wire[1] *= 1 - fan;
      elMat.uniforms.uRoute.value = span(x, 2.55, 3.0) * (1 - leave[1]) + (device.poster ? 1 : 0);
      glassMat.uniforms.uSweep.value = span(x, 5.55, 5.98);
      const power = glassMat.uniforms.uPower.value as number[];

      // which phone is "the" phone during the build: the one whose screen is current
      const current = x < 1.95 ? 0 : x < 2.95 ? 1 : x < 3.6 ? 2 : 3;
      const main = device.poster ? 1 : fan > 0.001 ? 3 : current;

      // ---------- the rig: float, turn, pointer ----------
      const P = device.pointer;
      tilt.x += ((P.on ? -P.y * 0.16 : 0) - tilt.x) * ease(dt, 0.4);
      tilt.y += ((P.on ? P.x * 0.24 : 0) - tilt.y) * ease(dt, 0.4);
      const scale = mix(1, fanScale, fan) * mix(1, STAR_SHRINK, smooth(stars));
      rig.scale.setScalar(scale);
      const enter = 1 - arrive;
      rig.rotation.set(0.06 + tilt.x + enter * 0.5, tilt.y + enter * dir * -0.9 + Math.sin(t * 0.35) * 0.05, 0);
      const float = Math.sin(t * 0.8) * 0.035;
      pool.position.y = -1.42 - float;
      poolMat.uniforms.uOn.value = arrive * (1 - fan * 0.4);
      moteMat.uniforms.uOn.value = 0.35 + 0.35 * arrive;

      // ---------- the five devices ----------
      const single = { x: 0, y: 0.05 + float - enter * 2.4, z: 0, ry: -dir * 0.32 * (1 - fan), rx: 0 };
      const screenOn = device.poster ? 1 : smooth(span(x, -0.35, 0.15));
      for (let i = 0; i < 4; i++) {
        const g = devices[i];
        const slot = (i - 1.5) * dir;                    // reading order: sign-in first (on the start side)
        const fx = slot * fanSpacing, fz = -Math.abs(slot) * (compact ? 0.32 : 0.22), fry = -slot * fanTurn;
        const lead = i === main;
        g.position.set(mix(single.x, fx, fan), mix(single.y, -0.42 + float, fan), mix(single.z, fz, fan) - (lead ? 0 : (1 - fan) * 0.15));
        g.rotation.set(mix(single.rx, 0.02, fan), mix(single.ry, fry, fan), 0);
        g.scale.setScalar(lead ? 1 : mix(0.85, 1, fan));
        g.updateMatrixWorld(true);
        const fanned = fan > 0.001;
        const body = fanned || lead;
        const ui = fanned || (build[i] > 0.001 && leave[i] < 0.999);
        phones.setMatrixAt(i, body ? g.matrixWorld : hidden);
        bodyMats[i].copy(body ? g.matrixWorld : hidden);
        devMats[i].copy(ui ? g.matrixWorld : hidden);
        power[i] = body ? (fanned && !lead ? 1 : screenOn) : 0;
      }
      phones.instanceMatrix.needsUpdate = true;
      // the tablet rises behind the row
      const tg = devices[4];
      tg.position.set(0, mix(-1.2, compact ? 1.2 : 1.05, tab) + float * 0.6, mix(-2.2, -1.1, tab));
      tg.rotation.set(-0.05, 0, 0);
      tg.scale.setScalar(mix(0.6, compact ? 0.72 : 0.8, tab));
      tg.visible = tab > 0.001;
      tg.updateMatrixWorld(true);
      devMats[4].copy(tab > 0.001 ? tg.matrixWorld : hidden);
      bodyMats[4].copy(devMats[4]);
      power[4] = tab;

      // ---------- the constellation ----------
      iconMat.uniforms.uSpread.value = lineMat.uniforms.uSpread.value = stars;
      lineMat.uniforms.uOn.value = smooth(span(x, 5.35, 5.8));
      icons.visible = stars > 0.001;
      lines.visible = lineMat.uniforms.uOn.value > 0.001;
    },

    prerender(renderer: WebGLRenderer) {
      if (!ready) return;
      target = studioTarget(renderer, width, height);
      FU.tScene.value = target.texture;
      drawWorld(renderer, target, world, camera);
    },

    resize(w, h) {
      width = Math.max(w, 2); height = Math.max(h, 2);
      cssW = Math.max(host.clientWidth, 1); cssH = Math.max(host.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      FU.uRes.value.set(width, height);
      moteMat.uniforms.uSize.value = height * 0.05;
      laid.fill(-1);
      relayout();
    },

    dispose() {
      keep.forEach((d) => d.dispose());
      world.environment = null;
      studioRelease();
    },
  };
}
