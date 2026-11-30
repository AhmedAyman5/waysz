/**
 * Re-renders the stills of "The Night the Hotel Wakes" (Hotel Management & Operation page) — what the page shows on the
 * css tier (no WebGL), without JS, and on first paint before the stage loads (the hero still is the LCP image).
 * Screenshots of our own WebGL act `hotel` in its poster states (dev URL ?hotel=<state>: built, still, no pointer):
 *   public/media/img/hotels-model.webp      the lit maquette on the drafting table, wide, model on the right (LTR pages)
 *   public/media/img/hotels-model-rtl.webp  the same, model on the left (RTL pages: the text is on the right)
 *   public/media/img/hotels-model-m.webp    portrait (phones): the model in the upper part of the screen
 *   public/media/img/hotels-lobby.webp      the lobby of light, all three pillars on (+ -m portrait)
 *   public/media/img/hotels-{hotel,apartments,resorts}.webp   the turntable, one per property
 * Run again whenever the act, its shaders or the palette change:
 *   npm run dev      then      node scripts/render-hotel-stills.mjs      (needs ffmpeg for the WebP)
 */
import { launch } from './qa-browser.mjs';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const base = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'http://localhost:4321';
const page_ = 'services/hotel-management/';
const wide = { width: 1680, height: 1050 }, tall = { width: 900, height: 1600 }, box = { width: 1200, height: 1000 };
const STILLS = [
  { out: 'hotels-model', state: 'model', lang: 'en', size: wide, q: 74 },
  { out: 'hotels-model-rtl', state: 'model', lang: 'ar', size: wide, q: 74 },
  { out: 'hotels-model-m', state: 'model', lang: 'en', size: tall, q: 70 },
  { out: 'hotels-lobby', state: 'lobby', lang: 'en', size: wide, q: 70 },
  { out: 'hotels-lobby-m', state: 'lobby', lang: 'en', size: tall, q: 66 },
  { out: 'hotels-hotel', state: 'hotel', lang: 'en', size: box, q: 70 },
  { out: 'hotels-apartments', state: 'apartments', lang: 'en', size: box, q: 70 },
  { out: 'hotels-resorts', state: 'resorts', lang: 'en', size: box, q: 70 },
];
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);

const browser = await launch();
for (const s of STILLS.filter((x) => !only || only.split(',').includes(x.out))) {
  const png = `public/media/img/${s.out}.png`, webp = `public/media/img/${s.out}.webp`;
  const page = await (await browser.newContext({ viewport: s.size, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', (e) => console.warn(`${s.out}: ${e.message}`));
  await page.goto(`${base}/${s.lang === 'en' ? 'en/' : ''}${page_}?tier=full&hotel=${s.state}`, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.mouse.move(10, 10); await page.mouse.move(12, 12);       // first interaction → the stage loads (no pointer on the model)
  await page.addStyleTag({ content: '.site-header, .cursor, .flight-rail, .flight-bar, .whatsapp-float { display: none !important }' });
  await page.waitForSelector('.hstory__stage.is-drawing', { timeout: 40000 });
  await page.waitForTimeout(3500);                                    // the lobby's lines and the windows settle
  await page.locator('.hstory__stage').screenshot({ path: png });
  await page.context().close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-quality', String(s.q), webp]);
  rmSync(png);
  console.log(`wrote ${webp}`);
}
await browser.close();
