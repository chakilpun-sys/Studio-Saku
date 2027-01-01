# Telaah referensi dan backlog visual

Ditelaah read-only pada 2026-12-31 dari tautan dan gambar yang dikirim. Repo/skill eksternal tidak diinstal atau dijalankan. Catatan ini membantu memilih langkah paling kecil untuk proof saat ini, bukan persetujuan membangun pipeline produksi.

## Keputusan inti

**Proof SVG/CSS 2D yang dibuat sebelumnya adalah salah arah: brief awal memang meminta adegan 3D. Versi itu diganti dengan satu berkas WebGL 3D prosedural mandiri, memakai geometri lokal tanpa pustaka/aset eksternal, framing portrait, cut kamera dan reaksi sederhana. Ini real-time 3D di browser, tetapi bukan MP4 hasil render atau karakter 3D produksi. TTS hanya tersedia bila browser menyediakan suara Indonesia lokal; uji headless tidak menemukan suara lokal. Tidak ditambah API, secret, biaya, hosting, atau posting.**

Prioritas evaluasi pengguna tetap: (1) dua tokoh terbaca sedang berhadapan, (2) wajah/ekspresi dan suara cocok, (3) dialog terasa wajar, (4) durasi 10–15 detik. Setelah itu baru satu iterasi terarah.

## Yang dipetik dari gambar visual

Gambar warung malam memberi arah artistik, bukan daftar fitur yang harus ditiru. Untuk adegan sekolah/romansa, urutan eksplorasi yang hemat:

1. **Kejelasan wajah dan blocking**: wajah terbaca pada layar HP dan arah pandang dua tokoh jelas. Ini lebih penting daripada detail lingkungan.
2. **Cahaya dan warna**: mulai dari key light lembut dan satu-dua practical light; jaga warna kulit dan suasana tetap alami. Lakukan color grade sederhana hanya setelah ekspresi terbaca.
3. **Reaksi dialog**: proof 3D kini memakai napas, kedipan, gerakan mulut/gestur, dan cut kamera sederhana; evaluasi di HP apakah gerak kecil itu terbaca alami. Jangan membuat sentuhan mesra atau tindakan romantis fisik; tokoh tetap siswa.
4. **Kamera dan shot**: pertahankan framing stabil dulu. Variasi shot sederhana bisa diuji belakangan; camera orbit bukan kebutuhan untuk percakapan dua orang dan dapat mengganggu pembacaan wajah.
5. **Efek material/lingkungan**: bump/roughness, pantulan air, volumetric steam, instance scattering, bloom, dan lighting flicker adalah backlog opsional paling akhir. Efek tersebut menambah kerja dan mudah mengalahkan wajah/dialog; flicker juga tidak cocok dijadikan default untuk suasana tenang.

Pernyataan historis pada telaah awal bahwa 3D belum ditambahkan sudah superseded: setelah pengguna menegaskan kembali brief 3D, proof mandiri WebGL ditambahkan pada `season-01/scene-001-preview.html` di repo Gudang. Daftar di atas tetap kriteria percobaan bertahap, bukan renderer produksi.

## Telaah sumber yang disebut

| Referensi | Temuan dari sumber publik | Keputusan untuk Studio Saku |
|---|---|---|
| [Humanizer](https://github.com/blader/humanizer) | README menyebut editing prosa bahasa Inggris, pola revisi, dan peringatan bahwa rewrite dapat menambahkan fakta baru; lisensi MIT. Instalasinya berupa plugin/skill untuk host tertentu. | **Ambil prinsip secara manual saja**: potong kalimat kaku tanpa menghilangkan suara tokoh, fakta, atau detail naskah. Tidak memasang skill; bukan alat utama untuk dialog Indonesia sehari-hari dan setiap perubahan mesti menjaga POV cewek/cowok serta makna adegan. |
| [Viral Hooks / content-skills](https://github.com/vyrlcontent/content-skills) | URL yang diberikan mengembalikan 404 baik untuk README `main` maupun halaman repo pada pemeriksaan ini, sehingga isi, lisensi, dan dependensi tidak bisa diverifikasi. | **Tidak diadopsi**. Jangan mengarang temuan. Hook viral/tren bukan syarat romance sekolah dan bisa menggeser cerita ke optimasi engagement. Tinjau lagi hanya jika sumber dapat diverifikasi dan ada kebutuhan nyata. |
| [Diagram Design](https://github.com/cathrynlavery/diagram-design) | README mendukung dokumen arsitektur/data-flow HTML mandiri dan motion opsional; ekspor PNG bergantung pada Playwright + Chromium, dan SVG dapat mengambil Google Fonts kecuali memakai system fonts. | **Ambil prinsip dokumentasi saja**: bila kelak perlu bagan, utamakan HTML statis/offline, jelas dibaca, minim gerak, tanpa remote asset. Skill dan setup ekspornya tidak dibutuhkan sekarang. |
| [ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) | README meminta Node.js 18+ untuk `npx` dan FFmpeg; setup dapat mengunduh FFmpeg, Whisper kecil opsional sekitar 250 MB, dan renderer/pekerja eksternal bersifat opsional. Ia juga memaparkan pemeriksaan hasil seperti durasi, ukuran, caption, dan loudness. Lisensi MIT. | **Ambil daftar cek output untuk masa depan** (durasi, rasio, sinkron dialog/caption, loudness, hasil dapat diputar), bukan skill/CLI sekarang. Jangan jalankan `npx setup`, mengunduh model, atau memproses media pada proof HP ini. |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | README mendeskripsikan video HTML/CSS/JS yang bisa dipreview di browser dan dirender lokal secara deterministik; lisensi Apache-2.0. CLI butuh Node.js 22.19+ dan FFmpeg; opsi cloud/AWS juga disebut. | **Kandidat riset untuk renderer nanti, bukan sekarang**. Bahasa HTML-nya menarik, tetapi kebutuhan runtime/FFmpeg tidak terbukti bisa dioperasikan seluruhnya dari HP. Jalur cloud/AWS tidak dipilih tanpa kepastian biaya dan izin; lisensi open-source tidak otomatis membuat komputasi cloud gratis. |

## Arsitektur pada gambar layanan

| Ide | Keputusan sekarang | Alasan |
|---|---|---|
| Cloudflare untuk UI HP, jadwal, antrean, setelan, bot | Tunda | Memperluas permukaan layanan dan pengelolaan konfigurasi sebelum kebutuhan UI/server terbukti. Hosting publik tidak diaktifkan. |
| GitHub Actions untuk merakit video dan posting | Tunda | Belum ada renderer dan pengguna belum mengevaluasi proof. Jangan menyimpulkan kuota/biaya gratisnya; otomatisasi posting dilarang pada tahap ini. |
| Gudang GitHub privat untuk stok naskah, ide, dan aset | Pertahankan sebagai batas penyimpanan cerita | Repo Gudang sudah terpisah; jaga garis private story vs repo mesin publik. |
| Gemini untuk menulis naskah/mengisi suara | Tidak digunakan | Dilarang memakai key Gemini V8 atau membuat request yang mungkin berbiaya; kelayakan kuota gratis Today untuk bukti audiovisual belum diketahui. |
| Berita/Google News/Trends untuk satire | Tidak dipakai | Tidak dibutuhkan untuk genre romance sekolah dan membawa risiko privasi/konteks serta perubahan premis. |
| Telegram untuk kirim video/laporan dan tombol terima | Tunda | Menambah bot/token, transfer media, dan alur persetujuan yang belum diperlukan. |
| YouTube/Facebook/Instagram langsung; Buffer untuk TikTok | Tidak diaktifkan | Posting publik dilarang. Akun, izin, dukungan target, batas gratis, dan efek eksternal belum dipastikan. Video + caption tetap satu-satunya kontrak mesin↔posting; target tetap di luar kontrak itu. |

## Gerbang berikutnya

1. Pengguna dapat membuka preview 3D lokal dan menilai suara yang tersedia di HP; suara mungkin tidak ada.
2. Pengguna menilai wajah/ekspresi, gerak, dan suara; revisi proof berdasarkan masukan sebelum memperluas ke renderer/produksi.
3. Jika perlu bukti audiovisual nyata, cari jalur lokal/gratis yang sesuai penggunaan HP dan laporkan kebutuhan akses/kuota sebelum memakai layanan baru. Jangan menganggap kuota gratis Today mencukupi.
4. Gaya kedua tetap tertunda sampai gaya pertama mandiri 14 hari. Jangan membuat posting atau mengubah kontrak naskah maupun video+caption.

## Jejak sumber

- Humanizer README: https://github.com/blader/humanizer
- Content-skills yang diberikan: https://github.com/vyrlcontent/content-skills (tidak dapat dibaca pada pemeriksaan ini)
- Diagram Design README: https://github.com/cathrynlavery/diagram-design
- ffmpeg-skill README: https://github.com/kajisho5/ffmpeg-skill
- HyperFrames README: https://github.com/heygen-com/hyperframes

## Tambahan 2027-01-01: video V8 yang memang dikirim pengguna

Video V8 asli dibuka kembali read-only dan ditinjau melalui sampel frame. Metadata file: portrait 1080×1920, 30 fps, H.264 + AAC, durasi 88 detik. Visual yang dipetik secara umum: karakter toon 3D halus, warna lebih hangat/saturasi kuat, mata dan mulut besar agar emosi terbaca, close-up berganti two-shot/medium, pose reaksi, caption sangat kontras dengan outline dan kata aksen. Isi cerita dan aset V8 tidak dipakai sebagai cerita, karakter, model, pakaian, atau aset untuk Studio Saku.

Pola pipeline V8 diperiksa read-only pada `render3d.js`, `pentas.js`, `tokoh.js`, dan `bangun.js` di repo referensi: naskah terstruktur menjadi story scene, waktu adalah input untuk render tiap frame, renderer membuat WebGL/Three.js, Chrome/SwiftShader menyediakan gambar, lalu FFmpeg mengemas video. Implementasi V8 dapat memasang Three.js/Puppeteer melalui npm saat dijalankan dan bergantung Node, Chrome, FFmpeg; ini tidak otomatis berarti jalan produksi dari HP.

**Yang diadaptasi:** pemisahan naskah dari gaya, adegan berbasis waktu yang bisa diulang, 9:16, kamera cut sesuai pembicara, ekspresi wajah toon, komposisi caption tebal. **Yang sengaja diganti:** model/profil wajah, seragam sekolah, lokasi koridor hujan, dialog, warna, props, tokoh, dan pipeline. Studio Saku memiliki Three.js 0.149.0 MIT yang disimpan lokal di repo, tidak melakukan npm install atau network request saat halaman dipakai.

## Koreksi rencana

Arahan pengguna terbaru mengganti gerbang lama yang menunggu pengujian HP berulang: mesin dibangun terus bertahap berdasarkan bukti teknis yang bisa diperiksa, tanpa menjadikan pengulangan tes manual HP sebagai syarat. Uji internal satu putaran yang sudah dilakukan ada di `EXPORT-STATUS.md`. Proof kita belum menyamai kualitas V8, dan software rendering headless menunjukkan fps tidak rata; ini dicatat sebagai backlog teknis, bukan alasan untuk berhenti membangun studio.
