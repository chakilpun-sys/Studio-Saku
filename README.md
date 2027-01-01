# Studio Saku, mesin adegan lokal

Studio Saku adalah **mesin produksi yang sedang dibangun**, bukan demo WebGL yang dianggap selesai. Jalur yang sedang dibentuk: satu naskah `script-v0` berisi maksud dramatik + beat/timing → compiler sutradara internal → adapter gaya → backend render → keluaran video + caption. Posting, akun, target platform, dan kredensial tidak ada di jalur mesin.

## Audit singkat sebelum perubahan ini

Sampai `26cb16b`, kode sudah bisa membangun satu koridor dan dua karakter 3D prosedural, memainkan dialog/caption dan merekam WebM lokal. Tetapi naskah hanya memberi teks, mood, dan rentang waktu; shot dan acting terutama ditebak/di-hardcode di renderer. Itu cukup untuk bukti bahwa WebGL hidup, **tidak cukup untuk menyutradarai romansa**. Ekspor `MediaRecorder` juga berjalan real-time dan belum layak disebut renderer final yang konsisten.

## Mesin yang sedang dibangun

1. **Naskah, satu kontrak:** `contracts/script-v0.schema.json`. Selain cerita dan cue dialog, satu objek ini kini dapat menampung arc (`desire/tension/turn/after`), intent/gaze/gesture per dialog, dan beat tanpa dialog untuk reaksi/jeda. Tetap tidak memuat bahan visual khusus gaya atau target posting.
2. **Compiler sutradara:** `src/machine/director.js` mengubah cue tersebut menjadi rencana waktu internal untuk shot two-shot, dialog karakter, reaksi pendengar, dan gesture semantik. Rencana ini bukan kontrak kedua dan tidak mengatur warna, mesh, atau tekstur.
3. **Adapter gaya:** `src/styles/romance-toon-v1.js` menerjemahkan tindakan seperti menunduk, senyum kecil, anggukan, atau memeluk buku ke rig gaya 01. Romansa siswa di proof hanya lewat perhatian, keraguan, tatapan, jeda, dan kata-kata, tanpa sentuhan mesra/konten dewasa.
4. **Renderer:** `src/machine/scene-engine.js` saat ini adalah viewport 3D WebGL untuk memeriksa staging/timing di browser HP. Ia belum diperlakukan sebagai backend final produksi.
5. **Keluaran:** ekspor WebM lokal + caption tetap proof di HP. MP4 H.264 720×1280 bercaption kini terbukti lewat pabrik GitHub Actions publik untuk fixture netral (12 dtk, 24 fps, 288 frame, senyap); belum ada render privat Sari/Bima, belum ada audio Indonesia tervalidasi, dan belum ada posting. Mesin↔posting kelak tetap hanya video final + caption.

Mesin, satu gaya aktif, dan target posting terpisah. Gaya 2 tetap ditahan sampai gaya 1 mandiri 14 hari. V8 read-only saja; tidak ada key, kode, model, karakter, atau layanan V8 yang dipakai. Tidak ada API berbayar, hosting publik, upload, atau posting; kuota Today tidak diasumsikan.

## Pilihan renderer, dengan batas yang jelas

WebGL **bukan pilihan buruk untuk viewport interaktif lokal di HP**: Three.js sudah dipaketkan, tidak perlu layanan/jaringan, dan GPU ponsel dapat menampilkan staging. Namun ia pilihan buruk bila langsung dianggap renderer produksi: `captureStream` merekam sambil realtime, frame pacing dipengaruhi browser/perangkat, uji software headless sebelumnya hanya sekitar 4–5 fps, dan karakter belum punya rig/face controls produksi. Karena sasaran wajib bisa dioperasikan lewat HP dan gratis, perubahan ini mempertahankan WebGL hanya sebagai backend preview di balik pemisahan sutradara/style; bukan pindah ke Blender yang mengasumsikan desktop atau ke pipeline lain yang belum terbukti bisa dioperasikan dari HP.

## Yang sudah berfungsi / belum

- **Berfungsi:** validator Python + JSON Schema; compiler beat menjadi shot/acting plan yang diuji tanpa render; builder menghasilkan satu HTML offline; renderer WebGL dapat mempratinjau adegan 3D; ekspor WebM lokal pernah membuktikan mux gambar/caption dan file audio pilihan; workflow **Scene factory** di repo publik merender fixture netral menjadi MP4 H.264 12 dtk 720×1280 24 fps di GitHub Actions (run `53130857404`). Mode privat ke Gudang sudah terpasang tetapi belum dijalankan karena secret belum ada.
- **Belum:** rasa romansa pada gambar belum divalidasi setelah rencana acting terhubung; emosi wajah masih rig prosedural sederhana; tidak ada TTS/audio Indonesia tervalidasi; render privat Sari/Bima belum dibuat; ekspor real-time belum stabil/berkualitas produksi; narasi POV episode masih metadata, belum dialog narator yang diproduksi.

Naskah proof asli berada di Gudang privat, bukan repo mesin publik. Fixture di repo ini netral untuk tes.

## Build dan tes lokal gratis

```sh
python3 tools/build_mobile_studio.py
python3 -m unittest discover -s tests -v
```

Builder memakai berkas yang sudah ada; tidak mengunduh dependency saat runtime. Tes compiler JavaScript membutuhkan Node.js (sudah tersedia di CI). Tidak ada tes visual browser/HP pada milestone ini, jadi tidak ada klaim tampilan akhir.

## Dokumen

- [Arsitektur mesin/style/ekspor](docs/ENGINE-v0.md)
- [Status ekspor dan batas bukti](docs/EXPORT-STATUS.md)
- [Telaah referensi V8, baca-saja](docs/REFERENCE-REVIEW.md)
- [Panduan membuka bundel dan menjalankan pabrik dari Android](docs/HP-QUICKSTART.md)
- [Arsitektur pabrik publik + Gudang privat](docs/FACTORY-ARCHITECTURE.md)
- [Roadmap berbasis hasil](docs/FACTORY-ROADMAP.md)
- [Rencana tahap berikut](docs/IMPLEMENTATION-PLAN.md)

## Pabrik di repo publik

Karena Studio-Saku publik, pabrik render berjalan di workflow manual `.github/workflows/scene-factory.yml` pada standard runner publik yang gratis, bukan di repo privat Gudang. Dua mode: `public_fixture` menghasilkan artifact MP4 publik (sudah terbukti, run `53130857404`, 12 dtk 720×1280 24 fps 288 frame, senyap); `gudang_private` membaca `factory/job.json` dari Gudang privat, merender tanpa mencetak naskah, lalu meng-commit MP4 + manifest ke `renders/` di Gudang tanpa artifact publik. Mode privat memerlukan secret `GUDANG_TOKEN` (fine-grained, hanya Gudang) yang disimpan lewat Settings GitHub dan jangan pernah dikirim di chat. Lihat [arsitektur pabrik](docs/FACTORY-ARCHITECTURE.md) dan [roadmap](docs/FACTORY-ROADMAP.md). Tidak ada Gemini/API, biaya berbayar, audio otomatis, Cloudflare, atau posting yang aktif.
