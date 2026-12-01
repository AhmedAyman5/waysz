/**
 * Hotels page · 2 «أنت تملك الفندق.. ونحن نحمل همّ تشغيله» (views/hotels/Own.astro) — the lobby of light.
 *   once      the heading rises by words, the text and the three pillars arrive
 *   pillars   while the list crosses the screen, hotel.pillars goes 0 → 3: the lobby's three pillars of light come on one
 *             after the other, and each DOM pillar gets `.is-on` (its own small light) — on the css tier too
 *   staged    the staged line brightens word by word (0.5 → 1 opacity: still AA for large text) and opens the skylight
 * Every value is a function of the scroll position (reversible).
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { near } from './hotels-shared';
import { hotel } from '../stage/bridge';

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  near(root, () => {
    const split = (el: Element) => SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;   // never chars (Arabic)
    const title = split(q('.hown__title')[0]);
    gsap.timeline({ scrollTrigger: { trigger: q('.hown__panel')[0], start: 'top 78%', once: true } })
      .fromTo(title, { yPercent: 118 }, { yPercent: 0, duration: 1.2, stagger: 0.07, ease: 'expo.out' })
      .fromTo(q('.hown__panel .h-rule'), { scaleX: 0, transformOrigin: env.rtl ? '100% 50%' : '0% 50%' }, { scaleX: 1, duration: 1.2, ease: 'expo.out' }, 0)
      .fromTo(q('.hown__text'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.3);
  });

  const pillars = gsap.utils.toArray<HTMLElement>('.pillar', root);
  gsap.fromTo(pillars, { opacity: 0, y: 40 }, {
    opacity: 1, y: 0, duration: 1, stagger: 0.12, ease: 'expo.out',
    scrollTrigger: { trigger: q('.hown__pillars')[0], start: 'top 82%', once: true },
  });
  gsap.timeline({
    scrollTrigger: {
      trigger: q('.hown__pillars')[0], start: 'top 80%', end: 'bottom 30%', scrub: true,
      onUpdate: (self) => {
        hotel.pillars = Math.min(self.progress * 3.3, 3);
        pillars.forEach((p, i) => p.classList.toggle('is-on', hotel.pillars > i + 0.5));
      },
    },
  });

  near(q('.hown__staged')[0] as HTMLElement, () => {
    // the staged line: the words brighten in reading order, the skylight opens with them
    const staged = q('.hown__staged')[0];
    const words = SplitText.create(staged, { type: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: staged, start: 'top 85%', end: 'bottom 40%', scrub: 0.4,
        onUpdate: (self) => { hotel.staged = self.progress; },
      },
    }).fromTo(words, { opacity: 0.5 }, { opacity: 1, stagger: 0.1, duration: 0.4 });
  });
};
export default scene;
