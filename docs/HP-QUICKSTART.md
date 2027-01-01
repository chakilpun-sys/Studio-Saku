# Membuka Mesin Adegan di Android

Bundel satu file ada di repo privat **Studio-Saku-Gudang**:

<https://github.com/chakilpun-sys/Studio-Saku-Gudang/blob/main/season-01/scene-001-preview.html>

1. Buka link di Chrome setelah login GitHub yang memang punya akses ke Gudang.
2. Ketuk **Raw**, lalu gunakan menu **⋮ → Download** bila browser menampilkan kode. Simpan file `.html`.
3. Buka **Files/Downloads**, ketuk HTML itu, lalu pilih Chrome.
4. **Putar 3D** menjalankan scene; **Putar + suara lokal** hanya berbicara bila perangkat menyediakan suara Indonesia lokal.
5. Jika ingin suara di file, pilih satu rekaman dialog/voice-over dari HP pada **Rekaman dialog lokal**. Rekam semua dialog dalam satu file, mulai dari awal adegan; pemutar di halaman bisa dipakai untuk cek. Saat ekspor, file akan diputar dari awal dan sinkron terhadap timeline 10–15 detik. File hanya dibaca lokal.
6. **Ekspor WebM** merekam animasi+caption, lalu mencampur rekaman yang dipilih (jika ada). Tanpa audio, hasil tetap senyap. Simpanan WebM masuk ke Downloads; tidak ada upload.
7. Untuk ganti cerita, unggah file JSON berformat `script-v0`. Format ini tetap satu-satunya kontrak mesin↔gaya.

Bundel mandiri, tanpa server, login tambahan, API, aset web, upload, hosting, atau posting. File memakai WebGL/Three.js yang dikemas di dalamnya. Putar TTS browser tetap hanya untuk pratinjau; ekspor dapat memakai satu file audio lokal pilihanmu. Browser/perangkat harus mendukung Web Audio dan WebM audio. Performa tergantung kemampuan grafis/perangkat; tidak perlu mengulang uji HP yang sama sebagai syarat untuk membangun mesin berikutnya.
