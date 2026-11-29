# Rendering guide

## Commands [VERIFIED]
```bash
export NODE_PATH="$(cygpath -w ~/claude-animation-skills/kit/node_modules)"
node tools/render.js stills 1,5,10                   # JPEG q0.9 -> stills/
node tools/render.js events                          # audio/events.json
node tools/render.js video silent.mp4                # full, 2K from RES
node tools/render.js video part1.mp4 0 900           # frame range [f0, f1)
RES=1080x1920 node tools/render.js video silent.mp4  # override resolution
bash tools/mux.sh                                    # final MP4 with mastered audio
```
Concat parts [UNTESTED here]: `ffmpeg -f concat -safe 0 -i list.txt -c copy silent.mp4` (all parts must share encoder settings — they do).

## Settings
- Encode: libx264 `-preset slow -crf 16 -pix_fmt yuv420p -r 30`, input MJPEG q 0.95 through a pipe.
- Motion blur K per shot: 1 (off), 2 (growing default), up to 16 for fast spins; cost ∝ K.
- Re-render only the video when only the skin changes (≈ 6 min); only the audio when only VO changes (vo → vo_fx → events → mix → mux).

## Timings measured (RX 570)
60 s 2K ≈ 276 s (went-outside); 44 s 2K bendy ≈ 4 min; 48 s 1080p with heavy blur ≈ 4–5 min; 2K costs ≈ 1.8× 1080p.

## Checks after render
`ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames -show_entries format=duration -of compact "<TITLE>.mp4"`
and `ffmpeg -i "<TITLE>.mp4" -af ebur128=peak=true -f null -` (mux.sh prints both).
