/**
 * Shaders of the act `hotel` (Hotel Management & Operation page, "The Night the Hotel Wakes").
 * World shaders draw into the act's own render targets (linear HDR, colours already converted to linear by the act);
 * the finish shader puts one picture — or a revolving door between two of them — on the shared canvas:
 * bloom from the targets' own mip chain, god rays from a light on screen, ACES, vignette, grain.
 * #define RAYS = ray-march samples (always 32).
 */
import { doorChunk } from './door.glsl';

export const sqChunk = /* glsl */ `
float sq(float x) { return x * x; }`;
export const hash = /* glsl */ `${sqChunk}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`;

/** the room around the drafting table → the night sky over the turntable (stars, a low band of light) */
export const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const skyFragment = /* glsl */ `
precision highp float;
uniform vec3 uRoom, uLamp, uTop, uLow;
uniform vec3 uLampDir;
uniform float uOpen, uTime;
uniform float uDusk, uNight;                 // the studio's tall window (hero only): dusk sky … deep night
uniform vec3 uHorizon, uCity;
varying vec3 vDir;
${hash}
vec3 starsAt(vec3 d, float density) {
  vec3 c = d * 260.0, cell = floor(c);
  float h = hash3(cell);
  float star = step(density, h) * smoothstep(0.16, 0.0, length(fract(c) - 0.5)) * smoothstep(0.02, 0.25, d.y);
  return vec3(star * (0.5 + 0.5 * sin(uTime * (0.6 + h * 2.0) + h * 80.0)));
}
void main() {
  vec3 d = normalize(vDir);
  // the room: almost black, a warm breath of the lamp on its side
  vec3 room = uRoom * (0.55 + 0.45 * smoothstep(-0.3, 0.5, d.y)) + uLamp * pow(max(dot(d, uLampDir), 0.0), 6.0) * 0.08;
  // the studio's tall window behind the table: a dusk sky over a far city — night deepens it, the city lights up
  if (uDusk > 0.001 && d.z < -0.1) {
    float az = atan(d.x, -d.z), el = d.y;
    float inside = smoothstep(0.9, 0.86, abs(az)) * smoothstep(-0.12, -0.1, el) * smoothstep(0.62, 0.58, el);
    vec3 hi = mix(uLow * 1.4, uTop * 0.35, uNight);
    vec3 band = mix(uHorizon * 1.15, uHorizon * 0.14 + uLow * 0.4, smoothstep(0.0, 0.85, uNight));
    vec3 sky = mix(band, hi, smoothstep(-0.02, 0.32 - 0.12 * uNight, el));
    sky += starsAt(d, 0.994) * smoothstep(0.45, 1.0, uNight) * 1.2;
    // the far city: a low skyline of towers of every width; its windows wake as tiny points (out of focus, soft), a few
    // brighter lamps as bokeh — none at dusk, the first ones as night falls, then the whole city
    float w1 = floor(az * 46.0), w2 = floor(az * 130.0);
    float roof = 0.004 + 0.022 * pow(hash(vec2(w1, 3.0)), 2.2) + 0.012 * step(0.82, hash(vec2(w2, 5.0))) * hash(vec2(w2, 9.0));
    float city = smoothstep(roof + 0.0015, roof - 0.0015, el);
    sky = mix(sky, uRoom * 0.7 + uLow * 0.05, city);
    vec2 g = vec2(az * 260.0, el * 420.0);
    vec2 cell = floor(g);
    float h = hash(cell);
    float wake = smoothstep(0.15 + h * 0.8, 0.2 + h * 0.8, uNight);
    float lit = step(0.8, hash(cell + 11.0)) * smoothstep(0.42, 0.1, length(fract(g) - 0.5)) * step(el, roof - 0.002) * step(-0.09, el);
    sky += uCity * lit * wake * (0.35 + 0.5 * hash(cell + 3.0));
    vec2 gb = vec2(az * 34.0, el * 60.0);
    vec2 cb = floor(gb);
    float hb = hash(cb + 21.0);
    float lamp = step(0.86, hb) * smoothstep(0.5, 0.15, length(fract(gb) - 0.5)) * step(-0.08, el) * step(el, 0.01);
    sky += uCity * lamp * smoothstep(0.35 + hb * 0.5, 0.45 + hb * 0.5, uNight) * 0.28;
    // mullions: the window's frame (dark bars)
    float bars = max(smoothstep(0.006, 0.0, abs(fract(az / 0.3 + 0.5) - 0.5) * 0.3), smoothstep(0.004, 0.0, abs(el - 0.34)));
    sky = mix(sky, uRoom * 0.5, bars);
    room = mix(room, sky, inside * uDusk);
  }
  // the night: deep blue, lighter at the horizon, stars
  vec3 night = mix(uLow, uTop, pow(smoothstep(-0.08, 0.7, d.y), 0.7)) + starsAt(d, 0.993) * 1.6;
  gl_FragColor = vec4(mix(room, night, uOpen), 1.0);
}`;

/**
 * The windows of the maquette: instanced quads on the faces of every floor. Each one lights up at its own moment of
 * the wave (`uWake`: lower floors first, then the rest, a few never light), with a short flare when it comes on.
 */
export const windowVertex = /* glsl */ `
attribute float aSeed;
attribute float aLevel;
attribute float aFirst;
uniform float uWake;
varying vec2 vUv;
varying float vLit, vSeed, vFlare;
varying vec3 vN, vView;
void main() {
  vUv = uv; vSeed = aSeed;
  // one window first (a held beat), then the cascade: lower floors first, a few rooms never light
  float th = aFirst > 0.5 ? 0.02 : 0.16 + 0.78 * (aLevel * 0.55 + fract(aSeed * 7.31) * 0.45);
  float on = aFirst > 0.5 ? smoothstep(th, th + 0.05, uWake) : smoothstep(th, th + 0.035, uWake) * step(0.06, fract(aSeed * 91.7));
  vLit = on;
  vFlare = on * (1.0 - smoothstep(th + 0.035, th + (aFirst > 0.5 ? 0.3 : 0.12), uWake)) * (1.0 + aFirst * 1.5);
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0));
  vView = cameraPosition - wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const windowFragment = /* glsl */ `
precision highp float;
uniform vec3 uWarm, uWhite, uGlass, uSky, uFrame;
varying vec2 vUv;
varying float vLit, vSeed, vFlare;
varying vec3 vN, vView;
void main() {
  vec2 q = abs(vUv - 0.5);
  float frame = step(0.4, max(q.x, q.y * 0.92));
  float fres = pow(1.0 - max(dot(normalize(vView), normalize(vN)), 0.0), 3.0);
  vec3 glass = uGlass * (0.55 + 0.45 * vUv.y) + uSky * (0.25 + fres * 0.75);
  // the room behind it: mostly warm, some softer white, some a lamp left low; brighter near the floor
  float tone = fract(vSeed * 13.7);
  vec3 light = tone < 0.7 ? uWarm : (tone < 0.88 ? mix(uWarm, uWhite, 0.55) : uWarm * 0.5);
  float curtain = 0.82 + 0.18 * smoothstep(0.1, 0.0, abs(vUv.x - 0.15 - fract(vSeed * 3.1) * 0.7));
  vec3 room = light * mix(1.35, 0.75, vUv.y) * curtain * (2.4 + vFlare * 3.5);
  vec3 col = mix(glass, room, vLit);
  col = mix(col, uFrame, frame * (1.0 - vLit * 0.6));
  gl_FragColor = vec4(col, 1.0);
}`;

/** lines that draw themselves: the blueprint (gold ink) and the lobby built from light. `aOrder` = when (0…1). */
export const lineVertex = /* glsl */ `
attribute float aOrder;
varying float vOrder, vDepth;
varying vec3 vW;
void main() {
  vOrder = aOrder;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  vec4 mv = viewMatrix * wp;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

export const lineFragment = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uDraw, uGain, uFar, uFloorFade;
varying float vOrder, vDepth;
varying vec3 vW;
void main() {
  if (vOrder > uDraw) discard;
  float tip = smoothstep(uDraw - 0.025, uDraw, vOrder) * step(uDraw, 0.995);     // the pen's bright point
  float fade = 1.0 - smoothstep(uFar * 0.55, uFar, vDepth);
  fade *= mix(1.0, smoothstep(-0.2, 2.5, vW.y) * 0.75 + 0.25, uFloorFade);
  gl_FragColor = vec4(uColor * uGain * (1.0 + tip * 5.0) * fade, 1.0);
}`;

/**
 * Soft light on quads (additive): KIND 0 a shaft of light (uv.y along it), 1 a pool on the floor (radial),
 * 2 the skylight (a glowing pane with its glazing bars), 3 a pillar of light (bright core, soft halo, a flare on top).
 */
export const glowVertex = /* glsl */ `
varying vec2 vUv;
varying float vDepth;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

export const glowFragment = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uGain, uTime, uSeed, uReveal;
${sqChunk}
varying vec2 vUv;
varying float vDepth;
void main() {
  float a;
#if KIND == 0
  float across = smoothstep(0.0, 0.35, vUv.x) * (1.0 - smoothstep(0.65, 1.0, vUv.x));
  float along = (1.0 - smoothstep(0.86, 1.0, vUv.y)) * pow(clamp(vUv.y, 0.0, 1.0) + 1e-4, 0.6);   // no NaN at the floor
  float drift = 0.8 + 0.2 * sin(vUv.x * 7.0 + uSeed * 31.0 + uTime * 0.23) * sin(vUv.y * 4.0 - uTime * 0.17 + uSeed * 5.0);
  a = across * along * drift * 0.07 * smoothstep(0.8, 3.0, vDepth);
#elif KIND == 1
  float r = length(vUv - 0.5) * 2.0;
  a = pow(max(1.0 - r, 0.0), 2.2) * 0.5;
#elif KIND == 2
  vec2 g = abs(fract(vUv * vec2(6.0, 10.0)) - 0.5);
  float bars = smoothstep(0.43, 0.48, max(g.x, g.y));
  vec2 e = min(vUv, 1.0 - vUv);
  a = (1.0 - bars * 0.85) * smoothstep(0.0, 0.02, min(e.x, e.y)) * 1.0;
#elif KIND == 3
  // a pillar of light that ARRIVES: it pours down from the ceiling (uReveal 0 → 1), a bright head leading it
  float x = abs(vUv.x - 0.5) * 2.0;
  float core = exp(-x * x * 60.0);
  float halo = exp(-x * x * 5.0) * 0.18;
  float ends = smoothstep(0.0, 0.06, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
  float flare = exp(-sq((vUv.y - 0.93) * 9.0)) * exp(-x * x * 3.0) * 1.4;
  float front = 1.0 - uReveal;
  float poured = smoothstep(front - 0.015, front + 0.015, vUv.y);
  float head = exp(-sq((vUv.y - front) * 26.0)) * exp(-x * x * 10.0) * step(0.002, uReveal) * step(uReveal, 0.995);
  a = ((core * 1.6 + halo) * ends + flare) * poured + head * 2.5;
#elif KIND == 4
  // a soft round glow (the chandelier's heart, a lamp)
  float r = length(vUv - 0.5) * 2.0;
  a = exp(-r * r * 9.0) * 0.9 + exp(-r * 3.2) * 0.25;
  a *= smoothstep(1.0, 0.8, r);
#else
  // a ring of light running out over the floor (uReveal = its age 0 → 1)
  float r = length(vUv - 0.5) * 2.0;
  a = exp(-sq((r - uReveal) * 16.0)) * (1.0 - uReveal) * 1.4 * step(0.001, uReveal);
#endif
  gl_FragColor = vec4(uColor * a * uGain, 1.0);
}`;

/**
 * A polished marble floor (lobby): dark stone with soft veins, see-through where it mirrors — the mirrored light lines
 * and pillars are drawn under it, so the floor shows more reflection at grazing angles (Fresnel) and more stone near us.
 */
export const marbleVertex = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const marbleFragment = /* glsl */ `
precision highp float;
uniform vec3 uBase, uVein, uSheen;
uniform float uSheenZ, uSheenOn;
varying vec3 vW;
${hash}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
void main() {
  vec2 p = vW.xz * 0.55;
  float n = fbm(p);
  float vein = pow(1.0 - abs(sin((p.x + p.y * 0.4 + n * 4.0) * 1.7)), 22.0) + pow(1.0 - abs(sin((p.y - n * 3.0) * 2.3)), 40.0) * 0.5;
  vec3 col = uBase * (0.75 + 0.5 * n) + uVein * vein * 0.16;
  vec3 V = normalize(cameraPosition - vW);
  float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
  // a long soft sheen: the skylight and the chandelier mirrored along the hall's axis
  col += uSheen * uSheenOn * exp(-vW.x * vW.x * 0.35) * exp(-sq((vW.z - uSheenZ) * 0.12)) * (0.25 + 0.75 * fres) * 0.18;
  float alpha = mix(0.93, 0.42, fres);
  gl_FragColor = vec4(col, alpha);
}`;

/** points of light that stay where they are (candles, crystals' glints, lamps): a soft core that twinkles */
export const sparkVertex = /* glsl */ `
attribute float aSeed;
uniform float uTime, uSize, uTwinkle;
varying float vA;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uSize * (0.7 + aSeed * 0.6) / max(-mv.z, 0.3);
  vA = mix(1.0, 0.55 + 0.45 * sin(uTime * (1.5 + aSeed * 3.0) + aSeed * 60.0), uTwinkle);
  gl_Position = projectionMatrix * mv;
}`;

export const sparkFragment = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uGain;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = exp(-d * d * 7.0) + exp(-d * 2.5) * 0.15;
  gl_FragColor = vec4(uColor * a * vA * uGain, 1.0);
}`;

/** dust in the light: drifts, rises slowly, twinkles; confined to a box (uBox: centre xz, half size xz) */
export const dustVertex = /* glsl */ `
attribute float aSeed;
${sqChunk}
uniform float uTime, uSize, uHeight;
varying float vA;
void main() {
  vec3 p = position;
  p.x += sin(uTime * 0.13 + aSeed * 37.0) * 0.35;
  p.z += cos(uTime * 0.11 + aSeed * 51.0) * 0.35;
  p.y = mod(p.y + uTime * 0.05 * (0.4 + aSeed), uHeight);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float depth = -mv.z;
  gl_PointSize = uSize * (0.45 + aSeed) / max(depth, 0.5);
  float twinkle = 0.3 + 0.7 * sq(0.5 + 0.5 * sin(uTime * (0.5 + aSeed) + aSeed * 90.0));
  vA = twinkle * smoothstep(0.6, 2.4, depth) * (1.0 - smoothstep(18.0, 30.0, depth)) * smoothstep(0.0, 0.6, p.y);
  gl_Position = projectionMatrix * mv;
}`;

export const dustFragment = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uGain;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(uColor * a * a * vA * uGain, 1.0);
}`;

/** the sea round the villas: moving normals, the night sky mirrored, the moon's path on the water */
export const waterVertex = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const waterFragment = /* glsl */ `
precision highp float;
uniform vec3 uDeep, uTop, uLow, uMoon, uMoonDir;
uniform float uTime;
varying vec3 vW;
void main() {
  vec2 p = vW.xz * 9.0;
  float t = uTime;
  vec2 g = vec2(0.0);
  g += vec2(cos(p.x * 1.3 + p.y * 0.4 + t * 0.9), cos(p.y * 1.7 - p.x * 0.3 - t * 0.7)) * 0.05;
  g += vec2(cos(dot(p, vec2(2.3, -1.4)) + t * 1.4), cos(dot(p, vec2(-1.1, 2.6)) - t * 1.2)) * 0.03;
  g += vec2(cos(dot(p, vec2(5.1, 3.2)) - t * 2.1), cos(dot(p, vec2(-4.3, 5.7)) + t * 1.9)) * 0.015;
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(cameraPosition - vW);
  vec3 R = reflect(-V, N);
  float fres = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 sky = mix(uLow, uTop, clamp(R.y * 1.6, 0.0, 1.0));
  float m = max(dot(R, uMoonDir), 0.0);
  // the moon's path: many tight glints where the waves turn the moon toward us, inside a faint glow
  vec3 col = mix(uDeep, sky, fres * 0.6) + uMoon * (pow(m, 900.0) * 3.2 + pow(m, 80.0) * 0.07);
  gl_FragColor = vec4(col, 1.0);
}`;

/** the moon: a billboard — a soft-limbed disc with faint seas, and its halo */
export const moonVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const moonFragment = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uGain;
varying vec2 vUv;
${hash}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float disc = smoothstep(0.24, 0.225, r);
  float seas = noise(p * 9.0) * 0.5 + noise(p * 19.0) * 0.25;
  float limb = 1.0 - pow(r / 0.24, 4.0) * 0.35;
  float halo = exp(-r * 5.0) * 0.5 + exp(-r * 14.0) * 0.6;
  vec3 col = uColor * (disc * (1.6 - seas * 0.55) * limb * 2.2 + halo * (1.0 - disc));
  gl_FragColor = vec4(col * uGain, 1.0);
}`;

export const finishVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const finishFragment = /* glsl */ `
precision highp float;
uniform sampler2D tA;
uniform sampler2D tB;
uniform vec2 uRes, uRay;
uniform float uDoor, uWings, uDoorOn, uRayOn, uTime, uExposure, uBloom, uDim;
uniform float uDof, uFocus, uBand, uWarm, uStreak, uRingOn;
uniform vec3 uRing;
uniform vec3 uBrass, uNavy;
varying vec2 vUv;
${hash}
${doorChunk}
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
// the film: ACES, then a warm split tone (navy in the shadows, champagne in the highlights) and a soft S-curve
vec3 grade(vec3 c) {
  vec3 m = pow(aces(c * uExposure * uDim), vec3(1.0 / 2.2));
  float l = dot(m, vec3(0.299, 0.587, 0.114));
  m += uNavy * 0.05 * (1.0 - l) * (1.0 - l);
  m *= mix(vec3(1.0), mix(vec3(1.0), uBrass * 1.12, 0.22), uWarm * smoothstep(0.25, 1.0, l));
  m = mix(m, m * m * (3.0 - 2.0 * m), 0.18);
  return m;
}
vec2 bUv;                                                            // where bloom and streaks are read (moves with a door's dolly)
vec3 bright(sampler2D t, float lod, vec2 o) { return max(textureLod(t, bUv + o, lod).rgb - 0.6, 0.0); }
// bloom from the target's own mip chain: halos round the windows, the gold lines, the crystals
vec3 bloomOf(sampler2D t) {
  vec2 px = 1.0 / uRes;
  return bright(t, 2.0, vec2(0.0)) * 0.3
    + (bright(t, 3.0, px * vec2(6.0, 0.0)) + bright(t, 3.0, -px * vec2(6.0, 0.0)) + bright(t, 3.0, px * vec2(0.0, 6.0)) + bright(t, 3.0, -px * vec2(0.0, 6.0))) * 0.09
    + (bright(t, 4.5, px * vec2(10.0, 4.0)) + bright(t, 4.5, -px * vec2(10.0, 4.0)) + bright(t, 4.5, px * vec2(-4.0, 10.0)) + bright(t, 4.5, px * vec2(4.0, -10.0))) * 0.08
    + bright(t, 6.0, vec2(0.0)) * 0.4;
}
// anamorphic streaks: the brightest points stretch sideways, a film lens's signature (warm)
vec3 streakOf(sampler2D t) {
  vec2 px = 1.0 / uRes;
  vec3 s = vec3(0.0);
  for (int i = 1; i <= 10; i++) {
    float f = float(i);
    float w = exp(-f * 0.3);
    s += (max(textureLod(t, bUv + px * vec2(f * 16.0, 0.0), 4.0).rgb - 1.0, 0.0) + max(textureLod(t, bUv - px * vec2(f * 16.0, 0.0), 4.0).rgb - 1.0, 0.0)) * w;
  }
  return s * mix(vec3(1.0), uBrass, 0.6) * 0.14;
}
// the picture through the lens: tilt-shift depth of field (a band of sharpness at uFocus) from the mip chain, and a
// little chromatic aberration toward the edges of the frame
vec3 picture(sampler2D t, vec2 uv) {
  float off = abs(uv.y - uFocus) - uBand;
  vec2 c = uv - 0.5;
  float lod = uDof * (smoothstep(0.0, 0.42, off) * 3.6 + dot(c, c) * 2.2);
  vec2 ca = c * dot(c, c) * 0.012;
  vec3 s = vec3(textureLod(t, uv + ca, lod).r, textureLod(t, uv, lod).g, textureLod(t, uv - ca, lod).b);
  if (lod >= 0.06) {
    vec2 px = exp2(lod) / uRes * 0.55;
    s = s * 0.36 + textureLod(t, uv + px * vec2(1.0, 0.4), lod).rgb * 0.16 + textureLod(t, uv + px * vec2(-0.4, 1.0), lod).rgb * 0.16
      + textureLod(t, uv + px * vec2(-1.0, -0.4), lod).rgb * 0.16 + textureLod(t, uv + px * vec2(0.4, -1.0), lod).rgb * 0.16;
  }
  return s;
}

void main() {
  // the shockwave of the reception bell: a ring of warm light that bends the picture as it passes
  vec2 rd = vUv - uRing.xy;
  rd.x *= uRes.x / uRes.y;
  float rr = length(rd);
  float wave = uRingOn > 0.001 ? exp(-sq((rr - uRing.z) * 9.0)) * uRingOn : 0.0;
  vec2 uv = vUv + (rr > 1e-4 ? rd / rr : vec2(0.0)) * wave * 0.012 * vec2(uRes.y / uRes.x, 1.0);

  // through the revolving door the camera moves forward: what is in front grows, what is behind comes closer
  vec2 uvA = uDoorOn > 0.5 ? 0.5 + (uv - 0.5) * mix(1.0, 0.86, uDoor * uDoor) : uv;
  bUv = uvA;
  vec3 a = picture(tA, uvA) + bloomOf(tA) * uBloom + streakOf(tA) * uStreak;
  // god rays: walk toward the light on screen and gather what is bright on the way (the skylight of the lobby)
  if (uRayOn > 0.001) {
    vec2 stride = (uRay - vUv) / float(RAYS) * 0.92;
    vec2 ru = vUv + stride * hash(vUv * uRes + fract(uTime));
    float w = 1.0;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < RAYS; i++) {
      ru += stride;
      sum += min(max(texture2D(tA, ru).rgb - 0.8, 0.0), vec3(4.0)) * w;
      w *= 0.955;
    }
    a += sum / float(RAYS) * uRayOn * 1.15;
  }
  vec3 col = grade(a);

  if (uDoorOn > 0.5) {
    DoorHit d = doorAt(vUv, uRes.x / uRes.y, uDoor, uWings, 1.0 / uRes.y);
    vec2 o = vec2(d.bend, 0.0);
    vec2 uvB = 0.5 + (uv - 0.5) * mix(1.14, 1.0, uDoor);
    bUv = uvB;
    vec3 glowB = bloomOf(tB) * uBloom;                               // the same halo under the three samples (no colour fringe)
    vec3 b = grade(texture2D(tB, uvB + o).rgb + glowB);
    float bR = grade(texture2D(tB, uvB + o * 1.08).rgb + glowB).r;
    float bB = grade(texture2D(tB, uvB + o * 0.92).rgb + glowB).b;
    vec3 mirror = grade(texture2D(tA, uvA - o * 2.0).rgb);
    col = doorShade(d, uDoor, mirror, col, b, bR, bB, uBrass, uNavy, uTime);
  }

  col += uBrass * wave * 0.42;                                       // the ring's own light
  vec2 q = vUv - 0.5;
  col *= 1.0 - dot(q, q) * 0.72;                                     // lens vignette
  col *= 1.0 - 0.18 * smoothstep(0.32, 0.75, length(q * vec2(uRes.x / uRes.y, 1.0)) / max(uRes.x / uRes.y, 1.0));
  col += (hash(vUv * uRes + fract(uTime) * 61.0) - 0.5) * 0.03;      // fine grain
  gl_FragColor = vec4(col, 1.0);
}`;
