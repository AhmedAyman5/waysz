/**
 * The Software page's studio — what its two solid acts (robot: "The Awakening", device: "An App Assembles") share.
 * Only one host draws at a time, so the two acts SHARE one render target (depth, 4× MSAA, linear HDR, mipmaps for the
 * bloom) and one environment map (the CC0 dusk sky already used by the Legal and Hotels pages): the page's GPU memory
 * does not grow with the second act.
 *   studioEnv(renderer)       the PMREM environment (loaded once)
 *   studioTarget(renderer, w, h)  the shared target at the size of the act that draws (re-created on a new size)
 *   createFinish(host, own)   the full-screen pass (shaders/studio.glsl.ts): background navy × (1 − alpha) + the picture
 *   warmUp(renderer, world)   NO STUTTER: compiles every program against a render target (the same programs the frames
 *                             will use), uploads every texture, then draws the whole world once into a 1×1 target so
 *                             every geometry buffer is on the GPU before the section comes on screen
 *   fit(camera, box, …)       where a DOM box (CSS px in the host) is in the world at a given distance from the camera
 */
import {
  EquirectangularReflectionMapping, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoToneMapping,
  OrthographicCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, UnsignedByteType, Vector2, Vector3,
  WebGLRenderTarget, type Camera, type Line, type Material, type Object3D, type PerspectiveCamera, type Points, type Texture,
  type WebGLRenderer,
} from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import type { StageBox } from '../bridge';
import { finishFragment, finishVertex } from '../shaders/studio.glsl';
import { breathe, token } from './util';

const shared = {
  users: 0,
  target: null as WebGLRenderTarget | null,
  warm: null as WebGLRenderTarget | null,
  env: null as Promise<Texture> | null,
  envTex: null as Texture | null,
};

export function studioUse() { shared.users++; }
export function studioRelease() {
  if (--shared.users > 0) return;
  shared.target?.dispose(); shared.target = null;
  shared.warm?.dispose(); shared.warm = null;
  shared.envTex?.dispose(); shared.envTex = null; shared.env = null;
}

export function studioEnv(renderer: WebGLRenderer) {
  shared.env ??= (async () => {
    const hdr = await new HDRLoader().loadAsync('/media/img/dusk-env.hdr');
    hdr.mapping = EquirectangularReflectionMapping;
    const pmrem = new PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();               // its shader in one task, the cube in the next
    await breathe();
    const env = pmrem.fromEquirectangular(hdr);
    pmrem.dispose();
    hdr.dispose();
    shared.envTex = env.texture;
    return env.texture;
  })();
  return shared.env;
}

const floatOk = (renderer: WebGLRenderer) =>
  renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');

/**
 * The shared target at exactly w × h. A new size gets a NEW target, never `setSize`: an MSAA + mipmapped target first
 * allocated small (an act preparing before its first resize, on a slow device) kept that short mip chain after
 * `setSize`, and the bloom read garbage mips (a white screen). Acts fetch it in `prerender`, so a target the other act
 * replaced is never sampled.
 */
export function studioTarget(renderer: WebGLRenderer, w: number, h: number) {
  w = Math.max(Math.round(w), 2); h = Math.max(Math.round(h), 2);
  if (shared.target && (shared.target.width !== w || shared.target.height !== h)) { shared.target.dispose(); shared.target = null; }
  shared.target ??= new WebGLRenderTarget(w, h, {
    type: floatOk(renderer) ? HalfFloatType : UnsignedByteType, depthBuffer: true, stencilBuffer: false, samples: 4,
    minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true,
  });
  return shared.target;
}

function warmTarget(renderer: WebGLRenderer) {
  shared.warm ??= new WebGLRenderTarget(1, 1, {
    type: floatOk(renderer) ? HalfFloatType : UnsignedByteType, depthBuffer: true, stencilBuffer: false,
  });
  return shared.warm;
}

/** every texture a material holds (built-in maps and shader uniforms) */
function texturesOf(material: Material, out: Set<Texture>) {
  const m = material as unknown as Record<string, unknown> & { uniforms?: Record<string, { value: unknown }> };
  for (const v of Object.values(m)) if ((v as Texture | null)?.isTexture) out.add(v as Texture);
  if (m.uniforms) for (const u of Object.values(m.uniforms)) if ((u.value as Texture | null)?.isTexture) out.add(u.value as Texture);
}

export async function warmUp(renderer: WebGLRenderer, world: Scene, camera: Camera) {
  await breathe();                                      // its own task (not the tail of the environment's)
  const hidden: Object3D[] = [];
  world.traverse((o) => { o.frustumCulled = false; if (!o.visible) { hidden.push(o); o.visible = true; } });
  const warm = warmTarget(renderer);
  const before = renderer.getRenderTarget(), mapping = renderer.toneMapping;
  renderer.toneMapping = NoToneMapping;
  renderer.setRenderTarget(warm);                       // the programs are keyed by their output: a target, like every frame
  const compiling = renderer.compileAsync(world, camera);
  renderer.setRenderTarget(before);
  renderer.toneMapping = mapping;
  await compiling;
  await breathe();

  const textures = new Set<Texture>();
  world.traverse((o) => {
    const mat = (o as Mesh).material;
    if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((m) => texturesOf(m, textures));
  });
  textures.forEach((t) => renderer.initTexture(t));
  await breathe();

  // every buffer (positions, instances) goes to the GPU once — a few objects per frame, so no frame runs long
  const drawn: Object3D[] = [];
  world.traverse((o) => { if ((o as Mesh).isMesh || (o as Points).isPoints || (o as Line).isLine) drawn.push(o); });
  const masks = drawn.map((o) => o.layers.mask), BATCH = Math.ceil(drawn.length / 4);
  for (let i = 0; i < drawn.length; i += BATCH) {
    // layers, not `visible`: a hidden parent would hide its children too (the camera sees layer 0 only)
    drawn.forEach((o, k) => { o.layers.mask = k >= i && k < i + BATCH ? 1 : 2; });
    renderer.toneMapping = NoToneMapping;
    renderer.setRenderTarget(warm);
    renderer.render(world, camera);
    renderer.setRenderTarget(before);
    renderer.toneMapping = mapping;
    await breathe();
  }
  drawn.forEach((o, k) => { o.layers.mask = masks[k]; });
  hidden.forEach((o) => { o.visible = false; });
}

/**
 * The shared target at the host's real size, allocated and drawn into once while the act prepares: the first frame on
 * screen then costs what every frame costs (the act's `resize` may not have run yet, so the size comes from the host).
 */
export async function studioFirstDraw(renderer: WebGLRenderer, host: HTMLElement, world: Scene, camera: Camera) {
  const pr = renderer.getPixelRatio();
  const target = studioTarget(renderer, Math.floor(host.clientWidth * pr), Math.floor(host.clientHeight * pr));   // = the canvas
  await breathe();
  drawWorld(renderer, target, world, camera);
  await breathe();
  return target;
}

export function createFinish(host: HTMLElement, own: <T extends { dispose(): void }>(x: T) => T) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const material = own(new ShaderMaterial({
    vertexShader: finishVertex, fragmentShader: finishFragment, depthTest: false, depthWrite: false,
    uniforms: {
      tScene: { value: null as Texture | null }, uRes: { value: new Vector2(1, 1) },
      uTime: { value: 0 }, uExposure: { value: 1 }, uBloom: { value: 1 },
      uBg: { value: token('--color-bg', host) },
      uGlowA: { value: token('--color-accent', host).multiplyScalar(0.1) },
      uGlowB: { value: token('--color-area-software', host).multiplyScalar(0.08) },
      uGlowAtA: { value: new Vector3(0.7, 0.5, 0.3) }, uGlowAtB: { value: new Vector3(0.4, 0.5, 0.25) },
    },
  }));
  const screen = new Mesh(own(new PlaneGeometry(2, 2)), material);
  screen.frustumCulled = false;
  scene.add(screen);
  return { scene, camera, material };
}

/** draw `world` into the shared target (linear light, alpha = solid coverage) */
export function drawWorld(renderer: WebGLRenderer, target: WebGLRenderTarget, world: Scene, camera: Camera) {
  const mapping = renderer.toneMapping, alpha = renderer.getClearAlpha();
  renderer.toneMapping = NoToneMapping;
  renderer.setClearAlpha(0);
  renderer.setRenderTarget(target);
  renderer.render(world, camera);
  renderer.setRenderTarget(null);
  renderer.setClearAlpha(alpha);
  renderer.toneMapping = mapping;
}

/**
 * A DOM box (CSS px inside the host of `cssW × cssH`) seen from `camera` at distance `d` along its view axis (the camera
 * looks down −z, unrotated): the world point at its centre and the world size of one CSS pixel there.
 */
export function boxAt(camera: PerspectiveCamera, box: StageBox, cssW: number, cssH: number, d: number, out: Vector3) {
  const halfH = d * Math.tan((camera.fov * Math.PI) / 360), unit = (2 * halfH) / Math.max(cssH, 1);
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  out.set(camera.position.x + (cx - cssW / 2) * unit, camera.position.y - (cy - cssH / 2) * unit, camera.position.z - d);
  return unit;
}
/** the distance at which `size` world units fill `px` CSS pixels on a host `cssH` tall */
export const distanceFor = (camera: PerspectiveCamera, size: number, px: number, cssH: number) =>
  (size * cssH) / (Math.max(px, 1) * 2 * Math.tan((camera.fov * Math.PI) / 360));
