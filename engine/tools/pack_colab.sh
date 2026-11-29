#!/usr/bin/env bash
# Pack what Colab needs to render (web/ + tools/ + audio/mix.wav if mixed) -> colab.zip. Upload it in colab/render.ipynb.
cd "$(dirname "$0")/.."; rm -f colab.zip
zip -qr colab.zip web tools $( [ -f audio/mix.wav ] && echo audio/mix.wav ) -x 'web/*.bak'
ls -lh colab.zip
