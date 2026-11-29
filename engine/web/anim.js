// Actor simulation: smooth Hermite paths, foot-locked gait, spring head-look, mood layers.
// Gait/idle formulas ported from Fresh Animations v1.11.2 villager_animations.jpm (triangle-wave legs, breathing, idle head drift).
import * as THREE from './vendor/three.module.js';
import { blinkTrack } from './face.js';

export const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const tri = x => Math.asin(Math.sin(x));            // FA: asin(sin(limb_swing))
const sst = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const rad = d => d * Math.PI / 180;

// cubic Hermite through keys {t, p:[..], v?:[..], stop?}
export function makeTrack(keys) {
  keys = keys.map(k => ({ ...k, p: [].concat(k.p) }));
  const n = keys.length, dim = keys[0].p.length;
  keys.forEach((k, i) => {
    if (k.v) { k.m = [].concat(k.v); return; }
    if (k.stop || i === 0 || i === n - 1) { k.m = new Array(dim).fill(0); return; }
    const a = keys[i - 1], b = keys[i + 1];
    k.m = k.p.map((_, d) => (b.p[d] - a.p[d]) / (b.t - a.t));
  });
  return t => {
    if (t <= keys[0].t) return keys[0].p.map((p, d) => p + keys[0].m[d] * (t - keys[0].t));
    if (t >= keys[n - 1].t) return keys[n - 1].p.map((p, d) => p + keys[n - 1].m[d] * (t - keys[n - 1].t));
    let i = 0; while (keys[i + 1].t < t) i++;
    const a = keys[i], b = keys[i + 1], dt = b.t - a.t, s = (t - a.t) / dt;
    const h00 = 2 * s * s * s - 3 * s * s + 1, h10 = s * s * s - 2 * s * s + s, h01 = -2 * s * s * s + 3 * s * s, h11 = s * s * s - s * s;
    return a.p.map((p, d) => h00 * p + h10 * dt * a.m[d] + h01 * b.p[d] + h11 * dt * b.m[d]);
  };
}
// smoothstep between scalar keys {t, ...fields}
export function makeBlend(keys, fields) {
  return t => {
    const o = {}; for (const f of fields) o[f] = 0;
    if (!keys || !keys.length) return o;
    let i = 0; while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
    const a = keys[i], b = keys[i + 1];
    for (const f of fields) {
      const va = a[f] ?? 0;
      if (!b || t <= a.t) { o[f] = t < a.t && i === 0 ? va : va; continue; }
      const dur = b.dur ?? Math.min(b.t - a.t, 1.2), s = sst((t - (b.t - dur)) / dur);
      o[f] = va + ((b[f] ?? 0) - va) * s;
    }
    return o;
  };
}
const spring = (s, target, w, dt) => { const acc = w * w * (target - s.x) - 2 * w * s.v; s.v += acc * dt; s.x += s.v * dt; };

let rngSeed = 1;
const rnd = () => { rngSeed = (rngSeed * 16807) % 2147483647; return (rngSeed - 1) / 2147483646; };

export class Actor {
  constructor(rig, spec, ground) {
    this.rig = rig; this.spec = spec; this.id = spec.id; this.ground = ground;
    this.path = makeTrack(spec.path);
    this.yawTrack = spec.yaw ? makeTrack(spec.yaw.map(k => ({ t: k.t, p: [k.a], stop: true }))) : null;
    this.mood = makeBlend(spec.mood, ['cur', 'nerv', 'fear', 'nov', 'tilt', 'brace']);
    this.faceKeys = makeBlend(spec.face, ['lid', 'wide', 'brow', 'tilt', 'mouth', 'stare']);
    this.blink = blinkTrack(spec.seed || 7, 60, (spec.flinch || []).map(t => t - 0.02));
    // saccades: small eye darts, held 0.25-0.6 s, eased over 40 ms
    { let s = (spec.seed || 7) * 31 + 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      this.sacc = []; for (let t = 0; t < 60; t += 0.25 + r() * 0.35) this.sacc.push([t, r() * 2 - 1]); }
    rngSeed = spec.seed || 7; rnd(); this.rnd = rnd(); this.r = Math.PI * this.rnd * 4;
    this.c = rig.kind === 'player' ? 0.36 : 1 / 2.8;
    this.events = [];
    this.reset();
  }
  reset() {
    const p = this.path(0);
    this.pos = new THREE.Vector3(p[0], 0, p[1]);
    this.yaw = this.yawTrack ? this.yawTrack(0)[0] : (this.spec.yaw0 ?? 0);
    this.yawS = { x: this.yaw, v: 0 };
    this.vel = new THREE.Vector3(); this.ls = 0; this.amt = { x: 0, v: 0 };
    this.hy = { x: 0, v: 0 }; this.hp = { x: 0, v: 0 }; this.brake = { x: 0, v: 0 };
    this.vf = 0; this.prevVf = 0; this.stepIdx = null; this.flinch = 0; this.t = 0;
    this.speed = 0; this.yawRate = 0; this.followTarget = undefined; this.events = [];
  }
  lookTarget(t, actors) {
    const L = this.spec.look; if (!L) return null;
    let k = null; for (const x of L) if (x.t <= t) k = x;
    if (!k || !k.at) return null;
    if (typeof k.at === 'string') { const a = actors[k.at]; return { p: new THREE.Vector3(a.pos.x, a.pos.y + a.rig.eye, a.pos.z), w: k.w || 7 }; }
    return { p: new THREE.Vector3(...k.at), w: k.w || 7 };
  }
  step(t, dt, actors) {
    const p = this.path(t), p2 = this.path(t + 1e-3);
    const nx = p[0], nz = p[1];
    this.vel.set((p2[0] - p[0]) / 1e-3, 0, (p2[1] - p[1]) / 1e-3);
    this.pos.set(nx, this.ground(nx, nz), nz);
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    // body yaw
    const prevYaw = this.yawS.x;
    if (this.yawTrack) { this.yawS.x = this.yawTrack(t)[0]; this.yawS.v = 0; }
    else {
      let target = this.yawS.x;
      if (this.speed > 0.15) { target = this.yawS.x + wrap(Math.atan2(this.vel.x, this.vel.z) - this.yawS.x); this.followTarget = target; }
      else {
        const lt = this.lookTarget(t, actors);
        // body turns only when the head alone can't reach (keeps a 0.35 rad head offset, like FA body.ry follow)
        if (this.followTarget === undefined) this.followTarget = this.yawS.x;
        if (lt && this.spec.follow !== false) {
          const want = wrap(Math.atan2(lt.p.x - this.pos.x, lt.p.z - this.pos.z) - this.followTarget);
          if (Math.abs(want) > rad(this.spec.followDeg || 55)) this.followTarget += want - Math.sign(want) * 0.35;
        }
        target = this.followTarget;
      }
      spring(this.yawS, target, this.spec.turnW || 5, dt);
    }
    this.yaw = this.yawS.x;
    this.yawRate = (this.yaw - prevYaw) / dt;
    // gait: forward speed + a little stepping when turning in place
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    this.vf = this.vel.x * fx + this.vel.z * fz;
    const turnStep = Math.abs(this.yawRate) * 0.22;
    const eff = Math.abs(this.vf) > 0.02 ? this.vf + Math.sign(this.vf) * turnStep : turnStep;
    const run = clamp((this.speed - 2.3) / 1.6, 0, 1);
    this.c = (this.rig.kind === 'player' ? 0.36 : 1 / 2.8) + 0.24 * run;
    this.run = run;
    this.ls += eff / (this.rig.legLen * this.c) * dt;
    spring(this.amt, Math.abs(eff) > 0.08 ? 1 : 0, 9, dt);
    // footsteps: one per half cycle while the legs are actually moving
    const si = Math.floor((this.ls - Math.PI / 2) / Math.PI);
    if (this.stepIdx !== null && si !== this.stepIdx && this.amt.x > 0.35 && this.visible(t)) this.events.push({ t, id: this.id, x: this.pos.x, z: this.pos.z, run });
    this.stepIdx = si;
    // braking lean
    const af = (this.vf - this.prevVf) / dt; this.prevVf = this.vf;
    spring(this.brake, clamp(af * 0.035, -0.28, 0.2), 14, dt);
    // head look (springs)
    const lt = this.lookTarget(t, actors);
    let dy = 0, dp = 0, w = 6;
    if (lt) {
      const ex = this.pos.x, ey = this.pos.y + this.rig.eye, ez = this.pos.z;
      const dx = lt.p.x - ex, dz = lt.p.z - ez;
      dy = clamp(wrap(Math.atan2(dx, dz) - this.yaw), -1.25, 1.25);
      dp = clamp(Math.atan2(-(lt.p.y - ey), Math.hypot(dx, dz)), -0.6, 0.7);
      w = lt.w;
    }
    const prevHy = this.hy.x;
    spring(this.hy, dy, w, dt); spring(this.hp, dp, w, dt);
    this.gazeRes = lt ? dy - this.hy.x : 0;   // eyes lead the head, then settle as it catches up
    this.hyRate = (this.hy.x - prevHy) / dt;
    this.t = t;
  }
  saccade(t) {
    let i = 0; while (i < this.sacc.length - 1 && this.sacc[i + 1][0] <= t) i++;
    const [t0, v] = this.sacc[i], pv = i ? this.sacc[i - 1][1] : 0;
    return pv + (v - pv) * sst((t - t0) / 0.04);
  }
  faceParams(t, m, fl) {
    const F = this.faceKeys(t), flash = clamp(fl, 0, 1);
    const f = { lid: F.lid, wide: F.wide, brow: F.brow, tilt: F.tilt, mouth: F.mouth, iris: 1, blink: this.blink(t) * (1 - F.stare) };
    let darts = 0.12;
    if (this.rig.kind === 'player') {
      f.brow += 0.5 * m.cur + 0.2 * m.nerv + 0.8 * m.fear + 0.6 * flash;
      f.tilt += 0.8 * m.nerv + 1.0 * m.fear;
      f.wide += 0.2 * m.cur + 0.25 * m.nerv + 0.9 * m.fear + 0.9 * flash;
      f.mouth += 0.12 * m.nerv + 0.45 * m.fear + 0.7 * flash;
      f.iris = 1 - 0.4 * m.fear;
      darts = 0.15 + 0.6 * m.nerv + 0.3 * m.fear;
    } else darts *= 1 - F.stare;
    f.wide = clamp(f.wide, 0, 1); f.mouth = clamp(f.mouth, 0, 1); f.brow = clamp(f.brow, -1, 1); f.tilt = clamp(f.tilt, -1, 1);
    f.gaze = clamp(this.gazeRes * 2.2 + this.saccade(t) * darts, -1, 1);
    f.hideEyes = f.hideMouth = !!(this.spec.hideFace && this.spec.hideFace(t));
    return f;
  }
  visible(t) { const v = this.spec.vis; return !v || (t >= v[0] && t < v[1]); }

  apply(t) {
    const R = this.rig, P = R.parts, S = R.rest, m = this.mood(t);
    R.root.visible = this.visible(t);
    R.root.position.copy(this.pos);
    if (this.spec.hop) R.root.position.y += this.spec.hop(t);
    R.root.rotation.y = this.yaw;
    for (const k in P) { P[k].rotation.set(0, 0, 0); P[k].position.copy(S[k]); }
    const age = t * 20, rr = this.rnd, r = this.r, A = this.amt.x;
    const breathK = 1 + 0.7 * m.nerv + 1.2 * m.fear;
    const b = age / (11 - rr * 2) * breathK;
    const th = this.c * tri(this.ls) * clamp(A, 0, 1);
    const fl = (this.spec.flinch || []).reduce((s, ft) => { const x = (t - ft) / 0.09; return s + (x > 0 ? x * Math.exp(1 - x) : 0); }, 0);
    const nov = m.nov ?? 0;
    const drift = Math.sin(r + age / 10 + Math.sin(r * 2 + age / 5) / 2);
    const trem = m.fear * 0.010 * (Math.sin(t * 41 + r) + 0.6 * Math.sin(t * 67 + 2 * r));

    // legs + hip drop (feet stay on the ground: hip height = leg length * cos)
    P.rLeg.rotation.x = th; P.lLeg.rotation.x = -th;
    const splay = (1 - clamp(A, 0, 1)) * rad(R.kind === 'villager' ? 8 - 5 * rr : 5);
    P.rLeg.rotation.y = -splay; P.lLeg.rotation.y = splay;
    R.model.position.y = 1.5 - R.legLen * (1 - Math.cos(th));
    const ls = this.ls, sp = clamp(this.speed / 1.5, 0, 1) * clamp(A, 0, 1);

    if (R.kind === 'player') {
      const lean = 0.05 * sp + 0.10 * this.run + m.cur * 0.07 - m.nerv * 0.03 - m.fear * 0.07 + Math.sin(r + b) / 60 - fl * 0.16 - this.brake.x * 0.9;
      P.upper.rotation.x = lean;
      P.upper.rotation.y = -Math.sin(ls) * (0.09 + 0.1 * this.run) * clamp(A, 0, 1);
      P.upper.rotation.z = trem * 0.5 + m.tilt * 0.06;
      P.upper.position.x += Math.sin(ls) * 0.25 / 16 * clamp(A, 0, 1);
      // arms: opposite to legs + vanilla idle sway + mood
      const sw = 0.85 + 0.5 * this.run;
      const idleZ = 0.045 + 0.035 * Math.cos(age * 0.09 * breathK), idleX = Math.sin(age * 0.067 * breathK) * 0.045;
      const shoulder = (0.45 * m.nerv + 0.8 * m.fear) / 16;
      P.rArm.rotation.x = -th * sw + idleX - 0.16 * m.nerv - 0.55 * m.fear - 0.35 * fl - 0.3 * m.brace;
      P.lArm.rotation.x = th * sw - idleX - 0.12 * m.nerv - 0.50 * m.fear - 0.35 * fl - 0.3 * m.brace;
      P.rArm.rotation.z = -idleZ + 0.10 * m.nerv + 0.20 * m.fear - 0.30 * fl + trem;
      P.lArm.rotation.z = idleZ - 0.08 * m.nerv - 0.18 * m.fear + 0.30 * fl - trem;
      P.rArm.position.y += shoulder; P.lArm.position.y += shoulder;
      // head: aim minus body twist/lean so the gaze holds, plus FA idle drift
      P.head.rotation.y = this.hy.x - P.upper.rotation.y + drift / 6 * nov;
      P.head.rotation.x = this.hp.x - lean + Math.sin(r + b) / 50 + 0.05 * m.fear;
      P.head.rotation.z = drift / 20 * nov + m.tilt * 0.12 - trem;
    } else if (R.kind === 'golem') {
      // iron golem: Fresh Animations iron_golem_animations.jpm style — heavy body sway, arms swing against the legs, breathing
      const up = this.spec.armsUp ? this.spec.armsUp(t) : 0;
      P.upper.rotation.x = Math.sin(r + b) / 60 + 0.08 * sp - 0.1 * fl;
      P.upper.rotation.y = -Math.sin(ls) / 5 * sp + Math.sin(r + b) / 25 * (1 - sp);
      P.upper.position.y -= (Math.cos(ls * 2) * 0.6 * sp) / 16;
      P.rArm.rotation.x = -th * 1.15 - up + Math.sin(r + b) / 40;
      P.lArm.rotation.x = th * 1.15 - up * 0.9 - Math.sin(r + b) / 40;
      P.rArm.rotation.z = -0.03 - 0.02 * Math.cos(age * 0.09); P.lArm.rotation.z = 0.03 + 0.02 * Math.cos(age * 0.09);
      P.head.rotation.y = this.hy.x - P.upper.rotation.y + drift / 8 * nov;
      P.head.rotation.x = this.hp.x - P.upper.rotation.x + Math.sin(r + b) / 70;
      P.head.rotation.z = drift / 25 * nov;
    } else {
      // Fresh Animations villager port (px offsets converted: MC y down)
      P.upper.rotation.x = Math.sin(r + b) / 60 + 0.04 * sp;
      P.upper.rotation.y = -Math.sin(ls) / 10 * sp;
      P.upper.rotation.z = -drift / 20 * nov * 0.5;
      P.upper.position.x += (Math.sin(Math.PI / 4 + ls) / 3 * sp) / 16;
      P.upper.position.y -= (0.15 * sp - Math.cos(rad(45) + ls * 2 + Math.cos(ls * 2) / 2) / 3 * sp) / 16;
      P.arms.rotation.x = -0.75 + (-Math.sin(rad(-45) + ls * 2 - Math.sin(ls * 2) / 3) / 8 - rad(5 + 15 * rr)) * sp - (this.spec.armsUp ? this.spec.armsUp(t) : 0);
      P.arms.position.y -= (Math.sin(r + b - rad(60)) / 7) / 16;
      P.head.rotation.y = this.hy.x - P.upper.rotation.y + drift / 6 * nov;
      P.head.rotation.x = this.hp.x - P.upper.rotation.x + Math.sin(r + b) / 70;
      P.head.rotation.z = drift / 20 * nov + m.tilt * 0.14;
      P.nose.rotation.z = clamp(-this.hyRate * 0.08, -0.25, 0.25);
    }
    if (R.face) R.face.update(this.faceParams(t, m, fl));
  }
}
