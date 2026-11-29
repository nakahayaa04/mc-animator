# Player rigging (`makePlayer(tex, slim)`)

## Hierarchy (pivots in vanilla model px; three positions via `conv`)
```
root
└─ model (y = 1.5)
   ├─ upper  @ HIP [0,12,0]          lean pivot at the hips
   │  ├─ body  (8×12×4 @ uv 16,16; overlay uv 16,32 inflate 0.25)
   │  ├─ head  (8×8×8 @ uv 0,0; hat overlay uv 32,0 inflate 0.5)  ← face rig root at z = 4 px
   │  ├─ rArm  @ [-5,2,0]   bendy limb: base uv 40,16 / overlay 40,32, width 4 (classic) or 3 (slim)
   │  │   └─ lower (= parts.rElb, empty group at the elbow, carries bend angle) ─ rHand @ [-1,6,-1], thumb mesh (hidden)
   │  └─ lArm  @ [5,2,0]    base uv 32,48 / overlay 48,48
   ├─ rLeg  @ [-1.9,12,0]   base uv 0,16 / overlay 0,32  → lower = parts.rKnee
   └─ lLeg  @ [1.9,12,0]    base uv 16,48 / overlay 0,48 → lower = parts.lKnee
```
Returned: `{ kind:'player', root, model, parts:{upper, body, head, rArm, lArm, rLeg, lLeg, rElb, lElb, rElbJ, lElbJ, rKnee, lKnee, rKneeJ, lKneeJ}, rest, eye:1.62, legLen:0.75, thumb, rHand, mats }`.

## Smooth-skin bendy limbs (engine 3, verified fix for BUG-001)
- One continuous `BoxGeometry(w, h, d, 1, h, 1)` per layer (base + overlay inflated 0.25 px), subdivided 1 px along the limb.
- Every frame `bendRig(rig)` deforms vertices on the CPU: `s = clamp((BEND_ZONE − dy)/(2·BEND_ZONE))`, angle `q = ang·smoothstep(s)`,
  rotate about the joint pivot (x-axis). `BEND_ZONE = 2/16` above and below the joint → 4 px blend zone.
- UVs per face are remapped from the standard skin rects (`rects()`), so **skin files are never modified**.
- Cache `sk.last`: unchanged angle → no recompute. Normals + bounding sphere recomputed after deform.
- `joint` groups exist only for API compatibility (not rendered). Engine 2 used 6+6 px halves + a joint piece → visible gaps/stairs (deprecated).
- Max elbow 1.7 rad (forearm penetrates the upper arm beyond that). Verify with close-up stills, side and front, at max bend.

## Skin mapping / compatibility
- Standard 64×64 modern layout (separate left arm/leg at y 48). Legacy 64×32 skins are **not** supported by `makePlayer` (no mirroring path).
- Classic vs slim decided by `check_skin.mjs` from the `minecraft-story` skill (`node ~/.claude/skills/minecraft-story/scripts/check_skin.mjs <folder>`).
- All 9 root skins are 64×64 (checked from PNG headers). Slim flags used: utama, wons, riah, lana, paw = slim; elbat, hsif, skin-hanss (koob) = classic.

## Locomotion & interactions
- Walking/running: `Spinner` gait (foot-locked to walked distance); `walk` channel; per-leg `rLegX lLegX rKneeX` for single steps.
- Sitting: `sit` lowers the model 0.625, hip pivot → 0.125. Lying: `tilt x = −π/2`, `baseY = −0.625`. Stand-up = lerp `pL.y` and `sit` together.
- Jumping/hops: authored in `place()` (parabola on `B[1]`), Actors use `spec.hop(t)`.
- Holding: items on `rHand` or placed from `hands()`; elbow bend lifts the hand 1–2 px → lower the item, check the face is not covered.
- Swinging on a pole/tree: pivot at the hand, `armFwd = π/2 + lean`.
- Foot planting (what-if-growing `heroApply`): after posing, find the lowest heel/toe of both knees (`localToWorld(0,−6/16,±2/16)`) and shift the rig so it sits on `B.y`; `noPlant` while lying in bed.

## Adding a new player character safely
1. Copy the PNG to `web/tex/skins/<name>.png` (ask approval for any edit).
2. Dump the face pixels (rows 8..15, cols 8..15 and hat 40..47) and add a `LAYOUTS.<name>` entry (`face-rigging.md`).
3. Add a `HEROES` entry `{ id, skin:'<name>', slim, face:'<name>', place, pose: carry(KEYS), seed, vis }`; give a unique `seed`.
4. Stills of the face (blink, smile, open mouth) + elbows at max bend before rendering.
