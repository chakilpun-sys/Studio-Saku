# Peta fitur Studio Saku vs Studio v8

v8 punya 3 produk yang berbeda-beda dan tumbuh organik. Saku targetnya
5 gaya x 5 paket, tetapi satu mesin dengan kontrak yang sama: yang berbeda
isinya, bukan pabriknya.

## Ditambah (tidak ada / lemah di v8)

- Matriks gaya x paket dengan saklar dari HP.
- Status dan retry per tujuan posting, kunci anti-dobel per tujuan.
- Stok naskah lulus gerbang mutu (minimum 14 episode) di gudang.
- Gerbang mutu sebelum render: hook, konflik, cliffhanger, angka, durasi.
- Papan kuota layanan gratis (Gemini, Actions, Buffer) sebelum habis.
- Analitik per gaya dan per paket untuk keputusan nambah gaya/paket.
- Uji A/B judul dan thumbnail per paket.
- Kompilasi video panjang mingguan dari episode (jalur jam tayang YouTube).
- Backup database berkala ke repo gudang privat + uji pulih.
- Mode berhenti aman: stok bagus habis = berhenti, bukan tayang jelek.
- Saklar darurat per paket dan per gaya (matikan satu tanpa mengganggu lain).
- Kalender musiman (gajian, Lebaran, tahun ajaran) untuk tema episode.
- Komentar penonton ditambang jadi bank ide episode berikutnya.
- Anti-duplikat isi/judul dan catatan lisensi setiap aset (font, musik, gambar).

## Dikurangi / dibuang

- Tiga produk sekaligus sejak awal -> mulai 1 gaya x 1 paket.
- Bahan berita RSS -> basi cepat, risiko hak cipta dan fakta; Saku evergreen.
- Render 3D -> berat, lambat, rawan bocor state; Saku 2D datar.
- Perintah bot yang kompleks -> tombol Terima/Tolak dan saklar saja.
- Setelan teks bebas -> pilihan terbatas yang divalidasi, gagal keras bila salah.
- Posting ke semua platform sejak hari pertama -> paket pertama dulu, Buffer
  hanya jembatan TikTok prioritas.
- Naskah otomatis tanpa gerbang -> semua penulis lewat gerbang mutu yang sama.
- Satu secret membuka semuanya -> secret dipisah per keperluan dan per paket.

## Dipertahankan dari v8 (sudah terbukti)

- Prinsip HP + GRATIS, Cloudflare sebagai otak, GitHub Actions sebagai pabrik.
- Repo gudang privat untuk video, stok, dan bank ide.
- Telegram sebagai remote terima/tolak dan laporan.
- Anti posting dobel, retry, dan penjaga job macet.
- Dokumentasi pemilik yang rapi (panduan + perawatan).
