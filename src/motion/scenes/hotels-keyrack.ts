/**
 * Hotels page · 9 «فندقك يستفيد من WaysZ كلها» (views/hotels/Team.astro) — the concierge's key rack, as accessible tabs.
 *   choose   a click / tap / Enter / Space on a key: it is DRAWN OUT (slides up off its hook, tilts, its tag swings and
 *            rings down), its cubby lights; the key it replaces drops back; the panel crossfades to that team
 *   keys     ←/→ move between the keys (× env.dir: the next key is the one after it in reading order), Home / End
 *   hover    a mouse over a key lifts it a little (a preview)
 * Once in view: the heading rises by words, the keys swing in one after another.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { near } from './hotels-shared';

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  const tabs = gsap.utils.toArray<HTMLButtonElement>('.rkey', root);
  const panels = gsap.utils.toArray<HTMLElement>('.tm', root);
  const hang = tabs.map((t) => t.querySelector<HTMLElement>('.rkey__hang')!);
  const tags = tabs.map((t) => t.querySelector<HTMLElement>('.rkey__tag')!);
  panels.forEach((p, i) => { p.hidden = i !== 0; });

  near(root, () => {
    const words = SplitText.create(q('.hteam__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 62%', once: true }, defaults: { ease: 'expo.out' } })
      .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.2, stagger: 0.06 })
      .fromTo(q('.hteam__intro'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1 }, 0.25)
      .fromTo(hang, { rotation: (i: number) => (i % 2 ? 9 : -9), y: -10 }, { rotation: 0, y: 0, duration: 1.8, stagger: 0.08, ease: 'elastic.out(1, 0.35)' }, 0.3)
      .add(() => draw(0, false), 0.9);
  });

  let current = 0;
  const draw = (i: number, focus = true) => {
    const prev = current;
    current = i;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    if (focus) tabs[i].focus();
    if (prev !== i) gsap.to(hang[prev], { y: 0, rotation: 0, duration: 0.6, ease: 'power3.out', overwrite: true });
    gsap.timeline({ overwrite: true })
      .to(hang[i], { y: -22, rotation: -4 * env.dir, duration: 0.45, ease: 'back.out(2)' }, 0)
      .fromTo(tags[i], { rotation: 14 * env.dir }, { rotation: 0, duration: 1.6, ease: 'elastic.out(1, 0.25)' }, 0.05);
    if (prev !== i) {
      panels[prev].hidden = true;
      panels[i].hidden = false;
      gsap.fromTo(panels[i], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', clearProps: 'transform' });
    }
  };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => draw(i, false));
    t.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || i === current) return;
      gsap.to(hang[i], { y: -8, duration: 0.4, ease: 'power3.out', overwrite: true });
    });
    t.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || i === current) return;
      gsap.to(hang[i], { y: 0, duration: 0.5, ease: 'power3.out', overwrite: true });
    });
    t.addEventListener('keydown', (e) => {
      const n = tabs.length;
      const next = env.rtl ? 'ArrowLeft' : 'ArrowRight', back = env.rtl ? 'ArrowRight' : 'ArrowLeft';
      let to = -1;
      if (e.key === next) to = (i + 1) % n;
      else if (e.key === back) to = (i - 1 + n) % n;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = n - 1;
      if (to < 0) return;
      e.preventDefault();
      draw(to);
    });
  });
};
export default scene;
