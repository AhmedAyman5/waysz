/**
 * Home §1.6 — the call (views/home/Call.astro). The six films stand closed like six tall doors; with the scroll they swing
 * open from the middle outwards, three on each side, and the warm entrance behind them comes closer. The words arrive
 * while the doors are still opening and stay (opacity only: always readable by screen readers and reachable by Tab).
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { whenNear } from '../near';

const scene: Scene = (root) => {
  root.classList.add('is-scrub');
  whenNear(root, () => {
    const q = gsap.utils.selector(root);
    const leaves = q('.door__leaf');
    const half = leaves.length / 2;
    const words = SplitText.create(q('.call__title'), { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;

    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
    // visual order: 0–2 hang on the left, 3–5 on the right (the grid mirrors in RTL, the hinges do not)
    const byX = [...leaves].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    byX.forEach((leaf, i) => {
      const left = i < half, order = left ? half - 1 - i : i - half;      // 0 = next to the middle
      tl.fromTo(leaf, { rotationY: 0, transformOrigin: left ? '0% 50%' : '100% 50%' },
        { rotationY: left ? -112 : 112, duration: 0.5, ease: 'power2.inOut' }, 0.03 + order * 0.1);
    });
    tl.fromTo(q('.call__room'), { scale: 1.32 }, { scale: 1, duration: 0.86, ease: 'power1.out' }, 0)
      .fromTo(q('.call__shade'), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.12)
      .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 0.22, stagger: 0.02, ease: 'power3.out' }, 0.3)
      .fromTo(q('.call__text p, .call__actions'), { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.18, stagger: 0.05, ease: 'power2.out' }, 0.44)
      .set({}, {}, 1);
  });
};
export default scene;
