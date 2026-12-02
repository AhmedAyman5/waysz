/**
 * Home §1.3 «مجالات خدماتنا» — the tour of the City of Ways (views/home/Areas.astro: one card per MAIN service).
 * One sticky screen (CSS, not a pin): the title over the city, then the camera flies to each district in turn
 * (bridge.city.tour → acts/city.ts) and rests there while its card reads beside the landmark — `city.sides` tells the act
 * on which side of the screen to frame it (the card alternates sides; phones: the landmark above, the card below).
 * css tier / no JS: each card shows our still of its district (crossfaded here on the css tier).
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { lenis } from '../smooth-scroll';
import { city } from '../stage/bridge';

const clamp01 = gsap.utils.clamp(0, 1);
const TAIL = 0.4;                                            // the last card rests before the section lets go
/** the flight into unit k (fractions of the unit): the rest of the unit is the stay */
const span = (k: number) => (k === 0 ? [0.1, 0.8] : [0.3, 0.95]);

const scene: Scene = (root, env) => {
  const intro = root.querySelector<HTMLElement>('.areas__intro')!;
  const cards = gsap.utils.toArray<HTMLElement>('.area', root);
  const ticks = gsap.utils.toArray<HTMLElement>('.areas__ticks span', root);
  const n = cards.length;
  const total = n + TAIL;
  root.classList.add('is-scrub');
  // the card reads on the side its `data-side` names (physical); the landmark is framed on the other one
  city.sides = cards.map((c) => (c.dataset.side === 'left' ? 1 : -1));

  const part = (card: HTMLElement, sel: string) => card.querySelector<HTMLElement>(sel)!;
  const words = (el: HTMLElement) =>
    SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;   // never chars (Arabic)

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.6,
      onUpdate: (self) => {
        const u = self.progress * total;
        let p = n;
        for (let k = 0; k < n; k++) {
          const [a, b] = span(k);
          if (u < k + b) { const t = clamp01((u - k - a) / (b - a)); p = k + t * t * (3 - 2 * t); break; }
        }
        city.tour = p;
        const active = Math.round(p) - 1;
        cards.forEach((c, i) => c.classList.toggle('is-active', i === active));
        ticks.forEach((t, i) => t.classList.toggle('is-on', i === active));
        root.classList.toggle('is-in', p > 0.6);
      },
    },
  });

  // the title's words rise once, as the section arrives over the city (not scrubbed: readable at once)
  gsap.fromTo(words(part(root, '.areas__title')), { yPercent: 118 }, {
    yPercent: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out',
    scrollTrigger: { trigger: root, start: 'top 60%', once: true },
  });

  cards.forEach((card, k) => {
    const [a, b] = span(k);
    const s = k + a, d = b - a;
    const body = part(card, '.area__body');
    const strokes = card.querySelectorAll('.area__icon :is(path, circle)');
    const nameWords = words(part(card, '.area__name'));

    // out: the title (first unit) or the previous card — it moves up as the camera leaves
    if (k === 0) {
      tl.to(intro, { y: -90, opacity: 0, duration: d * 0.45, ease: 'power1.in' }, s);
    } else {
      const prev = cards[k - 1];
      tl.to(part(prev, '.area__text'), { y: -60, duration: d * 0.4, ease: 'power1.in' }, s)
        .to(part(prev, '.area__body'), { opacity: 0, duration: d * 0.35, ease: 'power1.in' }, s)
        .to(part(prev, '.area__scrim'), { opacity: 0, duration: d * 0.5 }, s + d * 0.2);
    }
    // css tier: the district's still crossfades in (on the full tier the city is drawn instead)
    tl.fromTo(part(card, '.area__media'), { opacity: 0 }, { opacity: 1, duration: d * 0.6, ease: 'power1.inOut' }, s)
      .fromTo(part(card, '.area__still'), { scale: 1.12 }, { scale: 1, duration: d + 0.5, ease: 'power1.out' }, s)
    // in: the card, once the camera is close to its landmark
      .fromTo(part(card, '.area__scrim'), { opacity: 0 }, { opacity: 1, duration: d * 0.5 }, s + d * 0.35)
      .set(body, { opacity: 1 }, s + d * 0.4)
      .fromTo(strokes, { drawSVG: '0%' }, { drawSVG: '100%', duration: d * 0.5, stagger: d * 0.03, ease: 'power1.inOut' }, s + d * 0.4)
      .fromTo(card.querySelectorAll('[data-tilt]'), { rotation: -14 * env.dir, transformOrigin: '50% 50%' },
        { rotation: 0, duration: d * 0.5, ease: 'power2.out' }, s + d * 0.5)
      .fromTo(nameWords, { yPercent: 118 }, { yPercent: 0, duration: d * 0.42, stagger: d * 0.05, ease: 'power3.out' }, s + d * 0.45)
      .fromTo([part(card, '.area__copy'), part(card, '.area__link')], { opacity: 0, y: 28 },
        { opacity: 1, y: 0, duration: d * 0.32, stagger: d * 0.07, ease: 'power2.out' }, s + d * 0.66);
  });
  tl.set({}, {}, total);                                     // timeline length = scroll length

  // keyboard: a focused link brings its card on screen (the others are transparent, not removed)
  cards.forEach((card, k) => {
    part(card, '.area__link').addEventListener('focus', () => {
      const st = tl.scrollTrigger!;
      if (card.classList.contains('is-active')) return;
      const y = st.start + ((k + 1.1) / total) * (st.end - st.start);
      if (lenis) lenis.scrollTo(y, { duration: 0.8 }); else window.scrollTo(0, y);
    });
  });
};
export default scene;
