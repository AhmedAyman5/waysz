/**
 * Contact page — the form (views/ContactPage.astro). Calm by design: nothing moves while someone types.
 * Success: the small paper plane beside the button takes off once along a soft curve and comes back quietly.
 * The status message fades in by CSS; errors (validation or network) only show their text — no shake.
 * Horizontal motion × env.dir (the plane flies toward the reading direction).
 */
import { gsap } from 'gsap';
import type { Scene } from '../index';

const scene: Scene = (root, env) => {
  const form = root.querySelector('form');
  const plane = root.querySelector<HTMLElement>('.form__plane');
  if (!form || !plane) return;

  form.addEventListener('waysz:form-success', () => {
    gsap.killTweensOf(plane);
    gsap.timeline()
      .to(plane, {
        duration: 1.6, ease: 'power2.in', rotation: -18 * env.dir, opacity: 0,
        motionPath: {
          path: [{ x: 0, y: 0 }, { x: 90 * env.dir, y: -14 }, { x: 260 * env.dir, y: -150 }],
          curviness: 1.3,
        },
      })
      .set(plane, { x: 0, y: 0, rotation: 0 })
      .to(plane, { opacity: 1, duration: 0.8, ease: 'power1.out' }, '+=1.2');
  });
};
export default scene;
