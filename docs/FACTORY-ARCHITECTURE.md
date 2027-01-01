# Pabrik Studio Saku: arsitektur publik gratis dengan gudang privat

## Koreksi arsitektur

Repo **Studio-Saku publik**, jadi standard GitHub-hosted runner untuk Actions di repo ini gratis menurut dokumentasi GitHub. Pabrik render karena itu dijalankan oleh workflow **di repo publik Studio-Saku**, bukan workflow di repo privat Gudang. Gudang tetap menjadi batas data privat: naskah, job privat, dan hasil privat tidak masuk repo publik, log publik, atau artifact publik.

Koreksi ini menggantikan desain sebelumnya yang menaruh workflow pabrik di Gudang dan menunggu billing privat. Workflow lama di Gudang sudah dihapus. Akun tidak perlu membuka budget berbayar; tetap tidak ada tagihan, API berbayar, Gemini, atau posting yang diaktifkan. Sisa kuota Today tidak diasumsikan atau dipakai untuk klaim apa pun.

HP tetap **konsol studio**: tombol workflow manual di GitHub dapat dipakai dari browser HP sebagai kontrol sementara. Antarmuka Cloudflare baru menyusul setelah jalur render terbukti. HP bukan tempat render final.

## Alur yang sekarang bekerja

Workflow: [`.github/workflows/scene-factory.yml`](../.github/workflows/scene-factory.yml), hanya `workflow_dispatch`, izin `contents: read`, action dipatok ke commit SHA, timeout 20 menit, dan concurrency agar dua render tidak menumpuk.

### Mode `public_fixture` (terbukti)

1. Checkout mesin publik Studio-Saku pada commit workflow.
2. Pasang dependency offline: Python `requirements-render.txt`, Playwright/Chromium, dan FFmpeg dari paket Ubuntu runner.
3. `tools/render_scene.py` membangun bundle offline dari `fixtures/contract-example.json` (fixture netral publik), merender tiap timestamp pada 720×1280, lalu mengencode MP4 H.264 24 fps + caption terbakar dengan FFmpeg. Tanpa `--audio`, hasil senyap.
4. `tools/record_factory_run.py` menambahkan provenance (`run_id`, `engine_commit`, SHA-256 naskah) ke manifest tanpa menyalin dialog.
5. Hanya di mode ini, `out-public/` diunggah sebagai artifact publik bernama `public-fixture-render-<run_id>`, retensi 3 hari.

Bukti run 2027-01-01: [`53130857404`](https://github.com/chakilpun-sys/Studio-Saku/actions/runs/53130857404) sukses di commit `273f37fe70d70bb16208a8c6db4aad3271e803db`. Artifact yang diunduh dan diperiksa: `scene.mp4` 715.857 byte, H.264, 720×1280, 24 fps, 288 frame, 12,000 detik, tanpa trek audio; SHA-256 `96072b662d44ac5354478b49de2b80ffa566265dd93068a7211faa149653935c` cocok dengan manifest. Empat frame contoh diperiksa: karakter 3D dan caption terlihat; label pembicara sempat menumpuk caption dua baris dan sudah diperbaiki sebelum run ini.

Ini membuktikan **infrastruktur render**, bukan mutu cerita atau akting. Fixture berbahasa Inggris dan netral; ini bukan adegan Sari/Bima.

### Mode `gudang_private` (siap, belum dijalankan)

1. Workflow memeriksa secret `GUDANG_TOKEN` ada. Jika belum ada, job gagal sebelum checkout privat; pesannya hanya meminta konfigurasi secret.
2. Checkout `chakilpun-sys/Studio-Saku-Gudang` ke folder `private-gudang` memakai `GUDANG_TOKEN`, dengan `persist-credentials: false`. Token tidak disimpan di git config.
3. `tools/private_job.py` membaca `factory/job.json` di Gudang dan menolak path absolut, `..`, symlink keluar, kunci tambahan, atau fps tidak sah. Ia merender tanpa mencetak ID adegan, dialog, atau path; error disamarkan menjadi nama jenis error saja.
4. `tools/publish_private_render.py` meng-commit `scene.mp4` dan manifest ke `renders/run-<run_id>-<attempt>/` di **Gudang**, lewat GitHub API dengan token yang hanya ada di langkah publish. Langkah render tidak menerima token. **Tidak ada artifact publik** dan tidak ada upload ke layanan lain.

Pada 2027-01-01 jalur ini belum dijalankan karena `GUDANG_TOKEN` belum dikonfigurasi. Dengan `audio_path: null`, hasilnya pasti senyap. Jangan menganggap mode privat teruji sebelum satu run privat selesai dan hasilnya ditonton.

## Keamanan dan batas data

- **Token:** buat fine-grained token untuk hanya `Studio-Saku-Gudang`, izin Contents read/write; simpan sebagai Actions secret `GUDANG_TOKEN` di repo publik lewat Settings GitHub. Jangan pernah menaruh token di chat, HTML, input workflow, atau commit. Rotasi/hapus jika bocor.
- **Checkout:** `persist-credentials: false` pada checkout publik dan privat. Hanya langkah checkout/publish privat yang menerima secret; langkah render berjalan tanpa token dan mencetak log yang disamarkan.
- **Artifact:** satu-satunya upload artifact ada di langkah `public_fixture`; mode privat tidak memanggil upload-artifact. Hasil privat hanya ditulis ke repo Gudang.
- **Repo publik:** tidak berisi naskah privat, audio privat, atau hasil privat. Fixture netral memang publik. Manifest privat ikut tersimpan di Gudang, bukan di artifact publik.
- **Kontrak:** `script-v0` tetap satu-satunya kontrak naskah→mesin/gaya. `video + caption` tetap kontrak mesin→posting. Manifest render (`contracts/factory-manifest-v0.schema.json`) hanya metadata operasional, bukan format cerita. `stage` posting dan gaya tidak masuk naskah.
- **Tidak aktif:** Gemini/API berbayar, TTS otomatis, Cloudflare Worker/Pages, Telegram, upload publik, auto-post, trigger push/PR/jadwal. Workflow hanya manual di branch utama; fork PR tidak mendapat secret.

## Biaya dan kuota

Standard runner untuk repo publik gratis; workflow ini hanya memakai `ubuntu-latest` standar dan tidak meminta runner berbayar. Pemakaian gratis tidak perlu dihitung sebagai sisa kuota; kami tidak mengklaim angka sisa usage GitHub atau Today. Artifact publik fixture dibatasi retensi 3 hari. Hasil privat di-commit ke Gudang sehingga menambah ukuran repo privat, bukan artifact Actions publik. Tidak ada budget berbayar yang perlu diaktifkan untuk jalur ini.

## Yang belum ada

Cloudflare Pages/Worker, antrean/penjadwal, review Telegram, suara Indonesia otomatis, arsip/video publishing, dan posting belum dibuat. Render privat Sari/Bima juga belum dijalankan. Tahap berikutnya adalah mengonfigurasi token secara aman, menjalankan satu mode privat, lalu menilai wajah/gerak/suara sebelum memperluas mesin atau menambah gaya.
