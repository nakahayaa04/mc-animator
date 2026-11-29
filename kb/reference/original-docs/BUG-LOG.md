# Bug log — semua proyek (gejala → sebab → perbaikan)

Cek daftar ini sebelum render preview. Kebanyakan bug ini pernah dikomplain user atau ketahuan di contact sheet.

## Rig / gerak karakter
| Gejala | Sebab | Perbaikan |
|---|---|---|
| Siku/lutut seperti "colliding", bercelah, anak tangga | Limb dibelah dua + potongan joint (engine 2) | Smooth-skin: satu box per layer, vertex dideformasi `bendRig()` (engine 3, `rig.js`). Joint besar / inset tidak cukup. |
| Lengan bawah menembus lengan atas | Tekuk siku terlalu besar | Clamp siku ≤ 1.7 rad, cek semua pose key |
| Karakter duduk di semua shot | `sit:1` terbawa di setiap key (`carry()`) | Jangan taruh `sit` di key yang dibungkus `carry`; kirim `sit` lewat `place()` |
| Lengan jatuh sendiri di tengah aksi | `makeBlend` mengembalikan field yang tidak disebut ke 0 | Bungkus key dengan `carry(keys)` |
| Kaki melayang saat jongkok | Tekuk lutut tanpa menurunkan pinggul | Turunkan `baseY`, atau pakai `legFwd` tanpa lutut |
| Kaki tenggelam | Bukit di bawah plains tempat aksi | Plains aksi harus datar; `y0` tanaman di bukit |
| Kaki sliding saat jalan | Fase kaki tidak ikut kecepatan | Foot-lock `v / (legLen·c)` + hip drop |
| Kepala masuk batang pohon saat berayun | Lengan tegak lurus badan | `armFwd = π/2 + lean`, pivot di tangan |
| Barang di tangan menutupi wajah | Tekuk siku menaikkan tangan 1–2 px | Turunkan offset barang, cek still wajah |
| Pivot loncat saat bangun dari duduk | `pL.y` dan `sit` di-blend terpisah | Interpolasi linear bersamaan di `place()` |

## Wajah
| Gejala | Sebab | Perbaikan |
|---|---|---|
| Mata juling | Iris default per mata + clamp terpisah | Iris konjugat: mulai dari tengah, geseran identik |
| Mulut dobel | Skin punya mulut + rig menggambar mulut | Erase mulut skin (`erase`), rig menggambar garis 2 px |
| Tertawa terbaca marah | Brow/tilt terlalu tinggi | tilt 0, brow 0.55, lid 0.5, smile 1 |
| Alis hilang di belakang rambut | Layer topi menutupi baris alis | `browZ: 28` (alis di depan layer topi) |
| Mata monster jadi oranye | Emissive > 1 + ACES | Emissive ≤ 1, glow light ≤ 0.03 |

## Kamera / framing
| Gejala | Sebab | Perbaikan |
|---|---|---|
| Shot kosong (karakter tidak ada) | Subjek di luar hfov 9:16 (±11.5° di fov 40) | Hitung sudut subjek ke sumbu pandang sebelum render |
| Kamera di dalam trader/farmer | Posisi kamera tidak dicek terhadap path aktor | Cek jarak kamera ke semua aktor di shot itu |
| Kamera di dalam rumah/kanopi/atap | Orbit dekat di desa | Kamera tinggi statis-pan; cek bbox rumah; pohon jauh dari lensa |
| Karakter tertutup kursi | Kursi di antara kamera dan karakter | Kamera dari depan meja; meja free-standing |
| Router/kabel tidak terlihat, karakter terlalu jauh | Prop kecil + kamera lebar | Dekatkan kursi ke prop (SEAT1), prop & kabel lebih besar/terang, fov 30–42, tambah fill |
| Kamera rendah tertutup rumput | Tanaman di posisi lensa | Bersihkan tanaman r 2.4 dari kamera rendah (otomatis dari sampel SHOTS) |
| Karakter berbaju hitam = balok hitam | Interior gelap, dari belakang | `fill` per shot, kamera ke samping, warna props kontras |
| Kepala menutupi target di OTS | Offset kamera sembarang | Offset tegak lurus garis karakter→target |
| Puing menutupi lensa | Partikel dekat kamera | `Cubes.update(t, near)` skip r 4.5 |

## Props / dunia
| Gejala | Sebab | Perbaikan |
|---|---|---|
| Props terlalu besar | Skala item default | Skala item kecil, bandingkan dengan tangan di still |
| Pintu menembus tembok | Engsel di sisi luar | Engsel di sudut dalam, buka ke dalam ±90° |
| Props tidak pas di tengah | Blok world terkunci grid | Props presisi = mesh di koordinat pasti |
| Error build `props.touch` undefined | Prop dipakai sebelum dibuat | Guard `if (props.touch)` |
| Rumput foreground menutupi aksi poke | Tuft dekat kamera | Hapus tuft di depan lensa; kamera di depan karakter |
| Shader error "Invalid or unexpected token" | `\n` literal di string shader | Template string / escape benar |

## Audio
| Gejala | Sebab | Perbaikan |
|---|---|---|
| VO tenggelam (+2.4 / +3.9 / +4.2 dB) | Cue keras di bawah VO | Peta `TRIM` per cue + ducking lebih dalam; target ≥ +9 dB |
| Crash di `mix.py`: koefisien filter array | Riser pakai koefisien `lfilter` yang berubah per sampel | Crossfade dua lowpass statis (gelap → terang), lihat `riser()` |
| Crash: panjang envelope tidak sama | Envelope dan sinyal beda panjang sampel | Buat keduanya dari `k(d)` yang sama |
| Lagu pesta terdengar seperti noise | Bed kerumunan | Hapus bed, sorakan jarang saja |
| VO terdengar kosong | Script asli hanya ±40 % durasi | Tambah punchline sampai ±85–90 % slot |
| `VO_T` assert gagal | `VO` di story.js berubah | Samakan `VO_T` di mix.py, jalankan `render.js events` lagi |
| espeak-ng gagal | Path data terlalu panjang | Sudah ditangani di `vo.py` (copy ke temp) |

## Tooling
| Gejala | Sebab | Perbaikan |
|---|---|---|
| Heredoc bash gagal (kutip/`$`) | Escaping di Git Bash | Tulis script Python di scratchpad, jalankan |
| `require('playwright')` gagal | `NODE_PATH` belum di-set | `export NODE_PATH="$(cygpath -w ~/claude-animation-skills/kit/node_modules)"` |
