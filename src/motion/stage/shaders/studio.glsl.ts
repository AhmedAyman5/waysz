/**
 * The finish pass of the Software page's two solid acts (acts/robot.ts, acts/device.ts — see acts/studio.ts).
 * The world is drawn into a linear HDR target whose ALPHA is the solid geometry's coverage; holograms and light add
 * colour without alpha. So: background (the section's own navy, exactly — the canvas meets the DOM without a seam)
 * × (1 − alpha) + the picture, tone-mapped. Bloom comes from the target's own mip chain (no extra pass).
 * A soft light behind the subject (uGlow*) lives only in the background and fades out before the canvas edges.
 */
export const finishVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const finishFragment = /* glsl */ `
precision highp float;
uniform sampler2D tScene;
uniform vec2 uRes;
uniform float uTime, uExposure, uBloom;
uniform vec3 uBg, uGlowA, uGlowB;
uniform vec3 uGlowAtA, uGlowAtB;            // xy: centre (0…1), z: radius (screen heights)
varying vec2 vUv;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
// a NaN anywhere would spread through the mip chain into a white screen: never let one through
vec3 clean(vec3 c) { return (c.r == c.r && c.g == c.g && c.b == c.b) ? min(c, vec3(64.0)) : vec3(0.0); }
vec3 bright(float lod, vec2 o) { return max(clean(textureLod(tScene, vUv + o, lod).rgb) - 0.7, 0.0); }
vec3 display(vec3 c) { return pow(aces(c * uExposure), vec3(1.0 / 2.2)); }
float glow(vec3 at) {
  vec2 d = (vUv - at.xy) * vec2(uRes.x / uRes.y, 1.0);
  return exp(-dot(d, d) / max(at.z * at.z, 1e-4));
}

void main() {
  vec4 s = texture2D(tScene, vUv);
  s.rgb = clean(s.rgb);
  if (s.a != s.a) s.a = 0.0;
  vec2 px = 1.0 / uRes;
  vec3 bloom = bright(2.0, vec2(0.0)) * 0.26
    + (bright(3.0, px * vec2(6.0, 0.0)) + bright(3.0, -px * vec2(6.0, 0.0)) + bright(3.0, px * vec2(0.0, 6.0)) + bright(3.0, -px * vec2(0.0, 6.0))) * 0.08
    + (bright(4.0, px * vec2(10.0, 5.0)) + bright(4.0, -px * vec2(10.0, 5.0)) + bright(4.0, px * vec2(-5.0, 10.0)) + bright(4.0, px * vec2(5.0, -10.0))) * 0.07
    + bright(5.5, vec2(0.0)) * 0.36;

  // the background: the section's navy + the light behind the subject, gone before the edges
  float edge = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y) * smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
  vec3 bg = uBg + (uGlowA * glow(uGlowAtA) + uGlowB * glow(uGlowAtB)) * edge;

  float a = clamp(s.a, 0.0, 1.0);
  vec3 col = bg * (1.0 - a) + display(s.rgb) + display(bloom * uBloom) * edge;
  col += (hash(vUv * uRes + fract(uTime) * 61.0) - 0.5) * 0.012;            // grain (zero mean: the edges still match)
  gl_FragColor = vec4(col, 1.0);
}`;
