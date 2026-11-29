/**
 * Translation page · 11 Call (views/translation/Call.astro). Writes `words.call` for its own `words` act:
 *   box      `.tcall__word` above the heading
 *   scatter  1 → 0 while the section arrives (scrubbed: the ink gathers into the word; reverses)
 *   pointer  / tap: the same voice as in the hero
 * The heading rises by words once. The act registers when the section is near (`top 250%`).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { words } from '../stage/bridge';
import { addAct } from '../stage';

const scene: Scene = (root, env) => {
  const host = root.querySelector<HTMLElement>('.tcall__stage')!;
  const box = root.querySelector<HTMLElement>('.tcall__word')!;
  const state = words.call;
  const final = Number(root.dataset.word ?? 0);

  const title = SplitText.create(root.querySelector<HTMLElement>('.tcall__title')!, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.fromTo(title, { yPercent: 118 }, { yPercent: 0, duration: 1.1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 60%', once: true } });

  const measure = () => {
    const r = box.getBoundingClientRect(), hr = host.getBoundingClientRect();
    Object.assign(state.box, { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height });
  };
  state.scatter = 1;
  ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'top 45%', scrub: 0.6,
    onUpdate: (self) => { const t = 1 - self.progress; state.scatter = t * t * (3 - 2 * t); },
    onRefresh: (self) => { measure(); const t = 1 - self.progress; state.scatter = t * t * (3 - 2 * t); },
  });
  window.addEventListener('resize', measure, { passive: true });

  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    Object.assign(state.pointer, { x: e.clientX - r.left, y: e.clientY - r.top, on: true });
  }, { passive: true });
  root.addEventListener('pointerleave', () => { state.pointer.on = false; });
  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    const r = host.getBoundingClientRect();
    Object.assign(state.tap, { x: e.clientX - r.left, y: e.clientY - r.top, n: state.tap.n + 1 });
  }, { passive: true });

  ScrollTrigger.create({
    trigger: root, start: 'top 250%', once: true,
    onEnter: () => { void addAct(env, async () => (await import('../stage/acts/words')).createWordsAct(host, state, { cycle: false, final, desktop: env.desktop })); },
  });
};
export default scene;
