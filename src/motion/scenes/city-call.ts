/**
 * Home §1.6 — the call over the City of Ways (views/home/Cta.astro, `backdrop="city"`). The camera rises high above the
 * city and looks straight down: the road network IS the WaysZ mark, and the plane of the logo draws itself in light at
 * the hub (acts/city.ts). This scene measures where the mark is framed — the `.cta__mark` box, in CSS px inside the
 * stage host (bridge.city.box) — and stages the text: the headline rises by words, text and buttons follow.
 * css tier / no JS: the box shows our still of the mark.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { city } from '../stage/bridge';

const scene: Scene = (root) => {
  const q = gsap.utils.selector(root);
  const view = root.querySelector<HTMLElement>('.cta__view')!;
  const mark = root.querySelector<HTMLElement>('.cta__mark')!;
  const title = root.querySelector<HTMLElement>('.cta__title')!;
  const words = SplitText.create(title, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;

  // the box inside the sticky view = inside the stage host while the call holds the screen (both sit at the top)
  const measure = () => {
    const v = view.getBoundingClientRect(), m = mark.getBoundingClientRect();
    city.box = { x: m.left - v.left, y: m.top - v.top, w: m.width, h: m.height };
  };
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onRefresh: measure });
  measure();

  gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 30%', once: true } })
    .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.2, stagger: 0.07 })
    .fromTo(q('.cta__text'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.9 }, 0.35)
    .fromTo(q('.cta__actions'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.9 }, 0.5);
};
export default scene;
