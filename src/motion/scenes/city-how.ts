/**
 * Home §1.5 «كيف نعمل معك؟» over the City of Ways (views/home/How.astro). The camera looks down the boulevard; a light
 * travels it and stops at four stations of light, one per step (bridge.city.how → acts/city.ts). The HTML line under
 * the steps carries the same light (a dot, not a plane), and the steps light up one by one.
 * Wide screens: one sticky screen, the light rests at each step. Small screens: the steps scroll over the held
 * backdrop. CSS does the sticking — not a pin.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { city } from '../stage/bridge';

const clamp01 = gsap.utils.clamp(0, 1);
const ease = (t: number) => t * t * (3 - 2 * t);
/** wide screens: scroll progress → position on the route, resting at each step */
const HOPS = [[0.14, 0.36], [0.42, 0.64], [0.7, 0.92]];

const scene: Scene = (root, env) => {
  const steps = gsap.utils.toArray<HTMLElement>('.step', root);
  const q = gsap.utils.selector(root);
  const track = root.querySelector<HTMLElement>('.how__track')!;
  const line = root.querySelector<HTMLElement>('.how__line')!;
  const fill = q('.how__line-fill'), dot = q('.how__dot');
  root.classList.add('is-scrub');

  const setHead = (head: number, vertical: boolean) => {
    city.how = head;
    const f = head / (steps.length - 1);
    steps.forEach((s, i) => s.classList.toggle('is-active', head >= i - 0.02));
    if (vertical) { gsap.set(fill, { scaleY: f, scaleX: 1 }); gsap.set(dot, { y: f * line.clientHeight, x: 0 }); }
    else { gsap.set(fill, { scaleX: f, scaleY: 1 }); gsap.set(dot, { x: f * line.clientWidth * env.dir, y: 0 }); }
  };

  const title = root.querySelector<HTMLElement>('.how__title')!;
  const words = SplitText.create(title, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.fromTo(words, { yPercent: 118 }, {
    yPercent: 0, duration: 1.1, stagger: 0.08,
    scrollTrigger: { trigger: root, start: 'top 45%', once: true },
  });

  gsap.matchMedia().add({ wide: '(min-width: 1024px)', small: '(max-width: 1023px)' }, (ctx) => {
    const { wide } = ctx.conditions!;
    if (wide) {
      const go = (self: ScrollTrigger) => {
        const p = self.progress;
        let head = 0;
        HOPS.forEach(([a, b], k) => { if (p > a) head = k + ease(clamp01((p - a) / (b - a))); });
        setHead(head, false);
      };
      ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom', scrub: 0.6, onUpdate: go, onRefresh: go });
    } else {
      const go = (self: ScrollTrigger) => setHead(self.progress * (steps.length - 1), true);
      ScrollTrigger.create({ trigger: q('.how__steps')[0], start: 'top 62%', end: 'bottom 62%', scrub: 0.6, onUpdate: go, onRefresh: go });
    }
  });
};
export default scene;
