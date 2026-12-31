# Buka scene proof di HP (offline/local)

Preview satu berkas ada di repo privat **Studio-Saku-Gudang**, path `season-01/scene-001-preview.html`. Berkas ini berisi snapshot scene 12 detik; sumber naskah kontraknya tetap `scene-001.json`.

## Langkah di Android

1. Buka halaman file `season-01/scene-001-preview.html` di GitHub menggunakan Chrome dan login ke akun yang bisa melihat repo privat Gudang.
2. Halaman file GitHub hanya menampilkan source, bukan menjalankan preview. Ketuk **Raw**. Jika browser menampilkan teks/kode, buka menu Chrome **⋮ → Download** (atau unduh file dari halaman GitHub) dan pastikan nama berkas berakhir `.html`.
3. Buka aplikasi **Files/File Manager → Downloads**, ketuk `scene-001-preview.html`, lalu pilih Chrome. Jika Android bertanya, pilih buka dengan Chrome.
4. Tekan **Putar adegan**. Pilih dua suara dari daftar hanya jika yakin suara itu sudah tersedia offline. Jika suara tak tersedia atau tidak yakin apakah engine memakai jaringan, jangan pilih suara; baca dialog yang tampil.

## Apa yang diuji

Dua avatar CSS saling berhadapan, cue dialog berjalan 12 detik, dan halaman meminta TTS browser hanya setelah tombol Putar ditekan. Tak ada koneksi API/unggah/posting dari halaman ini. Hasilnya bukan video maupun audio final; kualitas muka nyata/3D belum diuji. Suara bergantung pada dukungan browser dan engine text-to-speech perangkat. File lokal tidak memerlukan hosting.

Jika Chrome tetap menampilkan source setelah membuka file dari Downloads, atau tombol tidak bersuara, catat apa yang terjadi; jangan pasang aplikasi atau layanan berbayar. Preview GitHub Pages tidak diaktifkan karena halaman repo bukan pemutar dan proof belum perlu dipublikasikan.
