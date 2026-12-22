/**
 * Home §1.4 «لماذا WaysZ؟» (views/home/Why.astro). Calm: the title rises by words and stays (CSS sticky), each reason's rule
 * runs along its line, the words arrive and its icon draws itself with its own small movement — once.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { whenNear } from '../near';

/** One icon = one timeline of length 1 (strokes draw, then the moving part settles). */
function iconTimeline(item: HTMLElement, dir: number) {
  const q = gsap.utils.selector(item);
  const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
  const origin = { transformOrigin: '50% 50%' };
  tl.fromTo(q('.s'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.7, stagger: 0.08, ease: 'power1.inOut' }, 0);
  switch (item.dataset.icon) {
    case 'roof':
      tl.fromTo(q('.i-roof'), { y: -9 }, { y: 0, duration: 0.6 }, 0)
        .fromTo(q('.i-dot'), { scale: 0, ...origin }, { scale: 1, duration: 0.3, stagger: 0.1 }, 0.45);
      break;
    case 'clarity':
      tl.fromTo(q('.i-check'), { scale: 0.4, ...origin }, { scale: 1, duration: 0.35 }, 0.65);
      break;
    case 'team':
      tl.fromTo(q('.i-spark'), { rotation: -90 * dir, scale: 0, ...origin }, { rotation: 0, scale: 1, duration: 0.5 }, 0.5);
      break;
    case 'lock':
      tl.fromTo(q('.i-shackle'), { y: -7, rotation: 24, transformOrigin: '100% 100%' }, { y: 0, rotation: 0, duration: 0.45, ease: 'power3.in' }, 0.45)
        .fromTo(q('.i-dot'), { scale: 0, ...origin }, { scale: 1, duration: 0.2 }, 0.8);
      break;
    case 'globe':
      tl.fromTo(q('.i-meridian'), { scaleX: 2.28, ...origin }, { scaleX: 1, duration: 1, ease: 'power1.inOut' }, 0);
      break;
    case 'rings':
      tl.fromTo(q('.i-ring-a'), { x: -9 }, { x: 0, duration: 0.8 }, 0.1)
        .fromTo(q('.i-ring-b'), { x: 9 }, { x: 0, duration: 0.8 }, 0.1);
      break;
  }
  return tl.set({}, {}, 1);
}

const scene: Scene = (root, env) => whenNear(root, () => {
  const words = SplitText.create(root.querySelector('.why__title')!, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.from(words, { yPercent: 118, duration: 1.1, stagger: 0.08, scrollTrigger: { trigger: root, start: 'top 68%', once: true } });
  gsap.utils.toArray<HTMLElement>('.reason', root).forEach((item) => {
    const icon = iconTimeline(item, env.dir).duration(1.4).pause(0);
    gsap.timeline({ scrollTrigger: { trigger: item, start: 'top 86%', once: true, onEnter: () => icon.play() } })
      .fromTo(item, { '--rule': 0 }, { '--rule': 1, duration: 1.3, ease: 'expo.inOut' }, 0)
      .fromTo(item.lastElementChild, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 1 }, 0.12);
  });
});
export default scene;
