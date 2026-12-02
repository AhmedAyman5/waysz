/**
 * Home — the thread of "The City of Ways" (views/HomePage.astro, docs/home-creative-treatment.md). Lives on the page's
 * ONE stage host, which CSS keeps on screen from the hero to the call. This scene only measures: the camera's place in
 * the film (bridge.city.film, from the geometry of the `[data-shot]` sections), the screen's shape (portrait framing)
 * and the pointer (desktop: depth). It registers the act. Everything is a pure function of the scroll position.
 * css tier (no WebGL): nothing to draw — the sections show our stills of the city.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Scene } from '../index';
import { city } from '../stage/bridge';
import { addAct } from '../stage';

const clamp01 = gsap.utils.clamp(0, 1);
const POSTERS = ['aerial', 'mark', 'legal', 'travel', 'events', 'software', 'translation', 'hotels'] as const;

const scene: Scene = (host, env) => {
  const root = host.closest<HTMLElement>('.city')!;
  const sections = gsap.utils.toArray<HTMLElement>('[data-shot]', root);

  gsap.matchMedia().add({ portrait: '(max-aspect-ratio: 5/6)', wide: '(min-aspect-ratio: 5/6)' }, (ctx) => {
    city.compact = !!ctx.conditions!.portrait;
  });
  if (env.tier === 'css') return;

  // film: +1 while a section ENTERS (its top crosses the screen upward), +1 while it HOLDS (its sticky range)
  let tops: number[] = [], heights: number[] = [];
  const measure = () => {
    const y = window.scrollY;
    tops = sections.map((s) => s.getBoundingClientRect().top + y);
    heights = sections.map((s) => s.offsetHeight);
  };
  const update = () => {
    if (!tops.length) measure();
    const vh = window.innerHeight, y = window.scrollY;
    let film = 0;
    for (let k = 1; k < sections.length; k++) {
      const top = tops[k] - y;
      film += clamp01((vh - top) / vh) + clamp01(-top / Math.max(heights[k] - vh, 1));
    }
    city.film = film;
  };
  ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'bottom top',
    onUpdate: update, onRefresh: () => { measure(); update(); },
  });

  if (env.desktop) {
    window.addEventListener('pointermove', (e) => {
      city.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      city.pointer.y = 1 - (e.clientY / window.innerHeight) * 2;
    }, { passive: true });
  }

  // dev only (?city=…): a still for the css tier / no JS — see scripts/render-city-stills.mjs
  const poster = import.meta.env.DEV ? new URLSearchParams(location.search).get('city') : null;
  if (poster && (POSTERS as readonly string[]).includes(poster)) {
    root.classList.add('is-poster');
    city.poster = poster as (typeof POSTERS)[number];
  }

  void addAct(env, async () => (await import('../stage/acts/city')).createCityAct(host));
};
export default scene;
