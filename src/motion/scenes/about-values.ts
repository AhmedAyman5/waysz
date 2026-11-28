/**
 * About page — the six values (views/about/Values.astro). As each row arrives (once): its hairline draws from
 * the reading side, the word settles into place from its mask (words only — never characters), the sentence
 * follows softly. Slow and quiet; nothing is hidden by scroll state afterwards.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Scene } from '../index';

const scene: Scene = (root) => {
  root.querySelectorAll<HTMLElement>('.value').forEach((row) => {
    const name = row.querySelector<HTMLElement>('.value__name')!;   // the <h3>: aria-label is allowed on a heading
    const split = SplitText.create(name, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' });
    const tl = gsap.timeline({ paused: true })
      .fromTo(row.querySelector('.value__line'), { scaleX: 0 }, { scaleX: 1, duration: 1.8, ease: 'expo.inOut' }, 0)
      .fromTo(split.words, { yPercent: 115 }, { yPercent: 0, duration: 1.5, stagger: 0.08, ease: 'expo.out' }, 0.25)
      .fromTo(row.querySelector('.value__text'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.2, ease: 'power2.out' }, 0.5);
    ScrollTrigger.create({ trigger: row, start: 'top 86%', once: true, onEnter: () => { tl.play(); } });
  });
};
export default scene;
