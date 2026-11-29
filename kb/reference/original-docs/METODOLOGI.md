# Metodologi — Video Animasi Minecraft 3D (three.js), engine 3

Sumber: `prompt.md` bagian B + pelajaran dari 4 proyek:
`nobody-leaves` (engine 1), `what-if-spinning`, `birthday-backwards` (engine 2), dan `went-outside` (engine 3, terbaru, ada di `engine/`).
Riwayat bug lengkap: `BUG-LOG.md`.

## B. METODOLOGI (untuk Claude)

### 1. Engine dan lokasi
- Engine: **three.js r169 voxel**, dirender headless lewat Playwright (GPU RX 570 via ANGLE D3D11).
  Bukan Minecraft in-game. Stack skill `minecraft-story` (server 1.20.1 + Carpet + BBS + ReplayMod) tidak terpasang, dan FA v1.11.2 hanya untuk 26.1+.
- **Proyek baru:** copy `MC-ANIMATOR-KIT/engine/` (engine 3, sudah bersih: tanpa mp4/stills/dbg/log/VO/mix) ke folder proyek baru. Lihat §1c untuk apa saja yang baru di engine 3.
  Ganti `web/story.js` (set, cast, timing, kamera, cue suara), `tools/vo.py` (teks narasi), dan `tools/mix.py` (VO_T + bed). Engine lain dipakai ulang.
  Skin ada di `web/tex/skins/<nama>.png` (satu file per karakter, lihat §1b). Ganti daftar `HEROES` di `story.js`.
- File engine:
  - `web/world.js`: mesher blok + AO. `plants()` mendukung `y0` (tanaman di bukit) dan shader tekuk (`PLANT_U`: rumput melambai dan tertiup menjauh dari pusat putaran/tornado).
  - `web/rig.js`: `makePlayer(tex, slim)` (lengan classic 4 px / slim 3 px, jempol tersembunyi, holder item `rHand`), `makeVillager(tex, {rim})` (layer topi di grup `hat` sendiri supaya bisa terbang), `makeChicken(tex)` (vanilla 64×32). Konversi model MC → three: `(x, -y, -z)/16`; rotasi x tidak berubah tanda.
  - `web/anim.js`: Actor untuk villager/NPC (path Hermite, gait foot-lock, head-look spring, mood). `makeBlend` sudah di-export.
  - `web/spin.js`: `makeRotation` (kurva RPS → sudut), `Spinner` (kontroler karakter utama: pivot, tilt, pose channel, wajah), `Chicken`.
  - `web/fx.js`: efek analitik (fungsi waktu, tanpa state): `ballistic`, `burst`, `funnel` (tornado), `pulled` (objek ditarik → mengorbit → dilempar), `Cubes` (InstancedMesh), `Poofs` (partikel vanilla generic_0..7), `puff`, `itemMesh` (item 16×16 diekstrusi), `pixelCanvas`, `speedRings`.
  - `web/face.js`: rig wajah (sclera, iris, kelopak, alis, mulut, senyum), kedip, saccade.
  - `web/story.js`: **satu-satunya file per cerita**: set, CAST, kurva putaran, blocking `place(t)`, pose keys, props, SFX cue, SHOTS.
  - `web/main.js`: langit, cahaya, hirarki `worldPivot`, motion blur, props per cerita, update efek.
  - `tools/render.js`: `stills t1,t2,...` | `events` | `video out.mp4`.
  - `tools/dbg.js`: still dengan kamera debug `node tools/dbg.js "<(t,C)=>({pos,look,fov})>" t1,t2 nama` → `dbg/`. Juga mencetak `debugAt(t)` (posisi, rps, yaw).
  - `tools/vo.py` → `audio/raw/`; `tools/vo_fx.py` → `audio/vo_XX.wav` + `vo.json`; `tools/mix.py` → `audio/mix.wav`; `tools/mux.sh` → MP4 final; `tools/sheet.sh N` → contact sheet.

### 1b. Engine 2 (`birthday-backwards/`) — tambahan di atas what-if-spinning
- **Bendy limbs** (`rig.js`, `makePlayer`): tiap lengan/kaki dibelah dua (6 px atas + 6 px bawah). `bendyLimb()` membuat grup `lower` di siku/lutut dan grup `joint` (potongan 3 px) yang diputar setengah tekukan untuk menutup celah. UV skin dibelah per irisan (`boxUV(..., ys, hs)`); file skin **tidak** diubah. Inflasi overlay hanya di ujung limb (tidak ada z-fight di sambungan).
  - Parts baru: `rElb lElb rKnee lKnee` (+ `...J` untuk joint). `rHand` dan jempol menempel di lengan bawah.
  - Tanda: siku menekuk ke depan = `rotation.x` negatif; lutut ke belakang = positif.
  - Otomatis di `Spinner.apply` (`spin.js`): tekuk santai 0.12 + drift; carry `0.2·sst(armFwd/0.9)` (hilang saat lengan di atas kepala); follow-through `0.07 × kecepatan sudut lengan` (pose di `t−0.06`); jalan: lutut kaki belakang terangkat + lengan berayun berlawanan kaki (`swing = 0.55·th`, mati saat membawa barang).
  - Override per key: `elb rElb lElb knee`.
  - Titik kepalan untuk props: `parts.rElb.localToWorld((∓1, −6, 0)/16)` (fungsi `hands()` di `main.js`). Tekuk siku menaikkan tangan ±1–2 px: offset barang yang dipegang ikut diturunkan, cek wajah tidak tertutup.
  - Belum: villager (Actor) masih kaku.
- **Banyak player:** `HEROES` di `story.js` (id, skin, slim, place, pose, vis, seed, idle). Semua `Spinner` dengan `NO_SPIN`. Idle drift kepala/badan per `seed` supaya tidak ada yang beku saat VO.
- **Pose key `carry()`:** `makeBlend` mengembalikan field yang tidak disebut di key ke 0 (lengan jatuh sendiri). Bungkus key dengan `carry(keys)` supaya nilai sebelumnya terbawa.
- **Wajah per skin** (`face.js` `LAYOUTS`): flag `player: 1`, `erase` (piksel vanilla yang diganti rig), `mouthH`. Mulut tertawa terbuka = lebih lebar + sudut naik (smile > 0.05); tertawa yang terbaca marah → tilt 0, brow 0.55, lid 0.5, smile 1.
- **Ganti gaya rambut tanpa skin baru:** recolor bagian rambut di canvas tekstur saat load + mesh quiff kecil (`newHair()`, `quiffMesh()` di `main.js`). Tetap minta persetujuan user dulu.
- **Muncul tiba-tiba:** `popIn(t, t0)` (scale overshoot 0.22 s) + poof putih + SFX `appear` (random_pop 1.25× + random_orb). Daftar waktu di `APPEARS` (story.js).
- **Props tepat di tengah:** blok world terkunci ke grid (±0.5) → props yang harus pas di tengah (meja/stand) dibuat sebagai mesh di koordinat pasti.
- **Actor (anim.js):** `spec.hop(t)` (lompat pesta), `spec.armsUp(t)`. Blink/saccade sampai 60 s.
- **Mob tambahan:** `makeCod(tex)` (vanilla CodModel, tekstur 64×32).
- **Siang → malam:** setelah `NIGHT`, langit dusk → night 1.3 s, bulan, bintang, point light pesta (lentera, bunting, balon, kue dua tingkat).
- **Audio pesta:** Happy Birthday di note block harp (gain 1.0) + bell 0.22, 150 bpm 3/4, bass + akor harp per bar, bd/hat pelan. **Jangan pakai bed noise kerumunan** (terdengar seperti noise, bukan lagu); cukup sorakan villager jarang (1.1 s, gain 0.16). Musik malam hanya di-duck tipis supaya melodi tetap terdengar.
- **Hard cut:** `BLACK_AT` → frame hitam total dan audio nol (cek: setelah cut ≤ −90 dB).
- Render 44 s 2K dengan bendy limbs: ±4 menit di RX 570.

### 1c. Engine 3 (`went-outside/` = `MC-ANIMATOR-KIT/engine/`) — tambahan di atas engine 2
- **Smooth-skin bendy limbs (menggantikan versi belah-dua engine 2).** Versi 6+6 px dengan potongan `joint` selalu terlihat "colliding" di siku/lutut (celah di sisi luar, tumpukan anak tangga di sisi dalam). User komplain dua kali. Dua perbaikan setengah jalan (joint lebih besar, lalu joint inset di base layer saja) tetap gagal.
  - Sekarang: **satu box per layer** (base + overlay inflasi 0.25 px), dipecah 1 px sepanjang limb (`BoxGeometry(w, h, d, 1, h, 1)`). Vertex dideformasi di CPU tiap frame oleh `bendRig(rig)` (`rig.js`).
  - Zona tekuk `BEND_ZONE = 2/16` di atas dan di bawah sendi, blend smoothstep. Vertex di bawah zona ikut berputar penuh terhadap pivot sendi sebesar `lower.rotation.x`.
  - `lower` sekarang grup kosong di sendi: pembawa sudut tekuk dan barang di tangan. `joint` hanya untuk kompatibilitas API (tidak dirender).
  - UV per face dihitung dari rect skin standar (`rects()`), jadi file skin tidak diubah. Cache `sk.last`: limb yang sudutnya tidak berubah tidak dihitung ulang.
  - `spin.js` memanggil `bendRig(R)` setelah set lutut. Actor (villager/golem) tidak pakai bendy.
  - Batas siku di pose keys: **≤ 1.7 rad** (clamp di `spin.js`). Lebih dari itu lengan bawah menembus lengan atas.
  - Verifikasi: still close-up siku/lutut di sudut tekuk maksimal, dari samping dan depan.
- **Field pose baru:** `rLegX lLegX rKneeX` (kaki satu-satu, mis. melangkah keluar pintu, jongkok menyentuh rumput).
- **Iron golem:** `makeGolem(tex)` (vanilla IronGolemModel, tekstur 128×128). `mcBox/boxUV` menerima param `TW` (lebar tekstur). Actor punya cabang `kind: 'golem'` (gait berat, lengan ayun panjang). Dipakai sebagai polisi di bak mobil pickup.
- **Wandering trader** dan villager profesi lain lewat `makeVillager` + tekstur dari jar.
- **Wajah skin baru:** tambah entri di `LAYOUTS` (`face.js`) setelah dump piksel wajah (contoh: `paw` = rambut ungu, mata 2×2 baris 5–6, tanpa mulut). `makeFaceRig` sekarang mengembalikan `eyes` (untuk efek mata, mis. silau).
- **Langit 3 fase:** `GOLD` (hard cut ke golden hour) dan `DUSK` (makin gelap di ending), di `sky_(t, dark)`. Shot `dark: 1` = interior (hemi ×0.4, sun ×0.5, vignette 0.32, poof light 0.35).
- **Fill light per shot:** `fill: [intensitas, jarak]` (point light menempel kamera). Warna otomatis: siang `0xfff4e6`, interior gelap `0xb8d0ff`, golden `0xffd6a8`. **Wajib** untuk skin berbaju hitam di interior.
- **Flashbang:** uniform `flash` di overlay (putih menyilaukan, bleed-off `exp(-(t−T.flash)/0.22)`). Dipakai saat pintu dibuka pertama kali.
- **Spill pintu:** point light di luar pintu ∝ `doorAngle(t)`.
- **Visibilitas aktor:** `hiddenAt(c, t)` di `story.js` + `hide(t)` per spec. Dipakai untuk menyembunyikan figuran yang tidak ada di shot (lebih murah daripada memindahkan path).
- **Props interior (main.js):** meja free-standing (bukan menempel tembok, supaya kamera muat di belakang monitor), 3 monitor (CRT collapse saat mati), router dengan LED kedip + kabel, kursi gaming (merah supaya tidak menyatu dengan baju hitam), sarang laba-laba, sampah, buku, poster, HP di kepala keluarga, mobil pickup polisi, helikopter berputar.
- **Rumput vanilla yang beneran disentuh:** tuft `short_grass` (cross-quad, tint grass) diletakkan tepat di bawah tangan kanan pada `T.poke[1]` (posisi diambil dari `debugAt`/`hands()`), memantul (spring) di setiap `T.pokes`. Tuft tambahan di sekitarnya. Rumput di foreground kamera rendah harus dibersihkan supaya tidak menutup aksinya.
- **XP orb + achievement toast** saat "Grass touched".
- **Audio (`mix.py` versi 3):** SFX sintesis tambahan (typing, key_click, ring HP, siren, heli rotor, skid, riser, ringing). Peta `TRIM` = gain per jenis cue (dipakai untuk menurunkan cue yang menutupi VO). Musik 4 section. Laporan "worst voice-over-bed" di akhir (target ≥ +9 dB). Fade out di `FADE`.
- **Durasi default sekarang 60 s.** Render 2K 60 s ≈ 4.5 menit di RX 570 (went-outside: 1800 frame, 276 s). `mux.sh`: ganti `OUT` dan `-t` per proyek.

- Semua perintah dijalankan dari folder proyek, dengan `export NODE_PATH="$(cygpath -w ~/claude-animation-skills/kit/node_modules)"`.
  Python: `~/claude-animation-skills/kit/.venv/Scripts/python.exe`.

### 2. Aset (cek, jangan asumsi)
- Tekstur diambil dari `%APPDATA%\.minecraft\versions\26.1\26.1.jar` (ekstrak via Python `zipfile`). Yang sudah ada di `web/tex/`: blok, `chicken.png`, `cooked_beef.png`, `hanging_roots`, `rooted_dirt`, `coarse_dirt`, bunga, `stone`, `poof_atlas.png` (generic_0..7 disambung horizontal 64×8).
- Suara: `assets/indexes/30.json` → `assets/objects/<hash>`. Nama file disalin ke `audio/mc/` dengan `/` diganti `_` (mis. `mob_chicken_say1.ogg`).
  Yang **tidak ada** di vanilla: kicau burung, record scratch, boing, slide whistle, whoosh. Semua itu disintesis di `mix.py`.
- Tint: grass `#91BD59`, foliage `#77AB2F`. Villager = `villager.png` + `type/plains.png` + `profession/<x>.png`.
- Validasi skin: `node ~/.claude/skills/minecraft-story/scripts/check_skin.mjs <folder>`. Hasilnya menentukan lengan classic atau slim; pakai `makePlayer(tex, slim)` yang sesuai.
- **Dump piksel wajah** sebelum menyetel `face.js`: ffmpeg crop per baris → `od`, untuk wajah (8..15, 8..15) dan layer topi (40..47, 8..15). Catat:
  - posisi dan warna mata/iris (jadi warna `sclera/iris/lid` di `LAYOUTS.player`),
  - baris yang tertutup layer topi (alis harus di depan topi: `browZ: 28`),
  - apakah skin punya mulut sendiri.
- **Mulut:** jika skin punya mulut dan rig juga menggambar mulut, hasilnya dobel dan aneh. Solusi yang dipakai: hapus mulut dari skin, lalu rig menggambar garis mulut 2 px saat diam, yang tumbuh menjadi senyum atau mulut terbuka tanpa loncatan.

### 3. Fresh Animations
- FA = OptiFine CEM (`.jem`/`.jpm`), tidak bisa dimuat langsung. Port rumusnya dari `optifine/cem/<mob>_animations.jpm`: kaki gelombang segitiga `asin(sin(limb_swing))`, napas, head drift idle, body sway.
- FA tidak punya animasi player, jadi dibuat sendiri dengan gaya yang sama. `chicken.jem` dipakai untuk mengecek geometri ayam.

### 4. Voiceover (Kokoro lokal)
- Model `kit/models/kokoro-v1.0.onnx` + `voices-v1.0.bin`, `kokoro_onnx` 0.6.1. espeak-ng gagal di path panjang (sudah ditangani di `vo.py`).
- Voice `b*` → `lang="en-gb"`, `a*` → `en-us`. **Selalu kirim sampel 3–4 voice dulu** (`tools/samples.py`), sekaligus cetak durasi semua baris dibanding panjang slot shot.
- Pipeline dua tahap:
  1. `vo.py` → `audio/raw/vo_XX.wav` (speed 1.0, trim ujung).
  2. `vo_fx.py`:
     - Padatkan jeda di dalam kalimat: jeda > 0.10 s dipotong jadi 0.06 s.
     - Efek setara Audition iZotope Radius via ffmpeg `rubberband=tempo=1/STRETCH:pitch=2^(SEMI/12):pitchq=quality:transients=crisp`. Setting user: Stretch 80 % (tempo 1.25), Pitch +3 semitone.
     - Tulis `audio/vo_XX.wav` + `vo.json`.
- **Narasi harus mengisi video.** Script "what if" asli biasanya cuma ±40 % durasi, sehingga terdengar kosong. Tambahkan punchline per shot sampai VO mengisi ±85–90 % slot.
  - Patokan setelah efek: ±6 kata/detik.
  - Mulai ±0.1–0.25 s setelah cut.
  - Sisakan hening yang disengaja: setelah impact, dan setelah cut ke hitam.
  - Cek tiap baris: `start + dur < akhir slot − 0.1`.
- Kalimat kunci harus jatuh di aksinya (mis. "start flying" tepat saat lepas landas). Geser start VO, jangan percepat suaranya.
- `VO` di `story.js` harus sama dengan `VO_T` di `mix.py` (mix.py meng-assert ke `events.json`).

### 5. Gerak karakter (anti kaku / anti AI)
- NPC (Actor): path key `{t, p:[x,z], stop?, v?}` → Hermite. Jalan 1.3–2 blok/s, lari 4–5 blok/s (gait run otomatis). Sebelum lari, `flinch` + wajah panik (`wide/brow/mouth/tilt = 1`). Lari ke **celah antar rumah**, jangan menembus rumah.
- Karakter utama yang punya aksi khusus pakai `Spinner`. Blocking ditulis di `place(t)` per shot dengan return `{B, off, pL, baseY, axis, tilt, pose}`:
  - `B` = posisi kaki saat tidak dimiringkan. `pL` = pivot di ruang rig (pinggul `[0,0.75,0]`, genggaman tangan, dst). Dengan tilt 0, kaki selalu tepat di B apa pun pivotnya, jadi ganti pivot saat tilt = 0 tidak terlihat.
  - `axis` = miring di ruang dunia (terbang condong ke depan). `tilt` = miring di ruang badan (ikut berputar, seperti gasing).
  - Duduk: `sit` menurunkan model 0.625. Pivot pinggul jadi 0.125. Tidur telentang: `tilt x = −π/2`, `baseY = −0.625`. Bangun = interpolasi linear `pL.y` dan `sit` bersamaan supaya pivot selalu di pinggul.
  - Channel yang harus sinkron dengan pivot (mis. `sit`, `armFwd` saat berayun) dikirim lewat `pose` dari `place()`, bukan lewat key.
- Pose keys (`MAIN_POSE`): nilai dicapai pada `t`, di-blend selama `dur` sebelum `t`. Channel yang tersedia:
  - Tubuh dan lengan: `sit walk armFwd armOut rArmX/Z lArmX/Z legFwd legOut lean headP/Y/R scratch stretch thumb cf air spot dizzy`, plus `elb rElb lElb knee` (engine 2).
  - Wajah: `wide brow tilt mouth smile lid gaze`.
- Tanda rotasi: lengan ke depan = `rotation.x` negatif. Abduksi lengan kanan = `z` negatif, kiri positif (sayap ayam juga). Miring ke belakang (kaki terlempar ke belakang) = `tilt x` positif. Condong ke utara (−z) = `axis x` negatif.
- **Berayun di tiang/pohon:** pivot di tangan, `armFwd = π/2 + lean` (lengan tetap datar di dunia), `pL = hand(lean)`. Kalau lengan dibiarkan tegak lurus badan, kepala masuk ke batang dan badan seperti hilang.
- Gerak sekunder dari putaran: lengan terbuka `atan(ω²·0.031)` (horizontal di ±1.5 rps), kaki terbuka lebih besar saat `air`, kepala tertinggal `0.45·tanh(ω/6)`. Untuk wajah yang harus terbaca sambil berputar 2–4 rps, pakai `spot` (teknik penari: kepala menahan ke target lalu menyentak).
- Gesture: `thumb` memunculkan kubus jempol di depan kepalan, dengan lengan kanan maju (`rArmX ≈ 1.45`).

### 6. Rotasi / kecepatan (kurva, bukan increment per frame)
- `makeRotation(rpsKeys, extraTurns)`: monotone cubic Fritsch-Carlson (mulus, tanpa overshoot, tanpa loncatan), diintegrasi di tabel dt 1/1200. `theta(t)` eksak untuk subframe dan still acak.
  `extra: [{t0, dur, turns}]` untuk satu putaran tunggal yang di-ease (mis. putaran pertama 360°, lalu berhenti).
- Cek setelah `render.js events`: RPM di setiap keyframe tabel cocok, dan `max |d rps/dt|` wajar.
- Agar karakter menghadap kamera setelah berhenti: offset yaw = `target − theta(t_stop)`. Pasang offset itu saat putaran sudah cepat (≥15 rps), supaya lompatannya tersembunyi di blur.
- Twist "dunia yang berputar": `worldPivot` (posisinya = titik karakter) berisi terrain, tanaman, props, dan efek. `cloudPivot` terpisah dan berputar berlawanan arah ×1.6. Matahari diputar lewat azimut. Karakter, kamera, dan langit berada **di luar** pivot. Kurva RPS dunia juga lewat `makeRotation`.

### 7. Efek (fx.js) — gaya Minecraft, bukan asap realistis
- Semua partikel adalah fungsi `t → [x,y,z, rx,ry,rz, size]`. Deterministik, jadi aman untuk subframe blur dan still acak.
- Bahan partikel:
  - Kubus kecil bertekstur blok (`Cubes`): dirt, grass_top, leaves, planks, cobble, coarse.
  - Debu/asap: `Poofs` (generic_7 → generic_0 sesuai umur, cutout tanpa transparansi), tint coklat-abu `0.72, 0.64, 0.52`. Putih polos terlihat seperti dinding.
- `funnel`: partikel naik sepanjang sumbu, radius melebar `r0 + widen·h`, kepadatan naik seiring `I(t)`, `dissolveAt` = terlempar keluar dan jatuh.
  Angka yang dipakai: 1000 kubus (0.06–0.24) + 300 poof (0.4–0.9), `widen 0.3`. Untuk gaya "rapi", turunkan ke 650 kubus + 170 poof.
- **Destruksi terarah:** setiap blok atap mendapat `tRel` = pertama kali pusat tornado masuk radius `4.6 + 1.6·I`. Hanya ±38 % yang dilepas, sisanya jadi tepi atap yang compang-camping.
  Orbit `r 1.8–4`, `h 1.5–7.5`, dilempar setelah 0.6–1.9 s. Hanya 15 % yang tetap tergeletak di tanah; sisanya hilang setelah mendarat. Tidak ada puing di area crash.
- **Jangan tutupi lensa:** `Cubes.update(t, near)` men-skip partikel dalam radius 4.5 dari kamera saat ada tornado (1.2 di luar itu).
- Puing yang dilempar: kecepatan horizontal dibatasi maksimal 9 blok/s. Yang tidak disimpan cukup hidup 0.9 s setelah lempar.
- Burst ballistic dipakai untuk: pohon dicabut (80 kubus + blok tanah grass_side `keep` yang **diarahkan menjauhi kamera**), dampak duduk, jejak geser (burst kecil tiap 0.07 s), lepas landas, crash (220 poof + 90 kubus).
- Decal (InstancedMesh quad `coarse_dirt`, `polygonOffset`): jejak geser yang muncul sesuai waktu lewat, dan kawah setelah impact.
- Props: item vanilla diekstrusi dengan `itemMesh` (steak). Item non-vanilla dibuat sebagai pixel art via `pixelCanvas` (garpu, piring), lalu diekstrusi.
  Lepas tangan → lempar: pilih waktu lepas saat kecepatan tangan paling mengarah ke kamera (scan 1/240 s), lalu garis lurus melewati lensa.
- Objek yang dicabut (pohon): `World` kecil sendiri. Fase-fasenya:
  - Masih berdiri: bend ke arah karakter + jitter.
  - Sesudah dicabut: matriks relatif ke grip `hold`, slerp dari pose saat cabut ke pose ayun.
  - Sesudahnya: tergeletak di lapangan.
  Blok dasar (grass + rooted_dirt) dipisah dan dihancurkan saat cabut. Lubangnya di world utama dikosongkan dari awal.
- Ayam/topi/benda yang ditarik ke tornado: orbit terkontrol ±1 rps di ketinggian karakter, sayap mengepak, lalu dilempar.
- Bintang pusing: 5 sprite pixel (canvas 7×7) mengorbit kepala.

### 8. Motion blur dan keterbacaan saat cepat
- Akumulasi subframe: render ke canvas → `copyFramebufferToTexture(FramebufferTexture)` → additive ke RT HalfFloat → output. Shutter 0.5 frame.
  `K = round(rps·0.8)+1` (maksimal 16). Tambah K untuk whip-pan/wipe, pullback, dan dunia berputar.
- Pose tajam menghadap kamera (`strobeYaw`) dengan bobot `sst((rps−3)/4)·0.45`, supaya wajah dan siluet terbaca saat lepas landas.
- **Gaya chaos** (kalau user minta): bobot pose tajam × `(1 − sst((rps−9)/4))`, sehingga di atas ±9 rps karakter sengaja larut di blur dan tornado.
- Speed ring (busur putih alpha gradien) hanya muncul di 1.2–4+ rps. Tidak dipakai saat berayun di pohon.
- Wipe "lewat lensa": arahkan path karakter melewati posisi kamera di akhir shot dan paksa K ≥ 7.
- Render 48 s dengan blur: ±4–5 menit (0.1 s/frame tanpa blur, sampai ±1.5 s/frame di K=16).

### 8b. Resolusi (default: 2K 30 fps) — satu setting `RES`
Engine `what-if-spinning` / `birthday-backwards` membaca resolusi dari **satu tempat**:

```js
// web/story.js
export const RES = { W: 1440, H: 2560 };   // 9:16 2K (default) | 1080x1920 | 16:9 2560x1440 / 1920x1080
```

- `main.js` memakainya untuk canvas, kamera, dan render target motion blur. `fx.js` (`Poofs`) menghitung ukuran partikel dari tinggi frame. `render.js` dan `dbg.js` menyesuaikan viewport otomatis dan mencetak `res WxH` di log.
- Override tanpa mengedit file: `RES=1080x1920 node tools/render.js video silent.mp4` (diteruskan ke halaman sebagai `?w=&h=`). Cocok untuk preview cepat.
- Teruji: still 2K (1440×2560) dan 1080×1920 di frame yang sama menghasilkan framing dan ukuran partikel identik.
- `nobody-leaves` masih memakai engine lama yang terkunci di 1080×1920. Proyek baru harus copy dari `MC-ANIMATOR-KIT/engine/` (engine 3).
- **16:9:** hfov jauh lebih lebar, jadi semua komposisi kamera (§10) harus disetel ulang. Untuk 9:16, framing sama antara 1080p dan 2K.
- Biaya: piksel ×1.78 → render ±1.8× lebih lama (48 s ≈ 8–9 menit di RX 570; 2 menit ≈ 20–25 menit). Still 2K ±0.2–0.3 s. Video final ±2× lebih besar (CRF 16).
- Shadow map 4096 tetap cukup. Grain overlay dihitung per piksel, jadi di 2K lebih halus; naikkan amplitudonya sedikit (0.03 → 0.035) kalau mau tampilan sama.
- Encode tetap `libx264 -crf 16 -preset slow -pix_fmt yuv420p -r 30`. 1440×2560 masih dalam batas level H.264 5.1. Contact sheet (`scale=300:533`) aman karena rasio tetap 9:16.
- **Durasi 30 s – 2 menit:**
  - narasi tetap mengisi ±85–90 % tiap shot;
  - untuk >60 s, render per rentang frame (`render.js video part.mp4 f0 f1`) lalu concat, supaya revisi satu bagian tidak perlu render penuh;
  - `blinkTrack` dan tabel `makeRotation` memakai `END`, otomatis mengikuti durasi.

### 9. Set & dunia
- Pulau bundar melayang (radius ±80, pusat = titik twist):
  - grass/dirt 3 lapis, stone di bawahnya, kedalaman `3 + 8·(1−r/R)^0.6`;
  - bukit hanya di r > 64; **plains tempat aksi harus datar** (bukit di bawah kaki = karakter tenggelam);
  - langit di bawah horizon juga biru (tidak gelap).
- Hirarki: `worldPivot` → `worldRoot` (posisi −CP) → semua isi dunia.
- Desa: rumah 7×7 di kiri/kanan jalan (`x ±4..10`), plaza berumput di pusat. Atap berupa stair + ridge dinamis (`roofCubes`, geometri stair dari `boxMesh`), sementara dinding/gable statis di world.
- Pohon: beberapa ditaruh manual untuk komposisi, sisanya acak di luar koridor aksi. Jangan taruh pohon di dekat lensa: kanopi dekat kamera muncul sebagai balok gelap di tepi atas frame.
- **Tanaman dibersihkan otomatis** dari jalur karakter (r 1.5) dan dari posisi kamera rendah (r 2.4), diambil dari sampel `SHOTS` dan `place()`. Kalau tidak, kamera rendah tertutup rumput.

### 10. Kamera (9:16 vertikal)
- hfov sempit (±11.5° setengah-sudut di fov 40). Subjek harus dekat sumbu; hitung sudut subjek terhadap sumbu pandang.
- Setiap shot: `{t0, t1, shake, shakeT?, fill?, wide?, cam(t, C)}`. `shakeT` = kurva intensitas shake (puncak saat impact/takeoff). `wide` memperbesar frustum bayangan dan fog untuk shot jauh.
- **Pelajaran dari what-if-spinning:**
  - Orbit kamera di dekat karakter berputar di desa selalu menabrak atap, pohon, dan puing. Pakai setup **tinggi dan statis-pan**: kamera di ujung jalan (y ±10) dengan subjek datang ke arah lensa, atau orbit radius ≥19 dengan y ±15.
  - Kamera samping objek besar (pohon): jarak ±7–9, rendah (y ±1.7), supaya kanopi di atas frame dan aksi di bawahnya terbaca. Naikkan dan mundurkan setelah objek diangkat.
  - Kamera wide establishing (desa): elevated ±15 dengan sudut diagonal.
  - Kamera di dalam rumah = cek koordinat terhadap bbox rumah sebelum render.
  - Debug: kamera atas ke bawah (`dbg.js`) tertutup kanopi. Pakai kamera tegak lurus radius gerak (`window.HIDETREE=1` untuk menyembunyikan pohon).
  - Pullback twist: jarak log-interpolasi (2.75 → 270), arah dari horizontal ke elevated 33°, fov 42 → 55, fog dan bayangan melebar.
- Variasi shot yang berhasil: medium statis → samping + track → low tracking + push-in → front dolly (props di foreground) → low angle tilt-up → wide elevated → high end-of-street → orbit pan → wide impact → dolly-in → MCU statis → pullback ekstrem.

### 11. Cahaya & look (siang)
- Langit gradien `top 0x5b8ee6 / mid 0x8db6f2 / hor 0xcfe2f7`. Matahari 52° dari tenggara (memotong wajah dari depan kamera yang menghadap utara).
- Hemi `0xcfe3ff / 0x8c7a5c` 1.15, sun 2.5. Shadow 4096 dengan frustum ±30 yang mengikuti titik pandang kamera. Fog 70–260.
- Awan: kotak flat di y 110 (di atas jalur kamera pullback).
- Overlay: vignette 0.22, grain halus, fade-in 0.4 s, cut to black keras.

### 12. Audio (tools/mix.py)
- Input: `audio/events.json` (`render.js events`) berisi langkah kaki (Actor + Spinner), `sfx` (cue dari story.js), `curve` (rps, tornado I, rps dunia, tinggi per 10 ms), `vo`, `impact`.
- Bed yang mengikuti data:
  - **Whoosh spin:** noise yang di-AM sekali per putaran (`cos(2π·∫rps)³`) saat lambat, lalu dengung yang pitch-nya naik `70 + 22·rps` saat cepat.
  - Angin tornado ∝ `I(t)`.
  - Burung sintetis di awal dan kembali pelan setelah crash.
  - Marimba I–vi–IV–V 116 BPM, makin ramai dan pitch naik +5 semitone menuju klimaks, lalu berhenti mati di impact.
- One-shot sintetis: `whoosh` (noise lowpass sweep), `scratch` (saw + wobble), `boing`, `clink` (sinus inharmonik), `whistle`, `thud`, `boom`, `rumble`.
  Vanilla: chicken say/hurt, random_eat, villager no/hit, dig_wood (diperlambat 0.55 = creak), dig_grass/gravel (scrape), random_break, explode, damage_fallbig, random_orb (sparkle).
- Hening setelah impact (+0.45 s fade → nol sampai ±1 s, hanya dering tipis 3.1 kHz). Record scratch tepat di cut ke hitam, lalu nol.
- **VO harus menang:**
  - Normalisasi tiap baris ke RMS bicara 0.14, lalu naikkan kata pelan (envelope 60 ms, maksimal +6 dB).
  - Reverb ruangan 0.06.
  - Ducking (lowpass 0.0015 ×1.15): musik `0.12·(1 − 0.75·duck)`, efek/bed `1 − 0.7·duck`.
  - Yang paling sering menutupi VO dan sudah dikecilkan: takeoff (whoosh 0.5, explode 0.2), angin tornado 0.11, dengung spin 0.035, rumble 0.3, boom 0.5, impact (explode 0.45, fallbig 0.5, boom 0.5).
  - `mix.py` mencetak "voice over bed" per baris. **Target ≥ +9 dB** (yang sempat gagal: +2.4 dB di ending dan +3.9 dB saat takeoff).
- Master (`tools/mux.sh`): `volume +4.5 dB, alimiter limit 0.6` → loudnorm 2-pass `I=-14:TP=-1.5` linear → AAC 256k.
  Hasil: −14.0 LUFS, TP −1.5 dBTP. Tanpa limiter, TP sempat −1.2 dan loudness −14.5.

### 12b. Teknik dari nobody-leaves (malam / horror / jalan kaki) — tetap berlaku
Gerak NPC/jalan (Actor, anim.js):
- Path key `{t, p:[x,z], stop?, v?}` → Hermite. `stop` = diam dengan ease in/out. Jalan 1.3–2 blok/s; mundur gugup ±0.8 blok/s dengan jeda.
- Foot-lock: laju fase kaki = `v / (legLen * c)`, plus hip drop `legLen*(1-cos θ)`, supaya kaki tidak sliding.
- Putar badan di tempat ikut menghasilkan langkah kecil (`yawRate * 0.22`).
- Yaw eksplisit (`yaw: [{t,a}]`) untuk jalan mundur atau putar balik; selain itu yaw otomatis mengikuti arah gerak.
- Kepala pakai spring ke target `look` (posisi atau id aktor); mata mendahului kepala.
- Mood (`cur`, `nerv`, `fear`, `nov`, `tilt`, `brace`) di-blend smoothstep, lalu menggerakkan pose, napas, tremor, dan wajah. `flinch: [t]` = kaget impuls. Rem mendadak otomatis menghasilkan lean ke belakang.
- Villager sebelum berjalan: fidget dulu (`nov`, `tilt`) 1–2 detik.
- Rumus FA yang dipakai: kaki `asin(sin(limb_swing))`, napas `age/(11-random*2)`, head drift idle, body sway, arm bob, leg splay saat diam.

Wajah (face.js):
- Ekspresi player diturunkan dari mood. Villager pakai key `face: [{t, lid, wide, brow, tilt, mouth, stare}]`; `stare:1` = tidak berkedip (horror).
- **Iris harus konjugat:** kedua iris mulai dari tengah mata dengan geseran identik. Jangan pakai posisi default per mata + clamp terpisah (hasilnya juling).
- Piksel vanilla yang diganti rig (alis, mulut villager) di-erase di tekstur (`eraseVanilla`).
- Wajah monster/twist: swap tekstur bertahap + `emissiveMap` hanya di piksel mata, intensitas emissive ≤1 (lebih tinggi jadi oranye karena ACES). Point light glow ≤0.03.

Set & objek:
- Jalan di sumbu z, pusat x=0.5; dinding rumah kanan sel x=4, kiri x=-4; interior kiri center −6.5, kanan 7.5.
- **Pintu:** tebal 3/16, engsel di **sudut dalam** (`4+3/16` / `-3-3/16`), buka ke dalam rumah ±90°, easeOutCubic 0.5 s, tanpa overshoot. Engsel di sisi luar → panel masuk ke tembok sebelah (glitch).
- Karakter yang berinteraksi dengan objek harus dekat (≤2 blok) dan menghadap objek itu.
- Point light interior tanpa shadow → batasi `distance` ±5 supaya tidak tembus tembok; spill pintu ditaruh di luar pintu dan hanya menyala saat pintu terbuka.
- Cek jalur aktor terhadap props/blok dan aktor lain (tidak boleh tembus).

Kamera:
- **OTS:** offset kamera tegak lurus garis karakter→target (bukan sembarang −x), supaya kepala karakter tidak menutupi target.
- Skin berbaju gelap tampak seperti balok hitam dari belakang: geser kamera ke samping, naikkan/jauhkan, dan pakai `fill` per shot.
- Cut antar-shot hard cut; gerak di dalam shot harus halus (`io`/`ease`) dengan sedikit handheld.
- Variasi horror yang berhasil: establishing crane → tracking belakang → medium → CU objek → wide event → CU reaksi → OTS → tracking mundur → high angle → OTS reveal → CU wajah push-in.

Cahaya malam:
- Langit shader gradient + matahari/bulan kotak + bintang + awan kotak. Fog = warna horizon.
- Sunset → malam lewat keyframe `sky_()`. Exposure dan hemi dinaikkan di malam hari supaya wajah tetap terbaca.
- Bulan dari arah depan wajah karakter di ending. Vignette naik seiring tensi, grain, fade-in 0.6 s, cut to black keras.

Audio horror:
- Langkah kaki dari `audio/events.json` (hasil sim, sinkron dengan kaki). Pintu dan villager dari ogg vanilla.
- Bed sintetis: angin, drone yang naik dengan tensi, jangkrik di awal. Stinger saat reveal, heartbeat, sting saat twist.
- Cut audio keras di blackout, lalu satu suara kecil (mis. villager "hmm").
- Untuk VO misteri, speed Kokoro 0.84–0.92 (untuk komedi: 1.0 + efek stretch/pitch, lihat §4).

### 13. Loop kerja dan QA
1. Edit `story.js` / engine. Cek sintaks: `node --input-type=module --check < web/x.js`. Error "Invalid or unexpected token" saat halaman dimuat biasanya berarti `\n` literal di string shader.
2. `node tools/render.js stills <t,...>` → `bash tools/sheet.sh N` → **lihat** sheet-nya. Crop full-res untuk wajah/props.
3. Masalah posisi/pose: `tools/dbg.js` dengan kamera tegak lurus.
4. Kalau timing/cue berubah: `render.js events` → `mix.py` (cek angka voice-over-bed).
5. `render.js video silent.mp4` (jalankan di background) → `bash tools/mux.sh`.
6. Ganti skin saja: copy ke `web/tex/skin.png` → cek piksel wajah → stills wajah → render ulang + `mux.sh` (±6 menit, audio tidak perlu diulang).
   Ganti teks/efek VO saja: `vo.py` → `vo_fx.py` → `events` → `mix.py` → `mux.sh` (video tidak perlu dirender ulang).
7. Contact sheet video final: `ffmpeg -i final.mp4 -vf "fps=1,scale=150:267,tile=12x4" -frames:v 1 final_sheet.jpg`.

Checklist sebelum serah:
- [ ] Durasi pas (ffprobe: frame count = durasi × 30), resolusi, fps.
- [ ] RPM/kurva cocok dengan tabel di setiap keyframe. Tidak ada loncatan.
- [ ] Karakter utama diam total saat twist dunia (body yaw konstan; hanya kepala yang boleh bergerak).
- [ ] Tidak ada kaki tenggelam/melayang, tidak tembus objek, tidak ada kamera di dalam rumah atau kanopi.
- [ ] Setiap shot: subjek di frame, tidak tertutup puing/atap/rumput (kecuali gaya chaos yang diminta).
- [ ] Barang yang dipegang tidak menutupi wajah (siku menekuk menaikkan tangan). Sambungan siku/lutut tidak bercelah di close-up.
- [ ] Mata konjugat, kedip natural, tidak ada mulut dobel (skin vs rig).
- [ ] VO mengisi slot, ≥ +9 dB di atas bed, VO di story.js = VO_T, tidak clipping. Loudness −14 LUFS / TP −1.5.
- [ ] Laporkan jujur apa yang belum dicek (mis. belum ditonton/didengar real-time).

### 14. Aturan komunikasi
- Pemeriksaan dulu, lalu rencana + keputusan yang perlu user (dengan default yang disarankan), baru produksi setelah user setuju.
- Konflik di script (mis. tabel kecepatan vs aksi yang butuh waktu) dilaporkan dengan usulan. Jangan diubah diam-diam.
- Sampel voice sebelum VO penuh. Kirim preview VO setelah efek pitch/stretch.
- Jangan membuat atau mengganti skin tanpa persetujuan user.
- Brainstorm = jangan edit file. Jangan hapus file dengan `rm -rf` wildcard. Jangan ubah folder proyek referensi.
- Kirim video dan contact sheet setiap versi. Sebutkan angka QA (durasi, loudness, voice-over-bed) dan apa yang belum dicek.
