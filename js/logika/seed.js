/* =====================================================================
 * EduClass — logika/seed.js  (= Logika_Seed.gs)
 * Data contoh realistis untuk MODE DEMO di browser dan fungsi opsional
 * isiDataContoh() di server. Deterministik (benih tetap).
 * Video contoh SENGAJA tanpa ID YouTube: ganti dengan video unlisted Anda.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {}; CC.def = CC.def || function (n, o) { CC.A[n] = o; }; CC.SEMUA = CC.SEMUA || ['admin', 'tutor', 'siswa', 'ortu']; CC.STAF = CC.STAF || ['admin', 'tutor'];

CC.BANK_CONTOH = [
  ['Matematika', 'UTBK', 'sedang', 'Jika 3x + 7 = 22 dan 2y − 5 = 11, berapakah nilai (x + y)² − 4xy?', ['4', '9', '16', '25'], 'B', 'x = 5 dan y = 8, sehingga (13)² − 4·40 = 169 − 160 = 9.'],
  ['Matematika', 'SMA', 'mudah', 'Turunan pertama dari f(x) = 2x³ − 3x² − 12x + 5 adalah …', ['6x² − 6x − 12', '6x² − 3x − 12', '2x² − 6x − 12', '6x² + 6x − 12'], 'A', 'Turunkan suku per suku: 6x² − 6x − 12.'],
  ['Matematika', 'UTBK', 'mudah', 'Nilai lim (x→2) (x² − 4)/(x − 2) adalah …', ['0', '2', '4', 'Tak hingga'], 'C', 'Faktorkan: (x−2)(x+2)/(x−2) = x + 2 → 4.'],
  ['Matematika', 'SMA', 'sedang', '∫ (4x³ + 2x) dx = …', ['x⁴ + x² + C', '12x² + 2 + C', '4x⁴ + 2x² + C', 'x⁴ + 2x² + C'], 'A', 'Integral 4x³ = x⁴ dan integral 2x = x².'],
  ['Matematika', 'UTBK', 'sedang', 'Jika log 2 = a dan log 3 = b, maka log 12 = …', ['a + b', '2a + b', 'a + 2b', '2ab'], 'B', 'log 12 = log (2²·3) = 2a + b.'],
  ['Matematika', 'SMA', 'mudah', 'Suku ke-10 barisan aritmetika 3, 7, 11, … adalah …', ['37', '39', '41', '43'], 'B', 'U10 = 3 + 9·4 = 39.'],
  ['Matematika', 'UTBK', 'sedang', 'Dua dadu dilempar bersamaan. Peluang muncul jumlah mata dadu 7 adalah …', ['1/12', '1/9', '1/6', '1/4'], 'C', 'Ada 6 pasangan dari 36 kemungkinan = 1/6.'],
  ['Matematika', 'OLIMPIADE', 'sulit', 'Nilai minimum fungsi f(x) = x² − 6x + 10 adalah …', ['−1', '0', '1', '3'], 'C', 'Puncak di x = 3: f(3) = 9 − 18 + 10 = 1.'],
  ['Fisika', 'SMA', 'mudah', 'Benda bermassa 2 kg diberi gaya 10 N. Percepatan benda adalah … m/s².', ['2', '5', '10', '20'], 'B', 'a = F/m = 10/2 = 5 m/s².'],
  ['Fisika', 'UTBK', 'sedang', 'Resistor 4 Ω dan 6 Ω dirangkai paralel pada baterai ideal 12 V. Arus total yang mengalir adalah …', ['1,2 A', '2 A', '3 A', '5 A'], 'D', 'R total = 24/10 = 2,4 Ω → I = 12/2,4 = 5 A.'],
  ['Fisika', 'SMA', 'mudah', 'Mobil bergerak dari diam dengan percepatan 2 m/s² selama 5 s. Jarak tempuhnya …', ['10 m', '20 m', '25 m', '50 m'], 'C', 's = ½·a·t² = ½·2·25 = 25 m.'],
  ['Fisika', 'SMA', 'mudah', 'Energi kinetik benda 4 kg yang bergerak 3 m/s adalah …', ['6 J', '12 J', '18 J', '36 J'], 'C', 'Ek = ½·4·3² = 18 J.'],
  ['Fisika', 'SMP', 'mudah', 'Satuan SI untuk daya adalah …', ['joule', 'newton', 'watt', 'pascal'], 'C', 'Daya = energi per waktu, satuannya watt (J/s).'],
  ['Fisika', 'UTBK', 'sedang', 'Benda jatuh bebas dari ketinggian 20 m (g = 10 m/s²). Kecepatan saat menyentuh tanah …', ['10 m/s', '14 m/s', '20 m/s', '40 m/s'], 'C', 'v = √(2gh) = √400 = 20 m/s.'],
  ['Kimia', 'SMA', 'mudah', 'Massa molar H₂O (Ar H = 1, O = 16) adalah …', ['16 g/mol', '17 g/mol', '18 g/mol', '20 g/mol'], 'C', '2·1 + 16 = 18 g/mol.'],
  ['Kimia', 'SMA', 'mudah', 'Jumlah mol dalam 44 gram CO₂ (Mr = 44) adalah …', ['0,5 mol', '1 mol', '2 mol', '44 mol'], 'B', 'n = massa/Mr = 44/44 = 1 mol.'],
  ['Kimia', 'UTBK', 'sedang', 'pH larutan HCl 0,01 M adalah …', ['1', '2', '12', '13'], 'B', '[H⁺] = 10⁻² → pH = 2.'],
  ['Kimia', 'UTBK', 'sedang', 'Pada reaksi 2H₂ + O₂ → 2H₂O, untuk 4 mol H₂ dibutuhkan O₂ sebanyak …', ['1 mol', '2 mol', '4 mol', '8 mol'], 'B', 'Perbandingan H₂ : O₂ = 2 : 1 → 4 : 2.'],
  ['Kimia', 'SMA', 'mudah', 'Unsur dengan nomor atom 11 termasuk golongan …', ['IA', 'IIA', 'VIIA', 'VIIIA'], 'A', 'Konfigurasi 2.8.1 → elektron valensi 1 → golongan IA (Na).'],
  ['Bahasa Inggris', 'UMUM', 'mudah', 'She ___ to school every day.', ['go', 'goes', 'going', 'gone'], 'B', 'Simple present, subjek orang ketiga tunggal → goes.'],
  ['Bahasa Inggris', 'UMUM', 'sedang', 'If I ___ rich, I would travel the world.', ['am', 'was', 'were', 'be'], 'C', 'Conditional type 2 memakai "were" untuk semua subjek.'],
  ['Bahasa Inggris', 'UMUM', 'mudah', 'The synonym of "abundant" is …', ['scarce', 'plentiful', 'tiny', 'rare'], 'B', 'Abundant = berlimpah = plentiful.'],
  ['Bahasa Inggris', 'UMUM', 'sedang', 'The report ___ by the committee yesterday.', ['approved', 'was approved', 'has approved', 'is approving'], 'B', 'Kalimat pasif lampau: was + V3.'],
  ['Bahasa Inggris', 'UMUM', 'sulit', 'Choose the grammatically correct sentence.', ['Neither the teacher nor the students was late.', 'Neither the teacher nor the students were late.', 'Neither the teacher or the students were late.', 'Neither of the teacher nor students were late.'], 'B', 'Kata kerja mengikuti subjek terdekat (students → were).'],
  ['Bahasa Inggris', 'UMUM', 'mudah', 'The antonym of "reluctant" is …', ['hesitant', 'unwilling', 'willing', 'doubtful'], 'C', 'Reluctant = enggan; lawannya willing.'],
  ['TPS', 'UTBK', 'mudah', 'Lanjutkan deret: 2, 6, 12, 20, 30, …', ['40', '42', '44', '48'], 'B', 'Selisih 4, 6, 8, 10, 12 → 30 + 12 = 42.'],
  ['TPS', 'UTBK', 'sulit', 'Semua dokter adalah lulusan universitas. Sebagian lulusan universitas adalah atlet. Kesimpulan yang tepat adalah …', ['Semua dokter adalah atlet', 'Sebagian dokter adalah atlet', 'Semua atlet adalah dokter', 'Tidak dapat dipastikan ada dokter yang atlet'], 'D', 'Premis kedua tidak menghubungkan dokter dengan atlet secara pasti.'],
  ['TPS', 'UTBK', 'sedang', 'Harga 3 buku dan 2 pensil Rp21.000, sedangkan 1 buku dan 2 pensil Rp11.000. Harga 1 buku adalah …', ['Rp4.000', 'Rp5.000', 'Rp6.000', 'Rp7.000'], 'B', 'Kurangkan: 2 buku = Rp10.000 → 1 buku = Rp5.000.'],
  ['TPS', 'UTBK', 'mudah', 'DOKTER : PASIEN = GURU : …', ['SEKOLAH', 'MURID', 'BUKU', 'KELAS'], 'B', 'Dokter melayani pasien; guru mengajar murid.'],
  ['TPS', 'UTBK', 'sedang', 'Lanjutkan deret huruf: A, C, F, J, O, …', ['S', 'T', 'U', 'V'], 'C', 'Loncatan +2, +3, +4, +5, +6 → O + 6 = U.'],
  ['TPS', 'UTBK', 'mudah', '15% dari 240 adalah …', ['24', '32', '36', '40'], 'C', '0,15 × 240 = 36.']
];

CC.isiDataContoh = function (sandi, opsi) {
  opsi = opsi || {};
  var db = CC.env.db, now = CC.kini(), hari = 864e5, benih = 20261206;
  var rnd = function () { benih = (benih * 1103515245 + 12345) % 2147483648; return benih / 2147483648; };
  var pilih = function (a) { return a[Math.floor(rnd() * a.length)]; };
  var t = function (offsetHari, jam) { var d = new Date(now + offsetHari * hari); var s = CC.fmt(d, 'tgl'); return s + ' ' + (jam || '09:00'); };
  var admin = { u: { id: 'sistem', n: 'Data Contoh' } };

  /* pengaturan */
  Object.keys(CC.SETELAN_BAWAAN).forEach(function (k) { if (!db.get('Pengaturan', k)) db.insert('Pengaturan', [{ kunci: k, nilai: CC.SETELAN_BAWAAN[k] }]); });
  if (opsi.demo) { CC.aturSetelan('NOTIF_WA_AKTIF', 'on'); CC.aturSetelan('HP_ADMIN', '081200000001'); }

  /* pengguna */
  var akun = function (nama, email, role, hp, tgl) {
    var id = CC.id('USR'); db.insert('Users', [{ id_user: id, nama: nama, email: email, role: role, status: 'aktif', hp: hp || '', dibuat: tgl || t(-120), login_terakhir: '' }]);
    CC.aturSandi(id, sandi); return id;
  };
  if (!CC.cariUserEmail('admin@educlass.id')) akun('Admin EduClass', 'admin@educlass.id', 'admin', '081200000001');
  var tutorDef = [['Kak Dimas Saputra', 'dimas@educlass.id', 'Matematika'], ['Ms. Nadia Putri', 'nadia@educlass.id', 'Bahasa Inggris'], ['Pak Hendra Wijaya', 'hendra@educlass.id', 'TPS & Kedinasan'], ['Kak Rina Lestari', 'rina@educlass.id', 'Fisika & Kimia']];
  var tutor = tutorDef.map(function (x, i) { var uid = akun(x[0], x[1], 'tutor', '08130000000' + i), id = CC.id('TUT'); db.insert('Tutor', [{ id_tutor: id, id_user: uid, nama: x[0], mapel: x[2], status: 'aktif' }]); return id; });
  var ortuNama = ['Bapak Sutrisno', 'Ibu Wulandari', 'Bapak Hartono', 'Ibu Kusuma', 'Bapak Ramlan', 'Ibu Setiawati'];
  var ortu = ortuNama.map(function (n, i) { return akun(n, (i === 0 ? 'ortu' : 'wali' + i) + '@educlass.id', 'ortu', '08150000000' + i); });
  var namaSiswa = ['Raka Pratama', 'Alya Putri', 'Fajar Nugroho', 'Bima Pratama', 'Citra Lestari', 'Dimas Saputra', 'Siti Rahma', 'Aditya Wirawan', 'Nabila Zahra', 'Rizky Ramadhan', 'Putri Ayu', 'Galih Prakoso', 'Intan Permata', 'Yoga Firmansyah', 'Salsabila Nur', 'Arif Hidayat', 'Dewi Anggraini', 'Fikri Maulana', 'Laras Sekar', 'Hanif Akbar', 'Tiara Maharani', 'Bagas Kurniawan', 'Melati Kusuma', 'Reza Pahlevi', 'Anisa Rahmawati', 'Dafa Alfarizi', 'Keisha Amanda', 'Naufal Hakim', 'Zahra Aulia', 'Vino Prasetyo'];
  var sekolah = ['SMAN 1 Sampit', 'SMAN 3 Palangka Raya', 'SMA Katolik Santo Paulus', 'SMAN 2 Sampit', 'MAN 1 Kotim'];
  var siswa = namaSiswa.map(function (n, i) {
    var email = i === 0 ? 'siswa@educlass.id' : n.toLowerCase().replace(/[^a-z]+/g, '.') + '@student.educlass.id';
    var hp = '0857' + (10000000 + i * 137531).toString().slice(0, 8), uid = akun(n, email, 'siswa', hp, t(-100 + i * 3)), id = CC.id('SIS');
    db.insert('Siswa', [{ id_siswa: id, id_user: uid, nama: n, jenjang: 'SMA', sekolah: pilih(sekolah), hp: hp, id_orang_tua: i < 12 ? ortu[i % 6] : '', status: 'aktif', tanggal_daftar: t(-100 + i * 3).slice(0, 10) }]);
    return { id: id, nama: n, bakat: 0.48 + rnd() * 0.42, naik: (rnd() - 0.35) * 0.18 };
  });

  /* program & kelas */
  var prog = [['Intensif UTBK-SNBT Saintek', 'Matematika & Sains', 'SMA', '6 bulan', 750000], ['English TOEFL Mastery', 'Bahasa Inggris', 'SMA', '3 bulan', 600000], ['Kedinasan SKD', 'TPS', 'SMA', '4 bulan', 550000], ['Olimpiade Matematika SMA', 'Matematika', 'SMA', '6 bulan', 800000]]
    .map(function (p) { var id = CC.id('PRG'); db.insert('Program', [{ id_program: id, nama_paket: p[0], mapel: p[1], jenjang: p[2], durasi: p[3], biaya: p[4] }]); return id; });
  var kelasDef = [['Intensif UTBK Saintek A', 0, 0, 'Senin & Rabu, 15.30–17.30', 34, ['Matematika', 'Fisika', 'Kimia']], ['Intensif UTBK Saintek B', 0, 3, 'Selasa & Kamis, 15.30–17.30', 30, ['Fisika', 'Kimia', 'Matematika']], ['English TOEFL Mastery', 1, 1, 'Sabtu, 09.00–11.00', 28, ['Bahasa Inggris']], ['Kedinasan SKD Batch 3', 2, 2, 'Jumat, 16.00–18.00', 41, ['TPS']], ['Olimpiade Matematika SMA', 3, 0, 'Minggu, 13.00–15.00', 19, ['Matematika']]];
  var kelas = kelasDef.map(function (k) { var id = CC.id('KLS'); db.insert('Kelas', [{ id_kelas: id, id_program: prog[k[1]], id_tutor: tutor[k[2]], nama_kelas: k[0], jadwal: k[3], kapasitas: k[4], status: 'aktif' }]); return { id: id, mapel: k[5], anggota: [] }; });
  var daftar = function (s, k) { db.insert('Pendaftaran', [{ id_daftar: CC.id('DFT'), id_siswa: s.id, id_kelas: kelas[k].id, tanggal_mulai: t(-90).slice(0, 10), status: 'aktif' }]); kelas[k].anggota.push(s); };
  siswa.forEach(function (s, i) { daftar(s, i < 12 ? 0 : i < 22 ? 1 : 3); if (i % 3 === 0) daftar(s, 2); if (i % 5 === 0 && i < 22) daftar(s, 4); });

  /* learning center */
  var plDef = [['Limit & Turunan: Kuasai Konsepnya', 'Matematika', [0, 1, 4], ['Konsep limit fungsi', 'Limit tak hingga', 'Turunan dasar', 'Aturan rantai', 'Aplikasi turunan', 'Latihan soal UTBK']],
    ['Mekanika Newton & Gerak', 'Fisika', [0, 1], ['Hukum Newton I–III', 'GLB & GLBB', 'Gerak parabola', 'Gaya gesek', 'Latihan soal']],
    ['Stoikiometri & Ikatan Kimia', 'Kimia', [0, 1], ['Konsep mol', 'Persamaan reaksi', 'Pereaksi pembatas', 'Ikatan ion & kovalen']],
    ['Integral & Luas Daerah', 'Matematika', [], ['Integral tak tentu', 'Integral tentu', 'Luas di bawah kurva', 'Volume benda putar']],
    ['TOEFL Structure & Grammar', 'Bahasa Inggris', [2], ['Subject–verb agreement', 'Conditional sentences', 'Passive voice', 'Reading strategy', 'Simulation test']],
    ['TIU: Penalaran Numerik & Verbal', 'TPS', [3], ['Deret angka & huruf', 'Silogisme', 'Analogi kata', 'Soal cerita', 'Strategi waktu SKD']]];
  var materiSemua = [];
  plDef.forEach(function (p, pi) {
    var id = CC.id('PLY'); db.insert('Playlist', [{ id_playlist: id, judul: p[0], mapel: p[1], jenjang: 'SMA', kelas: p[2].map(function (k) { return kelas[k].id; }).join(','), deskripsi: 'Seri video ' + p[1] + ' bertahap dari konsep dasar sampai latihan soal.', dibuat_oleh: 'sistem', dibuat: t(-80) }]);
    p[3].forEach(function (j, e) { var mid = CC.id('MTR'); db.insert('Materi', [{ id_materi: mid, id_playlist: id, mapel: p[1], jenjang: 'SMA', judul: j, tipe: 'video', link_video: '', id_video: '', episode: e + 1, durasi_menit: 12 + Math.round(rnd() * 25), id_file_drive: '', url_dokumen: '', deskripsi: 'Episode ' + (e + 1) + ' — ganti dengan tautan YouTube unlisted Anda.', dibuat_oleh: 'sistem', dibuat: t(-80 + e) }]); materiSemua.push({ id: mid, pl: pi, kelas: p[2] }); });
    var did = CC.id('MTR'); db.insert('Materi', [{ id_materi: did, id_playlist: id, mapel: p[1], jenjang: 'SMA', judul: 'Rangkuman & latihan (PDF)', tipe: 'dokumen', link_video: '', id_video: '', episode: p[3].length + 1, durasi_menit: 0, id_file_drive: '', url_dokumen: '', deskripsi: 'Dokumen contoh — unggah PDF Anda.', dibuat_oleh: 'sistem', dibuat: t(-70) }]); materiSemua.push({ id: did, pl: pi, kelas: p[2] });
  });
  var progres = [];
  siswa.forEach(function (s) {
    var kk = CC.kelasSiswa(s.id).map(function (id) { for (var i = 0; i < kelas.length; i++) if (kelas[i].id === id) return i; return -1; });
    materiSemua.forEach(function (m, i) { var lihat = !m.kelas.length || m.kelas.some(function (k) { return kk.indexOf(k) >= 0; }); if (lihat && rnd() < s.bakat * 0.95) progres.push({ id_progres: s.id + '_' + m.id, id_siswa: s.id, id_materi: m.id, status: 'selesai', tanggal_selesai: t(-Math.floor(rnd() * 20) - (rnd() < 0.3 ? 0 : 1), '19:' + (10 + i % 40)) }); });
  });
  if (progres.length) db.insert('Progres', progres);

  /* bank soal */
  var soalPer = {};
  CC.BANK_CONTOH.forEach(function (q) { var id = CC.id('SOL'); db.insert('Soal', [{ id_soal: id, mapel: q[0], tingkat: q[1], kesulitan: q[2], tipe: 'PG', pertanyaan: q[3], opsi: JSON.stringify(q[4]), kunci: q[5], pembahasan: q[6], dibuat_oleh: 'sistem', dibuat: t(-90) }]); (soalPer[q[0]] = soalPer[q[0]] || []).push({ id: id, kunci: q[5], n: q[4].length, sulit: q[2] }); });

  /* ujian & hasil */
  var hasil = [], nomor = 0, jadwalUjian = [[-40, 'Tryout #1'], [-26, 'Tryout #2'], [-12, 'Tryout #3'], [-4, 'Kuis Mingguan']];
  kelas.forEach(function (k, ki) {
    var bankK = []; k.mapel.forEach(function (m) { bankK = bankK.concat(soalPer[m] || []); });
    var buat = function (judul, buka, tutup, status) { nomor++; var ids = bankK.slice().sort(function () { return rnd() - 0.5; }).slice(0, Math.min(bankK.length, 10)), id = CC.id('UJN');
      db.insert('Ujian', [{ id_ujian: id, id_kelas: k.id, judul: judul + ': ' + kelasDef[ki][0].replace(/ Batch.*| SMA$/, ''), mapel: k.mapel.join(' & '), durasi: 30 + 15 * (ids.length > 8 ? 2 : 1), waktu_buka: buka, waktu_tutup: tutup, status: status, soal: JSON.stringify(ids.map(function (x) { return x.id; })), acak: 'Y', kkm: 70, dibuat_oleh: 'sistem', dibuat: buka }]);
      return { id: id, soal: ids, buka: buka }; };
    jadwalUjian.forEach(function (j, ji) {
      var u = buat(j[1], t(j[0], '08:00'), t(j[0] + 2, '21:00'), 'terbit');
      k.anggota.forEach(function (s) {
        if (rnd() < 0.08) return; var jw = {}, benar = 0, p = Math.min(0.97, Math.max(0.15, s.bakat + s.naik * ji + (rnd() - 0.5) * 0.18));
        u.soal.forEach(function (q) { var pp = p - (q.sulit === 'sulit' ? 0.2 : q.sulit === 'mudah' ? -0.08 : 0); if (rnd() < pp) { jw[q.id] = q.kunci; benar++; } else { var salah = 'ABCD'.slice(0, q.n).replace(q.kunci, ''); jw[q.id] = pilih(salah.split('')); } });
        var tgl = t(j[0] + Math.floor(rnd() * 2), (10 + Math.floor(rnd() * 9)) + ':' + (10 + Math.floor(rnd() * 49)));
        hasil.push({ id_hasil: CC.idHasil(u.id, s.id), id_siswa: s.id, id_ujian: u.id, skor: CC.bulat(benar / u.soal.length * 100), benar: benar, total: u.soal.length, mulai: tgl, tanggal: tgl, status: 'final', detail_jawaban: JSON.stringify(jw) });
      });
    });
    var buka = buat('Tryout #4', t(-1, '07:00'), t(2, '21:00'), 'terbit');
    k.anggota.forEach(function (s, si) { if (si === 0 && ki === 0) return; if (rnd() < 0.55) { var jw = {}, b = 0; buka.soal.forEach(function (q) { if (rnd() < s.bakat + s.naik * 4) { jw[q.id] = q.kunci; b++; } else jw[q.id] = q.kunci === 'A' ? 'B' : 'A'; }); var tg = t(0, '0' + (7 + Math.floor(rnd() * 2)) + ':' + (10 + si)); hasil.push({ id_hasil: CC.idHasil(buka.id, s.id), id_siswa: s.id, id_ujian: buka.id, skor: CC.bulat(b / buka.soal.length * 100), benar: b, total: buka.soal.length, mulai: tg, tanggal: tg, status: 'final', detail_jawaban: JSON.stringify(jw) }); } });
    buat('Tryout #5', t(6, '08:00'), t(8, '21:00'), 'terbit');
    if (ki === 0) buat('Latihan Bab Integral', t(10, '08:00'), t(12, '21:00'), 'draf');
  });
  if (hasil.length) db.insert('Hasil_Ujian', hasil);
  kelas.forEach(function (k) { var per = {}; hasil.forEach(function (h) { per[CC.periodeDari(h.tanggal)] = 1; }); Object.keys(per).forEach(function (p) { CC.hitungPeringkat(k.id, p); }); });

  /* tagihan & pembayaran */
  var bln = CC.fmt(CC.env.now(), 'bln'), lalu = CC.tambahBulan(bln, -1), tag = [], bayar = [], hariJT = ('0' + (CC.num(CC.setelan('JATUH_TEMPO_HARI')) || 10)).slice(-2);
  db.insert('Potongan', [{ id_potongan: CC.id('POT'), id_siswa: siswa[4].id, tipe: 'Persen', nilai: 50, berlaku: 'Bulanan', mulai: lalu, sampai: CC.tambahBulan(bln, 5), alasan: 'Beasiswa prestasi', aktif: 'Y', dibuat_oleh: 'Admin EduClass', dibuat: t(-35) }]);
  siswa.forEach(function (s, i) {
    var h = CC.hargaBulanan(s.id); if (!h.total) return;
    [lalu, bln].forEach(function (b, bi) {
      var pot = CC.potonganUntuk(s.id, 'Bulanan', b, h.total), nom = h.total - pot.potongan, id = CC.id('TGH'), r = rnd();
      var st = bi === 0 ? (r < 0.9 ? 'Lunas' : 'Belum Bayar') : (r < 0.4 ? 'Lunas' : r < 0.6 ? 'Menunggu Verifikasi' : 'Belum Bayar');
      if (i === 0 && bi === 1) st = 'Belum Bayar';
      tag.push({ id_tagihan: id, id_siswa: s.id, jenis: 'Bulanan', periode: b, kode_tagihan: b, nama_tagihan: 'Biaya Bimbel ' + CC.labelBulan(b), jumlah_asal: h.total, potongan: pot.potongan, nominal: nom, alasan_potongan: pot.alasan, jatuh_tempo: b + '-' + hariJT, status_bayar: st, tanggal_terbit: b + '-01 08:00', tanggal_lunas: st === 'Lunas' ? b + '-0' + (2 + Math.floor(rnd() * 7)) + ' 10:00' : '', diterbitkan_oleh: 'Admin EduClass', keterangan: '' });
      if (st !== 'Belum Bayar') {
        var pid = CC.id('PBY'), ter = st === 'Lunas', y = b.slice(0, 4);
        bayar.push({ id_bayar: pid, id_tagihan: id, id_siswa: s.id, jumlah: nom, metode: pilih(['Transfer BCA', 'Transfer BRI', 'QRIS']), no_referensi: 'TRX' + Math.floor(rnd() * 1e8), id_file_bukti: 'DEMO-' + pid, status: ter ? 'Terverifikasi' : 'Menunggu', tanggal: b + '-0' + (2 + Math.floor(rnd() * 7)), diunggah_oleh: s.nama, diverifikasi_oleh: ter ? 'Admin EduClass' : '', diverifikasi_pada: ter ? b + '-0' + (3 + Math.floor(rnd() * 6)) + ' 10:00' : '', catatan: '', grup_bayar: pid, no_kwitansi: ter ? 'KW-' + y + '-' + ('00000' + CC.seq('KW' + y)).slice(-6) : '' });
      }
    });
  });
  db.insert('Tagihan', tag); if (bayar.length) db.insert('Pembayaran', bayar);

  /* pengumuman & log */
  db.insert('Pengumuman', [
    { id_info: CC.id('INF'), judul: 'Jadwal Tryout #5 UTBK', isi: 'Tryout #5 dibuka minggu depan pukul 08.00 WIB. Pastikan koneksi internet stabil dan baterai HP penuh.', target: 'siswa', tanggal: t(-1, '16:00'), oleh: 'Admin EduClass', oleh_id: 'sistem' },
    { id_info: CC.id('INF'), judul: 'Libur Nasional', isi: 'Bimbel libur pada tanggal merah. Kelas pengganti diumumkan oleh tutor masing-masing.', target: 'semua', tanggal: t(-3, '09:00'), oleh: 'Admin EduClass', oleh_id: 'sistem' },
    { id_info: CC.id('INF'), judul: 'Rapor bulanan siap', isi: 'Rapor perkembangan bulan lalu sudah bisa dilihat di dashboard orang tua.', target: 'ortu', tanggal: t(-6, '10:00'), oleh: 'Admin EduClass', oleh_id: 'sistem' }]);
  var aktiv = [['Alya Putri', 'kirim_ujian', 'Tryout #4'], ['Kak Dimas Saputra', 'buat_materi', 'Aplikasi turunan'], ['Siti Rahma', 'unggah_bukti', 'Biaya Bimbel'], ['Bima Pratama', 'materi_selesai', 'Gerak parabola'], ['Admin EduClass', 'terbit_tagihan', CC.labelBulan(bln)]];
  aktiv.forEach(function (a, i) { db.tambah('Log_Aktivitas', [{ id_log: CC.id('LOG'), waktu: CC.fmt(new Date(now - (aktiv.length - i) * 47 * 60e3)), id_user: 'contoh', nama: a[0], aksi: a[1], entitas: '', detail: a[2] }]); });
  CC.A['crm.sinkron'].fn(admin, {});
  return { pengguna: CC.semua('Users').length, siswa: siswa.length, kelas: kelas.length, soal: CC.BANK_CONTOH.length, hasil: hasil.length, tagihan: tag.length };
};
