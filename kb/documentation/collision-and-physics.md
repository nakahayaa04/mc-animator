# Collision & physics — what actually exists

**There is no physics engine and no runtime collision resolution.** No rigid bodies, no raycasts, no bounding-sphere tests, no character-to-character
separation. Everything that "collides" is authored or precomputed. Do not claim otherwise.

## What exists (verified in source)
| Mechanism | Where | How it works | Limits |
|---|---|---|---|
| Authored paths | all (`place(t)`, Actor `path`) | positions are keyed so they never enter blocks/props; villagers run through gaps between houses | must be checked by eye (stills / dbg.js) |
| Ground height | `ground()` in main.js, flat action plains | feet at `B.y`; hills only at r > 64 in spinning/birthday | uneven ground under the feet = sinking (BUG-006) |
| Foot planting | growing `heroApply` | after posing, the lowest heel/toe of both knees is moved onto `B.y` (`noPlant` while lying) | only the hero; Actors use gait hip-drop |
| Ballistic particles | fx.js `ballistic` | gravity −24, stop/bounce at `ground`, `keep` lets debris lie | analytic, ignores walls |
| Whole-body OBB break | growing `build()` | for t in scene 2 at 1/60 s: pose hero, for each visible body mesh take its local bounding box expanded by `0.45/scale`, transform every HOME block/stair/ridge/door centre into the mesh's local space, record the first time it is inside → `breakTimes`; at that time the block instance is scaled to 0 and debris + puff spawn; breaks feed `collectEvents` → `break` SFX | precomputed once; only HOME house targets; block centres, not full block volumes |
| Lens protection | fx `Cubes.update(t, near)`; plants cleared near low cameras | particles within r 4.5 of the camera skipped during tornado | cosmetic |
| Door | hinge group, authored angle | door never intersects the wall because the hinge is on the inner corner | no contact with actors |

## Problem list (from the spec) — status
| # | Problem | Status / solution |
|---|---|---|
| 1 | Characters passing through blocks | Prevented by authoring; for a giant body: OBB break pass (growing, VERIFIED render, BUG-037) |
| 2 | Objects intersecting objects | Exact-coordinate prop meshes, check stills (BUG-033) |
| 3 | Characters penetrating floors | Flat action ground + foot planting (BUG-006, BUG-011, BUG-012) |
| 4 | Wrong door opening direction | Inner-corner hinge, swing into the house (BUG-031). Vindicator case: no evidence (BUG-049) |
| 5 | Incorrect object pivots | Groups at vanilla pivots; held items on `rHand`/`hands()` (BUG-009, BUG-010) |
| 6 | Objects not following transformations | Parent to the moving group or recompute from `localToWorld` each frame after `updateMatrixWorld(true)` |
| 7 | Collision wrong during rotation | OBB pass uses each mesh's full world matrix (rotation + scale) — rotation-correct; AABB in world space would not be |
| 8 | Animation/collision desync | Break times are computed by calling the same `heroApply(t)` used for rendering → always in sync if `heroApply` is deterministic |
| 9 | Objects clipping into characters | Lower held items after elbow bend; check face stills (BUG-009) |
| 10 | Incorrect interaction positions | Actor ≤ 2 blocks from and facing the object; positions from `debugAt`/`hands()` (BUG-031, grass tuft under the right hand) |

## Recommended pattern for new interactions (DOCUMENTED BUT UNTESTED beyond growing)
Precompute contact times offline with the render pose function (as in the OBB pass), store them, and drive visuals/SFX from those times.
This keeps stills, subframe blur and events.json consistent.
