const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./jatayu_homecare.db', (err) => {
  if (err) {
    console.error('Gagal konek database:', err.message);
  } else {
    console.log('Database tersambung.');
  }
});

db.serialize(() => {
  // ================= TABEL PASIEN =================
  db.run(`
    CREATE TABLE IF NOT EXISTS pasien (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama TEXT NOT NULL,
      email TEXT UNIQUE,
      hp TEXT UNIQUE,
      username TEXT UNIQUE,
      password TEXT NOT NULL,
      foto_profil TEXT,
      dibuat_pada DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ================= TABEL PETUGAS =================
  db.run(`
    CREATE TABLE IF NOT EXISTS petugas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kode_petugas TEXT UNIQUE NOT NULL,
      nama TEXT NOT NULL,
      password TEXT NOT NULL
    )
  `);

  // ================= TABEL PENDAFTARAN =================
  db.run(`
    CREATE TABLE IF NOT EXISTS pendaftaran (
      id INTEGER PRIMARY KEY AUTOINCREMENT,

      pasien_id INTEGER,

      nik TEXT,
      nama TEXT,
      tempat_lahir TEXT,
      tanggal_lahir TEXT,
      jk TEXT,
      hp TEXT,
      email TEXT,

      alamat TEXT,
      provinsi TEXT,
      kabupaten TEXT,
      kecamatan TEXT,
      kelurahan TEXT,
      kode_pos TEXT,

      pj_nama TEXT,
      pj_hubungan TEXT,
      pj_kontak TEXT,
      pj_alamat TEXT,

      jenis_layanan TEXT,
      keluhan TEXT,
      jadwal TEXT,
      dokumen_pendukung TEXT,

      riwayat TEXT,
      alergi TEXT,
      golongan_darah TEXT,
      kondisi TEXT,

      lokasi TEXT,
      patokan TEXT,

      persetujuan_data TEXT,

      status TEXT DEFAULT 'Menunggu Verifikasi',
      dibuat_pada DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (pasien_id) REFERENCES pasien(id)
    )
  `);

  // ================= TABEL LOG AKTIVITAS =================
  db.run(`
    CREATE TABLE IF NOT EXISTS log_aktivitas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      id_pendaftaran INTEGER,
      kode_petugas TEXT,
      nama_petugas TEXT,
      aksi TEXT,
      waktu DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ================= DEFAULT ADMIN =================
  db.get(`SELECT * FROM petugas WHERE kode_petugas = ?`, ['ADM001'], (err, row) => {
    if (err) {
      console.error('Gagal cek data petugas:', err.message);
      return;
    }

    if (!row) {
      db.run(
        `
        INSERT INTO petugas (kode_petugas, nama, password)
        VALUES (?, ?, ?)
        `,
        ['ADM001', 'Admin Jatayu', 'admin123']
      );
    }
  });

  // ================= SAFE ALTER TABLE PASIEN =================
  const kolomTambahanPasien = [
    'foto_profil TEXT'
  ];

  kolomTambahanPasien.forEach((kolom) => {
    db.run(`ALTER TABLE pasien ADD COLUMN ${kolom}`, () => {});
  });

  // ================= SAFE ALTER TABLE PENDAFTARAN =================
  const kolomTambahanPendaftaran = [
    'pasien_id INTEGER',
    'email TEXT',
    'provinsi TEXT',
    'kabupaten TEXT',
    'kecamatan TEXT',
    'kelurahan TEXT',
    'kode_pos TEXT',
    'alergi TEXT',
    'golongan_darah TEXT',
    'patokan TEXT',
    'dokumen_pendukung TEXT',
    'persetujuan_data TEXT'
  ];

  kolomTambahanPendaftaran.forEach((kolom) => {
    db.run(`ALTER TABLE pendaftaran ADD COLUMN ${kolom}`, () => {});
  });
});

module.exports = db;