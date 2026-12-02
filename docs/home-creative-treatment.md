# WaysZ Home — Creative Treatment ("The City of Ways" / «مدينة الطرق»)

Status: **built 2026-12-02** (branch `feat/home-city-of-ways`). Replaces "The Journey" (one continuous flight, 2026-11-12),
which made visitors think WaysZ is only a travel company. Covers the whole Home page (brief §1.1–1.8).
The Home CONTENT is unchanged — every text, link, button, the section order and the six main services
(`MAIN_SERVICES`); only the motion, the 3D and the media change. §9 lists the measurements.

## 1 · The idea in one paragraph

The headline already says it: «طرق متعددة.. ووجهة واحدة لكل ما تحتاجه» — *Many ways. One destination.* The page makes that
sentence literal. A dreamlike city at dusk, seen from the air, built in the shape of the WaysZ mark: its two wings are two
districts full of light, the road of the logo is the city's grand boulevard, and every road of light in the city flows to
one hub at the end of that boulevard — WaysZ. Six landmarks stand in the city, one per main service, each lit in its
service's own colour. The visitor descends along the boulevard to the hub, is guided down one road to a destination, visits
the six landmarks one by one, and at the end the camera rises high above the city and the visitor sees what the city was
all along: the WaysZ mark, drawn in roads of light — and the plane of the logo lifts off the hub as its last stroke.

**One visual language:** a single real-time WebGL world (act `city`): real-looking materials and light (stone, glass,
asphalt, warm windows, cool moonlight, fog), a touch of magic (roads that flow like rivers of light, letters and code that
fly, scales made of light), film finish (bloom from the image's own mip levels, filmic grade, vignette, grain). Navy
(`--color-bg` on `theme-dark`) is the night, amber (`--color-accent`) the hub and the mark's plane, `--logo-mark` light the
mark's outline roads, and each district glows in its token `--color-area-<key>`. Nothing is cartoonish, nothing bounces:
the camera moves like a crane / drone, slow and heavy. **No words in 3D:** every word stays DOM, over a scrim (AA).

## 2 · The city (one plan, generated from the logo)

The plan is computed from the logo's own SVG paths (`src/assets/logo/waysz-mark.svg`, the same file `<Logo />` renders),
so the final logo can replace the temporary one and the city follows (re-check the district spots then).
SVG units → world: `X = (x − 640) · 0.1`, `Z = (y − 481.5) · 0.1` (the mark is ≈ 75 × 54 units; the camera looks north,
so the city is never mirrored — in RTL only the DOM text changes sides).

| Part | What it is | Built from |
| ---- | ---------- | ---------- |
| Two wing districts | `.mark-wing-left` / `.mark-wing-right` filled with city: ~2 600 buildings with lit windows, a dim street grid on the ground | a mask canvas drawn with `Path2D(d)`; one instanced mesh for the buildings; the ground shader |
| Outline roads | the outlines of both wings = promenades of light (calm until the finale, then they draw the mark) | ribbons from `getPointAtLength` samples |
| The boulevard | `.mark-road` (the logo's road) = the grand avenue through the gap between the wings, from the south edge to the hub | ribbon, brightest traffic |
| Traffic | white headlights flowing **toward the hub** on every road, dim red tail-lights the other way, street lamps | in the road shader (distance-to-hub per vertex), no CPU |
| The hub (WaysZ) | the plaza at the end of the boulevard, under the logo's plane: rings of amber light + a beacon | rings + additive beam |
| The plane of the mark | drawn in amber light above the hub ONLY in the finale (it completes the logo) | ribbon outline of `.mark-plane` |
| Six landmarks | one per `MAIN_SERVICES` entry, each in its district colour (table §3, row 1.3) | primitives merged into ONE mesh + a few animated parts |
| Sky, land, fog | dusk-to-night sky with stars and an afterglow; dark land with far scattered lights beyond the city; distance fog | sky dome shader, ground shader |

District spots (SVG units, as built in `city-plan.ts`): legal (372, 404) · travel (428, 584) + runway along the lower-left
edge (468, 670) → (334, 546) · events (650, 388) · software (858, 456) · translation (942, 552) · hotels (790, 640) ·
hub (904, 334).

## 3 · Storyboard (scroll)

| § | Section | What the visitor sees | Media / tech | Hold |
| - | ------- | --------------------- | ------------ | ---- |
| — | Intro (preloader, first visit per session) | On the night colour, six lines of light arrive from six directions — one per main service, in its colour — and each traces a part of the WaysZ mark (the two wings in two strokes each, the road, the plane); the mark fills in (`--logo-mark` wings, `--logo-plane` plane), the lines fade into it, the curtain lifts onto the hero. ≈ 2.3 s. Same `<Logo />`, same class names, `LOGO` untouched. | `preloader` scene: DrawSVG on runtime polylines sampled from the mark's own paths; no WebGL | — |
| 1.2 | Hero | The City of Ways from the air at dusk: the two lit districts, roads of light streaming to the hub, its beacon, the six landmarks glowing in their colours; a slow drone drift; on desktop the pointer moves the camera in depth. Title / lead / buttons exactly as before, bottom-start over a scrim; title words rise from a mask; lead + buttons painted at once (LCP) and leave by **moving** with the scroll. | act `city` (one sticky stage host behind §1.2–1.6) · css tier / no JS / first paint: our still `city-aerial(-m).webp` | none (100svh) |
| 1.2b | The Journey (3 captions) | The camera descends along the boulevard toward the hub. Caption 1 (a multi-service firm): every road flows to the hub. Caption 2 (we listen first): the hub pulses — rings of light, the beacon brightens. Caption 3 (we guide you … until it's done): one road lights up from the hub, the camera turns to follow it, and a light travels the whole road to its destination (the courthouse), which flares. | `city-journey` (sticky + scrub, captions take turns by opacity) → `city.journey/listen/guide/travel` | sticky 300lvh |
| 1.3 | «مجالات خدماتنا» (six main services) | The title over the city, then the camera flies to each district in turn and rests there while its card (same icon, name, text, link) reads beside it. Signature moments: **legal** — a colonnaded courthouse, scales of light above it swing and come to balance · **immigration, study & visa** — a terminal and control tower, the runway lights run, an aircraft light (the only plane on the page, small) rolls and climbs away · **exhibitions & conferences** — a ribbed exhibition dome, its spotlights switch on and sweep · **software & technology** — a glass tower carrying lines of code on its facades, streams of code-light rising through it and spiralling above its crown (the biggest moment: our own field) · **certified translation & interpreting** — two towers joined by a sky bridge, Arabic letters cross one way and turn into Latin letters, Latin the other way into Arabic · **hotel management & operation** — a grand hotel whose windows light up floor by floor, its revolving door turning under a warm canopy. Each district stays lit once visited. | `areas` (sticky + scrub, `MAIN_SERVICES`) → `city.tour` + `city.sides` (the landmark is framed on the side away from the text; phones: above the text) · css tier / no JS: our still per district `city-<key>.webp` | sticky (n + 0.4) × 90vh |
| 1.4 | Why WaysZ | Calm: the camera on a high, slow orbit; the network as a quiet, darker backdrop. The heading by words, the six reasons with their own icon movements (unchanged icons). | `city-why` (wide: sticky; small: the reasons scroll over the held backdrop) | sticky 340vh (wide) |
| 1.5 | How we work | The camera looks down the boulevard; a light travels it and stops at four stations of light — the four steps light up one by one (the HTML line under the steps carries the same light, not a plane). | `city-how` → `city.how` (0…3) | sticky 360vh (wide) |
| 1.6 | CTA | The camera rises high above the city and turns to look straight down: the road network is the WaysZ mark — the outline roads brighten to full, the boulevard flows, and the plane of the logo draws itself in amber light at the hub. The headline rises by words, the consultation button is magnetic. | `city-call` (Home's variant of `Cta.astro`: `backdrop="city"`; other pages keep their runway) → `city.reveal`, `city.box` (the mark is framed into the `.cta__mark` box) · css tier / no JS: `city-mark(-m).webp` | sticky 200lvh |
| 1.7 | WaysZ Visa | **Unchanged** (boarding pass in a terminal at sunset). | `boarding-pass` | — |
| 1.8 | Footer | Unchanged (`footer-landing`). | — | — |

Pins: none. Every hold is CSS `position: sticky` + a scrubbed ScrollTrigger (Home may use 3 pins, uses 0).

## 4 · Tech

- **One act `city`** (`src/motion/stage/acts/city.ts`, plan in `city-plan.ts`, landmarks in `city-landmarks.ts`, GLSL in
  `shaders/city.glsl.ts`) through the shared stage: ONE sticky host (`.city__stage`) behind §1.2–1.6, like the Legal page.
- The world draws into the act's own render target (depth, 4× MSAA, half float, mipmaps) in `prerender`; the act's
  `scene` is one full-screen finish pass: bloom from the target's mip chain (no extra pass), filmic grade, vignette, grain.
  No shadow maps, no post chain.
- Scenes own scroll and talk to the act only through `bridge.city` (no three import): `city-thread` (the host: film
  position from the sections' geometry, css-tier stills, dev stills), `city-hero`, `city-journey`, `areas`, `city-why`,
  `city-how`, `city-call`. The camera is a pure function of those values (eased), so everything reverses.
- **No stutter:** the act is built in idle slices (`breathe()`), and `prepare(renderer)` compiles every program with the
  act's render target bound, uploads every texture (`initTexture`) and draws the whole world once into a 1 × 1 target —
  every buffer is on the GPU before the canvas is shown. Nothing compiles or uploads while scrolling.
- Instancing everywhere: buildings (1 draw), every point light of the city — runway, aircraft, beacons, lamps, motes —
  (1 draw, billboards), glyphs — code + letters — (1 draw), beams / spotlight cones (1 draw), roads (1 draw), landmark
  solids merged (1 draw). All motion (traffic, glyph streams, aircraft path, spotlights sweep, door, halo) in shaders.
- Lazy: three.js + the act load on the visitor's first interaction (pointer, touch, wheel, key, scroll), after the hero
  text is on screen. Until the canvas draws, the aerial still is the picture.

## 5 · Quality policy, tiers, phones

| State | Who | What they get |
| ----- | --- | ------------- |
| **full** | every browser with WebGL2 | the whole city, every effect, on every device; only the stage's render scale adapts |
| **css** | no WebGL2 / context lost | our stills: aerial (behind hero, journey, why, how), one still per district (§1.3), the mark (§1.6); every GSAP scene, Lenis, cursor still run |
| no JS | JavaScript off | aerial still behind the page, captions / cards / reasons / steps in plain flow, the district stills on the cards, the mark still on the CTA |

Phones get a **portrait framing**, not less: the camera widens and lifts the city above the text (lens shift), the
landmarks sit in the upper half while the card reads below, the mark is framed into the box above the headline.
Pointer depth (desktop) needs a mouse; touch gets the same drone drift.

## 6 · Media

No stock media on Home §1.2–1.6 any more. Everything is generated in code (no textures but two small canvases: the mark
mask and a glyph atlas). Stills for the css tier / no JS are renders of our own act: `npm run dev`, then
`node scripts/render-city-stills.mjs` (dev URL `?city=aerial|legal|travel|events|software|translation|hotels|mark`).

Removed with the flight (only Home used them): the hero clouds video, the take-off frame sequence, the two cloud photo
layers, the globe still, the §1.3 translation photo, the §1.4 dusk photo, the acts `flight`, `wipe` (and their shaders),
the Home globe act, the scenes `hero-takeoff`, `globe-route`, `media-reveal`. Kept because other pages use them: `BgVideo`
(Immigration, Software), `ImageSequence` + `image-sequence` (media toolkit), `globe.glsl` + the globe helpers (Immigration
explore), `door.glsl` (Hotels), the photos the service pages and the hotels page still show, `Cta` + `approach` (Software,
Immigration, Services), `Visa` (Immigration).

## 7 · Budgets

| Budget | Target |
| ------ | ------ |
| Draw calls (whole frame) | ≤ 80 |
| Act chunk (city + plan + landmarks + shaders, three excluded) | ≤ 70 KB gzip |
| Initial weight (no interaction), desktop and mobile | ≤ 1.5 MB — the 3D loads after the first interaction |
| Lighthouse mobile | Performance ≥ 90 · Accessibility ≥ 95 · SEO ≥ 95 · LCP ≤ 2.5 s (the hero lead is the LCP) |
| Scroll with CPU 4× | no long frames on the sticky scenes |
| Stills | aerial ≤ 220 KB desktop / ≤ 130 KB mobile; district + mark stills lazy, css tier / no JS only |

## 8 · Accessibility and content safety

- Canvas and stills `aria-hidden`; every word is DOM over a scrim; the captions and cards that scroll hides are faded with
  `opacity` (never `visibility`), so screen readers and keyboard focus reach them; a focused link scrolls its card into place.
- Arabic split by words only. Horizontal DOM motion × `env.dir`; the city, the mark and the logo never mirror.
- The glyphs are decorative: single letters and code-like marks (our own), no words, no product names.
- Every visitor gets the full motion (quality policy); the preloader plays for everyone on a first visit.

## 9 · As built — measurements

Measured on 2026-12-02 against the production preview (Linux, Playwright Chromium, real GPU through ANGLE-GL).

| Budget | Target | As built |
| ------ | ------ | -------- |
| Draw calls | ≤ 80 | 12 per frame: 11 world meshes (sky, ground, instanced buildings, merged landmarks, scale beam + 2 pans, road ribbons, light billboards, searchlight cones, glyphs) + 1 finish pass (bloom from the target's mip chain) |
| Act chunk (three excluded) | ≤ 70 KB gzip | 20.8 KB gzip (`city.*.js`, 55.6 KB raw) + `city-thread` 0.9 KB |
| Initial weight, no interaction | ≤ 1.5 MB | AR 355 KB desktop / 388 KB mobile · EN 289 / 322 KB. After the first interaction (three + the act) ≈ 0.53 MB; after a full scroll ≈ 0.6 MB (the flight shipped several MB of video + frames) |
| Lighthouse mobile | Perf ≥ 90 · A11y ≥ 95 · SEO ≥ 95 · LCP ≤ 2.5 s | AR and EN: Performance 97 · Accessibility 100 · Best practices 100 · SEO 100 · LCP 1.1 s (the hero lead) · TBT 70–80 ms · CLS 0 |
| Scroll, CPU 4× (`qa-fps`) | no long frames | phone 390×844: 531 frames, 0 over 33 ms. Desktop 1440×900: median 16.7 ms, 65 of 1226 frames at 33 ms (one missed vsync each), 2 over 50 ms. The same count with CPU 1× and with every mask removed, and the frame itself takes ≈ 1.5 ms uncapped, so the cause is this machine's compositor with a canvas that draws on every screen, not the scene. Same harness: `main`'s flight Home 9, the Hotels page 214 |
| Quality policy (`qa-policy`) | full everywhere | all 40 runs full: Home AR/EN desktop + phone draw the city under reduce-motion + saveData + CPU 4× + a 30 fps cap |
| Stills | aerial ≤ 220 / ≤ 130 KB | aerial 81 KB (1920×1080) / 54 KB (780×1688) · districts 61–122 KB (1600×1000, lazy) · mark 87 KB / 37 KB |
| Content | unchanged | the built text, alt text, ARIA labels, links and buttons of `/` and `/en/` are identical to `main` (41 links + buttons each) |

