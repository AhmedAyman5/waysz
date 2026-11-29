/**
 * Translation page · 6 "The ring of tongues" (views/translation/Languages.astro). Kinetic type on a CSS 3D cylinder:
 * each word is placed on the circle every frame (gsap.ticker, only while the section is on screen) — translate3d
 * around the axis, a lean of at most ±26° with the curve (never turned past 90°: text is never mirrored), opacity and
 * z-order by depth. Two bands (odd / even words; three on narrow screens) so neighbours never overlap. The ring turns slowly by itself
 * (× env.dir: with the reading direction), a little faster with the scroll, tilts with the scroll and the pointer.
 * Hover / focus on a word slows the ring to a stop (its name shows by CSS).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';

const scene: Scene = (root, env) => {
  const stage = root.querySelector<HTMLElement>('.tlangs__stage')!;
  const ring = root.querySelector<HTMLElement>('.ring')!;
  const items = gsap.utils.toArray<HTMLElement>('.ring__item', root);
  const n = items.length;
  root.classList.add('is-ring');

  const title = SplitText.create(root.querySelector<HTMLElement>('h2')!, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.fromTo(title, { yPercent: 118 }, { yPercent: 0, duration: 1.1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 70%', once: true } });

  let angle = 0, speed = 0.16, scroll = 0, hot = false;
  const tilt = { x: 0, y: 0 };
  let R = 400, band = 50, bands = 2;
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    bands = w < 640 ? 3 : 2;                                         // narrow screens: three bands, so words never overlap
    const widest = Math.max(...items.map((el) => el.offsetWidth));       // at the sides a word must still fit the screen
    R = Math.min(w * (bands === 3 ? 0.38 : 0.33), 430, w / 2 - widest / 2 - 8);
    band = h * (bands === 3 ? 0.2 : 0.13);
  };
  size();
  document.fonts.ready.then(size);                                   // the words' real widths
  window.addEventListener('resize', size, { passive: true });

  const place = () => {
    const rot = angle + scroll * Math.PI * 1.2 * env.dir;
    ring.style.transform = `translateY(${(tilt.y * 6).toFixed(2)}px) rotateX(${(-8 + (scroll - 0.5) * 12 + tilt.y * 6).toFixed(2)}deg) rotateZ(${(tilt.x * -2).toFixed(2)}deg)`;
    items.forEach((el, i) => {
      const phi = rot + (i / n) * Math.PI * 2;
      const x = Math.sin(phi) * R, z = Math.cos(phi) * R;
      const y = bands === 3 ? ((i % 3) - 1) * band : (i % 2 ? 1 : -1) * band;
      const lean = Math.sin(phi) * 26;                             // never past ±26°: the word always faces the reader
      const depth = (z / R + 1) / 2;                               // 0 back … 1 front
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${lean.toFixed(1)}deg)`;
      el.style.opacity = (0.14 + 0.86 * Math.pow(depth, 1.6)).toFixed(3);
      el.style.zIndex = String(Math.round(depth * 100));
    });
  };
  const tick = (_t: number, deltaMs: number) => {
    const dt = Math.min(deltaMs / 1000, 0.1);
    speed += ((hot ? 0 : 0.16) - speed) * (1 - Math.exp(-dt * 3));
    angle += speed * dt * env.dir;
    place();
  };
  ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'bottom top',
    onUpdate: (self) => { scroll = self.progress; },
    onToggle: (self) => { if (self.isActive) gsap.ticker.add(tick); else gsap.ticker.remove(tick); },
  });

  // hover / focus pauses the ring; a focused word turns to the front
  items.forEach((el, i) => {
    const hold = () => { hot = true; };
    const free = () => { hot = false; };
    el.addEventListener('pointerenter', hold);
    el.addEventListener('pointerleave', free);
    el.addEventListener('focus', () => {
      hot = true;
      const target = -(i / n) * Math.PI * 2 - scroll * Math.PI * 1.2 * env.dir;
      const turns = Math.round((angle - target) / (Math.PI * 2));
      gsap.to({ a: angle }, { a: target + turns * Math.PI * 2, duration: 0.9, ease: 'power3.out', onUpdate() { angle = this.targets()[0].a; } });
    });
    el.addEventListener('blur', free);
  });

  // pointer tilt (a mouse only)
  if (env.desktop) {
    const tx = gsap.quickTo(tilt, 'x', { duration: 1.2, ease: 'power3.out' });
    const ty = gsap.quickTo(tilt, 'y', { duration: 1.2, ease: 'power3.out' });
    root.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect();
      tx(((e.clientX - r.left) / r.width - 0.5) * 2);
      ty(((e.clientY - r.top) / r.height - 0.5) * 2);
    }, { passive: true });
  }
  place();
};
export default scene;
