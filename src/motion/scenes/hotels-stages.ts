/**
 * Hotels page · 5 «نبدأ معك من حيث أنت» (views/hotels/Stages.astro) — one sticky screen, scrubbed (not a pin): the resort
 * through one day. Scroll → hotel.day (0 dawn … 3 night) with a rest on each stage (the light moves only between them)
 * and hotel.stroll (the camera's walk along the shore). The stage of the moment is `.is-active` (the others faded), its
 * mark on the track `.is-on`, the small sun glides along the track (× env.dir), and on the css tier its still `.is-on`.
 * The heading rises by words once. The act `hotel` (world `resort`) is registered when the section is near.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { hotel } from '../stage/bridge';
import { follow, hotelAct, near, posterMode, posterOf } from './hotels-shared';

const clamp01 = gsap.utils.clamp(0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);
const REST = 0.5;                                            // share of each stage's scroll where the light holds

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  const host = q('.hstages__stage')[0] as HTMLElement;
  const poster = posterOf(['dawn', 'morning', 'sunset', 'night']);
  root.classList.add('is-scrub');
  hotel.side = env.dir;
  if (poster) { posterMode(root, poster); hotelAct(env, host, hotel.resort, ['resort'], true); return; }

  const items = gsap.utils.toArray<HTMLElement>('.hstage', root);
  const stops = gsap.utils.toArray<HTMLElement>('.hstages__stop', root);
  const stills = gsap.utils.toArray<HTMLElement>('.hstages__still', root);
  const line = q('.hstages__line')[0] as HTMLElement;
  const sun = q('.hstages__sun')[0] as HTMLElement;
  const n = items.length;

  near(root, () => {
    const words = SplitText.create(q('.hstages__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 60%', once: true } })
      .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.2, stagger: 0.07, ease: 'expo.out' })
      .fromTo(q('.hstages__intro, .hstages__track, .hstages__list'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: 0.1, ease: 'expo.out' }, 0.25);
  });

  let width = 0;
  const measure = () => { width = Math.max(line.offsetWidth, 1); };
  let active = -1;
  const sunX = gsap.quickSetter(sun, 'x', 'px');
  ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onRefresh: measure,
    onUpdate: (self) => {
      const u = self.progress * n;
      const k = Math.min(Math.floor(u), n - 1), f = u - k;
      const day = k < n - 1 ? k + smooth(clamp01((f - REST) / (1 - REST))) : k;
      hotel.day = day;
      hotel.stroll = self.progress;
      const at = day / (n - 1);
      line.style.setProperty('--day', String(at));
      sunX(at * width * env.dir);
      const now = Math.round(day);
      if (now === active) return;
      active = now;
      items.forEach((it, i) => it.classList.toggle('is-active', i === now));
      stops.forEach((s, i) => s.classList.toggle('is-on', i <= now));
      stills.forEach((s, i) => s.classList.toggle('is-on', i === now));
    },
  });
  follow(root, hotel.pointer);
  hotelAct(env, host, hotel.resort, ['resort']);
};
export default scene;
