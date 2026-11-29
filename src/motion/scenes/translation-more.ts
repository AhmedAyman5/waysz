/**
 * Translation page · 7 More services (views/translation/More.astro). One small drawn moment per service, played once
 * when the list arrives and again on hover: review (the lines, the pen's mark, the tick), localization (the window's
 * letter turns from «A» into «أ» — whole glyphs swap, nothing is split), subtitles (the caption lines write themselves).
 */
import { gsap } from 'gsap';
import type { Scene } from '../index';

const scene: Scene = (root) => {
  const items = gsap.utils.toArray<HTMLElement>('.more', root);
  const moments = items.map((item) => {
    const q = gsap.utils.selector(item);
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
      .fromTo(q('.frame'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.7 }, 0);
    switch (item.dataset.art) {
      case 'review':
        tl.fromTo(q('.bar'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.4, stagger: 0.12 }, 0.3)
          .fromTo(q('.pen'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.35 }, 0.9)
          .fromTo(q('.tick'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.4, ease: 'power3.out' }, 1.25);
        break;
      case 'localize':
        tl.fromTo(q('.glyph--a'), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4 }, 0.4)
          .to(q('.glyph--a'), { opacity: 0, y: -6, duration: 0.35 }, 1.2)
          .fromTo(q('.glyph--b'), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }, 1.35);
        break;
      default:
        tl.fromTo(q('.play'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.5, ease: 'back.out(2)' }, 0.4)
          .fromTo(q('.cap'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.5, stagger: 0.25, ease: 'none' }, 0.8);
    }
    item.addEventListener('pointerenter', () => tl.restart());
    return tl;
  });
  gsap.fromTo(items, { opacity: 0, y: 30 }, {
    opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'expo.out',
    scrollTrigger: { trigger: root, start: 'top 70%', once: true, onEnter: () => moments.forEach((m, i) => gsap.delayedCall(0.2 + i * 0.15, () => m.play())) },
  });
};
export default scene;
