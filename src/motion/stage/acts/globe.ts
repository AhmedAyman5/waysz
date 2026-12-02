/**
 * Sphere helpers shared by the globe acts (acts/explore.ts — the Immigration page's globe).
 * The Home globe act that lived here (§1.5's route) was replaced by the City of Ways (acts/city.ts).
 */
import { Vector3 } from 'three';

export const rad = (d: number) => (d * Math.PI) / 180;
/** lat/lon → point on the unit sphere, matching three's SphereGeometry UVs for an equirectangular map */
export const onSphere = (lat: number, lon: number, r = 1) => {
  const phi = rad(lon + 180), theta = rad(90 - lat);
  return new Vector3(-r * Math.sin(theta) * Math.cos(phi), r * Math.cos(theta), r * Math.sin(theta) * Math.sin(phi));
};
export const slerp = (a: Vector3, b: Vector3, t: number) => {
  const w = a.angleTo(b), s = Math.sin(w);
  return a.clone().multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(b, Math.sin(t * w) / s);
};
