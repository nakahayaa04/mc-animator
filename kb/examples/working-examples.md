# Working examples (shipped videos)

Contact sheets of each final video (1 frame/s): `final-sheets/<project>.jpg`.

| Project | Final | What to copy from it | Source in this ZIP |
|---|---|---|---|
| nobody-leaves | 1080×1920, 36.2 s, night horror | Actor walking/moods, doors with inner hinge, monster eyes, night sky, horror shot list | `../reference/source/nobody-leaves-engine1/story.js`, `anim.js` |
| what-if-spinning | 1080×1920, 48 s | rps curves (`makeRotation`), Spinner, tornado `funnel`, directed roof destruction, motion blur by rps, world spin | (not included; ideas in `../reference/original-docs/METODOLOGI.md` §5–§8) |
| birthday-backwards | 1440×2560, 44.4 s | 7 HEROES, `carry()`, popIn gifts, fish tank (cod + static water), note-block party, hard cut | (not included; engine 3 supersedes; see METODOLOGI §1b) |
| went-outside | 1440×2560, 60 s | **engine 3 baseline**: smooth bendy, golem police, interior props, real grass tuft, golden hour, flashbang | `../reference/source/engine3/` (story.js = this project) |
| what-if-growing | 1440×2560, 65.84 s | stages + log scale, foot plant, OBB house break, door, bed, parrot, HUD, VO auto-layout | `../reference/source/what-if-growing-delta/` |

## Minimal hero + shot (engine 3 style)
```js
const carry = keys => { let cur = {}; return keys.map(k => { const { dur, ...v } = k; cur = { ...cur, ...v }; return dur == null ? { ...cur } : { ...cur, dur }; }); };
const NAR_POSE = [ { t: 0, walk: 0 }, { t: 1.0, dur: 0.4, walk: 1, headY: 0.3 }, { t: 3.0, dur: 0.3, walk: 0, smile: 1, mouth: 0.4 } ];
const narPlace = t => ({ B: [0.5, 0, 6 - 1.6 * Math.min(Math.max(t - 1, 0), 2)], off: Math.PI, pL: [0, 0.75, 0] });   // walks north 3.2 blocks
export const HEROES = [{ id: 'NAR', skin: 'skin-utama', slim: true, face: 'utama', place: narPlace, pose: carry(NAR_POSE), seed: 3, vis: () => true }];
export const SHOTS = [{ t0: 0, t1: 4, shake: 0.05, fill: [0.5, 7],
  cam: (t, C) => { const B = C.B(); return { pos: [B[0] + 1.2, 1.7, B[2] - 5], look: [B[0], 1.3, B[2]], fov: 40 }; } }];
```
(Illustrative; the field names are the real ones from `spin.js`/`story.js`, but this exact snippet was not rendered.)
