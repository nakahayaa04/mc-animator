# Mob rigging

All mobs are rebuilt from the **vanilla Java model geometry** (cube positions, pivots, UVs) with `mcBox`/`pivot`, not loaded from files.
Fresh Animations `.jem` files were used only to cross-check geometry (e.g. `chicken.jem`); its `.jpm` formulas were ported by hand.

| Mob | Parts | Notes |
|---|---|---|
| Villager | upper, body (+robe overlay 8×20×6 inflate 0.5), head (8×10×8), hat group (+ optional rim 16×16×1 at uv 30,47), nose, arms (crossed: two 4×8×4 + 8×4×4), rLeg, lLeg | eye 1.75; texture = villager + type_plains + profession layered on a 64×64 canvas; face layout `villager` erases the unibrow + mouth |
| Wandering trader | same as villager | texture `wandering_trader.png` |
| Chicken | head (+beak, wattle), body (bodyR rotated x = π/2 like vanilla), rLeg, lLeg, rWing, lWing | TH = 32; `Chicken` controller in spin.js (orbit/flap when pulled) |
| Cod | body, head, nose, rFin/lFin (±π/4), tail, top fin | 32×32 drawn into a 64-wide canvas (TH 32) |
| Iron golem | upper (pivot y −7), body + waist, head + nose, rArm/lArm (4×30×6), rLeg/lLeg | 128×128 (`TW=TH=128`), eye 2.3, Actor `kind:'golem'` heavy gait |
| Parrot | body (x 0.4937), tail, lWing/rWing, head (+ beak parts, feather), lLeg/rLeg | 32×32; `restR` stores rest rotations; animated by the caller (growing) |

## Animation controllers
- Villager/golem/trader → `Actor` (anim.js) with moods/face keys.
- Chicken → `Chicken` (spin.js) or Actor kind; parrot/cod → per-frame code in `main.js` (`propsAt`).

## Not supported (checked)
Vindicator, pillager, zombie, creeper, cow, sheep, pig, wolf, cat, horse and others have **no rig** in the code (FreshAnimations has CEM files for many of them).

## Adding a new mob (procedure, DOCUMENTED BUT UNTESTED for a new mob type)
1. Get the vanilla model: cube list + pivots from the decompiled `<Mob>Model` (or FreshAnimations `optifine/cem/<mob>.jem`, which lists boxes and pivots in model px).
2. Write `make<Mob>(tex)` in `rig.js`: `root → model(y 1.5)`, one `pivot()` per bone at its absolute pivot, `mcBox()` for each cube with the right `u,v`, `TW/TH`.
   Keep the `(x,−y,−z)/16` conversion; copy vanilla `xRot` values as `rotation.x` (sign survives).
3. Return `{ kind, root, model, parts, rest, eye, legLen, mats }`.
4. Animate: reuse `Actor` (add a `kind` branch in `Actor.apply` like `golem`) or drive parts from `propsAt`. Port FA formulas from `<mob>_animations.jpm`.
5. Extract the texture from the jar into `web/tex/` (nearest filter, no mipmaps). Stills from front/side/top vs an in-game screenshot.
