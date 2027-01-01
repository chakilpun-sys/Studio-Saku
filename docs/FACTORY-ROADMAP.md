# Roadmap berbasis hasil

1. **Pabrik privat menghasilkan satu MP4 yang bisa diputar** (proof infrastruktur): workflow manual Gudang; validasi `script-v0`; render 10–15 detik via Actions, caption, artefak privat; tanpa posting. Gate: cek billing/usage aktual dulu, lalu inspeksi MP4.
2. **Adegan meyakinkan** (proof tontonan): perbaiki acting, wajah, staging, tempo/kamera berdasarkan render nyata. Gate: dua tokoh saling bicara, bertatapan/merespons dan emosi terbaca dalam 10–15 detik.
3. **Suara**: masukkan rekaman lokal berizin atau pilih engine suara Indonesia yang sudah dibuktikan gratis dan diizinkan. Tanpa suara valid, hasil diberi status silent; bukan dianggap selesai.
4. **Studio seluler Cloudflare**: Pages UI + Worker backend untuk job/queue/status/review, pakai GitHub App minimal-scoped. Tidak ada PAT di client. Gate: koneksi akun Cloudflare, verifikasi kuota, dan uji request biaya nol.
5. **Skala cerita**: rancang season 20–30 episode dengan pembuka/titik balik/akhir sebelum episode 1; POV cewek/cowok untuk kejadian sama; gaya 2 baru setelah gaya 1 mandiri 14 hari.
6. **Posting**: setelah video+caption disetujui, evaluasi Telegram dan platform satu per satu. Ini nonaktif sampai akun, kuota, permission, dan persetujuan eksplisit dikonfirmasi.

Tahap 1 adalah langkah berikutnya. Jangan menambah style baru, mengaktifkan job berkala, menghubungkan Gemini, atau mengirim konten sebelum gate sebelumnya terpenuhi.
