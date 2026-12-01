/**
 * Hotels page · 3 «منشآت نعرف لغتها» (views/hotels/Properties.astro) — one sticky screen, scrubbed (not a pin).
 * Scroll → hotel.property with a rest on each property (the act sinks one model into the turntable and raises the next);
 * the property on screen is `.is-active` (the others are faded, never removed), its button `aria-pressed`, and on the
 * css tier its still `.is-on`. A button scrolls to its property's rest. The heading rises by words once.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { near } from './hotels-shared';
import { lenis } from '../smooth-scroll';
import { hotel, HOTEL_PROPERTIES } from '../stage/bridge';

const clamp01 = gsap.utils.clamp(0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);
const REST = 0.55;                                           // share of each unit that rests on its property

const scene: Scene = (root) => {
  const q = gsap.utils.selector(root);
  root.classList.add('is-scrub');
  const items = gsap.utils.toArray<HTMLElement>('.hprop', root);
  const buttons = gsap.utils.toArray<HTMLButtonElement>('.hprops__btn', root);
  const stills = gsap.utils.toArray<HTMLElement>('.hprops__still', root);
  const n = HOTEL_PROPERTIES;
  stills[0]?.classList.add('is-on');

  near(root, () => {
    const words = SplitText.create(q('.hprops__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 60%', once: true } })
      .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.2, stagger: 0.07, ease: 'expo.out' })
      .fromTo(q('.hprops__intro, .hprops__pick, .hprops__list'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: 0.1, ease: 'expo.out' }, 0.25);
  });

  let active = -1;
  const st = ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => {
      const u = self.progress * n;
      const k = Math.min(Math.floor(u), n - 1), f = u - k;
      const p = k < n - 1 ? k + smooth(clamp01((f - REST) / (1 - REST))) : k;
      hotel.property = p;
      const now = Math.round(p);
      if (now === active) return;
      active = now;
      items.forEach((it, i) => it.classList.toggle('is-active', i === now));
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === now)));
      stills.forEach((s, i) => s.classList.toggle('is-on', i === now));
    },
  });

  buttons.forEach((b, i) => b.addEventListener('click', () => {
    const y = st.start + ((i + REST * 0.5) / n) * (st.end - st.start);
    if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: 'smooth' });
  }));
};
export default scene;
