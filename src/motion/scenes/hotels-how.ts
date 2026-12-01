/**
 * Hotels page · 6 «من أول حديث.. إلى أول ضيف» (views/hotels/How.astro, id="how") — one sticky screen, scrubbed (not a pin):
 * the key-card corridor. Five units of scroll, one per step: the camera walks to the step's door (first 42%), the lock
 * reads the card and turns green, the door opens a crack (next 35%), then it rests. Writes hotel.corridor (0…5, where the
 * camera stands) and hotel.doors (0…5). The step of the moment is `.is-active` (the others faded), the lock lights
 * `.is-green` as their door turns. The heading rises by words once. Everything reverses.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { near } from './hotels-shared';
import { hotel, HOTEL_STEPS } from '../stage/bridge';

const clamp01 = gsap.utils.clamp(0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);

const scene: Scene = (root) => {
  const q = gsap.utils.selector(root);
  root.classList.add('is-scrub');
  const bays = gsap.utils.toArray<HTMLElement>('.bay', root);
  const leds = gsap.utils.toArray<HTMLElement>('.hhow__leds i', root);
  const n = HOTEL_STEPS;

  near(root, () => {
    const words = SplitText.create(q('.hhow__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 60%', once: true } })
      .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.2, stagger: 0.07, ease: 'expo.out' })
      .fromTo(q('.hhow__leds'), { opacity: 0 }, { opacity: 1, duration: 1 }, 0.3);
  });

  let active = -2;
  ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => {
      const u = self.progress * n;
      const k = Math.min(Math.floor(u), n - 1), f = self.progress >= 1 ? 1 : u - k;
      hotel.corridor = k + smooth(clamp01(f / 0.42));
      hotel.doors = k + clamp01((f - 0.45) / 0.35);
      leds.forEach((l, i) => l.classList.toggle('is-green', hotel.doors > i + 0.45));
      const now = f > 0.3 ? k : k - 1;
      if (now === active) return;
      active = now;
      bays.forEach((b, i) => b.classList.toggle('is-active', i === Math.max(now, 0)));
    },
  });
};
export default scene;
