# Engine architecture (engine 3 / what-if-growing, verified from source)

## Folder layout of a project
```
<project>/
  web/index.html          canvas#c + <script type=module src=main.js>
  web/main.js             renderer, sky, lights, build(), props, setTime(t), motion blur, overlay/HUD, window API for Playwright
  web/story.js            THE story file: RES/FPS/END, stages, HEROES, Actor CAST, place(t), pose keys, SHOTS, SFX, VO
  web/rig.js              makePlayer / makeVillager / makeChicken / makeCod / makeGolem / makeParrot, bendRig()
  web/face.js             LAYOUTS per skin, makeFaceRig(), eraseVanilla(), blinkTrack()
  web/anim.js             makeTrack (Hermite), makeBlend (smoothstep keys), Actor (NPC sim)
  web/spin.js             monotone(), makeRotation() (rps curve -> angle), POSE_FIELDS, Spinner (hero controller), Chicken
  web/fx.js               analytic particles: ballistic, burst, funnel, pulled, Cubes, Poofs, puff, itemMesh, pixelCanvas, speedRings
  web/world.js            loadImg/texFrom/layer, BLOCKS table, World (voxel mesher + AO), boxMesh, plants() + PLANT_U bend shader
  web/vendor/three.module.js   three.js r169
  web/tex/                vanilla textures from the user's jar (+ tex/skins/*.png, tex/villager/*)
  audio/mc/               vanilla .ogg (names = asset path with / -> _)
  tools/render.js         Playwright driver: stills | events | video
  tools/dbg.js            debug camera stills -> dbg/
  tools/vo.py, vo_fx.py, (vo_time.py), mix.py, mux.sh, sheet.sh, (samples.py)
```

## Data flow: scene → final video
```
story.js ─┐
          ├─ main.js build(): load textures/skins → World.build() meshes → rigs (+face rigs) → props → fx lists (precomputed)
          │
render.js ── chromium(file://web/index.html?w&h) ── waits window.READY
          ├─ stills t1,t2..   → renderFrame(round(t*30)) → canvas.toDataURL jpeg q0.9 → stills/s_<t>.jpg
          ├─ events           → collectEvents() → audio/events.json (steps, sfx, vo, curves, breaks, end, black)
          └─ video out f0 f1  → renderFrame(f) → jpeg q0.95 → ffmpeg image2pipe mjpeg → libx264 crf16 slow yuv420p 30fps
renderFrame(f): t=f/FPS; t>=BLACK_AT → black; else K subframes (shutter 0.5 frame) setTime(t±) → render → copyFramebufferToTexture
                → additive into HalfFloat RT (weight 1/K) → output shader (glitch/RGB split) → overlay scene (fade, vignette, grain, flash) → HUD
setTime(t): stage visibility → simTo(t) Actors → actor.apply(t) → heroApply(t) (Spinner pose, scale, foot plant) → propsAt(t)
            → shot = SHOTS.find(t0<=t<t1) → cam(t, ctx) → shake/handheld → sun/shadow frustum follows focus → fill light → fx.update
Audio: vo.py → vo_fx.py → (vo_time.py) → render.js events → mix.py (asserts VO timing vs events.json) → mix.wav → mux.sh → final MP4
```

## Renderer configuration (main.js)
- `WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })`
- `shadowMap.enabled`, `PCFSoftShadowMap`, shadow map 4096, `outputColorSpace = SRGBColorSpace`, `toneMapping = ACESFilmicToneMapping` (exposure 1.0–1.05).
- `scene.fog = Fog(0xc6dcf5, 70, 260)`; `PerspectiveCamera(45, W/H, 0.03, 2500)` (fov/near/far overridden per shot).
- Lights: `HemisphereLight(0xcfe3ff, 0x8c7a5c, 1.15)`, sun `DirectionalLight(0xfff2dc, 2.5)` with shadow camera re-fitted to the shot focus each frame,
  camera-attached `camLight`, per-shot point `fill: [intensity, distance]`.
- Materials: `MeshLambertMaterial` everywhere (nearest filtering, `alphaTest 0.5` for cutouts; overlay skin layer `DoubleSide`).

## Object hierarchy
- Engine 1–2: `scene` → world meshes, actors' `rig.root`, hero `Spinner.outer → spinG (yaw) → tiltG (tilt) → rig.root → model (y 1.5) → parts`.
- what-if-spinning: `worldPivot` (at the twist point) → `worldRoot` (−CP) → terrain, plants, props, fx. Hero, camera, sky stay outside; `cloudPivot` separate.
- what-if-growing: one `THREE.Group` per **stage** in `G` (`V` village, `M` mountains, `E` Earth, `SS` solar system, `G` galaxy, `U` universe;
  `STAGES = ['V','V','M','E','SS','G','U']` indexed by scene cut `SC`); `setTime` shows only the current stage. The hero `outer` is scaled about the feet by `heroScale(t)`.
- Rig parts are `THREE.Group` pivots at vanilla pivot points; meshes are children offset so the pivot sits at the joint (see `documentation/rigging-system.md`).

## Time model
- Hero (Spinner), camera, fx, props: pure functions of t.
- Actors: fixed-step deterministic sim (`DT`, `simTo`) with re-sim from 0 when time goes back.
- Rotations/scales from tables: `makeRotation` integrates the rps curve on a 1/1200 s table; `monotone()` Fritsch–Carlson cubic for curves without overshoot.

## Window API (used by tools)
`READY` (promise), `RES {W,H}`, `TOTAL_FRAMES`, `renderFrame(f)`, `grab(q)`, `collectEvents()`, `debugAt(t)`, debug overrides `CAMO(t,ctx)` (camera) and `HIDETREE`.

## Engine generations
| Gen | Project | Adds |
|---|---|---|
| 1 | nobody-leaves | World mesher+AO, player/villager rigs, Actor, face rig, doors, night sky, fixed 1080×1920 |
| 1.5 | what-if-spinning | `RES`, spin.js (Spinner, makeRotation), fx.js, motion blur, worldPivot, dbg.js, vo_fx.py |
| 2 | birthday-backwards | HEROES multi-player, split bendy limbs, per-skin LAYOUTS, carry(), popIn, cod, night party, note-block song |
| 3 | went-outside = KIT | smooth-skin bendRig, rLegX/lLegX/rKneeX, golem, trader, GOLD/DUSK sky, fill light, flashbang, hiddenAt, TRIM map, 60 s default |
| 3+ | what-if-growing | stages + log scale, foot plant, OBB house break, hinged HOME door, bed, parrot, HUD (height, hotbar, toast), glitch, vo_time.py |

Deep docs: `documentation/rendering-engine.md`, `documentation/animation-engine.md`, `documentation/rigging-system.md`.
