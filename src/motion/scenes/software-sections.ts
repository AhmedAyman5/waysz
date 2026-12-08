/**
 * Software page — what the two scenes of the added sections share (not a scene itself: no default export).
 * Both sections are one tall block with a sticky screen inside (CSS sticky, not a pin): an intro panel, then five
 * services that take turns, each one RESTING for most of its share of the scroll.
 *   track(root, …)   one ScrollTrigger from the section's top entering the screen to its end:
 *                    arrive 0…1 (the section entering) · x 0…6 (the sticky screen, raw) · step 0…5 (with plateaus)
 *   panels(…)        the intro + five service panels cross-fade by `step` (opacity only: they stay in the accessibility
 *                    tree), the ticks follow
 *   measure(el, host, box)   an element's box in CSS px inside the stage host (the act fits the 3D into it)
 *   follow(root, target)     the mouse over the section → host NDC (-1…1); touch never moves it
 *   posterOf(name)   dev only: ?software=robot|device → the state the stills are rendered from
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { StageBox } from '../stage/bridge';

const clamp01 = gsap.utils.clamp(0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);
export const PANELS = 6;                       // the intro + the five services
const CROSS = 0.3;                             // the share of a panel's scroll spent crossing into it (the rest it rests)

/** raw x (0…6) → the DOM's resting place: 0 intro … 5 the last service, fractions while crossing */
export const stepOf = (x: number) => {
  const i = Math.min(Math.floor(x), PANELS - 1), f = x - i;
  return i === 0 ? 0 : i - 1 + smooth(clamp01(f / CROSS));
};

export function track(root: HTMLElement, onUpdate: (s: { arrive: number; x: number; step: number }) => void) {
  const state = { arrive: 0, x: 0, step: 0 };
  ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'bottom bottom', invalidateOnRefresh: true,
    onUpdate: (self) => {
      const vh = window.innerHeight, span = Math.max(self.end - self.start, 1), done = self.progress * span;
      state.arrive = clamp01(done / vh);
      state.x = Math.min(Math.max(((done - vh) / Math.max(span - vh, 1)) * PANELS, 0), PANELS);
      state.step = stepOf(state.x);
      onUpdate(state);
    },
  });
  return state;
}

export function panels(list: HTMLElement[], ticks: HTMLElement[]) {
  let on = -1;
  return (step: number) => {
    list.forEach((el, k) => {
      const d = step - k;
      gsap.set(el, { opacity: clamp01(1 - Math.abs(d) * 1.7), y: -d * 36 });
    });
    const now = Math.round(step);
    if (now !== on) {
      on = now;
      list.forEach((el, k) => el.classList.toggle('is-active', k === now));
      ticks.forEach((t, k) => t.classList.toggle('is-on', k === now - 1));
    }
  };
}

export function measure(el: HTMLElement, host: HTMLElement, box: StageBox) {
  const r = el.getBoundingClientRect(), h = host.getBoundingClientRect();
  box.x = r.left - h.left; box.y = r.top - h.top;
  box.w = Math.max(r.width, 1); box.h = Math.max(r.height, 1);
}

export function follow(root: HTMLElement, host: HTMLElement, target: { x: number; y: number; on: boolean }) {
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    target.x = ((e.clientX - r.left) / Math.max(r.width, 1)) * 2 - 1;
    target.y = -(((e.clientY - r.top) / Math.max(r.height, 1)) * 2 - 1);
    target.on = true;
  }, { passive: true });
  root.addEventListener('pointerleave', () => { target.on = false; });
}

export function posterOf(name: 'robot' | 'device') {
  return import.meta.env.DEV && new URLSearchParams(location.search).get('software') === name;
}
