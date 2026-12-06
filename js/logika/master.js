/* =====================================================================
 * EduClass — logika/master.js  (= Logika_Master.gs)
 * Manajemen pengguna & peran, siswa, orang tua, tutor, program, kelas,
 * pendaftaran (cek kapasitas). RBAC sesuai PRD §3.2.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {}; CC.def = CC.def || function (n, o) { CC.A[n] = o; }; CC.SEMUA = CC.SEMUA || ['admin', 'tutor', 'siswa', 'ortu']; CC.STAF = CC.STAF || ['admin', 'tutor'];

CC.sinkronNamaProfil = function (idUser, nama, hp) {
  ['Siswa', 'Tutor'].forEach(function (t) {
    var r = CC.cari(t, 'id_user', idUser); if (!r) return; var patch = {};
    if (nama) patch.nama = nama; if (hp !== undefined && t === 'Siswa') patch.hp = hp;
    if (Object.keys(patch).length) CC.env.db.update(t, r[t === 'Siswa' ? 'id_siswa' : 'id_tutor'], patch);
  });
};
CC.rataSiswa = function () {
  var m = {}; CC.semua('Hasil_Ujian').forEach(function (h) { if (h.status !== 'final') return; var x = m[h.id_siswa] = m[h.id_siswa] || { n: 0, s: 0 }; x.n++; x.s += CC.num(h.skor); });
  Object.keys(m).forEach(function (k) { m[k] = CC.bulat(m[k].s / m[k].n); }); return m;
};
CC.progresSiswa = function () {
  var m = {}; CC.semua('Progres').forEach(function (p) { if (p.status === 'selesai') m[p.id_siswa] = (m[p.id_siswa] || 0) + 1; }); return m;
};

/* ---------------- PENGGUNA (admin) ---------------- */
CC.def('user.list', { roles: ['admin'], fn: function () {
  var sis = CC.peta('Siswa', 'id_user'), tut = {}, kr = CC.peta('Kredensial', 'id_user');
  CC.semua('Tutor').forEach(function (t) { tut[t.id_user] = t; });
  var anak = {}; CC.semua('Siswa').forEach(function (s) { if (s.id_orang_tua) (anak[s.id_orang_tua] = anak[s.id_orang_tua] || []).push(s.nama); });
  var rows = CC.semua('Users').map(function (u) {
    var o = { id_user: u.id_user, nama: u.nama, email: u.email, role: u.role, status: u.status, hp: u.hp, login_terakhir: u.login_terakhir, dibuat: u.dibuat, terkunci: kr[u.id_user] && CC.num(kr[u.id_user].kunci_sampai) > CC.kini() };
    var s = sis[u.id_user], t = tut[u.id_user];
    if (s) { o.id_siswa = s.id_siswa; o.jenjang = s.jenjang; o.sekolah = s.sekolah; o.id_orang_tua = s.id_orang_tua; o.info = [s.jenjang, s.sekolah].filter(Boolean).join(' • '); }
    if (t) { o.id_tutor = t.id_tutor; o.mapel = t.mapel; o.info = t.mapel; }
    if (u.role === 'ortu') o.info = 'Wali: ' + (anak[u.id_user] || ['-']).join(', ');
    if (u.role === 'admin') o.info = 'Akses penuh sistem';
    return o;
  });
  var hitung = { semua: rows.length }; CC.SEMUA.forEach(function (r) { hitung[r] = rows.filter(function (x) { return x.role === r; }).length; });
  hitung.aktif = rows.filter(function (x) { return x.status === 'aktif'; }).length;
  return { rows: rows, hitung: hitung, ortu: rows.filter(function (x) { return x.role === 'ortu'; }).map(function (x) { return { id_user: x.id_user, nama: x.nama }; }) };
} });

CC.def('user.simpan', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  CC.wajib(p, ['nama', 'email', 'role']);
  var email = CC.teks(p.email).toLowerCase(), role = p.role, db = CC.env.db, f = {};
  if (CC.SEMUA.indexOf(role) < 0) f.role = 'Peran tidak dikenal';
  if (!CC.emailValid(email)) f.email = 'Format email tidak valid';
  if (p.hp && !CC.hpValid(p.hp)) f.hp = 'Format 08xxxxxxxxxx';
  var ada = CC.cariUserEmail(email); if (ada && ada.id_user !== p.id_user) f.email = 'Email sudah dipakai ' + ada.nama;
  if (p.sandi && !CC.sandiKuat(p.sandi)) f.sandi = 'Minimal 8 karakter, huruf + angka';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian.', f);
  var nama = CC.teks(p.nama, 80), hp = p.hp ? CC.hp08(p.hp) : '', baru = !p.id_user, id = p.id_user || CC.id('USR'), sandiAwal = '';
  if (baru) {
    db.insert('Users', [{ id_user: id, nama: nama, email: email, role: role, status: 'aktif', hp: hp, dibuat: CC.sekarang(), login_terakhir: '' }]);
    sandiAwal = p.sandi || CC.sandiAcak(); CC.aturSandi(id, sandiAwal);
  } else {
    var lama = db.get('Users', id); if (!lama) throw CC.galat('NOT_FOUND', 'Pengguna tidak ditemukan.');
    if (lama.role !== role && (CC.cari('Siswa', 'id_user', id) || CC.cari('Tutor', 'id_user', id))) throw CC.galat('VALIDATION', 'Peran siswa/tutor yang sudah punya data tidak bisa diubah. Nonaktifkan lalu buat akun baru.', { role: 'Tidak bisa diubah' });
    db.update('Users', id, { nama: nama, email: email, role: role, hp: hp, status: p.status || lama.status });
    if (p.status === 'nonaktif' && lama.status !== 'nonaktif') CC.cabutSesi(id);
    if (p.sandi) { CC.aturSandi(id, p.sandi); CC.cabutSesi(id); }
  }
  if (role === 'siswa') {
    var s = CC.cari('Siswa', 'id_user', id), ps = { nama: nama, jenjang: CC.teks(p.jenjang, 30), sekolah: CC.teks(p.sekolah, 80), hp: hp, id_orang_tua: p.id_orang_tua || '' };
    if (s) db.update('Siswa', s.id_siswa, ps);
    else db.insert('Siswa', [Object.assign({ id_siswa: CC.id('SIS'), id_user: id, status: 'aktif', tanggal_daftar: CC.hariIni() }, ps)]);
  }
  if (role === 'tutor') {
    var t = CC.cari('Tutor', 'id_user', id), pt = { nama: nama, mapel: CC.teks(p.mapel, 80) };
    if (t) db.update('Tutor', t.id_tutor, pt); else db.insert('Tutor', [Object.assign({ id_tutor: CC.id('TUT'), id_user: id, status: 'aktif' }, pt)]);
  }
  if (baru) CC.antreNotif('AKUN_DIBUAT', [{ nama: nama, hp: hp, email: email, vars: { email: email } }]);
  CC.log(ctx, baru ? 'buat_pengguna' : 'ubah_pengguna', 'Users', { id: id, role: role, email: email });
  return { id_user: id, sandiAwal: sandiAwal, pesan: baru ? 'Pengguna dibuat.' : 'Pengguna diperbarui.' };
} });

CC.def('user.status', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var u = CC.env.db.get('Users', p.id_user); if (!u) throw CC.galat('NOT_FOUND', 'Pengguna tidak ditemukan.');
  if (u.id_user === ctx.u.id) throw CC.galat('VALIDATION', 'Anda tidak bisa menonaktifkan akun sendiri.');
  var st = p.status === 'aktif' ? 'aktif' : 'nonaktif';
  CC.env.db.update('Users', u.id_user, { status: st }); if (st === 'nonaktif') CC.cabutSesi(u.id_user);
  ['Siswa', 'Tutor'].forEach(function (t) { var r = CC.cari(t, 'id_user', u.id_user); if (r) CC.env.db.update(t, r[t === 'Siswa' ? 'id_siswa' : 'id_tutor'], { status: st }); });
  CC.log(ctx, st === 'aktif' ? 'aktifkan_pengguna' : 'nonaktifkan_pengguna', 'Users', u.email);
  return { pesan: 'Status ' + u.nama + ' menjadi ' + st + '.' };
} });

CC.def('user.resetSandi', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var u = CC.env.db.get('Users', p.id_user); if (!u) throw CC.galat('NOT_FOUND', 'Pengguna tidak ditemukan.');
  var s = CC.sandiAcak(); CC.aturSandi(u.id_user, s); CC.cabutSesi(u.id_user);
  CC.log(ctx, 'reset_sandi', 'Users', u.email);
  return { sandiAwal: s, pesan: 'Sandi baru untuk ' + u.nama + ' dibuat. Berikan secara pribadi.' };
} });

/* ---------------- SISWA ---------------- */
CC.def('siswa.list', { roles: ['admin', 'tutor', 'ortu'], fn: function (ctx) {
  var pr = CC.profil(ctx), r = ctx.u.r, km = CC.peta('Kelas', 'id_kelas'), us = CC.peta('Users', 'id_user'), rata = CC.rataSiswa(), prog = CC.progresSiswa();
  var kelasDari = {}; CC.semua('Pendaftaran').forEach(function (d) { if (d.status === 'aktif') (kelasDari[d.id_siswa] = kelasDari[d.id_siswa] || []).push(d.id_kelas); });
  var totMateri = CC.semua('Materi').length || 1;
  var rows = CC.semua('Siswa').filter(function (s) {
    if (r === 'admin') return true; if (r === 'ortu') return pr.anak.indexOf(s.id_siswa) >= 0;
    return (kelasDari[s.id_siswa] || []).some(function (k) { return pr.kelas.indexOf(k) >= 0; });
  }).map(function (s) {
    var o = { id_siswa: s.id_siswa, nama: s.nama, jenjang: s.jenjang, sekolah: s.sekolah, status: s.status, tanggal_daftar: s.tanggal_daftar,
      kelas: (kelasDari[s.id_siswa] || []).map(function (k) { return km[k] ? km[k].nama_kelas : k; }), id_kelas: kelasDari[s.id_siswa] || [],
      rata: rata[s.id_siswa] == null ? null : rata[s.id_siswa], progres: Math.min(100, Math.round((prog[s.id_siswa] || 0) / totMateri * 100)) };
    if (r === 'admin') { var u = us[s.id_user] || {}; o.email = u.email; o.hp = s.hp || u.hp; o.ortu = s.id_orang_tua && us[s.id_orang_tua] ? us[s.id_orang_tua].nama : ''; o.id_orang_tua = s.id_orang_tua; }
    return o;
  });
  return { rows: rows };
} });

CC.def('siswa.detail', { roles: CC.SEMUA, fn: function (ctx, p) {
  CC.cekSiswa(ctx, p.id_siswa);
  var s = CC.env.db.get('Siswa', p.id_siswa); if (!s) throw CC.galat('NOT_FOUND', 'Siswa tidak ditemukan.');
  var km = CC.peta('Kelas', 'id_kelas'), uj = CC.peta('Ujian', 'id_ujian'), r = ctx.u.r;
  var kelas = CC.kelasSiswa(s.id_siswa).map(function (k) { return { id_kelas: k, nama_kelas: km[k] ? km[k].nama_kelas : k, jadwal: km[k] ? km[k].jadwal : '' }; });
  var nilai = CC.semua('Hasil_Ujian').filter(function (h) { return h.id_siswa === s.id_siswa && h.status === 'final'; })
    .map(function (h) { var u = uj[h.id_ujian] || {}; return { id_hasil: h.id_hasil, id_ujian: h.id_ujian, judul: u.judul || '-', mapel: u.mapel || '', skor: CC.num(h.skor), tanggal: h.tanggal }; })
    .sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
  var vis = CC.materiTerlihat({ u: ctx.u, _prof: null }, s.id_siswa), selesai = CC.semua('Progres').filter(function (x) { return x.id_siswa === s.id_siswa && x.status === 'selesai'; }).length;
  var out = { siswa: { id_siswa: s.id_siswa, nama: s.nama, jenjang: s.jenjang, sekolah: s.sekolah, status: s.status, tanggal_daftar: s.tanggal_daftar }, kelas: kelas, nilai: nilai,
    progres: { selesai: selesai, total: vis.length, persen: vis.length ? Math.round(selesai / vis.length * 100) : 0 },
    peringkat: CC.semua('Peringkat').filter(function (x) { return x.id_siswa === s.id_siswa; }).map(function (x) { return { id_kelas: x.id_kelas, nama_kelas: km[x.id_kelas] ? km[x.id_kelas].nama_kelas : x.id_kelas, periode: x.periode, peringkat: CC.num(x.peringkat), dari: CC.num(x.dari), skor_rata: CC.num(x.skor_rata), selisih: x.selisih_improvement === '' ? null : CC.num(x.selisih_improvement) }; }) };
  if (r !== 'tutor') out.tagihan = CC.semua('Tagihan').filter(function (t) { return t.id_siswa === s.id_siswa; }).map(CC.tampilTagihan);
  if (r === 'admin') { var us = CC.env.db.get('Users', s.id_user) || {}, o = s.id_orang_tua ? CC.env.db.get('Users', s.id_orang_tua) : null; out.siswa.email = us.email; out.siswa.hp = s.hp; out.siswa.ortu = o ? o.nama + ' (' + (o.hp || o.email) + ')' : '-'; }
  return out;
} });

/* ---------------- TUTOR & PROGRAM ---------------- */
CC.def('tutor.list', { roles: ['admin', 'tutor'], fn: function (ctx) {
  var us = CC.peta('Users', 'id_user'), kel = {}; CC.semua('Kelas').forEach(function (k) { kel[k.id_tutor] = (kel[k.id_tutor] || 0) + 1; });
  return { rows: CC.semua('Tutor').filter(function (t) { return ctx.u.r === 'admin' || t.id_user === ctx.u.id; }).map(function (t) { return { id_tutor: t.id_tutor, nama: t.nama, mapel: t.mapel, status: t.status, email: (us[t.id_user] || {}).email, hp: (us[t.id_user] || {}).hp, jumlah_kelas: kel[t.id_tutor] || 0 }; }) };
} });

CC.def('program.list', { roles: ['admin', 'tutor'], fn: function () {
  var n = {}; CC.semua('Kelas').forEach(function (k) { n[k.id_program] = (n[k.id_program] || 0) + 1; });
  return { rows: CC.semua('Program').map(function (p) { return { id_program: p.id_program, nama_paket: p.nama_paket, mapel: p.mapel, jenjang: p.jenjang, durasi: p.durasi, biaya: CC.num(p.biaya), jumlah_kelas: n[p.id_program] || 0 }; }) };
} });

CC.def('program.simpan', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  CC.wajib(p, ['nama_paket', 'mapel', 'jenjang', 'biaya']);
  if (CC.num(p.biaya) < 0) throw CC.galat('VALIDATION', 'Biaya tidak boleh negatif.', { biaya: 'Tidak boleh negatif' });
  var baris = { nama_paket: CC.teks(p.nama_paket, 80), mapel: CC.teks(p.mapel, 60), jenjang: CC.teks(p.jenjang, 30), durasi: CC.teks(p.durasi, 30), biaya: CC.num(p.biaya) };
  var id = p.id_program || CC.id('PRG');
  if (p.id_program) CC.env.db.update('Program', id, baris); else CC.env.db.insert('Program', [Object.assign({ id_program: id }, baris)]);
  CC.log(ctx, p.id_program ? 'ubah_program' : 'buat_program', 'Program', baris.nama_paket);
  return { id_program: id, pesan: 'Program disimpan.' };
} });

CC.def('program.hapus', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  if (CC.semua('Kelas').some(function (k) { return k.id_program === p.id_program; })) throw CC.galat('VALIDATION', 'Program masih dipakai kelas. Pindahkan/hapus kelasnya dulu.');
  var pr = CC.env.db.get('Program', p.id_program); if (!pr) throw CC.galat('NOT_FOUND', 'Program tidak ditemukan.');
  CC.env.db.hapus('Program', p.id_program); CC.log(ctx, 'hapus_program', 'Program', pr.nama_paket);
  return { pesan: 'Program dihapus.' };
} });

/* ---------------- KELAS & PENDAFTARAN ---------------- */
CC.def('kelas.list', { roles: CC.SEMUA, fn: function (ctx) {
  var pr = CC.profil(ctx), pg = CC.peta('Program', 'id_program'), tt = CC.peta('Tutor', 'id_tutor'), isi = {}, rataK = {};
  CC.semua('Pendaftaran').forEach(function (d) { if (d.status === 'aktif') isi[d.id_kelas] = (isi[d.id_kelas] || 0) + 1; });
  var uk = CC.peta('Ujian', 'id_ujian'); CC.semua('Hasil_Ujian').forEach(function (h) { if (h.status !== 'final' || !uk[h.id_ujian]) return; var k = uk[h.id_ujian].id_kelas, x = rataK[k] = rataK[k] || { n: 0, s: 0 }; x.n++; x.s += CC.num(h.skor); });
  return { rows: CC.semua('Kelas').filter(function (k) { return ctx.u.r === 'admin' || pr.kelas.indexOf(k.id_kelas) >= 0; }).map(function (k) {
    var p = pg[k.id_program] || {}, t = tt[k.id_tutor] || {};
    return { id_kelas: k.id_kelas, nama_kelas: k.nama_kelas, id_program: k.id_program, program: p.nama_paket || '-', mapel: p.mapel || '', jenjang: p.jenjang || '', biaya: CC.num(p.biaya), id_tutor: k.id_tutor, tutor: t.nama || '-', jadwal: k.jadwal, kapasitas: CC.num(k.kapasitas), terisi: isi[k.id_kelas] || 0, status: k.status || 'aktif', rata: rataK[k.id_kelas] ? CC.bulat(rataK[k.id_kelas].s / rataK[k.id_kelas].n) : null };
  }) };
} });

CC.def('kelas.detail', { roles: ['admin', 'tutor'], fn: function (ctx, p) {
  CC.cekKelas(ctx, p.id_kelas);
  var k = CC.env.db.get('Kelas', p.id_kelas); if (!k) throw CC.galat('NOT_FOUND', 'Kelas tidak ditemukan.');
  var sm = CC.peta('Siswa', 'id_siswa'), rata = CC.rataSiswa();
  var anggota = CC.semua('Pendaftaran').filter(function (d) { return d.id_kelas === k.id_kelas; }).map(function (d) { var s = sm[d.id_siswa] || {}; return { id_daftar: d.id_daftar, id_siswa: d.id_siswa, nama: s.nama || '-', jenjang: s.jenjang, sekolah: s.sekolah, tanggal_mulai: d.tanggal_mulai, status: d.status, rata: rata[d.id_siswa] == null ? null : rata[d.id_siswa] }; });
  var ujian = CC.semua('Ujian').filter(function (u) { return u.id_kelas === k.id_kelas; }).map(function (u) { return { id_ujian: u.id_ujian, judul: u.judul, waktu_buka: u.waktu_buka, waktu_tutup: u.waktu_tutup, status: u.status }; });
  return { kelas: k, anggota: anggota, ujian: ujian };
} });

CC.def('kelas.simpan', { roles: ['admin', 'tutor'], tulis: true, fn: function (ctx, p) {
  var db = CC.env.db;
  if (ctx.u.r === 'tutor') {
    if (!p.id_kelas) throw CC.galat('FORBIDDEN', 'Tutor hanya dapat mengubah jadwal kelas sendiri.');
    CC.cekKelas(ctx, p.id_kelas); db.update('Kelas', p.id_kelas, { jadwal: CC.teks(p.jadwal, 120) });
    CC.log(ctx, 'ubah_jadwal', 'Kelas', p.id_kelas); return { id_kelas: p.id_kelas, pesan: 'Jadwal diperbarui.' };
  }
  CC.wajib(p, ['nama_kelas', 'id_program', 'id_tutor', 'kapasitas']);
  if (!db.get('Program', p.id_program)) throw CC.galat('VALIDATION', 'Program tidak ditemukan.', { id_program: 'Pilih program' });
  if (!db.get('Tutor', p.id_tutor)) throw CC.galat('VALIDATION', 'Tutor tidak ditemukan.', { id_tutor: 'Pilih tutor' });
  var kap = Math.round(CC.num(p.kapasitas)); if (kap < 1) throw CC.galat('VALIDATION', 'Kapasitas minimal 1.', { kapasitas: 'Minimal 1' });
  if (p.id_kelas && CC.siswaKelas(p.id_kelas).length > kap) throw CC.galat('VALIDATION', 'Kapasitas lebih kecil dari jumlah siswa aktif.', { kapasitas: 'Kurang dari jumlah siswa' });
  var baris = { nama_kelas: CC.teks(p.nama_kelas, 80), id_program: p.id_program, id_tutor: p.id_tutor, jadwal: CC.teks(p.jadwal, 120), kapasitas: kap, status: p.status || 'aktif' };
  var id = p.id_kelas || CC.id('KLS');
  if (p.id_kelas) db.update('Kelas', id, baris); else db.insert('Kelas', [Object.assign({ id_kelas: id }, baris)]);
  CC.log(ctx, p.id_kelas ? 'ubah_kelas' : 'buat_kelas', 'Kelas', baris.nama_kelas);
  return { id_kelas: id, pesan: 'Kelas disimpan.' };
} });

CC.def('daftar.simpan', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  CC.wajib(p, ['id_siswa', 'id_kelas']);
  var db = CC.env.db, k = db.get('Kelas', p.id_kelas), s = db.get('Siswa', p.id_siswa);
  if (!k || !s) throw CC.galat('NOT_FOUND', 'Siswa atau kelas tidak ditemukan.');
  if (CC.semua('Pendaftaran').some(function (d) { return d.id_siswa === s.id_siswa && d.id_kelas === k.id_kelas && d.status === 'aktif'; })) throw CC.galat('VALIDATION', s.nama + ' sudah terdaftar di kelas ini.');
  var isi = CC.siswaKelas(k.id_kelas).length; if (isi >= CC.num(k.kapasitas)) throw CC.galat('KAPASITAS', 'Kelas ' + k.nama_kelas + ' sudah penuh (' + isi + '/' + k.kapasitas + ').');
  var id = CC.id('DFT');
  db.insert('Pendaftaran', [{ id_daftar: id, id_siswa: s.id_siswa, id_kelas: k.id_kelas, tanggal_mulai: p.tanggal_mulai || CC.hariIni(), status: 'aktif' }]);
  CC.log(ctx, 'daftar_kelas', 'Pendaftaran', s.nama + ' → ' + k.nama_kelas);
  return { id_daftar: id, pesan: s.nama + ' didaftarkan ke ' + k.nama_kelas + '.' };
} });

CC.def('daftar.ubah', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var d = CC.env.db.get('Pendaftaran', p.id_daftar); if (!d) throw CC.galat('NOT_FOUND', 'Pendaftaran tidak ditemukan.');
  if (['aktif', 'selesai', 'keluar'].indexOf(p.status) < 0) throw CC.galat('VALIDATION', 'Status tidak dikenal.');
  if (p.status === 'aktif' && d.status !== 'aktif') { var k = CC.env.db.get('Kelas', d.id_kelas); if (CC.siswaKelas(d.id_kelas).length >= CC.num(k.kapasitas)) throw CC.galat('KAPASITAS', 'Kelas sudah penuh.'); }
  CC.env.db.update('Pendaftaran', d.id_daftar, { status: p.status });
  CC.log(ctx, 'ubah_pendaftaran', 'Pendaftaran', d.id_daftar + ' → ' + p.status);
  return { pesan: 'Status pendaftaran: ' + p.status + '.' };
} });
