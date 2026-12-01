/**
 * Hotels page · 4 the elevator (views/hotels/Departments.astro) — one sticky screen + ONE scrubbed trigger (not a pin).
 * Every floor is one unit of scroll:  the doors close → the needle sweeps to the next floor (the floor's lamp lights, its
 * button glows) → the doors part (sideways on wide screens, top / bottom on phones: the same `--open`, CSS decides) →
 * that department's vignette draws itself (one paused timeline per vignette, scrubbed: strokes, then [data-pop],
 * [data-y], [data-ring]) → rest. The department's text changes while the doors are closed; the others are faded, not
 * removed. The panel's buttons are links to each floor; with JS they glide there. Everything reverses.
 * The elevator is LTR art: nothing here is multiplied by env.dir.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { near } from './hotels-shared';
import { lenis } from '../smooth-scroll';

const clamp01 = gsap.utils.clamp(0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);

const scene: Scene = (root) => {
  const q = gsap.utils.selector(root);
  root.classList.add('is-scrub');
  const lift = q('.lift')[0] as HTMLElement;
  const floors = gsap.utils.toArray<HTMLElement>('.floor', root);
  const stops = gsap.utils.toArray<SVGGElement>('.dial__stop', root);
  const buttons = gsap.utils.toArray<HTMLAnchorElement>('.lift__btn', root);
  const vigs = gsap.utils.toArray<SVGSVGElement>('.vig', root);
  const n = floors.length;
  const dial = (f: number) => -80 + (f * 160) / (n - 1);

  // the heading, once
  near(root, () => {
    const words = SplitText.create(q('.hlift__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 62%', once: true } })
      .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.2, stagger: 0.06, ease: 'expo.out' })
      .fromTo(q('.hlift__intro'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.3);
  });

  // one moment per vignette, built paused, driven by the scroll — built only when the section is near (drawSVG measures
  // ~150 shapes: nothing of it at page load)
  const build = (v: SVGSVGElement) => {
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
    tl.fromTo(v.querySelectorAll('path, circle, rect, ellipse'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.6, stagger: 0.035, ease: 'power1.inOut' }, 0);
    v.querySelectorAll<SVGElement>('[data-pop]').forEach((el) =>
      tl.fromTo(el, { opacity: 0, scale: 0.6, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' }, 0.62));
    v.querySelectorAll<SVGElement>('[data-y]').forEach((el) =>
      tl.fromTo(el, { y: 0 }, { y: Number(el.dataset.y), duration: 0.42 }, 0.6));
    v.querySelectorAll<SVGElement>('[data-ring]').forEach((el) =>
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.14, repeat: 3, yoyo: true, ease: 'none' }, 0.72));
    tl.set({}, {}, 1.2);
    return tl;
  };
  let moments: gsap.core.Timeline[] = [];
  ScrollTrigger.create({
    trigger: root, start: 'top 180%', once: true,
    onEnter: () => {
      moments = vigs.map(build);
      moments.forEach((m, i) => m.progress(i === 0 ? 1 : 0));
    },
  });

  let shown = 0;
  const show = (i: number) => {
    if (i === shown) return;
    shown = i;
    floors.forEach((f, k) => f.classList.toggle('is-active', k === i));
    vigs.forEach((v, k) => v.classList.toggle('is-on', k === i));
    buttons.forEach((b, k) => b.classList.toggle('is-here', k === i));
  };

  const st = ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => {
      const u = Math.min(self.progress * n, n - 1e-4);
      const k = Math.floor(u), f = u - k;
      let open: number, needle: number, at: number, play: number;
      if (k === 0) {
        open = smooth(clamp01((f - 0.1) / 0.24)); needle = 0; at = 0; play = clamp01((f - 0.18) / 0.45);
      } else {
        open = f < 0.16 ? 1 - smooth(f / 0.16) : smooth(clamp01((f - 0.44) / 0.2));
        needle = k - 1 + smooth(clamp01((f - 0.16) / 0.26));
        at = f < 0.3 ? k - 1 : k;
        play = at === k ? clamp01((f - 0.48) / 0.42) : 1;
      }
      lift.style.setProperty('--open', open.toFixed(4));
      lift.style.setProperty('--needle', dial(needle).toFixed(2));
      const here = Math.round(needle);
      stops.forEach((s, i) => s.classList.toggle('is-here', i === here));
      show(at);
      moments[at]?.progress(play);
    },
  });

  buttons.forEach((b, i) => b.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();                                     // Lenis handles #anchors on window: this glide is ours
    const y = st.start + ((i + (i === 0 ? 0.6 : 0.85)) / n) * (st.end - st.start);
    if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: 'smooth' });
  }));
};
export default scene;
