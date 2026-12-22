/**
 * Home — "Six Films, One Mark" (acts/films.ts). One full-screen pass over REAL footage: six panels of glass, each a
 * window onto its film. The outline is a signed distance: the union of the panels blends into the WaysZ mark (its real
 * paths, baked into `uField`), so the glass keeps one continuous edge while it changes shape. The edge is a bevel: it
 * bends the film, splits it a little into colours and catches a warm light. No modelled object anywhere.
 */
export const filmsVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** `pad`: the empty margin around the viewBox in the distance field · `box`: the viewBox width */
export const filmsFrag = (pad: number, box: number) => /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uSize;                 // stage size, CSS px
uniform float uPx;                  // device px per CSS px
uniform float uTime;
uniform vec4 uRect[6];              // x, y, w, h (y down)
uniform vec2 uFilm[6];              // size of the whole film behind each panel
uniform vec3 uState[6];             // glow, on, sweep
uniform vec3 uHue[6];               // the colour of each service
uniform sampler2D uF0, uF1, uF2, uF3, uF4, uF5;
uniform sampler2D uField;           // r: wings · g: plane — signed distances in viewBox units
uniform vec4 uMark;
uniform float uRadius, uMorph, uLight, uPlane;
uniform vec2 uPointer;
uniform vec3 uNight, uPaper, uAccent;

vec3 film(int i, vec2 uv) {
  uv = clamp(uv, 0.002, 0.998);
  vec3 o = vec3(0.0);
  if (i == 0) o = textureLod(uF0, uv, 0.0).rgb;
  else if (i == 1) o = textureLod(uF1, uv, 0.0).rgb;
  else if (i == 2) o = textureLod(uF2, uv, 0.0).rgb;
  else if (i == 3) o = textureLod(uF3, uv, 0.0).rgb;
  else if (i == 4) o = textureLod(uF4, uv, 0.0).rgb;
  else o = textureLod(uF5, uv, 0.0).rgb;
  return o;
}

float box(vec2 q, vec2 b, float r) {
  vec2 a = abs(q) - b + r;
  return length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - r;
}

/* the mark at p: signed px distance to the wings (x) and to the plane (y) */
vec2 field(vec2 p) {
  vec2 t = ((p - uMark.xy) / uMark.zw + ${pad.toFixed(3)}) / ${(1 + 2 * pad).toFixed(3)};
  vec2 c = clamp(t, 0.004, 0.996);
  vec2 d = textureLod(uField, c, 0.0).rg * uMark.z / ${box.toFixed(1)};
  return d + length((t - c) * ${(1 + 2 * pad).toFixed(3)} * uMark.zw);
}

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  float t = uTime;

  // the nearest panel
  float dS = 1e5; int k = 0; vec4 r = uRect[0]; vec2 f = uFilm[0]; vec3 st = uState[0]; vec3 hue = uHue[0];
  vec2 lo = vec2(1e5), hi = vec2(-1e5);
  for (int i = 0; i < 6; i++) {
    vec4 q = uRect[i];
    float d = box(p - q.xy - q.zw * 0.5, q.zw * 0.5, uRadius);
    lo = min(lo, q.xy); hi = max(hi, q.xy + q.zw);
    if (d < dS) { dS = d; k = i; r = q; f = uFilm[i]; st = uState[i]; hue = uHue[i]; }
  }
  vec2 c = r.xy + r.zw * 0.5;

  // the mark's distance and slope (only while it matters)
  vec2 m = vec2(1e4), gM = vec2(0.0, -1.0);
  if (uMorph > 0.0 || uLight > 0.0) {
    m = field(p);
    vec2 e = vec2(2.4, 0.0);
    vec2 g = vec2(field(p + e.xy).x - field(p - e.xy).x, field(p + e.yx).x - field(p - e.yx).x);
    gM = g / max(length(g), 1e-4);
  }
  // the six melt into one slab first, so the outline that becomes the mark has no teeth between the panels
  float dU = box(p - (lo + hi) * 0.5, (hi - lo) * 0.5, uRadius);
  float d = mix(mix(dS, dU, smoothstep(0.0, 0.3, uMorph)), m.x, uMorph);

  // slope of the panel's own edge
  vec2 a = abs(p - c) - r.zw * 0.5 + uRadius;
  vec2 gS = (a.x > 0.0 && a.y > 0.0) ? normalize(a) : (a.x > a.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
  gS *= sign(p - c);
  vec2 n = mix(gS, gM, uMorph);
  n /= max(length(n), 1e-3);

  // ---- behind the glass: the night, then the paper with the glass's soft shadow
  float vig = smoothstep(1.25, 0.2, length((vUv - vec2(0.5, 0.55)) * vec2(1.0, 0.9)));
  vec3 bg = uNight * mix(0.55, 1.12, vig);
  bg += hue * exp(-max(dS, 0.0) / 70.0) * 0.055 * st.y * (1.0 - uLight);
  if (uLight > 0.0) {
    float s = uMark.z / 900.0;
    float far = field(p - vec2(0.0, 46.0) * s).x, near = field(p - vec2(0.0, 12.0) * s).x;
    vec3 paper = uPaper * mix(0.965, 1.0, vig);
    float shade = smoothstep(80.0 * s, -50.0 * s, far) * 0.22 + smoothstep(18.0 * s, -10.0 * s, near) * 0.18;
    paper = mix(paper, mix(uNight, uAccent, 0.12), shade);
    bg = mix(bg, paper, uLight);
  }

  // ---- the glass
  float bevel = mix(10.0, clamp(uMark.z * 0.021, 7.0, 19.0), uMorph);
  float edge = clamp(1.0 + d / bevel, 0.0, 1.0);
  float slope = edge * edge;
  vec2 q = p - n * slope * bevel * 2.1;
  // the seams between the films stay as thin cuts in the glass once they have joined
  float seam = clamp(1.0 + dS / 4.0, 0.0, 1.0) * uMorph * step(d, -1.0);
  q -= gS * seam * 5.0;

  vec2 view = f * (1.0 + 0.05 * st.x);
  vec2 uv = vec2(0.5) + (q - c + uPointer * vec2(7.0, 5.0) * (1.0 - uMorph)) * vec2(1.0, -1.0) / view;
  vec3 col = film(k, uv);
  if (slope > 0.02) {
    vec2 split = n * vec2(1.0, -1.0) * slope * 5.0 / view;
    col.r = film(k, uv + split).r;
    col.b = film(k, uv - split).b;
  }
  // attention: the chosen film brightens, the others rest
  float lum = dot(col, vec3(0.3, 0.59, 0.11));
  float awake = mix(st.x, 0.8, uMorph);
  col = mix(vec3(lum), col, mix(0.82, 1.05, awake)) * mix(0.8, 1.22, awake);
  // a pass of light over the surface when a film takes the attention
  float pass = (dot(p - c, normalize(vec2(1.0, 0.42))) / max(r.z, 1.0) + 1.3) / 2.6 - st.z;
  col += vec3(1.0, 0.86, 0.64) * exp(-pass * pass * 90.0) * 0.12 * step(0.001, st.z) * step(st.z, 0.999) * (0.35 + lum);

  // the bevel catches the light: warm from above, cool from below; the pointer turns it a little
  vec2 L = normalize(vec2(-0.45 - uPointer.x * 0.5, -0.85 - uPointer.y * 0.25));
  float key = pow(max(dot(n, L), 0.0), 2.4) * slope;
  float fill = pow(max(dot(n, -L), 0.0), 3.0) * slope;
  col *= 1.0 - 0.42 * smoothstep(0.15, 0.95, edge) * (1.0 - key);
  col += key * vec3(1.0, 0.87, 0.66) * mix(0.34, 0.62, uMorph) + fill * vec3(0.42, 0.56, 0.86) * 0.26;
  col += smoothstep(1.7, 0.0, abs(d + 1.0)) * vec3(1.0, 0.94, 0.84) * (0.1 + 0.4 * key + 0.12 * uMorph);
  col += seam * vec3(1.0, 0.92, 0.8) * 0.13;
  // a wide, very soft reflection resting on the glass
  float gloss = smoothstep(0.0, 1.0, sin((p.x * 0.55 + p.y) / uSize.y * 3.2 + t * 0.09 + uPointer.x * 0.5));
  col += vec3(0.9, 0.95, 1.0) * gloss * 0.018 * (1.0 + 2.0 * uMorph);
  col *= mix(st.y, 1.0, uMorph);

  float cover = clamp(0.5 - d * uPx, 0.0, 1.0);
  vec3 o = mix(bg, col, cover);

  // the plane of the mark: flat amber, a satin surface with only a hair of light on its edge
  if (uPlane > 0.0) {
    vec2 pp = p + vec2(1.0, -0.42) * (1.0 - uPlane) * uMark.z * 0.16;
    float dp = field(pp).y;
    vec2 e = vec2(2.4, 0.0);
    vec2 g = vec2(field(pp + e.xy).y - field(pp - e.xy).y, field(pp + e.yx).y - field(pp - e.yx).y);
    vec2 np = g / max(length(g), 1e-4);
    float ep = clamp(1.0 + dp / (bevel * 0.34), 0.0, 1.0); ep *= ep;
    float up = (p.y - uMark.y) / (uMark.w * 0.3);
    vec3 amber = uAccent * mix(1.06, 0.9, clamp(up, 0.0, 1.0));
    amber += pow(max(dot(np, L), 0.0), 2.4) * ep * vec3(1.0, 0.9, 0.7) * 0.26;
    amber *= 1.0 - pow(max(dot(np, -L), 0.0), 2.0) * ep * 0.2;
    o = mix(o, amber, clamp(0.5 - dp * uPx, 0.0, 1.0) * uPlane);
  }

  // film grain, never on the paper
  o += (hash(p + fract(t * 7.3) * 91.0) - 0.5) * 0.045 * mix(1.0, cover * 0.7, uLight);
  gl_FragColor = vec4(o, 1.0);
}
`;
