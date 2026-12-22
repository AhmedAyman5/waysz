---
name: waysz-motion
description: WaysZ animation system — GSAP + ScrollTrigger + Lenis, the data-attribute motion API, scenes, the cinematic media toolkit (background video, scroll-scrubbed image sequences, expanding media, Lottie, mouse depth layers, plane cursor), RTL/Arabic rules, the quality policy (full experience for every visitor) and performance rules. Use for ANY animation, scroll effect, transition, cursor, hover or micro-interaction, or motion bug on the WaysZ website.
---

# WaysZ Motion System

Code = source of truth: `src/motion/**` + `src/components/{BgVideo,ImageSequence,Lottie,CursorPlane}.astro`.
Live examples: `src/views/HomePage.astro` (hero, journey, WebGL stage) and `src/views/MotionLab.astro`
→ http://localhost:4321/dev/motion-lab/ (LTR: `/en/dev/motion-lab/`).
Home concept and storyboard: `docs/home-creative-treatment.md`.
`reference.md` = scene contracts + the page storyboard. Media sourcing/optimizing = skill **waysz-media**.

## Direction: "The Journey", filmed

The logo is a road with a plane taking off. The intro animates the logo; the PAGES tell the journey with
real footage: take-off, flying above clouds, landing on the right service. Apple-product-page techniques:
scroll-scrubbed footage, media that expands to full screen, sticky full-bleed media, huge staged type.
Personality: calm, confident, smooth. Entrances `expo.out` 0.8–1.4s · scrubbed scenes `none` ·
UI feedback 0.2–0.3s. One orchestrated moment per section — never a fade-up on every element.

**Creative freedom:** the goal on every page is a jaw-dropping, Awwwards-level experience. You are free to create
your own animations, scenes, shaders and 3D acts, and to source your own footage, models, textures and
animations, whenever it makes the site more impressive. The scenes below are a toolkit, not a limit. Only rule
for external files: a clear free license (approved list in **waysz-media**) + a row in `docs/media-credits.md`.

## Wiring (already in place)

1. `BaseLayout` `<head>` boot script: adds `.js`, adds `.intro-seen` (intro already played this session).
   Failsafe: at `DOMContentLoaded` it removes `.js` if the motion module never ran (`html.motion-boot` missing —
   download failed, script error, no ES modules). Module scripts always run before that event, so it can never
   fire on a healthy browser (Chrome, Edge, Firefox, Safari), however slow the network.
2. `base.css` hides ONLY what JS reveals: `.js [data-reveal] / [data-split] / [data-intro]`.
3. `initForms(); initMotion();` → `env = { rtl, dir, desktop, tier }`, Lenis on `gsap.ticker` (always),
   globals, then every `[data-scene]` lazy-loaded in DOM order, then `ScrollTrigger.refresh()`.
   `env.tier` = `full | css` (also on `<html data-tier>`): `css` ONLY when WebGL2 is unavailable, or later when
   the context is lost. `env.desktop` (≥ 1024px + a mouse) gates pointer-only effects, never quality.

## Quality policy (client decision — CLAUDE.md)

Every visitor gets the same full experience at the highest quality, on every device. No `env.reduce`, no
`prefers-reduced-motion` / `saveData` / cores / memory / GPU-name / "mobile" branch, no `setQuality`, no
"lite" variant of a scene, shader or act, no motion toggle. The css fallback exists only without WebGL, and
even there every GSAP scene, Lenis and the cursor run. Smoothness = the stage's dynamic render scale only.

## Global data-* API (globals ignore anything inside a [data-scene])

| Attribute / element                              | Effect                                                 | Notes                |
| ------------------------------------------------ | ------------------------------------------------------ | -------------------- |
| `data-reveal` = up · fade · scale · clip         | enters once at 85% in view                             | use sparingly        |
| `data-split` = words · lines                     | words/lines rise from a mask                           | NEVER chars (Arabic) |
| `data-intro`                                     | hidden until its scene reveals it on load              | hero content         |
| `data-draw` · `data-draw="scrub"`                | SVG stroke draws once / with scroll                    |                      |
| `data-parallax="0.15"`                           | drifts on scroll                                       | desktop              |
| `data-depth="0.4"` (inside `[data-depth-scene]`) | layer moves opposite to the mouse × depth              | desktop              |
| `data-magnetic`                                  | leans toward the pointer                               | desktop              |
| `data-spotlight`                                 | soft light follows the pointer                         | desktop              |
| `data-cursor="label"`                            | plane cursor grows and shows the label on hover        | desktop              |
| `<video data-bgvideo>` (via `<BgVideo>`)         | plays only while ≥25% visible, pauses otherwise        |                      |
| `[data-lottie]` (via `<Lottie>`)                 | loads near viewport; modes loop · once · hover · scrub |                      |
| `data-waypoint`                                  | adds a tick for this section on the flight rail        | desktop              |
| `.site-header`                                   | hide on scroll down / show on up / solid after 80px    |                      |
| `.flight-rail` · `.flight-bar`                   | flight progress: plane on a rail / thin top line       | desktop / touch      |

## 3D layer — `src/motion/stage/` (three.js + GLSL)

- **One renderer + one canvas per page** (`stage.ts`). Scenes never create their own. Each section that
  draws registers an **act** (`acts/*.ts`: `host`, `scene`, `camera`, `ready`, `update`, `resize`,
  `setQuality`, `dispose`). Acts so far: `films` (Home: six real films as panels of glass that join into the WaysZ mark — one full-screen
  pass over the page's own <video> elements, see "Home — Six Films, One Mark" below), `explore` (Immigration page: the same Earth with country borders,
  free rotation, picking and a flight from Egypt — the scene drives it through `ExploreControls` in `bridge.ts`),
  `glyphs` (Software page hero: instanced glyph quads from a canvas atlas that land on the DOM code + a swarm in
  depth with a pointer field; all motion in the vertex shader; 1100 swarm glyphs),
  `justice` (Legal page: procedural 3D scales with spring physics, engraved weights, a colonnade and dusk light —
  ONE host that CSS keeps on screen for the whole page; see "Solid 3D" below),
  `gala` (Exhibitions & Conferences page: one procedural theatre world — vertex-shader velvet curtain, raked hall
  with a seat map, LED wall, turntable, foyer expo with twenty rising stands, an unrolling red carpet, spot beams,
  dust, press flashes, a guest badge on a verlet lanyard in camera space; render target with MIPMAPS so the finish
  pass blooms from its own mip levels — no extra pass; ONE host for the whole page like `justice`),
  `sky` (Services page: a procedural night sky — fbm Milky Way, aurora, 2600 field stars in depth — and four
  constellations, one star per service, whose lines draw each area's emblem; the camera frames the constellation the
  page asks for inside a DOM box (`sky.box`), cards light their star, a star under the pointer brings its card; the
  finale draws arcs to one centre star and a ring. Instanced quads, all additive, no render target; ONE host),
  `words` (Certified Translation page: "The Living Word" — a greeting as 10 000 particles from clouds baked at build
  time (`scripts/build-word-clouds.mjs`, one Noto font per script, only points ship) in a float texture; between two
  words each particle leaves on its script's rhythm and drifts through a curl-noise flow, all in the vertex shader;
  halo + core passes (additive bloom); the pointer trail is a "voice", a tap a ripple. TWO acts of this kind on the page
  (hero cycle, call settle), each with its own host, through the one renderer),
  `hotel` (Hotel Management & Operation page: "The Night the Hotel Wakes" — a small studio of WORLDS (`hotel-model`: the
  drafting table, the self-drawing blueprint that stands up into a white-and-brass maquette, a lamp with a real shadow map,
  ~2 400 instanced windows waking, then the turntable morphing three properties by a moonlit sea · `hotel-lobby`: a lobby
  built from gold lines, skylight, god rays, dust, three pillars of light) and a REEL (`bridge.hotel.story.cut`: one world,
  or a revolving door (wings 4) / pivot pane (wings 2) from one world to the next — `shaders/door.glsl.ts`, also Home §1.3
  style 5). Two MSAA mipmapped HDR targets (A, and B during a door) SHARED by the page's four hotel hosts, one finish pass
  that is a film lens (tilt-shift DOF, streaks, filmic grade, CA, a shockwave ring). Part 2's worlds: `hotel-resort` (one
  resort through one day), `hotel-corridor` (key-card corridor), `hotel-chandelier` (crystal chandelier), `hotel-key` (the
  golden key + the bell's shockwave) — reference.md).
- **Hand-off between acts**: the canvas moves into the host of the act that is MOST visible. While it paints
  there the host has `.is-drawing` — hide the section's DOM media with CSS on that class
  (`.host.is-drawing ~ .card .media { visibility: hidden }`); when the canvas leaves, the DOM version is back.
  Make two neighbouring acts meet on the same flat colour so the swap cannot be seen.
- **Adding an act** from a scene: `addAct(env, async () => (await import('../stage/acts/x')).createX(host, …))`
  inside a `ScrollTrigger` `once` at `top 250%` (the act's chunk and textures load only when the section is
  near). Host element: `<div class="stage-host" aria-hidden="true">` (styles in base.css). `addAct` does nothing
  on the css tier (no WebGL), and a failing act never breaks the page (an act that cannot compile leaves; the
  others keep drawing).
- Photo textures: `createImageBitmap(img, { imageOrientation: 'flipY' })` + `texture.flipY = false` — an `<img>`
  reports its layout size and breaks the upload on small screens. Reuse the section's own `<img>` (no second download).
- Colours: our own shaders work in display space (token colour in → same colour out). three's built-in
  materials and `scene.background` are colour-managed: give them `color.convertSRGBToLinear()`.
- **Solid 3D** (models that need depth): the act draws its world into its OWN `WebGLRenderTarget` (depth, MSAA,
  half-float) in the optional `prerender(renderer)` hook, loads its environment / compiles that world in
  `prepare(renderer)`, and its `scene` is one full-screen pass that finishes the picture (rays, tone mapping,
  grain). Keep the target's alpha as a mask if a pass needs one (`justice`: 0 = sky). Still one renderer.
- No depth buffer on the shared renderer: fix draw order with `renderOrder` + `depthTest: false`; anything that
  floats over a sphere fades itself out on the far side (see `arcFragment`).
- **Lazy**: `addAct(env, create)` (called by a page's thread / scene once its text is on screen) waits for the
  visitor's FIRST INTERACTION (pointer move, touch, wheel, key, scroll) and only then
  dynamic-imports three.js. Shaders compile with `renderer.compileAsync` (non-blocking). This keeps the
  heaviest work out of page load (blocking time); until then the DOM version is on screen.
- **One loop**: rendering runs on `gsap.ticker`. It stops when the act's host is off screen
  (IntersectionObserver) or the tab is hidden.
- **Two states only** (`tier.ts`): `full` = any browser that can create a WebGL2 context (three.js needs it) →
  every act at full quality · `css` = no WebGL2. Dev: force with `?tier=full|css`.
- **Dynamic render scale** (`stage.ts`) — the ONLY runtime adaptation: canvas pixel ratio from
  `min(devicePixelRatio, 1.5)` down to 0.75 in 0.125 steps, one decision per 60 rendered frames, judged by the
  MEDIAN frame gap. Slower than 22 ms → try one step down, keep it only if frames get ≥ 10% faster (otherwise
  the cause is not the GPU — a 30 fps Energy Saver cap, a busy main thread — so the full ratio comes back and is
  held). Faster than 18 ms → one step up; in between, below the top, it re-tries a step up every 8 windows.
  The canvas carries `data-ratio` (QA). Acts get the new size through `resize(width, height)`.
- **Context lost** (`webglcontextlost`) → dispose, `env.tier = 'css'`, every section shows its DOM version
  again; all GSAP scenes keep running. Slowness NEVER does this.
- **Dispose** on `pagehide`: geometries, materials, textures, `renderer.dispose()`, `forceContextLoss()`.
- **Scenes and the stage talk through `bridge.ts`** (plain objects per page: `films` on Home, `explore`, …):
  scenes own scroll and write progress values; the act reads them every frame. Scenes never import three.
- **The DOM version always exists underneath** (posters / our own render stills, 2D canvas, CSS layers).
  `.is-drawing` on the stage host hides those media while the canvas draws; text and scrims stay DOM.
- Shaders live in `shaders/*.glsl.ts`. Options are `#define`s (`OCT`, `LAYERS`, `RAYS`), always at their full
  values — never a cheaper variant per device.
  Work in display (sRGB) space for footage plates; read colors from the semantic tokens (see `token()` in
  `acts/util.ts`) — no hex in shaders.
- New 3D section = a new act + its host element + a few fields in `bridge.ts`. Reuse the stage.

## Media toolkit

### Plane cursor — `CursorPlane.astro` + `globals/cursor.ts`

- Desktop + `pointer: fine` (it needs a mouse) — every visitor with one. Uses the logo plane path, colored `--color-accent`.
- Follows the pointer with `gsap.quickTo` (x/y ~0.35s), rotates toward the movement direction
  (angle from velocity, smoothed; keep the last angle when still).
- Hover on `a, button, [data-cursor]`: scale up; `[data-cursor="…"]` shows the text label beside it.
- Native cursor hidden ONLY under `html.motion-ready.has-cursor`; text inputs/textarea/select keep the
  native caret cursor. Hide the plane when the pointer leaves the window.

### Mouse depth layers — `globals/depth.ts`

- Container `[data-depth-scene]`, children `[data-depth="0.1…1"]`. Pointer offset from the container
  center (−1…1) × depth × 40px (x and y), via `quickTo` (0.8s, `power3.out`). Optional slight rotate.
- Use for: transparent cloud PNGs over the hero video, floating photo cards, ambient gradient blobs.

### Background video — `BgVideo.astro` + `globals/video.ts`

- Props: `name` (→ `/media/video/<name>.webm|.mp4|-poster.webp`), `mobile` (lighter variant name),
  `eager` (first screen only), `focus` (object-position), `class`.
- Renders the poster as a real `<img>` (LCP, no-JS, no-WebGL; `<picture>` picks the mobile poster)
  and an empty `<video muted loop playsinline preload="none">` on top that fades in once it plays.
- JS picks the mobile variant below 1024px and webm/mp4, sets `src` when near the viewport, plays when
  ≥25% visible, pauses otherwise. Every visitor gets the video (no reduced-motion / saveData branch); the
  poster stays only if the browser blocks autoplay.
- Text on top: dark gradient overlay (`::after`), never raw text on footage.

### Scroll-scrubbed image sequence — `ImageSequence.astro` + `scenes/image-sequence.ts`

- Props: `name` (→ `/media/seq/<name>/frame_0001.webp`…), `frames`, `mobile` + `mobileFrames` (lighter
  set `/media/seq/<mobile>/` for < 1024px: portrait crop, half the frames) or `mobileStep`, `focus`,
  `label`, `id`, `veil` (Home: cloud white-out at both ends + frames drawn by the WebGL stage).
  Captions in the slot: `<p class="seq__caption" data-at="0.25">` (progress where each one shows).
- Frames are fetched as Blobs, in order, 3 at a time, only once the section is near (Home: after the first
  scroll). A sliding window (±12 desktop, ±8 mobile) is decoded off the main thread with
  `createImageBitmap(blob)`; drawing never blocks on a decode and memory stays flat.
- Draws on a 2D canvas (cover-fit, DPR ≤ 1.5) or hands the bitmap to a WebGL act (`bridge.flight.frame`; no act
  reads it — no page ships a sequence at the moment).
  Uploading a frame to the GPU is the expensive step: the act skips every other upload when a frame ran
  long, and freed bitmaps are closed in idle time. Keep frames ≤ 1280px wide.
- Section pins: desktop `end: '+=300%'`, mobile `+=180%`, `scrub: 0.5`; frame = round(progress × (n−1)).
- Captions take turns around their `data-at`; small ticks show which one is on.
- Without JS: no pin, frame 1 as a still, every caption visible.

### Expanding media

- The scene `media-reveal` (Home §1.4 of the first version) was removed with the flight; rebuild the pattern
  from git history if a page needs it: a sticky screen whose media grows from `clip-path: inset(18% 22% round 28px)`
  + `scale: 1.15` to full bleed, text after 60% progress.

### Sticky media cards — `scenes/destinations.ts` (upgrade)

- Each `.dest-card` is full-viewport with `.dest-card__media` (img or BgVideo) behind a gradient,
  content on top, optional `<Lottie>` icon. Next card slides over; previous scales to 0.9 and dims.

### Lottie — `Lottie.astro` + `globals/lottie.ts`

- `<Lottie src="/media/lottie/plane.json" mode="loop|once|hover|scrub" label? />`.
- `lottie-web` is dynamically imported ONLY if `[data-lottie]` exists. SVG renderer. Load at ~1 viewport away.
- `scrub`: ScrollTrigger progress → `goToAndStop(frame, true)`. `once`: play when in view.
- Plays for every visitor. Decorative → `aria-hidden`; meaningful → `label`.

## Scenes (`src/motion/scenes/<name>.ts`)

Home: preloader (six lines of light draw the mark, six slats lift off the films) · films (the wall, the mark, About) ·
home-cards · home-request · home-why · home-how · boarding-pass · home-doors · footer-landing (every page). Immigration page: page-hero · journey-route · dossier ·
explore-globe (+ boarding-pass, approach). Software page: code-hero · code-forge · build-steps · ask-box (+ approach).
Legal page: legal-thread · legal-hero · legal-weights · legal-colonnade · legal-why · legal-how · legal-faq (+ accordion) · legal-consult.
Events page: events-thread · events-hero · events-program · events-expo · events-arrivals · events-badge · events-interpret ·
events-types · events-roof · events-how · events-faq (+ accordion) · events-consult.
Services page: services-sky · services-hero · services-directory · services-unite (+ ask-box, approach).
Hotels page: hotels-thread (the reel, on the sticky host) · hotels-hero · hotels-own · hotels-properties · hotels-lift ·
hotels-stages · hotels-suite (the second reel) · hotels-how · hotels-gains · hotels-folio · hotels-keyrack · hotels-faq
(+ accordion) · hotels-call (helpers: hotels-shared.ts).
Translation page: translation-hero · translation-crafts · translation-docs · translation-voice · translation-fields ·
translation-ring · translation-more · translation-how · translation-why · translation-faq (+ accordion) · translation-call.
About page: about-thread · about-hero · about-quote · about-values · about-portrait. Contact page: contact-form.
Other pages / Motion Lab: destinations · route-steps ·
boarding-gate · text-scrub · services-filter · accordion · form-flight · hero-logo · dive.
Contracts and what to reuse: `reference.md`.

### Home — Six Films, One Mark (`scenes/films.ts`, `acts/films.ts`, `shaders/films.glsl.ts`)

One sticky screen (`.films__view`) under the hero, a gap and About (`.films__body`). The scene owns every number and
writes `bridge.films`: six rectangles (`panels[i]`: box, size of the whole film behind it, `glow` = attention, `on` =
lit, `sweep` = a pass of light), `radius`, `morph` (panels → mark), `light` (night → paper), `plane`, `mark` (its box).
- **Attention**: one spring per panel. By itself it moves on every 4.6 s; pointer or keyboard focus takes it over.
- **Scroll** (in viewport heights): the wall parts into slabs → they slide together → the outline becomes the mark →
  the page turns to paper → the mark glides to `.about__mark` and scrolls on with it (`min(centre, anchor)`, like sticky).
- **Two renderers, one layout**: WebGL draws the glass; the DOM panels (transform + clip-path, never layout) carry the
  links and names, and the films until the canvas has faded in (`.is-drawing`). On the css tier the mark is a hole in a
  sheet of paper (`--wings`, a mask built from the logo file) that closes in from far away.
- The outline is a signed distance field baked from `waysz-mark.svg` (classes `.mark-wing-*`, `.mark-plane`), so the
  final logo needs no code change. Films start after `load` (posters first; the words stay the LCP).
- Six panels are assumed: `N` in the scene, `uRect[6]` … in the shader.

### Sticky screens (Home: one request, how, the doors) — the pattern to copy

A tall section, a `position: sticky; top: 0; height: 100lvh` view inside it, and ONE scrubbed timeline
(`trigger: section, start: 'top top', end: 'bottom bottom'`). The scene adds `.is-scrub` to the root; all the
sticky/absolute layout lives under that class, so without JS the section is plain flow.
- Let content REST: map scroll to progress with plateaus (see `home-how.ts`).
- State that scroll hides is faded with `opacity` (never `autoAlpha`): it stays in the accessibility tree; toggle
  `pointer-events` with an `.is-active` class and scroll a focused link's card into place.
- Headings: `SplitText` words with `mask: 'words'`, `wordsClass: 'w'` (base.css gives `.w-mask` room for Arabic marks).
- A second layout for small/short screens goes in `gsap.matchMedia()` and flips a class (`.is-wide`).

### Writing a new scene

```ts
// src/motion/scenes/example.ts — markup: <section data-scene="example">
import { gsap } from "gsap";
import type { Scene } from "../index";

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  // no reduced-motion / device branch here: every visitor gets the scene (quality policy)
  const mm = gsap.matchMedia();
  mm.add(
    { desktop: "(min-width: 1024px)", mobile: "(max-width: 1023px)" },
    (ctx) => {
      const { desktop } = ctx.conditions!;
      gsap
        .timeline({
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "+=120%",
            scrub: 0.6,
            pin: desktop,
          },
        })
        .fromTo(
          q(".item"),
          { autoAlpha: 0, x: 80 * env.dir },
          { autoAlpha: 1, x: 0 },
        );
    },
  );
};
export default scene;
```

## Rules (non-negotiable)

1. Animate only `x, y, scale, rotation, autoAlpha`, `clip-path`, SVG strokes, canvas frames.
   Never width/height/top/left/margin (exception: accordion `height: 'auto'`).
2. CSS-hidden elements: animate with `fromTo`/`to` ending at `autoAlpha: 1`, never `gsap.from()`.
3. Never put a CSS `transform` on an element GSAP animates — wrap it.
4. Arabic: split by words or lines only. Never chars. Decorative Latin code (Software page) may be split into
   characters (`motion/code-glyphs.ts`); it is always LTR, so its horizontal motion is NOT multiplied by `env.dir`.
5. RTL: horizontal values × `env.dir`. Logos, photos and videos never mirror.
6. Quality policy: every visitor gets the full motion and 3D. Never read `prefers-reduced-motion`, saveData,
   cores, memory or the GPU name; no `env.reduce`, no quality tier, no motion toggle. The only fallback is the
   css tier (no WebGL2 / context lost), where every GSAP scene, Lenis and the cursor still run. Smoothness comes
   from the stage's dynamic render scale, never from drawing less.
7. Mobile (< 1024px or touch): pins ≤ `+=180%` (sequences) / `+=100%` (others); no depth, cursor,
   magnetic, spotlight (they need a mouse); media at the right size for the screen (same look) — never a
   cheaper scene, shader or act.
8. Max **2 pinned scenes per page — 3 on Home**, only while scrolling stays smooth (Home uses 1: the Journey).
   Never animate the pinned element itself — animate its children. Prefer CSS `position: sticky` + a
   scrubbed ScrollTrigger when a scene only needs to hold the screen (the Home hero does this).
9. One RAF loop (`gsap.ticker`) — WebGL rendering included. No custom `requestAnimationFrame` loops, no
   `scroll` listeners. (Canvas drawing for sequences happens inside the ScrollTrigger `onUpdate`.)
10. Selectors scoped to the scene root. No global selectors in scenes.
11. `markers: true` only while developing.
12. Text and buttons readable in their final state within ~1.2s. Legal notices never animated.
    The LCP text (hero lead + buttons) is NEVER hidden by JS/CSS: stage only the headline (`data-intro`
    on the `<h1>`), move the rest with transforms only. Never `autoAlpha: 0` on the largest text block.
13. Images: animate a wrapper, not the `<img>`. Always width/height. Below-the-fold media lazy.
14. After layout changes call `ScrollTrigger.refresh()`.
15. Test with DevTools CPU 4× and "Fast 4G" (`node scripts/qa-fps.mjs <url> 4`). If a section stutters,
    make it cheaper for EVERYONE (fewer frames, smaller frames, a smarter shader) — never a per-device variant.
16. ScrambleText only on Latin text. All other GSAP plugins are allowed; register only what a page uses.
17. 3D never carries content: no text in the canvas, canvas `aria-hidden`, and the page must be complete
    with the canvas removed (tier `css`).

## Test checklist (before every PR that touches motion or media)

- [ ] Chrome, Safari (macOS + iOS), Firefox, Chrome on a mid-range Android.
- [ ] Arabic `/…` and English `/en/…`.
- [ ] Quality policy: `node scripts/qa-policy.mjs` on the production preview — OS reduce-motion ON + saveData +
      CPU 4× + 30 fps cap → tier `full`, the canvas draws, every scene, video, Lenis and the cursor run; only
      the render scale (`data-ratio`) may drop.
- [ ] JS disabled → content + first frames/posters visible, no preloader.
- [ ] Resize desktop ↔ mobile → no broken pins; mobile media variants load.
- [ ] Network tab: nothing below the fold loads before you scroll near it (`node scripts/qa-weight.mjs`).
- [ ] WebGL on and off: `?tier=full`, `?tier=css` (no-WebGL fallback: stills/posters, every GSAP scene still
      runs) — `node scripts/qa-shots.mjs out/` shoots both, plus OS reduce-motion ON (must look the same).
- [ ] No console errors; no long tasks > 50ms while scrolling.
