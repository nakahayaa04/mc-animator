# Animation engine

Source: `../reference/source/engine3/web/anim.js`, `spin.js`, `fx.js`, `story.js` (went-outside example) and the growing delta.

## Building blocks
| Function | File | What it does |
|---|---|---|
| `makeTrack(keys)` | anim.js | cubic Hermite through `{t, p:[...], v?, stop?}`; `stop` = zero tangent (ease in/out); linear extrapolation outside |
| `makeBlend(keys, fields)` | anim.js | scalar keys `{t, dur?, ...fields}`: value reached at `t`, smoothstep-blended over `dur` before it. **Missing fields → 0** |
| `carry(keys)` | story.js | wraps pose keys so unspecified fields keep the previous value (defined per story) |
| `monotone(keys)` | spin.js | Fritsch–Carlson monotone cubic `[[t, v], ...]` (no overshoot) |
| `makeRotation(rpsKeys, extra, end)` | spin.js | rps curve → `theta(t)`, `omega(t)` by integrating a 1/1200 s table; `extra:[{t0,dur,turns}]` eased single turns |
| `sst`, `smoother`, `seg(t,a,b)`, `io`, `L3` | fx.js / story.js | smoothstep, smootherstep, clamp-normalize, ease in/out, vec lerp |
| `blinkTrack(seed, end, extra)` | face.js | deterministic blinks (close 60 ms, hold 40 ms, open 90 ms, every 2–5.5 s) |

## Hero controller: `Spinner` (spin.js)
Spec per hero (`HEROES` in story.js): `{ id, skin, slim, face, place, pose, seed, vis, rot?, idle?, blinks? }`.
- `place(t)` returns `{ B, off, pL, baseY, axis, tilt, pose, noPlant? }`:
  `B` feet position (when untilted), `off` yaw offset, `pL` pivot in rig space (hips `[0,0.75,0]`, a hand, ...), `baseY`, `axis` world-space tilt,
  `tilt` body-space tilt, `pose` channels that must stay in sync with the pivot (e.g. `sit`).
- `pose` = keys over `POSE_FIELDS`:
  body/arms `sit walk armFwd armOut rArmX lArmX rArmZ lArmZ legFwd legOut lean headP headY headR scratch stretch thumb cf air spot dizzy`,
  face `wide brow tilt mouth smile lid gaze gazeY`, bend `elb rElb lElb knee`, legs `rLegX lLegX rKneeX`.
- Gait: walked-distance table (1/240 s) → foot-locked leg phase; arms swing opposite legs (`swing = 0.55·th`, off while carrying).
- Automatic secondary motion: relaxed elbow bend 0.12 + drift, carry bend, follow-through `0.07 × arm angular speed` (pose at t−0.06),
  idle head/body drift per `seed` (nobody freezes during VO), spin effects (arms open `atan(ω²·0.031)`, head lag `0.45·tanh(ω/6)`, `spot` head hold).
- Elbows clamped to **[0, 1.7] rad**; `bendRig(rig)` is called after knees are set.

## NPC controller: `Actor` (anim.js)
Spec: `{ id, kind:'villager'|'golem'|..., prof, seed, path:[{t,p:[x,z],stop?,v?}], yaw?, mood?, face?, flinch?, look?, hop?, armsUp?, hide? }`.
- Path Hermite; yaw follows velocity unless explicit `yaw:[{t,a}]`; turning in place makes small steps (`yawRate·0.22`).
- Gait: leg phase rate `v / (legLen·c)` (foot lock) + hip drop `legLen(1−cos θ)`; run gait at 4–5 blocks/s; braking → lean back.
- Fresh Animations formulas: legs `asin(sin(limb_swing))`, breathing `age/(11−random·2)`, idle head drift, body sway, arm bob, leg splay.
- Head: spring to `look` target (point or actor id); eyes lead the head; saccades every 0.25–0.6 s.
- Moods `cur nerv fear nov tilt brace` (smoothstep blended) drive pose, breath, tremor, face. `flinch:[t]` = startle impulse.
- `kind: 'golem'`: heavy gait, long arm swing. Golem/villagers do **not** use bendy limbs.
- Fixed-step sim: `step(t, dt, actors)` then `apply(t)`; main.js `simTo(t)`.

## Analytic effects (fx.js) — all `t → [x,y,z, rx,ry,rz, size]`
`ballistic` (gravity −24 blocks/s², bounce/keep on ground), `burst`, `funnel` (tornado), `pulled` (pulled → orbit → thrown), `Cubes` (InstancedMesh
block-textured cubes, lens skip), `Poofs` (vanilla generic_0..7 atlas, cutout, tinted `0.72,0.64,0.52`), `puff`, `itemMesh` (extruded 16×16 item),
`pixelCanvas` (custom pixel art), `speedRings`. Use Minecraft-style particles, not realistic smoke.

## Item animation
- Held items parent to `rig.rHand` (on the forearm `lower` group) or are positioned each frame from `hands(id,t)` (fist points from `rElb.localToWorld((∓1,−6,0)/16)`).
- Throw: choose release when hand velocity points to camera (scan 1/240 s), then straight line.
- Pop-in: `popIn(t, t0)` scale overshoot 0.22 s + white poof + `appear` SFX (birthday, growing hotbar).
- **Ominous Bottle vertical jiggle: NOT IMPLEMENTED** anywhere. Suggested approach (UNTESTED): extruded `itemMesh` of the bottle sprite,
  y offset `A·|sin(2π f t)|` or vanilla-style bob `0.1·sin(t·...)` + slight z rotation, pure function of t. See `../bugs/KNOWN_ISSUES.md`.

## Jiggle / secondary motion present
Spring-bounce grass tuft on touch (went-outside), plant bend shader, hat flying (villager `hat` group), chicken wing flap, door spring-free easeOutCubic,
golem hop off the pickup bed (`golemHop`), dizzy stars, idle drift. No generic spring/jiggle-bone system exists.

## Door animation (verified in nobody-leaves, went-outside, what-if-growing)
Door panel = box 3/16 thick inside a `Group` placed at the hinge; hinge on the **inner corner** (`4+3/16` / `-3-3/16` in nobody-leaves;
growing `DOOR = { hinge: [4+3/16, 1], open: [3.7, 4.05] }`), rotate `rotation.y` to ±π/2 with `smoother`/easeOutCubic over 0.35–0.5 s,
opening **into** the house, no overshoot. The actor must stand ≤ 2 blocks away and face the door. SFX `block_wooden_door_open`.

## How to create / combine / debug an animation
1. Write blocking in `place(t)` (piecewise by shot with `seg`/`smoother`), then pose keys (wrapped in `carry`).
2. Put pivot-coupled channels in `place().pose`, not in keys.
3. Check with `node tools/render.js stills ...` + `bash tools/sheet.sh 6`; use `tools/dbg.js` with a perpendicular camera for positions.
4. Print `debugAt(t)` values (via dbg.js) to place props at hands/heads.
