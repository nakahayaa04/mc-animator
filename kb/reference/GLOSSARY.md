# Glossary

| Term | Meaning |
|---|---|
| engine 1/2/3 | generations: nobody-leaves / birthday-backwards / went-outside (= MC-ANIMATOR-KIT engine); 3+ = what-if-growing |
| story.js | the single per-video file (timeline, cast, shots, cues) |
| HEROES | player characters driven by `Spinner` |
| Actor | NPC (villager, golem, trader) simulated with paths + moods |
| Spinner | hero controller (spin.js): rotation curve, place(), pose keys, face |
| place(t) | blocking function → `{B, off, pL, baseY, axis, tilt, pose}` |
| B | feet position in world units |
| pL | pivot in rig space (hips, hand…) |
| pose keys | `makeBlend` keys over `POSE_FIELDS`, usually wrapped in `carry()` |
| SHOTS | camera list `{t0,t1,cam(t,C),shake,shakeT,fill,wide,blur}` |
| SC | scene cut times (growing) |
| stage | per-scene world group with its own units (growing: V, M, E, SS, G, U) |
| GROW / heroScale | log10 scale keys per stage → hero scale |
| bendRig | CPU vertex deform for smooth elbows/knees |
| LAYOUTS | face rig layout per skin (face.js) |
| erase | skin pixels painted over so rig parts don't double |
| conjugate gaze | identical iris shift for both eyes |
| popIn | overshoot scale-in for sudden appearances |
| poof | vanilla `generic_0..7` particle |
| fill | per-shot point light on the camera |
| K / blur | motion-blur subframes per frame |
| voice-over-bed | dB of VO RMS over everything else during each line (target ≥ +9) |
| TRIM | per-cue gain map in mix.py |
| VO_T | VO start times in mix.py (must match story.js VO / events.json) |
| BLACK_AT | hard cut to black time |
| GOLD / DUSK / NIGHT | sky phase times |
| FA | Fresh Animations resource pack (OptiFine CEM `.jem/.jpm`) |
| Jalur R / P1 | minecraft-story render paths (Remotion / in-game) in the GitHub repo |
| kit (two meanings) | `MC-ANIMATOR-KIT` (user's toolkit) vs `~/claude-animation-skills/kit` (node_modules/venv/models) |
