# Prompt history (chronological)

Sources: 11 Claude Code transcripts under the user's `~/.claude/projects/` (readable), `prompt.md`, kit docs.
The five full project prompts are kept verbatim in `original-prompts/`. Short follow-ups are quoted below.
Limitation: conversations outside this PC/account (claude.ai chats, other accounts) were not accessible; several sessions were compacted,
so their early turns are known only from Claude's own summaries. Nothing below is reconstructed beyond what the transcripts contain.

| # | Date (UTC) | Project | Prompt / instruction (user's words, shortened) | Purpose / problem | Result | Still relevant |
|---|---|---|---|---|---|---|
| 0 | 11-25 17:28 | — | `/minecraft-story bikin short tentang orang pertama yang menemukan lampu` | try the GitHub skill (in-game pipeline) | not continued (stack not installed) | no |
| 0b | 11-25 | — | list of repos: Remotion, claude-shorts-skills, ponytail, graphify, caveman | tool setup | skills/plugins installed | yes (tools) |
| 1 | 11-26 11:07 | nobody-leaves | full prompt (`original-prompts/01-nobody-leaves.md`): use `minecraft-story`, skin-utama, Fresh Animations, "smooth, natural, tidak kaku seperti animasi AI" | first video | three.js option B chosen; `NOBODY LEAVES THIS TOWN` | partly (method) |
| 1a | 11-26 11:15 | nobody-leaves | "Opsi B (Threejs) voicenya pake yang bm_lewis aja" | engine + voice choice | three.js engine born | yes |
| 1b | 11-26 11:57 | nobody-leaves | "at 14/15 seconds, the door glitched, dan karakterku is way to far away from the door" | door hinge + interaction distance | BUG-031 fixed | yes |
| 1c | 11-26 12:03 | nobody-leaves | villager "unsettling (senyum lebar, mata merah kaya monster)" before blackout | horror twist face | emissive eyes, wide smile | yes (technique) |
| 1d | 11-26 12:12–12:20 | nobody-leaves | BBS for expressions? "brainstorming dulu jangan edit"; "Three.js coba, karakterku dan seluruh villager, ekspresif"; "matanya ga singkron ... juling" | face rig | face.js + conjugate gaze (BUG-013) | yes |
| 1e | 11-26 12:28 | nobody-leaves | "bikin template prompt.md jadi next time aku bikin video, kamu udah ngerti metodologinya" | methodology doc | `prompt.md` v1 | superseded by kit |
| 2 | 11-26 12:43 | what-if-spinning | full prompt (`original-prompts/02-what-if-spinning.md`): follow prompt.md B, reuse nobody-leaves, skin-hanss, 1080×1920 48 s | second video | `WHAT IF YOU COULDN'T STOP SPINNING` | yes |
| 2a | 11-26 12:46–12:50 | spinning | "Approve, make samples", picks `sample_am_adam.wav` | voice | am_adam becomes default | yes |
| 2b | 11-26 15:06 | spinning | chaos ok at high spin; compact VO, no silence; Audition iZotope Radius Stretch 80 % Pitch +3 | style + VO effect | vo_fx.py rubberband | yes |
| 2c | 11-26 15:09–15:21 | spinning | script additions ok; removed mouth from skin, rig mouth instead; VO loses to background | VO fill, face, mix | BUG-014, BUG-040 | yes |
| 2d | 11-26 15:40–15:55 | spinning | optimize prompt.md with all methods + audio; "bukan menghapus yg lama kan?"; handover.zip with everything; default 2K 30 fps + RES option | documentation | prompt.md v2, `RES` | yes |
| 3 | 11-26 17:41 | birthday-backwards | full prompt (`original-prompts/03-birthday-backwards.md`): 7 characters, 2K, exact script, day → night party | third video | `EVERYONE GETS A GIFT...` | yes |
| 3a | 11-26 17:52 | birthday | "voice over pake yang adam; koob pake skin-hanss.png; hairstyle baru boleh; elbat berdiri di samping lana" | cast decisions | done | yes |
| 3b | 11-26 18:16–18:17 | birthday | VO dense, script additions allowed | VO fill | BUG-044 | yes |
| 3c | 11-26 18:27 | birthday | scenes not aligned, book behind, fish photo not centred; party noise not Happy Birthday; gifts must suddenly appear | props, music, blocking | BUG-033, 043, 039 | yes |
| 3d | 11-27 01:37 | birthday | "gerakannya ga kaku, bendy limbs, bendy arms" (+ `bendy-limbs-example/bend.mp4`) | bendy limbs | engine 2 | superseded by engine 3 |
| 3e | 11-27 01:47 | birthday | "update prompt.md ya tolong buat engine2 yang baru" | docs | prompt.md engine 2 | historical |
| 4 | 11-27 01:59 | went-outside | full prompt (`original-prompts/04-went-outside.md`): reuse engine 2, skin-utama + vanilla cast, 50–60 s, ~5 % silence | fourth video | `WHAT IF YOUR HOMIE ACTUALLY WENT OUTSIDE` | yes |
| 4a | 11-27 02:10–02:24 | (paw skin) | edit skin to Roblox reference, remove floating cosmetic, fix eyes "just use this skin's eye and recolor", remove sideways "T" | skin edit on request | `paw.png` | yes (shows approval pattern) |
| 4b | 11-27 02:27–02:33 | went-outside | "skin ibu pakai paw.png"; "Setuju, mulai"; "Setuju, lanjut produksi" | approval gates | — | yes |
| 4c | 11-27 03:27 | went-outside | "add an actual Grass from minecraft ... beneran nyentuh grass" | vanilla accuracy | short_grass tuft | yes |
| 4d | 11-27 03:37–03:51 | went-outside | joints "colliding one another"; router/cable not visible, character too far; "masih ada ini joint2 yang colliding" | rig + framing | BUG-001 smooth skin, BUG-022 | yes |
| 4e | 11-27 04:01 | went-outside | "lets go render 2k" | final | rendered | — |
| 4f | 11-27 06:18 | kit | "bikin rangkuman dari engine ... workflow ... bug fixes ... jadiin 1 paket ... drag and drop" | toolkit | MC-ANIMATOR-KIT + zip | yes |
| 5 | 11-27 06:34 | what-if-growing | full prompt (`original-prompts/05-what-if-growing.md`) | fifth video | `WHAT IF YOUR BODY KEPT GROWING EVERY SECOND` | yes |
| 5a | 11-27 06:40–06:44 | growing | am_adam + effect, ≥ 90 % fill, "kurang2in pake bra bro"; "baca juga ... MC-ANIMATOR-KIT" | VO + use kit | kit adopted | yes |
| 5b | 11-27 07:17 | growing | not smooth "kaya unreal pas napakin kaki"; wake inside → walk out → grow; giant "nembus" house → must break | motion + collision | BUG-011, 038, 037 | yes |
| 5c | 11-27 07:35 | growing | "taller than a mountain" shot stable, terrain "ngebug" at "ankle height"; add realtime height text | camera + HUD | BUG-029, height HUD | yes |
| 6 | 11-27 09:48 | KB | MASTER TASK (this knowledge base) | portability | this ZIP | yes |

## Evolution of the prompt template
1. `prompt.md` v1 (nobody-leaves, 11-26) → v2 (spinning: audio, VO fx, RES, 2K default) → engine-2 update (birthday, 11-27 01:47) — copy in `../reference/original-docs/prompt.md`.
2. `MC-ANIMATOR-KIT/START-HERE.md` prompt (11-27 13:20): points to the kit, adds narration fill %, style (CHAOTIC/rapi/horror), 4-step approval flow.
3. What changed over time: reference projects list grew; "reuse engine, don't modify reference folders" became constant; VO fill moved from "exact script"
   to "~90 % fill, additions allowed"; default format moved from 1080×1920 to 2K; skin-approval rule constant from the first prompt.
