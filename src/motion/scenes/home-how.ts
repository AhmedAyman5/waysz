/**
 * Home §1.5 «كيف نعمل معك؟» (views/home/How.astro). One sticky screen (CSS). With the scroll each step's film rises over the
 * last one like a turned page, the words change with it and the line fills. All steps stay in the page for screen readers
 * (opacity only).
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { whenNear } from '../near';

const scene: Scene = (root) => {
  root.classList.add('is-scrub');                        // the height is set at once (no layout shift later)
  whenNear(root, () => {
    const steps = gsap.utils.toArray<HTMLElement>('.step', root);
    const bars = gsap.utils.toArray<HTMLElement>('.how__route i', root);
    const words = SplitText.create(root.querySelector('.how__title')!, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.from(words, { yPercent: 118, duration: 1.1, stagger: 0.07, scrollTrigger: { trigger: root, start: 'top 55%', once: true } });

    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
    steps.forEach((step, i) => {
      const film = step.querySelector('.step__film'), text = step.querySelector('.step__text');
      if (i) {
        tl.fromTo(film, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.42, ease: 'power2.inOut' }, i - 0.24)
          .fromTo(film!.firstElementChild, { yPercent: 22, scale: 1.12 }, { yPercent: 0, scale: 1, duration: 0.42, ease: 'power2.inOut' }, i - 0.24)
          .fromTo(text, { opacity: 0, y: 46 }, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' }, i + 0.02);
      } else gsap.set(text, { opacity: 1 });
      if (i < steps.length - 1) tl.to(text, { opacity: 0, y: -46, duration: 0.18, ease: 'power2.in' }, i + 0.74);
      tl.fromTo(bars[i], { scaleX: 0 }, { scaleX: 1, duration: 0.94 }, i);
    });
  });
};
export default scene;
