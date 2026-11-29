/**
 * Translation page · 9 Why (views/translation/Why.astro). The heading rises by words once; each reason plays its own
 * drawn moment once when it arrives: the document folds into the envelope (confidential), a day is ringed and ticked
 * (deadlines), the four areas gather under one roof (roof). The magnifier (accuracy) is scrubbed with the scroll across
 * its card: it reads the name, then the date, and each gets its check (and loses it when scrolling back).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  const title = SplitText.create(q('.twhy__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.fromTo(title, { yPercent: 118 }, { yPercent: 0, duration: 1.1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 70%', once: true } });
  const once = (el: Element, tl: gsap.core.Timeline) => ScrollTrigger.create({ trigger: el, start: 'top 75%', once: true, onEnter: () => tl.play() });

  // ---------- accuracy: the magnifier ----------
  const acc = q('.acc')[0] as HTMLElement;
  const lens = q('.acc__lens')[0] as HTMLElement;
  const zoom = q('.acc__zoom')[0] as HTMLElement;
  const marks = [...acc.querySelectorAll<HTMLElement>('.acc__doc .acc__v')];
  const ZOOM = 1.9;
  const card = acc.closest<HTMLElement>('.why')!;
  let room = 0, w = 1, h = 1, L = 84;                                       // measured on refresh: no layout read per scroll update
  const measure = () => {
    w = acc.clientWidth; h = acc.clientHeight; L = lens.offsetWidth;
    room = (card.clientWidth - acc.offsetWidth) / 2;                        // card edge → line edge (the line is centred)
    zoom.style.width = `${w}px`;                                            // the same layout as the line under it
  };
  measure();
  const read = (p: number) => {
    const t = env.dir === 1 ? p : 1 - p;                                     // reads in the reading direction
    const out = Math.min(L * 0.7, room - 8);                                 // how far the glass may pass the line: inside its card
    const cx = L / 2 - out + t * (w - L + out * 2), cy = h * 0.5 + Math.sin(p * Math.PI * 2) * h * 0.18;
    gsap.set(lens, { x: cx - L / 2, y: cy - L / 2 });
    gsap.set(zoom, { x: -cx * ZOOM + L / 2 - 3, y: -cy * ZOOM + L / 2 - 3, scale: ZOOM });   // − the 3px glass rim
    marks.forEach((m) => m.classList.toggle('is-checked', p >= Number(m.dataset.at)));
  };
  ScrollTrigger.create({ trigger: acc, start: 'top 88%', end: 'bottom 30%', scrub: 0.4, onUpdate: (s) => read(s.progress), onRefresh: (s) => { measure(); read(s.progress); } });

  // ---------- confidential: fold, into the envelope, sealed ----------
  const conf = q('.conf')[0];
  gsap.set(q('.conf__flap'), { rotationX: 180, transformPerspective: 300 });
  once(conf, gsap.timeline({ paused: true, delay: 0.2 })
    .fromTo(q('.conf__sheet'), { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' })
    .to(q('.conf__half--bottom'), { rotationX: -178, duration: 0.7, ease: 'power2.inOut' }, '+=0.2')
    .to(q('.conf__sheet'), { y: 58, scale: 0.86, duration: 0.6, ease: 'power2.in' }, '+=0.05')
    .to(q('.conf__flap'), { rotationX: 0, duration: 0.55, ease: 'power2.out' })
    .fromTo(q('.conf__seal'), { scale: 1.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'power3.in' }, '-=0.1'));

  // ---------- deadlines: a day ringed and ticked ----------
  once(q('.cal')[0], gsap.timeline({ paused: true, delay: 0.2 })
    .fromTo(q('.cal__day'), { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: { each: 0.015, from: env.dir === 1 ? 'start' : 'end' } })
    .fromTo(q('.cal__ring'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.7, ease: 'power2.inOut' }, '+=0.1')
    .fromTo(q('.cal__tick'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.35, ease: 'power3.out' }));

  // ---------- roof: the areas gather under one roof ----------
  const roofMarks = q('.roof__mark');
  once(q('.roof')[0], gsap.timeline({ paused: true, delay: 0.2 })
    .fromTo(roofMarks, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.09, ease: 'power3.out' })
    .fromTo(q('.roof__line'), { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 0.8, ease: 'power2.inOut' }, 0.35));
};
export default scene;
