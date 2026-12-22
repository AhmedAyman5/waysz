# WaysZ — Project Rules for Claude Code

## What we are building

The marketing website of **WaysZ** at **waysz.org** — a multi-service firm with four areas:
Legal Services · Immigration, Study & Visa · International Exhibitions & Conferences · Software & Technology.

Pages: Home, Services, Service Details (ONE template → many pages), About, Contact. Arabic AND English.

The sister site **WaysZ Visa** (waysz-visa.com) comes LATER as a separate repo. Do not build anything
for it here except links to `site.visaSite`.

Source of truth for structure and copy: `docs/brief/WaysZ-Website-Brief-v2.pdf`.
Sections are numbered (e.g. "1.4 Why WaysZ"); use the same numbers in comments, TODOs and commits.
The brief is Arabic; write the English version as a faithful, natural translation (flag doubtful
terms in the PR description). Never invent services, numbers, claims, clients or testimonials.
CLIENT DECISION (final): WaysZ offers every service in the brief. Items marked «مقترح» there are built as
normal services: no label, no flag, no `proposed` field.

## Quality policy (client decision — final)

**Every visitor gets the same full experience at the highest quality, on every device. No exceptions.**

- Any browser with WebGL2 gets the full scene on every page: all acts, all effects, the same materials, shaders,
  geometry, particle counts and post-processing. No capability tiers: never branch on cores, memory, GPU name,
  screen size / "mobile", `navigator.connection.saveData` or battery.
- No `prefers-reduced-motion` branches anywhere (scenes, globals, media toolkit, boot script, CSS) and **no
  visitor-facing motion / quality toggle**. Videos autoplay, sequences scrub, Lottie plays, Lenis and the cursor
  run for everyone.
- The **css fallback** (posters / stills instead of the canvas) exists ONLY when WebGL2 is unavailable or the
  context is lost. Even then every GSAP / ScrollTrigger animation, Lenis, the cursor and all scroll scenes run.
- Smoothness is protected ONLY by the stage's **dynamic render scale** (`src/motion/stage/stage.ts`: canvas pixel
  ratio between `min(devicePixelRatio, 1.5)` and 0.75, lowered only when that measurably speeds frames up).
  Never by drawing less, never by falling back to css.
- Allowed differences are input and size, not quality: pointer-only effects (cursor, depth, magnetic, spotlight)
  need a mouse; responsive image / video / sequence sizes per screen width are the same look at the right size.
- The no-JS version stays (content readable without JavaScript).
- **Every new page, scene, 3D act and effect must be built this way.** Do not add an `env.reduce`, a tier, a
  `setQuality`, or a "lite" path.

## Visual direction (most important)

**Cinematic, Apple-product-page level.** The pages are built from REAL footage and photos plus
scroll-driven motion and a real-time WebGL layer.
**The goal on every page is a jaw-dropping, Awwwards-level experience.**

**Creative freedom:** you are free to source your own photos, videos, 3D models, textures and animations, and
to create your own animations, shaders and 3D, whenever it makes the site more impressive — no need to ask
first. Only rule: external files come from a source with a clear free license (the approved list in "Media")
and get a row in `docs/media-credits.md`.
The Home page concept ("Six Films, One Mark": six real films, one per main service, that slide together into the WaysZ mark)
is in `docs/home-creative-treatment.md`. **Home shows only real footage and real photos** (client decision: no modelled
buildings, props, vehicles or landscapes, nothing that could be mistaken for a game or a cartoon), and no travel bias:
planes and airports appear only in the Immigration panel / card and the WaysZ Visa band.

- full-screen background video, scroll-scrubbed image sequences (video → frames on a canvas),
  media that expands to full screen, sticky full-bleed media cards, huge staged typography,
- small moments (icons, stamps, route planes): our own inline SVG animated with GSAP, or a Lottie (sourced or
  our own) when it matches the premium, cinematic look (recolored to our tokens if needed),
- background layers that move with the mouse (depth), and a plane-shaped cursor on desktop,
- a 3D layer (three.js + custom GLSL) that puts the footage inside one WebGL stage: shader clouds the camera
  flies through, sun glow / god rays, grain, vignette. Every visitor with WebGL gets it in full (Quality policy);
  every scene also works without WebGL (the css fallback).
- The logo "Take-off" intro (preloader) stays as it is.
  Reuse what exists when it is good enough; source or create something new when that is more impressive.
  Trust and clarity still matter (legal audience): motion never hides content or slows reading.

## Stack (do not change without asking)

- **Astro 7**, static output, `.astro` components only (no React/Vue/Svelte/Tailwind).
- **Vanilla TypeScript**. **GSAP 3** + **Lenis**. All GSAP plugins are allowed (ScrollTrigger, SplitText, Flip,
  MotionPath, DrawSVG, MorphSVG, Observer, InertiaPlugin, CustomEase, ScrambleText). ScrambleText on Latin
  text only — never on Arabic. Register only the plugins a page really uses.
- **three.js** for 3D, with its addons from `three/examples/jsm` (GLTFLoader, DRACOLoader, EffectComposer,
  passes) and custom GLSL where it looks better than stock materials. Always through the shared stage in
  `src/motion/stage/` (one renderer per page, lazy-loaded, dynamic render scale) — never a second renderer.
- **lottie-web** for Lottie animations (lazy-loaded only on pages that use it).
- **Plain CSS** with tokens from `src/styles/tokens.css`.
- Font: **Almarai** (Arabic + Latin), self-hosted via `@fontsource/almarai`. Weights 400 / 700 / 800 only —
  use the `--weight-*` tokens, never 500 or 600.
- **Node ≥ 22.23.4**. Approved dependencies: astro, gsap, lenis, three, lottie-web, @fontsource/almarai,
  @astrojs/sitemap. Dev only: playwright (visual QA scripts in `scripts/`), @types/three (types for three).
  Ask before adding ANY other dependency, with a one-line reason (no AOS, anime.js, Barba, Swiper…).

## Commands

```bash
npm install        # once after cloning
npm run dev        # http://localhost:4321  ·  Motion Lab: /dev/motion-lab/  ·  English: /en/dev/motion-lab/
npm run check      # TypeScript + Astro diagnostics — must be 0 errors before every PR
npm run build      # → dist/  (what we upload to the hosting)
npm run preview    # serve dist/ locally to test the production build

# Visual QA (Playwright, uses your installed Chrome). Dev only: force WebGL on/off with ?tier=full|css
node scripts/qa-shots.mjs <outDir>     # screenshots while scrolling: AR/EN · desktop/phone/360 · WebGL + css fallback · OS reduce-motion ON (must change nothing) · no JS
node scripts/qa-policy.mjs             # quality policy on the production preview: reduce-motion + saveData + CPU 4× + 30 fps cap → full scene everywhere
node scripts/qa-weight.mjs             # page weight of the production preview (run `npm run preview -- --port 4322` first)
node scripts/qa-fps.mjs <url> 4        # scroll frame times with CPU throttling 4x (whole page)
# No Google Chrome on the machine (e.g. Linux)? Point the scripts at any Chromium:
#   QA_CHROME=~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome node scripts/qa-shots.mjs out/
```

## Structure

```
waysz/
├─ CLAUDE.md · README.md · astro.config.mjs · package.json
├─ .claude/skills/waysz-motion/   SKILL.md (motion rules + API) · reference.md (scenes + page storyboard)
├─ .claude/skills/waysz-media/    SKILL.md (sources, licenses, ffmpeg recipes, budgets, credits)
├─ docs/brief/                    the approved brief (PDF)
├─ docs/home-creative-treatment.md  Home concept + storyboard v2 (§1.1–1.8)
├─ scripts/                       Playwright QA: qa-shots · qa-policy · qa-immigration · qa-software · qa-legal · qa-events · qa-services · qa-translation · qa-hotels · qa-weight · qa-fps (+ qa-browser: shared launch)
│                                 data/media builds: build-borders (globe borders) · build-word-clouds (greeting point clouds) · render-home-films (Home's films: a slow camera through real photos) · render-globe-still · render-scales-still · render-gala-still · render-sky-still · render-words-still · render-hotel-stills · render-software-stills
├─ docs/media-credits.md          one row per media file we ship (source, author, license)
├─ media-inbox/                   RAW downloads before optimizing — gitignored, never shipped
├─ public/
│  ├─ media/video/                optimized background videos (mp4 + webm + poster)
│  ├─ media/seq/<name>/           image sequences (frame_0001.webp …) — none shipped at the moment (the toolkit stays)
│  ├─ media/lottie/               Lottie JSON files
│  ├─ media/img/                  images loaded by JS only (e.g. cloud layers of the css tier)
│  ├─ media/geo/                  country borders of the globe (TopoJSON, built by scripts/build-borders.mjs)
│  ├─ media/words/                pre-baked greeting point clouds (scripts/build-word-clouds.mjs) + their css-tier stills
│  └─ .htaccess · contact.php (the form → info@waysz.org) · favicon.svg · robots.txt
└─ src/
   ├─ assets/media/               photos (optimized by Astro <Image>)
   ├─ assets/logo/waysz-mark.svg  TEMP logo (parts are classes — see "Logo")
   ├─ components/                 Header · Footer · Logo · Preloader · FlightRail · WhatsAppFloat · TodoSection
   │                              + BgVideo · ImageSequence · Lottie · CursorPlane (media toolkit)
   ├─ content/services/*.json     one file per service (AR + EN)
   ├─ content.config.ts           schema of a service
   ├─ data/countries.json         selectable countries of the globe (built with the borders)
   ├─ data/services.ts            the services' cards (order, card text of services without a detail file) + area intros — read by Services + group pages;
   │                              AREAS (the four) + MAIN_SERVICES (header panel, footer, Home §1.3) — see "Content model"
   ├─ i18n/                       ar.json · en.json (same keys) · index.ts helpers
   ├─ layouts/BaseLayout.astro    <html lang dir>, SEO, boot script, header/footer, cursor, motion init
   ├─ lib/                        forms.ts · site.ts (client data) · borders.ts (decodes the borders, country at a point) · countries.ts (destination names)
   ├─ motion/                     index.ts · config.ts · smooth-scroll.ts · globals/ · scenes/
   │  ├─ code-glyphs.ts           decorative code blocks: split into characters, measure where each one sits
   │  └─ stage/                   3D layer: stage.ts (renderer + render scale) · tier.ts (WebGL or css) · bridge.ts · acts/ (films (Home: glass over the six films, the mark from the logo's own paths) · explore (+ globe helpers) · glyphs · justice · gala · sky · words · hotel = hotel.ts + its worlds hotel-model · hotel-lobby · hotel-resort · hotel-corridor · hotel-chandelier · hotel-key, shared hotel-kit (contract, lens, handheld camera)) · robot + device (Software page: the AI robot, the app device; shared studio.ts: one target, env, finish pass, warm-up) · shaders/ (films.glsl.ts: Home's glass panels and mark · door.glsl.ts: the revolving door of the hotel · hotel.glsl.ts: the hotel lens + worlds of part 1 · hotel-day.glsl.ts: resort sky + sea · hotel-suite.glsl.ts: corridor shell + crystals · robot / device / studio.glsl.ts: the Software page's robot, device and their finish pass)
   ├─ pages/                      THIN wrappers only (AR at /, EN under /en/)
   ├─ styles/                     tokens.css · base.css
   └─ views/                      real page content (HomePage, ServicesPage, TranslationPage, …, MotionLab)
      ├─ home/                      one file per Home section: Films (hero wall + the mark) · About · Areas · Request · Why · How · Visa · Call (+ copy.ts); Cta = the runway call of other pages
      ├─ immigration/             sections of the Immigration group page: Hero · Journey · Services · Explore
      ├─ software/                sections of the Software group page: Hero · Services · Ai (the robot) · Mobile (the app device) · Process · Missing (+ Code: a block of decorative code, copy.ts: copy of Ai + Mobile)
      ├─ legal/                   sections of the Legal group page: Hero · Services · Help · Why · How · Faq · Consult
      ├─ events/                  sections of the Exhibitions & Conferences group page: Hero · Services · Expo · Arrivals · Register · Interpret · Types · Roof · How · Faq · Consult
      ├─ services/                sections of the Services page: Hero · Directory (tabs + four areas + 30 cards) · Unite (+ emblems.ts)
      ├─ about/                   sections of the About page: Hero · Story · Vision · Values · Areas · Hotels · Leader · Moments · Visa · Call (+ copy.ts)
      ├─ translation/             sections of the Certified Translation & Interpreting page (a main service): Hero · Crafts · Documents · Voice · Fields · Languages · More · How · Why · Faq · Call (+ copy.ts, page.css)
      └─ hotels/                  sections of the Hotel Management & Operation page (the sixth main service): Hero · Own · Properties · Departments (the elevator) · Stages (the resort's day) · How (the key-card corridor) · Gains (the crystal chandelier) · Report (the owner's folio) · Team (the concierge's key rack) · Faq (stationery + seal) · Call (the golden key + the reception bell) (+ copy.ts, page.css)
                                  four stage hosts drawn by act `hotel`: .hstory (1–3) · Stages · .hsuite (6–7) · Call; scenes hotels-* (+ hotels-shared.ts: helpers, not a scene)
```

## Pages & languages

- Arabic is the default (RTL) at `/`, English (LTR) at `/en/`. Configured in `astro.config.mjs`.
- A page is written ONCE in `src/views/XPage.astro` with a `lang` prop. Two thin wrappers render it:
  `src/pages/about.astro` → `<AboutPage lang="ar" />` and `src/pages/en/about.astro` → `<AboutPage lang="en" />`.
- **No hard-coded UI text in components.** UI strings: `src/i18n/ar.json` + `en.json` (identical keys).
  Use `const t = useTranslations(lang)`. Page-specific long copy may live in the view as `{ ar, en }`.
- Links: `localizePath('/services/', lang)`. Language switch: `switchLangPath(Astro.url.pathname, to)`.
- URLs end with `/` (`trailingSlash: 'always'`). Slugs are English for both languages.

## Content model — one template, many pages

- `src/content/services/<slug>.json` — the file name is the slug. Shape in `src/content.config.ts`.
- `src/pages/services/[slug].astro` and `src/pages/en/services/[slug].astro` generate every service page
  through `src/views/ServiceDetailPage.astro`. NEVER hand-write a page per service.
- A service GROUP may have its own page (brief §2.x): `/services/legal-services/` (`src/views/LegalPage.astro`),
  `/services/immigration-study-visa/` (`src/views/ImmigrationPage.astro`), `/services/exhibitions-conferences/`
  (`src/views/EventsPage.astro`) and `/services/software-technology/` (`src/views/SoftwarePage.astro`) are static
  routes and win over `[slug]`; never name a service file like a group page.
  Its cards link to `/services/<slug>/` only when that service file exists (or the service has a static page: `route`).
- `AREAS` (src/data/services.ts) = the four brief areas. They drive the Services page tabs and the sky constellations —
  never add to it. `MAIN_SERVICES` = the four areas + the main services with their own page (Certified Translation &
  Interpreting, Hotel Management & Operation); it drives the header mega panel, the footer list and Home §1.3. On the Services page a main
  service appears as a card only (no star in the sky).
- **Adding a main service**: one entry in `MAIN_SERVICES` + one in `DEST` in `src/views/home/Areas.astro` (copy + icon)
  + its film (panel of the hero, door of the call, card on hover: `public/media/video/home/<key>{,-m,-wide}`, built with
  `scripts/render-home-films.mjs`) and its card in `SHOT` of the same file (photo + small links); the wall, the mark and the
  doors are laid out for six (`N` in `scenes/films.ts`, `uRect[6]` in the shader) + i18n name and line (`areas.<key>`, `nav.areaLine.<key>`) + a colour token
  (`--color-area-<key>`) + an emblem in `src/views/services/emblems.ts` + its own static route + view
  (`/services/<slug>/`) + a contact option (form select, `contact.php` allow-list, email subject) + a row in
  `scripts/qa-policy.mjs`.

## Media (real footage, photos, Lottie)

- Read the **waysz-media** skill before adding ANY image, video, sequence or Lottie file.
- Source freely (photos, videos, 3D models, textures, animations) — from clearly free-licensed sources only: Pexels, Unsplash, Pixabay, Mixkit (Free License clips only), LottieFiles
  (free animations), Poly Haven (CC0 HDRIs/textures/models), Kenney (CC0), NASA imagery (public domain),
  Sketchfab models only if CC0 or CC-BY (credit CC-BY). Download into `media-inbox/` first, then optimize.
  Every shipped file gets a row in `docs/media-credits.md`. No file without a known source.
- Never ship raw downloads: optimize first (recipes in waysz-media). Raw files stay in `media-inbox/`.
- No airline liveries/logos, no visible brands, no identifiable faces in hero roles or implying endorsement,
  no recognizable national passport / flag / country name, nothing showing people in a bad light.
- Every video has a poster image; every image has width/height and meaningful `alt` (empty `alt=""` if decorative).

## RTL rules (critical)

- Logical CSS only: `margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `text-align: start`,
  `border-inline-*`. Never `left/right` for layout.
- Directional icons get `class="icon-dir"` (flips in RTL). **Logos never flip.** Photos/videos never flip
  (text or signs inside them would mirror).
- JS: horizontal motion × `env.dir` (see waysz-motion).
- **Never split Arabic text into characters** (breaks letter joining). Words or lines only.
- Decorative code (Software page) is always LTR: `dir="ltr"`, never mirrored, horizontal motion NOT × `env.dir`,
  `aria-hidden`, system monospace stack, and our own text (no copied code, product names, URLs or secrets).
  Splitting Latin code into characters is fine.
- Emails, phones, Latin names inside Arabic text: `<bdi>`. Phone/email inputs: `dir="ltr"`.

## Design rules

- Components use **semantic tokens only** (`var(--color-brand)`, `var(--color-accent)`, …). Never raw hex,
  never primitives (`--midnight-800`). The palette is TEMPORARY; the real one replaces LAYER 1 only.
- Text over video/photos always sits on a dark gradient overlay so it passes contrast (AA).
- Dark sections: `class="theme-dark"`; a light island inside one (e.g. the boarding pass): `class="theme-light"`.
  One font family (Almarai); hierarchy via size and weight.
- Avoid template tells: accenting one word of a headline in another color, ALL-CAPS eyebrow labels,
  numbered markers on content that is not a sequence, "→" appended to every link, identical cards everywhere.
- Mobile-first. Breakpoints 640 / 1024 / 1440. Always test at 360px.
- Hero buttons: the first screen shows the title, the lead and the main buttons at every common size (desktop
  1366×768 → 2560×1440, tablet, 360px phone). A button is never faded, covered or made unclickable while it is on
  screen; hero text leaves by moving with the scroll, not by fading.
- Component CSS in the component `<style>` (scoped). Global CSS only in `src/styles`.

## Mobile is first-class

- Phones get exactly the same care as large screens. Design and build every section for phones (360–430 px portrait)
  as its own layout, not a shrunk desktop: hierarchy, spacing, tap targets ≥ 44 px, readable text, decorative
  elements re-positioned for the stacked layout.
- Anything decorative or absolutely positioned (lines, seals, connectors, dials, labels on 3D) must be checked on
  phones in BOTH directions (AR RTL and EN LTR). Centring must be direction-neutral (auto margins, grid / flex
  centring, `inset-inline: 0` + `margin-inline: auto`), never a physical offset that one direction resets.
- QA for every page / section includes real phone widths 360, 390 and 430 px portrait in AR + EN, and the result is
  looked at, not only measured: the screenshots are reviewed one by one.

## Logo

- `src/assets/logo/waysz-mark.svg` is TEMPORARY (traced). Parts are classes: `.mark-wing-left`,
  `.mark-wing-right`, `.mark-plane`, and the invisible motion guide `.mark-road`.
- Always render it with `<Logo />`. Colors: `--logo-mark`, `--logo-plane`.
- When the final logo arrives: keep the same class names and re-measure `LOGO` in `src/motion/config.ts`.

## Animation — read before ANY motion work

- Use the project skill **waysz-motion** (+ **waysz-media** for media) and the installed **gsap-skills**.
- Working examples of the basic scenes and attributes live in the Motion Lab (`src/views/MotionLab.astro`).
  The Home page is built directly in `src/views/HomePage.astro` (the Motion Lab is not required for it);
  for other pages, add a new technique to the Motion Lab first. New scenes, shaders and 3D acts of your own
  are welcome whenever they make the page more impressive (see "Creative freedom").
- Home may use up to **3 pinned scenes** (other pages: 2), as long as scrolling stays smooth. As built, Home has
  NO pin: the films, "one request", "how" and the closing doors are held with CSS `position: sticky` + a scrubbed
  ScrollTrigger — prefer that whenever a scene only needs to hold the screen.
- Content that a scroll state hides (stacked cards, waiting steps) is faded with `opacity`, never
  `visibility`/`autoAlpha`, so screen readers and keyboard focus still reach it; dimmed text stays ≥ AA contrast.
- 3D follows the **Quality policy**: two states only — `full` (WebGL2: the full scene, every device) and `css`
  (no WebGL2 or context lost: plain video + CSS layers / posters, all GSAP scenes still run). The only runtime
  adaptation is the stage's dynamic render scale. The HTML underneath is always complete (LCP, no-JS, no-WebGL).
- The shared renderer has no depth buffer. Solid 3D models (the scales of the Legal page) are drawn by their act into
  its own render target in `prerender` and finished by one full-screen pass — never a second renderer.
- LCP: a still that does not fill the screen is a foreground image and becomes the LCP (slow). Phones get a
  full-screen still behind the text (like the video posters), so the text is the largest paint.
- No `<ClientRouter />`: page transitions are native CSS view transitions (styles in base.css, the opt-in inline in
  BaseLayout's `<head>`).

## Forms (contact.php on the hosting)

- Contract in `src/lib/forms.ts`. Messages from the brief §05 (`t.form`). Show `t.form.consent` under every form.
- Destination (team decision): `public/contact.php` — plain PHP on the cPanel hosting, validates again, honeypot
  (`_gotcha`) + minimum fill time (`_started`), sends ONE email with PHP `mail()` to info@waysz.org, answers JSON
  `{ok}`. `forms.ts` posts to `/contact.php` on the real site and SIMULATES the send on localhost and `*.vercel.app`
  (PHP does not run there). No third-party form provider.

## Client data

- Phone, WhatsApp, address, hours, emails live ONLY in `src/lib/site.ts`. Never invent them.

## Deploy (Namecheap — Stellar Plus, cPanel)

- `npm run build` → upload the CONTENTS of `dist/` into `public_html/`. `.htaccess` is included.

## Definition of Done (every page / section)

- `npm run check` → 0 errors. No console errors.
- Works in Arabic AND English, desktop AND 360px mobile, with JS OFF, and in the no-WebGL fallback (`?tier=css`).
- Quality policy holds: `node scripts/qa-policy.mjs` passes (OS reduce-motion, saveData, CPU 4×, 30 fps cap →
  tier `full`, the canvas draws, every scene runs; only the render scale may drop).
- Media: initial page weight ≤ 4 MB on desktop / ≤ 2 MB on mobile; nothing below the fold loads early.
- Lighthouse mobile: Performance ≥ 75 · Accessibility ≥ 95 · SEO ≥ 95. LCP ≤ 2.5s (hard rule).
- Smooth: no dropped frames while scrolling with DevTools CPU throttling 4× on the scrubbed sections.

## Astro 7 gotchas

- Whitespace is stripped JSX-style: write `{" "}` where a space between inline elements matters.
- `<script>` in `.astro` is bundled and runs once per page load. `is:inline` only for the boot script.
- Typing DOM lookups in TS: `root.querySelector<SVGPathElement>('.x')!`.

## Team workflow

- One branch per task: `feat/home-hero`, `feat/services-page`, … Small PRs, one review, then merge.
- Shared files (`src/styles`, `src/motion`, `src/components`, `src/i18n`, layouts, `CLAUDE.md`, skills)
  have one owner at a time — announce in the group before editing.
- Before building a section: read its brief section, its storyboard row in waysz-motion `reference.md`,
  and the matching Motion Lab example. Replace the section's `<TodoSection>`.

## Finishing a task (every session)

- Never commit or push: Ahmed reviews the changes and commits himself.
- Never end your turn while a background job, shell or agent you started is still running: wait for it.
- End a task ONLY when everything is done and all checks have run.
- Start the final message with the line `FINISHED`, then the report, then ONE suggested commit message
  (conventional style, e.g. `fix(services): …`).
- If something cannot be finished, start the final message with `NOT FINISHED —` and say exactly what is left.
- Time-box polishing: if a performance or visual target is still not met after two honest attempts, stop, keep what works, report it in one line and finish. Never ask the developer questions mid-task; decide sensibly and list decisions in the report.

## Working style (Ahmed's rule — always)

- Work like a senior developer who owns the task: pick the standard, simplest solution that fully meets the goal
  and get it done. Never stop to ask the developer; decide sensibly and list the decisions in the report.
- Stay inside the task's scope: no refactors, extra features, new abstractions, new tooling or "while I'm here"
  changes that the prompt did not ask for.
- QA in proportion to the change. A small fix: npm run check + npm run build + a quick look at the affected pages
  only. The full Playwright suites (qa-shots, qa-policy, the page QA scripts) only for new pages, new scenes or
  changes to shared motion / stage code.
- Never write measuring scripts or extra tooling to prove a trivial change.
