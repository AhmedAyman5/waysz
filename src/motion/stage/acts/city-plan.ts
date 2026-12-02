/**
 * The plan of "The City of Ways" (act `city`, docs/home-creative-treatment.md §2) — computed from the logo's own paths
 * (the same SVG <Logo /> renders), so a new logo brings a new city: re-check the district spots below then.
 *   the two wings  → two districts full of buildings (a mask canvas drawn with Path2D, read back for the lots)
 *   their outlines → promenades of light (they draw the mark in the finale)
 *   the road       → the grand boulevard through the gap, to the hub under the plane
 *   the plane      → drawn in light above the hub only in the finale
 * World units: X = (x − 640) · 0.1, Z = (y − 481.5) · 0.1 (SVG units → the mark is ≈ 75 × 54). The camera looks north,
 * so the plan is never mirrored. No three.js here.
 */
import markRaw from '../../../assets/logo/waysz-mark.svg?raw';

export type V2 = [number, number];
const S = 0.1, CX = 640, CY = 481.5;
const VIEW = { x: 264, y: 214, w: 752, h: 535 };
export const world = ([x, y]: V2): V2 => [(x - CX) * S, (y - CY) * S];
/** the mark's box on the ground (world) */
export const RECT = { x: (VIEW.x - CX) * S, z: (VIEW.y - CY) * S, w: VIEW.w * S, d: VIEW.h * S };

/**
 * The six districts, in the order of MAIN_SERVICES (src/data/services.ts). `at` = the landmark (SVG units of the mark),
 * `plot` = the radius kept free of other buildings, `join` = where its street meets an outline road (null: none).
 */
export const DISTRICTS = [
  { key: 'legal', at: world([372, 404]), plot: 7.6, join: world([372, 302]) },
  { key: 'travel', at: world([428, 584]), plot: 6.4, join: null },
  { key: 'events', at: world([650, 388]), plot: 4.8, join: world([650, 336]) },
  { key: 'software', at: world([858, 456]), plot: 4.0, join: world([858, 388]) },
  { key: 'translation', at: world([942, 552]), plot: 5.4, join: world([1001, 552]) },
  { key: 'hotels', at: world([790, 640]), plot: 6.4, join: world([848, 694]) },
] as const;
export const HUB = world([904, 334]);
/** the runway along the lower-left edge of the left wing: the aircraft rolls from `a` toward `b` and climbs out north-west */
export const RUNWAY = { a: world([468, 670]), b: world([334, 546]) };
/** the street grids of the two wings (radians, SVG orientation) and the size of a block */
export const GRID = { left: 0.51, right: -0.483 };
export const CELL = 1.25;

export const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const dist = (a: V2, b: V2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function toSegment(p: V2, a: V2, b: V2) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
}

export type MarkKey = 'left' | 'right' | 'plane' | 'road';
export function markPaths(): Record<MarkKey, string> {
  const doc = new DOMParser().parseFromString(markRaw, 'image/svg+xml');
  const d = (c: string) => doc.querySelector(`.${c}`)?.getAttribute('d') ?? '';
  return { left: d('mark-wing-left'), right: d('mark-wing-right'), plane: d('mark-plane'), road: d('mark-road') };
}

/** points along each path every ~`step` SVG units (world coordinates); closed shapes do not repeat their first point */
export function samplePaths(paths: Record<MarkKey, string>, step = 3): Record<MarkKey, V2[]> {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:1px;height:1px;inset-block-start:0;visibility:hidden;pointer-events:none';
  document.body.append(svg);
  const out = {} as Record<MarkKey, V2[]>;
  (Object.keys(paths) as MarkKey[]).forEach((key) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', paths[key]);
    svg.append(p);
    const len = p.getTotalLength();
    const n = Math.max(8, Math.round(len / step));
    const open = key === 'road';
    const pts: V2[] = [];
    for (let i = 0; i < n + (open ? 1 : 0); i++) {
      const q = p.getPointAtLength((i / n) * len);
      pts.push(world([q.x, q.y]));
    }
    out[key] = pts;
  });
  svg.remove();
  return out;
}

/** the mask the ground shader reads (r = left wing · g = right wing · b = the plane) and a lookup for the building lots */
export const MASK = { w: 1024, h: 728 };
export function markMask(paths: Record<MarkKey, string>) {
  const canvas = document.createElement('canvas');
  canvas.width = MASK.w; canvas.height = MASK.h;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = 'rgb(0 0 0)';
  g.fillRect(0, 0, MASK.w, MASK.h);
  const kx = MASK.w / VIEW.w, ky = MASK.h / VIEW.h;
  g.setTransform(kx, 0, 0, ky, -VIEW.x * kx, -VIEW.y * ky);
  g.globalCompositeOperation = 'lighter';
  ([['left', 'rgb(255 0 0)'], ['right', 'rgb(0 255 0)'], ['plane', 'rgb(0 0 255)']] as const).forEach(([k, c]) => { g.fillStyle = c; g.fill(new Path2D(paths[k])); });
  const data = g.getImageData(0, 0, MASK.w, MASK.h).data;
  /** 1 = left wing · 2 = right wing · 0 = outside */
  const at = (x: number, z: number) => {
    const u = Math.floor(((x - RECT.x) / RECT.w) * MASK.w), v = Math.floor(((z - RECT.z) / RECT.d) * MASK.h);
    if (u < 0 || v < 0 || u >= MASK.w || v >= MASK.h) return 0;
    const i = (v * MASK.w + u) * 4;
    return data[i] > 127 ? 1 : data[i + 1] > 127 ? 2 : 0;
  };
  return { canvas, at };
}

/** arc lengths along a polyline (closed: the last entry is the whole loop) */
function lengths(pts: V2[], closed: boolean) {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + dist(pts[i - 1], pts[i]));
  if (closed) s.push(s[s.length - 1] + dist(pts[pts.length - 1], pts[0]));
  return s;
}
const nearest = (pts: V2[], p: V2) => pts.reduce((best, q, i) => (dist(q, p) < dist(pts[best], p) ? i : best), 0);

/** Road ids the road shader knows: 0 left outline · 1 right outline · 2 boulevard · 3–8 the districts' streets · 9 the guided road · 10 the plane */
export const ROAD = { left: 0, right: 1, boulevard: 2, street: 3, guide: 9, plane: 10 } as const;

/** Triangle-strip ribbons on the ground: position + aR (id, along, distance to the hub, side −1…1) */
export class Ribbons {
  pos: number[] = [];
  att: number[] = [];
  idx: number[] = [];
  add(pts: V2[], closed: boolean, width: number, id: number, y: number, along: number[], hub: number[]) {
    const list = closed ? [...pts, pts[0]] : pts;
    const n = list.length, base = this.pos.length / 3;
    for (let i = 0; i < n; i++) {
      const wrap = (k: number) => (closed ? pts[(k + pts.length) % pts.length] : list[Math.max(0, Math.min(n - 1, k))]);
      const prev = wrap(i - 1), next = wrap(i + 1);
      let tx = next[0] - prev[0], tz = next[1] - prev[1];
      const l = Math.hypot(tx, tz) || 1;
      tx /= l; tz /= l;
      for (const s of [-1, 1]) {
        this.pos.push(list[i][0] - tz * width * 0.5 * s, y, list[i][1] + tx * width * 0.5 * s);
        this.att.push(id, along[i], hub[i], s);
      }
    }
    for (let i = 0; i < n - 1; i++) {
      const a = base + i * 2, b = a + 2;
      this.idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
}

/** every road of the city, and what the act needs to know about them */
export function roads(lines: Record<MarkKey, V2[]>) {
  const r = new Ribbons();
  const outline: Record<'left' | 'right', { pts: V2[]; hub: number[] }> = {} as never;
  // the two outlines: traffic flows to the point nearest the hub, then on to it
  (['left', 'right'] as const).forEach((k) => {
    const pts = lines[k];
    const s = lengths(pts, true), L = s[s.length - 1];
    const h = nearest(pts, HUB), off = dist(pts[h], HUB);
    const hub = s.map((v) => { const d = Math.abs(v - s[h]); return Math.min(d, L - d) + off; });
    r.add(pts, true, 0.9, k === 'left' ? ROAD.left : ROAD.right, 0.03, s, hub);
    outline[k] = { pts, hub };
  });
  // the boulevard (the logo's road), from the south edge to the hub
  const blvd = lines.road;
  const sb = lengths(blvd, false), Lb = sb[sb.length - 1];
  r.add(blvd, false, 2.4, ROAD.boulevard, 0.045, sb, sb.map((v) => Lb - v + dist(blvd[blvd.length - 1], HUB)));
  // each district's street, to its outline
  DISTRICTS.forEach((d, i) => {
    if (!d.join) return;
    const wing = outline[d.key === 'legal' || d.key === 'events' ? 'left' : 'right'];
    const j = nearest(wing.pts, d.join as V2);
    const pts: V2[] = [];
    const a = d.at as V2, b = wing.pts[j];
    const n = Math.max(2, Math.round(dist(a, b) / 0.6));
    for (let k = 0; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)]);
    const s = lengths(pts, false), L = s[s.length - 1];
    r.add(pts, false, 0.6, ROAD.street + i, 0.025, s, s.map((v) => L - v + wing.hub[j]));
  });
  // the guided road of the journey: from the hub along the left wing's top edge to the courthouse (§1.3's first stop)
  const left = outline.left.pts;
  const tip = nearest(left, world([858, 330])), join = nearest(left, DISTRICTS[0].join as V2);
  const guide: V2[] = [HUB];
  for (let i = tip; i !== join; i = (i - 1 + left.length) % left.length) guide.push(left[i]);
  guide.push(left[join]);
  const legal = DISTRICTS[0].at as V2;
  for (let k = 1; k <= 6; k++) guide.push([left[join][0] + (legal[0] - left[join][0]) * (k / 6), left[join][1] + (legal[1] - left[join][1]) * (k / 6)]);
  const sg = lengths(guide, false);
  r.add(guide, false, 1.6, ROAD.guide, 0.06, sg, sg.map(() => 0));
  // the plane of the mark (finale only)
  const plane = lines.plane;
  const sp = lengths(plane, true);
  r.add(plane, true, 0.7, ROAD.plane, 0.07, sp, sp.map(() => 0));

  return {
    ribbons: r,
    boulevard: { pts: blvd, s: sb, length: Lb },
    guide: { pts: guide, s: sg, length: sg[sg.length - 1] },
    planeLength: sp[sp.length - 1],
  };
}

/** a point (and the direction) at distance `at` along a polyline */
export function along(pts: V2[], s: number[], at: number): { p: V2; dir: V2 } {
  const L = s[s.length - 1];
  const x = Math.max(0, Math.min(L, at));
  let i = 1;
  while (i < s.length - 1 && s[i] < x) i++;
  const t = (x - s[i - 1]) / Math.max(s[i] - s[i - 1], 1e-6);
  const a = pts[i - 1], b = pts[Math.min(i, pts.length - 1)];
  const l = dist(a, b) || 1;
  return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
}

/**
 * The building lots: every block of each wing's grid that lies wholly inside its wing, outside the landmarks' plots and
 * the runway, minus a few parks. Heights rise around the districts and toward the hub (the downtown by the software tower).
 * Returns per building aA (x, z, rotation, seed) and aB (width, height, depth, district + weight).
 */
export function lots(at: (x: number, z: number) => number) {
  const rnd = seeded(20261202);
  const A: number[] = [], B: number[] = [], tall: [number, number, number][] = [];
  ([[1, GRID.left], [2, GRID.right]] as const).forEach(([wing, th]) => {
    const c = Math.cos(th), s = Math.sin(th);
    const e = CELL * 0.6;
    for (let i = -44; i <= 44; i++) for (let j = -44; j <= 44; j++) {
      const u = (i + 0.5) * CELL, v = (j + 0.5) * CELL;
      const x = c * u - s * v, z = s * u + c * v;
      if (Math.abs(x) > 40 || Math.abs(z) > 30) continue;
      if (![[0, 0], [e, e], [e, -e], [-e, e], [-e, -e]].every(([a, b]) => at(x + c * a - s * b, z + s * a + c * b) === wing)) continue;
      const p: V2 = [x, z];
      if (DISTRICTS.some((d) => dist(p, d.at as V2) < d.plot)) continue;
      if (toSegment(p, RUNWAY.a, RUNWAY.b) < 2.4 || dist(p, HUB) < 3) continue;
      const r = [rnd(), rnd(), rnd(), rnd(), rnd(), rnd()];
      if (r[0] < 0.05) continue;                                            // a small park
      let h = 0.4 + 1.5 * r[1] * r[1];
      let best = -1, bestD = 1e9;
      DISTRICTS.forEach((d, k) => {
        const dd = dist(p, d.at as V2);
        h += 2.4 * Math.exp(-(dd * dd) / 70) * (0.35 + 0.65 * r[2]);
        if (dd < bestD) { bestD = dd; best = k; }
      });
      const sw = dist(p, DISTRICTS[3].at as V2), hub = dist(p, HUB);
      h += 4.6 * Math.exp(-(sw * sw) / 80) * r[3] + 2.2 * Math.exp(-(hub * hub) / 160) * r[3];
      if (r[4] > 0.976) h += 2.4 + 2.2 * r[5];
      const runway = toSegment(p, RUNWAY.a, RUNWAY.b);
      if (runway < 10) h = Math.min(h, 0.5 + runway * 0.12);                // no towers by the airport
      const w = CELL * (0.56 + 0.3 * r[5]), d = CELL * (0.56 + 0.3 * r[2]);
      const weight = Math.exp(-(bestD * bestD) / 48);
      A.push(x, z, th, rnd());
      B.push(w, h, d, weight > 0.04 ? best + 0.99 * weight : -1);
      if (h > 4.6) tall.push([x, h, z]);
    }
  });
  return { A: new Float32Array(A), B: new Float32Array(B), count: A.length / 4, tall };
}
