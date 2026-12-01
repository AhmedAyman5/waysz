/**
 * World "corridor" of the act `hotel` — chapter 6 «من أول حديث.. إلى أول ضيف» (id="how"): a long, warm hotel corridor,
 * walked by the camera with the scroll. Five of its doors are the five steps: as the camera reaches one, it turns to it,
 * the key-card lock's light goes from red to green (a short blink), the door opens a crack and warm light spills out
 * over the carpet. Other doors stay closed, their locks a faint red. The step doors stand on the wall opposite the text
 * (× hotel.side), so the words land beside the door.
 *   hotel.corridor  0…5  where the camera is: 0 the corridor's start, k + 1 standing at door k
 *   hotel.doors     0…5  how far the doors have turned: door k is red below k + .5, green above, open toward k + 1
 * The shell is ONE shader (shaders/hotel-suite.glsl.ts); doors are our own geometry lit by five warm lamps.
 */
import {
  BackSide, BoxGeometry, Color, CylinderGeometry, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PlaneGeometry, PointLight, Scene, ShaderMaterial, Vector3,
} from 'three';
import { hotel, HOTEL_STEPS } from '../bridge';
import type { HotelKit, HotelView, HotelWorld } from './hotel-kit';
import { clamp, ease, handheld, lens, mix, smooth } from './hotel-kit';
import { corridorFragment, corridorVertex } from '../shaders/hotel-suite.glsl';

const HALF = 1.6, H = 3.0, LEN = 90;
const STEP_Z = (k: number) => -5 - k * 7;                              // the five step doors
const CAM_Z = (d: number) => 3.6 - d * 7;                               // d = k + 1: standing at door k

export function createCorridorWorld(kit: HotelKit): HotelWorld {
  const { own, lin, linRoot } = kit;
  const scene = new Scene();
  const camera = new PerspectiveCamera(58, 1, 0.05, 120);
  const side = hotel.side;                                              // the step doors' wall: opposite the text

  const cNavy = lin('--color-bg');
  const cGold = lin('--color-area-hotels');
  const cWarm = linRoot('--color-accent', ['--color-area-hotels', 50]);
  const cWall = lin('--color-area-hotels', ['--color-ink', 55]).multiplyScalar(0.36);   // warm champagne silk
  const cWood = lin('--color-bg', ['--color-area-hotels', 62]).multiplyScalar(0.55);
  const cRed = linRoot('--color-error'), cGreen = linRoot('--color-success');

  // ---------- the shell ----------
  const shellMat = own(new ShaderMaterial({
    vertexShader: corridorVertex, fragmentShader: corridorFragment, side: BackSide,
    uniforms: {
      uCarpet: { value: cNavy.clone().multiplyScalar(0.55).lerp(cWarm, 0.04) }, uRunner: { value: cGold.clone().multiplyScalar(0.55) },
      uWall: { value: cWall }, uWood: { value: cWood }, uBrass: { value: cGold.clone().multiplyScalar(0.6) }, uCeil: { value: cWall.clone() },
      uLight: { value: cWarm.clone().multiplyScalar(0.9) }, uHaze: { value: cWarm.clone().multiplyScalar(0.12).lerp(cNavy, 0.5) },
      uSide: { value: side }, uTime: kit.time, uHalfW: { value: HALF }, uHeight: { value: H },
      uDoorZ: { value: Array.from({ length: HOTEL_STEPS }, (_, k) => STEP_Z(k)) }, uOpen: { value: new Array(HOTEL_STEPS).fill(0) },
      uCam: { value: new Vector3() },
    },
  }));
  const shell = new Mesh(own(new BoxGeometry(HALF * 2, H, LEN)), shellMat);
  shell.position.set(0, H / 2, -LEN / 2 + 8);
  scene.add(shell);
  // the corridor's far end: a tall window of warm light
  const endGlow = new Mesh(own(new PlaneGeometry(1.4, 2.2)), own(new MeshBasicMaterial({ color: cWarm.clone().multiplyScalar(2.2) })));
  endGlow.position.set(0, 1.4, -LEN + 8.05);
  scene.add(endGlow);

  // ---------- doors ----------
  const walnut = own(new MeshStandardMaterial({ color: cWood.clone().multiplyScalar(0.75), roughness: 0.42, metalness: 0, envMapIntensity: 0.6 }));
  const brass = own(new MeshStandardMaterial({ color: cGold.clone().multiplyScalar(0.8), roughness: 0.25, metalness: 1, envMapIntensity: 1.2 }));
  const lockBody = own(new MeshStandardMaterial({ color: cNavy.clone().multiplyScalar(0.4), roughness: 0.3, metalness: 0.6 }));
  const leafGeo = own(new BoxGeometry(0.06, 2.12, 0.92));
  const frameV = own(new BoxGeometry(0.1, 2.24, 0.07)), frameH = own(new BoxGeometry(0.1, 0.07, 1.06));
  const handleGeo = own(new CylinderGeometry(0.012, 0.012, 0.16, 8));
  const lockGeo = own(new BoxGeometry(0.03, 0.17, 0.075)), ledGeo = own(new PlaneGeometry(0.045, 0.02));
  const roomGeo = own(new BoxGeometry(2.4, 2.4, 2.2));
  type Door = { pivot: Group; led: MeshBasicMaterial; step: number; z: number; wall: number };
  const doors: Door[] = [];
  const addDoor = (z: number, wall: number, step: number) => {
    const x = wall * HALF;
    const g = new Group();
    g.position.set(x, 0, z);
    // the frame, proud of the wall
    const fv1 = new Mesh(frameV, brass), fv2 = new Mesh(frameV, brass), fh = new Mesh(frameH, brass);
    fv1.position.set(-wall * 0.03, 1.12, 0.5); fv2.position.set(-wall * 0.03, 1.12, -0.5); fh.position.set(-wall * 0.03, 2.2, 0);
    g.add(fv1, fv2, fh);
    // the leaf on its hinge (the hinge on the far side, so it opens toward the corridor's end, away from us)
    const pivot = new Group();
    pivot.position.set(-wall * 0.01, 0, -0.46);
    const leaf = new Mesh(leafGeo, walnut);
    leaf.position.set(0, 1.06, 0.46);
    const handle = new Mesh(handleGeo, brass);
    handle.rotation.z = Math.PI / 2; handle.position.set(-wall * 0.06, 1.02, 0.84);
    const lock = new Mesh(lockGeo, lockBody);
    lock.position.set(-wall * 0.045, 1.2, 0.82);
    const led = own(new MeshBasicMaterial({ color: cRed.clone() }));
    const ledMesh = new Mesh(ledGeo, led);
    ledMesh.rotation.y = -wall * Math.PI / 2; ledMesh.position.set(-wall * 0.062, 1.26, 0.82);
    pivot.add(leaf, handle, lock, ledMesh);
    g.add(pivot);
    if (step >= 0) {
      // the room behind the opening: warm light (only seen when the door opens)
      const room = new Mesh(roomGeo, own(new MeshBasicMaterial({ color: cWarm.clone().multiplyScalar(3.2), side: BackSide })));
      room.position.set(wall * 1.25, 1.2, 0);
      g.add(room);
    }
    scene.add(g);
    doors.push({ pivot, led, step, z, wall });
  };
  for (let k = 0; k < HOTEL_STEPS; k++) addDoor(STEP_Z(k), side, k);
  for (let k = 0; k < HOTEL_STEPS; k++) addDoor(STEP_Z(k) - 3.5, side, -1);           // more rooms on the same wall
  for (let k = 0; k < 11; k++) addDoor(-3.2 - k * 3.6, -side, -1);                   // and across the corridor
  for (let k = 0; k < 6; k++) addDoor(-38 - k * 3.6, side * (k % 2 ? 1 : -1), -1);   // far down, both walls

  // ---------- light for the doors: a warm lamp before each step door, the corridor's soft fill ----------
  const hemi = new HemisphereLight(cWall.clone().multiplyScalar(1.6), cNavy.clone().multiplyScalar(0.4), 0.7);
  scene.add(hemi);
  const lamps = Array.from({ length: HOTEL_STEPS }, (_, k) => {
    const l = new PointLight(cWarm, 4, 7, 2);
    l.position.set(side * 0.5, 2.7, STEP_Z(k) + 0.8);
    scene.add(l);
    return l;
  });

  // =====================================================================================
  const camPos = new Vector3(), camAim = new Vector3(), goalP = new Vector3(), goalT = new Vector3();
  const L = lens({ dof: 0.35, focus: 0.5, band: 0.18, warm: 0.75, streak: 0.5 });
  const led = new Color();
  let first = true;

  const world: HotelWorld = {
    scene, camera, rays: null, bloom: 0.95, exposure: 1.1, envIntensity: 0.25, lens: L,

    update(t, dt, view: HotelView) {
      const poster = hotel.poster === 'corridor';
      const d = poster ? 2 : clamp(hotel.corridor, 0, HOTEL_STEPS);
      const opened = poster ? 2 : clamp(hotel.doors, 0, HOTEL_STEPS);

      // the doors: red → green (a blink as the card is read) → the door opens a crack, warm light spills out
      const open: number[] = shellMat.uniforms.uOpen.value;
      doors.forEach((dr) => {
        if (dr.step < 0) { dr.led.color.copy(cRed).multiplyScalar(0.5); return; }
        const s = clamp(opened - dr.step);
        const green = s > 0.4;
        const blink = s > 0.3 && s < 0.5 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 22)) : 1;
        led.copy(green ? cGreen : cRed).multiplyScalar((green ? 9 : 6) * blink);
        dr.led.color.copy(led);
        const o = smooth(clamp((s - 0.45) / 0.55));
        dr.pivot.rotation.y = dr.wall * o * 0.55;                    // into the room: a crack, not wide open
        open[dr.step] = o;
        lamps[dr.step].intensity = 2.5 + o * 4;
      });

      // the walk: a step rhythm in the camera, a turn toward the door while it stands there
      const z = CAM_Z(d);
      const atDoor = Math.round(d), e = Math.abs(d - atDoor);
      const rest = atDoor >= 1 ? 1 - smooth(clamp(e * 3.2)) : 0;
      const walking = 1 - rest;
      const compact = view.aspect < 0.85;
      const bob = Math.sin(z * 4.6) * 0.022 * walking, sway = Math.sin(z * 2.3) * 0.018 * walking;
      goalP.set(-side * (compact ? 0.25 : 0.35) + sway, 1.62 + bob, z);
      const doorZ = atDoor >= 1 ? STEP_Z(atDoor - 1) : z - 6;
      goalT.set(mix(-side * 0.1, side * HALF, rest * 0.62), 1.45, mix(z - 8, doorZ + 0.1, rest * 0.75));
      const k = first || poster ? 1 : ease(dt, 0.35);
      first = false;
      camPos.lerp(goalP, k); camAim.lerp(goalT, k);
      const hh = handheld(t, poster ? 0 : 1);
      camera.position.set(camPos.x + hh.x * 0.03, camPos.y + hh.y * 0.02, camPos.z);
      camera.lookAt(camAim);
      camera.rotateZ(hh.roll * 0.004);
      camera.fov = compact ? 70 : 58;
      camera.aspect = view.aspect;
      camera.updateProjectionMatrix();
      shellMat.uniforms.uCam.value.copy(camera.position);
      L.focus = compact ? 0.56 : 0.5;
      L.band = 0.16 + rest * 0.08;
    },

    dispose() {},
  };
  return world;
}
