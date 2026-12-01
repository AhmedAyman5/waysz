/**
 * Shaders of the world `resort` (act `hotel`, chapter 5 «نبدأ معك من حيث أنت»): one seaside resort through one day.
 * The sky and the sea share one sky function (`skyAt`), so the water always mirrors the sky it lies under:
 *   uZenith / uHorizon   the day's two sky colours now (the act blends four keyframes: dawn · morning · sunset · night)
 *   uSunDir / uSunColor  the sun (below the horizon at night) · uMoonDir / uMoon: the moon and its path on the water
 *   uStars               0…1 the night's stars
 * The sea: six directional waves + fine ripples (analytic normals), Fresnel reflection of the sky, the sun's glitter
 * (thousands of tight glints where the ripples turn the sun toward us), a lighter shelf and a line of foam at the shore,
 * haze toward the horizon. Linear light in, the act's lens finishes it.
 */
import { hash } from './hotel.glsl';

const skyChunk = /* glsl */ `
uniform vec3 uZenith, uHorizon, uSunColor, uMoonColor, uCloud;
uniform vec3 uSunDir, uMoonDir;
uniform float uStars, uMoon, uSunUp, uSkyTime;
float cnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec3 skyAt(vec3 d) {
  float h = max(d.y, 0.0);
  vec3 c = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.42, h), 0.62));
  float sd = max(dot(d, uSunDir), 0.0);
  // the sun's glow: a warm bloom round it, and a tighter halo
  c += uSunColor * (pow(sd, 9.0) * 0.16 + pow(sd, 64.0) * 0.55) * uSunUp;
  c += uHorizon * exp(-abs(d.y) * 22.0) * 0.16;                     // haze along the horizon
  float md = max(dot(d, uMoonDir), 0.0);
  c += uMoonColor * pow(md, 40.0) * 0.18 * uMoon;
  // thin long clouds high over the sea, lit from the sun's side (they glow at dawn and sunset, go silver at night)
  vec2 cp = d.xz / max(d.y + 0.06, 0.06) * vec2(0.35, 0.9) + vec2(uSkyTime * 0.004, 0.0);
  float cl = cnoise(cp * 1.3) * 0.55 + cnoise(cp * 3.1 + 4.0) * 0.3 + cnoise(cp * 7.3 + 9.0) * 0.15;
  float cover = smoothstep(0.52, 0.78, cl) * smoothstep(0.0, 0.08, d.y) * (1.0 - smoothstep(0.35, 0.7, d.y));
  vec3 lit = mix(uCloud, uSunColor * 0.55, pow(sd, 3.0) * uSunUp) + uMoonColor * pow(md, 6.0) * 0.12 * uMoon;
  return mix(c, lit, cover * 0.7);
}`;

export const resortSkyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const resortSkyFragment = /* glsl */ `
precision highp float;
uniform float uTime;
varying vec3 vDir;
${hash}
${skyChunk}
void main() {
  vec3 d = normalize(vDir);
  vec3 c = skyAt(d);
  float sd = dot(d, uSunDir);
  c += uSunColor * smoothstep(0.99955, 0.99975, sd) * 24.0 * uSunUp;           // the sun's disc
  float md = dot(d, uMoonDir);
  c += uMoonColor * smoothstep(0.9992, 0.99945, md) * 5.0 * uMoon;              // the moon
  vec3 s = d * 300.0, cell = floor(s);
  float hs = hash3(cell);
  float star = step(0.9935, hs) * smoothstep(0.18, 0.0, length(fract(s) - 0.5)) * smoothstep(0.03, 0.3, d.y);
  c += vec3(star) * (0.6 + 0.4 * sin(uTime * (0.7 + hs * 2.0) + hs * 60.0)) * 1.8 * uStars;
  // below the horizon (seen only past the sea's far edge): the sea's own far colour
  c = mix(c, uHorizon * 0.55, smoothstep(0.0, -0.02, d.y));
  gl_FragColor = vec4(c, 1.0);
}`;

export const seaVertex = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const seaFragment = /* glsl */ `
precision highp float;
uniform vec3 uDeep, uShelf, uFoam, uLights;
uniform float uTime, uNightLights;
varying vec3 vW;
${hash}
${skyChunk}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// the slope of the sea at p: six long directional swells and a fine chop (sum of analytic derivatives)
vec2 slope(vec2 p, float t) {
  vec2 g = vec2(0.0);
  vec2 dirs[6];
  dirs[0] = vec2(0.94, 0.34); dirs[1] = vec2(0.62, -0.78); dirs[2] = vec2(-0.3, 0.95);
  dirs[3] = vec2(0.85, -0.52); dirs[4] = vec2(-0.71, -0.7); dirs[5] = vec2(0.2, 0.98);
  float fr = 0.55, am = 0.06;
  for (int i = 0; i < 6; i++) {
    float ph = dot(dirs[i], p) * fr + t * sqrt(9.8 * fr) * 0.55 + float(i) * 1.7;
    g += dirs[i] * cos(ph) * am * fr;
    fr *= 1.62; am *= 0.6;
  }
  vec2 q = p * 5.0 + vec2(t * 0.6, -t * 0.4);
  float e = 0.05;
  float n0 = vnoise(q), nx = vnoise(q + vec2(e, 0.0)), nz = vnoise(q + vec2(0.0, e));
  g += vec2(nx - n0, nz - n0) / e * 0.018;
  return g;
}
void main() {
  vec3 V = normalize(cameraPosition - vW);
  float dist = length(cameraPosition.xz - vW.xz);
  vec2 g = slope(vW.xz, uTime) * mix(1.0, 0.35, smoothstep(30.0, 160.0, dist));   // calmer far away (less aliasing)
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 refl = skyAt(R);
  // the water's own colour: a lighter shelf near the shore, the deep further out
  float shelf = smoothstep(-7.0, 0.0, vW.z);
  vec3 body = mix(uDeep, uShelf, shelf * 0.7) * (0.35 + 0.65 * uSunUp + 0.15);
  vec3 col = mix(body, refl, clamp(fres, 0.0, 1.0));
  // the sun's glitter: the ripples that turn the sun to us flash (tight, many), inside a soft path of light
  float sd = max(dot(R, uSunDir), 0.0);
  float sparkle = step(0.55, vnoise(vW.xz * 14.0 + uTime * 1.7)) * 0.7 + 0.3;
  col += uSunColor * (pow(sd, 1400.0) * 90.0 * sparkle + pow(sd, 90.0) * 1.2) * uSunUp;
  float md = max(dot(R, uMoonDir), 0.0);
  col += uMoonColor * (pow(md, 1200.0) * 9.0 * sparkle + pow(md, 90.0) * 0.05) * uMoon;
  // the resort's lights at night, long and broken on the water below it
  float rows = exp(-sq((vW.z + 1.2) * 0.35));
  float streaks = smoothstep(0.5, 0.78, vnoise(vec2(vW.x * 1.4, vW.z * 9.0 + uTime * 0.8))) * (0.5 + 0.5 * sin(vW.x * 2.1));
  col += uLights * uNightLights * rows * streaks * smoothstep(12.0, 2.0, abs(vW.x)) * 0.7;
  // foam where the sea meets the beach, breathing with the swell
  float edge = vW.z - (-0.25 + sin(uTime * 0.7 + vW.x * 0.6) * 0.12 + sin(uTime * 0.31 + vW.x * 1.7) * 0.05);
  float foam = smoothstep(-0.5, 0.0, edge) * (0.55 + 0.45 * vnoise(vW.xz * 6.0 + uTime * 0.3));
  col = mix(col, uFoam * (0.25 + 0.75 * uSunUp) + uFoam * 0.08, foam * 0.75);
  // haze toward the horizon: the far sea melts into the sky's horizon
  col = mix(col, skyAt(normalize(vec3(-V.x, 0.0, -V.z) + vec3(0.0, 0.01, 0.0))), smoothstep(60.0, 220.0, dist));
  gl_FragColor = vec4(col, 1.0);
}`;
