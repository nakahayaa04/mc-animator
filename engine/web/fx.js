// Effects, all analytic in time (no state): a frame or motion-blur subframe at any t gives the same picture.
// - block particles: InstancedMesh cubes per texture; each particle is a function t -> [x,y,z, rx,ry,rz, size] | null
// - poof sprites: vanilla generic_0..7 particle frames (pixel puffs) as points, never realistic smoke
// - helpers for ballistic bursts, tornado funnels and debris that is pulled in, orbits and is flung out
import * as THREE from './vendor/three.module.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const sst = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const smoother = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
export function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

const G = -24;   // blocks/s^2, a bit heavier than reality reads better at this scale

// ballistic chunk: lands on y=ground, keeps its tumble frozen, shrinks away after life (MC particles pop out)
export function ballistic({ t0, p, v, s = 0.12, spin = [0, 0, 0], r0 = [0, 0, 0], life = 1.2, ground = 0, g = G, keep = false, drag = 0 }) {
  const half = s / 2;
  // landing time: p.y + v.y τ + g τ²/2 = ground + half
  const a = g / 2, b = v[1], c = p[1] - ground - half, disc = b * b - 4 * a * c;
  const tl = disc >= 0 ? (-b - Math.sqrt(disc)) / (2 * a) : Infinity;
  return t => {
    let τ = t - t0; if (τ < 0) return null;
    if (!keep && τ > life + 0.3) return null;
    const k = !keep && τ > life ? 1 - (τ - life) / 0.3 : 1;
    const landed = τ > tl, u = landed ? tl : τ;
    const dragK = drag > 0 ? (1 - Math.exp(-drag * u)) / drag : u;
    let x = p[0] + v[0] * dragK, z = p[2] + v[2] * dragK, y = p[1] + v[1] * u + a * u * u;
    if (landed) { const sl = Math.min(τ - tl, 0.4); x += v[0] * 0.12 * sl; z += v[2] * 0.12 * sl; y = ground + half; }
    return [x, y, z, r0[0] + spin[0] * u, r0[1] + spin[1] * u, r0[2] + spin[2] * u, s * k];
  };
}

// a spray of chunks from a point
export function burst({ t0, at, n, speed = 4, up = 4, spread = 1, s = [0.08, 0.16], life = [0.6, 1.4], mats, seed = 1, dir = null, ground = 0, keep = false, jitter = 0.2 }) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, sp = speed * (0.4 + 0.6 * R());
    let vx = Math.sin(a) * sp * spread, vz = Math.cos(a) * sp * spread;
    if (dir) { vx += dir[0]; vz += dir[2]; }
    const v = [vx, up * (0.5 + 0.7 * R()) + (dir ? dir[1] : 0), vz];
    const p = [at[0] + (R() - 0.5) * jitter, at[1] + R() * jitter, at[2] + (R() - 0.5) * jitter];
    out.push({ m: mats[Math.floor(R() * mats.length)], f: ballistic({ t0: t0 + R() * 0.05, p, v, s: s[0] + R() * (s[1] - s[0]), spin: [R() * 16 - 8, R() * 16 - 8, R() * 16 - 8], life: life[0] + R() * (life[1] - life[0]), ground, keep }) });
  }
  return out;
}

// tornado frame: center(t) -> [x,y,z] on the ground under the spinner, swirl(t) = accumulated swirl angle, I(t) = 0..1
// funnel particle: rises along the axis, radius widens with height, orbits faster near the axis
export function funnel({ center, swirl, I, H, n, mats, seed = 5, s = [0.08, 0.3], r0 = 0.7, widen = 0.42, dissolveAt = 1e9 }) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const u0 = R(), rise = 0.18 + 0.4 * R(), ph = R() * Math.PI * 2, jr = R(), sz = s[0] + R() * (s[1] - s[0]), spin = [R() * 10 - 5, R() * 10 - 5, R() * 10 - 5];
    const wk = 0.7 + 0.6 * R(), thr = R();   // thr: appears once intensity passes it (density grows with I)
    out.push({ m: mats[Math.floor(R() * mats.length)], f: t => {
      const it = I(t); if (it <= thr * 0.95 && t < dissolveAt) return null;
      const C = center(t), Ht = H(t), h = ((u0 + rise * t) % 1) * Ht;
      let r = r0 + widen * h + (jr - 0.5) * (0.6 + 0.15 * h);
      let ang = ph + swirl(t) * wk / (0.6 + 0.12 * r);
      let y = h + 0.05, k = sst((it - thr * 0.95) * 6);
      const d = t - dissolveAt;
      if (d > 0) { const dc = Math.min(d, 1.4); r += 9 * dc; y -= 7 * dc * dc; ang = ph + swirl(dissolveAt) * wk / (0.6 + 0.12 * r) + dc * 2; k = Math.max(0, 1 - d / 1.4); if (y < 0) y = sz / 2; }
      // thin out near the top, keep a little skirt of dust at the base
      k *= 1 - sst((h / Ht - 0.8) * 5);
      return [C[0] + Math.sin(ang) * r, C[1] + y, C[2] + Math.cos(ang) * r, spin[0] * t, spin[1] * t, spin[2] * t, sz * k];
    } });
  }
  return out;
}

// object that sits at rest, is pulled into the tornado at tRel, orbits, and is flung out at tOut (or kept)
export function pulled({ rest, r0 = [0, 0, 0], tRel, tOut = 1e9, center, swirl, orbitR, orbitH, s = 1, pull = 0.7, spin = [3, 5, 2], seed = 1, ground = 0, keepAfter = true, wk = 1 }) {
  const R = rng(seed); R();
  const C0 = center(tRel), ph0 = Math.atan2(rest[0] - C0[0], rest[2] - C0[2]);
  const ang = t => ph0 + (swirl(t) - swirl(tRel)) * wk / (0.6 + 0.12 * orbitR);
  const orbit = t => { const C = center(t), a = ang(t); return [C[0] + Math.sin(a) * orbitR, C[1] + orbitH, C[2] + Math.cos(a) * orbitR]; };
  const at = t => {
    if (t < tRel) return rest;
    const k = smoother((t - tRel) / pull), o = orbit(t);
    return [rest[0] + (o[0] - rest[0]) * k, rest[1] + (o[1] - rest[1]) * k + Math.sin(Math.PI * k) * 0.8, rest[2] + (o[2] - rest[2]) * k];
  };
  let fling = null;
  if (tOut < 1e8) {
    const pe = at(tOut), pb = at(tOut - 0.01), v = [(pe[0] - pb[0]) / 0.01, (pe[1] - pb[1]) / 0.01 + 4, (pe[2] - pb[2]) / 0.01];
    const sp = Math.hypot(v[0], v[2]), cap = 9; if (sp > cap) { v[0] *= cap / sp; v[2] *= cap / sp; }
    fling = ballistic({ t0: tOut, p: pe, v, s, spin, keep: keepAfter, life: keepAfter ? 2.5 : 0.9, ground, drag: 0.6 });
  }
  const f = t => {
    if (t < tRel) return [...rest, ...r0, s];
    if (fling && t >= tOut) { const q = fling(t); if (!q) return null; return [q[0], q[1], q[2], r0[0] + spin[0] * (tOut - tRel) + q[3], r0[1] + spin[1] * (tOut - tRel) + q[4], r0[2] + q[5], q[6]]; }
    const p = at(t), u = t - tRel;
    return [p[0], p[1], p[2], r0[0] + spin[0] * u, r0[1] + spin[1] * u, r0[2] + spin[2] * u, s];
  };
  f.at = at; return f;
}

// ---------- renderers ----------
export class Cubes {
  constructor(parent, mats, cap = 4000, geo = null) {
    this.defs = []; this.meshes = {}; this.cap = cap;
    const g = geo || new THREE.BoxGeometry(1, 1, 1);
    for (const [k, m] of Object.entries(mats)) {
      const mesh = new THREE.InstancedMesh(g, m, cap); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0;
      parent.add(mesh); this.meshes[k] = mesh;
    }
    this.o = new THREE.Object3D();
  }
  add(list) { for (const d of [].concat(list)) this.defs.push(d); }
  // near: [x,y,z,r] in this mesh's parent space — moving pieces inside r of the lens are skipped so debris never blankets the frame
  update(t, near = null) {
    const n = {}; for (const k in this.meshes) n[k] = 0;
    for (const d of this.defs) {
      const q = d.f(t); if (!q || q[6] <= 1e-3) continue;
      if (near && (q[0] - near[0]) ** 2 + (q[1] - near[1]) ** 2 + (q[2] - near[2]) ** 2 < near[3] * near[3]) continue;
      const mesh = this.meshes[d.m], i = n[d.m]; if (i >= this.cap) continue;
      this.o.position.set(q[0], q[1], q[2]); this.o.rotation.set(q[3], q[4], q[5]); this.o.scale.setScalar(q[6]);
      if (d.sc) this.o.scale.set(q[6] * d.sc[0], q[6] * d.sc[1], q[6] * d.sc[2]);
      this.o.updateMatrix(); mesh.setMatrixAt(i, this.o.matrix); n[d.m] = i + 1;
    }
    for (const k in this.meshes) { this.meshes[k].count = n[k]; this.meshes[k].instanceMatrix.needsUpdate = true; }
  }
}

// vanilla poof particle (generic_7 -> generic_0 as it ages) drawn as screen-facing pixel sprites
export class Poofs {
  // frameH: output height in px (point sprites are sized in world units -> px through it)
  constructor(parent, atlas, cap = 3000, frameH = 1920) {
    this.defs = []; this.cap = cap; this.H = frameH;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(cap * 3); this.size = new Float32Array(cap); this.frame = new Float32Array(cap); this.col = new Float32Array(cap * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('aFrame', new THREE.BufferAttribute(this.frame, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 3));
    atlas.magFilter = atlas.minFilter = THREE.NearestFilter; atlas.generateMipmaps = false; atlas.colorSpace = THREE.SRGBColorSpace;
    this.u = { map: { value: atlas }, scale: { value: frameH / 2 / Math.tan(THREE.MathUtils.degToRad(22.5)) }, light: { value: 1 },
      fogColor: { value: new THREE.Color() }, fogNear: { value: 50 }, fogFar: { value: 200 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: false, depthWrite: true,
      vertexShader: `attribute float aSize; attribute float aFrame; attribute vec3 aCol; varying float vF; varying vec3 vC; varying float vD;
        uniform float scale; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv; vD = -mv.z;
          gl_PointSize = aSize * scale / max(0.1, -mv.z); vF = aFrame; vC = aCol; }`,
      fragmentShader: `uniform sampler2D map; uniform float light; uniform vec3 fogColor; uniform float fogNear, fogFar; varying float vF; varying vec3 vC; varying float vD;
        void main(){ vec2 uv = vec2((floor(vF) + gl_PointCoord.x) / 8.0, 1.0 - gl_PointCoord.y); vec4 c = texture2D(map, uv); if (c.a < 0.5) discard;
          vec3 col = c.rgb * vC * light; float f = smoothstep(fogNear, fogFar, vD); col = mix(col, fogColor, f);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; parent.add(this.points);
  }
  add(list) { for (const d of [].concat(list)) this.defs.push(d); }
  setCamera(cam) { this.u.scale.value = this.H / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); }
  update(t) {
    let n = 0;
    for (const d of this.defs) {
      if (n >= this.cap) break;
      const q = d(t); if (!q || q[3] <= 1e-3) continue;   // [x,y,z,size,frame,r,g,b]
      this.pos.set([q[0], q[1], q[2]], n * 3); this.size[n] = q[3]; this.frame[n] = clamp(q[4], 0, 7.99); this.col.set([q[5], q[6], q[7]], n * 3); n++;
    }
    const g = this.points.geometry; g.setDrawRange(0, n);
    for (const k of ['position', 'aSize', 'aFrame', 'aCol']) g.attributes[k].needsUpdate = true;
  }
}

// puff cloud: sprites expand out and up, shrink and step through the frames from 7 to 0
export function puff({ t0, at, n, radius = 2, up = 1.2, size = [0.5, 1.1], life = [0.8, 1.8], col = [0.82, 0.74, 0.62], seed = 3, spread = 1, flat = 0.4, delay = 0.1 }) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, rr = radius * Math.sqrt(R()), lf = life[0] + R() * (life[1] - life[0]), sz = size[0] + R() * (size[1] - size[0]);
    const dl = R() * delay, hy = up * (0.3 + R()), shade = 0.85 + 0.25 * R();
    out.push(t => {
      const τ = t - t0 - dl; if (τ < 0 || τ > lf) return null;
      const u = τ / lf, e = 1 - Math.pow(1 - u, 2.5);
      return [at[0] + Math.sin(a) * rr * e * spread, at[1] + hy * e + flat * 0.2, at[2] + Math.cos(a) * rr * e * spread,
        sz * (1 - 0.6 * u), 7.9 * (1 - u), col[0] * shade, col[1] * shade, col[2] * shade];
    });
  }
  return out;
}

// extruded pixel item (like a held item in vanilla): one 1/16 voxel per opaque pixel, vertex-coloured
export function itemMesh(img, px = 1 / 16, thick = 1) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
  const W = c.width, H = c.height, pos = [], col = [], nor = [], idx = [];
  const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 127;
  const quad = (v, n, rgb) => { const b = pos.length / 3; for (const p of v) { pos.push(...p); nor.push(...n); col.push(...rgb); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!op(x, y)) continue;
    const i = (y * W + x) * 4, rgb = [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255].map(v => Math.pow(v, 2.2));
    const x0 = (x - W / 2) * px, x1 = x0 + px, y1 = (H / 2 - y) * px, y0 = y1 - px, z0 = -thick * px / 2, z1 = -z0;
    quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], rgb);
    quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], rgb);
    const dk = rgb.map(v => v * 0.8);
    if (!op(x - 1, y)) quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], dk);
    if (!op(x + 1, y)) quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], dk);
    if (!op(x, y - 1)) quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], rgb);
    if (!op(x, y + 1)) quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], dk);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// pixel art painted on a canvas from rows of palette keys
export function pixelCanvas(rows, pal) {
  const H = rows.length, W = rows[0].length, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((k, x) => { if (pal[k]) { g.fillStyle = pal[k]; g.fillRect(x, y, 1, 1); } }));
  return c;
}

// cartoon speed rings: thin arcs around the spin axis, alpha fades along the arc
export function speedRings(n = 3) {
  const g = new THREE.Group(), mats = [];
  for (let i = 0; i < n; i++) {
    const geo = new THREE.RingGeometry(0.82 + 0.12 * i, 0.86 + 0.12 * i, 48, 1, 0, Math.PI * 1.35);
    const c = []; const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getY(k), p.getX(k)), u = ((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 1.35); c.push(1, 1, 1, clamp(u, 0, 1) * 0.9); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 });
    const mesh = new THREE.Mesh(geo, m); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.35 + i * 0.55; mesh.renderOrder = 5;
    const holder = new THREE.Group(); holder.add(mesh); g.add(holder); mats.push(m);
  }
  g.userData.mats = mats; return g;
}
