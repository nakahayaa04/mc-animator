# AI SYSTEM INSTRUCTIONS (Level 1 — rules for any AI working on this ecosystem)

## Identity of the system
- The engine is a **custom three.js r169 voxel engine** (ES modules, no bundler), rendered headless with Playwright. It is NOT Minecraft in-game,
  NOT Remotion, NOT the `fahniazz/claude-shorts-skills` Remotion engine. Do not replace or redesign it unless the user asks.
- Newest engine = engine 3 (`MC-ANIMATOR-KIT/engine/` = `went-outside`), newest extensions = `what-if-growing`.
  Copies for offline use: `reference/source/engine3/`, `reference/source/what-if-growing-delta/`.

## Session setup (user-approved 2026-11-27)
At the start of a new session, check and install these 5 repos from GitHub with `workflow/INSTALL_TOOLS.md`:
claude-shorts-skills, ponytail, graphify, caveman, remotion. They are not in the ZIP. Install nothing else without asking.
Slash commands (e.g. `/plugin install ...`) must be typed by the user; Claude can run the CLI/shell forms.

## Hard rules (from the user, repeated across sessions)
1. Inspect assets and limits first, report a short plan + decisions with defaults, and **do not produce before the user approves**.
2. Never create, edit or replace a player skin without explicit approval. Main skin: `skin-utama.png`.
3. Never modify, delete, rename or overwrite reference/old project folders or the kit. New project = new folder (copy of the engine).
4. Brainstorm requests = no file edits. No `rm -rf` with wildcards.
5. Voice sample before full VO; send preview after pitch/stretch effect.
6. Report script conflicts with a proposal; never change the script silently. Script additions in the same style are allowed when the user says so (they usually want ~90 % VO fill).
7. Send video + contact sheet each version, state QA numbers (duration, LUFS, voice-over-bed), and say honestly what was NOT checked.
8. Reply in Indonesian when the user writes Indonesian. Keep "bro" to 1–2 uses per video.

## Architecture rules
- One file per story: `web/story.js` (timeline in seconds: stages/scenes, CAST/HEROES, `place(t)`, pose keys, SHOTS, SFX, VO). Engine files are reused.
- Hero poses, particles (`fx.js`), camera and props are **pure functions of time t**. NPC `Actor`s are the one exception: a deterministic
  fixed-step simulation (`simTo(t)` steps from 0 and re-simulates from 0 when t goes backwards). Keep it that way → subframe motion blur and random stills stay exact.
- Units: 1 three.js unit = 1 block (except stage-scaled scenes in `what-if-growing`). yaw 0 faces +z. Model space: three = `(x, -y, -z)/16` of vanilla model px.
- Resolution comes only from `RES` in `story.js` (override `RES=WxH` env). 9:16 hfov is narrow: compute subject angle before rendering.
- No physics engine exists. Collision is authored (paths, `place()`, planted feet, precomputed OBB-vs-block break times). Do not claim physics.
- Textures/sounds come from the user's own Minecraft 26.1 jar + asset index; never ship them publicly.

## Mandatory QA before handing over
Run `bugs/BUG_PREVENTION_CHECKLIST.md`. Minimum: stills + contact sheet viewed, no camera inside geometry, feet on ground,
eyes conjugate, no double mouth, VO ≥ +9 dB over bed, −14 LUFS / TP −1.5, frame count = duration × 30.

## Where to look
Map of docs: `START_HERE.md` §9. Bugs: `bugs/BUG_DATABASE.md`. Commands: `workflow/COMPLETE_WALKTHROUGH.md`.
When a task is finished, update this KB with `workflow/UPDATE_KNOWLEDGE_BASE.md` (append, never silently delete history).
