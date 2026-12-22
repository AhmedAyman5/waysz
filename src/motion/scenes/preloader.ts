/**
 * S1 · the intro (preloader) — first visit per session only, ≈ 2.3 s. "Six Films, One Mark" (docs/home-creative-treatment.md):
 * on the night colour, six lines of light arrive from six directions — one per main service, in its colour — and each
 * traces a part of the WaysZ mark (each wing in two strokes, the road, the plane). The mark fills in, the lines fade
 * into it; then the night lifts in six slats, in reading order, each off one of the six films of the hero, which lights
 * up in the same beat (scenes/films.ts). The SAME <Logo /> (class names untouched, LOGO in config.ts untouched): the
 * lines are clones of its own paths, so the final logo brings its own intro.
 */
import { gsap } from 'gsap';
import type { Scene } from '../index';
import { lenis } from '../smooth-scroll';

/** each line: which part of the mark it traces (a path class + a DrawSVG range) and its colour (a main service) */
const LINES = [
  ['mark-wing-left', ['0% 0%', '0% 50%'], '--color-area-legal'],
  ['mark-wing-left', ['100% 100%', '50% 100%'], '--color-area-travel'],
  ['mark-road', ['0% 0%', '0% 100%'], '--color-area-events'],
  ['mark-wing-right', ['0% 0%', '0% 50%'], '--color-area-software'],
  ['mark-wing-right', ['100% 100%', '50% 100%'], '--color-area-translation'],
  ['mark-plane', ['0% 0%', '0% 100%'], '--color-area-hotels'],
] as const;

const scene: Scene = (root) => {
  const html = document.documentElement;
  const finish = () => window.dispatchEvent(new Event('waysz:intro-done'));
  if (html.classList.contains('intro-seen')) { root.remove(); finish(); return; }
  try { sessionStorage.setItem('waysz-intro', '1'); } catch { /* private mode */ }
  lenis?.stop();

  const q = gsap.utils.selector(root);
  const parts = q('.mark-wing-left, .mark-wing-right, .mark-plane');
  gsap.set(parts, { fillOpacity: 0 });

  // six directions around the mark (SVG units of its viewBox: ≈ 750 wide), from below-left round to the top
  const far = 900;
  const lines = LINES.map(([cls, range, color], i) => {
    const src = root.querySelector<SVGPathElement>(`.${cls}`)!;
    const line = src.cloneNode() as SVGPathElement;
    line.removeAttribute('style');
    line.setAttribute('class', 'preloader__line');
    line.style.setProperty('--line', `var(${color})`);
    src.after(line);
    const an = Math.PI * (0.75 + i / 3);
    gsap.set(line, { x: Math.cos(an) * far, y: Math.sin(an) * far * 0.7, drawSVG: range[0] });
    return { line, range };
  });

  const tl = gsap.timeline({ onComplete: () => { root.remove(); lenis?.start(); } });
  lines.forEach(({ line, range }, i) => {
    const at = 0.05 + i * 0.07;
    tl.to(line, { x: 0, y: 0, duration: 0.9, ease: 'expo.out' }, at)
      .to(line, { drawSVG: range[1], duration: 0.85, ease: 'power2.inOut' }, at + 0.12);
  });
  tl.to(parts, { fillOpacity: 1, duration: 0.5, ease: 'power1.inOut', stagger: 0.05 }, 1.25)
    .to(lines.map((l) => l.line), { opacity: 0, duration: 0.45, ease: 'power1.in' }, 1.5)
    .to(q('.preloader__mark'), { scale: 1.08, opacity: 0, duration: 0.5, ease: 'power2.in' }, 1.6)
    .add(finish, 1.75)                                                             // the films light up under the slats
    .to(q('.preloader__slats i'), { yPercent: -101, duration: 0.85, ease: 'expo.inOut', stagger: 0.055 }, 1.65);
};
export default scene;
