/**
 * Act "hotel" — Hotel Management & Operation page, "The Night the Hotel Wakes".
 * The act is a small film studio: it owns WORLDS (each one a 3D scene with its own camera, built in its own module)
 * and a REEL (bridge.ts `HotelReel`) that says what to show — one world, or a glass door from one world to the next:
 *   cut = { a, b, t, wings }   t = 0 → world a · 0 < t < 1 → a door from a to b (wings 4 = revolving door, 2 = a pivot
 *   pane, its lighter form) · the scene that owns the scroll writes the cut, the act only draws it.
 * Worlds of part 1:
 *   model   acts/hotel-model.ts — the drafting table under one warm lamp, the blueprint that draws itself and stands up
 *           into a white-and-brass maquette, night falling, thousands of windows waking; then (stage 'properties') the
 *           same maquette on a turntable at night, morphing tower → serviced apartments → villas by a moonlit sea
 *   lobby   acts/hotel-lobby.ts — a grand lobby built from gold light: a skylight, god rays, dust, three pillars of light
 * Part 2 adds a world = one module exporting `create<X>World(kit)` + one key in WORLDS + HotelWorldKey (bridge.ts); a new
 * host on the page = createHotelAct(host, hotelReel('x'), ['x', …]) through the SAME renderer (several hosts are fine).
 *
 * DEPTH: the shared canvas has none, so every world draws into one of this act's render targets (depth, 4× MSAA, linear
 * HDR, mipmaps for the bloom) in `prerender`; `scene` is one full-screen pass (bloom, god rays, the door, ACES, vignette,
 * grain). During a door both worlds are drawn (A and B), otherwise one. The model world casts real shadows (a shadow map
 * of the lamp) — the renderer's shadow map is switched on in `prepare`. Every device gets all of it (quality policy);
 * only the stage's render scale adapts. The act is decorative: every word and link lives in the DOM.
 */
import {
  EquirectangularReflectionMapping, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoToneMapping,
  OrthographicCamera, PCFShadowMap, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, UnsignedByteType, Vector2,
  Vector3, WebGLRenderTarget, type Texture, type WebGLRenderer,
} from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import type { Act } from '../stage';
import type { HotelReel, HotelWorldKey } from '../bridge';
import { finishFragment, finishVertex } from '../shaders/hotel.glsl';
import { breathe, token } from './util';
import type { HotelKit, HotelView, HotelWorld } from './hotel-kit';
import { createModelWorld } from './hotel-model';
import { createLobbyWorld } from './hotel-lobby';

const WORLDS: Record<HotelWorldKey, (kit: HotelKit) => HotelWorld> = {
  model: createModelWorld,
  lobby: createLobbyWorld,
};

export async function createHotelAct(host: HTMLElement, reel: HotelReel, keys: HotelWorldKey[]): Promise<Act> {
  const keep: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => { keep.push(x); return x; };
  const kit: HotelKit = {
    host, own, time: { value: 0 },
    lin: (name, m) => token(name, host, m).convertSRGBToLinear(),
    srgb: (name, m) => token(name, host, m),
  };

  // the worlds, built one per idle moment (the act is created while the visitor scrolls)
  const worlds = new Map<HotelWorldKey, HotelWorld>();
  for (const key of keys) {
    worlds.set(key, WORLDS[key](kit));
    await breathe();
  }

  // ---------- the pass that puts one picture (or a door between two) on the shared canvas ----------
  let targets: WebGLRenderTarget[] = [];
  const scene = new Scene();
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const finish = own(new ShaderMaterial({
    vertexShader: finishVertex, fragmentShader: finishFragment, depthTest: false, depthWrite: false,
    defines: { RAYS: 32 },
    uniforms: {
      tA: { value: null as Texture | null }, tB: { value: null as Texture | null },
      uRes: { value: new Vector2(1, 1) }, uRay: { value: new Vector2(0.5, 0.9) }, uRayOn: { value: 0 },
      uDoor: { value: 0 }, uWings: { value: 4 }, uDoorOn: { value: 0 },
      uTime: kit.time, uExposure: { value: 1 }, uBloom: { value: 1 }, uDim: { value: 1 },
      uBrass: { value: kit.srgb('--color-area-hotels') }, uNavy: { value: kit.srgb('--color-bg') },
    },
  }));
  const screen = new Mesh(own(new PlaneGeometry(2, 2)), finish);
  screen.frustumCulled = false;
  scene.add(screen);

  let ready = false;
  const view: HotelView = { width: 2, height: 2, aspect: 1 };
  const shown: HotelWorld[] = [];                      // the worlds drawn this frame: [a] or [a, b]
  const ndc = new Vector3();
  let exposure = 1, bloom = 1;

  return {
    host,
    scene,
    camera: flat,
    ready: () => ready,

    async prepare(renderer) {
      renderer.shadowMap.enabled = true;               // the lamp's shadow over the maquette (model world)
      renderer.shadowMap.type = PCFShadowMap;
      const hdr = await new HDRLoader().loadAsync('/media/img/dusk-env.hdr');
      hdr.mapping = EquirectangularReflectionMapping;
      const pmrem = new PMREMGenerator(renderer);
      const env = own(pmrem.fromEquirectangular(hdr));
      pmrem.dispose();
      hdr.dispose();
      worlds.forEach((w) => { w.scene.environment = env.texture; });

      const float = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
      targets = [0, 1].map(() => own(new WebGLRenderTarget(Math.max(view.width, 2), Math.max(view.height, 2), {
        type: float ? HalfFloatType : UnsignedByteType, depthBuffer: true, stencilBuffer: false, samples: 4,
        minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true,
      })));
      finish.uniforms.tA.value = targets[0].texture;
      finish.uniforms.tB.value = targets[1].texture;
      for (const w of worlds.values()) { await renderer.compileAsync(w.scene, w.camera); await breathe(); }
      ready = true;
    },

    update(t, deltaMs) {
      const dt = Math.min(deltaMs, 50) / 1000;
      kit.time.value = t;
      const { a, b, t: door, wings } = reel.cut;
      const A = worlds.get(a), B = worlds.get(b);
      shown.length = 0;
      if (A) shown.push(A);
      const doorOn = !!B && B !== A && door > 0 && door < 1;
      if (doorOn) shown.push(B!);
      if (!doorOn && door >= 1 && B) { shown.length = 0; shown.push(B); }
      shown.forEach((w) => {
        w.update(t, dt, view);
        w.scene.environmentIntensity = w.envIntensity;
      });

      finish.uniforms.uDoorOn.value = doorOn ? 1 : 0;
      finish.uniforms.uDoor.value = door;
      finish.uniforms.uWings.value = wings;
      const first = shown[0], second = shown[1];
      const k = doorOn ? door : 0;
      const wantExp = second ? first.exposure + (second.exposure - first.exposure) * k : first?.exposure ?? 1;
      const wantBloom = second ? first.bloom + (second.bloom - first.bloom) * k : first?.bloom ?? 1;
      exposure += (wantExp - exposure) * (1 - Math.exp(-dt / 0.25));
      bloom += (wantBloom - bloom) * (1 - Math.exp(-dt / 0.25));
      finish.uniforms.uExposure.value = exposure;
      finish.uniforms.uBloom.value = bloom;

      // the god rays of the picture in front (A) — they wait until its door has closed behind us
      const rays = first?.rays;
      if (rays && rays.on > 0.001) {
        first.camera.updateMatrixWorld();
        ndc.copy(rays.at).project(first.camera);
        finish.uniforms.uRay.value.set(ndc.x * 0.5 + 0.5, ndc.y * 0.5 + 0.5);
        finish.uniforms.uRayOn.value = ndc.z < 1 ? rays.on * (doorOn ? 1 - door : 1) : 0;
      } else finish.uniforms.uRayOn.value = 0;
    },

    prerender(renderer: WebGLRenderer) {
      if (!targets.length) return;
      const mapping = renderer.toneMapping;
      renderer.toneMapping = NoToneMapping;            // linear light into the targets; the finish pass maps it
      shown.forEach((w, i) => {
        renderer.setRenderTarget(targets[i]);
        renderer.render(w.scene, w.camera);
      });
      renderer.setRenderTarget(null);
      renderer.toneMapping = mapping;
    },

    resize(w, h) {
      view.width = Math.max(w, 2); view.height = Math.max(h, 2);
      view.aspect = view.width / view.height;
      targets.forEach((tg) => tg.setSize(view.width, view.height));
      finish.uniforms.uRes.value.set(view.width, view.height);
    },

    dispose() {
      worlds.forEach((w) => { w.scene.environment = null; w.dispose(); });
      keep.forEach((d) => d.dispose());
    },
  };
}
