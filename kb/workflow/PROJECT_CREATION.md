# Project creation procedure (user-approved workflow)

1. **Read** `START_HERE.md`, `AI_SYSTEM_INSTRUCTIONS.md`, `bugs/BUG_PREVENTION_CHECKLIST.md`, and the user's script.
2. **Inspect** assets: skins (exist? slim? face pixels), needed textures/sounds/mobs present? Durations vs script.
3. **Report** a short plan: scenes/shots, cast → skins, look, duration math (VO words ≈ 6/s after fx), missing assets, conflicts, decisions with recommended defaults.
   **Stop and wait for approval.**
4. **Voice samples** (3–4 voices or the chosen one) with the stretch/pitch effect; print each line's duration vs its slot. Wait for approval.
5. **Copy engine** to `MINECRAFT-ANIMATOR/<slug>/` (kit `engine/`; take growing extras if needed). Replace `story.js`, `vo.py`, `mix.py`, `mux.sh`.
6. **Build** the set and blocking; stills at key times + contact sheet; fix with dbg.js. Send sheet to the user.
7. **VO + events + mix**; check voice-over-bed ≥ +9 dB and fill 85–90 %.
8. **Preview** (low-res or 2K silent + mux) → user review → revisions.
9. **Final 2K render** + mux + final contact sheet + QA numbers + what was not checked.
10. **Update the knowledge base** (`UPDATE_KNOWLEDGE_BASE.md`) when the project is done.

Naming: folder slug in kebab-case (e.g. `what-if-growing`); final file = title in capitals (`WHAT IF ... .mp4`).
Defaults: 9:16 1440×2560, 30 fps, `am_adam`, stretch 80 %, pitch +3, English VO, CHAOTIC comedy unless stated, hard cut to black at the end.
