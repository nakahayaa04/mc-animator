# MC-ANIMATOR-KIT — paket video animasi Minecraft 3D

Satu folder berisi semua yang dibutuhkan untuk proyek berikutnya: engine terbaru, metodologi, dan riwayat bug.

## Isi
| File | Isi |
|---|---|
| `START-HERE.md` | File ini: cara pakai + prompt siap tempel |
| `METODOLOGI.md` | Cara kerja lengkap: engine, aset, VO, gerak, kamera, cahaya, audio, QA, aturan komunikasi |
| `BUG-LOG.md` | Semua bug dari 4 proyek: gejala → sebab → perbaikan |
| `engine/` | Engine 3 bersih (dari `went-outside`): `web/` (three.js r169, rig, wajah, efek, tekstur, skin), `tools/` (render, VO, mix, mux), `audio/mc/` (suara vanilla) |

`engine/web/story.js`, `tools/vo.py`, `tools/mix.py`, dan `tools/mux.sh` masih berisi proyek "went-outside" sebagai contoh lengkap. Ganti per proyek.

## Cara pakai
1. Drag folder `MC-ANIMATOR-KIT` ke chat baru (atau sebutkan path-nya).
2. Tempel prompt di bawah, isi bagian `<...>`, lalu tempel script.

```
Buat video animasi 3D Minecraft dari script di bawah.
Pakai paket: C:\Users\Administrator\Desktop\CLAUDE - IBRA\MINECRAFT-ANIMATOR\MC-ANIMATOR-KIT
Baca START-HERE.md, METODOLOGI.md, dan BUG-LOG.md dulu.
Copy engine/ ke folder proyek baru MINECRAFT-ANIMATOR\<nama-proyek>\. Jangan bikin engine baru, jangan ubah isi kit dan folder proyek lama.

ASET:
- Skin karakter utama: <path skin.png>
- Skin karakter lain: <path / "villager & mob vanilla">  (jangan membuat atau mengganti skin tanpa persetujuanku)
- Resource pack: MINECRAFT-ANIMATOR\FreshAnimations_v1.11.2_26.1+

SETTING:
- Format: 9:16 2K 1440x2560, 30 fps
- Target durasi: <30 s – 2 menit>
- Voice Kokoro: <am_adam>, Stretch 80 %, Pitch +3 semitone, English
- Narasi: <padat ±85–90 % | sesuai script persis>; boleh ubah script sedikit: <ya/tidak>
- Waktu/suasana: <siang → golden hour | malam | ...>
- Lokasi: <desa plains | ...>
- Ekspresi wajah: <sangat ekspresif>
- Gaya: <CHAOTIC comedy | rapi | horror>

ALUR KERJA:
1. Cek aset dan keterbatasan → laporkan rencana + keputusan yang perlu aku. JANGAN PRODUKSI SEBELUM AKU SETUJU.
2. Sampel voice → aku setujui VO.
3. Produksi → preview + contact sheet → aku review.
4. Render final 2K.

SCRIPT:
<tempel script>
```

## Kebutuhan mesin (sudah terpasang di PC ini)
- Node + Playwright: `~/claude-animation-skills/kit/node_modules` (set `NODE_PATH`, lihat METODOLOGI §1).
- Python + Kokoro: `~/claude-animation-skills/kit/.venv` dan `kit/models/` (±1 GB). Belum ada? `bash ~/claude-animation-skills/kit/setup.sh --voice`.
- ffmpeg dengan rubberband di PATH.
- Tekstur/suara vanilla tambahan: `%APPDATA%\.minecraft\versions\26.1\26.1.jar` dan `assets/indexes/30.json`.

## Perintah inti (dari folder proyek, Git Bash)
```bash
export NODE_PATH="$(cygpath -w ~/claude-animation-skills/kit/node_modules)"
PY=~/claude-animation-skills/kit/.venv/Scripts/python.exe
node tools/render.js stills 1,5,10 && bash tools/sheet.sh 6      # cek visual
$PY tools/vo.py ~/claude-animation-skills/kit && $PY tools/vo_fx.py   # VO
node tools/render.js events && $PY tools/mix.py                   # audio
node tools/render.js video silent.mp4 && bash tools/mux.sh        # final
```
