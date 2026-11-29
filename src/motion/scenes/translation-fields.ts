/**
 * Translation page · 5 Fields (views/translation/Fields.astro). Every time the section arrives: the heading rises by
 * words (once), then the chips light up one after another (`.is-lit`) like a finger running down the thumb index of a
 * dictionary, and settle back. The term pairs are CSS (hover / focus; a tap focuses the chip).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';

const scene: Scene = (root) => {
  const chips = gsap.utils.toArray<HTMLElement>('.chip', root);
  const title = SplitText.create(root.querySelector<HTMLElement>('h2')!, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.fromTo(title, { yPercent: 118 }, { yPercent: 0, duration: 1.1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 70%', once: true } });
  gsap.fromTo(chips, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: root, start: 'top 62%', once: true } });

  let run: gsap.core.Timeline | null = null;
  const sweep = () => {
    run?.kill();
    run = gsap.timeline();
    chips.forEach((c, i) => {
      run!.call(() => c.classList.add('is-lit'), [], 0.5 + i * 0.13)
        .call(() => c.classList.remove('is-lit'), [], 0.5 + i * 0.13 + 0.5);
    });
  };
  ScrollTrigger.create({ trigger: root, start: 'top 55%', end: 'bottom 30%', onEnter: sweep, onEnterBack: sweep });
};
export default scene;
