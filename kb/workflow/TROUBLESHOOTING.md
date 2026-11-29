# Troubleshooting

| Symptom | Fix |
|---|---|
| `Cannot find module 'playwright'` | `export NODE_PATH="$(cygpath -w ~/claude-animation-skills/kit/node_modules)"` |
| `waitForFunction` timeout / blank page | read `[err]` lines; usually a JS error in story.js or a missing texture (`img tex/...`); check file names |
| "Invalid or unexpected token" on load | literal `\n` inside a shader string (BUG-036) |
| GL renderer prints SwiftShader | GPU not used; check drivers / ANGLE flags; render will be very slow |
| Heredoc/quoting errors in Git Bash | write a script file in a scratch folder and run it (BUG-047) |
| `mix.py` assert on VO times | VO changed: sync `VO_T` (or run `vo_time.py`) and re-run `render.js events` (BUG-045) |
| espeak-ng / phonemizer errors | vo.py copies espeak data to a short temp path (BUG-046) |
| Python "not found" | use the venv python `~/claude-animation-skills/kit/.venv/Scripts/python.exe` (the Windows `python` alias is the Store stub) |
| VO too quiet in parts | lower cue gains in `TRIM`, deepen ducking; re-run mix; target ≥ +9 dB (BUG-040) |
| Final loudness not −14 | run `mux.sh` (2-pass loudnorm), not a single-pass filter |
| Character missing in a shot | hfov angle, `vis()`/`hiddenAt`, stage visibility, camera inside geometry |
| Elbows look broken | elbow > 1.7 rad or engine-2 rig in use → engine 3 `bendRig` |
| Feet in the ground | uneven floor; use foot plant + terrain floor function |
| Face cross-eyed / double mouth | conjugate gaze code; erase skin mouth |
