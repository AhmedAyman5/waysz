/**
 * Home §1.2 + the signature moment + the mark beside About (views/home/Films.astro) — "Six Films, One Mark".
 * Six real films stand side by side as panels of glass (phones and portrait tablets: a 3 × 2 wall). Attention moves from
 * one to the next by itself; the pointer or the keyboard takes it over: that panel opens wider, the others give way, with
 * weight (one spring per panel). With the scroll the panels part, slide together and their outline becomes the WaysZ mark,
 * which then settles into its place beside the About text (`.about__mark`) and scrolls on with it.
 * This scene owns every number (bridge.films). WebGL (act `films`) draws the glass; until it does — and always on the css
 * tier — the same numbers move the DOM panels (transform + clip-path, never layout) and the mark is a hole in the paper.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { introDone, LOGO } from '../config';
import { addAct } from '../stage';
import { films } from '../stage/bridge';

const N = 6;
const REST_MS = 4600;                         // how long the attention rests on a film
const OPEN = { rest: 0.6, chosen: 1.15 };     // how much wider the panel with the attention stands
const RATIO = 16 / 9;                         // the films are portrait 9:16

const { clamp, interpolate: lerp } = gsap.utils;
const span = (x: number, a: number, b: number) => clamp(0, 1, (x - a) / (b - a));
const soft = gsap.parseEase('sine.inOut');
const glide = gsap.parseEase('power2.inOut');

const scene: Scene = (root, env) => {
  const view = root.querySelector<HTMLElement>('.films__view')!;
  const host = root.querySelector<HTMLElement>('.films__stage')!;
  const wall = root.querySelector<HTMLElement>('.wall')!;
  const paper = root.querySelector<HTMLElement>('.films__paper')!;
  const scrim = root.querySelector<HTMLElement>('.hero__scrim')!;
  const plane = root.querySelector<HTMLElement>('.films__plane')!;
  const text = root.querySelector<HTMLElement>('.hero__text')!;
  const about = root.querySelector<HTMLElement>('.about')!;
  const anchor = root.querySelector<HTMLElement>('.about__mark')!;
  const items = gsap.utils.toArray<HTMLElement>('.panel', wall);
  const parts = items.map((el) => ({
    el,
    link: el.querySelector<HTMLAnchorElement>('a')!,
    film: el.querySelector<HTMLElement>('.panel__film')!,
    label: el.querySelector<HTMLElement>('.panel__label')!,
    line: el.querySelector<HTMLElement>('.panel__line'),
    video: el.querySelector('video')!,
  }));
  films.sources = parts.map((p, i) => ({ key: items[i].dataset.key!, video: p.video, poster: p.film.querySelector('img')! }));

  // ---------- the measures of this screen ----------
  let W = 1, H = 1, wide = true, wallH = 1, openW = 1, gap = 1.3, labelW = 1;
  let anchorDoc = { x: 0, y: 1e4, w: 1, h: 1 };   // the mark's place in About, in document px
  const column = (i: number) => { const c = wide ? i : i % 3; return env.rtl ? (wide ? N : 3) - 1 - c : c; };

  const measure = () => {
    W = view.clientWidth; H = view.clientHeight;
    const vh = window.innerHeight;
    wide = W >= 1024 || W / vh > 1.25;
    root.classList.toggle('is-wall', !wide);
    const top = root.getBoundingClientRect().top + scrollY;
    // phones: the wall ends where the words begin (it runs a little under their gradient)
    wallH = wide ? H : text.getBoundingClientRect().top + scrollY - top + 10;
    openW = wide ? (W * (1 + OPEN.chosen)) / (N + OPEN.chosen) : W * 0.46;
    labelW = Math.floor(wide ? W / (N + OPEN.chosen) - Math.min(W * 0.028, 44) : W / 3.5 - 14);
    wall.style.setProperty('--label', `${labelW}px`);
    const a = anchor.getBoundingClientRect();
    anchorDoc = { x: a.left, y: a.top + scrollY - top, w: a.width, h: a.height };
    gap = (about.getBoundingClientRect().top + scrollY - top) / vh;
    root.style.setProperty('--wall', `${wallH}px`);
  };

  // ---------- attention: one spring per panel ----------
  const at = Array.from({ length: N }, () => ({ v: 0, s: 0 }));   // value, speed
  let chosen = -1, turn = 0, since = 0, ready = false;
  const active = () => (chosen >= 0 ? chosen : turn);
  const focusOn = (i: number) => {
    if (i === active() && chosen === i) return;
    const fresh = i >= 0 && i !== active();
    chosen = i;
    if (i >= 0) { turn = i; since = 0; }
    if (fresh) sweep(i);
  };
  const sweep = (i: number) => gsap.fromTo(films.panels[i], { sweep: 0 }, { sweep: 1, duration: 1.7, ease: 'sine.inOut', overwrite: 'auto' });
  parts.forEach(({ link }, i) => {
    link.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') focusOn(i); });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) focusOn(i); });
    link.addEventListener('blur', () => focusOn(-1));
  });
  wall.addEventListener('pointerleave', () => focusOn(-1));

  // ---------- layout: the wall → six slabs → the mark in the middle → the mark beside About ----------
  const scroll = { s: scrollY / innerHeight };
  const frames = Array.from({ length: N }, () => ({ x: 0, y: 0, w: 0, h: 0, fw: 0, fh: 0 }));

  const layout = () => {
    const s = scroll.s;
    const part = glide(span(s, 0.06, 0.6));                    // the wall parts into slabs …
    const join = glide(span(s, 0.52, 0.98));                     // … which slide together …
    const go = soft(span(s, gap - 1.02, gap - 0.56));           // … become the mark, which leaves the About text its room
    films.morph = env.tier === 'css' ? join : soft(span(s, 0.86, 1.2));
    films.light = soft(span(s, 1.06, 1.3));
    films.plane = gsap.parseEase('power3.out')(span(s, 1.1, 1.42));
    films.radius = 16 * part * (1 - join * 0.5);

    // where the mark is: the middle of the screen, then its anchor's column; it rests there until the anchor reaches it
    // and from then on scrolls with the page
    const mw = Math.min(wide ? W * 0.56 : W * 0.88, H * 0.98), mh = (mw * anchorDoc.h) / anchorDoc.w;
    const m = films.mark;
    m.w = lerp(mw, anchorDoc.w, go); m.h = lerp(mh, anchorDoc.h, go);
    m.x = lerp((W - mw) / 2, anchorDoc.x, go);
    m.y = Math.min((H - m.h) / 2, anchorDoc.y - (scrollY - rootTop));

    // the wall: widths (and on phones heights) by attention
    const open = chosen >= 0 ? OPEN.chosen : OPEN.rest;
    amp += (open - amp) * 0.06;
    const cols = wide ? N : 3, rows = wide ? 1 : 2;
    const cw = Array(cols).fill(1), rh = Array(rows).fill(1);
    at.forEach((a, i) => {
      cw[column(i)] = Math.max(cw[column(i)], 1 + a.v * (wide ? amp : amp * 0.42));
      if (!wide) { const r = i < 3 ? 0 : 1; rh[r] = Math.max(rh[r], 1 + a.v * amp * 0.2); }
    });
    const cs = cw.reduce((a, b) => a + b, 0), rs = rh.reduce((a, b) => a + b, 0);
    const total = wide ? Math.min(W * 0.84, H * 1.55) : W * 0.86;
    const g = wide ? 18 : 12, sw = (total - g * (cols - 1)) / cols, sh = wide ? Math.min(H * 0.64, sw * 3.2) : sw * 1.5;

    for (let i = 0; i < N; i++) {
      const c = column(i), r = wide ? 0 : i < 3 ? 0 : 1, f = frames[i];
      // 1 · the wall
      const x1 = (W * cw.slice(0, c).reduce((a, b) => a + b, 0)) / cs, w1 = (W * cw[c]) / cs;
      const y1 = wide ? -24 : r ? (wallH * rh[0]) / rs : -24, h1 = wide ? H + 48 : (wallH * rh[r]) / rs + (r ? 0 : 24);
      const fw1 = Math.max(openW, (wide ? H : h1 * 1.06) / RATIO);
      // 2 · six slabs, slightly out of step
      const drift = Math.sin(c * 1.9 + r * 2.4 + 0.6) * H * (wide ? 0.07 : 0.018);
      const x2 = (W - total) / 2 + c * (sw + g), y2 = H * 0.5 - (rows * sh + (rows - 1) * g) / 2 + r * (sh + g) + drift;
      // 3 · side by side in the mark
      const w3 = m.w / cols, h3 = m.h / rows, x3 = m.x + c * w3, y3 = m.y + r * h3;
      f.x = lerp(lerp(x1, x2, part), x3, join); f.y = lerp(lerp(y1, y2, part), y3, join);
      f.w = lerp(lerp(w1, sw, part), w3, join); f.h = lerp(lerp(h1, sh, part), h3, join);
      f.fw = lerp(lerp(fw1, Math.max(sw * 1.05, (sh * 1.05) / RATIO), part), Math.max(w3 * 1.05, (h3 * 1.03) / RATIO), join);
      f.fh = f.fw * RATIO;
      Object.assign(films.panels[i], f);
      films.panels[i].glow = at[i].v;
    }
  };

  // ---------- the DOM version of the same frame (labels and links always; films until the canvas draws) ----------
  const base = { fw: 0, fh: 0 };                                // the size the panel elements were laid out at
  const size = () => {
    base.fw = Math.ceil(Math.max(openW, (wide ? H + 48 : wallH * 0.62) / RATIO)); base.fh = Math.ceil(base.fw * RATIO);
    gsap.set(items, { width: base.fw, height: base.fh });
  };
  let labels = -1;
  const paint = () => {
    const s = scroll.s, drawn = host.classList.contains('is-drawing');
    const show = 1 - span(s, 0.03, 0.2);
    scrim.style.opacity = String(1 - span(s, 0.8, 1.06));          // it goes with the last of the hero's words
    if (show !== labels) {
      labels = show;
      parts.forEach((p) => (p.label.style.opacity = String(show)));
      wall.classList.toggle('is-off', show === 0);
    }
    if (drawn && show === 0) return;                             // the canvas has it all
    parts.forEach((p, i) => {
      const f = films.panels[i], k = show > 0 ? 1 : f.fw / base.fw;
      const ix = (base.fw - f.w / k) / 2, iy = (base.fh - f.h / k) / 2;
      p.el.style.transform = `translate3d(${(f.x + f.w / 2 - base.fw / 2).toFixed(2)}px, ${(f.y + f.h / 2 - base.fh / 2).toFixed(2)}px, 0) scale(${k.toFixed(4)})`;
      p.el.style.clipPath = `inset(${iy.toFixed(2)}px ${ix.toFixed(2)}px round ${(films.radius / k).toFixed(1)}px)`;
      if (show > 0) {
        const pad = Math.min(W * 0.014, 22) + (wide ? 0 : 1);
        const lx = env.rtl ? base.fw - ix - pad - labelW : ix + pad;
        p.label.style.transform = `translate3d(${lx.toFixed(2)}px, ${(wide ? iy + 24 : iy + f.h - (i < 3 ? 0 : 22)).toFixed(2)}px, 0)`;
        p.line && (p.line.style.opacity = String(clamp(0, 1, f.glow * 1.6 - 0.6)));
      }
      if (!drawn) {
        const awake = lerp(f.glow, 0.8, films.morph);
        p.film.style.filter = `brightness(${(0.8 + 0.42 * awake).toFixed(3)})`;
        p.film.style.transform = `scale(${(1.001 + 0.05 * f.glow).toFixed(4)})`;
      }
      p.film.style.opacity = String(f.on);
    });
    // css tier: the paper closes in around the mark
    if (env.tier === 'css') {
      const m = films.mark, z = Math.exp((1 - span(s, 0.72, 1.16)) * Math.log(46));
      const on = s > 0.72;
      paper.style.visibility = plane.style.visibility = on ? 'visible' : 'hidden';
      if (on) {
        const w = m.w * z, h = m.h * z, [px, py] = LOGO.wingPoint;
        paper.style.setProperty('--size', `${w.toFixed(1)}px ${h.toFixed(1)}px`);
        paper.style.setProperty('--at', `${(m.x + px * (m.w - w)).toFixed(1)}px ${(m.y + py * (m.h - h)).toFixed(1)}px`);
        plane.style.width = `${m.w.toFixed(1)}px`;
        plane.style.transform = `translate3d(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px, 0)`;
        plane.style.opacity = String(films.plane);
      }
    }
  };

  // ---------- run ----------
  let rootTop = 0, amp = OPEN.rest, visible = true;
  const refresh = () => { rootTop = root.getBoundingClientRect().top + scrollY; measure(); size(); layout(); paint(); };
  root.classList.add('is-live');
  refresh();
  ScrollTrigger.addEventListener('refresh', refresh);
  document.fonts.ready.then(refresh);

  const ease = gsap.quickTo(scroll, 's', { duration: 0.55, ease: 'power3.out' });
  ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom top', onUpdate: () => ease((scrollY - rootTop) / innerHeight), onRefresh: () => { scroll.s = (scrollY - rootTop) / innerHeight; ease(scroll.s); } });

  const videos = parts.map((p) => p.video);
  let loaded = false;
  const roll = () => videos.forEach((v) => { if (visible && loaded) v.play().catch(() => {}); else v.pause(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; roll(); }).observe(view);

  gsap.ticker.add((_, delta) => {
    if (!visible) return;
    const dt = Math.min(delta, 50) / 1000;
    if (ready && chosen < 0 && scroll.s < 0.3 && (since += delta) > REST_MS) { since = 0; turn = (turn + 1) % N; sweep(turn); }
    const on = active();
    at.forEach((a, i) => {                                       // stiff enough to answer at once, heavy enough to feel like glass
      const to = ready && i === on ? 1 : 0;
      a.s += ((to - a.v) * 46 - a.s * 11.5) * dt;
      a.v += a.s * dt;
    });
    layout();
    paint();
  });

  // pointer: the light on the glass and a little depth
  if (env.desktop) {
    const px = gsap.quickTo(films.pointer, 'x', { duration: 1.2, ease: 'power3.out' });
    const py = gsap.quickTo(films.pointer, 'y', { duration: 1.2, ease: 'power3.out' });
    root.addEventListener('pointermove', (e) => { px((e.clientX / innerWidth) * 2 - 1); py((e.clientY / innerHeight) * 2 - 1); }, { passive: true });
  }

  // ---------- the opening: the films light up one after another as the six slats of the intro lift ----------
  const title = root.querySelector<HTMLElement>('.hero__title')!;
  introDone().then(() => {
    ready = true; since = 0; sweep(0);
    films.panels.forEach((p, i) => gsap.to(p, { on: 1, duration: 1.1, delay: 0.05 + i * 0.09, ease: 'power2.out' }));
    const words = SplitText.create(title, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.set(title, { visibility: 'visible' });
    gsap.from(words, { yPercent: 118, duration: 1.15, stagger: 0.07, delay: 0.15, ease: 'expo.out' });
  });

  // ---------- the films: after the page has loaded (posters first; the words stay the largest paint) ----------
  const small = matchMedia('(max-width: 1023px)').matches;
  const load = () => {
    loaded = true;
    videos.forEach((v) => {
      const name = small ? v.dataset.mobile : v.dataset.film;
      v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
      v.src = `/media/video/${name}.${v.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4'}`;
    });
    roll();
  };
  const later = () => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1200 }) : setTimeout(load, 400));
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later, { once: true });

  addAct(env, async () => (await import('../stage/acts/films')).createFilms(host, about));
};
export default scene;
