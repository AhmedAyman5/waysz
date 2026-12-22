/**
 * Home §1.3 — the six service cards (views/home/Areas.astro). The title rises by words, the cards arrive in reading order.
 * A card's film loads the first time it is wanted and plays while the card is hovered or focused (mouse), or while it is
 * the centred card (touch screens). On phones the row is swiped: the dots follow.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { whenNear } from '../near';

const scene: Scene = (root) => whenNear(root, () => {
  const row = root.querySelector<HTMLElement>('.cards')!;
  const cards = gsap.utils.toArray<HTMLElement>('.card', root);
  const dots = gsap.utils.toArray<HTMLElement>('.areas__dots i', root);

  const words = SplitText.create(root.querySelector('.areas__title')!, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
  gsap.from(words, { yPercent: 118, duration: 1.1, stagger: 0.08, scrollTrigger: { trigger: root, start: 'top 72%', once: true } });
  gsap.fromTo(cards, { y: 70, opacity: 0 }, {
    y: 0, opacity: 1, duration: 1.2, stagger: 0.09, clearProps: 'transform',
    scrollTrigger: { trigger: row, start: 'top 82%', once: true },
  });

  const small = matchMedia('(max-width: 1023px)').matches;
  const films = cards.map((c) => c.querySelector('video')!);
  const play = (i: number, on: boolean) => {
    const v = films[i];
    if (!on) { v.pause(); v.classList.remove('is-playing'); return; }
    if (!v.src) v.src = `/media/video/${small ? v.dataset.mobile : v.dataset.film}.${v.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4'}`;
    v.play().then(() => v.classList.add('is-playing'), () => { /* left before it could start, or autoplay is blocked: the photo stays */ });
  };

  // leaving through a card: the camera moves into its photo, and the page it opens fades in there (the note is read in
  // BaseLayout, the move is in base.css: transform and opacity only, so it stays smooth while the next page starts)
  cards.forEach((c) => c.addEventListener('click', (e) => {
    const link = (e.target as Element).closest('a');
    if (!link || link.origin !== location.origin) return;
    const r = c.getBoundingClientRect(), k = Math.max(innerWidth / r.width, innerHeight / r.height);
    const at = [innerWidth / 2 - k * (r.left + r.width / 2), innerHeight / 2 - k * (r.top + r.height / 2), k];
    try { sessionStorage.setItem('waysz-grow', [link.pathname, ...at.map((n) => n.toFixed(2))].join(' ')); } catch { /* private mode: the site's usual transition */ }
    c.classList.add('is-leaving');   // only the photo grows, not the words
  }));
  window.addEventListener('pageshow', () => cards.forEach((c) => c.classList.remove('is-leaving')));

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    cards.forEach((c, i) => {
      c.addEventListener('pointerenter', () => play(i, true));
      c.addEventListener('pointerleave', () => play(i, false));
      c.addEventListener('focusin', () => play(i, true));
      c.addEventListener('focusout', () => play(i, false));
    });
    return;
  }
  // touch: the card nearest the middle of the screen plays
  let centre = -1, queued = false;
  const pick = () => {
    queued = false;
    let best = -1, near = Infinity;
    cards.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      if (r.bottom < innerHeight * 0.25 || r.top > innerHeight * 0.75) return;
      const d = Math.hypot(r.left + r.width / 2 - innerWidth / 2, r.top + r.height / 2 - innerHeight / 2);
      if (d < near) { near = d; best = i; }
    });
    if (best === centre) return;
    if (centre >= 0) play(centre, false);
    if (best >= 0) play(best, true);
    centre = best;
    cards.forEach((c, i) => c.classList.toggle('is-centre', i === best));
    dots.forEach((d, i) => d.classList.toggle('is-on', i === Math.max(best, 0)));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(pick); } };
  row.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('scroll', ask, { passive: true });
  dots[0]?.classList.add('is-on');
  pick();
});
export default scene;
