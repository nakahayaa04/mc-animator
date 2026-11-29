# Engine capabilities & status matrix

Statuses only from source code + shipped renders (5 final MP4s checked with ffprobe). "PRODUCTION READY" = used in ≥ 2 shipped videos without open issues.

| Feature | Status | Project | Implementation | Limitations |
|---|---|---|---|---|
| Three.js Rendering | PRODUCTION READY | all 5 | r169 vendored, WebGLRenderer ACES/sRGB, PCF soft shadows 4096, World mesher + AO, Lambert materials | single GPU path tested (RX 570 ANGLE D3D11) |
| Remotion Integration | NOT IMPLEMENTED | — | none locally (only in the GitHub reference repo) | — |
| Player Rigging | PRODUCTION READY | all; smooth bendy since went-outside | `makePlayer` classic/slim, `bendRig` smooth-skin elbows/knees, `rHand`, thumb | 64×64 skins only; elbow ≤ 1.7 rad |
| Mob Rigging | WORKING | villager (all), chicken (spinning+), cod (birthday+), golem (went-outside+), parrot (growing) | vanilla geometry via `mcBox/pivot`, Actor controller | only 6 mob types; mobs not bendy; new mobs need hand-written rigs |
| Face Rigging | PRODUCTION READY | all | `face.js` quads: sclera/iris/lid/lash/brows/mouth/smile, conjugate gaze, blink, saccades, 9 layouts | front face only; per-skin layout needed |
| Collision System | PARTIALLY IMPLEMENTED | growing (OBB break); others authored | precomputed OBB-vs-block break times; authored paths; flat ground | no runtime collision, no actor-actor, no camera collision |
| Physics | PARTIALLY IMPLEMENTED | spinning+, growing | analytic ballistic particles/debris (gravity −24, ground stop); no rigid bodies | no physics engine |
| Camera Animation | PRODUCTION READY | all | SHOTS `cam(t, C)` with eased moves, handheld/impact shake, fov, pull-backs | no collision; manual checks |
| Water Animation | NOT IMPLEMENTED | (birthday static tank) | static `water_still` frame on a box | no flow, no frame animation |
| Item Animation | WORKING | spinning (steak, fork, plate), birthday (gifts popIn), went-outside (phone, grass tuft), growing (Earth, hotbar) | `itemMesh` extrusion, `pixelCanvas`, `rHand`/`hands()`, popIn | no Ominous Bottle; no generic jiggle system |
| Cinematic Lighting | PRODUCTION READY | all | sky phases (day/gold/dusk/night), sun shadow follow, per-shot fill, interior `dark`, door spill, flashbang, vignette/grain | Lambert only (no PBR) |
| Skin Mapping | PRODUCTION READY | all | box-UV with 0.01 inset; per-face UV remap on bendy limbs; erase rects on canvas | needs slim flag right |
| Video Export | PRODUCTION READY | all | Playwright frames → ffmpeg x264 CRF 16; mux.sh loudnorm −14 LUFS | 1 process, sequential frames |
| QA Validation | WORKING | all | stills + contact sheet, dbg.js, `events` checks, mix voice-over-bed report, ffprobe/ebur128 in mux.sh, `node --check` | manual visual review; no automated image tests |
| Motion blur | PRODUCTION READY | spinning+ | subframe accumulation HalfFloat RT | cost ∝ K |
| Voice-over pipeline | PRODUCTION READY | all (fx since spinning) | Kokoro → rubberband → vo_time (growing) | English voices only used |
| Multi-stage scale (log) | EXPERIMENTAL | growing | stages + `GROW` monotone log10 curve | one project |
| HUD / text overlays | EXPERIMENTAL | went-outside (toast), growing (height, hotbar, toast) | canvas textures in overlay scene | per-project code |
