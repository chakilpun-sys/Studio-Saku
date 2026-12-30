// Matriks gaya x paket: pasangan mana yang aktif.
// Pasangan yang tidak dinyatakan aktif = tidak jalan. Tidak ada bawaan diam-diam.

export class Matriks {
  #aktif = new Set();
  #registry;

  constructor(registry) { this.#registry = registry; }

  static kunci(gaya, paket) { return `${gaya}::${paket}`; }

  aktifkan(gaya, paket) {
    this.#registry.gaya(gaya);   // gagal keras bila tak dikenal
    this.#registry.paket(paket);
    this.#aktif.add(Matriks.kunci(gaya, paket));
  }

  nonaktifkan(gaya, paket) { this.#aktif.delete(Matriks.kunci(gaya, paket)); }

  boleh(gaya, paket) { return this.#aktif.has(Matriks.kunci(gaya, paket)); }

  pasanganAktif() {
    return [...this.#aktif].map((k) => {
      const [gaya, paket] = k.split("::");
      return { gaya, paket };
    });
  }
}
