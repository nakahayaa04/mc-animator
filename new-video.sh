#!/usr/bin/env bash
# usage: bash new-video.sh <name>  -> ~/mc-animator-work/<name> with engine 3 + real Minecraft assets
set -e; HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; D=~/mc-animator-work/$1
[ -e "$D" ] && { echo "exists: $D"; exit 1; }
mkdir -p ~/mc-animator-work; cp -r "$HERE/engine" "$D"; cp -r ~/mcassets/out/tex/* "$D/web/tex/"; cp -r ~/mcassets/out/audio "$D/"; echo "$D"
