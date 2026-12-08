/**
 * Shaders of the act `device` (Software page, «تطبيقات الموبايل», "An App Assembles").
 * Every element of every screen (cards, fields, buttons, icons, the map, the chart) is ONE instance of one quad, drawn
 * by one shader: a rounded-rect SDF with a kind (fill · outline · gradient · map · check · bars · donut). Its flight is
 * computed in the vertex shader from its screen's build / leave progress (uniform arrays), so the whole UI of the five
 * devices is a single draw. Shapes only: no text. Colours come from the tokens (uPal).
 * Device-local units: a phone screen is 0.92 × 1.98 (the layouts are written in points of a 360 × 780 screen); the
 * tablet's is 2.8 × 1.96 (1024 × 717 points).
 */
const common = /* glsl */ `
float sq(float x) { return x * x; }
float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
mat3 rotXYZ(vec3 a) {
  float cx = cos(a.x), sx = sin(a.x), cy = cos(a.y), sy = sin(a.y), cz = cos(a.z), sz = sin(a.z);
  mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
  mat3 ry = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
  mat3 rz = mat3(cz, sz, 0.0, -sz, cz, 0.0, 0.0, 0.0, 1.0);
  return rz * ry * rx;
}
float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
`;

export const elementVertex = /* glsl */ `
${common}
attribute vec4 aRect;          // centre x, y · width, height (device-local)
attribute vec4 aLook;          // corner radius · kind · colour A · colour B
attribute vec4 aMeta;          // screen (= device) · start · end · layer
uniform mat4 uDev[5];
uniform float uBuild[5];
uniform float uLeave[5];
uniform float uTime;
varying vec2 vUv;
varying vec2 vSize;
varying vec4 vLook;
varying float vAlpha;
varying float vT;
varying float vScreen;
void main() {
  int s = int(aMeta.x + 0.5);
  float seed = aRect.x * 13.1 + aRect.y * 7.7 + aMeta.w * 3.3;
  float t = clamp((uBuild[s] - aMeta.y) / max(aMeta.z - aMeta.y, 1e-3), 0.0, 1.0);
  float e = 1.0 - pow(1.0 - t, 4.0);
  float l = clamp(uLeave[s] * 1.4 - hash1(seed) * 0.4, 0.0, 1.0);
  l = l * l;
  // where it comes from: in front of the screen, scattered, turned · where it goes when the screen leaves: behind it
  vec3 from = vec3((hash1(seed + 1.0) - 0.5) * 1.6, (hash1(seed + 2.0) - 0.5) * 1.4, 0.9 + hash1(seed + 3.0) * 1.1);
  vec3 away = vec3((hash1(seed + 4.0) - 0.5) * 1.0, 0.25 + hash1(seed + 5.0) * 0.5, -0.8 - hash1(seed + 6.0) * 0.6);
  vec3 ang = vec3(hash1(seed + 7.0) - 0.5, hash1(seed + 8.0) - 0.5, hash1(seed + 9.0) - 0.5) * vec3(2.4, 2.4, 1.6);
  // the click: a short press into the glass as it lands
  float click = sin(3.14159 * clamp((t - 0.82) / 0.18, 0.0, 1.0));
  float sc = mix(0.55, 1.0, e) * (1.0 - 0.06 * click) * (1.0 - l * 0.5);
  vec3 local = rotXYZ(ang * (1.0 - e) + ang.yzx * l) * vec3(position.xy * aRect.zw * sc, 0.0);
  vec3 p = vec3(aRect.xy, 0.052 + aMeta.w * 0.0012) + from * (1.0 - e) + away * l + local;
  p.z -= click * 0.012;
  vUv = uv; vSize = aRect.zw; vLook = aLook;
  vAlpha = smoothstep(0.0, 0.2, t) * (1.0 - smoothstep(0.55, 1.0, l));
  vT = t; vScreen = aMeta.x;
  gl_Position = projectionMatrix * viewMatrix * (uDev[s] * vec4(p, 1.0));
}`;

export const elementFragment = /* glsl */ `
${common}
uniform vec3 uPal[10];
uniform float uWire[5];
uniform float uRoute, uTime;
varying vec2 vUv;
varying vec2 vSize;
varying vec4 vLook;
varying float vAlpha;
varying float vT;
varying float vScreen;
vec3 pal(float i) { return uPal[int(i + 0.5)]; }
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
vec3 mapColor(vec2 uv, vec2 size) {
  vec2 p = uv * size;                                     // device units
  vec3 land = mix(pal(1.0), pal(6.0), 0.12) * 1.5;
  vec3 col = land;
  vec2 g = p * vec2(9.0, 9.0) + vec2(0.0, 0.3);
  vec2 cell = floor(g), f = fract(g);
  float h = hash1(cell.x * 7.0 + cell.y * 31.0);
  float block = step(0.12, f.x) * step(f.x, 0.88) * step(0.12, f.y) * step(f.y, 0.88);
  col = mix(col, pal(1.0) * (2.2 + h * 1.2), block);
  col = mix(col, mix(pal(1.0), pal(6.0), 0.5) * 1.6, block * step(0.86, h));               // parks
  float river = abs(uv.y - 0.38 - sin(uv.x * 5.0) * 0.07) - 0.035;
  col = mix(col, mix(pal(7.0), pal(1.0), 0.55) * 0.9, 1.0 - smoothstep(0.0, 0.004, river));
  float road = min(abs(uv.x - 0.42 - uv.y * 0.18), abs(uv.y - 0.64 + uv.x * 0.1)) - 0.008;
  col = mix(col, pal(3.0) * 0.9, 1.0 - smoothstep(0.0, 0.003, road));
  // the route between the two pins (uv of a 360 × 780 screen: A at (107, 311), B at (251, 443))
  vec2 A = vec2(107.0 / 360.0, 1.0 - 311.0 / 780.0), B = vec2(251.0 / 360.0, 1.0 - 443.0 / 780.0), C = vec2(A.x + 0.02, B.y + 0.02);
  vec2 q = uv * vec2(size.x / size.y, 1.0);
  vec2 Aq = A * vec2(size.x / size.y, 1.0), Bq = B * vec2(size.x / size.y, 1.0), Cq = C * vec2(size.x / size.y, 1.0);
  float d1 = seg(q, Aq, Cq), d2 = seg(q, Cq, Bq);
  float len1 = length(Cq - Aq), len2 = length(Bq - Cq);
  float along = d1 < d2 ? dot(q - Aq, normalize(Cq - Aq)) / (len1 + len2) : (len1 + dot(q - Cq, normalize(Bq - Cq))) / (len1 + len2);
  float route = (1.0 - smoothstep(0.004, 0.007, min(d1, d2))) * step(along, uRoute);
  col = mix(col, pal(4.0) * 1.25, route);
  return col;
}
void main() {
  vec2 p = (vUv - 0.5) * vSize;
  float r = vLook.x, kind = vLook.y;
  float d = rbox(p, vSize * 0.5, min(r, min(vSize.x, vSize.y) * 0.5));
  float px = max(fwidth(d), 1e-5);
  float fill = 1.0 - smoothstep(-px * 0.5, px * 0.5, d);
  float line = 1.0 - smoothstep(px * 0.6, px * 1.6, abs(d + px));
  vec3 a = pal(vLook.z), b = pal(vLook.w);
  vec3 col = a;
  float alpha = fill;
  if (kind < 0.5) { col = a; }
  else if (kind < 1.5) { col = a; alpha = line; }
  else if (kind < 2.5) { col = mix(a, b, clamp(vUv.x * 0.6 + (1.0 - vUv.y) * 0.6, 0.0, 1.0)); col += 0.12 * smoothstep(0.6, 1.0, vUv.y); }
  else if (kind < 3.5) { col = mapColor(vUv, vSize); }
  else if (kind < 4.5) {
    // a circle that fills, then a check drawn into it
    float c = length(p) - min(vSize.x, vSize.y) * 0.5;
    alpha = 1.0 - smoothstep(-px, px, c);
    vec2 q = p / (min(vSize.x, vSize.y) * 0.5);
    float k = clamp((vT - 0.55) / 0.45, 0.0, 1.0);
    float s1 = seg(q, vec2(-0.42, 0.0), mix(vec2(-0.42, 0.0), vec2(-0.12, -0.3), clamp(k * 2.0, 0.0, 1.0)));
    float s2 = k > 0.5 ? seg(q, vec2(-0.12, -0.3), mix(vec2(-0.12, -0.3), vec2(0.45, 0.32), clamp(k * 2.0 - 1.0, 0.0, 1.0))) : 1.0;
    float tick = 1.0 - smoothstep(0.07, 0.1, min(s1, s2));
    col = mix(a, b, tick);
  }
  else if (kind < 5.5) {
    // a bar chart in a card: bars rise with the element
    vec2 uv = vUv;
    float n = 9.0, i = floor(uv.x * n), f = fract(uv.x * n);
    float hgt = (0.25 + 0.6 * hash1(i * 3.7 + 1.0)) * smoothstep(0.0, 1.0, vT * 1.4 - i * 0.05);
    float bar = step(0.22, f) * step(f, 0.78) * step(uv.y, hgt);
    float grid = step(0.985, fract(uv.y * 4.0)) * 0.35;
    alpha = max(bar, grid) * fill;
    col = mix(a, b, step(n - 2.5, i));
  }
  else {
    // a donut in three parts
    vec2 q = p / (min(vSize.x, vSize.y) * 0.5);
    float rr = length(q), ang = fract(atan(q.y, q.x) / 6.28318 + 0.25);
    alpha = smoothstep(0.58, 0.6, rr) * (1.0 - smoothstep(0.96, 0.98, rr)) * step(ang, clamp(vT * 1.2, 0.0, 1.0));
    col = ang < 0.46 ? a : (ang < 0.78 ? b : pal(9.0));
  }
  // UI / UX: a screen may arrive as a wireframe first, then fill with colour
  float wire = uWire[int(vScreen + 0.5)];
  if (wire > 0.001) {
    float w = clamp(wire * 1.25 - (1.0 - vUv.y) * 0.25, 0.0, 1.0);
    col = mix(col, pal(5.0) * 1.2, w);
    alpha = mix(alpha, line, w);
  }
  alpha *= vAlpha;
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(col * 1.05, alpha);
}`;

/** the glass of each device: a black bezel, the screen behind the UI (powered on, a sweep of light for updates), reflections */
export const glassVertex = /* glsl */ `
attribute vec2 aSize;          // the glass (with its bezel), device-local
attribute vec2 aScreen;        // the screen inside it
attribute float aDev;
uniform mat4 uBody[5];
varying vec2 vP;
varying vec2 vSize;
varying vec2 vScr;
varying float vDev;
varying vec3 vN;
varying vec3 vView;
void main() {
  int i = int(aDev + 0.5);
  vec3 p = vec3(position.xy * aSize, 0.046);
  vec4 w = uBody[i] * vec4(p, 1.0);
  vP = position.xy * aSize; vSize = aSize; vScr = aScreen; vDev = aDev;
  vN = normalize(mat3(uBody[i]) * vec3(0.0, 0.0, 1.0));
  vView = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const glassFragment = /* glsl */ `
${common}
uniform float uPower[5];
uniform float uSweep, uTime;
uniform vec3 uBg, uGlow, uSheen;
varying vec2 vP;
varying vec2 vSize;
varying vec2 vScr;
varying float vDev;
varying vec3 vN;
varying vec3 vView;
void main() {
  float outer = rbox(vP, vSize * 0.5, 0.12 * min(vSize.x, 1.0));
  float px = max(fwidth(outer), 1e-5);
  float a = 1.0 - smoothstep(-px, px, outer);
  float inner = rbox(vP, vScr * 0.5, 0.1);
  float screen = 1.0 - smoothstep(-px, px, inner);
  int i = int(vDev + 0.5);
  float power = uPower[i];
  vec2 uv = vP / vScr + 0.5;
  vec3 col = vec3(0.004);
  vec3 lit = mix(uBg * 1.2, uBg * 0.7, uv.y) + uGlow * 0.025 * (1.0 - uv.y);
  col = mix(col, lit, screen * power);
  // the update: a band of light runs down every screen
  float band = exp(-sq((uv.y - (1.15 - uSweep * 1.3)) * 14.0)) * step(0.001, uSweep) * step(uSweep, 0.999);
  col += uGlow * band * screen * 0.9;
  // the glass: a soft reflection that moves as the device turns
  vec3 r = reflect(-vView, vN);
  float sheen = pow(max(r.y * 0.6 + r.x * 0.5 + 0.35, 0.0), 6.0) * 0.08;
  float streak = smoothstep(0.03, 0.0, abs(vP.x * 0.6 + vP.y * 0.35 - (r.x - r.y) * 0.9 - 0.2)) * 0.05;
  col += uSheen * (sheen + streak);
  gl_FragColor = vec4(col, a);
}`;

/** app icons that drift out round the device (rounded squares with our own simple glyphs) */
export const iconVertex = /* glsl */ `
${common}
attribute vec3 aTarget;        // where it floats (rig-local)
attribute vec4 aIcon;          // colour A · colour B · glyph · seed
uniform float uSpread, uTime, uSize;
varying vec2 vUv;
varying vec4 vIcon;
varying float vA;
vec3 iconPos(vec3 target, float seed) {
  float k = clamp(uSpread * 1.3 - seed * 0.3, 0.0, 1.0);
  k = 1.0 - pow(1.0 - k, 3.0);
  vec3 p = mix(vec3(0.0, 0.0, -0.2), target, k);
  p += vec3(sin(uTime * 0.5 + seed * 20.0), cos(uTime * 0.4 + seed * 13.0), 0.0) * 0.04 * k;
  return p;
}
void main() {
  vec3 c = iconPos(aTarget, aIcon.w);
  vec4 mv = modelViewMatrix * vec4(c, 1.0);
  float k = clamp(uSpread * 1.3 - aIcon.w * 0.3, 0.0, 1.0);
  mv.xy += position.xy * uSize * (0.4 + 0.6 * k);
  vUv = uv; vIcon = aIcon; vA = smoothstep(0.0, 0.25, k);
  gl_Position = projectionMatrix * mv;
}`;
export const iconFragment = /* glsl */ `
${common}
uniform vec3 uPal[10];
varying vec2 vUv;
varying vec4 vIcon;
varying float vA;
vec3 pal(float i) { return uPal[int(i + 0.5)]; }
void main() {
  vec2 p = vUv - 0.5;
  float d = rbox(p, vec2(0.5), 0.22);
  float px = max(fwidth(d), 1e-5);
  float a = 1.0 - smoothstep(-px, px, d);
  vec3 col = mix(pal(vIcon.x), pal(vIcon.y), clamp(vUv.x * 0.5 + (1.0 - vUv.y) * 0.7, 0.0, 1.0));
  col += 0.18 * smoothstep(0.1, 0.5, vUv.y) * smoothstep(0.5, 0.2, abs(p.x));
  // the glyph: a ring · a dot · three bars · a plus · a wave
  float g = 0.0, w = 0.045, gi = vIcon.z;
  if (gi < 0.5) g = 1.0 - smoothstep(w, w + px, abs(length(p) - 0.2));
  else if (gi < 1.5) g = 1.0 - smoothstep(0.12, 0.12 + px, length(p));
  else if (gi < 2.5) { float bx = abs(fract((p.x + 0.5) * 4.0) - 0.5); g = step(bx, 0.16) * step(abs(p.x), 0.26) * step(-0.2, p.y) * step(p.y, -0.2 + 0.18 + floor((p.x + 0.5) * 4.0) * 0.08); }
  else if (gi < 3.5) g = (step(abs(p.x), w) + step(abs(p.y), w)) * step(abs(p.x), 0.2) * step(abs(p.y), 0.2);
  else g = 1.0 - smoothstep(w, w + px, abs(p.y - sin(p.x * 14.0) * 0.08)) * step(abs(p.x), 0.25);
  col = mix(col, vec3(0.9), clamp(g, 0.0, 1.0) * 0.9);
  gl_FragColor = vec4(col * 0.72, a * vA);
}`;

/** the constellation's lines (thin, additive), between neighbouring icons */
export const starLineVertex = /* glsl */ `
attribute vec3 aTarget;
attribute float aSeed;
uniform float uSpread, uTime;
varying float vSeed;
vec3 iconPos(vec3 target, float seed) {
  float k = clamp(uSpread * 1.3 - seed * 0.3, 0.0, 1.0);
  k = 1.0 - pow(1.0 - k, 3.0);
  vec3 p = mix(vec3(0.0, 0.0, -0.2), target, k);
  p += vec3(sin(uTime * 0.5 + seed * 20.0), cos(uTime * 0.4 + seed * 13.0), 0.0) * 0.04 * k;
  return p;
}
void main() { vSeed = aSeed; gl_Position = projectionMatrix * modelViewMatrix * vec4(iconPos(aTarget, aSeed), 1.0); }`;
export const starLineFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOn, uTime;
varying float vSeed;
void main() { gl_FragColor = vec4(uColor * uOn * (0.55 + 0.45 * sin(uTime * 1.5 + vSeed * 30.0)), 0.0); }`;

/** a soft pool of light under the floating device */
export const poolFragment = /* glsl */ `
uniform vec3 uColor, uWarm;
uniform float uOn;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float g = exp(-r * r * 5.0) * 0.6 * smoothstep(1.0, 0.6, r);
  gl_FragColor = vec4(mix(uColor, uWarm, smoothstep(0.2, 0.8, r)) * g * uOn, 0.0);
}`;
export const planeVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
