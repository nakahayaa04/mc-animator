# Minecraft animator (Linux cloud env)
Read `kb/START_HERE.md` + `kb/AI_SYSTEM_INSTRUCTIONS.md` first (user rules: plan -> approval -> voice sample -> render; reply Indonesian; never touch skins without approval).
Env is already set up by `setup.sh` (do NOT reinstall). New video: `bash new-video.sh <name>`.
Linux commands (replace the Windows ones in kb/workflow):
  export NODE_PATH=~/claude-animation-skills/kit/node_modules
  PY=~/claude-animation-skills/kit/.venv/bin/python; KIT=~/claude-animation-skills/kit
  node tools/render.js stills 1,5,10 && bash tools/sheet.sh 6
  $PY tools/vo.py $KIT && $PY tools/vo_fx.py ; node tools/render.js events && $PY tools/mix.py
  node tools/render.js video silent.mp4 ; bash tools/mux.sh
No GPU: ~1.9 s/frame at 2K (60 s video ~57 min). Run video render in background, preview with RES=540x960.
Colab GPU render (untested): `bash tools/pack_colab.sh` in project -> upload colab.zip in `colab/render.ipynb`.
what-if-growing extras (foot-plant, OBB break, vo_time.py): growing-delta/.
