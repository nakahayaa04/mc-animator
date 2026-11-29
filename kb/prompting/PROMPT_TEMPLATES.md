# Prompt templates

Paths in `<...>`. On the original PC the root is `C:\Users\Administrator\Desktop\CLAUDE - IBRA\MINECRAFT-ANIMATOR`.

## T1 — New video (based on the kit START-HERE prompt, updated for engine 3+)
```text
Buat video animasi 3D Minecraft dari script di bawah.
Baca dulu knowledge base: START_HERE.md, AI_SYSTEM_INSTRUCTIONS.md, bugs/BUG_PREVENTION_CHECKLIST.md (ZIP MINECRAFT-ANIMATOR-KNOWLEDGE-BASE).
Install dulu tools GitHub-ku sesuai workflow/INSTALL_TOOLS.md (claude-shorts-skills, ponytail, graphify, caveman, remotion) kalau belum terpasang.
Engine: copy <root>\MC-ANIMATOR-KIT\engine\ (engine 3) ke <root>\<nama-proyek>\; ambil fitur tambahan dari what-if-growing kalau perlu
(foot plant, OBB break, pintu, vo_time.py). Jangan bikin engine baru, jangan ubah kit dan folder proyek lama.

ASET:
- Skin karakter utama: <root>\skin-utama.png
- Skin karakter lain: <path | "villager & mob vanilla">  (jangan membuat atau mengganti skin tanpa persetujuanku)
- Resource pack: <root>\FreshAnimations_v1.11.2_26.1+

SETTING:
- Format: 9:16 2K 1440x2560, 30 fps
- Target durasi: <30 s – 2 menit>
- Voice Kokoro: am_adam, Stretch 80 %, Pitch +3 semitone, English
- Narasi: padat ±90 % terisi suara; boleh tambah kalimat dengan gaya yang sama: <ya/tidak>; "bro" maksimal 1–2x
- Waktu/suasana: <siang → golden hour | malam | ...>
- Lokasi: <desa plains | ...>
- Ekspresi wajah: <sangat ekspresif> untuk <karakter utama & villager>
- Gaya: <CHAOTIC comedy | cinematic rapi | horror>; akhir: hard cut ke hitam

ALUR KERJA:
1. Cek aset & keterbatasan → laporkan rencana + keputusan (dengan default). JANGAN PRODUKSI SEBELUM AKU SETUJU.
2. Sampel voice → aku setujui.
3. Produksi → stills + contact sheet → aku review.
4. Render final 2K + contact sheet + angka QA (durasi, LUFS, voice-over-bed) + apa yang belum dicek.

SCRIPT:
<judul, scene per detik, visual, kamera, narasi, catatan animasi, efek, suara, ending>
```

## T2 — Revision round
```text
Revisi <nama-proyek> (jangan ubah shot lain):
1. <detik/scene>: <yang terlihat> → <yang seharusnya>
2. ...
Kirim stills shot yang diubah dulu, baru render ulang. Laporkan voice-over-bed kalau audio berubah.
```

## T3 — Bug fix with KB lookup
```text
Bug di <proyek> detik <t>: <gejala>. Cek bugs/BUG_DATABASE.md dan documentation/<file>.md dulu, pakai solusi yang VERIFIED kalau ada.
Kalau bug baru: jelaskan root cause, perbaiki di copy proyek ini, verifikasi dengan stills, lalu tambahkan ke BUG_DATABASE.md.
```

## T4 — New mob / character
```text
Tambah <mob vanilla | karakter dengan skin <path>> ke <proyek>. Ikuti documentation/mob-rigging.md (atau player-rigging.md + face-rigging.md).
Ambil geometri & tekstur vanilla dari jar 26.1. Kirim still depan/samping/close-up wajah sebelum dipakai di shot.
```

## T5 — KB update after a project
```text
Proyek <nama> selesai. Update knowledge base sesuai workflow/UPDATE_KNOWLEDGE_BASE.md, lalu buat ulang ZIP dan validasi link.
```
