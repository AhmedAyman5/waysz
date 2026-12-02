/**
 * Re-renders the stills of Home, "The City of Ways" — what the page shows on the css tier (no WebGL), without JS, and on
 * first paint before the stage loads. Screenshots of our own WebGL city (act `city`, dev URL ?city=…):
 *   public/media/img/city-aerial(.webp | -m.webp)   the city from the air (behind the hero, the journey, why, how)
 *   public/media/img/city-<key>.webp                one district's landmark, lit (the card of its main service, §1.3)
 *   public/media/img/city-mark(.webp | -m.webp)     the city seen from straight above: the WaysZ mark (the call, §1.6)
 * Run again whenever the palette, the logo, the plan, the landmarks or the city shaders change:
 *   npm run dev      then      node scripts/render-city-stills.mjs      (needs ffmpeg for the WebP)
 */
import { launch } from './qa-browser.mjs';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4321';
const only = process.argv[3];                                  // optional: render one still (e.g. "software")
const jobs = [
  ['aerial', 'city-aerial', 1920, 1080, 60], ['aerial', 'city-aerial-m', 780, 1688, 50],
  ...['legal', 'travel', 'events', 'software', 'translation', 'hotels'].map((k) => [k, `city-${k}`, 1600, 1000, 60]),
  ['mark', 'city-mark', 1400, 1000, 62], ['mark', 'city-mark-m', 780, 560, 60],
].filter(([still]) => !only || still === only);
const browser = await launch();
for (const [still, file, width, height, quality] of jobs) {
  const png = `public/media/img/${file}.png`, webp = `public/media/img/${file}.webp`;
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })).newPage();
  await page.goto(`${base}/en/?tier=full&city=${still}`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  await page.mouse.move(width / 2, height / 2); await page.mouse.move(width / 2 + 1, height / 2);   // first interaction → the stage loads
  await page.addStyleTag({ content: '.site-header, .cursor, .flight-rail, .flight-bar, .whatsapp-float, .preloader { display: none !important }' });
  await page.waitForSelector('.city__stage.is-drawing', { timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.locator('.city__stage').screenshot({ path: png });
  await page.context().close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-quality', String(quality), webp]);
  rmSync(png);
  console.log(`wrote ${webp}`);
}
await browser.close();
