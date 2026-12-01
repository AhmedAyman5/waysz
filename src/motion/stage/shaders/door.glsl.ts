/**
 * The revolving door — a glass door between two pictures, in screen space (no geometry, no extra pass).
 * Shared by the Home §1.3 transition into Hotel Management & Operation (wipe.glsl.ts, style 5) and by the act
 * `hotel` between its chapters (hotel.glsl.ts): any two pictures A (in front of the door) and B (behind it).
 *   wings 4 = a revolving door (four panes on one axis) · wings 2 = a pivot door: one pane turning on its middle
 *   (the lighter form of the same motif, for the later chapter changes)
 *   t     0 = in front of the door (A) … 1 = through it (B); the panes turn ≈ 150° across the way
 * doorAt() finds the nearest pane on a pixel (perspective: a pane grows taller as it turns toward us) and returns
 * what the caller needs to shade it: how much it faces us (a pane that faces us shows B through it, refracted; an
 * edge-on pane mirrors A — Fresnel), where on the pane we are, the refraction offset and the brass of its frame.
 * doorShade() is the usual shading; it takes the two samples so each caller reads its own textures.
 */
export const doorChunk = /* glsl */ `
float doorSq(float x) { return x * x; }
struct DoorHit { float cover; float facing; float s; float bend; float edge; float layers; };

DoorHit doorAt(vec2 uv, float aspect, float t, float wings, float px) {
  DoorHit d = DoorHit(0.0, 1.0, 0.0, 0.0, 0.0, 0.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float R = 0.5 * aspect + 0.04;                     // the outer stiles just pass the screen edges
  float D = 2.5 * max(R, 0.7);                       // distance of the eye from the axis
  float H = 0.47;                                    // half height of a pane facing us (rails just inside the screen)
  float a = 0.785398 + (t - 0.5) * 2.6;              // the turn
  float stepA = 6.283185 / wings;
  float best = -1e3;
  for (int k = 0; k < 4; k++) {
    if (float(k) >= wings) break;
    float phi = a + float(k) * stepA;
    float c = cos(phi), sn = sin(phi);
    float den = R * (c * D + p.x * sn);
    if (abs(den) < 1e-5) continue;
    float s = p.x * D / den;                         // where on this pane the pixel's ray meets it (0 axis … 1 edge)
    if (s < 0.0 || s > 1.0) continue;
    float h = H * D / (D - s * R * sn);              // the pane's half height there (perspective)
    if (abs(p.y) > h + px * 2.0) continue;
    d.layers += 1.0;
    float xe = R * c * D / (D - R * sn);             // its outer stile on screen
    float he = H * D / (D - R * sn);
    float stile = smoothstep(px * 3.5, 0.0, abs(p.x - xe)) * step(abs(p.y), he);
    float rail = smoothstep(px * 3.0, 0.0, abs(abs(p.y) - h));
    d.edge = max(d.edge, max(stile, rail * 0.8));
    float z = s * R * sn;                            // toward the eye
    if (z > best) {
      best = z;
      d.cover = 1.0;
      d.facing = abs(c);
      d.s = s;
      d.bend = sn * sign(c) * (0.025 + 0.05 * s);    // thick glass shifts what is behind it, more toward its edge
    }
  }
  d.edge = max(d.edge, smoothstep(px * 4.0, 0.0, abs(p.x)) * step(abs(p.y), H * 1.03));   // the brass axis
  return d;
}

// a: what is in front of the door (mirrored by the panes) · b, bR, bB: behind it, refracted (red / blue shifted)
vec3 doorShade(DoorHit d, float t, vec3 a, vec3 aBare, vec3 b, float bR, float bB, vec3 brass, vec3 tint, float time) {
  vec3 behind = vec3(bR, b.g, bB) * (1.0 - 0.08 * d.layers) + tint * 0.05 * d.layers;
  // early in the turn the glass mostly mirrors what is in front of it; it clears as we come through (plus Fresnel)
  float fres = 0.05 + 0.95 * pow(1.0 - d.facing, 4.0);
  vec3 glass = mix(behind, a * 0.82, max(fres, 1.0 - smoothstep(0.1, 0.6, t)));
  // a soft streak of light glides along each pane as it turns, and a broad warm reflection of the room's light
  float streak = exp(-doorSq((d.s - 0.35 - 0.4 * sin(t * 3.14159 + 0.6)) * 7.0)) * (1.0 - d.facing * 0.6);
  glass += brass * (streak * 0.2 + doorSq(1.0 - d.facing) * 0.06);
  // the glass is thick: its polished edge catches the light just inside the frame, and the pane's own edge glows green-gold
  float bevel = exp(-doorSq((d.s - 0.94) * 55.0)) + exp(-doorSq((d.s - 0.06) * 55.0)) * 0.5;
  glass += mix(brass, aBare, 0.35) * bevel * (0.35 + 0.65 * (1.0 - d.facing));
  // between the panes: the frame's shadow over A — and, while the door is half way, a whisper of the light behind it
  float leak = smoothstep(0.18, 0.45, t) * (1.0 - smoothstep(0.55, 0.85, t));
  float motes = step(0.996, hash(floor(gl_FragCoord.xy / 3.0) + floor(time * 6.0))) * leak;
  vec3 gap = mix(aBare * 0.55, b * 0.75 + brass * 0.05, leak * 0.65) + brass * motes * 0.5;
  vec3 col = mix(gap, glass, d.cover);
  col = mix(aBare, col, smoothstep(0.0, 0.16, t));
  col = mix(col, b, smoothstep(0.84, 1.0, t));
  float frame = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.72, 0.9, t));   // the brass is gone before the door is
  vec3 metal = brass * (0.85 + 0.35 * sin(time * 0.6 + d.s * 4.0) + 0.25 * pow(1.0 - d.facing, 3.0));
  col = mix(col, metal, d.edge * frame);
  return col;
}
`;
