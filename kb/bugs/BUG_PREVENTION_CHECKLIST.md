# Bug prevention checklist (run before every preview and the final render)

## Before production
- [ ] Assets checked (skins exist, slim/classic via check_skin, face pixels dumped, textures/sounds extracted). No skin edits without approval.
- [ ] Plan + decisions reported; user approved. Voice sample approved.
- [ ] New project folder = copy of the engine; reference folders untouched.

## Visual (stills + `bash tools/sheet.sh 6`, crops at full res)
- [ ] Every shot: subject in frame (hfov check), not hidden by debris/roof/grass/chair.
- [ ] Camera never inside houses, canopies, NPCs, terrain, atmospheres or the cloud deck (BUG-019/020/027/028/030).
- [ ] Feet on the ground in crouches, steps, sitting, lying (BUG-005/006/011/012).
- [ ] Nothing walks through blocks, props or other actors; giants break what they touch (BUG-037).
- [ ] Doors: inner hinge, swing into the house, opener ≤ 2 blocks and facing it (BUG-031).
- [ ] Elbows/knees smooth at max bend (≤ 1.7 rad), held items not covering the face (BUG-001/002/009).
- [ ] Eyes conjugate, natural blinks, no double mouth, laugh reads happy (BUG-013..015).
- [ ] Dark skins readable (`fill`), interiors lit.
- [ ] Props Minecraft-accurate (vanilla textures, proportions), precise props centred (BUG-033).

## Motion
- [ ] RPS/scale curves match the table at every key, no jumps (`render.js events`, monotone curves).
- [ ] Main character still when required (body yaw constant during world twist).

## Audio
- [ ] `VO` in story.js = `VO_T` in mix.py (or vo_time.py regenerated) and `render.js events` re-run.
- [ ] VO fills ~85–90 %; every line `start + dur < slot end − 0.1`; key words land on the action.
- [ ] Worst voice-over-bed ≥ +9 dB; no clipping; final −14 LUFS, TP ≈ −1.5.

## Delivery
- [ ] ffprobe: resolution, 30 fps, frame count = duration × 30.
- [ ] Final contact sheet sent with QA numbers; state what was not checked (e.g. not watched in real time).
