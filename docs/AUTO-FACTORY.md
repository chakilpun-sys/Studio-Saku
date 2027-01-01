# Pabrik otomatis, suara Indonesia, dan gaya semireal v1.1

Ringkas: pabrik publik sekarang berjalan sendiri tiap 15 menit, idempoten, dan bisa
mengisi suara dialog dengan TTS Indonesia yang jalan di runner gratis (tanpa API,
tanpa kunci, tanpa biaya). Tidak ada posting.

## 1. Riset TTS yang dipakai

- **Piper TTS** (`piper-tts==1.9.3`, MIT) jalan di CPU pada runner Linux standar.
- Suara: `rhasspy/piper-voices` → `id_ID-news_tts-medium` (63 MB onnx + json), diunduh
  apa adanya dari Hugging Face dengan `curl`, tanpa kunci.
- Lisensi model: **CC BY-NC-SA 4.0** (non-komersial, atribusi, berbagi sama). Cocok untuk
  proyek personal; kalau kelak dipakai komersial, ganti model/lisensi.
- Dua tokoh di bedakan dengan pitch: siswi ×1.03, siswa ×0.78 (`asetrate` + `atempo`).
- Uji lokal pada naskah proof: 4 baris dialog, total bicara ±8.2 dtk dalam adegan 12 dtk,
  setiap baris jatuh di jendela cue-nya sendiri (silence 0.59–3.26, 4.00–6.64, 7.43–9.18,
  10.27–10.61 dtk), puncak −1.3 dB, rata-rata −17.1 dB.
- Bukan klaim: TTS ini belum dievaluasi telinga manusia; ekspresi masih datar. Evaluasi
  wajah/suara tetap langkah berikut sebelum memperluas cerita.

## 2. Sentuhan gaya "Semireal Toon 1" (v1.1, masih satu gaya)

Semua prosedural, tanpa aset eksternal/berlisensi pihak ketiga:
- lengan baju tidak lagi menggembung (radius dipangkas, bahu diturunkan, garis bahu kemeja
  cowok dibuat melerai), sehingga siluet dua tokoh lebih manusiawi;
- warna kulit dilembutkan, kilau rambut biru dari env-map dikurangi;
- koridor diperkaya: lapisan dinding (dado) dua warna, papan pengumuman, pintu kelas, jam
  dinding, deretan loker di sisi kiri, rak piala di sisi kanan, pantulan lantai basah;
- pencahayaan diturunkan sedikit supaya suasana "setelah hujan" terbaca, bukan putih polos.

Batasan jujur: ini peningkatan gaya prosedural, belum rig/rambut/kain setara produksi.
Gaya 2 tetap ditahan sampai gaya 1 mandiri 14 hari.

## 3. Alur otomatis

`.github/workflows/scene-factory.yml` terpicu oleh:
- `schedule` tiap 15 menit,
- `push` ke `main`,
- `repository_dispatch` (`gudang-job`),
- `workflow_dispatch` (pilihan `public_fixture` / `gudang_private`).

Alur mode privat:
1. `plan` — checkout mesin publik + Gudang privat (read), lalu `tools/factory_auto.py plan`.
   `need_render=false` bila sidik jari input (naskah/audio/fps) dan mesin (gaya, runtime,
   director, TTS) sama dengan sukses terakhir → job render dilewati (hemat kuota).
2. `render-private` — pasang dependensi, unduh model Piper, `tools/private_job.py
   --voice-model-dir`, lalu `factory_auto.py finalize` menulis MP4 + manifest ke
   `renders/run-<id>-<attempt>/`, memperbarui `factory/state.json` dan
   `factory/reports/latest.json` di Gudang. Tidak ada artifact publik di mode ini.
3. `report-failure` — bila `plan`/render gagal, `factory_auto.py failure-report` menulis
   laporan generik (tanpa naskah/log) + masa jeda retry 120 menit ke Gudang.
- Kunci idempoten memakai isi file, bukan nomor run, sehingga commit kosong/dokumentasi
  tidak memicu render ulang. Kegagalan tidak mengulang tiap 15 menit.
- Modul: `tools/voice_scene.py`, `tools/factory_auto.py`, `requirements-tts.txt`.
- Tes: `tests/test_voice_scene.py`, `tests/test_factory_auto.py` (plus 32 tes lama).

## 4. Batas yang tetap dijaga

Tanpa Gemini/key V8, tanpa API berbayar, tanpa upload/publikasi, tanpa secret di chat/log,
naskah privat tidak masuk repo/artifact/log publik, V8 hanya referensi baca-saja. Kuota
Today tidak diasumsikan; pelaporan berkala ke Today memakai tugas terjadwal Today yang
mengecek hasil di Gudang dan mengirim MP4 ke penyimpanan pengguna.
