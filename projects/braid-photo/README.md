# THE BRAID IS THAT PHOTO (25.8 s, 1440x2560, 30 fps)
Story files on top of engine 3 (`engine/`). Copy `engine/` with `new-video.sh`, then drop these files in.
Not committed (copyright / Mojang / user assets): `web/tex/skins/astro.png` (user skin), `web/tex/font/ascii.png` (from client.jar),
`audio/ref.wav` (reference video audio), renders.
New: braid chain (gravity + zero-g), blocky procedural Earth + atmosphere, Minecraft-font speech bubble, DoF (gather + near-field dilation), whip/zoom blur on beat cuts.
Pipeline: `python tools/lips.py` -> `node tools/render.js video silent.mp4` -> `bash tools/mux.sh`.
