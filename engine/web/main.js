import * as THREE from './vendor/three.module.js';
import { World, loadBlockTextures, boxMesh, plants, loadImg, texFrom } from './world.js';
import { makePlayer, makeVillager, makeChicken, makeGolem, villagerTexture } from './rig.js';
import { Actor, makeTrack } from './anim.js';
import { makeFaceRig, eraseVanilla, LAYOUTS } from './face.js';
import { Spinner, Chicken } from './spin.js';
import { Cubes, Poofs, ballistic, burst, puff, itemMesh, pixelCanvas, rng, sst, smoother } from './fx.js';
import * as S from './story.js';

const { FPS, END, TOTAL_FRAMES, SHOTS, T, GOLD, DUSK } = S;
const q = new URLSearchParams(location.search), W = +q.get('w') || S.RES.W, H = +q.get('h') || S.RES.H, PI = Math.PI;
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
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
const worldRoot = new THREE.Group(); scene.add(worldRoot);

// ---------- sky: clear day -> (hard cut) golden hour -> dusk ----------
const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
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
const sunQuad = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false, depthWrite: false, transparent: true }));
sunQuad.frustumCulled = false; scene.add(sunQuad);
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.88, depthWrite: false });
{ const r = rng(3); for (let i = 0; i < 90; i++) { const w = 12 + Math.floor(r() * 5) * 6, d = 12 + Math.floor(r() * 5) * 6; const m = new THREE.Mesh(new THREE.BoxGeometry(w, 5, d), cloudMat);
  m.position.set(Math.round((r() * 2 - 1) * 420 / 6) * 6, 110 + Math.floor(r() * 2) * 6, Math.round((r() * 2 - 1) * 420 / 6) * 6); scene.add(m); } }

const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x8c7a5c, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dc, 2.5); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const fill = new THREE.PointLight(0xfff4e6, 0, 7, 1); scene.add(fill);
// interior: monitor glow (no shadows -> short range), router LED, daylight spill through the open door, window glow for the ending
const monLight = new THREE.PointLight(0x9cc8ff, 0, 4.6, 1.2); monLight.position.set(-2.5, 1.5, -1.1); scene.add(monLight);
const ledLight = new THREE.PointLight(0x55ff66, 0, 1.3, 1.5); ledLight.position.set(S.ROUTER[0], S.ROUTER[1] + 0.15, S.ROUTER[2] + 0.25); scene.add(ledLight);
const spill = new THREE.PointLight(0xfff0d0, 0, 4.2, 1.2); spill.position.set(-0.35, 1.45, 0.5); scene.add(spill);
const winGlow = new THREE.PointLight(0x7fb0ff, 0, 4.5, 1.1); winGlow.position.set(-1.2, 1.6, 2.4); scene.add(winGlow);

const C = h => new THREE.Color(h);
const mixC = (a, b, s) => C(a).lerp(C(b), s);
const dirOf = (az, elDeg) => { const el = THREE.MathUtils.degToRad(elDeg); return V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); };
const AZ_DAY = 1.1, AZ_SET = Math.atan2(S.SUNSET_DIR[0], S.SUNSET_DIR[1]);
function sky_(t, dark) {
  let sd;
  if (t < GOLD) {
    sd = dirOf(AZ_DAY, 52);
    skyU.top.value.set(0x5b8ee6); skyU.mid.value.set(0x8db6f2); skyU.hor.value.set(0xcfe2f7); skyU.sunCol.value.set(0xfff1cc);
    hemi.color.set(0xcfe3ff); hemi.groundColor.set(0x8c7a5c); hemi.intensity = 1.15; sun.intensity = 2.5; sun.color.set(0xfff2dc);
    renderer.toneMappingExposure = 1.0; sunQuad.material.color.set(0xfff6d8); sunQuad.scale.setScalar(1);
    cloudMat.color.set(0xffffff); scene.fog.near = 70; scene.fog.far = 260;
  } else {
    const u = sst(seg(t, DUSK, END));                      // golden hour (S5) -> dusk (end of S6)
    sd = dirOf(AZ_SET, 9.5 - 9 * u);
    skyU.top.value.copy(mixC(0x3f63b0, 0x23306a, u)); skyU.mid.value.copy(mixC(0xe9a46c, 0x8a5a7e, u)); skyU.hor.value.copy(mixC(0xffb468, 0xff8456, u));
    skyU.sunCol.value.copy(mixC(0xffa040, 0xff5a28, u));
    hemi.color.copy(mixC(0xffcf9e, 0x9a80aa, u)); hemi.groundColor.copy(mixC(0x5a4038, 0x2a2028, u)); hemi.intensity = 1.05 + 0.1 * u;
    sun.intensity = 2.5 * (1 - 0.45 * u); sun.color.copy(mixC(0xffb27a, 0xff9060, u));
    renderer.toneMappingExposure = 1.0 + 0.12 * u; sunQuad.material.color.copy(mixC(0xffc070, 0xff7040, u)).multiplyScalar(2.6); sunQuad.scale.setScalar(1.6);
    cloudMat.color.copy(mixC(0xffd0aa, 0xc28296, u)); scene.fog.near = 60; scene.fog.far = 230;
  }
  if (dark) { hemi.intensity *= 0.4; sun.intensity *= 0.5; }
  skyU.sunDir.value.copy(sd);
  sunQuad.position.copy(camera.position).addScaledVector(sd, 1500); sunQuad.lookAt(camera.position);
  sun.position.copy(sun.target.position).addScaledVector(sd, 150);
  scene.fog.color.copy(skyU.hor.value);
}

// ---------- overlay: vignette, grain, fades, flashbang ----------
const ovU = { vig: { value: 0.22 }, fade: { value: 0 }, seed: { value: 0 }, flash: { value: 0 }, flashCol: { value: new THREE.Color(1, 0.98, 0.9) } };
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

// ---------- motion blur ----------
const fbTex = new THREE.FramebufferTexture(W, H);
const accRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
const accU = { map: { value: fbTex }, w: { value: 1 } };
const accMat = new THREE.ShaderMaterial({ uniforms: accU, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float w; varying vec2 vU; void main(){ gl_FragColor = vec4(texture2D(map, vU).rgb * w, 1.0); }` });
const outMat = new THREE.ShaderMaterial({ uniforms: { map: { value: accRT.texture } }, depthTest: false, depthWrite: false,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vU; void main(){ gl_FragColor = vec4(texture2D(map, vU).rgb, 1.0); }` });
const quadScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), accMat); quad.frustumCulled = false; quadScene.add(quad);

// ---------- build ----------
const actors = [], byId = {}, heroes = {}, chickens = [], props = {};
let fx, poofs, ground;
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

// pixel-art screens (no letters): a blocky game, a chat of coloured bars, a stats graph
function screenCanvas(kind) {
  const P = { k: '#0b0f1a', s: '#5aa0ff', S: '#8fc4ff', g: '#3fae3a', G: '#2c7a29', d: '#7a5230', p: '#e8c07a', r: '#e0303a', w: '#f0f0f0', y: '#f4d03f', b: '#2b3b6a', B: '#3f5aa8', m: '#d04ad8', c: '#30d0c8' };
  const rows = [];
  for (let y = 0; y < 12; y++) {
    let r = '';
    for (let x = 0; x < 20; x++) {
      if (kind === 0) {   // game: sky, sun, hills, a little player and hearts
        if (y === 0 && x < 6) r += x % 2 ? 'r' : 'k';
        else if (y < 6) r += (x === 15 || x === 16) && (y === 2 || y === 3) ? 'y' : y < 3 ? 'S' : 's';
        else if (y === 6) r += x < 7 || x > 13 ? 'g' : 's';
        else if (y === 7) r += 'g';
        else r += (x + y) % 5 === 0 ? 'G' : 'd';
        if (y >= 4 && y <= 6 && x === 9) r = r.slice(0, -1) + (y === 4 ? 'p' : 'c');
      } else if (kind === 1) {   // chat: coloured rows of "text" bars
        const len = [14, 9, 17, 6, 12, 15, 8, 13, 10, 16, 7, 11][y];
        r += x === 0 ? 'k' : x === 1 ? 'mcy'[y % 3] : x < len ? (x % 4 === 0 ? 'k' : 'w') : 'k';
      } else {   // stats: bars + a jagged graph
        const hgt = [3, 5, 4, 7, 6, 9, 8, 10, 7, 11, 9, 10, 6, 8, 11, 9, 10, 8, 11, 10][x];
        r += 11 - y < hgt ? (x % 3 === 0 ? 'B' : 'b') : y === 0 ? 'k' : (x * 7 + y * 3) % 11 === 0 ? 'c' : 'k';
      }
    }
    rows.push(r);
  }
  return pixelCanvas(rows, P);
}

async function build() {
  const TX = await loadBlockTextures();
  const L = async n => { const t = texFrom(await loadImg(`tex/${n}.png`)); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
  const tx = {}; for (const n of ['oak_planks', 'spruce_planks', 'spruce_log', 'black_concrete', 'gray_concrete', 'light_gray_concrete', 'white_concrete', 'blue_concrete', 'red_concrete',
    'iron_block', 'black_wool', 'red_wool', 'gray_wool', 'coal_block', 'glass', 'cobweb', 'paper', 'oak_log', 'smooth_stone', 'redstone_lamp_on'])
    tx[n] = await L(n);
  const world = new World();
  const Vw = S.buildWorld(world);
  worldRoot.add(world.build(TX));
  worldRoot.add(plants(Vw.plants, TX));
  ground = (x, z) => (world.get(Math.floor(x), -1, Math.floor(z)) === 'path' ? -1 / 16 : 0);
  // roofs + the standard closed doors
  const spruce = lam(TX.spruce_planks);
  const stairG = boxMesh([[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0.5, 1, 1, 1]], spruce).geometry; stairG.translate(-0.5, -0.5, -0.5);
  const roofI = new THREE.InstancedMesh(stairG, spruce, Vw.stairs.length), ridgeI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), spruce, Vw.ridges.length), o = new THREE.Object3D();
  Vw.stairs.forEach(([x, y, z, dir], i) => { o.position.set(x + 0.5, y + 0.5, z + 0.5); o.rotation.set(0, dir > 0 ? 0 : PI, 0); o.updateMatrix(); roofI.setMatrixAt(i, o.matrix); });
  Vw.ridges.forEach(([x, y, z], i) => { o.position.set(x + 0.5, y + 0.5, z + 0.5); o.rotation.set(0, 0, 0); o.updateMatrix(); ridgeI.setMatrixAt(i, o.matrix); });
  for (const m of [roofI, ridgeI]) { m.castShadow = m.receiveShadow = true; worldRoot.add(m); }
  const dmB = lam(TX.oak_door_bottom, { alphaTest: 0.5, side: THREE.DoubleSide }), dmT = lam(TX.oak_door_top, { alphaTest: 0.5, side: THREE.DoubleSide });
  for (const d of Vw.doors) for (const [y, m] of [[0.5, dmB], [1.5, dmT]]) box(3 / 16, 1, 1, m, d.x, y, d.zc + 0.5, worldRoot);
  // the hero's door: pivot on the hinge (inner face of the panel at z=1), panel runs back to z=0, swings into the house
  { const g = new THREE.Group(); g.position.set(S.HINGE[0], 0, S.HINGE[1]);
    for (const [y, m] of [[0.5, dmB], [1.5, dmT]]) box(3 / 16, 1, 1, m, 3 / 32, y, -0.5, g);
    worldRoot.add(g); props.door = g; }

  // ---- effects ----
  const M = { white: lam(tx.white_concrete), dirt: lam(TX.dirt), grass: lam(TX.grass_top), gray: lam(tx.light_gray_concrete), red: lam(tx.red_concrete) };
  fx = new Cubes(worldRoot, M, 2500);
  poofs = new Poofs(worldRoot, texFrom(await loadImg('tex/poof_atlas.png')), 2500, H);

  // ---- heroes ----
  for (const h of S.HEROES) {
    const c = await skinCanvas(h.skin, h.face), tex = canvasTex(c);
    const rig = makePlayer(tex, h.slim); rig.face = makeFaceRig(rig, h.face);
    for (const m of [rig.mats.base, rig.mats.over]) m.emissive = new THREE.Color(0, 0, 0);
    const place = t => { const p = h.place(t); return { ...p, B: [p.B[0], p.B[1] + ground(p.B[0], p.B[2]), p.B[2]] }; };
    const sp = new Spinner(rig, { id: h.id, seed: h.seed, rot: h.rot || S.NO_SPIN, place, pose: h.pose, vis: h.vis, idle: h.idle, spotAt: S.LOOK[h.id] || null }, END);
    scene.add(sp.outer); heroes[h.id] = sp;
    byId[h.id] = { id: h.id, pos: new THREE.Vector3(), rig: { eye: 1.62 } };
  }
  // ---- villagers, trader, golems ----
  const golemTex = texFrom(await loadImg('tex/iron_golem.png')); golemTex.minFilter = THREE.NearestFilter; golemTex.generateMipmaps = false;
  for (const spec of S.CAST) {
    let r;
    if (spec.kind === 'golem') r = makeGolem(golemTex);
    else {
      let vt;
      if (spec.prof === 'trader') { const c = document.createElement('canvas'); c.width = c.height = 64; c.getContext('2d').drawImage(await loadImg('tex/wandering_trader.png'), 0, 0); vt = canvasTex(c); }
      else vt = await villagerTexture(loadImg, spec.prof);
      eraseVanilla(vt, 'villager');
      r = makeVillager(vt, { rim: spec.prof === 'farmer' }); r.face = makeFaceRig(r, 'villager');
    }
    scene.add(r.root);
    const a = new Actor(r, spec, ground); actors.push(a); byId[spec.id] = a;
  }
  // ---- chickens ----
  { const ct = texFrom(await loadImg('tex/chicken.png')); ct.minFilter = THREE.NearestFilter; ct.generateMipmaps = false;
    for (const c of S.CHICKENS) { const ch = new Chicken(makeChicken(ct), c); scene.add(ch.rig.root); chickens.push(ch); } }

  // ================= the gamer cave =================
  const mBlack = lam(tx.black_concrete), mGray = lam(tx.gray_concrete), mSpr = lam(tx.spruce_planks), mRed = lam(tx.red_wool), mBW = lam(tx.black_wool);
  // desk: spruce slab top on four legs
  { const D = S.DESK, g = new THREE.Group(), w = D.x1 - D.x0, d = D.z1 - D.z0;
    box(w, 0.125, d, mSpr, (D.x0 + D.x1) / 2, D.top - 0.0625, (D.z0 + D.z1) / 2, g);
    for (const x of [D.x0 + 0.12, D.x1 - 0.12]) for (const z of [D.z0 + 0.12, D.z1 - 0.12]) box(0.12, D.top - 0.125, 0.12, mSpr, x, (D.top - 0.125) / 2, z, g);
    // keyboard (keys in pixels) + RGB strip, mouse
    const kb = pixelCanvas(['kkkkkkkkkkkkkkkk', 'kwkwkwkwkwkwkwkk', 'kkwkwkwkwkwkwkwk', 'kwkwwwwwwwwkwkwk', 'kkkkkkkkkkkkkkkk'], { k: '#1a1a1e', w: '#6a6a74' });
    const kbm = lam(pixTex(kb)); box(0.92, 0.04, 0.28, [mBlack, mBlack, kbm, mBlack, mBlack, mBlack], -2.5, D.top + 0.02, -1.22, g);
    const rgb = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xff40c0, emissiveIntensity: 0.8 }); props.rgb = rgb;
    box(0.92, 0.012, 0.012, rgb, -2.5, D.top + 0.006, -1.075, g);
    box(0.08, 0.035, 0.12, mBlack, -1.85, D.top + 0.018, -1.22, g);
    worldRoot.add(g); }
  // monitors: bezel + glowing screen (emissive pixel art); CRT collapse when they die
  props.screens = [];
  S.MONS.forEach(([x, z, yaw], i) => {
    const g = new THREE.Group(); g.position.set(x, S.DESK.top, z); g.rotation.y = yaw;
    box(0.06, 0.2, 0.06, mBlack, 0, 0.1, -0.02, g); box(0.26, 0.02, 0.16, mBlack, 0, 0.01, -0.02, g);
    box(0.74, 0.47, 0.06, mBlack, 0, 0.42, -0.02, g);
    const st = pixTex(screenCanvas(i === 1 ? 0 : i === 0 ? 1 : 2));
    const sm = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 1 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.39), sm); scr.position.set(0, 0.42, 0.012); g.add(scr);
    worldRoot.add(g); props.screens.push({ scr, sm });
  });
  // router: dark box, two antennas, four LEDs on the front (faces +z, towards him)
  { const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    box(0.42, 0.085, 0.26, mGray, 0, 0.0425, 0, body);
    for (const x of [-0.16, 0.16]) { const a = box(0.03, 0.3, 0.03, mBlack, x, 0.2, -0.11, body); a.rotation.z = x > 0 ? -0.18 : 0.18; }
    props.leds = [];
    for (let i = 0; i < 4; i++) { const m = new THREE.MeshLambertMaterial({ color: 0x111111, emissive: 0x000000, emissiveIntensity: 0.85 });
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.022, 0.012), m); l.position.set(-0.12 + i * 0.08, 0.05, 0.131); body.add(l); props.leds.push(m); }
    // two cables out of the back, down behind the desk
    props.cables = [];
    for (const [i, x] of [[0, -0.08], [1, 0.06]]) { const cg = new THREE.Group(); cg.position.set(x, 0.035, -0.13); body.add(cg);
      const mL = lam(tx.light_gray_concrete); const plug = box(0.05, 0.05, 0.09, mL, 0, 0, -0.045, cg); const cord = box(0.026, 0.026, 0.6, i ? lam(tx.blue_concrete) : mL, 0, -0.08, -0.36, cg); cord.rotation.x = 0.45;
      props.cables.push({ cg, plug, i }); }
    worldRoot.add(g); props.router = g; }
  // the lit room seen through the front window at the end (monitor glow card just inside the glass)
  { const gm = new THREE.MeshBasicMaterial({ color: 0x5f9cff, transparent: true, opacity: 0, depthWrite: false, fog: false });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), gm); card.rotation.y = PI / 2; card.position.set(-0.35, 2.0, 3.0); worldRoot.add(card); props.winCard = gm; }
  // gaming chair: black seat, red-striped back, pole + star base; cobweb stuck to the back
  { const g = new THREE.Group();
    box(0.72, 0.13, 0.7, mRed, 0, 0.435, 0, g);
    box(0.68, 0.7, 0.12, mRed, 0, 0.86, 0.36, g); box(0.16, 0.7, 0.125, mBW, 0, 0.86, 0.362, g);
    box(0.08, 0.32, 0.08, mGray, 0, 0.21, 0, g);
    for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2, leg = box(0.32, 0.05, 0.06, mGray, Math.cos(a) * 0.16, 0.05, Math.sin(a) * 0.16, g); leg.rotation.y = -a; }
    worldRoot.add(g); props.chair = g; }
  // cobwebs (vanilla cobweb as crossed quads) in the corners, under the desk, on the chair
  { const cw = new THREE.MeshLambertMaterial({ map: tx.cobweb, alphaTest: 0.5, side: THREE.DoubleSide });
    const web = (x, y, z, s, parent = worldRoot) => { const g = new THREE.Group(); for (const r of [PI / 4, -PI / 4]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), cw); p.rotation.y = r; g.add(p); } g.position.set(x, y, z); parent.add(g); return g; };
    web(-6.6, 3.45, -2.6, 1.0); web(-0.45, 3.5, -2.55, 0.9); web(-6.5, 0.45, 3.5, 0.9); web(-4.0, 0.4, -1.5, 0.75); web(-0.5, 0.45, 3.55, 0.8);
    web(0.28, 0.95, 0.48, 0.45, props.chair); }
  // clutter: empty bottles on the desk and floor, cookies, a bread loaf
  { const bt = await loadImg('tex/glass_bottle.png'), ck = await loadImg('tex/cookie.png'), br = await loadImg('tex/bread.png');
    for (const [img, x, y, z, ry, s] of [[bt, -3.95, 1.0, -1.25, 0.3, 1 / 52], [bt, -1.0, 0.0, -0.7, 0.9, 1 / 52], [bt, -3.4, 0.0, -1.2, 1.7, 1 / 52],
      [bt, -4.5, 0.0, -2.0, -0.4, 1 / 52], [ck, -3.6, 1.005, -1.2, 0, 1 / 80], [ck, -3.48, 1.005, -1.3, 0, 1 / 80], [br, -4.0, 1.005, -1.6, 0, 1 / 56]]) {
      const m = itemMesh(img, s); const g = new THREE.Group(); g.add(m);
      if (img === bt && y > 0.5) { m.position.y = 0.15; g.rotation.y = ry; } else { m.rotation.x = -PI / 2; m.position.y = 0.02; g.rotation.y = ry; }
      if (img === bt && y < 0.5) { m.rotation.set(-PI / 2, 0, 0); m.position.y = 0.04; }
      g.position.set(x, y, z); worldRoot.add(g);
    } }

  // ================= outside props =================
  // librarian's book (rides the crossed arms until it drops)
  { const bk = itemMesh(await loadImg('tex/book.png'), 1 / 22); const g = new THREE.Group(); g.add(bk); bk.rotation.set(-0.3, 0, 0);
    g.position.set(0, 0.1, 0.3); byId.VB.rig.parts.arms.add(g); props.book = g;
    const fall = itemMesh(await loadImg('tex/book.png'), 1 / 22); const fg = new THREE.Group(); fg.add(fall); worldRoot.add(fg); props.bookFall = fg; }
  // phones: mom's in her right fist; the relatives' on their raised arms
  const phoneC = pixelCanvas(['.kkkk.', 'kbbbbk', 'kbccbk', 'kbbbbk', 'kbccbk', 'kbbbbk', 'kbbbbk', 'kbbbbk', 'kkwwkk', '.kkkk.'], { k: '#16161a', b: '#3a7ad8', c: '#9cd2ff', w: '#5a5a66' });
  { const ph = itemMesh(phoneC, 1 / 34, 2); const g = new THREE.Group(); g.add(ph); ph.rotation.set(0, PI / 2, 0); g.position.set(0.02, -0.02, 0.0);
    heroes.MOM.rig.rHand.add(g); props.momPhone = g; }
  props.famPhones = ['FAM1', 'FAM2', 'FAM3'].map(id => { const ph = itemMesh(phoneC, 1 / 22, 2); ph.rotation.y = PI / 2; const g = new THREE.Group(); g.add(ph); g.position.set(-0.31, 0.3, 0.06); g.rotation.z = 0.15; byId[id].rig.parts.head.add(g); return { id, g }; });
  // notice board + the missing poster (his face from the skin, a blinking green "online" dot; no text)
  { const g = new THREE.Group(), mO = lam(tx.oak_log), mP = lam(tx.oak_planks);
    for (const dz of [-0.62, 0.62]) box(0.2, 2.1, 0.2, mO, 0, 1.05, dz, g);
    box(0.12, 1.05, 1.5, mP, 0.02, 1.45, 0, g);
    const sk = await loadImg('tex/skins/skin-utama.png'), pc = document.createElement('canvas'); pc.width = pc.height = 16; const pg = pc.getContext('2d');
    pg.fillStyle = '#efe3c2'; pg.fillRect(0, 0, 16, 16); pg.fillStyle = '#c9b48a'; pg.fillRect(0, 0, 16, 1); pg.fillRect(0, 15, 16, 1); pg.fillRect(0, 0, 1, 16); pg.fillRect(15, 0, 1, 16);
    pg.fillStyle = '#9fc6e8'; pg.fillRect(3, 2, 10, 10); pg.imageSmoothingEnabled = false; pg.drawImage(sk, 8, 8, 8, 8, 4, 3, 8, 8); pg.drawImage(sk, 40, 8, 8, 8, 4, 3, 8, 8);
    pg.fillStyle = '#2a2a2a'; for (const x of [3, 5, 7, 9, 11]) pg.fillRect(x, 13, 1, 1);
    const pm = lam(pixTex(pc)); const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), pm); poster.rotation.y = PI / 2; poster.position.set(0.085, 1.5, 0); poster.receiveShadow = true;
    const dot = new THREE.MeshLambertMaterial({ color: 0x0a2a0a, emissive: 0x30ff50, emissiveIntensity: 1 }); props.dot = dot;
    const dm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.1), dot); dm.position.set(0.09, 1.79, 0.29);
    const pgp = new THREE.Group(); pgp.add(poster, dm); g.add(pgp); props.poster = pgp;
    g.position.set(S.BOARD[0], 0, S.BOARD[2]); worldRoot.add(g); }
  // police pickup (block-built): white body, black band, cab with glass, red/blue light bar, coal-block wheels
  { const g = new THREE.Group(), mW = lam(tx.white_concrete), mG = lam(tx.glass, { alphaTest: 0.5, side: THREE.DoubleSide }), mC = lam(tx.coal_block), mI = lam(tx.iron_block);
    box(1.9, 0.42, 3.5, mW, 0, 0.36, 0, g); box(1.92, 0.14, 3.52, mBlack, 0, 0.2, 0, g);
    box(1.8, 0.72, 1.15, mW, 0, 0.92, 0.95, g); box(1.82, 0.5, 1.0, mG, 0, 0.98, 0.98, g);
    box(1.9, 0.25, 0.08, mI, 0, 0.62, -1.7, g); for (const x of [-0.92, 0.92]) box(0.08, 0.25, 2.2, mI, x, 0.62, -0.6, g);
    const red = new THREE.MeshLambertMaterial({ color: 0x400000, emissive: 0xff2020, emissiveIntensity: 1 }), blue = new THREE.MeshLambertMaterial({ color: 0x000040, emissive: 0x2050ff, emissiveIntensity: 1 });
    box(0.7, 0.16, 0.3, red, -0.4, 1.36, 0.95, g); box(0.7, 0.16, 0.3, blue, 0.4, 1.36, 0.95, g); props.siren = { red, blue };
    const hl = new THREE.MeshLambertMaterial({ color: 0x303020, emissive: 0xfff2b0, emissiveIntensity: 1 });
    for (const x of [-0.65, 0.65]) box(0.3, 0.14, 0.04, hl, x, 0.45, 1.76, g);
    props.wheels = [];
    for (const x of [-0.95, 0.95]) for (const z of [-1.1, 1.1]) { const w = box(0.28, 0.5, 0.5, mC, x, 0.25, z, g); props.wheels.push(w); }
    const sl = new THREE.PointLight(0xff3030, 0, 6, 1.2); sl.position.set(0, 1.8, 0.9); g.add(sl); props.sirenLight = sl;
    worldRoot.add(g); props.car = g; }
  // helicopter (block-built): blue/white cabin, glass nose, tail boom + fin, skids, two-blade rotor and tail rotor
  { const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const mW = lam(tx.white_concrete), mB = lam(tx.blue_concrete), mG = lam(tx.glass, { alphaTest: 0.5, side: THREE.DoubleSide }), mI = lam(tx.iron_block);
    box(2.2, 1.0, 3.4, mB, 0, 0.5, 0, body); box(2.2, 0.9, 3.4, mW, 0, 1.45, -0.1, body); box(2.0, 1.2, 0.9, mG, 0, 1.0, 1.95, body);
    box(0.6, 0.6, 4.2, mW, 0, 1.3, -3.6, body); box(0.15, 1.2, 0.8, mB, 0, 1.9, -5.4, body);
    for (const x of [-1.0, 1.0]) { box(0.12, 0.12, 3.6, mI, x, -0.45, 0, body); for (const z of [-1, 1]) box(0.08, 0.45, 0.08, mI, x, -0.2, z, body); }
    box(0.3, 0.35, 0.3, mI, 0, 2.05, 0, body);
    const rotor = new THREE.Group(); rotor.position.set(0, 2.25, 0); body.add(rotor);
    for (const r of [0, PI / 2]) { const b = box(0.32, 0.06, 9.0, mBlack, 0, 0, 0, rotor); b.rotation.y = r; }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(4.5, 40), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    disc.rotation.x = -PI / 2; rotor.parent.add(disc); disc.position.set(0, 2.25, 0);
    const tail = new THREE.Group(); tail.position.set(0.12, 1.9, -5.4); body.add(tail);
    for (const r of [0, PI / 2]) { const b = box(0.05, 1.4, 0.16, mBlack, 0, 0, 0, tail); b.rotation.x = r; }
    worldRoot.add(g); props.heli = { g, body, rotor, tail };
    // the circuit: comes in from the north-west, then circles him
    const keys = [{ t: T.heli - 0.8, p: [-38, 26, -34] }, { t: T.heli + 0.4, p: [-16, 18, -14] }];
    for (let t = 44.0; t <= END + 0.5; t += 0.25) { const a = -2.4 + (t - 44.0) * 0.78; keys.push({ t, p: [S.HELI_C[0] + Math.cos(a) * 9, S.HELI_C[1] + 0.4 * Math.sin(t * 1.3), S.HELI_C[2] + Math.sin(a) * 9] }); }
    props.heliTrack = makeTrack(keys); }

  // ---- the grass he touches: vanilla short_grass (biome-tinted), crossed quads on a pivot so it bends when poked ----
  { const gm = new THREE.MeshLambertMaterial({ map: TX.tall, alphaTest: 0.5, side: THREE.DoubleSide });
    const tuft = (x, z, s, seed) => { const g = new THREE.Group(), p = new THREE.Group(); g.add(p);
      for (const r of [PI / 4, -PI / 4]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * s, s), gm); q.position.y = s / 2; q.rotation.y = r; q.receiveShadow = true; p.add(q); }
      g.position.set(x, 0, z); g.rotation.y = seed; worldRoot.add(g); return p; };
    setTime(T.poke[1]); const hr = hands('NAR', T.poke[1]).r;
    props.touch = { p: tuft(hr.x, hr.z, Math.min(0.95, Math.max(0.45, hr.y - 0.01)), 0.3), x: hr.x, z: hr.z };
    props.tufts = [];
    const G = S.GRASS1; for (const [dx, dz, s] of [[-0.6, -0.8, 0.6], [-0.95, 0.35, 0.65], [-1.2, -0.3, 0.7], [0.4, -0.9, 0.55], [-0.5, -1.4, 0.7]])
      if (Math.hypot(G[0] + dx - hr.x, G[2] + dz - hr.z) > 0.35) props.tufts.push({ p: tuft(G[0] + dx, G[2] + dz, s, dx * 3), ph: dx * 5 + dz }); }

  // ---- effects ----
  const R = rng(17);
  // router dust when he blows on it (position = router held at his mouth, measured from the sim)
  setTime(T.blow[0]); props.router.updateMatrixWorld(true); const rp = props.router.getWorldPosition(V3()).toArray();
  poofs.add(puff({ t0: T.blow[0], at: [rp[0], rp[1] + 0.05, rp[2] - 0.15], n: 26, radius: 0.55, up: 0.25, size: [0.16, 0.3], life: [0.5, 0.9], col: [0.72, 0.66, 0.58], seed: 5, delay: 0.25 }));
  // the book drop: start from where the arms hold it at the drop
  setTime(T.drop); props.book.updateMatrixWorld(true); props.bookP0 = props.book.getWorldPosition(V3()); props.bookYaw = byId.VB.yaw;
  // first step on grass: chunks + green puff ring
  { setTime(T.step[1]); const B = heroes.NAR.pos(T.step[1]), f = V3(Math.sin(1.1), 0, Math.cos(1.1)), r = V3(-f.z, 0, f.x);
    const foot = [B[0] + r.x * -0.12 + f.x * 0.25, 0.05, B[2] + r.z * -0.12 + f.z * 0.25]; props.foot = foot;
    fx.add(burst({ t0: T.step[1], at: foot, n: 34, speed: 2.4, up: 3.2, s: [0.05, 0.11], life: [0.6, 1.1], mats: ['grass', 'grass', 'dirt'], seed: 21 }));
    poofs.add(puff({ t0: T.step[1], at: foot, n: 22, radius: 1.0, up: 0.15, size: [0.2, 0.38], life: [0.45, 0.8], col: [0.62, 0.95, 0.42], seed: 22, flat: 0, delay: 0.02 })); }
  // XP orbs: swarm in from all round and vanish into his chest (bright green-yellow sprites)
  { const c = heroes.NAR.pos(T.xp); for (let i = 0; i < 30; i++) { const a = R() * PI * 2, rr = 2.0 + R() * 1.6, y0 = 0.4 + R() * 2.2, d0 = R() * 0.35, lf = 0.45 + R() * 0.25, col = R() < 0.5 ? [0.3, 1.0, 0.1] : [0.75, 1.0, 0.12];
    poofs.add(t => { const u = (t - T.xp - d0) / lf; if (u < 0 || u > 1) return null; const e = u * u * (3 - 2 * u);
      return [c[0] + Math.cos(a) * rr * (1 - e), lerp(y0, 1.2, e) + Math.sin(PI * u) * 0.5, c[2] + Math.sin(a) * rr * (1 - e), 0.14 * (1 - 0.4 * e), 2 + 3 * (1 - u), ...col]; }); }
    poofs.add(puff({ t0: T.ach, at: [c[0], 1.2, c[2]], n: 24, radius: 1.1, up: 1.2, size: [0.18, 0.32], life: [0.4, 0.8], col: [1.4, 1.5, 0.5], seed: 23, delay: 0.05 })); }
  // golems landing: dirt kicked up; car skid smoke; door slam dust; heli downwash in the wide
  for (const [k, id] of ['GA', 'GB', 'GC'].entries()) { const a = byId[id]; setTime(T.hop + 0.36 + k * 0.06); const p = a.pos.toArray();
    poofs.add(puff({ t0: T.hop + 0.36 + k * 0.06, at: [p[0], 0.1, p[2]], n: 14, radius: 0.9, up: 0.25, size: [0.3, 0.55], life: [0.4, 0.8], col: [0.72, 0.64, 0.52], seed: 30 + k })); }
  for (let i = 0; i < 10; i++) { const t0 = 42.75 + i * 0.03, c = S.carAt(t0);
    poofs.add(puff({ t0, at: [c[0] + (i % 2 ? 0.9 : -0.9), 0.15, c[2] - 1.2], n: 4, radius: 0.6, up: 0.4, size: [0.35, 0.6], life: [0.5, 0.9], col: [0.75, 0.7, 0.62], seed: 40 + i })); }
  poofs.add(puff({ t0: T.slam, at: [1.05, 0.9, 0.5], n: 22, radius: 0.9, up: 0.6, size: [0.25, 0.5], life: [0.4, 0.8], col: [0.8, 0.74, 0.64], seed: 50, delay: 0.03 }));
  fx.add(burst({ t0: T.slam, at: [1.05, 1.0, 0.5], n: 18, speed: 2.2, up: 2.5, s: [0.04, 0.08], life: [0.6, 0.9], mats: ['dirt'], seed: 51, dir: [1.2, 0, 0] }));
  // the sprint: dust puffs behind his feet
  for (let t0 = 55.5; t0 < 56.95; t0 += 0.07) { const B = heroes.NAR.pos(t0); poofs.add(puff({ t0, at: [B[0], B[1] + 0.08, B[2]], n: 3, radius: 0.35, up: 0.35, size: [0.25, 0.42], life: [0.35, 0.6], col: [0.78, 0.7, 0.58], seed: Math.round(t0 * 100) })); }
  // phone appear sparkle
  poofs.add(puff({ t0: T.phone, at: [S.MOM0[0] - 0.1, 1.75, S.MOM0[2] - 0.2], n: 10, radius: 0.35, up: 0.3, size: [0.15, 0.28], life: [0.25, 0.4], col: [1.3, 1.3, 1.2], seed: 60, delay: 0.02 }));
  setTime(0);
}
const lerp = (a, b, s) => a + (b - a) * s;

// scale for something that pops into existence at t0 (quick overshoot)
const popIn = (t, t0) => { if (t0 == null) return 1; const u = seg(t, t0, t0 + 0.22); if (u <= 0) return 1e-3; const c1 = 2.2, c3 = c1 + 1; return Math.max(1e-3, 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2)); };
function hands(id, t) {
  const h = heroes[id], R = h.rig; h.outer.updateMatrixWorld(true);
  const r = R.parts.rElb.localToWorld(V3(-1 / 16, -6 / 16, 0)), l = R.parts.lElb.localToWorld(V3(1 / 16, -6 / 16, 0));
  return { r, l, mid: r.clone().add(l).multiplyScalar(0.5), yaw: h.yaw(t) };
}
const headOf = id => { const h = heroes[id]; if (h) { h.outer.updateMatrixWorld(true); return h.rig.parts.head.localToWorld(V3(0, 0.25, 0)); }
  const a = byId[id]; a.rig.root.updateMatrixWorld(true); return a.rig.parts.head.localToWorld(V3(0, 0.3, 0)); };
const LEDC = { g: 0x30ff50, r: 0xff2020, a: 0xffb020 };
const pulse = (t, t0, d) => { const u = (t - t0) / d; return u > 0 && u < 1 ? Math.sin(PI * u) : 0; };

// ---------- props per frame ----------
function propsAt(t) {
  // door
  props.door.rotation.y = S.doorAngle(t) * PI / 2;
  // chair follows the seated hero (scoot), then stays put
  { const B = heroes.NAR.pos(Math.min(t, T.stand[0] - 1e-3)); props.chair.position.set(B[0], 0, S.SEAT0[2] + 0.05); props.chair.rotation.y = 0.12 * Math.sin(PI * seg(t, ...T.scoot)); }
  // monitors
  { const on = S.monitorsOn(t);
    for (const [i, s] of props.screens.entries()) { s.sm.emissiveIntensity = on * (0.85 + 0.12 * Math.sin(t * 7 + i * 2)); s.scr.scale.set(on > 0 && on < 1 ? 1 + 0.15 * (1 - on) : 1, on > 0 && on < 1 ? Math.max(0.03, on * on) : 1, 1); }
    monLight.intensity = 2.8 * on * (0.92 + 0.08 * Math.sin(t * 11));
    props.rgb.emissive.setHSL((t * 0.15) % 1, 1, 0.5); props.rgb.emissiveIntensity = 0.3 + 0.6 * on;
    props.winCard.opacity = t > 57.7 ? 0.9 * on * (0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 3.3)) : 0;
    winGlow.intensity = t > 57.7 ? 4.5 * on * (0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 3.3)) : 0; }
  // router: LEDs, travel to his mouth and back, cables yanked
  { const st = S.routerLeds(t); let lit = 0, col = 0;
    props.leds.forEach((m, i) => { const k = st[i]; if (k) { m.emissive.setHex(LEDC[k]); m.color.setHex(0x222222); lit++; col = LEDC[k]; } else { m.emissive.setHex(0x000000); m.color.setHex(0x111111); } });
    ledLight.intensity = lit ? 0.12 : 0; if (col) ledLight.color.setHex(col);
    const base = V3(...S.ROUTER);
    if (t >= S.ROUTER_HELD[0] && t < S.ROUTER_HELD[1]) {
      const hh = hands('NAR', t), held = hh.mid.clone().add(V3(0, -0.03, 0)), up = smoother(seg(t, ...T.lift)), dn = smoother(seg(t, ...T.back));
      props.router.position.copy(base.clone().lerp(held, up * (1 - dn)));
      props.router.rotation.set(0.6 * up * (1 - dn), lerp(0, hh.yaw - PI, up * (1 - dn)), 0);
    } else { props.router.position.copy(base); props.router.rotation.set(0, 0, 0); }
    for (const c of props.cables) { const yank = t > 12.4 && t < 13.55, w = yank ? Math.sin(t * 31 + c.i * 2) : 0, out = yank && Math.sin(t * 9 + c.i * 1.7) > 0.3 ? 0.13 : 0;
      c.cg.rotation.set(0.25 * w, 0.35 * w, 0); c.plug.position.z = -0.035 - out; } }
  // damage flashes (vanilla hurt tint) + Herobrine eyes
  { const R = heroes.NAR.rig, h = T.hits.reduce((s, h0) => s + pulse(t, h0, 0.14), 0);
    for (const m of [R.mats.base, R.mats.over]) m.emissive.setRGB(0.75 * h, 0.02 * h, 0.02 * h);
    const hb = t >= T.hero[0] && t < T.hero[1] ? 1 : 0;
    for (const e of R.face.eyes) { for (const m of [e.sclera.material, e.iris.material]) { m.emissive = m.emissive || new THREE.Color(); m.emissive.setRGB(hb, hb, hb); }
      e.iris.material.color.setHex(hb ? 0xffffff : R.face.layout.iris); } }
  // librarian's book: on the arms, then falls flat to the grass
  { props.book.visible = t < T.drop; const fv = t >= T.drop && t < GOLD; props.bookFall.visible = fv || t >= S.DUSK;
    if (props.bookFall.visible && props.bookP0) { const τ = Math.min(t - T.drop, 0.34), u = τ / 0.34, p = props.bookP0;
      props.bookFall.position.set(p.x + 0.3 * u * Math.sin(props.bookYaw), lerp(p.y, 0.03, u * u), p.z + 0.3 * u * Math.cos(props.bookYaw));
      props.bookFall.rotation.set(-PI / 2 * u * u, props.bookYaw, 0.4 * u); } }
  // phones
  props.momPhone.visible = t >= T.phone; props.momPhone.scale.setScalar(popIn(t, T.phone));
  for (const [k, p] of props.famPhones.entries()) p.g.visible = t >= T.rings[k] + 0.12;
  // grass: gentle sway; the poked tuft springs down under each poke and wobbles back
  if (props.touch) { const vis = t < GOLD || t >= S.DUSK, sw = s => 0.06 * Math.sin(t * 1.7 + s);
    props.touch.p.parent.visible = vis; for (const g of props.tufts) { g.p.parent.visible = vis; g.p.rotation.set(sw(g.ph), 0, sw(g.ph + 1) * 0.7); }
    const hit = T.pokes.reduce((s, p0) => { const u = t - p0; return u < 0 ? s : s + Math.exp(-u * 7) * Math.sin(Math.min(u, 0.06) / 0.06 * PI / 2 + Math.max(0, u - 0.06) * 26); }, 0);
    props.touch.p.rotation.set(-0.55 * hit + sw(2), 0, 0.2 * hit + sw(3) * 0.6); props.touch.p.scale.y = 1 - 0.18 * Math.max(0, hit); }
  // poster slaps on; online dot blinks
  { props.poster.visible = t >= T.poster; props.poster.scale.setScalar(popIn(t, T.poster)); props.dot.emissiveIntensity = Math.sin(t * 8) > -0.2 ? 1.2 : 0.15; }
  // police pickup
  { const vis = (t >= T.carIn[0] && t < GOLD) || t >= S.DUSK; props.car.visible = vis;
    if (vis) { const c = S.carAt(t), c2 = S.carAt(t + 0.02), v = (c2[2] - c[2]) / 0.02, skid = Math.sin(seg(t, 42.75, 43.35) * PI * 2.2) * 0.22 * (1 - seg(t, 42.75, 43.35)) * (t > 42.75 ? 1 : 0);
      props.car.position.set(c[0], 0, c[2]); props.car.rotation.set(0, skid, 0);
      const dist = c[2] + 24; for (const w of props.wheels) w.rotation.x = dist / 0.25;
      const ph = Math.floor(t * 7) % 2, on = t < GOLD ? 1 : 0.6;
      props.siren.red.emissiveIntensity = on * (ph ? 2.2 : 0.15); props.siren.blue.emissiveIntensity = on * (ph ? 0.15 : 2.2);
      props.sirenLight.color.setHex(ph ? 0xff3030 : 0x3050ff); props.sirenLight.intensity = 2.5 * on; props.carV = v; } }
  // helicopter
  { const H = props.heli, vis = t >= T.heli - 0.8 && t < GOLD; H.g.visible = vis;
    if (vis) { const p = props.heliTrack(t), p2 = props.heliTrack(t + 0.05), vx = p2[0] - p[0], vz = p2[2] - p[2];
      H.g.position.set(p[0], p[1], p[2]); H.g.rotation.set(0, Math.atan2(vx, vz), 0);
      H.body.rotation.set(0.12, 0, -0.28 * sst(seg(t, 43.6, 44.2)));
      H.rotor.rotation.y = t * 2 * PI * 7.3; H.tail.rotation.x = t * 2 * PI * 11; } }
}

// ---------- sim + per-time state ----------
function resetSim() { simT = 0; for (const a of actors) a.reset(); updShim(0); for (const a of actors) a.step(0, DT, byId); }
function updShim(t) { for (const [id, h] of Object.entries(heroes)) { const B = h.pos(t); byId[id].pos.set(B[0], B[1], B[2]); } }
function simTo(t) {
  if (simT < 0 || t < simT - 1e-9) resetSim();
  while (simT + DT <= t + 1e-9) { simT += DT; updShim(simT); for (const a of actors) a.step(simT, DT, byId); }
}
function shotAt(t) { return SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1]; }

function setTime(t) {
  simTo(t);
  for (const a of actors) { a.apply(t); if (S.hiddenAt(a.spec, t)) a.rig.root.visible = false; }
  for (const h of Object.values(heroes)) h.apply(t);
  for (const c of chickens) c.apply(t);
  propsAt(t);
  const sh = shotAt(t);
  const ctx = { B: id => heroes[id] ? heroes[id].pos(t) : [byId[id].pos.x, 0, byId[id].pos.z], head: id => headOf(id).toArray(),
    prop: id => id === 'car' ? add3(S.carAt(t), [0, 1, 0]) : id === 'heli' ? props.heliTrack(t) : id === 'router' ? props.router.position.toArray() : [0, 1, 0] };
  const c = window.CAMO ? window.CAMO(t, ctx) : sh.cam(t, ctx);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.updateProjectionMatrix();
  const n = (sh.shake + (sh.shakeT ? sh.shakeT(t) * 0.05 : 0)) * 0.01, tt = t * (sh.shakeT && sh.shakeT(t) > 0.05 ? 3.2 : 0.9), look = new THREE.Vector3(...c.look), dist = camera.position.distanceTo(look);
  look.x += (Math.sin(tt * 1.3 + 1) + 0.5 * Math.sin(tt * 2.9) + 0.2 * Math.sin(tt * 7)) * n * dist * 0.5;
  look.y += (Math.sin(tt * 1.1 + 2) + 0.5 * Math.sin(tt * 3.3 + 1) + 0.2 * Math.sin(tt * 9)) * n * dist * 0.35;
  camera.up.set(Math.sin(tt * 0.8) * n * 0.3, 1, 0).normalize(); camera.lookAt(look);
  poofs.setCamera(camera);
  sun.target.position.copy(look); sun.target.position.y = 0;
  sky_(t, sh.dark);
  const camL = camera.position, near = [camL.x, camL.y, camL.z, 0.5];
  fx.update(t, near); poofs.update(t);
  poofs.u.fogColor.value.copy(scene.fog.color); poofs.u.fogNear.value = scene.fog.near; poofs.u.fogFar.value = scene.fog.far;
  poofs.u.light.value = sh.dark ? 0.35 : 1;
  const wide = sh.wide || 0, ext = 22 + 40 * wide;
  Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  fill.position.copy(camera.position); const fl = sh.fill || [0.5, 7]; fill.intensity = fl[0]; fill.distance = fl[1];
  fill.color.set(t >= GOLD ? 0xffd6a8 : sh.dark ? 0xb8d0ff : 0xfff4e6);
  // daylight pours through the open door (by day)
  spill.intensity = t < GOLD ? 3.2 * S.doorAngle(t) * (sh.dark ? 1 : 0.5) : 0;
}
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

function render1(t) { setTime(t); renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera); }
const SHUT = 0.5 / FPS;
window.renderFrame = (f) => {
  const t = f / FPS;
  const K = shotAt(t).blur || 1;
  if (K === 1) render1(t);
  else {
    renderer.setRenderTarget(accRT); renderer.setClearColor(0x000000, 1); renderer.clear();
    for (let k = 0; k < K; k++) {
      render1(t + ((k + 0.5) / K - 0.5) * SHUT);
      renderer.copyFramebufferToTexture(fbTex); renderer.setRenderTarget(accRT); quad.material = accMat; accU.w.value = 1 / K; renderer.render(quadScene, ovCam);
    }
    renderer.setRenderTarget(null); renderer.clear(); quad.material = outMat; renderer.render(quadScene, ovCam);
  }
  ovU.fade.value = t < 0.4 ? 1 - t / 0.4 : sst(seg(t, S.FADE[0], S.FADE[1]));
  ovU.vig.value = shotAt(t).dark ? 0.32 : t >= GOLD ? 0.28 : 0.22;
  // flashbang: white blast that bleeds off over 0.7 s
  const fb = t >= T.flash ? Math.exp(-(t - T.flash) / 0.22) * 0.97 : t > T.flash - 0.05 ? (t - T.flash + 0.05) / 0.05 : 0;
  ovU.flash.value = fb;
  ovU.seed.value = (f * 0.6180339) % 1 * 100;
  renderer.render(ovScene, ovCam);
};
window.grab = (qq) => canvas.toDataURL('image/jpeg', qq);
window.TOTAL_FRAMES = TOTAL_FRAMES; window.RES = { W, H };
window.debugAt = t => { setTime(t); return { head: headOf('NAR').toArray().map(v => +v.toFixed(2)), hands: hands('NAR', t).mid.toArray().map(v => +v.toFixed(2)), cam: camera.position.toArray().map(v => +v.toFixed(2)), heroes: Object.fromEntries(Object.entries(heroes).filter(([, h]) => h.spec.vis(t)).map(([k, h]) => [k, h.pos(t).map(v => +v.toFixed(2))])) }; };
window.collectEvents = () => {
  simTo(END);
  const steps = actors.filter(a => a.spec.kind !== 'chicken').flatMap(a => a.events.map(e => ({ ...e, kind: a.spec.kind })));
  for (const [id, h] of Object.entries(heroes)) { let last = h.walked(0);
    for (let t = 0; t < END; t += 1 / 120) { const d = h.walked(t); if (!h.spec.vis(t)) { last = d; continue; } if (d - last > 0.42 && d - last < 2) { const B = h.pos(t); steps.push({ t, id, x: B[0], z: B[2], run: t > 55.4 && t < 57.6 ? 1 : 0, kind: 'player' }); last = d; } else if (d - last >= 2) last = d; } }
  return { steps, sfx: S.SFX, vo: S.VO, end: END, gold: GOLD, dusk: S.DUSK, fade: S.FADE };
};
window.READY = build().then(() => { window.renderFrame(0); return true; }).catch(e => { console.error('build failed', e.stack || e); throw e; });
