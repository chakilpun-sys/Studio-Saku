// Gerbang mutu naskah drama-uang. Pakai: node alat/cek-naskah.mjs <berkas>
// Keluar 0 bila lulus, 1 bila gagal. Naskah gagal tidak boleh sampai render.
import { readFileSync } from "node:fs";

const berkas = process.argv[2];
if (!berkas) { console.error("pakai: node alat/cek-naskah.mjs <berkas-naskah>"); process.exit(2); }
const teks = readFileSync(berkas, "utf8");
const gagal = [];

const ambil = (kunci) => {
  const m = teks.match(new RegExp(`^${kunci}:\\s*(.+)$`, "m"));
  return m ? m[1].trim() : "";
};
if (!ambil("JUDUL")) gagal.push("JUDUL kosong");
if (!ambil("ANGKA")) gagal.push("ANGKA kosong: wajib satu angka/pelajaran nyata");
if (!ambil("GANTUNG")) gagal.push("GANTUNG kosong: wajib cliffhanger akhir");

const badan = teks.split(/^---$/m)[1] ?? "";
const baris = badan.split("\n").map((b) => b.trim()).filter(Boolean)
  .filter((b) => !/^(ANGKA|GANTUNG):/.test(b));
if (baris.length < 12) gagal.push(`baris adegan kurang: ${baris.length} (minimum 12)`);
const kata = baris.join(" ").split(/\s+/).filter(Boolean).length;
if (kata < 150 || kata > 260) gagal.push(`jumlah kata ${kata} di luar 150-260 (target 61-90 detik)`);
const hook = (baris[0] ?? "").split("|")[0].trim();
if (!hook || hook.split(/\s+/).length > 14) gagal.push("hook baris pertama kepanjangan/kosong (maks 14 kata)");

const terlarang = ["investasi pasti", "dijamin kaya", "pinjol", "judi", "togel"];
for (const k of terlarang) if (teks.toLowerCase().includes(k)) gagal.push(`kata terlarang: ${k}`);

if (gagal.length) {
  console.log("GAGAL");
  for (const g of gagal) console.log("- " + g);
  process.exit(1);
}
console.log(`LULUS: ${baris.length} baris, ${kata} kata`);
