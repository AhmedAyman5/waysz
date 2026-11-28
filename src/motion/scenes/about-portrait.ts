/**
 * About page — the founder's portrait (views/about/Leader.astro). Once: a slow curtain opens from the top
 * (clip-path on the wrapper) while the photo settles from a slight zoom. Desktop (a mouse and a wide screen):
 * a very subtle scroll depth — the photo drifts inside its frame. The photo is never mirrored.
 * Before JS runs, CSS keeps the curtain closed only under html.js (the boot failsafe removes .js if motion fails).
 */
import { gsap } from 'gsap';
import type { Scene } from '../index';

const scene: Scene = (root, env) => {
  const curtain = root.querySelector<HTMLElement>('.portrait__curtain')!;
  const media = root.querySelector<HTMLElement>('.portrait__media')!;

  gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 80%', once: true } })
    .fromTo(curtain, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 2.2, ease: 'expo.inOut' })
    .fromTo(media, { scale: 1.14 }, { scale: env.desktop ? 1.06 : 1, duration: 3, ease: 'expo.out' }, 0.2);

  if (env.desktop) {
    gsap.fromTo(media, { yPercent: -2.5 }, {
      yPercent: 2.5, ease: 'none',
      scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }
};
export default scene;
