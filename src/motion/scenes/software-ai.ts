/**
 * Software page — «حلول الذكاء الاصطناعي», "The Awakening" (views/software/Ai.astro). One sticky screen, not a pin.
 *   arrive   the section entering the screen → robot.wake (the act powers the robot on past half-way, time-based)
 *   step     the intro, then the five services take turns (software-sections.ts); robot.step tells the act which
 *            hologram to project
 *   chat     service 1: the bubbles type themselves, word by word (never letters: Arabic keeps its joins), each answer
 *            after three dots; leaving the service clears them, coming back types them again
 *   pointer  desktop: the mouse over the section → robot.pointer (the head and the eyes follow it)
 * The act `robot` is registered when the section is near (its chunk loads then). css tier: the still in the same box,
 * the same scroll and the same chat. Every word stays DOM.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { robot } from '../stage/bridge';
import { addAct } from '../stage';
import { follow, measure, panels, posterOf, track } from './software-sections';

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  const host = q('.ai__stage')[0] as HTMLElement;
  const figure = q('.ai__figure')[0] as HTMLElement;
  const holo = q('.ai__holo')[0] as HTMLElement;
  const chat = q('.ai__chat')[0] as HTMLElement;
  root.classList.add('is-scrub');
  robot.side = env.dir;

  const place = () => { measure(figure, host, robot.box); measure(holo, host, robot.holo); };
  ScrollTrigger.addEventListener('refresh', place);
  new ResizeObserver(place).observe(figure);
  place();

  if (posterOf('robot')) {                                  // dev: the still (scripts/render-software-stills.mjs)
    robot.poster = true;
    root.classList.add('is-poster-host');
    document.documentElement.classList.add('is-sw-poster');
    place();
    void addAct(env, async () => (await import('../stage/acts/robot')).createRobotAct(host));
    return;
  }

  // ---------- the chat (service 1) ----------
  const bubbles = q('.ai__bubble') as HTMLElement[];
  let typing: gsap.core.Timeline | null = null;
  const type = () => {
    typing?.kill();
    typing = gsap.timeline({ delay: 0.35 });
    typing.to(chat, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0);
    let at = 0.2;
    bubbles.forEach((b) => {
      const words = b.querySelectorAll('.ai__w'), dots = b.querySelector<HTMLElement>('.ai__dots');
      const wordsBox = b.querySelector<HTMLElement>('.ai__words')!;
      typing!.fromTo(b, { opacity: 0, y: 14, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'expo.out' }, at);
      if (dots) {                                         // the assistant "thinks" for a moment
        typing!.set(wordsBox, { display: 'none' }, at).set(dots, { display: 'flex' }, at)
          .fromTo(dots.children, { opacity: 0.25, y: 0 }, { opacity: 1, y: -3, duration: 0.3, stagger: 0.12, repeat: 1, yoyo: true, ease: 'sine.inOut' }, at + 0.1)
          .set(dots, { display: 'none' }, at + 0.85).set(wordsBox, { display: 'inline' }, at + 0.85);
        at += 0.85;
      }
      typing!.fromTo(words, { opacity: 0 }, { opacity: 1, duration: 0.12, stagger: 0.085, ease: 'none' }, at);
      at += words.length * 0.085 + 0.45;
    });
  };
  const clear = () => {
    typing?.kill(); typing = null;
    gsap.to(chat, { opacity: 0, duration: 0.3, overwrite: true, onComplete: () => {
      gsap.set(bubbles, { opacity: 0 }); gsap.set(q('.ai__w'), { opacity: 0 });
    } });
  };

  // ---------- scroll ----------
  const show = panels(q('.ai__panel') as HTMLElement[], q('.ai__ticks span') as HTMLElement[]);
  let chatOn = false;
  track(root, ({ arrive, step }) => {
    robot.wake = arrive;
    robot.step = step;
    show(step);
    const want = Math.abs(step - 1) < 0.5;
    if (want !== chatOn) { chatOn = want; if (want) type(); else clear(); }
  });

  // the title rises by words once, as the section arrives (words only: Arabic)
  ScrollTrigger.create({
    trigger: root, start: 'top 75%', once: true,
    onEnter: () => {
      const words = SplitText.create(q('.ai__title')[0], { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
      gsap.fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.3, stagger: 0.08, ease: 'expo.out' });
    },
  });

  if (env.desktop) follow(root, host, robot.pointer);
  ScrollTrigger.create({
    trigger: root, start: 'top 250%', once: true,
    onEnter: () => void addAct(env, async () => (await import('../stage/acts/robot')).createRobotAct(host)),
  });
};
export default scene;
