/**
 * Translation page · 1 Hero (views/translation/Hero.astro). Sticky + scrubbed, not a pin. Writes `words.hero`
 * (bridge.ts) for the act `words`:
 *   box      where the word stands: its DOM box `.thero__word`, flying to the middle of the screen (and growing) while
 *            the text steps aside — the css-tier stills make the same move with a transform
 *   flow     scroll progress through the scripts (the act adds its own idle cycle on top)
 *   scatter  the word disperses like ink at the end of the section
 *   pointer  the mouse over the hero (the "voice") · tap: a finger sends a ripple
 * Entrance: nothing is hidden (the H1, the slogan, the lead and the buttons are the LCP): they settle with transforms.
 * Every value is a function of the scroll position, so it all reverses.
 */
import { gsap } from 'gsap';
import type { Scene } from '../index';
import { words } from '../stage/bridge';
import { addAct } from '../stage';

const clamp01 = gsap.utils.clamp(0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);

const scene: Scene = (root, env) => {
  const host = root.querySelector<HTMLElement>('.thero__stage')!;
  const box = root.querySelector<HTMLElement>('.thero__word')!;
  const content = root.querySelector<HTMLElement>('.thero__content')!;
  const state = words.hero;

  // ---------- dev: the stills of the css tier (scripts/render-words-still.mjs): one word, formed, on black ----------
  if (import.meta.env.DEV) {
    const k = new URLSearchParams(location.search).get('words');
    if (k !== null && /^\d+$/.test(k)) {
      words.poster = Number(k);
      root.closest('.tpage')?.classList.add('is-poster');
      Object.assign(state.box, { x: 0, y: 0, w: host.clientWidth, h: host.clientHeight });
      void addAct(env, async () => (await import('../stage/acts/words')).createWordsAct(host, state, { cycle: false, final: Number(k), desktop: false }));
      return;
    }
  }

  // ---------- entrance: transforms only ----------
  const q = gsap.utils.selector(root);
  gsap.timeline({ delay: 0.1, defaults: { ease: 'expo.out' } })
    .fromTo(q('.thero__slogan'), { y: 46 }, { y: 0, duration: 1.8 })
    .fromTo(q('.thero__title, .thero__crumb'), { y: 24 }, { y: 0, duration: 1.4 }, 0.08)
    .fromTo(q('.thero__lead, .thero__actions'), { y: 30 }, { y: 0, duration: 1.4, stagger: 0.08 }, 0.2);

  // ---------- scroll → box, flow, scatter ----------
  let base = { x: 0, y: 0, w: 1, h: 1 };                           // the DOM box (without our transform), host px
  let vw = 1, vh = 1;                                              // the host (measured on refresh: no layout read per scroll update)
  const measure = () => {
    gsap.set(box, { clearProps: 'transform' });
    const r = box.getBoundingClientRect(), hr = host.getBoundingClientRect();
    base = { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height };
    vw = host.clientWidth; vh = host.clientHeight;
  };
  let progress = 0;
  const place = () => {
    const c = smooth(clamp01((progress - 0.12) / 0.3));            // the word takes the middle of the screen
    const tw = vw * (vw > vh ? 0.72 : 0.9), th = vh * (vw > vh ? 0.5 : 0.36);
    const goal = { x: (vw - tw) / 2, y: (vh - th) / 2 + vh * 0.02, w: tw, h: th };
    const cur = {
      x: base.x + (goal.x - base.x) * c, y: base.y + (goal.y - base.y) * c,
      w: base.w + (goal.w - base.w) * c, h: base.h + (goal.h - base.h) * c,
    };
    Object.assign(state.box, cur);
    // the stills (css tier, and before the canvas draws) follow with a transform (scale from the box's centre)
    const s = Math.min(cur.w / base.w, cur.h / base.h);
    gsap.set(box, { x: cur.x + cur.w / 2 - (base.x + base.w / 2), y: cur.y + cur.h / 2 - (base.y + base.h / 2), scale: s });
    state.flow = clamp01(progress / 0.84);
    state.scatter = smooth(clamp01((progress - 0.84) / 0.16));
  };

  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: (self) => { progress = self.progress; place(); },
      onRefresh: (self) => { measure(); progress = self.progress; place(); },
    },
  })
    .to(content, { y: () => -window.innerHeight, duration: 0.24 }, 0.1)   // leaves by moving, never fades (buttons stay clickable)
    .to(q('.thero__scrim'), { opacity: 0, duration: 0.24 }, 0.14)
    .to(q('.thero__cue'), { opacity: 0, duration: 0.06 }, 0)
    .to(box, { opacity: 0, duration: 0.14 }, 0.86)
    .set({}, {}, 1);

  // ---------- the voice: a mouse over the hero · a tap ripples ----------
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    state.pointer.x = e.clientX - r.left;
    state.pointer.y = e.clientY - r.top;
    state.pointer.on = true;
  }, { passive: true });
  root.addEventListener('pointerleave', () => { state.pointer.on = false; });
  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    const r = host.getBoundingClientRect();
    Object.assign(state.tap, { x: e.clientX - r.left, y: e.clientY - r.top, n: state.tap.n + 1 });
  }, { passive: true });

  measure();
  place();
  void addAct(env, async () => (await import('../stage/acts/words')).createWordsAct(host, state, { cycle: true, final: 0, desktop: env.desktop }));
};
export default scene;
