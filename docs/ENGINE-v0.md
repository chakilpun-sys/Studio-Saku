# Mesin Adegan Lokal v0

## Batas kontrak

```text
scene-v0 JSON --(hanya kontrak script-v0)--> mesin + Romance Toon 1
mesin --(video final + caption teks saja)--> target posting (belum diaktifkan)
```

Naskah memegang cerita, tokoh, blocking, waktu dialog, dan mood. Gaya tidak menambah field pada naskah; ia memetakan dua urutan tokoh ke desain visual sendiri. Tidak ada target/akun posting di mesin. Season 1 sudah punya outline 20 episode di Gudang sebelum episode penuh; cuplikan proof ini tidak mengubah outline atau berarti lima gaya telah dibangun.

## Modul

- `contracts/script-v0.schema.json`: sumber kontrak tunggal.
- `fixtures/contract-example.json`: contoh netral publik; naskah cerita proof tetap berada di Gudang privat.
- `src/validate_scene.py`: validator Python standar untuk pemeriksaan awal.
- `src/machine/scene-engine.js`: membaca script-v0, membangun set, kamera, animasi berdasarkan waktu, caption, dan canvas 9:16. Shot dan perubahan tokoh digerakkan waktu cerita; perpindahan kamera kini di-ease sekitar 0,28 detik, bukan snap. Halaman tidak menghubungi jaringan. Jika WebGL melaporkan renderer software seperti SwiftShader/llvmpipe, resolusi internal otomatis turun ke 360×640; hardware memakai 540×960. Keduanya digambar ke kanvas ekspor 720×1280.
- `src/styles/romance-toon-v1.js`: model prosedural untuk siswa SMA dengan proporsi kepala lebih kecil, kaki/kaus kaki yang terlihat, seragam kontras, roughness matte, dan reaksi mikro saat dialog. Tidak memakai mesh, tekstur, nama, warna pakaian, atau isi adegan V8.
- `src/mobile-studio.template.html` + `src/styles/mobile-studio.css`: UI lokal untuk memilih naskah, memutar dan mengunduh WebM.
- `vendor/three.min.js`: Three.js 0.149.0 lokal, lisensi MIT di sampingnya. Bukan API/layanan.
- `tools/build_mobile_studio.py`: menghasilkan HTML mandiri yang disimpan di Gudang privat.

## Catatan artistik dari V8, bukan penyalinan konten

Dipakai sebagai inspirasi umum: portrait 9:16; material toon lembut dan warna hangat; wajah besar dengan mata/mulut yang mudah dibaca; potong antara two-shot dan close-up; dialog tertahan dengan caption tebal ber-outline. Masukan screenshot proof mengarahkan satu putaran fokus: rapatkan two-shot akhir agar lebih berisi, haluskan perpindahan close/medium, panjangkan siluet seragam, redam kilap plastik, dan seimbangkan cahaya hujan yang dingin dengan key light hangat. Koridor, model, seragam, blocking sopan, dan dialog tetap orisinal. Ini satu prioritas terpadu, bukan daftar revisi kecil; mutu akhir masih perlu penilaian visual dan performa di HP.

## Batas tahap

- Satu gaya saja, belum pipeline lima gaya.
- Model 3D prosedural, belum mesh karakter produksi dengan rig tulang/face blendshape.
- TTS lokal bergantung browser/perangkat dan hanya untuk pratinjau. Untuk suara di hasil, pengguna dapat memilih satu file dialog/voice-over lokal; mesin mencampur trek itu saat ekspor WebM tanpa mengunggahnya.
- WebM 720×1280; audio opsional dari file lokal. MP4/H.264 belum dibangun karena encoding on-device tambahan belum dipastikan cocok HP/gratis.
- Ekspor di browser software tetap dapat menurunkan fps walau ada resolusi internal adaptif; lihat `EXPORT-STATUS.md`.

Semua fitur yang membutuhkan layanan/kuota/izin baru ditahan. Tidak memakai key Gemini/V8.
