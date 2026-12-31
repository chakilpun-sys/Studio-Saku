# Coba proof adegan 3D di HP (lokal)

Satu berkas HTML mandiri berada di repo privat **Studio-Saku-Gudang**, `season-01/scene-001-preview.html`. Buka halaman file GitHub berikut di Chrome dan masuk ke akun yang berhak melihat repo privat:

<https://github.com/chakilpun-sys/Studio-Saku-Gudang/blob/main/season-01/scene-001-preview.html>

## Langkah di Android

1. Ketuk **Raw**. Jika Chrome menampilkan source/kode, buka menu **⋮ → Download** dan pastikan berkas berakhiran `.html`.
2. Buka **Files/File Manager → Downloads**, ketuk `scene-001-preview.html`, lalu pilih Chrome.
3. Tekan **Putar adegan 3D** untuk memainkan adegan 12 detik. Tombol caption berjalan tanpa suara.
4. Untuk TTS, pilih suara Indonesia lokal yang tersedia untuk Sari dan Bima, lalu tekan **Putar + suara lokal**. Jika daftar kosong, mode tanpa suara tetap bisa diputar; jangan pasang layanan berbayar.

## Yang benar-benar diuji dan batasnya

Preview menggunakan geometri WebGL 3D prosedural dan dirender saat berjalan di browser, dengan cut kamera serta dialog/caption pada 0,5 s, 4,2 s, dan 8,3 s. Uji browser desktop otomatis menyelesaikan siklus 12 detik dan memeriksa ketiga dialog; perangkat uji tidak menyediakan suara Indonesia lokal. Itu bukan bukti performa atau ketersediaan suara pada HP. Adegan ini **bukan video MP4** dan belum setara karakter 3D produksi; evaluasi wajah/geraknya tetap perlu dilakukan di HP.

File tidak memakai aset, API, atau hosting eksternal; tidak ada video/audio yang diunggah atau diposting. Jika WebGL tidak tersedia, tombol tampilkan pesan dan scene tidak dapat diputar di browser tersebut.
