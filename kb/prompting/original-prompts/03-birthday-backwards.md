# Original project prompt (birthday-backwards), 2026-11-26T17:41:28.925Z UTC

Verbatim user text from the Claude Code transcript (system reminders removed).

````text
MINECRAFT ANIMATION – EVERYONE GETS A GIFT ON THEIR 21ST BIRTHDAY 💀
Buat video animasi 3D Minecraft dari script dan storyboard di bawah, menggunakan metodologi pada:
`C:\Users\Administrator\Desktop\CLAUDE - IBRA\MINECRAFT-ANIMATOR\prompt.md`
Ikuti seluruh metodologi bagian B.
Proyek referensi:

* `MINECRAFT-ANIMATOR\what-if-spinning\` (prioritas utama)
* `MINECRAFT-ANIMATOR\nobody-leaves\`

Gunakan kembali engine dan sistem yang sudah ada. Jangan membuat engine baru dari nol dan jangan mengubah folder proyek referensi.
1. ASET

* Skin karakter utama: gunakan skin-utama.png yang sudah tersedia di proyek referensi. Periksa terlebih dahulu.
* Skin karakter Wons, Elbat, Riah, Koob, Hsif, dan Lana: periksa apakah tersedia di folder aset. Jangan mengasumsikan skin tersedia.
* Resource pack: `C:\Users\Administrator\Desktop\CLAUDE - IBRA\MINECRAFT-ANIMATOR\FreshAnimations_v1.11.2_26.1+`

Jika skin karakter lain tidak tersedia, laporkan dan usulkan penggunaan skin sementara yang sesuai. Jangan membuat atau mengganti skin tanpa persetujuan.
2. SETTING VIDEO

* Format: 9:16, 2K (1440 × 2560)
* FPS: 30
* Target durasi: ±45–50 detik
* Engine: Three.js r169 voxel
* Renderer: headless melalui Playwright, sesuai engine referensi
* Voiceover: Kokoro lokal
* Bahasa VO: English
* Narasi: gunakan script persis, jangan mengubah wording.
* Gaya narasi: fast-paced, chaotic comedy storytelling.
* Waktu: siang cerah untuk seluruh contoh hadiah, kemudian transisi ke malam untuk pesta ulang tahun Lana.
* Lokasi: Minecraft plains village dengan beberapa area khusus untuk setiap hadiah.
* Ekspresi: ekspresif untuk seluruh karakter.
* Efek: clean Minecraft-style effects, tetapi comedic exaggeration diperbolehkan.

Gunakan pengaturan VO sesuai metodologi `prompt.md`, termasuk pipeline Kokoro, stretch 80%, pitch +3 semitone, dan pemadatan jeda.
3. ALUR KERJA WAJIB
Sebelum mulai produksi:

1. Periksa folder proyek referensi dan struktur engine.
2. Periksa seluruh skin dan aset yang tersedia.
3. Tentukan bagaimana setiap scene akan dibuat menggunakan engine yang sudah ada.
4. Hitung estimasi durasi setiap baris VO setelah efek Kokoro.
5. Periksa apakah seluruh storyboard muat dalam target durasi.
6. Berikan rencana produksi singkat, termasuk kebutuhan aset tambahan dan potensi keterbatasan teknis.

Jangan mulai produksi sebelum saya menyetujui rencana tersebut.
Setelah disetujui:

1. Buat sampel 3–4 voice Kokoro.
2. Tampilkan sampel dan durasi masing-masing.
3. Produksi VO setelah voice dipilih.
4. Implementasikan seluruh scene di `story.js`.
5. Render stills dan contact sheet untuk pengecekan.
6. Perbaiki masalah kamera, model, animasi, dan blocking.
7. Render video final dan lakukan QA.

4. STORYBOARD DAN CAMERA DIRECTION
Gunakan storyboard berikut sebagai panduan utama. Setiap kalimat VO harus memiliki visual yang relevan.
SCENE 1 – THE TOWN'S WEIRD TRADITION
Voiceover:
"In this town, turning 21 is a pretty big deal because you get a gift based on what your name spells backwards."
Visual:

* Mulai dengan establishing shot sebuah Minecraft plains village yang ramai.
* Perlihatkan beberapa villager dan player berjalan di sekitar desa.
* Kamera bergerak maju melewati desa menggunakan smooth cinematic tracking shot.
* Perlihatkan aktivitas ulang tahun di background.
* Tampilkan seseorang menerima hadiah ulang tahun dari temannya.
* Pastikan penonton memahami bahwa setiap orang yang berulang tahun ke-21 mendapatkan hadiah berdasarkan nama yang dibalik.

Camera direction:

* Elevated wide establishing shot.
* Smooth forward tracking.
* Lakukan push-in singkat ke aktivitas pemberian hadiah.
* Gunakan hard cut untuk masuk ke scene berikutnya.

SCENE 2 – WONS GETS SNOW
Voiceover:
"For example, my friend Wons turned 21 and got a freaking snowman toy. Bro literally unlocked winter DLC."
Visual:

* Wons berdiri di depan birthday cake.
* Teman-temannya menyerahkan sebuah snowman toy kecil.
* Wons menerima dan memegang mainan tersebut dengan sangat antusias.
* Saat narator mengatakan "Bro literally unlocked winter DLC", tampilkan efek salju kecil di sekitar Wons.
* Buat efek tersebut terasa seperti mini winter biome yang muncul secara absurd.

Camera direction:

* Medium shot Wons.
* Quick push-in saat hadiah diberikan.
* Cut ke close-up snowman toy.
* Kembali ke reaksi Wons.
* Gunakan quick transition ke scene Elbat.

SCENE 3 – ELBAT GETS A TABLE
Voiceover:
"Then Elbat got an actual study table. Congratulations, you're now furniture."
Visual:

* Elbat membuka hadiah ulang tahunnya.
* Tampilkan sebuah Minecraft study table yang benar-benar terlihat seperti meja belajar vanilla.
* Elbat melihat meja tersebut dengan ekspresi bingung.
* Elbat kemudian berdiri canggung di samping meja seperti dirinya juga merupakan bagian dari furnitur.

Camera direction:

* Medium shot saat Elbat membuka hadiah.
* Quick pan dari ekspresi Elbat menuju meja.
* Low-angle shot untuk memperlihatkan meja.
* Cut kembali ke Elbat dengan pose kaku yang lucu.

PENTING: Model meja harus mengikuti desain furniture Minecraft yang blocky dan konsisten dengan visual vanilla. Jangan menggunakan meja realistis atau model yang tidak sesuai dengan Minecraft.
SCENE 4 – RIAH GETS A NEW HAIRSTYLE
Voiceover:
"And Riah? He got a whole new hairstyle. Bro went to a birthday party and came back with a barber sponsorship."
Visual:

* Riah berdiri menghadap kamera.
* Seorang barber mendekatinya.
* Barber melakukan animasi haircut menggunakan gunting.
* Setelah haircut selesai, tampilkan hairstyle baru Riah.
* Riah melakukan pose percaya diri seperti baru mendapat celebrity makeover.

Camera direction:

* Front medium shot.
* Quick cut saat proses haircut.
* Reveal hairstyle menggunakan dramatic push-in.
* Quick camera orbit untuk memperlihatkan hairstyle dari beberapa sudut.

PENTING: Hairstyle baru harus terlihat jelas dan tetap mempertahankan proporsi kepala serta gaya karakter Minecraft.
SCENE 5 – THE GIFTS GET WEIRDER
Voiceover:
"But the gifts just keep getting weirder."
Visual:

* Buat quick montage beberapa karakter membuka hadiah ulang tahun.
* Gunakan ekspresi karakter yang semakin absurd.
* Tempo visual mengikuti narasi fast-paced.

Voiceover:
"My friend Koob got a giant freaking book, and Hsif got an actual fish. Like, congratulations, you just received your own distant cousin."
Visual Koob:

* Koob membuka hadiah ulang tahun.
* Reveal sebuah buku berukuran sangat besar.
* Ukuran buku harus jauh lebih besar dari ukuran normal item Minecraft.
* Koob terlihat kesulitan mengangkat atau memegang buku tersebut.

Camera direction Koob:

* Medium shot saat membuka hadiah.
* Low-angle shot untuk menonjolkan ukuran buku.
* Quick cut ke reaksi Koob.

Visual Hsif:

* Hsif menerima ikan di dalam glass tank berisi air.
* Hsif melihat ikan tersebut.
* Cut ke ikan yang melihat balik ke arah Hsif.
* Buat momen tersebut terasa canggung dan absurd, seperti dua saudara jauh yang baru bertemu.

Camera direction Hsif:

* Medium shot Hsif menerima hadiah.
* Close-up ikan di dalam aquarium.
* Reverse shot ke wajah Hsif.
* Kembali ke ikan untuk comedic reaction.

SCENE 6 – LANA'S 21ST BIRTHDAY PARTY
Voiceover:
"Anyway, my friend Lana is turning 21 tonight, and everyone's throwing her a huge birthday party."
Visual:

* Transisi dari suasana siang ke malam.
* Tampilkan pesta ulang tahun Minecraft yang meriah.
* Gunakan balloons, birthday cake, lanterns, dan dekorasi ulang tahun.
* Lana berdiri di tengah pesta.
* Beberapa karakter lain menari, melompat, tertawa, dan merayakan ulang tahunnya.
* Pastikan suasana terlihat ramai dan menyenangkan.

Camera direction:

* Wide elevated establishing shot.
* Smooth dolly-in menuju Lana.
* Gunakan medium shot yang memperlihatkan Lana dan teman-temannya.

Voiceover:
"She's super excited about her gift..."
Visual:

* Kamera bergerak mendekati Lana.
* Transition ke medium close-up.
* Lana tertawa dengan sangat antusias.
* Kepalanya sedikit mendongak saat tertawa.
* Tambahkan subtle body movement agar animasi tertawa terlihat natural.
* Lana harus terlihat benar-benar bahagia dan excited.
* Background pesta tetap aktif dengan karakter lain yang merayakan ulang tahunnya.

Camera direction:

* Medium close-up.
* Smooth dolly-in.
* Fokus utama pada ekspresi wajah Lana.

Voiceover:
"...but I just realized something."
Visual dan camera direction:

* Tepat saat narator mengatakan "but I just realized something", kamera mulai melakukan noticeable cinematic zoom ke wajah Lana.
* Zoom harus terasa semakin dekat dan sedikit exaggerated untuk membangun comedic tension.
* Akhiri dengan extreme close-up wajah Lana.
* Lana harus tetap tertawa bahagia sepanjang proses zoom.
* Jangan mengubah ekspresi wajah Lana.
* Jangan membuat Lana terlihat bingung, curiga, takut, atau menyadari sesuatu.
* Dia harus benar-benar tidak mengetahui apa yang akan terjadi.

PENTING: Kontras antara Lana yang sangat bahagia dan narrator yang tiba-tiba menyadari sesuatu merupakan inti komedi dari ending ini.
SCENE 7 – BLACKOUT
Tepat setelah narrator menyelesaikan kata:
"something."
Lakukan:

* Instant HARD CUT ke layar hitam sepenuhnya.
* Jangan gunakan fade-out.
* Jangan gunakan transition animation.
* Jangan menampilkan teks.
* Jangan menambahkan visual lainnya.
* Pertahankan layar hitam untuk masuk ke bagian voiceover berikutnya.

Audio juga harus mengikuti prinsip hard cut sesuai metodologi audio di `prompt.md`.
5. CAMERA DAN ANIMATION REQUIREMENTS
Gunakan prinsip berikut untuk seluruh scene:

* Gunakan smooth camera interpolation.
* Gunakan variasi wide shot, medium shot, close-up, low angle, tracking, dolly, dan push-in.
* Setiap perpindahan scene menggunakan hard cut.
* Hindari camera jitter dan random camera movements.
* Jangan biarkan karakter berdiri kaku saat VO berjalan.
* Setiap karakter harus memiliki idle animation, head movement, dan gesture yang sesuai dengan situasi.
* Pastikan karakter berinteraksi dengan objek secara fisik dan masuk akal.
* Jangan membuat karakter menembus objek.
* Gunakan Minecraft vanilla-style geometry dan textures.
* Pertahankan konsistensi model karakter antar-scene.
* Kamera harus selalu memprioritaskan objek atau karakter yang sedang dibahas narrator.
* Jangan menambahkan efek berlebihan yang menutupi karakter atau objek utama.

6. AUDIO DAN VOICEOVER
Gunakan Kokoro lokal sesuai metodologi dalam `prompt.md`.

* Bahasa: English (American).
* Gaya: Fast-paced, energetic, sarcastic comedy narration.
* Narasi harus terdengar natural, bukan seperti pembacaan berita.
* Pertahankan comedic delivery pada kata-kata seperti "freaking", "literally", "Bro", "Congratulations", dan "OH HELL NAH".
* Gunakan Stretch 80% dan Pitch +3 semitone sesuai pipeline yang sudah ada.
* Pastikan VO mengisi sekitar 85–90% durasi shot.
* Sinkronkan aksi visual dengan kata-kata yang sedang diucapkan.
* Jangan memotong kata atau kalimat untuk mengejar durasi.
* Jangan mengubah script tanpa persetujuan.

7. QUALITY ASSURANCE
Sebelum menyerahkan hasil:

* Periksa seluruh scene melalui stills dan contact sheet.
* Pastikan semua karakter berada pada posisi yang benar.
* Pastikan hadiah sesuai dengan deskripsi.
* Pastikan model meja, buku, ikan, snowman, dan hairstyle terlihat sesuai visual Minecraft.
* Pastikan tidak ada animasi patah atau glitch.
* Pastikan kamera tidak menabrak objek atau masuk ke dalam model.
* Pastikan ekspresi karakter terbaca.
* Pastikan seluruh VO sinkron dengan animasi.
* Pastikan ending zoom Lana diikuti hard cut to black.
* Periksa durasi, resolusi, FPS, loudness, dan voice-over-bed sesuai checklist `prompt.md`.

Kirimkan video final dan contact sheet setelah render.
8. ORIGINAL VOICEOVER SCRIPT


SCENE 1 – THE TOWN'S WEIRD TRADITION
Voiceover:
"In this town, turning 21 is a pretty big deal because you get a gift based on what your name spells backwards."

* Start with an establishing shot of a lively Minecraft village.
* Show several villagers and players walking around.
* The camera moves forward through the village using a smooth cinematic tracking shot.
* Show a birthday celebration happening in the background.
* Briefly focus on a birthday gift being presented to someone.
* Establish that receiving a backwards-name gift is a normal tradition in this town.

SCENE 2 – WONS GETS SNOW
Voiceover:
"For example, my friend Wons turned 21 and got a freaking snowman toy. Bro literally unlocked winter DLC."

* Cut to Wons standing in front of a birthday cake.
* His friends hand him a small snowman toy.
* Use a quick push-in toward the gift.
* Show Wons excitedly holding the snowman.
* Add a funny exaggerated reaction as if he just received the greatest gift ever.
* Briefly show a miniature snowy environment or snow particles around him to visually emphasize the winter DLC joke.
* Quickly transition to the next character.

SCENE 3 – ELBAT GETS A TABLE
Voiceover:
"Then Elbat got an actual study table. Congratulations, you're now furniture."

* Show Elbat opening his birthday present.
* Reveal an actual Minecraft study table.
* Use a quick camera pan from Elbat's face toward the table.
* Elbat looks at the table, then sits behind it.
* Add a short comedic shot of him awkwardly standing beside the table like he is part of the furniture.
* Transition quickly.

SCENE 4 – RIAH GETS A NEW HAIRSTYLE
Voiceover:
"And Riah? She got a whole new hairstyle. Bro went to a birthday party and came back with a barber sponsorship."

* Start with Riah facing the camera.
* A barber character approaches her.
* Use a quick camera cut during the haircut.
* Reveal Riah with a completely different hairstyle.
* Make her confidently pose as if she just got a celebrity makeover.
* Add a quick dramatic camera orbit around her new hairstyle.

SCENE 5 – THE GIFTS GET WEIRDER
Voiceover:
"But the gifts just keep getting weirder."

* Use a quick montage of birthday presents being opened.
* Show different Minecraft characters reacting to increasingly ridiculous gifts.
* Use fast camera cuts and snappy framing.

Voiceover:
"My friend Koob got a giant freaking book, and Hsif got an actual fish. Like, congratulations, you just received your own distant cousin."

* Show Koob opening an enormous book.
* The book should be comically oversized compared to his character.
* Use a low-angle shot to emphasize its size.
* Cut to Hsif receiving a fish inside a water-filled glass tank.
* Show Hsif looking at the fish.
* Then cut to the fish looking directly back at him.
* Make the moment visually awkward and funny, as if they are distant relatives meeting for the first time.

SCENE 6 – LANA'S 21ST BIRTHDAY PARTY
Voiceover:
"Anyway, my friend Lana is turning 21 tonight, and everyone's throwing her a huge birthday party."

* Transition into a lively Minecraft birthday party at night.
* Start with a wide establishing shot showing the decorated party area.
* Include balloons, cake, lanterns, birthday decorations, and several Minecraft characters celebrating.
* Show Lana standing in the middle of the party.
* Other characters are dancing, jumping, laughing, and celebrating around her.
* Slowly move the camera toward Lana.

Voiceover:
"She's super excited about her gift..."

* Transition into a medium close-up of Lana.
* Lana is laughing enthusiastically.
* Her head tilts slightly backward while laughing.
* Add subtle body movements to make the laughter feel natural.
* She should look genuinely happy and excited about her upcoming gift.
* Keep the party celebration visible in the background.

Voiceover:
"...but I just realized something."

* Begin a noticeable cinematic zoom toward Lana's face.
* Gradually tighten the framing until reaching an extreme close-up.
* Lana must continue laughing happily throughout the entire zoom.
* DO NOT change her facial expression.
* DO NOT make her look confused, suspicious, or worried.
* She must remain completely unaware of what is about to happen.

SCENE 7 – BLACKOUT
Immediately after the narrator finishes saying "something":

* Perform an instant HARD CUT to a completely black screen.


FINAL INSTRUCTION:
Before doing any production, inspect the reference project, verify available assets, calculate the actual Kokoro voiceover duration, and present a production plan.
Wait for my approval before generating voiceovers or modifying the project files.
Follow `prompt.md` methodology throughout the entire production process.
````
