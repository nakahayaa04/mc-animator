#!/usr/bin/env bash
# limiter + 2-pass loudnorm (I=-14, TP=-1.5) and mux silent.mp4 + audio/mix.wav -> final mp4
cd "$(dirname "$0")/.."; OUT="WHAT IF YOUR BODY KEPT GROWING EVERY SECOND.mp4"
ffmpeg -v error -y -i audio/mix.wav -af "volume=4.5dB,alimiter=limit=0.6:attack=2:release=60:level=false" audio/mix_lim.wav
J=$(ffmpeg -hide_banner -i audio/mix_lim.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -v error -y -i silent.mp4 -i audio/mix_lim.wav -map 0:v -map 1:a -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -c:a aac -b:a 256k -t 65.84 -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames -show_entries format=duration -of compact "$OUT"
ffmpeg -hide_banner -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:)"
