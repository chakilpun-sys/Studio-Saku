# Roadmap berbasis hasil

1. **Pabrik publik membuktikan MP4** — **selesai untuk fixture netral.** Workflow manual di repo publik `Studio-Saku` (run `53130857404`) merender 12 detik, 720×1280, 24 fps, 288 frame, H.264, caption terbakar, tanpa audio. Tidak ada biaya/secret; Gudang tidak lagi memiliki workflow. Gate lolos hanya untuk infrastruktur.
2. **Satu adegan privat 10–15 detik** — konfigurasi secret `GUDANG_TOKEN` (fine-grained, hanya Gudang, Contents read/write) lewat Settings GitHub, lalu jalankan mode `gudang_private`. Gate: MP4 + manifest masuk `renders/` di Gudang, tidak ada naskah/video di log/artifact publik, lalu pengguna menonton hasilnya.
3. **Evaluasi wajah, gerak, dan suara** — perbaiki ekspresi/staging/akting berdasarkan hasil nyata; sediakan suara Indonesia gratis berizin (mis. rekaman lokal sendiri) tanpa API berbayar. Gate: dua tokoh berhadapan dan bersuara jelas, emosi terbaca, tanpa caption bertumpuk, dan pengguna menilai sebelum perluasan.
4. **Studio seluler Cloudflare** — Pages UI + Worker untuk memilih episode, memicu workflow, dan status/review, memakai GitHub App minimal-scoped. Tidak ada PAT di browser. Gate: koneksi akun, verifikasi kuota gratis, dan uji biaya nol.
5. **Skala cerita** — season 20–30 episode sudah dipetakan di Gudang; pertahankan POV cewek/cowok untuk peristiwa sama dan batas romansa siswa. Gaya 2 baru setelah gaya 1 mandiri 14 hari; target lima gaya bukan target tahap proof.
6. **Posting** — setelah video+caption disetujui eksplisit dan akun/permission diverifikasi. Nonaktif pada tahap ini.

Jangan menambah gaya, trigger berkala, Gemini, Cloudflare, atau posting sebelum gate tahap 2–3 lolos. Tidak ada API/key V8 atau repo lain yang disentuh.
