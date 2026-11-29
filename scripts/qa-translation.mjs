/**
 * Visual QA of the Certified Translation & Interpreting page: screenshots while scrolling down, then back up.
 *   node scripts/qa-translation.mjs [outDir] [--only=name-fragment] [--base=http://localhost:4321] [--step=0.6]
 * Needs the dev server (the ?tier= override only exists in dev). Same browser setup as qa-shots (qa-browser.mjs).
 * Keep outDir OUTSIDE the repo. For every run: the entrance, the stage after the first interaction (the particle word),
 * one shot per `step` viewport heights down the whole page, then (with JS) the same way back up (every scene is
 * scrubbed and must reverse). Also checks: the H1 is the plain name, the CTAs go to /contact/?service=translation,
 * no horizontal overflow, the dial buttons (desktop), a hover on a ring word (its language name) and on a field chip
 * (its term pair), and the FAQ opens.
 */
import { launch } from './qa-browser.mjs';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const arg = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const out = args.find((a) => !a.startsWith('--')) ?? 'qa-translation';
const only = arg('only');
const base = arg('base', 'http://localhost:4321');
const step = Number(arg('step', 0.6));
const page_ = 'services/certified-translation/';
mkdirSync(out, { recursive: true });

const desktop = { width: 1440, height: 900 }, phone = { width: 390, height: 844 }, small = { width: 360, height: 740 }, large = { width: 430, height: 932 };
const runs = [
  { name: 'ar-desktop-full', path: `/${page_}?tier=full`, viewport: desktop },
  { name: 'en-desktop-full', path: `/en/${page_}?tier=full`, viewport: desktop },
  { name: 'ar-phone-full', path: `/${page_}?tier=full`, viewport: phone, mobile: true },
  { name: 'en-phone-full', path: `/en/${page_}?tier=full`, viewport: phone, mobile: true },
  { name: 'ar-small-full', path: `/${page_}?tier=full`, viewport: small, mobile: true },
  { name: 'en-small-full', path: `/en/${page_}?tier=full`, viewport: small, mobile: true },
  { name: 'ar-large-full', path: `/${page_}?tier=full`, viewport: large, mobile: true },
  { name: 'en-large-full', path: `/en/${page_}?tier=full`, viewport: large, mobile: true },
  { name: 'ar-small-css', path: `/${page_}?tier=css`, viewport: small, mobile: true },
  { name: 'en-phone-css', path: `/en/${page_}?tier=css`, viewport: phone, mobile: true },
  { name: 'ar-large-css', path: `/${page_}?tier=css`, viewport: large, mobile: true },
  { name: 'en-desktop-css', path: `/en/${page_}?tier=css`, viewport: desktop },
  { name: 'ar-desktop-css', path: `/${page_}?tier=css`, viewport: desktop },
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
  }));
  if (!facts.h1 || !/الترجمة المعتمدة والفورية|Certified Translation & Interpreting/.test(facts.h1)) problems.push(`${run.name}: h1 "${facts.h1}"`);
  if (!facts.ctas.some((h) => h?.endsWith('/contact/?service=translation'))) problems.push(`${run.name}: no CTA to /contact/?service=translation`);
  if (!run.nojs) {
    if (run.mobile) await page.touchscreen.tap(200, 300);
    else { await page.mouse.move(300, 300); await page.mouse.move(900, 420, { steps: 12 }); }     // first interaction → the stage loads; the voice
    await page.waitForTimeout(3600);
    await shot('a1-stage');
    await page.waitForTimeout(3000);
    await shot('a2-idle');
    console.log(`${run.name}: tier ${await page.evaluate(() => document.documentElement.dataset.tier)} · canvas: ${await page.evaluate(() => !!document.querySelector('.stage-canvas.is-on'))}`);
  }
  const vh = run.viewport.height;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const stops = [];
  for (let y = 0; y < height - vh * 0.3; y += vh * step) stops.push(Math.round(y));
  let n = 0;
  for (const y of stops) {
    await scrollTo(y);
    await page.waitForTimeout(run.nojs ? 250 : 1000);
    await shot(`s${String(n++).padStart(2, '0')}`);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 1) problems.push(`${run.name}: horizontal overflow ${overflow}px`);
  if (!run.nojs && !run.reduce) {
    n = 0;
    for (const y of stops.slice().reverse().filter((_, i) => i % 2 === 0)) {
      await scrollTo(y);
      await page.waitForTimeout(900);
      await shot(`u${String(n++).padStart(2, '0')}`);
    }
  }
  if (!run.nojs && !run.mobile) {
    // the dial: a channel button scrolls to its channel
    const dial = await page.$('.dial__ch[data-ch="2"]');
    if (dial && await dial.isVisible()) {
      await dial.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await dial.click();
      await page.waitForTimeout(1600);
      await shot('h-dial');
      const mode = await page.evaluate(() => document.querySelector('.tvoice')?.dataset.mode);
      if (mode !== 'official') problems.push(`${run.name}: dial → mode ${mode}`);
    }
    // a ring word shows its language name
    const word = await page.$('.ring__item:nth-child(3)');
    await word.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await word.focus();
    await page.waitForTimeout(1200);
    await shot('h-ring');
    // a field chip shows its pair
    const chip = await page.$('.chip:nth-child(2)');
    await chip.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await chip.hover();
    await page.waitForTimeout(500);
    await shot('h-chip');
    // the FAQ opens
    const q = await page.$('.tfaq__q button');
    await q.scrollIntoViewIfNeeded();
    await q.click();
    await page.waitForTimeout(700);
    if (await q.getAttribute('aria-expanded') !== 'true') problems.push(`${run.name}: FAQ did not open`);
    await shot('h-faq');
  }
  await context.close();
}
await browser.close();
console.log(problems.length ? `PROBLEMS:\n${[...new Set(problems)].join('\n')}` : 'no console errors or warnings, no failed requests, no horizontal overflow, checks OK');
