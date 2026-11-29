# Kokoro am_adam VO: one wav per narration line in audio/raw/vo_XX.wav, durations in audio/raw/vo.json
# Script wording kept; ALL CAPS read as sentence case + "!" (Kokoro can spell caps as letters). Lines marked + are filler punchlines
# added to reach ~90 % voice fill; "Bro" reduced to 2 uses on user request.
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
LINES = [
 # S1
 "What if your body kept growing every second?", "Like, literally every second!", "You wake up six feet tall.", "Okay. Pretty cool.",
 "Wait... are your hands getting bigger?",                                         # +
 # S2
 "Then you're taller than your house.", "Bro can't even fit through the door!", "You try crouching.", "Your head is still in the roof!",
 "Sorry about the ceiling.",                                                       # +
 "The villagers start running.", "There goes the property value.",
 # S3
 "But you're still growing!", "Now you're taller than the mountains.", "Those mountains? Ankle height.",   # +
 "Clouds are spawning around your head.", "A bird lands on your nose.", "It thinks you're a new biome.",
 # S4
 "And things get really stupid.", "Your head just left the atmosphere.",           # +
 "You're bigger than the entire planet.", "Earth looks like a random inventory block.", "You pick it up.",
 "Eight billion people. One hand.",                                                # +
 "Congratulations! Planet owner!",
 # S5
 "But you're still growing!", "The Sun looks like a flashlight.", "Jupiter? A marble. Saturn? A donut.",
 "Pluto? Didn't even make the list.",                                              # +
 "You're bigger than the solar system!",
 # S6
 "And it gets worse.", "That's the Milky Way.", "A hundred billion stars.",        # +
 "And you're bigger than the whole thing!", "All those stars? Basically glitter.",
 "You could cross it in one step.",                                                # +
 "NASA just blocked your number.",
 # S7
 "But your body doesn't care.", "You're bigger than the observable universe.",
 "Ninety-three billion light-years. Not even close.",                              # +
 "Galaxies look like dust.", "Bro has outgrown reality!", "And he's still growing!",
 "Wait. He's looking at us.",                                                      # +
 "Someone uninstall this guy!"]
meta = []
for i, text in enumerate(LINES):
    s, sr = k.create(text, voice="am_adam", speed=1.0, lang="en-us")
    idx = np.where(np.abs(s) > 0.01)[0]
    s = s[max(0, idx[0] - int(0.03 * sr)): idx[-1] + int(0.12 * sr)]
    sf.write(f"audio/raw/vo_{i:02d}.wav", s, sr)   # raw; tools/vo_fx.py makes audio/vo_XX.wav
    meta.append({"i": i, "text": text, "dur": round(len(s) / sr, 3), "sr": sr})
json.dump(meta, open("audio/raw/vo.json", "w"), indent=1)
