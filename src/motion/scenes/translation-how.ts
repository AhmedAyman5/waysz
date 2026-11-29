/**
 * Translation page · 8 How we work (views/translation/How.astro). One scrubbed progress `u` (0 … n + 1) moves a sheet
 * of paper from step to step — it rests on each node, the step gets `.is-active`, its check mark draws on the sheet —
 * then into the envelope at the end of the line: the sheet slips behind the pocket, the flap closes, the wax seal
 * presses. Node positions are measured from the DOM (any direction, any layout), so RTL needs nothing here.
 * Wide + tall: CSS sticky screen (`.is-scrub`), steps in a row. Small: the track scrolls; the same progress, a column.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';

const clamp01 = gsap.utils.clamp(0, 1);
const ease = gsap.parseEase('power2.inOut');

const scene: Scene = (root) => {
  const q = gsap.utils.selector(root);
  const track = q('.thow__track')[0] as HTMLElement;
  const steps = gsap.utils.toArray<HTMLElement>('.tstep', root);
  const nodes = steps.map((s) => s.querySelector<HTMLElement>('.tstep__node')!);
  const env = q('.env')[0] as HTMLElement;
  const paper = q('.paper')[0] as HTMLElement;
  const fill = q('.thow__fill')[0] as HTMLElement;
  const checks = [...root.querySelectorAll<SVGPathElement>('.paper__checks path')];
  const flap = q('.env__flap')[0] as HTMLElement;
  const seal = q('.env__seal')[0] as HTMLElement;
  const n = steps.length;

  const title = SplitText.create(q('.thow__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.fromTo(title, { yPercent: 118 }, { yPercent: 0, duration: 1.1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 70%', once: true } });

  gsap.set(flap, { rotationX: 180, transformPerspective: 400 });
  gsap.set(checks, { drawSVG: '0%' });
  gsap.set(seal, { scale: 1.8, opacity: 0 });

  // where the sheet stands: on each node, then on the envelope (track px, top-left of the sheet)
  let stops: { x: number; y: number }[] = [];
  let wide = false;
  const measure = () => {
    const t = track.getBoundingClientRect();
    const pw = paper.offsetWidth, ph = paper.offsetHeight;
    const at = (el: HTMLElement, dy = 0) => { const r = el.getBoundingClientRect(); return { x: r.left - t.left + r.width / 2 - pw / 2, y: r.top - t.top + r.height / 2 - ph / 2 + dy }; };
    // wide: above each node; small: on the line just under each node (centred on it, so the same in RTL and LTR)
    stops = [...nodes.map((el) => at(el, wide ? -46 : el.offsetHeight / 2 + ph / 2 + 8)), at(env, wide ? -26 : -20)];
  };

  let lastActive = -2;
  const drawn = new Set<number>();
  const update = (p: number) => {
    const u = p * (n + 1);
    // the sheet: rests on stop k, moves to k + 1 in the last 45% of the unit
    const k = Math.min(Math.floor(u), n), f = u - k;
    const m = k >= n ? 0 : ease(clamp01((f - 0.55) / 0.45));
    const a = stops[k] ?? stops[n], b = stops[Math.min(k + 1, n)] ?? a;
    const hop = Math.sin(Math.PI * m) * (wide ? -28 : 0);
    const into = clamp01((u - n) / 0.5);                            // sliding into the envelope
    gsap.set(paper, {
      x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m + hop + into * 30,
      rotation: (m > 0 && m < 1 ? 8 * Math.sin(Math.PI * m) : 0), scale: 1 - into * 0.25,
    });
    // the line fills up to the sheet
    const along = Math.min((k + m) / Math.max(n - 1, 1), 1);
    gsap.set(fill, wide ? { scaleX: along, scaleY: 1 } : { scaleY: along, scaleX: 1 });
    // steps reached, their check marks
    const active = Math.min(Math.floor(u + 0.02), n - 1);
    if (active !== lastActive) {
      lastActive = active;
      steps.forEach((s, i) => s.classList.toggle('is-active', i <= active));
    }
    checks.forEach((c, i) => {
      const want = u >= i + 0.05;
      if (want === drawn.has(i)) return;
      if (want) drawn.add(i); else drawn.delete(i);
      gsap.to(c, { drawSVG: want ? '100%' : '0%', duration: 0.4, ease: 'power2.out', overwrite: true });
    });
    // the envelope closes, the seal presses
    const close = clamp01((u - n - 0.45) / 0.3), press = clamp01((u - n - 0.72) / 0.18);
    gsap.set(flap, { rotationX: 180 * (1 - ease(close)) });
    gsap.set(seal, { scale: 1.8 - 0.8 * press, opacity: press });
  };

  const mm = gsap.matchMedia();
  mm.add({ wide: '(min-width: 1024px) and (min-height: 640px)', small: '(max-width: 1023px), (max-height: 639px)' }, (ctx) => {
    wide = !!ctx.conditions!.wide;
    root.classList.toggle('is-scrub', wide);
    const st = ScrollTrigger.create({
      trigger: wide ? root : track,
      start: wide ? 'top top' : 'top 62%', end: wide ? 'bottom bottom' : 'bottom 42%', scrub: 0.5,
      onRefresh: (self) => { measure(); update(self.progress); },
      onUpdate: (self) => update(self.progress),
    });
    return () => { st.kill(); root.classList.remove('is-scrub'); };
  });
};
export default scene;
