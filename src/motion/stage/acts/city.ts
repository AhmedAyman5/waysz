/**
 * Act "city" — Home, "The City of Ways" (docs/home-creative-treatment.md). ONE world behind §1.2–1.6: a city at dusk in
 * the shape of the WaysZ mark (city-plan.ts), its six landmarks (city-landmarks.ts), roads of light flowing to one hub.
 * The scenes own scroll and write `bridge.city`; the camera here is a pure function of it (eased), so everything reverses.
 *
 * DEPTH: the shared canvas has none, so the world draws into the act's own render target (depth, 4× MSAA, linear HDR,
 * mipmaps) in `prerender`; `scene` is one full-screen pass (bloom from the mip chain, ACES, vignette, grain).
 * No shadow maps, no post chain, a dozen draw calls. `prepare` compiles every program for that target and draws the
 * whole world once, so nothing compiles or uploads while the visitor scrolls. Decorative: every word lives in the DOM.
 */
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute,
  HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh,
  NoToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry,
  UnsignedByteType, Vector2, Vector3, Vector4, WebGLRenderTarget, type Material, type WebGLRenderer,
} from 'three';
import type { Act } from '../stage';
import { city, JOURNEY, span01 } from '../bridge';
import * as SH from '../shaders/city.glsl';
import { breathe, token } from './util';
import { CELL, DISTRICTS, GRID, HUB, RECT, along, lots, markMask, markPaths, roads, samplePaths } from './city-plan';
import { buildLandmarks, glyphAtlas, type Palette } from './city-landmarks';

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);
const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / Math.max(tau, 1e-4));

interface Shot { pos: Vector3; tgt: Vector3; fov: number; sx: number; sy: number; down: number }
const shot = (): Shot => ({ pos: new Vector3(), tgt: new Vector3(), fov: 38, sx: 0, sy: 0, down: 0 });
function mixShot(a: Shot, b: Shot, k: number, out: Shot) {
  out.pos.lerpVectors(a.pos, b.pos, k);
  out.tgt.lerpVectors(a.tgt, b.tgt, k);
  out.fov = a.fov + (b.fov - a.fov) * k;
  out.sx = a.sx + (b.sx - a.sx) * k;
  out.sy = a.sy + (b.sy - a.sy) * k;
  out.down = a.down + (b.down - a.down) * k;
  return out;
}

/** how the camera frames each landmark in §1.3: azimuth (0 = from the south), elevation, distance */
const VISIT: [number, number, number][] = [
  [-0.42, 0.3, 16], [-0.62, 0.26, 19], [0.12, 0.16, 17], [-0.3, 0.1, 24], [0.05, 0.14, 16], [0.25, 0.2, 17],
];
const STATIONS = [0.18, 0.42, 0.66, 0.88];         // §1.5: the four steps along the boulevard (share of its length)
const POSTER_TIME = 12.4;
const BASE = 0.4;                                   // how lit a district is before its visit (the hero already glows)

export async function createCityAct(host: HTMLElement): Promise<Act> {
  const keep: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => { keep.push(x); return x; };
  const lin = (name: string, m?: [string, number], k = 1) => token(name, host, m).convertSRGBToLinear().multiplyScalar(k);

  // ---------------------------------------------------------- the plan ----------------------------------------------------------
  const paths = markPaths();
  const lines = samplePaths(paths, 3);
  const mask = markMask(paths);
  await breathe();
  const net = roads(lines);
  const plan = lots(mask.at);
  await breathe();

  const AREA = ['legal', 'travel', 'events', 'software', 'translation', 'hotels'];
  const pal: Palette = {
    district: AREA.map((k) => lin(`--color-area-${k}`)),
    white: lin('--color-on-brand'),
    warm: lin('--color-accent', ['--color-on-brand', 55]),
    accent: lin('--color-accent'),
    red: lin('--color-error', ['--color-accent', 80], 1.6),
    green: lin('--color-success', ['--color-on-brand', 80], 1.4),
    blue: lin('--color-focus', ['--color-on-brand', 80]),
  };
  const marks = buildLandmarks(pal, plan.tall);
  own(marks);
  await breathe();

  // ---------------------------------------------------------- uniforms ----------------------------------------------------------
  const common = {
    uTime: { value: 0 },
    uFog: { value: lin('--color-bg-alt', ['--color-focus', 86], 0.5) },
    uFogK: { value: 0.015 },
    uDC: { value: pal.district },
    uDP: { value: DISTRICTS.map((d) => new Vector4(d.at[0], d.at[1], d.plot * 1.25, 0)) },
    uMoon: { value: new Vector3(-0.4, 0.8, -0.45).normalize() },
    uAmb: { value: lin('--color-bg', undefined, 0.3) },
    uCalm: { value: 0 },
    uReveal: { value: 0 },
  };
  const zen = lin('--color-bg', undefined, 0.45), hor = lin('--color-bg-alt', ['--color-focus', 84], 0.75);
  const accent = pal.accent, guideC = lin('--color-accent', ['--color-on-brand', 45]);
  const listen = { value: 0 }, arrive = { value: new Vector3(DISTRICTS[0].at[0], DISTRICTS[0].at[1], 0) };
  const howOn = { value: 0 };
  const run = new Vector4(marks.run.x, marks.run.z, marks.run.angle, marks.run.length);
  const res = { value: new Vector2(2, 2) };

  const mat = (o: ConstructorParameters<typeof ShaderMaterial>[0]) => own(new ShaderMaterial(o));
  const additive = { transparent: true, depthWrite: false, blending: AdditiveBlending } as const;

  const skyMat = mat({
    vertexShader: SH.skyVertex, fragmentShader: SH.skyFragment, side: BackSide, depthWrite: false, depthTest: false,
    uniforms: {
      uTime: common.uTime, uZen: { value: zen }, uHor: { value: hor }, uFog: common.uFog,
      uGlowC: { value: lin('--color-accent', ['--color-velvet', 80], 0.8) }, uGlowDir: { value: new Vector2(-0.45, -0.89) },
    },
  });
  const maskTex = own(new CanvasTexture(mask.canvas));
  maskTex.flipY = false;
  maskTex.minFilter = LinearMipmapLinearFilter;
  maskTex.magFilter = LinearFilter;
  const stations = STATIONS.map((s) => { const p = along(net.boulevard.pts, net.boulevard.s, s * net.boulevard.length).p; return new Vector4(p[0], p[1], 0, 0); });
  const groundMat = mat({
    vertexShader: SH.groundVertex, fragmentShader: SH.groundFragment,
    uniforms: {
      ...common, tMask: { value: maskTex }, uRect: { value: new Vector4(RECT.x, RECT.z, RECT.w, RECT.d) },
      uGrid: { value: new Vector4(Math.cos(GRID.left), Math.sin(GRID.left), Math.cos(GRID.right), Math.sin(GRID.right)) },
      uCell: { value: CELL }, uHub: { value: new Vector2(HUB[0], HUB[1]) }, uListen: listen, uArrive: arrive,
      uSt: { value: stations }, uHowOn: howOn,
      uLand: { value: lin('--color-bg', undefined, 0.3) }, uAsph: { value: lin('--color-surface', undefined, 0.3) },
      uStreet: { value: lin('--color-accent', ['--color-on-brand', 70], 0.5) }, uAccent: { value: accent },
      uMarkC: { value: lin('--logo-mark', undefined, 0.6) }, uGuideC: { value: guideC },
    },
  });
  const buildingMat = mat({
    vertexShader: SH.buildingVertex, fragmentShader: SH.buildingFragment,
    uniforms: {
      ...common, uWall: { value: lin('--color-surface', undefined, 0.5) }, uRoof: { value: lin('--color-bg-alt', undefined, 0.5) },
      uWarm: { value: pal.warm }, uCool: { value: lin('--color-focus', ['--color-on-brand', 45]) },
    },
  });
  const guide = { value: 0 }, guideOn = { value: 0 }, travel = { value: 0 }, travelOn = { value: 0 };
  const planeDraw = { value: 0 }, howAt = { value: 0 };
  const roadMat = mat({
    vertexShader: SH.roadVertex, fragmentShader: SH.roadFragment, ...additive, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
    uniforms: {
      ...common, uHeadC: { value: pal.white }, uTailC: { value: pal.red }, uLampC: { value: lin('--color-accent', ['--color-on-brand', 70], 0.5) },
      uMarkC: { value: lin('--logo-mark') }, uAccent: { value: accent }, uGuideC: { value: guideC },
      uGuide: guide, uGuideOn: guideOn, uTravel: travel, uTravelOn: travelOn, uGuideLen: { value: net.guide.length },
      uPlaneDraw: planeDraw, uPlaneLen: { value: net.planeLength }, uHowAt: howAt, uHowOn: howOn,
    },
  });
  const solidMat = mat({
    vertexShader: SH.solidVertex, fragmentShader: SH.solidFragment,
    uniforms: {
      ...common, uStone: { value: lin('--color-on-brand', ['--color-area-legal', 78], 0.62) }, uGlass: { value: lin('--color-bg-alt', undefined, 0.6) },
      uMetal: { value: lin('--color-surface', ['--color-on-brand', 70], 0.7) }, uWarm: { value: pal.warm }, uWhite: { value: pal.white },
      uAccent: { value: accent }, uZen: { value: zen }, uHor: { value: hor },
      uHotel: { value: new Vector4(marks.hotel.base, marks.hotel.floorH, marks.hotel.floors, 0) },
      uDome: { value: new Vector3(...marks.dome) }, uRun: { value: run },
    },
  });
  const air = { value: 0 };
  const lightMat = mat({
    vertexShader: SH.lightVertex, fragmentShader: SH.lightFragment, ...additive,
    uniforms: {
      uTime: common.uTime, uDP: common.uDP, uRes: res, uListen: listen, uReveal: common.uReveal, uAir: air,
      uRun: { value: run }, uArrive: arrive, uFog: common.uFog,
    },
  });
  const beamMat = mat({
    vertexShader: SH.beamVertex, fragmentShader: SH.beamFragment, ...additive, side: DoubleSide,
    uniforms: { ...common, uAccent: { value: accent }, uWhite: { value: pal.white }, uListen: listen },
  });
  const atlas = own(await glyphAtlas());
  const glyphMat = mat({
    vertexShader: SH.glyphVertex, fragmentShader: SH.glyphFragment, ...additive,
    uniforms: {
      uTime: common.uTime, uDP: common.uDP, uDC: common.uDC, uWhite: { value: pal.white }, tAtlas: { value: atlas },
      uTw: { value: new Vector3(marks.tower.x, marks.tower.z, marks.tower.crown) },
      uBrA: { value: new Vector3(...marks.bridge.a) }, uBrB: { value: new Vector3(...marks.bridge.b) },
    },
  });
  await breathe();

  // ---------------------------------------------------------- the world ----------------------------------------------------------
  const world = new Scene();
  const add = (g: BufferGeometry, m: Material, order = 0) => {
    const mesh = new Mesh(own(g), m);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    world.add(mesh);
    return mesh;
  };
  add(new SphereGeometry(200, 32, 16), skyMat, -10);
  add(new PlaneGeometry(320, 320).rotateX(-Math.PI / 2), groundMat);
  const box = own(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const bld = new InstancedBufferGeometry();
  bld.index = box.index;
  bld.setAttribute('position', box.attributes.position);
  bld.setAttribute('normal', box.attributes.normal);
  bld.setAttribute('aA', new InstancedBufferAttribute(plan.A, 4));
  bld.setAttribute('aB', new InstancedBufferAttribute(plan.B, 4));
  bld.instanceCount = plan.count;
  add(bld, buildingMat);
  add(marks.solids, solidMat);
  const beamMesh = add(marks.scales.beam, solidMat);
  const panA = add(marks.scales.pan, solidMat), panB = new Mesh(marks.scales.pan, solidMat);
  panB.frustumCulled = false;
  world.add(panB);
  const rg = new BufferGeometry();
  rg.setAttribute('position', new Float32BufferAttribute(net.ribbons.pos, 3));
  rg.setAttribute('aR', new Float32BufferAttribute(net.ribbons.att, 4));
  rg.setIndex(net.ribbons.idx);
  add(rg, roadMat, 5);
  add(marks.lights, lightMat, 10);
  add(marks.beams, beamMat, 11);
  add(marks.glyphs, glyphMat, 12);

  const camera = new PerspectiveCamera(38, 1, 0.3, 700);

  // ---------------------------------------------------------- the finish ----------------------------------------------------------
  let target: WebGLRenderTarget | null = null;
  const scene = new Scene();
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const finish = mat({
    vertexShader: SH.finishVertex, fragmentShader: SH.finishFragment, depthTest: false, depthWrite: false,
    uniforms: {
      tScene: { value: null }, uRes: { value: new Vector2(2, 2) }, uTime: common.uTime,
      uExposure: { value: 1 }, uBloom: { value: 1 }, uNavy: { value: token('--color-bg', host) },
    },
  });
  const screen = new Mesh(own(new PlaneGeometry(2, 2)), finish);
  screen.frustumCulled = false;
  scene.add(screen);

  // ---------------------------------------------------------- the camera ----------------------------------------------------------
  const view = { w: 2, h: 2, cssW: 2, cssH: 2 };
  const A = shot(), B = shot(), C = shot(), D = shot(), want = shot();
  const wp = new Vector3(), wt = new Vector3(), hub = new Vector3(HUB[0], 1, HUB[1]), focus = new Vector3(), whyAt = new Vector3(0, 0, -2);
  const camPos = new Vector3(), camTgt = new Vector3(), up = new Vector3(), right = new Vector3(), lift = new Vector3();
  let fov = 38, sx = 0, sy = 0, down = 0;
  const ptr = { x: 0, y: 0 };
  const lit = [BASE, BASE, BASE, BASE, BASE, BASE];
  let tilt = 0.18, tiltV = 0, airClock = 30, atRunway = false, first = true;
  const bl = (s: number) => along(net.boulevard.pts, net.boulevard.s, s).p;

  /** a shot that orbits `focus` (azimuth from the south, elevation, distance) */
  function orbit(o: Shot, focus: Vector3, az: number, el: number, d: number) {
    o.tgt.copy(focus);
    o.pos.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(focus);
    return o;
  }
  function portrait(o: Shot, k = 1.3) {
    if (!city.compact) return o;
    o.pos.sub(o.tgt).multiplyScalar(k).add(o.tgt);
    o.fov = 52; o.sx = 0; o.sy += 0.3;
    return o;
  }
  function heroShot(o: Shot, t: number) {
    o.tgt.set(2 + Math.sin(t * 0.05) * 1.5, 0, -12);
    o.pos.set(Math.sin(t * 0.07) * 3, 26, 60);
    o.fov = 45; o.sx = 0; o.sy = 0; o.down = 0;
    if (city.compact) { o.pos.set(6 + Math.sin(t * 0.07) * 2, 34, 58); o.tgt.set(4, 0, -6); o.fov = 54; o.sy = 0.26; }
    return o;
  }
  function journeyShot(o: Shot, j: number) {
    const L = net.boulevard.length;
    o.fov = 40; o.sx = 0; o.sy = 0; o.down = 0;
    const u = smooth(clamp01(j / JOURNEY.hub));
    const s = L * (0.1 + 0.9 * u);
    const back = 14 - 5 * u, h = 15 - 9.5 * u, ahead = 16 - 9 * u;
    const p = bl(s - back), q = bl(Math.min(s + ahead, L));
    o.pos.set(p[0], h, p[1]);
    o.tgt.set(q[0], 0.6, q[1]).lerp(hub, smooth(clamp01((u - 0.7) / 0.3)));
    // at the hub the camera rises and turns west to the guided road, then follows the light along it
    const k = smooth(span01(j, [JOURNEY.hub, JOURNEY.guide[1]]));
    if (k > 0) {
      const v = smooth(span01(j, JOURNEY.travel));
      const tr = along(net.guide.pts, net.guide.s, span01(j, JOURNEY.travel) * net.guide.length).p;
      wp.set(14 - 14 * v, 24, 16 + 2 * v);
      wt.set(-6 - 8 * v, 0, -12).lerp(focus.set(tr[0], 0, tr[1]), 0.3 * v);
      o.pos.lerp(wp, k);
      o.tgt.lerp(wt, k);
    }
    return portrait(o, 1.4);
  }
  function visitShot(o: Shot, i: number, t: number) {
    const [az, el, d] = VISIT[i];
    orbit(o, focus.set(...marks.focus[i]), az + Math.sin(t * 0.11 + i) * 0.05, el, d);
    o.fov = 38; o.down = 0; o.sy = 0;
    o.sx = city.poster ? 0 : (city.sides[i] ?? 1) * 0.34;
    return portrait(o, 1.35);
  }
  function titleShot(o: Shot) {
    o.pos.set(-8, 28, 36); o.tgt.set(-6, 0, -6); o.fov = 38; o.sx = 0; o.sy = 0; o.down = 0;
    return portrait(o, 1.3);
  }
  /** §1.3: tour 0 = the title over the city · k = district k at rest · between: a drone hop from one to the next */
  function tourShot(o: Shot, tour: number, t: number) {
    const x = Math.min(Math.max(tour, 0), 6);
    const a = Math.min(Math.floor(x), 5), k = smooth(x - a);
    mixShot(a === 0 ? titleShot(C) : visitShot(C, a - 1, t), visitShot(D, a, t), k, o);
    o.pos.y += Math.sin(Math.PI * k) * 7;
    return o;
  }
  function whyShot(o: Shot, q: number, t: number) {
    const az = -0.55 + 0.7 * q + Math.sin(t * 0.04) * 0.05;
    orbit(o, whyAt, az, 0.5, 70);
    o.fov = 38; o.sx = 0; o.sy = 0; o.down = 0;
    return portrait(o, 1.15);
  }
  function howShot(o: Shot, at: number) {
    const L = net.boulevard.length;
    const c = bl(L * 0.5), m = bl(at);
    o.tgt.set(c[0] + (m[0] - c[0]) * 0.35, 0, c[1] + (m[1] - c[1]) * 0.35);
    o.pos.set(o.tgt.x - 18, 24, o.tgt.z + 32);
    o.fov = 38; o.sx = 0; o.sy = 0; o.down = 0;
    return portrait(o, 1.3);
  }
  function markShot(o: Shot) {
    const b = city.poster === 'mark' ? { x: view.cssW * 0.08, y: view.cssH * 0.1, w: view.cssW * 0.84, h: view.cssH * 0.8 } : city.box;
    const bw = Math.max(b.w, 40), bh = Math.max(b.h, 40);
    const perPx = Math.max(RECT.w / bw, RECT.d / bh) * 1.04;
    o.fov = 32;
    const H = (perPx * view.cssH) / (2 * Math.tan((o.fov * Math.PI) / 360));
    o.tgt.set(0, 0, 0);
    o.pos.set(0, H, 0.001);
    o.sx = ((b.x + bw / 2) / view.cssW) * 2 - 1;
    o.sy = 1 - ((b.y + bh / 2) / view.cssH) * 2;
    o.down = 1;
    return o;
  }

  function frame(F: number, t: number) {
    const j = city.journey, tour = city.tour;
    if (F < 1) return mixShot(heroShot(A, t), journeyShot(B, 0), smooth(clamp01(F)), want);
    if (F < 2) return mixShot(journeyShot(A, j), journeyShot(A, j), 0, want);
    if (F < 3) return mixShot(journeyShot(A, 1), tourShot(B, tour, t), smooth(F - 2), want);
    if (F < 4) return mixShot(tourShot(A, tour, t), tourShot(A, tour, t), 0, want);
    if (F < 6) {
      const w = whyShot(B, clamp01((F - 4) / 2), t);
      return F < 5 ? mixShot(tourShot(A, 6, t), w, smooth(F - 4), want) : mixShot(w, w, 0, want);
    }
    const L = net.boulevard.length, h = Math.min(Math.max(city.how, 0), 3);
    const i = Math.floor(Math.min(h, 2.999)), at = L * (STATIONS[i] + (STATIONS[i + 1] - STATIONS[i]) * smooth(h - i));
    howAt.value = at;
    if (F < 7) return mixShot(whyShot(A, 1, t), howShot(B, at), smooth(F - 6), want);
    if (F < 8) return mixShot(howShot(A, at), howShot(A, at), 0, want);
    // the call: the camera rises high above the city and turns to look straight down — the city is the mark
    const k = smooth(span01(F, [8, 9.3]));
    const hs = howShot(A, at), ms = markShot(B);
    mixShot(hs, ms, k, want);
    want.pos.y += Math.sin(Math.PI * k) * 14;
    return want;
  }

  // ---------------------------------------------------------- the frame ----------------------------------------------------------
  let ready = false;
  const U = finish.uniforms;

  return {
    host,
    scene,
    camera: flat,
    ready: () => ready,

    async prepare(renderer: WebGLRenderer) {
      const float = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
      target = own(new WebGLRenderTarget(Math.max(view.w, 2), Math.max(view.h, 2), {
        type: float ? HalfFloatType : UnsignedByteType, depthBuffer: true, stencilBuffer: false, samples: 4,
        minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true,
      }));
      U.tScene.value = target.texture;
      if (!float) U.uExposure.value = 1.2;
      renderer.initTexture(maskTex);
      renderer.initTexture(atlas);
      // compile for the target the world is really drawn into (linear output), then one warm-up frame: every buffer
      // reaches the GPU now, not on the first frame a section scrolls into view
      renderer.setRenderTarget(target);
      await renderer.compileAsync(world, camera);
      heroShot(want, 0);
      camera.position.copy(want.pos);
      camera.lookAt(want.tgt);
      const mapping = renderer.toneMapping;
      renderer.toneMapping = NoToneMapping;
      renderer.setRenderTarget(target);
      renderer.render(world, camera);
      renderer.setRenderTarget(null);
      renderer.toneMapping = mapping;
      ready = true;
    },

    update(time, deltaMs) {
      const poster = city.poster;
      const dt = poster ? 1 : Math.min(deltaMs, 50) / 1000;
      const t = poster ? POSTER_TIME : time;
      common.uTime.value = t;
      const P = poster;
      const F = P === 'aerial' ? 0 : P === 'mark' ? 10 : P ? 3.5 : city.film;
      if (P && P !== 'aerial' && P !== 'mark') city.tour = AREA.indexOf(P) + 1;
      const j = P ? 0 : city.journey;
      const snap = first || !!P;

      // the districts come alive as the tour reaches them, and stay lit
      const tour = F >= 4 ? 6 : F >= 2 ? city.tour : 0;
      for (let i = 0; i < 6; i++) {
        const goal = P && P !== 'aerial' ? 1 : BASE + (1 - BASE) * smooth(clamp01((tour - i - 0.35) / 0.65));
        lit[i] += (goal - lit[i]) * (snap ? 1 : ease(dt, 0.35));
        common.uDP.value[i].w = lit[i];
      }
      // the journey's beats (JOURNEY, shared with scenes/city-journey.ts)
      const inJourney = F < 3 && !P;
      listen.value = inJourney ? span01(j, [0.3, 0.38]) * (1 - span01(j, [0.6, 0.68])) : 0;
      const leave = 1 - span01(F, [2.3, 3]);
      guide.value = span01(j, JOURNEY.guide);
      guideOn.value = inJourney ? span01(j, [JOURNEY.guide[0], JOURNEY.guide[0] + 0.02]) * leave : 0;
      travel.value = span01(j, JOURNEY.travel);
      travelOn.value = inJourney ? span01(j, [JOURNEY.travel[0], JOURNEY.travel[0] + 0.02]) * (1 - span01(j, [0.97, 1])) : 0;
      arrive.value.z = inJourney ? span01(j, [0.94, 1]) * leave : 0;
      common.uCalm.value = span01(F, [4.2, 5]) - 0.4 * span01(F, [6.2, 7]) - 0.6 * span01(F, [8, 8.8]);
      common.uReveal.value = smooth(span01(F, [8.6, 9.5]));
      planeDraw.value = span01(F, [9.05, 9.85]);
      howOn.value = span01(F, [6.4, 7]) * (1 - span01(F, [8.1, 8.6]));
      const h = Math.min(Math.max(city.how, 0), 3);
      stations.forEach((s, i) => { s.z = smooth(clamp01((h - i) * 4 + 1)); s.w = 1 - Math.min(Math.abs(h - i) * 2.5, 1); });
      U.uBloom.value = 1 + 0.35 * common.uReveal.value;

      // the aircraft: takes off whenever the visitor arrives at the terminal (and every 24 s)
      const near = Math.abs(tour - 2) < 0.45 && F >= 2 && F < 4;
      if (near && !atRunway && airClock > 6) airClock = 0;
      atRunway = near;
      airClock += dt;
      air.value = P ? 6.1 : airClock % 24;

      // the scales of light swing, then come to balance once the district is lit
      const goalTilt = 0.3 * (1 - lit[0]) / (1 - BASE);
      if (P) { tilt = goalTilt; tiltV = 0; } else {
        for (let s = 0; s < 4; s++) {
          const d = dt / 4;
          tiltV += (-6 * (tilt - goalTilt) - 0.9 * tiltV) * d;
          tilt += tiltV * d;
        }
      }
      const [px, py, pz] = marks.scales.pivot, arm = marks.scales.arm;
      beamMesh.position.set(px, py, pz);
      beamMesh.rotation.z = tilt;
      panA.position.set(px - Math.cos(tilt) * arm, py - Math.sin(tilt) * arm, pz);
      panB.position.set(px + Math.cos(tilt) * arm, py + Math.sin(tilt) * arm, pz);

      // the camera
      frame(F, t);
      ptr.x += ((P ? 0 : city.pointer.x) - ptr.x) * (snap ? 1 : ease(dt, 0.6));
      ptr.y += ((P ? 0 : city.pointer.y) - ptr.y) * (snap ? 1 : ease(dt, 0.6));
      const e = snap ? 1 : ease(dt, 0.12);
      camPos.lerp(want.pos, e);
      camTgt.lerp(want.tgt, e);
      if (snap) { camPos.copy(want.pos); camTgt.copy(want.tgt); }
      fov += (want.fov - fov) * e; sx += (want.sx - sx) * e; sy += (want.sy - sy) * e; down += (want.down - down) * e;
      up.set(0, smooth(1 - down), -smooth(down)).normalize();
      camera.up.copy(up);
      camera.position.copy(camPos);
      camera.lookAt(camTgt);
      // the pointer moves the camera in depth (desktop), not in the finale's framing of the mark
      const depth = (1 - down) * 1.2;
      right.setFromMatrixColumn(camera.matrix, 0);
      lift.setFromMatrixColumn(camera.matrix, 1);
      camera.position.addScaledVector(right, ptr.x * depth * 1.4).addScaledVector(lift, ptr.y * depth * 0.7);
      camera.lookAt(camTgt);
      camera.fov = fov;
      camera.aspect = view.w / view.h;
      camera.near = Math.max(0.3, camera.position.y * 0.12);
      camera.updateProjectionMatrix();
      const pm = camera.projectionMatrix.elements;
      pm[8] -= sx; pm[9] -= sy;                               // lens shift: frame the subject beside / above the text
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      first = false;
    },

    prerender(renderer) {
      if (!target) return;
      const mapping = renderer.toneMapping;
      renderer.toneMapping = NoToneMapping;               // linear light into the target; the finish pass maps it
      renderer.setRenderTarget(target);
      renderer.render(world, camera);
      renderer.setRenderTarget(null);
      renderer.toneMapping = mapping;
    },

    resize(w, h) {
      view.w = Math.max(w, 2); view.h = Math.max(h, 2);
      view.cssW = Math.max(host.clientWidth, 2); view.cssH = Math.max(host.clientHeight, 2);
      target?.setSize(view.w, view.h);
      U.uRes.value.set(view.w, view.h);
      res.value.set(view.w, view.h);
    },

    dispose() {
      keep.forEach((d) => d.dispose());
    },
  };
}
