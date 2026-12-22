/**
 * Act `films` — Home hero, the signature moment and the mark beside About ("Six Films, One Mark").
 * One full-screen quad (shaders/films.glsl.ts) over the page's own <video> elements: scenes/films.ts owns the layout, the
 * attention and the scroll and writes bridge.films; this act only draws it. Until a film plays, its poster is the texture,
 * so the canvas always matches the DOM version it replaces. The mark's outline is a signed distance field baked here from
 * the real paths of src/assets/logo/waysz-mark.svg (same class names → the final logo needs no change here).
 */
import {
  ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGFormat,
  Scene, ShaderMaterial, Texture, Vector2, Vector3, Vector4, VideoTexture,
} from 'three';
import type { Act } from '../stage';
import { films } from '../bridge';
import { token } from './util';
import { filmsFrag, filmsVert } from '../shaders/films.glsl';
import raw from '../../../assets/logo/waysz-mark.svg?raw';

const PAD = 0.12;          // margin around the viewBox, so the shadow has distances to read outside the mark
const FIELD_W = 640;

/** squared-distance transform of one row / column (Felzenszwalb & Huttenlocher) */
function edt1d(f: Float64Array, d: Float64Array, v: Int32Array, z: Float64Array, n: number) {
  let k = 0;
  v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s: number;
    do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
    v[++k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  for (let q = 0, j = 0; q < n; q++) { while (z[j + 1] < q) j++; const r = v[j]; d[q] = f[r] + (q - r) * (q - r); }
}
function edt(grid: Float64Array, w: number, h: number) {
  const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    edt1d(f, d, v, z, h);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x];
    edt1d(f, d, v, z, w);
    for (let x = 0; x < w; x++) grid[y * w + x] = Math.sqrt(d[x]);
  }
}

/** [1 2 1] along one axis (`step`: 1 = rows, the width = columns) */
function soften(from: Float64Array, to: Float64Array, step: number) {
  for (let i = 0; i < from.length; i++) to[i] = ((from[i - step] ?? from[i]) + 2 * from[i] + (from[i + step] ?? from[i])) / 4;
}

/** the mark as distances (viewBox units): r = the two wings, g = the plane */
function markField() {
  const svg = new DOMParser().parseFromString(raw, 'image/svg+xml').documentElement;
  const [vx, vy, vw, vh] = svg.getAttribute('viewBox')!.split(/\s+/).map(Number);
  const scale = FIELD_W / (vw * (1 + 2 * PAD));
  const w = FIELD_W, h = Math.round(vh * (1 + 2 * PAD) * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const data = new Uint16Array(w * h * 2);
  ['.mark-wing-left, .mark-wing-right', '.mark-plane'].forEach((sel, ch) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(scale, 0, 0, scale, (vw * PAD - vx) * scale, (vh * PAD - vy) * scale);
    svg.querySelectorAll(sel).forEach((p) => ctx.fill(new Path2D(p.getAttribute('d')!)));
    const px = ctx.getImageData(0, 0, w, h).data;
    const out = new Float64Array(w * h), inn = new Float64Array(w * h);
    for (let i = 0; i < w * h; i++) {                     // sub-pixel edges from the antialiased coverage
      const a = px[i * 4 + 3] / 255;
      out[i] = a >= 1 ? 0 : a <= 0 ? 1e12 : Math.max(0, 0.5 - a) ** 2;
      inn[i] = a <= 0 ? 0 : a >= 1 ? 1e12 : Math.max(0, a - 0.5) ** 2;
    }
    edt(out, w, h); edt(inn, w, h);
    for (let i = 0; i < w * h; i++) out[i] = (out[i] - inn[i]) / scale;
    // two soft passes: a smooth slope along the whole edge, so the bevel's light runs without steps
    for (let pass = 0; pass < 3; pass++) { soften(out, inn, 1); soften(inn, out, w); }
    for (let i = 0; i < w * h; i++) data[i * 2 + ch] = DataUtils.toHalfFloat(out[i]);
  });
  const tex = new DataTexture(data, w, h, RGFormat, HalfFloatType);
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return { tex, box: vw };
}

/** `paper`: an element of the light section — its background is what the night turns into */
export async function createFilms(host: HTMLElement, paper: Element): Promise<Act> {
  const plain = (el: HTMLImageElement) => {
    const t = new Texture(el);
    t.minFilter = t.magFilter = LinearFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  };
  await Promise.all(films.sources.map(({ poster }) => poster.decode().catch(() => {})));
  const maps: Texture[] = films.sources.map(({ poster }) => plain(poster));
  const live = maps.map(() => false);
  const { tex, box } = markField();

  const uniforms = {
    uSize: { value: new Vector2(1, 1) }, uPx: { value: 1 }, uTime: { value: 0 },
    uRect: { value: films.panels.map(() => new Vector4()) },
    uFilm: { value: films.panels.map(() => new Vector2(1, 1)) },
    uState: { value: films.panels.map(() => new Vector3()) },
    uHue: { value: films.sources.map(({ key }) => token(`--color-area-${key}`, host)) },
    uField: { value: tex }, uMark: { value: new Vector4(0, 0, 1, 1) },
    uRadius: { value: 0 }, uMorph: { value: 0 }, uLight: { value: 0 }, uPlane: { value: 0 }, uPointer: { value: new Vector2() },
    uNight: { value: token('--color-bg', host) }, uPaper: { value: token('--color-bg', paper) }, uAccent: { value: token('--color-accent', host) },
    ...Object.fromEntries(maps.map((m, i) => [`uF${i}`, { value: m }])),
  } as Record<string, { value: unknown }>;

  const material = new ShaderMaterial({
    vertexShader: filmsVert, fragmentShader: filmsFrag(PAD, box), uniforms, depthTest: false, depthWrite: false,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new Scene();
  scene.add(quad);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const u = material.uniforms;

  return {
    host, scene, camera,
    ready: () => true,
    update(time) {
      // a film that has started to play replaces its poster
      films.sources.forEach(({ video }, i) => {
        if (live[i] || video.readyState < 2 || !video.currentTime) return;
        live[i] = true;
        maps[i].dispose();
        const v = new VideoTexture(video);
        v.minFilter = v.magFilter = LinearFilter;
        v.generateMipmaps = false;
        u[`uF${i}`].value = maps[i] = v;
      });
      films.panels.forEach((p, i) => {
        (u.uRect.value as Vector4[])[i].set(p.x, p.y, p.w, p.h);
        (u.uFilm.value as Vector2[])[i].set(p.fw, p.fh);
        (u.uState.value as Vector3[])[i].set(p.glow, p.on, p.sweep);
      });
      const { mark, pointer } = films;
      (u.uMark.value as Vector4).set(mark.x, mark.y, mark.w, mark.h);
      (u.uPointer.value as Vector2).set(pointer.x, pointer.y);
      u.uRadius.value = films.radius; u.uMorph.value = films.morph; u.uLight.value = films.light; u.uPlane.value = films.plane;
      u.uTime.value = time;
    },
    resize(width) {
      (u.uSize.value as Vector2).set(host.clientWidth, host.clientHeight);
      u.uPx.value = width / Math.max(host.clientWidth, 1);
    },
    dispose() {
      maps.forEach((m) => m.dispose());
      tex.dispose();
      quad.geometry.dispose();
      material.dispose();
    },
  };
}
