/**
 * Shaders of chapters 6–7 of the Hotels page (act `hotel`, host `.hsuite`):
 *   corridor   the corridor's shell in ONE material — a box seen from inside, every surface decided by its normal:
 *              a navy carpet with a gold-woven runner, cream walls over a walnut wainscot and a brass chair rail, a ceiling
 *              with warm cove light and downlights. Light is analytic (the downlights repeat every 3 m: one formula, no
 *              loop), the wall-washer scallops of the sconces, the warm spill of each key-card door as it opens, a
 *              warm haze far down the corridor. The step doors' openings are cut out of the wall (their rooms glow behind).
 *   crystal    the chandelier's crystals: thousands of instances (InstancedBufferGeometry), each hanging from its anchor on
 *              a tier ring and swinging on it — idle breath + the pointer's push, all in the vertex shader. Faceted (flat
 *              normals from derivatives), they reflect a warm room and REFRACT it with dispersion (three IORs → rainbow
 *              fire), and throw tight glints that the lens streaks. Each tier lights with its gain (uLit[6]).
 */
import { hash, sqChunk } from './hotel.glsl';

export const corridorVertex = /* glsl */ `
varying vec3 vW, vN;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  vN = -normalize(mat3(modelMatrix) * normal);          // seen from inside: the normals point in
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const corridorFragment = /* glsl */ `
precision highp float;
uniform vec3 uCarpet, uRunner, uWall, uWood, uBrass, uCeil, uLight, uHaze;
uniform float uSide, uTime, uHalfW, uHeight;
uniform float uDoorZ[5];
uniform float uOpen[5];
uniform vec3 uCam;
varying vec3 vW, vN;
${hash}
void main() {
  vec3 p = vW;
  // the step doors' openings: cut out of their wall, so the room behind shows when the door opens
  if (abs(vN.x) > 0.5 && sign(-vN.x) == uSide && p.y < 2.16) {
    for (int i = 0; i < 5; i++) if (abs(p.z - uDoorZ[i]) < 0.47) discard;
  }
  // the downlights: every 3 m down the middle — one pool formula for the whole corridor
  float cell = mod(p.z, 3.0) - 1.5;
  float pool = exp(-cell * cell * 0.9 - p.x * p.x * 0.55);
  // sconces between the doors on both walls: a scallop of light washing up and down the wall
  float sc = mod(p.z + 1.5, 3.0) - 1.5;
  vec3 col;
  float lightAmt;
  if (vN.y > 0.5) {
    // the carpet: navy, a runner woven with a gold lattice, two gold borders, darker margins
    float run = smoothstep(0.98, 0.94, abs(p.x));
    vec2 q = vec2(p.x * 5.0, p.z * 5.0);
    vec2 g = abs(fract(vec2(q.x + q.y, q.x - q.y) * 0.5) - 0.5);
    float lattice = smoothstep(0.035, 0.0, min(g.x, g.y)) * run * 0.35 + smoothstep(0.09, 0.0, length(g - 0.25)) * run * 0.25;
    float border = (smoothstep(0.03, 0.0, abs(abs(p.x) - 0.93)) + smoothstep(0.02, 0.0, abs(abs(p.x) - 0.86))) ;
    float pile = 0.85 + 0.15 * hash(floor(p.xz * 140.0));
    col = mix(uCarpet * 0.55, uCarpet, run) * pile + uRunner * (lattice * 0.5 + border * 0.8);
    lightAmt = 0.25 + pool * 1.6;
  } else if (vN.y < -0.5) {
    // the ceiling: warm cove strips along both edges, recessed downlights
    float cove = smoothstep(0.25, 0.0, uHalfW - abs(p.x));
    float disc = smoothstep(0.13, 0.11, length(vec2(p.x, cell)));
    col = uCeil * 0.5 + uLight * (cove * 1.6 + disc * 6.0);
    lightAmt = 1.0;
  } else {
    // the walls: cream above, walnut wainscot below a brass chair rail, a dark skirting; panels on the wainscot
    float y = p.y;
    float panel = smoothstep(0.02, 0.0, abs(mod(p.z, 1.5) - 0.75) - 0.7) * step(y, 0.92) * step(0.14, y);
    // silk wallpaper: a fine vertical stripe that catches the light
    float silk = 0.9 + 0.1 * sin(p.z * 180.0 * abs(vN.x) + p.x * 180.0 * abs(vN.z)) * smoothstep(0.98, 1.2, y);
    vec3 wall = y > 0.98 ? uWall * silk : (y > 0.92 ? uBrass * 1.4 : (y > 0.12 ? uWood * (1.0 - panel * 0.35) : uWood * 0.5));
    float scallop = exp(-sc * sc * (2.2 / (0.15 + abs(y - 2.15) * 0.9))) * smoothstep(3.0, 2.1, y) * (1.0 - smoothstep(2.2, 1.0, y) * 0.55);
    col = wall;
    lightAmt = 0.3 + pool * 0.45 + scallop * 2.2 + smoothstep(2.4, 3.0, y) * 0.5;
    if (abs(sc) < 0.06 && abs(y - 2.15) < 0.12) { col = uLight * 4.0; lightAmt = 1.0; }   // the sconce itself
  }
  col *= lightAmt;
  // the warm light spilling from each open door onto the carpet and the wall opposite
  for (int i = 0; i < 5; i++) {
    float o = uOpen[i];
    if (o < 0.001) continue;
    float dz = p.z - uDoorZ[i];
    float across = (uSide * p.x + uHalfW);                         // 0 at the far wall … 2·halfW at the door wall
    float wedge = exp(-dz * dz * (2.4 - o * 1.2) / max(across * 0.35 + 0.15, 0.1));
    col += uLight * wedge * o * (vN.y > 0.5 ? 1.6 : 0.6) * smoothstep(0.0, 2.0 * uHalfW, across + 0.6);
  }
  // a warm haze far down the corridor
  float dist = length(p - uCam);
  col = mix(col, uHaze, smoothstep(9.0, 46.0, dist) * 0.88);
  gl_FragColor = vec4(col, 1.0);
}`;

export const crystalVertex = /* glsl */ `
${sqChunk}
attribute vec3 aAnchor;
attribute float aDrop, aSeed, aTier, aSize;
uniform float uTime, uPush;
uniform vec3 uPointer;
uniform float uLit[6];
varying vec3 vW, vView;
varying float vLit, vSeed, vShake;
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
void main() {
  vSeed = aSeed;
  int tier = int(aTier + 0.5);
  float lit = 0.0;
  for (int i = 0; i < 6; i++) if (i == tier) lit = uLit[i];
  vLit = lit;
  // its swing: a slow idle breath, and the pointer's push — strong near it, away from it, ringing down
  vec2 away = aAnchor.xz - uPointer.xz;
  float near = exp(-dot(away, away) * 0.9 - sq(aAnchor.y - uPointer.y) * 0.5);
  float ring = uPush * near;
  vShake = ring;
  vec2 dir = normalize(away + vec2(0.001));
  vec2 swing = vec2(sin(uTime * 0.7 + aSeed * 30.0), cos(uTime * 0.53 + aSeed * 17.0)) * 0.035
    + dir * ring * 0.5 * sin(uTime * 7.0 + aSeed * 6.0);
  vec3 hang = vec3(swing.x * aDrop, -aDrop * (1.0 - 0.5 * dot(swing, swing)), swing.y * aDrop);
  // the crystal itself: its own facet turn, elongated by its kind (drops long, beads round)
  vec3 local = rotY(aSeed * 6.28 + uTime * 0.15 * (aSeed - 0.5) + ring * 3.0 * sin(uTime * 9.0 + aSeed * 40.0)) * (position * vec3(aSize, aSize * (1.0 + step(0.5, fract(aSeed * 7.0)) * 1.4), aSize));
  vec4 wp = modelMatrix * vec4(aAnchor + hang + local, 1.0);
  vW = wp.xyz;
  vView = cameraPosition - wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const crystalFragment = /* glsl */ `
precision highp float;
uniform vec3 uWarm, uCool, uDark, uGlint;
uniform vec3 uL0, uL1, uL2, uL3;
uniform float uTime;
varying vec3 vW, vView;
varying float vLit, vSeed, vShake;
${hash}
// the room as the crystal sees it: a dark warm hall, candle points round the chandelier, a pale window high up
vec3 roomAt(vec3 d) {
  // the hall round a lit chandelier: warm everywhere (its own candles), brighter above, three candle-bright lobes, a cool
  // window high up
  vec3 c = mix(uDark * 2.0, uWarm * 0.32, smoothstep(-0.7, 0.9, d.y));
  c += uWarm * (pow(max(dot(d, uL0), 0.0), 6.0) * 0.6 + pow(max(dot(d, uL1), 0.0), 8.0) * 0.45);
  c += uWarm * (pow(max(dot(d, uL0), 0.0), 40.0) + pow(max(dot(d, uL1), 0.0), 60.0) * 0.8 + pow(max(dot(d, uL2), 0.0), 30.0) * 0.6) * 3.0;
  c += uCool * pow(max(dot(d, uL3), 0.0), 10.0) * 1.2;
  return c;
}
void main() {
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));              // flat facets
  vec3 V = normalize(vView);
  if (dot(N, V) < 0.0) N = -N;
  vec3 R = reflect(-V, N);
  float fres = 0.08 + 0.92 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
  // dispersion: red, green and blue bend differently — fire
  vec3 tr = refract(-V, N, 1.0 / 1.48), tg = refract(-V, N, 1.0 / 1.51), tb = refract(-V, N, 1.0 / 1.55);
  vec3 through = vec3(roomAt(tr).r, roomAt(tg).g, roomAt(tb).b);
  vec3 col = mix(through * 0.85, roomAt(R), fres);
  // tight glints: a facet that turns a candle to the eye flashes — more when the tier is lit and when it is swinging
  float tw = 0.55 + 0.45 * sin(uTime * (2.0 + vSeed * 5.0) + vSeed * 50.0);
  float g = pow(max(dot(R, uL0), 0.0), 900.0) + pow(max(dot(R, uL1), 0.0), 700.0) + pow(max(dot(R, uL2), 0.0), 800.0);
  col += uGlint * g * (18.0 + vShake * 40.0) * tw * (0.2 + vLit);
  col += uWarm * 0.12 * vLit;                                        // candle light held inside the glass
  col *= 0.3 + vLit * 1.1 + vShake * 0.6;
  gl_FragColor = vec4(col, 1.0);
}`;
