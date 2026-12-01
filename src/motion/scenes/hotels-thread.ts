/**
 * Hotels page — the thread of chapters 1–3 (views/HotelsPage.astro). Lives on the page's sticky stage host
 * (`.hstory__stage`), which CSS keeps on screen while the hero, the lobby and the properties scroll over it.
 * It only measures, and writes the reel of the act `hotel` (bridge.hotel.story.cut) — all of it a pure function of the
 * scroll position, so everything reverses:
 *   hero                     world `model` (stage 'hero')
 *   the hero lets go         a REVOLVING DOOR (4 panes) from the model into the lobby — it turns over the last part of the
 *                            hero's sticky screen and the empty top of the lobby section; the turn has a "push" (slow to
 *                            start, it glides, it settles) and the camera dollies toward the entrance with it (hotel.dolly)
 *   lobby                    world `lobby` · hotel.walk = how far we are through the section (the camera walks in)
 *   before the properties    a PIVOT PANE (the door's lighter form) from the lobby to the model, now staged 'properties'
 *   properties               world `model` (stage 'properties')
 * css tier (no WebGL): nothing to draw — the sections show their stills.
 * Dev: ?hotel=model|lobby|hotel|apartments|resorts → one still state for scripts/render-hotel-stills.mjs.
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { gsap } from 'gsap';
import type { Scene } from '../index';
import { hotel, type HotelWorldKey } from '../stage/bridge';
import { addAct } from '../stage';

const clamp01 = gsap.utils.clamp(0, 1);
const DOOR = { lead: 0.62, span: 1.05 };                     // the door starts this many screens before the hero lets go, and lasts…
const PANE = { lead: 0.95, span: 0.85 };                     // the pane starts this many screens before the properties arrive

const scene: Scene = (host, env) => {
  const root = host.closest<HTMLElement>('.hpage')!;
  const sections = gsap.utils.toArray<HTMLElement>('[data-shot]', host.closest('.hstory')!);
  const cut = hotel.story.cut;
  hotel.side = env.dir;
  gsap.matchMedia().add({ wide: '(min-width: 1024px) and (orientation: landscape)', small: '(max-width: 1023px), (orientation: portrait)' }, (ctx) => {
    hotel.compact = !ctx.conditions!.wide;
  });
  if (env.tier === 'css') return;

  // ---------- dev: the stills of the css tier ----------
  if (import.meta.env.DEV) {
    const poster = new URLSearchParams(location.search).get('hotel');
    if (poster && ['model', 'lobby', 'hotel', 'apartments', 'resorts'].includes(poster)) {
      hotel.poster = poster as typeof hotel.poster;
      root.classList.add('is-poster');
      Object.assign(cut, { a: poster === 'lobby' ? 'lobby' : 'model', b: 'model', t: 0 });
      hotel.stage = poster === 'model' || poster === 'lobby' ? 'hero' : 'properties';
      void addAct(env, async () => (await import('../stage/acts/hotel')).createHotelAct(host, hotel.story, ['model', 'lobby']));
      return;
    }
  }

  let tops: number[] = [], heights: number[] = [];
  const measure = () => {
    const y = window.scrollY;
    tops = sections.map((s) => s.getBoundingClientRect().top + y);
    heights = sections.map((s) => Math.max(s.offsetHeight, 1));
  };
  const show = (a: HotelWorldKey, b: HotelWorldKey, t: number, wings: 2 | 4) => {
    cut.a = a; cut.b = b; cut.t = t; cut.wings = wings;
  };
  const update = () => {
    if (!tops.length) measure();
    const vh = window.innerHeight, y = window.scrollY;
    const heroEnd = tops[0] + heights[0] - vh;               // where the hero's sticky screen lets go
    const door = clamp01((y - (heroEnd - DOOR.lead * vh)) / (DOOR.span * vh));
    const pane = clamp01((y - (tops[2] - PANE.lead * vh)) / (PANE.span * vh));
    hotel.walk = clamp01((y - (tops[1] - 0.4 * vh)) / (heights[1] - 0.2 * vh));
    hotel.dolly = door;
    const push = door * door * (3 - 2 * door);              // a heavy glass door: it resists, glides, settles
    if (pane > 0) {
      hotel.stage = 'properties';
      if (pane < 1) show('lobby', 'model', pane, 2);
      else show('model', 'model', 0, 4);
    } else {
      hotel.stage = 'hero';
      if (door <= 0) show('model', 'model', 0, 4);
      else if (door < 1) show('model', 'lobby', push, 4);
      else show('lobby', 'lobby', 0, 4);
    }
  };
  ScrollTrigger.create({
    trigger: host.closest('.hstory')!, start: 'top bottom', end: 'bottom top',
    onUpdate: update, onRefresh: () => { measure(); update(); },   // (the first refresh measures: no layout read at load)
  });
  void addAct(env, async () => (await import('../stage/acts/hotel')).createHotelAct(host, hotel.story, ['model', 'lobby']));
};
export default scene;
