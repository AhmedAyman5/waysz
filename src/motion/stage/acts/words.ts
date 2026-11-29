/**
 * Act "words" — Certified Translation & Interpreting, "The Living Word": one greeting floating as thousands of
 * glowing particles. In the hero it flies apart and re-forms the same greeting in other scripts (its own idle cycle
 * + the scroll), each script arriving with its own rhythm; in the call it gathers once more into the visitor's own
 * greeting above the buttons. The pointer is a voice (particles near it scatter, glow and flow back); a tap ripples.
 * The clouds are baked at build time (scripts/build-word-clouds.mjs → public/media/words/greetings.bin): nothing is
 * sampled or shaped here, and no text is drawn — the canvas is decorative (aria-hidden), the DOM text is whole.
 * One act per host (hero, call), same file (cached). Full scene on every device (quality policy): 10 000 particles,
 * two passes (halo + core), a curl-noise flow in the vertex shader. The CPU only writes uniforms.
 * Reads `WordsState` from ../bridge (written by scenes/translation-hero.ts and translation-call.ts).
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DataTexture, FloatType, Mesh, NearestFilter, OrthographicCamera,
  PlaneGeometry, Points, RGFormat, Scene, ShaderMaterial, Vector2, Vector4,
} from 'three';
import type { Act } from '../stage';
import { words as bridge, WORDS_SCROLL, type WordsState } from '../bridge';
import { backdropFragment, backdropVertex, particleFragment, particleVertex } from '../shaders/words.glsl';
import { token } from './util';

/** the baked words, in the file's order (scripts/build-word-clouds.mjs): index 0 = مرحبًا, 1 = Welcome */
export const WORD_ORDER = ['مرحبًا', 'Welcome', 'Bienvenue', '欢迎', 'Willkommen', 'स्वागत है', 'Benvenuto', 'ようこそ', 'Bienvenido', '환영합니다', 'Добро пожаловать', 'خوش آمدید', 'Hoş geldiniz'] as const;
export const FINAL_WORD = { ar: 0, en: 1 } as const;
const URL_ = '/media/words/greetings.bin';
const COPIES = 2;                   // each sample is drawn twice (a hair apart): 2 × 5000 particles
const TEX_W = 1000;                 // the clouds as a texture: 1000 texels wide, N / 1000 rows per word (≤ 2048 everywhere)
const PERIOD = 4.2;                 // idle cycle: seconds per word (rest + flight)
const TRAIL = 6;

interface Clouds { count: number; n: number; modes: number[]; data: Float32Array }
let cache: Promise<Clouds> | null = null;
const load = () =>
  (cache ??= fetch(URL_).then((r) => {
    if (!r.ok) throw new Error(`[words] ${r.status}`);
    return r.arrayBuffer();
  }).then((buf) => {
    const v = new DataView(buf);
    if (String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3)) !== 'WZW1') throw new Error('[words] bad file');
    const count = v.getUint16(4, true), n = v.getUint16(6, true);
    const modes = Array.from({ length: count }, (_, i) => v.getUint8(8 + i));
    let o = 8 + count;
    o += (4 - (o % 4)) % 4;
    const rows = Math.ceil(n / TEX_W);
    const data = new Float32Array(TEX_W * rows * count * 2);
    for (let w = 0; w < count; w++) for (let i = 0; i < n; i++) {
      const t = ((w * rows + Math.floor(i / TEX_W)) * TEX_W + (i % TEX_W)) * 2;
      data[t] = v.getInt16(o, true) / 16384;
      data[t + 1] = v.getInt16(o + 2, true) / 16384;
      o += 4;
    }
    return { count, n, modes, data };
  }));

/** small seeded generator: the same particles on every visit (and in the stills) */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export interface WordsOptions {
  cycle: boolean;                   // hero: the greetings take turns · call: one word (`final`) settles
  final: number;                    // the word to show (call) / to start from (hero)
  desktop: boolean;                 // a mouse: depth lean with the pointer
}

export async function createWordsAct(host: HTMLElement, state: WordsState, opts: WordsOptions): Promise<Act> {
  const clouds = await load();
  const { count, n, modes } = clouds;
  const rows = Math.ceil(n / TEX_W);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, -10, 10);

  const tex = new DataTexture(clouds.data, TEX_W, rows * count, RGFormat, FloatType);
  tex.minFilter = tex.magFilter = NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  const poster = bridge.poster;
  const res = new Vector2(1, 1);
  const box = new Vector4(0.5, 0.5, 0.2, 0.1);

  // ---------- backdrop ----------
  const back = {
    uRes: { value: res }, uBox: { value: box },
    uTime: { value: 0 }, uBlack: { value: poster >= 0 ? 1 : 0 }, uGrain: { value: poster >= 0 ? 0 : 1 },
    uInk: { value: 1 }, uLight: { value: 1 },
    uBg: { value: token('--color-bg', host) },
    uInkCol: { value: token('--color-area-translation', host) },
    uGold: { value: token('--color-accent', host) },
  };
  const backMat = new ShaderMaterial({ uniforms: back, vertexShader: backdropVertex, fragmentShader: backdropFragment, depthTest: false, depthWrite: false });
  const backMesh = new Mesh(new PlaneGeometry(2, 2), backMat);
  backMesh.frustumCulled = false;
  backMesh.renderOrder = 0;
  scene.add(backMesh);

  // ---------- particles ----------
  const total = n * COPIES;
  const index = new Float32Array(total), rand = new Float32Array(total * 4), pos = new Float32Array(total * 3);
  const r = seeded(41);
  for (let i = 0; i < total; i++) {
    index[i] = i % n;
    rand.set([r(), r(), r(), r()], i * 4);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));   // unused (the shader places every point)
  geo.setAttribute('aIndex', new BufferAttribute(index, 1));
  geo.setAttribute('aRand', new BufferAttribute(rand, 4));

  const trail = Array.from({ length: TRAIL }, () => new Vector4(0, 0, 0, 80));
  const ripple = new Vector4(0, 0, 0, 0);
  const shared = {
    uWords: { value: tex },
    uA: { value: opts.final }, uB: { value: opts.final }, uMix: { value: 0 }, uMode: { value: modes[opts.final] ?? 1 },
    uCentre: { value: new Vector2() }, uScale: { value: 100 },
    uTime: { value: 0 }, uScatter: { value: state.scatter }, uPx: { value: 1 }, uSize: { value: 2 }, uCopy: { value: 1 },
    uFlow: { value: 1 }, uLean: { value: new Vector2() }, uTrail: { value: trail }, uRipple: { value: ripple },
    uView: { value: new Vector2(1, 1) },
    uGold: { value: token('--color-accent', host, ['--color-ink', 82]) },
    uSky: { value: token('--color-focus', host, ['--color-ink', 62]) },
    uInkCol: { value: token('--color-area-translation', host) },
    uWhite: { value: token('--color-ink', host) },
    uBright: { value: 1 },
  };
  const defines = { TEX_W, ROWS: rows };
  const vertex = particleVertex.replace(
    'texelFetch(uWords, ivec2(i, int(uA + 0.5)), 0)', 'texelFetch(uWords, ivec2(i % TEX_W, int(uA + 0.5) * ROWS + i / TEX_W), 0)',
  ).replace(
    'texelFetch(uWords, ivec2(i, int(uB + 0.5)), 0)', 'texelFetch(uWords, ivec2(i % TEX_W, int(uB + 0.5) * ROWS + i / TEX_W), 0)',
  );
  const pass = (halo: boolean) => new ShaderMaterial({
    uniforms: { ...shared, uHalo: { value: halo ? 3.6 : 1 }, uHaloPass: { value: halo ? 1 : 0 } },
    defines, vertexShader: vertex, fragmentShader: particleFragment,
    transparent: true, blending: AdditiveBlending, depthTest: false, depthWrite: false,
  });
  const haloMat = pass(true), coreMat = pass(false);
  const halo = new Points(geo, haloMat), core = new Points(geo, coreMat);
  halo.frustumCulled = core.frustumCulled = false;
  halo.renderOrder = 1;
  core.renderOrder = 2;
  scene.add(halo, core);

  // ---------- state over time ----------
  let auto = 0, prev = -1, head = 0, lastPush = 0, tapSeen = state.tap.n, rippleAge = 9;
  let w = 1, h = 1;                                       // host size (CSS px), from resize(): no layout read per frame
  const last = { x: -9999, y: -9999 };
  const lean = new Vector2();
  const wrap = (i: number) => ((i % count) + count) % count;

  return {
    host,
    scene,
    camera,
    ready: () => true,
    update(time) {
      const dt = prev < 0 ? 0 : Math.min(Math.max(time - prev, 0), 0.1);
      prev = time;
      const t = poster >= 0 ? 2 : time;
      shared.uTime.value = back.uTime.value = t;

      // where the word stands
      const b = state.box;
      const s = Math.min(b.w / 2.6, b.h) * 0.96;
      shared.uScale.value = s;
      shared.uCentre.value.set(b.x + b.w / 2 - w / 2, h / 2 - (b.y + b.h / 2));
      shared.uSize.value = Math.max(1.35, s * 0.0088);
      shared.uView.value.set(w / 2, h / 2);
      box.set((b.x + b.w / 2) / w, 1 - (b.y + b.h / 2) / h, b.w / 2 / w, b.h / 2 / h);

      // which word, which next, how far between them
      if (poster >= 0) {
        shared.uA.value = shared.uB.value = poster;
        shared.uMix.value = 0;
        shared.uScatter.value = 0;
        shared.uFlow.value = 0;
        return;
      }
      if (opts.cycle) {
        auto += dt / PERIOD;
        const c = auto + state.flow * WORDS_SCROLL;
        const i = Math.floor(c), f = c - i;
        const a = wrap(opts.final + i), nb = wrap(opts.final + i + 1);
        const m = Math.min(Math.max((f - 0.4) / 0.6, 0), 1);
        shared.uA.value = a;
        shared.uB.value = nb;
        shared.uMix.value = m * m * (3 - 2 * m);
        shared.uMode.value = modes[nb];
      }
      shared.uScatter.value = state.scatter;
      back.uLight.value = 1 - state.scatter * 0.8;

      // the voice: a trail of points behind the pointer, fading
      const k = Math.exp(-dt * 1.7);
      trail.forEach((p) => { p.z *= k; });
      if (state.pointer.on) {
        const x = state.pointer.x - w / 2, y = h / 2 - state.pointer.y;
        const moved = Math.hypot(x - last.x, y - last.y);
        if (moved > 8 && time - lastPush > 0.05) {
          head = (head + 1) % TRAIL;
          trail[head].set(x, y, Math.min(0.35 + moved / 60, 1), Math.min(Math.max(s * 0.38, 46), 120));
          last.x = x; last.y = y; lastPush = time;
        }
      }
      // a tap: a ripple from that point
      if (state.tap.n !== tapSeen) {
        tapSeen = state.tap.n;
        rippleAge = 0;
        ripple.set(state.tap.x - w / 2, h / 2 - state.tap.y, 0, 1);
      }
      rippleAge += dt;
      ripple.z = rippleAge;
      ripple.w = Math.max(0, 1 - rippleAge / 1.4);

      // depth lean (a mouse only)
      if (opts.desktop && state.pointer.on) {
        const tx = (state.pointer.x / w - 0.5) * 2, ty = -(state.pointer.y / h - 0.5) * 2;
        lean.x += (tx - lean.x) * (1 - Math.exp(-dt * 2.5));
        lean.y += (ty - lean.y) * (1 - Math.exp(-dt * 2.5));
      }
      shared.uLean.value.copy(lean);
    },
    resize(width, height) {
      w = host.clientWidth || 1; h = host.clientHeight || 1;
      shared.uPx.value = width / w;
      res.set(width, height);
      camera.left = -w / 2; camera.right = w / 2; camera.top = h / 2; camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
    },
    dispose() {
      [backMesh.geometry, geo].forEach((g) => g.dispose());
      [backMat, haloMat, coreMat].forEach((m) => m.dispose());
      tex.dispose();
    },
  };
}
