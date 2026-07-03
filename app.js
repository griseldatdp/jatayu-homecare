const express = require('express');
const path = require('path');
const fs = require('fs');
const session = require('express-session');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const crypto = require('crypto');
const multer = require('multer');
const db = require('./database');

const app = express();
const PORT = 3000;

// ================= FOLDER UPLOAD =================
const uploadDir = path.join(__dirname, 'public', 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// ================= MULTER =================
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const safeName = file.originalname.replace(/\s+/g, '-');
    cb(null, Date.now() + '-' + safeName);
  }
});

const upload = multer({ storage });

// ================= MIDDLEWARE =================
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: 'jatayu-homecare-secret',
  resave: false,
  saveUninitialized: false
}));

// ================= VIEW ENGINE =================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ================= GLOBAL SESSION DATA =================
app.use((req, res, next) => {
  res.locals.user = req.session.pasien || null;
  res.locals.petugasLogin = req.session.petugas || null;
  next();
});

// ================= SAFE DATABASE UPDATE =================
const tambahanKolomPendaftaran = [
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
  'persetujuan_data TEXT',
  'petugas_ditugaskan TEXT'
];

tambahanKolomPendaftaran.forEach((kolom) => {
  db.run(`ALTER TABLE pendaftaran ADD COLUMN ${kolom}`, () => {});
});

const tambahanKolomPasien = [
  'foto_profil TEXT'
];

tambahanKolomPasien.forEach((kolom) => {
  db.run(`ALTER TABLE pasien ADD COLUMN ${kolom}`, () => {});
});

// ================= DATA LAYANAN =================
const layananData = [
  { nama: "Kunjungan Home Care Dokter Spesialis Konsultan", kategori: "Pemeriksaan", harga: "Rp650.000", deskripsi: "Kunjungan dokter spesialis konsultan ke rumah pasien." },
  { nama: "Kunjungan Home Care Dokter Spesialis", kategori: "Pemeriksaan", harga: "Rp400.000", deskripsi: "Kunjungan dokter spesialis ke rumah pasien." },
  { nama: "Kunjungan Home Care Dokter Umum", kategori: "Pemeriksaan", harga: "Rp250.000", deskripsi: "Pemeriksaan kondisi kesehatan umum pasien di rumah." },
  { nama: "Kunjungan Home Care Perawat/Bidan", kategori: "Pemeriksaan", harga: "Rp200.000", deskripsi: "Layanan perawatan dasar oleh perawat atau bidan di rumah." },
  { nama: "Kunjungan Home Care Psikolog", kategori: "Pemeriksaan", harga: "Rp250.000", deskripsi: "Konsultasi psikolog di rumah pasien." },
  { nama: "Kunjungan Home Care Ahli Gizi", kategori: "Pemeriksaan", harga: "Rp200.000", deskripsi: "Konsultasi dan edukasi gizi sesuai kebutuhan pasien." },
  { nama: "Kunjungan Home Care Perawatan Luka", kategori: "Pemeriksaan", harga: "Rp200.000", deskripsi: "Perawatan luka oleh tenaga kesehatan terlatih." },
  { nama: "Pemasangan/Pelepasan Dower Catheter", kategori: "Pemeriksaan", harga: "Rp200.000", deskripsi: "Pemasangan atau pelepasan dower catheter di rumah." },
  { nama: "Pemasangan/Pelepasan NGT", kategori: "Pemeriksaan", harga: "Rp200.000", deskripsi: "Pemasangan atau pelepasan NGT di rumah." },
  { nama: "Kunjungan Home Care Terapi Rehabilitasi Medik", kategori: "Rehabilitasi", harga: "Rp200.000", deskripsi: "Layanan terapi rehabilitasi medik di rumah." },

  { nama: "Konsultasi Online Dokter Spesialis + Kunjungan Perawat", kategori: "Telemedicine", harga: "Rp350.000", deskripsi: "Konsultasi online dokter spesialis disertai kunjungan perawat home care." },
  { nama: "Konsultasi Online Dokter Umum + Kunjungan Perawat", kategori: "Telemedicine", harga: "Rp300.000", deskripsi: "Konsultasi online dokter umum disertai kunjungan perawat home care." },
  { nama: "Konsultasi Dokter Umum via Telepon", kategori: "Telemedicine", harga: "Rp70.000", deskripsi: "Konsultasi dokter umum melalui telepon." },
  { nama: "Konsultasi Dokter Spesialis/Dokter Gigi Spesialis via Telepon", kategori: "Telemedicine", harga: "Rp101.500", deskripsi: "Konsultasi dokter spesialis atau dokter gigi spesialis melalui telepon." },
  { nama: "Konsultasi Spesialis/Dokter Gigi Spesialis via Telepon", kategori: "Telemedicine", harga: "Rp130.500", deskripsi: "Konsultasi spesialis melalui telepon." },
  { nama: "Kunjungan Dokter Umum + Telemedisin Dokter Spesialis", kategori: "Telemedicine", harga: "Rp351.500", deskripsi: "Kunjungan dokter umum disertai telemedisin dokter spesialis." },
  { nama: "Kunjungan Dokter Umum + Telemedisin Dokter Spesialis Konsultan", kategori: "Telemedicine", harga: "Rp380.500", deskripsi: "Kunjungan dokter umum disertai telemedisin dokter spesialis konsultan." },

  { nama: "Paket Stroke Diamond", kategori: "Post-Stroke", harga: "Rp2.000.000", deskripsi: "Telemedisin dokter spesialis 1x, dokter umum 1x, ahli gizi 1x, perawat 4x, fisioterapi 8x." },
  { nama: "Paket Stroke Gold", kategori: "Post-Stroke", harga: "Rp1.400.000", deskripsi: "Telemedisin dokter spesialis 1x, dokter umum 1x, ahli gizi 1x, perawat 2x, fisioterapi 4x." },
  { nama: "Paket Stroke Silver", kategori: "Post-Stroke", harga: "Rp1.000.000", deskripsi: "Telemedisin dokter spesialis 1x, dokter umum 1x, ahli gizi 1x, perawat 1x, fisioterapi 4x." },

  { nama: "Paket Perawatan Luka Diamond Level 1", kategori: "Perawatan Luka", harga: "Rp1.400.000", deskripsi: "Kunjungan perawat 8x dan dokter umum 1x." },
  { nama: "Paket Perawatan Luka Diamond Level 2", kategori: "Perawatan Luka", harga: "Rp1.700.000", deskripsi: "Kunjungan perawat 8x dan dokter umum 1x." },
  { nama: "Paket Perawatan Luka Gold Level 1", kategori: "Perawatan Luka", harga: "Rp1.100.000", deskripsi: "Kunjungan perawat 6x." },
  { nama: "Paket Perawatan Luka Gold Level 2", kategori: "Perawatan Luka", harga: "Rp1.300.000", deskripsi: "Kunjungan perawat 6x." },

  { nama: "Paket Fisioterapi Diamond", kategori: "Rehabilitasi", harga: "Rp1.200.000", deskripsi: "Fisioterapi 7x, dokter umum 1x, dan telemedisin dokter spesialis rehabilitasi." },
  { nama: "Paket Fisioterapi Gold", kategori: "Rehabilitasi", harga: "Rp960.000", deskripsi: "Fisioterapi 5x dan telemedisin dokter spesialis rehabilitasi." },
  { nama: "Paket Fisioterapi Silver", kategori: "Rehabilitasi", harga: "Rp720.000", deskripsi: "Fisioterapi 4x dan telemedisin dokter spesialis rehabilitasi." },

  { nama: "Paket Perawatan Bayi", kategori: "Kebidanan", harga: "Rp200.000", deskripsi: "Memandikan bayi, pijat bayi, perawatan tali pusat, dan potong kuku." },
  { nama: "Paket Perawatan Bayi Plus", kategori: "Kebidanan", harga: "Rp250.000", deskripsi: "Perawatan bayi plus tindik bayi perempuan dan cukur rambut." },
  { nama: "Paket Ibu Nifas", kategori: "Kebidanan", harga: "Rp200.000", deskripsi: "Pijat oksitosin, senam nifas, perawatan payudara, dan manajemen laktasi." },
  { nama: "Perawatan Bayi Intensif 7 Hari Pertama", kategori: "Kebidanan", harga: "Rp1.500.000", deskripsi: "Perawatan bayi intensif selama 7 hari pertama." },
  { nama: "Paket Mommy and Baby", kategori: "Kebidanan", harga: "Rp400.000", deskripsi: "Paket perawatan ibu nifas dan bayi." },
  { nama: "Persiapan Persalinan 1 Tahun", kategori: "Kebidanan", harga: "Rp1.200.000", deskripsi: "Yoga hamil, konsultasi gizi, ANC bidan, dokter umum, dan telemedisin dokter spesialis." },
  { nama: "Prenatal Yoga", kategori: "Kebidanan", harga: "Rp200.000", deskripsi: "Prenatal yoga termasuk peralatan prenatal yoga." },
  { nama: "Paket ANC 1 Home Care", kategori: "Kebidanan", harga: "Rp350.000", deskripsi: "Pemeriksaan ANC 1x dan prenatal yoga 1x." },
  { nama: "Paket ANC 2 Home Care", kategori: "Kebidanan", harga: "Rp600.000", deskripsi: "Pemeriksaan ANC 2x, prenatal yoga 1x, dan kunjungan dokter umum 1x." }
];

// ================= DATA PETUGAS HOME CARE =================
const daftarPetugasHomeCare = [
  { nama: 'Dokter Umum', peran: 'Dokter' },
  { nama: 'Dokter Spesialis', peran: 'Dokter Spesialis' },
  { nama: 'Perawat Home Care', peran: 'Perawat' },
  { nama: 'Bidan Home Care', peran: 'Bidan' },
  { nama: 'Fisioterapis', peran: 'Rehabilitasi Medik' },
  { nama: 'Ahli Gizi', peran: 'Gizi' },
  { nama: 'Psikolog', peran: 'Psikolog' },
  { nama: 'Petugas Administrasi Home Care', peran: 'Administrasi' }
];

// ================= HELPER =================
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function cekLoginPasien(req, res, next) {
  if (!req.session.pasien) {
    const nextUrl = encodeURIComponent(req.originalUrl);
    return res.redirect(`/masuk?next=${nextUrl}`);
  }

  next();
}

function cekLoginAdmin(req, res, next) {
  if (!req.session.petugas) {
    return res.redirect('/login');
  }

  next();
}

function getFilterPeriode(periode) {
  if (periode === 'hari') {
    return "WHERE date(dibuat_pada) = date('now')";
  }

  if (periode === 'minggu') {
    return "WHERE date(dibuat_pada) >= date('now', '-7 days')";
  }

  if (periode === 'bulan') {
    return "WHERE strftime('%Y-%m', dibuat_pada) = strftime('%Y-%m', 'now')";
  }

  if (periode === 'tahun') {
    return "WHERE strftime('%Y', dibuat_pada) = strftime('%Y', 'now')";
  }

  return "";
}

function buatNotifikasi(item) {
  const status = item.status || 'Menunggu Verifikasi';
  let icon = '📄';
  let judul = 'Pendaftaran layanan berhasil dikirim';
  let pesan = `Pendaftaran untuk ${item.jenis_layanan || 'layanan Home Care'} sedang diproses.`;

  if (status === 'Menunggu Verifikasi') {
    icon = '⏳';
    judul = 'Menunggu verifikasi petugas';
    pesan = `Pendaftaran ${item.jenis_layanan || 'layanan Home Care'} sedang menunggu verifikasi petugas.`;
  } else if (status === 'Diterima') {
    icon = '✅';
    judul = 'Pendaftaran diterima';
    pesan = `Pendaftaran ${item.jenis_layanan || 'layanan Home Care'} telah diterima. Petugas ${item.petugas_ditugaskan || 'Home Care'} akan menangani pelayanan sesuai kebutuhan pasien.`;
  } else if (status === 'Ditolak') {
    icon = '❌';
    judul = 'Pendaftaran ditolak';
    pesan = `Pendaftaran ${item.jenis_layanan || 'layanan Home Care'} belum dapat diproses. Silakan hubungi petugas untuk informasi lebih lanjut.`;
  } else if (status === 'Selesai') {
    icon = '🏁';
    judul = 'Layanan selesai';
    pesan = `Layanan ${item.jenis_layanan || 'Home Care'} telah selesai. Terima kasih telah menggunakan Jatayu Home Care RSA UGM.`;
  }

  return {
    icon,
    judul,
    pesan,
    status,
    layanan: item.jenis_layanan || '-',
    jadwal: item.jadwal || '-',
    petugas_ditugaskan: item.petugas_ditugaskan || '-',
    dibuat_pada: item.dibuat_pada || '-'
  };
}

// ================= ROUTES UMUM =================
app.get('/', (req, res) => {
  res.render('index');
});

app.get('/layanan', (req, res) => {
  res.render('layanan', { layanan: layananData });
});

// ================= AUTH PASIEN =================
app.get('/masuk', (req, res) => {
  const next = req.query.next || '/daftar';

  res.render('masuk', {
    error: null,
    next
  });
});

app.post('/masuk', (req, res) => {
  const { identifier, password, next } = req.body;
  const passwordHash = hashPassword(password);

  db.get(
    `
    SELECT * FROM pasien
    WHERE (username = ? OR email = ? OR hp = ?)
    AND password = ?
    `,
    [identifier, identifier, identifier, passwordHash],
    (err, pasien) => {
      if (err) {
        console.error(err);
        return res.render('masuk', {
          error: 'Terjadi kesalahan sistem.',
          next: next || '/daftar'
        });
      }

      if (!pasien) {
        return res.render('masuk', {
          error: 'Username/email/no HP atau password salah.',
          next: next || '/daftar'
        });
      }

      req.session.pasien = {
        id: pasien.id,
        nama: pasien.nama,
        email: pasien.email,
        hp: pasien.hp,
        username: pasien.username,
        foto_profil: pasien.foto_profil || ''
      };

      res.redirect(next || '/daftar');
    }
  );
});

app.get('/daftar-akun', (req, res) => {
  const next = req.query.next || '/daftar';

  res.render('daftar-akun', {
    error: null,
    next
  });
});

app.post('/daftar-akun', (req, res) => {
  const { nama, email, hp, username, password, konfirmasi_password, next } = req.body;

  if (password !== konfirmasi_password) {
    return res.render('daftar-akun', {
      error: 'Konfirmasi password tidak sesuai.',
      next: next || '/daftar'
    });
  }

  const passwordHash = hashPassword(password);

  db.get(
    'SELECT * FROM pasien WHERE email = ? OR hp = ? OR username = ?',
    [email, hp, username],
    (err, existingUser) => {
      if (err) {
        console.error(err);
        return res.render('daftar-akun', {
          error: 'Terjadi kesalahan sistem.',
          next: next || '/daftar'
        });
      }

      if (existingUser) {
        return res.render('daftar-akun', {
          error: 'Email / No HP / Username sudah digunakan.',
          next: next || '/daftar'
        });
      }

      db.run(
        `
        INSERT INTO pasien (nama, email, hp, username, password)
        VALUES (?, ?, ?, ?, ?)
        `,
        [nama, email, hp, username, passwordHash],
        function (err) {
          if (err) {
            console.error(err);
            return res.render('daftar-akun', {
              error: 'Gagal membuat akun.',
              next: next || '/daftar'
            });
          }

          req.session.pasien = {
            id: this.lastID,
            nama,
            email,
            hp,
            username,
            foto_profil: ''
          };

          res.redirect(next || '/daftar');
        }
      );
    }
  );
});

app.get('/lupa-password', (req, res) => {
  const next = req.query.next || '/daftar';

  res.render('lupa-password', {
    pesan: null,
    error: null,
    next
  });
});

app.post('/lupa-password', (req, res) => {
  const { identifier, metode, next } = req.body;

  if (!identifier || !metode) {
    return res.render('lupa-password', {
      pesan: null,
      error: 'Lengkapi data terlebih dahulu.',
      next: next || '/daftar'
    });
  }

  const otp = Math.floor(100000 + Math.random() * 900000);

  res.render('lupa-password', {
    error: null,
    pesan: `Kode OTP (${otp}) dikirim melalui ${metode}.`,
    next: next || '/daftar'
  });
});

app.get('/keluar-pasien', (req, res) => {
  req.session.pasien = null;
  res.redirect('/');
});

// ================= PROFIL PASIEN =================
app.get('/profil', cekLoginPasien, (req, res) => {
  const pasienId = req.session.pasien.id;

  db.get('SELECT * FROM pasien WHERE id = ?', [pasienId], (err, pasien) => {
    if (err || !pasien) {
      console.error(err);
      return res.redirect('/masuk');
    }

    db.all(
      'SELECT * FROM pendaftaran WHERE pasien_id = ? ORDER BY id DESC',
      [pasienId],
      (err, riwayat) => {
        if (err) {
          console.error(err);
          return res.send('Gagal mengambil data profil.');
        }

        res.render('profil', {
          pasien,
          riwayat: riwayat || []
        });
      }
    );
  });
});

app.post('/profil/upload-foto', cekLoginPasien, upload.single('foto_profil'), (req, res) => {
  const pasienId = req.session.pasien.id;
  const fotoProfil = req.file ? req.file.filename : '';

  if (!fotoProfil) {
    return res.redirect('/profil');
  }

  db.run(
    'UPDATE pasien SET foto_profil = ? WHERE id = ?',
    [fotoProfil, pasienId],
    function (err) {
      if (err) {
        console.error(err);
        return res.send('Gagal mengunggah foto profil.');
      }

      req.session.pasien.foto_profil = fotoProfil;
      res.redirect('/profil');
    }
  );
});

app.get('/notifikasi', cekLoginPasien, (req, res) => {
  const pasienId = req.session.pasien.id;

  db.all(
    'SELECT * FROM pendaftaran WHERE pasien_id = ? ORDER BY id DESC',
    [pasienId],
    (err, rows) => {
      if (err) {
        console.error(err);
        return res.send('Gagal mengambil notifikasi.');
      }

      const notifikasi = (rows || []).map(buatNotifikasi);

      res.render('notifikasi', {
        notifikasi
      });
    }
  );
});

// ================= PENDAFTARAN =================
app.get('/daftar', cekLoginPasien, (req, res) => {
  const layananDipilih = req.query.layanan || '';

  res.render('daftar', {
    layanan: layananDipilih,
    layananList: layananData,
    pasien: req.session.pasien
  });
});

app.post('/daftar', cekLoginPasien, upload.single('dokumen_pendukung'), (req, res) => {
  const data = req.body;
  const pasien = req.session.pasien;
  const fileDokumen = req.file ? `/uploads/${req.file.filename}` : '';

  if (!data.persetujuan_data) {
    return res.send('Anda harus menyetujui penggunaan data untuk pelayanan kesehatan.');
  }

  const query = `
    INSERT INTO pendaftaran (
      pasien_id,
      nama, nik, tempat_lahir, tanggal_lahir, jk, hp, email,
      alamat, provinsi, kabupaten, kecamatan, kelurahan, kode_pos,
      pj_nama, pj_hubungan, pj_kontak, pj_alamat,
      jenis_layanan, keluhan, jadwal,
      lokasi, patokan,
      riwayat, alergi, golongan_darah, kondisi,
      dokumen_pendukung, persetujuan_data
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const values = [
    pasien.id,
    data.nama || pasien.nama,
    data.nik,
    data.tempat_lahir,
    data.tanggal_lahir,
    data.jk,
    data.hp || pasien.hp,
    data.email || pasien.email,

    data.alamat,
    data.provinsi,
    data.kabupaten,
    data.kecamatan,
    data.kelurahan,
    data.kode_pos,

    data.pj_nama,
    data.pj_hubungan,
    data.pj_kontak,
    data.pj_alamat,

    data.jenis_layanan,
    data.keluhan,
    data.jadwal,

    data.lokasi,
    data.patokan,

    data.riwayat,
    data.alergi,
    data.golongan_darah,
    data.kondisi,

    fileDokumen,
    'Setuju'
  ];

  db.run(query, values, function (err) {
    if (err) {
      console.error(err);
      return res.send('Gagal menyimpan data pendaftaran.');
    }

    res.redirect('/sukses');
  });
});

app.get('/sukses', (req, res) => {
  res.render('sukses');
});

// ================= LOGIN ADMIN =================
app.get('/login', (req, res) => {
  res.render('login', { error: null });
});

app.post('/login', (req, res) => {
  const { kode_petugas, username, password } = req.body;
  const kodeInput = kode_petugas || username;

  db.get(
    `
    SELECT * FROM petugas
    WHERE kode_petugas = ?
    AND password = ?
    `,
    [kodeInput, password],
    (err, petugas) => {
      if (err) {
        console.error(err);
        return res.render('login', { error: 'Terjadi kesalahan sistem.' });
      }

      if (!petugas) {
        return res.render('login', { error: 'Kode petugas atau password salah.' });
      }

      req.session.petugas = {
        id: petugas.id,
        kode_petugas: petugas.kode_petugas,
        nama: petugas.nama
      };

      res.redirect('/admin');
    }
  );
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

// ================= ADMIN DASHBOARD =================
app.get('/admin', cekLoginAdmin, (req, res) => {
  const periode = req.query.periode || 'hari';

  const search = (req.query.search || '').trim();

  const limitPilihan = [25, 50, 100];
  const limitInput = parseInt(req.query.limit, 10);
  const limit = limitPilihan.includes(limitInput) ? limitInput : 25;

  const pageInput = parseInt(req.query.page, 10);
  const currentPage = Number.isInteger(pageInput) && pageInput > 0 ? pageInput : 1;
  const offset = (currentPage - 1) * limit;

  const searchWhere = search
    ? `WHERE nama LIKE ? OR nik LIKE ? OR hp LIKE ? OR jenis_layanan LIKE ?`
    : '';

  const searchParams = search
    ? [`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`]
    : [];

  const filterStatistik = getFilterPeriode(periode);

  db.all(`SELECT * FROM pendaftaran ${filterStatistik} ORDER BY id DESC`, [], (err, statistikRows) => {
    if (err) {
      console.error(err);
      return res.send('Gagal mengambil data statistik admin.');
    }

    const statistikHarian = {};

    const stats = {
      total: statistikRows.length,
      menunggu: 0,
      diterima: 0,
      ditolak: 0,
      selesai: 0
    };

    statistikRows.forEach(item => {
      const status = item.status || 'Menunggu Verifikasi';

      if (status === 'Diterima') {
        stats.diterima++;
      } else if (status === 'Ditolak') {
        stats.ditolak++;
      } else if (status === 'Selesai') {
        stats.selesai++;
      } else {
        stats.menunggu++;
      }

      let label = item.dibuat_pada
        ? item.dibuat_pada.substring(0, 10)
        : 'Tanpa Tanggal';

      if (periode === 'tahun' && item.dibuat_pada) {
        label = item.dibuat_pada.substring(0, 7);
      }

      if (!statistikHarian[label]) {
        statistikHarian[label] = {
          menunggu: 0,
          diterima: 0,
          ditolak: 0,
          selesai: 0
        };
      }

      if (status === 'Diterima') {
        statistikHarian[label].diterima++;
      } else if (status === 'Ditolak') {
        statistikHarian[label].ditolak++;
      } else if (status === 'Selesai') {
        statistikHarian[label].selesai++;
      } else {
        statistikHarian[label].menunggu++;
      }
    });

    db.get(
      `SELECT COUNT(*) AS totalData FROM pendaftaran ${searchWhere}`,
      searchParams,
      (err, countRow) => {
        if (err) {
          console.error(err);
          return res.send('Gagal menghitung data pendaftaran.');
        }

        const totalData = countRow ? countRow.totalData : 0;
        const totalPages = Math.max(Math.ceil(totalData / limit), 1);

        db.all(
          `SELECT * FROM pendaftaran ${searchWhere} ORDER BY id DESC LIMIT ? OFFSET ?`,
          [...searchParams, limit, offset],
          (err, rows) => {
            if (err) {
              console.error(err);
              return res.send('Gagal mengambil data admin.');
            }

            res.render('admin', {
              pendaftaran: rows,
              petugas: req.session.petugas,
              periode,
              statistikHarian,
              stats,
              search,
              limit,
              currentPage,
              totalPages,
              totalData,
              daftarPetugasHomeCare
            });
          }
        );
      }
    );
  });
});

// ================= EXPORT EXCEL =================
app.get('/admin/export-excel', cekLoginAdmin, (req, res) => {
  const periode = req.query.periode || 'semua';
  const filter = getFilterPeriode(periode);

  db.all(`SELECT * FROM pendaftaran ${filter} ORDER BY id DESC`, [], async (err, rows) => {
    if (err) {
      console.error(err);
      return res.send('Gagal mengambil data export.');
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Pendaftaran');

    worksheet.columns = [
      { header: 'No', key: 'no', width: 5 },
      { header: 'Nama Pasien', key: 'nama', width: 28 },
      { header: 'NIK', key: 'nik', width: 20 },
      { header: 'Tempat Lahir', key: 'tempat_lahir', width: 20 },
      { header: 'Tanggal Lahir', key: 'tanggal_lahir', width: 18 },
      { header: 'Jenis Kelamin', key: 'jk', width: 15 },
      { header: 'No HP', key: 'hp', width: 18 },
      { header: 'Email', key: 'email', width: 28 },
      { header: 'Alamat', key: 'alamat', width: 35 },
      { header: 'Provinsi', key: 'provinsi', width: 20 },
      { header: 'Kabupaten', key: 'kabupaten', width: 20 },
      { header: 'Kecamatan', key: 'kecamatan', width: 20 },
      { header: 'Kelurahan', key: 'kelurahan', width: 20 },
      { header: 'Kode Pos', key: 'kode_pos', width: 12 },
      { header: 'Penanggung Jawab', key: 'pj_nama', width: 25 },
      { header: 'Hubungan PJ', key: 'pj_hubungan', width: 18 },
      { header: 'Kontak PJ', key: 'pj_kontak', width: 18 },
      { header: 'Alamat PJ', key: 'pj_alamat', width: 35 },
      { header: 'Jenis Layanan', key: 'jenis_layanan', width: 38 },
      { header: 'Keluhan', key: 'keluhan', width: 30 },
      { header: 'Jadwal', key: 'jadwal', width: 22 },
      { header: 'Titik Lokasi', key: 'lokasi', width: 35 },
      { header: 'Patokan', key: 'patokan', width: 35 },
      { header: 'Riwayat Penyakit', key: 'riwayat', width: 30 },
      { header: 'Alergi', key: 'alergi', width: 20 },
      { header: 'Golongan Darah', key: 'golongan_darah', width: 15 },
      { header: 'Kondisi Pasien', key: 'kondisi', width: 30 },
      { header: 'Dokumen', key: 'dokumen_pendukung', width: 35 },
      { header: 'Persetujuan Data', key: 'persetujuan_data', width: 18 },
      { header: 'Status', key: 'status', width: 22 },
      { header: 'Petugas Ditugaskan', key: 'petugas_ditugaskan', width: 28 },
      { header: 'Dibuat Pada', key: 'dibuat_pada', width: 22 }
    ];

    rows.forEach((row, index) => {
      worksheet.addRow({
        no: index + 1,
        nama: row.nama || '',
        nik: row.nik || '',
        tempat_lahir: row.tempat_lahir || '',
        tanggal_lahir: row.tanggal_lahir || '',
        jk: row.jk || '',
        hp: row.hp || '',
        email: row.email || '',
        alamat: row.alamat || '',
        provinsi: row.provinsi || '',
        kabupaten: row.kabupaten || '',
        kecamatan: row.kecamatan || '',
        kelurahan: row.kelurahan || '',
        kode_pos: row.kode_pos || '',
        pj_nama: row.pj_nama || '',
        pj_hubungan: row.pj_hubungan || '',
        pj_kontak: row.pj_kontak || '',
        pj_alamat: row.pj_alamat || '',
        jenis_layanan: row.jenis_layanan || '',
        keluhan: row.keluhan || '',
        jadwal: row.jadwal || '',
        lokasi: row.lokasi || '',
        patokan: row.patokan || '',
        riwayat: row.riwayat || '',
        alergi: row.alergi || '',
        golongan_darah: row.golongan_darah || '',
        kondisi: row.kondisi || '',
        dokumen_pendukung: row.dokumen_pendukung || '',
        persetujuan_data: row.persetujuan_data || '',
        status: row.status || 'Menunggu Verifikasi',
        petugas_ditugaskan: row.petugas_ditugaskan || '',
        dibuat_pada: row.dibuat_pada || ''
      });
    });

    worksheet.getRow(1).font = { bold: true };

    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        cell.alignment = { vertical: 'top', wrapText: true };
      });
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    res.setHeader(
      'Content-Disposition',
      `attachment; filename=laporan_pendaftaran_${periode}.xlsx`
    );

    await workbook.xlsx.write(res);
    res.end();
  });
});

// ================= EXPORT PDF =================
app.get('/admin/export-pdf', cekLoginAdmin, (req, res) => {
  const periode = req.query.periode || 'semua';
  const filter = getFilterPeriode(periode);

  db.all(`SELECT * FROM pendaftaran ${filter} ORDER BY id DESC`, [], (err, rows) => {
    if (err) {
      console.error(err);
      return res.send('Gagal export PDF.');
    }

    const doc = new PDFDocument({ margin: 30, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=laporan_pendaftaran_${periode}.pdf`
    );

    doc.pipe(res);

    doc.fontSize(16).text('Laporan Pendaftaran Home Care RSA UGM', {
      align: 'center'
    });

    doc.moveDown();
    doc.fontSize(10).text(`Periode: ${periode}`);
    doc.text(`Tanggal Export: ${new Date().toLocaleString('id-ID')}`);
    doc.moveDown();

    if (!rows || rows.length === 0) {
      doc.fontSize(11).text('Tidak ada data pendaftaran pada periode ini.');
    } else {
      rows.forEach((row, index) => {
        doc.fontSize(10).text(`${index + 1}. ${row.nama || '-'}`, { underline: true });
        doc.text(`NIK: ${row.nik || '-'}`);
        doc.text(`No HP: ${row.hp || '-'}`);
        doc.text(`Email: ${row.email || '-'}`);
        doc.text(`Jenis Layanan: ${row.jenis_layanan || '-'}`);
        doc.text(`Keluhan: ${row.keluhan || '-'}`);
        doc.text(`Jadwal: ${row.jadwal || '-'}`);
        doc.text(`Alamat: ${row.alamat || '-'}, ${row.kelurahan || ''}, ${row.kecamatan || ''}, ${row.kabupaten || ''}, ${row.provinsi || ''}`);
        doc.text(`Lokasi: ${row.lokasi || '-'}`);
        doc.text(`Patokan: ${row.patokan || '-'}`);
        doc.text(`Status: ${row.status || 'Menunggu Verifikasi'}`);
        doc.text(`Petugas Ditugaskan: ${row.petugas_ditugaskan || '-'}`);
        doc.text(`Dibuat Pada: ${row.dibuat_pada || '-'}`);
        doc.moveDown(0.8);
      });
    }

    doc.end();
  });
});

// ================= LOG AKTIVITAS =================
app.get('/admin/log-aktivitas', cekLoginAdmin, (req, res) => {
  db.all('SELECT * FROM log_aktivitas ORDER BY id DESC', [], (err, rows) => {
    if (err) {
      console.error(err);
      return res.send('Gagal mengambil log aktivitas.');
    }

    res.render('log', {
      logs: rows,
      petugas: req.session.petugas
    });
  });
});

// ================= UPDATE STATUS =================
app.post('/admin/update-status/:id', cekLoginAdmin, (req, res) => {
  const id = req.params.id;
  const statusBaru = req.body.status;
  const petugasDitugaskan = (req.body.petugas_ditugaskan || '').trim();
  const petugas = req.session.petugas;

  if (statusBaru === 'Diterima' && !petugasDitugaskan) {
    return res.send(`
      <script>
        alert('Pilih petugas yang akan ditugaskan sebelum status diubah menjadi Diterima.');
        window.location.href = '/admin';
      </script>
    `);
  }

  db.get('SELECT * FROM pendaftaran WHERE id = ?', [id], (err, dataLama) => {
    if (err || !dataLama) {
      console.error(err);
      return res.send('Data pendaftaran tidak ditemukan.');
    }

    const statusLama = dataLama.status || 'Menunggu Verifikasi';
    const petugasLama = dataLama.petugas_ditugaskan || '-';

    const petugasFinal = statusBaru === 'Diterima'
      ? petugasDitugaskan
      : '';

    db.run(
      `
      UPDATE pendaftaran
      SET status = ?, petugas_ditugaskan = ?
      WHERE id = ?
      `,
      [statusBaru, petugasFinal, id],
      function (err) {
        if (err) {
          console.error(err);
          return res.send('Gagal update status.');
        }

        let aksi = `${petugas.nama} (${petugas.kode_petugas}) mengubah status pendaftaran ${dataLama.nama || 'pasien'} untuk layanan ${dataLama.jenis_layanan || '-'} dari "${statusLama}" menjadi "${statusBaru}"`;

        if (statusBaru === 'Diterima') {
          aksi += ` dan menugaskan "${petugasFinal}" sebagai petugas Home Care.`;
        } else if (petugasLama !== '-') {
          aksi += ` serta menghapus penugasan sebelumnya dari "${petugasLama}".`;
        }

        db.run(
          'INSERT INTO log_aktivitas (id_pendaftaran, kode_petugas, nama_petugas, aksi) VALUES (?, ?, ?, ?)',
          [
            id,
            petugas.kode_petugas,
            petugas.nama,
            aksi
          ]
        );

        res.redirect('/admin');
      }
    );
  });
});

// ================= DELETE DATA =================
app.post('/admin/delete/:id', cekLoginAdmin, (req, res) => {
  const id = req.params.id;
  const petugas = req.session.petugas;

  db.get('SELECT * FROM pendaftaran WHERE id = ?', [id], (err, dataLama) => {
    if (err || !dataLama) {
      console.error(err);
      return res.send('Data pendaftaran tidak ditemukan.');
    }

    db.run('DELETE FROM pendaftaran WHERE id = ?', [id], function (err) {
      if (err) {
        console.error(err);
        return res.send('Gagal hapus data.');
      }

      const aksi = `${petugas.nama} (${petugas.kode_petugas}) menghapus data pendaftaran ${dataLama.nama || 'pasien'} untuk layanan ${dataLama.jenis_layanan || '-'}`;

      db.run(
        'INSERT INTO log_aktivitas (id_pendaftaran, kode_petugas, nama_petugas, aksi) VALUES (?, ?, ?, ?)',
        [
          id,
          petugas.kode_petugas,
          petugas.nama,
          aksi
        ]
      );

      res.redirect('/admin');
    });
  });
});

// ================= SERVER =================
app.listen(PORT, () => {
  console.log(`Server jalan di http://localhost:${PORT}`);
});