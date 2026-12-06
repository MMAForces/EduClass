/* =====================================================================
 * EduClass — logika/auth.js  (= Logika_Auth.gs)
 * Login email+sandi, Login Google (ID token diverifikasi di server),
 * akses darurat (hash di Script Properties), boot 1 panggilan, ganti sandi.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {}; CC.def = CC.def || function (n, o) { CC.A[n] = o; }; CC.SEMUA = CC.SEMUA || ['admin', 'tutor', 'siswa', 'ortu']; CC.STAF = CC.STAF || ['admin', 'tutor'];

CC.cariUserEmail = function (email) { email = String(email || '').trim().toLowerCase(); var r = CC.semua('Users'); for (var i = 0; i < r.length; i++) if (String(r[i].email).toLowerCase() === email) return r[i]; return null; };
CC.sandiKuat = function (s) { s = String(s || ''); return s.length >= 8 && /[A-Za-z]/.test(s) && /\d/.test(s); };
CC.aturSandi = function (idUser, sandi) {
  var salt = CC.env.uuid(), baris = { id_user: idUser, pass_hash: CC.env.hashSandi(sandi, salt), pass_salt: salt, gagal: 0, kunci_sampai: '' };
  CC.upsert('Kredensial', idUser, baris);
};
CC.sandiAcak = function () { var s = CC.env.acak(10); return /\d/.test(s) && /[A-Za-z]/.test(s) ? s : CC.sandiAcak(); };
CC.berhasilMasuk = function (ctx, u, ingat, cara) {
  if (u.status !== 'aktif') throw CC.galat('AUTH_FAILED', 'Akun Anda nonaktif. Hubungi admin bimbel.');
  CC.env.db.update('Users', u.id_user, { login_terakhir: CC.sekarang() });
  if (CC.env.db.get('Kredensial', u.id_user)) CC.env.db.update('Kredensial', u.id_user, { gagal: 0, kunci_sampai: '' });
  CC.log({ u: { id: u.id_user, n: u.nama } }, 'login', 'Users', cara);
  return { token: CC.terbitToken(u, ingat), me: { id: u.id_user, nama: u.nama, email: u.email, role: u.role } };
};

CC.def('auth.config', { publik: true, fn: function () {
  return { nama: CC.setelan('NAMA_BIMBEL'), tagline: CC.setelan('TAGLINE'), kontak: CC.setelan('HP_ADMIN'), googleClientId: CC.env.prop('GOOGLE_CLIENT_ID', ''), versi: CC.VERSI, mode: CC.env.mode };
} });

CC.def('auth.login', { publik: true, tulis: true, fn: function (ctx, p) {
  var email = CC.teks(p.email).toLowerCase(), sandi = String(p.sandi || ''), now = CC.kini(), e;
  if (!email || !sandi) throw CC.galat('VALIDATION', 'Email dan kata sandi wajib diisi.', { email: !email ? 'Wajib diisi' : null, sandi: !sandi ? 'Wajib diisi' : null });
  if (email === CC.env.prop('EMERGENCY_USER', 'darurat')) return CC.masukDarurat(ctx, sandi, p.ingat);
  var u = CC.cariUserEmail(email), kr = u ? CC.env.db.get('Kredensial', u.id_user) : null;
  if (kr && CC.num(kr.kunci_sampai) > now) throw CC.galat('LOCKED', 'Terlalu banyak percobaan gagal. Coba lagi dalam ' + Math.ceil((CC.num(kr.kunci_sampai) - now) / 60000) + ' menit.');
  if (!u || !kr || !CC.samaAman(CC.env.hashSandi(sandi, kr.pass_salt), kr.pass_hash)) {
    if (kr) { var g = CC.num(kr.gagal) + 1; CC.env.db.update('Kredensial', u.id_user, { gagal: g >= 5 ? 0 : g, kunci_sampai: g >= 5 ? now + 15 * 60e3 : '' }); }
    e = CC.galat('AUTH_FAILED', 'Email atau kata sandi salah.'); e.simpan = true; throw e;
  }
  return CC.berhasilMasuk(ctx, u, p.ingat, 'sandi');
} });

CC.masukDarurat = function (ctx, sandi, ingat) {
  var now = CC.kini(), kunci = CC.num(CC.env.prop('DARURAT_KUNCI_SAMPAI', '0')), e;
  if (kunci > now) throw CC.galat('LOCKED', 'Akses darurat terkunci 15 menit karena terlalu banyak percobaan.');
  var hash = CC.env.prop('EMERGENCY_PASS_HASH', ''), salt = CC.env.prop('EMERGENCY_SALT', '');
  if (!hash || !CC.samaAman(CC.env.hashSandi(sandi, salt), hash)) {
    var g = CC.num(CC.env.prop('DARURAT_GAGAL', '0')) + 1;
    CC.env.setProp('DARURAT_GAGAL', String(g >= 5 ? 0 : g)); if (g >= 5) CC.env.setProp('DARURAT_KUNCI_SAMPAI', String(now + 15 * 60e3));
    e = CC.galat('AUTH_FAILED', 'Email atau kata sandi salah.'); e.simpan = true; throw e;
  }
  CC.env.setProp('DARURAT_GAGAL', '0');
  CC.log({ u: { id: 'darurat', n: 'Akses Darurat' } }, 'login', 'Darurat', 'akses darurat dipakai');
  return { token: CC.terbitToken({ id_user: 'darurat', role: 'admin', nama: 'Akses Darurat' }, false), me: { id: 'darurat', nama: 'Akses Darurat', email: 'darurat', role: 'admin', darurat: true } };
};

CC.def('auth.google', { publik: true, tulis: true, fn: function (ctx, p) {
  var cid = CC.env.prop('GOOGLE_CLIENT_ID', '');
  if (!cid) throw CC.galat('VALIDATION', 'Login Google belum diaktifkan admin.');
  var info = CC.env.googleVerify(String(p.credential || ''));
  if (!info || info.aud !== cid || String(info.email_verified) !== 'true') throw CC.galat('AUTH_FAILED', 'Token Google tidak valid.');
  var u = CC.cariUserEmail(info.email);
  if (!u) throw CC.galat('AUTH_FAILED', 'Email Google ' + info.email + ' belum terdaftar di EduClass. Hubungi admin.');
  return CC.berhasilMasuk(ctx, u, true, 'google');
} });

CC.def('auth.boot', { roles: CC.SEMUA, fn: function (ctx) {
  var u = ctx.u, row = u.id === 'darurat' ? { id_user: 'darurat', nama: 'Akses Darurat', email: 'darurat', role: 'admin', hp: '' } : CC.env.db.get('Users', u.id);
  if (!row || (u.id !== 'darurat' && row.status !== 'aktif')) throw CC.galat('AUTH_REQUIRED', 'Akun tidak aktif. Silakan masuk lagi.');
  var pr = CC.profil(ctx), km = CC.peta('Kelas', 'id_kelas'), nk = function (k) { return { id_kelas: k, nama_kelas: km[k] ? km[k].nama_kelas : k }; };
  var profil = { kelas: pr.kelas.map(nk) }, badge = {}, now = CC.kini();
  if (u.r === 'siswa' && pr.siswa) profil.siswa = { id_siswa: pr.idSiswa, nama: pr.siswa.nama, jenjang: pr.siswa.jenjang, sekolah: pr.siswa.sekolah };
  if (u.r === 'tutor' && pr.tutor) profil.tutor = { id_tutor: pr.idTutor, mapel: pr.tutor.mapel };
  if (u.r === 'ortu') profil.anak = pr.anak.map(function (id) { var s = CC.env.db.get('Siswa', id); return { id_siswa: id, nama: s.nama, jenjang: s.jenjang, kelas: CC.kelasSiswa(id).map(nk) }; });
  if (u.r === 'admin') { var g = {}; CC.semua('Pembayaran').forEach(function (b) { if (b.status === 'Menunggu') g[b.grup_bayar] = 1; }); badge.keuangan = Object.keys(g).length; }
  if (u.r === 'siswa' || u.r === 'ortu') {
    var mil = u.r === 'siswa' ? [pr.idSiswa] : pr.anak;
    badge.keuangan = CC.semua('Tagihan').filter(function (t) { return mil.indexOf(t.id_siswa) >= 0 && (t.status_bayar === 'Belum Bayar' || t.status_bayar === 'Terlambat'); }).length;
  }
  if (u.r === 'siswa') {
    var sudah = {}; CC.semua('Hasil_Ujian').forEach(function (h) { if (h.id_siswa === pr.idSiswa && h.status === 'final') sudah[h.id_ujian] = 1; });
    badge.asesmen = CC.semua('Ujian').filter(function (x) { return x.status === 'terbit' && pr.kelas.indexOf(x.id_kelas) >= 0 && CC.ms(x.waktu_buka) <= now && CC.ms(x.waktu_tutup) >= now && !sudah[x.id_ujian]; }).length;
  }
  badge.komunikasi = CC.infoTerlihat(ctx).filter(function (i) { return now - CC.ms(i.tanggal) < 3 * 864e5; }).length;
  return { me: { id: u.id, nama: row.nama, email: row.email, role: u.r, hp: row.hp || '', darurat: u.id === 'darurat' }, menu: CC.menuPeran(u.r), setelan: CC.setelanPublik(), profil: profil, badge: badge, versi: CC.VERSI, mode: CC.env.mode };
} });

CC.def('auth.gantiSandi', { roles: CC.SEMUA, tulis: true, fn: function (ctx, p) {
  if (ctx.u.id === 'darurat') throw CC.galat('VALIDATION', 'Sandi akses darurat diganti lewat fungsi resetAksesDarurat di Apps Script.');
  var kr = CC.env.db.get('Kredensial', ctx.u.id);
  if (kr && !CC.samaAman(CC.env.hashSandi(String(p.lama || ''), kr.pass_salt), kr.pass_hash)) throw CC.galat('VALIDATION', 'Kata sandi lama salah.', { lama: 'Sandi lama salah' });
  if (!CC.sandiKuat(p.baru)) throw CC.galat('VALIDATION', 'Sandi baru minimal 8 karakter berisi huruf dan angka.', { baru: 'Minimal 8 karakter, huruf + angka' });
  CC.aturSandi(ctx.u.id, String(p.baru)); CC.cabutSesi(ctx.u.id);
  CC.log(ctx, 'ganti_sandi', 'Users', ctx.u.id);
  var u = CC.env.db.get('Users', ctx.u.id);
  return { token: CC.terbitToken(u, false), pesan: 'Kata sandi diganti. Sesi di perangkat lain otomatis keluar.' };
} });

CC.def('auth.profil', { roles: CC.SEMUA, tulis: true, fn: function (ctx, p) {
  if (ctx.u.id === 'darurat') throw CC.galat('VALIDATION', 'Akun darurat tidak punya profil.');
  var hp = CC.teks(p.hp); if (hp && !CC.hpValid(hp)) throw CC.galat('VALIDATION', 'Nomor HP tidak valid (contoh 081234567890).', { hp: 'Format 08xxxxxxxxxx' });
  var patch = { hp: hp ? CC.hp08(hp) : '' }; if (CC.teks(p.nama)) patch.nama = CC.teks(p.nama, 80);
  CC.env.db.update('Users', ctx.u.id, patch); CC.sinkronNamaProfil(ctx.u.id, patch.nama, patch.hp);
  CC.log(ctx, 'ubah_profil', 'Users', ctx.u.id);
  return { pesan: 'Profil disimpan.' };
} });
