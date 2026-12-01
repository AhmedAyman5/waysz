/**
 * Hotels page · 11 the call (views/hotels/Call.astro) — the climax. One sticky screen (not a pin):
 *   key      the section's scroll → hotel.key 0…1: the golden key travels from the dark and turns its bow to the visitor
 *   words    once the screen arrives: the title rises by words, the text and the buttons settle (time-based, so they are
 *            readable within a moment of arriving, also when the visitor jumps here from a link)
 *   bell     hover (mouse) or click / tap on the bell, or a keyboard focus on the main button → it rings: the plunger dips,
 *            the dome shivers, warm waves leave it (CSS, every tier) and — on the full tier — hotel.bell/bellAt send a
 *            shockwave of light through the 3D scene from the bell's place on the screen
 * The act `hotel` (world `key`) is registered when the section is near. css tier: the still, the same bell.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { hotel } from '../stage/bridge';
import { follow, hotelAct, near, posterMode, posterOf } from './hotels-shared';

const clamp01 = gsap.utils.clamp(0, 1);

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  const host = q('.hcall__stage')[0] as HTMLElement;
  const poster = posterOf(['key']);
  root.classList.add('is-scrub');
  hotel.side = env.dir;
  if (poster) { posterMode(root, poster); hotelAct(env, host, hotel.call, ['key'], true); return; }

  ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'bottom bottom',
    onUpdate: (self) => { hotel.key = clamp01((self.progress - 0.18) / 0.7); },
  });

  near(root, () => {
    const words = SplitText.create(q('.hcall__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 45%', once: true }, defaults: { ease: 'expo.out' } })
      .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.3, stagger: 0.07 })
      .fromTo(q('.hcall__text, .hcall__actions'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.12 }, 0.35);
  });

  // ---------- the reception bell ----------
  const bell = q('.hbell')[0] as HTMLElement;
  const plunger = q('.hbell__plunger')[0], dome = q('.hbell__dome')[0];
  let lastRing = -10;
  const ring = () => {
    const now = gsap.ticker.time;
    if (now - lastRing < 0.7) return;
    lastRing = now;
    bell.classList.remove('is-ringing');
    void bell.offsetWidth;                                   // restart the CSS waves
    bell.classList.add('is-ringing');
    gsap.timeline()
      .to(plunger, { y: 3, duration: 0.07, ease: 'power2.in' })
      .to(plunger, { y: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' })
      .fromTo(dome, { rotation: -5 }, { rotation: 0, duration: 1.2, ease: 'elastic.out(1.2, 0.2)', transformOrigin: '50% 100%' }, 0.05);
    const r = bell.getBoundingClientRect(), h = host.getBoundingClientRect();
    hotel.bellAt.x = (r.left + r.width / 2 - h.left) / Math.max(h.width, 1);
    hotel.bellAt.y = 1 - (r.top + r.height * 0.55 - h.top) / Math.max(h.height, 1);
    hotel.bell = now;
  };
  bell.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') ring(); });
  bell.addEventListener('click', ring);
  q('.hcall__cta')[0].addEventListener('focus', (e) => { if ((e.target as HTMLElement).matches(':focus-visible')) ring(); });

  follow(root, hotel.pointer);
  hotelAct(env, host, hotel.call, ['key']);
};
export default scene;
