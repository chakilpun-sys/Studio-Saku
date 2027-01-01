# Studio Saku, mesin adegan lokal

Studio Saku mulai dibangun bertahap sebagai mesin produksi cerita 3D yang bisa dioperasikan dari HP dan tidak bergantung pada API berbayar. Tahap ini sudah lebih dari mock: naskah `script-v0` menggerakkan ruang sekolah 3D WebGL, dua model toon prosedural, framing dialog bertransisi halus, seragam lebih matte, ekspresi/reaksi, caption, TTS lokal untuk pratinjau, dan ekspor WebM dengan satu file dialog lokal opsional.

## Batas keras

- **Hanya satu kontrak mesin↔gaya:** [`contracts/script-v0.schema.json`](contracts/script-v0.schema.json). Tidak ada metadata gaya tambahan di naskah.
- **Kontrak mesin↔posting:** hanya video final + caption teks. Repo ini belum mem-posting dan tidak menyimpan akun/target.
- Mesin, satu gaya aktif, dan target posting tetap terpisah. Gaya 2 ditahan sampai gaya 1 berjalan mandiri 14 hari.
- V8 hanya referensi baca-saja; tidak ada kode, model, karakter, naskah, key, atau akses V8 yang dipakai.
- Tanpa API, secret, unggah, hosting publik, atau posting. Tidak ada klaim sisa kuota Today.

## Mesin tahap ini

- Sumber runtime: `src/machine/scene-engine.js`.
- Satu gaya aktif: `src/styles/romance-toon-v1.js`.
- Pustaka 3D: Three.js 0.149.0, dipaketkan lokal dan berlisensi MIT; runtime tidak mengunduh apa pun.
- Builder offline: `tools/build_mobile_studio.py` merakit satu HTML yang bisa dibuka lokal, tanpa server.
- Fixture publik untuk tes: [`fixtures/contract-example.json`](fixtures/contract-example.json). Naskah asli proof hanya disimpan di Gudang privat; naskah itu tidak masuk repo mesin publik.
- Bundel HP uji ada di repo privat [`Studio-Saku-Gudang/season-01/scene-001-preview.html`](https://github.com/chakilpun-sys/Studio-Saku-Gudang/blob/main/season-01/scene-001-preview.html).

Bundel menampilkan adegan 3D nyata secara lokal. TTS browser tetap hanya pratinjau. Untuk suara di video, pilih satu rekaman dialog/voice-over dari HP; mesin merutekannya lokal ke audio WebM bersama gambar+caption, tanpa mengunggah file. Tanpa file, WebM tetap senyap. Ini belum MP4 dan belum karakter produksi/manual-rig; kompatibilitas ekspor audio di HP belum diverifikasi. Renderer software otomatis memakai resolusi internal lebih rendah untuk mengurangi beban, sedangkan ukuran WebM tetap 720×1280; ini membantu, tetapi belum mencapai gerak 24 fps di headless.

## Build dan tes gratis

```sh
python3 tools/build_mobile_studio.py
python3 -m unittest discover -s tests -v
```

Builder memakai berkas yang sudah ada di repo; tanpa akses jaringan, API, secret, atau biaya. Tes otomatis memeriksa kontrak dan bundel. Pemeriksaan browser headless bukan klaim performa di HP fisik.

## Dokumen

- [Arsitektur mesin/style/ekspor](docs/ENGINE-v0.md)
- [Telaah video dan pipeline V8, baca-saja](docs/REFERENCE-REVIEW.md)
- [Panduan membuka bundel dari Android](docs/HP-QUICKSTART.md)
- [Rencana tahap berikut](docs/IMPLEMENTATION-PLAN.md)
- [Status kualitas ekspor yang benar-benar diuji](docs/EXPORT-STATUS.md)

Studio dibangun maju per tahap; tidak menunggu pengujian HP berulang sebelum pekerjaan repo berjalan.
