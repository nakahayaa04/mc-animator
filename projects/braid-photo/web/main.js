// THE BRAID IS THAT PHOTO — renderer. Engine 3 rig/face + new: braid chain, blocky Earth, Minecraft-font speech bubble,
// depth of field (gather, near-field dilation) + whip/zoom blur post pass. Every frame is a pure function of t.
import * as THREE from './vendor/three.module.js';
import { makePlayer, bendRig } from './rig.js';
import { makeFaceRig, LAYOUTS, blinkTrack } from './face.js';
import { loadImg } from './world.js';
import * as S from './story.js';
import { LIPS, ACC } from './lips.js';

const { FPS, END, TOTAL_FRAMES, DROP } = S;
const q = new URLSearchParams(location.search), W = +q.get('w') || S.RES.W, H = +q.get('h') || S.RES.H, PI = Math.PI;
const PX = H / 2560;                                   // post-effect sizes are authored for 2560 px high
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, s) => a + (b - a) * s;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), sst = x => x * x * (3 - 2 * x);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.autoClear = false;
const camera = new THREE.PerspectiveCamera(40, W / H, 0.03, 4500);
const scenes = { press: new THREE.Scene(), space: new THREE.Scene() };
scenes.press.background = new THREE.Color(0x120c08); scenes.space.background = new THREE.Color(0x000000);

// ---------- helpers ----------
const nearest = t => { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
const TEX = {}; const tex = async n => TEX[n] || (TEX[n] = nearest(new THREE.Texture(await loadImg(`tex/${n}.png`))), TEX[n].needsUpdate = true, TEX[n]);
const lam = o => new THREE.MeshLambertMaterial(o);
const sh = m => { m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return m; };
const box = (parent, w, h, d, mat, x, y, z) => { const m = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x, y, z); parent.add(m); return m; };
// instanced cubes: list of [x,y,z,sx,sy,sz,color?]
function cubes(parent, list, mat, colors = false) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((b, i) => { o.position.set(b[0], b[1], b[2]); o.scale.set(b[3], b[4], b[5]); o.rotation.set(b[7] || 0, b[8] || 0, b[9] || 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (colors) m.setColorAt(i, c.set(b[6])); });
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- lights ----------
const L = {};
{ const s = scenes.press;
  L.pHemi = new THREE.HemisphereLight(0xfff0e0, 0x3a2a1c, 0.75); s.add(L.pHemi);
  L.pKey = new THREE.DirectionalLight(0xffe6c8, 2.6); L.pKey.position.set(1.8, 4.2, 4.5); L.pKey.castShadow = true;
  L.pKey.shadow.mapSize.set(2048, 2048); L.pKey.shadow.bias = -0.0004; L.pKey.shadow.normalBias = 0.02;
  Object.assign(L.pKey.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 }); s.add(L.pKey, L.pKey.target);
  L.pRim = new THREE.DirectionalLight(0xb8ccff, 1.3); L.pRim.position.set(-2.5, 3.5, -3); s.add(L.pRim);
  L.pFill = new THREE.PointLight(0xffd8b0, 1.2, 6, 1.5); L.pFill.position.set(-1.6, 1.8, 2.4); s.add(L.pFill); }
{ const s = scenes.space;
  L.amb = new THREE.HemisphereLight(0x5f7fb0, 0x101828, 0.25); s.add(L.amb);
  L.key = new THREE.DirectionalLight(0xcfe2ff, 2.2); L.key.castShadow = true; L.key.shadow.mapSize.set(2048, 2048); L.key.shadow.bias = -0.0005; L.key.shadow.normalBias = 0.02;
  Object.assign(L.key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 40 }); s.add(L.key, L.key.target);
  L.rim = new THREE.DirectionalLight(0xffc89a, 0); s.add(L.rim, L.rim.target); }

// ---------- face layout for the attached skin (astronout_main.png) ----------
// eyes 2x2 at rows 5-6 (iris inner column), brows dark at row 4, no mouth on the skin, very pale skin #fff5f5
LAYOUTS.astro = { player: 1, headH: 8, sclera: 0xe9e4e8, iris: 0x1a1220, lid: 0xfff1ef, lash: 0x3a2713, brow: 0x3a2713, mouth: 0x6e2c34,
  eyes: [{ x: 1, row: 5, w: 2, h: 2 }, { x: 5, row: 5, w: 2, h: 2 }], brows: [{ x: 1, row: 4, w: 2 }, { x: 5, row: 4, w: 2 }], browH: 0.7, browZ: 28,
  mouthAt: { x: 4, row: 7.05, w: 2, base: 0 }, mouthH: 0.9, erase: [[9, 12, 2, 1, '#fff5f5'], [13, 12, 2, 1, '#fff5f5']] };

// ---------- hero ----------
const hero = {};
async function buildHero() {
  const img = await loadImg('tex/skins/astro.png'), c = canvasOf(64, 64), g = c.getContext('2d'); g.drawImage(img, 0, 0);
  for (const [x, y, w, h, col] of LAYOUTS.astro.erase) { g.fillStyle = col; g.fillRect(x, y, w, h); }   // runtime only: the skin file is untouched
  const t = nearest(new THREE.CanvasTexture(c));
  const R = makePlayer(t, true); R.face = makeFaceRig(R, 'astro');
  hero.R = R; hero.G = new THREE.Group(); hero.G.add(R.root); R.root.position.y = -1.0;   // pivot at the body centre (floating)
  // eye sparkles
  hero.spark = R.face.eyes.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.renderOrder = 6; R.parts.head.children.at(-1).add(m); return m; });
  // braid: 9 tapered segments, woven 4x4 texture, blue tie + tuft
  const bc = canvasOf(4, 4), bg = bc.getContext('2d'), pal = { a: '#8a5c2a', b: '#6e4620', c: '#563718', d: '#9a6a32' };
  ['abca', 'bcad', 'cadb', 'adbc'].forEach((r, y) => [...r].forEach((k, x) => { bg.fillStyle = pal[k]; bg.fillRect(x, y, 1, 1); }));
  const bm = lam({ map: nearest(new THREE.CanvasTexture(bc)) }), tie = lam({ color: 0x6d7ca6 }), tuft = lam({ color: 0x7a5024 });
  hero.braid = new THREE.Group(); R.parts.head.add(hero.braid); hero.segs = [];
  let parent = hero.braid; const N = 9, SL = 1.55 / 16;
  for (let k = 0; k < N; k++) {
    const s = new THREE.Group(); s.position.y = k ? -SL : 0; parent.add(s); parent = s; hero.segs.push(s);
    const w = (2.7 - 0.13 * k) / 16; const m = box(s, w, SL * 1.08, w, bm, 0, -SL / 2, 0); m.rotation.y = k % 2 ? 0.25 : -0.25;
  }
  box(parent, 1.7 / 16, 0.9 / 16, 1.7 / 16, tie, 0, -SL - 0.4 / 16, 0);
  for (const [dx, dz, r] of [[-0.6, 0, 0.35], [0.6, 0.3, -0.35], [0, -0.6, 0.1]]) { const m = box(parent, 1.1 / 16, 2.4 / 16, 1.1 / 16, tuft, dx / 16, -SL - 2.0 / 16, dz / 16); m.rotation.z = r; }
  hero.blink = blinkTrack(5, END, [2.62, 10.72, 12.6, 16.2, 18.5, 22.2]);
}
const jointK = b => Math.max(1, (4 * Math.tan(Math.min(Math.abs(b), 1.75) / 2) + 1.5) / 3);

// keyed track: every field eases (smootherstep) between the keys that define it
function track(keys, def) {
  const F = {}; for (const k of Object.keys(def)) F[k] = keys.filter(o => o[k] !== undefined).map(o => [o.t, o[k]]);
  return t => { const o = {}; for (const k in def) { const a = F[k]; if (!a.length) { o[k] = def[k]; continue; }
    if (t <= a[0][0]) { o[k] = a[0][1]; continue; } if (t >= a[a.length - 1][0]) { o[k] = a[a.length - 1][1]; continue; }
    let i = 0; while (a[i + 1][0] < t) i++; const u = (t - a[i][0]) / (a[i + 1][0] - a[i][0]), e = u * u * u * (u * (u * 6 - 15) + 10);
    o[k] = lerp(a[i][1], a[i + 1][1], e); } return o; };
}
const talk = track(S.TALK, S.DEF);
// syllable accents -> damped nod (pure function of t)
const bob = (t, lag = 0) => { let v = 0; t -= lag; for (const [ti, s] of ACC) { const u = t - ti; if (u < 0) break; if (u < 0.6) v += s * Math.exp(-u * 7) * Math.sin(u * 15); } return v; };
const bobSide = t => { let v = 0; ACC.forEach(([ti, s], i) => { const u = t - ti; if (u >= 0 && u < 0.6) v += (i % 2 ? 1 : -1) * s * Math.exp(-u * 6) * Math.sin(u * 12); }); return v; };
const lipAt = t => { const f = t * FPS, i = Math.floor(f); if (i < 0 || i >= LIPS.length - 1) return 0; return lerp(LIPS[i], LIPS[i + 1], f - i); };
// gaze saccades: hold a small offset, jump every 0.7-1.6 s
const SACC = (() => { const r = rng(11), a = []; for (let t = 0.3; t < END; t += 0.7 + r() * 0.9) a.push([t, (r() - 0.5) * 0.35]); return a; })();
const sacc = t => { let v = 0; for (const [ti, g] of SACC) { if (ti > t) break; v = g; } return v; };

// space performance per set (fluid: every limb on its own slow sine, nothing holds still)
const S4F = track([{ t: 18.41, wide: 0.85, brow: 0.65, iris: 1, mo: 0.45, smile: 0, tilt: 0.2 }, { t: 19.3, wide: 0.75, mo: 0.3, smile: 0.25, brow: 0.6 },
  { t: 20.1, wide: 0.5, mo: 0.2, smile: 0.65, brow: 0.45, tilt: 0.25 }, { t: 21.63, wide: 0.45, mo: 0.1, smile: 0.7, brow: 0.4 }], { wide: 0, brow: 0, iris: 0.9, mo: 0, smile: 0, tilt: 0 });
function spacePose(t, set) {
  const o = { ...S.DEF }, s1 = a => Math.sin(t * a), f = (a, p) => Math.sin(t * a + p);
  if (set === 'window') {
    const u = seg(t, DROP, 16.13);
    Object.assign(o, { x: S.X2[0] + 0.0, y: 1.0 + 0.04 * f(0.8, 0), z: 0.0 + 0.03 * f(0.6, 1), yaw: PI / 2 + 0.05 * f(0.4, 0), pitch: 0.06 + 0.03 * f(0.5, 2), roll: 0.04 * f(0.45, 1),
      hx: -0.12 + 0.04 * f(0.7, 1), hy: 0.12 + 0.06 * sst(u) + 0.04 * f(0.5, 2), hz: 0.05 * f(0.6, 0),
      rax: 0.35 + 0.15 * f(0.7, 0), raz: 0.3 + 0.1 * f(0.5, 1), ray: 0.2, rel: 0.6 + 0.2 * f(0.8, 2), lax: 0.5 + 0.15 * f(0.6, 2), laz: 0.25 + 0.1 * f(0.55, 0), lay: 0.2, lel: 0.7 + 0.2 * f(0.7, 1),
      rlx: 0.3 + 0.12 * f(0.5, 1), rkn: 0.5 + 0.15 * f(0.6, 0), llx: 0.15 + 0.1 * f(0.45, 2), lkn: 0.35 + 0.12 * f(0.5, 1), rlz: 0.08, llz: 0.1,
      wide: 0.3, iris: 0.95, smile: 0.35 + 0.15 * sst(u), gaze: 0.45, brow: 0.3, mo: 0.08 });
    o.y += S.X2[1]; o.z += S.X2[2];
  } else if (set === 'cupola' && t < 18.41) {          // S3: reclined silhouette, arms rising like a dancer
    const u = sst(seg(t, 16.13, 18.41));
    Object.assign(o, { x: 0.15 + 0.1 * u, y: 2.3 + 0.06 * f(0.7, 0), z: -0.75, yaw: PI / 2 + 0.15, pitch: -0.4 - 0.12 * u + 0.04 * f(0.5, 1), roll: 0.12 + 0.05 * f(0.4, 2),
      hx: -0.35 - 0.1 * u, hy: 0.1 * f(0.5, 0), hz: 0.04 * f(0.6, 1),
      rax: 1.6 + 0.55 * u + 0.08 * f(0.9, 0), raz: 0.15 + 0.1 * f(0.6, 1), ray: 0, rel: 0.55 - 0.3 * u + 0.1 * f(0.8, 2),
      lax: 1.05 + 0.5 * u + 0.08 * f(0.7, 1), laz: 0.2 + 0.08 * f(0.5, 2), lay: 0, lel: 0.9 - 0.3 * u + 0.1 * f(0.9, 0),
      rlx: 0.7 + 0.1 * f(0.5, 0), rkn: 1.1 + 0.15 * f(0.6, 1), llx: 0.35 + 0.1 * f(0.45, 2), lkn: 0.6 + 0.15 * f(0.55, 0), rlz: 0.1, llz: 0.15, smile: 0.5, wide: 0.3 });
  } else if (set === 'cupola') {                       // S4: close-up facing the window (-z), joy and awe
    const F = S4F(t);
    Object.assign(o, F, { x: 0.01 * f(0.6, 0), y: 1.58 + 0.02 * f(0.7, 1), z: 1.2, yaw: PI + 0.04 * f(0.35, 2), pitch: 0.02 * f(0.5, 0), roll: 0.03 * f(0.4, 1),
      hx: -0.1 + 0.03 * f(0.6, 2), hy: 0.08 * f(0.33, 0) + 0.04 * f(0.71, 1), hz: 0.05 * f(0.4, 2) + 0.06 * sst(seg(t, 19.6, 20.6)),
      rax: 0.3, raz: 0.3, rel: 0.6, lax: 0.35, laz: 0.3, lel: 0.6, gaze: 0.25 * f(0.5, 1) + sacc(t) * 0.6, spark: 1 });
  } else {                                             // S5 orbit: spread, slow tumble
    const u = seg(t, 21.63, END);
    Object.assign(o, { x: S.X5[0], y: S.X5[1] + 0.15 * f(0.4, 0), z: S.X5[2], yaw: 0.9 + 0.35 * u, pitch: 0.35 + 0.08 * f(0.3, 1), roll: -0.25 + 0.1 * f(0.25, 2),
      hx: -0.2, hy: 0.25, rax: 0.5 + 0.2 * f(0.5, 0), raz: 0.95 + 0.1 * f(0.4, 1), rel: 0.5, lax: 0.3 + 0.2 * f(0.45, 2), laz: 0.9 + 0.1 * f(0.5, 0), lel: 0.6,
      rlx: 0.35 + 0.1 * f(0.4, 1), rkn: 0.7, llx: -0.1 + 0.1 * f(0.35, 0), lkn: 0.4, rlz: 0.25, llz: 0.3 });
  }
  return o;
}

function poseAt(t) {
  const sh_ = S.shotAt(t);
  if (sh_.scene === 'press') {
    const o = talk(t), b = bob(t), b2 = bob(t, 0.05), bs = bobSide(t), lip = lipAt(t), idle = (a, p) => Math.sin(t * a + p);
    o.y = 1.0; o.yaw = 0.0;
    o.lean += 0.012 * idle(1.7, 0) + 0.015 * b;
    o.hx += 0.075 * b + 0.02 * idle(0.9, 1); o.hy += 0.05 * idle(0.55, 0) + 0.02 * idle(1.3, 2); o.hz += 0.035 * bs + 0.025 * idle(0.7, 1);
    o.side += 0.015 * idle(0.45, 2); o.x = 0.02 * idle(0.4, 1);
    for (const s of ['r', 'l']) { o[s + 'el'] = Math.min(1.7, o[s + 'el'] + 0.09 * b2 + 0.03 * idle(1.2, s === 'r' ? 0 : 2)); o[s + 'ax'] += 0.025 * b2 + 0.02 * idle(0.8, s === 'r' ? 1 : 3); o[s + 'az'] += 0.02 * idle(1.0, s === 'r' ? 2 : 0); }
    o.mouth = clamp(lip * 0.95 + o.mo, 0, 1); o.gaze += sacc(t); o.spark = t > 11.3 ? 1 : 0;
    o.gravity = 1; return o;
  }
  const o = spacePose(t, sh_.set); o.mouth = o.mo; o.gravity = 0; return o;
}

const DOWN = V3(0, -1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qi = new THREE.Quaternion();
function applyHero(t) {
  const p = poseAt(t), R = hero.R, P = R.parts;
  for (const k in P) { P[k].rotation.set(0, 0, 0); P[k].position.copy(R.rest[k]); }
  hero.G.position.set(p.x, p.y, p.z); hero.G.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ');
  P.upper.rotation.set(p.lean, p.twist, p.side);
  P.head.rotation.set(p.hx, p.hy, p.hz, 'YXZ');
  P.rArm.rotation.set(-p.rax, p.ray, -p.raz, 'XYZ'); P.lArm.rotation.set(-p.lax, -p.lay, p.laz, 'XYZ');
  for (const [s, e] of [['r', p.rel], ['l', p.lel]]) { const b = clamp(e, 0, 1.7); P[s + 'Elb'].rotation.x = -b; P[s + 'ElbJ'].rotation.x = -b / 2; P[s + 'ElbJ'].scale.y = jointK(b); }
  P.rLeg.rotation.set(-p.rlx, 0, -p.rlz); P.lLeg.rotation.set(-p.llx, 0, p.llz);
  for (const [s, k] of [['r', p.rkn], ['l', p.lkn]]) { P[s + 'Knee'].rotation.x = k; P[s + 'KneeJ'].rotation.x = k / 2; P[s + 'KneeJ'].scale.y = jointK(k); }
  bendRig(R);
  R.face.update({ blink: hero.blink(t), lid: p.lid, wide: p.wide, gaze: p.gaze, iris: p.iris, brow: p.brow, tilt: p.tilt, mouth: p.mouth, smile: p.smile });
  R.face.eyes.forEach((e, i) => { const m = hero.spark[i], ir = e.iris; m.visible = !!p.spark && ir.visible && hero.blink(t) < 0.3;
    m.scale.set(0.42 / 16, 0.42 / 16, 1); m.position.set(ir.position.x - ir.scale.x * 0.22, ir.position.y + ir.scale.y * 0.22, ir.position.z + 0.01 / 16); });
  // braid
  const B = hero.braid, N = hero.segs.length, dirs = [];
  if (p.gravity) {   // hangs over her right shoulder; directions in the upper-body frame, lagging the head (follow-through)
    B.position.set(-0.17, 0.08, 0.05);
    const h0 = talk(t), hl = k => talk(t - 0.05 * (k + 1));
    for (let k = 0; k < N; k++) { const L1 = hl(k), dz = (h0.hz - L1.hz) * 1.6 + 0.3 * bobSide(t - 0.04 * k) * 0.08, dx = (h0.hx - L1.hx) * 0.8;
      dirs.push(V3(dz, -1, k < 2 ? 0.95 : 0.12 + dx).normalize()); }
    // upper-body frame -> head frame: undo the head rotation
    qi.copy(P.head.quaternion).invert();
    for (const d of dirs) d.applyQuaternion(qi);
  } else {           // zero-g: rises from the back of the head, slow travelling wave
    const win = S.shotAt(t).set === 'window'; B.position.set(-0.04, win ? 0.48 : 0.36, win ? 0.05 : -0.24);
    for (let k = 0; k < N; k++) { const u = k / (N - 1), ph = t * 0.85 - k * 0.55;
      dirs.push(win ? V3(0.12 * Math.sin(ph), 0.7 - 1.5 * u + 0.12 * Math.sin(ph * 0.8 + 1), 0.75 - 0.2 * u + 0.12 * Math.sin(ph * 0.7)).normalize() : V3(-0.1 - 0.1 * u + 0.3 * Math.sin(ph) + 0.08 * Math.sin(t * 0.5 + k), 0.75 + 0.3 * u + 0.15 * Math.sin(ph * 0.8 + 1), (S.shotAt(t).set === 'window' ? 1 : -1) * (0.4 - 0.25 * u) + 0.2 * Math.sin(ph * 0.7 + 2)).normalize()); }
  }
  B.quaternion.identity(); let prev = qi.identity().clone();
  for (let k = 0; k < N; k++) { qa.setFromUnitVectors(DOWN, dirs[k]); qb.copy(prev).invert().multiply(qa); hero.segs[k].quaternion.copy(qb); prev = qa.clone(); }
  return p;
}

// ---------- press room ----------
async function buildPress() {
  const s = scenes.press, g = new THREE.Group(); s.add(g);
  const wool = await tex('brown_wool'), planks = await tex('spruce_planks'), dark = await tex('dark_oak_planks');
  const rep = (t, x, y) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
  // floor + stage
  box(g, 16, 0.2, 10, lam({ map: rep(planks, 16, 10) }), 0, -0.1, 0);
  // curtain: 0.5-wide folds at two depths, two tones
  const cA = lam({ map: rep(wool, 0.5, 7) }), cB = lam({ map: rep(wool, 0.5, 7), color: 0xb09080 });
  for (let i = 0; i < 36; i++) { const x = -9 + i * 0.5 + 0.25; box(g, 0.5, 7, 0.3, i % 2 ? cB : cA, x, 3.5, -2.7 + (i % 2 ? 0.16 : 0) + 0.05 * Math.sin(i * 1.7)); }
  // table + microphone cluster pointing at her mouth
  box(g, 1.6, 0.1, 0.7, lam({ map: rep(dark, 1.6, 0.7) }), 0, 0.8, 0.95);
  box(g, 1.6, 0.8, 0.05, lam({ map: rep(dark, 1.6, 0.8) }), 0, 0.4, 1.28);
  const blk = lam({ color: 0x1b1b1e }), foam = [lam({ color: 0x2a2a2e }), lam({ color: 0x3c3c42 }), lam({ color: 0x151517 })];
  const flags = [0xc8302c, 0x2f55b8, 0xe8e8e8, 0xe0a020, 0x2a8a4a, 0x1c1c1c].map(c => lam({ color: c }));
  const mouth = V3(0, 1.52, 0.12), r = rng(4);
  const MICS = [[-0.55, 0.85, 1.0], [-0.32, 0.72, 1.1], [-0.12, 0.88, 1.06], [0.08, 0.75, 1.12], [0.28, 0.86, 1.04], [0.5, 0.74, 1.08], [0.68, 0.9, 0.98]];
  MICS.forEach(([x, z, hy], i) => {
    const head = V3(x * 0.6, hy, 0.5 + 0.08 * r()), base = V3(x, 0.85, z), dir = mouth.clone().sub(head).normalize();
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.028, 1, 0.028), blk); sh(st); const len = head.distanceTo(base);
    st.scale.y = len; st.position.copy(base).lerp(head, 0.5); st.quaternion.setFromUnitVectors(V3(0, 1, 0), head.clone().sub(base).normalize()); g.add(st);
    const mh = new THREE.Group(); mh.position.copy(head); mh.quaternion.setFromUnitVectors(V3(0, 0, 1), dir); g.add(mh);
    box(mh, 0.075, 0.075, 0.17, foam[i % 3], 0, 0, 0.0); box(mh, 0.05, 0.05, 0.1, blk, 0, 0, -0.12);
    if (i % 3 !== 1) box(mh, 0.1, 0.1, 0.05, flags[i % flags.length], 0, 0, -0.08);
  });
  // potted azalea (left, like the plush in the reference) + side flats
  const leaves = lam({ map: await tex('azalea_leaves'), alphaTest: 0.5, side: THREE.DoubleSide });
  box(g, 0.45, 0.45, 0.45, lam({ map: await tex('flower_pot') }), -1.55, 0.95 + 0.225, 0.75);
  for (const [x, y, z] of [[-1.55, 1.6, 0.75], [-1.78, 1.45, 0.7], [-1.35, 1.5, 0.85], [-1.6, 1.85, 0.72]]) box(g, 0.42, 0.42, 0.42, leaves, x, y, z);
  // back-left wing flat + a warm practical lamp glow on the curtain
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshBasicMaterial({ color: 0x5a3a1c, transparent: true, opacity: 0.35, depthWrite: false }));
  glow.position.set(0.3, 2.3, -2.5); g.add(glow);
}

// ---------- Earth (blocky pixel texture, own lighting) ----------
function earthCanvases() {
  const Wt = 512, Ht = 256, h3 = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
  const vn = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = x - X, fy = y - Y, fz = z - Z, s = v => v * v * (3 - 2 * v);
    const a = (i, j, k) => h3(X + i, Y + j, Z + k), ux = s(fx), uy = s(fy), uz = s(fz);
    return lerp(lerp(lerp(a(0, 0, 0), a(1, 0, 0), ux), lerp(a(0, 1, 0), a(1, 1, 0), ux), uy), lerp(lerp(a(0, 0, 1), a(1, 0, 1), ux), lerp(a(0, 1, 1), a(1, 1, 1), ux), uy), uz); };
  const fbm = (x, y, z, o = 5) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { v += a * vn(x * f, y * f, z * f); a *= 0.5; f *= 2; } return v; };
  const ce = canvasOf(Wt, Ht), cc = canvasOf(Wt, Ht), ge = ce.getContext('2d'), gc = cc.getContext('2d'), ie = ge.createImageData(Wt, Ht), ic = gc.createImageData(Wt, Ht);
  const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  for (let j = 0; j < Ht; j++) for (let i = 0; i < Wt; i++) {
    const lon = i / Wt * 2 * PI, lat = (0.5 - (j + 0.5) / Ht) * PI, x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
    const e = fbm(x * 1.6 + 5, y * 1.6, z * 1.6), dry = fbm(x * 3 + 9, y * 3, z * 3, 3), al = Math.abs(lat) / (PI / 2);
    let c;
    if (al > 0.86 + 0.05 * dry) c = 0xeef3f8;
    else if (e < 0.5) c = e < 0.4 ? 0x16407e : e < 0.46 ? 0x1f5aa8 : 0x2e78c6;
    else if (e < 0.515) c = 0xd9c890;
    else if (al < 0.38 && dry > 0.55) c = e > 0.6 ? 0xb8864e : 0xd2a868;
    else c = e > 0.62 ? 0x7a7060 : e > 0.57 ? 0x356e2c : 0x4f8a3a;
    const [r, g, b] = hex(c), k = (j * Wt + i) * 4; ie.data[k] = r; ie.data[k + 1] = g; ie.data[k + 2] = b; ie.data[k + 3] = 255;
    const cl = fbm(x * 3.2 + 2 + 0.6 * fbm(x * 2, y * 2, z * 2, 2), y * 4.5, z * 3.2 + 7, 4);
    ic.data[k] = ic.data[k + 1] = ic.data[k + 2] = 255; ic.data[k + 3] = cl > 0.6 ? 240 : cl > 0.56 ? 140 : 0;
  }
  ge.putImageData(ie, 0, 0); gc.putImageData(ic, 0, 0); return [ce, cc];
}
const EARTH = {};
function buildEarth() {
  const [ce, cc] = earthCanvases(), map = nearest(new THREE.CanvasTexture(ce)), clouds = nearest(new THREE.CanvasTexture(cc));
  map.wrapS = clouds.wrapS = THREE.RepeatWrapping;
  const U = { map: { value: map }, clouds: { value: clouds }, lightDir: { value: V3(0, 0, 1) }, cloudRot: { value: 0 }, center: { value: V3() }, R: { value: 1 }, thick: { value: 1.045 } };
  const vs = `varying vec2 vUv; varying vec3 vWN, vWP; void main(){ vUv = uv; vWN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: `uniform sampler2D map, clouds; uniform vec3 lightDir; uniform float cloudRot; varying vec2 vUv; varying vec3 vWN, vWP;
    void main(){ vec3 n = normalize(vWN), V = normalize(cameraPosition - vWP); vec3 c = texture2D(map, vUv).rgb;
      float cl = texture2D(clouds, vUv + vec2(cloudRot, 0.)).a; c = mix(c, vec3(0.92), cl * 0.8);
      float d = dot(n, lightDir), lit = smoothstep(-0.12, 0.5, d);
      vec3 col = c * (0.015 + 1.25 * lit); float fr = pow(1. - max(dot(n, V), 0.), 4.5); col += vec3(0.25, 0.55, 1.2) * fr * (0.15 + 1.1 * lit);
      gl_FragColor = vec4(col, 1.); }` });
  const atm = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `uniform vec3 lightDir, center; uniform float R, thick; varying vec3 vWP;
    void main(){ vec3 d = normalize(vWP - cameraPosition), oc = center - cameraPosition; float tc = dot(oc, d); vec3 P = cameraPosition + d * tc; float dp = length(P - center);
      float Rs = R * thick, f = clamp((Rs - dp) / (Rs - R), 0., 1.); if (tc < 0.) f = 0.;
      float lit = smoothstep(-0.35, 0.45, dot(normalize(P - center), lightDir));
      gl_FragColor = vec4(vec3(0.3, 0.6, 1.25) * pow(f, 1.6) * (0.08 + 1.3 * lit), 1.); }` });
  const geo = new THREE.SphereGeometry(1, 192, 96);
  EARTH.g = new THREE.Group(); EARTH.mesh = new THREE.Mesh(geo, m); EARTH.atm = new THREE.Mesh(geo, atm); EARTH.atm.scale.setScalar(1.045);
  EARTH.g.add(EARTH.mesh, EARTH.atm); EARTH.U = U; scenes.space.add(EARTH.g);
  // stars: fixed screen-size points on a far shell around the camera
  const r = rng(9), n = 5000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 2 * PI, s = Math.sqrt(1 - u * u); pos.set([s * Math.cos(a) * 3800, u * 3800, s * Math.sin(a) * 3800], i * 3);
    const b = 0.25 + Math.pow(r(), 3) * 1.6; col.set([b * (0.85 + 0.15 * r()), b * 0.92, b], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  EARTH.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: Math.max(1.5, 3.2 * PX), sizeAttenuation: false, vertexColors: true, depthWrite: false }));
  EARTH.stars.renderOrder = -5; scenes.space.add(EARTH.stars);
}
// per set: earth centre, radius, sun direction
const EARTHAT = {
  window: { c: [S.X2[0] + 22, -7, -65], R: 20, sun: [-0.35, 0.45, 0.82] },
  cupola: { c: [4, -46, -80], R: 62, sun: [0.25, 0.55, 0.8] },
  orbit: { c: [S.X5[0], S.X5[1] - 2625, S.X5[2]], R: 2560, thick: 1.012, sun: [-0.55, 0.45, 0.7] },
};

// ---------- space station sets ----------
function voxelWall(parent, { cx, cy, z, w, h, cell, hole, frame }) {
  const r = rng(Math.round(cx * 7 + cy * 13 + 99)), list = [], fr = [], cols = ['#8d9198', '#a3a7ad', '#7a7e85', '#b4b7bb'];
  for (let x = cx - w / 2; x < cx + w / 2; x += cell) for (let y = cy - h / 2; y < cy + h / 2; y += cell) {
    const px = x + cell / 2, py = y + cell / 2, d = hole(px, py);
    if (d < 0) continue;
    if (d < frame) { fr.push([px, py, z + 0.12, cell, cell, cell + 0.22, d < cell * 1.2 ? '#3a3d42' : '#55595f']); continue; }
    const pid = Math.floor(px) * 31 + Math.floor(py * 2) * 7; list.push([px, py, z, cell, cell, cell, cols[Math.abs(pid) % 4]]);
  }
  cubes(parent, list, lam({ color: 0xffffff }), true); cubes(parent, fr, lam({ color: 0xffffff }), true);
}
function buildStation() {
  const s = scenes.space, g = new THREE.Group(); s.add(g);
  // cupola wall: round window r 2.4 at (0, 2.2, -2), bolt ring
  const C = [0, 2.2];
  voxelWall(g, { cx: 0, cy: 2.2, z: -2.0, w: 9, h: 8.5, cell: 0.2, hole: (x, y) => Math.hypot(x - C[0], y - C[1]) - 2.4, frame: 0.42 });
  const bolt = lam({ color: 0xd0d0d0 }), bl = [];
  for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * PI; bl.push([C[0] + Math.cos(a) * 2.62, C[1] + Math.sin(a) * 2.62, -1.72, 0.07, 0.07, 0.06]); }
  cubes(g, bl, bolt);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(2.42, 64), new THREE.MeshBasicMaterial({ color: 0x9fcfff, transparent: true, opacity: 0.012, depthWrite: false }));
  glass.position.set(C[0], C[1], -2.02); g.add(glass);
  // module behind her (seen in the close-up): 1-block panels, racks, handrails, LEDs (bokeh)
  const r = rng(21), panels = [], eq = [], leds = [];
  const gray = ['#c7c9cc', '#b0b3b8', '#dadcde', '#9da1a7'];
  for (let z = -1.5; z < 10; z += 1) for (let y = -0.5; y < 5.5; y += 1) for (const x of [-3.3, 3.3]) panels.push([x, y, z, 1, 1, 1, gray[Math.floor(r() * 4)]]);
  for (let z = -1.5; z < 10; z += 1) for (let x = -2.5; x < 3; x += 1) { panels.push([x, -1.1, z, 1, 0.2, 1, gray[Math.floor(r() * 4)]]); panels.push([x, 5.6, z, 1, 0.2, 1, gray[Math.floor(r() * 4)]]); }
  for (let x = -2.5; x < 3; x += 1) for (let y = -0.5; y < 5.5; y += 1) panels.push([x, y, 10.2, 1, 1, 0.2, gray[Math.floor(r() * 4)]]);
  cubes(g, panels, lam({ color: 0xffffff }), true);
  for (let i = 0; i < 40; i++) { const side = r() < 0.5 ? -1 : 1, z = -0.5 + r() * 10, y = r() * 5, w = 0.2 + r() * 0.5, h = 0.2 + r() * 0.6;
    eq.push([side * (2.75 - w / 2 + 0.02), y, z, w, h, 0.3 + r() * 0.6, ['#e8e8ea', '#5a5e66', '#3c5a9a', '#d8d0b8'][Math.floor(r() * 4)]]); }
  for (let i = 0; i < 6; i++) eq.push([(i % 2 ? 2.6 : -2.6), 1 + (i % 3) * 1.4, 1 + i * 1.5, 0.08, 0.08, 1.1, '#3a66c8']);   // blue handrails
  cubes(g, eq, lam({ color: 0xffffff }), true);
  for (let i = 0; i < 70; i++) { const side = r() < 0.5 ? -1 : 1, c = ['#ff3030', '#30ff60', '#40a0ff', '#ffffff', '#ffb030'][Math.floor(r() * 5)];
    leds.push([side * 2.72, r() * 5, -0.5 + r() * 10.5, 0.05, 0.05, 0.05, c]); }
  for (let i = 0; i < 8; i++) leds.push([-2 + (i % 4) * 1.3, 4.6 + 0.3 * (i > 3), 2 + i, 0.5, 0.04, 0.5, '#e8f0ff']);   // ceiling light panels
  cubes(g, leds, new THREE.MeshBasicMaterial({ color: 0xffffff }), true).castShadow = false;

  // S2 window set at X2: angular window in a dark wall
  const g2 = new THREE.Group(); g2.position.set(...S.X2); s.add(g2);
  const poly = [[-0.7, 1.35], [1.2, 1.15], [1.95, 1.7], [2.0, 2.9], [0.9, 3.2], [-0.6, 2.9]];
  const inPoly = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const edgeD = (x, y) => { let m = 1e9; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[j], [bx, by] = poly[i], vx = bx - ax, vy = by - ay, u = clamp(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1); m = Math.min(m, Math.hypot(x - ax - vx * u, y - ay - vy * u)); } return m; };
  voxelWall(g2, { cx: 0.5, cy: 2.0, z: -1.0, w: 7, h: 6, cell: 0.15, hole: (x, y) => inPoly(x, y) ? -1 : edgeD(x, y), frame: 0.2 });
  const gl2 = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)));
  const gm2 = new THREE.Mesh(new THREE.ShapeGeometry(gl2), new THREE.MeshBasicMaterial({ color: 0xa8d4ff, transparent: true, opacity: 0.012, depthWrite: false })); gm2.position.z = -1.02; g2.add(gm2);
  cubes(g2, [[-2.6, 2, 1, 0.3, 6, 5, '#30343a'], [0.5, 4.2, 1, 7, 0.3, 5, '#30343a']], lam({ color: 0xffffff }), true);
}

// ---------- speech bubble (Minecraft ascii font) ----------
const BUB = {};
async function buildBubble() {
  const font = await loadImg('tex/font/ascii.png'), fc = canvasOf(128, 128), fg = fc.getContext('2d'); fg.drawImage(font, 0, 0);
  const d = fg.getImageData(0, 0, 128, 128).data; BUB.wid = [];
  for (let c = 0; c < 256; c++) { const sx = (c % 16) * 8, sy = Math.floor(c / 16) * 8; let w = 0;
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (d[((sy + y) * 128 + sx + x) * 4 + 3] > 0) w = Math.max(w, x + 1);
    BUB.wid[c] = c === 32 ? 3 : w; }
  const tint = col => { const c = canvasOf(128, 128), g = c.getContext('2d'); g.drawImage(font, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 128, 128); return c; };
  BUB.dark = tint('#262230'); BUB.gold = tint('#d88a00'); BUB.goldS = tint('#ffe28a');
  BUB.cw = Math.round(W / 2); BUB.ch = Math.round(H / 2); BUB.c = canvasOf(BUB.cw, BUB.ch); BUB.g = BUB.c.getContext('2d'); BUB.g.imageSmoothingEnabled = false;
  BUB.tex = new THREE.CanvasTexture(BUB.c); BUB.tex.colorSpace = THREE.SRGBColorSpace; BUB.tex.minFilter = BUB.tex.magFilter = THREE.NearestFilter; BUB.tex.generateMipmaps = false;
  BUB.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: BUB.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  BUB.scene = new THREE.Scene(); BUB.scene.add(BUB.mesh);
}
const wordW = w => [...w].reduce((s, ch) => s + (BUB.wid[ch.charCodeAt(0)] || 5) + 1, 0) - 1;
function drawBubble(t) {
  const g = BUB.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, BUB.cw, BUB.ch);
  const ph = S.PHRASES.find(p => t >= p.t0 - 0.05 && t < p.t1 + 0.12 && t < DROP); if (!ph) return false;
  const s = Math.round(4 * BUB.cw / 720) || 1, maxW = Math.floor(BUB.cw * 0.74 / s) - 12;
  // layout (all words, so the bubble does not resize while she talks)
  const lines = [[]]; let lw = 0;
  for (const [w, wt] of ph.words) { const ww = wordW(w); if (lw && lw + 4 + ww > maxW) { lines.push([]); lw = 0; } lines.at(-1).push({ w, wt, x: lw ? lw + 4 : 0, ww }); lw = (lw ? lw + 4 : 0) + ww; }
  const lws = lines.map(l => l.length ? l.at(-1).x + l.at(-1).ww : 0), bw = Math.max(...lws) + 12, bh = lines.length * 10 + 8;
  // anchor above her head, tail towards the mouth
  hero.R.root.updateMatrixWorld(true);
  const pr = v => { v.project(camera); return [(v.x + 1) / 2 * BUB.cw, (1 - v.y) / 2 * BUB.ch]; };
  const top = pr(hero.R.parts.head.localToWorld(V3(0, 0.62, 0))), mo = pr(hero.R.parts.head.localToWorld(V3(0, 0.07, 0.3)));
  let bx = top[0] / s - bw / 2, by = top[1] / s - bh - 4;
  bx = clamp(bx, 8, BUB.cw / s - bw - 8); by = clamp(by, BUB.ch * 0.1 / s, BUB.ch * 0.55 / s);
  // pop in / out
  const uin = seg(t, ph.t0 - 0.05, ph.t0 + 0.17), uout = seg(t, ph.t1 - 0.02, ph.t1 + 0.12);
  const back = u => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
  const sc = Math.max(0.01, back(uin) * (1 - sst(uout))); if (sc < 0.02) return false;
  const ax = clamp(mo[0] / s, bx + 6, bx + bw - 6), ay = by + bh;
  g.setTransform(s * sc, 0, 0, s * sc, ax * s * (1 - sc), ay * s * (1 - sc));
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const shape = (ox, oy, fill, edge) => {
    R(bx + ox + 1, by + oy - 1, bw - 2, bh + 2, edge); R(bx + ox - 1, by + oy + 1, bw + 2, bh - 2, edge); R(bx + ox, by + oy, bw, bh, edge);
    if (fill) { R(bx + ox + 1, by + oy, bw - 2, bh, fill); R(bx + ox, by + oy + 1, bw, bh - 2, fill); }
  };
  // tail: stepped pixels from the bubble bottom toward the mouth
  const tdx = clamp((mo[0] / s - ax) / 14, -1, 1), tail = (ox, oy, c, inset) => { for (let i = 0; i < 6; i++) R(ax - 3 + i * tdx * 1.2 + ox + inset + i * 0.5, ay + i + oy - 1, Math.max(1, 6 - i - inset * 2), 1, c); };
  shape(2, 2, null, 'rgba(0,0,0,0.3)'); tail(2, 2, 'rgba(0,0,0,0.3)', 0);
  shape(0, 0, '#ffffff', '#16141c'); tail(0, 0, '#16141c', -1); tail(0, 0, '#ffffff', 0.5);
  R(bx + 1, by + bh - 2, bw - 2, 1, '#e3e0ea');   // inner bottom shade
  // words appear when spoken (small hop)
  lines.forEach((l, li) => { const lx = bx + 6 + (bw - 12 - lws[li]) / 2; for (const o of l) {
    if (t < o.wt) continue; const u = seg(t, o.wt, o.wt + 0.12), hop = -2 * Math.sin(u * PI) * (1 - u * 0.3);
    let x = lx + o.x; const y = by + 5 + li * 10 + hop, atlas = ph.gold ? BUB.gold : BUB.dark;
    for (const ch of o.w) { const c = ch.charCodeAt(0); g.drawImage(atlas, (c % 16) * 8, Math.floor(c / 16) * 8, 8, 8, x, y, 8, 8); x += (BUB.wid[c] || 5) + 1; }
  } });
  return true;
}

// ---------- post: DoF (gather + near-field dilation), whip/zoom blur, grade ----------
const rtScene = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H) });
const rtNear = new THREE.WebGLRenderTarget(Math.ceil(W / 8), Math.ceil(H / 8), { type: THREE.HalfFloatType, depthBuffer: false });
const rtDof = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
const quadVS = `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const DU = { tCol: { value: rtScene.texture }, tDep: { value: rtScene.depthTexture }, tNear: { value: rtNear.texture }, near: { value: 0.03 }, far: { value: 4500 },
  focus: { value: 3 }, ap: { value: 20 }, maxC: { value: 40 }, res: { value: new THREE.Vector2(W, H) } };
const cocGL = `#include <packing>
  uniform sampler2D tCol, tDep, tNear; uniform float near, far, focus, ap, maxC; uniform vec2 res; varying vec2 vU;
  float zAt(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDep, uv).r, near, far); }
  float cocZ(float z){ return min(ap * abs(1. - focus / z), maxC); }`;
const nearMat = new THREE.ShaderMaterial({ uniforms: DU, vertexShader: quadVS, fragmentShader: cocGL + `
  void main(){ float m = 0.; for (int i = -3; i <= 3; i++) for (int j = -3; j <= 3; j++) { vec2 o = vec2(float(i), float(j)) / 3. * maxC / res; float z = zAt(vU + o);
    if (z < focus) { float c = cocZ(z); if (c >= length(vec2(float(i), float(j)) / 3. * maxC) - 2.) m = max(m, c); } }
    gl_FragColor = vec4(m, 0., 0., 1.); }` });
const dofMat = new THREE.ShaderMaterial({ uniforms: DU, vertexShader: quadVS, fragmentShader: cocGL + `
  void main(){ vec3 c0 = texture2D(tCol, vU).rgb; float z0 = zAt(vU), k0 = cocZ(z0), Rr = max(k0, texture2D(tNear, vU).r);
    if (Rr < 0.75) { gl_FragColor = vec4(c0, 1.); return; }
    vec3 acc = c0; float ws = 1.;
    for (int i = 0; i < 56; i++) { float r = sqrt((float(i) + 0.5) / 56.), a = float(i) * 2.39996; float d = r * Rr; vec2 uv = vU + vec2(cos(a), sin(a)) * d / res;
      float z = zAt(uv), k = cocZ(z), w = z < z0 - 0.05 ? clamp(k - d + 1., 0., 1.) : clamp(min(k, k0) - d + 1., 0., 1.);
      vec3 c = texture2D(tCol, uv).rgb; acc += c * w; ws += w; }
    gl_FragColor = vec4(acc / ws, 1.); }` });
const FU = { tCol: { value: rtDof.texture }, whip: { value: new THREE.Vector2() }, zoom: { value: 0 }, ca: { value: 0 }, vig: { value: 0.3 }, seed: { value: 0 }, flash: { value: 0 }, fade: { value: 0 }, res: { value: new THREE.Vector2(W, H) } };
const finMat = new THREE.ShaderMaterial({ uniforms: FU, vertexShader: quadVS, fragmentShader: `uniform sampler2D tCol; uniform vec2 whip, res; uniform float zoom, ca, vig, seed, flash, fade; varying vec2 vU;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
  void main(){ vec3 c = vec3(0.); vec2 d = vU - 0.5; float n = (length(whip) > 0.5 || zoom > 0.001) ? 24. : 1.;
    for (int i = 0; i < 24; i++) { if (float(i) >= n) break; float u = n > 1. ? float(i) / (n - 1.) - 0.5 : 0.; vec2 uv = vU + whip / res * u - d * zoom * (u + 0.5);
      c += vec3(texture2D(tCol, uv + d * ca).r, texture2D(tCol, uv).g, texture2D(tCol, uv - d * ca).b); }
    c /= n; c = mix(c, vec3(1.0, 0.97, 0.92) * 6., flash);
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    vec2 q = d; q.x *= 0.5625; float v = smoothstep(0.25, 0.85, length(q) * 1.6) * vig;
    gl_FragColor.rgb *= (1. - v) * (1. - fade); gl_FragColor.rgb += (h(gl_FragCoord.xy) - 0.5) * 0.03 * (1. - fade); }` });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dofMat); quad.frustumCulled = false;
const postScene = new THREE.Scene(); postScene.add(quad); const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(postScene, ortho); }

// ---------- per-frame state ----------
const hit = (t, list, d) => list.reduce((v, h0) => { const u = t - h0; return u >= 0 && u < d * 4 ? Math.max(v, Math.exp(-u / d)) : v; }, 0);
function setTime(t) {
  const shot = S.shotAt(t), sc = scenes[shot.scene];
  if (hero.G.parent !== sc) sc.add(hero.G);
  const p = applyHero(t);
  hero.G.updateMatrixWorld(true);
  const ctx = shot.cam(t);
  // braid insert: frame the braid's middle
  const braidMid = hero.segs[4].localToWorld(V3(0, 0, 0)), headC = hero.R.parts.head.localToWorld(V3(0, 0.25, 0.1)), body = hero.R.parts.upper.localToWorld(V3(0, 0, 0));
  let look = V3(...ctx.look);
  if (shot.id === 'S2b') { const win = braidMid.clone().add(V3(0.31, -0.13, -0.94)), d = braidMid.clone().sub(win).normalize(), u = sst(seg(t, 14.85, 16.13));
    ctx.pos = braidMid.clone().addScaledVector(d, lerp(2.4, 2.1, u)).add(V3(-0.12, 0.06, 0)).toArray(); look = braidMid.clone().lerp(headC, 0.5); }
  // music punches: tiny push on snares
  const punch = 0 && t >= DROP ? hit(t, S.SNARES, 0.09) * 0.035 + hit(t, S.KICKS, 0.12) * 0.05 : 0;
  camera.position.set(...ctx.pos); camera.fov = ctx.fov * (1 - punch); camera.near = shot.set === 'orbit' ? 0.3 : 0.03; camera.far = 4500; camera.updateProjectionMatrix();
  camera.up.set(Math.sin(ctx.roll || 0), Math.cos(ctx.roll || 0), 0); camera.lookAt(look);
  const fp = ctx.focus === 'braid' ? braidMid : ctx.focus === 'body' ? body : headC;
  DU.focus.value = Math.max(0.1, fp.clone().sub(camera.position).dot(camera.getWorldDirection(V3())));
  DU.ap.value = ctx.ap * PX; DU.maxC.value = 44 * PX; DU.near.value = camera.near; DU.far.value = camera.far;
  if (shot.scene === 'space') {
    const E = EARTHAT[shot.set]; EARTH.g.position.set(...E.c); EARTH.g.scale.setScalar(E.R); if (shot.set === 'orbit') EARTH.g.rotation.set(-PI / 2, 0, 0.3 + t * 0.0015); else EARTH.g.rotation.set(0, 0.6 + t * 0.006, 0);
    EARTH.U.lightDir.value.set(...E.sun).normalize(); EARTH.U.center.value.set(...E.c); EARTH.U.R.value = E.R; EARTH.U.thick.value = E.thick || 1.045; EARTH.atm.scale.setScalar(EARTH.U.thick.value); EARTH.U.cloudRot.value = t * 0.002;
    EARTH.stars.position.copy(camera.position);
    // her light: earthshine through the window (S2/S3 silhouettes), on the face (S4), sun in orbit (S5)
    const hp = hero.G.position;
    if (shot.set === 'window') { L.key.position.set(hp.x + 1.5, hp.y + 0.8, hp.z - 2.5); L.key.intensity = 2.4; L.key.color.set(0xcfe2ff); L.amb.intensity = 0.3;
      L.rim.position.set(hp.x - 2, hp.y + 2.5, hp.z + 2); L.rim.target.position.copy(hp); L.rim.color.set(0x8fa8d8); L.rim.intensity = 0.9; renderer.toneMappingExposure = 1.0; }
    else if (shot.id === 'S3') { L.key.position.set(hp.x + 0.5, hp.y + 2.5, hp.z - 4); L.key.intensity = 2.0; L.key.color.set(0xbcd6ff); L.amb.intensity = 0.16; L.rim.intensity = 0; renderer.toneMappingExposure = 1.0; }
    else if (shot.id === 'S4') { L.key.position.set(hp.x + 0.4, hp.y + 1.8, hp.z - 4); L.key.intensity = 2.3; L.key.color.set(0xd6e6ff); L.amb.intensity = 0.3;
      L.rim.position.set(hp.x - 1, hp.y + 2, hp.z + 3); L.rim.target.position.copy(hp); L.rim.color.set(0xffc89a); L.rim.intensity = 0.9; renderer.toneMappingExposure = 1.05; }
    else { L.key.position.set(hp.x - 5.5, hp.y + 4.5, hp.z + 7); L.key.intensity = 2.6; L.key.color.set(0xfff4e8); L.amb.intensity = 0.4; L.rim.intensity = 0; renderer.toneMappingExposure = 1.0; }
    L.key.target.position.copy(hp);
  } else { L.pKey.target.position.set(0, 1, 0); renderer.toneMappingExposure = 1.0; }
  // post params
  const kick = t >= DROP ? hit(t, S.KICKS, 0.07) : 0, snare = t >= DROP ? hit(t, S.SNARES, 0.05) : 0;
  const cutW = (() => { let v = 0; for (const c of [6.75, 10.75, ...S.KICKS]) { const u = (t - c) / 0.1; if (u > -1 && u < 1) v = Math.max(v, 1 - Math.abs(u)); } return v; })();
  const dir = Math.floor(t * 3) % 2 ? 1 : -1;
  FU.whip.value.set(dir * cutW * (t >= DROP - 0.1 ? 150 : 60) * PX, 0);
  FU.zoom.value = 0; FU.ca.value = 0.0015 + 0.006 * (kick + snare * 0.5);
  FU.flash.value = 0 && t >= DROP ? Math.max(0.55 * hit(t, S.KICKS, 0.06), 0.035 * hit(t, S.SNARES, 0.04)) : 0;
  FU.vig.value = shot.scene === 'press' ? 0.32 : 0.45; FU.fade.value = sst(seg(t, ...S.FADE)) + (t < 0.25 ? 1 - t / 0.25 : 0);
  return p;
}

window.renderFrame = f => {
  const t = f / FPS; setTime(t); const shot = S.shotAt(t);
  renderer.setRenderTarget(rtScene); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scenes[shot.scene], camera);
  pass(nearMat, rtNear); pass(dofMat, rtDof);
  FU.seed.value = (f * 0.618) % 1 * 100; renderer.setRenderTarget(null); renderer.clear(); pass(finMat, null);
  if (drawBubble(t)) { BUB.tex.needsUpdate = true; renderer.render(BUB.scene, ortho); }
};
window.grab = qq => canvas.toDataURL('image/jpeg', qq);
window.TOTAL_FRAMES = TOTAL_FRAMES; window.RES = { W, H };
window.debugAt = t => { setTime(t); const h = hero.R.parts.head.localToWorld(V3(0, 0.25, 0)); return { braid: [0, 4, 8].map(k => hero.segs[k].localToWorld(V3(0, 0, 0)).toArray().map(v => +v.toFixed(2))), head: h.toArray().map(v => +v.toFixed(2)), cam: camera.position.toArray().map(v => +v.toFixed(2)), focus: +DU.focus.value.toFixed(2) }; };
window.collectEvents = () => ({ end: END });
window.READY = (async () => { await buildHero(); await buildPress(); buildEarth(); buildStation(); await buildBubble(); window.renderFrame(0); return true; })()
  .catch(e => { console.error('build failed', e.stack || e); throw e; });
