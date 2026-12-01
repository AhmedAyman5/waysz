/**
 * World "key" of the act `hotel` — chapter 11 «سلّمنا المفتاح.. وسنفتح لفندقك أبوابًا جديدة.», the page's climax: THE
 * GOLDEN KEY. A brass room key (an ornate bow with a quatrefoil, collars, a shaft, a cut bit), a brass tag hanging from its
 * bow with the WaysZ emblem raised on it (the logo mark's own paths, extruded — never mirrored), and a silk tassel under
 * the tag. It turns slowly in a warm light, far away in the dark; with the scroll (hotel.key 0…1) it travels forward and
 * turns its bow to the visitor — handed over. The tag and the tassel swing on their own (a damped pendulum driven by the
 * key's motion). The reception bell beside the button (hotel.bell, hotel.bellAt) sends a shockwave of warm light through
 * the scene: a ring that bends the picture (the lens), the dust blown outward, the brass flaring.
 * Everything is our own geometry; every device gets all of it (quality policy).
 */
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group,
  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Points,
  Quaternion, Scene, ShaderMaterial, Shape, SphereGeometry, SpotLight, TorusGeometry, Vector3,
} from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import markSvg from '../../../assets/logo/waysz-mark.svg?raw';
import { hotel } from '../bridge';
import type { HotelKit, HotelView, HotelWorld } from './hotel-kit';
import { clamp, ease, handheld, lens, mix, seeded, smooth } from './hotel-kit';
import { glowFragment, glowVertex, skyFragment, skyVertex, sparkFragment, sparkVertex } from '../shaders/hotel.glsl';

const BOW = -1.35;                                                     // the bow's centre on the key's long axis

export function createKeyWorld(kit: HotelKit): HotelWorld {
  const { own, lin, linRoot } = kit;
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.05, 200);
  const rnd = seeded(91);
  const cNavy = lin('--color-bg');
  const cGold = lin('--color-area-hotels');
  const cWarm = linRoot('--color-accent', ['--color-area-hotels', 45]);
  const cCool = lin('--color-ink', ['--color-focus', 75]);

  // ---------- the dark room, a pool of warm light behind the key, far lights as bokeh, dust in the light ----------
  const roomMat = own(new ShaderMaterial({
    vertexShader: skyVertex, fragmentShader: skyFragment, side: BackSide, depthWrite: false, depthTest: false,
    uniforms: {
      uRoom: { value: cNavy.clone().multiplyScalar(0.16) }, uLamp: { value: cWarm }, uLampDir: { value: new Vector3(0.2, 0.5, -1).normalize() },
      uTop: { value: cNavy }, uLow: { value: cNavy }, uOpen: { value: 0 }, uTime: kit.time,
      uDusk: { value: 0 }, uNight: { value: 0 }, uHorizon: { value: cNavy }, uCity: { value: cNavy },
    },
  }));
  const room = new Mesh(own(new SphereGeometry(90, 24, 12)), roomMat);
  room.renderOrder = -10; room.frustumCulled = false;
  scene.add(room);
  const haloMat = own(new ShaderMaterial({
    vertexShader: glowVertex, fragmentShader: glowFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    defines: { KIND: 4 }, uniforms: { uColor: { value: cWarm.clone().multiplyScalar(0.5) }, uGain: { value: 0.6 }, uTime: kit.time, uSeed: { value: 0 }, uReveal: { value: 1 } },
  }));
  const halo = new Mesh(own(new PlaneGeometry(14, 14)), haloMat);
  halo.position.set(0, 0.4, -10); halo.renderOrder = -8;
  scene.add(halo);
  const far: number[] = [], farSeed: number[] = [];
  for (let i = 0; i < 70; i++) { far.push((rnd() - 0.5) * 40, (rnd() - 0.3) * 14, -18 - rnd() * 14); farSeed.push(rnd()); }
  const farGeo = own(new BufferGeometry());
  farGeo.setAttribute('position', new BufferAttribute(new Float32Array(far), 3));
  farGeo.setAttribute('aSeed', new BufferAttribute(new Float32Array(farSeed), 1));
  const farMat = own(new ShaderMaterial({
    vertexShader: sparkVertex, fragmentShader: sparkFragment, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uColor: { value: cWarm.clone().multiplyScalar(0.45) }, uGain: { value: 0.7 }, uTime: kit.time, uSize: { value: 300 }, uTwinkle: { value: 0.3 } },
  }));
  const farPts = new Points(farGeo, farMat);
  farPts.frustumCulled = false; farPts.renderOrder = -6;
  scene.add(farPts);

  // dust: drifts in the light, and is blown outward by the bell's ring (uRing = world centre, uAge = seconds since)
  const dust: number[] = [], dustSeed: number[] = [];
  for (let i = 0; i < 900; i++) { dust.push((rnd() - 0.5) * 9, (rnd() - 0.5) * 5, -4 + rnd() * 7); dustSeed.push(rnd()); }
  const dustGeo = own(new BufferGeometry());
  dustGeo.setAttribute('position', new BufferAttribute(new Float32Array(dust), 3));
  dustGeo.setAttribute('aSeed', new BufferAttribute(new Float32Array(dustSeed), 1));
  const dustMat = own(new ShaderMaterial({
    transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uTime: kit.time, uRing: { value: new Vector3(0, 0, 0) }, uAge: { value: 99 }, uSize: { value: 40 }, uColor: { value: cWarm.clone().multiplyScalar(1.2) } },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime, uAge, uSize;
      uniform vec3 uRing;
      varying float vA;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.11 + aSeed * 40.0) * 0.4;
        p.y += sin(uTime * 0.09 + aSeed * 23.0) * 0.3 + uTime * 0.02 * (aSeed - 0.5);
        vec3 d = p - uRing;
        float r = length(d);
        float front = uAge * 3.2;
        float hit = exp(-(r - front) * (r - front) * 1.6) * exp(-uAge * 1.2);
        p += normalize(d + vec3(0.0001)) * (hit * 0.6 + smoothstep(0.0, front, r) * 0.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * (0.4 + aSeed) / max(-mv.z, 0.4);
        vA = (0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * (0.6 + aSeed) + aSeed * 70.0), 2.0)) * (1.0 + hit * 5.0) * smoothstep(0.5, 2.0, -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uColor;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(uColor * a * a * vA * 0.35, 1.0);
      }`,
  }));
  const dustPts = new Points(dustGeo, dustMat);
  dustPts.frustumCulled = false; dustPts.renderOrder = 6;
  scene.add(dustPts);

  // ---------- the key ----------
  const cBrass = cGold.clone().lerp(cWarm, 0.45).multiplyScalar(0.78);   // a deeper, warmer gold than the page's champagne
  const brass = own(new MeshPhysicalMaterial({ color: cBrass, metalness: 1, roughness: 0.24, clearcoat: 0.35, clearcoatRoughness: 0.18, envMapIntensity: 1.5, emissive: cWarm, emissiveIntensity: 0 }));
  const polished = own(new MeshPhysicalMaterial({ color: cBrass.clone().multiplyScalar(1.1), metalness: 1, roughness: 0.1, clearcoat: 0.6, envMapIntensity: 1.7, emissive: cWarm, emissiveIntensity: 0 }));
  const brushed = own(new MeshPhysicalMaterial({ color: cBrass.clone().multiplyScalar(0.9), metalness: 1, roughness: 0.42, envMapIntensity: 1.3, emissive: cWarm, emissiveIntensity: 0 }));
  const key = new Group();
  scene.add(key);
  // the bow: a ring with a quatrefoil inside and a bead at its heart
  const bow = new Mesh(own(new TorusGeometry(0.42, 0.065, 28, 120)), brass);
  bow.position.x = BOW;
  key.add(bow);
  const leaf = own(new TorusGeometry(0.135, 0.028, 16, 60));
  for (const [dx, dy] of [[0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]]) {
    const m = new Mesh(leaf, brass);
    m.position.set(BOW + dx, dy, 0);
    key.add(m);
  }
  const bead = new Mesh(own(new SphereGeometry(0.06, 24, 16)), polished);
  bead.position.x = BOW;
  key.add(bead);
  // collars and the shaft (along +x)
  const along = (geo: BufferGeometry, x: number, mat = brass) => { const m = new Mesh(geo, mat); m.rotation.z = Math.PI / 2; m.position.x = x; key.add(m); return m; };
  along(own(new CylinderGeometry(0.115, 0.115, 0.08, 40)), -0.9);
  along(own(new CylinderGeometry(0.09, 0.105, 0.06, 40)), -0.82, polished);
  along(own(new CylinderGeometry(0.08, 0.08, 0.05, 40)), -0.66);
  along(own(new CylinderGeometry(0.058, 0.058, 2.0, 40)), 0.2);
  along(own(new CylinderGeometry(0.075, 0.075, 0.04, 40)), -0.1, polished);
  const tip = new Mesh(own(new SphereGeometry(0.06, 24, 16)), brass);
  tip.position.x = 1.2;
  key.add(tip);
  // the bit, cut with its wards
  const bitShape = new Shape();
  ([[0.72, -0.04], [1.16, -0.04], [1.16, -0.4], [1.06, -0.4], [1.06, -0.3], [0.98, -0.3], [0.98, -0.45], [0.88, -0.45], [0.88, -0.33], [0.8, -0.33], [0.8, -0.4], [0.72, -0.4]] as const)
    .forEach(([x, y], i) => (i ? bitShape.lineTo(x, y) : bitShape.moveTo(x, y)));
  bitShape.closePath();
  const bitGeo = own(new ExtrudeGeometry(bitShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }));
  bitGeo.translate(0, 0, -0.025);
  key.add(new Mesh(bitGeo, brass));
  // the jump ring at the bow's foot (the tag hangs from it)
  const jump = new Mesh(own(new TorusGeometry(0.07, 0.014, 12, 40)), polished);
  jump.position.set(BOW, -0.5, 0); jump.rotation.y = Math.PI / 2;
  key.add(jump);

  // ---------- the tag (a brushed-brass plate) with the WaysZ emblem raised on it, and the tassel under it ----------
  const tagPivot = new Group();                                        // follows the jump ring in the world, hangs down
  scene.add(tagPivot);
  const tagShape = new Shape();
  const tw = 0.3, th = 0.46, rr = 0.11;
  tagShape.moveTo(-tw + rr, -th); tagShape.lineTo(tw - rr, -th); tagShape.quadraticCurveTo(tw, -th, tw, -th + rr);
  tagShape.lineTo(tw, th - rr); tagShape.quadraticCurveTo(tw, th, tw - rr, th); tagShape.lineTo(-tw + rr, th);
  tagShape.quadraticCurveTo(-tw, th, -tw, th - rr); tagShape.lineTo(-tw, -th + rr); tagShape.quadraticCurveTo(-tw, -th, -tw + rr, -th);
  const hole = new Shape(); hole.absarc(0, th - 0.1, 0.045, 0, Math.PI * 2, true);
  tagShape.holes.push(hole);
  const tagGeo = own(new ExtrudeGeometry(tagShape, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 3, curveSegments: 16 }));
  tagGeo.translate(0, -th - 0.02, -0.013);
  const tag = new Mesh(tagGeo, brushed);
  tagPivot.add(tag);
  // the emblem: the logo mark's own shapes (wings + plane), raised on BOTH faces, never mirrored (the back face is turned)
  // (the mark's fills are CSS variables: plain black for the loader, which only needs the outlines; the road is a guide)
  const svg = new SVGLoader().parse(markSvg.replace(/style="[^"]*"/g, 'fill="#000"').replace(/<path class="mark-road"[^>]*\/>/, ''));
  const shapes = svg.paths.flatMap((p) => p.toShapes());
  const emblemGeo = own(new ExtrudeGeometry(shapes, { depth: 6, bevelEnabled: true, bevelThickness: 2, bevelSize: 1.5, bevelSegments: 1, curveSegments: 5 }));
  const s = 0.42 / 752;
  emblemGeo.translate(-640, -481.5, 0);
  emblemGeo.scale(s, -s, s);                                           // the SVG's y points down
  for (const face of [1, -1]) {
    const em = new Mesh(emblemGeo, polished);
    em.position.set(0, -th - 0.06, face * 0.026);
    if (face < 0) em.rotation.y = Math.PI;                             // turned, not mirrored
    tag.add(em);
  }
  // the tassel: a gold cap and cord, a skirt of navy silk with a champagne sheen
  const tasselPivot = new Group();
  tasselPivot.position.set(0, -th * 2 - 0.04, 0);
  tag.add(tasselPivot);
  const silk = own(new MeshPhysicalMaterial({ color: cNavy.clone().multiplyScalar(1.6), roughness: 0.55, metalness: 0, sheen: 1, sheenColor: cGold, sheenRoughness: 0.35 }));
  const cord = new Mesh(own(new CylinderGeometry(0.012, 0.012, 0.16, 8)), brushed);
  cord.position.y = -0.08;
  const cap = new Mesh(own(new SphereGeometry(0.07, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.6)), polished);
  cap.position.y = -0.2;
  const neck = new Mesh(own(new CylinderGeometry(0.055, 0.06, 0.06, 24)), silk);
  neck.position.y = -0.255;
  tasselPivot.add(cord, cap, neck);
  const strandGeo = own(new BoxGeometry(0.009, 1, 0.009));
  strandGeo.translate(0, -0.5, 0);
  const strands = new InstancedMesh(strandGeo, silk, 220);
  const sm = new Matrix4(), sq = new Quaternion(), sp = new Vector3(), ss = new Vector3(), ax = new Vector3();
  for (let i = 0; i < 220; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.06;
    ax.set(Math.sin(a), 0, -Math.cos(a));
    sq.setFromAxisAngle(ax, -(0.05 + r * 1.4));                         // splay outward a little
    strands.setMatrixAt(i, sm.compose(sp.set(Math.cos(a) * r, -0.28, Math.sin(a) * r), sq, ss.set(1, 0.46 + rnd() * 0.08, 1)));
  }
  strands.frustumCulled = false;
  tasselPivot.add(strands);

  // ---------- light: a warm key light from above, a cool rim behind, a light that circles slowly (highlights glide) ----------
  const keyLight = new SpotLight(cWarm, 26, 30, 0.55, 0.8, 1.6);
  keyLight.position.set(-2.5, 5, 5);
  const rim = new PointLight(cCool, 14, 20, 2);
  rim.position.set(3, 1.5, -3);
  const sweep = new PointLight(cGold, 6, 12, 2);
  const flash = new PointLight(cWarm, 0, 14, 1.4);
  const hemi = new HemisphereLight(cCool.clone().multiplyScalar(0.3), cNavy, 0.4);
  scene.add(keyLight, keyLight.target, rim, sweep, flash, hemi);

  // =====================================================================================
  const camPos = new Vector3(), goalP = new Vector3(), aim = new Vector3();
  const L = lens({ dof: 0.6, band: 0.14, warm: 0.75, streak: 0.75 });
  const pivotAt = new Vector3(), prev = new Vector3(), prev2 = new Vector3(), ringAt = new Vector3(), pj = new Vector3();
  const swing = { x: 0, z: 0, vx: 0, vz: 0, tx: 0, tz: 0, tvx: 0, tvz: 0 };
  let first = true;

  const world: HotelWorld = {
    scene, camera, rays: null, bloom: 1.05, exposure: 1.05, envIntensity: 1.2, lens: L,

    update(t, dt, view: HotelView) {
      const poster = hotel.poster === 'key';
      const travel = poster ? 1 : smooth(clamp(hotel.key));
      const side = hotel.side;
      const compact = view.aspect < 0.85;

      // the key: far and turning slowly in the light → near, its bow turned to the visitor (handed over)
      const far = new Vector3(side * 0.9, compact ? 1.9 : 1.1, -9), near = new Vector3(side * (compact ? 0.15 : 0.45), compact ? 1.3 : 1.12, compact ? 0.2 : 1.0);
      key.position.copy(far).lerp(near, travel);
      key.position.y += Math.sin(t * 0.8) * 0.04 * (1 - travel * 0.6);
      const idleYaw = 0.18 * side + Math.sin(t * 0.21) * 0.5, endYaw = side * (Math.PI / 2 - 0.62);
      key.rotation.set(
        mix(Math.sin(t * 0.33) * 1.1, 0.35, travel),                    // the slow roll round the shaft, settling
        mix(idleYaw, endYaw, travel),
        mix(Math.sin(t * 0.17) * 0.12, -0.12 * side, travel),
        'YXZ',
      );
      key.updateMatrixWorld();

      // the tag hangs from the jump ring: a damped pendulum pushed by the ring's motion; the tassel lags behind it
      pivotAt.set(BOW, -0.55, 0);
      key.localToWorld(pivotAt);
      if (first) { prev.copy(pivotAt); prev2.copy(pivotAt); }
      const ddt = Math.max(dt, 1 / 240);
      const accX = (pivotAt.x - 2 * prev.x + prev2.x) / (ddt * ddt), accZ = (pivotAt.z - 2 * prev.z + prev2.z) / (ddt * ddt);
      prev2.copy(prev); prev.copy(pivotAt);
      const k1 = 26, c1 = 2.6;
      swing.vz += (-k1 * swing.z - c1 * swing.vz + clamp(accX * 0.25, -30, 30)) * ddt;
      swing.vx += (-k1 * swing.x - c1 * swing.vx - clamp(accZ * 0.25, -30, 30)) * ddt;
      swing.z += swing.vz * ddt; swing.x += swing.vx * ddt;
      swing.tvz += (-34 * (swing.tz - swing.z * 0.6) - 2.2 * swing.tvz) * ddt;
      swing.tvx += (-34 * (swing.tx - swing.x * 0.6) - 2.2 * swing.tvx) * ddt;
      swing.tz += swing.tvz * ddt; swing.tx += swing.tvx * ddt;
      tagPivot.position.copy(pivotAt);
      tagPivot.rotation.set(swing.x + Math.sin(t * 0.7) * 0.03, mix(0.3 * side, -0.35 * side, travel) + Math.sin(t * 0.25) * 0.25, swing.z);
      tasselPivot.rotation.set(swing.tx - swing.x, 0, swing.tz - swing.z);

      // the circling light: its highlight glides along the shaft
      sweep.position.set(key.position.x + Math.cos(t * 0.45) * 2.4, key.position.y + 1.2, key.position.z + Math.sin(t * 0.45) * 2.4);
      keyLight.target.position.copy(key.position);

      // the camera: still, breathing; the pointer leans it a little
      const px = hotel.pointer.on ? hotel.pointer.x : 0, py = hotel.pointer.on ? hotel.pointer.y : 0;
      goalP.set(px * 0.35, 0.25 + py * 0.2, compact ? 9 : 6.5);
      const kc = first || poster ? 1 : ease(dt, 0.6);
      first = false;
      camPos.lerp(goalP, kc);
      const hh = handheld(t, poster ? 0 : 1);
      camera.position.set(camPos.x + hh.x * 0.03, camPos.y + hh.y * 0.02, camPos.z);
      aim.set(0, compact ? 0.7 : 0.25, 0);
      camera.lookAt(aim);
      camera.rotateZ(hh.roll * 0.003);
      camera.fov = compact ? 40 : 32;
      camera.aspect = view.aspect;
      camera.updateProjectionMatrix();
      room.position.copy(camera.position);
      farMat.uniforms.uSize.value = view.height * 2;
      dustMat.uniforms.uSize.value = view.height * 0.03;

      // the lens follows the key: it stays sharp, the room goes soft
      camera.updateMatrixWorld();
      L.focus = pj.copy(key.position).project(camera).y * 0.5 + 0.5;
      L.band = mix(0.1, 0.2, travel);

      // the bell: a shockwave of warm light from where the bell stands on the screen
      const age = poster ? 99 : t - hotel.bell;
      if (age >= 0 && age < 3) {
        L.ring.x = hotel.bellAt.x; L.ring.y = hotel.bellAt.y;
        L.ring.r = age * 1.15;
        L.ring.on = Math.exp(-age * 1.5) * smooth(clamp(age * 8));
        const glow = Math.exp(-age * 2.2);
        brass.emissiveIntensity = polished.emissiveIntensity = brushed.emissiveIntensity = glow * 0.35;
        flash.intensity = glow * 40;
        // the ring's centre in the world: the bell's screen point, pushed to the key's depth
        ringAt.set(hotel.bellAt.x * 2 - 1, hotel.bellAt.y * 2 - 1, 0.5).unproject(camera).sub(camera.position).normalize();
        ringAt.multiplyScalar(camera.position.distanceTo(key.position)).add(camera.position);
        dustMat.uniforms.uRing.value.copy(ringAt);
        flash.position.copy(ringAt);
        dustMat.uniforms.uAge.value = age;
      } else {
        L.ring.on = 0;
        brass.emissiveIntensity = polished.emissiveIntensity = brushed.emissiveIntensity = 0;
        flash.intensity = 0;
        dustMat.uniforms.uAge.value = 99;
      }
    },

    dispose() {},
  };
  return world;
}
