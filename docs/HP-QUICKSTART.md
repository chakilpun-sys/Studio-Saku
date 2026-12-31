# Buka scene proof di HP (offline/local)

Preview satu berkas ada di repo privat **Studio-Saku-Gudang**, path `season-01/scene-001-preview.html`. Berkas ini berisi snapshot scene 12 detik; sumber naskah kontraknya tetap `scene-001.json`.

## Langkah di Android

1. Buka halaman file `season-01/scene-001-preview.html` di GitHub menggunakan Chrome dan login ke akun yang bisa melihat repo privat Gudang.
2. Halaman file GitHub hanya menampilkan source, bukan menjalankan preview. Ketuk **Raw**. Jika browser menampilkan teks/kode, buka menu Chrome **⋮ → Download** (atau unduh file dari halaman GitHub) dan pastikan nama berkas berakhir `.html`.
3. Buka aplikasi **Files/File Manager → Downloads**, ketuk `scene-001-preview.html`, lalu pilih Chrome. Jika Android bertanya, pilih buka dengan Chrome.
4. Tekan **Putar adegan** untuk animasi teks 12 detik. Jika ada suara Indonesia yang browser tandai lokal, pilih satu pada daftar lalu tekan **Putar + suara lokal**. Atur suara Sari dan Bima secara terpisah; keduanya boleh memakai suara yang sama. Jika daftar kosong, mode teks tetap berjalan dan tombol suara nonaktif.

## Apa yang diuji

Preview v2 memakai ilustrasi SVG 2D, suasana koridor, framing portrait, perpindahan close-up, ekspresi ringan, dan beat reaksi. Mode tanpa suara berjalan 12 detik; TTS hanya ditawarkan bila browser menandai suara Indonesia sebagai lokal, tetapi label itu bukan audit jaringan menyeluruh. Di uji headless Chromium, suara lokal Indonesia tidak tersedia. Halaman tidak memanggil API, tidak memuat aset luar, dan tidak mengunggah atau mem-posting. Ini belum video/audio final atau render 3D. Suara dapat dipilih per tokoh; intonasi tetap bergantung pada TTS HP. File lokal tidak memerlukan hosting.

Jika Chrome tetap menampilkan source setelah membuka file dari Downloads, atau tombol tidak bersuara, catat apa yang terjadi; jangan pasang aplikasi atau layanan berbayar. Preview GitHub Pages tidak diaktifkan karena halaman repo bukan pemutar dan proof belum perlu dipublikasikan.
