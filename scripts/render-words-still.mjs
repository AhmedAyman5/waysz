/**
 * Re-renders the stills of "The Living Word" (Certified Translation & Interpreting page) — what the page shows on the
 * css tier (no WebGL), without JS, and on first paint before the stage loads. Screenshots of our own WebGL act `words`
 * (dev URL ?words=<index>: one word, formed and still, on black), turned into alpha (light = opacity) so the page can
 * use them as CSS masks over a token gradient (a mask is never an LCP image):
 *   public/media/words/word-<index>.webp     0 مرحبًا · 1 Welcome · 3 欢迎 · 5 स्वागत है (index = WORD_ORDER in acts/words.ts)
 * Run again whenever the clouds (scripts/build-word-clouds.mjs) or the particle shader change:
 *   npm run dev      then      node scripts/render-words-still.mjs      (needs ffmpeg for the WebP)
 */
import { launch } from './qa-browser.mjs';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4321';
const WORDS = [0, 1, 3, 5];
const width = 1300, height = 500;                 // the act's word box: 2.6 × 1 (the clouds fit ±1.3 × ±0.5)
const browser = await launch();
for (const k of WORDS) {
  const png = `public/media/words/word-${k}.png`, webp = `public/media/words/word-${k}.webp`;
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })).newPage();
  await page.goto(`${base}/en/services/certified-translation/?tier=full&words=${k}`, { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  await page.mouse.move(width / 2, height / 2); await page.mouse.move(width / 2 + 1, height / 2);   // first interaction → the stage loads
  await page.addStyleTag({ content: '.site-header, .cursor, .flight-rail, .flight-bar, .whatsapp-float { display: none !important }' });
  await page.waitForSelector('.thero__stage.is-drawing', { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.locator('.thero__stage').screenshot({ path: png });
  await page.context().close();
  // light on black → white + alpha (alpha = the brightest channel); the page colours it with a token gradient
  const M = 'max(max(r(X,Y),g(X,Y)),b(X,Y))';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', `format=rgba,geq=r=255:g=255:b=255:a='min(255,${M}*1.15)',scale=1040:400:flags=area`, '-c:v', 'libwebp', '-quality', '70', webp]);
  rmSync(png);
  console.log(`wrote ${webp}`);
}
await browser.close();
