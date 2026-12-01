/**
 * Hotels page · 7 «ماذا تكسب حين تسلّمنا مفتاح فندقك؟» (views/hotels/Gains.astro) — one sticky screen, scrubbed (not a pin):
 * the crystal chandelier. Six units of scroll, one per gain: its tier lights (hotel.tiers, the top first), then it rests.
 * The gain of the moment is `.is-active` (the others faded), the small tiers `.is-on`.
 * The pointer moves through the crystals: the mouse anywhere over the section, a finger on `.hgains__pad` (touch-action:
 * pan-y, so a vertical swipe still scrolls) → hotel.touch (host NDC + speed: fast moves ring the crystals harder).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { near } from './hotels-shared';
import { hotel, HOTEL_TIERS } from '../stage/bridge';

const clamp01 = gsap.utils.clamp(0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);

const scene: Scene = (root) => {
  const q = gsap.utils.selector(root);
  root.classList.add('is-scrub');
  const gains = gsap.utils.toArray<HTMLElement>('.gain', root);
  const marks = gsap.utils.toArray<HTMLElement>('.hgains__tiers i', root);
  const n = HOTEL_TIERS;

  near(root, () => {
    const words = SplitText.create(q('.hgains__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 60%', once: true } })
      .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.2, stagger: 0.06, ease: 'expo.out' });
  });

  let active = -1;
  ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => {
      const u = self.progress * n;
      const k = Math.min(Math.floor(u), n - 1), f = self.progress >= 1 ? 1 : u - k;
      hotel.tiers = k + smooth(clamp01((f - 0.08) / 0.42));
      marks.forEach((m, i) => m.classList.toggle('is-on', hotel.tiers > i + 0.5));
      if (k === active) return;
      active = k;
      gains.forEach((g, i) => g.classList.toggle('is-active', i === k));
      // the mark of the gain arriving draws itself
      const paths = gains[k].querySelectorAll('.gain__mark :is(path, circle, rect)');
      gsap.fromTo(paths, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.1, stagger: 0.08, ease: 'power2.inOut', overwrite: true });
    },
  });

  // ---------- the pointer through the crystals ----------
  const touch = hotel.touch;
  let last = { x: 0, y: 0, t: 0 };
  const move = (e: PointerEvent) => {
    const now = performance.now();
    const dt = Math.max(now - last.t, 8), dist = Math.hypot(e.clientX - last.x, e.clientY - last.y);
    if (last.t) touch.v = Math.max(touch.v, clamp01(dist / dt / 1.5));
    last = { x: e.clientX, y: e.clientY, t: now };
    touch.x = (e.clientX / window.innerWidth) * 2 - 1;
    touch.y = -((e.clientY / window.innerHeight) * 2 - 1);
    touch.on = true;
  };
  root.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') move(e); }, { passive: true });
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { touch.on = false; last.t = 0; } });
  const pad = q('.hgains__pad')[0] as HTMLElement;
  pad.addEventListener('pointerdown', (e) => { last.t = 0; move(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') move(e); }, { passive: true });
  const up = () => { touch.on = false; last.t = 0; };
  pad.addEventListener('pointerup', up);
  pad.addEventListener('pointercancel', up);
};
export default scene;
