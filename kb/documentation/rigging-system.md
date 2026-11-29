# Rigging system (shared rules)

Source: `../reference/source/what-if-growing-delta/web/rig.js` (newest, superset of engine 3).

## Coordinate conversion
Vanilla Java entity models use y-down, front −z, pixel units. three space = `conv(x, y, z) = (x/16, −y/16, −z/16)`.
x-rotations keep their sign through this flip. Every rig has `root` (world placement) → `model` (y = 1.5, i.e. model origin 24 px above feet).

## Primitives
| Function | Use |
|---|---|
| `boxUV(geo, u, v, w, h, d, mirror, TH, ys, hs, TW)` | vanilla box-UV on a `BoxGeometry` (face order +x,−x,+y,−y,+z,−z), 0.01 px inset to keep nearest sampling inside the rect; `ys/hs` vertical slice; `TW/TH` texture size |
| `mcBox(parent, mat, u, v, x, y, z, w, h, d, inf, mirror, TH, TW)` | one vanilla cube (with inflation `inf` for overlay layers) |
| `mcSlice(...)` | engine-2 half-limb slice (kept, unused by smooth-skin limbs) |
| `pivot(parent, abs, parentAbs)` | `Group` at an absolute model pivot, positioned relative to the parent pivot |
| `bendyLimb(...)` / `bendRig(rig)` | smooth-skin elbow/knee (see player-rigging.md) |
| `mats(tex)` | `base` Lambert alphaTest 0.5; `over` same + DoubleSide |

## Rig object contract
`{ kind, root, model, parts: {...Groups}, rest: {part: position}, eye, legLen, mats, (thumb, rHand, hat, restR, face) }`.
Animate by setting `parts.X.rotation` (and offsets from `rest`). `rig.face = makeFaceRig(rig, layout)` is attached by main.js.

## Rotation sign conventions (verified, from kit notes)
- Arm forward = `rotation.x` negative. Right arm abduction = `z` negative, left = positive (chicken wings too).
- Elbow bends forward = `lower.rotation.x` negative; knee backward = positive.
- Lean back (legs thrown back) = `tilt x` positive. Lean north (−z) = `axis x` negative.

## Supported rigs
| Rig | Function | Texture | Projects |
|---|---|---|---|
| Player classic/slim | `makePlayer(tex, slim)` | 64×64 skin | all |
| Villager (+ hat layer group, optional farmer rim) | `makeVillager(tex, {rim})` + `villagerTexture(loadImg, prof)` | 64×64 layered villager + type_plains + profession | all |
| Wandering trader | `makeVillager` with `wandering_trader.png` | 64×64 | went-outside, kit |
| Chicken | `makeChicken(tex)` | 64×32 | spinning → growing |
| Cod | `makeCod(tex)` | 32×32 in a 64-wide canvas | birthday → growing |
| Iron golem | `makeGolem(tex)` | 128×128 | went-outside, kit, growing |
| Parrot | `makeParrot(tex)` | 32×32 | what-if-growing only |
Details: `player-rigging.md`, `mob-rigging.md`, `face-rigging.md`.
