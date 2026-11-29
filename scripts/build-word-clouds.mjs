/**
 * Bakes the point clouds of "The Living Word" (Certified Translation page, act `words`): one greeting per script,
 * rendered WHOLE with a proper Noto font for that script (Arabic letters joined by the browser's own shaping —
 * the word is sampled as a shape, never split into characters), then N points sampled inside the inked pixels.
 * Only the points ship (public/media/words/greetings.bin) — never the fonts. The fonts come from the Google Fonts
 * API (`text=` subsets, all SIL Open Font License — see docs/media-credits.md) and only live in the build browser.
 *
 *   node scripts/build-word-clouds.mjs          (needs the internet once; uses the installed Chrome via qa-browser)
 *
 * File layout (little endian):
 *   0  'WZW1'             magic
 *   4  uint16 W           number of words
 *   6  uint16 N           points per word
 *   8  uint8  mode × W    arrival rhythm of each word: 0 from the right (Arabic script) · 1 from the left (Latin,
 *                         Cyrillic) · 2 from the centre outward (Chinese, Japanese, Korean) · 3 from the top line
 *                         down (Devanagari: the headline first)
 *   …  padded to 4 bytes, then W × N × (int16 x, int16 y): units of 1/16384; the word fits inside ±1.3 × ±0.5
 *      (centred), points sorted along x so neighbours stay neighbours between two words (the flow stays coherent).
 * Keep WORDS in the same order as WORD_ORDER in src/motion/stage/acts/words.ts (0 = مرحبًا, 1 = Welcome).
 */
import { launch } from './qa-browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const N = 5000;
const BOX = [1.3, 0.5];
const WORDS = [
  ['مرحبًا', 'Noto Naskh Arabic', 0],
  ['Welcome', 'Noto Serif', 1],
  ['Bienvenue', 'Noto Serif', 1],
  ['欢迎', 'Noto Serif SC', 2],
  ['Willkommen', 'Noto Serif', 1],
  ['स्वागत है', 'Noto Serif Devanagari', 3],
  ['Benvenuto', 'Noto Serif', 1],
  ['ようこそ', 'Noto Serif JP', 2],
  ['Bienvenido', 'Noto Serif', 1],
  ['환영합니다', 'Noto Serif KR', 2],
  ['Добро\nпожаловать', 'Noto Serif', 1],
  ['خوش آمدید', 'Noto Naskh Arabic', 0],
  ['Hoş geldiniz', 'Noto Serif', 1],
];

const families = [...new Set(WORDS.map((w) => w[1]))];
const text = encodeURIComponent([...new Set(WORDS.map((w) => w[0].replace('\n', '')).join(''))].join(''));
const css = `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f.replace(/ /g, '+')}:wght@700`).join('&')}&text=${text}&display=block`;

const browser = await launch();
const page = await (await browser.newContext()).newPage();
await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${css}"></head><body></body></html>`, { waitUntil: 'networkidle' });

const clouds = await page.evaluate(async ({ WORDS, N, BOX }) => {
  // seeded random: the same file on every build
  let seed = 20261129;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const out = [];
  for (const [word, family] of WORDS) {
    const px = 260;
    const font = `700 ${px}px "${family}"`;
    await document.fonts.load(font, word.replace('\n', ''));
    if (!document.fonts.check(font, word.replace('\n', ''))) throw new Error(`font not loaded: ${family} for ${word}`);
    const lines = word.split('\n');
    const canvas = document.createElement('canvas');
    canvas.width = 2600; canvas.height = 420 * lines.length + 200;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.font = font;
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = /[؀-ۿ]/.test(word) ? 'rtl' : 'ltr';
    lines.forEach((l, i) => ctx.fillText(l, canvas.width / 2, 100 + 210 + i * 360));
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const a = (x, y) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : data[(y * width + x) * 4 + 3]);
    // bounding box + candidate pixels (inside, and the outline: crisper letters)
    let x0 = width, x1 = 0, y0 = height, y1 = 0;
    const inside = [], edge = [];
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
      const v = a(x, y);
      if (v < 128) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      const border = a(x - 2, y) < 128 || a(x + 2, y) < 128 || a(x, y - 2) < 128 || a(x, y + 2) < 128;
      (border ? edge : inside).push(x, y);
    }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const s = Math.min((BOX[0] * 2) / (x1 - x0), (BOX[1] * 2) / (y1 - y0));
    const pts = [];
    for (let i = 0; i < N; i++) {
      const pool = rand() < 0.3 && edge.length ? edge : inside.length ? inside : edge;
      const k = Math.floor(rand() * (pool.length / 2)) * 2;
      const x = (pool[k] + rand() - 0.5 - cx) * s;
      const y = -(pool[k + 1] + rand() - 0.5 - cy) * s;          // y up
      pts.push([x, y]);
    }
    pts.sort((p, q) => p[0] - q[0]);
    out.push(pts.flat());
  }
  return out;
}, { WORDS, N, BOX });
await browser.close();

const head = 8 + WORDS.length;
const pad = (4 - (head % 4)) % 4;
const buf = Buffer.alloc(head + pad + WORDS.length * N * 4);
buf.write('WZW1', 0, 'ascii');
buf.writeUInt16LE(WORDS.length, 4);
buf.writeUInt16LE(N, 6);
WORDS.forEach((w, i) => buf.writeUInt8(w[2], 8 + i));
let o = head + pad;
for (const pts of clouds) for (const v of pts) { buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 16384))), o); o += 2; }
mkdirSync('public/media/words', { recursive: true });
writeFileSync('public/media/words/greetings.bin', buf);
console.log(`wrote public/media/words/greetings.bin — ${WORDS.length} words × ${N} points, ${(buf.length / 1024).toFixed(0)} KB`);
