/**
 * Re-renders the two stills of the Software page's added sections — what the css tier (no WebGL) and the no-JS page
 * show in place of the canvas:
 *   public/media/img/software-robot.webp    act `robot` ("The Awakening"): awake, facing the camera, no hologram
 *   public/media/img/software-device.webp   act `device` ("An App Assembles"): the phone with its map screen built
 * Each is a screenshot of our own WebGL scene in its still state (dev URL `?software=robot|device`: the scene fills
 * the screen, no text). Run it again whenever the palette, the models or their light change:
 *   npm run dev      then      node scripts/render-software-stills.mjs      (needs ffmpeg for the WebP)
 */
import { launch } from './qa-browser.mjs';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4321';
const browser = await launch();
for (const [name, section, host, file, width, height, quality] of [
  ['robot', '.ai', '.ai__stage', 'software-robot', 820, 1100, 76],
  ['device', '.app', '.app__stage', 'software-device', 1000, 1100, 76],
]) {
  const png = `public/media/img/${file}.png`, webp = `public/media/img/${file}.webp`;
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })).newPage();
  await page.goto(`${base}/en/services/software-technology/?tier=full&software=${name}`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '.site-header, .cursor, .flight-rail, .flight-bar, .whatsapp-float { display: none !important }' });
  // the section on screen (its view is fixed over everything): the stage draws into the most visible host
  await page.evaluate((s) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY + innerHeight), section);
  await page.mouse.move(200, 200); await page.mouse.move(240, 230);        // first interaction → the stage loads
  await page.waitForSelector(`${host}.is-drawing`, { timeout: 30000 });
  await page.mouse.move(width / 2, height / 2);
  await page.waitForTimeout(4000);                                         // power on, the screen built, light settled
  await page.locator(host).screenshot({ path: png });
  await page.context().close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-quality', String(quality), webp]);
  rmSync(png);
  console.log(`wrote ${webp}`);
}
await browser.close();
