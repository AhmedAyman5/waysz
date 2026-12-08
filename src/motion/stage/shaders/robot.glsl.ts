/**
 * Shaders of the act `robot` (Software page, «حلول الذكاء الاصطناعي», "The Awakening").
 * Every hologram is light: it adds colour and never writes alpha, so the finish pass (studio.glsl.ts) lays it over the
 * section's navy exactly (see the blending in acts/robot.ts). Colours come in as uniforms from the tokens.
 * Holo-local space: 1 unit = the height of the DOM box `.ai__holo`; x spans ±uSpan (its half width in those units).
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
float easeOut(float t) { return 1.0 - pow(1.0 - clamp(t, 0.0, 1.0), 3.0); }
float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
`;
/** fragment shaders only (fwidth) */
const frag = /* glsl */ `
${common}
float lineAA(float d, float w) { float px = max(fwidth(d), 1e-4); return 1.0 - smoothstep(w, w + px * 1.5, abs(d)); }
`;

export const planeVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/** the line of light across the visor and the two eyes in it (u: across the visor, 0.5 = straight ahead) */
export const eyeFragment = /* glsl */ `
${common}
uniform vec3 uColor;
uniform float uOn, uTime;
uniform vec2 uLook;
varying vec2 vUv;
void main() {
  float u = vUv.x, v = vUv.y;
  vec2 c = vec2(0.5 + uLook.x * 0.075, 0.5 + uLook.y * 0.16);
  float line = exp(-sq((v - 0.5) / 0.1)) * (0.32 + 0.1 * sin(uTime * 2.6 + u * 24.0));
  float e1 = exp(-(sq((u - c.x + 0.085) / 0.034) + sq((v - c.y) / 0.2)));
  float e2 = exp(-(sq((u - c.x - 0.085) / 0.034) + sq((v - c.y) / 0.2)));
  float ends = smoothstep(0.0, 0.14, u) * smoothstep(1.0, 0.86, u);
  float glow = (line + (e1 + e2) * 2.4) * ends * uOn;
  gl_FragColor = vec4(uColor * glow, 0.0);
}`;

/** the projection field: a glass rectangle with bright corners, scanlines and a slow sweep */
export const frameFragment = /* glsl */ `
${frag}
uniform vec3 uColor, uWarm;
uniform float uOn, uTime;
uniform vec2 uSize;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * uSize, half_ = uSize * 0.5 - 0.012;
  float d = rbox(p, half_, 0.05);
  float edge = lineAA(d, 0.002);
  vec2 k = abs(p) / half_;
  float corner = smoothstep(0.78, 0.9, k.x) * smoothstep(0.7, 0.86, k.y);
  float inside = 1.0 - smoothstep(-0.004, 0.0, d);
  float scan = 0.5 + 0.5 * sin(p.y * 260.0 + uTime * 3.0);
  float sweep = exp(-sq((vUv.y - (1.0 - fract(uTime * 0.18))) * 9.0));
  vec3 col = uColor * (edge * (0.16 + corner * 1.4) + inside * (0.022 + scan * 0.012 + sweep * 0.05))
    + uWarm * corner * edge * 0.5;
  gl_FragColor = vec4(col * uOn, 0.0);
}`;

/** the beam: a fan of light from the robot (apex, t = 0) to a hologram (t = 1) */
export const beamVertex = /* glsl */ `
attribute float aT;
attribute float aS;
varying float vT;
varying float vS;
void main() { vT = aT; vS = aS; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`;
export const beamFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOn, uTime;
varying float vT;
varying float vS;
void main() {
  float across = vS / max(vT, 1e-3);
  float soft = 1.0 - across * across;
  float rays = 0.75 + 0.25 * sin(across * 18.0 + uTime * 2.0) * sin(across * 7.0 - uTime * 1.3);
  float i = pow(vT, 0.7) * soft * soft * rays * (0.6 + 0.4 * smoothstep(0.9, 1.0, vT));
  gl_FragColor = vec4(uColor * i * uOn * 0.42, 0.0);
}`;

/** motes of light that rise slowly around the robot and its holograms */
export const motesVertex = /* glsl */ `
attribute float aSeed;
uniform float uTime, uSize, uHeight;
varying float vTw;
void main() {
  float seed = clamp(aSeed, 0.0, 1.0);
  vec3 p = position;
  p.y = mod(p.y + uTime * (0.05 + seed * 0.09), uHeight) - uHeight * 0.5;
  p.x += sin(uTime * 0.3 + seed * 40.0) * 0.06;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vTw = (0.45 + 0.55 * sin(uTime * (1.0 + seed * 2.0) + seed * 90.0)) * (1.0 - smoothstep(0.35, 0.5, abs(p.y / uHeight)));
  // a mote is a speck: never let one near the lens grow into a screen-sized light (the bloom would spread it everywhere)
  gl_PointSize = clamp(uSize * (0.5 + seed) / max(-mv.z, 0.5), 0.0, 24.0);
  gl_Position = projectionMatrix * mv;
}`;
export const motesFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOn;
varying float vTw;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(c));
  gl_FragColor = vec4(uColor * a * a * vTw * uOn, 0.0);
}`;

// ---------- 2 · process automation: sheets fly through the hand and sort themselves ----------
export const sheetsVertex = /* glsl */ `
${common}
attribute float aSeed;
attribute float aBin;
attribute float aIdx;
uniform float uT, uTime, uSpan, uAway;
uniform vec3 uHand;
varying vec2 vUv;
varying float vBin;
varying float vK;
void main() {
  float s = aSeed * 17.0 + 1.0;
  vec3 start = vec3(uAway * uSpan * (0.25 + hash1(s * 1.7) * 0.7), (hash1(s * 3.3) - 0.5) * 0.8, (hash1(s * 5.7) - 0.5) * 0.5);
  vec3 bin = vec3(((aBin - 1.0) * 0.62 - uAway * 0.08) * uSpan, -0.36 + aIdx * 0.022, 0.0);
  float t0 = hash1(s * 9.1) * 0.8 + aIdx * 0.32 + aBin * 0.12;
  float k = clamp((uT - t0) / 1.6, 0.0, 1.0);
  float a = smoothstep(0.0, 0.5, k), b = smoothstep(0.45, 1.0, k);
  vec3 mid = uHand + vec3(0.0, 0.06 + (hash1(s * 2.3) - 0.5) * 0.06, (hash1(s * 4.1) - 0.5) * 0.08);
  vec3 p = mix(mix(start, mid, a), bin, b);
  p.y += sin(3.14159 * k) * 0.1;
  p.z += sin(3.14159 * b) * 0.12;
  // drifting idly before the sort, tumbling in flight, lying (tilted to the visitor) on its stack
  p += vec3(sin(uTime * 0.6 + s), cos(uTime * 0.5 + s * 1.3), 0.0) * 0.025 * (1.0 - k);
  vec3 ang0 = vec3(hash1(s * 1.3) - 0.5, hash1(s * 2.1) - 0.5, hash1(s * 4.7) - 0.5) * 1.6 + vec3(0.2, 0.35, 0.1) * sin(uTime * 0.4 + s);
  vec3 ang = mix(ang0 + vec3(0.0, 3.14159, 0.0) * a, vec3(-1.18, 0.0, 0.0), b);
  vec3 local = rotXYZ(ang) * vec3(position.xy * vec2(0.15, 0.2), 0.0);
  vUv = uv; vBin = aBin; vK = b;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p + local, 1.0);
}`;
export const sheetsFragment = /* glsl */ `
${frag}
uniform vec3 uColor, uBin0, uBin1, uBin2;
uniform float uOn;
varying vec2 vUv;
varying float vBin;
varying float vK;
void main() {
  vec2 p = (vUv - 0.5) * vec2(0.75, 1.0);
  float d = rbox(p, vec2(0.36, 0.48), 0.03);
  float edge = lineAA(d, 0.004);
  float inside = 1.0 - smoothstep(-0.003, 0.0, d);
  vec3 tint = vBin < 0.5 ? uBin0 : (vBin < 1.5 ? uBin1 : uBin2);
  // a header band in the sheet's colour + a few lines of "text" (shapes)
  float head = step(0.36, p.y) * step(p.y, 0.42) * step(abs(p.x + 0.1), 0.2);
  float lines = 0.0;
  for (int i = 0; i < 5; i++) {
    float y = 0.24 - float(i) * 0.1;
    float len = 0.26 - mod(float(i) * 0.07, 0.15);
    lines += step(abs(p.y - y), 0.012) * step(p.x, -0.27 + len * 2.0) * step(-0.29, p.x);
  }
  vec3 col = uColor * (edge * 0.9 + inside * (0.05 + lines * 0.28)) + mix(uColor, tint, 0.4 + vK * 0.6) * head * 1.2;
  col += tint * edge * vK * 0.8;
  gl_FragColor = vec4(col * uOn, 0.0);
}`;

// ---------- 3 · document AI: a scan, and the data lifting out into a table ----------
export const docFragment = /* glsl */ `
${frag}
uniform sampler2D tDoc;
uniform vec3 uColor, uWarm;
uniform float uOn, uScan, uTime;
varying vec2 vUv;
void main() {
  float ink = texture2D(tDoc, vUv).a;
  vec2 p = (vUv - 0.5) * vec2(0.76, 1.0);
  float d = rbox(p, vec2(0.37, 0.49), 0.02);
  float edge = lineAA(d, 0.003);
  float inside = 1.0 - smoothstep(-0.003, 0.0, d);
  float line = 1.0 - uScan;                        // the beam moves from the top (v = 1) to the bottom
  float read = smoothstep(line - 0.01, line + 0.02, vUv.y) * step(0.001, uScan);
  float beam = exp(-sq((vUv.y - line) * 70.0)) * step(0.001, uScan) * step(uScan, 0.999);
  float halo = exp(-sq((vUv.y - line) * 9.0)) * step(0.001, uScan) * step(uScan, 0.999);
  vec3 col = uColor * (edge * 0.7 + inside * 0.04 + ink * (0.22 + read * 0.5));
  col += uWarm * (beam * 2.6 + halo * 0.18 * inside);
  gl_FragColor = vec4(col * uOn, 0.0);
}`;
export const dataVertex = /* glsl */ `
${common}
attribute vec2 aFrom;          // where the datum sits on the document (uv)
attribute vec2 aSlot;          // its cell in the table (holo-local)
attribute vec2 aSize;          // its size (holo-local)
attribute float aKind;         // 0 key · 1 value
uniform vec3 uDoc;             // the document's centre
uniform vec2 uDocSize;
uniform float uT, uScanFrom, uScanTime;
varying vec2 vUv;
varying vec2 vSize;
varying float vKind;
varying float vLift;
void main() {
  vec3 from = uDoc + vec3((aFrom - 0.5) * uDocSize, 0.01);
  vec3 to = vec3(aSlot, 0.04);
  float at = uScanFrom + (1.0 - aFrom.y) * uScanTime;   // the moment the beam reads it
  float k = easeOut((uT - at) / 1.1);
  vec3 p = mix(from, to, k);
  p.z += sin(3.14159 * k) * 0.2;
  vec2 size = mix(aSize * vec2(0.9, 0.6), aSize, k);
  vUv = uv; vSize = size; vKind = aKind; vLift = smoothstep(0.0, 0.05, uT - at);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(position.xy * size, 0.0), 1.0);
}`;
export const dataFragment = /* glsl */ `
${frag}
uniform vec3 uColor, uWarm;
uniform float uOn;
varying vec2 vUv;
varying vec2 vSize;
varying float vKind;
varying float vLift;
void main() {
  vec2 p = (vUv - 0.5) * vSize;
  float d = rbox(p, vSize * 0.5, min(vSize.y * 0.5, 0.012));
  float fill = 1.0 - smoothstep(-0.002, 0.001, d);
  vec3 c = vKind < 0.5 ? uWarm : uColor;
  gl_FragColor = vec4(c * fill * (0.25 + vLift * 0.9) * uOn * vLift, 0.0);
}`;

// ---------- 4 · data analysis: charts rising from the palm ----------
export const ringFragment = /* glsl */ `
${frag}
uniform vec3 uColor, uWarm;
uniform float uOn, uGrow, uTime;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p), a = atan(p.y, p.x);
  float ring1 = lineAA(r - 0.62, 0.006) * 0.8, ring2 = lineAA(r - 0.9, 0.004) * 0.45;
  float ticks = step(0.92, fract(a / 6.28318 * 48.0)) * step(0.9, r) * step(r, 0.97);
  float arc = lineAA(r - 0.76, 0.018) * step(fract((a + uTime * 0.6) / 6.28318), 0.32 * uGrow + 0.05);
  float disc = smoothstep(0.62, 0.0, r) * 0.12;
  vec3 col = uColor * (ring1 + ring2 + ticks * 0.5 + disc) + uWarm * arc * 1.1;
  gl_FragColor = vec4(col * uOn * smoothstep(1.0, 0.95, r), 0.0);
}`;
export const barsVertex = /* glsl */ `
attribute float aX;
attribute float aH;
attribute float aSeed;
uniform float uGrow, uTime;
varying vec2 vUv;
varying float vH;
varying float vFore;
void main() {
  float g = clamp((uGrow - aSeed * 0.45) / 0.55, 0.0, 1.0);
  g = 1.0 - pow(1.0 - g, 3.0);
  float h = max(aH * g + sin(uTime * 1.3 + aSeed * 9.0) * 0.006 * g, 0.001);
  vec3 p = position * vec3(0.06, h, 0.06) + vec3(aX, h * 0.5, 0.0);
  vUv = uv; vH = h; vFore = step(0.8, aSeed);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
export const barsFragment = /* glsl */ `
uniform vec3 uColor, uWarm;
uniform float uOn;
varying vec2 vUv;
varying float vH;
varying float vFore;
void main() {
  vec2 e2 = min(vUv, 1.0 - vUv);
  float e = min(e2.x, e2.y);
  float px = max(fwidth(e), 1e-4);
  float edge = 1.0 - smoothstep(px, px * 2.5, e);
  vec3 c = mix(uColor, uWarm, vFore);
  gl_FragColor = vec4(c * (edge * 0.9 + 0.14 + vUv.y * 0.12) * uOn, 0.0);
}`;
export const graphFragment = /* glsl */ `
${frag}
uniform vec3 uColor, uWarm;
uniform float uOn, uGrow, uTime;
varying vec2 vUv;
float f(float u) { return 0.18 + u * 0.5 + sin(u * 9.0) * 0.06 + sin(u * 23.0 + 1.0) * 0.025; }
void main() {
  float u = vUv.x, v = vUv.y;
  float y = f(u), dy = (f(u + 0.002) - y) / 0.002;
  float dist = (v - y) / sqrt(1.0 + dy * dy * 0.36);
  float shown = step(u, uGrow);
  float fore = step(0.72, u);
  float line = lineAA(dist, 0.006) * mix(1.0, step(0.5, fract(u * 40.0)), fore);
  float area = smoothstep(y, y - 0.4, v) * step(v, y) * 0.14 * (1.0 - fore);
  float cone = smoothstep(0.12 * (u - 0.72) / 0.28 + 0.005, 0.0, abs(v - y)) * fore * 0.18;
  float grid = (step(0.985, fract(v * 5.0)) + step(0.99, fract(u * 8.0))) * 0.06;
  float head = exp(-sq((u - uGrow) * 60.0) - sq((v - y) * 60.0)) * step(0.02, uGrow) * step(uGrow, 0.99);
  vec3 col = (mix(uColor, uWarm, fore) * (line * 1.2 + area + cone) + uColor * head * 3.0) * shown + uColor * grid;
  float frame = smoothstep(0.0, 0.04, u) * smoothstep(1.0, 0.96, u) * smoothstep(0.0, 0.05, v) * smoothstep(1.0, 0.95, v);
  gl_FragColor = vec4(col * uOn * frame, 0.0);
}`;

// ---------- 5 · integration: floating system screens and the lines of light to them ----------
export const screensVertex = /* glsl */ `
${common}
attribute float aIdx;
uniform vec4 uScreen[4];       // xyz: centre (world) · w: width (world)
uniform float uOn, uTime;
varying vec2 vUv;
varying float vIdx;
varying float vShow;
void main() {
  vec4 s = uScreen[int(aIdx + 0.5)];
  float show = easeOut((uOn - aIdx * 0.12) / 0.6);
  vec3 side = vec3(1.0, 0.0, 0.0), up = vec3(0.0, 1.0, 0.0);
  float yaw = sin(uTime * 0.35 + aIdx * 2.0) * 0.12 + (s.x > 0.0 ? -0.18 : 0.18);
  vec3 local = rotXYZ(vec3(0.0, yaw, 0.0)) * vec3(position.xy * vec2(s.w, s.w * 0.64) * (0.6 + 0.4 * show), 0.0);
  vec3 p = s.xyz + local + vec3(0.0, sin(uTime * 0.7 + aIdx * 1.7) * 0.03, 0.0);
  vUv = uv; vIdx = aIdx; vShow = show;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
export const screensFragment = /* glsl */ `
${frag}
uniform sampler2D tUi;          // 2 × 2 atlas of panel layouts (shapes only)
uniform vec3 uColor, uWarm;
uniform float uTime;
varying vec2 vUv;
varying float vIdx;
varying float vShow;
void main() {
  vec2 cell = vec2(mod(vIdx, 2.0), floor(vIdx / 2.0));
  float ui = texture2D(tUi, (cell + vUv) * 0.5).a;
  vec2 p = (vUv - 0.5) * vec2(1.0, 0.64);
  float d = rbox(p, vec2(0.49, 0.31), 0.025);
  float edge = lineAA(d, 0.003);
  float inside = 1.0 - smoothstep(-0.003, 0.0, d);
  float scan = 0.5 + 0.5 * sin(vUv.y * 120.0 - uTime * 4.0);
  vec3 col = uColor * (edge * 0.9 + inside * (0.05 + scan * 0.015) + ui * 0.42) + uWarm * edge * step(0.45, abs(p.x)) * 0.3;
  gl_FragColor = vec4(col * vShow, 0.0);
}`;
export const linksVertex = /* glsl */ `
attribute float aT;
attribute float aSide;
attribute float aLine;
uniform vec3 uA;
uniform vec3 uB[4];
uniform vec3 uC[4];
uniform float uWidth;
varying float vT;
varying float vSide;
varying float vLine;
vec3 bez(vec3 a, vec3 c, vec3 b, float t) { return mix(mix(a, c, t), mix(c, b, t), t); }
void main() {
  int i = int(aLine + 0.5);
  vec3 b = uB[i], c = uC[i];
  vec3 p = bez(uA, c, b, aT);
  vec3 tangent = normalize(bez(uA, c, b, min(aT + 0.01, 1.0)) - bez(uA, c, b, max(aT - 0.01, 0.0)));
  vec3 view = normalize(cameraPosition - p);
  vec3 across = normalize(cross(tangent, view));
  p += across * aSide * uWidth * (0.6 + 0.4 * sin(aT * 3.14159));
  vT = aT; vSide = aSide; vLine = aLine;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
export const linksFragment = /* glsl */ `
${common}
uniform vec3 uColor, uWarm;
uniform float uOn, uTime;
varying float vT;
varying float vSide;
varying float vLine;
void main() {
  float reveal = clamp(uOn * 1.6 - vLine * 0.15, 0.0, 1.0);
  float shown = smoothstep(reveal, reveal - 0.06, vT);
  float core = sq(1.0 - abs(vSide));
  float pulse = pow(max(sin((vT * 3.0 - uTime * 0.9 - vLine * 0.37) * 6.28318), 0.0), 18.0);
  vec3 col = uColor * core * 0.55 + uWarm * pulse * core * 2.2;
  gl_FragColor = vec4(col * shown * uOn, 0.0);
}`;
