/**
 * Home's films (docs/home-creative-treatment.md): the six service films and steps 2 and 4 of "How we work", each a REAL
 * photo filmed by a slow camera (steps 1 and 3 are footage: recipe in the waysz-media skill). A depth map is painted per photo from the tables below; Chrome renders a closed 8 s move
 * (parallax, shallow focus, faint haze in the light); ffmpeg applies ONE grade to all of them and writes webm + mp4 + poster.
 *   node scripts/render-home-films.mjs <outDir> [names…]          e.g. public/media/video/home legal step-2   (≈ 30 s a film)
 *   node scripts/render-home-films.mjs <outDir> still [names…]    two frames per film, to check a crop or a depth map
 * Sources: media-inbox/18-home-photos/<Unsplash id>.jpg (2400 px, gitignored; ids and authors in docs/media-credits.md).
 */
import { launch } from './qa-browser.mjs';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
const [out, ...only] = process.argv.slice(2);
const still = only[0] === 'still';
if (still) only.shift();
mkdirSync(out, { recursive: true });
const N = 'media-inbox/18-home-photos/', A = 'src/assets/media/';
// p: portrait crop · w: wide crop = [centre x, centre y, share of the frame that fits (1 = as much as possible)]
// depth: vp = vanishing point with reach (near at the rim) · floor = near towards the bottom · dark/bright = tone as depth · shapes = polygons [near, blur, points…]
// cam: [sideways, up/down, forward] · dof: [depth in focus, strength] · grade: sat, gain, lift, hue, gamma
const FILMS = {
  legal: { src: N + 'KRNCAqkk8TE.jpg', p: [0.585, 0.5, 1], w: [0.56, 0.42, 0.86], cam: [0.020, 0.006, 0.05], sat: 0.9, gain: 1.08, lift: 0.03, gamma: 1.25,
    depth: { base: 0.15, shapes: [[0.62, 70, .47,.08,.58,.14,.64,.2,.68,.1,.75,.14,.77,.35,.79,.62,.76,.8,.66,.98,.52,.9,.52,.7,.58,.5,.55,.3,.45,.18], [0.95, 26, .4,.1,.47,.09,.47,.3,.53,.42,.53,.68,.44,.78,.36,.74,.37,.5]] } },
  travel: { src: N + 'bMIlyKZHKMY.jpg', p: [0.485, 0.5, 1], w: [0.5, 0.52, 1], cam: [0.022, 0.0, 0.05], sat: 0.95, gain: 1.0, lift: -0.02,
    depth: { base: 0.08, floor: [0.66, 1, 0.55], shapes: [[0.55, 22, .37,.33,.49,.33,.63,.45,.65,.72,.38,.72], [1, 26, 0,0,.16,0,.16,1,0,1], [0.9, 26, .3,.0,.9,0,.9,.4,.7,.3,.3,.22], [0.85, 26, .72,.25,1,.2,1,1,.78,1]] } },
  events: { src: A + 'events-sponsor-speaker-management.jpg', p: [0.505, 0.46, 0.92], w: [0.53, 0.36, 0.9], cam: [0.026, 0.004, 0.06], sat: 0.72, gain: 1.05, lift: 0.01, gamma: 1.2,
    depth: { base: 0.05, floor: [0.6, 1, 0.75], shapes: [[0.62, 24, .36,.27,.44,.16,.66,.24,.68,.38,.62,.45,.62,.92,.4,.92,.4,.46]] } },
  software: { src: N + '8pMT3J_gxJA.jpg', p: [0.5, 0.6, 0.88], w: [0.5, 0.66, 0.86], cam: [0.018, 0.008, 0.05], dof: [0.95, 0.011], sat: 0.62, gain: 1.08, lift: 0.02, gamma: 1.2,
    depth: { base: 0.3, floor: [0.3, 1, 0.2], shapes: [[0.95, 34, .27,.98,.28,.72,.34,.64,.42,.68,.45,.8,.42,.98], [0.95, 34, .55,.8,.52,.62,.55,.5,.62,.52,.78,.72,.8,.98,.62,.98]] } },
  translation: { src: A + 'translation-desk.jpg', p: [0.455, 0.42, 0.86], w: [0.52, 0.42, 0.86], cam: [0.022, 0.006, 0.05], sat: 0.85, gain: 1.04, lift: 0.0, gamma: 1.1,
    depth: { base: 0.12, floor: [0.35, 0.62, 0.35], shapes: [[0.95, 40, .27,.16,.42,.1,.52,.28,.52,.52,.42,.56,.27,.5]] } },
  hotels: { q: 26, src: N + 'NNvFZeMbm84.jpg', p: [0.42, 0.5, 1], w: [0.5, 0.72, 1], cam: [0.014, 0.0, 0.10], sat: 0.8, gain: 1.12, lift: -0.13, gamma: 0.82,
    depth: { base: 0, vp: [0.42, 0.66, 0.75], shapes: [[1, 30, .04,0,.4,0,.4,.2,.28,.45,.12,.45,.04,.2], [0.85, 30, .1,.82,.5,.8,.52,1,.1,1]] } },
};
const STEPS = {
  'step-2': { src: N + 'MhqUBTxQ3Hw.jpg', w: [0.5, 0.56, 0.86], p: [0.42, 0.5, 0.92], cam: [0.016, 0.0, 0.05], sat: 0.55, gain: 1.05, lift: -0.09, gamma: 0.85, depth: { base: 0.05, floor: [0.2, 1, 0.9] } },
  'step-4': { src: N + 'nZi5og5YslQ.jpg', w: [0.5, 0.52, 0.88], p: [0.45, 0.5, 0.95], cam: [0.020, 0.0, 0.05], sat: 0.5, gain: 1.05, lift: -0.05, gamma: 0.92, depth: { base: 0.05, shapes: [[0.9, 46, 0,.3,.22,.3,.35,.25,.55,.25,.7,0,1,0,1,.45,.65,.55,.55,.85,.25,.9,.0,1]] } },
};
const look = ({ sat = 1, gain = 1, lift = 0, hue = 0, gamma = 1 }) =>
  `hue=h=${hue}:s=${sat},eq=brightness=${lift}:contrast=${gain}:gamma=${gamma},curves=r='0/0.025 0.5/0.49 1/0.98':g='0/0.05 0.5/0.455 1/0.89':b='0/0.1 0.5/0.425 1/0.75',vignette=PI/5.5`;
const FPS = 24, SECS = 8, FRAMES = FPS * SECS;
const page0 = `<canvas id=c></canvas><script>
let gl, U = {}, W, H;
window.setup = async (src, w, h, spec) => {
  const c = document.getElementById('c'); c.width = W = w; c.height = H = h;
  gl = c.getContext('webgl2', { preserveDrawingBuffer: true });
  const img = new Image(); img.src = src; await img.decode();
  const iw = img.naturalWidth, ih = img.naturalHeight;
  // the depth map, painted from the spec
  const d = document.createElement('canvas'); d.width = 900; d.height = Math.round(900 * ih / iw); const x = d.getContext('2d'); const D = d.width, E = d.height, g = (v) => 'rgba(' + [v, v, v].map((q) => Math.round(q * 255)) + ',';
  x.fillStyle = g(spec.depth.base) + '1)'; x.fillRect(0, 0, D, E);
  if (spec.depth.vp) { const [vx, vy, r] = spec.depth.vp; const a = x.createRadialGradient(vx * D, vy * E, 0, vx * D, vy * E, r * E); a.addColorStop(0, g(0) + '1)'); a.addColorStop(0.35, g(0.3) + '1)'); a.addColorStop(1, g(1) + '1)'); x.fillStyle = a; x.fillRect(0, 0, D, E); }
  if (spec.depth.floor) { const [y0, y1, v] = spec.depth.floor; const a = x.createLinearGradient(0, y0 * E, 0, y1 * E); a.addColorStop(0, g(v) + '0)'); a.addColorStop(1, g(v) + '1)'); x.fillStyle = a; x.fillRect(0, y0 * E, D, E); }
  for (const [v, blur, ...p] of spec.depth.shapes ?? []) { x.filter = 'blur(' + blur * 0.55 + 'px)'; x.fillStyle = g(v) + '1)'; x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p[i] * D, p[i + 1] * E); x.closePath(); x.fill(); x.filter = 'none'; }
  const f = document.createElement('canvas'); f.width = D; f.height = E; const y = f.getContext('2d'); y.filter = 'blur(9px)'; y.drawImage(d, 0, 0);
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER, '#version 300 es\\nout vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=vec2(p.x,1.0-p.y);gl_Position=vec4(p*2.0-1.0,0,1);}'));
  gl.attachShader(P, sh(gl.FRAGMENT_SHADER, \`#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D I, Z; uniform vec4 crop; uniform vec3 cam; uniform float ar, t; uniform vec2 dof;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  float a = t*6.2831853;
  vec3 m = cam*vec3(sin(a), sin(a+0.9), 0.5-0.5*cos(a));
  vec2 q = (v-0.5)*0.93;                                  // headroom for the move
  vec2 p = q;
  for (int i=0;i<14;i++){ float z = texture(Z, crop.xy+(p+0.5)*crop.zw).r; p = mix(p, (q + vec2(m.x, m.y*ar)*(z-0.35)) / (1.0 + m.z*(0.35+z)), 0.6); }
  vec2 u = crop.xy+(p+0.5)*crop.zw;
  float z = texture(Z,u).r;
  float b = clamp((abs(z-dof.x)-0.22)*1.6,0.,1.)*dof.y; vec3 c = vec3(0.);   // shallow focus
  for (int i=0;i<24;i++){ float k=float(i), w=sqrt((k+.5)/24.), g=k*2.399963; c += textureLod(I,u+vec2(cos(g),sin(g))*w*b*vec2(crop.z/ar,crop.w), b*60.).rgb; } c/=24.;
  // haze in the light: slow, faint, only where there is light behind it
  vec2 r = vec2(cos(a),sin(a))*0.35;
  float hz = n(u*vec2(3.2,2.4)+r)*0.6+n(u*7.0-r*1.4)*0.4;
  float L = dot(textureLod(I,u,6.0).rgb, vec3(.3,.59,.11));
  c += c*(hz-0.5)*0.16 + vec3(1.,.93,.82)*(hz-0.45)*L*0.05*(1.0-z);
  c *= 1.0 + 0.018*sin(a*2.0+u.x*3.0);
  o = vec4(c,1);
}\`)); gl.linkProgram(P); gl.useProgram(P); gl.bindVertexArray(gl.createVertexArray()); gl.viewport(0, 0, W, H);
  [img, f].forEach((s, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); });
  const u = (n) => gl.getUniformLocation(P, n); gl.uniform1i(u('I'), 0); gl.uniform1i(u('Z'), 1);
  const [cx, cy, k] = spec.crop, ar = w / h, ia = iw / ih; let cw = ia > ar ? ar / ia : 1, ch = ia > ar ? 1 : ia / ar; cw *= k; ch *= k;
  const cl = (v, a, b) => Math.min(Math.max(v, a), b);
  gl.uniform4f(u('crop'), cl(cx - cw / 2, 0, 1 - cw), cl(cy - ch / 2, 0, 1 - ch), cw, ch); gl.uniform3f(u('cam'), ...spec.cam); gl.uniform1f(u('ar'), ar); gl.uniform2f(u('dof'), ...(spec.dof ?? [0, 0])); U.t = u('t');
};
window.shoot = async (from, n, total) => { const r = []; for (let i = from; i < from + n; i++) { gl.uniform1f(U.t, i / total); gl.drawArrays(gl.TRIANGLES, 0, 3); const b = await new Promise((k) => document.getElementById('c').toBlob(k, 'image/jpeg', 0.95)); const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let j = 0; j < a.length; j += 32768) s += String.fromCharCode(...a.subarray(j, j + 32768)); r.push(btoa(s)); } return r; };
</script>`;
const jobs = [];
const queue = (name, f, crop, w, h, outs) => { if (!only.length || only.some((o) => name === o || name.startsWith(o + '-'))) jobs.push({ name, f, crop, w, h, outs }); };
for (const [k, f] of Object.entries(FILMS)) { queue(k, f, f.p, 810, 1440, [['', 720, 1280, f.q ?? 23], ['-m', 432, 768, (f.q ?? 23) + 2]]); queue(`${k}-wide`, f, f.w, 1120, 700, [['', 1120, 700, (f.q ?? 23) + 2]]); }
for (const [k, f] of Object.entries(STEPS)) { queue(k, f, f.w, 1600, 900, [['', 1600, 900, 27]]); queue(`${k}-m`, f, f.p, 720, 960, [['', 720, 960, 27]]); }
const ff = (a, input) => new Promise((res, rej) => { let e = ''; const p = spawn('ffmpeg', ['-v', 'error', '-y', ...a]); p.stderr.on('data', (d) => (e += d)); p.on('close', (c) => (c ? rej(new Error(e)) : res())); if (input) input(p.stdin); });
const b = await launch();
const work = async () => {
  const p = await b.newPage(); await p.setContent(page0);
  for (let j; (j = jobs.shift());) {
    const t0 = Date.now();
    await p.setContent(page0);
    await p.evaluate(([s, w, h, d]) => setup(s, w, h, d), ['data:image/jpeg;base64,' + readFileSync(j.f.src).toString('base64'), j.w, j.h, { depth: j.f.depth, cam: j.f.cam, crop: j.crop, dof: j.f.dof }]);
    // standard video range and colours: full-range files come out black as WebGL textures
    const v = (w, h) => `scale=${w}:${h}:flags=lanczos,${look(j.f)},noise=alls=3:allf=t,scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709`;
    if (still) {
      const [a, c] = [await p.evaluate(() => shoot(0, 1, 4)), await p.evaluate(() => shoot(1, 1, 4))];
      for (const [i, s] of [[0, a[0]], [1, c[0]]]) await ff(['-f', 'mjpeg', '-i', '-', '-vf', v(j.w, j.h), '-frames:v', '1', `${out}/${j.name}-${i}.jpg`], (io) => io.end(Buffer.from(s, 'base64')));
      continue;
    }
    const mid = `${out}/_${j.name}.mkv`;
    await ff(['-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', '-pix_fmt', 'yuv444p', mid], async (io) => { for (let i = 0; i < FRAMES; i += 16) for (const s of await p.evaluate(([i, n, t]) => shoot(i, n, t), [i, 16, FRAMES])) if (!io.write(Buffer.from(s, 'base64'))) await new Promise((r) => io.once('drain', r)); io.end(); });
    await Promise.all(j.outs.map(async ([suf, w, h, crf]) => {
      const o = `${out}/${j.name}${suf}`;
      await Promise.all([
        ff(['-i', mid, '-vf', v(w, h), '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-movflags', '+faststart', `${o}.mp4`]),
        ff(['-i', mid, '-vf', v(w, h), '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(crf + 10), '-row-mt', '1', '-cpu-used', '3', `${o}.webm`]),
        ff(['-i', mid, '-vf', v(w, h).replace(/noise.*$/, 'format=yuv420p'), '-frames:v', '1', '-c:v', 'libwebp', '-quality', '70', `${o}-poster.webp`]),
      ]);
      const k = (e) => Math.round(statSync(o + e).size / 1024);
      console.log((j.name + suf).padEnd(18), `${w}x${h}`, 'mp4', k('.mp4'), 'webm', k('.webm'), 'poster', k('-poster.webp'), ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }));
    rmSync(mid);
  }
};
await Promise.all(Array.from({ length: still ? 4 : 3 }, work)).catch((e) => console.log('ERR', e.message.slice(0, 600)));
await b.close();
