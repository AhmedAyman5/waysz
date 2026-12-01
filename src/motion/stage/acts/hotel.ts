/**
 * Act "hotel" — Hotel Management & Operation page, "The Night the Hotel Wakes".
 * The act is a small film studio: it owns WORLDS (each one a 3D scene with its own camera, built in its own module)
 * and a REEL (bridge.ts `HotelReel`) that says what to show — one world, or a glass door from one world to the next:
 *   cut = { a, b, t, wings }   t = 0 → world a · 0 < t < 1 → a door from a to b (wings 4 = revolving door, 2 = a pivot
 *   pane, its lighter form) · the scene that owns the scroll writes the cut, the act only draws it.
 * Worlds (one module each, `create<X>World(kit)`):
 *   model       the drafting table, the self-drawing blueprint, the white-and-brass maquette waking at night; the turntable
 *   lobby       a lobby built from gold light: marble that mirrors it, a chandelier's glow, three pillars of light
 *   resort      a seaside resort through one day: sky, sun and sea in shaders, villas and palms in the maquette's language
 *   corridor    a long warm hotel corridor of key-card doors: the camera walks it, each lock turns red → green
 *   chandelier  a great crystal chandelier of thousands of instanced crystals, lit tier by tier, swaying under the pointer
 *   key         the golden key with its tassel and tag, handed to the visitor; the reception bell's shockwave of light
 * Hosts: several act instances run on one page (one per host: story, resort, suite, call — bridge.ts), all through the
 * ONE renderer. Only the active host draws, so the instances SHARE one pair of render targets and one environment map
 * (`shared` below) — the page's GPU memory does not grow with the number of chapters.
 *
 * DEPTH: the shared canvas has none, so every world draws into a render target (depth, 4× MSAA, linear HDR, mipmaps for
 * the bloom and the depth of field) in `prerender`; `scene` is one full-screen pass — the lens: bloom from the mip chain,
 * anamorphic streaks, tilt-shift depth of field, god rays, the door, a warm filmic grade (ACES + split toning), chromatic
 * aberration at the edges, vignette, grain, and a shockwave of light. During a door both worlds are drawn (A and B),
 * otherwise one. Every device gets all of it (quality policy); only the stage's render scale adapts. The act is
 * decorative: every word and link lives in the DOM.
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
import { ease, lens as neutralLens, type HotelKit, type HotelView, type HotelWorld } from './hotel-kit';

type Make = (kit: HotelKit) => HotelWorld;
// each world is its own chunk: a host loads only the worlds it shows
const WORLDS: Record<HotelWorldKey, () => Promise<Make>> = {
  model: async () => (await import('./hotel-model')).createModelWorld,
  lobby: async () => (await import('./hotel-lobby')).createLobbyWorld,
  resort: async () => (await import('./hotel-resort')).createResortWorld,
  corridor: async () => (await import('./hotel-corridor')).createCorridorWorld,
  chandelier: async () => (await import('./hotel-chandelier')).createChandelierWorld,
  key: async () => (await import('./hotel-key')).createKeyWorld,
};

/** what every hotel act on the page shares (one renderer, one active host at a time) */
const shared = {
  users: 0,
  targets: [] as WebGLRenderTarget[],
  env: null as Promise<Texture> | null,
  envTex: null as Texture | null,
};
function sharedTargets(renderer: WebGLRenderer, w: number, h: number) {
  if (!shared.targets.length) {
    const float = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    shared.targets = [0, 1].map(() => new WebGLRenderTarget(Math.max(w, 2), Math.max(h, 2), {
      type: float ? HalfFloatType : UnsignedByteType, depthBuffer: true, stencilBuffer: false, samples: 4,
      minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true,
    }));
  }
  return shared.targets;
}
function sharedEnv(renderer: WebGLRenderer) {
  shared.env ??= (async () => {
    const hdr = await new HDRLoader().loadAsync('/media/img/dusk-env.hdr');
    hdr.mapping = EquirectangularReflectionMapping;
    const pmrem = new PMREMGenerator(renderer);
    const env = pmrem.fromEquirectangular(hdr);
    pmrem.dispose();
    hdr.dispose();
    shared.envTex = env.texture;
    return env.texture;
  })();
  return shared.env;
}

export async function createHotelAct(host: HTMLElement, reel: HotelReel, keys: HotelWorldKey[]): Promise<Act> {
  const keep: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => { keep.push(x); return x; };
  const kit: HotelKit = {
    host, own, time: { value: 0 },
    lin: (name, m) => token(name, host, m).convertSRGBToLinear(),
    srgb: (name, m) => token(name, host, m),
    linRoot: (name, m) => token(name, document.body, m).convertSRGBToLinear(),
  };
  shared.users++;

  // the worlds, built one per idle moment (the act is created while the visitor scrolls)
  const worlds = new Map<HotelWorldKey, HotelWorld>();
  for (const key of keys) {
    worlds.set(key, (await WORLDS[key]())(kit));
    await breathe();
  }

  // ---------- the lens: the pass that puts one picture (or a door between two) on the shared canvas ----------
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
      uDof: { value: 0 }, uFocus: { value: 0.5 }, uBand: { value: 0.22 }, uWarm: { value: 0.6 }, uStreak: { value: 0.4 },
      uRing: { value: new Vector3(0.5, 0.5, 0) }, uRingOn: { value: 0 },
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
  const L = neutralLens();                             // the lens now (eased toward the worlds' lenses)
  let exposure = 1, bloom = 1;
  const U = finish.uniforms;

  return {
    host,
    scene,
    camera: flat,
    ready: () => ready,

    async prepare(renderer) {
      renderer.shadowMap.enabled = true;               // the lamp's shadow over the maquette, the key's on its cushion
      renderer.shadowMap.type = PCFShadowMap;
      const env = await sharedEnv(renderer);
      worlds.forEach((w) => { w.scene.environment = env; });
      targets = sharedTargets(renderer, view.width, view.height);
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

      U.uDoorOn.value = doorOn ? 1 : 0;
      U.uDoor.value = door;
      U.uWings.value = wings;
      const first = shown[0], second = shown[1];
      const k = doorOn ? door : 0;
      const wantExp = second ? first.exposure + (second.exposure - first.exposure) * k : first?.exposure ?? 1;
      const wantBloom = second ? first.bloom + (second.bloom - first.bloom) * k : first?.bloom ?? 1;
      const e = ease(dt, 0.25);
      exposure += (wantExp - exposure) * e;
      bloom += (wantBloom - bloom) * e;
      U.uExposure.value = exposure;
      U.uBloom.value = bloom;

      // the lens of the world in front (during a door: blended toward the one behind it)
      const la = first?.lens ?? neutralLens(), lb = second?.lens ?? la;
      const m = (x: number, y: number) => x + (y - x) * k;
      const el = ease(dt, 0.35);
      L.dof += (m(la.dof, lb.dof) - L.dof) * el;
      L.focus += (m(la.focus, lb.focus) - L.focus) * el;
      L.band += (m(la.band, lb.band) - L.band) * el;
      L.warm += (m(la.warm, lb.warm) - L.warm) * el;
      L.streak += (m(la.streak, lb.streak) - L.streak) * el;
      U.uDof.value = L.dof; U.uFocus.value = L.focus; U.uBand.value = L.band; U.uWarm.value = L.warm; U.uStreak.value = L.streak;
      U.uRing.value.set(la.ring.x, la.ring.y, la.ring.r);
      U.uRingOn.value = la.ring.on;

      // the god rays of the picture in front (A) — they wait until its door has closed behind us
      const rays = first?.rays;
      if (rays && rays.on > 0.001) {
        first.camera.updateMatrixWorld();
        ndc.copy(rays.at).project(first.camera);
        U.uRay.value.set(ndc.x * 0.5 + 0.5, ndc.y * 0.5 + 0.5);
        U.uRayOn.value = ndc.z < 1 ? rays.on * (doorOn ? 1 - door : 1) : 0;
      } else U.uRayOn.value = 0;
    },

    prerender(renderer: WebGLRenderer) {
      if (!targets.length) return;
      U.tA.value = targets[0].texture;
      U.tB.value = targets[1].texture;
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
      U.uRes.value.set(view.width, view.height);
    },

    dispose() {
      worlds.forEach((w) => { w.scene.environment = null; w.dispose(); });
      keep.forEach((d) => d.dispose());
      if (--shared.users <= 0) {
        shared.targets.forEach((tg) => tg.dispose());
        shared.targets = [];
        shared.envTex?.dispose();
        shared.envTex = null; shared.env = null;
      }
    },
  };
}
