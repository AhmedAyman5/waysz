/**
 * Re-renders the stills of "The Night the Hotel Wakes" (Hotel Management & Operation page) — what the page shows on the
 * css tier (no WebGL), without JS, and on first paint before the stage loads (the hero still is the LCP image).
 * Screenshots of our own WebGL act `hotel` in its poster states (dev URL ?hotel=<state>: built, still, no pointer, no
 * handheld camera):
 *   hotels-model.webp · -rtl · -m        the lit maquette before its dusk window (wide LTR, wide RTL, portrait)
 *   hotels-lobby.webp · -m               the lobby of light, all three pillars on, the chandelier's glow
 *   hotels-{hotel,apartments,resorts}    the turntable, one per property (1200×1000)
 *   hotels-resort-{dawn,morning,sunset,night}   chapter 5: the resort at the four moments of its day (1600×1000)
 *   hotels-corridor.webp · -m            chapter 6: the key-card corridor, two doors open
 *   hotels-chandelier.webp · -m          chapter 7: the chandelier, every tier lit
 *   hotels-key.webp · -m                 chapter 11: the golden key, handed over
 * Run again whenever an act, its shaders or the palette change:
 *   npm run dev      then      node scripts/render-hotel-stills.mjs [--only=hotels-key,hotels-key-m]   (needs ffmpeg)
 */
import { launch } from './qa-browser.mjs';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const base = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'http://localhost:4321';
const page_ = 'services/hotel-management/';
const wide = { width: 1680, height: 1050 }, tall = { width: 900, height: 1600 }, box = { width: 1200, height: 1000 }, w16 = { width: 1600, height: 1000 };
const story = { host: '.hstory__stage' };
const STILLS = [
  { out: 'hotels-model', state: 'model', lang: 'en', size: wide, q: 74, ...story },
  { out: 'hotels-model-rtl', state: 'model', lang: 'ar', size: wide, q: 74, ...story },
  { out: 'hotels-model-m', state: 'model', lang: 'en', size: tall, q: 70, ...story },
  { out: 'hotels-lobby', state: 'lobby', lang: 'en', size: wide, q: 70, ...story },
  { out: 'hotels-lobby-m', state: 'lobby', lang: 'en', size: tall, q: 66, ...story },
  { out: 'hotels-hotel', state: 'hotel', lang: 'en', size: box, q: 70, ...story },
  { out: 'hotels-apartments', state: 'apartments', lang: 'en', size: box, q: 70, ...story },
  { out: 'hotels-resorts', state: 'resorts', lang: 'en', size: box, q: 70, ...story },
  ...['dawn', 'morning', 'sunset', 'night'].map((s) => ({ out: `hotels-resort-${s}`, state: s, lang: 'en', size: w16, q: 66, host: '.hstages__stage', scroll: '.hstages' })),
  { out: 'hotels-corridor', state: 'corridor', lang: 'en', size: w16, q: 68, host: '.hsuite__stage', scroll: '.hhow' },
  { out: 'hotels-corridor-m', state: 'corridor', lang: 'en', size: tall, q: 64, host: '.hsuite__stage', scroll: '.hhow' },
  { out: 'hotels-chandelier', state: 'chandelier', lang: 'en', size: w16, q: 68, host: '.hsuite__stage', scroll: '.hgains' },
  { out: 'hotels-chandelier-m', state: 'chandelier', lang: 'en', size: tall, q: 64, host: '.hsuite__stage', scroll: '.hgains' },
  { out: 'hotels-key', state: 'key', lang: 'en', size: w16, q: 70, host: '.hcall__stage', scroll: '.hcall' },
  { out: 'hotels-key-m', state: 'key', lang: 'en', size: tall, q: 66, host: '.hcall__stage', scroll: '.hcall' },
];
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);

const browser = await launch();
for (const s of STILLS.filter((x) => !only || only.split(',').includes(x.out))) {
  const png = `public/media/img/${s.out}.png`, webp = `public/media/img/${s.out}.webp`;
  const page = await (await browser.newContext({ viewport: s.size, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', (e) => console.warn(`${s.out}: ${e.message}`));
  await page.goto(`${base}/${s.lang === 'en' ? 'en/' : ''}${page_}?tier=full&hotel=${s.state}`, { waitUntil: 'load' });
  await page.addStyleTag({ content: '.site-header, .cursor, .flight-rail, .flight-bar, .whatsapp-float { display: none !important }' });
  await page.waitForTimeout(800);
  if (s.scroll) {
    // the sections above grow when their scenes start: settle the scroll on the chapter (its sticky screen fills the view)
    for (let i = 0; i < 6; i++) {
      await page.evaluate((sel) => { const el = document.querySelector(sel); window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + innerHeight * 0.15, behavior: 'instant' }); }, s.scroll);
      await page.waitForTimeout(400);
    }
  }
  await page.mouse.move(10, 10); await page.mouse.move(12, 12);       // first interaction → the stage loads (no pointer on the model)
  await page.waitForSelector(`${s.host}.is-drawing`, { timeout: 60000 });
  await page.waitForTimeout(3500);                                    // lines, windows and pendulums settle
  await page.locator(s.host).screenshot({ path: png });
  await page.context().close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-quality', String(s.q), webp]);
  rmSync(png);
  console.log(`wrote ${webp}`);
}
await browser.close();
