// Minecraft entity rigs (vanilla box-UV, 64x64) + Fresh-Animations-style procedural motion.
// Model space follows vanilla Java models (y down, front -z, px units); three space = (x, -y, -z)/16.
import * as THREE from './vendor/three.module.js';

const conv = (x, y, z) => new THREE.Vector3(x / 16, -y / 16, -z / 16);

function boxUV(geo, u, v, w, h, d, mirror, TH = 64, ys = 0, hs = h, TW = 64) {
  // BoxGeometry face order +x,-x,+y,-y,+z,-z; verts tl,tr,bl,br; ys/hs = vertical slice of the side faces
  const a = v + d + ys, b = a + hs;
  let R = {
    px: [u + d + w, a, u + 2 * d + w, b],   // entity left side
    nx: [u, a, u + d, b],                   // entity right side
    py: [u + d, v, u + d + w, v + d],
    ny: [u + d + w, v, u + d + 2 * w, v + d],
    pz: [u + d, a, u + d + w, b],           // front
    nz: [u + 2 * d + w, a, u + 2 * d + 2 * w, b],
  };
  if (mirror) { [R.px, R.nx] = [R.nx, R.px]; for (const k in R) { const r = R[k]; R[k] = [r[2], r[1], r[0], r[3]]; } }
  const order = [R.px, R.nx, R.py, R.ny, R.pz, R.nz], uv = geo.attributes.uv;
  const e = 0.01; // keep nearest sampling inside the rect
  order.forEach((r, f) => {
    const sx = Math.sign(r[2] - r[0]) || 1, sy = Math.sign(r[3] - r[1]) || 1;
    const x0 = r[0] + e * sx, x1 = r[2] - e * sx, y0 = r[1] + e * sy, y1 = r[3] - e * sy;
    const q = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
    q.forEach(([x, y], i) => uv.setXY(f * 4 + i, x / TW, 1 - y / TH));
  });
  uv.needsUpdate = true;
}

function mcBox(parent, mat, u, v, x, y, z, w, h, d, inf = 0, mirror = false, TH = 64, TW = 64) {
  const geo = new THREE.BoxGeometry((w + 2 * inf) / 16, (h + 2 * inf) / 16, Math.max(d + 2 * inf, 0.001) / 16);
  boxUV(geo, u, v, w, h, d, mirror, TH, 0, h, TW);
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(conv(x + w / 2, y + h / 2, z + d / 2));
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
// one vertical slice [ys, ys+hs) of a limb box; inflation only on the limb's real ends (no z-fight at the joint)
function mcSlice(parent, mat, u, v, x, y, z, w, h, d, inf, ys, hs, oy) {
  const it = ys === 0 ? inf : 0, ib = ys + hs >= h ? inf : 0;
  const geo = new THREE.BoxGeometry((w + 2 * inf) / 16, (hs + it + ib) / 16, (d + 2 * inf) / 16);
  boxUV(geo, u, v, w, h, d, false, 64, ys, hs);
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(conv(x + w / 2 - oy[0], y + ys - it + (hs + it + ib) / 2 - oy[1], z + d / 2 - oy[2]));
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
// bendy limb: ONE continuous box per layer, subdivided 1 px along its length, deformed every frame (smooth-skin style):
// vertices above the elbow/knee zone stay, vertices below turn the full bend about the joint, the 4 px in between blend.
// No halves = no gap on the outside and no stair-step overlap on the inside. `lower` is an (empty) group on the joint
// that carries the bend angle and anything held in the hand; `joint` is kept only for API compatibility.
const BEND_ZONE = 2 / 16;
function rects(u, v, w, h, d, mirror) {
  const a = v + d, b = a + h;
  let R = { px: [u + d + w, a, u + 2 * d + w, b], nx: [u, a, u + d, b], py: [u + d, v, u + d + w, v + d], ny: [u + d + w, v, u + d + 2 * w, v + d], pz: [u + d, a, u + d + w, b], nz: [u + 2 * d + w, a, u + 2 * d + 2 * w, b] };
  if (mirror) { [R.px, R.nx] = [R.nx, R.px]; for (const k in R) { const r = R[k]; R[k] = [r[2], r[1], r[0], r[3]]; } }
  return [R.px, R.nx, R.py, R.ny, R.pz, R.nz];
}
function bendyLimb(limb, M, ub, vb, uo, vo, x, y, z, w, h, d) {
  const S = h / 2, E = [0, y + S, z + d / 2];
  const lower = new THREE.Group(); lower.position.copy(conv(...E)); limb.add(lower);
  const joint = new THREE.Group(); joint.position.copy(conv(...E)); limb.add(joint);
  const skins = [];
  for (const [mat, u, v, inf] of [[M.base, ub, vb, 0], [M.over, uo, vo, 0.25]]) {
    const geo = new THREE.BoxGeometry((w + 2 * inf) / 16, (h + 2 * inf) / 16, (d + 2 * inf) / 16, 1, h, 1);
    const uv = geo.attributes.uv, idx = geo.index.array, e = 0.01;
    rects(u, v, w, h, d, false).forEach((r, f) => {
      const g = geo.groups[f], seen = new Set();
      const sx = Math.sign(r[2] - r[0]) || 1, sy = Math.sign(r[3] - r[1]) || 1, x0 = r[0] + e * sx, x1 = r[2] - e * sx, y0 = r[1] + e * sy, y1 = r[3] - e * sy;
      for (let k = g.start; k < g.start + g.count; k++) { const i = idx[k]; if (seen.has(i)) continue; seen.add(i);
        const U = uv.getX(i), Vv = uv.getY(i); uv.setXY(i, (x0 + (x1 - x0) * U) / 64, 1 - (y0 + (y1 - y0) * (1 - Vv)) / 64); }
    });
    const m = new THREE.Mesh(geo, mat); m.position.copy(conv(x + w / 2, y + h / 2, z + d / 2)); m.castShadow = true; m.receiveShadow = true; limb.add(m);
    const piv = conv(...E).sub(m.position);
    skins.push({ geo, rest: Float32Array.from(geo.attributes.position.array), piv, last: null });
  }
  limb.userData.bend = { skins, lower };
  return { lower, joint };
}
// deform every bendy limb of a rig to its current lower.rotation.x
export function bendRig(rig) {
  for (const k of ['rArm', 'lArm', 'rLeg', 'lLeg']) {
    const B = rig.parts[k] && rig.parts[k].userData.bend; if (!B) continue;
    const ang = B.lower.rotation.x;
    for (const sk of B.skins) {
      if (sk.last === ang) continue; sk.last = ang;
      const P = sk.geo.attributes.position, a = P.array, r = sk.rest, py = sk.piv.y, pz = sk.piv.z;
      for (let i = 0; i < a.length; i += 3) {
        const dy = r[i + 1] - py, dz = r[i + 2] - pz, s = Math.min(1, Math.max(0, (BEND_ZONE - dy) / (2 * BEND_ZONE)));
        const q = ang * s * s * (3 - 2 * s), c = Math.cos(q), sn = Math.sin(q);
        a[i] = r[i]; a[i + 1] = py + dy * c - dz * sn; a[i + 2] = pz + dy * sn + dz * c;
      }
      P.needsUpdate = true; sk.geo.computeVertexNormals(); sk.geo.computeBoundingSphere();
    }
  }
}
function pivot(parent, abs, parentAbs) {
  const g = new THREE.Group();
  g.position.copy(conv(abs[0] - parentAbs[0], abs[1] - parentAbs[1], abs[2] - parentAbs[2]));
  parent.add(g); return g;
}

function mats(tex) {
  return {
    base: new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5 }),
    over: new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }),
  };
}

// --- player (classic 4px or slim 3px arms) ----------------------------------------------------
export function makePlayer(tex, slim = false) {
  const M = mats(tex), root = new THREE.Group(), model = new THREE.Group();
  model.position.y = 1.5; root.add(model);
  const HIP = [0, 12, 0], aw = slim ? 3 : 4;
  const upper = pivot(model, HIP, [0, 0, 0]);         // lean pivot at the hips
  const body = pivot(upper, [0, 0, 0], HIP);
  mcBox(body, M.base, 16, 16, -4, 0, -2, 8, 12, 4);
  mcBox(body, M.over, 16, 32, -4, 0, -2, 8, 12, 4, 0.25);
  const head = pivot(upper, [0, 0, 0], HIP);
  mcBox(head, M.base, 0, 0, -4, -8, -4, 8, 8, 8);
  mcBox(head, M.over, 32, 0, -4, -8, -4, 8, 8, 8, 0.5);
  const rArm = pivot(upper, [-5, 2, 0], HIP);
  const rA = bendyLimb(rArm, M, 40, 16, 40, 32, -(aw - 1), -2, -2, aw, 12, 4);
  const lArm = pivot(upper, [5, 2, 0], HIP);
  const lA = bendyLimb(lArm, M, 32, 48, 48, 48, -1, -2, -2, aw, 12, 4);
  const thumbMat = new THREE.MeshLambertMaterial({ color: 0xeac4a7 });
  // thumb on the forearm's front face near the fist: points straight up when the arm is raised forward
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(1.3 / 16, 1.3 / 16, 2.4 / 16), thumbMat);
  thumb.position.copy(conv(0.2, 5, -3.2)); thumb.castShadow = true; thumb.visible = false; rA.lower.add(thumb);
  const rHand = pivot(rA.lower, [-1, 6, -1], [0, 0, 0]);   // item holder at the right fist (elbow-local)
  const rLeg = pivot(model, [-1.9, 12, 0], [0, 0, 0]);
  const rL = bendyLimb(rLeg, M, 0, 16, 0, 32, -2, 0, -2, 4, 12, 4);
  const lLeg = pivot(model, [1.9, 12, 0], [0, 0, 0]);
  const lL = bendyLimb(lLeg, M, 16, 48, 0, 48, -2, 0, -2, 4, 12, 4);
  const rest = {};
  const parts = { upper, body, head, rArm, lArm, rLeg, lLeg,
    rElb: rA.lower, lElb: lA.lower, rElbJ: rA.joint, lElbJ: lA.joint, rKnee: rL.lower, lKnee: lL.lower, rKneeJ: rL.joint, lKneeJ: lL.joint };
  for (const [k, g] of Object.entries(parts)) rest[k] = g.position.clone();
  return { kind: 'player', root, model, parts, rest, eye: 1.62, legLen: 0.75, thumb, rHand, mats: M };
}

// --- chicken (vanilla 64x32 model) -------------------------------------------------------------
export function makeChicken(tex) {
  const M = mats(tex), root = new THREE.Group(), model = new THREE.Group();
  model.position.y = 1.5; root.add(model);
  const head = pivot(model, [0, 15, -4], [0, 0, 0]);
  mcBox(head, M.base, 0, 0, -2, -6, -2, 4, 6, 3, 0, false, 32);
  mcBox(head, M.base, 14, 0, -2, -4, -4, 4, 2, 2, 0, false, 32);   // beak
  mcBox(head, M.base, 14, 4, -1, -2, -3, 2, 2, 2, 0, false, 32);   // wattle
  const body = pivot(model, [0, 16, 0], [0, 0, 0]);
  const bodyR = new THREE.Group(); bodyR.rotation.x = Math.PI / 2; body.add(bodyR);   // vanilla xRot = pi/2 (x rotations survive the (x,-y,-z) flip)
  mcBox(bodyR, M.base, 0, 9, -3, -4, -3, 6, 8, 6, 0, false, 32);
  const rLeg = pivot(model, [-2, 19, 1], [0, 0, 0]);
  mcBox(rLeg, M.base, 26, 0, -1, 0, -3, 3, 5, 3, 0, false, 32);
  const lLeg = pivot(model, [1, 19, 1], [0, 0, 0]);
  mcBox(lLeg, M.base, 26, 0, -1, 0, -3, 3, 5, 3, 0, false, 32);
  const rWing = pivot(model, [-4, 13, 0], [0, 0, 0]);
  mcBox(rWing, M.base, 24, 13, 0, 0, -3, 1, 4, 6, 0, false, 32);
  const lWing = pivot(model, [4, 13, 0], [0, 0, 0]);
  mcBox(lWing, M.base, 24, 13, -1, 0, -3, 1, 4, 6, 0, false, 32);
  const rest = {};
  for (const [k, g] of Object.entries({ head, body, rLeg, lLeg, rWing, lWing })) rest[k] = g.position.clone();
  return { kind: 'chicken', root, model, parts: { head, body, rLeg, lLeg, rWing, lWing }, rest, eye: 0.6, legLen: 0.31 };
}

// --- villager (vanilla model) ----------------------------------------------------------------
export function makeVillager(tex, opts = {}) {
  const M = mats(tex), root = new THREE.Group(), model = new THREE.Group();
  model.position.y = 1.5; root.add(model);
  const HIP = [0, 12, 0];
  const upper = pivot(model, HIP, [0, 0, 0]);
  const body = pivot(upper, [0, 0, 0], HIP);
  mcBox(body, M.base, 16, 20, -4, 0, -3, 8, 12, 6);
  mcBox(body, M.over, 0, 38, -4, 0, -3, 8, 20, 6, 0.5);           // robe
  const head = pivot(upper, [0, 0, 0], HIP);
  mcBox(head, M.base, 0, 0, -4, -10, -4, 8, 10, 8);
  const hat = pivot(head, [0, 0, 0], [0, 0, 0]);
  mcBox(hat, M.over, 32, 0, -4, -10, -4, 8, 10, 8, 0.51);          // hat layer
  const rim = new THREE.Group(); rim.rotation.x = -Math.PI / 2; hat.add(rim);   // vanilla hat_rim: 16x16x1 at uv 30,47
  if (opts.rim) mcBox(rim, M.over, 30, 47, -8, -8, -6, 16, 16, 1);
  const nose = pivot(head, [0, -2, 0], [0, 0, 0]);
  mcBox(nose, M.base, 24, 0, -1, -1, -6, 2, 4, 2);
  const arms = pivot(upper, [0, 3, -1], HIP);
  mcBox(arms, M.base, 44, 22, -8, -2, -2, 4, 8, 4);
  mcBox(arms, M.base, 44, 22, 4, -2, -2, 4, 8, 4, 0, true);
  mcBox(arms, M.base, 40, 38, -4, 2, -2, 8, 4, 4);
  const rLeg = pivot(model, [-2, 12, 0], [0, 0, 0]);
  mcBox(rLeg, M.base, 0, 22, -2, 0, -2, 4, 12, 4);
  const lLeg = pivot(model, [2, 12, 0], [0, 0, 0]);
  mcBox(lLeg, M.base, 0, 22, -2, 0, -2, 4, 12, 4, 0, true);
  const rest = {};
  for (const [k, g] of Object.entries({ upper, body, head, arms, rLeg, lLeg, nose })) rest[k] = g.position.clone();
  return { kind: 'villager', root, model, parts: { upper, body, head, arms, rLeg, lLeg, nose }, hat, rest, eye: 1.75, legLen: 0.75, mats: M };
}

export async function villagerTexture(loadImg, profession) {
  const layers = ['tex/villager/villager.png', 'tex/villager/type_plains.png'];
  if (profession) layers.push(`tex/villager/profession_${profession}.png`);
  const imgs = await Promise.all(layers.map(loadImg));
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); imgs.forEach(i => g.drawImage(i, 0, 0, 64, 64));
  const t = new THREE.Texture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

// --- cod (vanilla CodModel, 32x32 texture drawn into the top of a 64-wide canvas so boxUV's /64 holds; TH = 32) ---------
export function makeCod(tex) {
  const M = mats(tex), root = new THREE.Group(), model = new THREE.Group();
  model.position.y = 1.5; root.add(model);
  const body = pivot(model, [0, 22, 0], [0, 0, 0]);
  mcBox(body, M.base, 0, 0, -1, -2, 0, 2, 4, 7, 0, false, 32);
  const head = pivot(model, [0, 22, 0], [0, 0, 0]);
  mcBox(head, M.base, 11, 0, -1, -2, -3, 2, 4, 3, 0, false, 32);
  const nose = pivot(model, [0, 22, -3], [0, 0, 0]);
  mcBox(nose, M.base, 0, 0, -1, -2, -1, 2, 3, 1, 0, false, 32);
  const rFin = pivot(model, [-1, 23, 0], [0, 0, 0]); rFin.rotation.z = Math.PI / 4;
  mcBox(rFin, M.over, 22, 1, -2, 0, -1, 2, 0.01, 2, 0, false, 32);
  const lFin = pivot(model, [1, 23, 0], [0, 0, 0]); lFin.rotation.z = -Math.PI / 4;
  mcBox(lFin, M.over, 22, 4, 0, 0, -1, 2, 0.01, 2, 0, false, 32);
  const tail = pivot(model, [0, 22, 7], [0, 0, 0]);
  mcBox(tail, M.over, 22, 3, 0, -2, 0, 0.01, 4, 4, 0, false, 32);
  const top = pivot(model, [0, 20, 0], [0, 0, 0]);
  mcBox(top, M.over, 20, -6, 0, -1, -1, 0.01, 1, 6, 0, false, 32);
  return { kind: 'cod', root, model, parts: { body, head, nose, rFin, lFin, tail, top } };
}

// --- iron golem (vanilla IronGolemModel, 128x128 texture) — the village police --------------------------------
export function makeGolem(tex) {
  const M = mats(tex), root = new THREE.Group(), model = new THREE.Group();
  model.position.y = 1.5; root.add(model);
  const B = (p, u, v, x, y, z, w, h, d, inf = 0, mir = false) => mcBox(p, M.base, u, v, x, y, z, w, h, d, inf, mir, 128, 128);
  const upper = pivot(model, [0, -7, 0], [0, 0, 0]);               // waist-up sway pivot (vanilla body pivot)
  const body = pivot(upper, [0, -7, 0], [0, -7, 0]);
  B(body, 0, 40, -9, -2, -6, 18, 12, 11); B(body, 0, 70, -4.5, 10, -3, 9, 5, 6, 0.5);
  const head = pivot(upper, [0, -7, -2], [0, -7, 0]);
  B(head, 0, 0, -4, -12, -5.5, 8, 10, 8);
  const nose = pivot(head, [0, -2, 0], [0, 0, 0]);
  B(nose, 24, 0, -1, -3, -7.5, 2, 4, 2);
  const rArm = pivot(upper, [0, -7, 0], [0, -7, 0]);
  B(rArm, 60, 21, -13, -2.5, -3, 4, 30, 6);
  const lArm = pivot(upper, [0, -7, 0], [0, -7, 0]);
  B(lArm, 60, 58, 9, -2.5, -3, 4, 30, 6);
  const rLeg = pivot(model, [-4, 11, 0], [0, 0, 0]);
  B(rLeg, 37, 0, -3.5, -3, -3, 6, 16, 5);
  const lLeg = pivot(model, [5, 11, 0], [0, 0, 0]);
  B(lLeg, 60, 0, -3.5, -3, -3, 6, 16, 5, 0, true);
  const parts = { upper, body, head, nose, rArm, lArm, rLeg, lLeg }, rest = {};
  for (const [k, g] of Object.entries(parts)) rest[k] = g.position.clone();
  return { kind: 'golem', root, model, parts, rest, eye: 2.3, legLen: 0.95, mats: M };
}

// --- parrot (vanilla ParrotModel, 32x32 texture; standing pose, wings/legs animated by the caller) ----------------
export function makeParrot(tex) {
  const M = mats(tex), root = new THREE.Group(), model = new THREE.Group();
  model.position.y = 1.5; root.add(model);
  const O = [0, 0, 0], HD = [0, 15.69, -2.76], bx = (p, m, u, v, x, y, z, w, h, d) => mcBox(p, m, u, v, x, y, z, w, h, d, 0, false, 32, 32);
  const body = pivot(model, [0, 16.5, -3], O); body.rotation.x = 0.4937; bx(body, M.base, 2, 8, -1.5, 0, -1.5, 3, 6, 3);
  const tail = pivot(model, [0, 21.07, 1.16], O); tail.rotation.x = 1.015; bx(tail, M.base, 22, 1, -1.5, -1, -1, 3, 4, 1);
  const lWing = pivot(model, [1.5, 16.94, -2.76], O), rWing = pivot(model, [-1.5, 16.94, -2.76], O);
  for (const w of [lWing, rWing]) { w.rotation.set(-0.6981, Math.PI, 0); bx(w, M.base, 19, 8, -0.5, 0, -1.5, 1, 5, 3); }
  const head = pivot(model, HD, O); bx(head, M.base, 2, 2, -1, -1.5, -1, 2, 3, 2);
  bx(pivot(head, [0, 13.69, -3.76], HD), M.base, 10, 0, -1, -0.5, -2, 2, 1, 4);
  bx(pivot(head, [0, 15.19, -4.26], HD), M.base, 11, 7, -0.5, -1, -0.5, 1, 2, 1);
  bx(pivot(head, [0, 13.94, -5.21], HD), M.base, 16, 7, -0.5, 0, -0.5, 1, 2, 1);
  const fe = pivot(head, [0, 13.54, -2.61], HD); fe.rotation.x = -0.2214; bx(fe, M.over, 2, 18, 0, -4, -2, 0, 5, 4);
  const lLeg = pivot(model, [1, 22, -1.05], O), rLeg = pivot(model, [-1, 22, -1.05], O);
  for (const l of [lLeg, rLeg]) bx(l, M.base, 14, 18, -0.5, 0, -0.5, 1, 2, 1);
  const parts = { body, tail, lWing, rWing, head, lLeg, rLeg }, rest = {}, restR = {};
  for (const [k, g] of Object.entries(parts)) { rest[k] = g.position.clone(); restR[k] = g.rotation.clone(); }
  return { kind: 'parrot', root, model, parts, rest, restR };
}
