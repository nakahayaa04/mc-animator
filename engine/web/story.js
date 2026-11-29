// "WHAT IF YOUR HOMIE ACTUALLY WENT OUTSIDE" — set, cast, blocking, props, camera and sound cues, one timeline (seconds).
// World: plains village along a north-south road (x 7..9). The hero's house sits west of the road (x -8..0, z -4..4), its door in the
// east wall at x=0 (doorway x 0..1, z 0..1), a front lawn (x 1..6) between it and the road. A stepped hill rises south-east at HILL.
// 1 unit = 1 block. yaw 0 faces +z (south). Facing +x = yaw PI/2. The day sun shines from the east (+x), so the doorway gets hit.
import { makeRotation } from './spin.js';
import { makeTrack, wrap } from './anim.js';
import { rng, sst, smoother } from './fx.js';

// output resolution: change here only (9:16 2K 1440x2560 default); a URL override ?w=&h= wins
export const RES = { W: 1440, H: 2560 };
export const FPS = 30, END = 60.0, BLACK_AT = 1e9, FADE = [59.4, 60.0];
export const TOTAL_FRAMES = Math.round(END * FPS);
export const VO = [0.25, 2.14, 6.29, 7.95, 10.62, 12.24, 15.67, 17.14, 19.91, 22.42, 25.72, 29.72, 31.47, 35.86, 40.45, 42.88, 45.47, 47.46, 49.59, 53.08, 54.07, 55.42, 57.33];
export const NIGHT = 1e9;                       // (engine flag) no party night in this story
export const GOLD = 47.16, DUSK = 57.45;         // hard cut to golden hour; deeper dusk for the ending

const PI = Math.PI;
const lerp = (a, b, s) => a + (b - a) * s;
const L3 = (a, b, s) => [lerp(a[0], b[0], s), lerp(a[1], b[1], s), lerp(a[2], b[2], s)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const io = s => 0.5 - 0.5 * Math.cos(PI * Math.max(0, Math.min(1, s)));
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const pulse = (t, t0, d = 0.12) => { const u = (t - t0) / d; return u > 0 && u < 1 ? Math.sin(PI * u) : 0; };

// ---------- key places ----------
export const ROAD_X = 8.5;
export const SEAT0 = [-2.5, 0.5, -0.55], SEAT1 = [-1.3, 0.5, -0.55];     // gaming chair before / after the scoot (seat top 0.5)
export const DESK = { x0: -4.2, x1: -0.6, z0: -1.8, z1: -1.0, top: 1.0 };   // free-standing: cameras fit behind the monitors
export const MONS = [[-3.3, -1.52, 0.42], [-2.5, -1.58, 0], [-1.7, -1.52, -0.42]];   // monitor x, z, yaw (screens face +z)
export const ROUTER = [-1.0, 1.0, -1.3];
export const HINGE = [1 - 3 / 16, 1];            // door hinge (x, z): panel on the outer face, swings into the house
export const DOOR_IN = [-0.2, 0, 0.45], OUT0 = [1.5, 0, 0.45], GRASS1 = [2.9, 0, 1.35];
export const HILL = [13.5, 13.5];
export const hillH = (x, z) => { const r = Math.hypot(x - HILL[0], z - HILL[1]); return r < 2.2 ? 3 : r < 4.0 ? 2 : r < 5.8 ? 1 : 0; };
export const HILLTOP = [HILL[0], hillH(HILL[0], HILL[1]), HILL[1]];
export const SUNSET_DIR = [-0.68, -0.72];        // from the hill towards the village and the setting sun (x, z)
export const MOM0 = [11.6, 0, 5.2];
export const BOARD = [3.2, 0, 13.0];             // friends' notice board (face towards +x)
export const CAR_STOP = [ROAD_X, 0, 1.4];
export const HELI_C = [GRASS1[0], 12.5, GRASS1[2]];
export const HOUSES = [                          // the standard 7x7 village houses (the hero's is built separately)
  { id: 'A1', side: 1, zc: -4 }, { id: 'A2', side: 1, zc: -18 }, { id: 'A3', side: 1, zc: -32 },
  { id: 'B1', side: -1, zc: -16 }, { id: 'B2', side: -1, zc: 16 }, { id: 'B3', side: -1, zc: -30 },
];

// ---------- timing ----------
export const T = {
  monOff: 7.52, routerDead: 7.6, scoot: [10.55, 10.8], press: 10.95, blink: 11.05,
  lift: [14.0, 14.35], blow: [14.55, 15.05], back: [15.15, 15.45],
  stand: [15.6, 16.15], grab: 17.82, open: 18.0, flash: 18.22,
  hits: [20.55, 20.8, 21.05, 21.3, 21.55, 21.8],
  poke: [28.0, 28.22], pokes: [28.2, 28.42, 28.64], scream: 22.45, drop: 23.7, hero: [24.85, 25.4], step: [27.05, 27.62], xp: 29.75, ach: 30.35, jump: 30.5,
  hey: 31.55, scratch: 32.5, typing: [32.75, 34.25], mom: 36.35, phone: 37.15,
  rings: [38.45, 39.05, 39.65], poster: 40.32, carIn: [41.95, 43.05], hop: 43.25, heli: 43.2,
  wifi: 54.08, spin: [54.9, 55.22], slam: 57.18,
};
export const DOOR_OPEN = [T.open, T.open + 0.55], DOOR_SLAM = [T.slam - 0.12, T.slam];

// ---------- blocking helpers ----------
function seq(list) {
  return t => { for (const s of list) if (t >= s.t0 && t < s.t1) return s.f(t); const s = list[list.length - 1]; return s.f(Math.min(t, s.t1 - 1e-3)); };
}
const still = (B, off, extra = {}) => () => ({ B, off, pL: [0, 0.75, 0], ...extra });
// walk along a Hermite track; body turns towards travel while moving, holds yaw0 before and yaw1 after
function walker(keys, yaw0, yaw1 = yaw0, yOf = null) {
  const tr = makeTrack(keys), mid = (keys[0].t + keys[keys.length - 1].t) / 2;
  return t => {
    const p = tr(t), q = tr(t + 0.05), v = Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05;
    const base = t < mid ? yaw0 : yaw1, mv = sst((v - 0.15) / 0.5), y = mv > 0 ? Math.atan2(q[0] - p[0], q[1] - p[1]) : base;
    return { B: [p[0], yOf ? yOf(t, p) : 0, p[1]], off: base + wrap(y - base) * mv, pL: [0, 0.75, 0] };
  };
}
const hop = (t, t0, h = 0.45, d = 0.42) => { const u = (t - t0) / d; return u > 0 && u < 1 ? 4 * h * u * (1 - u) : 0; };
const vis = list => t => list.some(([a, b]) => t >= a && t < b);
const carry = keys => { let cur = {}; return keys.map(k => { const { dur, ...v } = k; cur = { ...cur, ...v }; return dur == null ? { ...cur } : { ...cur, dur }; }); };

export const NO_SPIN = makeRotation([[0, 0], [END + 1, 0]], [], END + 2);
// the hero's one cartoon head-whip: a full body turn on the spot when the Wi-Fi comes back
export const NAR_SPIN = makeRotation([[0, 0], [END + 1, 0]], [{ t0: T.spin[0], dur: T.spin[1] - T.spin[0], turns: 1 }], END + 2);

const YAW_X = PI / 2, YAW_DESK = PI, YAW_TRADER = Math.atan2(4.6 - GRASS1[0], 2.55 - GRASS1[2]), YAW_SUN = Math.atan2(SUNSET_DIR[0], SUNSET_DIR[1]);
// the run home: hill top -> lawn -> through the open door -> back into the chair
const RUN = makeTrack([{ t: 55.45, p: [HILLTOP[0], HILLTOP[2]] }, { t: 55.75, p: [11.0, 11.2] }, { t: 56.35, p: [6.0, 5.6] }, { t: 56.8, p: [2.4, 1.5] },
  { t: 57.0, p: [0.5, 0.5] }, { t: 57.28, p: [-0.7, 0.15] }, { t: 57.6, p: [SEAT1[0], SEAT1[2]], stop: 1 }]);
const runY = (t, p) => { let s = 0, n = 0; for (const d of [-0.08, -0.04, 0, 0.04, 0.08]) { const q = RUN(t + d); s += hillH(q[0], q[1]); n++; } return s / n; };

// ---------- the hero (skin-utama) ----------
const narPlace = seq([
  { t0: 0, t1: T.stand[0], f: t => ({ B: [lerp(SEAT0[0], SEAT1[0], smoother(seg(t, ...T.scoot))), 0.5, SEAT0[2]], off: YAW_DESK + 0.12 * Math.sin(PI * seg(t, ...T.scoot)), pL: [0, 0.125, 0], pose: t < T.monOff ? { sit: 1, rElb: 0.1 * Math.abs(Math.sin(t * 47)), lElb: 0.1 * Math.abs(Math.sin(t * 41 + 1)) } : { sit: 1 } }) },
  { t0: T.stand[0], t1: 16.2, f: t => { const s = smoother(seg(t, ...T.stand)); return { B: [SEAT1[0], 0.5 * (1 - s), SEAT1[2]], off: YAW_DESK, pL: [0, 0.125 + 0.625 * s, 0], pose: { sit: 1 - s } }; } },
  { t0: 16.2, t1: 17.75, f: walker([{ t: 16.2, p: [SEAT1[0], SEAT1[2]] }, { t: 17.0, p: [-0.95, -0.05] }, { t: 17.75, p: [DOOR_IN[0], DOOR_IN[2]], stop: 1 }], YAW_DESK, YAW_X) },
  // at the door: reach, the door swings in, he staggers back blinded, then stumbles out into the sun
  { t0: 17.75, t1: 19.65, f: t => {
    const back = smoother(seg(t, 18.02, 18.45)), out = smoother(seg(t, 18.9, 19.62)), wob = Math.sin(t * 13) * 0.04 * seg(t, 18.45, 18.6) * (1 - seg(t, 18.85, 18.95));
    const x = lerp(lerp(DOOR_IN[0], -0.6, back), OUT0[0], out), z = lerp(lerp(DOOR_IN[2], 0.32, back), OUT0[2], out);
    return { B: [x, 0, z + wob], off: YAW_X, pL: [0, 0.75, 0] }; } },
  // S3: in the sun, 4 hits a second (each hit knocks him back a little)
  { t0: 19.65, t1: 25.7, f: t => { const h = T.hits.reduce((s, h0) => s + pulse(t, h0, 0.16), 0);
    return { B: OUT0, off: YAW_X, pL: [0, 0.75, 0], pose: h > 0 ? { lean: -0.16 * h } : null }; } },
  { t0: 25.7, t1: 27.0, f: walker([{ t: 25.7, p: [OUT0[0], OUT0[2]] }, { t: 27.0, p: [GRASS1[0], GRASS1[2]], stop: 1 }], YAW_X, 1.1) },
  { t0: 27.0, t1: 31.25, f: t => ({ B: [GRASS1[0], hop(t, T.jump, 0.55, 0.45), GRASS1[2]], off: 1.1, pL: [0, 0.75, 0] }) },
  // S4: the stranger; typing in the air; just standing there while the whole village loses it
  { t0: 31.25, t1: GOLD, f: t => { const k = smoother(seg(t, 31.3, 31.7)), typ = inT(t, T.typing[0], T.typing[1]);
    return { B: GRASS1, off: lerp(1.1, YAW_TRADER, k), pL: [0, 0.75, 0], pose: typ ? typingPose(t) : null }; } },
  // S5: the hill at golden hour, then the Wi-Fi spin
  { t0: GOLD, t1: 55.45, f: t => ({ B: HILLTOP, off: YAW_SUN, pL: [0, 0.75, 0] }) },
  // S6: sprint home, slam, back in the chair
  { t0: 55.45, t1: 57.6, f: t => { const w = walker([{ t: 55.45, p: [HILLTOP[0], HILLTOP[2]] }, { t: 57.6, p: [SEAT1[0], SEAT1[2]] }], YAW_SUN, YAW_DESK);
    const p = RUN(t), q = RUN(t + 0.03), mv = Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.004;
    return { B: [p[0], runY(t, p), p[1]], off: mv ? Math.atan2(q[0] - p[0], q[1] - p[1]) : w(t).off, pL: [0, 0.75, 0] }; } },
  { t0: 57.6, t1: END + 1, f: t => { const s = smoother(seg(t, 57.6, 57.8)); return { B: [SEAT1[0], 0.5 * s, SEAT1[2]], off: YAW_DESK, pL: [0, 0.75 - 0.625 * s, 0], pose: t > 57.9 ? { sit: s, rElb: 0.1 * Math.abs(Math.sin(t * 47)), lElb: 0.1 * Math.abs(Math.sin(t * 41 + 1)) } : { sit: s } }; } },
]);
function inT(t, a, b) { return t >= a && t < b; }
// typing on a keyboard that isn't there: forearms level, fingers hammering (elbows + wrists jitter, alternating hands)
function typingPose(t) {
  const k = sst(seg(t, T.typing[0], T.typing[0] + 0.15)) * (1 - sst(seg(t, T.typing[1] - 0.2, T.typing[1]))), f = 15;
  const a = Math.sin(t * f * 2 * PI), b = Math.sin(t * f * 2 * PI + 2.1);
  return { armFwd: 1.05 * k, rArmX: 0.1 * k + 0.08 * a * k, lArmX: 0.1 * k + 0.08 * b * k, rElb: 0.55 * k + 0.25 * Math.max(0, a) * k, lElb: 0.55 * k + 0.25 * Math.max(0, b) * k,
    armOut: -0.05 * k, headP: 0.32 * k, wide: k, brow: k, mouth: 0.75 * k, tilt: 0.8 * k, smile: 0, lean: 0.05 * k };
}

const P0 = { cf: 0, walk: 1 };
const NAR_POSE = [
  // S1 typing like a machine, seated: forearms on the keyboard, eyes locked on the screens
  { t: 0, ...P0, armFwd: 1.2, rArmX: 0, lArmX: 0, elb: 0.15, headP: 0.12, lid: 0.35, smile: 0.25, brow: 0.2, knee: 1.45 },
  { t: 7.5, armFwd: 1.2, elb: 0.15, headP: 0.12, lid: 0.35, smile: 0.25 },
  // the Wi-Fi dies: hands freeze, face drains from calm to full panic, head creaks round to the router
  { t: 7.75, lid: 0, smile: 0, brow: 0.1, mouth: 0, wide: 0.15, dur: 0.12 },
  { t: 8.9, wide: 0.75, brow: 0.8, tilt: 0.9, mouth: 0.35, dur: 1.0 },
  { t: 9.3, headY: 0, dur: 0.01 }, { t: 10.25, headY: -0.85, headP: 0.05, wide: 1, brow: 1, mouth: 0.6, tilt: 1, dur: 0.9 },
  // S2 scoot to the router, press the button, deadpan "nothing"
  { t: 10.6, headY: -0.35, armFwd: 0.9, elb: 0.3, dur: 0.2 },
  { t: 10.98, rArmX: 0.55, rArmZ: -0.15, rElb: 0.2, armFwd: 0.9, headY: -0.45, headP: 0.25, wide: 0.6, brow: 0.6, mouth: 0.2, dur: 0.18 },
  { t: 11.25, rArmX: 0.1, rArmZ: 0, armFwd: 0.7, dur: 0.2 },
  { t: 11.5, headY: 0.35, headP: 0.0, wide: 0, brow: -0.1, tilt: 0, mouth: 0, lid: 0.5, smile: 0, dur: 0.15 },   // deadpan to camera
  { t: 12.1, headY: 0.3, lid: 0.5 },
  // cables: lunges over the router, yanks and jams the plugs in
  { t: 12.35, headY: -0.3, headP: 0.45, armFwd: 1.0, rArmX: 0.35, rArmZ: -0.25, rElb: 0.55, lean: 0.32, wide: 0.9, brow: 0.9, mouth: 0.5, lid: 0, tilt: 0.7, dur: 0.18 },
  { t: 12.7, rArmX: 0.15, rElb: 1.0 }, { t: 12.95, rArmX: 0.5, rElb: 0.4, dur: 0.12 }, { t: 13.2, rArmX: 0.2, rElb: 1.0, dur: 0.12 }, { t: 13.45, rArmX: 0.5, rElb: 0.5, dur: 0.12 },
  // "blows on it like a game cartridge": router up to the mouth in both hands, big puff
  { t: 14.35, headY: 0, headP: 0.05, armFwd: 1.55, rArmX: 0, rArmZ: 0, armOut: -0.08, elb: 1.35, rElb: 0, lean: 0.02, mouth: 0.2, wide: 0.3, brow: 0.5, tilt: 0.4, dur: 0.3 },
  { t: 14.55, mouth: 0.45, wide: 0.1, brow: 0.7, lid: 0.3, dur: 0.12 }, { t: 15.05, mouth: 0.45 }, { t: 15.15, mouth: 0.1, lid: 0, wide: 0.4, dur: 0.1 },
  { t: 15.45, armFwd: 0.9, elb: 0.45, armOut: 0, dur: 0.3 },
  // the unthinkable: rises like it's the final boss
  { t: 16.15, armFwd: 0, elb: 0, knee: 0, headY: 0, headP: -0.1, lean: -0.04, wide: 0, brow: -0.6, tilt: -0.4, mouth: 0, lid: 0.25, smile: 0, dur: 0.55 },
  // stiff walk (arms barely swing) to the door
  { t: 16.3, walk: 1, armOut: 0.06, elb: 0.05, dur: 0.1 },
  { t: 17.7, headP: 0, brow: -0.8, tilt: -0.6, lid: 0.3 },
  // hand to the handle ...
  { t: T.grab, lArmX: 1.32, lArmZ: -0.12, lElb: 0.1, lean: 0.12, headP: 0.08, dur: 0.12 },
  { t: T.open + 0.05, lArmX: 1.32, lean: 0.12 },
  // ... FLASHBANG: arms up over the eyes, staggers back, eyes screwed shut, mouth wide
  { t: T.flash + 0.08, lArmX: 2.45, rArmX: 2.45, lArmZ: 0.12, rArmZ: 0.12, elb: 1.3, lean: -0.22, headP: -0.25, lid: 1, brow: 1, tilt: 0.9, mouth: 1, wide: 0, dur: 0.14 },
  { t: 18.85, lean: -0.12, headP: -0.15, mouth: 0.7 },
  // stumbles out, one arm still shielding
  { t: 19.3, lArmX: 0.3, lArmZ: 0, rArmX: 2.3, rArmZ: 0.15, elb: 0.3, rElb: 1.3, lean: 0.06, headP: -0.2, lid: 0.85, mouth: 0.6, dur: 0.35 },
  // S3 THE SUN: looks straight up into it, eyes watering shut, every hit a flinch (place() adds the knock-back)
  { t: 19.95, rArmX: 0, rArmZ: 0, rElb: 0, lArmX: 0, armOut: 0.35, elb: 0.5, lean: 0, headP: -0.55, lid: 0.9, brow: 1, tilt: 1, mouth: 0.85, wide: 0, dur: 0.25 },
  { t: 22.1, headP: -0.5, lid: 0.9, mouth: 0.85 },
  // the neighbours scream: he flinches round at them
  { t: 22.55, headP: 0, headY: 0.5, lid: 0, wide: 1, brow: 1, mouth: 0.6, tilt: 0.6, armOut: 0.5, elb: 0.9, dur: 0.12 },
  { t: 24.3, headY: 0.35 },
  // Herobrine beat: dead-still stare (eyes go white in main.js)
  { t: 24.8, headY: 0.05, headP: 0.02, wide: 0, brow: -0.7, tilt: -0.5, mouth: 0, lid: 0, armOut: 0.05, elb: 0.1, dur: 0.1 },
  { t: 25.45, brow: -0.7 },
  // S3 walks on grass like the floor is lava: tiny careful steps, arms out for balance
  { t: 25.85, armOut: 0.55, elb: 0.4, headP: 0.45, headY: 0, brow: 0.5, tilt: 0.9, wide: 0.7, mouth: 0.25, dur: 0.25 },
  { t: 26.9, rLegX: 0, rKneeX: 0 },
  // slow-mo first step: right leg lifted high ... lowered onto the grass block
  { t: T.step[0], rLegX: 0.95, rKneeX: 1.2, lean: -0.05, headP: 0.55, wide: 1, brow: 0.9, mouth: 0.5, dur: 0.18 },
  { t: T.step[1], rLegX: 0, rKneeX: 0, lean: 0, dur: 0.5 },
  // "new biome": bends right down, pokes the grass, then the loading-screen look-around
  { t: 28.0, lean: 0.62, headP: 0.45, headY: -0.35, rArmX: 0.55, rArmZ: 0.05, rElb: 0.05, armOut: 0.25, wide: 0.9, brow: 0.9, tilt: 0.4, mouth: 0.6, dur: 0.3 },
  { t: 28.2, rArmX: 0.7 }, { t: 28.3, rArmX: 0.55 }, { t: 28.42, rArmX: 0.7 }, { t: 28.52, rArmX: 0.55 }, { t: 28.64, rArmX: 0.7 },
  { t: 28.85, lean: 0, knee: 0, headP: -0.15, headY: 0.9, rArmX: 1.5, rArmZ: 0.2, rElb: 0.3, armOut: 0.15, dur: 0.18 },
  { t: 29.05, headY: -0.9, rArmZ: -0.3, dur: 0.14 }, { t: 29.25, headY: 0.7, rArmZ: 0.25, dur: 0.14 }, { t: 29.45, headY: 0, headP: -0.35, rArmX: 0.2, rArmZ: 0, dur: 0.16 },
  // achievement: victory arms, proud grin
  { t: T.xp + 0.4, rArmX: 0, armOut: 0, lean: 0, headP: -0.1, wide: 0.6, brow: 0.6, tilt: 0, mouth: 0, smile: 0.4, dur: 0.2 },
  { t: T.ach + 0.15, rArmX: 2.75, lArmX: 2.75, rArmZ: 0.3, lArmZ: 0.3, elb: 0.2, smile: 1, mouth: 0.7, lid: 0.2, wide: 0.2, dur: 0.18 },
  { t: 31.1, rArmX: 2.6, lArmX: 2.6 },
  // S4 "hey!": arms drop, record scratch freeze
  { t: 31.6, rArmX: 0, lArmX: 0, rArmZ: 0, lArmZ: 0, elb: 0.1, smile: 0.2, mouth: 0, headP: 0, headY: 0, lid: 0, dur: 0.25 },
  { t: T.scratch, wide: 1, brow: 1, tilt: 1, mouth: 0.4, smile: 0, lean: -0.08, armOut: 0.3, dur: 0.06 },
  // (typingPose overrides 32.75-34.25) then stares at his own hands: no keyboard
  { t: 34.45, armFwd: 0.75, elb: 0.9, armOut: 0.05, headP: 0.5, headY: 0, wide: 0.7, brow: 0.7, tilt: 0.9, mouth: 0.15, lean: 0.03, dur: 0.2 },
  // just vibes: shrug, little nod, sheepish smile
  { t: 35.05, armFwd: 0.25, armOut: 0.45, elb: 1.2, headP: -0.05, headR: 0.22, wide: 0, brow: 0.3, tilt: -0.3, smile: 0.8, mouth: 0, lid: 0.3, dur: 0.2 },
  { t: 35.6, headR: 0.15 },
  // the rest of S4: standing there while everything escalates; startled by the car, looks up at the helicopter
  { t: 36.2, armFwd: 0, armOut: 0.05, elb: 0.1, headR: 0, headY: 0, smile: 0.2, lid: 0.1, tilt: 0, dur: 0.4 },
  { t: 43.2, wide: 1, brow: 1, mouth: 0.6, tilt: 0.8, smile: 0, lid: 0, armOut: 0.4, elb: 0.8, headY: 0.6, dur: 0.12 },
  { t: 44.3, headY: 0, headP: -0.55, dur: 0.4 }, { t: 45.3, headP: -0.5 },
  { t: 46.0, headP: 0, armOut: 0.5, elb: 1.0, headR: 0.2, smile: 0.5, brow: 0.5, tilt: 0.5, mouth: 0, wide: 0.4, dur: 0.4 },   // tiny "...what?" shrug
  // S5 peace: arms loose, eyes half closed, a calm smile, looking at the horizon
  { t: GOLD, armOut: 0, elb: 0.12, headR: 0, headP: -0.08, headY: 0, wide: 0, brow: 0.1, tilt: 0.25, mouth: 0, smile: 0.7, lid: 0.45, lean: -0.03, dur: 0.01 },
  { t: 52.0, lid: 0.55, smile: 0.85, headP: -0.12 },
  { t: 53.8, lid: 0.55, smile: 0.85 },
  // THE WI-FI IS BACK: snap open, then pure gamer ambition (angry brows, huge grin, wild eyes)
  { t: 54.9, lid: 0, smile: 0, wide: 1, brow: 1, mouth: 0.5, tilt: 0.3, dur: 0.06 },
  { t: 55.25, wide: 0.5, brow: -1, tilt: -1, smile: 1, mouth: 0.7, lid: 0.1, lean: 0.1, armOut: 0.15, elb: 0.9, dur: 0.12 },
  // S6 sprint: leaning way forward, arms pumping (gait swing), the grin stays
  { t: 55.5, lean: 0.4, elb: 1.1, armOut: 0.08, headP: -0.3, dur: 0.12 },
  { t: 57.25, lean: 0.4 },
  { t: 57.8, lean: 0, elb: 0.15, armFwd: 1.2, headP: 0.12, brow: 0.2, tilt: 0, smile: 0.3, mouth: 0, lid: 0.3, knee: 1.45, dur: 0.2 },
];

// ---------- mom (paw): across the road, sees him, loses it, phones everyone ----------
const momPlace = seq([
  { t0: 35.3, t1: 36.0, f: walker([{ t: 35.3, p: [12.3, 7.4] }, { t: 36.0, p: [MOM0[0], MOM0[2]], stop: 1 }], -2.6, Math.atan2(GRASS1[0] - MOM0[0], GRASS1[2] - MOM0[2])) },
  { t0: 36.0, t1: GOLD, f: t => ({ B: [MOM0[0], hop(t, T.mom + 0.02, 0.25, 0.3), MOM0[2]], off: Math.atan2(GRASS1[0] - MOM0[0], GRASS1[2] - MOM0[2]) + 0.08 * Math.sin(t * 2.3) * seg(t, 37.3, 37.6), pL: [0, 0.75, 0],
    pose: t > T.phone + 0.25 ? { mouth: 0.2 + 0.5 * Math.abs(Math.sin(t * 11)) * (Math.sin(t * 1.7) > -0.6 ? 1 : 0), lArmX: 0.9 + 0.35 * Math.sin(t * 6.5), lElb: 0.9 + 0.3 * Math.sin(t * 6.5 + 1) } : null }) },
]);
const MOM_POSE = [
  { t: 0, ...P0, smile: 0.4, lid: 0.15 },
  { t: 36.0, smile: 0.3, headP: 0 },
  // sees him: hands fly to her cheeks, eyes huge, jaw on the floor
  { t: T.mom, wide: 1, brow: 1, tilt: 0.6, mouth: 1, smile: 0, rArmX: 2.35, lArmX: 2.35, rArmZ: -0.3, lArmZ: -0.3, elb: 1.45, lean: -0.12, headP: -0.05, dur: 0.14 },
  { t: 37.0, lean: -0.08 },
  // phone to the ear (right hand), free hand flapping (place() animates it), talking a mile a minute
  { t: T.phone, rArmX: 2.55, rArmZ: 0.42, rElb: 1.55, lArmX: 0.9, lArmZ: 0, lElb: 0.9, elb: 0, lean: 0.04, wide: 0.8, brow: 0.9, tilt: 0.8, mouth: 0.5, dur: 0.18 },
  { t: 46.5, wide: 0.8, brow: 0.9 },
];

// pose keys hold their values until a later key changes them (makeBlend treats a missing field as 0)
export const HEROES = [
  { id: 'NAR', skin: 'skin-utama', slim: true, face: 'utama', place: narPlace, pose: carry(NAR_POSE), seed: 3, rot: NAR_SPIN, vis: () => true },
  { id: 'MOM', skin: 'paw', slim: true, face: 'paw', place: momPlace, pose: carry(MOM_POSE), seed: 8, vis: vis([[35.3, GOLD]]) },
];
export const LOOK = {};

// ---------- villagers, the trader, the iron golem police (Actors) ----------
const V = (id, prof, path, visW, extra = {}) => ({ id, kind: extra.kind || 'villager', prof, seed: 20 + id.length * 7 + Math.round(path[0].p[0] * 3 + path[0].p[1]), vis: visW, path,
  mood: [{ t: 0, nov: 0.6 }], face: [{ t: 0, lid: 0.15 }], ...extra });
const stand = (p, t0 = 0) => [{ t: t0, p, stop: 1 }, { t: t0 + 1, p, stop: 1 }];
const SCENE = [19.6, GOLD], LATE = [57.45, END];
const visOut = t => (t >= SCENE[0] && t < SCENE[1]) || (t >= LATE[0] && t < LATE[1]);
// scream: flinch, face blown wide, a hop back
const SCREAM = (dt = 0) => ({ flinch: [T.scream + dt], hop: t => hop(t, T.scream + dt + 0.03, 0.32, 0.34) + hop(t, 43.12 + dt, 0.28, 0.3),
  face: [{ t: 0, lid: 0.15 }, { t: T.scream + dt, wide: 1, brow: 1, mouth: 1, dur: 0.08 }, { t: 23.6 + dt, wide: 0.8, brow: 0.8, mouth: 0.5 }, { t: 25.0, wide: 0.6, brow: 0.6, mouth: 0.3, dur: 0.4 },
    { t: 43.1 + dt, wide: 1, brow: 1, mouth: 1, dur: 0.08 }, { t: 44.5, wide: 0.7, brow: 0.7, mouth: 0.6 },
    { t: 57.45, wide: 0, brow: 0.2, mouth: 0, lid: 0.3, dur: 0.01 }],
  mood: [{ t: 0, nov: 0.6 }, { t: T.scream + dt, nov: 0.2, fear: 0.5, dur: 0.1 }, { t: 26, fear: 0.2, nov: 0.5 }, { t: 43.1, fear: 0.7, nov: 0.3, dur: 0.1 }, { t: 57.45, fear: 0, nov: 0.8, dur: 0.01 }] });
// arms raised at him ("pointing"), a second time when the police land; the shrug at the end
const POINT = (a, b, amp = 0.9) => t => amp * sst(seg(t, a, a + 0.15)) * (1 - sst(seg(t, b, b + 0.2))) + 0.35 * pulse(t, 58.0, 0.4);
// heads: at the hero, at each other at the end (with a slow head shake for VD)
const lookEnd = (id1, id2) => [{ t: 0, at: 'NAR', w: 6 }, { t: 57.45, at: id1, w: 5 }, { t: 57.95, at: id2, w: 5 }, { t: 58.45, at: id1, w: 5 }];

// golem police ride in on the car bed, jump off and surround him
const CAR = makeTrack([{ t: T.carIn[0], p: [ROAD_X, -24] }, { t: 42.6, p: [ROAD_X, -7.5] }, { t: T.carIn[1], p: [CAR_STOP[0], CAR_STOP[2]], stop: 1 }, { t: T.carIn[1] + 1, p: [CAR_STOP[0], CAR_STOP[2]], stop: 1 }]);
export const carAt = t => { const p = CAR(Math.max(t, T.carIn[0])); return [p[0], 0, p[1]]; };
export const CAR_BED = 0.62;                                                   // golems stand on the pickup bed
const golemPath = (off, land, spot, tRun) => {
  const keys = []; for (let t = T.carIn[0]; t < T.hop - 1e-6; t += 0.1) { const c = carAt(t); keys.push({ t, p: [c[0] + off[0], c[2] + off[1]] }); }
  const c = carAt(T.hop); keys.push({ t: T.hop, p: [c[0] + off[0], c[2] + off[1]] });
  keys.push({ t: T.hop + 0.36, p: land, stop: 1 }, { t: tRun, p: spot, stop: 1 }, { t: tRun + 1, p: spot, stop: 1 });
  return keys;
};
const golemHop = (dt) => t => { if (t < T.hop + dt) return CAR_BED; const u = seg(t, T.hop + dt, T.hop + dt + 0.36); return u >= 1 ? 0 : CAR_BED * (1 - u) + 4 * 0.7 * u * (1 - u); };
const GOLEM = (id, off, land, spot, tRun, dt) => ({ id, kind: 'golem', prof: null, seed: 60 + id.length * 5 + Math.round(spot[0] * 7), path: golemPath(off, land, spot, tRun),
  vis: [T.carIn[0], END], hide: t => t >= GOLD && t < LATE[0], hop: golemHop(dt), look: [{ t: 0, at: [ROAD_X, 2.2, 10], w: 4 }, { t: T.hop + 0.3, at: 'NAR', w: 6 }, ...lookEnd(id === 'GA' ? 'GB' : 'GA', 'NAR').slice(1)],
  mood: [{ t: 0, nov: 0.4 }], armsUp: t => 0.55 * sst(seg(t, 44.3, 44.6)) * (1 - sst(seg(t, 46.8, 47.1))), turnW: 7 });

export const CAST = [
  // S1 villagers going about their day on the road
  V('W1', 'farmer', [{ t: 0, p: [8.2, -6.2] }, { t: 2.2, p: [8.3, -2.8] }], [0, 2.0]),
  V('W2', 'cleric', [{ t: 0, p: [8.9, 6.6] }, { t: 2.2, p: [8.8, 3.3] }], [0, 2.0]),
  V('W3', 'fisherman', [{ t: 0, p: [4.2, 7.2] }, { t: 2.2, p: [5.6, 4.6] }], [0, 2.0]),
  // the neighbours (S3, S4, and still standing there at the end)
  V('VA', 'farmer', [{ t: 19.0, p: [8.0, -1.0] }, { t: 22.15, p: [6.2, 3.9], stop: 1 }, { t: 23.15, p: [6.2, 3.9], stop: 1 }], [SCENE[0], END],
    { hideFn: 1, ...SCREAM(0.0), look: lookEnd('VD', 'VB'), armsUp: POINT(24.45, 25.6) }),
  V('VB', 'librarian', [{ t: 19.0, p: [8.7, 4.2] }, { t: 22.2, p: [6.7, -1.6], stop: 1 }, { t: 23.2, p: [6.7, -1.6], stop: 1 }], [SCENE[0], END],
    { ...SCREAM(0.05), look: [{ t: 0, at: [6.7, 1.2, -4], w: 6 }, { t: 22.3, at: 'NAR', w: 9 }, ...lookEnd('VA', 'NAR').slice(1)], armsUp: t => 0.25 * (t < T.drop ? 1 : 0) + POINT(24.5, 25.6, 0.8)(t) }),
  V('VC', 'shepherd', stand([4.3, -3.3]), [SCENE[0], END], { yaw: [{ t: 0, a: 0.3 }], ...SCREAM(0.08), look: lookEnd('VA', 'VD') }),
  V('VD', 'nitwit', stand([3.9, 5.3]), [SCENE[0], END], { ...SCREAM(0.02), armsUp: POINT(24.4, 25.5, 1.0),
    look: [{ t: 0, at: 'NAR', w: 6 }, { t: 57.45, at: 'VA', w: 5 }, { t: 57.8, at: [6.0, 2.2, 3.0], w: 9 }, { t: 58.05, at: [3.0, 2.2, 7.5], w: 9 }, { t: 58.3, at: [6.0, 2.2, 3.0], w: 9 }, { t: 58.55, at: [3.0, 2.2, 7.5], w: 9 }, { t: 58.8, at: 'VA', w: 6 }] }),
  V('VE', 'butcher', stand([10.6, -5.5]), [SCENE[0], END], { yaw: [{ t: 0, a: -1.4 }], ...SCREAM(0.1), armsUp: POINT(24.55, 25.6, 0.7), look: lookEnd('VB', 'NAR') }),
  // the random guy who says "hey"
  V('TR', 'trader', [{ t: 29.4, p: [5.8, 8.2] }, { t: 31.4, p: [4.6, 2.55], stop: 1 }, { t: 35.0, p: [4.6, 2.55], stop: 1 }, { t: 35.8, p: [4.9, 3.5], stop: 1 }, { t: 36.8, p: [4.9, 3.5], stop: 1 }],
    [29.4, END], { hide: t => t >= GOLD && t < LATE[0], yaw: null, look: [{ t: 0, at: 'NAR', w: 6 }, ...lookEnd('VD', 'GA').slice(1)],
      armsUp: t => 0.7 * sst(seg(t, T.hey - 0.1, T.hey + 0.08)) * (1 - sst(seg(t, 32.15, 32.4))) * (1 + 0.15 * Math.sin(t * 22)),
      face: [{ t: 0, lid: 0.1 }, { t: 31.4, brow: 0.5, mouth: 0.6, dur: 0.1 }, { t: 32.1, mouth: 0.1 }, { t: 33.0, brow: 0.6, wide: 0.6, tilt: 0.5, mouth: 0.2, dur: 0.2 },
        { t: 34.6, brow: -0.6, tilt: 0.9, wide: 0.3, lid: 0.35, mouth: 0, dur: 0.2 }, { t: 43.1, wide: 1, brow: 1, mouth: 1, dur: 0.08 }, { t: 57.45, wide: 0, brow: 0.3, tilt: 0.6, mouth: 0, dur: 0.01 }],
      mood: [{ t: 0, nov: 0.6 }, { t: 34.6, tilt: 1, nov: 0.3, dur: 0.3 }, { t: 36.5, tilt: 0.3 }] }),
  // mom's phone tree (each in its own corner of the village)
  V('FAM1', 'farmer', stand([3.0, -14.0]), [T.rings[0] - 0.05, T.rings[1]], { yaw: [{ t: 0, a: YAW_X }], look: [{ t: 0, at: [6, 1.8, -13.6], w: 8 }],
    armsUp: t => 1.0 * sst(seg(t, T.rings[0] + 0.12, T.rings[0] + 0.25)), face: [{ t: 0, lid: 0.2, mouth: 0 }, { t: T.rings[0] + 0.22, wide: 1, brow: 1, mouth: 1, dur: 0.06 }], flinch: [T.rings[0] + 0.2] }),
  V('FAM2', 'nitwit', stand([9.6, -10.5]), [T.rings[1] - 0.05, T.rings[2]], { yaw: [{ t: 0, a: -YAW_X }], look: [{ t: 0, at: [6.6, 1.8, -10.9], w: 8 }],
    armsUp: t => 1.0 * sst(seg(t, T.rings[1] + 0.1, T.rings[1] + 0.22)), face: [{ t: 0, lid: 0.1 }, { t: T.rings[1] + 0.2, wide: 1, brow: 1, mouth: 1, tilt: 1, dur: 0.06 }],
    hop: t => hop(t, T.rings[1] + 0.25, 0.35, 0.32), flinch: [T.rings[1] + 0.18] }),
  V('FAM3', 'butcher', stand([10.0, -22.0]), [T.rings[2] - 0.05, 40.24], { yaw: [{ t: 0, a: -YAW_X }], look: [{ t: 0, at: [7.0, 1.8, -21.7], w: 8 }],
    armsUp: t => 1.0 * sst(seg(t, T.rings[2] + 0.05, T.rings[2] + 0.18)), face: [{ t: 0, lid: 0.45, brow: -0.9, mouth: 0 }, { t: T.rings[2] + 0.3, brow: -1, lid: 0.5 }, { t: T.rings[2] + 0.42, wide: 1, brow: 1, mouth: 1, lid: 0, dur: 0.06 }] }),
  // his friends at the notice board
  ...[['FR1', 'mason', [4.6, 12.1], 0.1], ['FR2', 'cleric', [4.85, 13.05], 0.5], ['FR3', 'fisherman', [4.55, 14.0], 0.3]].map(([id, prof, p, ph]) =>
    V(id, prof, stand(p), [40.1, 42.69], { yaw: [{ t: 0, a: -YAW_X + (p[1] - 13) * -0.3 }], look: [{ t: 0, at: [BOARD[0] + 0.15, 1.45, BOARD[2]], w: 7 }, { t: 41.0 + ph, at: [7.5, 1.8, 13.0 + (ph - 0.3) * 6], w: 8 }],
      hop: t => (t > T.poster ? 0.3 * Math.abs(Math.sin((t + ph) * 9.5)) : 0), armsUp: t => (t > T.poster ? 0.6 + 0.3 * Math.sin((t + ph) * 13) : 0),
      face: [{ t: 0, wide: 0.8, brow: 1, tilt: 1, mouth: 0.8 }], mood: [{ t: 0, fear: 0.8, nov: 0.2 }] })),
  // the police: three iron golems on a block-built pickup
  GOLEM('GA', [-0.45, -0.75], [6.9, 1.2], [4.9, 1.2], 44.1, 0.0),
  GOLEM('GB', [0.45, -0.75], [6.95, 1.9], [2.6, 3.3], 44.35, 0.06),
  GOLEM('GC', [0.0, 0.65], [6.9, 0.4], [2.6, -0.7], 44.3, 0.12),
];
for (const c of CAST) if (c.yaw === null) delete c.yaw;
// villagers that must not be seen in S5 (golden-hour hill) even though their vis window spans it
export const hiddenAt = (c, t) => (c.hide && c.hide(t)) || (['VA', 'VB', 'VC', 'VD', 'VE'].includes(c.id) && !visOut(t));

// chickens pecking about the lawns (background life); they panic at the scream and at the car
export const CHICKENS = [
  { id: 'CH1', at: t => { if (t >= GOLD && t < LATE[0]) return null; const a = t * 0.35; const fl = t > T.scream && t < 23.4 ? 1 : t > 43.1 && t < 43.9 ? 1 : 0;
    return { p: [5.2 + 0.6 * Math.sin(a), hop(t, T.scream + 0.05, 0.5, 0.5) + hop(t, 43.15, 0.5, 0.5), -5.0 + 0.5 * Math.cos(a)], yaw: a + PI / 2, walk: 0.6, peck: fl ? 0 : Math.max(0, Math.sin(t * 0.9)), flap: fl }; } },
  { id: 'CH2', at: t => { if (t >= GOLD && t < LATE[0]) return null; const a = -t * 0.3 + 2; const fl = t > T.scream + 0.1 && t < 23.4 ? 1 : 0;
    return { p: [2.3 + 0.5 * Math.sin(a), hop(t, T.scream + 0.12, 0.45, 0.48), 6.6 + 0.4 * Math.cos(a)], yaw: a - PI / 2, walk: 0.5, peck: fl ? 0 : Math.max(0, Math.sin(t * 1.1 + 1)), flap: fl }; } },
];

// ---------- props: router LED states, monitors, door ----------
// router LEDs: 4 lights (power, wan, wifi, lan). dead = only a sad blinking red; restart flickers them once; back = they light up one by one
export function routerLeds(t) {
  if (t < T.routerDead) return ['g', 'g', 'g', 'g'].map((c, i) => (Math.sin(t * (9 + i * 3)) > -0.3 ? c : 0));
  if (t < T.wifi) {
    const fl = t > T.press + 0.05 && t < T.press + 0.35 ? (Math.sin(t * 60) > 0 ? 'a' : 0) : 0;
    return ['r', fl || 0, fl || 0, 0].map((c, i) => (i === 0 ? (Math.sin(t * 7) > 0 ? 'r' : 0) : c));
  }
  return [0, 1, 2, 3].map(i => (t > T.wifi + 0.08 * i ? (i === 2 && t > T.wifi + 0.5 ? (Math.sin(t * 25) > -0.2 ? 'g' : 0) : 'g') : 0));
}
export const monitorsOn = t => (t < T.monOff ? 1 : t < T.monOff + 0.12 ? 1 - seg(t, T.monOff, T.monOff + 0.12) : t > 57.7 ? 1 : 0);   // CRT collapse; back on after he sits again
export function doorAngle(t) {
  if (t < DOOR_OPEN[0]) return 0;
  if (t < DOOR_SLAM[0]) { const u = seg(t, ...DOOR_OPEN); return 1 - Math.pow(1 - u, 3); }
  const u = seg(t, ...DOOR_SLAM); if (u < 1) return 1 - u * u;
  const v = t - DOOR_SLAM[1]; return v < 0.25 ? 0.06 * Math.sin(v / 0.25 * PI) * (1 - v / 0.25) : 0;   // tiny bounce off the frame
}
// the router travels: on the desk, up to his mouth (held), back down
export const ROUTER_HELD = [T.lift[0], T.back[1]];

// ---------- sound cues (read by tools/mix.py through render.js events) ----------
export const SFX = [
  // S1
  { t: 0.0, k: 'typing', g: 0.5, dur: 7.52 },
  { t: T.monOff, k: 'powerdown', g: 0.8 }, { t: T.monOff + 0.02, k: 'zap', g: 0.5 }, { t: 9.25, k: 'creak', g: 0.35 },
  // S2
  { t: T.scoot[0], k: 'roll', g: 0.6 }, { t: T.press, k: 'click', g: 0.8 }, { t: T.press + 0.08, k: 'beep', g: 0.5 }, { t: 11.45, k: 'cricket', g: 0.35 },
  ...[12.55, 12.95, 13.2, 13.45].map((t, i) => ({ t, k: 'plug', g: 0.7 - i * 0.05 })), { t: T.lift[0], k: 'lift', g: 0.4 },
  { t: T.blow[0], k: 'blow', g: 0.7 }, { t: T.back[1], k: 'click', g: 0.5 },
  { t: T.stand[0], k: 'creak', g: 0.5 }, { t: 15.7, k: 'riser', g: 0.6, dur: 2.3 },
  { t: T.grab, k: 'handle', g: 0.7 }, { t: T.open, k: 'dooropen', g: 0.9 }, { t: T.flash - 0.03, k: 'impact', g: 1.0 }, { t: T.flash, k: 'flashbang', g: 0.7 },
  // S3
  ...T.hits.map((t, i) => ({ t, k: 'hurt', g: 0.75, i })),
  { t: T.scream, k: 'scream', g: 0.85 }, { t: 23.45, k: 'whip', g: 0.6 }, { t: T.drop + 0.32, k: 'bookdrop', g: 0.8 }, { t: T.hero[0], k: 'herobrine', g: 0.75 },
  { t: T.step[1] - 0.05, k: 'grassboom', g: 0.9 }, { t: 28.6, k: 'whip', g: 0.35 }, { t: 28.85, k: 'whip', g: 0.3 }, { t: 29.1, k: 'whip', g: 0.3 },
  ...T.pokes.map(t => ({ t, k: 'rustle', g: 0.7 })), { t: T.xp, k: 'xp', g: 0.6, dur: 0.7 }, { t: T.ach, k: 'achievement', g: 0.9 },
  // S4
  { t: T.scratch, k: 'scratch', g: 0.9 }, { t: T.typing[0], k: 'airtype', g: 0.5, dur: T.typing[1] - T.typing[0] },
  { t: 35.05, k: 'cricket', g: 0.3 }, { t: T.mom, k: 'gasp', g: 0.7 }, { t: T.phone, k: 'appear', g: 0.5 }, { t: T.phone + 0.1, k: 'dial', g: 0.5 },
  ...T.rings.map(t => ({ t: t - 0.2, k: 'ring', g: 0.75 })), { t: T.rings[2] + 0.4, k: 'grumble', g: 0.6 },
  { t: T.poster, k: 'slap', g: 0.8 }, { t: 40.6, k: 'panic', g: 0.5 }, { t: 41.9, k: 'sob', g: 0.5 },
  { t: 41.85, k: 'siren', g: 0.75, dur: 5.3 }, { t: 42.9, k: 'skid', g: 0.8 }, { t: T.hop + 0.36, k: 'golemland', g: 0.9 },
  { t: T.heli - 0.8, k: 'heli', g: 0.8, dur: GOLD - T.heli + 0.8 },
  // S5
  { t: T.wifi, k: 'wifi', g: 0.9 }, { t: T.spin[0], k: 'whip', g: 0.8 }, { t: T.spin[0] + 0.05, k: 'scratch', g: 0.6 },
  // S6
  { t: 55.5, k: 'zoom', g: 0.7 }, { t: T.slam, k: 'slam', g: 1.0 }, { t: 57.7, k: 'typing', g: 0.28, dur: END - 57.7 },
];

// ---------- set ----------
export function buildWorld(W) {
  const R = rng(42), RADIUS = 80;
  const edge = a => RADIUS + 2.5 * Math.sin(a * 5 + 0.3) + 1.5 * Math.sin(a * 11 + 1);
  const cols = new Map();
  for (let x = -86; x <= 86; x++) for (let z = -86; z <= 86; z++) {
    const r = Math.hypot(x, z), a = Math.atan2(z, x), E = edge(a); if (r > E) continue;
    const depth = 3 + Math.floor(8 * Math.pow(1 - r / E, 0.6) + 1.5 * Math.sin(x * 0.31) * Math.cos(z * 0.27) + 1.5);
    const far = r > 64 ? Math.max(0, Math.floor((r - 64) / 5 + Math.sin(x * 0.19) * 1.2 + Math.cos(z * 0.23 + x * 0.05) * 1.1)) : 0;
    const hill = Math.max(far, hillH(x + 0.5, z + 0.5));
    cols.set(x + ',' + z, hill);
    for (let y = -1 + hill; y > -1 + hill - 1; y--) W.set(x, y, z, 'grass');
    for (let y = -2 + hill; y >= -4; y--) W.set(x, y, z, 'dirt');
    for (let y = -5; y >= -depth; y--) W.set(x, y, z, 'stone');
  }
  const top = (x, z) => cols.get(x + ',' + z) ?? null;
  // village road
  for (let z = -44; z <= 44; z++) for (let x = 7; x <= 9; x++) if (!(Math.abs(z) > 34 && R() < 0.2 && x !== 8)) W.set(x, -1, z, 'path');
  const doors = [], stairs = [], ridges = [];
  // gabled roof along x for a house spanning x0..x1, z zc-hd..zc+hd (walls 4 high)
  const roof = (x0, x1, zc, hd) => {
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      for (let r = 0; r <= hd; r++) { stairs.push([x, 3 + r, zc - (hd + 1 - r), +1]); stairs.push([x, 3 + r, zc + (hd + 1 - r), -1]); }
      ridges.push([x, 4 + hd, zc]);
    }
    for (const xg of [x0, x1]) for (let r = 1; r <= hd; r++) for (let z = zc - (hd - r); z <= zc + (hd - r); z++) W.set(xg, 3 + r, z, 'planks');
  };
  const shell = (x0, x1, z0, z1, xw) => {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const per = x === x0 || x === x1 || z === z0 || z === z1, corner = (x === x0 || x === x1) && (z === z0 || z === z1);
      W.set(x, -1, z, per ? 'cobble' : 'planks');
      if (!per) continue;
      for (let y = 0; y <= 3; y++) W.set(x, y, z, corner ? 'log' : y === 0 ? 'cobble' : y === 3 ? 'strip' : 'planks');
    }
  };
  for (const h of HOUSES) {
    const s = h.side, xw = s > 0 ? 11 : 0, xb = s > 0 ? 17 : -6, zc = h.zc, x0 = Math.min(xw, xb), x1 = Math.max(xw, xb);
    for (let x = s > 0 ? 10 : 1; s > 0 ? x < xw : x <= 6; x++) W.set(x, -1, zc, 'path');
    shell(x0, x1, zc - 3, zc + 3);
    W.set(xw, 0, zc, null); W.set(xw, 1, zc, null);
    for (const dz of [-2, 2]) for (const y of [1, 2]) W.set(xw, y, zc + dz, 'glass');
    for (const y of [1, 2]) W.set(xb, y, zc, 'glass');
    roof(x0, x1, zc, 3);
    W.set(xb - s, 0, zc - 2, 'wool'); W.set(xb - s, 0, zc + 2, 'hay');
    if (R() < 0.8) W.set(xw + 2 * s, 0, zc + 4, R() < 0.5 ? 'hay' : 'compost');
    doors.push({ id: h.id, side: s, zc, x: s > 0 ? 11 + 3 / 32 : 1 - 3 / 32 });
  }
  // the hero's house: 9x9, door in the east wall at z=0, one 2-wide front window (z 2..3), the rest sealed (gamer cave)
  shell(-8, 0, -4, 4);
  W.set(0, 0, 0, null); W.set(0, 1, 0, null);
  for (const z of [2, 3]) for (const y of [1, 2]) W.set(0, y, z, 'glass');
  roof(-8, 0, 0, 4);
  // trees: placed for composition + scattered outside the village corridor, the lawn, the hill and every camera
  const fixed = [[-14, 6], [-13, -10], [21, -2], [22, 22], [-12, 24], [20, -14], [-15, -24], [4, 26], [26, 8]];
  const trees = [...fixed];
  const blocked = (x, z) => (x > -12 && x < 22 && z > -40 && z < 24) || Math.hypot(x - HILL[0], z - HILL[1]) < 9 || Math.hypot(x, z) > 74;
  let tries = 0;
  while (trees.length < 90 && tries++ < 6000) {
    const x = Math.round(-74 + R() * 148), z = Math.round(-74 + R() * 148);
    if (blocked(x, z) || trees.some(([a, b]) => Math.hypot(a - x, b - z) < 6.5)) continue;
    trees.push([x, z]);
  }
  const leaves = [];
  for (const [x, z] of trees) oakTree(W, x, top(x, z) ?? 0, z, 4 + Math.floor(R() * 2), R, leaves);
  // grass/flowers: kept off the feet, the props and the low lenses
  const clear = [[BOARD[0], BOARD[2], 1.4], [CAR_STOP[0], CAR_STOP[2], 2.5]];
  for (let t = 0; t < END; t += 0.1) { const sh = SHOTS.find(q => t >= q.t0 && t < q.t1); if (!sh) continue;
    const c = sh.cam(t, CTX0).pos; if (c[1] < 3 + hillH(c[0], c[2])) clear.push([c[0], c[2], 2.4]); }
  for (const h of HEROES) for (let t = 0; t < END; t += 0.1) if (h.vis(t)) { const B = h.place(t).B; clear.push([B[0], B[2], 1.1]); }
  for (const c of CAST) { const tr = makeTrack(c.path); for (let t = c.vis[0]; t < Math.min(END, c.vis[1]); t += 0.2) { const p = tr(t); clear.push([p[0], p[1], 1.2]); } }
  const blockedPlant = (x, z) => clear.some(([a, b, r]) => Math.hypot(x + 0.5 - a, z + 0.5 - b) < r);
  const plants = [], FL = ['poppy', 'dandelion', 'cornflower', 'azure_bluet', 'oxeye_daisy'];
  for (let i = 0; i < 9000; i++) {
    const x = Math.floor(-75 + R() * 150), z = Math.floor(-75 + R() * 150), h = top(x, z);
    if (h === null || W.get(x, -1 + h, z) !== 'grass' || W.get(x, h, z)) continue;
    if (blockedPlant(x, z)) continue;
    if (x > -10 && x < 19 && z > -36 && z < 22 && R() < 0.55) continue;
    const k = R();
    plants.push([x + 0.5, z + 0.5, k < 0.85 ? 'tall' : FL[Math.floor(R() * FL.length)], k < 0.85 ? 0.75 + R() * 0.35 : 0.7, h]);
  }
  return { doors, stairs, ridges, plants, leaves };
}

export function oakTree(W, x, gy, z, hgt, R, leaves = []) {
  for (let y = gy; y < gy + hgt; y++) W.set(x, y, z, 'log');
  for (let y = gy + hgt - 2; y <= gy + hgt + 1; y++) {
    const rr = y >= gy + hgt ? 1 : 2;
    for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) {
      if (Math.abs(dx) === rr && Math.abs(dz) === rr && (y >= gy + hgt || R() < 0.5)) continue;
      if (!W.get(x + dx, y, z + dz)) { W.set(x + dx, y, z + dz, 'leaves'); leaves.push([x + dx, y, z + dz]); }
    }
  }
}

// ---------- camera ----------
// cam(t, C) -> {pos, look, fov}; C.B(id) feet, C.head(id) head centre, C.prop(id) prop centre (all optional at build time)
// dark: interior shot (daylight ambient off, monitor light only). blur: motion-blur subframes.
const CTX0 = { B: () => [0, 0, 0], head: () => [0, 1.75, 0], prop: () => [0, 1, 0] };
const HEAD_SEAT = [SEAT0[0], 1.63, SEAT0[2]];
const sh = (t, t0, a = 1) => { const u = (t - t0) / 0.35; return u > 0 && u < 1 ? a * Math.sin(u * PI) : 0; };
export const SHOTS = [
  // ===== S1 THE WIFI DISASTER =====
  // A: elevated tracking over the busy village, drifting towards his house
  { t0: 0, t1: 2.0, shake: 0.08, wide: 0.7, cam: t => { const s = io(seg(t, 0, 2.2));
    return { pos: L3([22, 13.5, 21], [16.5, 9.5, 12.5], s), look: L3([3.5, 1.5, 2.0], [-1.5, 1.8, 0.2], s), fov: 50 }; } },
  // B: hard cut inside: the dark gamer cave, monitors glowing, slow push
  { t0: 2.0, t1: 4.15, shake: 0.05, dark: 1, fill: [0.59, 4], cam: t => { const s = io(seg(t, 2.0, 4.4));
    return { pos: L3([-4.7, 2.75, -2.6], [-4.3, 2.55, -2.35], s), look: L3([-2.4, 1.2, -0.6], [-2.45, 1.3, -0.6], s), fov: 48 }; } },
  // C: low behind the chair (cobwebs between the legs), hammering away
  { t0: 4.15, t1: 6.2, shake: 0.05, dark: 1, fill: [0.47, 3], cam: t => { const s = io(seg(t, 4.15, 6.2));
    return { pos: L3([-0.7, 1.55, -1.6], [-0.75, 1.52, -1.5], s), look: [-2.45, 1.3, -0.8], fov: 42 }; } },
  // D: over the shoulder, quick zoom on the screens ... they die
  { t0: 6.2, t1: 7.8, shake: 0.05, shakeT: t => 3 * sh(t, T.monOff - 0.05), dark: 1, fill: [0.47, 3], cam: t => { const z = Math.pow(seg(t, 6.9, T.monOff), 2);
    return { pos: L3([-1.9, 1.98, 0.4], [-2.0, 1.85, 0.05], z), look: [-2.5, 1.42, -1.58], fov: lerp(50, 26, z) }; } },
  // E: extreme close-up: calm drains into panic
  { t0: 7.8, t1: 9.3, shake: 0.04, dark: 1, fill: [1.29, 2.5], cam: t => { const s = io(seg(t, 7.8, 9.3));
    return { pos: [lerp(-2.42, -2.46, s), 1.72, lerp(-1.45, -1.38, s)], look: [HEAD_SEAT[0], 1.58, -0.58], fov: lerp(44, 38, s) }; } },
  // F: the router: dead, one sad red light
  { t0: 9.3, t1: 10.4, shake: 0.04, dark: 1, fill: [2.2, 3], cam: t => { const s = io(seg(t, 9.3, 10.4));
    return { pos: L3([-0.86, 1.22, -0.62], [-0.9, 1.17, -0.8], s), look: [ROUTER[0], ROUTER[1] + 0.09, ROUTER[2]], fov: 30 }; } },
  // ===== S2 THE UNTHINKABLE =====
  // G: side medium: chair scoots, the button, nothing
  { t0: 10.4, t1: 11.42, shake: 0.08, dark: 1, fill: [1.9, 4.5], cam: (t, C) => { const h = C.head('NAR'); return { pos: [-0.25, 1.95, -2.6], look: [h[0] + 0.35, 1.45, h[2] - 0.3], fov: 50 }; } },
  // G2: deadpan close-up ("Nothing.")
  { t0: 11.42, t1: 12.18, shake: 0.03, dark: 1, fill: [1.40, 2.5], cam: (t, C) => { const h = C.head('NAR');
    return { pos: [h[0] - 0.55, h[1] - 0.02, h[2] - 0.62], look: h, fov: 34 }; } },
  // H: quick cuts on the cables
  { t0: 12.18, t1: 12.88, shake: 0.2, dark: 1, fill: [2.2, 3.5], cam: () => ({ pos: [-0.3, 1.75, -2.05], look: [-1.05, 1.15, -1.15], fov: 42 }) },
  { t0: 12.88, t1: 13.55, shake: 0.22, dark: 1, fill: [2.2, 3], cam: () => ({ pos: [-0.55, 1.35, -1.95], look: [-1.0, 1.1, -1.4], fov: 32 }) },
  // I: profile: blowing on it like a cartridge
  { t0: 13.55, t1: 15.5, shake: 0.06, dark: 1, fill: [1.8, 3.5], cam: t => { const s = io(seg(t, 13.55, 15.5));
    return { pos: L3([-0.4, 1.62, -1.9], [-0.5, 1.62, -1.8], s), look: [-1.25, 1.5, -0.75], fov: 42 }; } },
  // J: low angle: he rises
  { t0: 15.5, t1: 16.25, shake: 0.06, dark: 1, fill: [1.17, 4], cam: t => { const s = io(seg(t, 15.5, 16.25));
    return { pos: L3([-3.4, 0.4, 0.3], [-3.35, 0.38, 0.35], s), look: L3([-1.3, 1.2, -0.55], [-1.3, 1.8, -0.55], s), fov: 56 }; } },
  // K1: slow tracking from behind/side: the walk to the boss door
  { t0: 16.25, t1: 17.75, shake: 0.05, dark: 1, fill: [0.94, 4], cam: (t, C) => { const B = C.B('NAR'), s = io(seg(t, 16.25, 17.75));
    return { pos: [lerp(-0.7, -0.6, s), 1.8, lerp(2.7, 2.5, s)], look: [lerp(B[0], 0.3, 0.3), 1.35, lerp(B[2], 0.5, 0.3)], fov: lerp(48, 42, s) }; } },
  // K2: extreme close-up: the hand meets the handle
  { t0: 17.75, t1: 18.05, shake: 0.04, dark: 1, fill: [1.40, 2.2], cam: () => ({ pos: [-1.05, 1.72, 1.05], look: [0.55, 1.15, 0.2], fov: 34 }) },
  // K3: dramatic wide from outside: the door swings in, light floods, flashbang, he stumbles out
  { t0: 18.05, t1: 19.66, shake: 0.06, shakeT: t => 5 * sh(t, T.flash - 0.02, 1), cam: t => { const s = io(seg(t, 18.05, 19.66));
    return { pos: L3([6.2, 1.25, 1.35], [5.6, 1.3, 1.1], s), look: [0.7, 1.15, 0.5], fov: 46 }; } },
  // ===== S3 THE OUTSIDE WORLD =====
  // M: extreme close-up in the sun: four damage per second
  { t0: 19.66, t1: 22.2, shake: 0.06, shakeT: t => T.hits.reduce((s, h) => s + 2.2 * sh(t, h - 0.02, 1) * 0.5, 0), cam: (t, C) => { const h = C.head('NAR'), s = io(seg(t, 19.66, 22.2));
    return { pos: [h[0] + lerp(2.4, 2.0, s), h[1] - 0.2, h[2] + 0.2], look: [h[0], h[1] - 0.15, h[2]], fov: 38 }; } },
  // N: wide over his shoulder: the neighbours freeze and scream
  { t0: 22.2, t1: 23.45, shake: 0.1, shakeT: t => 2 * sh(t, T.scream), wide: 0.4, cam: t => { const s = io(seg(t, 22.2, 23.45));
    return { pos: L3([1.6, 2.2, -0.9], [1.55, 2.1, -1.1], s), look: [5.0, 1.2, 4.6], fov: 50 }; } },
  // O: whip pan onto the librarian dropping the book
  { t0: 23.45, t1: 24.4, shake: 0.12, blur: 6, cam: t => { const w = smoother(seg(t, 23.45, 23.66));
    return { pos: [4.7, 1.45, 0.6], look: L3([6.4, 1.6, 5.6], [6.7, 1.15, -1.55], w), fov: 40 }; } },
  // P: close-up: "like Herobrine, but paler"
  { t0: 24.4, t1: 25.7, shake: 0.05, shakeT: t => 2.5 * sh(t, T.hero[0]), cam: (t, C) => { const h = C.head('NAR'), z = smoother(seg(t, T.hero[0] - 0.05, T.hero[0] + 0.12));
    return { pos: [h[0] + lerp(1.9, 1.2, z), h[1] - 0.08, h[2] + lerp(0.3, 0.12, z)], look: [h[0], h[1] - 0.05, h[2]], fov: 36 }; } },
  // Q: ground-level tracking on the feet as he tiptoes onto the grass
  { t0: 25.7, t1: 27.0, shake: 0.06, cam: (t, C) => { const B = C.B('NAR');
    return { pos: [B[0] + 1.05, 0.3, B[2] - 1.55], look: [B[0], 0.38, B[2]], fov: 44 }; } },
  // R: slow-mo, foot to grass, ground level
  { t0: 27.0, t1: 27.78, shake: 0.03, shakeT: t => 3 * sh(t, T.step[1] - 0.03), cam: t => { const s = io(seg(t, 27.0, 27.78));
    return { pos: [4.35, 0.3, 0.15 + 0.1 * s], look: [GRASS1[0] + 0.05, 0.3, GRASS1[2] + 0.1], fov: lerp(38, 32, s) }; } },
  // R2: "new biome" / "loading screen": medium, low, in front
  { t0: 27.78, t1: 29.6, shake: 0.08, cam: t => { const s = io(seg(t, 27.78, 29.6));
    const g = smoother(seg(t, 28.75, 29.05));
    return { pos: L3([3.85, 0.85, 3.65], [4.6, 1.05, 2.3], g), look: L3([3.05, 0.8, 1.5], [GRASS1[0], 1.1, GRASS1[2]], g), fov: lerp(50, 54, g) }; } },
  // S: the achievement: XP orbs swarm in, victory hop
  { t0: 29.6, t1: 31.25, shake: 0.08, shakeT: t => 1.5 * sh(t, T.ach), cam: t => { const s = io(seg(t, 29.6, 31.25));
    return { pos: L3([5.5, 1.25, -0.4], [5.1, 1.35, -0.15], s), look: [GRASS1[0], 1.35, GRASS1[2]], fov: 46 }; } },
  // ===== S4 SOCIAL INTERACTION =====
  // T1: medium two-shot: the stranger walks up: "hey!"
  { t0: 31.25, t1: 32.48, shake: 0.06, cam: () => ({ pos: [2.35, 1.6, -1.7], look: [3.85, 1.35, 2.0], fov: 46 }) },
  // T2: rapid zoom: panic, typing in the air
  { t0: 32.48, t1: 33.72, shake: 0.1, shakeT: t => 3 * sh(t, T.scratch), cam: (t, C) => { const h = C.head('NAR'), z = 1 - Math.pow(1 - seg(t, 32.48, 32.62), 3);
    const d = [Math.sin(YAW_TRADER), Math.cos(YAW_TRADER)], r = lerp(2.5, 2.0, z);
    return { pos: [h[0] + d[0] * r + d[1] * 0.5, h[1] - 0.3, h[2] + d[1] * r - d[0] * 0.5], look: [h[0], h[1] - 0.5, h[2]], fov: lerp(50, 44, z) }; } },
  // T3: side two-shot: no keyboard / just vibes; the stranger tilts his head and backs off
  { t0: 33.72, t1: 35.66, shake: 0.05, cam: t => { const s = io(seg(t, 33.72, 35.66));
    return { pos: L3([4.55, 1.6, 1.45], [4.45, 1.58, 1.45], s), look: [2.9, 1.3, 1.35], fov: 46 }; } },
  // U1: over mom's shoulder: her son, outside, far away
  { t0: 35.66, t1: 36.4, shake: 0.05, cam: t => { const s = io(seg(t, 35.66, 36.4));
    return { pos: L3([13.2, 1.95, 5.2], [13.0, 1.9, 5.25], s), look: [GRASS1[0], 1.0, GRASS1[2]], fov: 34 }; } },
  // U1b: rapid zoom to mom's face: impossible
  { t0: 36.4, t1: 37.12, shake: 0.1, shakeT: t => 2 * sh(t, T.mom), cam: (t, C) => { const h = C.head('MOM'), z = 1 - Math.pow(1 - seg(t, 36.4, 36.55), 3), d = [-0.915, -0.405], r = lerp(2.8, 2.0, z);
    return { pos: [h[0] + d[0] * r, h[1] - 0.06, h[2] + d[1] * r], look: [h[0], h[1] - 0.05, h[2]], fov: 38 }; } },
  // U2: medium on mom: phone to the ear, calling everyone
  { t0: 37.12, t1: 38.45, shake: 0.07, cam: t => { const s = io(seg(t, 37.12, 38.45));
    return { pos: L3([9.65, 1.75, 4.95], [9.85, 1.7, 4.75], s), look: [MOM0[0], 1.5, MOM0[2]], fov: 44 }; } },
  // U3: phone-tree montage (one hard cut per relative)
  { t0: 38.45, t1: 39.05, shake: 0.2, cam: () => ({ pos: [5.0, 1.75, -13.55], look: [3.0, 1.75, -14.0], fov: 42 }) },
  { t0: 39.05, t1: 39.65, shake: 0.22, cam: () => ({ pos: [7.6, 1.6, -10.85], look: [9.6, 1.85, -10.5], fov: 44 }) },
  { t0: 39.65, t1: 40.24, shake: 0.15, cam: () => ({ pos: [8.0, 1.7, -21.75], look: [10.0, 1.8, -22.0], fov: 40 }) },
  // V1: the friends at the notice board, losing it
  { t0: 40.24, t1: 41.55, shake: 0.15, cam: () => ({ pos: [7.0, 1.85, 10.6], look: [4.0, 1.35, 13.0], fov: 46 }) },
  // V2: close-up: the missing poster (his face, a green "online" dot)
  { t0: 41.55, t1: 42.69, shake: 0.05, cam: t => { const s = io(seg(t, 41.55, 42.69));
    return { pos: [lerp(4.75, 4.45, s), 1.5, 13.05], look: [BOARD[0] + 0.12, 1.47, BOARD[2]], fov: 34 }; } },
  // W1: low angle: the police pickup skids in, the golems jump off
  { t0: 42.69, t1: 43.92, shake: 0.12, shakeT: t => 3.5 * sh(t, T.carIn[1] - 0.1) + 3 * sh(t, T.hop + 0.36), wide: 0.3, cam: (t, C) => { const c = C.prop('car'), s = smoother(seg(t, 42.69, 43.3));
    return { pos: [11.3, 0.4, -2.0], look: L3([c[0], 1.2, c[2]], [6.8, 1.8, 1.2], smoother(seg(t, 43.05, 43.9))), fov: 54 }; } },
  // W2: dramatic aerial: the helicopter banks round above him
  { t0: 43.92, t1: 45.3, shake: 0.08, blur: 5, wide: 0.6, cam: (t, C) => { const hp = C.prop('heli'), s = io(seg(t, 43.92, 45.3));
    return { pos: L3([-6.5, 17.5, -9.5], [-5.0, 18.2, -7.0], s), look: [lerp(hp[0], GRASS1[0], 0.35), lerp(hp[1], 1.0, 0.45), lerp(hp[2], GRASS1[2], 0.35)], fov: 50 }; } },
  // W3: crane up and back: the whole circus around one guy
  { t0: 45.3, t1: GOLD, shake: 0.08, blur: 4, wide: 0.8, cam: t => { const s = io(seg(t, 45.3, GOLD));
    return { pos: L3([11.5, 7.5, 10.5], [15.5, 15.0, 15.0], s), look: L3([3.6, 1.2, 1.8], [4.2, 2.0, 1.5], s), fov: 52 }; } },
  // ===== S5 THE BEAUTIFUL SUNSET =====
  // X1: wide landscape from behind him on the hill, sun going down beyond the village
  { t0: GOLD, t1: 49.55, shake: 0.03, wide: 0.9, cam: t => { const s = io(seg(t, GOLD, 49.8));
    return { pos: L3([19.6, 8.6, 19.9], [18.6, 8.1, 18.9], s), look: L3([6.0, 5.8, 6.4], [6.5, 5.6, 6.8], s), fov: 54 }; } },
  // X2: close-up, golden light on his face, slow dolly
  { t0: 49.55, t1: 52.95, shake: 0.02, cam: (t, C) => { const h = C.head('NAR'), s = io(seg(t, 49.55, 52.95)), r = lerp(1.75, 1.3, s);
    return { pos: [h[0] + SUNSET_DIR[0] * r + 0.25, h[1] - 0.1, h[2] + SUNSET_DIR[1] * r - 0.2], look: [h[0], h[1] - 0.02, h[2]], fov: 34 }; } },
  // X3: "Until..." slow push, held breath
  { t0: 52.95, t1: 54.02, shake: 0.02, cam: (t, C) => { const h = C.head('NAR'), s = seg(t, 52.95, 54.02), r = lerp(1.45, 1.2, s);
    return { pos: [h[0] + SUNSET_DIR[0] * r + 0.12, h[1] - 0.04, h[2] + SUNSET_DIR[1] * r - 0.1], look: [h[0], h[1], h[2]], fov: 30 }; } },
  // Y1: hard cut: the router LEDs light up (extreme zoom)
  { t0: 54.02, t1: 54.86, shake: 0.04, shakeT: t => 2 * sh(t, T.wifi + 0.25), dark: 1, fill: [0.59, 2], cam: t => { const z = 1 - Math.pow(1 - seg(t, 54.02, 54.5), 3);
    return { pos: [lerp(-0.92, -0.94, z), lerp(1.22, 1.13, z), lerp(-0.2, -0.5, z)], look: [ROUTER[0] + 0.02, ROUTER[1] + 0.07, ROUTER[2] + 0.1], fov: lerp(40, 28, z) }; } },
  // Y2: the head-whip on the hill
  { t0: 54.86, t1: 55.45, shake: 0.1, shakeT: t => 2.5 * sh(t, 55.2), blur: 6, cam: (t, C) => { const h = C.head('NAR'), r = 2.1;
    return { pos: [h[0] + SUNSET_DIR[0] * r + 0.6, h[1] - 0.25, h[2] + SUNSET_DIR[1] * r - 0.5], look: [h[0], h[1] - 0.35, h[2]], fov: 44 }; } },
  // ===== S6 HE'S GONE =====
  // Z1: fast tracking behind the sprint
  { t0: 55.45, t1: 56.62, shake: 0.18, blur: 6, cam: (t, C) => { const B = C.B('NAR'), q = RUN(t + 0.08), p = RUN(t), d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const dx = (q[0] - p[0]) / d, dz = (q[1] - p[1]) / d;
    return { pos: [B[0] - dx * 3.6 + dz * 0.6, B[1] + 2.0, B[2] - dz * 3.6 - dx * 0.6], look: [B[0] + dx * 2.5, B[1] + 0.9, B[2] + dz * 2.5], fov: 50 }; } },
  // Z2: whip onto the door: he vanishes inside, SLAM
  { t0: 56.62, t1: 57.45, shake: 0.1, shakeT: t => 4 * sh(t, T.slam), blur: 6, cam: t => { const w = smoother(seg(t, 56.62, 56.82));
    return { pos: [4.7, 1.35, 2.75], look: L3([3.8, 1.2, 4.8], [0.7, 1.1, 0.5], w), fov: 42 }; } },
  // Z3: static wide: the neighbours (and the police) left outside, staring at each other
  { t0: 57.45, t1: 58.5, shake: 0.03, fill: [1.4, 14], cam: () => ({ pos: [4.6, 1.8, 9.6], look: [4.7, 1.3, 2.0], fov: 44 }) },
  // Z4: final: the house from a distance, monitor glow in the window, fade to black
  { t0: 58.5, t1: END, shake: 0.02, wide: 0.5, cam: t => { const s = io(seg(t, 58.5, END));
    return { pos: L3([15.5, 6.5, 8.0], [14.6, 6.1, 7.6], s), look: [0.2, 1.8, 2.6], fov: 32 }; } },
];
