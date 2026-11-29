# Project relationship map

```
FreshAnimations (OptiFine CEM pack) ──formulas ported by hand──► anim.js (all projects)
claude-shorts-skills (GitHub, Remotion) ──ideas only: check_skin.mjs, skill rules──► (no code copied)
~/claude-animation-skills/kit (artemnovitckii repo) ──provides node_modules (playwright 1.49.1, three 0.169.0) + Kokoro venv/models──► all projects

nobody-leaves (engine 1)
   └─copy+extend─► what-if-spinning (engine 1.5: spin.js, fx.js, RES, vo_fx)
                     └─copy+extend─► birthday-backwards (engine 2: HEROES, split bendy limbs)
                                        └─copy+extend─► went-outside (engine 3: smooth-skin bendRig, golem)
                                                          ├─exact copy─► MC-ANIMATOR-KIT/engine  ═zip═► MC-ANIMATOR-KIT.zip (identical)
                                                          └─copy+extend─► what-if-growing (engine 3+, copied from birthday-backwards
                                                                            folder layout, then overlaid with the kit engine)
prompt.md (engine-2 methodology) ──superseded by──► MC-ANIMATOR-KIT/METODOLOGI.md (engine 3)
```

## Source identity matrix (md5 prefix : line count; `-` = file absent)
| File | nobody-leaves | what-if-spinning | birthday-backwards | went-outside | KIT engine | what-if-growing |
|---|---|---|---|---|---|---|
| web/main.js | d66f38:260 | 0b453a:432 | d572db:584 | e159a6:528 | e159a6:528 | 1796cd:585 |
| web/rig.js | f66324:115 | d1b60b:147 | 4b1c2a:189 | 9061c0:251 | 9061c0:251 | d63332:272 |
| web/face.js | bbc7ca:97 | 073f02:109 | 6ebe38:132 | 66c534:136 | 66c534:136 | 66c534:136 |
| web/anim.js | 1628e2:225 | 670148:225 | 6f3745:226 | 048f72:238 | 048f72:238 | 048f72:238 |
| web/world.js | 7769e6:182 | a8cbf5:199 | a8cbf5:199 | a8cbf5:199 | a8cbf5:199 | 29ece6:201 |
| web/fx.js | - | 125f3c:224 | 125f3c:224 | 125f3c:224 | 125f3c:224 | 125f3c:224 |
| web/spin.js | - | ce11e9:153 | e6f569:174 | 4e6b9b:177 | 4e6b9b:177 | 4e6b9b:177 |
| web/story.js | 0d778d:194 | b30151:378 | 7e69df:456 | 65d7cf:598 | 65d7cf:598 | a7b475:437 |
| tools/render.js | 50ef44:41 | 087002:42 | 087002:42 | 087002:42 | 087002:42 | 087002:42 |
| tools/mix.py | 4b84f4:112 | 37d8e6:172 | e2cd00:163 | 6913f4:257 | 6913f4:257 | d05d9a:231 |
| tools/vo.py | d134a5:26 | 77ff7a:29 | 1891bb:30 | 5aa4fc:44 | 5aa4fc:44 | a55b1b:53 |
| tools/vo_fx.py | - | e2190c:34 | same | same | same | same |
| tools/dbg.js | - | 53cf8d:19 | same | same | same | same |
| tools/sheet.sh | db7db8:5 | same | same | same | same | same |
| web/vendor/three.module.js | 1de319e0 (r169, 1 304 820 B) — identical everywhere |

Only in what-if-growing: `tools/vo_time.py`, `web/vo_t.js`, `audio/vo_t.json`; `tools/samples.py` also in what-if-spinning.

## Answers to the relationship questions
- **Uses MC-ANIMATOR-KIT:** only `what-if-growing` (built after the kit; its face/anim/fx/spin/render/vo_fx/dbg are identical to the kit).
- **Same engine:** went-outside ≡ KIT engine (all engine files identical; story/vo/mix/mux are the went-outside story as an example).
- **Custom engine modifications:** every project modifies main.js/rig.js/story.js/mix.py; largest jumps: spinning (fx/spin), birthday (bendy), went-outside (smooth skin), growing (stages/collision).
- **Independent:** all 5 projects run on their own (own vendor copy, own tools). They depend only on the external kit node_modules + Kokoro venv.
- **Examples/references:** `bendy-limbs-example` (video), `FreshAnimations` (pack), `pre` (samples).
- **Reusable implementations:** KIT engine (best base), what-if-growing additions (foot plant, OBB break, door, vo_time).
- **External animation resources:** FreshAnimations formulas (all projects' `anim.js` header cites `villager_animations.jpm`); vanilla textures/sounds from the user's Minecraft 26.1 jar.
- **ZIP vs folder:** identical (no differences found by `diff -rq`).
