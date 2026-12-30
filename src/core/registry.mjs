// Pendaftaran gaya dan paket. Nama tak dikenal = gagal keras.
import { validasiGaya, validasiPaket } from "./validate.mjs";

export class Registry {
  #gaya = new Map();
  #paket = new Map();

  daftarGaya(g) {
    validasiGaya(g);
    if (this.#gaya.has(g.nama)) throw new Error(`gaya sudah terdaftar: ${g.nama}`);
    this.#gaya.set(g.nama, g);
    return g;
  }

  daftarPaket(p) {
    validasiPaket(p);
    if (this.#paket.has(p.nama)) throw new Error(`paket sudah terdaftar: ${p.nama}`);
    this.#paket.set(p.nama, p);
    return p;
  }

  gaya(nama) {
    const g = this.#gaya.get(nama);
    if (!g) throw new Error(`gaya tidak dikenal: ${nama}`);
    return g;
  }

  paket(nama) {
    const p = this.#paket.get(nama);
    if (!p) throw new Error(`paket tidak dikenal: ${nama}`);
    return p;
  }

  daftarNamaGaya() { return [...this.#gaya.keys()]; }
  daftarNamaPaket() { return [...this.#paket.keys()]; }
}
