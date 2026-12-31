# Studio Saku, generasi baru

Status: **proof-of-concept**. Ini jalur bukti kecil, bukan mesin produksi. Tidak ada integrasi API, akun posting, secret, atau biaya berbayar.

## Batas arsitektur

- **Mesin**: belum dibangun penuh.
- **Gaya**: menerima satu-satunya kontrak mesin↔gaya, dokumen `script-v0` di `contracts/script-v0.schema.json`.
- **Target posting**: kelak hanya menerima berkas video final dan caption teks. Belum ada fungsi posting.
- Mesin, gaya, dan target tetap terpisah. Repo ini tidak terhubung atau bergantung pada Studio V8.

## Proof 3D saat ini

Berkas mandiri untuk dicoba di HP tersimpan privat di [`Studio-Saku-Gudang/season-01/scene-001-preview.html`](https://github.com/chakilpun-sys/Studio-Saku-Gudang/blob/main/season-01/scene-001-preview.html). Unduh lalu buka lokal di Chrome; panduan ada di [`docs/HP-QUICKSTART.md`](docs/HP-QUICKSTART.md). GitHub tidak menjalankan HTML dari halaman file, dan hosting/deployment publik tidak diaktifkan.

Proof ini merender dua tokoh serta koridor dari geometri WebGL 3D prosedural langsung di browser: 12 detik, framing portrait, cut kamera, reaksi ringan, dan caption tersinkron. Ini **bukan** video MP4 hasil render atau kualitas karakter 3D produksi. Suara hanya opsi TTS Indonesia yang browser tandai lokal; ketersediaan dan intonasi harus dicek di HP. Tidak ada aset eksternal, API, atau upload.

## Tes gratis

```sh
python3 -m unittest discover -s tests -v
```

Hanya pustaka standar Python; tanpa dependency, API, atau kuota Today. Tes ini memeriksa kontrak naskah, bukan mutu render.

## Tahap berikutnya

Coba satu adegan 10–15 detik di HP dan nilai wajah, gerak, dialog, serta suara yang tersedia. Perbaiki proof dahulu sebelum perluasan. Gaya kedua baru boleh dimulai setelah gaya pertama mandiri selama **14 hari**. Tidak ada klaim sisa kuota Today; kebutuhan render/audio sungguhan atau akses baru akan dilaporkan sebelum dilakukan.

## Referensi

Keputusan serta batas proof dicatat di [`docs/REFERENCE-REVIEW.md`](docs/REFERENCE-REVIEW.md). Catatan tersebut tidak mengaktifkan layanan hosting, API, secret, atau biaya.
