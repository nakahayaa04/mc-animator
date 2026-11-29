// Spin controller for the Main Character + a small chicken controller.
// Rotation is integrated from an RPS curve (monotone cubic, never jumps) on a fine fixed-dt table, so the angle at any
// time is exact and frame-rate independent (motion-blur subframes and random-access stills get the same answer).
// Scene chain: outer (world-space axis tilt, at the pivot) -> spinG (yaw about the vertical) -> tiltG (body tilt about
// the pivot) -> rig.root (offset by -pivot). With zero tilt the feet sit exactly at B whatever the pivot is.
import * as THREE from './vendor/three.module.js';
import { makeBlend, wrap } from './anim.js';
import { blinkTrack } from './face.js';
import { bendRig } from './rig.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sst = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const smoother = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const tri = x => Math.asin(Math.sin(x));
const jointK = b => Math.max(1, (4 * Math.tan(Math.min(Math.abs(b), 1.75) / 2) + 1.5) / 3);

// Fritsch-Carlson monotone cubic through [[t, v], ...]: smooth, no overshoot between keys
export function monotone(keys) {
  const n = keys.length, T = keys.map(k => k[0]), V = keys.map(k => k[1]);
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((V[i + 1] - V[i]) / (T[i + 1] - T[i]));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return t => {
    if (t <= T[0]) return V[0];
    if (t >= T[n - 1]) return V[n - 1];
    let i = 0; while (T[i + 1] < t) i++;
    const h = T[i + 1] - T[i], s = (t - T[i]) / h;
    const h00 = 2 * s * s * s - 3 * s * s + 1, h10 = s * s * s - 2 * s * s + s, h01 = -2 * s * s * s + 3 * s * s, h11 = s * s * s - s * s;
    return h00 * V[i] + h10 * h * m[i] + h01 * V[i + 1] + h11 * h * m[i + 1];
  };
}

// angle(t) = 2*pi * integral of rps, plus one-off eased turns {t0, dur, turns}
export function makeRotation(rpsKeys, extra = [], end = 60) {
  const rps = monotone(rpsKeys), DT = 1 / 1200, N = Math.ceil(end / DT) + 2, tab = new Float64Array(N);
  for (let i = 1; i < N; i++) { const t = i * DT; tab[i] = tab[i - 1] + Math.PI * (rps(t - DT) + rps(t)) * DT; }
  const base = t => { if (t <= 0) return 0; const x = t / DT, i = Math.min(N - 2, Math.floor(x)); return tab[i] + (tab[i + 1] - tab[i]) * (x - i); };
  const ex = t => extra.reduce((s, e) => s + 2 * Math.PI * e.turns * smoother((t - e.t0) / e.dur), 0);
  const theta = t => base(t) + ex(t);
  const omega = t => (theta(t + 1e-3) - theta(t - 1e-3)) / 2e-3;   // rad/s, includes the one-off turns
  return { rps, theta, omega };
}

export const POSE_FIELDS = ['sit', 'walk', 'armFwd', 'armOut', 'rArmX', 'lArmX', 'rArmZ', 'lArmZ', 'legFwd', 'legOut', 'lean', 'headP', 'headY', 'headR',
  'scratch', 'stretch', 'thumb', 'cf', 'air', 'spot', 'dizzy', 'wide', 'brow', 'tilt', 'mouth', 'smile', 'lid', 'gaze', 'gazeY', 'elb', 'rElb', 'lElb', 'knee', 'rLegX', 'lLegX', 'rKneeX'];

export class Spinner {
  // spec: { rot: makeRotation(...), place(t) -> {B, off, pL, baseY, axis, tilt}, pose: keys over POSE_FIELDS, spotAt(t) -> [x,y,z]|null }
  constructor(rig, spec, end) {
    this.rig = rig; this.spec = spec; this.id = spec.id;
    this.outer = new THREE.Group(); this.spinG = new THREE.Group(); this.tiltG = new THREE.Group();
    this.outer.add(this.spinG); this.spinG.add(this.tiltG); this.tiltG.add(rig.root);
    this.hold = new THREE.Group(); this.tiltG.add(this.hold);          // two-hand grip point (arms straight forward)
    this.pose = makeBlend(spec.pose, POSE_FIELDS);
    this.blink = blinkTrack(spec.seed || 3, end + 2, spec.blinks || []);
    // walked distance table -> foot-locked gait phase
    const DT = 1 / 240, N = Math.ceil(end / DT) + 2; this.dist = new Float64Array(N); this.DT = DT;
    let prev = spec.place(0).B;
    for (let i = 1; i < N; i++) { const B = spec.place(i * DT).B; this.dist[i] = this.dist[i - 1] + Math.hypot(B[0] - prev[0], B[2] - prev[2]); prev = B; }
  }
  walked(t) { const x = clamp(t / this.DT, 0, this.dist.length - 2), i = Math.floor(x); return this.dist[i] + (this.dist[i + 1] - this.dist[i]) * (x - i); }
  rps(t) { return Math.abs(this.spec.rot.omega(t)) / (2 * Math.PI); }
  yaw(t) { return this.spec.rot.theta(t) + this.spec.place(t).off; }
  pos(t) { return this.spec.place(t).B; }

  apply(t, strobeYaw = null) {
    const R = this.rig, P = R.parts, S = R.rest, pl = this.spec.place(t), K = this.pose(t);
    if (pl.pose) Object.assign(K, pl.pose);   // placement-driven channels (sit) stay in sync with the pivot
    const B = pl.B, pL = pl.pL || [0, 0.75, 0], baseY = pl.baseY || 0, ax = pl.axis || [0, 0], tl = pl.tilt || [0, 0];
    const yaw = strobeYaw ?? this.spec.rot.theta(t) + pl.off;
    const W = Math.abs(this.spec.rot.omega(t));
    this.outer.position.set(B[0], B[1] + pL[1] + baseY, B[2]);
    this.outer.rotation.set(ax[0], 0, ax[1]);
    this.spinG.rotation.set(0, yaw, 0);
    this.tiltG.position.set(pL[0], 0, pL[2]);
    this.tiltG.rotation.set(tl[0], 0, tl[1]);
    R.root.position.set(-pL[0], -pL[1], -pL[2]);
    this.hold.position.set(-pL[0], 1.34 - pL[1], 0.62 - pL[2]);
    R.root.visible = !this.spec.vis || this.spec.vis(t);

    for (const k in P) { P[k].rotation.set(0, 0, 0); P[k].position.copy(S[k]); }
    const cf = K.cf || 1, air = clamp(K.air, 0, 1);
    // centrifugal flare: tan(angle) ~ w^2 r / g, arms saturate horizontal around 1.5 rps
    const armCF = Math.atan(W * W * 0.031) * cf, legCF = Math.atan(W * W * (0.004 + 0.016 * air)) * cf * (0.5 + 0.5 * air);
    const breath = Math.sin(t * 2.1) * 0.02;
    // gait (only while walking is enabled and the feet actually travel)
    const dist = this.walked(t), v = (this.walked(t + 0.05) - this.walked(t - 0.05)) / 0.1;
    const A = clamp(K.walk, 0, 1) * sst((v - 0.05) / 0.35), th = 0.5 * tri(dist / (R.legLen * 0.36)) * A;
    const sit = clamp(K.sit, 0, 1);
    R.model.position.y = 1.5 - 0.625 * sit - R.legLen * (1 - Math.cos(th));
    P.rLeg.rotation.x = th - Math.PI / 2 * sit - K.legFwd - K.rLegX; P.lLeg.rotation.x = -th - Math.PI / 2 * sit - K.legFwd - K.lLegX;
    P.rLeg.rotation.z = -(K.legOut + legCF); P.lLeg.rotation.z = K.legOut + legCF;
    // idle life (FA-style head drift + body sway) so nobody stands frozen while the VO runs
    const ph = (this.spec.seed || 3) * 1.7, idl = this.spec.idle ?? 1;
    P.upper.rotation.x = K.lean + breath * 0.3;
    P.upper.rotation.z = 0.022 * Math.sin(t * 0.9 + ph) * idl;
    // arms: forward raise (x, negative = forward), abduction (z), stretch overhead, scratching the ground
    const sc = clamp(K.scratch, 0, 1), scr = Math.sin(t * 15) * 0.55 * sc, st = clamp(K.stretch, 0, 1);
    const fwd = K.armFwd + 2.9 * st;
    const idle = (1 - clamp(W / 2, 0, 1)) * (0.05 + 0.03 * Math.cos(t * 1.8));
    const swing = 0.55 * th * (1 - sst(fwd / 0.6));   // gait arm swing, opposite leg; off while carrying
    P.rArm.rotation.x = -(fwd + K.rArmX) + scr + breath - swing;
    P.lArm.rotation.x = -(fwd + K.lArmX) - scr + breath + swing;
    P.rArm.rotation.z = -(armCF + K.armOut + K.rArmZ + idle) * (1 - 0.6 * st);
    P.lArm.rotation.z = (armCF + K.armOut + K.lArmZ + idle) * (1 - 0.6 * st);
    R.thumb.visible = K.thumb > 0.5;
    // bendy elbows/knees: relaxed bend, carry bend, follow-through on fast arm moves, gait knee lift
    if (P.rElb) {
      const Kp = this.pose(t - 0.06), fp = Kp.armFwd + 2.9 * clamp(Kp.stretch, 0, 1);
      const sp = Math.min(6, (Math.abs(fwd - fp) + Math.abs(K.rArmX - Kp.rArmX) + Math.abs(K.rArmZ - Kp.rArmZ)) / 0.06);
      const sq = Math.min(6, (Math.abs(fwd - fp) + Math.abs(K.lArmX - Kp.lArmX) + Math.abs(K.lArmZ - Kp.lArmZ)) / 0.06);
      const carry = sst(fwd / 0.9) * (1 - sst((fwd - 1.9) / 0.7));
      const eb = 0.12 + 0.025 * Math.sin(t * 1.8 + ph) * idl + 0.2 * carry + 0.22 * A + (K.elb || 0);
      const eR = clamp(eb + 0.07 * sp + 0.14 * A * Math.max(0, th / 0.5) + (K.rElb || 0), 0, 1.7);
      const eL = clamp(eb + 0.07 * sq + 0.14 * A * Math.max(0, -th / 0.5) + (K.lElb || 0), 0, 1.7);
      P.rElb.rotation.x = -eR; P.rElbJ.rotation.x = -eR / 2; P.rElbJ.scale.y = jointK(eR);
      P.lElb.rotation.x = -eL; P.lElbJ.rotation.x = -eL / 2; P.lElbJ.scale.y = jointK(eL);
      const kb = 0.04 + (K.knee || 0);
      const kR = clamp(kb + (K.rKneeX || 0) + A * (0.08 + 1.1 * Math.max(0, th) / 0.5 * 0.5), 0, 2.4);
      const kL = clamp(kb + A * (0.08 + 1.1 * Math.max(0, -th) / 0.5 * 0.5), 0, 2.4);
      P.rKnee.rotation.x = kR; P.rKneeJ.rotation.x = kR / 2; P.rKneeJ.scale.y = jointK(kR);
      P.lKnee.rotation.x = kL; P.lKneeJ.rotation.x = kL / 2; P.lKneeJ.scale.y = jointK(kL);
      bendRig(R);
    }
    // head: lags behind the spin, or "spots" a target (dancer trick: holds on it, then whips round)
    let hy = K.headY + (0.06 * Math.sin(t * 0.8 + ph) + 0.025 * Math.sin(t * 2.1 + 2 * ph)) * idl, hp = K.headP + 0.03 * Math.sin(t * 1.15 + ph) * idl;
    const lag = strobeYaw != null ? 0 : 0.45 * Math.tanh(W / 6);
    const spot = clamp(K.spot, 0, 1), tgt = this.spec.spotAt && spot > 0 ? this.spec.spotAt(t) : null;
    if (tgt) {
      this.rig.root.updateWorldMatrix(true, false);
      const hx = B[0], hz = B[2];
      const rel = clamp(wrap(Math.atan2(tgt[0] - hx, tgt[2] - hz) - yaw), -1.7, 1.7);
      const pitch = clamp(Math.atan2(-(tgt[1] - (B[1] + 1.6)), Math.hypot(tgt[0] - hx, tgt[2] - hz)), -1.0, 0.8);
      hy += spot * rel + (1 - spot) * -lag; hp += spot * pitch;
    } else hy -= lag;
    const dz = clamp(K.dizzy, 0, 1);
    P.head.rotation.y = hy - P.upper.rotation.y;
    P.head.rotation.x = hp - P.upper.rotation.x + Math.sin(t * 5.5) * 0.12 * dz;
    P.head.rotation.z = K.headR + Math.sin(t * 4.2) * 0.22 * dz;
    if (R.face) R.face.update({
      lid: K.lid, wide: clamp(K.wide, 0, 1), brow: clamp(K.brow, -1, 1), tilt: clamp(K.tilt, -1, 1), mouth: clamp(K.mouth, 0, 1), smile: K.smile,
      iris: 1, blink: this.blink(t) * (1 - clamp(K.wide, 0, 1) * 0.8),
      gaze: clamp(K.gaze + Math.sin(t * 7.3) * 0.9 * dz, -1, 1),
    });
  }
}

// Chicken: spec.at(t) -> {p:[x,y,z], yaw, walk, peck, flap, roll, pitch, look}
export class Chicken {
  constructor(rig, spec) { this.rig = rig; this.spec = spec; this.id = spec.id; }
  apply(t) {
    const R = this.rig, P = R.parts, S = R.rest, s = this.spec.at(t);
    R.root.visible = !!s;
    if (!s) return;
    for (const k in P) { P[k].rotation.set(0, 0, 0); P[k].position.copy(S[k]); }
    R.root.position.set(...s.p);
    R.root.rotation.set(s.pitch || 0, s.yaw || 0, s.roll || 0, 'YXZ');
    const ph = t * 13, w = s.walk || 0;
    const th = 0.7 * Math.sin(ph) * w;                                 // FA-style leg swing
    P.rLeg.rotation.x = th; P.lLeg.rotation.x = -th;
    P.body.rotation.x = Math.sin(t * 2.3) / 60;
    // head: bob forward with each step, peck down, idle drift
    const pk = clamp(s.peck || 0, 0, 1), pkc = pk * (0.5 + 0.5 * Math.sin(t * 16));
    P.head.position.z += (Math.max(0, Math.sin(ph * 2)) * 0.06 * w) + pkc * 0.08;
    P.head.position.y -= pkc * 0.12;
    P.head.rotation.x = pkc * 1.1 + (s.look || 0) + Math.sin(t * 1.7) * 0.05;
    P.head.rotation.y = Math.sin(t * 0.9 + 1) * 0.25 * (1 - pk) * (1 - w);
    const fl = clamp(s.flap || 0, 0, 1), fa = fl * (0.5 + 0.7 * Math.abs(Math.sin(t * 38)));
    P.rWing.rotation.z = -fa; P.lWing.rotation.z = fa;   // tips swing outward
    P.rWing.rotation.x = P.lWing.rotation.x = -0.15 * fl;
  }
}
