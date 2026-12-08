/**
 * Act "robot" — Software page, «حلول الذكاء الاصطناعي», "The Awakening" (views/software/Ai.astro, scenes/software-ai.ts).
 * A humanoid bust of OUR OWN design, built in code: an ovoid head in white ceramic with a dark glass visor wrapped round
 * its face and a single line of amber light in it (the two eyes are brighter points on that line), graphite seams and
 * ear discs ringed with light, a segmented graphite neck, a sloping ceramic yoke over a graphite body, a chest plate with
 * a core of light, and one articulated arm (shoulder, elbow, wrist, a hand with jointed fingers) on the hologram's side.
 * Materials: clear-coated ceramic, satin graphite and glass, lit by the CC0 dusk sky (studio.ts) + three directional lights.
 *
 *   wake      robot.wake past ~0.45 → it powers on (time-based): the visor flickers, then steadies; the core lights;
 *             the head lifts from its chest. Back below ~0.15 it powers down.
 *   look      desktop: head (yaw/pitch) and eyes follow the pointer; otherwise they turn to the hologram of the service
 *   step      which hologram it projects (eased on/off, each with its own clock from the moment it is called):
 *               1 chat       a projection field + a beam from the visor (the bubbles are DOM, inside .ai__holo)
 *               2 sheets     a cloud of sheets flies through its open hand and lands sorted in three stacks
 *               3 document   a beam from the visor scans a document; each datum lifts out into a table
 *               4 charts     bars, a line with its forecast and a ring rise from its raised palm
 *               5 systems    four screens float round it; lines of light run from its core to each, pulses travel them
 * Framing: CSS decides it. The robot is fitted into `robot.box`, the holograms into `robot.holo` (CSS px in the host).
 * DEPTH: drawn into the studio's shared target (studio.ts) in `prerender`; `scene` is the finish pass.
 * Budget: ≤ 30 draw calls. Every device gets all of it (quality policy); only the stage's render scale adapts.
 * The act is decorative: every word lives in the DOM.
 */
import {
  BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, CustomBlending, CylinderGeometry,
  DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedBufferAttribute, InstancedBufferGeometry,
  HalfFloatType, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, OneFactor, PerspectiveCamera,
  PlaneGeometry, Points, Scene, ShaderMaterial, SphereGeometry, SplineCurve, TorusGeometry, Vector2, Vector3, Vector4,
  ZeroFactor, type WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Act } from '../stage';
import { robot } from '../bridge';
import * as G from '../shaders/robot.glsl';
import { boxAt, createFinish, distanceFor, drawWorld, studioEnv, studioFirstDraw, studioRelease, studioTarget, studioUse, warmUp } from './studio';
import { breathe, token } from './util';

const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);

const FOV = 26;
const TOP = 1.55, BOTTOM = -1.7, SPAN_H = TOP - BOTTOM, SPAN_W = 2.25;   // the bust, as fitted into its box
const HOLO_DEPTH = 0.9;                                                  // the holograms float a little in front of it

// ---------- the light, as blending: colour adds, alpha (the solid coverage the finish pass reads) is left alone ----------
const light = {
  transparent: true, depthWrite: false, blending: CustomBlending,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
} as const;

/** a profile (r, y control points, y rising) → r at any y */
function profile(points: [number, number][]) {
  const pts = new SplineCurve(points.map(([r, y]) => new Vector2(r, y))).getPoints(160);
  return (y: number) => {
    if (y <= pts[0].y) return pts[0].x;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].y >= y) {
        const a = pts[i - 1], b = pts[i], t = (y - a.y) / Math.max(b.y - a.y, 1e-6);
        return Math.max(mix(a.x, b.x, t), 0);
      }
    }
    return pts[pts.length - 1].x;
  };
}
/** a lathe band of a profile between two heights (phi = 0 faces +z, the front) */
function band(r: (y: number) => number, y0: number, y1: number, k = 1, phiStart = 0, phiLength = Math.PI * 2, segments = 64, rows = 24) {
  const pts: Vector2[] = [];
  for (let i = 0; i <= rows; i++) { const y = mix(y0, y1, i / rows); pts.push(new Vector2(Math.max(r(y) * k, 1e-4), y)); }
  return new LatheGeometry(pts, segments, phiStart, phiLength);
}
const M = () => new Matrix4();
type Geo = BufferGeometry;
const at = (geo: Geo, m: Matrix4) => geo.applyMatrix4(m);
/** merge geometries into one (the attributes they share: position, normal, uv) */
function merged(list: Geo[]) {
  list.forEach((g) => { for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name); });
  const mixed = list.some((g) => !g.index);
  const out = mergeGeometries(mixed ? list.map((g) => (g.index ? g.toNonIndexed() : g)) : list, false)!;
  list.forEach((g) => g.dispose());
  return out;
}

/** the document the scanner reads: shapes only (no words) — a header, a photo, lines, a table, a stamp, a signature */
function documentTexture() {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = g.strokeStyle = 'rgb(255 255 255)';
  g.lineCap = 'round';
  const bar = (x: number, y: number, w: number, h = 9) => { g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); };
  bar(36, 40, 150, 16); bar(36, 66, 96);
  g.lineWidth = 3; g.strokeRect(282, 34, 66, 66);
  [[118, 250], [138, 190], [158, 230], [178, 160], [198, 210]].forEach(([y, w]) => bar(36, y, w));
  g.lineWidth = 2;
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) g.strokeRect(36 + k * 104, 236 + r * 34, 104, 34);
  [[384, 220], [404, 170]].forEach(([y, w]) => bar(36, y, w));
  g.lineWidth = 3;
  g.beginPath(); g.arc(300, 448, 34, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(300, 448, 24, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(40, 462);
  g.bezierCurveTo(70, 420, 82, 486, 108, 448); g.bezierCurveTo(124, 424, 136, 476, 168, 452); g.stroke();
  return new CanvasTexture(c);
}

/** the four system screens: a 2 × 2 atlas of panel layouts (shapes only) */
function panelsTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = g.strokeStyle = 'rgb(255 255 255)';
  const bar = (x: number, y: number, w: number, h = 8) => { g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); };
  const cell = (i: number, draw: () => void) => { g.save(); g.translate((i % 2) * 256, Math.floor(i / 2) * 256); draw(); g.restore(); };
  // a dashboard
  cell(0, () => { bar(24, 50, 70, 10); [0, 1, 2].forEach((k) => { g.globalAlpha = 0.6; bar(24 + k * 72, 76, 60, 34); }); g.globalAlpha = 1;
    [40, 64, 52, 88, 70, 96].forEach((h, k) => bar(30 + k * 32, 196 - h, 16, h)); });
  // a list
  cell(1, () => { bar(24, 50, 90, 10); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(36, 92 + k * 26, 7, 0, 7); g.fill(); bar(52, 88 + k * 26, 140 - (k % 3) * 30); } });
  // a form
  cell(2, () => { bar(24, 50, 80, 10); g.lineWidth = 3; [80, 120].forEach((y) => { g.beginPath(); g.roundRect(24, y, 208, 28, 8); g.stroke(); });
    bar(24, 168, 110, 24); });
  // a map of connected systems
  cell(3, () => { g.lineWidth = 3; const pts = [[60, 80], [190, 70], [128, 140], [70, 190], [196, 186]];
    [[0, 2], [1, 2], [2, 3], [2, 4], [0, 1]].forEach(([a, b]) => { g.beginPath(); g.moveTo(pts[a][0], pts[a][1]); g.lineTo(pts[b][0], pts[b][1]); g.stroke(); });
    pts.forEach(([x, y], k) => { g.beginPath(); g.arc(x, y, k === 2 ? 16 : 10, 0, 7); g.fill(); }); });
  return new CanvasTexture(c);
}

type Pose = { sh: [number, number, number]; el: number; wr: [number, number, number] };

export async function createRobotAct(host: HTMLElement): Promise<Act> {
  const keep: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => { keep.push(x); return x; };
  studioUse();
  const hx = (-robot.side) as 1 | -1;          // the hologram's side of the robot on screen (−1 = its left on screen)

  // ---------- colours (tokens; built-in materials want linear values) ----------
  const lin = (c: Color) => c.clone().convertSRGBToLinear();
  const amber = token('--color-accent', host), cyan = token('--color-area-software', host), teal = token('--hue-software', host);
  const cCeramic = lin(token('--color-ink', host, ['--color-bg', 90])).multiplyScalar(0.86);
  const cGraphite = lin(token('--color-bg', host, ['--color-ink', 86])).multiplyScalar(0.7);
  const cGlass = lin(token('--color-bg', host)).multiplyScalar(0.35);
  const cAmberLin = lin(amber), cCyanLin = lin(cyan);

  const world = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const ceramic = own(new MeshPhysicalMaterial({ color: cCeramic, roughness: 0.4, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.24, sheen: 0.4, sheenRoughness: 0.5, sheenColor: cCyanLin.clone().multiplyScalar(0.25), envMapIntensity: 0.8 }));
  const graphite = own(new MeshPhysicalMaterial({ color: cGraphite, roughness: 0.42, metalness: 0.75, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 1 }));
  const glass = own(new MeshPhysicalMaterial({ color: cGlass, roughness: 0.05, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.4 }));
  const accent = own(new MeshBasicMaterial({ color: cAmberLin.clone().multiplyScalar(3), toneMapped: false }));
  const coreGlow = own(new MeshBasicMaterial({ color: cAmberLin.clone().multiplyScalar(2), toneMapped: false }));

  // ---------- lights ----------
  const key = new DirectionalLight(lin(token('--color-ink', host, ['--color-accent', 90])), 1.05);
  key.position.set(hx * 5, 4, 6);
  const rimWarm = new DirectionalLight(cAmberLin, 2.6);
  rimWarm.position.set(-hx * 6, 3.5, -4);
  const rimCool = new DirectionalLight(cCyanLin, 1.8);
  rimCool.position.set(hx * 7, 0.5, -2.5);
  const fill = new HemisphereLight(lin(token('--color-focus', host)), lin(token('--color-bg', host)), 0.12);
  world.add(key, rimWarm, rimCool, fill);

  // =====================================================================================
  // the robot
  // =====================================================================================
  const root = new Group();
  root.rotation.y = hx * 0.36;
  world.add(root);
  const torso = new Group();
  root.add(torso);

  await breathe();                                             // built over a few frames: no long task
  // ---------- head: an ovoid, cut into a jaw, a visor band and a cranium over a graphite core ----------
  const head = new Group();
  head.position.set(0, 0.52, 0.04);
  head.scale.setScalar(1.12);
  torso.add(head);
  const r = profile([[0, 0], [0.13, 0.015], [0.21, 0.07], [0.27, 0.17], [0.315, 0.3], [0.345, 0.45], [0.356, 0.6], [0.349, 0.72], [0.322, 0.84], [0.268, 0.94], [0.17, 1.0], [0, 1.03]]);
  const headM = M().makeScale(1, 1, 1.12).premultiply(M().makeTranslation(0, -0.12, 0));
  const VIS = Math.PI * 1.22;                                // the visor wraps 220° of the face
  const hCeramic = merged([
    at(band(r, 0, 0.385, 0.99), headM.clone()),
    at(band(r, 0.675, 1.03, 1), headM.clone()),
    ...[1, -1].map((s) => at(new CylinderGeometry(0.085, 0.09, 0.06, 40), M().makeRotationZ(Math.PI / 2).premultiply(M().makeTranslation(s * (r(0.53) + 0.05), 0.53, 0)).premultiply(headM))),
  ]);
  const hGraphite = merged([
    at(band(r, 0, 1.03, 0.965, 0, Math.PI * 2, 48, 20), headM.clone()),
    ...[1, -1].map((s) => at(new CylinderGeometry(0.125, 0.125, 0.06, 40), M().makeRotationZ(Math.PI / 2).premultiply(M().makeTranslation(s * (r(0.53) + 0.005), 0.53, 0)).premultiply(headM))),
  ]);
  const hGlass = at(band(r, 0.395, 0.665, 1.035, -VIS / 2, VIS, 72, 16), headM.clone());
  const hEye = at(band(r, 0.5, 0.6, 1.045, -1.1, 2.2, 64, 6), headM.clone());
  const hAccent = merged([1, -1].map((s) => at(new TorusGeometry(0.106, 0.009, 8, 48), M().makeRotationY(Math.PI / 2).premultiply(M().makeTranslation(s * (r(0.53) + 0.038), 0.53, 0)).premultiply(headM))));
  const eyeMat = own(new ShaderMaterial({
    vertexShader: G.planeVertex, fragmentShader: G.eyeFragment, ...light, side: DoubleSide,
    uniforms: { uColor: { value: cAmberLin.clone().multiplyScalar(2.6) }, uOn: { value: 0 }, uTime: { value: 0 }, uLook: { value: new Vector2() } },
  }));
  head.add(new Mesh(own(hCeramic), ceramic), new Mesh(own(hGraphite), graphite), new Mesh(own(hGlass), glass), new Mesh(own(hAccent), accent));
  const eyes = new Mesh(own(hEye), eyeMat);
  eyes.renderOrder = 5;
  head.add(eyes);

  await breathe();                                             // built over a few frames: no long task
  // ---------- neck + body: a ceramic chest shell (a yoke and a breastplate, a seam between them) over a graphite body,
  // a segmented graphite waist, the hips beyond the frame ----------
  const body = profile([[0.66, -3.3], [0.63, -2.6], [0.55, -2.0], [0.54, -1.7], [0.6, -1.36], [0.72, -1.02], [0.79, -0.72], [0.79, -0.46], [0.71, -0.26], [0.52, -0.11], [0.31, -0.02], [0.19, 0.02]]);
  const BZ = 0.64;                                                // the body's depth, as a share of its width
  const bodyM = M().makeScale(1, 1, BZ);
  const SH = 0.84, SH_Y = -0.4;                                   // the shoulders
  const CORE_Y = -0.9, CORE_Z = body(CORE_Y) * BZ;
  const tCeramic = merged([
    at(band(body, -0.6, 0.02, 1.0, 0, Math.PI * 2, 72, 24), bodyM.clone()),                // the yoke
    at(band(body, -1.32, -0.63, 1.0, 0, Math.PI * 2, 72, 20), bodyM.clone()),             // the breastplate
    at(band(body, -3.3, -2.08, 1.0, 0, Math.PI * 2, 56, 12), bodyM.clone()),              // the hips
    ...[1, -1].map((s) => at(new SphereGeometry(0.27, 40, 24), M().makeScale(1, 0.86, 0.95).premultiply(M().makeTranslation(s * SH, SH_Y, 0)))),
    // the far arm, hanging
    at(new CapsuleGeometry(0.14, 0.6, 8, 24), M().makeTranslation(-hx * (SH + 0.06), SH_Y - 0.56, 0).multiply(M().makeRotationZ(-hx * 0.07))),
  ]);
  const tGraphite = merged([
    at(band(body, -3.3, 0.02, 0.955, 0, Math.PI * 2, 56, 24), bodyM.clone()),
    ...[-1.44, -1.6, -1.76, -1.92].map((y) => at(new CylinderGeometry(body(y) * 0.99, body(y + 0.07) * 0.99, 0.11, 56), M().makeScale(1, 1, BZ).premultiply(M().makeTranslation(0, y, 0)))),
    at(new CylinderGeometry(0.1, 0.13, 0.62, 28), M().makeTranslation(0, 0.25, 0)),
    ...[0.1, 0.19, 0.28, 0.37].map((y) => at(new CylinderGeometry(0.138, 0.142, 0.045, 36), M().makeTranslation(0, y, 0))),
    at(new TorusGeometry(0.19, 0.03, 12, 48), M().makeRotationX(Math.PI / 2).premultiply(M().makeTranslation(0, 0.03, 0))),
    at(new CylinderGeometry(0.16, 0.17, 0.05, 48), M().makeRotationX(Math.PI / 2).premultiply(M().makeTranslation(0, CORE_Y, CORE_Z + 0.006))),
    ...[1, -1].map((s) => at(new TorusGeometry(0.17, 0.035, 12, 40), M().makeRotationZ(Math.PI / 2).premultiply(M().makeTranslation(s * (SH + 0.13), SH_Y - 0.08, 0)))),
    at(new SphereGeometry(0.12, 24, 16), M().makeTranslation(-hx * (SH + 0.1), SH_Y - 1.02, 0)),
  ]);
  const tAccent = merged([
    at(new TorusGeometry(0.135, 0.009, 8, 64), M().makeTranslation(0, CORE_Y, CORE_Z + 0.04)),
    at(new TorusGeometry(0.07, 0.005, 8, 48), M().makeTranslation(0, CORE_Y, CORE_Z + 0.04)),
  ]);
  const core = new Mesh(own(new CylinderGeometry(0.055, 0.055, 0.01, 32)), coreGlow);
  core.rotation.x = Math.PI / 2;
  core.position.set(0, CORE_Y, CORE_Z + 0.036);
  torso.add(new Mesh(own(tCeramic), ceramic), new Mesh(own(tGraphite), graphite), new Mesh(own(tAccent), accent), core);

  await breathe();                                             // built over a few frames: no long task
  // ---------- the arm on the hologram's side: shoulder → elbow → wrist → hand ----------
  const shoulder = new Group();
  shoulder.position.set(hx * (SH + 0.07), SH_Y, 0);
  torso.add(shoulder);
  shoulder.add(
    new Mesh(own(new CapsuleGeometry(0.15, 0.5, 8, 24).translate(0, -0.42, 0)), ceramic),
    new Mesh(own(merged([new SphereGeometry(0.2, 28, 18), new SphereGeometry(0.128, 24, 16).translate(0, -0.84, 0)])), graphite),
  );
  const elbow = new Group();
  elbow.position.y = -0.84;
  shoulder.add(elbow);
  elbow.add(
    new Mesh(own(new CapsuleGeometry(0.12, 0.46, 8, 24).translate(0, -0.38, 0)), ceramic),
    new Mesh(own(new SphereGeometry(0.082, 20, 14).translate(0, -0.78, 0)), graphite),
    new Mesh(own(new TorusGeometry(0.118, 0.008, 8, 40).rotateX(Math.PI / 2).translate(0, -0.66, 0)), accent),
  );
  const wrist = new Group();
  wrist.position.y = -0.8;
  elbow.add(wrist);
  // the hand: palm (normal +z), four jointed fingers along −y curling toward the palm, a thumb toward the body
  const handCeramic: Geo[] = [new RoundedBoxGeometry(0.25, 0.27, 0.075, 3, 0.03).translate(0, -0.16, 0)];
  const handGraphite: Geo[] = [];
  [-0.087, -0.029, 0.029, 0.087].forEach((x, i) => {
    const len = [0.085, 0.1, 0.095, 0.075][i];
    const base = M().makeTranslation(x, -0.3, 0);
    const curl1 = M().makeRotationX(-0.28), curl2 = M().makeRotationX(-0.42);
    handGraphite.push(at(new SphereGeometry(0.03, 14, 10), base.clone()));
    const p1 = base.clone().multiply(curl1);
    handCeramic.push(at(new CapsuleGeometry(0.025, len, 6, 12).translate(0, -len / 2 - 0.02, 0), p1.clone()));
    const p2 = p1.clone().multiply(M().makeTranslation(0, -len - 0.045, 0)).multiply(curl2);
    handGraphite.push(at(new SphereGeometry(0.023, 12, 8), p2.clone()));
    handCeramic.push(at(new CapsuleGeometry(0.022, len * 0.8, 6, 12).translate(0, -len * 0.4 - 0.02, 0), p2.clone()));
  });
  const thumb = M().makeTranslation(-hx * 0.13, -0.12, 0.02).multiply(M().makeRotationZ(hx * 0.75)).multiply(M().makeRotationX(-0.45));
  handGraphite.push(at(new SphereGeometry(0.032, 14, 10), thumb.clone()));
  handCeramic.push(at(new CapsuleGeometry(0.028, 0.1, 6, 12).translate(0, -0.08, 0), thumb.clone()));
  wrist.add(new Mesh(own(merged(handCeramic)), ceramic), new Mesh(own(merged(handGraphite)), graphite));
  const palm = new Vector3(0, -0.17, 0.06);                     // the centre of the palm, in wrist space

  const POSES: Record<'rest' | 'open' | 'raise', Pose> = {
    rest: { sh: [0.06, 0, hx * 0.1], el: -0.32, wr: [0.1, 0, 0] },
    open: { sh: [-0.62, hx * 0.3, hx * 0.36], el: -1.25, wr: [-0.1, 0, hx * -0.2] },
    raise: { sh: [-0.75, hx * 0.42, hx * 0.5], el: -1.65, wr: [0.25, 0, hx * -0.1] },
  };
  // portrait screens: the hologram floats closer to the robot, so the arm reaches less far
  const COMPACT: typeof POSES = {
    rest: POSES.rest,
    open: { sh: [-0.7, hx * 0.18, hx * 0.2], el: -1.3, wr: [-0.1, 0, hx * -0.15] },
    raise: { sh: [-0.85, hx * 0.12, hx * 0.16], el: -1.75, wr: [0.3, 0, hx * -0.05] },
  };
  const POSE_OF = ['rest', 'rest', 'open', 'rest', 'raise', 'rest'] as const;
  const pose: Pose = JSON.parse(JSON.stringify(POSES.rest));

  // =====================================================================================
  // the holograms
  // =====================================================================================
  const uTime = { value: 0 };
  const holoU = () => ({ uColor: { value: cCyanLin.clone().multiplyScalar(1.6) }, uWarm: { value: cAmberLin.clone().multiplyScalar(1.6) }, uTime, uOn: { value: 0 } });
  await breathe();                                             // built over a few frames: no long task
  const holo = new Group();                                    // holo-local space: 1 unit = the height of .ai__holo
  world.add(holo);

  // the projection field
  const frameMat = own(new ShaderMaterial({ vertexShader: G.planeVertex, fragmentShader: G.frameFragment, ...light, uniforms: { ...holoU(), uSize: { value: new Vector2(1, 1) } } }));
  const frame = new Mesh(own(new PlaneGeometry(1, 1)), frameMat);
  frame.renderOrder = 10;
  holo.add(frame);

  // the beam (apex = the robot, far edge = the hologram), rewritten every frame
  const beamGeo = own(new BufferGeometry());
  const beamPos = new Float32Array(9);
  beamGeo.setAttribute('position', new BufferAttribute(beamPos, 3));
  beamGeo.setAttribute('aT', new BufferAttribute(new Float32Array([0, 1, 1]), 1));
  beamGeo.setAttribute('aS', new BufferAttribute(new Float32Array([0, -1, 1]), 1));
  const beamMat = own(new ShaderMaterial({ vertexShader: G.beamVertex, fragmentShader: G.beamFragment, ...light, side: DoubleSide, uniforms: { uColor: { value: cCyanLin.clone().multiplyScalar(1.4) }, uTime, uOn: { value: 0 } } }));
  const beam = new Mesh(beamGeo, beamMat);
  beam.renderOrder = 9;
  world.add(beam);

  // motes around the robot and its hologram
  const MOTES = 320;
  const motePos = new Float32Array(MOTES * 3), moteSeed = new Float32Array(MOTES);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < MOTES; i++) { motePos.set([(rnd() - 0.5) * 6.5, rnd() * 5, (rnd() - 0.5) * 3], i * 3); moteSeed[i] = rnd(); }
  const moteGeo = own(new BufferGeometry());
  moteGeo.setAttribute('position', new BufferAttribute(motePos, 3));
  moteGeo.setAttribute('aSeed', new BufferAttribute(moteSeed, 1));
  const moteMat = own(new ShaderMaterial({ vertexShader: G.motesVertex, fragmentShader: G.motesFragment, ...light, uniforms: { uColor: { value: cCyanLin.clone().lerp(cAmberLin, 0.35).multiplyScalar(1.3) }, uTime, uOn: { value: 0 }, uSize: { value: 40 }, uHeight: { value: 5 } } }));
  const motes = new Points(moteGeo, moteMat);
  motes.renderOrder = 8;
  world.add(motes);

  const instanced = (base: Geo, n: number, attrs: Record<string, [Float32Array, number]>) => {
    const geo = new InstancedBufferGeometry();
    geo.index = base.index;
    geo.setAttribute('position', base.getAttribute('position'));
    geo.setAttribute('uv', base.getAttribute('uv'));
    for (const [name, [data, size]] of Object.entries(attrs)) geo.setAttribute(name, new InstancedBufferAttribute(data, size));
    geo.instanceCount = n;
    own(base);
    return own(geo);
  };

  // 2 · sheets
  const SHEETS = 15;
  const sheetsMat = own(new ShaderMaterial({
    vertexShader: G.sheetsVertex, fragmentShader: G.sheetsFragment, ...light, side: DoubleSide,
    uniforms: { ...holoU(), uT: { value: 0 }, uSpan: { value: 0.5 }, uAway: { value: hx }, uHand: { value: new Vector3() },
      uBin0: { value: cAmberLin.clone().multiplyScalar(1.8) }, uBin1: { value: cCyanLin.clone().multiplyScalar(1.8) }, uBin2: { value: lin(teal).multiplyScalar(2.2) } },
  }));
  const sheets = new Mesh(instanced(new PlaneGeometry(1, 1), SHEETS, {
    aSeed: [Float32Array.from({ length: SHEETS }, (_, i) => i / SHEETS), 1],
    aBin: [Float32Array.from({ length: SHEETS }, (_, i) => i % 3), 1],
    aIdx: [Float32Array.from({ length: SHEETS }, (_, i) => Math.floor(i / 3)), 1],
  }), sheetsMat);
  sheets.renderOrder = 11;
  holo.add(sheets);

  // 3 · the document and its data
  const docTex = own(documentTexture());
  const docMat = own(new ShaderMaterial({ vertexShader: G.planeVertex, fragmentShader: G.docFragment, ...light, side: DoubleSide, uniforms: { ...holoU(), tDoc: { value: docTex }, uScan: { value: 0 } } }));
  const doc = new Mesh(own(new PlaneGeometry(0.5, 0.66)), docMat);
  doc.renderOrder = 11;
  holo.add(doc);
  const DATA_ROWS = [0.89, 0.85, 0.75, 0.7, 0.66, 0.62, 0.58];          // where the data sit on the page (v)
  const DATA = DATA_ROWS.length * 2;
  const dataFrom = new Float32Array(DATA * 2), dataSlot = new Float32Array(DATA * 2), dataSize = new Float32Array(DATA * 2), dataKind = new Float32Array(DATA);
  const dataMat = own(new ShaderMaterial({
    vertexShader: G.dataVertex, fragmentShader: G.dataFragment, ...light,
    uniforms: { ...holoU(), uDoc: { value: new Vector3() }, uDocSize: { value: new Vector2(0.5, 0.66) }, uT: { value: 0 }, uScanFrom: { value: 0.4 }, uScanTime: { value: 2.2 } },
  }));
  const dataGeo = instanced(new PlaneGeometry(1, 1), DATA, { aFrom: [dataFrom, 2], aSlot: [dataSlot, 2], aSize: [dataSize, 2], aKind: [dataKind, 1] });
  const data = new Mesh(dataGeo, dataMat);
  data.renderOrder = 12;
  holo.add(data);

  // 4 · charts, on the palm
  const charts = new Group();
  world.add(charts);
  const ringMat = own(new ShaderMaterial({ vertexShader: G.planeVertex, fragmentShader: G.ringFragment, ...light, side: DoubleSide, uniforms: { ...holoU(), uGrow: { value: 0 } } }));
  const ring = new Mesh(own(new PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2)), ringMat);
  ring.renderOrder = 11;
  const BARS = 7;
  const barsMat = own(new ShaderMaterial({ vertexShader: G.barsVertex, fragmentShader: G.barsFragment, ...light, uniforms: { ...holoU(), uGrow: { value: 0 } } }));
  const bars = new Mesh(instanced(new PlaneGeometry(1, 1), BARS, {
    aX: [Float32Array.from({ length: BARS }, (_, i) => (i - (BARS - 1) / 2) * 0.1), 1],
    aH: [Float32Array.from([0.16, 0.24, 0.2, 0.32, 0.38, 0.45, 0.52]), 1],
    aSeed: [Float32Array.from({ length: BARS }, (_, i) => i / (BARS - 1)), 1],
  }), barsMat);
  bars.renderOrder = 12;
  const graphMat = own(new ShaderMaterial({ vertexShader: G.planeVertex, fragmentShader: G.graphFragment, ...light, side: DoubleSide, uniforms: { ...holoU(), uGrow: { value: 0 } } }));
  const graph = new Mesh(own(new PlaneGeometry(1.0, 0.62).translate(0, 0.42, -0.2)), graphMat);
  graph.renderOrder = 11;
  charts.add(ring, bars, graph);

  // 5 · screens and links
  const uiTex = own(panelsTexture());
  const screenU = [0, 1, 2, 3].map(() => new Vector3());
  const screensMat = own(new ShaderMaterial({
    vertexShader: G.screensVertex, fragmentShader: G.screensFragment, ...light, side: DoubleSide,
    uniforms: { ...holoU(), tUi: { value: uiTex }, uScreen: { value: [0, 1, 2, 3].map(() => new Vector4(0, 0, 0, 1)) } },
  }));
  const screens = new Mesh(instanced(new PlaneGeometry(1, 1), 4, { aIdx: [Float32Array.from([0, 1, 2, 3]), 1] }), screensMat);
  screens.renderOrder = 11;
  world.add(screens);
  const SEG = 48;
  const lt = new Float32Array(4 * (SEG + 1) * 2), ls = new Float32Array(lt.length), ll = new Float32Array(lt.length), idx: number[] = [];
  for (let l = 0; l < 4; l++) for (let i = 0; i <= SEG; i++) for (let s = 0; s < 2; s++) {
    const v = (l * (SEG + 1) + i) * 2 + s;
    lt[v] = i / SEG; ls[v] = s ? 1 : -1; ll[v] = l;
    if (i < SEG && s === 0) { const a = v, b = v + 1, c = v + 2, d = v + 3; idx.push(a, b, c, b, d, c); }
  }
  const linkGeo = own(new BufferGeometry());
  linkGeo.setAttribute('position', new BufferAttribute(new Float32Array(lt.length * 3), 3));
  linkGeo.setAttribute('aT', new BufferAttribute(lt, 1));
  linkGeo.setAttribute('aSide', new BufferAttribute(ls, 1));
  linkGeo.setAttribute('aLine', new BufferAttribute(ll, 1));
  linkGeo.setIndex(idx);
  const linksMat = own(new ShaderMaterial({
    vertexShader: G.linksVertex, fragmentShader: G.linksFragment, ...light, side: DoubleSide,
    uniforms: { ...holoU(), uA: { value: new Vector3() }, uB: { value: screenU.map(() => new Vector3()) }, uC: { value: screenU.map(() => new Vector3()) }, uWidth: { value: 0.012 } },
  }));
  const links = new Mesh(linkGeo, linksMat);
  links.renderOrder = 10;
  world.add(links);

  // =====================================================================================
  // the pass that puts it on the shared canvas
  // =====================================================================================
  const finish = createFinish(host, own);
  const FU = finish.material.uniforms;
  let target: WebGLRenderTarget | null = null;
  let ready = false, width = 2, height = 2, cssW = 1, cssH = 1;

  await breathe();                                             // built over a few frames: no long task
  // ---------- state ----------
  let power = robot.poster ? 1 : 0, awake = false;
  const on = [0, 0, 0, 0, 0, 0];                         // each hologram, eased
  const clock = [0, 0, 0, 0, 0, 0];                      // seconds since each was called
  let active = 0;
  const look = { yaw: 0, pitch: 0, ex: 0, ey: 0 };
  let lastPointer = -10, pointerAt = { x: 0, y: 0 };
  const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), v4 = new Vector3();
  const visorW = new Vector3(), palmW = new Vector3(), coreW = new Vector3(), headW = new Vector3();
  let holoSpan = 0.5, holoScale = 1;
  const laid = new Float32Array(10);                    // the boxes the last layout used
  const relayout = () => {
    const b = robot.box, h = robot.holo;
    const now = [b.x, b.y, b.w, b.h, h.x, h.y, h.w, h.h, cssW, cssH];
    if (now.every((v, i) => Math.abs(v - laid[i]) < 0.5)) return;
    laid.set(now);
    layout();
  };
  const inv = new Matrix4();

  /** fit the robot into robot.box and the holograms into robot.holo (CSS px in the host) */
  const layout = () => {
    const box = robot.poster ? { x: 0, y: 0, w: cssW, h: cssH } : robot.box;
    const px = Math.min(box.h / SPAN_H, box.w / SPAN_W);        // CSS px per world unit at the robot
    const d = distanceFor(camera, 1, px, cssH);
    const unit = boxAt(camera, { x: box.x, y: box.y + box.h - 1, w: box.w, h: 1 }, cssW, cssH, d, v1);
    root.position.set(v1.x, v1.y - BOTTOM + 0 * unit, v1.z);
    // the holograms: a box in front of the robot
    const dh = d * HOLO_DEPTH;
    const hb = robot.holo;
    const hu = boxAt(camera, hb, cssW, cssH, dh, v2);
    holo.position.copy(v2);
    holoScale = hb.h * hu;
    holo.scale.setScalar(holoScale);
    holoSpan = hb.w / Math.max(hb.h, 1) / 2;
    frame.scale.set(holoSpan * 2, 1, 1);
    FU.uGlowAtA.value.set((box.x + box.w * 0.5) / cssW, 1 - (box.y + box.h * 0.36) / cssH, (box.h / cssH) * 0.42);
    FU.uGlowAtB.value.set((hb.x + hb.w * 0.5) / cssW, 1 - (hb.y + hb.h * 0.5) / cssH, (hb.h / cssH) * 0.5);
    (frameMat.uniforms.uSize.value as Vector2).set(holoSpan * 2, 1);
    sheetsMat.uniforms.uSpan.value = holoSpan;
    // document on the side away from the robot, its table on the robot's side
    const away = hx;
    doc.position.set(away * holoSpan * 0.42, 0.02, 0);
    (dataMat.uniforms.uDoc.value as Vector3).set(away * holoSpan * 0.42, 0.02, 0);
    const tableX = -away * holoSpan * 0.42;
    DATA_ROWS.forEach((v, i) => {
      const row = i * 2;
      dataFrom.set([0.16, v], row * 2); dataFrom.set([0.42, v], row * 2 + 2);
      const y = 0.3 - i * 0.095;
      const kw = Math.min(holoSpan * 0.22, 0.13), vw = Math.min(holoSpan * 0.42, 0.24);
      dataSlot.set([tableX - (kw + vw) / 2 + kw / 2 - 0.01, y], row * 2); dataSlot.set([tableX + kw / 2 + 0.01, y], row * 2 + 2);
      dataSize.set([kw, 0.034], row * 2); dataSize.set([vw, 0.034], row * 2 + 2);
      dataKind[row] = 0; dataKind[row + 1] = 1;
    });
    (['aFrom', 'aSlot', 'aSize', 'aKind'] as const).forEach((n) => { (dataGeo.getAttribute(n) as InstancedBufferAttribute).needsUpdate = true; });
    // the screens of service 5: three in the hologram's box, one above the robot's head
    const sw = Math.min(holoSpan * 0.95, 0.5) * holoScale;
    const S = screensMat.uniforms.uScreen.value as Vector4[];
    const put = (i: number, lx: number, ly: number) => {
      v3.set(lx, ly, 0).multiplyScalar(holoScale).add(holo.position);
      S[i].set(v3.x, v3.y, v3.z, sw);
      screenU[i].copy(v3);
    };
    put(0, away * holoSpan * 0.42, 0.28);
    put(1, -away * holoSpan * 0.1, -0.02);
    put(2, away * holoSpan * 0.4, -0.32);
    v4.set(root.position.x - hx * 0.5, root.position.y + 1.85, root.position.z + 0.2);
    // on a portrait screen the head is near the top: keep this screen under the header line, inside the frame
    const halfH = (camera.position.z - v4.z) * Math.tan((camera.fov * Math.PI) / 360);
    v4.y = Math.min(v4.y, halfH * (1 - (2 * 76) / cssH) - sw * 0.85 * 0.4);
    S[3].set(v4.x, v4.y, v4.z, sw * 0.85);
    screenU[3].copy(v4);
    // motes live round the whole scene
    motes.position.set((root.position.x + holo.position.x) / 2, root.position.y + 0.2, root.position.z * 0.5 + holo.position.z * 0.5);
  };

  const target3 = new Vector3();
  const aim = (dt: number, t: number) => {
    // what the head looks at: the pointer (desktop, recently moved) · the hologram of the service · the visitor
    head.updateWorldMatrix(true, false);
    headW.set(0, 0.45, 0.1).applyMatrix4(head.matrixWorld);
    const P = robot.pointer;
    if (P.on && (P.x !== pointerAt.x || P.y !== pointerAt.y)) { lastPointer = t; pointerAt = { x: P.x, y: P.y }; }
    const usePointer = !robot.poster && P.on && t - lastPointer < 2.5;
    if (usePointer) {
      // the pointer, on a plane between the visitor and the robot
      v1.set(P.x, P.y, 0.5).unproject(camera).sub(camera.position).normalize();
      const k = (headW.z + (camera.position.z - headW.z) * 0.55 - camera.position.z) / v1.z;
      target3.copy(camera.position).addScaledVector(v1, k);
    } else if (active > 0 && !robot.poster) {
      target3.copy(active === 4 ? v3.set(palmW.x, palmW.y + 0.45, palmW.z) : holo.position);
    } else {
      target3.copy(camera.position);
    }
    v2.copy(target3).sub(headW);
    const yawW = Math.atan2(v2.x, v2.z), pitchW = Math.atan2(v2.y, Math.hypot(v2.x, v2.z));
    const yaw = clamp(yawW - root.rotation.y, -0.75, 0.75), pitch = clamp(pitchW, -0.32, 0.36);
    const k = ease(dt, usePointer ? 0.22 : 0.45);
    look.yaw += (yaw - look.yaw) * k;
    look.pitch += (pitch - look.pitch) * k;
    // the eyes lead the head a little
    const ke = ease(dt, 0.08);
    look.ex += (clamp((yaw - look.yaw) * 4 + Math.sin(t * 0.7) * 0.08 * (usePointer ? 0 : 1), -1, 1) - look.ex) * ke;
    look.ey += (clamp((pitch - look.pitch) * 4, -1, 1) - look.ey) * ke;
  };

  const lerpPose = (to: Pose, k: number) => {
    for (let i = 0; i < 3; i++) { pose.sh[i] = mix(pose.sh[i], to.sh[i], k); pose.wr[i] = mix(pose.wr[i], to.wr[i], k); }
    pose.el = mix(pose.el, to.el, k);
    shoulder.rotation.set(pose.sh[0], pose.sh[1], pose.sh[2]);
    elbow.rotation.x = pose.el;
    wrist.rotation.set(pose.wr[0], pose.wr[1], pose.wr[2]);
  };

  const setBeam = (from: Vector3, a: Vector3, b: Vector3) => {
    beamPos.set([from.x, from.y, from.z, a.x, a.y, a.z, b.x, b.y, b.z]);
    (beamGeo.getAttribute('position') as BufferAttribute).needsUpdate = true;
  };

  return {
    host,
    scene: finish.scene,
    camera: finish.camera,
    ready: () => ready,

    async prepare(renderer: WebGLRenderer) {
      const env = await studioEnv(renderer);
      world.environment = env;
      world.environmentIntensity = 0.42;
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

      // ---------- power ----------
      const want = robot.poster || robot.wake > 0.45 ? 1 : robot.wake < 0.15 ? 0 : awake ? 1 : 0;
      awake = want === 1;
      power = robot.poster ? 1 : clamp(power + (want ? dt / 2.1 : -dt / 1.4));
      const flick = power < 0.55 ? (Math.sin(t * 61) * Math.sin(t * 23.7) > 0.1 ? 1 : 0.12) : 1;
      const eyeOn = smooth((power - 0.12) / 0.45) * flick;
      const lift = smooth((power - 0.4) / 0.6);
      const glowOn = smooth((power - 0.25) / 0.5);
      eyeMat.uniforms.uOn.value = eyeOn * (0.92 + 0.08 * Math.sin(t * 1.7));
      (accent.color as Color).copy(cAmberLin).multiplyScalar(0.15 + glowOn * 2.9 * (0.9 + 0.1 * Math.sin(t * 2.2)));
      (coreGlow.color as Color).copy(cAmberLin).multiplyScalar(0.05 + glowOn * 2.2 * (0.8 + 0.2 * Math.sin(t * 2.2)));

      // ---------- holograms on / off ----------
      const step = robot.poster ? 0 : robot.step;
      const now = Math.round(step), live = Math.abs(step - now) < 0.35 && power > 0.6 ? now : 0;
      if (live !== active) { active = live; if (live) clock[live] = 0; }
      for (let i = 1; i <= 5; i++) {
        on[i] = clamp(on[i] + (i === active ? dt / 0.6 : -dt / 0.4));
        if (i === active) clock[i] += dt;
      }

      // ---------- the body ----------
      lerpPose((cssW / cssH < 0.8 ? COMPACT : POSES)[POSE_OF[active]], ease(dt, 0.5));
      torso.rotation.x = mix(0.08, 0, lift) + Math.sin(t * 1.05) * 0.006;
      torso.position.y = Math.sin(t * 1.05) * 0.012;
      root.updateMatrixWorld(true);
      wrist.updateWorldMatrix(true, false);
      palmW.copy(palm).applyMatrix4(wrist.matrixWorld);
      aim(dt, t);
      head.rotation.set(mix(0.5, 0, lift) - look.pitch * lift, look.yaw * lift + mix(hx * -0.15, 0, lift), mix(-0.08, 0, lift) + Math.sin(t * 0.6) * 0.012);
      (eyeMat.uniforms.uLook.value as Vector2).set(look.ex, look.ey);
      root.updateMatrixWorld(true);
      visorW.set(0, 0.43, 0.42).applyMatrix4(head.matrixWorld);
      coreW.copy(core.position).applyMatrix4(torso.matrixWorld);

      // ---------- holograms ----------
      const field = Math.max(on[1], on[2] * 0.85, on[3], on[5] * 0.5);
      frameMat.uniforms.uOn.value = field;
      moteMat.uniforms.uOn.value = 0.25 + glowOn * 0.35 + field * 0.4;
      // the beam: from the visor (chat, document) or the palm (sheets) to the hologram's near edge
      const near = -hx;                                       // the hologram's edge that faces the robot
      const edgeX = near * holoSpan;
      let beamOn = 0;
      if (on[1] > 0 || on[3] > 0) {
        v1.set(edgeX * (on[3] > on[1] ? 0.1 : 0.9), 0.42, 0).multiplyScalar(holoScale).add(holo.position);
        v2.set(edgeX * (on[3] > on[1] ? 0.1 : 0.9), -0.42, 0).multiplyScalar(holoScale).add(holo.position);
        if (on[3] > on[1]) { v1.set(hx * holoSpan * 0.42 - 0.25 * hx, 0.0, 0).multiplyScalar(holoScale).add(holo.position); v2.copy(v1); v1.y += 0.33 * holoScale; v2.y -= 0.33 * holoScale; }
        setBeam(visorW, v1, v2);
        beamOn = Math.max(on[1], on[3]) * eyeOn;
      } else if (on[2] > 0) {
        v1.set(edgeX * 0.7, 0.3, 0).multiplyScalar(holoScale).add(holo.position);
        v2.set(edgeX * 0.7, -0.3, 0).multiplyScalar(holoScale).add(holo.position);
        setBeam(palmW, v1, v2);
        beamOn = on[2] * 0.7;
      }
      beamMat.uniforms.uOn.value = beamOn;
      beam.visible = beamOn > 0.001;

      // 2 · sheets
      sheets.visible = on[2] > 0.001;
      sheetsMat.uniforms.uOn.value = on[2];
      sheetsMat.uniforms.uT.value = clock[2] - 0.5;
      inv.copy(holo.matrixWorld).invert();
      (sheetsMat.uniforms.uHand.value as Vector3).copy(palmW).applyMatrix4(inv);
      // 3 · document
      doc.visible = data.visible = on[3] > 0.001;
      docMat.uniforms.uOn.value = dataMat.uniforms.uOn.value = on[3];
      docMat.uniforms.uScan.value = clamp((clock[3] - 0.4) / 2.2);
      dataMat.uniforms.uT.value = clock[3];
      // 4 · charts on the palm (they face the visitor, upright)
      charts.visible = on[4] > 0.001;
      charts.position.set(palmW.x, palmW.y + 0.08, palmW.z);
      charts.scale.setScalar(1.25 + 0.1 * on[4]);
      charts.rotation.y = -root.rotation.y * 0.5;
      const grow = clamp((clock[4] - 0.3) / 2.4);
      ringMat.uniforms.uOn.value = barsMat.uniforms.uOn.value = graphMat.uniforms.uOn.value = on[4];
      ringMat.uniforms.uGrow.value = barsMat.uniforms.uGrow.value = smooth(grow * 1.4);
      graphMat.uniforms.uGrow.value = clamp((clock[4] - 0.9) / 2.2);
      // 5 · screens and links
      screens.visible = links.visible = on[5] > 0.001;
      screensMat.uniforms.uOn.value = clamp(clock[5] / 1.2) * on[5];
      linksMat.uniforms.uOn.value = on[5] * clamp(clock[5] / 1.6);
      (linksMat.uniforms.uA.value as Vector3).copy(coreW);
      const B = linksMat.uniforms.uB.value as Vector3[], C = linksMat.uniforms.uC.value as Vector3[];
      screenU.forEach((s, i) => {
        B[i].copy(s);
        C[i].copy(coreW).lerp(s, 0.5);
        C[i].z += 1.2; C[i].y += i === 3 ? 0.2 : -0.35;
      });
      linksMat.uniforms.uWidth.value = 0.014 * holoScale;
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
