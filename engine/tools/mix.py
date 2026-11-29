# Sound mix: Kokoro VO + vanilla Minecraft SFX + synthesized cartoon one-shots + note-block music in four moods
# (suspense comedy -> chaotic comedy -> emotional sunset -> sudden chiptune), ducked under the voice.
# Run from the project folder: python tools/mix.py -> audio/mix.wav (48 kHz stereo)
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import lfilter

SR = 48000
ev = json.load(open('audio/events.json'))
vo = json.load(open('audio/vo.json'))
END, GOLD, DUSK = ev['end'], ev['gold'], ev['dusk']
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
def chirp_bird(seed):
    g = np.random.default_rng(seed); n = g.integers(2, 5); out = []
    for _ in range(n):
        d = g.uniform(0.05, 0.12); x = k(d); f0 = g.uniform(2800, 4200); f1 = f0 * g.uniform(1.15, 1.5)
        out += [np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, len(x))) / SR) * np.sin(np.pi * x / d), np.zeros(int(g.uniform(0.03, 0.08) * SR))]
    return np.concatenate(out)
def key_click(seed):
    g = np.random.default_rng(seed); d = 0.03; x = k(d)
    return highpass(noise(d, seed), 0.35) * np.exp(-x * 160) * 0.6 + np.sin(2 * np.pi * g.uniform(1800, 2600) * x) * np.exp(-x * 220) * 0.4
def typing(d, rate=14, seed=0):
    out = np.zeros(int(d * SR)); g = np.random.default_rng(seed); tt = 0.0
    while tt < d - 0.05:
        c = key_click(int(g.integers(0, 1e6))) * g.uniform(0.5, 1.0); i = int(tt * SR); out[i:i + len(c)] += c[:len(out) - i]
        tt += g.exponential(1 / rate) + 0.012
    return out
def scratch(d=0.45):
    x = k(d); f = 300 + 900 * np.abs(np.sin(2 * np.pi * 3.2 * x)) ** 1.5 * (1 - x / d)
    s = 2 * (np.cumsum(f) / SR % 1) - 1; return lowpass(s + 0.4 * noise(d, 9), 0.35) * env(d, 0.005, 0.08) * 0.8
def ring(d=0.6):   # two-tone phone trill
    x = k(d); f = np.where((x * 18) % 2 < 1, 1300, 1600); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(d, 0.01, 0.05) * 0.5
def siren(d):
    x = k(d); f = 760 + 230 * np.sign(np.sin(2 * np.pi * x / 0.9)) ; f = lowpass(f.astype(float), 0.002)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR); s = np.tanh(2.2 * s) * 0.5 + 0.15 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return s * np.minimum(1, x / 0.8) * np.clip((d - x) / 0.6, 0, 1)
def heli(d):   # rotor: amplitude-modulated noise + low thump at blade rate
    x = k(d); bl = 14.6
    th = (0.5 + 0.5 * np.cos(2 * np.pi * bl * x)) ** 4
    s = lowpass(noise(d, 31), 0.05) * 3 * th + np.sin(2 * np.pi * 42 * x) * th * 0.6 + lowpass(noise(d, 32), 0.15) * 0.25
    return s * np.minimum(1, x / 1.5)
def skid(d=0.55):
    x = k(d); s = np.sin(2 * np.pi * np.cumsum(1900 - 700 * x / d + 140 * np.sin(2 * np.pi * 23 * x)) / SR)
    return (0.6 * s + 0.5 * lowpass(noise(d, 4), 0.2)) * env(d, 0.02, 0.15)
def riser(d):
    x = k(d); w = noise(d, 5); u = (x / d) ** 2; n = lowpass(w, 0.02) * (1 - u) + lowpass(w, 0.27) * u   # filter opens as it rises
    return (n * 2.5 + 0.35 * sweep(d, 110, 440, 2)) * (x / d) ** 2
def ringing(d=1.2, f=3100):
    x = k(d); return np.sin(2 * np.pi * f * x) * np.exp(-x * 2.2) * 0.25

# ---------- one-shots from the cue list ----------
lib = {
    'hurt': [V(f'damage_hit{i}') for i in (1, 2, 3)], 'click': [V('random_click')], 'creak': [V('dig_wood1', 0.55), V('dig_wood3', 0.5)],
    'lift': [V('dig_cloth2')], 'handle': [V('random_wood_click', 0.9)], 'dooropen': [V('block_wooden_door_open1')], 'slap': [V('dig_wood2', 1.2)],
    'achievement': [V('ui_toast_challenge_complete')], 'rustle': [V('step_grass2', 1.25), V('dig_grass1', 1.4)], 'golemland': [V('mob_irongolem_hit1'), V('mob_irongolem_hit2')],
}
# per-cue trims so the voice stays >= +9 dB over everything (measured with the voice-over-bed print below)
TRIM = {'impact': 0.5, 'flashbang': 0.35, 'siren': 0.5, 'heli': 0.45, 'airtype': 0.5, 'achievement': 0.65, 'wifi': 0.32, 'zoom': 0.5, 'skid': 0.6,
        'xp': 0.55, 'ring': 0.65, 'dial': 0.6, 'golemland': 0.7, 'scratch': 0.8, 'powerdown': 0.6, 'zap': 0.6, 'gasp': 0.7, 'dooropen': 0.8}
for e in ev['sfx']:
    kd, at, g, pan, d = e['k'], e['t'], e.get('g', 1), e.get('pan', 0), e.get('dur', 1)
    g *= TRIM.get(kd, 1.0)
    if kd in lib: put(lib[kd][rng.integers(0, len(lib[kd]))], at, g * 0.8, pan)
    if kd == 'typing': put(typing(d, 15, int(at * 10)), at, g * 0.9, -0.1)
    elif kd == 'airtype': put(typing(d, 20, 77), at, g * 0.9, 0.1); put(slide(0.2, 900, 1600), at + d - 0.1, g * 0.15)
    elif kd == 'powerdown': put(sweep(0.9, 900, 40, 0.5) * np.exp(-k(0.9) * 3) * 0.5, at, g); put(thud(0.4, 60), at, g * 0.6)
    elif kd == 'zap': put(highpass(noise(0.25, 3), 0.3) * (np.abs(np.sin(2 * np.pi * 40 * k(0.25))) > 0.7) * np.exp(-k(0.25) * 8) * 0.4, at, g); put(V('random_fizz'), at, g * 0.5)
    elif kd == 'roll': put(lowpass(noise(0.35, 6), 0.03) * 2.5 * env(0.35, 0.02, 0.1), at, g); put(whoosh(0.25, 300, 1200, 7), at, g * 0.4)
    elif kd == 'beep': put(np.sin(2 * np.pi * 1250 * k(0.07)) * 0.3, at, g); put(np.sin(2 * np.pi * 620 * k(0.18)) * 0.3 * env(0.18), at + 0.32, g)
    elif kd == 'cricket':
        for j in range(3): put(np.sin(2 * np.pi * 4600 * k(0.09)) * (np.sin(2 * np.pi * 55 * k(0.09)) > 0) * 0.25, at + j * 0.24, g, 0.4)
    elif kd == 'plug': put(V('random_wood_click', 1.6), at, g * 0.7); put(V('dig_cloth1', 1.3), at + 0.02, g * 0.3)
    elif kd == 'blow': put(lowpass(noise(0.55, 8), 0.12) * 1.8 * np.sin(np.pi * k(0.55) / 0.55) ** 0.5, at, g); put(V('dig_gravel2', 1.2), at + 0.1, g * 0.25)
    elif kd == 'riser': put(riser(d), at, g * 0.5)
    elif kd == 'impact': put(thud(1.2, 38) * 1.2, at, g); put(V('random_explode2', 0.6), at, g * 0.35); put(lowpass(noise(1.0, 9), 0.02) * 3 * np.exp(-k(1.0) * 3), at, g * 0.6)
    elif kd == 'flashbang': put(ringing(1.6, 3150), at + 0.05, g)
    elif kd == 'scream':
        for j, (nm, r, p) in enumerate([('mob_villager_hit1', 1.35, -0.4), ('mob_villager_no2', 1.5, 0.3), ('mob_villager_hit3', 1.25, 0.1), ('mob_villager_death', 1.4, -0.2), ('mob_chicken_hurt1', 1.0, 0.5)]):
            put(V(nm, r), at + j * 0.06, g * 0.75, p)
    elif kd == 'whip': put(whoosh(0.22, 600, 4000, int(at * 7)), at - 0.06, g * 0.6, pan)
    elif kd == 'bookdrop': put(thud(0.3, 110), at, g * 0.7); put(V('item_book_close_put1'), at, g * 0.8)
    elif kd == 'herobrine': put(V('ambient_cave_cave13', 0.8)[:int(1.4 * SR)] * env(1.4, 0.02, 0.4), at, g * 0.9); put(sweep(0.6, 220, 207, 1) * env(0.6, 0.01, 0.3) * 0.25, at, g)
    elif kd == 'grassboom': put(V('dig_grass2', 0.6), at, g); put(thud(0.8, 45), at, g * 0.9); put(V('step_grass3', 0.7), at, g * 0.6)
    elif kd == 'xp':
        for j in range(8): put(V('random_orb', 0.9 + j * 0.12), at + j * 0.08, g * 0.35, (j % 3 - 1) * 0.3)
    elif kd == 'scratch': put(scratch(), at, g * 0.9)
    elif kd == 'gasp': put(slide(0.25, 700, 1500), at, g * 0.15); put(V('mob_wandering_trader_no2', 1.4), at, g * 0.3, 0.3)
    elif kd == 'appear': put(V('random_pop', 1.25), at, g * 0.7, pan); put(V('random_orb', 1.4), at + 0.02, g * 0.25, pan)
    elif kd == 'dial':
        for j in range(6): put(V('note_bit', 2 ** ((j * 5 % 12) / 12)) [:int(0.08 * SR)], at + j * 0.09, g * 0.5)
    elif kd == 'ring': put(ring(0.55), at, g); put(ring(0.55), at + 0.75, g * 0.8)
    elif kd == 'grumble': put(V('mob_villager_no1', 0.8), at, g); put(V('mob_villager_idle2', 0.75), at + 0.25, g * 0.7)
    elif kd == 'panic':
        for j in range(5): put(V(f'mob_villager_hit{1 + j % 4}', 1.3 + 0.05 * j), at + j * 0.22, g * 0.6, (j % 3 - 1) * 0.4)
    elif kd == 'sob':
        for j in range(3): put(V('mob_villager_idle1', 0.7)[:int(0.35 * SR)] * env(0.35), at + j * 0.3, g * 0.6)
    elif kd == 'siren': put(siren(d), at, g * 0.45, 0.25)
    elif kd == 'skid': put(skid(), at, g * 0.45, 0.2)
    elif kd == 'golemland': put(thud(0.6, 40), at, g); put(V('random_anvil_land', 0.6), at, g * 0.12)
    elif kd == "heli": put(heli(d), at, g * 0.35, -0.1)
    elif kd == 'wifi':
        for j, f in enumerate([523.3, 659.3, 784.0, 1046.5]): put(V('note_pling', f / 369.99), at + j * 0.09, g * 0.55, (j - 1.5) * 0.2)
        put(V('random_levelup', 1.2), at + 0.32, g * 0.35)
    elif kd == 'zoom': put(whoosh(0.7, 200, 3200, 33), at - 0.1, g * 0.7)
    elif kd == 'slam': put(V('block_wooden_door_close2', 0.85), at, g); put(thud(0.6, 55), at, g * 0.9); put(V('random_explode3', 1.3), at, g * 0.12)

# ---------- footsteps (from the sim) ----------
gs = [V(f'step_grass{i}') for i in range(1, 7)]; ws = [V(f'step_wood{i}') for i in range(1, 7)]; gw = [V(f'mob_irongolem_walk{i}') for i in range(1, 5)]
for s in ev['steps']:
    inside = -8 < s['x'] < 1 and -4 < s['z'] < 5
    if s.get('kind') == 'golem': put(gw[rng.integers(0, 4)], s['t'], 0.22)
    else: put((ws if inside else gs)[rng.integers(0, 6)], s['t'], (0.18 if s.get('run') else 0.14) * rng.uniform(0.85, 1.1), float(np.clip((s['x'] - 2) * 0.04, -0.5, 0.5)))

# ---------- ambience: birds outside by day (quieter at golden hour); none inside ----------
OUTSIDE = [(0.0, 2.0), (18.05, 54.02), (54.86, 58.5)]
for a, b in OUTSIDE:
    bt = a + 0.1
    while bt < b - 0.3:
        put(chirp_bird(int(bt * 100)), bt, 0.04 if bt < GOLD else 0.022, rng.uniform(-0.7, 0.7)); bt += rng.uniform(0.6, 1.5)
put(lowpass(noise(2.2, 77), 0.01) * 0.5 * env(2.2, 0.3, 0.6), 57.6, 0.4)   # evening breeze under the ending

# ---------- music (own buffer, ducked under the voice) ----------
mL = np.zeros(N); mR = np.zeros(N); MB = (mL, mR)
FQ = lambda n: 440.0 * 2 ** ((n - 69) / 12)          # midi -> Hz
inst = {'harp': ('note_harp', 369.99), 'bass': ('note_bass', 92.5), 'bit': ('note_bit', 369.99), 'banjo': ('note_banjo', 369.99), 'bell': ('note_bell', 739.99),
        'flute': ('note_flute', 739.99), 'guitar': ('note_guitar', 185.0), 'pling': ('note_pling', 369.99), 'cow': ('note_cow_bell', 739.99)}
def nb(name, midi, at, g, pan=0.0, cut=None):
    f, ref = inst[name]; s = V(f, FQ(midi) / ref)
    if cut:
        s = s[:int(cut * SR)]; x = np.arange(len(s)) / SR; d = len(s) / SR; r = min(0.05, cut / 3)
        s = s * np.minimum(1, x / 0.002) * np.clip((d - x) / r, 0, 1)
    put(s, at, g, pan, MB)
def drum(name, at, g, pan=0.0): put(V(name), at, g, pan, MB)

# A) 0.3-7.52 suspense comedy: sneaky pizzicato bass walk + bit stabs (C minor, 104 bpm); dies with the monitors
q = 60 / 104; bt = 0.3; i = 0
walk = [36, 39, 43, 42, 41, 39, 38, 35]
while bt < 7.5:
    nb('bass', walk[i % 8], bt, 0.55, -0.1, cut=q * 0.7)
    if i % 2 == 1: nb('bit', [60, 63, 67, 66][(i // 2) % 4], bt, 0.16, 0.25, cut=0.09)
    if i % 4 == 0: drum('note_hat', bt, 0.05)
    bt += q / 2 if i % 8 in (6, 7) else q; i += 1
# A2) 10.4-18.2 tension: low ostinato in eighths, rising every bar, snare roll into the door; stops on the flash
q = 60 / 112; bt = 10.45; i = 0
while bt < 18.18:
    bar = int((bt - 10.45) / (q * 4)); base = 36 + min(bar, 4)
    nb('bass', base if i % 2 == 0 else base + 7, bt, 0.45 + 0.04 * bar, 0, cut=q * 0.45)
    if i % 8 == 0: drum('note_bd', bt, 0.3)
    if bt > 16.9: drum('note_snare', bt, 0.08 + 0.1 * (bt - 16.9))
    bt += q / 2 if bt < 16.9 else q / 4; i += 1
# B) 19.75-47.16 chaotic comedy: 150 bpm banjo/bell melody, bass bounce, drums; +2 semitones when the police land;
#    record-scratch dropout 32.5-33.0
q = 60 / 150; bt = 19.75; i = 0
CH = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]
MEL = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 72, 71, 67, 69, 71]
while bt < GOLD - 0.02:
    up = 2 if bt > 42.9 else 0; c = CH[(i // 8) % 4]
    if not (32.5 <= bt < 33.0):
        if i % 2 == 0: nb('bass', c[0] - 12 + up + (7 if i % 4 == 2 else 0), bt, 0.5, -0.15, cut=q * 0.8)
        nb('banjo', MEL[i % 16] + up, bt, 0.2, 0.2, cut=q * 0.9)
        if i % 4 == 2: nb('bell', c[(i // 4) % 3] + 24 + up, bt, 0.06, 0.35)
        drum('note_hat', bt + q / 2, 0.05, 0.2)
        if i % 4 == 0: drum('note_bd', bt, 0.32)
        if i % 4 == 2: drum('note_snare', bt, 0.16)
        if bt > 42.9 and i % 2 == 1: nb('cow', 84 + up, bt, 0.04, -0.3, cut=0.08)
    bt += q; i += 1
# C) 47.3-53.6 emotional sunset: slow harp arpeggios + flute line, warm and quiet; cut to silence before "Until..."
q = 60 / 72; bt = 47.3; i = 0
PROG = [[53, 57, 60, 64], [48, 52, 55, 59], [50, 53, 57, 60], [45, 48, 52, 55]]
FL = [(76, 2), (74, 1), (72, 1), (69, 2), (71, 1), (72, 1), (74, 2)]
while bt < 53.55:
    ch = PROG[(i // 8) % 4]; nb('harp', ch[i % 4] + (12 if i % 8 >= 4 else 0), bt, 0.26, (i % 4 - 1.5) * 0.15)
    if i % 8 == 0: nb('bass', ch[0] - 12, bt, 0.35, 0)
    bt += q / 2; i += 1
ft = 48.2
for n, d in FL:
    if ft > 53.4: break
    nb('flute', n, ft, 0.18, 0.1, cut=min(d * q * 0.95, 53.55 - ft)); ft += d * q
# D) 54.07-END sudden chiptune: the Wi-Fi is back, 172 bpm bit + bass + drums, fades with the picture
q = 60 / 172; bt = 54.1; i = 0
CHIP = [72, 76, 79, 84, 79, 76, 74, 77, 81, 86, 81, 77]
while bt < END - 0.05:
    fade = 1 - max(0, (bt - 57.45) / (END - 57.45)) * 0.75
    nb('bit', CHIP[i % 12], bt, 0.2 * fade, 0.2, cut=q * 0.8)
    if i % 2 == 0: nb('bass', [36, 36, 41, 43][(i // 8) % 4], bt, 0.45 * fade, -0.1, cut=q * 1.5)
    if i % 4 == 0: drum('note_bd', bt, 0.3 * fade)
    if i % 4 == 2: drum('note_snare', bt, 0.14 * fade)
    bt += q; i += 1

# ---------- narration (light room reverb) + ducking ----------
rev = rng.standard_normal(int(0.5 * SR)) * np.exp(-np.arange(int(0.5 * SR)) / SR * 9); rev /= np.sqrt((rev ** 2).sum())
VO_T = [0.25, 2.14, 6.29, 7.95, 10.62, 12.24, 15.67, 17.14, 19.91, 22.42, 25.72, 29.72, 31.47, 35.86, 40.45, 42.88, 45.47, 47.46, 49.59, 53.08, 54.07, 55.42, 57.33]   # = VO in web/story.js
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
    print(f'VO {m["i"]:2d}: voice over bed {db:+.1f} dB')
print('worst voice-over-bed', round(worst, 1), 'dB')

# fade out with the picture
fi = int(ev['fade'][0] * SR); fo = np.clip(1 - (t[fi:] - ev['fade'][0]) / (END - ev['fade'][0]), 0, 1) ** 1.5; L[fi:] *= fo; R[fi:] *= fo
mix = np.stack([L, R], 1)
pk = np.abs(mix).max(); mix /= max(1.0, pk / 0.95)
sf.write('audio/mix.wav', mix.astype(np.float32), SR)
print('mix', round(len(mix) / SR, 2), 's, peak before limit', round(float(pk), 3))
