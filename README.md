# Studio Saku

Pabrik video otomatis prinsip **HP + GRATIS**, berdiri sendiri dan terpisah total dari Studio v8.

## Prinsip arsitektur

Tiga lapisan yang tidak saling kenal langsung:

1. **Gaya** (`gaya/`) — urusan isi: naskah, suara, gambar, durasi, takarir. Hasilnya video master + metadata netral. Gaya tidak tahu video diposting ke mana.
2. **Mesin inti** (`src/core/`) — orkestrator generik: ide -> naskah -> suara -> render -> periksa mutu -> siap. Mesin tidak mengenal gaya atau paket secara khusus; keduanya mendaftar lewat kontrak yang sama.
3. **Paket tujuan** (`paket/`) — urusan wadah: akun platform mana, jadwal, judul/hashtag khas akun, privasi. Paket menerima video master dan mempostingnya. Paket tidak tahu video dibuat dengan gaya apa.

Di tengahnya ada **matriks** gaya x paket: gaya mana boleh masuk paket mana. Target akhir 5 gaya x 5 paket, mulai dari 1 x 1. Menambah gaya atau paket tidak menyentuh yang lain.

## Aturan keras

- Setelan rusak atau nama tak dikenal = **gagal keras**, tidak pernah diam-diam jatuh ke pilihan lain.
- Status posting **per tujuan**, bukan per video. Retry satu platform tidak memposting ulang platform lain (kunci anti-dobel per tujuan).
- Secret dipisah per keperluan dan per paket; tidak ada satu kunci yang membuka semuanya.
- CI menjalankan seluruh tes pada setiap perubahan. Tidak ada deploy buta.
- Repo ini publik agar menit GitHub Actions longgar; video, stok naskah, dan data privat tinggal di repo gudang privat terpisah. Jangan pernah commit secret atau data privat ke sini.

## Status

Tahap 1 (fondasi): mesin inti, kontrak gaya/paket, skema database, gaya pertama `drama-uang`, paket pertama `paket-01`, tes, dan CI.

Lihat `docs/BLUEPRINT.md` untuk rancangan lengkap dan tahapan.
