/**
 * Home §1.2 Hero — over "The City of Ways" (the act draws the city on the stage host behind the whole page).
 * Entrance (after the intro): the headline words rise from a mask. The lead and the buttons are never hidden (they are
 * the LCP and always clickable): on a first visit they wait a few px lower under the intro curtain and settle as it
 * lifts. The hero is one screen tall: its text leaves by moving with the scroll, never by fading.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { introDone } from '../config';

const scene: Scene = async (root) => {
  const q = gsap.utils.selector(root);
  const title = root.querySelector<HTMLElement>('.hero__title')!;
  const firstVisit = !!document.querySelector('[data-scene~="preloader"]')
    && !document.documentElement.classList.contains('intro-seen');
  const split = SplitText.create(title, {
    type: 'words', mask: 'words', wordsClass: 'hero__word', aria: 'auto',     // words only — never chars (Arabic)
  });
  const followers = q('.hero__lead, .hero__actions > *');
  gsap.set(split.words, { yPercent: 118 });
  if (firstVisit) gsap.set(followers, { y: 28 });
  gsap.set(title, { autoAlpha: 1 });

  await introDone();
  const tl = gsap.timeline({ delay: 0.15 }).to(split.words, { yPercent: 0, duration: 1.3, stagger: 0.07 });
  if (firstVisit) tl.to(followers, { y: 0, duration: 0.9, stagger: 0.1 }, 0.3);
};
export default scene;
