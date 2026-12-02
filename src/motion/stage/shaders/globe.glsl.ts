/**
 * Night-Earth shaders — shared by the Immigration page's globe (acts/explore.ts). Display (sRGB) space, colours from the semantic tokens.
 * The stage has no depth buffer: the globe is convex (front faces only) and everything that floats above
 * it (arcs) fades out by itself on the far side.
 */
export const globeVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

export const haloFragment = /* glsl */ `
precision highp float;
varying vec3 vNormalW;
varying vec3 vWorld;
uniform vec3 uSky;
uniform vec3 uAmber;
uniform vec3 uSunDir;
uniform float uFade;
void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  float d = clamp(-dot(N, V) / 0.46, 0.0, 1.0);           // 0 at the outer edge → 1 at the globe's limb
  float dusk = smoothstep(-0.2, 0.9, dot(N, uSunDir));
  vec3 col = mix(uSky, uAmber, dusk * 0.5) * pow(d, 3.6) * (0.26 + dusk * 0.26);
  gl_FragColor = vec4(col * uFade, 1.0);
}`;

export const arcVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

export const arcFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying vec3 vWorld;
uniform vec3 uColor;
uniform vec3 uCenter;        // globe centre (world)
uniform float uHead;         // how far this arc is drawn, 0…1
uniform float uAge;          // distance (in arcs) from the plane to the END of this arc: older = dimmer
uniform float uAlpha;
uniform float uPulse;        // ambient arcs: a light travels along them
uniform float uTime;
uniform float uFade;
void main() {
  float s = vUv.x;
  if (s > uHead) discard;
  float facing = dot(normalize(vWorld - uCenter), normalize(cameraPosition - uCenter));
  float vis = smoothstep(-0.05, 0.2, facing);
  float trail = 0.28 + 0.72 * exp(-(uAge + (1.0 - s)) * 2.2) + exp(-(uHead - s) * 14.0) * step(uHead, 0.999);
  float run = fract(uTime * 0.11 + uPulse * 7.31);
  float pulse = step(0.001, uPulse) * pow(max(0.0, 1.0 - abs(run * 1.5 - 0.25 - s) * 7.0), 2.0);
  gl_FragColor = vec4(uColor * (trail * uAlpha + pulse * 0.9) * vis * uFade, 1.0);
}`;
