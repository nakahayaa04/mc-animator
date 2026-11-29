# File index

## A. Original ecosystem (audited 2026-11-27; counts by extension, generated)

| Folder | Files | By type | Category |
|---|---|---|---|
| `FreshAnimations_v1.11.2_26.1+/` | 576 | 283 png, 189 jem, 72 jpm, 28 properties, 2 txt, 1 mcmeta | external reference (OptiFine CEM pack) |
| `MC-ANIMATOR-KIT/` | 374 | 223 ogg, 131 png, 11 js, 3 py, 3 md, 2 sh | toolkit (engine 3 + docs) |
| `bendy-limbs-example/` | 1 | 1 mp4 | example video |
| `birthday-backwards/` | 359 | 153 ogg, 109 png, 43 jpg, 29 wav, 11 js, 3 py | project, engine 2 |
| `nobody-leaves/` | 145 | 58 ogg, 50 png, 14 jpg, 8 js, 6 wav, 3 mp4 | project, engine 1 |
| `pre/` | 7 | 4 wav, 2 png, 1 py | pre-production samples |
| `went-outside/` | 481 | 223 ogg, 131 png, 72 wav, 29 jpg, 11 js, 4 mp4 | project, engine 3 |
| `what-if-growing/` | 564 | 251 ogg, 144 wav, 135 png, 12 js, 6 jpg, 5 py | project, engine 3+ |
| `what-if-spinning/` | 271 | 130 ogg, 68 png, 31 wav, 17 jpg, 11 js, 4 py | project, engine 1.5 |
| root files | 11 | MC-ANIMATOR-KIT.zip elbat.png hsif.png koob.png lana.png paw.png prompt.md riah.png skin-hanss.png skin-utama.png wons.png  | skins, kit zip, prompt template |

Per project (web/ + tools/ are the source; everything else is generated output):

| Path pattern | Content |
|---|---|
| `<project>/web/*.js, index.html` | engine + story source |
| `<project>/web/vendor/three.module.js` | three.js r169 |
| `<project>/web/tex/` | vanilla textures + skins (Mojang assets, not in ZIP) |
| `<project>/audio/mc/` | vanilla sounds (not in ZIP) |
| `<project>/audio/raw/, vo_*.wav, vo.json, events.json, mix*.wav` | generated audio |
| `<project>/tools/` | render/VO/mix/mux scripts |
| `<project>/stills/, dbg/, *.jpg, *.log` | QA outputs |
| `<project>/silent.mp4, preview*.mp4, <TITLE>.mp4` | renders |

## B. This knowledge base

| File | Purpose |
|---|---|
| [`AI_SYSTEM_INSTRUCTIONS.md`](../AI_SYSTEM_INSTRUCTIONS.md) | Level-1 rules for any AI |
| [`ENGINE_ARCHITECTURE.md`](../ENGINE_ARCHITECTURE.md) | layout, data flow, renderer, generations |
| [`ENGINE_CAPABILITIES.md`](../ENGINE_CAPABILITIES.md) | feature status matrix |
| [`PROJECT_OVERVIEW.md`](../PROJECT_OVERVIEW.md) | folder classification, project summaries |
| [`PROJECT_RELATIONSHIP_MAP.md`](../PROJECT_RELATIONSHIP_MAP.md) | lineage + md5 matrix |
| [`PROJECT_TIMELINE.md`](../PROJECT_TIMELINE.md) | dated history |
| [`SKILLS_INTEGRATION.md`](../SKILLS_INTEGRATION.md) | GitHub skills vs local |
| [`START_HERE.md`](../START_HERE.md) | Level-1 entry point |
| [`bugs/BUG_DATABASE.md`](../bugs/BUG_DATABASE.md) | all bugs BUG-001..052 |
| [`bugs/BUG_PREVENTION_CHECKLIST.md`](../bugs/BUG_PREVENTION_CHECKLIST.md) | pre-render checklist |
| [`bugs/KNOWN_ISSUES.md`](../bugs/KNOWN_ISSUES.md) | limitations + unresolved |
| [`bugs/VERIFIED_FIXES.md`](../bugs/VERIFIED_FIXES.md) | quick fix lookup |
| [`documentation/animation-engine.md`](../documentation/animation-engine.md) | tracks, blends, Spinner, Actor, fx, doors, items |
| [`documentation/camera-system.md`](../documentation/camera-system.md) | SHOTS, moves, framing rules |
| [`documentation/collision-and-physics.md`](../documentation/collision-and-physics.md) | what collision exists |
| [`documentation/face-rigging.md`](../documentation/face-rigging.md) | face rig |
| [`documentation/materials-and-textures.md`](../documentation/materials-and-textures.md) | textures, sounds, accuracy notes |
| [`documentation/mob-rigging.md`](../documentation/mob-rigging.md) | mob rigs + how to add one |
| [`documentation/player-rigging.md`](../documentation/player-rigging.md) | player rig + bendy limbs |
| [`documentation/rendering-engine.md`](../documentation/rendering-engine.md) | renderer, world mesher, sky, post, performance |
| [`documentation/rigging-system.md`](../documentation/rigging-system.md) | shared rig primitives + conventions |
| [`documentation/skin-management.md`](../documentation/skin-management.md) | skin inventory + assignment |
| [`documentation/video-export.md`](../documentation/video-export.md) | video + audio export |
| [`examples/animation-examples.md`](../examples/animation-examples.md) | verbatim code snippets |
| [`examples/bug-fix-examples.md`](../examples/bug-fix-examples.md) | before → after |
| [`examples/working-examples.md`](../examples/working-examples.md) | shipped videos + minimal snippet |
| [`prompting/PROMPTING_GUIDE.md`](../prompting/PROMPTING_GUIDE.md) | how to prompt + examples |
| [`prompting/PROMPT_HISTORY.md`](../prompting/PROMPT_HISTORY.md) | chronological prompts |
| [`prompting/PROMPT_TEMPLATES.md`](../prompting/PROMPT_TEMPLATES.md) | reusable templates |
| [`prompting/USER_PREFERENCES.md`](../prompting/USER_PREFERENCES.md) | preferences with quotes |
| [`reference/DEPENDENCIES.md`](../reference/DEPENDENCIES.md) | tool versions |
| [`reference/ENGINE_VERSIONS.md`](../reference/ENGINE_VERSIONS.md) | versions per project |
| `reference/FILE_INDEX.md` | this file |
| [`reference/GITHUB_REPOSITORY.md`](../reference/GITHUB_REPOSITORY.md) | repo record |
| [`reference/GLOSSARY.md`](../reference/GLOSSARY.md) | terms |
| [`reference/original-docs/BUG-LOG.md`](../reference/original-docs/BUG-LOG.md) | kit bug log |
| [`reference/original-docs/METODOLOGI.md`](../reference/original-docs/METODOLOGI.md) | kit methodology (engine 3, Indonesian) |
| [`reference/original-docs/START-HERE.md`](../reference/original-docs/START-HERE.md) | kit START-HERE |
| [`reference/original-docs/prompt.md`](../reference/original-docs/prompt.md) | user's prompt.md (engine-2 methodology) |
| [`workflow/COMPLETE_WALKTHROUGH.md`](../workflow/COMPLETE_WALKTHROUGH.md) | zero to final video, labelled |
| [`workflow/DEBUGGING_GUIDE.md`](../workflow/DEBUGGING_GUIDE.md) | debug tools |
| [`workflow/PROJECT_CREATION.md`](../workflow/PROJECT_CREATION.md) | approval workflow |
| [`workflow/RENDERING_GUIDE.md`](../workflow/RENDERING_GUIDE.md) | render commands + timings |
| [`workflow/TROUBLESHOOTING.md`](../workflow/TROUBLESHOOTING.md) | symptom → fix |
| [`workflow/UPDATE_KNOWLEDGE_BASE.md`](../workflow/UPDATE_KNOWLEDGE_BASE.md) | KB update procedure |
| [`workflow/INSTALL_TOOLS.md`](../workflow/INSTALL_TOOLS.md) | install the 5 GitHub tools in a new session |
| `workflow/validate_kb.py` | link/path validator |
| `assets/player-skins/*.png` (9) | player skins, byte-identical copies |
| `examples/final-sheets/*.jpg` (5) | contact sheets of the final videos |
| `prompting/original-prompts/*.md` (5) | verbatim first prompt of each project |

## C. Source references (`reference/source/`)

| File | Lines | From |
|---|---|---|
| `engine3/tools/dbg.js` | 19 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/tools/mix.py` | 257 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/tools/mux.sh` | 9 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/tools/render.js` | 42 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/tools/sheet.sh` | 5 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/tools/vo.py` | 44 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/tools/vo_fx.py` | 34 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/web/anim.js` | 238 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/web/face.js` | 136 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/web/fx.js` | 224 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/web/index.html` | 6 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/web/main.js` | 528 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/web/rig.js` | 251 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/web/spin.js` | 177 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/web/story.js` | 598 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/web/vendor/three.module.js` | 54155 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `engine3/web/world.js` | 199 | MC-ANIMATOR-KIT/engine (= went-outside) |
| `nobody-leaves-engine1/anim.js` | 225 | nobody-leaves (door + Actor reference) |
| `nobody-leaves-engine1/story.js` | 194 | nobody-leaves (door + Actor reference) |
| `what-if-growing-delta/tools/mix.py` | 231 | what-if-growing (files that differ from engine 3 + new ones) |
| `what-if-growing-delta/tools/mux.sh` | 9 | what-if-growing (files that differ from engine 3 + new ones) |
| `what-if-growing-delta/tools/samples.py` | 26 | what-if-growing (files that differ from engine 3 + new ones) |
| `what-if-growing-delta/tools/vo.py` | 53 | what-if-growing (files that differ from engine 3 + new ones) |
| `what-if-growing-delta/tools/vo_time.py` | 19 | what-if-growing (files that differ from engine 3 + new ones) |
| `what-if-growing-delta/web/main.js` | 585 | what-if-growing (files that differ from engine 3 + new ones) |
| `what-if-growing-delta/web/rig.js` | 272 | what-if-growing (files that differ from engine 3 + new ones) |
| `what-if-growing-delta/web/story.js` | 437 | what-if-growing (files that differ from engine 3 + new ones) |
| `what-if-growing-delta/web/vo_t.js` | 3 | what-if-growing (files that differ from engine 3 + new ones) |
| `what-if-growing-delta/web/world.js` | 201 | what-if-growing (files that differ from engine 3 + new ones) |
