/**
 * Software page — «تطبيقات الموبايل», "An App Assembles" (views/software/Mobile.astro). One sticky screen, not a pin.
 *   x / step   the raw scroll through the sticky screen drives the build of the phone's screens (device.x, scrubbed and
 *              reversible); the intro and the five services take turns in the DOM (software-sections.ts)
 *   pointer    desktop: the mouse over the section tilts the device
 * The act `device` is registered when the section is near. css tier: the still in the same box, the same scroll.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { device } from '../stage/bridge';
import { addAct } from '../stage';
import { follow, measure, panels, posterOf, track } from './software-sections';

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  const host = q('.app__stage')[0] as HTMLElement;
  const figure = q('.app__figure')[0] as HTMLElement;
  root.classList.add('is-scrub');

  const place = () => measure(figure, host, device.box);
  ScrollTrigger.addEventListener('refresh', place);
  new ResizeObserver(place).observe(figure);
  place();

  if (posterOf('device')) {                                 // dev: the still (scripts/render-software-stills.mjs)
    device.poster = true;
    root.classList.add('is-poster-host');
    document.documentElement.classList.add('is-sw-poster');
    place();
    void addAct(env, async () => (await import('../stage/acts/device')).createDeviceAct(host));
    return;
  }

  const show = panels(q('.app__panel') as HTMLElement[], q('.app__ticks span') as HTMLElement[]);
  track(root, ({ arrive, x, step }) => {
    device.x = x > 0 ? x : arrive - 1;
    device.step = step;
    show(step);
  });

  ScrollTrigger.create({
    trigger: root, start: 'top 75%', once: true,
    onEnter: () => {
      const words = SplitText.create(q('.app__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
      gsap.fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.3, stagger: 0.08, ease: 'expo.out' });
    },
  });

  if (env.desktop) follow(root, host, device.pointer);
  ScrollTrigger.create({
    trigger: root, start: 'top 250%', once: true,
    onEnter: () => void addAct(env, async () => (await import('../stage/acts/device')).createDeviceAct(host)),
  });
};
export default scene;
