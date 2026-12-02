/**
 * Shaders of the act `city` (acts/city.ts) — Home, "The City of Ways". Everything draws into the act's render target
 * in LINEAR light (HDR, half float); the finish pass blooms from the target's mip chain, tone-maps and grades.
 * Colours come from the semantic tokens (acts/city.ts reads them, linearised) — no hex here.
 * One shared block of uniforms (COMMON): time, fog, the six districts (colour, place, how lit), moon, sky ambient,
 * the quiet backdrop (`uCalm`) and the finale (`uReveal`).
 */

const COMMON = /* glsl */ `
uniform float uTime;
uniform vec3 uFog;
uniform float uFogK;
uniform vec3 uDC[6];
uniform vec4 uDP[6];
uniform vec3 uMoon;
uniform vec3 uAmb;
uniform float uCalm;
uniform float uReveal;
float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sq(float x) { return x * x; }
// screen derivatives kept finite and non-zero: an edge-on wall would give smoothstep(a, a, x) or ±inf edges → NaN → a blot in the bloom
vec2 fwd(vec2 v) { return clamp(fwidth(v), vec2(1e-4), vec2(2.0)); }
float fwd(float v) { return clamp(fwidth(v), 1e-4, 2.0); }
float fogOf(vec3 w) {
  float e = max(length(w.xz - cameraPosition.xz) - 30.0, 0.0) * uFogK;
  return 1.0 - exp(-pow(e, 1.5));
}
vec3 districtGlow(vec3 w) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    vec2 d = w.xz - uDP[i].xy;
    c += uDC[i] * exp(-dot(d, d) / (uDP[i].z * uDP[i].z)) * (0.3 + 0.7 * uDP[i].w);
  }
  return c;
}
`;

/* ---------------------------------------------------------------- sky ---------------------------------------------------------------- */
export const skyVertex = /* glsl */ `
varying vec3 vD;
void main() {
  vD = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position = p.xyww;
}`;
export const skyFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uZen, uHor, uGlowC, uFog;
uniform vec2 uGlowDir;
varying vec3 vD;
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
void main() {
  vec3 d = normalize(vD);
  float h = d.y;
  vec3 col = mix(uHor, uZen, pow(smoothstep(-0.04, 0.75, h), 0.55));
  float g = max(dot(normalize(d.xz + 1e-5), uGlowDir), 0.0);
  col += uGlowC * (pow(g, 3.0) * exp(-max(h, 0.0) * 7.0) * 0.8 + pow(g, 12.0) * exp(-max(h, 0.0) * 22.0) * 1.2);   // the last light of dusk
  col = mix(col, uFog, smoothstep(0.08, -0.05, h));                                                 // the haze over the land
  vec3 sp = d * 190.0;
  vec3 c = floor(sp);
  float s = h31(c);
  float star = step(0.987, s) * smoothstep(0.34, 0.0, length(fract(sp) - 0.5)) * smoothstep(0.06, 0.4, h);
  col += vec3(0.85, 0.9, 1.0) * star * (0.7 + 0.5 * sin(uTime * (0.8 + s * 3.0) + s * 60.0));
  gl_FragColor = vec4(col, 1.0);
}`;

/* --------------------------------------------------------------- ground --------------------------------------------------------------- */
export const groundVertex = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const groundFragment = /* glsl */ `
${COMMON}
uniform sampler2D tMask;          // r = left wing · g = right wing · b = the plane of the mark (mipmapped: the blur is free)
uniform vec4 uRect;               // the mark's box on the ground: x0, z0, width, depth
uniform vec4 uGrid;               // street grid of the left wing (cos, sin) and of the right wing (cos, sin)
uniform float uCell;
uniform vec2 uHub;
uniform float uListen;
uniform vec3 uArrive;             // the journey's destination: x, z, flare 0…1
uniform vec4 uSt[4];              // §1.5 stations on the boulevard: x, z, reached 0…1, the current one 0…1
uniform float uHowOn;
uniform vec3 uLand, uAsph, uStreet, uAccent, uMarkC, uGuideC;
varying vec3 vW;

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y);
}
// the streets between the blocks of one wing: dim asphalt lines with a row of sodium lamps; average far away (no shimmer)
float streets(vec2 p, vec2 cs, out float lamp) {
  vec2 q = vec2(cs.x * p.x + cs.y * p.y, -cs.y * p.x + cs.x * p.y) / uCell;
  vec2 e = 0.5 - abs(fract(q) - 0.5);
  vec2 fw = fwd(q);
  float w = 0.07;
  vec2 on = 1.0 - smoothstep(w - fw, w + fw, e);
  float s = max(on.x, on.y);
  // lamps: dots along each street, every quarter block; some streets brighter than others
  vec2 lp = abs(fract(q * 4.0) - 0.5);
  vec2 lw = fwd(q * 4.0);
  float dots = on.x * (1.0 - smoothstep(0.06, 0.12 + lw.y, lp.y)) + on.y * (1.0 - smoothstep(0.06, 0.12 + lw.x, lp.x));
  vec2 cell = floor(q);
  float hx = h21(vec2(cell.x, 3.0)), hy = h21(vec2(5.0, cell.y));
  float avenue = max(on.x * step(0.75, fract(cell.x * 0.25 + 0.01)), on.y * step(0.75, fract(cell.y * 0.25 + 0.01)));
  float row = max(on.x * hx * hx, on.y * hy * hy) * 0.7 + avenue;
  float far = smoothstep(0.12, 0.42, max(fw.x, fw.y));
  lamp = mix(min(dots, 1.0) * row, 0.08, far);
  return mix(s * (0.4 + avenue), 0.1, far);
}
void main() {
  vec2 uv = (vW.xz - uRect.xy) / uRect.zw;
  bool inBox = uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0;
  vec4 m = inBox ? texture2D(tMask, uv) : vec4(0.0);
  vec4 haze = inBox ? textureLod(tMask, uv, 5.0) : vec4(0.0);
  float city = max(m.r, m.g);

  // the land beyond the city: dark fields, a few far villages
  float n = vnoise(vW.xz * 0.05) * 0.6 + vnoise(vW.xz * 0.21) * 0.4;
  vec3 col = uLand * (0.5 + 0.7 * n);
  vec2 vc = floor(vW.xz / 3.2);
  vec2 vp = (vc + 0.25 + 0.5 * vec2(h21(vc + 1.7), h21(vc + 5.3))) * 3.2;
  float far = smoothstep(46.0, 70.0, length(vW.xz));
  col += uStreet * step(0.972, h21(vc)) * exp(-dot(vW.xz - vp, vW.xz - vp) * 9.0) * far * 1.4;
  col += uStreet * (haze.r + haze.g) * 0.14;                                             // the city's glow on the land

  // the city: asphalt, streets of warm light, lamps at the crossings
  float lampL, lampR;
  float sL = streets(vW.xz, uGrid.xy, lampL), sR = streets(vW.xz, uGrid.zw, lampR);
  col = mix(col, uAsph * (0.7 + 0.5 * n), city);
  col += uStreet * (m.r * (sL * 0.05 + lampL * 0.4) + m.g * (sR * 0.05 + lampR * 0.4));
  col += districtGlow(vW) * (0.04 + 0.16 * city);

  // the hub: a plaza of amber light; it pulses while WaysZ listens
  float dh = length(vW.xz - uHub);
  col += uAccent * exp(-dh * dh * 0.06) * (0.45 + 0.9 * uListen + 0.5 * uReveal);
  for (int k = 0; k < 3; k++) {
    float r = fract(uTime * 0.3 + float(k) / 3.0) * 17.0;
    col += uAccent * exp(-sq((dh - r) * 1.3)) * (1.0 - r / 17.0) * uListen * 1.4;
  }
  // the journey's destination flares when the travelling light arrives
  float da = length(vW.xz - uArrive.xy);
  col += uGuideC * (exp(-da * da * 0.08) * 1.4 + exp(-sq((da - uArrive.z * 9.0) * 1.4)) * (1.0 - uArrive.z)) * uArrive.z;
  // §1.5: four stations of light on the boulevard
  for (int i = 0; i < 4; i++) {
    float d = length(vW.xz - uSt[i].xy);
    col += uAccent * uHowOn * (exp(-sq((d - 0.9) * 6.0)) * (0.25 + 1.4 * uSt[i].z) + exp(-d * d * 2.0) * uSt[i].w * 1.2);
  }
  // the finale: the plane of the mark glows in amber, the wings a touch brighter
  col += uAccent * (m.b * 0.9 + haze.b * 0.5) * uReveal;
  col += uMarkC * city * uReveal * 0.05;

  col *= 1.0 - uCalm * 0.3;
  col = mix(col, uFog, fogOf(vW));
  gl_FragColor = vec4(col, 1.0);
}`;

/* -------------------------------------------------------------- buildings -------------------------------------------------------------- */
export const buildingVertex = /* glsl */ `
attribute vec4 aA;               // x, z, rotation, seed
attribute vec4 aB;               // width, height, depth, nearest district + its weight (i + 0.99 · w), -1 = none
varying vec3 vW, vN, vL, vNL;
varying vec4 vB;
varying float vSeed;
void main() {
  vec3 p = position * aB.xyz;
  float c = cos(aA.z), s = sin(aA.z);
  vW = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z) + vec3(aA.x, 0.0, aA.y);
  vN = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z);
  vNL = normal;
  vL = p;
  vB = aB;
  vSeed = aA.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
export const buildingFragment = /* glsl */ `
${COMMON}
uniform vec3 uWall, uRoof, uWarm, uCool;
varying vec3 vW, vN, vL, vNL;
varying vec4 vB;
varying float vSeed;
void main() {
  // MSAA shades edge pixels outside thin (edge-on) walls: the varyings extrapolate far out of the box → keep them inside it
  vec3 L = clamp(vL, vec3(-0.5 * vB.x, 0.0, -0.5 * vB.z), vec3(0.5 * vB.x, vB.y, 0.5 * vB.z));
  vec3 N = normalize(vN);
  float di = floor(vB.w), dw = vB.w < 0.0 ? 0.0 : fract(vB.w);
  int ii = int(max(di, 0.0));
  vec3 dc = uDC[ii] * dw;
  float dl = uDP[ii].w * dw;
  float moon = max(dot(N, uMoon), 0.0);
  vec3 col;
  if (vNL.y > 0.5) {
    col = uRoof * (uAmb * 1.4 + vec3(0.05, 0.06, 0.08) * moon) + dc * 0.02;
  } else {
    float face = abs(vNL.x) > 0.5 ? (vNL.x > 0.0 ? 1.0 : 2.0) : (vNL.z > 0.0 ? 3.0 : 4.0);
    vec2 f = vec2(abs(vNL.x) > 0.5 ? L.z : L.x, L.y);
    vec2 g = f / vec2(0.17, 0.2);
    vec2 cell = floor(g), q = fract(g);
    vec2 fw = fwd(g);
    float wx = smoothstep(0.2 - fw.x, 0.2 + fw.x, q.x) * (1.0 - smoothstep(0.78 - fw.x, 0.78 + fw.x, q.x));
    float wy = smoothstep(0.24 - fw.y, 0.24 + fw.y, q.y) * (1.0 - smoothstep(0.74 - fw.y, 0.74 + fw.y, q.y));
    float ratio = 0.18 + 0.42 * fract(vSeed * 7.31) + dl * 0.25 + uReveal * 0.12;
    float on = step(h21(cell + vSeed * 31.7 + face * 7.13), ratio) * step(0.32, L.y);
    float detail = 1.0 - smoothstep(0.22, 0.6, max(fw.x, fw.y));
    float lit = mix(ratio * 0.32 * step(0.32, L.y), wx * wy * on, detail);
    float shop = (1.0 - smoothstep(0.14, 0.3, L.y)) * step(0.45, fract(vSeed * 3.7));
    vec3 wc = mix(uWarm, uCool, step(0.74, h21(cell * 1.31 + vSeed)));
    wc = mix(wc, uDC[ii] * 1.4, dw * 0.6);
    vec3 wall = uWall * (uAmb * 1.6 + vec3(0.1, 0.12, 0.17) * moon) + dc * 0.16 * exp(-L.y * 0.7);
    col = wall * (1.0 - wx * wy * detail * 0.5) + wc * (lit * 1.5 + shop * 0.7);
  }
  col *= 1.0 - uCalm * 0.3;
  col = mix(col, uFog, fogOf(vW));
  gl_FragColor = vec4(min(col, vec3(8.0)), 1.0);
}`;

/* ---------------------------------------------------------------- roads ---------------------------------------------------------------- */
export const roadVertex = /* glsl */ `
attribute vec4 aR;               // road id, distance along it, distance to the hub along the network, side (-1…1 across)
varying vec4 vR;
varying vec3 vW;
void main() {
  vR = aR;
  vW = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`;
export const roadFragment = /* glsl */ `
${COMMON}
uniform vec3 uHeadC, uTailC, uLampC, uMarkC, uAccent, uGuideC;
uniform float uGuide, uGuideOn, uTravel, uTravelOn, uGuideLen, uPlaneDraw, uPlaneLen, uHowAt, uHowOn;
varying vec4 vR;
varying vec3 vW;
float cars(float x, float v, float sp, float seed) {
  float g = (x + uTime * v) / sp;
  float f = fract(g);
  return step(0.34, h11(floor(g) * 1.31 + seed)) * smoothstep(0.0, 0.05, f) * (1.0 - smoothstep(0.06, 0.32, f));
}
void main() {
  float id = vR.x, along = vR.y, hub = vR.z, side = vR.w;
  float a = abs(side);
  float core = 1.0 - smoothstep(0.32, 0.62, a);
  float halo = exp(-a * a * 5.0) * (1.0 - smoothstep(0.75, 1.0, a));
  vec3 col = vec3(0.0);
  if (id < 8.5) {
    // two-way traffic: white lights flow toward the hub, red ones away from it; lamps along both edges
    float traffic = id < 1.5 ? 0.7 : (id < 2.5 ? 1.6 : 0.8);
    float inLane = exp(-sq((side - 0.2) * 9.0)), outLane = exp(-sq((side + 0.2) * 9.0));
    col += uHeadC * (cars(hub, 3.2, 1.6, id * 7.0) + cars(hub + 0.8, 2.6, 2.1, id * 5.0 + 2.0) * 0.7) * inLane * traffic * 2.6;
    col += uTailC * cars(-hub, 2.7, 2.0, id * 3.0 + 9.0) * outLane * traffic * 1.5;
    float lamp = exp(-sq((a - 0.42) * 14.0)) * smoothstep(0.7, 1.0, 1.0 - abs(fract(along / 0.9) - 0.5) * 2.0);
    col += uLampC * (lamp * 1.1 + core * 0.1 * traffic + halo * (id > 1.5 ? 0.3 : 0.08) * traffic);
    if (id < 1.5) col += uMarkC * core * uReveal * 2.6;                                  // the finale: the outlines draw the mark
    else if (id < 2.5) {
      col += uAccent * core * uReveal * 0.8;                                             // … and the boulevard is its road
      float dx = along - uHowAt;                                                         // §1.5: one light, station to station
      col += uAccent * uHowOn * core * (exp(-dx * dx * 1.4) * 10.0 + (dx < 0.0 ? exp(dx * 0.3) * 0.8 : 0.0));
    }
  } else if (id < 9.5) {
    // the journey: the road from the hub lights up, then a light travels all of it
    float lit = 1.0 - smoothstep(uGuide * uGuideLen - 2.0, uGuide * uGuideLen, along);
    float dx = along - uTravel * uGuideLen;
    col += uGuideC * (core * 2.2 + halo * 0.5) * lit * uGuideOn;
    col += uGuideC * core * (exp(-dx * dx * 0.9) * 16.0 + (dx < 0.0 ? exp(dx * 0.16) * 1.8 : 0.0)) * uTravelOn;
  } else {
    // the plane of the mark, drawn in light in the finale
    float drawn = 1.0 - smoothstep(uPlaneDraw * uPlaneLen - 0.8, uPlaneDraw * uPlaneLen, along);
    col += uAccent * core * drawn * 3.4 * step(0.001, uPlaneDraw);
  }
  col *= (1.0 - fogOf(vW)) * (1.0 - uCalm * 0.25);
  gl_FragColor = vec4(col, 1.0);
}`;

/* --------------------------------------------------------- the landmarks (solids) --------------------------------------------------------- */
export const solidVertex = /* glsl */ `
uniform float uTime;
attribute vec4 aM;               // kind, district (0…5 · 6 white · 7 accent), emission, spin (rad/s around aP)
attribute vec3 aP;
varying vec3 vW, vN;
varying vec4 vM;
void main() {
  vec3 p = position, n = normal;
  if (aM.w != 0.0) {
    float an = uTime * aM.w, c = cos(an), s = sin(an);
    vec3 d = p - aP;
    p = aP + vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
    n = vec3(c * n.x - s * n.z, n.y, s * n.x + c * n.z);
  }
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * n);
  vM = aM;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const solidFragment = /* glsl */ `
${COMMON}
uniform vec3 uStone, uGlass, uMetal, uWarm, uWhite, uAccent, uZen, uHor;
uniform vec4 uHotel;             // the hotel: base y, floor height, floors, unused
uniform vec3 uDome;              // the exhibition dome's centre
uniform vec4 uRun;               // the runway: start x, z, direction angle, length
varying vec3 vW, vN;
varying vec4 vM;
vec3 dcol(float d) { return d < 5.5 ? uDC[int(d)] : (d < 6.5 ? uWhite : uAccent); }
float dlit(float d) { return d < 5.5 ? uDP[int(d)].w : 1.0; }
vec3 skyRefl(vec3 r) { return mix(uHor, uZen, smoothstep(-0.1, 0.65, r.y)); }
void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vW);
  float kind = vM.x, d = vM.y, em = vM.z;
  vec3 dc = dcol(d);
  float lit = dlit(d);
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);   // clamp: dot can exceed 1 by rounding (NaN → a white bloom blot)
  float moon = max(dot(N, uMoon), 0.0);
  vec3 R = reflect(-V, N);
  vec2 tng = normalize(vec2(-N.z, N.x) + 1e-5);
  float u = dot(vW.xz, tng);
  vec3 col;
  if (kind < 0.5) {
    // stone, floodlit from its base in the district's colour
    // uplit from its base: bright at the foot of each face, falling off upward; roofs stay in the moonlight
    float up = exp(-max(vW.y, 0.0) * 0.42) * 0.8 + 0.2;
    float side = 1.0 - smoothstep(0.4, 0.9, abs(N.y));
    vec3 flood = mix(uWarm, dc, 0.45) * (0.08 + 0.5 * lit) * up * side * (0.45 + 0.55 * max(dot(N, normalize(vec3(0.3, 0.0, 1.0))), 0.0));
    col = uStone * (uAmb * 1.6 + vec3(0.05, 0.06, 0.09) * moon + flood) + uWarm * em * lit;
  } else if (kind < 1.5) {
    // dark glass: the sky in it, thin floor lines, a few lit rooms
    float fl = vW.y / 0.36;
    vec2 g = vec2(u / 0.22, fl);
    vec2 q = fract(g), fw = fwd(g);
    float pane = smoothstep(0.1 - fw.x, 0.1 + fw.x, q.x) * smoothstep(0.16 - fw.y, 0.16 + fw.y, q.y) * (1.0 - smoothstep(0.84 - fw.y, 0.84 + fw.y, q.y));
    float detail = 1.0 - smoothstep(0.25, 0.7, max(fw.x, fw.y));
    float room = step(1.0 - (0.1 + 0.16 * lit), h21(floor(g) + 0.37)) * mix(0.5, pane, detail);
    vec3 roomC = mix(uWarm, mix(uWarm, dc, 0.45), step(0.6, h21(floor(g) * 1.7)));
    col = uGlass * 0.45 + skyRefl(R) * (0.1 + 0.7 * fres) + roomC * room * (0.5 + 0.8 * lit) + dc * em * (0.3 + 0.7 * lit);
  } else if (kind < 2.5) {
    col = dc * em * (0.3 + 0.7 * lit) * (1.0 + fres);
  } else if (kind < 3.5) {
    col = uMetal * (uAmb * 1.6 + vec3(0.06) * moon) + skyRefl(R) * fres * 0.35;
  } else if (kind < 4.5) {
    // the grand hotel: stone and windows that light up floor by floor
    float fy = (vW.y - uHotel.x) / uHotel.y;
    vec2 g = vec2(u / 0.36, fy);
    vec2 q = fract(g), cell = floor(g);
    vec2 fw = fwd(g);
    float win = smoothstep(0.24 - fw.x, 0.24 + fw.x, q.x) * (1.0 - smoothstep(0.76 - fw.x, 0.76 + fw.x, q.x))
              * smoothstep(0.2 - fw.y, 0.2 + fw.y, q.y) * (1.0 - smoothstep(0.7 - fw.y, 0.7 + fw.y, q.y));
    float wave = lit * (uHotel.z + 1.5) - cell.y - h21(cell) * 0.7;
    float on = max(smoothstep(0.0, 0.4, wave) * (0.55 + 0.45 * step(0.18, h21(cell + 7.7))), step(0.86, h21(cell + 3.1)) * 0.8) * step(0.5, fy);
    float up = exp(-max(vW.y - uHotel.x, 0.0) * 0.55);
    float pil = smoothstep(0.42, 0.5, abs(fract(u / 1.08) - 0.5));                        // pilasters between the bays
    vec3 stone = uStone * 0.42 * (1.0 + pil * 0.5);
    col = stone * (uAmb * 2.0 + vec3(0.05, 0.06, 0.08) * moon + mix(uWarm, dc, 0.5) * (0.1 + 0.6 * lit) * up) * (1.0 - win * 0.75)
        + mix(uWarm, dc, 0.35) * win * on * 1.7;
  } else if (kind < 5.5) {
    // the software tower: glass carrying lines of code that scroll up its facades
    float speed = 0.35 + 0.9 * lit;
    float ly = (vW.y + uTime * speed) / 0.15;
    float row = floor(ly), fy = fract(ly);
    float ci = floor(u / 0.1);
    float indent = floor(h11(row * 1.7) * 4.0), len = 4.0 + floor(h11(row * 3.1) * 16.0);
    float col0 = mod(ci, 26.0);
    float on = step(indent, col0) * step(col0, indent + len) * step(0.2, h21(vec2(ci, row))) * step(0.12, h11(row * 9.7));
    float glyph = on * smoothstep(0.15, 0.3, fy) * (1.0 - smoothstep(0.6, 0.75, fy)) * smoothstep(0.08, 0.2, fract(u / 0.1)) * (1.0 - smoothstep(0.75, 0.9, fract(u / 0.1)));
    float scan = exp(-sq((vW.y - fract(uTime * 0.07) * 22.0) * 1.6)) * lit;
    vec3 code = mix(dc, uWhite, step(0.86, h11(row * 5.3 + floor(ci / 5.0)))) * glyph * (0.35 + 1.5 * lit);
    col = uGlass * 0.45 + skyRefl(R) * (0.06 + 0.5 * fres) + code + dc * scan * 0.6;
  } else if (kind < 6.5) {
    // the exhibition dome: ribs of light, glass panes glowing from the show inside
    vec3 o = normalize(vW - uDome);
    float lat = asin(clamp(o.y, -1.0, 1.0)), lon = atan(o.z, o.x);
    float gm = lon * 18.0 / 6.2832, gp = lat * 7.0 / 1.5708;
    vec2 e = abs(fract(vec2(gm, gp)) - 0.5);
    vec2 fw = fwd(vec2(gm, gp));
    float rib = max(1.0 - smoothstep(0.0, 0.025 + fw.x, 0.5 - e.x), 1.0 - smoothstep(0.0, 0.025 + fw.y, 0.5 - e.y));
    vec3 inside = mix(uWarm, dc, 0.55) * (0.08 + 0.55 * lit) * (1.1 - o.y * 0.8);
    vec3 pane = uGlass * 0.35 + skyRefl(R) * (0.05 + 0.6 * fres) + inside;
    col = mix(pane, mix(uWarm, dc, 0.5) * (0.5 + 1.6 * lit), rib * 0.85);
  } else {
    // the runway: dark asphalt, a dashed centre line, threshold bars
    vec2 dir = vec2(cos(uRun.z), sin(uRun.z));
    vec2 rel = vW.xz - uRun.xy;
    float t = dot(rel, dir), x = dot(rel, vec2(-dir.y, dir.x));
    float dash = (1.0 - smoothstep(0.03, 0.05, abs(x))) * step(0.5, fract(t / 1.1)) * step(1.2, t) * step(t, uRun.w - 1.2);
    float bars = step(abs(x), 0.52) * step(0.5, fract(x / 0.13)) * (step(t, 0.7) + step(uRun.w - 0.7, t)) * step(0.2, t) * step(t, uRun.w - 0.2);
    col = uMetal * (uAmb * 1.2) + uWhite * (dash + bars) * (0.06 + 0.25 * lit);
  }
  col *= 1.0 - uCalm * 0.25;
  col = mix(col, uFog, fogOf(vW));
  gl_FragColor = vec4(min(col, vec3(8.0)), 1.0);
}`;

/* ------------------------------------------------- point lights (runway, aircraft, beacons, motes) ------------------------------------------------- */
export const lightVertex = /* glsl */ `
uniform float uTime;
uniform vec4 uDP[6];
uniform vec2 uRes;
uniform float uListen, uReveal, uAir;
uniform vec4 uRun;               // the runway: start x, z, direction angle, length
uniform vec3 uArrive;            // the journey's destination flare: x, z, 0…1
attribute vec4 aL0;              // x, y, z, size (world units)
attribute vec4 aL1;              // r, g, b, mode
attribute vec4 aL2;              // phase, rate, district (-1 none), extra
varying vec3 vC;
varying vec2 vUv;
varying float vI;
void main() {
  vec3 p = aL0.xyz;
  float mode = aL1.w, ph = aL2.x, rate = aL2.y, I = 1.0;
  if (mode < 0.5) {
  } else if (mode < 1.5) {
    I = step(fract(uTime * rate + ph), 0.08) * 1.6 + 0.03;                            // strobe
  } else if (mode < 2.5) {
    I = exp(-fract(uTime * rate - ph) * 9.0) * 1.8 + 0.06;                            // approach lights: a running flash
  } else if (mode < 3.5) {
    // the aircraft (the only plane on the page): rolls down the runway, lifts off, climbs away and turns
    vec2 dir = vec2(cos(uRun.z), sin(uRun.z)), perp = vec2(-dir.y, dir.x);
    float roll = 6.0, acc = 2.0 * uRun.w * 0.78 / (roll * roll), t = uAir;
    float s = t < roll ? 0.5 * acc * t * t : uRun.w * 0.78 + acc * roll * (t - roll);
    float c = max(t - roll, 0.0);
    vec2 fwd = normalize(dir + perp * 0.06 * c);
    vec2 pos = uRun.xy + dir * s + perp * 0.025 * c * c;
    float y = 0.16 + 0.55 * c + 0.09 * c * c;
    vec2 off = fwd * ph + vec2(-fwd.y, fwd.x) * aL2.w;
    p = vec3(pos.x + off.x, y + aL0.y, pos.y + off.y);
    I = rate > 0.0 ? step(fract(uTime * rate), 0.1) * 1.8 + 0.04 : (rate < 0.0 ? 1.0 - smoothstep(roll + 1.0, roll + 4.0, t) : 1.0);
    I *= smoothstep(0.0, 0.8, t) * (1.0 - smoothstep(15.0, 17.5, t));
  } else if (mode < 4.5) {
    p += vec3(sin(uTime * 0.13 + ph * 6.0) * 1.6, sin(uTime * 0.21 + ph * 9.0) * 0.7, cos(uTime * 0.11 + ph * 4.0) * 1.6);   // motes
    I = 0.5 + 0.5 * sin(uTime * (0.7 + rate) + ph * 20.0);
  } else if (mode < 5.5) {
    I = 0.7 + 0.5 * uListen * (0.6 + 0.4 * sin(uTime * 5.0)) + 0.6 * uReveal;            // the hub's beacon
  } else if (mode < 6.5) {
    I = pow(0.5 + 0.5 * sin(uTime * rate + ph), 8.0) * 1.4 + 0.02;                     // aviation lights
  } else {
    p = vec3(uArrive.x, p.y, uArrive.y);                                                // the journey's destination
    I = uArrive.z * (1.2 + 0.5 * sin(uTime * 6.0));
  }
  float d = aL2.z;
  if (d > -0.5) I *= 0.28 + 0.72 * uDP[int(d)].w;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float size = aL0.w;
  float px = size * projectionMatrix[1][1] * uRes.y * 0.5 / max(-mv.z, 0.01);
  // a light that drifts close to the lens stays a point of light, never a blot (motes fade away first)
  float cap = min(uRes.y * 0.03 / max(px, 1e-3), 1.0);
  size *= cap; px *= cap;
  if (mode > 3.5 && mode < 4.5) I *= smoothstep(4.0, 14.0, -mv.z);
  float grow = max(1.6 / max(px, 1e-3), 1.0);
  mv.xy += (uv - 0.5) * 2.0 * size * grow;
  vC = aL1.rgb;
  vI = I / min(grow * grow, 10.0);
  vUv = uv;
  gl_Position = projectionMatrix * mv;
}`;
export const lightFragment = /* glsl */ `
uniform vec3 uFog;
varying vec3 vC;
varying vec2 vUv;
varying float vI;
void main() {
  vec2 q = vUv * 2.0 - 1.0;
  float r2 = dot(q, q);
  float a = exp(-r2 * 14.0) * 1.6 + exp(-r2 * 3.5) * 0.22;
  gl_FragColor = vec4(vC * a * vI, 1.0);
}`;

/* ------------------------------------------------ beams (searchlights over the dome, the hub's pillar) ------------------------------------------------ */
export const beamVertex = /* glsl */ `
uniform float uTime;
attribute vec4 aB0;              // origin x, y, z, length
attribute vec4 aB1;              // radius at the source, radius at the end, yaw, tilt
attribute vec4 aB2;              // sweep amount, rate, phase, kind (0…5 a district's searchlight · 7 the hub)
varying vec3 vW, vN;
varying float vY;
varying vec4 vK;
void main() {
  float y = position.y;
  float r = mix(aB1.x, aB1.y, y);
  vec3 lp = vec3(position.x * r, y * aB0.w, position.z * r);
  vec3 ln = normalize(vec3(position.x, (aB1.x - aB1.y) / aB0.w, position.z));
  float yaw = aB1.z + sin(uTime * aB2.y + aB2.z) * aB2.x;
  float tilt = aB1.w + sin(uTime * aB2.y * 0.71 + aB2.z * 2.0) * aB2.x * 0.25;
  float ct = cos(tilt), st = sin(tilt), cy = cos(yaw), sy = sin(yaw);
  lp = vec3(lp.x, ct * lp.y - st * lp.z, st * lp.y + ct * lp.z);
  ln = vec3(ln.x, ct * ln.y - st * ln.z, st * ln.y + ct * ln.z);
  lp = vec3(cy * lp.x + sy * lp.z, lp.y, -sy * lp.x + cy * lp.z);
  ln = vec3(cy * ln.x + sy * ln.z, ln.y, -sy * ln.x + cy * ln.z);
  vW = aB0.xyz + lp;
  vN = ln;
  vY = y;
  vK = aB2;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
export const beamFragment = /* glsl */ `
${COMMON}
uniform vec3 uAccent, uWhite;
uniform float uListen;
varying vec3 vW, vN;
varying float vY;
varying vec4 vK;
void main() {
  vec3 V = normalize(cameraPosition - vW);
  float facing = abs(dot(normalize(vN), V));
  float body = pow(min(facing, 1.0), 2.6) * sq(clamp(1.0 - vY, 0.0, 1.0)) * smoothstep(0.0, 0.03, vY);
  float k = vK.w;
  vec3 c;
  float I;
  if (k > 6.5) {
    c = uAccent;
    I = 0.35 + 0.8 * uListen;
  } else {
    int i = int(k);
    c = mix(uDC[i], uWhite, 0.35);
    float on = smoothstep(0.5 + fract(vK.z) * 0.45, 0.56 + fract(vK.z) * 0.45, uDP[i].w);
    I = on * 0.42;
  }
  // seen from straight above (the finale) a beam is a disc pointing at the lens: it gives way to the mark
  gl_FragColor = vec4(c * body * I * (1.0 - fogOf(vW) * 0.7) * (1.0 - uReveal), 1.0);
}`;

/* ----------------------------------------------------- glyphs (code streams, letters on the bridge) ----------------------------------------------------- */
export const glyphVertex = /* glsl */ `
uniform float uTime;
uniform vec4 uDP[6];
uniform vec3 uDC[6];
uniform vec3 uWhite;
uniform vec3 uTw;                // the software tower: x, z, crown height
uniform vec3 uBrA, uBrB;         // the translation bridge: its two ends
attribute vec4 aG0;              // x, y, z (start), size
attribute vec4 aG1;              // mode (0 code · 1 Arabic → Latin · 2 Latin → Arabic), cell A, cell B, phase
attribute vec4 aG2;              // speed, radius / lane, angle, unused
varying vec2 vUv;
varying float vCell, vA;
varying vec3 vC;
void main() {
  float mode = aG1.x, ph = aG1.w, speed = aG2.x;
  vec3 p;
  float size = aG0.w, a, cell;
  if (mode < 0.5) {
    float lit = uDP[3].w;
    float u = fract(uTime * speed * (0.55 + 0.9 * lit) + ph);
    float y = aG0.y + u * (uTw.z + 8.0 - aG0.y);
    float over = max(y - uTw.z, 0.0);
    float rr = aG2.y + over * 0.42, an = aG2.z + over * 0.5 + uTime * 0.3;
    p = vec3(uTw.x + cos(an) * rr, y, uTw.y + sin(an) * rr);
    a = smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.72, 1.0, u)) * (0.3 + 0.9 * lit);
    cell = aG1.y + mod(floor(uTime * 3.0 + ph * 40.0), 6.0);
    vC = mix(uDC[3], uWhite, step(0.8, fract(ph * 13.7)) * 0.7);
  } else {
    float lit = uDP[4].w;
    float u = fract(uTime * speed + ph);
    vec3 from = mode < 1.5 ? uBrA : uBrB, to = mode < 1.5 ? uBrB : uBrA;
    vec3 dir = normalize(to - from), side = normalize(vec3(-dir.z, 0.0, dir.x));
    p = mix(from, to, u) + vec3(0.0, sin(3.1416 * u) * 1.1 + aG2.y * 0.35, 0.0) + side * aG2.y;
    float turn = abs(cos(3.1416 * u));
    size *= 0.45 + 0.55 * turn;
    cell = u < 0.5 ? aG1.y : aG1.z;
    a = smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.93, 1.0, u)) * (0.25 + 0.95 * lit) * (0.35 + 0.65 * turn);
    vC = mix(uDC[4], uWhite, 0.25 + 0.5 * (1.0 - turn));
  }
  vec4 mv = viewMatrix * vec4(p, 1.0);
  mv.xy += (uv - 0.5) * size;
  vUv = uv;
  vCell = cell;
  vA = a;
  gl_Position = projectionMatrix * mv;
}`;
export const glyphFragment = /* glsl */ `
uniform sampler2D tAtlas;
varying vec2 vUv;
varying float vCell, vA;
varying vec3 vC;
void main() {
  vec2 c = vec2(mod(vCell, 8.0), floor(vCell / 8.0));
  float g = texture2D(tAtlas, (c + vec2(vUv.x, 1.0 - vUv.y)) / 8.0).r;
  gl_FragColor = vec4(vC * g * vA * 2.2, 1.0);
}`;

/* ---------------------------------------------------------------- finish ---------------------------------------------------------------- */
export const finishVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const finishFragment = /* glsl */ `
precision highp float;
uniform sampler2D tScene;
uniform vec2 uRes;
uniform float uTime, uExposure, uBloom;
uniform vec3 uNavy;
varying vec2 vUv;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 bright(float lod, vec2 o) { return max(textureLod(tScene, vUv + o, lod).rgb - 0.5, 0.0); }
void main() {
  vec3 col = texture2D(tScene, vUv).rgb;
  // bloom from the target's own mip chain: halos round the windows, the traffic, the beams, the hub
  vec2 px = 1.0 / uRes;
  vec3 glow = bright(1.5, vec2(0.0)) * 0.22
    + (bright(3.0, px * vec2(5.0, 0.0)) + bright(3.0, -px * vec2(5.0, 0.0)) + bright(3.0, px * vec2(0.0, 5.0)) + bright(3.0, -px * vec2(0.0, 5.0))) * 0.1
    + (bright(4.5, px * vec2(10.0, 4.0)) + bright(4.5, -px * vec2(10.0, 4.0)) + bright(4.5, px * vec2(-4.0, 10.0)) + bright(4.5, px * vec2(4.0, -10.0))) * 0.09
    + bright(6.0, vec2(0.0)) * 0.4;
  col += glow * uBloom;
  col = aces(col * uExposure);
  col = pow(col, vec3(1.0 / 2.2));
  col = max(col, uNavy * 0.55);                                    // the night never goes to pure black: our navy
  vec2 q = vUv - 0.5;
  col *= 1.0 - dot(q, q) * 0.55;                                   // vignette
  col += (hash(vUv * uRes + fract(uTime) * 61.0) - 0.5) * 0.025;   // grain
  gl_FragColor = vec4(col, 1.0);
}`;
