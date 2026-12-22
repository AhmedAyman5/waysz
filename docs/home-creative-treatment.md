# Home v3 — "Six Films, One Mark" («ستة أفلام.. وعلامة واحدة»)

Replaces "The Journey" (v1: real footage, but only a flight) and "The City of Ways" (v2: all six services, but a
procedural city that looked like a game).

## The idea

Six services stand side by side as six real films: the scales, a traveller at a window, a lectern under its lamp, hands
on a keyboard, a pen on paper, a hotel lobby. With the scroll they slide together and their outline becomes the WaysZ mark:
**many ways, one destination** — the headline, told by the page itself. At the end the same six films stand as six doors
and open onto one warm entrance.

## Rules

1. **Everything is real.** Only real footage and real photos (sources in `docs/media-credits.md`). WebGL adds what a lens
   would: glass, refraction, light, grain. No modelled objects, no illustrated scenes.
2. **One director.** Every picture has the same grade: deep navy shadows, warm highlights, muted colour, soft contrast,
   shallow focus, a slow camera.
3. **Travel is one of six.** Planes and airports only in the Immigration panel / card and the WaysZ Visa band. On Home the
   cursor and the progress rail are a point of warm light. The plane in the logo stays: it is the logo.
4. **Everything leads somewhere.** Each panel, card, stop and strip is a real link; every service page, About, Services,
   Contact and WaysZ Visa can be reached from the body of the page.
5. No pins. Long moments are CSS `sticky` + scrub, none holds the screen longer than it has something to say.

## Storyboard

| # | Section | What you see | What it does | Files |
| - | ------- | ------------ | ------------ | ----- |
| 0 | Intro | six lines of light draw the mark, then the night lifts in six slats | each slat uncovers one film, which lights up | `Preloader`, `scenes/preloader` |
| 1 | Hero | six tall films edge to edge, thin glass seams, emblem + name on each; H1, lead, two buttons below | attention moves on by itself; pointer / focus opens a panel with weight | `home/Films`, `scenes/films`, act `films` |
| 2 | One mark | the wall parts into slabs, joins, its outline becomes the mark, night turns to paper | scroll only, about one screen long | same |
| 3 | About | light editorial page: slogan, two paragraphs, button, the founder strip | the mark settles beside the text and scrolls on with it | `home/About` |
| 4 | Services | «مجالات خدماتنا»: six photo cards, 10/7/7 + 7/7/10 | the film plays on hover / when centred; small links to pages and sections; the photo grows into the page it opens | `home/Areas`, `scenes/home-cards` |
| 5 | One request | four requests over four full-screen photos | a line of light runs from the request through its services, each stop a link | `home/Request`, `scenes/home-request` |
| 6 | Why | light, calm: the title holds, six reasons pass | each icon draws itself once | `home/Why`, `scenes/home-why` |
| 7 | How | four films: a hand on a laptop, papers, a plan, a handshake | one step at a time; the line fills | `home/How`, `scenes/home-how` |
| 8 | WaysZ Visa | the boarding pass as one low band | before the call, so the page does not end on travel | `home/Visa compact` |
| 9 | Call | six doors open onto a real entrance hall | title, text, button; then the footer | `home/Call`, `scenes/home-doors` |

Rhythm: dark film → light About → dark cards → full-screen photos → light Why → dark films → a low band → the doors.

## Phones and tablets

- **Hero**: a 3 × 2 wall of films over the headline, names at the foot of each; a tap opens the page. The same six films
  make the mark as a 3 × 2 mosaic, which rests above the About text.
- **Services**: one row to swipe (83% wide, the next card looks in), a coloured dash per card; tablets 2 × 3.
- **One request**: one request at a time, its services run down the line of light.
- **How**: portrait crops of the four films. **Call**: the same six doors.

## Without WebGL, without JavaScript

- css tier: the same layout moved with `transform` + `clip-path`; the mark is a hole in a sheet of paper that closes in.
- No JS: the six posters side by side with their names and links, the hero text, the mark cut out of the posters with a CSS
  mask, and every section in plain flow.

## The films

- Steps 1 and 3 of "How we work" are real footage (Mixkit, Free License).
- The six service films and steps 2 and 4 are real photos (Unsplash) filmed by a slow camera: a depth map per photo, a closed
  move with parallax and shallow focus, seamless 8 s loops (`scripts/render-home-films.mjs`). Reason: every Mixkit clip that
  fitted these shots is under the Restricted License. To replace one with footage, keep its file names, sizes and the grade.
