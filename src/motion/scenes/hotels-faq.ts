/**
 * Hotels page · 10 FAQ (views/hotels/Faq.astro), next to the shared `accordion` scene. Closed answers are made `inert`
 * (with JS only: without it every answer is open). Once in view: the heading rises by words, the stationery cards arrive
 * in turn. When a card opens, its brass seal is PRESSED onto the corner (it drops from above, turns, lands with a small
 * squash); when it closes, the seal lifts away.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { near } from './hotels-shared';

const scene: Scene = (root, env) => {
  root.querySelectorAll('.faq__panel').forEach((panel) => panel.setAttribute('inert', ''));
  near(root, () => {
    const words = SplitText.create(root.querySelector<HTMLElement>('.hfaq__title')!, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 66%', once: true } })
      .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.1, stagger: 0.08 })
      .fromTo(root.querySelectorAll('.faq__item'), { opacity: 0, y: 30, rotation: (i: number) => (i % 2 ? 0.6 : -0.6) }, { opacity: 1, y: 0, rotation: 0, duration: 0.9, stagger: 0.07, ease: 'expo.out' }, 0.2);
  });

  root.querySelectorAll<HTMLElement>('.faq__item').forEach((item) => {
    const btn = item.querySelector('button')!, seal = item.querySelector<HTMLElement>('.card__seal')!;
    // the accordion toggles aria-expanded: follow the attribute (whatever order the two scenes' listeners run in)
    new MutationObserver(() => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      if (open) {
        gsap.timeline({ overwrite: true })
          .fromTo(seal, { opacity: 0, scale: 1.7, rotation: -40 * env.dir, y: -26 }, { opacity: 1, scale: 1, rotation: -10 * env.dir, y: 0, duration: 0.42, ease: 'power3.in' }, 0.12)
          .to(seal, { scaleX: 1.12, scaleY: 0.9, duration: 0.08, ease: 'power1.out' })
          .to(seal, { scaleX: 1, scaleY: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
      } else {
        gsap.to(seal, { opacity: 0, y: -16, scale: 1.2, duration: 0.35, ease: 'power2.in', overwrite: true });
      }
    }).observe(btn, { attributes: true, attributeFilter: ['aria-expanded'] });
  });
};
export default scene;
