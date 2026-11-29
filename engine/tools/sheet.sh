#!/usr/bin/env bash
# contact sheet of stills/ in time order -> sheet.jpg
cd "$(dirname "$0")/.."; rm -rf .sheet; mkdir .sheet; i=0
for f in $(ls stills/s_*.jpg | sed 's/.*s_//; s/\.jpg//' | sort -g); do cp "stills/s_$f.jpg" .sheet/$(printf %02d $i).jpg; i=$((i+1)); done
ffmpeg -v error -y -i .sheet/%02d.jpg -vf "scale=300:533,tile=${1:-6}x$(( (i + ${1:-6} - 1) / ${1:-6} ))" -frames:v 1 sheet.jpg; rm -rf .sheet
