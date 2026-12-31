# Rencana implementasi kecil: proof adegan pertama

## Batas tahap ini

Tujuannya menguji satu adegan 10–15 detik, dua tokoh saling berhadapan dan bersuara, sebelum membangun mesin. Tahap ini sengaja berhenti pada kontrak, validator murah, dan simulasi browser.

### Yang dibuat sekarang

1. Tetapkan format `script-v0` sebagai satu-satunya antarmuka mesin↔gaya.
2. Simpan peta season dan naskah proof cerita di repo Gudang privat, bukan repo mesin publik.
3. Sediakan validator dan tes Python pustaka standar yang dapat dijalankan tanpa jaringan/API.
4. Sediakan preview HTML lokal untuk cue visual dan suara browser bawaan.

### Yang belum dibuat

- Mesin generatif, renderer 3D, ekspor MP4/audio, akun atau integrasi posting.
- Pipeline gaya kedua sampai gaya pertama berjalan mandiri 14 hari.
- Pemakaian Gemini key V8, layanan berbayar, atau permintaan API yang berpotensi menimbulkan biaya.
- Klaim bahwa kuota gratis Today mencukupi atau sedang tersisa.

## Gerbang evaluasi sebelum ekspansi

Putar scene pada HP dan catat secara manual:

- **Wajah**: ekspresi mudah dibaca dan terasa cocok, atau perlu revisi?
- **Suara**: suara lokal untuk dua tokoh cukup berbeda dan emosinya tersampaikan?
- **Adegan**: keduanya tampak saling berhadapan, dialog terdengar alami, durasi 10–15 detik?
- **Keputusan**: revisi dulu wajah/suara bila belum mengena; jangan memperluas pipeline sebelum proof lulus.

Preview ini hanya demonstrasi visual/CSS dan TTS lokal, bukan bukti kualitas render 3D atau audio final. Ketersediaan suara di browser HP belum diverifikasi pada perangkat pengguna. Jika butuh render atau suara sungguhan berikutnya, cari jalur lokal/gratis dan konfirmasi kebutuhan akses/kuota sebelum membuat panggilan eksternal.

## Kontrak antarkomponen

- Mesin↔gaya: hanya naskah `script-v0` JSON.
- Mesin↔posting: hanya video final + caption teks. Tidak ada metadata akun/target dalam handoff; penentuan target berada di luar kontrak.

## Urutan cerita

Peta season 1 (20 episode, POV cewek/cowok bergantian atas peristiwa yang sama) dibuat di Gudang sebelum naskah episode penuh. Scene proof hanya cuplikan uji, bukan episode penuh. Semua tokoh masih siswa; romansa dibatasi pada kata-kata dan perhatian kecil, tanpa sentuhan mesra atau konten dewasa.
