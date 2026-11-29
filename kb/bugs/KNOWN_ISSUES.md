# Known issues, limitations and unresolved items

## Engine limitations (by design, verified in source)
- No physics, no runtime collision, no camera collision (`../documentation/collision-and-physics.md`).
- Actors (villagers, golems, trader) are not bendy; only `makePlayer` limbs bend.
- Face rig is flat quads on the front face only; profile views show no face.
- `makePlayer` supports 64×64 skins only (no legacy 64×32).
- No item/mob library beyond player, villager, trader, chicken, cod, iron golem, parrot.
- Water is a static `water_still` frame; no flow animation.
- Engine 1 (`nobody-leaves`) is hard-locked to 1080×1920 (no `RES`).
- `what-if-spinning/web/story.js` now says `RES 1440×2560`, but its shipped video is 1080×1920 (RES was added after that render).
- Textures/sounds depend on the user's Minecraft 26.1 jar; FreshAnimations v1.11.2 is only for 26.1+ and is not loaded at runtime.
- Each project is a full fork: fixes do not propagate between projects automatically.
- Render speed tied to the GPU (RX 570 ANGLE D3D11); software GL (`--enable-unsafe-swiftshader` fallback) is far slower (not measured).

## Unresolved / not implemented (from the master task, no evidence found)
| ID | Issue | Suggested approach (DOCUMENTED BUT UNTESTED) |
|---|---|---|
| BUG-049 | Vindicator opening a door toward itself | Build `makeVindicator` from the illager model (same as villager body/head/nose, arms crossed or separate when attacking). Door: hinge on the inner corner; the panel must rotate **away from the opener** — sign of `rotation.y` = side the opener stands on × hinge side; key the opener ≤ 2 blocks in front, facing the door, arm swing at open time; verify with a top-down dbg still at t_open ± 0.2 s. |
| BUG-050 | Bed resembling a sea lantern | Vanilla bed is an entity model: 16×16 px mattress 9 px tall total (6 px slab on 3 px legs), texture `entity/bed/<color>.png` (64×64). Either build it with `mcBox` + that texture or keep the box bed but match heights (top at 9/16) and use wool only on top; never use full-cube light blocks. |
| BUG-051 | Ominous Bottle vertical jiggle | `itemMesh(ominous_bottle sprite)`; y = `y0 + A·abs(sin(π·f·(t−t0)))·exp(−k(t−t0))` (bouncy settle) or continuous bob `A·sin(2πft)`; small z wobble; all as a function of t. |
| BUG-052 | Flowing water in a channel | Use the animated strips `water_still.png` / `water_flow.png` (frames stacked vertically; `.mcmeta` frametime): set `texture.offset.y = frame/N` from t; tint water `#3F76E4`; top surface at 14/16 (level 0) dropping 2 px per block of flow; flow texture UV scrolled along the channel direction; transparent + depthWrite false; add side faces only where not adjacent to water. |

## Open risks
- `koob.png` has no face layout and its slim/classic type is unchecked.
- Bendy limbs: elbows > 1.7 rad still self-intersect (clamped).
- Motion blur cost grows linearly with K; K=16 shots are slow.
- Historical prompts from outside this PC (e.g. claude.ai chats, other accounts) were not accessible.
