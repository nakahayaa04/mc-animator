// Face rig on the head's front face (BBS / Mine-imator style "eye rig"): sclera, sliding iris, eyelids with lash,
// brows that raise and tilt, a mouth that opens. Planes sit a hair in front of the skin, under the hat layer.
// Layout units are skin pixels on the 8-wide front face (col 0 = image left = entity's right, row 0 = top).
import * as THREE from './vendor/three.module.js';

export const LAYOUTS = {
  player: { player: 1,
    // skin-hanss: eyes 2x2 at rows 4-5 (white outer column, dark-brown iris inner column), hair fringe rows 0-3 under the hat layer
    headH: 8, sclera: 0xf4efec, iris: 0x332015, lid: 0xeac4a7, lash: 0x3a2618, brow: 0x3d2a22, mouth: 0x5a2a22,
    eyes: [{ x: 1, row: 4, w: 2, h: 2, iris: 1 }, { x: 5, row: 4, w: 2, h: 2, iris: 0 }],
    brows: [{ x: 1, row: 3.15, w: 2 }, { x: 5, row: 3.15, w: 2 }], browH: 0.7, browZ: 28,   // in front of the 0.5 px hat layer
    mouthAt: { x: 4, row: 6.6, w: 2, base: 0 },
  },
  villager: {
    headH: 10, sclera: 0xffffff, iris: 0x009611, lid: 0xb78272, lash: 0x5a3626, brow: 0x332411, mouth: 0x4a2a20,
    eyes: [{ x: 1, row: 6, w: 2, h: 1, iris: 1 }, { x: 5, row: 6, w: 2, h: 1, iris: 0 }],
    brows: [{ x: 1, row: 5, w: 3 }, { x: 4, row: 5, w: 3 }], browH: 1,
    mouthAt: { x: 4, row: 8, w: 4, base: 1 },
    // vanilla pixels the rig replaces (texture coords): unibrow + mouth, painted with the skin around them
    erase: [[9, 13, 6, 1, '#b78272'], [10, 16, 4, 1, '#b37b62']],
  },
  // per-skin player layouts from pixel dumps of each 8x8 face; erase = skin pixels the rig replaces (texture coords)
  utama: { player: 1, headH: 8, sclera: 0xdbd9d9, iris: 0xd40000, lid: 0xffcbb1, lash: 0x2a1f18, brow: 0x2a1f18, mouth: 0x7a3426,
    eyes: [{ x: 1, row: 4, w: 2, h: 2 }, { x: 5, row: 4, w: 2, h: 2 }], brows: [{ x: 1, row: 3.15, w: 2 }, { x: 5, row: 3.15, w: 2 }], browH: 0.7, browZ: 28,
    mouthAt: { x: 4, row: 6.6, w: 2, base: 0 } },
  wons: { player: 1, headH: 8, sclera: 0xe5e5e5, iris: 0x3c2a20, lid: 0xddbba9, lash: 0x2e1d19, brow: 0x2e1d19, mouth: 0x6a3428,
    eyes: [{ x: 1, row: 5, w: 2, h: 2 }, { x: 5, row: 5, w: 2, h: 2 }], brows: [{ x: 1, row: 4, w: 2 }, { x: 5, row: 4, w: 2 }], browH: 0.75, browZ: 28,
    mouthAt: { x: 4, row: 7.05, w: 2, base: 0 }, mouthH: 0.9, erase: [[9, 12, 2, 1, '#52382c'], [13, 12, 2, 1, '#52382c']] },
  elbat: { player: 1, headH: 8, sclera: 0xede3dd, iris: 0x0f5c05, lid: 0xd08c80, lash: 0x1e0f01, brow: 0x140a01, mouth: 0x7a3a30,
    eyes: [{ x: 1, row: 5, w: 2, h: 2 }, { x: 5, row: 5, w: 2, h: 2 }], brows: [{ x: 1, row: 4, w: 2 }, { x: 5, row: 4, w: 2 }], browH: 0.8, browZ: 28,
    mouthAt: { x: 4, row: 7.05, w: 2, base: 0 }, mouthH: 0.9, erase: [[9, 12, 2, 1, '#452403'], [13, 12, 2, 1, '#452403']] },
  riah: { player: 1, headH: 8, sclera: 0xffffff, iris: 0x3f3130, lid: 0xb3736d, lash: 0x322a2b, brow: 0x322a2b, mouth: 0x7a3e3a,
    eyes: [{ x: 1, row: 5, w: 2, h: 2 }, { x: 5, row: 5, w: 2, h: 2 }], brows: [{ x: 1, row: 4, w: 2 }, { x: 5, row: 4, w: 2 }], browH: 0.7, browZ: 28,
    mouthAt: { x: 4, row: 7.05, w: 2, base: 0 }, mouthH: 0.9, erase: [[9, 12, 2, 1, '#b3736d'], [13, 12, 2, 1, '#b3736d']] },
  hsif: { player: 1, headH: 8, sclera: 0xffffff, iris: 0x2a1a0e, lid: 0xaf6d49, lash: 0x2b1b14, brow: 0x3f231c, mouth: 0x4a2416,
    eyes: [{ x: 1, row: 4, w: 2, h: 2 }, { x: 5, row: 4, w: 2, h: 2 }], brows: [{ x: 1, row: 3.15, w: 2 }, { x: 5, row: 3.15, w: 2 }], browH: 0.7, browZ: 28,
    mouthAt: { x: 4, row: 6.6, w: 2, base: 0 } },
  // paw (mom): purple hair, eyes 2x2 at rows 5-6 (white outer col, grey iris inner col), black lash row 4 under a full hat row; no mouth on the skin
  paw: { player: 1, headH: 8, sclera: 0xded3d9, iris: 0x3a3c4c, lid: 0xe7c49b, lash: 0x101012, brow: 0x1c1424, mouth: 0x8a4040,
    eyes: [{ x: 1, row: 5, w: 2, h: 2 }, { x: 5, row: 5, w: 2, h: 2 }], brows: [{ x: 1, row: 4, w: 2 }, { x: 5, row: 4, w: 2 }], browH: 0.7, browZ: 28,
    mouthAt: { x: 4, row: 7.05, w: 2, base: 0 }, mouthH: 0.9 },
  lana: { player: 1, headH: 8, sclera: 0xfbfbfb, iris: 0x1e621f, lid: 0xf2dbbb, lash: 0x8a4a1a, brow: 0xb5601c, mouth: 0x8a3a34,
    eyes: [{ x: 1, row: 4, w: 2, h: 1 }, { x: 5, row: 4, w: 2, h: 1 }], brows: [{ x: 1, row: 3.1, w: 2 }, { x: 5, row: 3.1, w: 2 }], browH: 0.6, browZ: 5,
    mouthAt: { x: 4, row: 6, w: 2, base: 0 }, mouthH: 1.9, erase: [[11, 14, 2, 1, '#f2dbbb']] },
};

const P = 1 / 16;
function quad(color, layer) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ color }));
  m.receiveShadow = true; m.renderOrder = layer; m.userData.z = layer;
  return m;
}

export function makeFaceRig(rig, kind) {
  const L = LAYOUTS[kind], head = rig.parts.head, root = new THREE.Group(), isP = !!L.player;
  root.position.z = 4 * P; head.add(root);
  // face-local pixel -> head-local position (x right of image = -x? image left is -x)
  const fx = c => (-4 + c) * P, fy = r => (L.headH - r) * P;
  const place = (m, x0, yTop, w, h, z) => { m.scale.set(Math.max(w, 1e-4) * P, Math.max(h, 1e-4) * P, 1); m.position.set(fx(x0) + w * P / 2, fy(yTop) - h * P / 2, z * 0.02 * P); m.visible = w > 1e-3 && h > 1e-3; };
  const eyes = L.eyes.map(e => {
    const o = { e, sclera: quad(L.sclera, 1), iris: quad(L.iris, 2), lid: quad(L.lid, 3), lash: quad(L.lash, 4) };
    root.add(o.sclera, o.iris, o.lid, o.lash); return o;
  });
  const brows = L.brows.map((b, i) => { const m = quad(L.brow, 5); root.add(m); return { b, m, side: i === 0 ? -1 : 1 }; });
  const mouth = quad(L.mouth, 1); root.add(mouth);
  const corners = [quad(L.mouth, 1), quad(L.mouth, 1)]; root.add(...corners);   // smile: corners lift above the line

  function update(f) {
    // f: blink 0..1, lid 0..1 (baseline droop), wide 0..1, gaze -1..1 (entity left +), iris 0.4..1, brow -1..1, tilt -1..1 (worried +), mouth 0..1, hideEyes, hideMouth
    for (const o of eyes) {
      const e = o.e, up = f.wide * 0.6;                      // eyes open past the skin line when afraid
      const top = e.row - up, h = e.h + up;
      place(o.sclera, e.x, top, e.w, h, 1);
      const iw = Math.max(0.45, f.iris), ih = h * (0.55 + 0.45 * f.iris);
      // conjugate gaze: both irises start centred and get the exact same shift, so neither eye can hit its edge first
      const travel = (e.w - iw) / 2, ox = travel + THREE.MathUtils.clamp(f.gaze, -1, 1) * travel;
      place(o.iris, e.x + ox, top + (h - ih) / 2, iw, ih, 2);
      const close = THREE.MathUtils.clamp(Math.max(f.blink, f.lid), 0, 1), lh = close * h;
      place(o.lid, e.x, top, e.w, lh, 3);
      // tilted lid edge: worried = inner corner raised; mirrored per eye
      const inner = e.x < 4 ? 1 : -1;
      o.lid.rotation.z = close > 0.05 && close < 0.95 ? inner * f.tilt * 0.22 : 0;
      place(o.lash, e.x, top + lh - 0.15, e.w, close > 0.08 ? 0.32 : 0, 4);
      o.lash.rotation.z = o.lid.rotation.z;
      for (const m of [o.sclera, o.iris, o.lid, o.lash]) if (f.hideEyes) m.visible = false;
    }
    for (const B of brows) {
      const b = B.b, lift = f.brow * 0.7 + f.wide * 0.35;
      place(B.m, b.x, b.row - lift + (1 - L.browH) / 2, b.w, L.browH, L.browZ || 5);
      // worried: inner ends up (rotate so the end nearest the nose rises); angry: inner ends down
      B.m.rotation.z = -B.side * f.tilt * 0.38;
    }
    const M = L.mouthAt, open = THREE.MathUtils.clamp(f.mouth, 0, 1);
    const mh = M.base * (1 - open) + open * (L.mouthH ?? 2.0), mw = M.w * (1 - 0.25 * open) + (isP ? open * 0.4 : 0);
    // player: a closed 2 px line is the rest state (the skin has no mouth); it grows into the open mouth without a jump
    if (isP) place(mouth, M.x - mw / 2, M.row + 0.35 * (1 - open), mw, Math.max(0.55, mh), 1);
    else place(mouth, M.x - mw / 2, M.row, mw, mh, 1);
    const sm = THREE.MathUtils.clamp(f.smile || 0, 0, 1);
    for (const c of corners) c.visible = false;
    if (isP && open >= 0.04 && sm > 0.05) {   // open laugh: wider mouth, corners pulled up
      const w2 = mw * (1 + 0.5 * sm), top = M.row + 0.35 * (1 - open); place(mouth, M.x - w2 / 2, top, w2, Math.max(0.55, mh), 1);
      corners.forEach((c, i) => { place(c, i ? M.x + w2 / 2 - 0.1 : M.x - w2 / 2 - 0.5, top - 0.35 * sm, 0.6, 0.6, 1); c.visible = true; });
    }
    if (isP && open < 0.04) {
      mouth.visible = true;
      if (sm > 0.05) {   // closed smile: 3 px line one row low, corners raised half a pixel
        const w = 2 + sm; place(mouth, M.x - w / 2, M.row + 0.35, w, 0.55, 1);
        corners.forEach((c, i) => { place(c, i ? M.x + w / 2 - 0.05 : M.x - w / 2 - 0.55, M.row + 0.35 - 0.45 * sm, 0.6, 0.6, 1); c.visible = true; });
      }
    }
    if (f.hideMouth) { mouth.visible = false; for (const c of corners) c.visible = false; }
  }
  return { update, layout: L, eyes };
}

// paint over the vanilla brow/mouth so the rig's moving parts don't leave a copy behind
export function eraseVanilla(tex, kind) {
  const L = LAYOUTS[kind]; if (!L.erase) return;
  const g = tex.image.getContext('2d');
  for (const [x, y, w, h, c] of L.erase) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  tex.needsUpdate = true;
}

// deterministic blinks: close 60 ms, hold 40 ms, open 90 ms, every 2-5.5 s
export function blinkTrack(seed, end, extra = []) {
  let s = seed * 7919 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const times = [...extra]; for (let t = 0.6 + r() * 2; t < end; t += 2 + r() * 3.5) times.push(t);
  return t => {
    let v = 0;
    for (const b of times) {
      const u = t - b; if (u < 0 || u > 0.19) continue;
      v = Math.max(v, u < 0.06 ? u / 0.06 : u < 0.1 ? 1 : 1 - (u - 0.1) / 0.09);
    }
    return v;
  };
}
