# Bug database

Evidence sources: `MC-ANIMATOR-KIT/BUG-LOG.md` (copy in `../reference/original-docs/BUG-LOG.md`), `METODOLOGI.md`, user messages in the Claude Code
transcripts (see `../prompting/PROMPT_HISTORY.md`), and the current source code.

**Verification labels**
- `VERIFIED` = fix present in the current source AND a final render was delivered after it AND the user did not report it again (or approved).
- `FIXED-UNCONFIRMED` = fix in source and rendered, but no user reaction recorded.
- `UNRESOLVED` = known, not solved. `NO EVIDENCE` = reported in the master task, but nothing in files/transcripts; implementation status checked.
None of the fixes were re-rendered by this audit; "VERIFIED" relies on the shipped videos + transcripts.

Columns: ID · name · project · system · symptom → root cause → solution (why it works) · files · status · prevention.
"Original implementation" is the root-cause column (what the code did before).

## Rig / character motion
| ID | Name | Project | System | Symptom | Root cause (original) | Solution / why | Files | Status | Prevention |
|---|---|---|---|---|---|---|---|---|---|
| BUG-001 | Elbow/knee "colliding" | went-outside | player rig | gaps outside, stair steps inside the joint; user complained twice ("joint2 yang colliding") | engine-2 limb split 6+6 px + joint piece; two half fixes (bigger joint, inset joint) failed | one box per layer, 1 px subdivisions, CPU vertex deform `bendRig`, 4 px smoothstep zone — continuous surface, no seam | rig.js, spin.js | VERIFIED | close-up stills at max bend, side + front |
| BUG-002 | Forearm through upper arm | birthday/went-outside | rig | forearm penetrates | elbow bend too large | clamp elbows ≤ 1.7 rad in spin.js | spin.js | VERIFIED | check all pose keys |
| BUG-003 | Character sitting in every shot | birthday | pose keys | always seated | `sit:1` carried by `carry()` | send `sit` via `place().pose`, not in carried keys | story.js | VERIFIED | pivot-coupled channels only in place() |
| BUG-004 | Arms drop mid-action | birthday | pose keys | arm falls back | `makeBlend` returns 0 for missing fields | wrap keys with `carry(keys)` | story.js, anim.js | VERIFIED | always `carry()` hero keys |
| BUG-005 | Feet float when crouching | went-outside | rig | feet above ground | knee bend without lowering hips | lower `baseY` or use `legFwd`; later automatic foot plant (BUG-011) | story.js | VERIFIED | still at lowest pose |
| BUG-006 | Feet sink | what-if-spinning | world | feet inside grass | hill under the action plains | action plains flat, hills only r > 64; plants `y0` on hills | story.js, world.js | VERIFIED | flat ground where actors stand |
| BUG-007 | Foot sliding | nobody-leaves | Actor gait | feet skate | leg phase not tied to speed | foot-lock `v/(legLen·c)` + hip drop | anim.js | VERIFIED | — |
| BUG-008 | Head inside trunk while swinging | what-if-spinning | pose | head in tree, body vanishes | arm perpendicular to body | pivot at hand, `armFwd = π/2 + lean` | story.js | VERIFIED | — |
| BUG-009 | Held item covers face | birthday | props | item in front of face | elbow bend lifts hand 1–2 px | lower item offset, face still | main.js | VERIFIED | face still with props |
| BUG-010 | Pivot jump on stand-up | what-if-spinning | place() | pop when sitting up | `pL.y` and `sit` blended separately | lerp both together | story.js | VERIFIED | — |
| BUG-011 | Steps "unreal", feet not planted | what-if-growing | hero pose | "kurang smooth, kaya unreal pas napakin kaki" | feet followed the pose only; crouch/steps floated or sank | `heroApply`: plant the lowest heel/toe onto `B.y` every frame (`noPlant` in bed) | main.js | VERIFIED (user moved on to other notes) | keep foot plant on for all heroes |
| BUG-012 | Feet sunk into mountain floor | what-if-growing | stage M | feet below terrain | terrain height not used as floor | `MTN_FLOOR_Y = (mountainH(0,0)+1)·MTN_S` as B.y | story.js | VERIFIED | compute floor from the terrain function |

## Face
| ID | Name | Project | Symptom | Root cause | Solution | Files | Status |
|---|---|---|---|---|---|---|---|
| BUG-013 | Cross-eyed ("juling") | nobody-leaves | one iris moves, the other stays | per-eye default + separate clamp | conjugate gaze: both from centre, identical shift | face.js | VERIFIED |
| BUG-014 | Double mouth | what-if-spinning | skin mouth + rig mouth | both drawn | erase skin mouth (user removed it from skin-hanss), rig draws 2 px line that grows | face.js, skin | VERIFIED |
| BUG-015 | Laugh reads angry | birthday | angry face when laughing | brow/tilt too high | tilt 0, brow 0.55, lid 0.5, smile 1 | story.js | VERIFIED |
| BUG-016 | Brows hidden | birthday | brows behind hair | hat layer covers brow row | `browZ: 28` | face.js | VERIFIED |
| BUG-017 | Monster eyes orange | nobody-leaves | red eyes look orange | emissive > 1 + ACES | emissive ≤ 1, glow ≤ 0.03 | main.js | VERIFIED |

## Camera / framing
| ID | Name | Project | Symptom | Root cause | Solution | Status |
|---|---|---|---|---|---|---|
| BUG-018 | Empty shot | spinning | character not in frame | subject outside 9:16 hfov | compute angle to axis before render | VERIFIED |
| BUG-019 | Camera inside trader/farmer | went-outside | lens inside NPC | camera vs actor path unchecked | check distance to every actor in shot | VERIFIED |
| BUG-020 | Camera in house/canopy/roof | spinning | dark blocks, interiors | close village orbit | high static-pan; bbox checks; trees away from lens | VERIFIED |
| BUG-021 | Character hidden by chair | went-outside | occlusion | chair between camera and hero | camera from desk front; free-standing desk; red chair | VERIFIED |
| BUG-022 | Router/cable invisible | went-outside | "karakterku jauh bgt dari router" | small prop + wide lens | seat closer (SEAT1), bigger/brighter prop and cable, fov 30–42, fill | VERIFIED |
| BUG-023 | Low camera blocked by grass | spinning | grass over lens | plants at lens | auto-clear plants r 2.4 from SHOTS samples | VERIFIED |
| BUG-024 | Black shirt = black block | went-outside | silhouette unreadable | dark interior from behind | per-shot `fill`, side camera, contrast props | VERIFIED |
| BUG-025 | Head covers target in OTS | nobody-leaves | target hidden | arbitrary −x offset | offset perpendicular to character→target | VERIFIED |
| BUG-026 | Debris covers lens | spinning | cubes fill frame | particles near camera | `Cubes.update(t, near)` skip r 4.5 | VERIFIED |
| BUG-027 | Camera clipping houses/terrain | growing | lens inside geometry | camera positions unchecked against scaled scene | re-authored positions per stage | VERIFIED |
| BUG-028 | Earth camera inside atmosphere | growing | haze/odd colour | camera radius < atmosphere shell | camera outside the atmosphere radius | VERIFIED |
| BUG-029 | Shaky mountain shot, terrain "ngebug" | growing | "goyang banget", terrain glitch at "ankle height" | moving camera + fast scale change | locked-off log pull-back, highlight only the growth | VERIFIED |
| BUG-030 | Cloud deck through camera | growing | clouds slice the frame | camera crossing cloud height | keep camera off the cloud layer | VERIFIED |

## Props / world / interaction
| ID | Name | Project | Symptom | Root cause | Solution | Status |
|---|---|---|---|---|---|---|
| BUG-031 | Door glitch + character far from door | nobody-leaves | "at 14/15 s the door glitched, karakterku way too far from the door" | hinge on the outer side → panel enters the next wall; actor > 2 blocks | hinge on the inner corner (`4+3/16` / `-3-3/16`), open into the house ±90°, easeOutCubic 0.5 s; actor ≤ 2 blocks and facing | VERIFIED |
| BUG-032 | Props too big | spinning | oversized items | default scale | small scale, compare with hand | VERIFIED |
| BUG-033 | Props misaligned | birthday | "bukunya di belakang", fish photo not centred on the table | world blocks locked to grid | precise props as meshes at exact coordinates; align scenes | VERIFIED |
| BUG-034 | `props.touch` undefined | went-outside | build error | prop used before creation | guard `if (props.touch)` | VERIFIED |
| BUG-035 | Foreground grass hides poke | went-outside | action covered | tuft near lens | remove tufts in front of lens | VERIFIED |
| BUG-036 | Shader "Invalid or unexpected token" | several | page fails to load | literal `\n` in shader string | template strings / proper escaping | VERIFIED |
| BUG-037 | Giant walks through house | growing | "ada kaya nembus" | no collision | whole-body OBB pass records break times → blocks vanish + debris + break SFX | VERIFIED |
| BUG-038 | Wakes up outside the house | growing | story order wrong | blocking | wake inside → walk out → then grow | VERIFIED |
| BUG-039 | Gift handed over instead of appearing | birthday | gift given by a person | blocking | `popIn` + poof + `appear` SFX at `APPEARS` times | VERIFIED |

## Audio
| ID | Name | Project | Symptom | Root cause | Solution | Status |
|---|---|---|---|---|---|---|
| BUG-040 | VO buried | spinning, went-outside, growing | VO loses to background (+2.4/+3.9/+4.2 dB) | loud cues under VO | `TRIM` per cue + deeper ducking; target ≥ +9 dB (growing: SFX trimmed) | VERIFIED |
| BUG-041 | mix.py crash: filter coefficient array | went-outside | exception | per-sample `lfilter` coefficients | crossfade two static lowpasses (`riser()`) | VERIFIED |
| BUG-042 | Envelope length mismatch | went-outside | exception | different sample lengths | build both from the same `k(d)` | VERIFIED |
| BUG-043 | Party song = noise | birthday | "bukan jingle happy birthday" | crowd noise bed | remove bed; note-block Happy Birthday + rare cheers | VERIFIED |
| BUG-044 | VO feels empty | spinning, birthday, growing | silence gaps | script ≈ 40 % of duration | add punchlines to 85–90 % fill (~6 words/s after fx) | VERIFIED |
| BUG-045 | `VO_T` assert fails | several | mix.py assert | VO changed in story.js | sync `VO_T`, re-run `render.js events` (growing: `vo_time.py` writes both) | VERIFIED |
| BUG-046 | espeak-ng fails | spinning | TTS error | long data path | handled in vo.py (copy to temp) | VERIFIED |

## Tooling
| ID | Name | Symptom | Root cause | Solution | Status |
|---|---|---|---|---|---|
| BUG-047 | Heredoc failures | bash quoting breaks | Git Bash escaping | write Python scripts to a scratch file and run them | VERIFIED |
| BUG-048 | `require('playwright')` fails | module not found | `NODE_PATH` unset | `export NODE_PATH="$(cygpath -w ~/claude-animation-skills/kit/node_modules)"` | VERIFIED |

## Historical examples from the master task (checked 2026-11-27)
| ID | Name | Evidence found | Implementation status | Status |
|---|---|---|---|---|
| BUG-049 | Vindicator opens door toward itself | none in files or transcripts (only FA `vindicator.jem` listing) | no Vindicator rig; door system = inner hinge, swings into the house, opener on the outside | NO EVIDENCE / UNRESOLVED if it recurs |
| BUG-050 | Bed looked like a sea lantern | none (sea_lantern texture exists but is not used for a bed) | growing has a box bed (oak frame, red wool, white wool) — approximation | NO EVIDENCE; bed accuracy PARTIAL |
| BUG-051 | Ominous Bottle needs vertical jiggle | none | not implemented | NO EVIDENCE / NOT IMPLEMENTED |
| BUG-052 | Flowing water in a channel looks wrong | none | only static `water_still` in a fish tank | NO EVIDENCE / NOT IMPLEMENTED |
Suggested approaches for 049–052: `KNOWN_ISSUES.md`. These may come from conversations outside this PC (other Claude account / claude.ai chats), which were not accessible.
