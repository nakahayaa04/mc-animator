# Changelog (ecosystem + knowledge base). Append only; mark old items DEPRECATED, never delete.

## 2026-11-27 — Knowledge base v1 created
- KB built from a full audit of the MINECRAFT-ANIMATOR folder, 11 Claude Code transcripts, the kit docs and the GitHub repo at `a0f626a`.
- Included: Level-1/Level-2 docs, bug DB (BUG-001…052), 9 skins, engine 3 source + what-if-growing delta + nobody-leaves door/Actor files,
  5 verbatim project prompts, 5 final contact sheets, repo doc snapshot. Excluded: Mojang textures/sounds, renders, node_modules, caches.

## 2026-11-27 — Knowledge base v1.1
- DEPRECATED: `reference/REPOSITORY_SNAPSHOT/` removed. The user does not want repo copies in the ZIP.
- Added `workflow/INSTALL_TOOLS.md`: every new session installs claude-shorts-skills, ponytail, graphify, caveman and remotion from GitHub
  (commands from each repo's README/INSTALL, commits checked 2026-11-27).

## Ecosystem history
| Date | Change | Label |
|---|---|---|
| 2026-11-26 | engine 1 (nobody-leaves): World mesher, rigs, Actor, face rig, doors | VERIFIED |
| 2026-11-26 | engine 1.5 (what-if-spinning): Spinner, makeRotation, fx.js, motion blur, RES, vo_fx | VERIFIED |
| 2026-11-26 | prompt.md template v1/v2 | DEPRECATED by METODOLOGI.md (kept in `reference/original-docs/`) |
| 2026-11-27 | engine 2 (birthday-backwards): HEROES, split bendy limbs, LAYOUTS per skin, popIn, note-block music | VERIFIED; split limbs DEPRECATED by engine 3 |
| 2026-11-27 | engine 3 (went-outside): smooth-skin bendRig, golem, sky phases, fill, flashbang, TRIM | VERIFIED |
| 2026-11-27 | MC-ANIMATOR-KIT + zip (identical) | VERIFIED |
| 2026-11-27 | engine 3+ (what-if-growing): stages/log scale, foot plant, OBB house break, door, parrot, HUD, vo_time.py | VERIFIED (one project); stages/HUD EXPERIMENTAL |
| 2026-11-27 | Vindicator door, vanilla bed, Ominous Bottle jiggle, flowing water | UNRESOLVED / NO EVIDENCE |
| 2026-11-29 | lie-clones (engine 3 + Linux cloud): suburb set, collapse rubble (instanced, heap spread), instanced crowds (312 + 40), hologram clone material, HDR post (bloom + ACES + grade), Minecraft-font speech bubbles / advancement toasts / counter (screen-space HUD), GL_ARGS in render.js, Parakeet word timings + green-screen captions | VERIFIED (one project, CPU SwiftShader render) |

## KB validation notes (how v1 was checked)
Every relative markdown link (bracket-paren form) in every `.md` file was resolved against the file's folder and checked for existence; the ZIP was
re-opened and its listing compared with the build folder with `workflow/validate_kb.py`; remaining reports were globs or external Minecraft paths (false positives).
