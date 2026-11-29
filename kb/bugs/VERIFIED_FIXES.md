# Verified fixes (quick lookup)

Label `VERIFIED` = in source + shipped render + no repeat complaint (see `BUG_DATABASE.md` for the full rows).

| Problem | Fix to apply | Code |
|---|---|---|
| Joint gaps / colliding elbows & knees | smooth-skin `bendRig`, elbow ≤ 1.7 | `rig.js bendyLimb/bendRig`, `spin.js` clamp |
| Feet float/sink | flat action ground + foot plant in `heroApply`; terrain floor function for big stages | growing `main.js heroApply`, `story.js MTN_FLOOR_Y` |
| Arms dropping / always sitting | `carry(keys)`; `sit` via `place().pose` | `story.js` |
| Cross-eye | conjugate iris shift | `face.js update()` |
| Double mouth | erase skin mouth, rig line mouth | `face.js LAYOUTS.erase`, `skinCanvas` |
| Laugh looks angry | tilt 0, brow 0.55, lid 0.5, smile 1 | pose keys |
| Door through wall | inner-corner hinge, swing into house, easeOutCubic/smoother, opener ≤ 2 blocks | nobody-leaves `story.js`, growing `DOOR` |
| Giant passes through house | precomputed whole-body OBB break times + debris + break SFX | growing `main.js build()` + `collectEvents` |
| Camera inside geometry | bbox / atmosphere / cloud checks, high static-pan, lock-off pull-back | `story.js SHOTS` |
| Subject outside frame | hfov angle check (±11.5° at fov 40) | — |
| Dark skin unreadable | per-shot `fill` | `SHOTS[].fill` |
| VO buried | `TRIM` map + ducking, ≥ +9 dB | `mix.py` |
| VO empty | punchlines to 85–90 % fill; `vo_time.py` layout | `vo.py`, `vo_time.py` |
| Party music noise | note-block melody, no crowd bed | birthday `mix.py` |
| mix.py filter crash | two static lowpasses crossfaded | kit `mix.py riser()` |
| Playwright not found | set `NODE_PATH` | shell |

Experimental (worked once, not generalized): flashbang overlay, glitch overlay, log pull-back across stages, parrot rig, height HUD.
