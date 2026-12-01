/**
 * Hotels page · 1 Hero (views/hotels/Hero.astro). Sticky + scrubbed, not a pin. Writes bridge.hotel for the world
 * `model` of the act `hotel`:
 *   build    the least the blueprint → maquette build may show: scrolling hurries it (the act builds by itself)
 *   night    night falls over the maquette · wake: its windows light up, room by room
 *   pointer  the mouse over the hero carries the lamp (host NDC) · spin: a finger (or a mouse drag on the model) turns it
 *   push     the hero's scroll: the camera pushes in and orbits the maquette (the act's operator)
 * Entrance — a title sequence: the H1 (the plain name) rises by words from its mask (it is not the LCP); the slogan, huge,
 * is NEVER hidden (LCP): its words settle one after another from below with a champagne glint that cools to white
 * (transforms + colour only, painted from the first frame); the lead and the buttons settle with transforms.
 * css tier: the same night falls over the still (`--night` on `.hhero__night`).
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { hotel } from '../stage/bridge';

const clamp01 = gsap.utils.clamp(0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);

const scene: Scene = (root) => {
  const q = gsap.utils.selector(root);
  const night = root.querySelector<HTMLElement>('.hhero__night')!;
  const pad = root.querySelector<HTMLElement>('.hhero__pad')!;

  // ---------- entrance: a title sequence (never splits Arabic letters: words only) ----------
  const name = SplitText.create(q('.hhero__title-text')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  const slogan = SplitText.create(q('.hhero__slogan')[0], { type: 'words', wordsClass: 'hhero__w', aria: 'auto' }).words;
  const css = getComputedStyle(root);
  const gold = css.getPropertyValue('--color-area-hotels-soft').trim();
  const ink = css.getPropertyValue('--color-ink').trim();
  gsap.timeline({ delay: 0.1, defaults: { ease: 'expo.out' } })
    .fromTo(q('.hhero__crumb'), { y: 20 }, { y: 0, duration: 1.2 }, 0)
    .fromTo(name, { yPercent: 115 }, { yPercent: 0, duration: 1.3, stagger: 0.08 }, 0.05)
    .fromTo(q('.hhero__title'), { '--rule': 0 }, { '--rule': 1, duration: 1.6 }, 0.1)
    .fromTo(slogan, { y: '0.42em', rotationX: -28, color: gold }, { y: 0, rotationX: 0, duration: 1.6, stagger: 0.11, transformOrigin: '50% 100%' }, 0.18)
    .to(slogan, { color: ink, duration: 1.4, stagger: 0.11, ease: 'power2.out', clearProps: 'color' }, 0.9)
    .fromTo(q('.hhero__lead, .hhero__actions'), { y: 30 }, { y: 0, duration: 1.4, stagger: 0.08 }, 0.35);

  // ---------- scroll: the text steps aside, night falls, the hotel wakes ----------
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: (self) => {
        const p = self.progress;
        hotel.build = clamp01(p / 0.12);
        hotel.push = clamp01((p - 0.04) / 0.9);
        hotel.night = smooth(clamp01((p - 0.06) / 0.5));
        hotel.wake = clamp01((p - 0.12) / 0.52);
        night.style.setProperty('--night', String(hotel.night));
      },
    },
  })
    .to(q('.hhero__content'), { y: () => -window.innerHeight, duration: 0.16 }, 0.07)   // leaves by moving, never fades (buttons stay clickable)
    .to(q('.hhero__scrim'), { opacity: 0.3, duration: 0.2 }, 0.1)
    .to(q('.hhero__cue'), { opacity: 0, duration: 0.05 }, 0)
    .set({}, {}, 1);

  // ---------- the lamp follows the mouse ----------
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    hotel.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    hotel.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    hotel.pointer.on = true;
  }, { passive: true });
  root.addEventListener('pointerleave', () => { hotel.pointer.on = false; });

  // ---------- a finger turns the maquette (horizontal drag; vertical still scrolls the page), with inertia ----------
  let drag: { id: number; x: number; t: number; v: number } | null = null;
  pad.addEventListener('pointerdown', (e) => {
    drag = { id: e.pointerId, x: e.clientX, t: performance.now(), v: 0 };
    gsap.killTweensOf(hotel, 'spin');
  });
  pad.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const now = performance.now(), dx = e.clientX - drag.x;
    hotel.spin += dx * 0.011;
    drag.v = (dx * 0.011) / Math.max((now - drag.t) / 1000, 0.008);
    drag.x = e.clientX; drag.t = now;
  });
  const release = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const v = gsap.utils.clamp(-8, 8, drag.v);
    drag = null;
    gsap.to(hotel, { spin: hotel.spin + v * 0.35, duration: 1.6, ease: 'power3.out' });
  };
  pad.addEventListener('pointerup', release);
  pad.addEventListener('pointercancel', release);
};
export default scene;
