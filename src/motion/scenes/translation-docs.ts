/**
 * Translation page · 3 "The document that translates itself" (views/translation/Documents.astro).
 * Each sheet has ONE moment, built by `moment()` into a scrubbed timeline: the sheet arrives, the scan light passes
 * down it, the seal presses (ink ring + a tiny shake). Which rows have turned into English is a function of where the
 * light is (`flip()` on change): the Arabic leaves by WHOLE words, the English arrives with ScrambleText (Latin only),
 * then its names / numbers get `.is-checked`. Scrolling back turns them back.
 * Wide + tall screens (`.is-scrub`): one sticky screen (CSS, not a pin); the groups take turns, each sheet leaves to the
 * pile when the next arrives. Small screens: each group's sheet is scrubbed while it crosses the screen.
 */
import { gsap } from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';

gsap.registerPlugin(ScrambleTextPlugin);
const clamp01 = gsap.utils.clamp(0, 1);
const SCAN = [0.2, 0.72] as const;               // where the scan runs inside a moment (fractions)

const scene: Scene = (root, env) => {
  const groups = gsap.utils.toArray<HTMLElement>('.dgroup', root);
  const ticks = gsap.utils.toArray<HTMLElement>('.tdocs__ticks span', root);
  const titleWords = SplitText.create(root.querySelector<HTMLElement>('.tdocs__title')!, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.fromTo(titleWords, { yPercent: 118 }, { yPercent: 0, duration: 1.1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 70%', once: true } });

  // ---------- one sheet: rows, flips ----------
  interface Sheet { paper: HTMLElement; rows: { el: HTMLElement; ar: HTMLElement[]; en: HTMLElement[]; marks: HTMLElement[]; text: string[]; at: number; on: boolean }[] }
  const sheets: Sheet[] = groups.map((g) => {
    const paper = g.querySelector<HTMLElement>('.sheet__paper')!;
    const rows = [...paper.querySelectorAll<HTMLElement>('.row')].map((el) => {
      const en = [...el.querySelectorAll<HTMLElement>('.ew')];
      return { el, ar: [...el.querySelectorAll<HTMLElement>('.aw')], en, marks: [...el.querySelectorAll<HTMLElement>('mark.ew')], text: en.map((e) => e.textContent ?? ''), at: 0, on: false };
    });
    return { paper, rows };
  });
  const measure = () => sheets.forEach((s) => {
    const h = s.paper.offsetHeight || 1;
    s.rows.forEach((r) => { r.at = (r.el.offsetTop + r.el.offsetHeight / 2) / h; });
  });

  const flip = (r: Sheet['rows'][number], on: boolean) => {
    if (r.on === on) return;
    r.on = on;
    gsap.killTweensOf([...r.ar, ...r.en, r.el.querySelector('.row__en')]);
    if (on) {
      // force3D: false — dozens of small words: a layer each (translate3d) made the browser re-layerize every frame
      gsap.to(r.ar, { opacity: 0, y: -8, duration: 0.35, stagger: 0.04, ease: 'power2.in', force3D: false });   // whole Arabic words leave
      gsap.set(r.el.querySelector('.row__en'), { opacity: 1 });
      r.en.forEach((e, i) => {
        gsap.fromTo(e, { opacity: 0 }, {
          opacity: 1, duration: 0.7, delay: 0.12 + i * 0.05, ease: 'none',
          scrambleText: { text: r.text[i], chars: 'abcdefghijklmnopqrstuvwxyz0123456789', speed: 0.7, revealDelay: 0.2 },
        });
      });
      gsap.delayedCall(0.75, () => { if (r.on) r.marks.forEach((m) => m.classList.add('is-checked')); });
    } else {
      r.marks.forEach((m) => m.classList.remove('is-checked'));
      gsap.to(r.el.querySelector('.row__en'), { opacity: 0, duration: 0.25 });
      r.en.forEach((e, i) => { e.textContent = r.text[i]; });
      gsap.to(r.ar, { opacity: 1, y: 0, duration: 0.4, stagger: 0.03, ease: 'power2.out', force3D: false });
    }
  };
  const scanTo = (s: Sheet, t: number) => s.rows.forEach((r) => flip(r, t > r.at));

  /** the moment of sheet k inside `tl` from `at`, `len` long */
  const moment = (tl: gsap.core.Timeline, k: number, at: number, len: number, wide: boolean) => {
    const g = groups[k];
    const sheet = g.querySelector<HTMLElement>('.sheet')!;
    const scan = g.querySelector<HTMLElement>('.sheet__scan')!;
    const seal = g.querySelector<HTMLElement>('.seal')!;
    const ink = g.querySelector<HTMLElement>('.seal__ink')!;
    const T = (f: number) => at + f * len;
    if (wide) tl.fromTo(sheet, { y: 120, rotationX: 24, rotationZ: 5 * env.dir, opacity: 0 }, { y: 0, rotationX: 8, rotationZ: -1.5 * env.dir, opacity: 1, duration: 0.18 * len, ease: 'power2.out' }, T(0));
    else tl.fromTo(sheet, { rotationX: 20, rotationZ: 2 * env.dir }, { rotationX: 6, rotationZ: -1 * env.dir, duration: 0.2 * len, ease: 'power1.out' }, T(0));
    // the light is 18% of the paper tall: it travels from just above the paper to its bottom edge
    tl.fromTo(scan, { opacity: 0 }, { opacity: 1, duration: 0.03 * len }, T(SCAN[0]))
      .fromTo(scan, { yPercent: -100 }, { yPercent: 100 / 0.18, duration: (SCAN[1] - SCAN[0]) * len, ease: 'none' }, T(SCAN[0]))
      .to(scan, { opacity: 0, duration: 0.04 * len }, T(SCAN[1] - 0.02))
      .to(sheet, { rotationX: 0, rotationZ: 0, duration: 0.12 * len, ease: 'power2.out' }, T(0.72))
      .fromTo(seal, { scale: 1.7, opacity: 0, rotation: -14 }, { scale: 1, opacity: 1, rotation: 0, duration: 0.06 * len, ease: 'power3.in' }, T(0.76))
      .fromTo(ink, { scale: 0.7, opacity: 0.8 }, { scale: 1.9, opacity: 0, duration: 0.12 * len, ease: 'power2.out' }, T(0.82))
      .to(sheet, { keyframes: { x: [0, -3, 2.5, -1.5, 0], y: [0, 2, -1.5, 1, 0] }, duration: 0.05 * len, ease: 'none' }, T(0.82));
  };

  const mm = gsap.matchMedia();
  mm.add({ wide: '(min-width: 1024px) and (min-height: 640px)', small: '(max-width: 1023px), (max-height: 639px)' }, (ctx) => {
    const { wide } = ctx.conditions!;
    sheets.forEach((s) => s.rows.forEach((r) => { r.on = true; flip(r, false); }));
    if (wide) {
      root.classList.add('is-scrub');
      const n = groups.length;
      const texts = groups.map((g) => g.querySelector<HTMLElement>('.dgroup__text')!);
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.5,
          onRefresh: measure,
          onUpdate: (self) => {
            const u = self.progress * n;
            const active = Math.min(Math.floor(u), n - 1);
            groups.forEach((g, i) => g.classList.toggle('is-active', i === active));
            ticks.forEach((t, i) => t.classList.toggle('is-on', i === active));
            sheets.forEach((s, i) => scanTo(s, clamp01((u - i - SCAN[0]) / (SCAN[1] - SCAN[0]))));
          },
        },
      });
      groups.forEach((g, k) => {
        moment(tl, k, k, 1, true);
        // its text: in when its sheet arrives, out when the next one does
        if (k > 0) tl.fromTo(texts[k], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.14, ease: 'power2.out' }, k + 0.04);
        else gsap.set(texts[k], { opacity: 1 });
        if (k < n - 1) {
          tl.to(texts[k], { opacity: 0, y: -24, duration: 0.1, ease: 'power1.in' }, k + 0.96)
            .to(g.querySelector('.sheet'), { y: -60, x: -40 * env.dir, rotationZ: -7 * env.dir, scale: 0.9, opacity: 0, duration: 0.2, ease: 'power2.in' }, k + 0.98);
        }
      });
      tl.set({}, {}, n);
      // keyboard: nothing to focus inside the sheets; the texts are always in the accessibility tree (opacity only)
      return () => { root.classList.remove('is-scrub'); gsap.set(groups, { clearProps: 'all' }); };
    }
    // small: each sheet scrubbed while it crosses the screen
    groups.forEach((g, k) => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: g.querySelector('.sheet'), start: 'top 85%', end: 'bottom 35%', scrub: 0.5,
          onRefresh: measure,
          onUpdate: (self) => scanTo(sheets[k], clamp01((self.progress - SCAN[0]) / (SCAN[1] - SCAN[0]))),
        },
      });
      moment(tl, k, 0, 1, false);
    });
  });
};
export default scene;
