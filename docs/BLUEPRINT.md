# Blueprint Studio Saku

Prinsip: **HP + GRATIS**. Semua dikendalikan dari HP, semua layanan gratis.
Tujuan akhir: **monetisasi**. Terpisah total dari Studio v8 (repo, gudang, Worker,
database, bot, secret, dan akun tujuan semuanya sendiri).

## Kombinasi mesin

| Layanan | Peran |
|---|---|
| Cloudflare Worker + D1 | Otak: tampilan HP, jadwal, antrean, matriks gaya x paket, status per tujuan |
| GitHub Actions | Pabrik: produksi dan posting, CI pada setiap perubahan |
| Repo gudang privat GitHub | Video master, stok naskah, bank ide, backup database |
| Gemini | Menulis naskah dan mengisi suara |
| Telegram | Remote: kirim video/laporan, tombol Terima/Tolak |
| Buffer | Jembatan posting, termasuk TikTok |
| YouTube/Facebook/Instagram/TikTok | Wadah tayang per paket tujuan |

## Lapisan

- **Gaya** menghasilkan video master + metadata netral (judul, naskah, takarir,
  thumbnail, hash isi). Kontrak: `gaya/<nama>/gaya.json`.
- **Mesin inti** menjalankan tahapan generik dan periksa mutu. Tidak mengenal
  gaya/paket tertentu.
- **Paket** menyesuaikan master ke wadahnya lalu memposting.
  Kontrak: `paket/<nama>/paket.json`.
- **Matriks** menentukan pasangan gaya-paket yang aktif, diatur dari HP.

## Gaya pertama: drama-uang

Drama mikro berseri 2D, tokoh dewasa tetap di warung/kos/kontrakan, tema uang
hidup sehari-hari (gaji, utang warung, arisan, harga naik, pinjam-meminjam),
61-90 detik per episode, cliffhanger, satu angka/pelajaran nyata per episode.
Bukan nasihat keuangan dan tidak tampil sebagai ahli keuangan.
Durasi di atas 1 menit strategis untuk syarat monetisasi TikTok dan Shorts;
episode dapat digabung menjadi video panjang mingguan untuk jam tayang YouTube.

Gaya berikutnya (kandidat): penjelasan visual "kenapa", kuis interaktif,
hewan lucu, data/perbandingan kota dan harga.

## Tahapan

1. Fondasi: repo terpisah, mesin inti, kontrak, skema D1, tes, CI. (berjalan)
2. Gaya pertama: dunia/tokoh, stok naskah, suara, gambar 2D, render master.
3. Wadah pertama: satu paket tujuan tersambung, anti-dobel per tujuan.
4. Uji tayang privat: terima/tolak dari HP, belum publik.
5. Hidupkan jadwal otomatis + laporan + papan kuota layanan gratis.
