# Install the user's GitHub tools in every new Claude session

The user wants these 5 repositories **installed fresh from GitHub** in every new Claude account/session instead of being copied into this ZIP.
The user approved installing exactly these 5 (2026-11-27). Install nothing else without asking.

| # | Repo | What it gives | Commit checked 2026-11-27 |
|---|---|---|---|
| 1 | https://github.com/fahniazz/claude-shorts-skills | skills `cartoon-3d-short`, `captions`, `minecraft-shorts`, `minecraft-story` (+ `check_skin.mjs`) | a0f626a |
| 2 | https://github.com/DietrichGebert/ponytail | Claude Code plugin: lazy-senior-dev mode, `/ponytail`, `/ponytail-review`, `-audit`, `-debt`, `-gain`, `-help` | ebd8654 |
| 3 | https://github.com/Graphify-Labs/graphify | `/graphify` skill + `graphify` CLI (Python package `graphifyy`) | 0f22ae7 |
| 4 | https://github.com/JuliusBrussee/caveman | caveman plugin/skills, hooks, statusline, cavecrew subagents | e74a11c (installer pinned to release v4.2.0) |
| 5 | https://github.com/remotion-dev/remotion | Remotion video framework (npm packages, per project) | 67d97c9 |

Commands below are copied from each repo's README/INSTALL (checked 2026-11-27). Re-read the repo README if a command fails: they change over time.

## Step 0 — check first (skip what is already installed)
```bash
ls ~/.claude/skills/            # captions, cartoon-3d-short, minecraft-shorts, minecraft-story, graphify ...
claude plugin list              # ponytail, caveman
graphify --version
```

## 1. claude-shorts-skills (from its README)
```bash
git clone https://github.com/fahniazz/claude-shorts-skills
mkdir -p ~/.claude/skills && cp -r claude-shorts-skills/skills/* ~/.claude/skills/
node ~/.claude/skills/minecraft-story/scripts/install.mjs      # only for minecraft-story (installs its sub-agents)
```
Then start a new Claude Code session. Note: this overwrites older local copies of those 4 skills (on the original PC `minecraft-story` was older than the repo).

## 2. ponytail (from INSTALL.md, Claude Code section)
Type these as **two separate prompts** in Claude Code (or the Desktop app's Code tab):
```
/plugin marketplace add DietrichGebert/ponytail
```
```
/plugin install ponytail@ponytail
```
Needs `node` on PATH for its two hooks. Claude cannot type slash commands for the user: ask the user to send them, or use the CLI form
`claude plugin marketplace add DietrichGebert/ponytail` then `claude plugin install ponytail@ponytail` (same mechanism; CLI form not tested here).

## 3. graphify (from README "Get started")
Needs Python 3.11.5–3.14 and uv (or pipx).
```bash
uv tool install graphifyy      # or: pipx install graphifyy   (package name has two y's)
graphify install               # registers the /graphify skill for Claude Code
```
If `graphify` is not found after installing: `uv tool update-shell`. Use: `/graphify .` in Claude Code.

## 4. caveman (from INSTALL.md)
Claude Code only:
```bash
claude plugin marketplace add JuliusBrussee/caveman && claude plugin install caveman@caveman
```
Or the all-agents installer (pinned release; auto-detects Claude Code, adds hooks + statusline):
```powershell
irm https://raw.githubusercontent.com/JuliusBrussee/caveman/v4.2.0/install.ps1 | iex
```
```bash
curl -fsSL https://raw.githubusercontent.com/JuliusBrussee/caveman/v4.2.0/install.sh | bash          # add "-s -- --dry-run" to preview
```
Safer: download the script, read it, then run it. Plugin/hooks need Node ≥ 18.

## 5. Remotion (per video project, not global)
Local Minecraft projects do **not** use Remotion (they use plain three.js r169 + Playwright). Install it only for skills that need it
(`cartoon-3d-short`, claude-shorts-skills `engines/minecraft`, `minecraft-story` Jalur R). From the claude-shorts-skills README:
```bash
npx create-video@latest
cd my-video
npm install @remotion/three three @react-three/fiber
```
Versions used by claude-shorts-skills `engines/minecraft`: remotion / @remotion/three 4.0.540, three 0.170.0, react 19.3.1 (that engine also needs Node 24+).
Docs: https://www.remotion.dev/

## After installing
Restart / open a new Claude Code session so new skills, plugins and hooks load. Then confirm with `claude plugin list` and `ls ~/.claude/skills/`.

## Also needed for the local engine (not from these repos)
`~/claude-animation-skills/kit` (Playwright 1.49.1, Kokoro venv/models) and ffmpeg — see `../reference/DEPENDENCIES.md` and `COMPLETE_WALKTHROUGH.md` §3.
