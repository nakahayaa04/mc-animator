# Rendering engine

Source: `../reference/source/engine3/web/main.js`, `world.js`; growing variant `../reference/source/what-if-growing-delta/web/main.js`.

## Initialization
1. `index.html` → `main.js` (module). Resolution: `RES` from `story.js`, overridden by URL `?w=&h=` (set by `RES=WxH` env in `render.js`).
2. Renderer/scene/camera/lights as in `../ENGINE_ARCHITECTURE.md` (ACES, sRGB, PCF soft shadows 4096, fog 70–260).
3. `build()` (async): load block textures (`loadBlockTextures`), skins (`skinCanvas` paints face erase rects onto a canvas), build `World`,
   rigs, props, precompute fx; then `window.READY` resolves after `renderFrame(0)`.

## World / block appearance (world.js)
- `World` = sparse `Map` of `"x,y,z" → block id`. `BLOCKS` table defines per-face textures (`all`/`top`/`bottom`/`side`), `cut` (cutout),
  `h` (partial height, slabs/paths), `selfCull` (glass).
- `build()` emits only faces whose neighbour is air or non-opaque, buckets geometry per texture, and bakes **vertex AO** with levels
  `[0.42, 0.62, 0.8, 1.0]` into vertex colours. Undersides at y ≤ −1 are skipped.
- Grass: `grass_block_top` tinted `#91BD59`, side overlay layered via `layer()`; foliage `#77AB2F`.
- `boxMesh(boxes, mat)` for non-grid geometry (stairs, ridges); `plants(list, T)` = cross-quads with the `PLANT_U` bend shader (wind and sway away from a centre).
- Props that must be exactly centred are separate meshes at exact coordinates (world blocks are locked to the grid).

## Sky and light looks
- Sky: shader gradient (day `top 0x5b8ee6 / mid 0x8db6f2 / hor 0xcfe2f7`), square sun/moon, stars, flat box clouds (y ≈ 110).
- Keyframed `sky_(t, dark)`: day → `GOLD` (hard cut to golden hour) → `DUSK`; `NIGHT` for party (birthday). `dark: 1` shots = interior (hemi ×0.4, sun ×0.5).
- Sun ≈ 52° elevation from south-east; shadow frustum ±30 follows the camera focus (`wide` shots enlarge it, growing scales it by hero height).
- Fill: per-shot point light on the camera; colour daylight `0xfff4e6`, dark interior `0xb8d0ff`, golden `0xffd6a8`.

## Post / overlay
- Motion blur: K subframes over a 0.5-frame shutter, accumulated additively into a `HalfFloatType` render target via `FramebufferTexture`.
  K per shot (`blur` field in growing, default 2; spinning: `K = round(rps·0.8)+1` up to 16).
- Output shader (growing): band glitch + RGB split (`glitch` uniform). Overlay: fade-in 0.4 s, vignette 0.22 (0.3 in space), grain, flash/flashbang.
- Hard cut: `t >= BLACK_AT` clears to black.

## Resolution & aspect
Default 9:16 1440×2560 (2K). 1080×1920 framing is identical for 9:16. 16:9 needs every camera re-framed (hfov much wider).
Particles (`Poofs`) size from frame height, so they stay consistent across resolutions.

## Performance (measured on RX 570, from kit notes)
- Still 2K ≈ 0.2–0.3 s. Video: ~0.1 s/frame without blur, up to ~1.5 s/frame at K=16.
- went-outside 60 s 2K = 1800 frames in 276 s; 44 s 2K with bendy ≈ 4 min.
- Optimizations present: face culling + AO baked once, `InstancedMesh` for cubes/decals/roof pieces, `bendRig` cache skips unchanged limbs,
  fx precomputed as closures, `Cubes.update(t, near)` skips particles at the lens, hidden stages not rendered.
- For > 60 s, render frame ranges (`render.js video part.mp4 f0 f1`) and concat.
