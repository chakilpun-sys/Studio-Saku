-- Skema D1 Studio Saku. Status posting per tujuan, bukan per video.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS gaya (
  nama TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  aktif INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS paket (
  nama TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  aktif INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS matriks (
  gaya TEXT NOT NULL REFERENCES gaya(nama),
  paket TEXT NOT NULL REFERENCES paket(nama),
  aktif INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (gaya, paket)
);

CREATE TABLE IF NOT EXISTS job (
  id TEXT PRIMARY KEY,
  gaya TEXT NOT NULL REFERENCES gaya(nama),
  status TEXT NOT NULL DEFAULT 'ide',
  hash_isi TEXT,
  judul TEXT,
  dibuat TEXT NOT NULL DEFAULT (datetime('now')),
  diubah TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS publikasi (
  kunci TEXT PRIMARY KEY,           -- kunci anti-dobel per tujuan
  job_id TEXT NOT NULL REFERENCES job(id),
  paket TEXT NOT NULL REFERENCES paket(nama),
  platform TEXT NOT NULL,
  akun TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'menunggu',
  url_tayang TEXT,
  percobaan INTEGER NOT NULL DEFAULT 0,
  diubah TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_job_status ON job(status);
CREATE INDEX IF NOT EXISTS idx_publikasi_status ON publikasi(status);
