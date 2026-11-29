# Sound mix for "WHAT IF YOUR BODY KEPT GROWING EVERY SECOND?": Kokoro VO + vanilla Minecraft SFX + synthesized cartoon
# one-shots + note-block music that climbs a key every scene (cosy morning -> chaotic village -> space -> cosmic), ducked
# under the voice, hard cut to silence at the black. Run from the project folder: python tools/mix.py -> audio/mix.wav
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import lfilter

SR = 48000
ev = json.load(open('audio/events.json'))
vo = json.load(open('audio/vo.json'))
END, BLACK = ev['end'], ev['black']
SC = ev['sc']
N = int(END * SR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)
t = np.arange(N) / SR

def load(path, rate=1.0):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(int(SR / rate)), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).astype(np.float64)
_cache = {}
def V(name, rate=1.0):
    k = (name, round(rate, 4))
    if k not in _cache: _cache[k] = load(f'audio/mc/{name}.ogg', rate)
    return _cache[k]
def put(sig, at, gain=1.0, pan=0.0, ch=None):
    i = int(at * SR); s = sig * gain
    if i < 0: s = s[-i:]; i = 0
    end = min(N, i + len(s))
    if end <= i: return
    s = s[:end - i]; a, b = (L, R) if ch is None else ch
    a[i:end] += s * np.sqrt(0.5 * (1 - pan)); b[i:end] += s * np.sqrt(0.5 * (1 + pan))
def lowpass(x, a): return lfilter([a], [1, a - 1], x)
def highpass(x, a): return x - lowpass(x, a)
def k(n): return np.arange(int(n * SR)) / SR
def noise(n, seed=0): return np.random.default_rng(seed).standard_normal(int(n * SR))
def env(n, a=0.005, r=0.05):
    x = k(n); return np.minimum(1, x / max(a, 1e-4)) * np.clip((n - x) / max(r, 1e-4), 0, 1)

# ---------- synth one-shots ----------
def whoosh(d=0.4, f0=300, f1=2500, seed=1):
    x = k(d); n = noise(d, seed); a = np.clip((f0 + (f1 - f0) * (x / d)) / SR * 6.28, 0.001, 0.9)
    y = np.zeros_like(n); acc = 0.0
    for i in range(len(n)): acc += a[i] * (n[i] - acc); y[i] = acc
    return y * np.sin(np.pi * x / d) ** 2 * 3
def thud(d=0.5, f=55):
    x = k(d); return np.sin(2 * np.pi * f * x + 3 * np.exp(-x * 20)) * np.exp(-x * 9)
def slide(d=0.35, f0=500, f1=1300):
    x = k(d); f = f0 + (f1 - f0) * (x / d) ** 1.2; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / d) ** 0.6
def sweep(d, f0, f1, shape=1.0):
    x = k(d); f = f0 + (f1 - f0) * (x / d) ** shape; return np.sin(2 * np.pi * np.cumsum(f) / SR)
def saw(f):
    return 2 * (np.cumsum(f) / SR % 1) - 1
def chirp_bird(seed):
    g = np.random.default_rng(seed); n = g.integers(2, 5); out = []
    for _ in range(n):
        d = g.uniform(0.05, 0.12); x = k(d); f0 = g.uniform(2800, 4200); f1 = f0 * g.uniform(1.15, 1.5)
        out += [np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, len(x))) / SR) * np.sin(np.pi * x / d), np.zeros(int(g.uniform(0.03, 0.08) * SR))]
    return np.concatenate(out)
def stretch(d):   # rubbery "growing" creak: a saw that slides up with a wobble, plus a soft groan of wood
    x = k(d); f = 55 * 2 ** (1.6 * x / d) * (1 + 0.06 * np.sin(2 * np.pi * 9 * x))
    return lowpass(saw(f), 0.06) * 1.6 * env(d, 0.06, 0.15)
def boing(d=0.45):
    x = k(d); f = 180 + 260 * np.exp(-x * 7) * (1 + 0.4 * np.sin(2 * np.pi * 14 * x)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 5) * 0.8
def trombone():   # sad "wah wah wah wahhh"
    out = np.zeros(int(2.2 * SR))
    for j, (f, d) in enumerate([(293.7, 0.34), (277.2, 0.34), (261.6, 0.34), (246.9, 1.0)]):
        x = k(d); vib = 1 + (0.012 * np.sin(2 * np.pi * 6 * x) if j == 3 else 0); s = lowpass(saw(f * vib * np.ones_like(x)), 0.12) * env(d, 0.03, 0.1)
        i = int(j * 0.36 * SR); out[i:i + len(s)] += s[:len(out) - i]
    return out
def riser(d):
    x = k(d); w = noise(d, 5); u = (x / d) ** 2; n = lowpass(w, 0.02) * (1 - u) + lowpass(w, 0.27) * u
    return (n * 2.5 + 0.35 * sweep(d, 110, 660, 2)) * (x / d) ** 2
def pad(d, notes, seed=3):
    x = k(d); s = sum(np.sin(2 * np.pi * f * x + p) * (1 + 0.3 * np.sin(2 * np.pi * 0.2 * x + p)) for f, p in zip(notes, np.random.default_rng(seed).uniform(0, 6, len(notes))))
    return s / len(notes) * env(d, 1.2, 1.5)
def choir(d):
    x = k(d); s = 0
    for f in (261.6, 329.6, 392.0, 523.3):
        for det in (-0.4, 0.4): s = s + lowpass(saw((f + det) * np.ones_like(x)), 0.05)
    return s / 8 * env(d, 0.25, 0.6) * 1.5
def glitch(d=0.7, seed=4):
    x = k(d); n = noise(d, seed); gate = (np.random.default_rng(seed).random(int(d * 40)) > 0.45).repeat(int(SR / 40) + 1)[:len(x)]
    crush = np.round(n * 3) / 3; return (crush * 0.35 + 0.3 * np.sign(np.sin(2 * np.pi * 220 * x * (1 + gate)))) * gate * env(d, 0.005, 0.1)
def stinger(d=1.6):
    x = k(d); s = sum(np.sin(2 * np.pi * f * x) for f in (880, 932.3, 1244.5)) / 3 * np.exp(-x * 1.6)
    return s * 0.5 + thud(d, 42) * 0.8

# ---------- cues ----------
TRIM = {'crash': 0.7, 'rumble': 0.3, 'whoosh': 0.6, 'spacepad': 1.0, 'zoom': 0.6, 'stretch': 0.4, 'panic': 0.7, 'glitch': 0.6, 'achievement': 0.7, 'choir': 0.6, 'zoomout': 0.7}
for e in ev['sfx']:
    kd, at, g, pan, d = e['k'], e['t'], e.get('g', 1), e.get('pan', 0), e.get('dur', 1)
    g *= TRIM.get(kd, 1.0)
    if kd == 'birds':
        bt = at + 0.1
        while bt < at + d - 0.3: put(chirp_bird(int(bt * 100)), bt, 0.035, rng.uniform(-0.7, 0.7)); bt += rng.uniform(0.6, 1.5)
    elif kd == 'blink': put(np.sin(2 * np.pi * 1800 * k(0.04)) * np.exp(-k(0.04) * 90) * 0.3, at, g)
    elif kd == 'cloth': put(V('dig_cloth2'), at, g * 0.6); put(V('dig_cloth3', 0.9), at + 0.3, g * 0.5)
    elif kd == 'ding': put(V('note_bell', 1.5), at, g * 0.6)
    elif kd == 'stretch': put(stretch(d), at, g * 0.5)
    elif kd == 'gasp': put(slide(0.25, 700, 1500), at, g * 0.15); put(V('mob_villager_no2', 1.3), at, g * 0.4, -0.3)
    elif kd == 'boomcut': put(thud(1.0, 40) * 1.2, at, g); put(V('damage_fallbig', 0.7), at, g * 0.5)
    elif kd == 'creak': put(V('dig_wood1', 0.55), at, g); put(V('dig_wood3', 0.5), at + 0.35, g * 0.7)
    elif kd == 'stomp': put(thud(0.6, 38), at, g); put(V('damage_fallbig', 0.75), at, g * 0.4)
    elif kd == 'crash':
        put(V('random_break', 0.8), at, g * 0.8); put(V('dig_wood2', 0.7), at + 0.03, g * 0.9); put(V('dig_wood4', 0.8), at + 0.12, g * 0.7)
        put(lowpass(noise(1.2, 9), 0.03) * 3 * np.exp(-k(1.2) * 3), at, g * 0.8); put(thud(0.9, 46), at, g)
        for j in range(5): put(V(f'dig_wood{1 + j % 4}', 1.1 + 0.1 * j), at + 0.5 + j * 0.13, g * 0.25, (j % 3 - 1) * 0.4)
    elif kd == 'dooropen': put(V('block_wooden_door_open1'), at, g * 0.8)
    elif kd == 'stepw': put(V(f'step_wood{1 + int(at * 10) % 6}'), at, g * 0.3)
    elif kd == 'stepg': put(V(f'step_grass{1 + int(at * 10) % 6}'), at, g * 0.3)
    elif kd == 'break': put(V(f'dig_wood{1 + int(at * 10) % 4}', 0.85 + 0.2 * (int(at * 37) % 3)), at, g * 0.7, rng.uniform(-0.4, 0.4)); put(V('random_break', 0.9), at + 0.01, g * 0.25)
    elif kd == 'wood': put(V('random_wood_click', 0.8), at, g * 0.5)
    elif kd == 'oops': put(slide(0.4, 900, 380), at, g * 0.25)
    elif kd == 'panic':
        for j in range(6): put(V(f'mob_villager_hit{1 + j % 4}', 1.25 + 0.05 * j), at + j * 0.2, g * 0.6, (j % 3 - 1) * 0.4)
        put(V('mob_villager_no1', 1.2), at + 0.5, g * 0.5, 0.3)
    elif kd == 'sadtrombone': put(trombone(), at, g * 0.35)
    elif kd == 'whoosh': put(whoosh(0.5, 300, 3000, int(at * 7)), at - 0.12, g * 0.6, pan)
    elif kd == 'zoom': put(whoosh(0.7, 200, 3600, int(at * 3)), at - 0.25, g * 0.7)
    elif kd == 'rumble': put(lowpass(noise(d, 12), 0.008) * 6 * env(d, 0.3, 0.8), at, g)
    elif kd == 'wind': put(lowpass(noise(d, 13), 0.05) * 1.6 * env(d, 0.3, 0.5), at, g * 0.5)
    elif kd == 'cloudpop': put(V('random_pop', 0.75), at, g * 0.6, rng.uniform(-0.5, 0.5))
    elif kd == 'parrotfly': put(V('mob_parrot_fly1'), at, g * 0.8, 0.4); put(V('mob_parrot_fly2'), at + 0.3, g * 0.6, 0.2)
    elif kd == 'parrotland': put(V('mob_parrot_step1'), at, g * 0.8)
    elif kd == 'parrot': put(V('mob_parrot_idle2'), at, g)
    elif kd == 'spacepad': pass   # part of the music
    elif kd == 'hotbar': put(V('random_click'), at, g * 0.6); put(V('ui_toast_in', 1.4), at, g * 0.3)
    elif kd == 'pickup': put(V('random_pop', 1.0), at, g); put(whoosh(0.3, 400, 2000, 5), at - 0.15, g * 0.4)
    elif kd == 'achievement': put(V('ui_toast_challenge_complete'), at, g * 0.8)
    elif kd == 'click': put(V('random_click', 1.2), at, g * 0.8)
    elif kd == 'marble': put(V('random_glass1', 1.7), at, g * 0.5); put(V('random_glass2', 2.0), at + 0.12, g * 0.35)
    elif kd == 'boing': put(boing(), at, g)
    elif kd == 'choir': put(choir(d), at, g * 0.5)
    elif kd == 'sparkle':
        for j in range(6): put(V('random_orb', 1.2 + j * 0.12), at + j * 0.06, g * 0.25, (j % 3 - 1) * 0.4)
    elif kd == 'blocked':
        for j, f in enumerate([2.0, 1.5, 1.0]): put(V('note_bit', f)[:int(0.12 * SR)], at + j * 0.14, g * 0.45)
    elif kd == 'glitch': put(glitch(0.75), at, g * 0.8)
    elif kd == 'stinger': put(stinger(), at, g * 0.6)
    elif kd == 'zoomout': put(riser(d + 0.2), at, g * 0.55); put(whoosh(d, 2400, 150, 21), at, g * 0.4)

# villager footsteps (village only)
gs = [V(f'step_grass{i}') for i in range(1, 7)]
for s in ev['steps']: put(gs[rng.integers(0, 6)], s['t'], (0.16 if s.get('run') else 0.11) * rng.uniform(0.85, 1.1), float(np.clip((s['x'] - 1) * 0.05, -0.5, 0.5)))

# ---------- music (own buffer, ducked under the voice) ----------
mL = np.zeros(N); mR = np.zeros(N); MB = (mL, mR)
FQ = lambda n: 440.0 * 2 ** ((n - 69) / 12)
inst = {'harp': ('note_harp', 369.99), 'bass': ('note_bass', 92.5), 'bit': ('note_bit', 369.99), 'banjo': ('note_banjo', 369.99), 'bell': ('note_bell', 739.99),
        'pling': ('note_pling', 369.99), 'chime': ('note_icechime', 1479.98)}
def nb(name, midi, at, g, pan=0.0, cut=None):
    f, ref = inst[name]; s = V(f, FQ(midi) / ref)
    if cut:
        s = s[:int(cut * SR)]; x = np.arange(len(s)) / SR; d = len(s) / SR; r = min(0.05, cut / 3)
        s = s * np.minimum(1, x / 0.002) * np.clip((d - x) / r, 0, 1)
    put(s, at, g, pan, MB)
def drum(name, at, g, pan=0.0): put(V(name), at, g, pan, MB)
key = lambda tt: sum(1 for c in SC[1:] if tt >= c)   # +1 semitone every scene
# A) 0.2-7.4 cosy morning: harp arpeggio, light
q = 60 / 120; bt = 0.25; i = 0; ARP = [60, 64, 67, 72, 67, 64]
while bt < SC[1] - 0.05:
    nb('harp', ARP[i % 6] + (5 if (i // 12) % 2 else 0), bt, 0.22, (i % 3 - 1) * 0.2, cut=q * 0.9)
    if i % 6 == 0: nb('bass', 48 + (5 if (i // 12) % 2 else 0), bt, 0.35)
    bt += q / 2; i += 1
# B) 7.4-24.8 chaotic bounce: 150 bpm banjo + bass + drums, key climbs each scene
q = 60 / 150; bt = SC[1]; i = 0
CH = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]
MEL = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 72, 71, 67, 69, 71]
while bt < SC[3] - 0.02:
    up = 2 * key(bt); c = CH[(i // 8) % 4]
    if i % 2 == 0: nb('bass', c[0] - 12 + up + (7 if i % 4 == 2 else 0), bt, 0.5, -0.15, cut=q * 0.8)
    nb('banjo', MEL[i % 16] + up, bt, 0.18, 0.2, cut=q * 0.9)
    if i % 4 == 2: nb('bell', c[(i // 4) % 3] + 24 + up, bt, 0.05, 0.35)
    drum('note_hat', bt + q / 2, 0.05, 0.2)
    if i % 4 == 0: drum('note_bd', bt, 0.32)
    if i % 4 == 2: drum('note_snare', bt, 0.16)
    bt += q; i += 1
# C) 24.8-52.7 space: slow pads + bit arps on the same pulse, key up every scene
for s0, s1 in zip(SC[3:6], SC[4:7]):
    up = 2 * key(s0) - 6; root = 48 + up
    put(pad(s1 - s0 + 0.4, [FQ(root), FQ(root + 7), FQ(root + 12), FQ(root + 16)]), s0, 0.5, 0, MB)
q = 60 / 150; bt = SC[3]; i = 0; ARP2 = [0, 7, 12, 16, 19, 16, 12, 7]
while bt < SC[6] - 0.02:
    up = 2 * key(bt) - 6
    nb('bit', 60 + up + ARP2[i % 8], bt, 0.13, (i % 2 - 0.5) * 0.5, cut=q * 0.45)
    if i % 4 == 0: nb('bass', 36 + up, bt, 0.42, 0, cut=q * 1.8); drum('note_bd', bt, 0.25)
    if i % 8 == 4: drum('note_snare', bt, 0.1)
    if i % 16 == 0: nb('chime', 84 + up, bt, 0.05, 0.3)
    bt += q / 2; i += 1
# D) 52.7-BLACK cosmic finale: driving 8ths, bigger drums, climbs to the cut, then dead silence
q = 60 / 150; bt = SC[6]; i = 0
while bt < BLACK - 0.03:
    up = 2 * key(bt) - 6 + (2 if bt > 59.4 else 0); lift = min(1, (bt - SC[6]) / 8)
    nb('bit', 60 + up + ARP2[i % 8], bt, 0.14 + 0.04 * lift, (i % 2 - 0.5) * 0.5, cut=q * 0.45)
    nb('bass', 36 + up + (7 if i % 4 == 3 else 0), bt, 0.4, 0, cut=q * 0.45)
    if i % 2 == 0: drum('note_bd', bt, 0.3)
    if i % 4 == 2: drum('note_snare', bt, 0.18)
    drum('note_hat', bt + q / 4, 0.04)
    bt += q / 2; i += 1
put(pad(BLACK - SC[6], [FQ(41), FQ(48), FQ(53), FQ(60)], 9), SC[6], 0.45, 0, MB)

# ---------- narration (light room reverb) + ducking ----------
rev = rng.standard_normal(int(0.5 * SR)) * np.exp(-np.arange(int(0.5 * SR)) / SR * 9); rev /= np.sqrt((rev ** 2).sum())
VO_T = json.load(open('audio/vo_t.json'))['t']   # = VO in web/vo_t.js (same generator)
assert VO_T == ev['vo'], 'VO_T out of sync with story.js'
voL = np.zeros(N); voR = np.zeros(N); duck = np.zeros(N)
for m, st in zip(vo, VO_T):
    v = load(f'audio/vo_{m["i"]:02d}.wav')
    sp = np.abs(v) > 0.02; v *= 0.14 / np.sqrt((v[sp] ** 2).mean())
    e = np.sqrt(lowpass(v * v, 1 / (0.06 * SR)) + 1e-9); v *= np.clip(0.14 / e, 0.5, 2.0) ** 0.5
    wet = np.convolve(v, rev)[:len(v) + int(0.35 * SR)] * 0.06
    put(v, st, 1.0, 0, (voL, voR)); put(wet, st, 1.0, -0.2, (voL, voR)); put(wet, st + 0.011, 1.0, 0.2, (voL, voR))
    i0, i1 = int(st * SR), min(N, int((st + m['dur']) * SR)); duck[i0:i1] = 1
duck = np.clip(lowpass(duck, 0.0015) * 1.15, 0, 1)
mus_g = 0.13 * (1 - 0.82 * duck)
sfx_g = 1 - 0.78 * duck
L = L * sfx_g + mL * mus_g + voL; R = R * sfx_g + mR * mus_g + voR
worst = 99
for m, st in zip(vo, VO_T):
    i0, i1 = int(st * SR), min(N, int((st + m['dur']) * SR))
    vr = np.sqrt((voL[i0:i1] ** 2).mean()); br = np.sqrt(((L - voL)[i0:i1] ** 2).mean()); db = 20 * np.log10(vr / max(br, 1e-9)); worst = min(worst, db)
    if db < 10: print(f'VO {m["i"]:2d}: voice over bed {db:+.1f} dB')
print('worst voice-over-bed', round(worst, 1), 'dB')

# hard cut to silence with the black (2 ms ramp so it doesn't click)
bi = int(BLACK * SR); r = int(0.002 * SR); ramp = np.linspace(1, 0, r)
for ch in (L, R): ch[bi - r:bi] *= ramp; ch[bi:] = 0
mix = np.stack([L, R], 1)
pk = np.abs(mix).max(); mix /= max(1.0, pk / 0.95)
sf.write('audio/mix.wav', mix.astype(np.float32), SR)
print('mix', round(len(mix) / SR, 2), 's, peak before limit', round(float(pk), 3))
