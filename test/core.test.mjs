import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Registry } from "../src/core/registry.mjs";
import { Matriks } from "../src/core/matrix.mjs";
import { pindahJob, pindahTujuan, kunciPublikasi } from "../src/core/state.mjs";

const gaya = JSON.parse(readFileSync(new URL("../gaya/drama-uang/gaya.json", import.meta.url)));
const paket = JSON.parse(readFileSync(new URL("../paket/paket-01/paket.json", import.meta.url)));

test("kontrak gaya dan paket pertama sah", () => {
  const r = new Registry();
  r.daftarGaya(gaya);
  r.daftarPaket(paket);
  assert.deepEqual(r.daftarNamaGaya(), ["drama-uang"]);
  assert.deepEqual(r.daftarNamaPaket(), ["paket-01"]);
});

test("nama tak dikenal gagal keras, tidak jatuh diam-diam", () => {
  const r = new Registry();
  r.daftarGaya(gaya);
  assert.throws(() => r.gaya("satir"), /tidak dikenal/);
  assert.throws(() => r.paket("paket-99"), /tidak dikenal/);
});

test("kontrak rusak ditolak", () => {
  const r = new Registry();
  assert.throws(() => r.daftarGaya({ nama: "Drama Uang" }), /tidak sah/);
  assert.throws(
    () => r.daftarPaket({ nama: "p1", judul: "x", tujuan: [{ platform: "myspace", akun: "a" }] }),
    /platform tidak dikenal/,
  );
});

test("matriks hanya mengizinkan pasangan yang diaktifkan", () => {
  const r = new Registry();
  r.daftarGaya(gaya);
  r.daftarPaket(paket);
  const m = new Matriks(r);
  assert.equal(m.boleh("drama-uang", "paket-01"), false);
  m.aktifkan("drama-uang", "paket-01");
  assert.equal(m.boleh("drama-uang", "paket-01"), true);
  assert.throws(() => m.aktifkan("gaya-asing", "paket-01"), /tidak dikenal/);
});

test("status job berjalan berurutan dan menolak lompatan", () => {
  assert.equal(pindahJob("ide", "naskah"), "naskah");
  assert.throws(() => pindahJob("ide", "siap"), /tidak sah/);
  assert.throws(() => pindahJob("siap", "ide"), /tidak sah/);
});

test("tujuan yang sudah tayang tidak bisa diposting ulang; yang gagal bisa retry sendiri", () => {
  assert.throws(() => pindahTujuan("tayang", "posting"), /tidak sah/);
  assert.equal(pindahTujuan("gagal", "menunggu"), "menunggu");
});

test("kunci publikasi membedakan tujuan dan menolak isian kosong", () => {
  const a = kunciPublikasi({ hashIsi: "h1", paket: "paket-01", platform: "youtube", akun: "a" });
  const b = kunciPublikasi({ hashIsi: "h1", paket: "paket-01", platform: "tiktok", akun: "a" });
  assert.notEqual(a, b);
  assert.throws(() => kunciPublikasi({ hashIsi: "", paket: "p", platform: "youtube", akun: "a" }), /wajib/);
});
