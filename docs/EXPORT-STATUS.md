# Status ekspor dan bukti teknis

## Implementasi yang diuji

- Bundel mandiri memakai WebGL/Three.js lokal dan merender karakter/set sungguhan, bukan gambar 2D atau mock UI.
- Mesin membaca naskah `script-v0` 0.1, tepat dua karakter dan cue dialog untuk keduanya.
- Hasil: kanvas 720×1280 (9:16), koridor 3D, kamera dialog, gerak kecil, caption tebal dengan kontras.
- Ekspor WebM memakai `canvas.captureStream()` + `MediaRecorder` secara lokal. Tidak memakai API atau mengunggah.
- TTS diputar hanya oleh `speechSynthesis` lokal jika perangkat menyediakan voice Indonesia. Audio tidak terpasang pada WebM.

## Satu uji terarah yang dijalankan

1. Tes Python kontrak dan builder mandiri.
2. Chromium headless dengan SwiftShader membuka bundel offline, menandai naskah valid, dan merender 720×1280.
3. Ekspor dilakukan sekali pada build yang dioptimalkan; WebM dapat didekode FFmpeg, VP9, portrait 720×1280, durasi terdekode sekitar 11,8 detik untuk target 12 detik, 54 frame.

**Batas yang ditemukan:** SwiftShader menghasilkan frame tidak merata/rendah (sekitar 4–5 fps efektif di lingkungan headless ini). Ini membuktikan kontainer dan jalur simpan, bukan kelancaran di HP atau mutu produksi. File berformat WebM, bukan MP4, dan senyap. Jangan menganggap angka headless sama dengan performa HP yang memakai GPU.

Tidak ada kuota Today yang dipakai atau dihitung. Tidak ada layanan/API/hosting/posting. Ekspor suara atau MP4 tetap belum terbukti, sehingga tidak diklaim sudah tersedia.
