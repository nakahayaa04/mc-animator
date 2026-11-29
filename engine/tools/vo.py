# Kokoro am_adam VO: one wav per narration line in audio/raw/vo_XX.wav, durations in audio/raw/vo.json (script wording exact)
import sys, os, json, shutil, tempfile, numpy as np, soundfile as sf, espeakng_loader
from kokoro_onnx import Kokoro, EspeakConfig
kit = sys.argv[1]
data = espeakng_loader.get_data_path()
if len(data) > 100:  # espeak-ng breaks on long data paths
    short = os.path.join(tempfile.gettempdir(), "kokoro-espeak-ng-data")
    if not os.path.exists(os.path.join(short, "phontab")):
        shutil.rmtree(short, ignore_errors=True); shutil.copytree(data, short)
    data = short
k = Kokoro(os.path.join(kit, "models/kokoro-v1.0.onnx"), os.path.join(kit, "models/voices-v1.0.bin"),
           espeak_config=EspeakConfig(lib_path=espeakng_loader.get_library_path(), data_path=data))
LINES = ["What if your homie actually went outside?",
         "Bro hasn't touched grass since March. Not even in Minecraft. His chair has a permanent butt print.",
         "But one day... the Wi-Fi dies.",
         "Bro just lost connection... to his entire personality.",
         "He restarts the router. Nothing.",
         "He checks the cables. Still nothing. He even blows on it like a game cartridge.",
         "So he does the unthinkable...",
         "He opens the front door. For the first time in two hundred days.",
         "The sun! His eyes are taking four damage per second!",
         "His neighbors start screaming. They thought he was a myth. Like Herobrine, but paler.",
         "He tries walking on grass. Bro thinks it's a new biome! He's checking for a loading screen.",
         "Grass touched. Achievement unlocked.",
         "A random guy says, hey! He panics, and types L O L in real life. No keyboard. Just vibes.",
         "His mom sees him outside and immediately calls the entire family. Even the cousins she doesn't like.",
         "His friends report him missing. Last seen... online.",
         "The police arrive. A helicopter starts circling above him.",
         "All this, because one guy went outside.",
         "And then... he sees his first sunset in years.",
         "Beautiful. Peaceful. Life-changing. He might even... go outside again tomorrow.",
         "Until...",
         "The Wi-Fi is back!",
         "He doesn't say goodbye. He just vanishes.",
         "His neighbors haven't seen him since."]
meta = []
for i, text in enumerate(LINES):
    s, sr = k.create(text, voice="am_adam", speed=1.0, lang="en-us")
    idx = np.where(np.abs(s) > 0.01)[0]
    s = s[max(0, idx[0] - int(0.03 * sr)): idx[-1] + int(0.12 * sr)]
    sf.write(f"audio/raw/vo_{i:02d}.wav", s, sr)   # raw; tools/vo_fx.py makes audio/vo_XX.wav
    meta.append({"i": i, "text": text, "dur": round(len(s) / sr, 3), "sr": sr})
json.dump(meta, open("audio/raw/vo.json", "w"), indent=1)
for m in meta: print(m)
