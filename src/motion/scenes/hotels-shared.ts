/**
 * Hotels page — what the scenes of chapters 5–11 share (not a scene itself: no default export).
 *   hotelAct(env, host, reel, keys)   registers an act `hotel` for one host — only when the section is near (its chunk,
 *                                      its worlds and their shaders load then); in poster mode (dev) at once
 *   posterOf(list)                     dev only: the still state asked for by ?hotel=… (scripts/render-hotel-stills.mjs)
 *   follow(root, target)               the mouse over a section → host NDC (-1…1) in `target` (touch: see each scene)
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MotionEnv } from '../index';
import type { HotelPoster, HotelReel, HotelWorldKey } from '../stage/bridge';
import { hotel } from '../stage/bridge';
import { addAct } from '../stage';

export function posterOf(list: HotelPoster[]): HotelPoster {
  if (!import.meta.env.DEV) return '';
  const p = (new URLSearchParams(location.search).get('hotel') ?? '') as HotelPoster;
  return list.includes(p) ? p : '';
}

export function hotelAct(env: MotionEnv, host: HTMLElement, reel: HotelReel, keys: HotelWorldKey[], now = false) {
  if (env.tier === 'css') return;
  const add = () => void addAct(env, async () => (await import('../stage/acts/hotel')).createHotelAct(host, reel, keys));
  if (now) { add(); return; }
  ScrollTrigger.create({ trigger: host, start: 'top 250%', once: true, onEnter: add });
}

/** poster mode (dev): hide everything but this section's host, mark the page, set the state */
export function posterMode(root: HTMLElement, poster: HotelPoster) {
  hotel.poster = poster;
  root.closest('.hpage')?.classList.add('is-poster-x');
  root.classList.add('is-poster-host');
}

export function follow(root: HTMLElement, target: { x: number; y: number; on: boolean }) {
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = root.getBoundingClientRect();
    target.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    target.y = -(((e.clientY - Math.max(r.top, 0)) / Math.min(r.height, window.innerHeight)) * 2 - 1);
    target.on = true;
  }, { passive: true });
  root.addEventListener('pointerleave', () => { target.on = false; });
}

/**
 * Run `fn` once, when the section comes near (default: 1.8 screens before it). Below-the-fold scenes split their
 * headings and build their entrance timelines here, not at load: every SplitText changes the DOM and the next layout read
 * then lays out the whole (long) page again — at load that is blocking time; near the section it costs a single frame.
 */
export function near(root: HTMLElement, fn: () => void, start = 'top 180%') {
  ScrollTrigger.create({ trigger: root, start, once: true, onEnter: fn });
}
