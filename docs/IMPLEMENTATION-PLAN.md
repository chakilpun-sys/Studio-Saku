# Rencana Studio Saku bertahap

## Tahap 1, bukti jalur mesin (sedang berlangsung)

**Selesai di repo:** kontrak tunggal script-v0, validator/tes gratis, satu gaya 3D toon, sekolah 3D, kamera close/medium + two-shot dengan transisi halus, caption, HTML offline untuk HP, TTS lokal untuk pratinjau, dan WebM dengan rekaman lokal opsional. Naskahnya satu adegan 12 detik, dua tokoh SMA, jarak sopan dan tanpa sentuhan.

Keluaran disimpan privat di `Studio-Saku-Gudang/season-01/scene-001-preview.html`. Satu putaran validasi otomatis sudah dilakukan; detail hasil ada di `docs/EXPORT-STATUS.md`. Pekerjaan tidak lagi menunggu siklus uji HP berulang.

## Tahap 2, rapikan mutu mesin

- Tingkatkan stabilitas fps dan timing ekspor offline; jangan mengubah naskah↔gaya menjadi banyak kontrak.
- Satu pass visual berbasis screenshot sudah merapikan framing/komposisi, proporsi seragam, roughness/material, cahaya, dan reaksi mikro. Minta satu penilaian terarah di HP sebelum menentukan revisi berikutnya, jangan iterasi kosmetik tanpa batas.
- Jalur audio lokal gratis tanpa API sudah tersedia: file rekaman/voice-over pilihan pengguna dicampur ke WebM; TTS browser tetap hanya pratinjau. Uji sintetis membuktikan mux, bukan kualitas suara atau dukungan HP.
- Tambah tes waktu, caption, format/rasio, blocking dan konsistensi POV.

## Tahap 3, fondasi produksi season

Outline 20 episode sudah disimpan di Gudang; pembuka, titik balik dan akhir ditentukan sebelum episode penuh. POV cewek/cowok bergantian pada peristiwa yang sama. Ekspansi harus mematuhi batas romansa siswa: kata-kata/perhatian kecil saja, tanpa sentuhan mesra atau konten dewasa.

## Yang tidak dikerjakan pada tahap ini

- Tidak membangun lima gaya sekaligus. Gaya 2 tetap ditahan sampai gaya 1 mandiri 14 hari.
- Tidak memakai Gemini key atau layanan V8, API berbayar, kredensial/secret, komputasi berbayar, atau kuota Today tanpa kepastian.
- Tidak menyalin karakter, kostum, cerita, atau model dari V8.
- Tidak menambah target/akun ke kontrak naskah. Mesin↔posting hanya video final + caption.
- Tidak mempublikasikan atau mengirim konten.
