# Arsitektur mesin Studio Saku

## Jalur produksi dan batas kontrak

```text
script-v0 (cerita, arc, cue, performance + beats)
    → validator
    → director compiler (rencana shot/acting internal, tidak disimpan sebagai kontrak kedua)
    → adapter gaya (gesture semantics → rig visual style 01)
    → renderer backend (WebGL preview saat ini)
    → video final + caption (kontrak mesin↔posting; posting belum diaktifkan)
```

`script-v0` adalah satu-satunya input mesin↔gaya. Posting target, akun, jadwal, atau token tidak ditambahkan ke sana. Sumber schema: `contracts/script-v0.schema.json`; `dramatic_arc`, `beats`, serta intent/gaze/gesture adalah field opsional di dalam kontrak yang sama agar contoh lama tetap sah. Mereka menyatakan maksud cerita/performa, bukan warna, kamera/lensa khusus style, model, material, atau aset.

Output compiler `src/machine/director.js` hanyalah struktur runtime yang dibangun dari naskah: interval dialog → shot karakter; beat reaksi → shot pendengar; beat opening/closing bersama → two-shot; jeda yang tidak ditandai → shared hold. `src/styles/romance-toon-v1.js` menerjemahkan tindakan semantik itu ke rig lokal. Layer renderer tidak boleh mengarang arc cerita atau mengganti maksud dialog.

## Cara membangun rasa romansa, bukan tempelan dekorasi

Adegan harus memiliki keinginan sederhana, keraguan, perubahan, lalu keadaan setelah perubahan. Dialog diberi tujuan (mis. mengakui perhatian atau mengundang), arah pandang, dan gesture. Beat tanpa dialog menyediakan ruang untuk melihat/menyadari/membalas emosi. Contoh privat adegan 001: Sari memastikan Bima menyimpan halaman bertandanya; reaksi Bima pada buku menjadi bukti ia menghargai tulisannya; ajakan menulis bersama dan jawaban singkat menyelesaikan perubahan. Kedekatan ditampilkan melalui jeda, ekspresi, perhatian pada benda dan respons, bukan sentuhan. Naskah tetap dua siswa, aman, dan tidak memuat konten dewasa.

## Modul repositori

- `contracts/script-v0.schema.json`: schema input tunggal.
- `src/validate_scene.py`: validator Python standar; memeriksa referensi tokoh, waktu, beat, overlap, dan field tertutup.
- `src/machine/director.js`: compiler rencana semantik yang bebas renderer.
- `src/machine/scene-engine.js`: backend preview WebGL, geometri/set, kamera 9:16 dan caption. Ia menerima rencana sutradara, tidak lagi memutus seluruh acting hanya dari pembicara/mood.
- `src/styles/romance-toon-v1.js`: satu adapter desain toon; memetakan gesture bernama ke kepala, mulut, lengan, dan props rig.
- `src/mobile-studio.template.html` + `src/styles/mobile-studio.css`: halaman offline untuk naskah lokal/pratinjau/ekspor.
- `tools/build_mobile_studio.py`: menggabungkan aset lokal, schema fixture, compiler dan backend menjadi HTML mandiri.
- `fixtures/contract-example.json`: contoh netral publik. Naskah asli dan preview cerita berada di `Studio-Saku-Gudang` privat.

## Keputusan renderer

WebGL/Three.js cocok sebagai preview all-HP/offline karena tidak perlu server, akun, atau layanan, dan mampu menunjukkan staging 3D di browser. Ia tidak cukup sebagai klaim final produksi: `MediaRecorder` real-time mengikuti frame pacing browser, uji headless SwiftShader sebelumnya lambat, suara lokal/TTS tidak tervalidasi di HP, dan model masih prosedural tanpa facial rig ekspresif. Karena itu renderer dipisahkan dari director/style; pekerjaan berikutnya bukan mengulang tes WebGL kosmetik, melainkan meningkatkan ekspresi/acting, menentukan ekspor deterministik yang benar-benar bisa dioperasikan dari HP gratis, lalu verifikasi terarah. Blender memerlukan asumsi desktop yang bertentangan dengan syarat operasi HP; engine lain belum terbukti lebih praktis untuk alur ini, jadi belum dipilih.

## Batas dan status ekspor

- Satu gaya 01; gaya 02 menunggu syarat kemandirian 14 hari.
- TTS lokal browser hanya preview dan tergantung suara pada perangkat. Audio WebM menerima file audio lokal opsional; tanpa file, senyap.
- MP4/H.264, suara Indonesia lokal siap pakai, facial rig produksi, dan ekspor offline frame-stabil belum tersedia.
- Referensi V8 hanya diamati read-only pada ritme/komposisi; tidak ada aset/konten yang disalin.
- Lihat `EXPORT-STATUS.md` untuk bukti teknis yang benar-benar pernah dilakukan.
