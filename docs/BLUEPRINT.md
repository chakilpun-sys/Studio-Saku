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

## Pelajaran dari v8 (30 Des 2026)

### Buffer gratis terbatas
Paket gratis Buffer hanya 3 channel dan 10 antrean per channel, jadi tidak
cukup menjadi jalur posting semua paket. Keputusan: posting langsung lewat
API resmi YouTube/Facebook/Instagram dari GitHub Actions sebagai jalur utama;
Buffer hanya jembatan TikTok untuk paket prioritas. Antrean sebenarnya tinggal
di D1 kita; Buffer diisi ulang otomatis saat slotnya kosong. Paket lain
menyusul setelah monetisasi, bukan dipaksa gratis sejak awal.

### Penulis otomatis belum terbukti
Di v8, Gemini sebagai penulis utama menghasilkan banyak naskah jelek dan
penanganannya masih berjalan, belum final. Keputusan Saku bukan anti-Gemini,
melainkan tidak percaya buta pada penulis mana pun: naskah dari sumber apa pun
(Gemini, Muse, atau stok kurasi) harus melewati gerbang mutu (hook, konflik,
cliffhanger, angka/pelajaran, durasi kata) sebelum render; yang jelek dibuang
sebelum membakar kuota. Bila penanganan Gemini di v8 terbukti menghasilkan
naskah bagus secara konsisten, pola itu diadopsi ke Saku.

Autopilot tetap penuh untuk produksi, jadwal, dan posting. Stok naskah lulus
mutu dijaga minimum 14 episode di gudang, sehingga pabrik berjalan sendiri
berminggu-minggu tanpa chakil; persetujuan manusia hanya berbatch saat stok
diisi ulang, bukan per episode. Bila stok bagus habis, produksi berhenti
daripada menayangkan naskah jelek. Performa episode dipakai memilih tema
berikutnya.

## Tangga biaya: studio membiayai dirinya sendiri

Prinsip HP + GRATIS berlaku untuk memulai. Layanan berbayar hanya
dipertimbangkan dari hasil monetisasi studio sendiri, bukan dari kantong
chakil, dengan urutan: (1) Buffer berbayar untuk menambah channel TikTok
paket berikutnya, (2) API penulis berbayar bila terbukti menaikkan mutu dan
jumlah naskah lulus gerbang, (3) kuota/render tambahan bila antrean terbukti
menahan pertumbuhan. Setiap kenaikan biaya harus dibayar oleh pendapatan
yang sudah masuk dan bisa dimatikan kembali ke mode gratis.

Pengawasan tidak terus-menerus: stok minimum 14 episode membuat pabrik
autopilot berminggu-minggu; Muse memeriksa terjadwal dan hanya melapor saat
tonggak atau hambatan pemilik akun. Bila kuota Muse habis, studio tetap
berjalan dari stok dan berhenti aman saat stok bagus habis, bukan menayangkan
naskah jelek.
