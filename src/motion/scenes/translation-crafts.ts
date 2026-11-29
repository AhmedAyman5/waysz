/**
 * Translation page · 2 Two crafts, one standard (views/translation/Crafts.astro). Once in view: the heading rises by
 * words, each craft arrives from its own side (× env.dir), its icon draws, the line draws from both crafts toward the
 * seal in the middle and the seal sets. `.is-live` (CSS loops) only while the section is on screen.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  const words = SplitText.create(q('.tcraft__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  const crafts = q('.craft');
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
    .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.1, stagger: 0.07 })
    .fromTo(crafts, { x: (i: number) => (i === 0 ? -70 : 70) * env.dir, opacity: 0 }, { x: 0, opacity: 1, duration: 1.3, stagger: 0.12 }, 0.2)
    .fromTo(q('.craft__icon :is(path, circle)'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 1, stagger: 0.05, ease: 'power2.inOut' }, 0.45)
    .fromTo(q('.tcraft__half'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.9, ease: 'power2.inOut' }, 0.9)
    .fromTo(q('.tcraft__seal'), { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.8, ease: 'back.out(2.2)' }, 1.5)
    .fromTo(q('.tcraft__seal path'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.5 }, 1.75);
  ScrollTrigger.create({ trigger: root, start: 'top 68%', once: true, onEnter: () => tl.play() });
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', toggleClass: 'is-live' });
};
export default scene;
