# Face rigging (`face.js`) — high priority

Style: BBS / Mine-imator "eye rig". Flat coloured quads (`PlaneGeometry`, Lambert) sit on the head's front face (group at z = 4 px),
a hair in front of the skin and (normally) under the hat layer. Units = skin pixels of the 8-wide face (col 0 = image left = entity's right, row 0 = top).

## Hierarchy (per face)
```
head
└─ face root (z = 4/16)
   ├─ per eye: sclera (layer 1) → iris (2) → lid (3) → lash (4)
   ├─ 2 brows (layer 5, or browZ)
   ├─ mouth (layer 1) + 2 corner quads (smile)
```
Z order via `renderOrder` and `z * 0.02 px` offsets. `browZ: 28` puts brows in front of the 0.5 px hat layer (needed when hair covers the brow row).

## Layout entry (`LAYOUTS.<name>`)
`{ player:1, headH, sclera, iris, lid, lash, brow, mouth (colours), eyes:[{x,row,w,h,iris?}], brows:[{x,row,w}], browH, browZ, mouthAt:{x,row,w,base}, mouthH, erase:[[x,y,w,h,'#col'],...] }`
Existing: `player` (skin-hanss), `villager`, `utama`, `wons`, `elbat`, `riah`, `hsif`, `paw`, `lana`. `erase` rects are painted on the skin canvas at load
(`eraseVanilla` / `skinCanvas`) so the moving rig parts do not leave a static copy.

## update(f) channels
`blink 0..1`, `lid 0..1` (droop), `wide 0..1` (eyes open past the skin line, brows lift), `gaze −1..1` (+ = entity left), `iris 0.4..1` (size),
`brow −1..1`, `tilt −1..1` (worried + / angry −; rotates lids ±0.22 and brows ±0.38 mirrored), `mouth 0..1`, `smile 0..1`, `hideEyes`, `hideMouth`.
- **Conjugate gaze**: both irises start centred and receive the identical shift `travel + gaze·travel` → no cross-eye (fix for BUG-013).
- Lids close from the top (`max(blink, lid)`), lash line follows the lid edge.
- Player mouth: rest = 2 px closed line (the skins have no mouth), grows continuously into the open mouth (no jump); open laugh with `smile > 0.05`
  widens ×(1+0.5·smile) and lifts the corners; closed smile = 3 px line one row low with raised corners.
- Villager mouth uses `base` height (opens downwards), unibrow erased.

## Sources of the channel values
- Hero (`Spinner`): face fields of the pose keys (`wide brow tilt mouth smile lid gaze gazeY`) + `blinkTrack(seed)` + spin `spot`.
- Actor: derived from moods (`fear` → wide/brow/tilt), explicit `face:[{t, lid, wide, brow, tilt, mouth, stare}]` (`stare:1` = no blinking), saccades, flinch blinks.
- Head orientation is separate (`headP/headY/headR` keys, Actor head spring); eyes lead the head.

## Expression recipes (verified in renders)
| Expression | Values |
|---|---|
| Panic / fear | `wide 1, brow 1, mouth 1, tilt 1` |
| Laugh (reads happy, not angry) | `tilt 0, brow 0.55, lid 0.5, smile 1, mouth > 0` |
| Smug / ending smile | `smile 1, lid 0.3` (growing END key) |
| Creepy villager twist (nobody-leaves) | wide smile + texture swap + `emissiveMap` only on eye pixels, emissive ≤ 1, glow light ≤ 0.03 |
| Squint into the sun (went-outside) | high `lid`, `tilt`, flinch per hit; `makeFaceRig` returns `eyes` for glare effects |

## Creating a new expression
Add a pose/face key at the time you need it with the field values; blending is automatic (`makeBlend`). For a new shape (e.g. O-mouth),
extend `update()` with a new channel and add it to `POSE_FIELDS` (spin.js) or the Actor face field list (anim.js).

## New skin face setup (procedure, VERIFIED on 7 skins)
1. Dump the 8×8 face (texture x 8..15, y 8..15) and hat (40..47, 8..15) pixel colours (ffmpeg crop + `od`, or Python PIL).
2. Note eye rows/cols and colours (sclera/iris/lid), rows covered by hair on the hat layer (→ `browZ: 28`), and whether the skin has a mouth.
3. If the skin has a mouth: erase it (`erase` rect with skin colour) — never draw rig mouth over a skin mouth (BUG-014). Ask before editing the PNG itself.
4. Stills: neutral, blink, wide, smile, open mouth, gaze left/right.

## Limitations
- Flat 2D quads: profile views show nothing on the side faces; extreme head turns lose the face.
- Eye shapes limited to rectangles of the layout; no eyelashes beyond a line, no tongue/teeth.
- Each skin needs a hand-made layout; no automatic detection.
