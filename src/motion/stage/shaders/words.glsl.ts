/**
 * Act "words" — Certified Translation & Interpreting, "The Living Word". Two programs:
 *   backdrop   night ink: the page colour, slow clouds of ink diffusing in water (fbm, domain-warped), a soft glow
 *              behind the word, vignette and grain. Matches the DOM version (the section's CSS gradient) at its edges.
 *   particles  one point per sample of a word (texelFetch from the baked clouds, public/media/words/greetings.bin),
 *              drawn twice: a wide, faint halo pass (the bloom) and a crisp core pass, both additive.
 *              Between two words each particle leaves when its script's rhythm reaches it (`uMode` of the arriving
 *              word: from the right · from the left · from the centre · from the top line), drifts through a curl-noise
 *              flow like ink in water, and lands in its place in the next word. The pointer trail scatters and lights
 *              the particles near it (a "voice"); a tap sends a ripple. All motion lives here: the CPU only sets uniforms.
 * World units = CSS pixels, origin at the centre of the host, y up (orthographic camera). Colours: display space,
 * read from the tokens (acts/util.ts token()) — no hex here.
 */
const simplex = /* glsl */ `
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }
  // divergence-free 2D flow: the curl of a noise potential (finite differences)
  vec2 curl(vec3 p) {
    const float e = 0.07;
    float n1 = snoise(p + vec3(0.0, e, 0.0)), n2 = snoise(p - vec3(0.0, e, 0.0));
    float n3 = snoise(p + vec3(e, 0.0, 0.0)), n4 = snoise(p - vec3(e, 0.0, 0.0));
    return vec2(n1 - n2, -(n3 - n4)) / (2.0 * e);
  }
`;

export const backdropVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const backdropFragment = /* glsl */ `
  precision highp float;
  uniform vec2 uRes;          // drawing buffer (device px)
  uniform vec4 uBox;          // the word box in uv (centre x, centre y, half w, half h), y up
  uniform float uTime, uBlack, uGrain, uInk, uLight;
  uniform vec3 uBg, uInkCol, uGold;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
    return v;
  }
  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
    // ink diffusing in water: domain-warped fbm that slowly folds into itself
    vec2 q = vec2(fbm(p * 1.6 + vec2(0.0, uTime * 0.018)), fbm(p * 1.6 + vec2(5.2, -uTime * 0.014)));
    float ink = fbm(p * 2.2 + q * 1.8 + vec2(uTime * 0.01, 0.0));
    float veins = smoothstep(0.52, 0.86, ink);
    vec3 col = uBg;
    col += uInkCol * veins * 0.075 * uInk;
    // a soft light behind the word
    vec2 b = (vUv - uBox.xy) / max(uBox.zw * vec2(1.25, 1.9), vec2(0.01));
    float glow = exp(-dot(b, b) * 1.3);
    col += mix(uInkCol, uGold, 0.35) * glow * 0.07 * uLight;
    col *= 1.0 - 0.34 * pow(length(vUv - 0.5) * 1.25, 2.4);
    col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.022 * uGrain;
    gl_FragColor = vec4(col * (1.0 - uBlack), 1.0);
  }
`;

export const particleVertex = /* glsl */ `
  precision highp float;
  attribute float aIndex;      // the sample this particle follows (0 … N-1)
  attribute vec4 aRand;        // x: delay jitter · y: colour · z: depth (size, parallax) · w: phase
  uniform sampler2D uWords;    // RG32F, N × W: the baked clouds (word units: ±1.3 × ±0.5)
  uniform float uA, uB, uMix, uMode;
  uniform vec2 uCentre;        // word centre (world px)
  uniform float uScale;        // world px per word unit
  uniform float uTime, uScatter, uPx, uSize, uHalo, uCopy, uFlow;
  uniform vec2 uLean;          // pointer lean −1…1 (desktop): depth layers shift a little
  uniform vec4 uTrail[6];      // pointer trail: xy (world px), strength, radius (px)
  uniform vec4 uRipple;        // a tap: xy, age (s), strength
  uniform vec2 uView;          // half the host size (world px)
  varying float vGlow, vTone, vAlpha;
  ${simplex}

  float rhythm(vec2 w, float mode) {
    float x = (w.x + 1.3) / 2.6, y = (w.y + 0.5);
    if (mode < 0.5) return 1.0 - x;                                  // Arabic script: from the right
    if (mode < 1.5) return x;                                        // Latin, Cyrillic: from the left
    if (mode < 2.5) return clamp(length(w * vec2(0.62, 1.5)) / 1.05, 0.0, 1.0);   // CJK, Hangul: from the centre
    return clamp((1.0 - y) * 0.7 + x * 0.3, 0.0, 1.0);               // Devanagari: the headline first, then down
  }

  void main() {
    int i = int(aIndex + 0.5);
    vec2 wa = texelFetch(uWords, ivec2(i, int(uA + 0.5)), 0).xy;
    vec2 wb = texelFetch(uWords, ivec2(i, int(uB + 0.5)), 0).xy;
    // the second copy of the cloud sits a hair away from the first: twice the particles, the same file
    vec2 jitter = (aRand.zw - 0.5) * 0.012 * uCopy;
    wa += jitter; wb += jitter;

    float k = rhythm(wb, uMode) * 0.62 + aRand.x * 0.22;
    float t = clamp((uMix * 1.16 - k * 0.5) / 0.66, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec2 w = mix(wa, wb, t);
    vec2 pos = uCentre + w * uScale;

    // ink in water: a curl-noise flow, strongest halfway between the two words, a breath of it at rest
    float travel = sin(3.14159 * t);
    vec3 fp = vec3(w * 1.35, uTime * 0.11 + aRand.w * 0.6);
    vec2 flow = curl(fp);
    float reach = uScale * (0.55 * travel * uFlow + 0.012);
    pos += flow * reach;
    pos.y += travel * uScale * 0.12 * (aRand.y - 0.5);

    // scatter (leaving the hero / before the call settles): a wide drift through the same flow
    float sc = uScatter * (0.7 + 0.6 * aRand.x);
    vec2 far = curl(vec3(w * 0.6 + aRand.zw * 3.0, uTime * 0.05 + 7.0)) * 0.5 + normalize(w + (aRand.zw - 0.5) * 0.4 + 0.0001) * 0.8;
    pos += far * sc * min(uView.x, uView.y) * 1.25;

    // depth: a little parallax with the pointer, size by depth
    pos += uLean * (aRand.z - 0.5) * 18.0;

    // the voice: the pointer trail pushes the particles aside, swirling, and lights them
    float glow = 0.0;
    for (int j = 0; j < 6; j++) {
      vec4 tr = uTrail[j];
      if (tr.z < 0.002) continue;
      vec2 d = pos - tr.xy;
      float r2 = tr.w * tr.w;
      float f = exp(-dot(d, d) / r2) * tr.z;
      vec2 n = d / (length(d) + 0.001);
      pos += (n * 0.85 + vec2(-n.y, n.x) * 0.45) * f * tr.w * 0.9;
      glow += f;
    }
    // a tap: one ring of ripple
    if (uRipple.w > 0.0) {
      vec2 d = pos - uRipple.xy;
      float len = length(d);
      float ring = exp(-pow((len - uRipple.z * 520.0) / 46.0, 2.0)) * uRipple.w;
      pos += d / (len + 0.001) * ring * 22.0;
      glow += ring * 0.9;
    }

    vGlow = min(glow, 1.6);
    vTone = aRand.y;
    vAlpha = (1.0 - 0.55 * smoothstep(0.2, 1.0, uScatter)) * (0.75 + 0.5 * travel * 0.4);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 0.0, 1.0);
    float size = uSize * (0.62 + aRand.z * 0.76) * (1.0 + glow * 0.6) * (1.0 + travel * 0.25);
    gl_PointSize = size * uHalo * uPx;
  }
`;

export const particleFragment = /* glsl */ `
  precision highp float;
  uniform vec3 uGold, uSky, uInkCol, uWhite;
  uniform float uHaloPass, uBright;
  varying float vGlow, vTone, vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r2 = dot(c, c) * 4.0;
    float a = uHaloPass > 0.5 ? exp(-r2 * 3.2) * 0.085 : exp(-r2 * 7.5);
    vec3 col = vTone < 0.62 ? mix(uGold, uWhite, vTone * 0.55) : (vTone < 0.86 ? uSky : uInkCol);
    col = mix(col, uWhite, clamp(vGlow * 0.55, 0.0, 0.8));
    float i = a * vAlpha * uBright * (1.0 + vGlow * 1.4);
    gl_FragColor = vec4(col * i, 1.0);
  }
`;
