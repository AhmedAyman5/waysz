/**
 * Home — "One request, more than one service" (views/home/Request.astro). One sticky screen (CSS), four requests.
 * Scrolling or a click chooses one: its photo opens over the last one from the inline end, and a line of light leaves the
 * request's name and runs through its services, lighting each stop as it passes. The line is measured from the real boxes,
 * so it always starts at the words and always meets the stops, in both directions and at every size.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Scene } from '../index';
import { lenis } from '../smooth-scroll';
import { whenNear } from '../near';

const scene: Scene = (root, env) => {
  root.classList.add('is-scrub');                        // the height is set at once (no layout shift later)
  whenNear(root, () => {
    const view = root.querySelector<HTMLElement>('.ask__view')!;
    const photos = gsap.utils.toArray<HTMLElement>('.ask__photo', root);
    const requests = gsap.utils.toArray<HTMLElement>('.request', root);
    const paths = root.querySelectorAll<SVGPathElement>('.ask__line path');
    const spark = root.querySelector<HTMLElement>('.ask__spark')!;
    const compact = () => matchMedia('(max-width: 1023px)').matches;
    let now = -1, line: gsap.core.Timeline | null = null;

    const words = SplitText.create(root.querySelector('.ask__title')!, { type: 'words', mask: 'words', wordsClass: 'w', aria: 'auto' }).words;
    gsap.from(words, { yPercent: 118, duration: 1.1, stagger: 0.07, scrollTrigger: { trigger: root, start: 'top 55%', once: true } });

    /** the path of light: from the request's name through the centre of every stop (a smooth curve) */
    const trace = (i: number) => {
      const o = view.getBoundingClientRect();
      const name = requests[i].querySelector('.request__name span')!.getBoundingClientRect();
      const small = compact();
      const pts = [{
        x: (small ? (env.rtl ? name.right - 11 : name.left + 11) : env.rtl ? name.left - 16 : name.right + 16) - o.left,
        y: (small ? name.bottom + 10 : name.top + name.height / 2) - o.top,
      }];
      requests[i].querySelectorAll('.stop__dot').forEach((d) => { const r = d.getBoundingClientRect(); pts.push({ x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top }); });
      let d = `M${pts[0].x} ${pts[0].y}`;
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1], b = pts[k];
        const before = pts[k - 2] ?? { x: a.x - (small ? 0 : (b.x - a.x) * 0.9), y: a.y - (small ? b.y - a.y : 0) }, after = pts[k + 1] ?? b;
        d += ` C${a.x + (b.x - before.x) / 6} ${a.y + (b.y - before.y) / 6} ${b.x - (after.x - a.x) / 6} ${b.y - (after.y - a.y) / 6} ${b.x} ${b.y}`;
      }
      paths.forEach((p) => p.setAttribute('d', d));
    };

    const choose = (i: number) => {
      if (i === now) return;
      const from = now, down = i > from;
      now = i;
      requests.forEach((r, k) => {
        r.classList.toggle('is-active', k === i);
        r.querySelector('button')!.setAttribute('aria-pressed', String(k === i));
      });
      // the photo: the new one opens over the last one
      photos.forEach((p, k) => gsap.set(p, { zIndex: k === i ? 2 : k === from ? 1 : 0, autoAlpha: k === i || k === from ? 1 : 0 }));
      const side = (down ? 1 : -1) * env.dir;            // forward: the next photo comes in from the inline end
      if (from >= 0) {
        gsap.fromTo(photos[i], { clipPath: side > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: 'expo.inOut', overwrite: true });
        gsap.fromTo(photos[i].firstElementChild, { xPercent: side * 14, scale: 1.12 }, { xPercent: 0, scale: 1.04, duration: 1.5, ease: 'expo.out', overwrite: true });
        gsap.to(photos[from].firstElementChild, { xPercent: side * -9, duration: 1.15, ease: 'expo.inOut', overwrite: true });
      } else gsap.fromTo(photos[i].firstElementChild, { scale: 1.14 }, { scale: 1.04, duration: 2.2, ease: 'power2.out' });

      // the words and the line
      const small = compact();
      const stops = gsap.utils.toArray<HTMLElement>('.stop', requests[i]);
      line?.kill();
      requests.forEach((r, k) => {
        const box = small ? r : r.querySelector('.request__stops')!;
        if (!small) gsap.set(r, { clearProps: 'opacity' });
        gsap.to(box, { opacity: k === i ? 1 : 0, duration: k === i ? 0.4 : 0.25, ease: 'none', overwrite: true });
      });
      gsap.set(stops, { opacity: 0 });
      trace(i);
      line = gsap.timeline({ delay: from < 0 ? 0.35 : 0.3 })
        .fromTo(paths, { drawSVG: '0%', opacity: (k: number) => (k ? 1 : 0.22) }, { drawSVG: '100%', duration: 1.5, ease: 'power2.inOut' }, 0)
        .fromTo(spark, { opacity: 1 }, { opacity: 0, duration: 0.5, ease: 'power1.in' }, 1.3)
        .fromTo(spark, { motionPath: { path: paths[1], start: 0, end: 0 } }, { motionPath: { path: paths[1], start: 0, end: 1 }, duration: 1.5, ease: 'power2.inOut' }, 0);
      const ease = gsap.parseEase('power2.inOut');
      stops.forEach((s, k) => {                          // each stop lights up as the light reaches it
        let at = 0;
        while (at < 1 && ease(at) < (k + 1) / (stops.length + 0.001) - 0.02) at += 0.02;
        const dot = s.querySelector('.stop__dot');
        line!.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'none' }, at * 1.5 - 0.1)
          .fromTo(s.querySelector('a > span'), { x: -14 * env.dir }, { x: 0, duration: 0.8 }, at * 1.5 - 0.1)
          .fromTo(dot, { scale: 0 }, { scale: 1, duration: 0.7, ease: 'back.out(2.6)' }, at * 1.5 - 0.1);
      });
    };

    const st = ScrollTrigger.create({
      trigger: root, start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => choose(Math.min(requests.length - 1, Math.floor(self.progress * requests.length * 0.999))),
      onRefresh: () => { if (now >= 0) trace(now); },
    });
    ScrollTrigger.create({ trigger: root, start: 'top 45%', onEnter: () => { if (now < 0) choose(0); }, onEnterBack: () => { if (now < 0) choose(0); } });
    gsap.set(photos, { autoAlpha: 0 });
    gsap.set(photos[0], { autoAlpha: 1 });

    requests.forEach((r, i) => r.querySelector('button')!.addEventListener('click', () => {
      choose(i);
      const y = st.start + ((i + 0.5) / requests.length) * (st.end - st.start);
      if (lenis) lenis.scrollTo(y, { duration: 0.9 }); else window.scrollTo({ top: y });
    }));
    // a stop that takes the keyboard focus brings its request with it
    requests.forEach((r, i) => r.addEventListener('focusin', () => { if (i !== now) { choose(i); lenis?.scrollTo(st.start + ((i + 0.5) / requests.length) * (st.end - st.start), { duration: 0.9 }); } }));
    window.addEventListener('resize', () => { if (now >= 0) requestAnimationFrame(() => trace(now)); });
  });
};
export default scene;
