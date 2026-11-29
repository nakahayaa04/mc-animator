# Voice audition: scene 1-2 + one cosmic punchline per voice -> audio/samples/sample_<voice>_raw.wav and _fx.wav
# fx = same pipeline as tools/vo_fx.py (inner pauses squeezed, Stretch 80 %, Pitch +3)
import sys, os, shutil, tempfile, subprocess, numpy as np, soundfile as sf, espeakng_loader
from kokoro_onnx import Kokoro, EspeakConfig
sys.path.insert(0, os.path.dirname(__file__))
kit = sys.argv[1]
data = espeakng_loader.get_data_path()
if len(data) > 100:  # espeak-ng breaks on long data paths
    short = os.path.join(tempfile.gettempdir(), "kokoro-espeak-ng-data")
    if not os.path.exists(os.path.join(short, "phontab")):
        shutil.rmtree(short, ignore_errors=True); shutil.copytree(data, short)
    data = short
k = Kokoro(os.path.join(kit, "models/kokoro-v1.0.onnx"), os.path.join(kit, "models/voices-v1.0.bin"),
           espeak_config=EspeakConfig(lib_path=espeakng_loader.get_library_path(), data_path=data))
LINES = ["What if your body kept growing every second?", "Like, literally EVERY SECOND.", "You wake up six feet tall.", "Okay. Pretty cool.",
         "Then you're taller than your house.", "BRO CAN'T EVEN FIT THROUGH THE DOOR.", "BRO HAS OUTGROWN REALITY.", "SOMEONE UNINSTALL THIS GUY."]
for voice in sys.argv[2:]:
    out = []
    for l in LINES:
        s, sr = k.create(l, voice=voice, speed=1.0, lang="en-gb" if voice[0] == "b" else "en-us")
        idx = np.where(np.abs(s) > 0.01)[0]; s = s[max(0, idx[0] - int(0.03 * sr)): idx[-1] + int(0.12 * sr)]
        out += [s, np.zeros(int(0.18 * sr), dtype=s.dtype)]
    raw = f"audio/samples/sample_{voice}_raw.wav"; sf.write(raw, np.concatenate(out), sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f"rubberband=tempo={1 / 0.8:.6f}:pitch={2 ** (3 / 12):.6f}:pitchq=quality:transients=crisp",
                    f"audio/samples/sample_{voice}_fx.wav"], check=True)
    print(voice, 'raw', round(sum(len(o) for o in out) / sr, 2), 's')
