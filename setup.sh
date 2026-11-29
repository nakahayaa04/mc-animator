#!/usr/bin/env bash
# One-shot, idempotent setup for the Minecraft animator. Run by the environment setup script; costs 0 Claude tokens.
set -e
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export HOME=/root PATH=/root/.local/bin:/opt/node22/bin:$PATH
mkdir -p ~/src ~/.claude/skills ~/.local ~/.config/ponytail
cd ~/src
for r in fahniazz/claude-shorts-skills artemnovitckii/claude-animation-skills; do [ -d "${r#*/}" ] || git clone -q --depth 20 "https://github.com/$r"; done
cp -r claude-shorts-skills/skills/* ~/.claude/skills/
node ~/.claude/skills/minecraft-story/scripts/install.mjs >/dev/null
[ -d ~/claude-animation-skills ] || cp -r claude-animation-skills ~/claude-animation-skills
K=~/claude-animation-skills/kit; cd $K
npm install --silent --no-audit --no-fund --no-save three@0.169.0 @fontsource/montserrat@5.1.0
rm -rf node_modules/playwright node_modules/playwright-core   # use the preinstalled Chromium/Playwright
ln -s /opt/node-tools/node_modules/playwright node_modules/playwright
ln -s /opt/node-tools/node_modules/playwright-core node_modules/playwright-core
mkdir -p vendor models
[ -s vendor/gsap.min.js ] || curl -fsSL -o vendor/gsap.min.js https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/pip install -q kokoro-onnx==0.6.1 numpy scipy soundfile pillow
KR=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -s models/kokoro-v1.0.onnx ] || curl -fsSL -o models/kokoro-v1.0.onnx $KR/kokoro-v1.0.onnx
[ -s models/voices-v1.0.bin ] || curl -fsSL -o models/voices-v1.0.bin $KR/voices-v1.0.bin
# Node 24 (Remotion engine only)
if [ ! -d ~/.local/node24 ]; then V=v24.22.3; curl -fsSL https://nodejs.org/dist/$V/node-$V-linux-x64.tar.xz | tar xJ -C ~/.local; ln -sfn ~/.local/node-$V-linux-x64 ~/.local/node24; fi
[ -d ~/claude-shorts-skills ] || cp -r ~/src/claude-shorts-skills ~/claude-shorts-skills
(cd ~/claude-shorts-skills/engines/minecraft && PATH=~/.local/node24/bin:$PATH npm install --no-audit --no-fund --silent && PATH=~/.local/node24/bin:$PATH npm rebuild esbuild >/dev/null)
# Claude tools
command -v graphify >/dev/null || uv tool install -q graphifyy
graphify install >/dev/null || true
for p in DietrichGebert/ponytail JuliusBrussee/caveman; do claude plugin marketplace add $p >/dev/null || true; claude plugin install ${p#*/}@${p#*/} >/dev/null || true; done
mkdir -p ~/.config/caveman; echo '{"defaultMode":"full"}' > ~/.config/ponytail/config.json; echo '{"defaultMode":"caveman"}' > ~/.config/caveman/config.json
cat > ~/.claude/combined-statusline.sh <<'SL'
#!/usr/bin/env bash
in=$(cat)
printf '%s %s' "$(printf '%s' "$in" | bash ~/.claude/hooks/caveman-statusline.sh 2>/dev/null)" "$(printf '%s' "$in" | bash ~/.claude/ponytail-statusline.sh 2>/dev/null)"
SL
python3 - <<'PY'
import json,os
p=os.path.expanduser('~/.claude/settings.json'); s=json.load(open(p)) if os.path.exists(p) else {}
s['statusLine']={'type':'command','command':'bash "/root/.claude/combined-statusline.sh"'}
json.dump(s,open(p,'w'),indent=2)
PY
# Minecraft 26.1 assets straight from Mojang (never stored in the repo)
A=~/mcassets; mkdir -p $A/objects
if [ ! -s $A/out/version.json ]; then
  cd $A
  curl -fsSL https://piston-meta.mojang.com/mc/game/version_manifest_v2.json -o vm.json
  python3 -c "import json,urllib.request;m=json.load(open('vm.json'));u=[v['url'] for v in m['versions'] if v['id']=='26.1'][0];d=json.load(urllib.request.urlopen(u));json.dump(d,open('26.1.json','w'));open('urls.txt','w').write(d['downloads']['client']['url']+'\n'+d['assetIndex']['url']+'\n')"
  curl -fsSL -o client.jar "$(sed -n 1p urls.txt)"; curl -fsSL -o 30.json "$(sed -n 2p urls.txt)"
  python3 -c "import json;print('\n'.join(v['hash'] for v in json.load(open('30.json'))['objects'].values()))" > hashes.txt
  printf '#!/bin/bash\nh=$1;d=objects/${h:0:2};mkdir -p $d;[ -s $d/$h ]||curl -fsS --retry 3 -o $d/$h https://resources.download.minecraft.net/${h:0:2}/$h||echo FAIL $h\n' > dl.sh; chmod +x dl.sh
  xargs -P 24 -n1 ./dl.sh < hashes.txt
  $K/.venv/bin/python $HERE/tools/mc_assets.py client.jar $A $A/out
fi
# fresh engine copy with assets ready to use: ~/mc-animator-work/<project>
echo "mc-animator ready. New video: cp -r $HERE/engine ~/mc-animator-work/<name>; cp -r ~/mcassets/out/tex/* <name>/web/tex/; cp -r ~/mcassets/out/audio <name>/"
