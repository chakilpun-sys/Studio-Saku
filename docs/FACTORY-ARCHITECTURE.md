# Pabrik Studio Saku: arsitektur tandingan V8

## Koreksi arah

HP adalah **konsol studio**, bukan mesin render. Antarmuka Cloudflare di HP mengelola naskah, antrean, jadwal, pengaturan, dan persetujuan. GitHub Actions adalah pabrik yang merakit adegan di runner cloud. Gudang GitHub privat menyimpan naskah/ide privat dan hasil sementara. Adegan jadi harus ditonton dan disetujui sebelum ada langkah publikasi.

Tahap saat ini belum setara dengan diagram V8: mesin `script-v0` dan compiler sutradara sudah ada, dan kini tersedia jalur frame-stepped headless untuk dieksekusi di runner. **Tidak ada render Actions yang dijalankan pada perubahan ini**, belum ada Cloudflare UI/worker yang dideploy, dan belum ada file adegan video hasil pabrik. Jangan menyebut arsitektur sebagai produksi aktif sampai bukti rendernya lolos.

## Alur produksi yang dituju

1. **Studio HP (Cloudflare Pages)**: antarmuka seluler untuk memilih ide/season/episode, menyunting atau menerima `script-v0`, melihat antrean, dan menekan Generate/Approve. UI bukan mesin render.
2. **Kontrol job (Cloudflare Worker)**: mengautentikasi pengguna, memvalidasi permintaan, lalu meminta workflow `workflow_dispatch` untuk repo Gudang melalui GitHub App yang dibatasi ke satu repo. Jangan taruh PAT atau token GitHub di browser/HTML.
3. **Gudang privat**: sumber scene, stok naskah, bank ide, dan nanti arsip video final. Isi cerita/suara tidak disalin ke repo engine publik atau log.
4. **GitHub Actions privat**: checkout scene privat, checkout engine publik pada commit yang dipatok, validasi `script-v0`, membangun HTML sementara, render timestamp satu per satu memakai Chromium/SwiftShader, lalu encode MP4 dengan FFmpeg. Tidak mengirim scene ke Gemini, layanan suara, atau API lain.
5. **Review**: simpan MP4 + manifest sebagai Actions artifact privat berumur 1 hari. Pengguna menonton/menyetujui. Penolakan berarti revisi naskah/acting lalu render ulang manual.
6. **Posting**: tahap ini belum ada. Hanya setelah review, persetujuan eksplisit, kredensial, dan kuota integrasi terverifikasi boleh dibuat jalur posting. Tidak ada auto-post pada workflow ini.

## Kontrak dan batas pemisahan

- `script-v0` tetap satu-satunya kontrak naskah → mesin/gaya. Director/renderer menafsirkan naskah yang sama; metadata Cloudflare, job, style, dan target posting tidak dimasukkan ke naskah.
- `video + caption` tetap kontrak mesin → posting. MP4 proof saat ini sudah memiliki caption terbakar ke gambar; workflow belum mengirimkannya ke platform mana pun.
- Manifest render adalah metadata operasional sementara (hash, codec, frame count, sumber engine, status review), bukan format cerita baru.
- Audio hanya masuk bila tersedia file lokal yang memang berada di Gudang. Tanpa audio, MP4 **senyap**. TTS lokal browser di preview bukan suara yang diekspor.

## Implementasi proof yang tersedia

`tools/render_scene.py` membuat bundle offline dari scene lokal, memanggil `renderAt(t)` pada waktu tetap untuk setiap frame, menangkap kanvas 720×1280, lalu meminta FFmpeg mengencode MP4 H.264 24 fps dengan caption. Ini berbeda dari ekspor realtime `MediaRecorder` di tab HP. Playwright/Chromium dan FFmpeg diperlukan di runner. Renderer memakai SwiftShader software, jadi waktu render dan kualitasnya belum terukur untuk Actions sampai workflow benar-benar dijalankan.

Gudang berisi `.github/workflows/scene-factory.yml`, manual-dispatch saja dengan checkbox default mati. Ia tidak berjalan pada push/PR. Bila checkbox tidak dipilih, job render dilewati. **Jangan centang/menjalankannya sebelum membuka Billing/Actions usage akun dan memastikan batas saat ini serta guard pengeluaran.** Job, bila dijalankan, menghasilkan MP4 senyap dan manifest sebagai artifact privat 1 hari; tidak commit video, tidak upload ke Cloudflare/Telegram, tidak mem-posting.

## Kuota, kredensial, dan yang belum dinyalakan

- Akun GitHub terlihat menggunakan plan Free. Dokumentasi GitHub menyebut Free menyertakan $12 compute Actions privat per siklus dan 500 MB shared artifact/Packages storage; pemakaian privat melewati included usage dapat ditagih jika metode pembayaran/anggaran mengizinkan, sedangkan akun tanpa metode pembayaran akan diblokir setelah included usage habis. Sisa saldo/usage aktual dan metode pembayaran akun ini tidak tersedia bagi mesin, jadi angka sisa tidak diasumsikan. Artifact satu hari membatasi masa simpan, bukan membatalkan akumulasi storage yang sudah terpakai.
- CI unit test di repo engine publik memakai standard runner publik yang menurut dokumentasi GitHub gratis. Itu berbeda dari pabrik scene yang harus berjalan di Gudang privat demi melindungi naskah.
- Belum ada akses akun Cloudflare di konteks ini. Pages/Workers, queue/scheduler, domain, batas permintaan, dan deploy belum diverifikasi atau dibuat. Halaman statis/Worker baru boleh di-deploy setelah koneksi akun dan kuota/limit akun diperiksa.
- Tidak ada kunci Gemini V8, API berbayar, secret, bot Telegram, token sosial, ataupun izin posting yang dipakai.
- Keperluan berikutnya sebelum “tandingannya” bisa disebut berfungsi: cek usage/budget Actions, jalankan satu render manual yang disetujui, periksa MP4 dari sisi pengguna, dan sediakan audio Indonesia yang gratis serta berizin (rekaman sendiri atau penyedia yang sudah diverifikasi). Setelah itu baru pasang Cloudflare control plane, review, dan posting terpisah.

## Operasi sekarang dari HP

Untuk proof pertama, tombol Run workflow di GitHub mobile dapat menjadi kontrol sementara dari HP, bukan Cloudflare studio final. Job hanya dapat menjalankan scene pilihan yang tercantum dan perlu checkbox `run_render`. Unduh artifact dari halaman run privat, dengarkan/tonton, lalu catat lulus/gagal. Cloudflare UI membutuhkan akun/kredensial GitHub App dan deployment yang belum tersedia; itu blocker eksplisit, bukan fungsi yang sudah jadi.
