# Status ekspor dan bukti teknis

## Koreksi status setelah audit mesin

Uji WebM/headless yang tercatat di bawah adalah bukti bahwa jalur browser pernah merekam canvas dan trek audio uji; **bukan** validasi visual/acting romantis dan bukan renderer final produksi. Audit pada `26cb16b` juga menemukan shot/acting masih sebagian besar hard-coded dan skrip belum membawa arahan emosi terstruktur. Compiler sutradara semantik kini diuji sebagai unit terpisah; pada milestone ini tidak dilakukan uji browser/WebGL/HP. Scene privat terbaru memiliki arc, dialog dengan intent/gaze/gesture, dan beat reaksi; hasil visualnya belum diklaim berhasil sebelum ada render terarah. WebGL diposisikan sebagai viewport preview saja.


## Implementasi yang diuji

- Bundel mandiri memakai WebGL/Three.js lokal dan merender karakter/set sungguhan, bukan gambar 2D atau mock UI.
- Mesin membaca naskah `script-v0` 0.1, tepat dua karakter dan cue dialog untuk keduanya.
- Hasil: kanvas 720×1280 (9:16), koridor 3D, kamera dialog, gerak kecil, caption tebal dengan kontras.
- Ekspor WebM memakai `canvas.captureStream()` + `MediaRecorder` secara lokal. Tidak memakai API atau mengunggah.
- Jalur audio opsional membaca satu file rekaman/voice-over pilihan pengguna melalui pemutar lokal, merutekannya dengan Web Audio `MediaStreamDestination`, lalu menambahkan trek ke rekaman WebM. File tidak diunggah. Tanpa file, ekspor tetap senyap.
- `speechSynthesis` lokal tetap hanya untuk pratinjau; suaranya tidak dapat dicapture lintas browser dengan jalur ini. Untuk suara di hasil, gunakan satu file audio lokal yang sinkron dengan adegan.

## Putaran visual berbasis feedback screenshot

Satu pass terpadu pada 2027-01-01: two-shot akhir dipersempit untuk mengurangi ruang kosong, kamera speaker diberi ease singkat saat pergantian dialog, kepala/mata dikurangi sedikit dan proporsi kaki/kaus kaki diperpanjang supaya seragam terbaca lebih remaja, material rambut/kulit/kemeja dibuat lebih matte, dan koridor hujan diberi palet netral dingin dengan key light hangat. Tokoh serta desain tetap orisinal, gaya hanya satu. Perubahan sumber dan unit tests diperiksa lokal; tidak ada klaim bahwa render baru sudah dinilai di HP atau sempurna secara artistik.

## Uji ekspor audio terarah

Jalur audio digabungkan sebagai trek WebM opsional. Tes end-to-end satu kali pada Chromium 156 headless/SwiftShader dengan file uji lokal sintetis menghasilkan WebM 720×1280 berisi VP9 + Opus; FFmpeg 5.1 mendekode keduanya dan mendeteksi audio non-senyap (mean −21.2 dB). Ini membuktikan rute file→Web Audio→MediaRecorder→WebM pada lingkungan uji, bukan kualitas dialog atau kompatibilitas HP pengguna. Render 540×960 software awal sangat tersendat: 12.61 dtk hanya 32 frame. Eksperimen terarah pada 360×640 menghasilkan 49 frame pada adegan/audio yang sama. Karena itu build baru otomatis memilih 360×640 untuk SwiftShader/llvmpipe, sedangkan hardware tetap 540×960; video tetap 720×1280. Perbaikan ini nyata namun belum mendekati 24 fps nominal, jadi perlu GPU/perangkat HP dan optimasi sebelum klaim mutu produksi.

## Uji ekspor visual sebelumnya (video senyap)

1. Tes Python kontrak dan builder mandiri.
2. Chromium headless dengan SwiftShader membuka bundel offline, menandai naskah valid, dan merender 720×1280.
3. Ekspor dilakukan sekali pada build yang dioptimalkan; WebM dapat didekode FFmpeg, VP9, portrait 720×1280, durasi terdekode sekitar 11,8 detik untuk target 12 detik, 54 frame.

**Batas pada run visual awal:** SwiftShader menghasilkan frame tidak merata/rendah (sekitar 4–5 fps efektif di lingkungan headless ini). Ini membuktikan kontainer/jalur simpan, bukan kelancaran di HP atau mutu produksi. Angka frame dari run baru dengan audio sintetis dicatat di bagian uji audio di atas. Jangan samakan performa headless dengan HP yang memakai GPU.

Tidak ada kuota Today yang dipakai atau dihitung. Tidak ada layanan/API/hosting/posting. Ekspor dengan file audio lokal telah diimplementasikan, tetapi belum diuji penuh di HP pengguna; ekspor MP4/H.264 juga belum dibangun.
