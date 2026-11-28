/**
 * About page — "From A to Z": ONE gold hairline that starts at the hero's letter seal ([data-thread-from]),
 * draws itself down the page with the scroll and arrives at the seal of the final call ([data-thread-to]).
 *
 * Markup (views/AboutPage.astro): <div class="thread" data-scene="about-thread"><svg><path class="thread__line"/></svg></div>
 * as the first child of `.about`. The path goes through every visible `[data-knot]` of the page, in DOM order:
 *   data-knot          → a point on the lane (the x of the start seal), at the marker's y
 *   data-knot="self"   → the marker's own centre (the column rule of Vision / Leadership on wide screens)
 *   data-station       → a small bead that fills when the thread passes it
 * Between two points with different x the path is a cubic with vertical tangents — markers are placed so every
 * lane change happens inside empty section padding: the thread never crosses text. Hidden markers (display:none
 * on phones) are skipped, so phones get one straight lane. x is measured, so RTL needs nothing special.
 *
 * Draw: the head follows a line at 62% of the viewport (scroll position → y → path length from a lookup table).
 * Stroke-dashoffset only — cheap on every frame. Rebuilt on every ScrollTrigger refresh (resize, fonts).
 * aria-hidden; without JS there is no thread (the seals stay as quiet ornaments).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Scene } from '../index';

const NS = 'http://www.w3.org/2000/svg';
const HEAD = 0.62;   // where the drawing head sits, as a fraction of the viewport height
const STEP = 10;     // px of path length between two lookup samples (the head is interpolated in between)

type Pt = { x: number; y: number; station: boolean };

const scene: Scene = (root) => {
  const page = root.parentElement as HTMLElement;
  const svg = root.querySelector<SVGSVGElement>('svg')!;
  const line = svg.querySelector<SVGPathElement>('.thread__line')!;
  const from = page.querySelector<HTMLElement>('[data-thread-from]');
  const to = page.querySelector<HTMLElement>('[data-thread-to]');
  if (!from || !to) return;

  const glow = document.createElementNS(NS, 'circle');
  const head = document.createElementNS(NS, 'circle');
  glow.setAttribute('class', 'thread__glow'); glow.setAttribute('r', '7');
  head.setAttribute('class', 'thread__head'); head.setAttribute('r', '2.25');
  const stationLayer = document.createElementNS(NS, 'g');
  svg.append(stationLayer, glow, head);

  let total = 0;
  let ys = new Float32Array(0);     // y of each sample (monotonic: the path only goes down)
  let xs = new Float32Array(0);
  let stations: { el: SVGCircleElement; len: number; on: boolean }[] = [];
  let pageTop = 0;
  let intro = 0;                    // 0 → 1 on load: the thread first draws from the seal to the head
  let built = false;

  const build = () => {
    const box = page.getBoundingClientRect();
    pageTop = box.top + window.scrollY;
    svg.setAttribute('width', String(box.width));
    svg.setAttribute('height', String(box.height));
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);

    const rel = (r: DOMRect) => ({ x: r.left - box.left + r.width / 2, top: r.top - box.top, bottom: r.bottom - box.top });
    const a = rel(from.getBoundingClientRect());
    const z = rel(to.getBoundingClientRect());
    const lane = a.x;
    const pts: Pt[] = [{ x: lane, y: a.bottom, station: false }];
    page.querySelectorAll<HTMLElement>('[data-knot]').forEach((k) => {
      if (!k.getClientRects().length) return;                       // hidden on this layout
      const r = rel(k.getBoundingClientRect());
      pts.push({ x: k.dataset.knot === 'self' ? r.x : lane, y: r.top, station: k.hasAttribute('data-station') });
    });
    pts.push({ x: lane, y: z.top, station: false });

    let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i];
      if (Math.abs(q.x - p.x) < 0.5) d += `L${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
      else {
        const k = (q.y - p.y) / 2;
        d += `C${p.x.toFixed(1)} ${(p.y + k).toFixed(1)} ${q.x.toFixed(1)} ${(q.y - k).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
      }
    }
    line.setAttribute('d', d);
    total = line.getTotalLength();
    line.style.strokeDasharray = `${total} ${total + 10}`;

    const n = Math.max(2, Math.ceil(total / STEP) + 1);
    ys = new Float32Array(n); xs = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = line.getPointAtLength(Math.min(total, i * STEP));
      xs[i] = p.x; ys[i] = p.y;
    }

    stationLayer.replaceChildren();
    stations = pts.filter((p) => p.station).map((p) => {
      const el = document.createElementNS(NS, 'circle');
      el.setAttribute('class', 'thread__station');
      el.setAttribute('cx', p.x.toFixed(1)); el.setAttribute('cy', p.y.toFixed(1)); el.setAttribute('r', '3.5');
      stationLayer.append(el);
      return { el, len: lengthAt(p.y), on: false };
    });
    line.style.opacity = '1';
    built = true;
  };

  /** path length where the path reaches height y (binary search in the samples) */
  const lengthAt = (y: number) => {
    if (y <= ys[0]) return 0;
    let lo = 0, hi = ys.length - 1;
    if (y >= ys[hi]) return total;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ys[mid] < y) lo = mid; else hi = mid; }
    const t = (y - ys[lo]) / Math.max(0.001, ys[hi] - ys[lo]);
    return Math.min(total, (lo + t) * STEP);
  };

  const draw = () => {
    if (!built) return;
    const y = window.scrollY + innerHeight * HEAD - pageTop;
    const len = lengthAt(y) * intro;
    line.style.strokeDashoffset = String(total - len);
    const i = Math.min(xs.length - 1, Math.round(len / STEP));
    const cx = xs[i].toFixed(1), cy = ys[i].toFixed(1);
    head.setAttribute('cx', cx); head.setAttribute('cy', cy);
    glow.setAttribute('cx', cx); glow.setAttribute('cy', cy);
    const live = len > 1 && len < total - 1 ? '1' : '0';
    head.style.opacity = live; glow.style.opacity = live === '1' ? '' : '0';
    for (const s of stations) {
      const on = len >= s.len - 0.5;
      if (on !== s.on) { s.on = on; s.el.classList.toggle('is-on', on); }
    }
    to.classList.toggle('is-arrived', len >= total - 1);
  };

  // the path is built in onRefresh: at creation, and again on every global refresh (fonts, resize)
  ScrollTrigger.create({
    trigger: page, start: 'top bottom', end: 'bottom top',
    onUpdate: draw,
    onRefresh: () => { build(); draw(); },
  });
  // on load: the thread leaves the seal and runs down to the head, slowly, once the headline has settled
  gsap.to({ v: 0 }, {
    v: 1, duration: 2.2, delay: 0.9, ease: 'power2.inOut',
    onUpdate() { intro = this.targets()[0].v; draw(); },
  });
  draw();
};
export default scene;
