/**
 * Hotels page · 8 «فندقك أمامك.. في كل وقت» (views/hotels/Report.astro) — the owner's folio. One sticky screen (not a pin),
 * ONE scrubbed timeline (it reverses): the folio lies tilted on the desk → its leather cover turns on the spine
 * (rotationY × env.dir: the spine is on the reading side's start) while the book glides so the open spread is centred
 * (wide screens; on phones the cover swings out of the frame and the report page stays centred) → the six charts draw
 * themselves one after another (lines by DrawSVG, bars rise, dots land, the fill fades in). No figures anywhere.
 * The heading rises by words once.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { near } from './hotels-shared';

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  root.classList.add('is-scrub');
  near(root, () => {
    const words = SplitText.create(q('.hreport__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 60%', once: true } })
      .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.2, stagger: 0.06, ease: 'expo.out' })
      .fromTo(q('.hreport__text'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.25);
  });

  const book = q('.folio__book')[0], cover = q('.folio__cover')[0];
  const rows = gsap.utils.toArray<HTMLElement>('.sheet__row', root);
  gsap.matchMedia().add({ wide: '(min-width: 1024px) and (orientation: landscape)', small: '(max-width: 1023px), (orientation: portrait)' }, (ctx) => {
    const { wide } = ctx.conditions!;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
    });
    tl.fromTo(book, { rotationX: 24, rotationZ: -3 * env.dir, y: 30 }, { rotationX: 6, rotationZ: 0, y: 0, duration: 0.3, ease: 'power2.out' }, 0)
      .fromTo(cover, { rotationY: 0 }, { rotationY: -176 * env.dir, duration: 0.32, ease: 'power2.inOut' }, 0.06);
    if (wide) tl.fromTo(book, { xPercent: 0 }, { xPercent: 50 * env.dir, duration: 0.32, ease: 'power2.inOut' }, 0.06);
    rows.forEach((row, i) => {
      const at = 0.36 + i * 0.085;
      const lines = row.querySelectorAll('[data-c]'), bars = row.querySelectorAll('[data-bar]'), dots = row.querySelectorAll('[data-dot]'), fill = row.querySelectorAll('.c-fill');
      if (lines.length) tl.fromTo(lines, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.12, stagger: 0.02, ease: 'power1.inOut' }, at);
      if (bars.length) tl.fromTo(bars, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.06, stagger: 0.012, ease: 'power2.out' }, at);
      if (dots.length) tl.fromTo(dots, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.04, stagger: 0.015, ease: 'back.out(3)' }, at + 0.04);
      if (fill.length) tl.fromTo(fill, { opacity: 0 }, { opacity: 1, duration: 0.1 }, at + 0.04);
      tl.fromTo(row.querySelector('.sheet__label'), { opacity: 0.55 }, { opacity: 1, duration: 0.06 }, at);
    });
    tl.set({}, {}, 1);
  });
};
export default scene;
