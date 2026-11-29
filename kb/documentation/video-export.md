# Video export

## Video (tools/render.js)
- Chromium launched by Playwright with `--allow-file-access-from-files --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist --enable-unsafe-swiftshader`.
- Page `file:///.../web/index.html[?w=&h=]`, waits `window.READY` (120 s timeout), sets the viewport to `window.RES`, logs the GL renderer string.
- `video out.mp4 [f0] [f1]`: for each frame `renderFrame(f)` → `canvas.toDataURL('image/jpeg', 0.95)` → ffmpeg
  `-f image2pipe -framerate 30 -c:v mjpeg -i - -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -r 30`.
- `stills t1,t2,...`: JPEG q 0.9 to `stills/s_<t>.jpg` (old `s_*.jpg` deleted first). `events`: writes `audio/events.json`.
- 1440×2560 is within H.264 level 5.1.

## Audio
1. `tools/vo.py <kit>` → `audio/raw/vo_XX.wav` (Kokoro, speed 1.0, ends trimmed; `a*` voices en-us, `b*` en-gb; espeak long-path workaround).
2. `tools/vo_fx.py` → compress in-sentence pauses > 0.10 s to 0.06 s, then `rubberband=tempo=1/0.8:pitch=2^(3/12):pitchq=quality:transients=crisp`
   (= Audition iZotope Radius Stretch 80 %, Pitch +3) → `audio/vo_XX.wav` + `audio/vo.json`.
3. (growing) `tools/vo_time.py` → lays lines after each scene cut (`PAD 0.2`, `GAP 0.08`, `PAUSE` map) → `web/vo_t.js` + `audio/vo_t.json`.
4. `node tools/render.js events` → `audio/events.json`.
5. `tools/mix.py` → `audio/mix.wav`: VO normalized to speech RMS 0.14 + soft-word lift (≤ +6 dB), room reverb 0.06, ducking of music/bed,
   vanilla + synth SFX with `TRIM` gains, music sections, prints `voice over bed` per line and the worst (target ≥ +9 dB).
6. `tools/mux.sh` → `volume +4.5 dB` + `alimiter limit 0.6` → 2-pass `loudnorm I=-14:TP=-1.5:LRA=11` linear → AAC 256 k 48 kHz, `-t <duration>`,
   `-movflags +faststart` → `<TITLE>.mp4`; prints ffprobe + ebur128 (expect −14.0 LUFS, TP ≈ −1.5).

## Deliverables per version
Final MP4 + contact sheet `ffmpeg -i final.mp4 -vf "fps=1,scale=150:267,tile=12x4" -frames:v 1 final_sheet.jpg` + QA numbers.
Captions are NOT burned in; the `captions` skill makes a separate green-screen clip if asked.

## Shipped outputs (verified with ffprobe on 2026-11-27)
| Project | File | Res | Duration |
|---|---|---|---|
| nobody-leaves | NOBODY LEAVES THIS TOWN.mp4 | 1080×1920 | 36.2 s |
| what-if-spinning | WHAT IF YOU COULDN'T STOP SPINNING.mp4 | 1080×1920 | 48.0 s |
| birthday-backwards | EVERYONE GETS A GIFT ON THEIR 21ST BIRTHDAY.mp4 | 1440×2560 | 44.4 s |
| went-outside | WHAT IF YOUR HOMIE ACTUALLY WENT OUTSIDE.mp4 | 1440×2560 | 60.0 s |
| what-if-growing | WHAT IF YOUR BODY KEPT GROWING EVERY SECOND.mp4 | 1440×2560 | 65.84 s |
