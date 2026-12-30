# Lapisan penulis Studio Saku

Muse dimasukkan ke studio sebagai lapisan penulis/kurator di luar runtime:

```
stok gudang < 14 episode
  -> Muse menulis batch naskah (jadwal harian / saat dipicu stok)
  -> gerbang mutu otomatis (alat/cek-naskah.mjs)
  -> lulus: masuk stok gudang, siap diproduksi autopilot
  -> gagal: dibuang / direvisi, tidak pernah sampai render
  -> chakil menyetujui berbatch, bukan per episode
```

Kenapa di luar Worker/Actions:
- Runtime studio tetap HP + GRATIS dan tidak bergantung pada kuota Muse
  untuk setiap episode; pabrik jalan dari stok.
- Muse bisa memakai konteks, riset, dan penilaian yang tidak dimiliki
  penulis otomatis di dalam pipeline.
- Penulis lain (mis. Gemini, bila penanganan di v8 terbukti bagus) tinggal
  memakai gerbang mutu dan format stok yang sama.

Format stok naskah (satu berkas per episode di repo gudang):

```
JUDUL: ...
EPISODE: 1
TOKOH: nama-nama yang tampil
---
kalimat | tempat | yang terlihat
...
ANGKA: satu angka/pelajaran nyata episode ini
GANTUNG: pertanyaan/kejutan akhir yang membuat penonton menunggu
```

Gerbang mutu minimum: 150-230 kata dialog+narasi (61-90 detik), hook masalah
di baris pertama, ada ANGKA, ada GANTUNG, tanpa kata terlarang (SARA, politik,
merek, janji kaya, nasihat investasi).
