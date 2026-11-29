import * as THREE from './vendor/three.module.js';
import { World, loadBlockTextures, boxMesh, plants, loadImg, texFrom } from './world.js';
import { makePlayer, makeVillager, makeParrot, villagerTexture } from './rig.js';
import { Actor, makeTrack } from './anim.js';
import { makeFaceRig, eraseVanilla, LAYOUTS } from './face.js';
import { Spinner } from './spin.js';
import { Cubes, Poofs, ballistic, burst, puff, pixelCanvas, rng, sst, smoother } from './fx.js';
import * as S from './story.js';

const { FPS, END, BLACK_AT, TOTAL_FRAMES, SHOTS, T } = S;
const q = new URLSearchParams(location.search), W = +q.get('w') || S.RES.W, H = +q.get('h') || S.RES.H, PI = Math.PI;
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lerp = (a, b, s) => a + (b - a) * s;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.autoClear = false;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc6dcf5, 70, 260);
const camera = new THREE.PerspectiveCamera(45, W / H, 0.03, 2500);
const G = {}; for (const k of ['V', 'M', 'E', 'SS', 'G', 'U']) { G[k] = new THREE.Group(); scene.add(G[k]); }

// ---------- sky: clear day dome (follows the camera) / starfield for space ----------
const skyU = { top: { value: new THREE.Color(0x5b8ee6) }, mid: { value: new THREE.Color(0x8db6f2) }, hor: { value: new THREE.Color(0xcfe2f7) }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color(0xfff1cc) } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, mid, hor, sunDir, sunCol; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float h = d.y;
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.15, 0.7, h));
      c = mix(c, mix(hor, mid, 0.55), smoothstep(0.0, -0.45, h));
      float s = max(dot(d, sunDir), 0.0);
      c += sunCol * (pow(s, 8.0) * 0.25 + pow(s, 60.0) * 0.5);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
const sunQuad = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false, depthWrite: false, depthTest: false }));
sunQuad.frustumCulled = false; sunQuad.renderOrder = -9; scene.add(sunQuad);

// point sprites: square "pixel" stars with a clamped on-screen size, additive, optional twinkle
const ptU = () => ({ scale: { value: 1 }, uT: { value: 0 }, minPx: { value: 1.5 }, maxPx: { value: 7 }, gain: { value: 1 } });
function starMat(fixedPx = 0) {
  const u = ptU();
  return new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aSize; attribute vec3 aCol; attribute float aPh; uniform float scale, uT, minPx, maxPx; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
        float px = ${fixedPx ? `aSize` : `clamp(aSize * scale / max(1e-3, -mv.z), minPx, maxPx)`};
        gl_PointSize = px; vC = aCol * (0.75 + 0.25 * sin(uT * 3.0 + aPh * 6.283)) * (px < 1.6 ? px / 1.6 : 1.0); }`,
    fragmentShader: `uniform float gain; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * gain, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
function pointCloud(list, mat) {   // list of [x,y,z,size,r,g,b,phase]
  const n = list.length, P = new Float32Array(n * 3), Sz = new Float32Array(n), Cc = new Float32Array(n * 3), Ph = new Float32Array(n);
  list.forEach((p, i) => { P.set([p[0], p[1], p[2]], i * 3); Sz[i] = p[3]; Cc.set([p[4], p[5], p[6]], i * 3); Ph[i] = p[7] ?? 0; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(Sz, 1));
  g.setAttribute('aCol', new THREE.BufferAttribute(Cc, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(Ph, 1));
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; return pts;
}
const bgStars = (() => { const R = rng(77), L = [];
  for (let i = 0; i < 3200; i++) { const u = R() * 2 - 1, a = R() * PI * 2, qq = Math.sqrt(1 - u * u), w = 0.55 + 0.45 * R(), tint = R();
    L.push([Math.cos(a) * qq, u, Math.sin(a) * qq, R() < 0.06 ? 3.2 : R() < 0.4 ? 2.2 : 1.4, w * (tint < 0.2 ? 0.8 : 1), w * (tint < 0.2 ? 0.85 : 1), w * (tint > 0.85 ? 0.75 : 1), R()]); }
  const p = pointCloud(L, starMat(1)); p.renderOrder = -9; scene.add(p); return p; })();

const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x8c7a5c, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dc, 2.5); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const camLight = new THREE.DirectionalLight(0xdfe8ff, 0); scene.add(camLight, camLight.target);
const fill = new THREE.PointLight(0xfff4e6, 0, 7, 1); scene.add(fill);
const sunGlowLight = new THREE.PointLight(0xffc46a, 0, 0, 0); scene.add(sunGlowLight);   // the Sun lighting his face from below (S5)

const C = h => new THREE.Color(h);
const dirOf = (az, elDeg) => { const el = THREE.MathUtils.degToRad(elDeg); return V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); };
const SPACE = { E: 1, SS: 1, G: 1, U: 1 };
function look_(t, st, sh) {
  const space = !!SPACE[st], far = camera.far;
  sky.visible = !space; sunQuad.visible = !space; bgStars.visible = space;
  sky.position.copy(camera.position); sky.scale.setScalar(far * 0.9);
  bgStars.position.copy(camera.position); bgStars.scale.setScalar(far * 0.85);
  bgStars.material.uniforms.gain.value = st === 'U' ? 0.35 : st === 'G' ? 0.6 : 1;
  const sd = st === 'M' ? dirOf(0.75, 38) : dirOf(1.1, 52);
  skyU.sunDir.value.copy(sd);
  sunQuad.position.copy(camera.position).addScaledVector(sd, far * 0.8); sunQuad.lookAt(camera.position); sunQuad.scale.setScalar(far * 0.8 / 1500);
  sunGlowLight.intensity = 0;
  if (!space) {
    hemi.color.set(0xcfe3ff); hemi.groundColor.set(0x8c7a5c); hemi.intensity = 1.15; sun.intensity = 2.5; sun.color.set(0xfff2dc); sun.castShadow = true;
    camLight.intensity = st === 'M' ? 0.35 : 0; renderer.toneMappingExposure = 1.0;
    scene.fog.color.copy(skyU.hor.value);
    if (st === 'V') { scene.fog.near = 70; scene.fog.far = 260; } else { scene.fog.near = 2600; scene.fog.far = 5200; }   // mountains: the island edge (r 1140) melts into the haze
  } else {
    hemi.color.set(0x6a7fb8); hemi.groundColor.set(0x16121c); hemi.intensity = 0.55; sun.castShadow = false;
    sun.intensity = 2.4; sun.color.set(0xfff0dc); camLight.intensity = 0.9; renderer.toneMappingExposure = 1.05;
    scene.fog.near = 1e9; scene.fog.far = 2e9; scene.fog.color.set(0x000000);
  }
  return sd;
}

// ---------- overlay: vignette, grain, fades, flash; HUD: hotbar + advancement toast ----------
const ovU = { vig: { value: 0.22 }, fade: { value: 0 }, seed: { value: 0 }, flash: { value: 0 }, flashCol: { value: new THREE.Color(1, 1, 1) } };
const overlay = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: ovU, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform float vig, fade, seed, flash; uniform vec3 flashCol; varying vec2 vU;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    void main(){ vec2 q = vU - 0.5; q.x *= 0.75; float v = smoothstep(0.3, 0.9, length(q) * 1.25) * vig;
      float g = (h(gl_FragCoord.xy) - 0.5) * 0.035;
      float a = clamp(max(v, fade) + g, 0.0, 1.0);
      float f = flash * (1.0 - fade);
      float A = max(a, f); vec3 c = flashCol * (f / max(A, 1e-4));
      gl_FragColor = vec4(c, A); }`,
}));
const ovScene = new THREE.Scene(); ovScene.add(overlay); const ovCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
overlay.renderOrder = 0;
const hud = {};

// ---------- motion blur + glitch (post) ----------
const fbTex = new THREE.FramebufferTexture(W, H);
const accRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
const accU = { map: { value: fbTex }, w: { value: 1 } };
const accMat = new THREE.ShaderMaterial({ uniforms: accU, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float w; varying vec2 vU; void main(){ gl_FragColor = vec4(texture2D(map, vU).rgb * w, 1.0); }` });
const outU = { map: { value: accRT.texture }, glitch: { value: 0 }, gseed: { value: 0 } };
const outMat = new THREE.ShaderMaterial({ uniforms: outU, depthTest: false, depthWrite: false,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float glitch, gseed; varying vec2 vU;
    float h(float x){ return fract(sin(x * 91.7 + gseed) * 43758.5453); }
    void main(){ vec2 uv = vU; float band = floor(uv.y * 34.0); float on = step(1.0 - 0.45 * glitch, h(band));
      uv.x += (h(band + 7.0) - 0.5) * 0.12 * glitch * on;
      float o = 0.012 * glitch;
      vec3 c = vec3(texture2D(map, uv + vec2(o, 0.)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(o, 0.)).b);
      c = mix(c, c * vec3(0.7, 1.15, 1.25), 0.4 * glitch * on);
      gl_FragColor = vec4(c, 1.0); }` });
const quadScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), accMat); quad.frustumCulled = false; quadScene.add(quad);

// ---------- build ----------
const actors = [], byId = {}, heroes = {}, props = {};
let fx, poofs, ground = () => 0;
let simT = -1; const DT = 1 / 120;
const pixTex = c => { const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
const lam = (tex, o = {}) => new THREE.MeshLambertMaterial({ map: tex, ...o });
const shadow = m => { m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };
const box = (w, h, d, mat, x = 0, y = 0, z = 0, parent = null) => { const m = shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x, y, z); if (parent) parent.add(m); return m; };
async function skinCanvas(name, face) {
  const img = await loadImg(`tex/skins/${name}.png`), c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  for (const [x, y, w, h, col] of LAYOUTS[face].erase || []) { g.fillStyle = col; g.fillRect(x, y, w, h); }
  return c;
}
const canvasTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };

// 3D value noise (seamless on a sphere) for the pixel planet maps
function noise3(seed) {
  const R = rng(seed), perm = Array.from({ length: 512 }, () => R());
  const hsh = (x, y, z) => perm[((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 511];
  const sm = x => x * x * (3 - 2 * x);
  const n = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z);
    let a = 0; for (let i = 0; i < 8; i++) { const dx = i & 1, dy = (i >> 1) & 1, dz = i >> 2; a += hsh(X + dx, Y + dy, Z + dz) * (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w); } return a; };
  return (x, y, z, oct = 4) => { let s = 0, f = 1, amp = 0.5; for (let i = 0; i < oct; i++) { s += amp * n(x * f, y * f, z * f); f *= 2; amp *= 0.5; } return s / (1 - Math.pow(0.5, oct)); };
}
function planetCanvas(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const lon = (x + 0.5) / w * PI * 2, lat = PI / 2 - (y + 0.5) / h * PI, p = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
    const col = fn(p, lat, x, y), i = (y * w + x) * 4; d.data[i] = col[0]; d.data[i + 1] = col[1]; d.data[i + 2] = col[2]; d.data[i + 3] = col[3] ?? 255;
  }
  g.putImageData(d, 0, 0); return c;
}
const hexA = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
function earthMaps(res = 1) {
  const n = noise3(5), m = noise3(11), w = 128 * res, h = 64 * res;
  const surf = planetCanvas(w, h, (p, lat) => {
    const e = n(p[0] * 2.2 + 3, p[1] * 2.2, p[2] * 2.2, 5) + 0.12 * Math.sin(lat * 3);
    if (Math.abs(lat) > 1.28) return hexA(0xf4f8fb);
    if (e < 0.5) return hexA(e < 0.4 ? 0x2a4fb8 : 0x3a68d0);
    const k = m(p[0] * 5, p[1] * 5, p[2] * 5, 3);
    if (Math.abs(lat) < 0.42 && k > 0.55) return hexA(0xd9c17a);          // desert belt
    if (e > 0.66) return hexA(0x7d7d7d);
    return hexA(k > 0.5 ? 0x4f9a33 : 0x5fae3e);
  });
  const n23 = noise3(23), cl = planetCanvas(w, h, p => { const c = n23(p[0] * 3.3, p[1] * 3.3, p[2] * 3.3, 4); return c > 0.58 ? [255, 255, 255, 230] : [0, 0, 0, 0]; });
  return { surf, cl };
}
const PL_COL = {
  mercury: (p, lat, n) => hexA(n(p[0] * 6, p[1] * 6, p[2] * 6) > 0.55 ? 0x6b6763 : 0x8c8781),
  venus: (p, lat, n) => hexA(n(p[0] * 3 + lat, p[1] * 3, p[2] * 3) > 0.5 ? 0xe3c47a : 0xcfa85c),
  mars: (p, lat, n) => Math.abs(lat) > 1.3 ? hexA(0xf0e6e0) : hexA(n(p[0] * 4, p[1] * 4, p[2] * 4) > 0.55 ? 0x9a3f22 : 0xc2562c),
  jupiter: (p, lat, n) => { const b = Math.sin(lat * 11 + n(p[0] * 3, p[1] * 3, p[2] * 3) * 1.6); const spot = Math.hypot(lat + 0.36, Math.atan2(p[2], p[0]) - 1.0) < 0.22;
    return hexA(spot ? 0xb4452a : b > 0.35 ? 0xd9b48a : b > -0.3 ? 0xc0855a : 0xeedcc2); },
  saturn: (p, lat, n) => hexA(Math.sin(lat * 9 + n(p[0] * 2, p[1] * 2, p[2] * 2)) > 0 ? 0xe6d29a : 0xcdb27a),
  uranus: (p, lat) => hexA(Math.sin(lat * 6) > 0.6 ? 0x9fe3e6 : 0x86d3d9),
  neptune: (p, lat, n) => hexA(n(p[0] * 3, p[1] * 3, p[2] * 3) > 0.62 ? 0x5a7ef0 : Math.sin(lat * 5) > 0.7 ? 0x3a56c8 : 0x3e64de),
  pluto: (p, lat, n) => hexA(n(p[0] * 5, p[1] * 5, p[2] * 5) > 0.55 ? 0xe9d8c0 : 0xa8907a),
  sun: (p, lat, n) => { const k = n(p[0] * 5, p[1] * 5, p[2] * 5, 3); return hexA(k > 0.62 ? 0xfff6b0 : k > 0.45 ? 0xffd34a : 0xffa928); },
};
function glowSprite(col, inner = 0.0) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(inner, col); gr.addColorStop(0.35, col.replace(/[\d.]+\)$/, '0.35)')); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
}
function atmosphere(r, col, power = 2.6, k = 1.0) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(col) }, k: { value: k } }, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false,
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), ${power.toFixed(2)}); gl_FragColor = vec4(col * f * k, 1.0); }` }));
}

async function build() {
  const TX = await loadBlockTextures();
  const L = async n => { const t = texFrom(await loadImg(`tex/${n}.png`)); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
  const tx = {}; for (const n of ['red_wool', 'white_wool', 'oak_planks', 'spruce_planks']) tx[n] = await L(n);

  // ================= V: the village =================
  const world = new World(); const Vw = S.buildVillage(world);
  G.V.add(world.build(TX)); G.V.add(plants(Vw.plants, TX));
  ground = (x, z) => (world.get(Math.floor(x), -1, Math.floor(z)) === 'path' ? -1 / 16 : 0);
  const spruce = lam(TX.spruce_planks);
  const stairG = boxMesh([[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0.5, 1, 1, 1]], spruce).geometry; stairG.translate(-0.5, -0.5, -0.5);
  const roofI = new THREE.InstancedMesh(stairG, spruce, Vw.stairs.length), ridgeI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), spruce, Vw.ridges.length), o = new THREE.Object3D();
  const roofM = Vw.stairs.map(([x, y, z, dir]) => { o.position.set(x + 0.5, y + 0.5, z + 0.5); o.rotation.set(0, dir > 0 ? 0 : PI, 0); o.scale.setScalar(1); o.updateMatrix(); return o.matrix.clone(); });
  const ridgeM = Vw.ridges.map(([x, y, z]) => { o.position.set(x + 0.5, y + 0.5, z + 0.5); o.rotation.set(0, 0, 0); o.updateMatrix(); return o.matrix.clone(); });
  roofM.forEach((m, i) => roofI.setMatrixAt(i, m)); ridgeM.forEach((m, i) => ridgeI.setMatrixAt(i, m));
  for (const m of [roofI, ridgeI]) { m.castShadow = m.receiveShadow = true; G.V.add(m); }
  props.roof = { roofI, ridgeI, roofM, ridgeM, stairs: Vw.stairs, ridges: Vw.ridges, brk: null };
  const dmB = lam(TX.oak_door_bottom, { alphaTest: 0.5, side: THREE.DoubleSide }), dmT = lam(TX.oak_door_top, { alphaTest: 0.5, side: THREE.DoubleSide });
  for (const d of Vw.doors) for (const [y, m] of [[0.5, dmB], [1.5, dmT]]) box(3 / 16, 1, 1, m, d.x, y, d.zc + 0.5, G.V);
  { const TEX = { cobble: TX.cobblestone, planks: TX.oak_planks, log: TX.oak_log, strip: TX.stripped_oak_log, glass: TX.glass }, byId = {};
    for (const b of Vw.home) (byId[b[3]] ||= []).push(b);
    props.home = [];
    for (const [id, list] of Object.entries(byId)) {
      const mat = lam(TEX[id], id === 'glass' ? { alphaTest: 0.5, side: THREE.DoubleSide } : {}), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length);
      im.castShadow = im.receiveShadow = true; G.V.add(im);
      list.forEach(([x, y, z], i) => { o.position.set(x + 0.5, y + 0.5, z + 0.5); o.rotation.set(0, 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      props.home.push({ id, im, list, mats: list.map(([x, y, z]) => { o.position.set(x + 0.5, y + 0.5, z + 0.5); o.updateMatrix(); return o.matrix.clone(); }) });
    }
    const g = new THREE.Group(); g.position.set(S.DOOR.hinge[0], 0, S.DOOR.hinge[1]);
    props.doorPanels = [[0.5, dmB], [1.5, dmT]].map(([y, m]) => box(3 / 16, 1, 1, m, -3 / 32, y, -0.5, g));
    G.V.add(g); props.door = g;
    props.room = new THREE.PointLight(0xffd9a8, 0, 6.5, 1.2); props.room.position.set(7.2, 2.6, 0.3); scene.add(props.room); }
  // the bed (vanilla-style: oak frame, red blanket, white pillow) on the grass by the house
  { const g = new THREE.Group(), mR = lam(tx.red_wool), mW = lam(tx.white_wool), mP = lam(tx.oak_planks), b = S.BED;
    box(1, 0.2, 2, mP, b.x + 0.5, 0.1 + 3 / 16, (b.z0 + b.z1) / 2, g);
    for (const [x, z] of [[0.09, 0.09], [0.91, 0.09], [0.09, 1.91], [0.91, 1.91]]) box(0.18, 3 / 16, 0.18, mP, b.x + x, 3 / 32, b.z0 + z, g);
    box(1, 0.2, 1.45, mR, b.x + 0.5, b.top - 0.1 + 0.002, b.z0 + 0.55 + 0.725, g); box(1, 0.2, 0.55, mW, b.x + 0.5, b.top - 0.1, b.z0 + 0.275, g);
    G.V.add(g); }
  // high flat clouds
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.88, depthWrite: false });
  { const r = rng(3); for (let i = 0; i < 90; i++) { const w = 12 + Math.floor(r() * 5) * 6, d = 12 + Math.floor(r() * 5) * 6; const m = new THREE.Mesh(new THREE.BoxGeometry(w, 5, d), cloudMat);
    m.position.set(Math.round((r() * 2 - 1) * 420 / 6) * 6, 110 + Math.floor(r() * 2) * 6, Math.round((r() * 2 - 1) * 420 / 6) * 6); G.V.add(m); } }

  // ================= M: the mountains (blocks x MTN_S) =================
  { const mw = new World(); S.buildMountains(mw); const g = mw.build(TX); g.scale.setScalar(S.MTN_S); G.M.add(g);
    // clouds that spawn round his head (popped in at the cue times; positions relative to the head in units of H)
    const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555a60 }), R = rng(31);
    props.puffClouds = [];
    for (let i = 0; i < 16; i++) { const a = R() * PI * 2, rr = 0.2 + R() * 0.28, w = 0.07 + R() * 0.09, d = 0.05 + R() * 0.08;
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), cm); m.userData = { a, rr, y: -0.12 + R() * 0.13, w, d, t0: 20.85 + (i % 4) * 0.25 + R() * 0.1, sp: 0.1 + R() * 0.15 }; scene.add(m); props.puffClouds.push(m); }
    // a far cloud deck for scale
    const cmat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
    for (let i = 0; i < 70; i++) { const w = 60 + Math.floor(R() * 4) * 40, d = 60 + Math.floor(R() * 4) * 40; const m = new THREE.Mesh(new THREE.BoxGeometry(w, 18, d), cmat);
      const a = PI + R() * PI, r = 700 + R() * 1800; m.position.set(Math.cos(a) * r, 420 + R() * 40, Math.sin(a) * r); G.M.add(m); } }   // only behind him: the locked-off camera (+z) never flies through the deck

  // ================= E: the Earth =================
  { const em = earthMaps(1), g = new THREE.Group();
    const e = new THREE.Mesh(new THREE.SphereGeometry(S.EARTH_R, 96, 48), lam(pixTex(em.surf))); e.receiveShadow = false;
    const cl = new THREE.Mesh(new THREE.SphereGeometry(S.EARTH_R * 1.012, 96, 48), lam(pixTex(em.cl), { transparent: true, alphaTest: 0.5 }));
    const atm = atmosphere(S.EARTH_R * 1.07, 0x5aa0ff, 2.2, 1.3);
    const tiltG = new THREE.Group(); tiltG.add(e, cl); tiltG.rotation.set(1.05, 0.4, 0); g.add(tiltG, atm); g.position.set(...S.EP); G.E.add(g); props.earth = { g, e, cl, atm, tiltG };
    // the moon, off to the side
    const moon = new THREE.Mesh(new THREE.SphereGeometry(27, 48, 24), lam(pixTex(planetCanvas(64, 32, ((n4) => p => hexA(n4(p[0] * 5, p[1] * 5, p[2] * 5) > 0.55 ? 0x8f8f8f : 0xc4c4c4))(noise3(4))))));
    moon.position.set(S.EP[0] - 520, S.EP[1] + 160, S.EP[2] - 700); G.E.add(moon); }

  // ================= SS: the solar system =================
  { const sunM = new THREE.Mesh(new THREE.SphereGeometry(S.SUN_R, 64, 32), new THREE.MeshBasicMaterial({ map: pixTex(planetCanvas(64, 32, ((n8) => (p, lat) => PL_COL.sun(p, lat, n8))(noise3(8)))), fog: false }));
    const glow = glowSprite('rgba(255,190,80,1)'); glow.scale.setScalar(S.SUN_R * 6); G.SS.add(sunM, glow); props.sun = sunM;
    props.planets = {};
    for (const [name, orb, r, a] of S.PLANETS) {
      const n = noise3(name.length * 13), mat = name === 'earth' ? lam(pixTex(earthMaps(0.5).surf)) : lam(pixTex(planetCanvas(64, 32, (p, lat) => PL_COL[name](p, lat, n))));
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), mat), g = new THREE.Group(); g.add(m);
      if (name === 'saturn') {   // the donut: pixel bands, radial uv
        const rg = new THREE.RingGeometry(r * 1.35, r * 2.25, 96, 1), pos = rg.attributes.position, uv = rg.attributes.uv;
        for (let i = 0; i < pos.count; i++) { const rr = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (rr - r * 1.35) / (r * 0.9), 0.5); }
        const rc = pixelCanvas(['ddccbbaaabbccddeeddc'], { a: '#8a7a5a', b: '#b7a273', c: '#d8c690', d: '#efe0ae', e: '#5a4f3c' });
        const ring = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ map: pixTex(rc), side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
        ring.rotation.x = -PI / 2 + 0.42; ring.rotation.y = 0.2; g.add(ring); m.rotation.z = 0.4;
      }
      if (name === 'earth') g.add(atmosphere(r * 1.08, 0x5aa0ff, 2.2, 1.2));
      g.position.set(Math.cos(a) * orb, 0, Math.sin(a) * orb); G.SS.add(g); props.planets[name] = g;
      if (name !== 'pluto') { const pts = []; for (let k = 0; k <= 128; k++) { const b = k / 128 * PI * 2; pts.push(V3(Math.cos(b) * orb, 0, Math.sin(b) * orb)); }
        G.SS.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x8aa0d0, transparent: true, opacity: 0.35, fog: false }))); }
    }
    props.planets.earth.userData.orbit = props.planets.earth.position.clone(); }

  // ================= G: the Milky Way =================
  { const R = rng(101), L = [];
    for (let i = 0; i < 90000; i++) {
      const core = R() < 0.18, arm = Math.floor(R() * 2), rr = core ? Math.pow(R(), 1.6) * 230 : 120 + Math.pow(R(), 0.8) * (S.GAL_R - 120);
      const th = core ? R() * PI * 2 : arm * PI + Math.log(rr / 120) / 0.32 + (R() - 0.5) * (0.55 + 140 / rr);
      const y = (R() + R() + R() - 1.5) * (core ? 70 : 22) * (1 - rr / S.GAL_R * 0.6);
      const c = core ? [1.0, 0.86, 0.6] : R() < 0.04 ? [1.0, 0.45, 0.7] : R() < 0.5 ? [0.62, 0.75, 1.0] : [0.9, 0.92, 1.0];
      const b = core ? 0.7 : 0.45 + R() * 0.4;
      L.push([Math.cos(th) * rr, y, Math.sin(th) * rr, 4 + R() * 6, c[0] * b, c[1] * b, c[2] * b, R()]);
    }
    const mat = starMat(0); mat.uniforms.minPx.value = 1.2; mat.uniforms.maxPx.value = 5;
    const gal = pointCloud(L, mat); G.G.add(gal); props.gal = gal;
    const core = glowSprite('rgba(255,215,150,1)'); core.scale.setScalar(900); G.G.add(core);
    const haze = glowSprite('rgba(120,150,255,0.55)'); haze.scale.setScalar(2600); G.G.add(haze);
    // glitter on his palms (S6): little bright sparkles that follow the hands
    const gl = []; for (let i = 0; i < 260; i++) gl.push([(R() - 0.5), R() * 0.5, (R() - 0.5), 3 + R() * 5, 1, 0.92 + 0.08 * R(), 0.8 + 0.2 * R(), R()]);
    const gm = starMat(1); props.glitter = pointCloud(gl, gm); scene.add(props.glitter); }

  // ================= U: the cosmic web =================
  { const R = rng(202), nodes = [];
    while (nodes.length < 170) { const p = [(R() * 2 - 1) * S.WEB_R, (R() * 2 - 1) * S.WEB_R, (R() * 2 - 1) * S.WEB_R]; if (Math.hypot(...p) < S.WEB_R) nodes.push(p); }
    const L = [], gauss = () => (R() + R() + R() - 1.5) / 1.5;
    const col = () => { const k = R(); return k < 0.5 ? [0.55, 0.45, 1.0] : k < 0.85 ? [0.4, 0.6, 1.0] : [1.0, 0.7, 0.45]; };
    for (const a of nodes) {
      const near = nodes.filter(b => b !== a).sort((p, q2) => Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]) - Math.hypot(q2[0] - a[0], q2[1] - a[1], q2[2] - a[2])).slice(0, 3);
      for (const b of near) { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.floor(d / 9);
        for (let i = 0; i < n; i++) { const u = R(), w = 55 * (0.4 + 0.6 * Math.sin(PI * u)), c = col(), br = 0.35 + 0.35 * R();
          L.push([lerp(a[0], b[0], u) + gauss() * w, lerp(a[1], b[1], u) + gauss() * w, lerp(a[2], b[2], u) + gauss() * w, 14 + R() * 12, c[0] * br, c[1] * br, c[2] * br, R()]); } }
      for (let i = 0; i < 160; i++) { const r = Math.pow(R(), 2) * 120; L.push([a[0] + gauss() * r, a[1] + gauss() * r, a[2] + gauss() * r, 18 + R() * 14, 1.0, 0.85, 0.65, R()]); }
    }
    const mat = starMat(0); mat.uniforms.minPx.value = 1.0; mat.uniforms.maxPx.value = 4;
    G.U.add(pointCloud(L, mat));
    G.U.add(atmosphere(S.WEB_R * 1.05, 0x6a5cff, 3.0, 0.55));
    // galaxies-as-dust in his palm (S7)
    const dl = []; for (let i = 0; i < 400; i++) { const c = col(); dl.push([(R() - 0.5) * 1.4, R() * 0.8, (R() - 0.5) * 1.4, 3 + R() * 5, c[0] * 1.6, c[1] * 1.6, c[2] * 1.6, R()]); }
    props.dust = pointCloud(dl, starMat(1)); scene.add(props.dust); }

  // ---- effects ----
  const Mt = { spruce: lam(TX.spruce_planks), planks: lam(TX.oak_planks), cobble: lam(TX.cobblestone), glass: lam(TX.glass, { alphaTest: 0.5, side: THREE.DoubleSide }), dirt: lam(TX.dirt), white: lam(TX.white_concrete) };
  fx = new Cubes(G.V, Mt, 900);
  poofs = new Poofs(scene, texFrom(await loadImg('tex/poof_atlas.png')), 2500, H);

  // ---- hero ----
  for (const h of S.HEROES) {
    const c = await skinCanvas(h.skin, h.face), tex = canvasTex(c);
    const rig = makePlayer(tex, h.slim); rig.face = makeFaceRig(rig, h.face);
    const place = t => { const p = h.place(t); return { ...p, B: [p.B[0], p.B[1] + (S.stageAt(t) === 'V' ? ground(p.B[0], p.B[2]) : 0), p.B[2]] }; };
    const spotAt = t => { const B = place(t).B; return [B[0] + 0.36, B[1] + 1.56, B[2] + 0.95]; };   // the lens, in unscaled units relative to his feet
    const sp = new Spinner(rig, { id: h.id, seed: h.seed, rot: S.NO_SPIN, place, pose: h.pose, vis: h.vis, idle: h.idle, spotAt }, END);
    scene.add(sp.outer); heroes[h.id] = sp; sp.placeF = place;
    sp.solid = []; rig.root.traverse(m => { if (m.isMesh && m.geometry.type === 'BoxGeometry' && m !== rig.thumb) sp.solid.push(m); });
    byId[h.id] = { id: h.id, pos: new THREE.Vector3(), rig: { eye: 1.62 } };
  }
  // ---- villagers ----
  for (const spec of S.CAST) {
    const vt = await villagerTexture(loadImg, spec.prof); eraseVanilla(vt, 'villager');
    const r = makeVillager(vt, { rim: spec.prof === 'farmer' }); r.face = makeFaceRig(r, 'villager'); scene.add(r.root);
    const a = new Actor(r, spec, ground); actors.push(a); byId[spec.id] = a;
  }
  // ---- parrot ----
  { const pt = texFrom(await loadImg('tex/parrot.png')); pt.minFilter = THREE.NearestFilter; pt.generateMipmaps = false;
    props.parrot = makeParrot(pt); scene.add(props.parrot.root); }

  // ---- the house can't be walked through: every HOME block, stair, ridge or door panel any part of his body touches breaks at that moment ----
  { const brk = new Map(), R = rng(13), targets = [];
    props.home.forEach((H, hi) => H.list.forEach(([x, y, z, id], i) => targets.push({ key: 'b' + hi + '_' + i, p: V3(x + 0.5, y + 0.5, z + 0.5), m: id === 'glass' ? 'glass' : id === 'cobble' ? 'cobble' : 'planks' })));
    Vw.stairs.forEach(([x, y, z, , id], i) => { if (id === 'HOME') targets.push({ key: 's' + i, p: V3(x + 0.5, y + 0.5, z + 0.5), m: 'spruce' }); });
    Vw.ridges.forEach(([x, y, z, id], i) => { if (id === 'HOME') targets.push({ key: 'r' + i, p: V3(x + 0.5, y + 0.5, z + 0.5), m: 'spruce' }); });
    targets.push({ key: 'd0', p: V3(4.1, 0.5, 0.5), m: 'planks' }, { key: 'd1', p: V3(4.1, 1.5, 0.5), m: 'planks' });
    const inv = new THREE.Matrix4(), q = new THREE.Vector3(), bb = new THREE.Box3();
    for (let t = S.SC[1]; t < S.SC[2]; t += 1 / 60) {
      heroApply(t); const sc = S.heroScale(t), mg = 0.45 / sc;   // a block goes when the body comes within ~half a block of its centre
      for (const m of heroes.NAR.solid) {
        if (!m.visible) continue; m.updateMatrixWorld(true); inv.copy(m.matrixWorld).invert(); m.geometry.computeBoundingBox(); bb.copy(m.geometry.boundingBox).expandByScalar(mg);
        for (const T0 of targets) if (!brk.has(T0.key) && bb.containsPoint(q.copy(T0.p).applyMatrix4(inv))) brk.set(T0.key, t);
      }
    }
    props.brk = brk; props.breakTimes = [];
    for (const T0 of targets) { const t0 = brk.get(T0.key); if (t0 == null) continue; props.breakTimes.push(t0);
      heroApply(t0); const c = heroes.NAR.outer.position, d = T0.p.clone().sub(V3(c.x, T0.p.y - 1.5, c.z)).normalize(), keep = R() < 0.3, x = T0.p;
      fx.add({ m: T0.m, f: ballistic({ t0, p: [x.x, x.y, x.z], v: [d.x * (3 + R() * 3) + (R() - 0.5) * 2, 2 + R() * 4, d.z * (3 + R() * 3) + (R() - 0.5) * 2], s: 0.45 + R() * 0.3, spin: [R() * 8, R() * 8, R() * 8], life: keep ? 9 : 1.6, ground: 0, keep }) });
      for (let j = 0; j < 2; j++) fx.add({ m: T0.m, f: ballistic({ t0, p: [x.x, x.y, x.z], v: [d.x * 4 + (R() - 0.5) * 4, 1 + R() * 4, d.z * 4 + (R() - 0.5) * 4], s: 0.12 + R() * 0.1, spin: [9, 7, 5], life: 1.2, ground: 0 }) });
      poofs.add(puff({ t0, at: [x.x, x.y, x.z], n: 4, radius: 0.9, up: 0.6, size: [0.5, 0.9], life: [0.5, 0.9], col: [0.78, 0.7, 0.58], seed: Math.round(t0 * 997) % 9973 }));
    }
    poofs.add(puff({ t0: T.crouch[1] - 0.15, at: [2.5, 0.2, 0.6], n: 18, radius: 2.6, up: 0.4, size: [0.45, 0.8], life: [0.5, 0.9], col: [0.78, 0.7, 0.58], seed: 6 })); }
  // pickup sparkle, cloud pops
  { heroApply(T.grab); const e = props.earth.g.position;
    poofs.add(puff({ t0: T.grab, at: [e.x, e.y, e.z], n: 26, radius: S.EARTH_R * 1.6, up: S.EARTH_R * 0.4, size: [S.EARTH_R * 0.25, S.EARTH_R * 0.45], life: [0.3, 0.6], col: [1.4, 1.4, 1.3], seed: 41, delay: 0.03 })); }

  // ---- HUD: hotbar (Earth in the selected slot) + advancement toast ----
  { const hc = document.createElement('canvas'); hc.width = 182; hc.height = 24; const g = hc.getContext('2d');
    g.fillStyle = 'rgba(20,20,20,0.72)'; g.fillRect(0, 1, 182, 22);
    for (let i = 0; i < 9; i++) { const x = 1 + i * 20; g.fillStyle = '#8b8b8b'; g.fillRect(x, 2, 20, 20); g.fillStyle = '#373737'; g.fillRect(x + 1, 3, 18, 18); g.fillStyle = '#5a5a5a'; g.fillRect(x + 2, 4, 16, 16); }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 24, 24); g.clearRect(2, 2, 20, 20); g.fillStyle = '#5a5a5a'; g.fillRect(3, 4, 18, 16);
    const ic = planetCanvas(16, 16, () => [0, 0, 0, 0]); const ig = ic.getContext('2d'), em = earthMaps(0.25).surf;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = (x - 7.5) / 7.5, dy = (y - 7.5) / 7.5; if (dx * dx + dy * dy > 1) continue;
      const lon = Math.asin(Math.max(-1, Math.min(1, dx / Math.sqrt(Math.max(1e-6, 1 - dy * dy))))), d = em.getContext('2d').getImageData(Math.floor((lon / PI + 0.5) * 16 + 8) % 32, Math.floor((dy * 0.5 + 0.5) * 15), 1, 1).data;
      const sh = 1 - 0.35 * Math.max(0, dx + dy) / 2; ig.fillStyle = `rgb(${d[0] * sh | 0},${d[1] * sh | 0},${d[2] * sh | 0})`; ig.fillRect(x, y, 1, 1); }
    g.drawImage(ic, 4, 4);
    g.fillStyle = '#ffffff'; g.font = 'bold 7px monospace'; g.textAlign = 'right'; g.fillText('1', 21, 21);
    const mH = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: pixTex(hc), transparent: true, depthTest: false }));
    const wN = 1.72; mH.scale.set(wN, wN * (24 / 182) * (W / H), 1); mH.position.set(0, -0.62, 0); mH.renderOrder = 2; ovScene.add(mH); hud.hotbar = mH; hud.hotbarS = mH.scale.clone();
    // toast: vanilla-like dark panel, item icon, yellow title, white line
    const tc = document.createElement('canvas'); tc.width = 640; tc.height = 128; const t2 = tc.getContext('2d'); t2.imageSmoothingEnabled = false;
    t2.fillStyle = '#1e1e1e'; t2.fillRect(0, 0, 640, 128); t2.fillStyle = '#5a3a8a'; t2.fillRect(0, 0, 640, 8); t2.fillRect(0, 120, 640, 8); t2.fillRect(0, 0, 8, 128); t2.fillRect(632, 0, 8, 128);
    t2.drawImage(ic, 24, 24, 80, 80);
    t2.font = 'bold 38px monospace'; t2.fillStyle = '#ffff55'; t2.fillText('Advancement Made!', 128, 56); t2.fillStyle = '#ffffff'; t2.fillText('Planet Owner', 128, 102);
    const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
    const mT = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthTest: false }));
    const wt = 1.5; mT.scale.set(wt, wt * (128 / 640) * (W / H), 1); mT.renderOrder = 2; ovScene.add(mT); hud.toast = mT; }
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false }));
    const w = 1.1; m.scale.set(w, w * (96 / 1024) * (W / H), 1); m.position.set(0, 0.8, 0); m.renderOrder = 3; ovScene.add(m); hud.height = { m, c, tx, last: '' }; }
  setTime(0);
}

const popIn = (t, t0, d = 0.22) => { if (t0 == null) return 1; const u = seg(t, t0, t0 + d); if (u <= 0) return 1e-3; const c1 = 2.2, c3 = c1 + 1; return Math.max(1e-3, 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2)); };
function hands(id, t) {
  const h = heroes[id], R = h.rig; h.outer.updateMatrixWorld(true);
  const r = R.parts.rElb.localToWorld(V3(-1 / 16, -6 / 16, 0)), l = R.parts.lElb.localToWorld(V3(1 / 16, -6 / 16, 0));
  const re = R.parts.rElb.localToWorld(V3(-1 / 16, 0, 0));
  return { r, l, re, mid: r.clone().add(l).multiplyScalar(0.5), yaw: h.yaw(t) };
}
const headOf = id => { const h = heroes[id]; if (h) { h.outer.updateMatrixWorld(true); return h.rig.parts.head.localToWorld(V3(0, 0.25, 0)); }
  const a = byId[id]; a.rig.root.updateMatrixWorld(true); return a.rig.parts.head.localToWorld(V3(0, 0.3, 0)); };
// apply the pose, then scale the whole rig about his feet
const _fv = new THREE.Vector3();
function heroApply(t) {
  const h = heroes.NAR; h.apply(t);
  const p = h.placeF(t), s = S.heroScale(t), pL = p.pL || [0, 0.75, 0];
  h.outer.scale.setScalar(s); h.outer.position.set(p.B[0], p.B[1] + (pL[1] + (p.baseY || 0)) * s, p.B[2]);
  h.rig.root.visible = true;
  if (!p.noPlant) {   // plant the lowest foot (heel or toe of either leg) on the ground: no floating or sinking in crouches and steps
    h.outer.updateMatrixWorld(true); let lo = Infinity;
    for (const k of ['rKnee', 'lKnee']) for (const z of [-2 / 16, 2 / 16]) lo = Math.min(lo, h.rig.parts[k].localToWorld(_fv.set(0, -6 / 16, z)).y);
    h.outer.position.y += p.B[1] - lo; h.outer.updateMatrixWorld(true);
  }
}

// ---------- props per frame ----------
function propsAt(t, st) {
  // roof: broken pieces of HOME vanish when the head reaches them
  { const R = props.roof, B = props.brk, zero = new THREE.Matrix4().makeScale(0, 0, 0), gone = k => B.has(k) && t >= B.get(k);
    R.stairs.forEach((s, i) => { if (s[4] === 'HOME') R.roofI.setMatrixAt(i, gone('s' + i) ? zero : R.roofM[i]); });
    R.ridges.forEach((s, i) => { if (s[3] === 'HOME') R.ridgeI.setMatrixAt(i, gone('r' + i) ? zero : R.ridgeM[i]); });
    R.roofI.instanceMatrix.needsUpdate = R.ridgeI.instanceMatrix.needsUpdate = true;
    props.home.forEach((H, hi) => { H.list.forEach((_, i) => H.im.setMatrixAt(i, gone('b' + hi + '_' + i) ? zero : H.mats[i])); H.im.instanceMatrix.needsUpdate = true; });
    props.door.rotation.y = -PI / 2 * smoother(seg(t, ...S.DOOR.open));
    props.doorPanels.forEach((m, i) => { m.visible = !gone('d' + i); });
    props.room.intensity = st === 'V' && t < 4.2 ? 2.2 : 0; }
  // clouds round his head (mountains)
  { const vis = st === 'M' && t > 20.7 && t < 22.2; const hd = vis ? headOf('NAR') : null, Hh = S.heroH(t);
    for (const m of props.puffClouds) { const u = m.userData; m.visible = vis && t >= u.t0; if (!m.visible) continue;
      const k = popIn(t, u.t0, 0.3), a = u.a + (t - u.t0) * u.sp;
      m.position.set(hd.x + Math.cos(a) * u.rr * Hh, hd.y + u.y * Hh, hd.z + Math.sin(a) * u.rr * Hh); m.scale.set(u.w * Hh * k, 0.022 * Hh * k, u.d * Hh * k); } }
  // parrot: flies in from screen right, lands on the bridge of his nose, bobs and pecks
  { const P = props.parrot, vis = st === 'M' && t >= T.parrotIn[0] - 0.4; P.root.visible = vis;
    if (vis) { const h = heroes.NAR; h.outer.updateMatrixWorld(true); const head = h.rig.parts.head, s = S.heroScale(t);
      const land = head.localToWorld(V3(0, 1.9 / 16, 4.65 / 16)), out = head.localToWorld(V3(0, 0, 1)).sub(head.localToWorld(V3(0, 0, 0))).normalize();
      const right = head.localToWorld(V3(-1, 0, 0)).sub(head.localToWorld(V3(0, 0, 0))).normalize();
      const u = smoother(seg(t, T.parrotIn[0] - 0.4, T.parrotIn[1])), from = land.clone().addScaledVector(right, 0.9 * s).addScaledVector(out, 0.35 * s).add(V3(0, 0.25 * s, 0));
      const p = from.clone().lerp(land, u).add(V3(0, Math.sin(PI * u) * 0.08 * s, 0));
      P.root.position.copy(p); P.root.scale.setScalar(0.15 * s);
      P.root.rotation.set(0, Math.atan2(out.x, out.z) + (1 - u) * 1.2, 0);
      for (const k in P.parts) { P.parts[k].position.copy(P.rest[k]); P.parts[k].rotation.copy(P.restR[k]); }
      const flying = t < T.parrotIn[1] + 0.05, fl = flying ? Math.sin(t * 46) : 0;
      P.parts.lWing.rotation.z = flying ? -0.9 - 0.8 * fl : 0; P.parts.rWing.rotation.z = flying ? 0.9 + 0.8 * fl : 0;
      if (flying) { P.parts.lLeg.rotation.x = P.parts.rLeg.rotation.x = 0.9; P.parts.body.rotation.x = 0.9; }
      const pk = t > 23.5 ? Math.max(0, Math.sin((t - 23.5) * 9)) * (t < 24.3 ? 1 : 0) : 0;
      P.parts.head.rotation.x = 0.6 * pk + 0.06 * Math.sin(t * 2.3); P.parts.head.rotation.y = 0.3 * Math.sin(t * 1.4) * (1 - pk); } }
  // Earth: on its spot until he grabs it, then rides in his right fist (in front of the knuckles)
  { const E = props.earth; if (st === 'E') { const k = smoother(seg(t, T.grab - 0.05, T.grab + 0.25));
      if (k > 0) { const hh = hands('NAR', t), dir = hh.r.clone().sub(hh.re).normalize(); const held = hh.r.clone().addScaledVector(dir, S.EARTH_R * 0.92);
        E.g.position.copy(V3(...S.EP).lerp(held, k)); } else E.g.position.set(...S.EP);
      E.g.rotation.y = 0.12 * Math.max(0, t - T.grab); E.cl.rotation.y = t * 0.02; props.earthPos = E.g.position.clone(); } }
  // solar system: the Earth stays in his hand; planets spin slowly; the Sun lights his face from below
  if (st === 'SS') { const hh = hands('NAR', t), dir = hh.r.clone().sub(hh.re).normalize(), e = props.planets.earth;
    e.position.copy(hh.r).addScaledVector(dir, 6.5); for (const g of Object.values(props.planets)) g.children[0].rotation.y = t * 0.3;
    sunGlowLight.position.set(0, 0, 0); sunGlowLight.intensity = 3.2; sunGlowLight.color.set(0xffc46a); }
  // glitter / dust in his palms
  { const gv = st === 'G' && t > 47.7 && t < 49.8, dv = st === 'U' && t > 58.0 && t < 59.6, Hh = S.heroH(t);
    props.glitter.visible = gv; props.dust.visible = dv;
    if (gv || dv) { const hh = hands('NAR', t), at = gv ? hh.mid : hh.r, P = gv ? props.glitter : props.dust;
      P.position.copy(at).add(V3(0, Hh * 0.008, 0)); P.scale.setScalar(Hh * (gv ? 0.13 : 0.09)); P.material.uniforms.uT.value = t * 3; } }
  props.gal.material.uniforms.uT.value = t;
}

// ---------- sim + per-time state ----------
function resetSim() { simT = 0; for (const a of actors) a.reset(); updShim(0); for (const a of actors) a.step(0, DT, byId); }
function updShim(t) { const B = heroes.NAR.pos(t); byId.NAR.pos.set(B[0], B[1], B[2]); }
function simTo(t) {
  if (simT < 0 || t < simT - 1e-9) resetSim();
  while (simT + DT <= t + 1e-9) { simT += DT; updShim(simT); for (const a of actors) a.step(simT, DT, byId); }
}
function shotAt(t) { return SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1]; }
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

function setTime(t) {
  const st = S.stageAt(t);
  for (const k in G) G[k].visible = k === st;
  if (st === 'V') simTo(Math.min(t, S.SC[2]));
  for (const a of actors) { a.apply(t); a.rig.root.visible = st === 'V' && a.visible(t); }
  heroApply(t);
  propsAt(t, st);
  const sh = shotAt(t), Hh = S.heroH(t);
  const ctx = { H: Hh, B: () => heroes.NAR.placeF(t).B.slice(),
    head: id => headOf(id).toArray(), hand: w => { const hh = hands('NAR', t); return (w === 'l' ? hh.l : hh.r).toArray(); },
    prop: id => id === 'earth' ? props.earthPos.toArray() : props.planets && props.planets[id] ? props.planets[id].position.toArray() : [0, 1, 0] };
  const c = window.CAMO ? window.CAMO(t, ctx) : sh.cam(t, ctx);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.near = c.near || 0.03; camera.far = c.far || 2500; camera.updateProjectionMatrix();
  const sk = sh.shakeT ? sh.shakeT(t) : 0, n = (sh.shake + sk * 0.05) * 0.01, tt = t * (sk > 0.05 ? 3.2 : 0.9), look = new THREE.Vector3(...c.look), dist = camera.position.distanceTo(look);
  look.x += (Math.sin(tt * 1.3 + 1) + 0.5 * Math.sin(tt * 2.9) + 0.2 * Math.sin(tt * 7)) * n * dist * 0.5;
  look.y += (Math.sin(tt * 1.1 + 2) + 0.5 * Math.sin(tt * 3.3 + 1) + 0.2 * Math.sin(tt * 9)) * n * dist * 0.35;
  camera.up.set(Math.sin(tt * 0.8) * n * 0.3, 1, 0).normalize(); camera.lookAt(look);
  camera.updateMatrixWorld();
  poofs.setCamera(camera);
  const sd = look_(t, st, sh);
  // key light: in space the Sun sits off to the upper right of the camera (the solar stage lights from the Sun itself)
  const focus = st === 'SS' ? V3(...S.HERO_SS).add(V3(0, Hh * 0.5, 0)) : look.clone();
  const ext = st === 'V' ? 22 + 40 * (sh.wide || 0) : st === 'M' ? Math.min(2500, Math.max(300, Hh * 0.9)) : Hh;
  sun.target.position.copy(focus); if (st === 'V' || st === 'M') sun.target.position.y = 0;
  if (st === 'SS') sun.position.set(0, 0, 0); else sun.position.copy(sun.target.position).addScaledVector(SPACE[st] ? V3(0.6, 0.55, 0.58).normalize() : sd, ext * 3);
  Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: ext * 0.05, far: ext * 7 }); sun.shadow.camera.updateProjectionMatrix();
  camLight.position.copy(camera.position); camLight.target.position.copy(look);
  fill.position.copy(camera.position); const fl = sh.fill || [0.5, 7]; fill.intensity = st === 'V' ? fl[0] : 0; fill.distance = fl[1];
  const camL = camera.position; fx.update(t, [camL.x, camL.y, camL.z, 0.5]); poofs.update(t);
  poofs.u.fogColor.value.copy(scene.fog.color); poofs.u.fogNear.value = scene.fog.near; poofs.u.fogFar.value = scene.fog.far;
  for (const p of [props.gal, props.glitter, props.dust]) p.material.uniforms.scale.value = H / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  G.U.children[0].material.uniforms.scale.value = H / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  bgStars.material.uniforms.uT.value = t;
}

// HUD + overlay values for time t
function hudAt(t) {
  { const Hh = hud.height, txt = 'HEIGHT: ' + S.fmtHeight(S.heightM(t));
    if (txt !== Hh.last) { const g = Hh.c.getContext('2d'); g.clearRect(0, 0, 1024, 96); g.font = 'bold 52px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(0,0,0,0.38)'; const wd = g.measureText(txt).width + 44; g.fillRect(512 - wd / 2, 10, wd, 76);
      g.fillStyle = '#3f3f3f'; g.fillText(txt, 516, 52); g.fillStyle = '#ffffff'; g.fillText(txt, 512, 48); Hh.tx.needsUpdate = true; Hh.last = txt; } }
  { const a = T.hotbar[0], b = T.hotbar[1], on = t >= a && t < b + 0.25; hud.hotbar.visible = on;
    const k = popIn(t, a, 0.25) * (t > b ? Math.max(1e-3, 1 - seg(t, b, b + 0.25)) : 1); hud.hotbar.scale.set(hud.hotbarS.x * k, hud.hotbarS.y * k, 1); }
  { const t0 = T.toast, on = t >= t0 && t < t0 + 1.55; hud.toast.visible = on;
    const k = smoother(seg(t, t0, t0 + 0.25)) * (1 - smoother(seg(t, t0 + 1.25, t0 + 1.55))); hud.toast.position.set(1 - hud.toast.scale.x / 2 + (1 - k) * hud.toast.scale.x + 0.02, 0.62, 0); }
}
const FLASH = [[S.SC[3], 0.9], [S.SC[4], 0.75], [S.SC[5], 0.75], [S.SC[6], 0.85], [T.roof, 0.25], [T.glitch[0], 0.4]];

function render1(t) { setTime(t); renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera); }
const SHUT = 0.5 / FPS;
window.renderFrame = (f) => {
  const t = f / FPS;
  if (t >= BLACK_AT) { renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1); renderer.clear(); return; }   // hard cut to black
  const sh = shotAt(t), K = sh.blur || 2;
  const gl = t >= T.glitch[0] && t < T.glitch[1] ? Math.pow(1 - seg(t, T.glitch[0], T.glitch[1]), 0.7) * (0.6 + 0.4 * Math.abs(Math.sin(t * 37))) : 0;
  outU.glitch.value = gl; outU.gseed.value = Math.floor(t * 24) * 1.37;
  if (K === 1 && gl === 0) render1(t);
  else {
    renderer.setRenderTarget(accRT); renderer.setClearColor(0x000000, 1); renderer.clear();
    for (let k = 0; k < K; k++) {
      render1(t + ((k + 0.5) / K - 0.5) * SHUT);
      renderer.copyFramebufferToTexture(fbTex); renderer.setRenderTarget(accRT); quad.material = accMat; accU.w.value = 1 / K; renderer.render(quadScene, ovCam);
    }
    renderer.setRenderTarget(null); renderer.clear(); quad.material = outMat; renderer.render(quadScene, ovCam);
  }
  ovU.fade.value = t < 0.4 ? 1 - t / 0.4 : 0;
  ovU.vig.value = SPACE[S.stageAt(t)] ? 0.3 : 0.22;
  ovU.flash.value = FLASH.reduce((m, [t0, a]) => Math.max(m, t >= t0 ? Math.exp(-(t - t0) / 0.12) * a : 0), 0);
  ovU.seed.value = (f * 0.6180339) % 1 * 100;
  hudAt(t);
  renderer.render(ovScene, ovCam);
};
window.grab = (qq) => canvas.toDataURL('image/jpeg', qq);
window.TOTAL_FRAMES = TOTAL_FRAMES; window.RES = { W, H };
window.debugAt = t => { setTime(t); return { st: S.stageAt(t), H: +S.heroH(t).toFixed(2), head: headOf('NAR').toArray().map(v => +v.toFixed(2)), hands: hands('NAR', t).r.toArray().map(v => +v.toFixed(2)), cam: camera.position.toArray().map(v => +v.toFixed(2)) }; };
window.collectEvents = () => {
  simTo(S.SC[2]);
  const steps = actors.flatMap(a => a.events.map(e => ({ ...e, kind: a.spec.kind })));
  const bt = [...props.breakTimes].sort((a, b) => a - b), brs = [];
  for (const x of bt) { const last = brs[brs.length - 1]; if (last && x - last.t < 0.12) last.n++; else brs.push({ t: x, k: 'break', n: 1 }); }
  return { steps, sfx: [...S.SFX, ...brs.map(b => ({ t: b.t, k: 'break', g: Math.min(1, 0.35 + 0.08 * b.n) }))], vo: S.VO, end: END, black: BLACK_AT, sc: S.SC };
};
window.READY = build().then(() => { window.renderFrame(0); return true; }).catch(e => { console.error('build failed', e.stack || e); throw e; });
