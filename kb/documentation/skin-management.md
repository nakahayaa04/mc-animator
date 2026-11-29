# Skin management

All skins are in `../assets/player-skins/` (copied byte-identical from the user's root folder; md5 below). All are 64×64 modern layout.

| File | md5 (8) | Character / assignment | Arms | Face layout | Used in |
|---|---|---|---|---|---|
| `skin-utama.png` | c56c895d | **Main character** (NAR / narrator hero) | slim | `utama` | nobody-leaves (as `tex/skin.png`), birthday, went-outside, growing |
| `skin-hanss.png` | bfaf3926 | The user's own skin (mouth removed by the user) — hero of what-if-spinning; also KOOB in birthday | classic | `player` | what-if-spinning (as `tex/skin.png`), birthday (KOOB) |
| `wons.png` | d6ccf9cd | WONS (friend) | slim | `wons` | birthday |
| `elbat.png` | 368eccbc | ELBAT (stands beside Lana) | classic | `elbat` | birthday |
| `riah.png` | 718e7f3f | RIAH | slim | `riah` | birthday |
| `hsif.png` | 7a9b57c3 | HSIF (fish gift) | classic | `hsif` | birthday |
| `lana.png` | 21c8696f | LANA (birthday girl) | slim | `lana` | birthday |
| `paw.png` | 9a5ae3f4 | MOM (went-outside); edited by Claude from the user's Roblox reference photos **with approval** (2026-11-27) | slim | `paw` | went-outside |
| `koob.png` | 5dd69fbf | KOOB's intended skin — **never used in code** (birthday KOOB used `skin-hanss.png` by the user's instruction); no face layout yet | ? (run check_skin) | none | — |
Names are reversed words (elbat=table, hsif=fish, koob=book, wons=snow, riah=hair, lana, paw); assignments above come from `HEROES` in each story.js.

## Loading and assigning (engine 2/3)
```js
// story.js
export const HEROES = [
  { id: 'NAR', skin: 'skin-utama', slim: true, face: 'utama', place: narPlace, pose: carry(NAR_POSE), seed: 3, vis: () => true },
];
// main.js (already in the engine): skinCanvas(h.skin, h.face) loads web/tex/skins/<skin>.png onto a canvas, paints LAYOUTS[face].erase,
// then makePlayer(tex, h.slim) and makeFaceRig(rig, h.face).
```
Engine 1 / spinning load a single `web/tex/skin.png`.

## Compatibility
- UVs follow the standard skin rects; bendy limbs remap UVs per face, so any standard 64×64 skin works without editing.
- Slim skins must use `slim: true` (3 px arms) or the arm UVs shift. Check with `check_skin.mjs` (minecraft-story skill).
- Skins with a painted mouth conflict with the rig mouth → erase via layout `erase` (canvas only) or, with approval, edit the PNG.
- Hair on the hat layer covering brow rows → `browZ: 28`.

## Rules
Never create, recolor, or replace a skin without explicit approval. Hair recolor + quiff mesh at load time (`newHair()`, `quiffMesh()` in birthday main.js) is
the non-destructive option, still ask first.
