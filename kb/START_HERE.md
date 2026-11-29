# START HERE — Minecraft Animator Knowledge Base

Level-1 quick context. Read this file and `AI_SYSTEM_INSTRUCTIONS.md` first, then open only the deep docs your task needs.
Snapshot date: 2026-11-27. Language of the user: Indonesian (reply in Indonesian); narration language of the videos: English.

## 0. First step in every new session
Install the user's 5 GitHub tools (claude-shorts-skills, ponytail, graphify, caveman, remotion) with `workflow/INSTALL_TOOLS.md`.
They are not bundled in this ZIP. Skip any that are already installed.

## 1. What it is
A code-only pipeline that makes vertical (9:16) Minecraft-style animated shorts **without running Minecraft**:
a hand-written **three.js r169 voxel engine** in plain ES modules, rendered **headless by Playwright (Chromium)** frame by frame,
piped into ffmpeg, plus a Python audio pipeline (Kokoro TTS voice-over, synthesized + vanilla SFX, note-block music, loudnorm).

## 2. Core technology (verified from source)
| Part | Version / tool |
|---|---|
| 3D engine | three.js **r169** (vendored `web/vendor/three.module.js`, identical md5 in all 5 projects) |
| Headless render | Playwright **1.49.1** Chromium, ANGLE D3D11 (GPU: AMD RX 570) |
| Encode | ffmpeg (9.0.2 on the user's PC) libx264 CRF 16 preset slow yuv420p 30 fps |
| Voice | Kokoro ONNX (`kokoro-onnx` 0.6.1, model `kokoro-v1.0.onnx`), voice `am_adam` default, rubberband tempo 1.25 / pitch +3 st |
| Audio mix | Python 3.12 + numpy 2.5.5 + scipy 1.18.1 + soundfile |
| Build system | **none** (no package.json, no bundler; `index.html` loads `main.js` as a module) |

## 3. Remotion
**Not used by any local project.** Remotion (+ three 0.170.0) is used only by the GitHub reference repo
`fahniazz/claude-shorts-skills` (`engines/minecraft`, `cartoon-3d-short`). See `SKILLS_INTEGRATION.md`.

## 4. claude-shorts-skills (GitHub) relation
Reference only. Local projects borrowed ideas (skin check script, Fresh-Animations formulas) but **none of their code**.
Repo commit inspected: `a0f626a` (2026-11-26). The locally installed `minecraft-story` skill is an **older** version (no "Jalur R").

## 5. Local projects (in creation order)
| # | Folder | Engine | Output |
|---|---|---|---|
| 1 | `nobody-leaves` | engine 1 (1080×1920 fixed) | NOBODY LEAVES THIS TOWN, 36.2 s |
| 2 | `what-if-spinning` | engine 1.5 (+spin, fx, RES) | WHAT IF YOU COULDN'T STOP SPINNING, 48 s (1080p) |
| 3 | `birthday-backwards` | engine 2 (7 player skins, split bendy limbs) | EVERYONE GETS A GIFT ON THEIR 21ST BIRTHDAY, 44.4 s 2K |
| 4 | `went-outside` | engine 3 (smooth-skin bendy limbs, golem) = **`MC-ANIMATOR-KIT/engine`** | WHAT IF YOUR HOMIE ACTUALLY WENT OUTSIDE, 60 s 2K |
| 5 | `what-if-growing` | engine 3 + foot-plant, OBB house break, parrot, HUD, log scale | WHAT IF YOUR BODY KEPT GROWING EVERY SECOND, 65.84 s 2K |
Others: `MC-ANIMATOR-KIT` (toolkit + docs, zip identical), `FreshAnimations_v1.11.2_26.1+` (external OptiFine CEM resource pack, formula reference only),
`bendy-limbs-example` (one 5 s reference mp4), `pre` (voice samples + skin previews). Details: `PROJECT_OVERVIEW.md`.

## 6. Recommended implementation
Start every new video by copying **engine 3** (`MC-ANIMATOR-KIT/engine/`, mirrored in `reference/source/engine3/`).
Take the extra systems you need from `what-if-growing` (`reference/source/what-if-growing-delta/`): foot planting,
whole-body OBB destruction, hinged door, VO auto-timing (`vo_time.py`). Per story you edit `web/story.js`, `tools/vo.py`, `tools/mix.py`, `tools/mux.sh`.

## 7. User preferences (short)
Plan → user approval → voice sample → production → stills/contact sheet → final 2K. 9:16 1440×2560 30 fps. `am_adam`, stretch 80 %, pitch +3.
VO fills ~85–90 % of the video. Few "bro". Vanilla Minecraft look. **Never create/replace skins without approval.** Never modify reference/project folders.
Full list: `prompting/USER_PREFERENCES.md`.

## 8. Critical bugs to avoid (top 8)
1. Camera inside houses / canopy / terrain / atmosphere — check bbox before rendering.
2. Feet sinking/floating — flat action ground, foot-plant pass (`heroApply`).
3. Elbow/knee "colliding" — use smooth-skin `bendRig`, elbow ≤ 1.7 rad.
4. Cross-eyed iris — conjugate gaze. Double mouth — erase skin mouth.
5. Door through wall — hinge on the inner corner, swing into the house.
6. Character walking through a house — there is **no physics**; use the OBB break pass or reroute.
7. VO buried by SFX — `TRIM` map + ducking, voice-over-bed ≥ +9 dB.
8. Subject outside the narrow 9:16 hfov (±11.5° at fov 40).
All bugs: `bugs/BUG_DATABASE.md`.

## 9. Where to read next (read only what the task needs)
| Task | Read |
|---|---|
| Setup of a new account/session | `workflow/INSTALL_TOOLS.md` |
| New video | `workflow/PROJECT_CREATION.md`, `prompting/PROMPT_TEMPLATES.md`, `bugs/BUG_PREVENTION_CHECKLIST.md` |
| Door / object interaction | `documentation/animation-engine.md`, `documentation/collision-and-physics.md`, bug `BUG-031`, `reference/source/what-if-growing-delta/web/main.js` |
| New mob | `documentation/mob-rigging.md`, `documentation/animation-engine.md`, `examples/animation-examples.md` |
| Face | `documentation/face-rigging.md`, `documentation/player-rigging.md`, `reference/source/engine3/web/face.js` |
| Camera | `documentation/camera-system.md`, `examples/working-examples.md` |
| Optimization / engine | `ENGINE_ARCHITECTURE.md`, `documentation/rendering-engine.md`, `reference/DEPENDENCIES.md` |
| Render / export | `workflow/RENDERING_GUIDE.md`, `documentation/video-export.md` |
| Something broke | `workflow/DEBUGGING_GUIDE.md`, `workflow/TROUBLESHOOTING.md`, `bugs/KNOWN_ISSUES.md` |
| Update this KB | `workflow/UPDATE_KNOWLEDGE_BASE.md`, `CHANGELOG.md` |

## 10. How to continue development
Copy engine → write `story.js` (stages, CAST/HEROES, `place(t)`, pose keys, SHOTS, SFX, VO) → stills + contact sheet →
VO (`vo.py`, `vo_fx.py`) → `render.js events` → `mix.py` → `render.js video` → `mux.sh`. Commands: `workflow/COMPLETE_WALKTHROUGH.md`.
Textures and vanilla sounds are **not** in this ZIP (Mojang assets): extract them from the user's own Minecraft jar (see `documentation/materials-and-textures.md`).
