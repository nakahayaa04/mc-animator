# Debugging guide

| Need | Tool | Example [VERIFIED] |
|---|---|---|
| See a moment | stills + sheet | `node tools/render.js stills 3.2,3.6,4.0 && bash tools/sheet.sh 3` |
| Face / prop detail | crop the full-res still | `ffmpeg -i stills/s_3.20.jpg -vf crop=600:600:420:700 crop.jpg` |
| Positions / overlap | debug camera | `node tools/dbg.js "(t,C)=>({pos:[C.B()[0]+8,1.6,C.B()[2]],look:C.B(),fov:35})" 3.2 side` → `dbg/`; perpendicular to the motion |
| Hide trees for top views | flag | `window.HIDETREE=1` (in dbg camera code) |
| Numbers (hero pos, head, hand, cam) | `debugAt(t)` | printed by dbg.js; place props from `hands`/`head` |
| Audio timing | events | `node tools/render.js events` then inspect `audio/events.json` (steps, sfx, vo, curves) |
| VO loudness | mix report | `$PY tools/mix.py` → per-line "voice over bed" + worst |
| Syntax | node check | `node --input-type=module --check < web/main.js` |
| Page errors | render log | `[err]` / `[page]` lines printed by render.js |

Order of suspicion when something looks wrong: (1) story.js keys/time ranges, (2) `place()` returning a pivot/`baseY` mismatch, (3) shot camera
inside geometry, (4) stage visibility (`stageAt`), (5) carried pose fields, (6) cached `bendRig` (angle unchanged), (7) fx lists built at `build()` time
from old timings (restart the render after editing timing — everything is rebuilt on page load).
