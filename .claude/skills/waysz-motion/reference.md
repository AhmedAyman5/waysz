# WaysZ Motion — Scene Contracts & Page Storyboard

Scenes: `src/motion/scenes/<name>.ts`, opted in with `data-scene="<name>"`.
Home is built directly in `HomePage.astro` (concept: `docs/home-creative-treatment.md`); other pages copy
patterns from the Motion Lab.
Media files and search terms: skill **waysz-media** (shot list).

---

## Scene contracts

### preloader — logo "Take-off" (home only, first visit per session) — KEEP AS IS

Rendered by `BaseLayout` when the page passes `preloader`. Dispatches `waysz:intro-done`.

### hero-takeoff — Home §1.2 "In the sky"

```html
<div class="flight theme-dark" data-flight>
  <div class="flight__stage" aria-hidden="true"></div>   <!-- WebGL canvas host: sticky for the whole flight -->
  <section class="hero" data-scene="hero-takeoff" data-depth-scene data-waypoint>
    <div class="hero__sticky">
      <div class="hero__media" aria-hidden="true">
        <div class="hero__plate"><BgVideo name="hero-clouds" mobile="hero-clouds-m" eager /></div>
        <img class="hero__cloud hero__cloud--far"  data-depth="0.3" data-src="/media/img/cloud-2.webp" alt="" />
        <img class="hero__cloud hero__cloud--near" data-depth="0.8" data-src="/media/img/cloud-1.webp" alt="" />
        <div class="hero__veil"></div>
      </div>
      <div class="hero__scrim" aria-hidden="true"></div>
      <div class="hero__content container"><div class="hero__text">
        <h1 class="hero__title" data-intro><span class="hero__line">…</span><span class="hero__line">…</span></h1>
        <p class="hero__lead">…</p>
        <div class="hero__actions">…</div>
      </div></div>
    </div>
  </section>
  <ImageSequence … veil />   <!-- overlaps the hero's last screen (margin-block-start: -100lvh) -->
</div>
```

- Entrance (after the intro): headline WORDS rise from a mask; lead + buttons are never hidden (LCP) and
  only settle 28px on a first visit. Then `startFlightStage(env)`.
- Scroll: the hero is 190lvh tall with a sticky 100lvh inner (no pin). Progress 0→1 = the camera pushes
  into the clouds and ends in a white-out exactly when the journey pins.
- `full` (WebGL): video + clouds + rays are drawn by the stage (`.is-live` hides `.hero__media`).
  `css`: the video, the two cloud photos (`data-src`, fetched after the entrance) and `.hero__veil` do it.
- The logo mark is NOT in the hero — the intro already showed it. (Motion Lab keeps the old logo hero
  as `hero-logo`.)

### image-sequence — Home §1.2b "The Journey"

```html
<ImageSequence id="journey" name="takeoff" frames={140} mobile="takeoff-m" mobileFrames={70} label="…" veil>
  <p class="seq__caption" data-at="0.14">…</p>
  <p class="seq__caption" data-at="0.4">…</p>
  <p class="seq__caption" data-at="0.64">… <a class="seq__more" href="/about/">…</a></p>
</ImageSequence>
```

Pinned (pin 1 of 3); scrolling plays the take-off frame by frame; the three captions are the brief's §1.2
intro paragraph cut at its own punctuation. With `veil` the first 10% clears the cloud white-out and the
last 12% climbs back into it, ending in the page background colour.

### areas — Home §1.3 (`views/home/Areas.astro`) — one destination per MAIN service

```html
<section class="areas" data-scene="areas" data-waypoint>
  <div class="areas__view" data-depth-scene>
    <div class="areas__stage stage-host"></div>            <!-- WebGL act "wipe" -->
    <header class="areas__intro"><h2 class="areas__title">…</h2></header>
    <article class="area theme-dark" data-side="left|right" style="--hue; --justify; --focus">
      <div class="area__media"><div class="area__photo" data-depth="0.35"><Image data-focus /></div></div>
      <div class="area__scrim"></div>
      <div class="area__body"><div class="area__text"><svg class="area__icon"/><h3 class="area__name"/><p class="area__copy"/><a class="area__link"/></div></div>
    </article> ×4
    <div class="areas__ticks"><span/>×4</div>
  </div>
</section>
```

One sticky screen, n + 0.4 "units" of scroll (`--n` on the section): title on the page colour (we are still in the
cloud) → each destination in turn, resting between transitions. The destinations are `MAIN_SERVICES`
(`src/data/services.ts`: the four areas + Certified Translation & Interpreting) and their photo / side / focus /
transition come from `DEST` in `Areas.astro`. Each card says how it arrives: `data-style` = its WebGL transition
(`wipe.glsl.ts`: 0 cloud wipe · 1 liquid · 2 light sweep · 3 iris · 4 ink spreading through paper from the pen point ·
5 revolving door, `door.glsl.ts`) and `data-wipe` = the css-tier clip-path (`WIPES` in `areas.ts`: side · rise · iris · ink ·
door). Six destinations (the four areas, translation, hotels); a new main service = one entry in `MAIN_SERVICES` + one
in `DEST` (+ a new style if it deserves one). Photos never mirror — `data-side` says where the
text goes. No JS: stacked full-screen cards.

### media-reveal — Home §1.4 (`views/home/Why.astro`)

`.why__track > .why__view (.reveal__media > .reveal__inner, .why__shade, .reveal__text) + .why__list > .reason[data-icon]`.
The media opens from a cabin-window shape to full screen; the heading travels from the middle of the window
to its place; then the `.reason` items arrive, each icon with its own movement (`iconTimeline`). Wide + tall
screens: all inside one sticky screen, scrubbed. Small screens: reveal scrubbed, items enter while scrolling
over the held photo.

### globe-route — Home §1.5 (`views/home/How.astro`)

`.how__track > .how__view (.how__poster, .how__stage.stage-host, .how__scrim) + .how__content (.how__title, .how__route > .how__line + ol.how__steps > .step)`.
The plane flies three hops across the night globe (act "globe") and each `.step` gets `.is-active` when the
plane reaches its stop; the HTML line + plane under the steps mirrors it (and is the whole route on the css
tier, over the still `earth-poster.webp`). Wide: sticky screen with rests at each stop. Small: the globe holds
the top of the screen, the steps scroll over it. Waiting steps are dimmed to 0.62 (still AA).

### approach — Home §1.6 (`views/home/Cta.astro`)

Photo settles as the section arrives (scale + y, scrubbed), headline rises by words once, CSS-animated
approach lights (`.cta__lights span`, perspective from `--i`) run only while `.is-live`. Buttons: `data-magnetic`.

### boarding-pass — Home §1.7 (`views/home/Visa.astro`)

`.pass__scroll` (scroll tilt: rotationX 46° → 0) > `.pass__shadow` + `.pass.theme-light[data-site=visa]`
(pointer tilt + `.pass__shine`) with `.stamp` (lands once, small impact). The notches are a CSS mask, so the
shadow is its own layer.

### footer-landing — every page

Runway centre line decelerates with the last stretch of scroll (scrubbed), threshold lights come on, the logo
wings rise and the plane comes down onto its spot. The legal notice is never animated.

### page-hero — Immigration hero (`views/immigration/Hero.astro`) · reuse for any group / inner page

`.phero > .phero__sticky (.phero__window > .phero__plate[data-depth] > BgVideo + .phero__scrim) + .phero__content (crumb, h1[data-intro], lead, actions)`.
165lvh section with a sticky screen (no pin): headline by words on load; scrolling closes the footage into a
cabin-window shape that sinks into the night. The next section overlaps the last 34lvh.

### journey-route — Immigration "the journey" (`views/immigration/Journey.astro`)

`.journey__route > svg.journey__sky (path.journey__ghost + path.journey__trail) + .journey__plane + ol.journey__stops > li.stop[style="--x; --y"]`.
No pin, no sticky. The SVG is stretched over the route box (`preserveAspectRatio="none"`), so the plane is an
HTML element placed from the path's own points; stops sit ON the path (keep `STOPS` and `PATH` in sync) and
light up (`.is-active`) when the plane passes; icons draw once. RTL mirrors the SVG. Small screens: vertical line.

### dossier — Immigration services (`views/immigration/Services.astro`)

`.dossier > .dossier__view (.dossier__head + ul.dossier__track > li.sheet.theme-light)`. Wide: CSS sticky screen +
one scrubbed trigger slides the track (× `env.dir`); the section's height is set from the track's width on
every refresh. Sheets tilt and sit low at the edges, settle upright in the middle; a focused link scrolls its
sheet to the middle. Small screens / no JS: a plain grid of sheets.

### explore-globe — Immigration "Explore the world" (`views/immigration/Explore.astro`)

`.explore > .explore__head (h2, lead, .combo: input[role=combobox] + ul[role=listbox]) + .explore__globe (.explore__poster, .explore__stage.stage-host, .explore__pad, .explore__tip, .explore__zoom) + .explore__foot > .explore__msg[aria-live] > .explore__card`.
The scene owns the combobox, the pointer on `.explore__pad` (`touch-action: pan-y`: horizontal drag rotates,
vertical drag scrolls the page; tap / click selects; ctrl + wheel or the buttons zoom) and the welcome message
(DOM, words only). The act `explore` draws the globe and is driven through `ExploreControls`
(`pick · hover · drag · release · zoom · flyTo · setAuto · setLayout`). Borders + act load at `top 250%`.
css tier (no WebGL): `earth-borders-poster.webp` + the same list and message, no flight. `.is-live` on the
section = the globe is interactive. Selecting a country also fills `[data-destination-chip]` and adds
`?destination=<ISO>` to `a[data-consult]` anywhere on the page.
Borders (`scripts/build-borders.mjs`, Natural Earth, Egypt's point of view) — **client decision: Israel does not
exist on the globe.** Its territory is merged into Palestine: ONE country «فلسطين» / "Palestine" (ISO `PS`) covering
the whole area (clicking anywhere there → «أهلاً بك في فلسطين» / "Welcome to Palestine"); the Golan Heights stay with
Syria. No `IL` in the data, the list, the name overrides or the copy; the build fails if `IL` reappears or a
contested test point (Tel Aviv, Haifa, Beersheba, Eilat, Gaza, Ramallah, East Jerusalem → `PS`) moves.

### code-hero — Software hero, "Code in flight" (`views/software/Hero.astro`)

`.chero > .chero__sticky (.chero__media > .chero__plate > BgVideo + .chero__scrim, .chero__codebox > pre.code, .chero__stage.stage-host, .chero__content (crumb, h1[data-intro], lead, actions))`.
180lvh section with a sticky screen (no pin). Entrance with or without WebGL: the characters of the code (DOM spans; whole
tokens on small screens) fly in from depth and land, the headline rises by words; lead + buttons are never hidden.
When it has settled (`bridge.code.settled`) the act `glyphs` takes over when WebGL is on: the scene measures every
character (`measureCode`) and the act lands one instanced glyph on each, adds the swarm and the pointer field, and
flies the code away with `bridge.code.leave` (scroll, reversible). css tier: the lines lift off as DOM elements.
The backdrop shader repeats the plate box (`--plate-top`, `--plate-h`) and the three layers of `.chero__scrim` —
change them together. `<Code lines>` renders any decorative code block (LTR, aria-hidden, tokens with `data-col`).

### code-forge — Software services (`views/software/Services.astro`)

`.forge > .forge__view (.forge__head (h2, .forge__ticks) + ul.forge__list > li.svc[data-fx] (.svc__text + .svc__fx > .win (.win__bar, .win__code > .win__run + pre.code, .win__out > .mock)))`.
One paused timeline per service, driven only by scroll: the code assembles from flying characters, a highlight walks
down its lines, and the result builds itself from the parts marked `data-pop · data-grow · data-from="x,y,rot" ·
data-dim · data-hide · data-stroke` (in DOM order, or at `data-t`); `{{bad|good}}` in a code line makes characters
that fly out and get replaced. Wide: CSS sticky screen (`.is-scrub`, height from `--n`), the services take turns
(opacity, never visibility); the first code assembles while the section arrives. Small: each window is scrubbed as
it crosses the screen. The timelines are built only when the section is near (one per frame): nothing at page load.
No JS: a list, every window finished.

### build-steps — Software "how we work" (`views/software/Process.astro`)

`.steps > .steps__media[data-depth] + .steps__scrim + .steps__content (.steps__head, .steps__route > .steps__line > .steps__fill + ol.steps__list > li.bstep (.bstep__node, num, name, text, code.bstep__call))`.
No pin. The line fills with scroll (horizontal on wide screens, growing from the reading side; vertical on small
ones); a step gets `.is-active` when the line reaches it and its decorative call types in once (ScrambleText, Latin).

### ask-box — Software closing box (`views/software/Missing.astro`)

Once in view: the box settles, its line of code types in (ScrambleText, Latin), the heading rises by words.

### legal-thread — Legal page, the 3D scales behind every section (`views/LegalPage.astro`)

`.legal.theme-dark > .legal__stage.stage-host[data-scene=legal-thread] + .legal__body > section[data-shot] × 7`.
The host is `position: sticky` for the whole page (the body starts with `margin-block-start: -100lvh`), so ONE act
(`justice`) draws behind every section. The scene only measures: which `[data-shot]` section the middle of the
screen is in and how far (`bridge.justice.shot` → camera), the dip of light at the cut into the colonnade (`veil`)
and whether the consult section has arrived (`final` → the last weight → perfect balance). All of it is a function
of the scroll position, so it reverses. Section order is fixed: hero · services · colonnade · why · how · faq · consult.
css tier (no WebGL) / no JS: `.scales-still` images (our render: `node scripts/render-scales-still.mjs`);
they fade out while `.legal__stage.is-drawing`. Text always sits on a DOM scrim, never on the bare canvas.

### legal-hero · legal-weights · legal-colonnade · legal-why · legal-how · legal-faq · legal-consult

- **legal-hero** (`views/legal/Hero.astro`): 170lvh, sticky screen. Nothing is hidden on load (the headline is the
  LCP on phones): its two lines settle with a transform; scroll lets the text leave while the camera orbits.
- **legal-weights** (`views/legal/Services.astro`): `.lsvc-sec > .lsvc__view (.lsvc__head (h2 + .lsvc__tray > button.lsvc__tick) + ul.lsvc__list > li.lsvc[data-fx] (.lsvc__fx > svg + .lsvc__text))`.
  Sticky screen on every screen size; the services take turns and `bridge.justice.count` says how many weights are
  on the pan; hover / focus on a tray button sets `justice.focus` (that weight drops early), click scrolls to it.
  Each `data-fx` (beam · gather · warm · sign · status · merge) has one paused timeline built in `moment()`.
  `path[data-engrave]` is also what the act engraves on that service's weight.
- **legal-colonnade** (`views/legal/Help.astro`): sticky screen; `bridge.justice.walk` walks the camera between the
  columns and each `.lhelp__item[data-side]` gets a beat from the side of its column (× `env.dir`).
- **legal-why**: heading by words, four reasons, the sealed file `.file[data-spotlight]` (covers open only inside the
  pointer's light through a CSS mask on `--mx / --my`; a slow CSS sweep on touch). **legal-how**: the `build-steps`
  line without the code calls. **legal-faq**: runs beside `accordion`; makes closed answers `inert` (they hold links).
  **legal-consult**: heading by words; the balance is the thread's work.

### events-thread — Events page, the theatre behind every section (`views/EventsPage.astro`)

`.gala.theme-dark > .gala__stage.stage-host[data-scene=events-thread] (.gala__still--curtain, .gala__still--hall) + .gala__body > section[data-shot] × 11`.
Same pattern as `legal-thread`: the host is sticky for the whole page and ONE act (`gala`) draws behind every section.
The thread writes `gala.shot` (section + progress → camera node), `open` (the hero's sticky progress draws the curtain),
`carpet` (unrolls ahead of the walk: services → expo → arrivals → down the aisle), `flashes`, `led` and `veil` (the dip
that hides the two camera cuts: hero → foyer, foyer → stage). Section order is fixed: hero · services · expo · arrivals ·
register · interpret · types · roof · how · faq · consult. css tier / no JS: two stills of our own render (closed curtain,
the hall: `node scripts/render-gala-still.mjs`), swapped by `.is-hall`, faded while `.is-drawing`.

### events-hero · events-program · events-expo · events-arrivals · events-badge · events-interpret · events-types · events-roof · events-how · events-faq · events-consult

- **events-hero** (`views/events/Hero.astro`): 270lvh sticky; title + lead centred in the follow spot ON the closed
  curtain, painted at once (LCP); the text leaves while the curtain opens; camera: seats → over the hall → to the stage.
- **events-program** (`Services.astro`): the ten cards in two walking columns; per card once: a light sweep, the gold rule,
  the icon draws. The cards themselves never move (the even column has a CSS offset).
- **events-expo** (`Expo.astro`): sticky (the view and the text are two sticky layers on wide screens; the text scrolls over
  the view on small ones). Progress → `gala.plan` then `gala.booths` (0…`GALA_BOOTHS`). Legend link hover / focus →
  `gala.booth`; the act raycasts the four labelled stands and calls `gala.onHover`. css tier: an SVG plan fills in.
- **events-arrivals** (`Arrivals.astro`): split-flap board (decorative). Latin: one tile per character (padded widths);
  Arabic: one tile per WHOLE word. Each flip = four clipped layers (static top / bottom, falling old top, rising new
  bottom). Boots once, then the status column flips by scroll stage (`data-states`); a running cell finishes before a new flip.
- **events-badge** (`Register.astro`): progress → `gala.badge`, `gala.scan`, `gala.seats` (seats stay lit afterwards).
  `.greg__pad` (touch-action: none, only over the badge) → `gala.grab` (host NDC). css tier: HTML badge, elastic swing.
- **events-interpret** (`Interpret.astro`): two beats in one sticky screen (opacity, `.is-active`): sound waves
  (`gala.waves`) + an SVG headset + a sentence that turns AR ↔ EN by whole words (loop only while on screen); then the LED sweep.
- **events-types** (`Types.astro`): staircase progress (a rest on each type) → `gala.turn` (0…7) turns the turntable; the
  DOM type at the front by opacity; `path[data-engrave]` is engraved on its medallion.
- **events-roof** (`Roof.astro`): wide: sticky, four corner labels (links) + `gala.beams` (the four beams meet on the stage);
  css tier: SVG lines draw instead. Small: a grid of labels, beams while the section passes.
- **events-how**: tickets (audiences) once + the `build-steps` line. **events-faq**: like `legal-faq`.
- **events-consult** (`Consult.astro`): sticky progress → `gala.final`: the spots converge, the curtain closes (0.1 → 0.9),
  applause flashes. The act multiplies the curtain's `open` by the finale, so scrolling back opens it again.

### services-sky — Services page, the night sky behind every section (`views/ServicesPage.astro`)

`.sky.theme-dark > .sky__stage.stage-host[data-scene=services-sky] (.sky__still--scatter, .sky__still--all, .sky__tip) + .sky__body (hero · directory · unite · ask) ` then the Home call.
Same pattern as `legal-thread`: the host is sticky for the whole page and ONE act (`sky`) draws behind every section.
The thread writes `sky.focus` (the visible area under the middle of the screen, or -1) and `sky.box` (the screen rect of
that area's `.area__sky` window, of `.unite__sky` in the finale, else the whole screen): the act flies the camera so that
constellation — or the whole sky — fits that box. So the layout decides where the stars go (RTL needs nothing; the
constellations never mirror). It also writes `night`, the pointer over `[data-sky-pad]` (the act reports the star under it:
a label, a click → `sky:pick` → its card), and on desktop adds a short star trail behind the plane cursor.
Stars are numbered like `src/data/services.ts` (`data-star` on the cards). css tier / no JS: `sky-scatter` (hero, the canvas
starts from exactly it), `sky-all` (css tier: behind the hero once the title settles and the finale; plain stars elsewhere) and one `sky-<area>` still per area window (alpha):
`node scripts/render-sky-still.mjs`.

### services-hero · services-directory · services-unite

- **services-hero** (`views/services/Hero.astro`): 165lvh sticky; the huge title and the §2 intro are painted at once (LCP),
  the title settles while the stars gather (the act's `uAssemble`, 3.6 s); scroll → text leaves, `sky.push`.
- **services-directory** (`Directory.astro`): the tab links become an ARIA tab list (roving tabindex, arrows follow the
  reading direction, automatic activation, `?area=` in and out via replaceState). A change is two steps: the leaving areas
  fade, then the layout changes, the page returns to the directory top and the staying cards fly with Flip while the
  arriving ones rise. The beam (`.tabs__beam`) is moved between tabs with Flip: the selected tab, or under «الكل» the area
  being read (scroll spy), whose colour the bar takes (`data-here`). Cards: pointer / focus → `sky.hot`. Legal chips: `--lit`
  in sequence on every entry. Event types: CSS double marquee (a hidden list carries the text for screen readers).
- **services-unite** (`Unite.astro`): 300lvh sticky; progress = `sky.unite`; each part of the sentence gets `.is-on` when
  its arc draws (`UNITE` in bridge.ts), the closing line when the ring closes. Heading by words once.

### about-thread · about-hero · about-quote · about-values · about-portrait — About page (`views/AboutPage.astro`, `views/about/`)

- **about-thread** (`<div class="thread" data-scene="about-thread">`, first child of `.about`): ONE gold hairline from the hero
  seal `[data-thread-from]` (أ / A) to the call's seal `[data-thread-to]` (ي / Z). The path goes through every visible
  `[data-knot]` in DOM order: plain = on the lane (the start seal's x), `="self"` = the marker's own centre (the column rule
  of Vision / Leadership on ≥1024px), `data-station` = a bead that fills when passed. Lane changes are cubics with vertical
  tangents and only happen between a section's last knot and the next one's first, i.e. inside empty padding — never over
  text. The head sits at 62% of the viewport (scroll → y → length lookup, stroke-dashoffset only). Rebuilt on every
  ScrollTrigger refresh. Phones: the rule markers are display:none → one straight lane (containers get 30px inline-start room).
  The scene root is NOT a wrapper of the content (globals skip anything inside a `[data-scene]`).
- **about-hero**: words of the slogan rise (data-intro on the h1), seal and hairline settle; the lead only moves (LCP).
- **about-quote**: the story's closing line, words 0.5 → 1 opacity with scroll (0.5 stays AA for large text on dark).
- **about-values**: per row, once: hairline draws from the reading side, the word rises from its mask, the sentence fades in.
- **about-portrait**: once: clip-path curtain from the top + settle from a slight zoom; desktop: ±2.5% scroll depth inside the frame.

### Translation page — "The Living Word" (`views/TranslationPage.astro`, `views/translation/`)

Copy: `views/translation/copy.ts` (= docs/copy/translation.md v2). Eleven sections; NO pin: sticky screens + scrub.
- **translation-hero** (`Hero.astro`): 230lvh sticky. The H1 (the plain name), the slogan, the lead and the buttons are
  painted at once (LCP) and only settle. Act `words` (stage host `.thero__stage`) draws one greeting as 10 000 particles
  inside `.thero__word` (the box: the side opposite the text on wide screens, on top on portrait ones); its own idle
  cycle + `words.hero.flow` (scroll) fly it through 13 greetings, each script with its arrival rhythm (from the right ·
  from the left · from the centre · the headline first); the box flies to the middle while the text leaves; `scatter` at
  the end. Pointer = the "voice" (trail of 6 points, particles swirl away and glow), touch = a ripple. css tier / no JS:
  `public/media/words/word-<i>.webp` as CSS MASKS over a token gradient (never an LCP image); the css tier crossfades four.
- **translation-crafts** (`Crafts.astro`): once — words rise, the crafts arrive from their sides (× env.dir), the line
  draws from both into one seal.
- **translation-docs** (`Documents.astro`): wide + tall: sticky (`.is-scrub`), the three groups take turns; small: each
  sheet scrubbed while it crosses. `moment()` = sheet in → scan light down → seal presses (ink ring, tiny shake). Rows
  flip by where the light is (`flip()` on change): Arabic out by WHOLE words, English in with ScrambleText (Latin only),
  `{marked}` names / numbers get `.is-checked`. The sheets are decorative (aria-hidden) and always `dir="ltr"` inside.
- **translation-voice** (`Voice.astro`): a conductor on gsap.ticker (only on screen) plays the channel's score
  (`SCORE`: who speaks, lit caption words — whole words — and the bridge's flow). Wide: sticky, the scroll turns the dial
  knob (× env.dir) with a rest per channel, dial buttons scroll to their channel; small: the voices stick to the top and
  the kind in the middle sets the channel. `[data-mode]` on the section (remote = dashed bridge).
- **translation-fields** (`Fields.astro`): chips light in sequence on every entry (dictionary thumb index); term pairs
  on hover / focus (CSS).
- **translation-ring** (`Languages.astro`): CSS 3D cylinder, each word placed every frame (translate3d on the circle,
  lean ≤ ±26°: never mirrored; opacity by depth; 2 bands, 3 on narrow screens). Turns × env.dir, tilts with scroll and
  pointer; hover / focus pauses and shows the language name. No JS: a plain list.
- **translation-more** · **translation-how** · **translation-why** · **translation-faq** (+ accordion):
  drawn moments once; `how` = one scrubbed progress moves a sheet node to node (positions measured from the DOM, so any
  direction / layout), checks draw, then it slips into the envelope, flap + wax seal; `why` = magnifier scrubbed over a
  name and a date (a scaled copy inside the glass), envelope fold, ringed day, four areas under one roof.
- **translation-call** (`Call.astro`): its own `words` act (host `.tcall__stage`): `scatter` 1 → 0 while the section
  arrives, the visitor's greeting (`FINAL_WORD`: ar «مرحبًا» · en "Welcome") settles above the buttons.
- Point clouds: `node scripts/build-word-clouds.mjs` (Noto fonts via the Google Fonts API, only points ship) · stills:
  `npm run dev` then `node scripts/render-words-still.mjs` · QA: `node scripts/qa-translation.mjs <outDir>`.

### Hotels page — "The Night the Hotel Wakes" (`views/HotelsPage.astro`, `views/hotels/`)

Copy: `views/hotels/copy.ts` (= docs/copy/hotels.md v1). Eleven sections; NO pin: sticky screens + scrub.
FOUR stage hosts, each an act `hotel` (acts/hotel.ts) with its own reel and worlds, all through the one renderer and
SHARING one pair of render targets + one environment map: `.hstory` (story: model, lobby) · `.hstages__stage` (resort) ·
`.hsuite` (suite: corridor, chandelier) · `.hcall__stage` (call: key). The act's finish pass is a LENS every world can
drive (`HotelWorld.lens`, hotel-kit.ts): tilt-shift depth of field from the mip chain (`dof`, `focus`, `band`), anamorphic
streaks, a warm filmic grade (ACES + navy shadows / champagne highlights, `warm`), chromatic aberration at the edges,
vignette, grain, and a shockwave `ring` (the bell). Cameras breathe with `handheld(t)` (hotel-kit.ts) — no device branch.
- **hotels-thread** (on `.hstory__stage`, ONE sticky host behind sections 1–3, like `legal-thread`): measures the three
  `[data-shot]` sections and writes the reel `hotel.story.cut`: `model` → revolving door (wings 4, starts 0.62 screens before
  the hero lets go, lasts 1.05; its turn eased like a heavy door, `hotel.dolly` pushes the camera to the entrance and the
  lens dollies through) → `lobby` (`hotel.walk` = progress through the section) → pivot pane (wings 2, from 0.95
  screens before the properties) → `model` staged 'properties'. css tier: nothing (each section shows its stills).
- **hotels-hero** (`Hero.astro`, 280lvh sticky): LCP = slogan + lead + buttons painted at once over our still
  `hotels-model(-rtl|-m).webp`; the H1 (the name) rises by words from its mask; the huge slogan's words settle from below
  with a champagne glint that cools to white (transforms + colour: never hidden). Scroll → `hotel.build` (hurries the act's
  own 6 s build), `push` (the operator camera: push-in + orbit), `night` (the studio's dusk window deepens, the far city
  wakes), `wake` (the FIRST window, a held beat, then the cascade); mouse → `hotel.pointer` (the lamp + parallax);
  `.hhero__pad` (touch-action: pan-y) → `hotel.spin` with inertia. css tier: `--night`.
- **hotels-own** (`Own.astro`): heading by words; the pillar list crossing the screen → `hotel.pillars` 0…3 (+ `.is-on` on
  the DOM pillars) — each pillar ARRIVES (pours from the ceiling, lands with a ring over the marble, the camera dips); the
  staged line's words brighten 0.5 → 1 with `hotel.staged` (the skylight opens, the camera cranes up to the chandelier).
- **hotels-properties** (`Properties.astro`, sticky `.is-scrub`): progress → `hotel.property` with a rest per property;
  buttons (`aria-pressed`) glide to a rest; css tier: `.hprops__still.is-on`.
- **hotels-lift** (`Departments.astro`): the elevator. One trigger, one unit per floor: doors close → the needle sweeps
  (`--needle` on `.lift`) → the doors part (`--open`; sideways ≥ 1024px, top / bottom on phones, pure CSS) → the floor's
  vignette (one paused timeline per `.vig`: strokes, `[data-pop]`, `[data-y]`, `[data-ring]`), scrubbed. The panel = links
  `#floor-<key>`; with JS they glide (stopPropagation: Lenis' anchor handler is on window). LTR art, nothing × env.dir.
- **hotels-stages** (`Stages.astro`, sticky `.is-scrub`, own host): progress → `hotel.day` 0…3 (dawn · morning · sunset ·
  night, a rest on each) + `hotel.stroll`; world `resort` (acts/hotel-resort.ts, shaders/hotel-day.glsl.ts: one sky
  function mirrored by the sea — sun glitter, clouds, foam; white villas, palms, a jetty; the sun casts real shadows; at
  night the windows wake ALONG THE SHORE — the resort re-lit). The stage of the moment `.is-active`; the track's sun glides
  (× env.dir). css tier: `hotels-resort-<moment>.webp` crossfade.
- **hotels-suite** (on `.hsuite__stage`, ONE sticky host behind sections 6–7): reel `hotel.suite.cut`: `corridor` → pivot pane
  (wings 2, 0.9 screens before «gains») → `chandelier`.
- **hotels-how** (`How.astro`, id="how", sticky): five units: walk to the step's door (`hotel.corridor` 0…5: k + 1 = at door
  k), the lock reads the card (`hotel.doors`: red → blink → green at .5), the door opens a crack; world `corridor` (ONE shell
  shader decides carpet / silk walls / wainscot / ceiling by normal; analytic downlights + sconce scallops + the doors'
  light spill; step doors on the wall opposite the text). DOM: the step `.is-active`, five lock lights `.is-green`.
- **hotels-gains** (`Gains.astro`, sticky): six units → `hotel.tiers` 0…6 (the top tier first); world `chandelier`
  (~3 900 instanced crystals in ONE draw, swinging in the vertex shader; faceted, reflect + refract with dispersion, glints
  streaked by the lens). Mouse anywhere / a finger on `.hgains__pad` → `hotel.touch` (NDC + speed): crystals near it swing
  away and ring down. The gain of the moment `.is-active`, its mark draws.
- **hotels-folio** (`Report.astro`, sticky, CSS 3D + SVG on every tier): ONE scrubbed timeline — the folio tilts up, its
  leather cover turns on the spine (rotationY × env.dir), the book glides to centre the spread (wide screens), the six
  abstract charts draw (DrawSVG, bars, dots, fill). NO figures. No JS: the sheet alone.
- **hotels-keyrack** (`Team.astro`, DOM + SVG): the keys are ARIA tabs (←/→ × reading order, Home/End); choosing one draws
  it out (y, tilt, the tag rings down: elastic), lights its cubby, crossfades its panel (`hidden` on the others). No JS:
  the plain list of links.
- **hotels-faq** + accordion (`Faq.astro`): stationery cards; the brass seal is pressed on the open card (it follows
  `aria-expanded` with a MutationObserver — independent of the accordion's listener order).
- **hotels-call** (`Call.astro`, sticky 230lvh, own host): section scroll → `hotel.key` (the key travels from the dark and
  turns its bow to the visitor); the words arrive once (time-based); the bell (hover, click, or keyboard focus on the
  button) rings: CSS waves + `hotel.bell`/`bellAt` → the lens's shockwave ring, dust blown outward, the brass flaring.
  World `key` (acts/hotel-key.ts: bow, collars, shaft, cut bit; a tag with the logo mark extruded from waysz-mark.svg,
  turned — never mirrored — on its back; a silk tassel; tag + tassel a damped double pendulum driven by the key's motion).
- Helpers for these scenes: `scenes/hotels-shared.ts` (`hotelAct`, `posterOf`, `posterMode`, `follow`).
- **Adding a moment**: write `acts/hotel-<x>.ts` exporting `create<X>World(kit): HotelWorld` (optionally a `lens`), add the
  key to `WORLDS` (acts/hotel.ts, each world is its own chunk) and to `HotelWorldKey` (bridge.ts), give the section a
  `stage-host` and a reel (`hotelReel('<x>')`), and call `hotelAct(env, host, reel, ['<x>'])` from its scene. Doors between
  one host's worlds come free (`reel.cut = { a, b, t, wings }`). Poster state for its still: `posterOf([...])`.
- Stills: `npm run dev` then `node scripts/render-hotel-stills.mjs [--only=…]` · QA: `node scripts/qa-hotels.mjs <outDir>`.

### contact-form — Contact page (`views/ContactPage.astro`)

Listens to `waysz:form-success`: the paper plane beside the button takes off once (MotionPath, × env.dir) and returns
quietly. Errors only show text (status / field errors fade in by CSS) — no shake. Nothing moves while typing.

### destinations (Motion Lab) — sticky cards that stack

Kept for the Motion Lab; Home uses `areas`.

### route-steps — Service template steps (Home uses `globe-route`)

Existing contract (route path + `.route__plane` + `.step.is-active`). v2: optional map/photo background
behind the route; the plane may be a `<Lottie mode="loop">` inside `.route__plane`.

### boarding-gate (Motion Lab)

`.pass` + `path.pass__perf` + `.stamp`. Home uses `boarding-pass`.

### text-scrub · services-filter · accordion · form-flight

Unchanged (see Motion Lab).

---

## Page storyboard v2 (waysz.org)

| Brief § | Section          | Media                                                                   | Motion                                                                |
| ------- | ---------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------- |
| —       | Intro            | logo                                                                    | `preloader` (unchanged)                                               |
| 1.1     | Header           | —                                                                       | transparent over the hero, dark glass after 80px · «خدماتنا» submenu  |
| 1.2     | Hero             | wing-view video at dusk inside the WebGL stage + shader clouds          | `hero-takeoff` (sticky, scrubbed) · stage act `flight` — BUILT        |
| 1.2b    | The Journey      | window-seat take-off sequence, dusk grade                               | `image-sequence` (pin 1) + 3 captions · cloud fly-through — BUILT     |
| 1.3     | main services (4 areas + translation) | photo per destination (justice, terminal at sunset, auditorium, code, hands writing a document), graded navy/amber | `areas` (sticky, from `MAIN_SERVICES`) · stage act `wipe` (5 shader transitions: cloud · liquid · light · iris · ink) · SVG icons — BUILT |
| 1.4     | Why WaysZ        | dusk sky above city lights                                              | `media-reveal` (sticky) → 6 reasons with icon micro-animations — BUILT |
| 1.5     | How we work      | NASA Black Marble globe (stage act `globe`) · still for the css tier     | `globe-route` (sticky) · HTML route line + steps — BUILT              |
| 1.6     | CTA              | runway at dusk (photo)                                                  | `approach` · CSS approach lights · `data-magnetic` — BUILT            |
| 1.7     | WaysZ Visa link  | terminal at sunset (photo)                                              | `boarding-pass` (3D tilt + SVG stamp) — BUILT                         |
| 1.8     | Footer           | logo                                                                    | `footer-landing` (runway + touchdown) — BUILT                         |
| 2       | Services         | a procedural night sky in the stage (act `sky`): one star per service, four constellations drawing the area emblems · our own stills for the css tier | `services-sky` · `services-hero` · `services-directory` (ARIA tabs + Flip) · `services-unite` · `ask-box` · `approach` — BUILT |
| 2.2     | Immigration group page | dusk window-seat video · borders globe (act `explore`)            | `page-hero` · `journey-route` · `dossier` · `boarding-pass` · `explore-globe` · `approach` — BUILT |
| 2.4     | Software group page | dusk city video inside the stage (act `glyphs`) · code photo         | `code-hero` · `code-forge` · `build-steps` · `ask-box` · `approach` — BUILT |
| 2.1     | Legal group page | 3D scales, colonnade and dusk light in the stage (act `justice`, dusk HDRI) · still for the css tier | `legal-thread` · `legal-hero` · `legal-weights` · `legal-colonnade` · `legal-why` · `legal-how` · `legal-faq` · `legal-consult` — BUILT |
| 2.3     | Exhibitions & Conferences group page | a procedural theatre in the stage (act `gala`): velvet curtain, hall, LED wall, turntable, expo, red carpet, badge · two stills of our own render for the css tier | `events-thread` · `events-hero` · `events-program` · `events-expo` · `events-arrivals` · `events-badge` · `events-interpret` · `events-types` · `events-roof` · `events-how` · `events-faq` · `events-consult` — BUILT |
| 3       | Service template | header photo of the service's area                                      | `data-split` · `route-steps` · `accordion`                            |
| 4       | About            | no stock media: the founder's portrait (client) + our own SVG arches and seals; no WebGL — editorial, dark/light rhythm | `about-thread` (the A→Z gold hairline, scrubbed, the column rule of Vision and Leadership) · `about-hero` · `about-quote` (words brighten with scroll) · `about-values` · `about-portrait` (curtain + subtle depth) · `data-split` / `data-reveal` / `data-draw` — BUILT |
| —       | Translation (main service) | no stock media: the particle word (stage act `words`, clouds baked from Noto fonts, 13 greetings) · our own stills (masks) for the css tier · decorative sheets, waves, dial, ring, envelope in DOM / SVG / CSS 3D | `translation-hero` · `translation-crafts` · `translation-docs` · `translation-voice` · `translation-fields` · `translation-ring` · `translation-more` · `translation-how` · `translation-why` · `translation-faq` (+ accordion) · `translation-call` — BUILT |
| —       | Hotels (main service) | one graded lobby photo for Home §1.3 only; the page ships no stock media: the act `hotel` on four hosts (drafting table, self-drawing blueprint, maquette with ~2 400 windows before a dusk window, turntable by a moonlit sea, lobby of light with marble and a chandelier · a resort through one day · a key-card corridor · a crystal chandelier · the golden key) with one lens (DOF, streaks, filmic grade, shockwave) · our own stills for the css tier · the elevator, the folio, the key rack, the stationery and the bell in SVG / CSS | `hotels-thread` (revolving door + pivot pane) · `hotels-hero` · `hotels-own` · `hotels-properties` · `hotels-lift` · `hotels-stages` · `hotels-suite` (pivot pane) · `hotels-how` · `hotels-gains` · `hotels-folio` · `hotels-keyrack` · `hotels-faq` (+ accordion) · `hotels-call` — BUILT |
| 5       | Contact          | none (calm, text first)                                                 | `contact-form` (a paper plane takes off once on success; status fades in; nothing moves while typing) — BUILT |

Pins: Home may use 3 and uses 1 — `image-sequence` (1.2b). The hero, `areas`, `media-reveal` and `globe-route`
are CSS sticky + scrub, not pins. Other pages: max 2.

## What to reuse on the next pages

| Need                                   | Take                                                                                   |
| -------------------------------------- | -------------------------------------------------------------------------------------- |
| Services: header photo per area tab    | the `wipe` act (pass the tab photos; set `bridge.areas.progress` from the tab index)   |
| Service template: steps                | `globe-route`'s HTML line + `.step.is-active` (without the globe) or `route-steps`     |
| A thread that runs through a page      | `about-thread` (`[data-knot]` markers; lane changes only inside empty padding)        |
| A block of decorative code             | `views/software/Code.astro` + `splitChars` / `measureCode` in `motion/code-glyphs.ts`  |
| A result that builds itself on scroll  | the `data-pop / grow / from / dim / hide / stroke` parts of `code-forge` (`buildTimeline`) |
| A solid 3D model in the stage          | the render-target pattern of `acts/justice.ts` (`prepare` + `prerender`), its spring physics and camera nodes |
| A cloth / curtain in 3D                | `curtainVertex` in `shaders/gala.glsl.ts` (pleats + analytic normal + hem lag) — no CPU physics |
| Bloom without an extra pass            | the `gala` render target: `generateMipmaps` + `LinearMipmapLinearFilter`, `textureLod` taps in the finish shader |
| A grabbable 3D object on a rope        | the badge in `acts/gala.ts`: verlet rope in camera space + a hinged card, a DOM pad that sends the pointer through the bridge |
| A drawn moment that plays with scroll  | `moment()` in `legal-weights.ts` (one paused timeline per `data-fx`)                   |
| Any dark photo section                 | `data-depth-scene` + `data-depth` on the photo wrapper, scrim gradient, `.link-arrow`  |
| Text as particles (any script)         | `acts/words.ts` + `scripts/build-word-clouds.mjs` (bake the shape whole; never split Arabic in the DOM) |
| A "translates itself" document         | `moment()` + `flip()` in `translation-docs.ts` (scan light, whole-word Arabic, ScrambleText on Latin only) |
| Kinetic type on a 3D ring              | `translation-ring.ts` (CSS 3D, lean ≤ ±26°, never mirrored)                            |
| A new main service                     | one entry in `MAIN_SERVICES` + i18n `areas` / `nav.areaLine` + `--color-area-<key>` + `EMBLEM` + `DEST` in Home `Areas.astro` (CLAUDE.md checklist) |
| A transition between two 3D pictures   | `shaders/door.glsl.ts` (`doorAt` + `doorShade`: revolving door / pivot pane, refraction, Fresnel, brass) |
| Several 3D worlds behind one host      | the reel + worlds of `acts/hotel.ts` (`HotelWorld`, `HotelKit` in `hotel-kit.ts`) |
| Several hosts of one act, low memory   | `shared` render targets + environment in `acts/hotel.ts` (only the active host draws) |
| A film lens on a 3D picture            | `HotelLens` (hotel-kit.ts) + the finish pass in `shaders/hotel.glsl.ts`: tilt-shift DOF and streaks from the mip chain, split-tone grade, CA, shockwave |
| Sky + sea that mirror each other       | `skyAt()` in `shaders/hotel-day.glsl.ts` (sun glitter, clouds, foam, keyframed time of day) |
| Thousands of swinging instances        | `crystalVertex` in `shaders/hotel-suite.glsl.ts` (InstancedBufferGeometry, anchors + swing in the vertex shader, dispersion) |
| A logo in 3D (never mirrored)          | the tag of `acts/hotel-key.ts` (SVGLoader on the mark's raw SVG, extruded; the back face turned, not scaled −1) |
| A drawing that draws itself in 3D      | `lineBuffer()` (hotel-kit.ts) + `lineVertex` / `lineFragment` in hotel.glsl.ts (`aOrder` vs `uDraw`, a bright pen tip) |
