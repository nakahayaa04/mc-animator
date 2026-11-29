# GitHub repository record — claude-shorts-skills

| Field | Value |
|---|---|
| URL | https://github.com/fahniazz/claude-shorts-skills |
| Branch | main |
| Commit | a0f626afe3c0daea660783f679bba624c5e21aae |
| Commit date | 2026-11-26 15:04:53 +0700 — "Add the Minecraft render engine (no textures)" |
| Inspected | 2026-11-27 (fresh `git clone`) |
| History | 13 commits, first d5ef340 (2026-11-18 "Initial release: cartoon-3d-short, captions and minecraft-shorts skills") |
| License | MIT © 2026 Fahni; `skills/cartoon-3d-short` also MIT © 2026 Mr omi |
| Size | ~15 MB working tree |

## Contents
- `skills/cartoon-3d-short/` (SKILL.md, bible/, gold/, presets/, references/, templates/ incl. audio and scripts), `skills/captions/SKILL.md`,
  `skills/minecraft-shorts/` (SKILL.md + references formulas), `skills/minecraft-story/` (SKILL.md, RULES, PIPELINE, TOOLS, CHANGELOG, agents/, scripts/, tests/demo).
- `engines/minecraft/`: Remotion + three 0.170.0 voxel renderer (blocks, mobs, 70+ acting moves, cameras, water/lava, particles, post look),
  validator/stager, numeric keying gate, demo; textures extracted from the user's own jar (`tools/mc_extract.py`), never committed.
- Relevant skill versions: local `minecraft-story` predates commit 8328e4b (Jalur R added 2026-11-26); local captions and minecraft-shorts = repo.

## Not bundled (user decision 2026-11-27)
No copy of this repo is kept in the ZIP. Every new session installs it from GitHub: `../workflow/INSTALL_TOOLS.md` §1.

Integration analysis: `../SKILLS_INTEGRATION.md`.
