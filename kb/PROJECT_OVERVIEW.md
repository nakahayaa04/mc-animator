# Project overview

Audited root: the user's `MINECRAFT-ANIMATOR` folder (on the original PC: `Desktop\CLAUDE - IBRA\MINECRAFT-ANIMATOR`).
Audit 2026-11-27: 9 top-level folders, 137 directories, 2 789 files inspected recursively (by listing; all source/docs read or diffed).

## Classification
| Folder / file | Category | Evidence |
|---|---|---|
| `nobody-leaves/` | 1. Main animation project (engine 1) | own `web/` + `tools/`, final `NOBODY LEAVES THIS TOWN.mp4` 1080×1920 36.2 s |
| `what-if-spinning/` | 1. Main animation project (engine 1.5) | adds `spin.js`, `fx.js`, `dbg.js`, `vo_fx.py`, `samples.py`; final 1080×1920 48 s |
| `birthday-backwards/` | 1. Main animation project (engine 2) | 7 player skins in `web/tex/skins/`, split bendy limbs; final 1440×2560 44.4 s |
| `went-outside/` | 1. Main animation project (engine 3) | smooth-skin bendy limbs, iron golem; final 1440×2560 60 s |
| `what-if-growing/` | 1. Main animation project (engine 3 + extensions) | stages with log scale, OBB house break, parrot, HUD, `vo_time.py`; final 1440×2560 65.84 s |
| `MC-ANIMATOR-KIT/` | 2. Engine / toolkit | `engine/` = byte-identical copy of `went-outside` engine files + docs `START-HERE.md`, `METODOLOGI.md`, `BUG-LOG.md` |
| `MC-ANIMATOR-KIT.zip` | 2. Toolkit archive | extracted and `diff -rq` against the folder: **identical** (384 entries) |
| `prompt.md` | Methodology / prompt template | older (engine-2 era) version of `METODOLOGI.md` (copies: `reference/original-docs/`); diff = §1c engine 3 missing, "copy birthday-backwards" instead of the kit |
| `FreshAnimations_v1.11.2_26.1+/` | 4. External reference resource | OptiFine CEM pack by FreshLX (289 `.jem/.jpm` files, `pack.mcmeta` min_format 84). Not loaded by code; formulas ported by hand into `anim.js` |
| `bendy-limbs-example/` | 3. Example (reference video only) | single `bend.mp4` 480×864 5 s, given by the user as the look target for bendy limbs |
| `pre/` | 6. Experimental / pre-production | `voice-samples/gen.py` + 4 Kokoro samples (am_michael, am_onyx, bm_george, bm_lewis), `skin_x8.png`, `villager_x8.png` (×8 previews) |
| root `*.png` (9) | 5. Asset library — player skins | all 64×64; see `documentation/skin-management.md` |

**Independent projects: 5** (each has its own complete `web/` + `tools/` copy; none imports from another folder).
There is no shared library folder: every project is a forked copy of the previous one with edits.

## Per-project summary
| Project | Story / style | Characters | Key systems introduced |
|---|---|---|---|
| nobody-leaves | night horror, walk through a village, doors, lights off, creepy villager smile | player (`skin-utama`) + villagers | Actor (Hermite path, foot-lock gait, spring head-look, moods), face rig, conjugate iris, doors with inner hinge, monster eyes (emissive) |
| what-if-spinning | day "what if" comedy, character spins faster, tornado, destruction, world spin | player (`skin-hanss`, the user's own skin, mouth erased) + villagers + chicken | `makeRotation` RPS curves, `Spinner`, analytic fx (`fx.js`), motion blur K by rps, speed rings, `worldPivot`, `RES`, VO stretch/pitch, voice-over-bed report |
| birthday-backwards | gifts appear, day → night party | 7 heroes (utama, wons, elbat, riah, koob→`skin-hanss`, hsif, lana) | HEROES list, split bendy limbs, per-skin face LAYOUTS, `carry()`, popIn + poof, cod, note-block Happy Birthday, hard cut |
| went-outside | homie leaves his room, touches grass, police golems | NAR (`skin-utama`), MOM (`paw`) + villagers, trader, golems | smooth-skin `bendRig`, per-leg pose fields, `makeGolem`, 3-phase sky (GOLD, DUSK), per-shot fill light, flashbang, door spill light, interior props, real `short_grass` tuft, achievement toast, `TRIM` map |
| what-if-growing | character grows every second: village → mountains → Earth → solar system → galaxy → cosmic web | NAR (`skin-utama`) + villagers + parrot | stages with own units, `GROW` log10 curve, foot-plant in `heroApply`, whole-body OBB break of the house + debris, hinged HOME door, bed prop, height HUD, glitch + flash overlay, `vo_time.py` auto VO layout, blur K=2 default |

## What is NOT in the ecosystem (checked)
- No `package.json`, lockfile, bundler, TypeScript, React or Remotion in any local project.
- No physics engine (no cannon/ammo/rapier); no raycasting-based collision.
- No Vindicator, Ominous Bottle or flowing-water implementation (see `bugs/KNOWN_ISSUES.md`).
- No git repository in the project folder.

## lie-clones (2026-11-29, Linux cloud session) — "IN THIS TOWN, EVERY LIE CREATES A CLONE", 60 s 2K
From the user's 60 s storyboard (10 shots). Engine 3 copied to `~/mc-animator-work/lie-clones`; new in this project: suburban street set + two off-site
interiors, Leo's garage/house collapse (instanced rubble with heap spreading and a dig pass), instanced crowds (40 homework kids, 312-clone army),
hologram clone material (MeshBasic + onBeforeCompile: fresnel rim, scanlines, flicker), HDR post pass (bloom, ACES, vibrance/contrast/teal-orange grade),
screen-space Minecraft-font HUD (typewriter speech bubbles riding heads, advancement toasts with skin faces, clone counter), `speak()` talking gestures.
Cast: narrator `skin-hanss` (layout `player`), Leo = user skin (layout `leo`, painted mouth erased on canvas only), red / dark / grey user skins (anime faces, layouts `red`/`dark`/`grey`), villagers for Leo's mom, firefighter, workers.
