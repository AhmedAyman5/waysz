/**
 * Shaders of the act `hotel` (Hotel Management & Operation page, "The Night the Hotel Wakes").
 * World shaders draw into the act's own render targets (linear HDR, colours already converted to linear by the act);
 * the finish shader puts one picture — or a revolving door between two of them — on the shared canvas:
 * bloom from the targets' own mip chain, god rays from a light on screen, ACES, vignette, grain.
 * #define RAYS = ray-march samples (always 32).
 */
import { doorChunk } from './door.glsl';

const hash = /* glsl */ `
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
varying vec3 vDir;
${hash}
void main() {
  vec3 d = normalize(vDir);
  // the room: almost black, a warm breath of the lamp on its side
  vec3 room = uRoom * (0.55 + 0.45 * smoothstep(-0.3, 0.5, d.y)) + uLamp * pow(max(dot(d, uLampDir), 0.0), 6.0) * 0.08;
  // the night: deep blue, lighter at the horizon, stars
  vec3 sky = mix(uLow, uTop, pow(smoothstep(-0.08, 0.7, d.y), 0.7));
  vec3 c = d * 260.0, cell = floor(c);
  float h = hash3(cell);
  float star = step(0.993, h) * smoothstep(0.16, 0.0, length(fract(c) - 0.5)) * smoothstep(0.02, 0.25, d.y);
  star *= 0.5 + 0.5 * sin(uTime * (0.6 + h * 2.0) + h * 80.0);
  sky += vec3(star) * 1.6;
  gl_FragColor = vec4(mix(room, sky, uOpen), 1.0);
}`;

/**
 * The windows of the maquette: instanced quads on the faces of every floor. Each one lights up at its own moment of
 * the wave (`uWake`: lower floors first, then the rest, a few never light), with a short flare when it comes on.
 */
export const windowVertex = /* glsl */ `
attribute float aSeed;
attribute float aLevel;
uniform float uWake;
varying vec2 vUv;
varying float vLit, vSeed, vFlare;
varying vec3 vN, vView;
void main() {
  vUv = uv; vSeed = aSeed;
  float th = 0.03 + 0.86 * (aLevel * 0.55 + fract(aSeed * 7.31) * 0.45);
  float on = smoothstep(th, th + 0.035, uWake) * step(0.06, fract(aSeed * 91.7));
  vLit = on;
  vFlare = on * (1.0 - smoothstep(th + 0.035, th + 0.12, uWake));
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
  vec3 room = light * mix(1.25, 0.7, vUv.y) * curtain * (1.55 + vFlare * 3.0);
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
uniform float uGain, uTime, uSeed;
varying vec2 vUv;
varying float vDepth;
void main() {
  float a;
#if KIND == 0
  float across = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
  float along = smoothstep(1.0, 0.86, vUv.y) * pow(vUv.y, 0.6);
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
#else
  float x = abs(vUv.x - 0.5) * 2.0;
  float core = exp(-x * x * 60.0);
  float halo = exp(-x * x * 5.0) * 0.18;
  float ends = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
  float flare = exp(-pow((vUv.y - 0.93) * 9.0, 2.0)) * exp(-x * x * 3.0) * 1.4;
  a = (core * 1.6 + halo) * ends + flare;
#endif
  gl_FragColor = vec4(uColor * a * uGain, 1.0);
}`;

/** dust in the light: drifts, rises slowly, twinkles; confined to a box (uBox: centre xz, half size xz) */
export const dustVertex = /* glsl */ `
attribute float aSeed;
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
  float twinkle = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(uTime * (0.5 + aSeed) + aSeed * 90.0), 2.0);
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
uniform vec3 uBrass, uNavy;
varying vec2 vUv;
${hash}
${doorChunk}
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 grade(vec3 c) { return pow(aces(c * uExposure * uDim), vec3(1.0 / 2.2)); }
vec3 bright(sampler2D t, float lod, vec2 o) { return max(textureLod(t, vUv + o, lod).rgb - 0.6, 0.0); }
// bloom from the target's own mip chain: halos round the windows, the gold lines, the skylight
vec3 bloomOf(sampler2D t) {
  vec2 px = 1.0 / uRes;
  return bright(t, 2.0, vec2(0.0)) * 0.3
    + (bright(t, 3.0, px * vec2(6.0, 0.0)) + bright(t, 3.0, -px * vec2(6.0, 0.0)) + bright(t, 3.0, px * vec2(0.0, 6.0)) + bright(t, 3.0, -px * vec2(0.0, 6.0))) * 0.09
    + (bright(t, 4.5, px * vec2(10.0, 4.0)) + bright(t, 4.5, -px * vec2(10.0, 4.0)) + bright(t, 4.5, px * vec2(-4.0, 10.0)) + bright(t, 4.5, px * vec2(4.0, -10.0))) * 0.08
    + bright(t, 6.0, vec2(0.0)) * 0.4;
}
vec3 picture(sampler2D t, vec2 uv) { return texture2D(t, uv).rgb; }

void main() {
  vec3 a = picture(tA, vUv) + bloomOf(tA) * uBloom;
  // god rays: walk toward the light on screen and gather what is bright on the way (the skylight of the lobby)
  if (uRayOn > 0.001) {
    vec2 stride = (uRay - vUv) / float(RAYS) * 0.92;
    vec2 uv = vUv + stride * hash(vUv * uRes + fract(uTime));
    float w = 1.0;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < RAYS; i++) {
      uv += stride;
      sum += min(max(texture2D(tA, uv).rgb - 0.8, 0.0), vec3(4.0)) * w;
      w *= 0.955;
    }
    a += sum / float(RAYS) * uRayOn * 1.15;
  }
  vec3 col = grade(a);

  if (uDoorOn > 0.5) {
    DoorHit d = doorAt(vUv, uRes.x / uRes.y, uDoor, uWings, 1.0 / uRes.y);
    vec2 o = vec2(d.bend, 0.0);
    vec3 glowB = bloomOf(tB) * uBloom;                               // the same halo under the three samples (no colour fringe)
    vec3 b = grade(picture(tB, vUv + o) + glowB);
    float bR = grade(picture(tB, vUv + o * 1.08) + glowB).r;
    float bB = grade(picture(tB, vUv + o * 0.92) + glowB).b;
    vec3 mirror = grade(picture(tA, vUv - o * 2.0));
    col = doorShade(d, uDoor, mirror, col, b, bR, bB, uBrass, uNavy, uTime);
  }

  vec2 q = vUv - 0.5;
  col *= 1.0 - dot(q, q) * 0.66;                                     // vignette
  col += (hash(vUv * uRes + fract(uTime) * 61.0) - 0.5) * 0.026;     // grain
  gl_FragColor = vec4(col, 1.0);
}`;
