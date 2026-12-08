/**
 * Shared state between the DOM scenes (which own scroll) and the WebGL stage (which only draws).
 * Scenes write, the stage reads every frame. No three.js import here, so scenes stay light.
 */
/** Media toolkit (ImageSequence `veil` mode): a sequence can hand its frames to a stage act. No page uses this hand-off
 *  since Home became "The City of Ways"; the sequence then draws on its own 2D canvas. */
export const flight = {
  live: false,                               // true while a stage act draws the sequence
  mix: 0,                                    // 0 = hero plate (video) · 1 = journey plate (image sequence)
  push: 0,                                   // hero scroll progress 0…1 (camera pushes into the clouds)
  veil: 0,                                   // 0…1 cloud white-out
  veilPage: 0,                               // 0 = warm cloud white · 1 = page background (end of the journey)
  speed: 0,                                  // 0…1 light streaks on the journey
  frame: null as ImageBitmap | null,         // current journey frame (decoded)
  frameFocus: 0.5,                           // horizontal focal point of that frame (0…1)
  frameId: -1,                               // changes whenever `frame` changes
};

/**
 * Home — "The City of Ways" (docs/home-creative-treatment.md). Written by the Home scenes (city-thread on the ONE sticky
 * stage host, city-hero, city-journey, areas, city-why, city-how, city-call), read by acts/city.ts. Scenes never import three.
 * `film` is the camera's place in the film: for each section after the hero, +1 while it ENTERS (its top crosses the screen
 * from the bottom to the top) and +1 while it HOLDS (its sticky range); so it rises 0 → 10 through the page and reverses.
 *   0–1 journey enters (the hero leaves) · 1–2 journey · 2–3 areas enter · 3–4 the tour · 4–5 why enters · 5–6 why ·
 *   6–7 how enters · 7–8 how · 8–9 the call enters (the camera rises) · 9–10 the call (the mark)
 */
export const CITY_SHOTS = ['hero', 'journey', 'areas', 'why', 'how', 'call'] as const;
export const city = {
  film: 0,
  journey: 0,                                // 0…1 progress through the journey's sticky screen (the three captions)
  tour: 0,                                   // §1.3: 0 = the title · k = district k (1…6) at rest · fractions = flying between
  sides: [1, -1, 1, -1, 1, -1] as number[],  // per district: +1 = its landmark is framed on the right of the screen (the card reads left)
  how: 0,                                    // §1.5: 0…3 the light along the boulevard, one station per step
  box: { x: 0, y: 0, w: 1, h: 1 },           // §1.6: where the whole mark is framed (CSS px inside the stage host)
  compact: false,                            // portrait screens: the city sits above the text
  pointer: { x: 0, y: 0 },                   // desktop: the mouse (NDC, -1…1) moves the camera in depth
  poster: '' as '' | 'aerial' | 'mark' | 'legal' | 'travel' | 'events' | 'software' | 'translation' | 'hotels',   // dev only (?city=…): the stills
};
/** journey progress → its three beats (shared by scenes/city-journey.ts and the act, so caption and light agree) */
export const JOURNEY = {
  captions: [0, 0.33, 0.62] as const,       // where each caption takes over
  hub: 0.6,                                  // the camera reaches the hub
  listen: [0.34, 0.6] as const,              // caption 2: the hub pulses
  guide: [0.64, 0.8] as const,               // caption 3: one road lights up from the hub …
  travel: [0.76, 0.97] as const,             // … and a light travels it to its destination
};
export const span01 = (x: number, [a, b]: readonly [number, number]) => Math.min(Math.max((x - a) / (b - a), 0), 1);

type Listener = (live: boolean) => void;
const listeners = new Set<Listener>();

/** Scenes use this to switch between their own 2D/CSS rendering and the stage. */
export function onStageLive(fn: Listener) {
  listeners.add(fn);
  fn(flight.live);
}
export function setStageLive(live: boolean) {
  if (flight.live === live) return;
  flight.live = live;
  listeners.forEach((fn) => fn(live));
}

/**
 * Immigration page — "Explore the world". Handed to scenes/explore-globe.ts by acts/explore.ts once the globe
 * is ready. The scene owns the DOM (pointer, combobox, message); the act owns the 3D (rotation, picking, flight).
 * Positions are CSS pixels inside the stage host.
 */
export interface ExploreControls {
  pick(x: number, y: number): string | null;   // country id (ISO alpha-2) under a point, or null
  hover(id: string | null): void;              // highlight a country
  drag(dx: number, dy: number): void;          // rotate by a pointer movement
  release(vx: number, vy: number): void;       // let go with a velocity (px/s) → inertia
  zoom(factor: number): void;                  // multiply the zoom (clamped)
  flyTo(id: string, onLand: () => void): void; // turn to the country, fly the plane from Egypt, then call back
  setAuto(on: boolean): void;                  // gentle rotation while idle
  setLayout(side: 1 | -1, compact: boolean): void;
}

/**
 * Software page hero — "Code in flight". Written by scenes/code-hero.ts, read by acts/glyphs.ts.
 * The scene measures where every character of the DOM code sits (CSS pixels inside the stage host); the act
 * lands one instanced glyph on each of them, so the canvas can take over from the DOM without a jump.
 */
export interface CodeGlyph { ch: string; x: number; y: number; tone: number }   // x, y: top-left of the character cell · tone: 0 ink · 1 accent · 2 string · 3 dim
export interface CodeLayout { glyphs: CodeGlyph[]; cellW: number; lineH: number; fontPx: number; family: string; weight: string }
export const code = {
  layout: null as CodeLayout | null,
  version: 0,                                // changes whenever `layout` is measured again (resize)
  settled: false,                            // the DOM entrance has finished: the canvas may take over
  leave: 0,                                  // hero scroll progress 0…1: the code lifts off and flies away
  plate: [0, 1] as [number, number],         // footage box behind the screen: top offset and height, in screen heights
};

/**
 * Legal page — "From uncertainty to balance". Written by scenes/legal-thread.ts (the page), legal-weights.ts
 * (the six services) and legal-colonnade.ts (the walk between the columns); read by acts/justice.ts.
 * Sections, in page order: 0 hero · 1 services · 2 colonnade · 3 why · 4 how · 5 faq · 6 consult.
 */
export const justice = {
  shot: 0,                                   // section index + progress inside it (0…7): moves the camera
  count: 0,                                  // how many service weights scrolling has put on the pan (0…6)
  focus: -1,                                 // service under the pointer / keyboard focus: its weight goes on too (-1 = none)
  final: false,                              // the last small weight: the consult section has arrived → perfect balance
  walk: 0,                                   // 0…1 along the colonnade
  veil: 0,                                   // 0…1 sweep of light that hides the cut into the colonnade
  side: 1 as 1 | -1,                         // 1 = the scales stand on the right of the text (LTR) · -1 = on the left (RTL)
  compact: false,                            // small / portrait screens: the scales hold the upper part of the screen
  poster: false,                             // dev only (?scales=poster): balanced, centred, still — to re-render the poster
  icons: [] as string[],                     // one SVG path (48 × 48 box) per service: engraved on its weight
  impact: 0,                                 // counts the weights that have landed (the DOM may react)
};

/**
 * Exhibitions & Conferences page — "The show is about to begin". Written by scenes/events-thread.ts (the page)
 * and the section scenes; read by acts/gala.ts. ONE world: a theatre with its foyer, the red carpet from the street
 * door to the stage. Sections, in page order: 0 hero · 1 services · 2 expo · 3 arrivals · 4 register ·
 * 5 interpret · 6 types · 7 roof · 8 how · 9 faq · 10 consult.
 */
export const GALA_BOOTHS = 20;               // stands on the expo floor (acts/gala.ts builds them, scenes/events-expo.ts raises them)
export const gala = {
  shot: 0,                                   // section index + progress inside it (0…11): moves the camera
  open: 0,                                   // 0 = curtain closed · 1 = drawn open (hero opens it, the consult closes it)
  carpet: 0,                                 // 0…1: the red carpet unrolled from the street door to the stage
  plan: 0,                                   // 0…1: floor-plan lines drawn on the foyer floor
  booths: 0,                                 // 0…BOOTHS: how many stands have risen (fractions = rising)
  booth: -1,                                 // stand lit by the DOM (hover / focus on its legend button), -1 = none
  hover: -1,                                 // stand under the pointer, found by the act (the DOM shows its label)
  onHover: null as ((i: number) => void) | null,   // act → scene: the stand under the pointer changed
  badge: 0,                                  // 0…1: the badge on its lanyard drops into view
  scan: 0,                                   // 0…1: the line of light across the QR code
  seats: 0,                                  // 0…1: share of the hall's seats lit (attendees registered)
  grab: { down: false, x: 0, y: 0 },         // pointer on the badge pad (host NDC, -1…1)
  waves: 0,                                  // 0…1: the sound waves from the interpreter booths
  led: 0,                                    // 0…1: the LED wall show (brightness)
  turn: 0,                                   // 0…7: the turntable brings event type n to the front
  beams: 0,                                  // 0…1: the four beams of "under one roof" converge
  final: 0,                                  // 0…1: the finale — spotlights converge on the call
  flashes: 0,                                // 0…1: press camera flashes
  veil: 0,                                   // 0…1: dip into the dark at a camera cut
  side: 1 as 1 | -1,                         // 1 = the text sits on the left (LTR) · -1 = on the right (RTL)
  compact: false,                            // small / portrait screens
  poster: '' as '' | 'curtain' | 'hall',     // dev only (?gala=curtain|hall): a still for the css tier
  lang: 'ar' as 'ar' | 'en',                 // the word on the badge
  icons: [] as string[],                     // one SVG path (48 × 48 box) per event type: engraved on its medallion
};

/**
 * Services page — "The sky of services". Written by scenes/services-sky.ts (the page), services-hero.ts,
 * services-directory.ts (tabs, cards) and services-unite.ts; read by acts/sky.ts.
 * Every service is a star, every area a constellation that draws its emblem: 0 legal (scales) · 1 travel (a plane
 * on its route) · 2 events (a stage in a spotlight) · 3 software (</>). Stars are numbered in the order of
 * src/data/services.ts (0…33), like the cards' `data-star`.
 */
export const SKY_AREAS = ['legal', 'travel', 'events', 'software'] as const;
/** «جهة واحدة تنسّق كل شيء»: where each arc starts drawing in `sky.unite` (one per item, in the order of the text) */
export const UNITE = { order: [1, 2, 3, 0], at: [0.16, 0.32, 0.48, 0.64], span: 0.14, final: 0.8 } as const;
export const sky = {
  focus: -1,                                 // constellation the camera frames: -1 = the whole sky · 0…3 = an area
  box: { x: 0, y: 0, w: 1, h: 1 },           // where on screen to frame it (CSS px inside the stage host)
  push: 0,                                   // 0…1 hero scroll: the camera drifts closer
  night: 0,                                  // 0 = twilight (top of the page) · 1 = deep night
  unite: 0,                                  // 0…1: arcs join the four constellations into one sign (see UNITE)
  hot: -1,                                   // star lit by the DOM (card under the pointer / keyboard focus), -1 = none
  pointer: { x: 0, y: 0, on: false },        // pointer over open sky (host px) — the act finds the star under it
  hover: -1,                                 // star under the pointer (found by the act)
  hoverAt: { x: 0, y: 0 },                   // its position on screen (host px)
  onHover: null as ((i: number) => void) | null,   // act → scene: the star under the pointer changed
  compact: false,                            // portrait screens: the four constellations stand in a column
  poster: '' as '' | 'scatter' | 'all' | (typeof SKY_AREAS)[number],   // dev only (?sky=…): stills for the css tier
};

/**
 * Certified Translation & Interpreting — "The Living Word". Written by scenes/translation-hero.ts and
 * translation-call.ts, read by acts/words.ts (two acts of the same kind: the hero's and the call's host).
 * Positions are CSS pixels inside the act's host. The words are the baked clouds of scripts/build-word-clouds.mjs.
 */
export interface WordsState {
  box: { x: number; y: number; w: number; h: number };   // where the word stands (its DOM box)
  flow: number;                              // hero: scroll progress through the words (0…1 = WORDS_SCROLL words)
  scatter: number;                           // 0 = formed · 1 = dispersed (hero leaving · the call before it settles)
  pointer: { x: number; y: number; on: boolean };         // mouse over the section (the "voice")
  tap: { x: number; y: number; n: number };  // a touch: `n` counts taps (the act starts a ripple when it changes)
}
const wordsState = (): WordsState => ({
  box: { x: 0, y: 0, w: 1, h: 1 }, flow: 0, scatter: 0, pointer: { x: 0, y: 0, on: false }, tap: { x: 0, y: 0, n: 0 },
});
export const WORDS_SCROLL = 4;               // words the hero's scroll moves through (the idle cycle adds its own)
export const words = {
  hero: wordsState(),
  call: wordsState(),
  poster: -1,                                // dev only (?words=<index>): one word, formed and still, on black — for the stills
};

/**
 * Hotel Management & Operation — "The Night the Hotel Wakes". Written by the page's scenes (scenes/hotels-*.ts), read by
 * acts/hotel.ts and its worlds (acts/hotel-*.ts). A reel = what ONE act instance (one host) draws: world `a`, or a door
 * from `a` to `b` (0 < t < 1; wings 4 = the revolving door · 2 = a pivot pane, its lighter form). Hosts and reels:
 *   story   chapters 1–3 (.hstory): model → revolving door → lobby → pivot pane → model staged 'properties'
 *   resort  chapter 5: the resort through one day (world `resort`)
 *   suite   chapters 6–7 (.hsuite): the key-card corridor → pivot pane → the crystal chandelier
 *   call    chapter 11: the golden key and the reception bell (world `key`)
 */
export type HotelWorldKey = 'model' | 'lobby' | 'resort' | 'corridor' | 'chandelier' | 'key';
export interface HotelReel {
  cut: { a: HotelWorldKey; b: HotelWorldKey; t: number; wings: 2 | 4 };   // wings 4 = revolving door · 2 = pivot pane
}
export const hotelReel = (a: HotelWorldKey): HotelReel => ({ cut: { a, b: a, t: 0, wings: 4 } });
export const HOTEL_PROPERTIES = 3;           // hotel tower · serviced apartments · resort villas by the sea
export const HOTEL_STEPS = 5;                // the key-card doors of the corridor (section 6, five steps)
export const HOTEL_TIERS = 6;                // the chandelier's tiers (section 7, six gains)
export type HotelPoster = '' | 'model' | 'lobby' | 'hotel' | 'apartments' | 'resorts' | 'dawn' | 'morning' | 'sunset' | 'night'
  | 'corridor' | 'chandelier' | 'key';
export const hotel = {
  story: hotelReel('model'),                 // the sticky host behind chapters 1–3
  resort: hotelReel('resort'),               // chapter 5
  suite: hotelReel('corridor'),              // the sticky host behind chapters 6–7
  call: hotelReel('key'),                    // chapter 11
  stage: 'hero' as 'hero' | 'properties',    // how the model world is staged: the drafting table · the turntable at night
  build: 0,                                  // 0…1 the least the build may show (scroll hurries the entrance; the act builds by itself)
  push: 0,                                   // 0…1 the hero's scroll: the camera pushes in and orbits the maquette
  night: 0,                                  // 0…1 night falls over the maquette (the sky deepens)
  wake: 0,                                   // 0…1 its windows light up: the first one, then the cascade
  dolly: 0,                                  // 0…1 the revolving door: the camera dollies toward the entrance
  walk: 0,                                   // 0…1 the camera's walk into the lobby
  pillars: 0,                                // 0…3 the three lights of the lobby (the guest · the team · the investment)
  staged: 0,                                 // 0…1 the staged line: the skylight opens fully (the camera cranes up)
  property: 0,                               // 0…2 the maquette on its turntable (fractions = one sinks, the next rises)
  pointer: { x: 0, y: 0, on: false },        // the mouse over the hero (host NDC, -1…1) carries the lamp
  spin: 0,                                   // a finger turns the maquette (radians; the scene adds the inertia)
  side: 1 as 1 | -1,                         // 1 = the model stands right of the text (LTR) · -1 = left (RTL)
  compact: false,                            // portrait / small screens: the model holds the upper part of the screen
  day: 0,                                    // 0…3 the resort's day: dawn · morning · sunset · night (fractions = the light moving)
  stroll: 0,                                 // 0…1 the camera's walk along the resort's shore
  corridor: 0,                               // 0…1 the walk down the corridor
  doors: 0,                                  // 0…5 key-card doors reached (fractions: the one being reached; red → green at .5)
  tiers: 0,                                  // 0…6 the chandelier's tiers lit, one per gain
  touch: { x: 0, y: 0, on: false, v: 0 },    // the pointer / a finger in the chandelier (host NDC) and its speed
  key: 0,                                    // 0…1 the golden key travels forward and is handed to the visitor
  bell: -100,                                // act time (s) the reception bell last rang (the shockwave starts there)
  bellAt: { x: 0.7, y: 0.25 },               // where the bell is on the call's host (0…1, y up)
  poster: '' as HotelPoster,                 // dev only (?hotel=…): stills for the css tier
};

/**
 * Software page — the two sections after the services. Boxes are CSS px inside the act's host; the act fits the 3D into
 * them, so CSS alone decides the framing on every screen and in both directions.
 *   robot   «حلول الذكاء الاصطناعي», "The Awakening": written by scenes/software-ai.ts, read by acts/robot.ts
 *   device  «تطبيقات الموبايل», "An App Assembles": written by scenes/software-mobile.ts, read by acts/device.ts
 * `step` is the DOM's place (0 = the intro · 1…5 = a service at rest · fractions = crossing); `x` is the raw scroll through
 * the sticky screen (0…6), so the 3D can keep building between two resting places.
 */
export interface StageBox { x: number; y: number; w: number; h: number }
const stageBox = (): StageBox => ({ x: 0, y: 0, w: 1, h: 1 });
export const robot = {
  wake: 0,                                   // 0…1 the section arriving: past ~0.5 the robot powers on (time-based), back below ~0.15 it sleeps
  step: 0,                                   // 0 intro · 1 chat · 2 sheets · 3 document · 4 charts · 5 systems
  box: stageBox(),                           // where the robot stands (.ai__figure)
  holo: stageBox(),                          // where its holograms float (.ai__holo; the chat bubbles are DOM inside it)
  side: 1 as 1 | -1,                         // the page direction: 1 = LTR (the holograms float on the robot's screen-left)
  pointer: { x: 0, y: 0, on: false },        // desktop: the mouse (host NDC, -1…1) — the head and the eyes follow it
  poster: false,                             // dev only (?software=robot): awake, neutral, centred — for the still
};
export const device = {
  x: 0,                                      // -1…0 the section arriving · 0…6 the sticky screen (see acts/device.ts for the beats)
  step: 0,                                   // 0 intro · 1…5 the services (the DOM's place)
  box: stageBox(),                           // where the device stands (.app__figure)
  pointer: { x: 0, y: 0, on: false },        // desktop: the mouse tilts the device
  poster: false,                             // dev only (?software=device): the still
};
