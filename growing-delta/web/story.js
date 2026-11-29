// "WHAT IF YOUR BODY KEPT GROWING EVERY SECOND?" — stages, growth curve, blocking, cast, camera and sound cues (seconds).
// Every scene is its own "stage" (own units): village (1 = 1 block), mountains (blocks x6), Earth, solar system, galaxy, cosmic web.
// The hero's scale is a monotone curve in log10 per stage, so he grows smoothly inside every shot; cuts hide the unit change.
// yaw 0 faces +z. Screen right = +x for a camera looking north (-z).
import { makeRotation, monotone } from './spin.js';
import { makeTrack } from './anim.js';
import { rng, sst, smoother } from './fx.js';
import { VO, VO_END } from './vo_t.js';
export { VO };

export const RES = { W: 1440, H: 2560 };
export const FPS = 30, BLACK_AT = +(VO_END + 0.25).toFixed(2), END = +(BLACK_AT + 0.5).toFixed(2);
export const TOTAL_FRAMES = Math.round(END * FPS);
export const SC = [0, 7.4, 16.6, 24.8, 35.6, 43.1, 52.7];          // scene cuts (= tools/vo_time.py SCENES)
export const STAGES = ['V', 'V', 'M', 'E', 'SS', 'G', 'U'];
export const sceneAt = t => { let i = 0; while (i < SC.length - 1 && t >= SC[i + 1]) i++; return i; };
export const stageAt = t => STAGES[sceneAt(t)];
export const NIGHT = 1e9, GOLD = 1e9, DUSK = 1e9;

const PI = Math.PI;
const lerp = (a, b, s) => a + (b - a) * s;
const L3 = (a, b, s) => [lerp(a[0], b[0], s), lerp(a[1], b[1], s), lerp(a[2], b[2], s)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const io = s => 0.5 - 0.5 * Math.cos(PI * Math.max(0, Math.min(1, s)));
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lgl = (a, b, s) => Math.exp(lerp(Math.log(a), Math.log(b), s));   // log-interpolated distance

// ---------- growth: log10(scale) keys per stage (scale 1 = 1.8 blocks tall) ----------
const GROW = {
  V: [[0, 0], [5.4, 0.004], [6.2, 0.07], [7.32, 0.3], [7.4, 0.643], [10.6, 0.72], [16.6, 0.82]],
  M: [[16.6, 1.778], [19.3, 2.45], [19.9, 3.04], [20.7, 3.18], [22.2, 3.35], [24.8, 3.5]],
  E: [[24.8, 0.477], [26.3, 1.0], [27.8, 1.9], [29.2, 2.45], [31.3, 2.6], [33.6, 2.7], [35.6, 2.8]],
  SS: [[35.6, 1.9], [36.8, 2.15], [38.3, 2.45], [40.2, 2.75], [41.6, 3.05], [43.1, 3.4]],
  G: [[43.1, 1.9], [44.3, 2.1], [45.3, 2.4], [46.7, 3.15], [48.0, 3.3], [49.7, 3.45], [52.7, 3.7]],
  U: [[52.7, 2.0], [54.1, 2.6], [55.9, 3.7], [58.1, 4.0], [59.4, 4.15], [62.2, 4.4], [66.5, 4.75]],
};
const GF = Object.fromEntries(Object.entries(GROW).map(([k, v]) => [k, monotone(v)]));
export const heroScale = t => Math.pow(10, GF[stageAt(t)](t));
export const heroH = t => 1.8 * heroScale(t);
// on-screen height readout: metres per stage unit (village block = 1 m; mountain peaks ~290 u = Everest; Earth R 100 u = 6371 km;
// Neptune's orbit 404 u = 4.5e9 km; galaxy R 1000 u = 50,000 ly; web R 3000 u = 46.5 Gly). Monotone across every cut.
const MPU = { V: 1, M: 30.1, E: 63710, SS: 1.11e10, G: 4.73e17, U: 1.47e23 };
export const heightM = t => heroH(t) * MPU[stageAt(t)];
export function fmtHeight(m) {
  const n = (v, u) => { const d = v >= 100 ? 0 : v >= 10 ? 1 : 2; return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' ' + u; };
  const LY = 9.4607e15, AU = 1.496e11;
  if (m < 1000) return n(m, 'm');
  if (m < 1e9) return n(m / 1000, 'km');
  if (m < 0.05 * LY) return n(m / AU, 'AU');
  if (m < 1e9 * LY) return n(m / LY, 'light-years');
  return n(m / LY / 1e9, 'billion light-years');
}

// ---------- key places ----------
export const BED = { x: 8, z0: -2, z1: 0, top: 9 / 16 };           // inside his house (HOME interior x 5..10, z -2..3): cells x=8, z=-2..-1, head end at -2
export const LIE = [8.5, 0, -0.8], OUT = [2.3, 0, 0.7];
export const DOOR = { hinge: [4 + 3 / 16, 1], open: [3.7, 4.05] };   // HOME door: hinge on the inner corner, swings into the house
export const HOUSES = [                                             // standard 7x7 houses: side +1 walls x 4..10 (door x=4), side -1 x -10..-4
  { id: 'HOME', side: 1, zc: 0 }, { id: 'R2', side: 1, zc: 14 }, { id: 'R3', side: 1, zc: -14 },
  { id: 'L1', side: -1, zc: 2 }, { id: 'L2', side: -1, zc: 16 }, { id: 'L3', side: -1, zc: -12 },
];
export const EARTH_R = 100;
export const EP = [-0.16 * 1.8 * Math.pow(10, 2.45), EARTH_R, 0.42 * 1.8 * Math.pow(10, 2.45)];   // Earth centre for the whole S4 (next to his right foot after the cut)
export const HERO_E = add(EP, [0, EARTH_R, 0]);                                                   // standing on its north pole (S4 a-c)
export const SUN_R = 40;
export const PLANETS = [   // name, orbit r, radius, angle (rad) — compressed solar system on the plane y=0
  ['mercury', 72, 3.5, 0.9], ['venus', 96, 5.5, 2.6], ['earth', 124, 6, 4.0], ['mars', 150, 4.5, 5.4],
  ['jupiter', 222, 17, 0.35], ['saturn', 292, 14, 1.25], ['uranus', 352, 9, 3.3], ['neptune', 404, 9, 4.6], ['pluto', 470, 2.2, 0.62],
];
export const HERO_SS = [0, -90, -560], GAL_R = 1000, HERO_G = [0, -220, -1350], WEB_R = 3000, HERO_U = [0, -150, 0];

export const T = {
  open: 1.0, sitUp: [1.6, 2.4], thumb: 5.0, hands: 6.0,
  bend: [9.1, 9.9], crouch: [10.5, 11.5], roof: 11.5, flee: 13.85,
  parrotIn: [22.35, 23.0], hotbar: [29.3, 31.25], grab: 31.6, lift: [33.0, 33.7], toast: 34.0,
  glitch: [59.45, 60.2], look: [62.3, 62.95],
};

// ---------- hero blocking (one player, all stages) ----------
// place(t) -> {B (feet, world), off (yaw), pL (pivot), baseY, tilt, axis, pose}. main.js scales the rig about the feet by heroScale(t).
// feet are planted by main.js (lowest foot pinned to B.y), so crouches/steps never float or sink; noPlant only while lying in bed
// walk along a Hermite track: body turns towards travel, then eases round to `yawEnd` once stopped
const wrap = a => { a = (a + PI) % (2 * PI); if (a < 0) a += 2 * PI; return a - PI; };
function walker(keys, yawEnd, tTurn) {
  const tr = makeTrack(keys);
  const dirAt = t => { const p = tr(t), q2 = tr(t + 0.05); return Math.atan2(q2[0] - p[0], q2[1] - p[1]); };
  const yStop = dirAt(tTurn - 0.3);
  return t => { const p = tr(t), q2 = tr(t + 0.05), v = Math.hypot(q2[0] - p[0], q2[1] - p[1]) / 0.05;
    const y = t < tTurn ? (v > 0.2 ? dirAt(t) : yStop) : yStop + wrap(yawEnd - yStop) * smoother(seg(t, tTurn, tTurn + 0.55));
    return { B: [p[0], 0, p[1]], off: y, pL: [0, 0.75, 0] }; };
}
const WALK_OUT = walker([{ t: 2.6, p: [7.3, -0.55] }, { t: 3.3, p: [6.45, 0.25] }, { t: 3.95, p: [5.3, 0.5] }, { t: 4.5, p: [4.1, 0.5] }, { t: 5.1, p: [2.55, 0.65] }, { t: 5.4, p: [OUT[0], OUT[2]], stop: 1 }, { t: 9, p: [OUT[0], OUT[2]], stop: 1 }], 0.25, 5.35);
export const MTN_FLOOR_Y = () => (mountainH(0, 0) + 1) * MTN_S;
function heroPlace(t) {
  const st = stageAt(t);
  if (st === 'V') {
    if (t < 2.6) {   // lying on the bed (face up, head to -z), sits up
      const u = smoother(seg(t, ...T.sitUp));
      return { B: LIE, off: 0, pL: [0, 0.75, 0], baseY: -0.06, tilt: [-PI / 2 * (1 - u), 0], pose: { legFwd: PI / 2 * u }, noPlant: 1 };
    }
    if (t < 7.4) return WALK_OUT(t);
    return { B: L3([1.4, 0, 0.6], [2.5, 0, 0.6], smoother(seg(t, T.crouch[0], T.crouch[1] - 0.1))), off: PI / 2, pL: [0, 0.75, 0] };
  }
  if (st === 'M') return { B: [0, MTN_FLOOR_Y(), 0], off: 0, pL: [0, 0.75, 0] };
  if (st === 'E') return { B: t < T.hotbar[0] - 0.1 ? HERO_E : [0, 0, 0], off: t < T.hotbar[0] - 0.1 ? 0.35 : 0, pL: [0, 0.75, 0] };
  if (st === 'SS') return { B: HERO_SS, off: 0, pL: [0, 0.75, 0] };
  if (st === 'G') return { B: HERO_G, off: 0, pL: [0, 0.75, 0] };
  return { B: HERO_U, off: 0, pL: [0, 0.75, 0] };
}
const P0 = { cf: 0, walk: 0 };
const HERO_POSE = [
  // S1: asleep, eyes open, sits up confused; standing: "six feet tall", thumbs up; then the hands
  { t: 0, ...P0, lid: 1, smile: 0.2, headP: 0 },
  { t: T.open, lid: 0.1, wide: 0.2, dur: 0.25 },
  { t: 1.4, lid: 0.25, brow: 0.3, gaze: 0.4, dur: 0.3 }, { t: 1.7, gaze: -0.3, dur: 0.25 },
  { t: 2.4, brow: 0.5, wide: 0.4, gaze: 0, headP: 0.1, lid: 0, dur: 0.5 },
  // gets up, walks to the door, pushes it open, steps out into the morning
  { t: 2.6, walk: 1, legFwd: 0, headP: 0.05, brow: 0.2, wide: 0.1, smile: 0.4, dur: 0.01 },
  { t: DOOR.open[0] + 0.05, rArmX: 1.25, rElb: 0.35, dur: 0.3 }, { t: DOOR.open[1] + 0.25, rArmX: 0, rElb: 0, dur: 0.35 },
  { t: 4.75, smile: 0.9, lid: 0.15, brow: 0.35, headP: -0.1 },
  { t: T.thumb + 0.25, rArmX: 1.45, thumb: 1, smile: 1, lid: 0.2, dur: 0.3 },
  { t: 5.45, walk: 0, dur: 0.2 },
  { t: 5.85, rArmX: 1.45, thumb: 1, headP: 0 },
  // looks down at his hands (palms up in front), eyes go wide
  { t: 6.25, rArmX: 1.15, lArmX: 1.15, thumb: 0, elb: 0.75, rArmZ: 0.25, lArmZ: 0.25, headP: 0.55, smile: 0, wide: 0.9, brow: 0.9, mouth: 0.45, lid: 0, dur: 0.35 },
  { t: 7.38, rArmX: 1.25, lArmX: 1.25, headP: 0.5, mouth: 0.7 },
  // S2: towering by his house; bends to the tiny door; crouches; head through the roof; guilty look round
  { t: 7.4, rArmX: 0, lArmX: 0, elb: 0, rArmZ: 0, lArmZ: 0, headP: 0.12, wide: 0.6, brow: 0.6, mouth: 0.2, smile: 0, dur: 0.01 },
  { t: 8.7, headP: 0.3, brow: 0.4, mouth: 0.1, smile: 0.25 },
  { t: T.bend[1], lean: 0.75, legFwd: 0.45, knee: 0.9, headP: 0.35, rArmX: 1.4, rElb: 0.2, brow: 0.8, tilt: 0.6, mouth: 0.35, smile: 0, dur: 0.8 },   // reaches for the tiny door
  { t: 10.1, lean: 0.62, headP: 0.2, rArmX: 0.85, rElb: 0.5, wide: 1, brow: 1, mouth: 0.6, tilt: 0, dur: 0.15 },                                 // the wall cracks: flinch
  { t: 10.45, lean: 0.62, legFwd: 0.45, knee: 0.9, rArmX: 0.85 },
  { t: T.crouch[1], lean: 0.95, legFwd: 1.15, knee: 2.0, rArmX: 0.9, lArmX: 0.9, rElb: 0.4, lElb: 0.4, headP: -0.3, tilt: 0.2, wide: 0.5, brow: 0.5, mouth: 0.2, dur: 1.0 },
  { t: T.roof + 0.12, wide: 1, brow: 1, mouth: 0.8, lid: 0, dur: 0.1 },
  { t: 12.7, wide: 0.7, brow: 0.9, mouth: 0.5, headP: -0.25 },
  { t: 13.3, headP: -1.1, headY: 0.35, wide: 0.3, brow: 0.95, tilt: 0.9, mouth: 0.15, smile: 0.35, dur: 0.4 },    // "sorry about the ceiling": awkward grin
  { t: 14.3, headY: -0.3, headP: -0.05, wide: 0.6, brow: 0.8, tilt: 0.6, smile: 0.2, mouth: 0.3, dur: 0.6 },
  { t: 16.59, headY: -0.15 },
  // S3: mountains — standing tall, looks down at the peaks, the clouds, then the bird
  { t: 16.6, lean: 0, legFwd: 0, knee: 0, rArmX: 0, lArmX: 0, rElb: 0, lElb: 0, headY: 0, headP: 0.05, tilt: 0, wide: 0.5, brow: 0.5, mouth: 0.2, smile: 0.2, dur: 0.01 },
  { t: 18.8, armOut: 0.15, smile: 0.6, brow: 0.3, mouth: 0 },
  { t: 19.6, headP: 0.6, wide: 0.7, brow: 0.7, smile: 0.4, dur: 0.4 },                        // looks down at the ankle-high peaks
  { t: 20.6, headP: 0.55 },
  { t: 21.0, headP: -0.05, headY: 0.4, wide: 0.4, brow: 0.5, smile: 0.2, mouth: 0.3, dur: 0.4 },    // clouds round his head
  { t: 21.9, headY: -0.35, dur: 0.8 },
  { t: 22.5, headY: 0, headP: 0.05, wide: 0.6, brow: 0.6, mouth: 0, smile: 0, dur: 0.3 },
  { t: 23.1, headP: 0.12, wide: 1, brow: 1, mouth: 0.25, gaze: 0, dur: 0.12 },                     // bird lands: freezes
  { t: 23.9, wide: 0.8, brow: 1, tilt: 0.4, mouth: 0.1, smile: 0.35 },
  // S4: on the Earth, head in space; bigger than the planet; picks it up; holds it up proudly
  { t: 24.8, headP: -0.05, headY: 0, wide: 0.4, brow: 0.4, tilt: 0, mouth: 0.2, smile: 0.3, armOut: 0.08, dur: 0.01 },
  { t: 26.6, headP: -0.25, wide: 0.9, brow: 0.8, mouth: 0.6, smile: 0, dur: 0.4 },                 // looks round space, amazed
  { t: 27.7, headP: -0.2 },
  { t: 28.3, headP: 0.5, wide: 0.6, brow: 0.5, mouth: 0.3, smile: 0.4, dur: 0.4 },                  // looks down at the little planet
  { t: 29.25, headP: 0.55, headY: -0.15, smile: 0.7, mouth: 0, brow: 0.3, dur: 0.01 },
  { t: T.grab - 0.25, lean: 0.75, headP: 0.4, rArmX: 1.2, rArmZ: 0.1, rElb: 0.15, legFwd: 0.35, knee: 0.6, smile: 0.4, dur: 0.75 },
  { t: T.grab + 0.35, lean: 0.35, headP: 0.2, rArmX: 1.1, rElb: 0.9, legFwd: 0.1, knee: 0.15, wide: 0.6, smile: 0.8, dur: 0.6 },
  { t: 32.9, lean: 0, headP: 0.05, rArmX: 1.25, rElb: 1.1, headY: -0.2, legFwd: 0, knee: 0, smile: 0.9, wide: 0.3, dur: 0.7 },
  { t: T.lift[1], rArmX: 2.85, rElb: 0.15, rArmZ: 0.2, lArmX: 0.3, lArmZ: 0.35, headP: -0.35, headY: 0, smile: 1, mouth: 0.6, wide: 0.5, brow: 0.5, dur: 0.6 },
  { t: 35.58, rArmX: 2.8, headP: -0.3 },
  // S5: Earth still in hand (small now); the Sun lights his face from below; looking down at the planets
  { t: 35.6, rArmX: 0.95, rElb: 0.85, rArmZ: 0.1, lArmX: 0.1, lArmZ: 0.08, headP: 0.35, headY: -0.2, wide: 0.6, brow: 0.6, mouth: 0.2, smile: 0.3, dur: 0.01 },
  { t: 37.0, headP: 0.5, headY: 0, wide: 0.9, brow: 0.9, mouth: 0.5, smile: 0, dur: 0.4 },
  { t: 38.3, headP: 0.6, wide: 0.6, brow: 0.6, mouth: 0.1, smile: 0.6, dur: 0.4 },
  { t: 40.2, headP: 0.6, headY: 0.3, tilt: 0.7, brow: 0.9, smile: 0.2, dur: 0.4 },
  { t: 41.6, headP: 0.4, headY: 0, tilt: 0, wide: 0.7, brow: 0.6, mouth: 0.5, smile: 0.4, armOut: 0.15, dur: 0.4 },
  // S6: galaxy below; hands out, glitter on the palms; one big step; side-eye at "NASA"
  { t: 43.1, rArmX: 0, rElb: 0, rArmZ: 0, lArmX: 0, lArmZ: 0, armOut: 0.1, headP: 0.4, headY: 0, wide: 0.5, brow: 0.5, mouth: 0.3, smile: 0.2, dur: 0.01 },
  { t: 45.2, headP: 0.55, wide: 0.9, brow: 0.8, mouth: 0.6, smile: 0, dur: 0.5 },
  { t: 47.9, rArmX: 1.0, lArmX: 1.0, elb: 0.7, rArmZ: 0.3, lArmZ: 0.3, armOut: 0, headP: 0.6, wide: 0.6, brow: 0.6, mouth: 0.1, smile: 0.8, dur: 0.6 },
  { t: 49.55, rArmX: 1.05, lArmX: 1.05 },
  { t: 50.3, rArmX: 0.2, lArmX: -0.25, elb: 0.2, rArmZ: 0, lArmZ: 0, rLegX: 0.95, rKneeX: 0.9, lean: 0.12, headP: 0.5, smile: 0.5, dur: 0.6 },
  { t: 50.95, rLegX: 0, rKneeX: 0, rArmX: 0, lArmX: 0, lean: 0, dur: 0.6 },
  { t: 51.5, headY: 0.45, headP: 0.1, gaze: 0.9, wide: 0.2, brow: -0.3, tilt: 0.5, lid: 0.35, smile: 0, mouth: 0.1, dur: 0.3 },
  // S7: growing out of the web; galaxies like dust in the palm; "outgrown reality"; looks at the lens
  { t: 52.7, headY: 0, gaze: 0, tilt: 0, lid: 0, headP: 0.25, wide: 0.5, brow: 0.4, mouth: 0.2, smile: 0.2, dur: 0.01 },
  { t: 55.9, headP: 0.5, wide: 0.8, brow: 0.7, mouth: 0.5, smile: 0, dur: 0.6 },
  { t: 58.3, rArmX: 1.0, rElb: 0.8, rArmZ: 0.2, headP: 0.5, headY: -0.15, wide: 0.6, smile: 0.5, mouth: 0.1, dur: 0.5 },
  { t: 59.4, rArmX: 0, rElb: 0, rArmZ: 0, armOut: 0.35, headP: -0.1, headY: 0, wide: 1, brow: 1, mouth: 0.9, smile: 0, dur: 0.4 },
  { t: 61.8, armOut: 0.25, headP: 0, wide: 0.7, brow: 0.6, mouth: 0.3 },
  { t: T.look[1], spot: 1, headP: 0, wide: 0.15, brow: -0.2, tilt: 0, mouth: 0, smile: 0.55, lid: 0.3, dur: 0.6 },   // slowly turns to the lens: smug
  { t: 63.6, spot: 1, smile: 0.9, lid: 0.35 },
  { t: END, spot: 1, smile: 1, lid: 0.3 },
];
const carry = keys => { let cur = {}; return keys.map(k => { const { dur, ...v } = k; cur = { ...cur, ...v }; return dur == null ? { ...cur } : { ...cur, dur }; }); };
export const HEROES = [{ id: 'NAR', skin: 'skin-utama', slim: true, face: 'utama', place: heroPlace, pose: carry(HERO_POSE), seed: 3, vis: () => true }];
export const LOOK = { NAR: null };   // set by main.js (camera position for the look into the lens)
export const NO_SPIN = makeRotation([[0, 0], [END + 1, 0]], [], END + 2);

// ---------- villagers (village stage only) ----------
const V = (id, prof, path, visW, extra = {}) => ({ id, kind: 'villager', prof, seed: 20 + id.length * 7 + Math.round(path[0].p[0] * 3), vis: visW, path,
  mood: [{ t: 0, nov: 0.5 }], face: [{ t: 0, lid: 0.15 }], ...extra });
const panicFace = t0 => [{ t: 0, lid: 0.1 }, { t: 12.9, lid: 0.05, wide: 0.5, brow: 0.6, mouth: 0.3, dur: 0.3 }, { t: t0, wide: 1, brow: 1, mouth: 1, tilt: 1, lid: 0, dur: 0.08 }];
const runner = (id, prof, p0, p1, p2, d = 0) => V(id, prof, [{ t: 0, p: p0, stop: 1 }, { t: T.flee + 0.15 + d, p: p0, stop: 1 }, { t: T.flee + 1.2 + d, p: p1 }, { t: T.flee + 2.9 + d, p: p2 }], [7.4, 16.6],
  { look: [{ t: 7.4, at: [3.5, 6.5, 0.8], w: 6 }, { t: T.flee + 0.1 }], flinch: [T.flee + d * 0.5], mood: [{ t: 0, nov: 0.4 }, { t: T.flee, nov: 0, fear: 1, dur: 0.1 }], face: panicFace(T.flee + 0.02) });
export const CAST = [
  // S1: a villager stops by and stares up at him as he grows
  V('W0', 'librarian', [{ t: 3.4, p: [-3.2, 5.0] }, { t: 5.9, p: [0.2, 2.3], stop: 1 }, { t: 9, p: [0.2, 2.3], stop: 1 }], [3.4, 7.4],
    { look: [{ t: 3.4, at: 'NAR', w: 5 }], mood: [{ t: 0, nov: 0.7 }],
      face: [{ t: 0, lid: 0.1 }, { t: 6.3, wide: 1, brow: 1, mouth: 0.8, dur: 0.15 }], flinch: [6.35] }),
  // S2: four villagers in the street look up, then run for the gaps between the houses
  runner('V1', 'farmer', [-2.4, 6.2], [-5.5, 8.5], [-16, 9.0], 0.0),
  runner('V2', 'cleric', [2.6, 7.6], [6.5, 7.2], [17, 7.0], 0.08),
  runner('V3', 'fisherman', [-0.2, 9.8], [-0.5, 16], [-1.0, 28], 0.15),
  runner('V4', 'butcher', [1.2, 12.5], [2.0, 19], [3.0, 32], 0.05),
];
export const hiddenAt = () => false;
export const CHICKENS = [];

// ---------- sound cues (tools/mix.py) ----------
const S1_DOOR = 3.72;
export const SFX = [
  { t: 0.0, k: 'birds', g: 1, dur: 16.6 },
  { t: T.open, k: 'blink', g: 0.6 }, { t: 2.3, k: 'cloth', g: 0.6 }, { t: S1_DOOR, k: 'dooropen', g: 0.8 }, ...Array.from({ length: 9 }, (_, i) => ({ t: 2.78 + i * 0.32, k: 2.78 + i * 0.32 < 4.3 ? 'stepw' : 'stepg', g: 0.5 })),
  { t: T.thumb, k: 'ding', g: 0.5 }, { t: 6.3, k: 'stretch', g: 0.8, dur: 1.1 }, { t: 6.35, k: 'gasp', g: 0.6 },
  { t: 7.4, k: 'boomcut', g: 0.8 }, { t: 7.45, k: 'creak', g: 0.6 },
  { t: 9.6, k: 'stomp', g: 0.7 }, { t: 10.9, k: 'stretch', g: 0.6, dur: 0.8 },
  { t: T.roof, k: 'crash', g: 1.0 }, { t: T.roof + 0.05, k: 'wood', g: 0.8 }, { t: 12.95, k: 'oops', g: 0.6 },
  { t: T.flee, k: 'panic', g: 0.8 }, { t: 15.3, k: 'sadtrombone', g: 0.45 },
  { t: 16.6, k: 'whoosh', g: 0.8 }, { t: 16.7, k: 'rumble', g: 0.7, dur: 3.6 }, { t: 19.45, k: 'stretch', g: 0.8, dur: 1.2 },
  { t: 20.7, k: 'wind', g: 0.6, dur: 1.6 }, ...[20.95, 21.2, 21.45, 21.75].map(t => ({ t, k: 'cloudpop', g: 0.5 })),
  { t: T.parrotIn[0] - 0.2, k: 'parrotfly', g: 0.8 }, { t: T.parrotIn[1], k: 'parrotland', g: 0.8 }, { t: 23.6, k: 'parrot', g: 0.8 },
  { t: 24.8, k: 'zoom', g: 0.8 }, { t: 24.85, k: 'spacepad', g: 1, dur: 40.0 }, { t: 26.4, k: 'whoosh', g: 0.5 }, { t: 27.8, k: 'stretch', g: 0.7, dur: 1.3 },
  { t: T.hotbar[0], k: 'hotbar', g: 0.8 }, { t: T.grab, k: 'pickup', g: 0.9 }, { t: T.lift[1] - 0.1, k: 'whoosh', g: 0.4 }, { t: T.toast, k: 'achievement', g: 0.8 },
  { t: 35.6, k: 'zoom', g: 0.8 }, { t: 36.9, k: 'click', g: 0.6 }, { t: 38.45, k: 'marble', g: 0.6 }, { t: 39.35, k: 'boing', g: 0.5 }, { t: 40.25, k: 'sadtrombone', g: 0.35 },
  { t: 41.6, k: 'stretch', g: 0.7, dur: 1.2 },
  { t: 43.1, k: 'zoom', g: 0.8 }, { t: 44.26, k: 'choir', g: 0.6, dur: 2.0 }, { t: 46.7, k: 'stretch', g: 0.7, dur: 1.2 }, { t: 48.1, k: 'sparkle', g: 0.7 }, { t: 48.7, k: 'sparkle', g: 0.5 },
  { t: 50.3, k: 'stomp', g: 0.6 }, { t: 51.1, k: 'blocked', g: 0.7 },
  { t: 52.7, k: 'zoom', g: 0.9 }, { t: 54.15, k: 'stretch', g: 0.8, dur: 1.6 }, { t: 58.2, k: 'sparkle', g: 0.4 },
  { t: T.glitch[0], k: 'glitch', g: 0.8 }, { t: 60.9, k: 'stretch', g: 0.8, dur: 1.2 }, { t: 62.25, k: 'stinger', g: 0.7 },
  { t: 63.7, k: 'zoomout', g: 0.9, dur: BLACK_AT - 63.7 },
];

// ---------- sets ----------
export function buildVillage(W0) {
  let W = W0;
  const R = rng(42), RADIUS = 80;
  const edge = a => RADIUS + 2.5 * Math.sin(a * 5 + 0.3) + 1.5 * Math.sin(a * 11 + 1);
  const cols = new Map();
  for (let x = -86; x <= 86; x++) for (let z = -86; z <= 86; z++) {
    const r = Math.hypot(x, z), a = Math.atan2(z, x), E = edge(a); if (r > E) continue;
    const depth = 3 + Math.floor(8 * Math.pow(1 - r / E, 0.6) + 1.5 * Math.sin(x * 0.31) * Math.cos(z * 0.27) + 1.5);
    const hill = r > 60 ? Math.max(0, Math.floor((r - 60) / 4 + Math.sin(x * 0.19) * 1.2 + Math.cos(z * 0.23 + x * 0.05) * 1.1)) : 0;
    cols.set(x + ',' + z, hill);
    W.set(x, -1 + hill, z, 'grass');
    for (let y = -2 + hill; y >= -4; y--) W.set(x, y, z, 'dirt');
    for (let y = -5; y >= -depth; y--) W.set(x, y, z, 'stone');
  }
  const top = (x, z) => cols.get(x + ',' + z) ?? null;
  for (let z = -30; z <= 40; z++) for (let x = -1; x <= 0; x++) if (!(Math.abs(z) > 24 && R() < 0.25)) W.set(x, -1, z, 'path');
  const doors = [], stairs = [], ridges = [];
  const HW = new Map();   // HOME's walls/gables are separate blocks (main.js instances them so the giant can smash them)
  for (const h of HOUSES) {
    const s = h.side, xw = s > 0 ? 4 : -4, xb = s > 0 ? 10 : -10, zc = h.zc, xs = s > 0 ? [xw, xb] : [xb, xw];
    const Wo = W; W = { set: (x, y, z, id) => (h.id === 'HOME' && y >= 0 ? (id ? HW.set(x + ',' + y + ',' + z, id) : HW.delete(x + ',' + y + ',' + z)) : Wo.set(x, y, z, id)), get: (...a) => Wo.get(...a) };
    for (let x = s > 0 ? 1 : -2; x !== xw; x += s) W.set(x, -1, zc, 'path');
    for (let x = xs[0]; x <= xs[1]; x++) for (let z = zc - 3; z <= zc + 3; z++) {
      W.set(x, -1, z, x === xw || x === xb || z === zc - 3 || z === zc + 3 ? 'cobble' : 'planks');
      const per = x === xw || x === xb || z === zc - 3 || z === zc + 3, corner = (x === xw || x === xb) && (z === zc - 3 || z === zc + 3);
      if (!per) continue;
      for (let y = 0; y <= 3; y++) W.set(x, y, z, corner ? 'log' : y === 0 ? 'cobble' : y === 3 ? 'strip' : 'planks');
    }
    W.set(xw, 0, zc, null); W.set(xw, 1, zc, null);
    for (const dz of [-2, 2]) for (const y of [1, 2]) W.set(xw, y, zc + dz, 'glass');
    for (const y of [1, 2]) { W.set(xw + 3 * s, y, zc - 3, 'glass'); W.set(xw + 3 * s, y, zc + 3, 'glass'); W.set(xb, y, zc, 'glass'); }
    for (let r = 1; r <= 2; r++) for (let z = zc - (3 - r); z <= zc + (3 - r); z++) { W.set(xw, 3 + r, z, 'planks'); W.set(xb, 3 + r, z, 'planks'); }
    for (let x = xs[0] - 1; x <= xs[1] + 1; x++) {
      for (let r = 0; r <= 3; r++) { stairs.push([x, 4 + r - 1, zc - (4 - r), +1, h.id]); stairs.push([x, 4 + r - 1, zc + (4 - r), -1, h.id]); }
      ridges.push([x, 6, zc, h.id]);
    }
    if (h.id !== 'HOME') { W.set(xb - s, 0, zc - 2, 'wool'); W.set(xb - s, 0, zc + 2, 'hay'); }
    if (R() < 0.8 && h.id !== 'HOME') W.set(xw + 2 * s, 0, zc + 4, R() < 0.5 ? 'hay' : 'compost');
    if (h.id !== 'HOME') doors.push({ id: h.id, side: s, zc, x: s > 0 ? 4 + 3 / 32 : -3 - 3 / 32 });
    W = Wo;
  }
  const home = [...HW].map(([k, id]) => [...k.split(',').map(Number), id]);
  const trees = [[-14, -2], [15, 5], [-15, 24], [16, 26], [-13, -22], [14, -24], [-20, 10], [21, -6]];
  const blocked = (x, z) => (Math.abs(x) < 13 && z > -26 && z < 36) || Math.hypot(x, z) > 72;
  let tries = 0;
  while (trees.length < 90 && tries++ < 6000) {
    const x = Math.round(-72 + R() * 144), z = Math.round(-72 + R() * 144);
    if (blocked(x, z) || trees.some(([a, b]) => Math.hypot(a - x, b - z) < 6.5)) continue;
    trees.push([x, z]);
  }
  const leaves = [];
  for (const [x, z] of trees) oakTree(W, x, top(x, z) ?? 0, z, 4 + Math.floor(R() * 2), R, leaves);
  // plants: keep them off the road, the bed, the hero's feet, the villagers' runs and low lenses
  const clear = [[2.6, 0.6, 2.2], [1.6, 0.6, 3.4]];
  for (let t = 0; t < SC[2]; t += 0.1) { const sh = SHOTS.find(q => t >= q.t0 && t < q.t1); if (!sh) continue;
    const c = sh.cam(t, CTX0).pos; if (c[1] < 3) clear.push([c[0], c[2], 2.4]); }
  for (const c of CAST) { const tr = makeTrack(c.path); for (let t = c.vis[0]; t < c.vis[1]; t += 0.2) { const p = tr(t); clear.push([p[0], p[1], 1.0]); } }
  const blockedPlant = (x, z) => clear.some(([a, b, r]) => Math.hypot(x + 0.5 - a, z + 0.5 - b) < r);
  const plants = [], FL = ['poppy', 'dandelion', 'cornflower', 'azure_bluet', 'oxeye_daisy'];
  for (let i = 0; i < 9000; i++) {
    const x = Math.floor(-75 + R() * 150), z = Math.floor(-75 + R() * 150), h = top(x, z);
    if (h === null || W.get(x, -1 + h, z) !== 'grass' || W.get(x, h, z)) continue;
    if (blockedPlant(x, z)) continue;
    if (Math.abs(x) < 12 && z > -24 && z < 34 && R() < 0.55) continue;
    const k = R();
    plants.push([x + 0.5, z + 0.5, k < 0.85 ? 'tall' : FL[Math.floor(R() * FL.length)], k < 0.85 ? 0.75 + R() * 0.35 : 0.7, h]);
  }
  return { doors, stairs, ridges, plants, leaves, home };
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
// mountains: heightfield in blocks (the group is scaled x MTN_S in main.js); flat valley round the origin for his feet
export const MTN_S = 6;
export function mountainH(x, z) {
  const r = Math.hypot(x, z), ridge = (a, b, f) => 1 - Math.abs(Math.sin(a * f + Math.sin(b * f * 0.7) * 1.3));
  const n = 0.55 * ridge(x, z, 0.045) + 0.3 * ridge(z + 31, x, 0.09) + 0.15 * ridge(x - 17, z + 5, 0.19);
  const ring = sst((r - 16) / 26);                                    // valley floor inside r 16 (x6 = 96 units)
  return Math.floor(2 + ring * (6 + 40 * Math.pow(n, 1.6)));
}
export function buildMountains(W) {
  const R = rng(9), N = 190, H = (x, z) => mountainH(x, z);
  // the ring of radius N, plus a wedge out to r 440 under the locked-off camera (+z side) so its foreground never shows the island's edge
  const A0 = Math.atan2(0.95, 0.32), inWedge = (x, z) => { let d = Math.atan2(z, x) - A0; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) < 0.62 && Math.hypot(x, z) < 440; };
  for (let x = -440; x <= 440; x++) for (let z = -440; z <= 440; z++) {
    if (Math.hypot(x, z) > N + 2 && !inWedge(x, z)) continue;
    const h = H(x, z), lo = Math.min(h, H(x + 1, z), H(x - 1, z), H(x, z + 1), H(x, z - 1)) - 1;
    const steep = h - lo > 2;
    for (let y = Math.max(-1, lo); y <= h; y++) {
      const surf = y === h;
      W.set(x, y, z, h > 30 && surf ? 'snow' : h > 25 && (steep || R() < 0.4) ? (surf ? 'snow' : 'stone') : surf && !steep ? 'grass' : y > h - 2 && !steep ? 'dirt' : 'stone');
    }
  }
  // a few spruces on the low slopes
  for (let i = 0; i < 260; i++) {
    const x = Math.round((R() * 2 - 1) * N), z = Math.round((R() * 2 - 1) * N), r = Math.hypot(x, z), h = H(x, z);
    if (r < 20 || r > N || h > 22 || W.get(x, h, z) !== 'grass') continue;
    const th = 4 + Math.floor(R() * 3);
    for (let y = h + 1; y <= h + th; y++) W.set(x, y, z, 'slog');
    for (let y = h + 2; y <= h + th + 1; y++) { const rr = y > h + th - 1 ? 0 : (h + th + 1 - y) % 2 + 1;
      for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) if (!W.get(x + dx, y, z + dz) && Math.abs(dx) + Math.abs(dz) <= rr + 0.5) W.set(x + dx, y, z + dz, 'sleaves'); }
  }
  return {};
}

// ---------- camera ----------
// cam(t, C) -> {pos, look, fov, near?, far?}; C.B(id) feet, C.head(id) head centre, C.H hero height, C.hand('r'|'l'), C.prop(id)
const CTX0 = { B: () => [0, 0, 0], head: () => [0, 1.75, 0], H: 1.8, hand: () => [0, 1, 0], prop: () => [0, 1, 0] };
const mtnY = (x, z) => MTN_S * (1 + Math.max(...[-6, 0, 6].flatMap(a => [-6, 0, 6].map(b => mountainH(Math.floor((x + a) / MTN_S), Math.floor((z + b) / MTN_S))))));
const clip = (d, k = 1) => ({ near: Math.max(0.03, d * 0.004 * k), far: d * 60 });
export const SHOTS = [
  // ===== S1 the village morning =====
  { t0: 0, t1: 2.6, shake: 0.05, fill: [1.1, 6], inside: 1, cam: t => { const s = io(seg(t, 0, 2.6));
    return { pos: L3([6.75, 2.45, 1.45], [6.85, 2.3, 1.15], s), look: L3([8.5, 0.8, -1.5], [8.45, 1.05, -1.0], s), fov: 44 }; } },
  { t0: 2.6, t1: 3.95, shake: 0.06, fill: [1.1, 6], inside: 1, cam: t => { const s = io(seg(t, 2.6, 3.95));
    return { pos: [5.25, 1.7, 2.65], look: L3([7.4, 1.3, -0.6], [5.0, 1.3, 0.5], s), fov: 54 }; } },
  { t0: 3.95, t1: 5.6, shake: 0.06, cam: t => { const s = io(seg(t, 3.95, 5.6));
    return { pos: L3([-0.4, 1.45, 4.8], [-0.2, 1.5, 4.3], s), look: L3([3.8, 1.3, 0.5], [2.5, 1.4, 0.6], s), fov: 46 }; } },
  { t0: 5.6, t1: 7.4, shake: 0.1, cam: (t, C) => { const s = io(seg(t, 5.6, 7.4)), h = C.head('NAR');
    return { pos: L3([3.5, 0.95, 4.7], [3.4, 1.0, 4.4], s), look: [2.2, h[1] * 0.6, 0.7], fov: 52 }; } },
  // ===== S2 the house =====
  { t0: 7.4, t1: 8.9, shake: 0.12, wide: 0.3, cam: t => { const s = io(seg(t, 7.4, 8.9));
    return { pos: L3([-0.7, 1.4, 20.5], [-0.5, 1.6, 19.0], s), look: [3.0, 6.4, 0.6], fov: 56 }; } },
  { t0: 8.9, t1: 10.4, shake: 0.12, cam: t => { const s = io(seg(t, 8.9, 10.4));
    return { pos: L3([12.0, 11.2, -7.2], [11.4, 10.8, -6.6], s), look: [2.6, 3.8, 0.4], fov: 54 }; } },
  { t0: 10.4, t1: 12.9, shake: 0.1, shakeT: t => 4 * Math.exp(-Math.max(0, t - T.roof) * 5) * (t > T.roof ? 1 : 0), wide: 0.3, cam: t => { const s = io(seg(t, 10.4, 12.9));
    return { pos: L3([-3.5, 10.5, 15.5], [-3.2, 10.8, 14.5], s), look: [4.8, 4.2, 0.6], fov: 48 }; } },
  { t0: 12.9, t1: 13.9, shake: 0.08, cam: (t, C) => { const h = C.head('NAR'), s = io(seg(t, 12.9, 13.9));
    return { pos: add(h, [lerp(6.4, 5.8, s), 3.4, lerp(2.2, 1.9, s)]), look: add(h, [0, 0.1, 0]), fov: 40 }; } },
  { t0: 13.9, t1: 16.6, shake: 0.12, wide: 0.5, cam: t => { const s = io(seg(t, 13.9, 16.6));
    return { pos: L3([-4.0, 12, 31], [-4.4, 13, 33], s), look: L3([2.0, 2.5, 5.0], [1.8, 3.0, 4.0], s), fov: 50 }; } },
  // ===== S3 the mountains (units: blocks x MTN_S already applied; hero at origin) =====
  { t0: 16.6, t1: 20.7, shake: 0, wide: 1, cam: (t, C) => { const H = C.H, d = Math.min(2400, 560 * Math.pow(H / 108, 0.5)), fl = MTN_FLOOR_Y();
    return { pos: [0.32 * d, 300 + 0.16 * d, 0.95 * d], look: [0, fl + H * 0.42, 0], fov: 62, near: 4, far: 20000 }; } },
  { t0: 20.7, t1: 22.2, shake: 0.08, wide: 1, cam: (t, C) => { const s = io(seg(t, 20.7, 22.2)), h = C.head('NAR'), H = C.H;
    return { pos: add(h, [H * lerp(0.55, 0.5, s), -H * 0.06, H * lerp(0.72, 0.66, s)]), look: add(h, [0, -H * 0.04, 0]), fov: 44, ...clip(H) }; } },
  { t0: 22.2, t1: 24.8, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 22.2, 24.8)), h = C.head('NAR'), H = C.H;
    return { pos: add(h, [H * 0.1, -H * 0.02, H * lerp(0.85, 0.75, s)]), look: add(h, [0, -H * 0.03, 0]), fov: 38, ...clip(H * 0.7) }; } },
  // ===== S4 Earth =====
  { t0: 24.8, t1: 26.3, shake: 0.06, cam: (t, C) => { const s = io(seg(t, 24.8, 26.3)), B = C.B('NAR'), H = C.H;
    return { pos: add(B, [lerp(44, 40, s), lerp(30, 34, s), lerp(120, 110, s)]), look: add(B, [0, H * 0.5, 0]), fov: 30, ...clip(130) }; } },
  { t0: 26.3, t1: 27.8, shake: 0.06, cam: (t, C) => { const s = io(seg(t, 26.3, 27.8)), h = C.head('NAR'), H = C.H;
    return { pos: add(h, [H * 0.45, -H * 0.62, H * lerp(1.45, 1.25, s)]), look: add(h, [0, -H * 0.3, 0]), fov: 46, ...clip(H * 1.5) }; } },
  { t0: 27.8, t1: 29.3, shake: 0.06, cam: t => { const s = io(seg(t, 27.8, 29.3));
    const d = lgl(420, 900, s); return { pos: add(EP, [d * 0.42, d * 0.25, d * 0.9]), look: add(EP, [0, lerp(160, 330, s), 0]), fov: 46, ...clip(d) }; } },
  { t0: 29.3, t1: 31.35, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 29.3, 31.35)), H = C.H;
    return { pos: [H * 0.6, H * 0.95, H * lerp(1.25, 1.15, s)], look: add(EP, [H * 0.08, H * 0.25, -H * 0.1]), fov: 46, ...clip(H) }; } },
  { t0: 31.35, t1: 33.6, shake: 0.06, cam: (t, C) => { const s = io(seg(t, 31.35, 33.6)), e = C.prop('earth'), H = C.H;
    return { pos: add(e, [H * lerp(0.3, 0.38, s), H * 0.12, H * lerp(0.62, 0.55, s)]), look: add(e, [0, H * 0.06, 0]), fov: 44, ...clip(H * 0.6) }; } },
  { t0: 33.6, t1: 35.6, shake: 0.06, cam: (t, C) => { const s = io(seg(t, 33.6, 35.6)), H = C.H;
    return { pos: [H * 0.45, H * 0.22, H * lerp(1.8, 1.6, s)], look: [0, H * 0.72, 0], fov: 50, ...clip(H * 2) }; } },
  // ===== S5 the solar system =====
  { t0: 35.6, t1: 36.85, shake: 0.06, cam: (t, C) => { const s = io(seg(t, 35.6, 36.85)), H = C.H;
    return { pos: [lerp(170, 160, s), 40, lerp(200, 150, s)], look: add(HERO_SS, [0, H * 0.55, 0]), fov: 46, ...clip(900) }; } },
  { t0: 36.85, t1: 38.35, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 36.85, 38.35)), h = C.head('NAR'), H = C.H;
    return { pos: [lerp(22, 18, s), lerp(-14, -10, s), lerp(300, 270, s)], look: [0, lerp(H * 0.42 - 90, H * 0.5 - 90, s), -260], fov: 40, ...clip(800) }; } },
  { t0: 38.35, t1: 39.3, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 38.35, 39.3)), p = C.prop('jupiter');
    return { pos: add(p, [lerp(34, 30, s), 9, 52]), look: add(p, [-30, 60, -120]), fov: 48, ...clip(80) }; } },
  { t0: 39.3, t1: 40.25, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 39.3, 40.25)), p = C.prop('saturn');
    return { pos: add(p, [lerp(30, 26, s), 16, 46]), look: add(p, [-24, 70, -140]), fov: 48, ...clip(80) }; } },
  { t0: 40.25, t1: 41.6, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 40.25, 41.6)), p = C.prop('pluto');
    const hc = add(HERO_SS, [0, C.H * 0.55, 0]), dv = [p[0] - hc[0], p[1] - hc[1], p[2] - hc[2]], dl = Math.hypot(...dv), dd = lerp(10, 8.5, s);
    return { pos: add(p, [dv[0] / dl * dd + 1.6, dv[1] / dl * dd + 1.2, dv[2] / dl * dd]), look: hc, fov: 50, ...clip(60) }; } },
  { t0: 41.6, t1: 43.1, shake: 0.06, cam: (t, C) => { const s = io(seg(t, 41.6, 43.1)), H = C.H;
    const d = lgl(1500, 3600, s); return { pos: [d * 0.5, d * 0.55, d * 0.75], look: [0, H * 0.25, -200], fov: 46, ...clip(d) }; } },
  // ===== S6 the Milky Way =====
  { t0: 43.1, t1: 45.3, shake: 0.05, cam: t => { const s = io(seg(t, 43.1, 45.3));
    return { pos: [lerp(900, 700, s), lerp(1500, 1300, s), lerp(2100, 1900, s)], look: [0, 0, -300], fov: 50, ...clip(2500) }; } },
  { t0: 45.3, t1: 46.75, shake: 0.05, cam: t => { const s = io(seg(t, 45.3, 46.75));
    return { pos: [lerp(-620, -540, s), 45, lerp(380, 300, s)], look: [-200, 160, -900], fov: 52, ...clip(600) }; } },
  { t0: 46.75, t1: 48.05, shake: 0.06, cam: (t, C) => { const s = io(seg(t, 46.75, 48.05)), H = C.H;
    const d = lgl(4200, 5200, s); return { pos: [d * 0.55, d * 0.3, d * 0.75], look: add(HERO_G, [0, H * 0.33, 600]), fov: 46, ...clip(d) }; } },
  { t0: 48.05, t1: 49.7, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 48.05, 49.7)), r = C.hand('r'), l = C.hand('l'), H = C.H, m = mul(add(r, l), 0.5);
    return { pos: add(m, [H * 0.12, H * 0.16, H * lerp(0.42, 0.36, s)]), look: add(m, [0, -H * 0.02, 0]), fov: 44, ...clip(H * 0.4) }; } },
  { t0: 49.7, t1: 51.05, shake: 0.08, cam: (t, C) => { const s = io(seg(t, 49.7, 51.05)), H = C.H;
    return { pos: add(HERO_G, [H * 1.7, H * 0.25, H * lerp(0.5, 0.6, s)]), look: add(HERO_G, [0, H * 0.4, H * 0.12]), fov: 46, ...clip(H * 2) }; } },
  { t0: 51.05, t1: 52.7, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 51.05, 52.7)), h = C.head('NAR'), H = C.H;
    return { pos: add(h, [-H * 0.12, -H * 0.06, H * lerp(0.9, 0.8, s)]), look: add(h, [0, -H * 0.07, 0]), fov: 40, ...clip(H * 0.9) }; } },
  // ===== S7 the observable universe =====
  { t0: 52.7, t1: 54.15, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 52.7, 54.15)), H = C.H;
    return { pos: add(HERO_U, [lerp(520, 640, s), lerp(140, 260, s), lerp(900, 1150, s)]), look: add(HERO_U, [0, H * 0.5, 0]), fov: 48, ...clip(1000) }; } },
  { t0: 54.15, t1: 55.92, shake: 0.06, cam: (t, C) => { const s = io(seg(t, 54.15, 55.92)), H = C.H;
    const d = lgl(9000, 24000, s); return { pos: [d * 0.5, d * 0.2, d * 0.84], look: add(HERO_U, [0, H * 0.4, 0]), fov: 48, ...clip(d) }; } },
  { t0: 55.92, t1: 58.1, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 55.92, 58.1)), H = C.H;
    const d = lgl(30000, 26000, s); return { pos: [d * 0.62, d * 0.12, d * 0.8], look: add(HERO_U, [0, H * 0.33, 0]), fov: 44, ...clip(d) }; } },
  { t0: 58.1, t1: 59.45, shake: 0.05, cam: (t, C) => { const s = io(seg(t, 58.1, 59.45)), r = C.hand('r'), H = C.H;
    const hd = C.head('NAR'); return { pos: add(r, [H * 0.42, H * 0.2, H * lerp(0.95, 0.85, s)]), look: L3(r, hd, 0.35), fov: 44, ...clip(H) }; } },
  { t0: 59.45, t1: 62.25, shake: 0.08, blur: 2, shakeT: t => 3 * Math.exp(-Math.max(0, t - T.glitch[0]) * 2.5) * (t > T.glitch[0] ? 1 : 0), cam: (t, C) => { const s = io(seg(t, 59.45, 62.25)), H = C.H;
    return { pos: [H * 0.6, H * 0.15, H * lerp(1.45, 1.75, s)], look: [0, H * 0.5, 0], fov: 46, ...clip(H * 2) }; } },
  { t0: 62.25, t1: 63.65, shake: 0.03, cam: (t, C) => { const s = io(seg(t, 62.25, 63.65)), h = C.head('NAR'), H = C.H;
    return { pos: add(h, [H * 0.2, -H * 0.02, H * lerp(0.62, 0.48, s)]), look: add(h, [0, -H * 0.02, 0]), fov: 40, ...clip(H * 0.5) }; } },
  // the extreme zoom-out: log pull from a close-up to a speck, then the hard cut
  { t0: 63.65, t1: END, shake: 0.02, blur: 3, cam: (t, C) => { const u = Math.pow(seg(t, 63.65, BLACK_AT), 1.35), h = C.head('NAR'), H = C.H;
    const d = H * lgl(0.48, 180, u), k = Math.min(1, u * 2);
    return { pos: add(L3(h, [0, H * 0.5, 0], k), [d * 0.38, d * 0.02, d * 0.92]), look: L3(add(h, [0, -H * 0.02, 0]), [0, H * 0.5, 0], k), fov: 40, ...clip(d) }; } },
];
