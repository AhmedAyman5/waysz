/**
 * Visual QA of the Hotel Management & Operation page: screenshots while scrolling down, then back up.
 *   node scripts/qa-hotels.mjs [outDir] [--only=name-fragment] [--base=http://localhost:4321] [--step=0.5]
 * Needs the dev server (the ?tier= override only exists in dev). Same browser setup as qa-shots (qa-browser.mjs).
 * Keep outDir OUTSIDE the repo. For every run: the entrance, the stage after the first interaction (the blueprint build),
 * one shot per `step` viewport heights down the whole page, then (with JS) the same way back up (every scene is scrubbed
 * and must reverse). Also checks: the H1 is the plain name, a CTA goes to /contact/?service=hotels, the second hero
 * button goes to #how and #how exists, no horizontal overflow, an elevator button glides to its floor (desktop), a
 * property button brings its property, the FAQ opens (and its seal is pressed), a key of the rack is drawn out by a click
 * and by the arrow keys (its panel shows), the reception bell rings, the corridor's locks turn green.
 */
import { launch } from './qa-browser.mjs';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const arg = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const out = args.find((a) => !a.startsWith('--')) ?? 'qa-hotels';
const only = arg('only');
const base = arg('base', 'http://localhost:4321');
const step = Number(arg('step', 0.5));
const page_ = 'services/hotel-management/';
mkdirSync(out, { recursive: true });

const desktop = { width: 1440, height: 900 }, phone = { width: 390, height: 844 }, small = { width: 360, height: 740 }, large = { width: 430, height: 932 }, tablet = { width: 820, height: 1180 };
const runs = [
  { name: 'ar-desktop-full', path: `/${page_}?tier=full`, viewport: desktop },
  { name: 'en-desktop-full', path: `/en/${page_}?tier=full`, viewport: desktop },
  { name: 'ar-phone-full', path: `/${page_}?tier=full`, viewport: phone, mobile: true },
  { name: 'en-phone-full', path: `/en/${page_}?tier=full`, viewport: phone, mobile: true },
  { name: 'ar-small-full', path: `/${page_}?tier=full`, viewport: small, mobile: true },
  { name: 'en-small-full', path: `/en/${page_}?tier=full`, viewport: small, mobile: true },
  { name: 'en-large-full', path: `/en/${page_}?tier=full`, viewport: large, mobile: true },
  { name: 'ar-tablet-full', path: `/${page_}?tier=full`, viewport: tablet, mobile: true },
  { name: 'ar-small-css', path: `/${page_}?tier=css`, viewport: small, mobile: true },
  { name: 'en-phone-css', path: `/en/${page_}?tier=css`, viewport: phone, mobile: true },
  { name: 'ar-desktop-css', path: `/${page_}?tier=css`, viewport: desktop },
  { name: 'en-desktop-css', path: `/en/${page_}?tier=css`, viewport: desktop },
  { name: 'ar-desktop-reduced', path: `/${page_}`, viewport: desktop, reduce: true },
  { name: 'ar-desktop-nojs', path: `/${page_}`, viewport: desktop, nojs: true },
  { name: 'en-phone-nojs', path: `/en/${page_}`, viewport: phone, mobile: true, nojs: true },
].filter((r) => !only || only.split(',').some((o) => r.name.includes(o)));

const browser = await launch();
const problems = [];

for (const run of runs) {
  const context = await browser.newContext({
    viewport: run.viewport, deviceScaleFactor: run.mobile ? 2 : 1, isMobile: !!run.mobile, hasTouch: !!run.mobile,
    reducedMotion: run.reduce ? 'reduce' : 'no-preference', javaScriptEnabled: !run.nojs,
  });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${run.name}: console ${m.type()} ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`${run.name}: pageerror ${e.message}`));
  page.on('requestfailed', (r) => { if (!/@vite|\.mp4|\.webm/.test(r.url())) problems.push(`${run.name}: failed ${r.url()} ${r.failure()?.errorText}`); });
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${run.name}: HTTP ${r.status()} ${r.url()}`); });
  const shot = (label) => page.screenshot({ path: join(out, `${run.name}-${label}.jpg`), type: 'jpeg', quality: 74 });
  const scrollTo = (top) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);

  await page.goto(base + run.path, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  await shot('a0-entrance');
  const facts = await page.evaluate(() => ({
    h1: document.querySelector('h1')?.textContent?.trim(),
    ctas: [...document.querySelectorAll('a.btn')].map((a) => a.getAttribute('href')),
    how: !!document.getElementById('how'),
  }));
  if (!facts.h1 || !/إدارة وتشغيل الفنادق|Hotel Management & Operation/.test(facts.h1)) problems.push(`${run.name}: h1 "${facts.h1}"`);
  if (!facts.ctas.some((h) => h?.endsWith('/contact/?service=hotels'))) problems.push(`${run.name}: no CTA to /contact/?service=hotels`);
  if (!facts.ctas.includes('#how') || !facts.how) problems.push(`${run.name}: "#how" button or target missing`);
  if (!run.nojs) {
    if (run.mobile) await page.touchscreen.tap(200, 300);
    else { await page.mouse.move(300, 300); await page.mouse.move(1000, 380, { steps: 12 }); }     // first interaction → the stage loads; the lamp
    await page.waitForTimeout(2500);
    await shot('a1-blueprint');
    await page.waitForTimeout(4500);
    await shot('a2-built');
    console.log(`${run.name}: tier ${await page.evaluate(() => document.documentElement.dataset.tier)} · canvas: ${await page.evaluate(() => !!document.querySelector('.stage-canvas.is-on'))}`);
  }
  const vh = run.viewport.height;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const stops = [];
  for (let y = 0; y < height - vh * 0.3; y += vh * step) stops.push(Math.round(y));
  let n = 0;
  for (const y of stops) {
    await scrollTo(y);
    await page.waitForTimeout(run.nojs ? 250 : 900);
    await shot(`s${String(n++).padStart(2, '0')}`);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 1) problems.push(`${run.name}: horizontal overflow ${overflow}px`);
  if (!run.nojs && !run.reduce) {
    n = 0;
    for (const y of stops.slice().reverse().filter((_, i) => i % 3 === 0)) {
      await scrollTo(y);
      await page.waitForTimeout(800);
      await shot(`u${String(n++).padStart(2, '0')}`);
    }
  }
  if (!run.nojs && !run.mobile) {
    // a property button brings its property
    const prop = await page.$('.hprops__btn[data-i="2"]');
    await page.evaluate(() => document.querySelector('.hprops')?.scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(800);
    await prop.click();
    await page.waitForTimeout(2600);
    await shot('h-property');
    if (await prop.getAttribute('aria-pressed') !== 'true') problems.push(`${run.name}: property button 3 not pressed`);
    // an elevator button glides to its floor
    await page.evaluate(() => document.querySelector('.hlift')?.scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(800);
    const btn = await page.$('.lift__btn[data-i="4"]');
    await btn.click();
    await page.waitForTimeout(2600);
    await shot('h-floor');
    const on = await page.evaluate(() => document.querySelector('.floor.is-active')?.getAttribute('data-i'));
    if (on !== '4') problems.push(`${run.name}: elevator button 5 → floor ${on}`);
    // the FAQ opens
    const q = await page.$('.hfaq__q button');
    await q.scrollIntoViewIfNeeded();
    await q.click();
    await page.waitForTimeout(700);
    if (await q.getAttribute('aria-expanded') !== 'true') problems.push(`${run.name}: FAQ did not open`);
    await page.waitForTimeout(500);
    if (await page.evaluate(() => Number(getComputedStyle(document.querySelector('.card__seal')).opacity)) < 0.9) problems.push(`${run.name}: FAQ seal not pressed`);
    await shot('h-faq');
    // the key rack: a click draws a key out and shows its panel; the arrow keys move along the rack
    const third = await page.$('.rkey[data-i="2"]');
    await third.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await third.click();
    await page.waitForTimeout(900);
    await shot('h-keyrack');
    const shown = await page.evaluate(() => [...document.querySelectorAll('.tm')].findIndex((p) => !p.hidden));
    if (shown !== 2 || await third.getAttribute('aria-selected') !== 'true') problems.push(`${run.name}: key rack click → panel ${shown}`);
    await page.keyboard.press(run.name.startsWith('ar') ? 'ArrowLeft' : 'ArrowRight');
    await page.waitForTimeout(500);
    const next = await page.evaluate(() => [...document.querySelectorAll('.tm')].findIndex((p) => !p.hidden));
    if (next !== 3) problems.push(`${run.name}: key rack arrow → panel ${next}`);
    // the reception bell rings on hover
    const bell = await page.$('.hbell');
    await page.evaluate(() => document.querySelector('.hcall')?.scrollIntoView({ behavior: 'instant', block: 'end' }));
    await page.waitForTimeout(1200);
    await bell.hover();
    await page.waitForTimeout(250);
    await shot('h-bell');
    if (!await bell.evaluate((b) => b.classList.contains('is-ringing'))) problems.push(`${run.name}: the bell did not ring`);
    // the corridor: at the end of «how we work» every lock is green
    await page.evaluate(() => { const s = document.querySelector('.hhow'); window.scrollTo({ top: s.getBoundingClientRect().top + scrollY + s.offsetHeight - innerHeight - 2, behavior: 'instant' }); });
    await page.waitForTimeout(900);
    const green = await page.evaluate(() => document.querySelectorAll('.hhow__leds i.is-green').length);
    if (green !== 5) problems.push(`${run.name}: corridor locks green ${green}/5`);
  }
  await context.close();
}
await browser.close();
console.log(problems.length ? `PROBLEMS:\n${[...new Set(problems)].join('\n')}` : 'no console errors or warnings, no failed requests, no horizontal overflow, checks OK');
