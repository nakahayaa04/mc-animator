# Engine versions per project

| Project | Engine gen | three.js | Resolution handling | Remotion | Notable file versions (md5:lines) |
|---|---|---|---|---|---|
| nobody-leaves | 1 | r169 | fixed 1080×1920 | no | main d66f38:260, rig f66324:115, face bbc7ca:97 |
| what-if-spinning | 1.5 | r169 | `RES` (story says 1440×2560, video rendered 1080×1920 before RES existed) | no | main 0b453a:432, spin ce11e9:153 |
| birthday-backwards | 2 | r169 | `RES` 1440×2560 | no | main d572db:584, rig 4b1c2a:189 |
| went-outside | 3 | r169 | `RES` 1440×2560 | no | main e159a6:528, rig 9061c0:251 |
| MC-ANIMATOR-KIT/engine | 3 (= went-outside) | r169 | `RES` | no | identical to went-outside |
| what-if-growing | 3+ | r169 | `RES` 1440×2560 | no | main 1796cd:585, rig d63332:272, world 29ece6:201 |
| GitHub `engines/minecraft` (reference) | — | three 0.170.0 | Remotion compositions | **yes** 4.0.540 | not used locally |

Full matrix: `../PROJECT_RELATIONSHIP_MAP.md`. All projects import three as `./vendor/three.module.js` (ES module, no import map).
