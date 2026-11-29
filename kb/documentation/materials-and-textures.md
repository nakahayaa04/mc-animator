# Materials and textures

## Rules
- All textures are vanilla PNGs extracted from the user's own jar: `%APPDATA%\.minecraft\versions\26.1\26.1.jar` (Python `zipfile`).
  **They are not in this ZIP** (Mojang copyright). Sounds: `assets/indexes/30.json` → `assets/objects/<hash>`, copied to `audio/mc/` with `/` → `_`
  (e.g. `mob_chicken_say1.ogg`).
- Load with `texFrom(img)`: `NearestFilter`, no mipmaps, `SRGBColorSpace`. Materials: `MeshLambertMaterial` (+ `alphaTest 0.5` for cutouts).
- Tints: grass `#91BD59`, foliage `#77AB2F`. Composite layers (grass side overlay, villager type/profession) on a canvas (`layer()`, `villagerTexture()`).
- Item props: extrude a 16×16 item sprite with `itemMesh(img)`. Non-vanilla items: draw pixel art with `pixelCanvas(rows, pal)` then extrude.
- Particles: `poof_atlas.png` = `generic_0..7` joined horizontally (64×8).

## Texture set in engine 3 (`web/tex/`, 112 entries)
Blocks: cobblestone, mossy_cobblestone, dirt, coarse_dirt, rooted_dirt, gravel, grass_block_side/_overlay/_top, dirt_path_side/_top, farmland(_moist),
stone, stone_bricks, smooth_stone(+slab_side), oak_planks, oak_log(+top), stripped_oak_log(+top), spruce_log(+top), spruce_planks, oak_leaves, glass,
glass_pane_top, bookshelf, hay_block_side/top, composter_side/top, lectern_*, bell_*, iron_block, coal_block, sea_lantern, glowstone, redstone_lamp(+on),
snow, concrete (black, blue, gray, light_gray, lime, red, white), wool (16 colours used: black … yellow), oak_door_bottom/top, oak_trapdoor, oak_fence,
cake_*, carved_pumpkin, pumpkin_side/top, cobweb, water_still, hanging_roots.
Plants: short_grass, dandelion, poppy, azure_bluet, oxeye_daisy, cornflower, oak_sapling, wheat_stage7.
Items: cooked_beef, bread, cookie, book, writable_book, paper, map, filled_map, glass_bottle, iron_ingot, shears, stick, string_item, torch, lantern,
candles (lit: plain, light_blue, red, yellow), glint.
Entities: chicken, cod, iron_golem, wandering_trader, villager/ (villager, type_plains, 9 professions), skins/ (8 player skins).
what-if-growing adds: grass_block_snow, packed_ice, parrot, spruce_leaves.

## Sounds in engine 3 (`audio/mc/`, 223 files)
Steps (grass, gravel, snow, stone, wood), dig_*, doors, bell, barrel, composter, lantern, chiseled bookshelf, books, villager/trader/golem/chicken/fish/sheep voices,
note blocks (banjo, bass, bd, bell, bit, cow_bell, didgeridoo, flute, guitar, harp, hat, icechime, pling, snare), random_* (pop, orb, levelup, break, explode,
eat, glass, anvil_land, click, door, fizz, chestopen, bowhit, wood_click), fireworks, damage, ui_toast_*, ambient cave.
Not vanilla (synthesized in mix.py): birds, record scratch, boing, slide whistle, whoosh, typing, siren, heli rotor, riser, ringing.

## Minecraft-accuracy notes
- **Water**: only a static `water_still` frame on a box (birthday fish tank). No animated strip, no flowing water (`water_flow`), no flow direction,
  no level-based height. Flowing water in a channel = NOT IMPLEMENTED (BUG-052, see `../bugs/KNOWN_ISSUES.md` for the suggested approach).
- **Bed**: growing builds a bed from boxes (oak_planks frame 0.2 + 3/16 legs, red_wool blanket, white_wool pillow). It is an approximation, not the
  vanilla bed entity model/texture (`entity/bed/red.png`, 9 px tall). No evidence of the "bed looks like a sea lantern" report in the available history (BUG-050).
- **Doors**: vanilla `oak_door_bottom/top` on 3/16-thick boxes with `alphaTest` + `DoubleSide`.
