# VO polish: shorten the pauses inside each line, then the user's Audition setting
# (iZotope Radius, Stretch 80 %, Pitch +3 semitones, no resample lock) via ffmpeg's rubberband (closest available engine).
# audio/raw/vo_XX.wav + audio/raw/vo.json -> audio/vo_XX.wav + audio/vo.json
import json, subprocess, numpy as np, soundfile as sf

STRETCH, SEMI = 0.80, 3            # output length = 80 % of input, +3 semitones
MAX_GAP, KEEP_GAP = 0.10, 0.06     # any pause longer than MAX_GAP s is cut down to KEEP_GAP s
meta = json.load(open('audio/raw/vo.json'))

def squeeze(x, sr):
    win = int(0.01 * sr); n = len(x) // win
    e = np.sqrt((x[:n * win].reshape(n, win) ** 2).mean(1))
    quiet = e < max(0.004, e.max() * 0.03)
    out, i = [], 0
    while i < n:
        j = i
        while j < n and quiet[j] == quiet[i]: j += 1
        a, b = i * win, j * win
        if quiet[i] and 0 < i and j < n and (b - a) > MAX_GAP * sr:   # inner pause only; keep the head and tail
            k = int(KEEP_GAP * sr) // 2; out += [x[a:a + k], x[b - k:b]]
        else: out.append(x[a:b])
        i = j
    out.append(x[n * win:])
    return np.concatenate(out)

for m in meta:
    x, sr = sf.read(f"audio/raw/vo_{m['i']:02d}.wav")
    y = squeeze(x, sr); tmp = f"audio/raw/sq_{m['i']:02d}.wav"; sf.write(tmp, y, sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f"rubberband=tempo={1 / STRETCH:.6f}:pitch={2 ** (SEMI / 12):.6f}:pitchq=quality:transients=crisp",
                    f"audio/vo_{m['i']:02d}.wav"], check=True)
    z, _ = sf.read(f"audio/vo_{m['i']:02d}.wav")
    print(m['i'], 'raw', round(len(x) / sr, 2), 'squeezed', round(len(y) / sr, 2), 'final', round(len(z) / sr, 2))
    m['dur'] = round(len(z) / sr, 3)
json.dump(meta, open('audio/vo.json', 'w'), indent=1)
