// Mesin status job dan status per tujuan posting.
// Status per tujuan terpisah: retry satu platform tidak menyentuh platform lain.

export const STATUS_JOB = ["ide", "naskah", "suara", "render", "mutu", "siap", "gagal"];
export const STATUS_TUJUAN = ["menunggu", "posting", "tayang", "gagal"];

const PINDAH_JOB = {
  ide: ["naskah", "gagal"],
  naskah: ["suara", "gagal"],
  suara: ["render", "gagal"],
  render: ["mutu", "gagal"],
  mutu: ["siap", "gagal"],
  siap: [],
  gagal: ["ide"], // mulai ulang hanya dari awal, disengaja
};

const PINDAH_TUJUAN = {
  menunggu: ["posting"],
  posting: ["tayang", "gagal"],
  tayang: [],        // sudah tayang tidak bisa diposting ulang
  gagal: ["menunggu"], // retry hanya tujuan ini
};

function pindah(peta, dari, ke, label) {
  if (!(dari in peta)) throw new Error(`status ${label} tidak dikenal: ${dari}`);
  if (!peta[dari].includes(ke)) throw new Error(`pindah status ${label} tidak sah: ${dari} -> ${ke}`);
  return ke;
}

export function pindahJob(dari, ke) { return pindah(PINDAH_JOB, dari, ke, "job"); }
export function pindahTujuan(dari, ke) { return pindah(PINDAH_TUJUAN, dari, ke, "tujuan"); }

// Kunci anti-dobel per tujuan: satu video master, satu paket, satu platform,
// satu akun = satu publikasi. Hash isi ikut agar video berbeda tidak tertukar.
export function kunciPublikasi({ hashIsi, paket, platform, akun }) {
  for (const [k, v] of Object.entries({ hashIsi, paket, platform, akun })) {
    if (typeof v !== "string" || v.trim() === "") throw new Error(`kunciPublikasi: ${k} wajib diisi`);
  }
  return [hashIsi, paket, platform, akun].join("::");
}
