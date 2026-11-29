# Dependencies (as installed on the user's PC, checked 2026-11-27)

| Dependency | Version | Source / location | Used by |
|---|---|---|---|
| three.js | r169 (`REVISION = '169'`, 1 304 820 B, md5 1de319e0…) | vendored `web/vendor/three.module.js` in every project (MIT, header kept) | all web code |
| Node.js | v24.13.0 | system | render.js, dbg.js |
| Playwright | 1.49.1 | `~/claude-animation-skills/kit/node_modules` (`kit/package.json`: playwright 1.49.1, three 0.169.0, @fontsource/montserrat 5.1.0) | render.js, dbg.js |
| Animation kit repo | `artemnovitckii/claude-animation-skills` @ `86f7010` (2026-11-17) | `~/claude-animation-skills` | provides node_modules, venv, Kokoro models, `setup.sh` |
| Python | 3.12.10 (venv) | `~/claude-animation-skills/kit/.venv` | vo, vo_fx, vo_time, mix, samples |
| kokoro-onnx | 0.6.1 | venv | vo.py, samples.py |
| onnxruntime | 1.32.0 | venv | Kokoro |
| numpy / scipy / soundfile | 2.5.5 / 1.18.1 / 0.14.0 | venv | mix.py |
| sherpa-onnx | 2.0.3 | venv (installed, not referenced by project tools) | — |
| Kokoro model | `kokoro-v1.0.onnx`, `voices-v1.0.bin` | `kit/models/` | vo.py |
| espeak-ng data | via phonemizer in venv | copied to a short temp path by vo.py | Kokoro G2P |
| ffmpeg | 9.0.2-essentials (gyan.dev), with rubberband, libx264, aac, loudnorm, ebur128 | PATH | render.js pipe, vo_fx, mux, sheets |
| Minecraft Java | 26.1 jar + assets index 30 | `%APPDATA%\.minecraft` | textures/sounds extraction |
| FreshAnimations | v1.11.2 (26.1+) | project root folder | formula reference |
| minecraft-story skill (local) | older than repo a0f626a | `~/.claude/skills/minecraft-story` | `check_skin.mjs` |

No npm/pip manifest exists inside the projects; dependencies are resolved through `NODE_PATH` and the venv path.
