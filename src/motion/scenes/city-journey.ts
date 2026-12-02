/**
 * Home §1.2b — "The Journey" over the City of Ways (views/HomePage.astro). One sticky screen (CSS, not a pin): the camera
 * descends the boulevard to the hub while the three captions of the intro paragraph take turns, and their beats light
 * the city (bridge.JOURNEY, shared with acts/city.ts): every road flows to the hub · the hub pulses (we listen) · one
 * road lights up from it and a light travels it to its destination (we guide you … until it is done).
 * Captions that wait are faded with opacity only (screen readers and keyboard focus still reach them); a focused link
 * scrolls its caption into place. Without JS: the three captions in plain flow over the still.
 */
import { gsap } from 'gsap';
import type { Scene } from '../index';
import { lenis } from '../smooth-scroll';
import { city, JOURNEY } from '../stage/bridge';

const scene: Scene = (root) => {
  const captions = gsap.utils.toArray<HTMLElement>('.journey__caption', root);
  const ticksBox = root.querySelector<HTMLElement>('.journey__ticks')!;
  root.classList.add('is-scrub');
  const ats: readonly number[] = JOURNEY.captions;
  const ticks = captions.map(() => ticksBox.appendChild(document.createElement('span')));
  let active = -1;

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.5,
      onUpdate: (self) => {
        const p = self.progress;
        city.journey = p;
        const now = ats.findLastIndex((a) => p >= a);
        if (now !== active) {
          active = now;
          ticks.forEach((t, i) => t.classList.toggle('is-on', i === now));
          captions.forEach((c, i) => c.classList.toggle('is-active', i === now));
        }
      },
    },
  });
  captions.forEach((c, i) => {
    tl.fromTo(c, { opacity: 0, y: 48 }, { opacity: 1, y: 0, duration: 0.07, ease: 'power2.out' }, ats[i]);
    if (i < captions.length - 1) tl.to(c, { opacity: 0, y: -32, duration: 0.05, ease: 'power2.in' }, ats[i + 1] - 0.05);
  });
  tl.set({}, {}, 1);                                         // timeline length = scroll length

  // keyboard: a focused link brings its caption on screen
  captions.forEach((c, i) => c.querySelectorAll('a').forEach((a) => a.addEventListener('focus', () => {
    if (i === active) return;
    const st = tl.scrollTrigger!;
    const y = st.start + (ats[i] + 0.1) * (st.end - st.start);
    if (lenis) lenis.scrollTo(y, { duration: 0.8 }); else window.scrollTo(0, y);
  })));
};
export default scene;
