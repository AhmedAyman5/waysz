/**
 * About page — hero (views/about/Hero.astro). Calm entrance: the slogan's words rise slowly from their masks
 * (words only — never characters, Arabic), the seal and the lead's hairline settle. The lead is never hidden
 * (LCP); it only drifts up a little. Scroll: the hero content eases away a touch (transforms only).
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';

const scene: Scene = (root) => {
  const q = gsap.utils.selector(root);
  const title = root.querySelector<HTMLElement>('.ahero__title')!;

  const split = SplitText.create(title, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' });
  gsap.set(title, { autoAlpha: 1 });
  gsap.timeline({ delay: 0.2 })
    .fromTo(split.words, { yPercent: 118 }, { yPercent: 0, duration: 1.6, stagger: 0.1, ease: 'expo.out' })
    .fromTo(q('.seal'), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4, ease: 'expo.out' }, 0.1)
    .fromTo(q('.ahero__rule'), { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: 'expo.inOut' }, 0.5)
    .fromTo(q('.ahero__lead'), { y: 18 }, { y: 0, duration: 1.6, ease: 'expo.out' }, 0.4);

  gsap.to(q('.ahero__glow'), {
    yPercent: -14, ease: 'none',
    scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: true },
  });
};
export default scene;
