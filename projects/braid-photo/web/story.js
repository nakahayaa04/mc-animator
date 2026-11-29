// THE BRAID IS THAT PHOTO — 25.79 s, original audio (speech 0..12.5 s, music from the drop at 12.51 s).
// Everything here is a pure function of time t (seconds).
export const RES = { W: 1440, H: 2560 };
export const FPS = 30, END = 25.79, TOTAL_FRAMES = Math.round(END * FPS);   // 774
export const DROP = 12.51;
// music hits measured from the reference audio (onsets of the low / high band)
export const KICKS = [12.51, 16.13, 18.41, 21.63];
export const SNARES = [13.39, 14.85, 15.70, 17.03, 19.76, 20.67, 22.49, 23.48, 24.30];
export const FADE = [24.85, END];

// speech bubbles: words with their start time (aligned to the reference captions + voice onsets)
const P = (t1, s, gold = false) => ({ t0: s[0][1], t1, gold, words: s });
export const PHRASES = [
  P(1.5, [['When', 0.17], ['I', 0.3], ['first', 0.4], ['took', 0.6], ['that', 0.85], ['photo', 1.05]]),
  P(2.22, [['and', 1.55], ['I', 1.65], ['looked', 1.72], ['at', 1.92], ['it,', 2.0]]),
  P(3.12, [['I', 2.25], ['was', 2.32], ['like,', 2.42], ['"Ah,', 2.6], ['darn,', 2.85]]),
  P(4.5, [['the', 3.15], ['braid', 3.28], ['is', 3.55], ['in', 3.65], ['the', 3.75], ['way."', 3.85]]),
  P(6.4, [['And', 4.55], ['I', 4.62], ['thought', 4.7], ['it', 4.9], ['was', 4.98], ['gonna', 5.1], ['be', 5.55], ['the', 5.62], ['trash', 5.72], ['photo.', 6.05]]),
  P(7.6, [['And', 6.8], ['then...', 7.05]]),
  P(9.55, [['I', 7.68], ['stared', 7.98], ['at', 8.15], ['it', 8.25], ['for', 8.42], ['a', 8.55], ['couple', 8.62], ['seconds', 9.0], ['more', 9.3]]),
  P(10.35, [['and', 9.6], ['I', 9.68], ['was', 9.75], ['like...', 9.85]]),
  P(DROP, [['"Wait...', 10.8], ['the', 11.02], ['braid', 11.15], ['IS', 11.5], ['that', 11.62], ['photo."', 12.0]], true),
];

// ---------- hero pose keys (talking scene) ----------
// arm fields: ax = raise forward, az = out to the side, ay = twist (+ = forearm swings inward), el = elbow bend (rad, <= 1.7)
// head: hx = pitch (+ = look down), hy = yaw (+ = her left = screen right), hz = roll. face: lid wide gaze iris brow tilt smile mo
export const DEF = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, lean: 0, twist: 0, side: 0, hx: 0, hy: 0, hz: 0,
  rax: 0.1, raz: 0.06, ray: 0, rel: 0.2, lax: 0.1, laz: 0.06, lay: 0, lel: 0.2, rlx: 0, rlz: 0.02, rkn: 0, llx: 0, llz: 0.02, lkn: 0,
  lid: 0, wide: 0, gaze: 0, iris: 0.7, brow: 0, tilt: 0, smile: 0, mo: 0 };
const HT = { rax: 0.55, raz: -0.08, ray: 0.55, rel: 1.4, lax: 0.55, laz: -0.08, lay: 0.55, lel: 1.4 };              // fingertips together
const PHOTO = { rax: 0.8, raz: 0.0, ray: 0.35, rel: 1.05, lax: 0.8, laz: 0.0, lay: 0.35, lel: 1.05 };              // holding a photo
const FLICK = { rax: 0.55, raz: 0.65, ray: -0.3, rel: 0.75, lax: 0.5, laz: -0.05, lay: 0.5, lel: 1.35 };           // "ah, darn"
const BRAID = { rax: 0.7, raz: 0.02, ray: 0.35, rel: 1.45, lax: 0.45, laz: -0.05, lay: 0.5, lel: 1.3 };            // hand on the braid
const SHRUG = { rax: 0.4, raz: 0.55, ray: -0.55, rel: 1.25, lax: 0.4, laz: 0.55, lay: -0.55, lel: 1.25 };           // trash photo
const WAIT = { rax: 0.45, raz: 0.15, ray: 0.2, rel: 1.7, lax: 0.55, laz: -0.08, lay: 0.55, lel: 1.4 };             // index up
const OPEN = { rax: 0.75, raz: 0.42, ray: -0.4, rel: 0.85, lax: 0.75, laz: 0.42, lay: -0.4, lel: 0.85 };            // open to the camera
export const TALK = [
  { t: 0, ...HT, hy: 0.14, gaze: 0.25, smile: 0.12 },
  { t: 1.3, ...HT, hy: 0.06, smile: 0.15 },
  { t: 1.62, ...PHOTO, hx: 0.28, hy: -0.05, lid: 0.32, gaze: 0, smile: 0.1 },
  { t: 2.12, ...PHOTO, hx: 0.3, lid: 0.35 },
  { t: 2.4, ...HT, hx: -0.1, hy: 0.1, lid: 0, brow: 0.45, smile: 0.15, gaze: 0.2 },
  { t: 2.68, ...FLICK, hx: 0.02, hy: -0.12, hz: 0.08, brow: -0.1, tilt: 0.85, smile: 0, lid: 0.15 },
  { t: 3.05, ...FLICK, hz: 0.05, tilt: 0.8 },
  { t: 3.35, ...BRAID, hx: 0.12, hy: -0.32, hz: -0.14, gaze: -0.8, tilt: 0.55, brow: 0.15, lid: 0.25 },
  { t: 4.3, ...BRAID, hx: 0.1, hy: -0.28, hz: -0.12, gaze: -0.7 },
  { t: 4.65, ...HT, hx: 0, hy: 0.14, hz: 0, gaze: 0.2, tilt: 0, brow: 0.1, lid: 0, smile: 0.2 },
  { t: 5.45, ...HT, lean: 0.03, hy: 0.05 },
  { t: 5.78, ...SHRUG, side: 0.04, hz: 0.14, hy: 0.0, smile: 0.35, brow: 0.35, gaze: 0 },
  { t: 6.35, ...SHRUG, hz: 0.1, smile: 0.3 },
  { t: 6.85, ...HT, hz: 0, side: 0, hx: 0.04, brow: 0.25, smile: 0.2, lean: 0 },
  { t: 7.5, ...HT, hx: 0.06 },
  { t: 7.95, ...PHOTO, lean: 0.07, hx: 0.32, lid: 0.42, brow: -0.15, smile: 0, gaze: 0 },
  { t: 9.45, ...PHOTO, lean: 0.09, hx: 0.34, lid: 0.45 },
  { t: 9.72, ...HT, lean: 0.02, hx: -0.06, lid: 0, brow: 0.35, smile: 0.1, gaze: 0.15 },
  { t: 10.3, ...HT, hx: -0.04, wide: 0.35, iris: 0.85, mo: 0.15, brow: 0.5 },
  { t: 10.85, ...WAIT, hx: -0.14, hy: 0.0, wide: 0.9, brow: 0.9, iris: 0.95, mo: 0.2 },
  { t: 11.1, ...WAIT, hx: -0.1, wide: 0.75 },
  { t: 11.45, ...OPEN, hx: -0.02, wide: 0.45, brow: 0.55, smile: 0.7, iris: 1, mo: 0 },
  { t: 12.51, ...OPEN, hx: 0.02, wide: 0.4, smile: 0.7 },
];

// ---------- shots ----------
// cam(t) -> { pos, look, fov, focus: 'head'|'braid'|'body', ap (max blur px at 2560 high), roll }
const lerp = (a, b, s) => a + (b - a) * s, mix3 = (a, b, s) => a.map((v, i) => lerp(v, b[i], s));
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ease = x => x * x * (3 - 2 * x);
const hand = (t, k = 1) => [k * (0.012 * Math.sin(t * 0.9) + 0.006 * Math.sin(t * 2.3 + 1)), k * (0.01 * Math.sin(t * 1.1 + 2) + 0.005 * Math.sin(t * 2.9)), 0];
const add = (a, b) => a.map((v, i) => v + b[i]);
export const X2 = [40, 0, 0];   // window set (S2) origin in the space scene
export const X5 = [0, 0, 300];  // orbit set (S5) origin
export const SHOTS = [
  { id: 'S1a', t0: 0, t1: 6.75, scene: 'press',
    cam: t => { const u = ease(seg(t, 0, 6.75)); return { pos: add(mix3([0.42, 1.52, 3.15], [0.3, 1.55, 2.85], u), hand(t)), look: [0.02, 1.5, 0], fov: 40, focus: 'head', ap: 22 }; } },
  { id: 'S1b', t0: 6.75, t1: 10.75, scene: 'press',
    cam: t => { const u = ease(seg(t, 6.75, 10.75)); return { pos: add(mix3([-1.5, 1.72, 2.6], [-1.25, 1.7, 2.3], u), hand(t)), look: [0.0, 1.6, 0.05], fov: 36, focus: 'head', ap: 26 }; } },
  { id: 'S1c', t0: 10.75, t1: DROP, scene: 'press',
    cam: t => { const u = Math.pow(seg(t, 10.75, DROP), 1.6); return { pos: add(mix3([0.12, 1.74, 1.8], [0.05, 1.74, 1.42], u), hand(t, 0.7)), look: [0.0, 1.78, 0], fov: 44, focus: 'head', ap: 30 }; } },
  // music: hard cuts on the kicks
  { id: 'S2a', t0: DROP, t1: 14.85, scene: 'space', set: 'window',
    cam: t => { const u = ease(seg(t, DROP, 14.85)); return { pos: add(add(X2, mix3([-0.18, 1.98, 2.0], [-0.1, 1.98, 1.7], u)), hand(t, 0.5)), look: add(X2, [0.05, 2.18, -0.5]), fov: 52, focus: 'head', ap: 16 }; } },
  { id: 'S2b', t0: 14.85, t1: 16.13, scene: 'space', set: 'window',
    cam: t => { const u = ease(seg(t, 14.85, 16.13)); return { pos: add(add(X2, mix3([-0.95, 2.15, 0.95], [-0.85, 2.2, 0.8], u)), hand(t, 0.4)), look: add(X2, [0.1, 2.6, -1.0]), fov: 40, focus: 'braid', ap: 34 }; } },
  { id: 'S3', t0: 16.13, t1: 18.41, scene: 'space', set: 'cupola',
    cam: t => { const u = ease(seg(t, 16.13, 18.41)); return { pos: add(mix3([0.45, 2.1, 6.9], [0.15, 2.2, 6.1], u), hand(t, 0.6)), look: [0, 2.2, -1.5], fov: 56, focus: 'body', ap: 12, roll: lerp(0.06, 0.02, u) }; } },
  { id: 'S4', t0: 18.41, t1: 21.63, scene: 'space', set: 'cupola',
    cam: t => { const u = ease(seg(t, 18.41, 21.63)); return { pos: add(mix3([0.08, 2.4, -1.05], [0.02, 2.37, -0.75], u), hand(t, 0.35)), look: [0, 2.33, 1.2], fov: 40, focus: 'head', ap: 40 }; } },
  { id: 'S5', t0: 21.63, t1: END + 1, scene: 'space', set: 'orbit',
    cam: t => { const u = ease(seg(t, 21.63, END)); return { pos: add(X5, [13 * Math.sin(-0.6 + 2.4 * u), 3.8, 13 * Math.cos(-0.6 + 2.4 * u)]), look: add(X5, [0, -0.4, 0]), fov: 50, focus: 'body', ap: 14, roll: -0.08 }; } },
];
export const shotAt = t => SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
