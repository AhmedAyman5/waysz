/**
 * Translation page · 4 "Voice to voice" (views/translation/Voice.astro).
 * A conductor on gsap.ticker (only while the section is on screen) plays the rhythm of the current channel:
 * who speaks (each waveform's loudness), which caption words are lit (whole words — Arabic is never split) and which
 * way the bridge carries the voice. Channels: 0 simultaneous (both at once) · 1 consecutive (speak, pause, answer) ·
 * 2 before official bodies (turn by turn, both ways) · 3 remote (a signal: dashed bridge, a little latency).
 * Wide + tall: CSS sticky screen; the scroll turns the dial knob with a rest on each channel, the kinds take turns
 * (opacity, `.is-active`); a dial button scrolls to its channel. Small: the kind in the middle of the screen sets it.
 * The dial turns with the reading direction (× env.dir), like its buttons (set in the markup).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { lenis } from '../smooth-scroll';

type Beat = { a: number; b: number; ar: number; en: number; ab: number; ba: number };
const on = (t: number, s: number, e: number) => (t > s && t < e ? 1 : 0);
const count = (t: number, s: number, step: number, n: number) => Math.max(0, Math.min(n, Math.floor((t - s) / step) + 1));
const AR = 5, EN = 7;
const SCORE: { period: number; at: (t: number) => Beat }[] = [
  { period: 6.4, at: (t) => ({ a: on(t, 0.2, 4.6), b: on(t, 0.45, 4.85), ar: t < 5.6 ? count(t, 0.3, 0.8, AR) : 0, en: t < 5.6 ? count(t, 0.55, 0.6, EN) : 0, ab: on(t, 0.3, 4.9), ba: 0 }) },
  { period: 8.6, at: (t) => ({ a: on(t, 0.2, 3.4), b: on(t, 4.0, 7.4), ar: t < 8 ? count(t, 0.3, 0.62, AR) : 0, en: t < 8 ? count(t, 4.1, 0.46, EN) : 0, ab: on(t, 4.0, 7.4), ba: 0 }) },
  { period: 9, at: (t) => ({
    a: on(t, 0.2, 2.6) || on(t, 6.0, 8.2), b: on(t, 3.0, 5.6),
    ar: t < 5.8 ? count(t, 0.3, 0.45, AR) : t < 8.6 ? count(t, 6.1, 0.4, AR) : 0, en: t > 2.9 && t < 5.8 ? count(t, 3.1, 0.36, EN) : 0,
    ab: on(t, 3.0, 5.6), ba: on(t, 6.0, 8.2) }) },
  { period: 6.8, at: (t) => ({ a: on(t, 0.2, 4.6), b: on(t, 0.9, 5.3), ar: t < 6 ? count(t, 0.3, 0.8, AR) : 0, en: t < 6 ? count(t, 1.0, 0.6, EN) : 0, ab: on(t, 0.6, 5.3), ba: 0 }) },
];
const MODES = ['simultaneous', 'consecutive', 'official', 'remote'];
const POINTS = 64;

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  const kinds = gsap.utils.toArray<HTMLElement>('.kind', root);
  const buttons = gsap.utils.toArray<HTMLButtonElement>('.dial__ch', root);
  const knob = root.querySelector<SVGGElement>('.dial__knob')!;
  const voices = ['a', 'b'].map((k) => {
    const el = q(`.voice--${k}`)[0] as HTMLElement;
    return { paths: [...el.querySelectorAll<SVGPathElement>('.voice__wave path')], words: [...el.querySelectorAll<HTMLElement>('.voice__cap span')], amp: 0, lit: -1, phase: k === 'a' ? 0 : 2.1 };
  });
  const flows = [root.querySelector<SVGPathElement>('.bridge__flow--ab')!, root.querySelector<SVGPathElement>('.bridge__flow--ba')!];
  const flowState = [{ o: 0, off: 0 }, { o: 0, off: 0 }];

  const title = SplitText.create(q('.tvoice__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.fromTo(title, { yPercent: 118 }, { yPercent: 0, duration: 1.1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 70%', once: true } });

  // ---------- the channel ----------
  let mode = -1, since = 0, clock = 0;
  const setMode = (m: number) => {
    if (m === mode) return;
    mode = m;
    since = clock;
    root.dataset.mode = MODES[m];
    kinds.forEach((k, i) => k.classList.toggle('is-active', i === m));
    buttons.forEach((b, i) => { b.classList.toggle('is-active', i === m); b.setAttribute('aria-pressed', String(i === m)); });
  };

  // ---------- the conductor (only while on screen) ----------
  const wave = (v: typeof voices[number], t: number) => {
    let d = '';
    for (let i = 0; i <= POINTS; i++) {
      const x = (i / POINTS) * 320;
      const env_ = Math.pow(Math.sin((Math.PI * i) / POINTS), 1.4);
      const y = 45 + v.amp * env_ * 34 * (Math.sin(x * 0.09 + t * 9 + v.phase) * 0.55 + Math.sin(x * 0.23 - t * 13) * 0.3 + Math.sin(x * 0.045 + t * 4.2) * 0.35);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    v.paths.forEach((p) => p.setAttribute('d', d));
  };
  const tick = (time: number, deltaMs: number) => {
    const dt = Math.min(deltaMs / 1000, 0.1);
    clock = time;
    if (mode < 0) return;
    const score = SCORE[mode];
    const beat = score.at((time - since) % score.period);
    [beat.a, beat.b].forEach((target, i) => {
      const v = voices[i];
      const syllable = target ? 0.5 + 0.5 * Math.abs(Math.sin(time * 6.3 + v.phase * 3)) : 0;
      v.amp += (target * syllable + 0.04 - v.amp) * (1 - Math.exp(-dt * 10));
      wave(v, time);
      const lit = i === 0 ? beat.ar : beat.en;
      if (lit !== v.lit) { v.lit = lit; v.words.forEach((w, j) => w.classList.toggle('is-on', j < lit)); }
    });
    [beat.ab, beat.ba].forEach((target, i) => {
      const f = flowState[i];
      f.o += (target * 0.95 - f.o) * (1 - Math.exp(-dt * 6));
      f.off -= dt * (mode === 3 ? 40 : 70);
      flows[i].style.opacity = f.o.toFixed(3);
      flows[i].style.strokeDashoffset = f.off.toFixed(1);
    });
  };
  ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => { if (self.isActive) gsap.ticker.add(tick); else gsap.ticker.remove(tick); },
  });

  // ---------- scroll → channel ----------
  const angle = (r: number) => (-135 + r * 90) * env.dir;
  const mm = gsap.matchMedia();
  mm.add({ wide: '(min-width: 1024px) and (min-height: 640px)', small: '(max-width: 1023px), (max-height: 639px)' }, (ctx) => {
    const { wide } = ctx.conditions!;
    if (wide) {
      root.classList.add('is-scrub');
      const n = kinds.length;
      let shown = -1;
      const st = ScrollTrigger.create({
        trigger: root, start: 'top top', end: 'bottom bottom', scrub: true,
        onUpdate: (self) => {
          const u = Math.min(self.progress * n, n - 0.001);
          const ch = Math.floor(u), f = u - ch;
          const turn = ch + gsap.parseEase('power2.inOut')(Math.max(0, (f - 0.82) / 0.18));
          gsap.set(knob, { rotation: angle(Math.min(turn, n - 1)), svgOrigin: '80 80' });
          const m = Math.min(Math.round(turn), n - 1);
          setMode(m);
          if (m !== shown) {
            shown = m;
            kinds.forEach((k, i) => gsap.to(k, { opacity: i === m ? 1 : 0, y: i === m ? 0 : -14, duration: 0.45, ease: 'power2.out', overwrite: true }));
          }
        },
      });
      const go = (i: number) => {
        const y = st.start + ((i + 0.4) / n) * (st.end - st.start);
        if (lenis) lenis.scrollTo(y, { duration: 0.9 }); else window.scrollTo(0, y);
      };
      const handlers = buttons.map((b, i) => { const h = () => go(i); b.addEventListener('click', h); return h; });
      setMode(0);
      return () => {
        root.classList.remove('is-scrub');
        buttons.forEach((b, i) => b.removeEventListener('click', handlers[i]));
        gsap.set(kinds, { clearProps: 'opacity,transform' });
      };
    }
    kinds.forEach((k, i) => ScrollTrigger.create({
      trigger: k, start: 'top 62%', end: 'bottom 62%',
      onToggle: (self) => { if (self.isActive) setMode(i); },
    }));
    setMode(0);
  });
};
export default scene;
