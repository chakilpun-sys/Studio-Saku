// Validasi kontrak gaya dan paket. Setelan rusak = gagal keras,
// tidak pernah diam-diam jatuh ke pilihan lain.

const NAMA = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function wajibObjek(v, label) {
  if (v === null || typeof v !== "object" || Array.isArray(v)) {
    throw new Error(`${label} harus objek`);
  }
}

function wajibNama(v, label) {
  if (typeof v !== "string" || !NAMA.test(v)) {
    throw new Error(`${label} tidak sah: ${JSON.stringify(v)} (huruf kecil, angka, tanda hubung)`);
  }
}

function wajibTeks(v, label) {
  if (typeof v !== "string" || v.trim() === "") throw new Error(`${label} wajib diisi`);
}

export function validasiGaya(g) {
  wajibObjek(g, "gaya");
  wajibNama(g.nama, "gaya.nama");
  wajibTeks(g.judul, "gaya.judul");
  wajibObjek(g.durasiDetik, "gaya.durasiDetik");
  const { min, maks } = g.durasiDetik;
  if (!Number.isFinite(min) || !Number.isFinite(maks) || min <= 0 || maks < min) {
    throw new Error("gaya.durasiDetik tidak sah");
  }
  if (!Array.isArray(g.tahapan) || g.tahapan.length === 0) {
    throw new Error("gaya.tahapan wajib daftar tidak kosong");
  }
  for (const t of g.tahapan) wajibNama(t, "gaya.tahapan[]");
  if (new Set(g.tahapan).size !== g.tahapan.length) throw new Error("gaya.tahapan ada yang dobel");
  return g;
}

const PLATFORM = new Set(["youtube", "facebook", "instagram", "tiktok"]);

export function validasiPaket(p) {
  wajibObjek(p, "paket");
  wajibNama(p.nama, "paket.nama");
  wajibTeks(p.judul, "paket.judul");
  if (!Array.isArray(p.tujuan) || p.tujuan.length === 0) {
    throw new Error("paket.tujuan wajib daftar tidak kosong");
  }
  const terlihat = new Set();
  for (const t of p.tujuan) {
    wajibObjek(t, "paket.tujuan[]");
    if (!PLATFORM.has(t.platform)) throw new Error(`platform tidak dikenal: ${JSON.stringify(t.platform)}`);
    wajibTeks(t.akun, "paket.tujuan[].akun");
    const kunci = `${t.platform}:${t.akun}`;
    if (terlihat.has(kunci)) throw new Error(`tujuan dobel: ${kunci}`);
    terlihat.add(kunci);
  }
  return p;
}
