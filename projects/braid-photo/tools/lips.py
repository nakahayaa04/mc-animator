# per-frame mouth openness + syllable accents from the reference speech (0..12.5 s) -> web/lips.js
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
x, sr = sf.read('audio/ref.wav'); x = x.mean(1) if x.ndim > 1 else x
y = sosfilt(butter(4, [250, 3500], 'band', fs=sr, output='sos'), x)
FPS, END = 30, 12.5
h = sr // FPS; n = int(END * FPS)
e = np.array([np.sqrt((y[i*h:(i+1)*h]**2).mean()) for i in range(n)])
db = 20*np.log10(e+1e-6); db -= np.percentile(db, 98)
m = np.clip((db+26)/20, 0, 1)
out = np.zeros(n); v = 0
for i in range(n): v = v + (m[i]-v)*(0.75 if m[i] > v else 0.45); out[i] = v
# accents: onsets of the 100 Hz envelope (syllable starts), strength 0..1
h2 = sr // 100; e2 = np.array([np.sqrt((y[i*h2:(i+1)*h2]**2).mean()) for i in range(int(END*100))])
d2 = 20*np.log10(e2+1e-6); d2 -= np.percentile(d2, 98); sm = np.convolve(d2, np.ones(4)/4, 'same'); dd = np.diff(sm, prepend=sm[0])
acc = []; last = -1
for i in range(2, len(dd)-2):
    if dd[i] > 1.6 and dd[i] == dd[i-2:i+3].max() and sm[i+3] > -24 and i-last > 14:
        acc.append([round(i/100, 2), round(float(min(1, dd[i]/5)), 2)]); last = i
assert len(out) == n and len(acc) > 10
open('web/lips.js', 'w').write('export const LIPS = %s;\nexport const ACC = %s;\n' % (json.dumps([round(float(v), 2) for v in out]), json.dumps(acc)))
print(len(acc), 'accents', acc[:8])
