/* =====================================================================
 * EduClass — logika/inti.js  (= backend Logika_Inti.gs)
 * Registry aksi, RBAC, sesi HMAC, util tanggal & validasi.
 * Logika MURNI: hanya memakai CC.env (adaptor server GAS / mode demo).
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};
CC.VERSI = '1.0.0';
CC.SEMUA = ['admin', 'tutor', 'siswa', 'ortu'];
CC.STAF = ['admin', 'tutor'];
CC.def = function (nama, o) { CC.A[nama] = o; };

/* ---------- galat & angka ---------- */
CC.galat = function (code, message, fields) { var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e; };
CC.num = function (v) { if (typeof v === 'number') return isFinite(v) ? v : 0; var n = Number(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : 0; };
CC.bulat = function (n, d) { var f = Math.pow(10, d == null ? 1 : d); return Math.round(CC.num(n) * f) / f; };
CC.json = function (s, def) { if (s && typeof s === 'object') return s; try { return s ? JSON.parse(s) : def; } catch (e) { return def; } };
CC.rp = function (n) { return 'Rp ' + Math.round(CC.num(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
CC.teks = function (v, maks) { v = v == null ? '' : String(v).trim(); return maks ? v.slice(0, maks) : v; };

/* ---------- waktu (zona tetap WIB, tidak bergantung zona perangkat) ---------- */
CC.OFFSET = 7 * 3600e3;
CC.fmt = function (d, pola) {
  d = d instanceof Date ? d : CC.tgl(d); if (!d || isNaN(d)) return '';
  var z = new Date(d.getTime() + CC.OFFSET), p = function (n) { return (n < 10 ? '0' : '') + n; };
  var s = z.getUTCFullYear() + '-' + p(z.getUTCMonth() + 1) + '-' + p(z.getUTCDate());
  if (pola === 'tgl') return s; if (pola === 'bln') return s.slice(0, 7);
  return s + ' ' + p(z.getUTCHours()) + ':' + p(z.getUTCMinutes());
};
CC.tgl = function (s) {
  if (!s) return null; if (s instanceof Date) return s;
  s = String(s).trim(); var m = s.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?(?:[ T](\d{2}):(\d{2}))?/);
  if (!m) { var d = new Date(s); return isNaN(d) ? null : d; }
  return new Date(Date.UTC(+m[1], +m[2] - 1, +(m[3] || 1), +(m[4] || 0), +(m[5] || 0)) - CC.OFFSET);
};
CC.ms = function (s) { var d = CC.tgl(s); return d ? d.getTime() : 0; };
CC.kini = function () { return CC.env.now().getTime(); };
CC.sekarang = function () { return CC.fmt(CC.env.now()); };
CC.hariIni = function () { return CC.fmt(CC.env.now(), 'tgl'); };
CC.tambahHari = function (tgl, n) { return CC.fmt(new Date(CC.ms(tgl) + n * 864e5), 'tgl'); };
CC.tambahBulan = function (bln, n) { var a = String(bln).split('-'), y = +a[0], m = +a[1] - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + (m < 9 ? '0' : '') + (m + 1); };
CC.BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
CC.labelBulan = function (bln) { var a = String(bln).split('-'); return a.length < 2 ? bln : CC.BULAN[+a[1] - 1] + ' ' + a[0]; };

/* ---------- ID ---------- */
CC._n = 0;
CC.id = function (pfx) { CC._n = (CC._n + 1) % 1296; return pfx + '-' + CC.kini().toString(36).toUpperCase().slice(-6) + ('0' + CC._n.toString(36)).slice(-2).toUpperCase() + CC.env.acak(2).toUpperCase(); };
CC.seq = function (nama) { var k = 'SEQ_' + nama, n = CC.num(CC.env.prop(k, '0')) + 1; CC.env.setProp(k, String(n)); return n; };

/* ---------- validasi ---------- */
CC.emailValid = function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim()); };
CC.hp08 = function (h) { h = String(h || '').replace(/[^\d+]/g, ''); if (h.indexOf('+62') === 0) h = '0' + h.slice(3); else if (h.indexOf('62') === 0) h = '0' + h.slice(2); else if (h.charAt(0) === '8') h = '0' + h; return h; };
CC.hp62 = function (h) { h = CC.hp08(h); return h ? '62' + h.slice(1) : ''; };
CC.hpValid = function (h) { return /^08\d{7,12}$/.test(CC.hp08(h)); };
CC.wajib = function (p, daftar) {
  var f = {}; daftar.forEach(function (k) { if (p[k] === undefined || p[k] === null || String(p[k]).trim() === '') f[k] = 'Wajib diisi'; });
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Lengkapi isian yang wajib.', f);
};
CC.samaAman = function (a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
CC.POLA_RAHASIA = /(token|password|sandi|secret|rahasia|api[_-]?key|hash|salt|otp|pin|bukti|data)/i;
CC.redaksi = function (o, d) {
  d = d || 0; if (o === null || typeof o !== 'object' || d > 3) return o;
  if (Array.isArray(o)) return o.slice(0, 20).map(function (x) { return CC.redaksi(x, d + 1); });
  var out = {}; Object.keys(o).forEach(function (k) { out[k] = CC.POLA_RAHASIA.test(k) ? '[DISAMARKAN]' : CC.redaksi(o[k], d + 1); }); return out;
};
CC.samarNama = function (n) { return String(n || '').split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0) + '***'; }).join(' '); };

/* ---------- akses data cepat ---------- */
CC.db = function () { return CC.env.db; };
CC.semua = function (t) { return CC.env.db.all(t); };
CC.cari = function (t, kol, nilai) { var r = CC.env.db.all(t); for (var i = 0; i < r.length; i++) if (String(r[i][kol]) === String(nilai)) return r[i]; return null; };
CC.peta = function (t, kol) { var m = {}; CC.env.db.all(t).forEach(function (r) { m[r[kol || Object.keys(r)[0]]] = r; }); return m; };
CC.upsert = function (t, id, baris) { if (CC.env.db.get(t, id)) CC.env.db.update(t, id, baris); else CC.env.db.insert(t, [baris]); };

/* ---------- pengaturan (tab Pengaturan: kunci, nilai) ---------- */
CC.SETELAN_BAWAAN = {
  NAMA_BIMBEL: 'EduClass Bimbel Studio', TAGLINE: 'Belajar lebih terarah, pantau progres secara real-time',
  TERM_LABEL: 'Semester Genap 2025/2026', ALAMAT: '', HP_ADMIN: '', EMAIL_ADMIN: '',
  REKENING: 'BCA 1234567890 a.n. EduClass', JATUH_TEMPO_HARI: '10', PERINGKAT_PERIODE: 'bulan', PERINGKAT_MIN_UJIAN: '1',
  KKM: '70', APP_URL: '', NOTIF_WA_AKTIF: 'off', NOTIF_EMAIL_AKTIF: 'off', NOTIF_MATRIKS: '{}',
  BLAST_BATCH: '20', BLAST_JEDA: '5', PENGINGAT_AKTIF: 'on'
};
CC.SETELAN_PUBLIK = ['NAMA_BIMBEL', 'TAGLINE', 'TERM_LABEL', 'REKENING', 'HP_ADMIN', 'APP_URL', 'KKM', 'PERINGKAT_PERIODE'];
CC.setelan = function (k) { var r = CC.env.db.get('Pengaturan', k); return r && r.nilai !== '' && r.nilai != null ? String(r.nilai) : (CC.SETELAN_BAWAAN[k] != null ? CC.SETELAN_BAWAAN[k] : ''); };
CC.setelanPublik = function () { var o = {}; CC.SETELAN_PUBLIK.forEach(function (k) { o[k] = CC.setelan(k); }); return o; };
CC.aturSetelan = function (k, v) { CC.upsert('Pengaturan', k, { kunci: k, nilai: v == null ? '' : String(v) }); };

/* ---------- sesi HMAC tanpa penyimpanan ---------- */
CC.terbitToken = function (user, ingat) {
  var now = CC.kini(), p = { u: user.id_user, r: user.role, n: user.nama, i: now, x: now + (ingat ? 7 * 24 : 12) * 3600e3, g: ingat ? 1 : 0 };
  var body = CC.env.b64e(JSON.stringify(p)); return body + '.' + CC.env.hmac(body);
};
CC.verifikasiToken = function (t, sesi) {
  try {
    var a = String(t || '').split('.'); if (a.length !== 2 || !CC.samaAman(CC.env.hmac(a[0]), a[1])) return null;
    var p = JSON.parse(CC.env.b64d(a[0])), now = CC.kini();
    if (!p.x || p.x < now) return null;
    if (p.i < CC.num(CC.env.prop('REV_' + p.u, '0'))) return null;
    if (sesi && now - p.i > (p.x - p.i) / 2) sesi.tokenBaru = CC.terbitToken({ id_user: p.u, role: p.r, nama: p.n }, p.g);
    return { id: p.u, r: p.r, n: p.n };
  } catch (e) { return null; }
};
CC.cabutSesi = function (idUser) { CC.env.setProp('REV_' + idUser, String(CC.kini())); };

/* ---------- profil & cakupan akses ---------- */
CC.kelasSiswa = function (idSiswa) { return CC.semua('Pendaftaran').filter(function (d) { return d.id_siswa === idSiswa && d.status === 'aktif'; }).map(function (d) { return d.id_kelas; }); };
CC.profil = function (ctx) {
  if (ctx._prof) return ctx._prof;
  var u = ctx.u || {}, pr = { idUser: u.id, role: u.r, kelas: [], anak: [] };
  if (u.r === 'siswa') { pr.siswa = CC.cari('Siswa', 'id_user', u.id); pr.idSiswa = pr.siswa ? pr.siswa.id_siswa : ''; pr.kelas = pr.idSiswa ? CC.kelasSiswa(pr.idSiswa) : []; }
  if (u.r === 'tutor') { pr.tutor = CC.cari('Tutor', 'id_user', u.id); pr.idTutor = pr.tutor ? pr.tutor.id_tutor : ''; pr.kelas = CC.semua('Kelas').filter(function (k) { return pr.idTutor && k.id_tutor === pr.idTutor; }).map(function (k) { return k.id_kelas; }); }
  if (u.r === 'ortu') {
    pr.anak = CC.semua('Siswa').filter(function (s) { return s.id_orang_tua === u.id; }).map(function (s) { return s.id_siswa; });
    var k = {}; pr.anak.forEach(function (a) { CC.kelasSiswa(a).forEach(function (x) { k[x] = 1; }); }); pr.kelas = Object.keys(k);
  }
  ctx._prof = pr; return pr;
};
CC.siswaKelas = function (idKelas) { return CC.semua('Pendaftaran').filter(function (d) { return d.id_kelas === idKelas && d.status === 'aktif'; }).map(function (d) { return d.id_siswa; }); };
CC.bolehKelas = function (ctx, idKelas) { var r = ctx.u.r; return r === 'admin' || CC.profil(ctx).kelas.indexOf(idKelas) >= 0; };
CC.bolehSiswa = function (ctx, idSiswa) {
  var r = ctx.u.r, pr = CC.profil(ctx); if (r === 'admin') return true;
  if (r === 'siswa') return pr.idSiswa === idSiswa; if (r === 'ortu') return pr.anak.indexOf(idSiswa) >= 0;
  if (r === 'tutor') { var k = CC.kelasSiswa(idSiswa); return k.some(function (x) { return pr.kelas.indexOf(x) >= 0; }); }
  return false;
};
CC.cekKelas = function (ctx, idKelas) { if (!CC.bolehKelas(ctx, idKelas)) throw CC.galat('FORBIDDEN', 'Kelas ini di luar hak akses Anda.'); };
CC.cekSiswa = function (ctx, idSiswa) { if (!CC.bolehSiswa(ctx, idSiswa)) throw CC.galat('FORBIDDEN', 'Data siswa ini di luar hak akses Anda.'); };
CC.namaSiswa = function (idSiswa) { var s = CC.env.db.get('Siswa', idSiswa); return s ? s.nama : '-'; };

/* ---------- audit log ---------- */
CC.log = function (ctx, aksi, entitas, detail) {
  CC.env.db.tambah('Log_Aktivitas', [{ id_log: CC.id('LOG'), waktu: CC.sekarang(), id_user: ctx && ctx.u ? ctx.u.id : 'sistem', nama: ctx && ctx.u ? ctx.u.n : 'Sistem', aksi: aksi, entitas: entitas || '', detail: typeof detail === 'string' ? detail.slice(0, 400) : JSON.stringify(CC.redaksi(detail || {})).slice(0, 400) }]);
};

/* ---------- pintu masuk logika: RBAC + lock tulis ---------- */
CC.handle = function (req) {
  var a = CC.A[req.action];
  if (!a) return { ok: false, error: { code: 'VALIDATION', message: 'Aksi tidak dikenal: ' + req.action } };
  var u = null, sesi = {};
  if (!a.publik) {
    u = CC.verifikasiToken(req.token, sesi);
    if (!u) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk lagi.' } };
    if (!a.roles || a.roles.indexOf(u.r) < 0) return { ok: false, error: { code: 'FORBIDDEN', message: 'Anda tidak punya akses ke fitur ini.' } };
  } else if (req.token) { u = CC.verifikasiToken(req.token, null); }
  try {
    var ctx = { u: u, p: req.payload || {}, aksi: req.action };
    var jalan = function () { ctx._prof = null; return a.fn(ctx, ctx.p); };
    var data = a.tulis && !a.tanpaKunci ? CC.env.lock(jalan) : jalan();
    var res = { ok: true, data: data === undefined ? null : data };
    if (sesi.tokenBaru) res.tokenBaru = sesi.tokenBaru;
    return res;
  } catch (e) {
    if (!e.code) { try { console.error(req.action + ': ' + (e.stack || e.message)); } catch (x) { } }
    return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan server: ' + e.message, fields: e.fields || null } };
  }
};

/* ---------- menu per peran (difilter di auth.boot) ---------- */
CC.MENU = [
  { id: 'dashboard', label: 'Dashboard', ikon: 'home', roles: CC.SEMUA },
  { id: 'belajar', label: 'Learning Center', ikon: 'book', roles: ['admin', 'tutor', 'siswa'] },
  { id: 'asesmen', label: 'Assessment Center', ikon: 'clip', roles: CC.SEMUA },
  { id: 'siswa', label: 'Siswa & Kelas', ikon: 'users', roles: ['admin', 'tutor', 'ortu'] },
  { id: 'peringkat', label: 'Peringkat', ikon: 'bars', roles: CC.SEMUA },
  { id: 'keuangan', label: 'Keuangan', ikon: 'wallet', roles: ['admin', 'siswa', 'ortu'] },
  { id: 'komunikasi', label: 'Komunikasi', ikon: 'bell', roles: CC.SEMUA },
  { id: 'pengguna', label: 'Manajemen Pengguna', ikon: 'usercog', roles: ['admin'] },
  { id: 'pengaturan', label: 'Pengaturan', ikon: 'cog', roles: ['admin'] },
  { id: 'profil', label: 'Profil', ikon: 'user', roles: CC.SEMUA }
];
CC.BAWAH = { admin: ['dashboard', 'siswa', 'asesmen', 'keuangan'], tutor: ['dashboard', 'belajar', 'asesmen', 'peringkat'], siswa: ['dashboard', 'belajar', 'asesmen', 'peringkat'], ortu: ['dashboard', 'peringkat', 'keuangan', 'komunikasi'] };
CC.menuPeran = function (r) { return CC.MENU.filter(function (m) { return m.roles.indexOf(r) >= 0; }).map(function (m) { return { id: m.id, label: m.label, ikon: m.ikon, bawah: CC.BAWAH[r].indexOf(m.id) >= 0 ? 1 : 0 }; }); };
