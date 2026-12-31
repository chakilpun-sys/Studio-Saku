# Studio Saku, generasi baru

Status: **proof-of-concept**. Repo ini memulai jalur bukti kecil, bukan mesin produksi. Tidak ada integrasi API, akun posting, secret, atau biaya berbayar.

## Batas arsitektur

- **Mesin**: nantinya mengorkestrasi proses umum; belum dibangun di tahap ini.
- **Gaya**: menerima satu kontrak mesin↔gaya, yaitu dokumen naskah JSON `script-v0` yang spesifikasinya ada di `contracts/script-v0.schema.json`.
- **Target posting**: menerima hanya berkas video final dan caption teks. Target/akun dipilih di luar kontrak itu. Belum ada fungsi posting.
- Mesin, gaya, dan target tetap terpisah. Tidak ada koneksi atau ketergantungan pada Studio V8.

## Proof saat ini

`preview/scene-player.html` adalah **simulasi browser lokal**: menampilkan dua avatar ilustratif yang saling berhadapan, menjalankan cue berdurasi 10–15 detik, dan memakai text-to-speech bawaan perangkat bila tersedia. Ini **bukan** render 3D, bukan berkas video/audio, dan tidak memanggil layanan online. Pilihan serta mutu suara bergantung pada suara lokal browser; wajahnya masih placeholder.

Naskah adegan cerita yang sesungguhnya dan peta season berada di repo privat `Studio-Saku-Gudang`. Repo publik ini hanya menyimpan contoh kontrak generik untuk tes.

## Jalankan tes gratis

Dari folder repo dengan Python 3:

```sh
python3 -m unittest discover -s tests -v
```

Hanya memakai pustaka standar Python, tanpa dependency, API, atau kuota Today. Belum menyiapkan CI.

## Coba pratinjau di HP

1. Unduh `preview/scene-player.html` serta satu berkas scene JSON dari repo Gudang ke HP.
2. Buka HTML itu di browser, pilih berkas JSON melalui tombol pemilih berkas, lalu tekan **Putar**.
3. Pilih suara yang tersedia untuk tiap tokoh. Browser dapat tidak menyediakan suara, atau keduanya dapat terdengar mirip.

Tidak ada unggah atau posting konten. Pemutaran hanya terjadi lokal setelah pengguna menekan tombol.

## Tahap berikutnya

Nilai dulu adegan 10–15 detik: apakah dua tokoh terasa berhadapan, dialog/intonasi terasa hidup, dan durasinya pas? Perbaiki wajah atau suara sebelum memperluas. Gaya kedua baru boleh dimulai setelah gaya pertama berjalan mandiri selama **14 hari**. Tidak ada klaim tentang sisa kuota Today; bila bukti berikutnya membutuhkan render/audio sungguhan atau akses baru, itu akan dilaporkan sebelum dilakukan.
