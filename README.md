# Studio Saku, generasi baru

Status: **proof-of-concept**. Repo ini memulai jalur bukti kecil, bukan mesin produksi. Tidak ada integrasi API, akun posting, secret, atau biaya berbayar.

## Batas arsitektur

- **Mesin**: nantinya mengorkestrasi proses umum; belum dibangun di tahap ini.
- **Gaya**: menerima satu kontrak mesin↔gaya, yaitu dokumen naskah JSON `script-v0` yang spesifikasinya ada di `contracts/script-v0.schema.json`.
- **Target posting**: menerima hanya berkas video final dan caption teks. Target/akun dipilih di luar kontrak itu. Belum ada fungsi posting.
- Mesin, gaya, dan target tetap terpisah. Tidak ada koneksi atau ketergantungan pada Studio V8.

## Proof saat ini

Untuk HP, gunakan satu berkas privat `scene-001-preview.html` di repo `Studio-Saku-Gudang/season-01/`. Berkas ini memuat snapshot adegan proof, jadi tidak perlu memilih JSON terpisah. Unduh berkas lalu buka lokal di Chrome; panduan langkah demi langkah ada di `docs/HP-QUICKSTART.md`.

GitHub **tidak menjalankan HTML pada halaman file repo**: halaman file menampilkan source code; tautan Raw mengirimkannya sebagai `text/plain`. Itu sebabnya preview harus diunduh dan dibuka sebagai berkas `.html` lokal. Kami tidak mengaktifkan hosting/deployment publik.

Preview terbaru adalah motion-comic ilustratif 2D dalam SVG/CSS mandiri: framing portrait, koridor hujan dengan cahaya dingin/hangat, close-up sederhana, dan beat reaksi. Dialog juga dirapikan. Ini tetap simulasi browser, bukan render 3D atau ekspor video/audio. Tombol suara hanya aktif untuk suara Indonesia yang browser tandai lokal; tanda itu bukan audit jaringan menyeluruh. Tidak ada aset eksternal atau pemanggilan API.

## Tes gratis

```sh
python3 -m unittest discover -s tests -v
```

Hanya pustaka standar Python; tanpa dependency, API, atau kuota Today. Belum menyiapkan CI.

## Tahap berikutnya

Nilai dulu adegan 10–15 detik di HP: apakah dua tokoh terasa berhadapan, dialog/intonasinya hidup, dan durasinya pas? Revisi wajah/suara sebelum memperluas. Gaya kedua baru boleh dimulai setelah gaya pertama mandiri selama **14 hari**. Tidak ada klaim tentang sisa kuota Today; jika bukti berikutnya perlu render/audio sungguhan atau akses baru, kebutuhan itu akan dilaporkan sebelum dilakukan.

## Referensi dan backlog

Telaah read-only referensi yang dikirim, keputusan adopsi/penundaan, dan arah iterasi visual/motion dicatat di [`docs/REFERENCE-REVIEW.md`](docs/REFERENCE-REVIEW.md). Catatan itu tidak menambah dependency, secret, API, atau layanan berbayar. Proof visual baru tetap menunggu penilaian akhir wajah/suara di HP sebelum perluasan.
