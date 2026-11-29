# Bug-fix examples (before → after)

## 1. Joint "colliding" (BUG-001, went-outside)
Before (engine 2): each limb = upper 6 px slice + lower 6 px slice + 3 px `joint` box rotated by half the bend → visible gap outside and stair steps inside.
Two attempts failed (bigger joint; joint inset on the base layer). After: one subdivided box per layer + `bendRig` vertex deform (see
`animation-examples.md`). Verification: still close-ups of elbows/knees at max bend from the side and front.

## 2. Giant walks through the house (BUG-037, what-if-growing)
Before: hero path crossed the HOME house; meshes intersected. After: an offline pass (scene 2, 1/60 s) poses the hero with the render function,
tests every HOME block/stair/ridge/door centre against each body mesh's expanded local bounding box (`0.45/scale`), stores the first hit time;
at that time the instance matrix is set to zero scale and debris (`ballistic`, 30 % kept on ground) + `puff` spawn; `collectEvents` groups hits within
0.12 s into `break` SFX with gain `min(1, 0.35 + 0.08·n)`. Code: `../reference/source/what-if-growing-delta/web/main.js` (search "can't be walked through").

## 3. Door glitch + actor too far (BUG-031, nobody-leaves)
Before: hinge on the outer side → the opening panel swept into the neighbouring wall block; the player stopped > 2 blocks away.
After: hinge at the inner corner (`4+3/16` right side, `-3-3/16` left side), opening ±90° into the house with easeOutCubic 0.5 s, player blocking moved
next to the door and facing it. Code: `../reference/source/nobody-leaves-engine1/story.js` (line with "hinge on the inner corner").

## 4. Cross-eye (BUG-013, nobody-leaves)
Before: each iris had its own default offset and was clamped separately → one eye hit the edge while the other kept moving.
After: `travel = (e.w − iw)/2; ox = travel + clamp(gaze)·travel` for both eyes (`face.js`).

## 5. VO buried (BUG-040)
Before: worst voice-over-bed +2.4 dB (ending), +3.9 dB (takeoff). After: per-cue `TRIM` gains, ducking `music 0.12·(1−0.75·duck)`, bed `1−0.7·duck`,
VO RMS 0.14 + soft-word lift ≤ +6 dB → worst ≥ +9 dB, then `mux.sh` −14 LUFS.

## 6. Shaky mountain shot (BUG-029, what-if-growing)
Before: moving camera during a fast scale change → terrain looked glitchy ("ankle height"), user: "goyang banget". After: locked-off camera with a
log-interpolated pull-back that only reveals the growth.
