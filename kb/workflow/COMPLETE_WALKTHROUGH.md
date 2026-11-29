# Complete walkthrough — zero to final video

Labels: **[VERIFIED]** = done this way in shipped projects on the user's PC. **[UNTESTED]** = documented but not run in that form.
**[EXPERIMENTAL]** = used once. Shell = Git Bash on Windows, run from the project folder.

## 1. Requirements [VERIFIED]
Windows 10/11, GPU with WebGL2 (user: AMD RX 570, ANGLE D3D11), ~2 GB free for models, Minecraft Java 26.1 installed (for textures/sounds).

## 2. Software dependencies [VERIFIED on the user's PC]
| Tool | Version | Where |
|---|---|---|
| Node.js | 24.13.0 | PATH |
| Playwright (+ its Chromium) | 1.49.1 | `~/claude-animation-skills/kit/node_modules` |
| three (npm, unused by projects) | 0.169.0 | same kit (projects use their vendored r169 copy) |
| Python | 3.12.10 venv | `~/claude-animation-skills/kit/.venv` |
| kokoro-onnx / onnxruntime / numpy / scipy / soundfile | 0.6.1 / 1.32.0 / 2.5.5 / 1.18.1 / 0.14.0 | venv |
| Kokoro model | `kokoro-v1.0.onnx` + `voices-v1.0.bin` | `~/claude-animation-skills/kit/models/` |
| ffmpeg (with rubberband, libx264) | 9.0.2 essentials (gyan.dev) | PATH |
Details and the kit origin: `../reference/DEPENDENCIES.md`.

## 3. Installation
- [VERIFIED] Kit: repo `artemnovitckii/claude-animation-skills` cloned to `~/claude-animation-skills`; `bash ~/claude-animation-skills/kit/setup.sh --voice` installs node_modules, venv, models.
- [UNTESTED on a fresh PC] Manual alternative: `npm i playwright@1.49.1 && npx playwright install chromium`; `pip install kokoro-onnx==0.6.1 soundfile numpy scipy`; download Kokoro v1.0 onnx + voices.
- Claude tools from GitHub (claude-shorts-skills, ponytail, graphify, caveman, remotion): `INSTALL_TOOLS.md`.

## 4. Project setup [VERIFIED]
```bash
P=~/Desktop/"CLAUDE - IBRA"/MINECRAFT-ANIMATOR
cp -r "$P/MC-ANIMATOR-KIT/engine" "$P/<new-project>"     # never edit the kit itself
cd "$P/<new-project>"
export NODE_PATH="$(cygpath -w ~/claude-animation-skills/kit/node_modules)"
PY=~/claude-animation-skills/kit/.venv/Scripts/python.exe
```
Offline from this ZIP: copy `reference/source/engine3/` (no textures/sounds) and re-extract textures (step 6).

## 5. Engine initialization
Nothing to build: `web/index.html` loads `main.js`. Syntax check: `node --input-type=module --check < web/story.js`. [VERIFIED]

## 6. Asset management [VERIFIED]
- Textures: extract `assets/minecraft/textures/{block,item,entity}/...png` from `%APPDATA%\.minecraft\versions\26.1\26.1.jar` with Python `zipfile` into `web/tex/` (names as in `../documentation/materials-and-textures.md`).
- Sounds: read `%APPDATA%\.minecraft\assets\indexes\30.json`, copy `assets/objects/<hh>/<hash>` to `audio/mc/<path with / → _>.ogg`.

## 7. Skin management [VERIFIED]
Copy skins to `web/tex/skins/<name>.png`; check slim/classic: `node ~/.claude/skills/minecraft-story/scripts/check_skin.mjs <folder>`; add a face layout. See `../documentation/skin-management.md`.

## 8–13. Scene, characters, mobs, rigging, animation, camera — all in `web/story.js` [VERIFIED]
```js
export const RES = { W: 1440, H: 2560 };
export const FPS = 30, END = 60.0, BLACK_AT = 59.5;
export const HEROES = [{ id: 'NAR', skin: 'skin-utama', slim: true, face: 'utama', place: narPlace, pose: carry(NAR_POSE), seed: 3, vis: () => true }];
// Actors: { id, kind:'villager', prof:'farmer', seed, path:[{t:0,p:[8,4]},{t:3,p:[8,-2],stop:1}], mood:[...], face:[...] }
// SHOTS: [{ t0, t1, shake, fill, cam: (t, C) => ({ pos, look, fov }) }]
// SFX:   [{ t, k:'door_open', g:0.8 }],  VO: [{ i, t, d }]
```
Mobs: villager/trader/golem via Actor `kind`; chicken/cod/parrot via main.js props. New mobs: `../documentation/mob-rigging.md`.
Rigging conventions: `../documentation/rigging-system.md`. Camera: `../documentation/camera-system.md`.

## 14. Environment and lighting [VERIFIED]
Set blocks in story's set builder (`World.set/fill`), sky phases `NIGHT/GOLD/DUSK`, per-shot `fill`, `dark` interiors. Look values: `../documentation/rendering-engine.md`.

## 15. Collision configuration [VERIFIED in growing]
Author paths around geometry; for destruction reuse the OBB break block from growing `main.js build()`. See `../documentation/collision-and-physics.md`.

## 16. Previewing [VERIFIED]
```bash
node tools/render.js stills 1,5,10,14.2 && bash tools/sheet.sh 6        # -> stills/, sheet.jpg
node tools/dbg.js "(t,C)=>({pos:[0,30,0.01],look:[0,0,0],fov:40})" 5,6 top   # debug camera -> dbg/
RES=540x960 node tools/render.js video preview_silent.mp4                 # fast low-res preview (went-outside)
```

## 17. Debugging → `DEBUGGING_GUIDE.md`

## 18. Rendering [VERIFIED]
```bash
$PY tools/samples.py ~/claude-animation-skills/kit am_adam am_onyx bm_lewis   # voice samples (spinning/growing have samples.py)
$PY tools/vo.py ~/claude-animation-skills/kit && $PY tools/vo_fx.py
$PY tools/vo_time.py                                      # growing only: lays out VO, writes web/vo_t.js
node tools/render.js events && $PY tools/mix.py           # check "worst voice-over-bed" >= +9 dB
node tools/render.js video silent.mp4                     # run in background; ~4.5 min per 60 s 2K
```

## 19. Exporting the final video [VERIFIED]
Edit `OUT` and `-t` in `tools/mux.sh`, then `bash tools/mux.sh` → `<TITLE>.mp4` (−14 LUFS). Contact sheet:
`ffmpeg -i "<TITLE>.mp4" -vf "fps=1,scale=150:267,tile=12x4" -frames:v 1 final_sheet.jpg`.

## Common mistakes
Forgetting `NODE_PATH`; editing the kit instead of a copy; changing VO without re-running `events`; trusting stills without viewing the sheet;
16:9 without re-framing every camera; not clearing plants near low cameras.
