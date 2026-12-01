/**
 * Hotels page — the thread of chapters 6–7 (views/HotelsPage.astro `.hsuite`): ONE sticky stage host behind «how we work»
 * and «what you gain», like hotels-thread for chapters 1–3. It measures the two `[data-shot]` sections and writes the reel
 * bridge.hotel.suite.cut — a pure function of the scroll position (everything reverses):
 *   how          world `corridor` (hotels-how.ts walks it)
 *   before gains a PIVOT PANE (the revolving door's lighter form) from the corridor to the ballroom
 *   gains        world `chandelier` (hotels-gains.ts lights it)
 * css tier (no WebGL): nothing to draw — each section shows its still.
 * Dev: ?hotel=corridor|chandelier → one still state for scripts/render-hotel-stills.mjs.
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { gsap } from 'gsap';
import type { Scene } from '../index';
import { hotel } from '../stage/bridge';
import { hotelAct, posterMode, posterOf } from './hotels-shared';

const clamp01 = gsap.utils.clamp(0, 1);
const PANE = { lead: 0.9, span: 0.8 };                       // the pane starts this many screens before «gains» arrives, and lasts…

const scene: Scene = (host, env) => {
  const suite = host.closest<HTMLElement>('.hsuite')!;
  const sections = gsap.utils.toArray<HTMLElement>('[data-shot]', suite);
  const cut = hotel.suite.cut;
  hotel.side = env.dir;
  const poster = posterOf(['corridor', 'chandelier']);
  if (poster) {
    posterMode(suite, poster);
    Object.assign(cut, { a: poster, b: poster, t: 0 });
    hotelAct(env, host, hotel.suite, ['corridor', 'chandelier'], true);
    return;
  }
  if (env.tier === 'css') return;

  let tops: number[] = [];
  const measure = () => { const y = window.scrollY; tops = sections.map((s) => s.getBoundingClientRect().top + y); };
  const update = () => {
    if (!tops.length) measure();
    const vh = window.innerHeight, y = window.scrollY;
    const pane = clamp01((y - (tops[1] - PANE.lead * vh)) / (PANE.span * vh));
    const turn = pane * pane * (3 - 2 * pane);
    if (pane <= 0) Object.assign(cut, { a: 'corridor', b: 'corridor', t: 0, wings: 2 });
    else if (pane < 1) Object.assign(cut, { a: 'corridor', b: 'chandelier', t: turn, wings: 2 });
    else Object.assign(cut, { a: 'chandelier', b: 'chandelier', t: 0, wings: 2 });
  };
  // (no read at load: the first refresh measures — a layout read now would lay out the whole page again)
  ScrollTrigger.create({ trigger: suite, start: 'top bottom', end: 'bottom top', onUpdate: update, onRefresh: () => { measure(); update(); } });
  hotelAct(env, host, hotel.suite, ['corridor', 'chandelier']);
};
export default scene;
