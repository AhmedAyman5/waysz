/**
 * Home §1.4 «لماذا WaysZ؟» over the City of Ways (views/home/Why.astro). The city is a calm backdrop here (the act
 * darkens it and the camera orbits high and slow); this scene stages the text: the heading rises by words, then the six
 * reasons arrive, each icon with its own small movement. Wide screens: one sticky screen, the reasons settle in it
 * (scrubbed). Small screens: the heading holds, the reasons scroll over the held backdrop. CSS does the sticking.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';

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

const scene: Scene = (root, env) => {
  const track = root.querySelector<HTMLElement>('.why__track')!;
  const title = root.querySelector<HTMLElement>('.why__title')!;
  const items = gsap.utils.toArray<HTMLElement>('.reason', root);
  root.classList.add('is-scrub');

  // the heading's words rise once, as the section arrives (not scrubbed: readable at once)
  const words = SplitText.create(title, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.fromTo(words, { yPercent: 118 }, {
    yPercent: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out',
    scrollTrigger: { trigger: root, start: 'top 55%', once: true },
  });

  gsap.matchMedia().add(
    { wide: '(min-width: 1024px) and (min-height: 680px)', small: '(max-width: 1023px), (max-height: 679px)' },
    (ctx) => {
      const { wide } = ctx.conditions!;
      root.classList.toggle('is-wide', !!wide);
      if (wide) {
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: track, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
        });
        items.forEach((item, i) => {
          const at = 0.08 + i * 0.12;
          tl.fromTo(item, { opacity: 0, y: 56 }, { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, at)
            .add(iconTimeline(item, env.dir).duration(0.2), at + 0.02);
        });
        tl.set({}, {}, 1);
      } else {
        // the heading makes room as the first reason comes up over the backdrop
        if (items[0]) gsap.fromTo(title.parentElement, { opacity: 1 }, {
          opacity: 0, ease: 'none', immediateRender: false,
          scrollTrigger: { trigger: items[0], start: 'top 62%', end: 'top 34%', scrub: true },
        });
        items.forEach((item) => {
          const icon = iconTimeline(item, env.dir).duration(1.3).pause(0);
          gsap.fromTo(item, { opacity: 0, y: 40 }, {
            opacity: 1, y: 0, duration: 0.9,
            scrollTrigger: { trigger: item, start: 'top 84%', once: true, onEnter: () => icon.play() },
          });
        });
      }
      return () => root.classList.remove('is-wide');
    },
  );
};
export default scene;
