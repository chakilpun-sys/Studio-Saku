# Rencana Studio Saku bertahap

## Milestone aktif, mesin penyutradaraan

**Selesai pada run ini:** audit kode read-only menemukan bahwa implementasi sebelumnya lebih dekat ke proof renderer WebGL: naskah hanya punya teks/mood/timing, sementara shot dan reaksi sebagian besar hard-coded. Ditambahkan jalur dalam satu `script-v0`: arc cerita, maksud/gaze/gesture dialog, beat reaksi → `src/machine/director.js` → adapter gaya. Tes compiler tidak membuka browser dan tidak mengulang uji WebGL.

**Belum tercapai:** belum ada bukti visual bahwa gesture baru terbaca romantis; ekspor real-time masih proof, bukan renderer final. Preview tidak diminta untuk dinilai sebelum acting backend benar-benar dibuktikan dan suara/timing tidak direpresentasikan secara keliru.

## Langkah berikut

1. Verifikasi implementasi sutradara terhadap scene privat di Gudang dan cek hasil integrasi dengan satu pemeriksaan lokal yang bertujuan jelas, tanpa revisi kosmetik berulang. Catat shot/timing/action yang benar-benar dijalankan.
2. Perkuat wajah/acting lewat kontrol ekspresi/style adapter (bukan tambah dekorasi WebGL): kapan mata bertemu, kapan menghindar, ekspresi saat mendengar, sinkron dialog/rekaman. Jangan mengklaim suara tersedia sebelum ada jalur lokal gratis yang teruji.
3. Pilih jalur ekspor yang deterministik dan realistis untuk operasi HP gratis. Pertahankan WebGL sebagai preview sampai ada bukti renderer lebih baik yang memenuhi batas HP; tidak memakai cloud/API/kuota yang belum dipastikan.
4. Implementasikan narasi POV cewek/cowok atas peristiwa yang sama dalam format naskah sebelum membangun episode/season penuh. Tetap satu kontrak script-v0.
5. Baru setelah jalur 10–15 detik lolos timing, wajah/acting, suara dan ekspor nyata, rencanakan season 20–30 episode. Pembuka, titik balik, akhir harus ditentukan sebelum episode 1.

## Batas keras

- Hanya `chakilpun-sys/Studio-Saku` dan `chakilpun-sys/Studio-Saku-Gudang`; repo V8 hanya baca-saja.
- Tanpa Gemini key/V8, API berbayar, secret, layanan berbayar, unggah, hosting publik, atau posting.
- Format naskah tetap satu-satunya kontrak mesin↔gaya; mesin↔posting hanya video final + caption.
- Machine, style, posting target tetap terpisah; hanya satu gaya aktif dan gaya kedua tidak dibuat sebelum gaya pertama mandiri 14 hari.
- Romansa tokoh sekolah hanya kata-kata, perhatian kecil, tatapan, jeda dan ekspresi; tidak ada sentuhan mesra/konten dewasa.
- Tidak menyebut atau mengasumsikan sisa kuota Today.
