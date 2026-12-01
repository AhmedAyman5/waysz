/**
 * What the act `hotel` (acts/hotel.ts) and its worlds (acts/hotel-*.ts) share: the contract of a world, the kit the
 * frame hands to it, and a few small helpers. No three.js objects are created here.
 */
import type { Color, PerspectiveCamera, Scene, Vector3 } from 'three';

export interface HotelView { width: number; height: number; aspect: number }

/**
 * The lens of a world — read by the finish pass every frame (all optional, eased by the frame):
 *   dof     0…1 depth of field strength (a tilt-shift band: what is far from `focus` softens — a maquette's photograph)
 *   focus   screen height (0 bottom … 1 top) that stays sharp · band: half height of the sharp band
 *   warm    0…1 the filmic grade's warmth (navy shadows, champagne highlights)
 *   streak  0…1 anamorphic streaks on the brightest lights
 *   ring    a shockwave of warm light (the reception bell): centre (screen 0…1), radius (in screen heights), strength
 */
export interface HotelLens {
  dof: number; focus: number; band: number; warm: number; streak: number;
  ring: { x: number; y: number; r: number; on: number };
}
export const lens = (o: Partial<HotelLens> = {}): HotelLens => ({
  dof: 0, focus: 0.5, band: 0.22, warm: 0.6, streak: 0.4, ring: { x: 0.5, y: 0.5, r: 0, on: 0 }, ...o,
});

/** what a world gives the frame */
export interface HotelWorld {
  scene: Scene;
  camera: PerspectiveCamera;
  /** a light the god rays come from (world position) and their strength now (0 = none) */
  rays: { at: Vector3; on: number } | null;
  bloom: number;
  exposure: number;
  /** strength of the environment light (the frame loads one HDRI for every world) */
  envIntensity: number;
  /** the lens (depth of field, grade, streaks, shockwave) — optional: a neutral lens otherwise */
  lens?: HotelLens;
  /** called only on the frames the world is drawn */
  update(time: number, dt: number, view: HotelView): void;
  dispose(): void;
}

/** what the frame gives a world */
export interface HotelKit {
  host: HTMLElement;
  /** a semantic token as a linear colour (the render targets hold linear light) */
  lin(name: string, mixWith?: [string, number]): Color;
  /** the same token in display space (for the finish pass) */
  srgb(name: string, mixWith?: [string, number]): Color;
  /** a token read on the page root, outside the hotel page's scope (its accent points at champagne) */
  linRoot(name: string, mixWith?: [string, number]): Color;
  own<T extends { dispose(): void }>(x: T): T;
  time: { value: number };
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b);
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** seeded random: the same model on every visit */
export const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** frame-rate independent easing toward a goal (tau in seconds) */
export const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / Math.max(tau, 1e-4));

/**
 * A camera operator's hands: slow breathing on three incommensurate frequencies (position offset + a hint of roll).
 * Same on every device; `amount` 0 = locked off (stills).
 */
export function handheld(t: number, amount = 1) {
  const s = (f: number, p: number) => Math.sin(t * f + p);
  return {
    x: (s(0.31, 0.2) * 0.6 + s(0.73, 1.7) * 0.3 + s(1.37, 4.1) * 0.1) * amount,
    y: (s(0.27, 2.4) * 0.6 + s(0.61, 0.3) * 0.3 + s(1.13, 3.3) * 0.1) * amount,
    roll: (s(0.19, 1.1) * 0.7 + s(0.53, 2.9) * 0.3) * amount,
  };
}

/** a soft round shadow (black, alpha falls off) drawn once on a canvas */
export function softDisc(inner = 0.72) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, `rgb(0 0 0 / ${inner})`); g.addColorStop(0.55, 'rgb(0 0 0 / 0.28)'); g.addColorStop(1, 'rgb(0 0 0 / 0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return c;
}

/** line segments with a drawing order: push(a, b, orderA, orderB) → positions + aOrder for a LineSegments */
export function lineBuffer() {
  const pos: number[] = [], ord: number[] = [];
  return {
    pos, ord,
    seg(a: [number, number, number], b: [number, number, number], oa: number, ob = oa) {
      pos.push(...a, ...b); ord.push(oa, ob);
    },
    /** a closed or open polyline, drawn in order from o0 to o1 */
    path(pts: [number, number, number][], o0: number, o1: number, closed = false) {
      const list = closed ? [...pts, pts[0]] : pts;
      const n = list.length - 1;
      for (let i = 0; i < n; i++) this.seg(list[i], list[i + 1], o0 + ((o1 - o0) * i) / n, o0 + ((o1 - o0) * (i + 1)) / n);
    },
  };
}
