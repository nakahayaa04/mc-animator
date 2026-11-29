# Prompting guide (how to get consistent results from Claude)

Principles that worked in the 5 projects:
1. Always point Claude at this KB (or the kit) and name the reference project to copy. Say "reuse engine, jangan ubah folder referensi".
2. Ask for inspection + plan first; approve explicitly ("Setuju, mulai").
3. Report a problem with **time, what you see, and what it should be** ("at 14/15 seconds, the door glitched, karakterku way too far from the door").
4. One revision message = a numbered list; end with "sisanya aku serahin ke kamu" only when you accept Claude's judgment for the rest.
5. Ask for stills/contact sheet before full renders.

## Examples (real ones marked ★)
| Goal | Prompt |
|---|---|
| New animation | Use `PROMPT_TEMPLATES.md` T1. |
| Improve an animation ★ | "animasi masih kurang smooth, kaya unreal pas napakin kaki, ada shot2 yang kurang" |
| Fix collision ★ | "pas udah gede karakterku mau masuk rumah, itu ada kaya nembus gitu, itu di benerin, gabisa nembus, jadi ancur aja" |
| Fix player rigging ★ | "bagian2 joint tu suka kaya ngebug gitu, kaya colliding one another, coba cekin lagi rig2 bendy partsnya biar smooth" |
| Fix mob rigging | "Golem di detik 41 kakinya tembus bak mobil; cek pivot kaki golem dan CAR_BED, kirim still samping sebelum render." |
| Fix face rigging ★ | "animasi matanya ga singkron ... keliatan kaya juling di beberapa frame" |
| Fix camera ★ | "bagian 'taller than a mountains' itu bisa ga shotnya dibikin stable, kaya goyang banget, jadi highlight character ku aja membesar" |
| Model accuracy ★ | "add an actual 'Grass' from minecraft. jadi pas scene 'touch grass' tuh beneran nyentuh grass" |
| Model accuracy | "Kasurnya harus seperti bed vanilla (tinggi 9 px, tekstur entity/bed/red), bukan balok. Cek dengan still close-up." |
| Rendering bug | "Di 0:22 ada flicker bayangan di tembok rumah; cek shadow frustum shot itu, jangan ubah shot lain." |
| Add a mob | "Tambah cow vanilla (model CowModel, tekstur 64×64 dari jar), pakai Actor dengan gait FA cow_animations.jpm. Kirim still depan/samping dulu." |
| Add a player character ★ | "skin ibu pakai paw.png di folder MINECRAFT-ANIMATOR" (+ Claude dumps face pixels, adds LAYOUTS entry) |
| Cinematic scene | "Shot 3: low angle tilt-up, karakter jalan ke lensa, fov 40, hard cut ke wide elevated. Cek subjek di dalam hfov." |
| Optimize render | "Render 2K terlalu lama; turunkan blur K di shot statis ke 1–2, jangan ubah tampilan, laporkan waktu render sebelum/sesudah." |
| Improve engine safely | "Tambah fitur X di copy engine proyek ini saja; jangan sentuh kit/proyek lama; jelaskan file yang berubah dan uji dengan stills shot lama." |
| Audio ★ | "voice overnya ada beberapa moment kalah sama suara background videonya" |
| VO fill ★ | "pake am adam dengan effectnya ... fill atleast 90% ... kurang2in pake bro" |

## Anti-patterns seen
- Asking for exact script AND no silence (conflict) → say which wins.
- Not naming the skin → Claude must ask; it may not invent one.
- Asking for 16:9 late → every camera must be re-framed.
