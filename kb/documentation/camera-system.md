# Camera system

## Implementation (main.js `setTime`, story.js `SHOTS`)
A shot list, hard cuts between shots, smooth authored motion inside a shot:
```js
// story.js
export const SHOTS = [
  { t0: 0, t1: 2.6, shake: 0.05, fill: [1.1, 6], inside: 1,
    cam: t => { const s = io(seg(t, 0, 2.6));
      return { pos: L3([6.75, 2.45, 1.45], [6.85, 2.3, 1.15], s), look: L3([8.5, 0.8, -1.5], [8.45, 1.05, -1.0], s), fov: 44 }; } },
  // cam(t, C): C = { H (hero height), B() feet, head(id), hand('r'|'l'), prop(id) } → { pos, look, fov, near?, far? }
];
```
Fields: `t0 t1` (s), `cam(t, C)`, `shake` (handheld amount), `shakeT(t)` (impact shake curve), `fill [I, dist]`, `wide` (bigger shadow/fog),
`dark` (interior look, went-outside), `blur` (subframes, growing), `inside` (marks interior shots for checks).
Handheld = sum of three sines on the look point scaled by distance (`n = (shake + 0.05·shakeT)·0.01`), plus a tiny roll on `camera.up`;
frequency ×3.2 during impacts. Debug override: `window.CAMO = (t, C) => ({pos, look, fov})` via `tools/dbg.js`.

## Move vocabulary (all authored with `seg/io/smoother/L3`)
Static (lock-off), pan (`look` lerp), dolly/track (`pos` lerp or follow `C.B()`), push-in (fov/pos), orbit (angle lerp around a centre),
crane, tilt-up low angle, OTS, whip-pan (raise blur K), log pull-back (distance log-interpolated, e.g. 2.75 → 270, elevation 0 → 33°, fov 42 → 55),
camera shake (`shakeT`). There is no zoom system besides fov keys. **No camera collision**: positions must be checked by hand.

## Verified rules (from shipped projects)
- 9:16 hfov is narrow (±11.5° half-angle at fov 40). Compute the subject's angle off the view axis before rendering.
- Village orbits close to a spinning character hit roofs/trees/debris → use high static-pan (y ≈ 10 at street end) or orbit r ≥ 19, y ≈ 15.
- Big-object side shot: distance 7–9, low (y ≈ 1.7). Wide establishing: elevated ≈ 15, diagonal.
- Camera inside a house: check the coordinates against the house bbox; in growing interior shots are explicitly authored (`inside: 1`).
- OTS: offset perpendicular to the character→target line.
- Dark clothes from behind = black block: move sideways/up and add `fill`.
- Don't put trees near the lens (canopy = dark block at the top edge). Low lenses get plants cleared automatically (r 2.4 from SHOTS samples).
- Giant-scale shots (growing): keep the camera outside atmospheres/terrain and below/above the cloud deck; use a **locked-off log pull-back**
  instead of shaky moves when the subject's scale changes fast (fix for BUG-029).
- Hard cuts between shots; motion inside a shot eased with slight handheld.

## Successful shot sequences
- Comedy (spinning): medium static → side + track → low tracking + push-in → front dolly (foreground props) → low-angle tilt-up → wide elevated →
  high end-of-street → orbit pan → wide impact → dolly-in → MCU static → extreme pull-back.
- Horror (nobody-leaves): establishing crane → tracking behind → medium → CU object → wide event → CU reaction → OTS → tracking backwards → high angle → OTS reveal → CU face push-in.
- Scale (growing): interior wake-up → doorway → village medium → roof break → mountain lock-off pull-back → Earth from orbit → solar system → galaxy → cosmic web → push-in on the face → hard cut.

Best verified implementation: `../reference/source/what-if-growing-delta/web/story.js` (SHOTS with `C` context) + `main.js setTime`.
