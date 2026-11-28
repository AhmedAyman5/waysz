/**
 * About page — the story's closing line as a pull quote (views/about/Story.astro). The words brighten one by one
 * with the scroll (words only — never characters). Waiting words stay at 0.5 opacity: on the dark band that is
 * still above AA for large text, so nothing is ever unreadable.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';

const scene: Scene = (root) => {
  const line = root.querySelector<HTMLElement>('.closing__line');
  if (!line) return;
  // aria 'none': the words stay real text in reading order (aria-label is not allowed on a <p>)
  const split = SplitText.create(line, { type: 'words', aria: 'none' });
  gsap.fromTo(split.words, { opacity: 0.5 }, {
    opacity: 1, stagger: 0.12, ease: 'none',
    scrollTrigger: { trigger: root, start: 'top 78%', end: 'bottom 48%', scrub: 0.6 },
  });
};
export default scene;
