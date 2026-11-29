# Skills integration — fahniazz/claude-shorts-skills vs local projects

Repo: https://github.com/fahniazz/claude-shorts-skills · branch `main` · commit `a0f626afe3c0daea660783f679bba624c5e21aae`
(2026-11-26 15:04 +0700, "Add the Minecraft render engine (no textures)") · inspected 2026-11-27 · MIT (Fahni; cartoon-3d-short portions © Mr omi, MIT).
Not bundled: install it from GitHub in each new session (`workflow/INSTALL_TOOLS.md`). Details: `reference/GITHUB_REPOSITORY.md`.

## The four skills
| Skill | What it is (repo) | Tech | Local relation |
|---|---|---|---|
| `cartoon-3d-short` | 55–70 s cartoon story shorts, looks painted/PBR/diorama/Minecraft voxel; formulas B/C, AI director, QA agents | three.js in **Remotion** (`@remotion/three`) | installed locally; **not used** in any local project. Local `bible/modes/minecraft.md` lacks the repo's newer "Engine" paragraph |
| `captions` | separate green-screen word-synced caption clip (+ ProRes 4444 alpha) for After Effects, Shorts-safe | Python/ffmpeg + faster-whisper timings | installed, identical to repo; **not used** yet (user preference: captions never burned in fits this skill) |
| `minecraft-shorts` | script writer: "What happens if...?" and "how you built X" formulas, in-game test list, Replay Mod shot list | text only | installed, identical; **not used** (local videos are "what if" style but scripts were supplied by the user) |
| `minecraft-story` | 2:15 "In this world / In this town" stories; repo version: Jalur R (Remotion, default) or Jalur P1 (server 1.20.1 + Carpet + Scarpet + BBS + ReplayMod), agents, gates | Node scripts, agents | installed **older** version (no Jalur R, Step 1–5 + Wave Produksi). Invoked twice (11-25 lamp short, 11-26 nobody-leaves). The in-game stack was not installed, so Claude switched to the local three.js engine (option B). `scripts/check_skin.mjs` is still used to validate skins |

## A–E classification
- **A. Original repo implementation:** all four skills, `engines/minecraft` (Remotion 4.0.540, three 0.170.0, React 19.3.1, Node 24+, textures extracted by `tools/mc_extract.py`).
- **B. Locally modified:** none of the repo code was modified locally; the local skill copies differ only because they are older (`minecraft-story` SKILL.md/README/CHANGELOG, `cartoon-3d-short/bible/modes/minecraft.md`).
- **C. Custom features for the user's projects:** the entire local three.js r169 engine (World mesher, rigs, bendRig, face rig, Actor, Spinner, fx, motion blur,
  OBB break, stages), Playwright render tools, Kokoro + rubberband VO, mix.py/mux.sh. None of it comes from the repo.
- **D. Experimental:** `minecraft-story` invocation (11-25, 11-26) — abandoned for the in-game path.
- **E. Deprecated/unused:** repo Remotion engine, ElevenLabs voice script, recorded-SFX rule (local mixes synthesize SFX — conflicts with repo rule "Sound effects are recorded, not synthesised").

## Important differences repo ↔ local
| Topic | Repo | Local |
|---|---|---|
| Renderer | Remotion + three 0.170, composition `McShort`/`McDemo` | plain three r169 + Playwright frame grab |
| fps / res | minecraft-story Jalur R final 2K **60 fps**, 2:15 | 2K **30 fps**, 36–66 s |
| Audio | recorded CC0 SFX, ElevenLabs/whisper options | Kokoro local TTS, synthesized + vanilla SFX, note-block music |
| Mobs/acting | 70+ acting moves, validator/stager, keying gate | hand-written rigs + pose keys, stills/contact sheet QA |
| Textures | extracted from jar by `mc_extract.py`, never committed | extracted from jar by Python `zipfile`, stored in each project `web/tex/` |

## How to use them together (recommended, DOCUMENTED BUT UNTESTED)
- Script idea → `minecraft-shorts` (what-if formula) → produce with the local engine (T1 template).
- Finished video → `captions` skill for a green-screen caption clip timed to `audio/mix.wav`/VO.
- Do **not** switch a local project to the Remotion engine unless the user asks; never overwrite local engine files with repo code.
