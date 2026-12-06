/* =====================================================================
 * EduClass — inti.js  (mesin frontend, tanpa framework & tanpa CDN JS)
 * API (POST text/plain, tanpa preflight) · Data (SWR 30 dtk, dedupe, epoch,
 * batch per tik, prefetch peran+niat, sessionStorage) · Sesi (boot tersimpan,
 * F5 tanpa menunggu) · Router (skeleton >90 ms, seq guard, segarkan diam) ·
 * Komponen UI neo-brutalism · grafik SVG · ekspor .xlsx & PDF · i18n ID/EN.
 * ===================================================================== */
var CFG = window.CONFIG || {};
var POLA_GAS = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
var MODE_DEMO = !!CFG.USE_MOCK || !POLA_GAS.test(CFG.GAS_API_URL || '') || sessionStorage.getItem('ec_demo') === '1';
var VERSI = CFG.VERSI || '1.0.0';

/* ---------------- util ---------------- */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function rp(n) { n = Math.round(Number(n) || 0); return 'Rp' + (n < 0 ? '-' : '') + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function angka(n, d) { if (n === null || n === undefined || n === '') return '–'; var x = Number(n); return (d ? x.toFixed(d) : Math.round(x * 10) / 10).toString().replace('.', ','); }
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], BLN_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function tglMs(s) { if (!s) return 0; var m = String(s).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?(?:[ T](\d{2}):(\d{2}))?/); return m ? Date.UTC(+m[1], +m[2] - 1, +(m[3] || 1), +(m[4] || 0), +(m[5] || 0)) - 7 * 3600e3 : 0; }
function tgl(s, jam) {
  if (!s) return '–'; var m = String(s).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?(?:[ T](\d{2}):(\d{2}))?/); if (!m) return esc(s);
  var b = (I18N.bahasa === 'en' ? BLN_EN : BLN)[+m[2] - 1], out = (m[3] ? +m[3] + ' ' : '') + b + ' ' + m[1];
  return jam !== false && m[4] ? out + ', ' + m[4] + '.' + m[5] : out;
}
function bulanLabel(bln) { var a = String(bln).split('-'); return a.length < 2 ? bln : (I18N.bahasa === 'en' ? BLN_EN : BLN)[+a[1] - 1] + ' ' + a[0]; }
function relatif(s) {
  var ms = tglMs(s); if (!ms) return '–'; var d = (Date.now() - ms) / 1000, en = I18N.bahasa === 'en';
  if (d < 60) return en ? 'just now' : 'baru saja'; if (d < 3600) return Math.floor(d / 60) + (en ? ' min ago' : ' mnt lalu'); if (d < 86400) return Math.floor(d / 3600) + (en ? ' h ago' : ' jam lalu');
  if (d < 7 * 86400) return Math.floor(d / 86400) + (en ? ' d ago' : ' hari lalu'); return tgl(s, false);
}
function sisaWaktu(ms) { if (ms <= 0) return '00:00:00'; var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), d = s % 60, p = function (n) { return (n < 10 ? '0' : '') + n; }; return p(h) + ':' + p(m) + ':' + p(d); }
function hitungMundur(ms) { if (ms <= 0) return t('sekarang'); var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return d ? d + (I18N.bahasa === 'en' ? 'D ' : 'H ') + h + (I18N.bahasa === 'en' ? 'H' : 'J') : h ? h + (I18N.bahasa === 'en' ? 'H ' : 'J ') + m + 'M' : m + ' mnt'; }
function inisial(n) { return String(n || '?').replace(/^(Kak|Pak|Bu|Ibu|Bapak|Ms\.|Mr\.)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase() || '?'; }
function warna(n) { return 'w' + (Math.abs(hashData(n || '')) % 5 + 1); }
function avatar(n, kcl) { return '<span class="avatar ' + warna(n) + (kcl ? ' kcl' : '') + '" aria-hidden="true">' + esc(inisial(n)) + '</span>'; }
function toLocalInput(s) { return String(s || '').replace(' ', 'T').slice(0, 16); }
function fromLocalInput(s) { return String(s || '').replace('T', ' ').slice(0, 16); }
function unduhBlob(blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800); }

/* ---------------- i18n (ID / EN) ---------------- */
var I18N = { bahasa: localStorage.getItem('ec_bahasa') || 'id', en: window.KAMUS_EN || {} };
function t(s) { if (I18N.bahasa !== 'en') return s; return I18N.en[s] || s; }
function aturBahasa(b) { I18N.bahasa = b === 'en' ? 'en' : 'id'; localStorage.setItem('ec_bahasa', I18N.bahasa); document.documentElement.lang = I18N.bahasa; }
document.documentElement.lang = I18N.bahasa;

/* ---------------- ikon SVG sprite ---------------- */
var IKON = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>', book: '<path d="M3 5a2 2 0 012-2h6v18H5a2 2 0 01-2-2z"/><path d="M21 5a2 2 0 00-2-2h-6v18h6a2 2 0 002-2z"/>',
  clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h3"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.3 0 4 1.5 4.6 4"/>',
  bars: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', wallet: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20M16 15h2"/><path d="M5 6l11-3 1 3"/>', bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
  usercog: '<circle cx="9" cy="8" r="4"/><path d="M2 20c1-4 4-6 7-6 1.4 0 2.6.3 3.7.9"/><circle cx="18" cy="17" r="2.5"/><path d="M18 12.5v2M18 19.5v2M13.5 17h2M20.5 17h2"/>', cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4.2 4.3-6.5 8-6.5s6.8 2.3 8 6.5"/>', cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3.5 2.5 8.5 2.5 12 0v-5M22 9v6"/>', cari: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>', hapus: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', mata: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  putar: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', cek: '<path d="M4 12l5 5L20 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', kanan: '<path d="M5 12h14M13 6l6 6-6 6"/>', kiri: '<path d="M19 12H5M11 6l-6 6 6 6"/>', bawah: '<path d="M6 9l6 6 6-6"/>',
  keluar: '<path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 17l5-5-5-5M15 12H3"/>', unduh: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', unggah: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>', jam: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  piala: '<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 13v4M8 21h8M9 17h6"/>', bendera: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  segar: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>', berkas: '<path d="M14 3H6a1 1 0 00-1 1v16a1 1 0 001 1h12a1 1 0 001-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', video: '<rect x="2" y="5" width="15" height="14" rx="2"/><path d="M17 10l5-3v10l-5-3"/>', kirim: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  wa: '<path d="M3 21l1.7-5A9 9 0 1112 21a9 9 0 01-4.6-1.3z"/><path d="M9 9c0 3 3 6 6 6l1.5-1.5-2-1-1 1c-1-.5-2.5-2-3-3l1-1-1-2z"/>', surat: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 7l10 7 10-7"/>', gembok: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', awas: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>', bintang: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>', naik: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>', turun: '<path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/>',
  salin: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 011-1h11"/>', cetak: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/>', qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v7h-6"/>',
  bola: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', kalender: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', api: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z"/>',
  medali: '<circle cx="12" cy="15" r="6"/><path d="M8 3l4 6 4-6M12 12v4"/>', bantuan: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 .5c0 2-2.5 2-2.5 4M12 17v.5"/>', google: '<path d="M21 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.1a4.4 4.4 0 01-1.9 2.9v2.4h3.1c1.8-1.7 2.7-4.1 2.7-7.1z" fill="#4285F4" stroke="none"/><path d="M12 21.5c2.6 0 4.7-.9 6.3-2.3l-3.1-2.4c-.9.6-2 .9-3.2.9-2.5 0-4.6-1.7-5.3-3.9H3.5v2.5A9.5 9.5 0 0012 21.5z" fill="#34A853" stroke="none"/><path d="M6.7 13.8a5.7 5.7 0 010-3.6V7.7H3.5a9.5 9.5 0 000 8.6z" fill="#FBBC05" stroke="none"/><path d="M12 6.3c1.4 0 2.6.5 3.6 1.4l2.7-2.7A9.5 9.5 0 003.5 7.7l3.2 2.5C7.4 8 9.5 6.3 12 6.3z" fill="#EA4335" stroke="none"/>'
};
function ikon(n, k) { return '<svg class="ikon' + (k ? ' ' + k : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[n] || IKON.info) + '</svg>'; }

/* ---------------- bilah muat ---------------- */
var Muat = { n: 0, el: null, mulai: function () { this.n++; var e = this.el || (this.el = document.getElementById('muat-bar')); if (!e) return; e.classList.add('on'); e.style.width = '35%'; clearTimeout(this.t); this.t = setTimeout(function () { if (Muat.n > 0) e.style.width = '75%'; }, 400); },
  selesai: function () { this.n = Math.max(0, this.n - 1); var e = this.el; if (!e || this.n) return; e.style.width = '100%'; setTimeout(function () { if (!Muat.n) { e.classList.remove('on'); e.style.width = '0'; } }, 250); } };

/* ---------------- klien API ---------------- */
var BACA = {};
function aksiBaca(d) { d.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.config auth.boot dash.data user.list siswa.list siswa.detail tutor.list program.list kelas.list kelas.detail materi.list soal.list ujian.list ujian.detail hasil.list hasil.review hasil.analisis peringkat.data tagihan.list tagihan.calon bayar.antrean bayar.bukti bayar.riwayat kwitansi.data kwitansi.verifikasi potongan.list pengingat.pratinjau info.list log.list setelan.get notif.setelan notif.antrean crm.list crm.interaksi blast.list blast.hitung migrasi.pindai');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || t('Terjadi kesalahan.'); this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {}; var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms; if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) { var er = res.error || {}; if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message); throw new ApiError(er.code, er.message, er.fields); }
      if (!BACA[action] && action !== 'batch' && !o.tanpaSegar) Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || t('Koneksi gagal.')); });
  },
  _kirim: function (req, o, coba) {
    var self = this, bolehUlang = BACA[req.action] || req.action === 'batch';
    var jalan = MODE_DEMO ? Demo.kirim(req) : (function () {
      var ctrl = window.AbortController ? new AbortController() : null, batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }, function (e) { clearTimeout(batas); throw e; })
        .then(function (tx) { try { return JSON.parse(tx); } catch (e) { throw new Error(t('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".')); } });
    })();
    return jalan.then(function (res) {
      self.putus = false; Shell.statusJaringan(true);
      if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      return res;
    }, function (err) {
      if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      self.putus = true; Shell.statusJaringan(false);
      throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? t('Server tidak merespons (batas waktu). Coba lagi.') : t('Tidak dapat terhubung ke server.'));
    });
  },
  hangatkan: function (l) { if (MODE_DEMO) return; try { var k = 'warm_' + l, w = +sessionStorage.getItem(k) || 0; if (Date.now() - w < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + l, { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true, tanpaSegar: true }).catch(function () { }); }, 600);

/* ---------------- lapisan data ---------------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl; this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  _jaringan: function (a, p, k, latar, segarServer) {
    var self = this, ep = this.epoch; if (this.inflight[k]) return this.inflight[k];
    var pl = Object.assign({}, p || {}); if (segarServer) pl._fresh = true;
    var pr = this._antre(a, pl, latar).then(function (d) {
      delete self.inflight[k]; if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d); self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) { var self = this; return new Promise(function (ok, gagal) { if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); } self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam }); }); },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
          paket.forEach(function (j, i) { var r = hasil[i] || {}; if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); } if (r.ok) j.ok(r.data); else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); } });
        }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpanSesi();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) { var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); }; if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900); },
  simpanSesi: debounce(function () { Data.simpanSesiSegera(); }, 1200),
  simpanSesiSegera: function () { if (!Sesi.uid) return; try { var o = {}; Object.keys(Data.c).filter(function (k) { return k.indexOf('bayar.bukti') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } },
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ---------------- sesi ---------------- */
var Sesi = {
  token: '', me: null, uid: '', boot: null,
  muat: function () { var t0 = localStorage.getItem('ec_token') || sessionStorage.getItem('ec_token') || ''; this.token = API.token = t0; try { this.me = JSON.parse(localStorage.getItem('ec_me') || sessionStorage.getItem('ec_me') || 'null'); } catch (e) { this.me = null; } this.uid = this.me ? this.me.id : ''; },
  simpanToken: function (tk) { this.token = API.token = tk; (localStorage.getItem('ec_token') ? localStorage : sessionStorage).setItem('ec_token', tk); },
  simpan: function (tk, me, ingat) { this.hapusPenyimpanan(); var st = ingat ? localStorage : sessionStorage; st.setItem('ec_token', tk); st.setItem('ec_me', JSON.stringify(me)); this.token = API.token = tk; this.me = me; this.uid = me.id; },
  terapkanBoot: function (b) { this.boot = b; this.me = Object.assign({}, this.me || {}, b.me); this.uid = b.me.id; try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  muatBoot: function () { return API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; }); },
  hapusPenyimpanan: function () { ['ec_token', 'ec_me'].forEach(function (k) { localStorage.removeItem(k); sessionStorage.removeItem(k); }); if (this.uid) { sessionStorage.removeItem('boot_' + this.uid); sessionStorage.removeItem('swr_' + this.uid); } },
  hapus: function () { Data.hapusSemua(); this.hapusPenyimpanan(); this.token = API.token = ''; this.me = null; this.uid = ''; this.boot = null; Object.keys(HST).forEach(function (k) { delete HST[k]; }); },
  berakhir: function (pesan) { if (!this.token) return; this.hapus(); Toast.tampil(pesan || t('Sesi berakhir. Silakan masuk lagi.'), 'info'); Router.pergi('#/masuk'); },
  keluar: function () { this.hapus(); Router.pergi('#/masuk'); },
  peran: function () { return this.me ? this.me.role : ''; },
  masuk: function (cara, data, ingat) {
    Data.hapusSemua();
    var tujuan = Halaman.dashboard, muat = tujuan && tujuan.muat ? tujuan.muat({}) : [];
    return T(cara, Object.assign({}, data, { ingat: !!ingat }), { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat), tanpaSegar: true }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me, ingat);
      var boot = res.sesudah && res.sesudah[0];
      (res.sesudah || []).slice(1).forEach(function (r, i) { if (r && r.ok) Data.c[Data.kunci(muat[i][0], muat[i][1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      if (!boot || !boot.ok) return Sesi.muatBoot();
      Sesi.terapkanBoot(boot.data); return boot.data;
    });
  }
};

/* ---------------- UI: toast, modal, konfirmasi ---------------- */
var Toast = { tampil: function (pesan, jenis, ms) {
  var w = $('.toast-wadah') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast-wadah' })); w.setAttribute('aria-live', 'polite');
  var el = document.createElement('div'); el.className = 'toast ' + (jenis || ''); el.setAttribute('role', 'status');
  el.innerHTML = ikon(jenis === 'galat' ? 'awas' : jenis === 'sukses' ? 'cek' : 'info') + '<span></span>'; el.querySelector('span').textContent = pesan;
  w.appendChild(el); setTimeout(function () { el.remove(); }, ms || (jenis === 'galat' ? 5200 : 3200));
} };
var Modal = {
  buka: function (o) {
    var lat = document.createElement('div'); lat.className = 'modal-latar';
    lat.innerHTML = '<div class="modal' + (o.lebar ? ' lebar' : '') + '" role="dialog" aria-modal="true"><div class="modal-kepala"><h2></h2><button class="ikon-tbl" type="button" data-tutup aria-label="' + t('Tutup') + '">' + ikon('x') + '</button></div><div class="modal-isi"></div>' + (o.kaki === false ? '' : '<div class="modal-kaki"></div>') + '</div>';
    $('h2', lat).textContent = o.judul || ''; $('.modal-isi', lat).innerHTML = o.isi || '';
    var kaki = $('.modal-kaki', lat), m = { el: lat, isi: $('.modal-isi', lat), tutup: function (v) { lat.remove(); document.removeEventListener('keydown', esc_); if (o.saatTutup) o.saatTutup(v); } };
    (o.tombol || [{ label: t('Tutup'), kelas: '', tutup: true }]).forEach(function (b) {
      var el = document.createElement('button'); el.type = b.submit ? 'submit' : 'button'; el.className = 'tbl ' + (b.kelas || ''); el.innerHTML = (b.ikon ? ikon(b.ikon) : '') + '<span>' + esc(b.label) + '</span>';
      if (b.form) el.setAttribute('form', b.form);
      el.onclick = function (e) { if (b.tutup) { m.tutup(); return; } if (b.aksi) b.aksi(m, el, e); }; if (kaki) kaki.appendChild(el);
    });
    var esc_ = function (e) { if (e.key === 'Escape') m.tutup(); };
    lat.addEventListener('click', function (e) { if (e.target === lat || e.target.closest('[data-tutup]')) m.tutup(); });
    document.addEventListener('keydown', esc_); document.body.appendChild(lat);
    setTimeout(function () { var f = $('input:not([type=hidden]),select,textarea', $('.modal-isi', lat)); if (f && !o.tanpaFokus) f.focus(); }, 30);
    if (o.siap) o.siap(m); return m;
  },
  konfirmasi: function (judul, pesan, o) {
    o = o || {}; return new Promise(function (ok) {
      var selesai = false; Modal.buka({ judul: judul, isi: '<p>' + pesan + '</p>', saatTutup: function () { if (!selesai) ok(false); }, tombol: [{ label: t('Batal'), tutup: true }, { label: o.label || t('Ya, lanjutkan'), kelas: o.bahaya ? 'bahaya' : 'utama', aksi: function (m) { selesai = true; m.tutup(); ok(true); } }] });
    });
  }
};
function tombolSibuk(btn, sibuk) { if (!btn) return; if (sibuk) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="putar"></span><span>' + t('Memproses…') + '</span>'; } else if (btn.dataset.html) { btn.disabled = false; btn.innerHTML = btn.dataset.html; } }
function bacaForm(form) {
  var o = {}; $$('[name]', form).forEach(function (el) {
    var n = el.name; if (el.type === 'checkbox') { if (el.dataset.multi) { o[n] = o[n] || []; if (el.checked) o[n].push(el.value); } else o[n] = el.checked; }
    else if (el.type === 'radio') { if (el.checked) o[n] = el.value; } else if (el.multiple) o[n] = $$('option', el).filter(function (x) { return x.selected; }).map(function (x) { return x.value; }); else o[n] = el.value.trim();
  }); return o;
}
function tampilGalat(form, fields) {
  $$('.isian.salah', form).forEach(function (x) { x.classList.remove('salah'); var g = $('.galat', x); if (g) g.remove(); });
  var pertama = null; Object.keys(fields || {}).forEach(function (k) {
    if (!fields[k]) return; var el = form.querySelector('[name="' + k + '"]'), w = el && el.closest('.isian'); if (!w) return;
    w.classList.add('salah'); var g = document.createElement('span'); g.className = 'galat'; g.textContent = t(fields[k]); w.appendChild(g); if (!pertama) pertama = el;
  }); if (pertama) pertama.focus();
}
/* jalankan aksi tulis dengan UX standar: tombol sibuk → toast → muat ulang halaman */
function simpanAksi(btn, aksi, payload, o) {
  o = o || {}; tombolSibuk(btn, true);
  var sesudah = o.sesudah;   /* turbo2 §3.10: tulis + baca data halaman dalam SATU panggilan */
  if (!sesudah && o.muatUlang !== false && Router.kini) { var dh = Halaman[Router.kini.id]; if (dh && dh.muat && !dh.layarPenuh) { try { sesudah = dh.muat(Router.kini.q, Router.kini.args).slice(0, 6); } catch (e) { } } }
  return T(aksi, payload, { sesudah: sesudah && sesudah.length ? sesudah : undefined }).then(function (d) {
    tombolSibuk(btn, false); if (o.modal) o.modal.tutup(); if (d && d.pesan && o.toast !== false) Toast.tampil(t(d.pesan), 'sukses'); if (o.lalu) o.lalu(d); if (o.muatUlang !== false) Router.muatUlang(); return d;
  }, function (er) { tombolSibuk(btn, false); if (o.form && er.fields) tampilGalat(o.form, er.fields); Toast.tampil(t(er.message), 'galat'); throw er; });
}
function isian(nama, label, o) {
  o = o || {}; var id = 'f_' + nama + '_' + Math.random().toString(36).slice(2, 6), v = o.nilai == null ? '' : o.nilai, a = (o.wajib ? ' required' : '') + (o.attr || '');
  var el;
  if (o.opsi) el = '<select id="' + id + '" name="' + nama + '"' + a + '>' + (o.kosong ? '<option value="">' + esc(o.kosong) + '</option>' : '') + o.opsi.map(function (x) { var val = typeof x === 'object' ? x.v : x, lbl = typeof x === 'object' ? x.l : x; return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(lbl) + '</option>'; }).join('') + '</select>';
  else if (o.tipe === 'textarea') el = '<textarea id="' + id + '" name="' + nama + '"' + a + ' placeholder="' + esc(o.ph || '') + '">' + esc(v) + '</textarea>';
  else el = '<input id="' + id + '" name="' + nama + '" type="' + (o.tipe || 'text') + '" value="' + esc(v) + '"' + a + ' placeholder="' + esc(o.ph || '') + '"' + (o.tipe === 'number' ? ' inputmode="numeric"' : '') + '>';
  return '<div class="isian' + (o.penuh ? ' penuh' : '') + '"><label for="' + id + '">' + esc(t(label)) + (o.wajib ? ' *' : '') + '</label>' + el + (o.bantu ? '<span class="bantu">' + esc(t(o.bantu)) + '</span>' : '') + '</div>';
}
function bacaBerkas(file, maksPx) {
  return new Promise(function (ok, gagal) {
    if (!file) return ok(null); if (file.size > 10 * 1024 * 1024) return gagal(new Error(t('Ukuran berkas maksimal 10 MB.')));
    var r = new FileReader(); r.onerror = function () { gagal(new Error(t('Berkas tidak bisa dibaca.'))); };
    r.onload = function () {
      var data = String(r.result); if (!/^image\/(jpeg|png|webp)/.test(file.type) || !maksPx) return ok({ nama: file.name, mime: file.type, data: data.split(',')[1] });
      var img = new Image(); img.onload = function () { var s = Math.min(1, maksPx / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok({ nama: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.78).split(',')[1] }); };
      img.onerror = function () { ok({ nama: file.name, mime: file.type, data: data.split(',')[1] }); }; img.src = data;
    }; r.readAsDataURL(file);
  });
}

/* ---------------- komponen tampilan ---------------- */
var STATUS_WARNA = { aktif: 'hijau', nonaktif: 'merah', selesai: 'hijau', keluar: 'krem', draf: 'krem', terbit: 'biru', terjadwal: 'biru', berlangsung: 'kuning', 'Lunas': 'hijau', 'Belum Bayar': 'kuning', 'Terlambat': 'merah', 'Menunggu Verifikasi': 'biru', 'Gratis': 'hijau', 'Menunggu': 'biru', 'Terverifikasi': 'hijau', 'Ditolak': 'merah', 'Antri': 'kuning', 'Proses': 'biru', 'Terkirim': 'hijau', 'Gagal': 'merah', 'Batal': 'krem', 'Berjalan': 'kuning', 'Dihentikan': 'merah', final: 'hijau', berjalan: 'kuning', belum: 'krem', 'Terdaftar': 'hijau', 'Tidak Terdaftar': 'merah' };
var STATUS_IKON = { hijau: 'cek', merah: 'x', kuning: 'jam', biru: 'info', krem: 'info' };
var LABEL_FASE = { draf: 'Draf', terjadwal: 'Terjadwal', berlangsung: 'Berlangsung', selesai: 'Selesai', final: 'Selesai', berjalan: 'Dikerjakan', belum: 'Belum' };
function status(s, label) { var w = STATUS_WARNA[s] || 'krem'; return '<span class="lencana ' + w + '">' + ikon(STATUS_IKON[w], 'k') + esc(t(label || LABEL_FASE[s] || s)) + '</span>'; }
function peran(r) { var m = { admin: ['hitam', 'Admin'], tutor: ['biru', 'Tutor'], siswa: ['kuning', 'Siswa'], ortu: ['ungu', 'Orang Tua'] }[r] || ['krem', r]; return '<span class="lencana ' + m[0] + '">' + esc(t(m[1])) + '</span>'; }
function progres(p, warnaP) { p = Math.max(0, Math.min(100, Math.round(p || 0))); return '<div class="progres ' + (warnaP || '') + '" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + p + '%"></i></div>'; }
function cincin(p, warnaP) { p = Math.max(0, Math.min(100, Math.round(p || 0))); var r = 40, k = 2 * Math.PI * r; return '<div class="cincin" role="img" aria-label="' + p + '%"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="' + r + '" fill="#fff" stroke="#000" stroke-width="16"/><circle cx="50" cy="50" r="' + r + '" fill="none" stroke="' + (warnaP || '#FFD93D') + '" stroke-width="10" stroke-dasharray="' + (k * p / 100) + ' ' + k + '"/></svg><b>' + p + '%</b></div>'; }
function kosong(pesan, ik, aksi) { return '<div class="kosong">' + ikon(ik || 'info') + '<p>' + esc(t(pesan)) + '</p>' + (aksi || '') + '</div>'; }
function delta(n, satuan, terbalik) { if (n === null || n === undefined || isNaN(n)) return ''; var naik = terbalik ? n < 0 : n > 0; return '<span class="delta ' + (n === 0 ? '' : naik ? 'naik' : 'turun') + '">' + ikon(n >= 0 ? 'naik' : 'turun', 'k') + (n > 0 ? '+' : '') + angka(n) + (satuan || '') + '</span>'; }
function nilaiWarna(s, kkm) { if (s === null || s === undefined) return '<span class="lencana krem">–</span>'; kkm = kkm || 70; return '<span class="lencana ' + (s >= 85 ? 'hijau' : s >= kkm ? 'kuning' : 'merah') + '">' + angka(s) + '</span>'; }
function kerangka(jenis) {
  var b = function (n) { var s = ''; for (var i = 0; i < n; i++) s += '<div class="blok"><i style="width:40%"></i><i style="width:70%"></i><i style="width:55%"></i></div>'; return s; };
  return '<div class="kerangka" aria-busy="true"><i style="height:34px;width:min(320px,70%)"></i>' + (jenis === 'tabel' ? '<div class="blok" style="height:360px"></div>' : '<div class="grid g4">' + b(4) + '</div><div class="grid g21"><div class="blok" style="height:260px"></div><div class="blok" style="height:260px"></div></div>') + '</div>';
}
function kepalaHal(judul, sub, kanan, eyebrow) { return '<div class="kepala-hal"><div class="judul">' + (eyebrow ? '<span class="lencana kuning" style="justify-self:start">' + esc(t(eyebrow)) + '</span>' : '') + '<h1>' + esc(t(judul)) + '</h1>' + (sub ? '<p>' + esc(t(sub)) + '</p>' : '') + '</div>' + (kanan ? '<div class="baris-tbl">' + kanan + '</div>' : '') + '</div>'; }
function kpi(o) { return '<div class="kartu ' + (o.warna || '') + ' kpi"><div class="atas"><span class="label">' + esc(t(o.label)) + '</span>' + ikon(o.ikon || 'info') + '</div><div class="nilai">' + o.nilai + '</div><div class="bawah">' + (o.bawah || '') + '</div></div>'; }
function thumbPola(judul, mapel, idVideo, jml) {
  var warnaM = { 'Matematika': ['#4D7CFE', '#FFD93D'], 'Fisika': ['#3CCF7A', '#FFF8E7'], 'Kimia': ['#FFD93D', '#FF5A5F'], 'Bahasa Inggris': ['#B79CFF', '#FFD93D'], 'TPS': ['#FF5A5F', '#FFF8E7'] }[mapel] || ['#4D7CFE', '#3CCF7A'];
  var isi = idVideo ? '<img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + esc(idVideo) + '/hqdefault.jpg">' : '<svg class="pola" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><rect width="160" height="90" fill="' + warnaM[1] + '"/><circle cx="130" cy="18" r="26" fill="' + warnaM[0] + '" stroke="#000" stroke-width="3"/><rect x="10" y="52" width="58" height="26" rx="4" fill="' + warnaM[0] + '" stroke="#000" stroke-width="3"/><path d="M80 80 L110 40 L140 80Z" fill="#fff" stroke="#000" stroke-width="3"/><text x="14" y="30" font-family="Archivo Black,Arial Black" font-size="13" fill="#000">' + esc(String(mapel || '').toUpperCase().slice(0, 14)) + '</text></svg>';
  return '<div class="thumb">' + isi + '<span class="putar-btn">' + ikon('putar', 'b') + '</span>' + (jml != null ? '<span class="jml">' + jml + ' ' + t('Episode') + '</span>' : '') + '</div>';
}

/* ---------------- grafik SVG (tanpa pustaka) ---------------- */
function grafikArea(seri, o) {
  o = o || {}; var W = 640, H = o.tinggi || 260, pl = 34, pr = 14, pt = 16, pb = 30, maks = o.maks || 100, min = o.min || 0;
  var data = seri[0].data, n = data.length; if (!n) return kosong('Belum ada data.', 'bars');
  var x = function (i) { return pl + (n === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1)); }, y = function (v) { return pt + (1 - (v - min) / (maks - min)) * (H - pt - pb); };
  var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || t('Grafik')) + '">';
  [0, .25, .5, .75, 1].forEach(function (f) { var v = min + f * (maks - min), yy = y(v); s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '" stroke="#000" stroke-opacity="' + (f === 0 ? 1 : .18) + '" stroke-width="' + (f === 0 ? 3 : 1.5) + '" stroke-dasharray="' + (f === 0 ? '' : '5 6') + '"/><text x="' + (pl - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + Math.round(o.fmtY ? 0 : v) + '</text>'; });
  var langkah = Math.max(1, Math.ceil(n / (o.maksLabel || 8)));
  data.forEach(function (d, i) { if (i % langkah === 0 || i === n - 1) s += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.label) + '</text>'; });
  seri.forEach(function (sr, si) {
    var titik = sr.data.map(function (d, i) { return d.nilai == null ? null : [x(i), y(d.nilai)]; }).filter(Boolean); if (!titik.length) return;
    if (si === 0 && !o.tanpaArea) s += '<path d="M' + titik[0][0] + ',' + y(min) + ' L' + titik.map(function (p) { return p.join(','); }).join(' L') + ' L' + titik[titik.length - 1][0] + ',' + y(min) + 'Z" fill="' + (sr.isi || '#DBE1FF') + '"/>';
    s += '<polyline points="' + titik.map(function (p) { return p.join(','); }).join(' ') + '" fill="none" stroke="' + (sr.warna || '#1151D3') + '" stroke-width="' + (si ? 3 : 4) + '" stroke-dasharray="' + (sr.putus ? '8 6' : '') + '" stroke-linejoin="round"/>';
    if (!sr.putus) titik.forEach(function (p, i) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6.5" fill="' + (i === titik.length - 1 ? '#3CCF7A' : '#FFD93D') + '" stroke="#000" stroke-width="3"><title>' + esc(sr.nama || '') + ' ' + angka(sr.data.filter(function (d) { return d.nilai != null; })[i].nilai) + '</title></circle>'; });
  });
  return s + '</svg>' + (seri.length > 1 ? '<div class="legenda">' + seri.map(function (sr) { return '<span><i style="background:' + (sr.warna || '#1151D3') + '"></i>' + esc(t(sr.nama)) + '</span>'; }).join('') + '</div>' : '');
}
function grafikBatang(data, o) {
  o = o || {}; if (!data.length) return kosong('Belum ada data.', 'bars');
  var W = 640, H = o.tinggi || 240, pl = o.fmt ? 64 : 34, pt = 16, pb = 34, maks = o.maks || Math.max.apply(null, data.map(function (d) { return d.nilai || 0; }).concat([1])) * 1.15;
  var bw = (W - pl - 10) / data.length, s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || t('Grafik batang')) + '">';
  [0, .5, 1].forEach(function (f) { var yy = pt + (1 - f) * (H - pt - pb); s += '<line x1="' + pl + '" x2="' + W + '" y1="' + yy + '" y2="' + yy + '" stroke="#000" stroke-opacity="' + (f ? .18 : 1) + '" stroke-width="' + (f ? 1.5 : 3) + '" stroke-dasharray="' + (f ? '5 6' : '') + '"/><text x="' + (pl - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + (o.fmt ? o.fmt(maks * f) : Math.round(maks * f)) + '</text>'; });
  var warnaD = ['#FFD93D', '#4D7CFE', '#3CCF7A', '#FF5A5F', '#B79CFF'];
  data.forEach(function (d, i) { var h = (d.nilai || 0) / maks * (H - pt - pb), xx = pl + i * bw + bw * .18, w = bw * .64; s += '<rect x="' + xx + '" y="' + (H - pb - h) + '" width="' + w + '" height="' + h + '" fill="' + (d.warna || warnaD[i % 5]) + '" stroke="#000" stroke-width="3" rx="3"><title>' + esc(d.label) + ': ' + (o.fmt ? o.fmt(d.nilai) : angka(d.nilai)) + '</title></rect><text x="' + (xx + w / 2) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(String(d.label).slice(0, o.potong || 12)) + '</text>'; if (o.tampilNilai && d.nilai) s += '<text x="' + (xx + w / 2) + '" y="' + (H - pb - h - 6) + '" text-anchor="middle">' + (o.fmt ? o.fmt(d.nilai) : angka(d.nilai)) + '</text>'; });
  return s + '</svg>';
}

/* ---------------- tabel data: urut, cari, filter, paginasi, ekspor ---------------- */
var HST = {};
function Tabel(el, o) {
  var st = HST['tbl:' + o.id] = HST['tbl:' + o.id] || { q: '', f: {}, urut: o.urutAwal || null, arah: o.arahAwal || 1, hal: 1 };
  var kol = o.kolom, per = o.perHal || 10;
  function saring() {
    var q = st.q.toLowerCase(), rows = o.rows.filter(function (r) {
      if (q && !(o.cari || []).some(function (k) { return String(r[k] == null ? '' : r[k]).toLowerCase().indexOf(q) >= 0; })) return false;
      return Object.keys(st.f).every(function (k) { var v = st.f[k]; if (!v) return true; var x = r[k]; return Array.isArray(x) ? x.indexOf(v) >= 0 : String(x) === v; });
    });
    if (st.urut) { var c = kol.filter(function (k) { return k.k === st.urut; })[0], f = c && c.urutNilai; rows = rows.slice().sort(function (a, b) { var x = f ? f(a) : a[st.urut], y = f ? f(b) : b[st.urut]; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'id', { numeric: true })) * st.arah; }); }
    return rows;
  }
  function gambar() {
    var rows = saring(), total = rows.length, hal = Math.min(st.hal, Math.max(1, Math.ceil(total / per))); st.hal = hal;
    var tampil = rows.slice((hal - 1) * per, hal * per);
    var alat = '<div class="alat-tabel">' + (o.cari ? '<label class="kolom-cari">' + ikon('cari') + '<input type="search" data-tq placeholder="' + esc(t(o.cariPh || 'Cari…')) + '" value="' + esc(st.q) + '" aria-label="' + t('Cari') + '"></label>' : '') +
      (o.filter || []).map(function (f) { var ops = f.opsi || uniq(o.rows, f.k); return '<select class="inp" data-tf="' + f.k + '" aria-label="' + esc(t(f.label)) + '"><option value="">' + esc(t(f.label)) + ': ' + t('Semua') + '</option>' + ops.map(function (x) { var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return '<option value="' + esc(v) + '"' + (st.f[f.k] === String(v) ? ' selected' : '') + '>' + esc(t(l)) + '</option>'; }).join('') + '</select>'; }).join('') +
      (o.ekspor ? '<button class="tbl kecil" type="button" data-tx="xlsx">' + ikon('unduh', 'k') + 'Excel</button><button class="tbl kecil" type="button" data-tx="pdf">' + ikon('cetak', 'k') + 'PDF</button>' : '') + (o.aksiAtas || '') + '</div>';
    var tab = '<div class="tabel-wrap"><table class="tabel"><thead><tr>' + kol.map(function (c) { var u = c.urut !== false && !c.aksi; return '<th class="' + (c.kelas || '') + (u ? ' urut' : '') + '"' + (u ? ' data-tu="' + c.k + '" aria-sort="' + (st.urut === c.k ? (st.arah > 0 ? 'ascending' : 'descending') : 'none') + '"' : '') + '>' + esc(t(c.label)) + (st.urut === c.k ? (st.arah > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (tampil.length ? tampil.map(function (r, i) { return '<tr' + (o.klik ? ' style="cursor:pointer" data-tr="' + ((hal - 1) * per + i) + '"' : '') + '>' + kol.map(function (c) { return '<td class="' + (c.kelas || '') + '">' + (c.fmt ? c.fmt(r[c.k], r) : esc(r[c.k] == null ? '–' : r[c.k])) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + kol.length + '">' + kosong(o.kosong || 'Tidak ada data yang cocok.', 'filter') + '</td></tr>') + '</tbody></table></div>';
    var hl = Math.max(1, Math.ceil(total / per));
    var pag = '<div class="paginasi"><span>' + total + ' ' + t('data') + (total > per ? ' · ' + t('hal.') + ' ' + hal + '/' + hl : '') + '</span>' + (total > per ? '<span class="baris-tbl"><button class="tbl kecil" data-tp="-1"' + (hal <= 1 ? ' disabled' : '') + ' aria-label="' + t('Sebelumnya') + '">' + ikon('kiri', 'k') + '</button><button class="tbl kecil" data-tp="1"' + (hal >= hl ? ' disabled' : '') + ' aria-label="' + t('Berikutnya') + '">' + ikon('kanan', 'k') + '</button></span>' : '') + '</div>';
    el.innerHTML = alat + tab + pag;
    el._rows = rows;
  }
  function uniq(rows, k) { var m = {}; rows.forEach(function (r) { var v = r[k]; (Array.isArray(v) ? v : [v]).forEach(function (x) { if (x !== '' && x != null) m[x] = 1; }); }); return Object.keys(m).sort(); }
  el.oninput = debounce(function (e) { if (e.target.matches('[data-tq]')) { st.q = e.target.value; st.hal = 1; var pos = e.target.selectionStart; gambar(); var i = $('[data-tq]', el); i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) { } } }, 160);
  el.onchange = function (e) { if (e.target.matches('[data-tf]')) { st.f[e.target.dataset.tf] = e.target.value; st.hal = 1; gambar(); } };
  el.onclick = function (e) {
    var th = e.target.closest('[data-tu]'), pg = e.target.closest('[data-tp]'), ex = e.target.closest('[data-tx]'), tr = e.target.closest('[data-tr]');
    if (th) { st.arah = st.urut === th.dataset.tu ? -st.arah : 1; st.urut = th.dataset.tu; gambar(); }
    else if (pg) { st.hal += +pg.dataset.tp; gambar(); }
    else if (ex) { var ks = kol.filter(function (c) { return !c.aksi && c.ekspor !== false; }), rows = el._rows.map(function (r) { return ks.map(function (c) { return c.nilai ? c.nilai(r) : r[c.k]; }); }); if (ex.dataset.tx === 'xlsx') Ekspor.xlsx(o.ekspor, ks.map(function (c) { return t(c.label); }), rows); else Ekspor.pdf(o.ekspor, ks.map(function (c) { return t(c.label); }), rows); }
    else if (tr && o.klik && !e.target.closest('button,a')) o.klik(el._rows[+tr.dataset.tr]);
  };
  gambar(); return { gambar: gambar };
}

/* ---------------- ekspor .xlsx (zip store, tanpa pustaka) & PDF (dialog cetak) ---------------- */
var Ekspor = {
  _crc: null,
  crc32: function (b) { var c, tb = this._crc; if (!tb) { tb = this._crc = []; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; } } var crc = -1; for (var i = 0; i < b.length; i++) crc = (crc >>> 8) ^ tb[(crc ^ b[i]) & 0xFF]; return (crc ^ -1) >>> 0; },
  zip: function (files) {
    var enc = new TextEncoder(), parts = [], pusat = [], off = 0;
    var u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
    files.forEach(function (f) {
      var nm = enc.encode(f.nama), data = enc.encode(f.isi), crc = Ekspor.crc32(data);
      var lok = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(nm.length), u16(0));
      parts.push(new Uint8Array(lok), nm, data);
      pusat.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += lok.length + nm.length + data.length;
    });
    var szPusat = pusat.reduce(function (a, p) { return a + p.length; }, 0);
    return new Blob(parts.concat(pusat, [new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(szPusat), u32(off), u16(0)))]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  },
  xlsx: function (judul, kepala, rows) {
    var x = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); };
    var kolom = function (i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    var sel = function (v, r, c, gaya) { var ref = kolom(c) + r; if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + (gaya ? ' s="1"' : '') + '><v>' + v + '</v></c>'; return '<c r="' + ref + '" t="inlineStr"' + (gaya ? ' s="1"' : '') + '><is><t xml:space="preserve">' + x(Array.isArray(v) ? v.join(', ') : v) + '</t></is></c>'; };
    var baris = ['<row r="1">' + kepala.map(function (h, c) { return sel(h, 1, c, true); }).join('') + '</row>'].concat(rows.map(function (r, i) { return '<row r="' + (i + 2) + '">' + r.map(function (v, c) { return sel(v, i + 2, c); }).join('') + '</row>'; }));
    var NS = 'http://schemas.openxmlformats.org', sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="' + NS + '/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + kepala.map(function (h, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + Math.min(48, Math.max(10, String(h).length + 4)) + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + baris.join('') + '</sheetData></worksheet>';
    var blob = this.zip([
      { nama: '[Content_Types].xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="' + NS + '/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { nama: '_rels/.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + NS + '/package/2006/relationships"><Relationship Id="rId1" Type="' + NS + '/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nama: 'xl/workbook.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="' + NS + '/spreadsheetml/2006/main" xmlns:r="' + NS + '/officeDocument/2006/relationships"><sheets><sheet name="' + x(String(judul).replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { nama: 'xl/_rels/workbook.xml.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + NS + '/package/2006/relationships"><Relationship Id="rId1" Type="' + NS + '/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + NS + '/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nama: 'xl/styles.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="' + NS + '/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFD93D"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>' },
      { nama: 'xl/worksheets/sheet1.xml', isi: sheet }]);
    unduhBlob(blob, String(judul).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') + '_' + new Date().toISOString().slice(0, 10) + '.xlsx');
    Toast.tampil(t('File Excel diunduh.'), 'sukses');
  },
  pdf: function (judul, kepala, rows) {
    Ekspor.cetakHTML(judul, '<h1>' + esc(judul) + '</h1><p class="meta">' + esc((Sesi.boot && Sesi.boot.setelan.NAMA_BIMBEL) || 'EduClass') + ' · ' + t('Dicetak') + ' ' + new Date().toLocaleString('id-ID') + ' · ' + rows.length + ' ' + t('data') + '</p><table><thead><tr>' + kepala.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + esc(Array.isArray(v) ? v.join(', ') : v == null ? '' : v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>');
  },
  cetakHTML: function (judul, isi, gayaTambahan) {
    var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    var d = f.contentWindow.document; d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(judul) + '</title><style>@page{size:A4;margin:14mm}body{font-family:Inter,Arial,sans-serif;font-size:11px;color:#000}h1{font-family:"Archivo Black",Arial Black,sans-serif;font-size:20px;margin:0 0 4px}.meta{margin:0 0 12px;color:#444}table{width:100%;border-collapse:collapse}th{background:#FFD93D;text-align:left;border:2px solid #000;padding:5px}td{border:1px solid #000;padding:5px;vertical-align:top}tr{page-break-inside:avoid}' + (gayaTambahan || '') + '</style></head><body>' + isi + '</body></html>');
    d.close(); setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { Toast.tampil(t('Gagal membuka dialog cetak.'), 'galat'); } setTimeout(function () { f.remove(); }, 60000); }, 350);
    Toast.tampil(t('Pilih "Simpan sebagai PDF" pada dialog cetak.'), 'info');
  }
};

/* ---------------- shell (sidebar, topbar, bottom bar) ---------------- */
var Shell = {
  terpasang: false,
  pasang: function () {
    var b = Sesi.boot, me = b.me, menu = b.menu, s = b.setelan || {};
    document.body.classList.remove('titik');
    var nav = function (kelas) { return '<nav class="nav ' + (kelas || '') + '" aria-label="' + t('Menu utama') + '">' + menu.filter(function (m) { return m.id !== 'profil'; }).map(function (m) { return '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ikon(m.ikon) + '<span>' + esc(t(m.label)) + '</span>' + Shell.badge(m.id) + '</a>'; }).join('') + '</nav>'; };
    document.getElementById('app').innerHTML = (MODE_DEMO ? '<div class="pita-demo">' + ikon('info', 'k') + '<span>' + t('MODE DEMO — data contoh tersimpan di browser ini saja.') + '</span><button type="button" data-aksi-shell="reset-demo">' + t('Reset data demo') + '</button></div>' : '') +
      '<div class="shell"><aside class="sidebar"><a class="logo" href="#/dashboard"><span class="kotak">' + ikon('cap', 'b') + '</span><span><b>EduClass</b><small>' + esc(s.NAMA_BIMBEL ? s.NAMA_BIMBEL.replace(/^EduClass\s*/, '') || 'Bimbel Studio' : 'Bimbel Studio') + '</small></span></a>' + nav() +
      '<div class="bawah kartu-term"><b>' + esc(s.TERM_LABEL || '') + '</b>' + esc(t(peranLabel(me.role))) + ' · v' + VERSI + '</div></aside>' +
      '<header class="topbar"><a class="logo" href="#/dashboard"><span class="kotak">' + ikon('cap') + '</span><span><b>EduClass</b></span></a>' +
      '<label class="kolom-cari cari">' + ikon('cari') + '<input type="search" id="cari-global" placeholder="' + t('Cari siswa, kelas, ujian, materi…') + '" aria-label="' + t('Pencarian') + '" autocomplete="off"></label>' +
      '<div class="kanan"><span class="rel"><button class="ikon-tbl" type="button" data-aksi-shell="bahasa" aria-label="' + t('Ganti bahasa') + '">' + (I18N.bahasa === 'en' ? 'EN' : 'ID') + '</button></span>' +
      '<span class="rel"><button class="ikon-tbl" type="button" data-aksi-shell="notif" aria-label="' + t('Pengumuman') + '">' + ikon('bell') + (b.badge.komunikasi ? '<span class="titik-merah">' + b.badge.komunikasi + '</span>' : '') + '</button></span>' +
      '<span class="rel"><button class="avatar ' + warna(me.nama) + '" type="button" data-aksi-shell="akun" aria-label="' + t('Akun') + '">' + esc(inisial(me.nama)) + '</button></span></div></header>' +
      '<main id="isi" tabindex="-1"></main>' +
      '<nav class="bottombar" aria-label="' + t('Navigasi bawah') + '">' + menu.filter(function (m) { return m.bawah; }).map(function (m) { return '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ikon(m.ikon) + '<span>' + esc(t(LABEL_PENDEK[m.id] || m.label)) + '</span>' + Shell.badge(m.id) + '</a>'; }).join('') + '<button type="button" data-aksi-shell="laci">' + ikon('menu') + '<span>' + t('Menu') + '</span></button></nav></div>';
    this.terpasang = true; this.ikat();
  },
  badge: function (id) { var n = Sesi.boot && Sesi.boot.badge ? Sesi.boot.badge[id] : 0; return n ? '<span class="titik-merah">' + n + '</span>' : ''; },
  tandaiMenu: function (id) { $$('[data-menu]').forEach(function (a) { var on = a.dataset.menu === id; a.classList.toggle('aktif', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); },
  statusJaringan: function (ok) { document.body.classList.toggle('luring', !ok); },
  tutupTarik: function () { $$('.tarik').forEach(function (x) { x.remove(); }); },
  ikat: function () {
    var app = document.getElementById('app'), cari = document.getElementById('cari-global');
    if (cari) cari.addEventListener('input', debounce(function () { Shell.cari(cari); }, 200));
    if (app._terikat) return; app._terikat = true;
    app.addEventListener('click', function (e) {
      var b = e.target.closest('[data-aksi-shell]'); if (!b) { if (!e.target.closest('.tarik')) Shell.tutupTarik(); return; }
      var a = b.dataset.aksiShell; e.stopPropagation(); var buka = b.parentNode.querySelector('.tarik'); Shell.tutupTarik(); if (buka) return;
      if (a === 'bahasa') { aturBahasa(I18N.bahasa === 'en' ? 'id' : 'en'); Shell.pasang(); Router.tampilkan(); }
      if (a === 'reset-demo') Modal.konfirmasi(t('Reset data demo?'), t('Semua perubahan Anda di mode demo dihapus dan data contoh dibuat ulang.')).then(function (y) { if (y) { Demo.reset(); Sesi.hapus(); location.hash = '#/masuk'; location.reload(); } });
      if (a === 'notif') Shell.tarikInfo(b);
      if (a === 'akun') Shell.tarikAkun(b);
      if (a === 'laci') Shell.laci();
    });
    ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) { app.addEventListener(ev, function (e) { var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return; var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id]; if (!d || !d.muat || Date.now() - (Shell._niat[id] || 0) < 30000) return; Shell._niat[id] = Date.now(); Data.prefetch(d.muat({}, []), true); }, { passive: true }); });
  },
  _niat: {},
  tarikInfo: function (b) {
    var w = document.createElement('div'); w.className = 'tarik'; w.innerHTML = '<div class="item" style="cursor:default;background:var(--kuning)"><b>' + t('Pengumuman') + '</b></div><div class="item">' + t('Memuat…') + '</div>'; b.parentNode.appendChild(w);
    Q('info.list', {}).then(function (d) { w.innerHTML = '<div class="item" style="cursor:default;background:var(--kuning)"><b>' + t('Pengumuman') + '</b></div>' + (d.rows.slice(0, 6).map(function (i) { return '<a class="item" href="#/komunikasi">' + ikon('bell') + '<span><b>' + esc(i.judul) + '</b><br><small class="redup">' + esc(String(i.isi).slice(0, 90)) + '</small><br><small>' + relatif(i.tanggal) + '</small></span></a>'; }).join('') || '<div class="item">' + t('Belum ada pengumuman.') + '</div>') + '<a class="item" href="#/komunikasi"><b>' + t('Lihat semua') + ' →</b></a>'; });
  },
  tarikAkun: function (b) {
    var me = Sesi.boot.me, w = document.createElement('div'); w.className = 'tarik';
    w.innerHTML = '<div class="item" style="cursor:default">' + avatar(me.nama, true) + '<span><b>' + esc(me.nama) + '</b><br><small>' + esc(me.email) + '</small><br>' + peran(me.role) + '</span></div><a class="item" href="#/profil">' + ikon('user') + t('Profil & kata sandi') + '</a><button class="item" type="button" data-keluar>' + ikon('keluar') + t('Keluar') + '</button>';
    $('[data-keluar]', w).onclick = function () { Sesi.keluar(); }; b.parentNode.appendChild(w);
  },
  laci: function () {
    var b = Sesi.boot, m = Modal.buka({ judul: t('Menu'), isi: '<nav class="nav">' + b.menu.map(function (x) { return '<a href="#/' + x.id + '" data-menu="' + x.id + '">' + ikon(x.ikon) + '<span>' + esc(t(x.label)) + '</span>' + Shell.badge(x.id) + '</a>'; }).join('') + '<a href="#/masuk" data-keluar>' + ikon('keluar') + '<span>' + t('Keluar') + '</span></a></nav><p class="redup kecil-teks">' + esc(b.setelan.NAMA_BIMBEL) + ' · ' + esc(t(peranLabel(b.me.role))) + ' · v' + VERSI + '</p>', kaki: false });
    m.el.addEventListener('click', function (e) { var a = e.target.closest('a'); if (!a) return; if (a.hasAttribute('data-keluar')) { e.preventDefault(); m.tutup(); Sesi.keluar(); } else m.tutup(); });
  },
  cari: function (inp) {
    Shell.tutupTarik(); var q = inp.value.trim().toLowerCase(); if (q.length < 2) return;
    var r = Sesi.peran(), w = document.createElement('div'); w.className = 'tarik'; w.style.left = '0'; w.style.right = 'auto'; inp.closest('.topbar').querySelector('.cari').style.position = 'relative'; inp.parentNode.appendChild(w);
    var tugas = [['ujian.list', {}]]; if (r !== 'siswa' && r !== 'ortu') tugas.push(['siswa.list', {}]); if (r !== 'ortu') tugas.push(['materi.list', {}]); if (r === 'admin' || r === 'tutor') tugas.push(['kelas.list', {}]);
    Promise.all(tugas.map(function (x) { return Q(x[0], x[1]).catch(function () { return null; }); })).then(function (h) {
      var hasil = [];
      (h[0] && h[0].rows || []).filter(function (u) { return (u.judul + ' ' + u.mapel).toLowerCase().indexOf(q) >= 0; }).slice(0, 4).forEach(function (u) { hasil.push('<a class="item" href="' + (r === 'siswa' ? '#/asesmen' : '#/hasil/' + u.id_ujian) + '">' + ikon('clip') + '<span><b>' + esc(u.judul) + '</b><br><small>' + esc(u.nama_kelas) + '</small></span></a>'); });
      tugas.forEach(function (x, i) { if (!h[i]) return;
        if (x[0] === 'siswa.list') h[i].rows.filter(function (s) { return s.nama.toLowerCase().indexOf(q) >= 0; }).slice(0, 5).forEach(function (s) { hasil.push('<a class="item" href="#/siswa/d/' + s.id_siswa + '">' + avatar(s.nama, true) + '<span><b>' + esc(s.nama) + '</b><br><small>' + esc(s.kelas.join(', ')) + '</small></span></a>'); });
        if (x[0] === 'materi.list') h[i].playlist.filter(function (p) { return (p.judul + ' ' + p.mapel).toLowerCase().indexOf(q) >= 0; }).slice(0, 4).forEach(function (p) { hasil.push('<a class="item" href="#/belajar/p/' + p.id_playlist + '">' + ikon('video') + '<span><b>' + esc(p.judul) + '</b><br><small>' + esc(p.mapel) + '</small></span></a>'); });
        if (x[0] === 'kelas.list') h[i].rows.filter(function (k) { return k.nama_kelas.toLowerCase().indexOf(q) >= 0; }).slice(0, 3).forEach(function (k) { hasil.push('<a class="item" href="#/kelas/' + k.id_kelas + '">' + ikon('users') + '<span><b>' + esc(k.nama_kelas) + '</b><br><small>' + esc(k.tutor) + '</small></span></a>'); });
      });
      w.innerHTML = hasil.join('') || '<div class="item">' + t('Tidak ditemukan.') + '</div>';
      w.onclick = function (e) { if (e.target.closest('a')) { inp.value = ''; Shell.tutupTarik(); } };
    });
  }
};
var LABEL_PENDEK = { dashboard: 'Beranda', belajar: 'Belajar', asesmen: 'Ujian', siswa: 'Siswa', peringkat: 'Peringkat', keuangan: 'Keuangan', komunikasi: 'Info', pengguna: 'Pengguna', pengaturan: 'Setelan', profil: 'Profil' };
function peranLabel(r) { return { admin: 'Admin', tutor: 'Tutor', siswa: 'Siswa', ortu: 'Orang Tua' }[r] || r; }

/* ---------------- router ---------------- */
var Halaman = {};
var Router = {
  seq: 0, kini: null,
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () {
    var h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?'), jalur = i >= 0 ? h.slice(0, i) : h, qs = i >= 0 ? h.slice(i + 1) : '', q = {};
    qs.split('&').forEach(function (kv) { if (!kv) return; var a = kv.split('='); q[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); });
    var bag = jalur.split('/').filter(Boolean).map(decodeURIComponent); return { id: bag[0] || '', args: bag.slice(1), q: q };
  },
  pergi: function (h) { if (location.hash === h) this.tampilkan(); else location.hash = h; },
  bolehBuka: function (id) { if (!Sesi.boot) return false; var d = Halaman[id]; if (d && d.peran) return d.peran.indexOf(Sesi.peran()) >= 0; return Sesi.boot.menu.some(function (m) { return m.id === id; }); },
  tampilkan: function (diam) {
    var r = this.parse(), def = Halaman[r.id];
    if (def && def.publik) return this._render(r, def, diam);
    if (!Sesi.token) { if (r.id !== 'masuk') { location.replace('#/masuk'); return; } return this._render(r, Halaman.masuk, diam); }
    if (r.id === 'masuk' || !r.id) { location.replace('#/dashboard'); return; }
    if (!Shell.terpasang) Shell.pasang();
    document.body.classList.toggle('mode-ujian', !!(def && def.layarPenuh));
    if (!def) return this._galat(r, t('Halaman tidak ditemukan.'));
    if (!this.bolehBuka(r.id)) return this._galat(r, t('Anda tidak punya akses ke halaman ini.'));
    Shell.tandaiMenu(def.menu || r.id); this._render(r, def, diam);
  },
  _wadah: function () { return document.getElementById('isi') || document.getElementById('app'); },
  _render: function (r, def, diam) {
    var seq = ++this.seq, self = this, isi = this._wadah(), wadah = document.createElement('div'), nanti = [], gulir = diam ? window.scrollY : 0;
    wadah.className = 'isi-hal'; this.kini = r;
    var ctx = { el: wadah, q: r.q, args: r.args, id: r.id, basi: function () { return seq !== self.seq; }, nanti: function (fn) { nanti.push(fn); },
      st: HST[r.id] = HST[r.id] || {}, data: function () { return Promise.all((def.muat ? def.muat(r.q, r.args) : []).map(function (x) { return Q(x[0], x[1]); })); },
      aksi: function (peta) { wadah.addEventListener('click', function (e) { var b = e.target.closest('[data-aksi]'); if (!b || !wadah.contains(b)) return; var f = peta[b.dataset.aksi]; if (f) { e.preventDefault(); f(b.dataset, b, e); } }); } };
    document.title = t(def.judul || 'EduClass') + ' · EduClass';
    var selesai = false, tk = diam ? null : setTimeout(function () { if (!selesai && !ctx.basi()) { isi.innerHTML = kerangka(def.kerangka); } }, 90);
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      selesai = true; clearTimeout(tk); if (ctx.basi()) return;
      isi.classList.remove('memuat-ulang'); if (diam) wadah.style.animation = 'none';
      isi.replaceChildren(wadah); window.scrollTo(0, gulir); if (!diam && isi.focus && window.innerWidth > 767) isi.focus({ preventScroll: true });
      nanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    }).catch(function (er) { selesai = true; clearTimeout(tk); if (ctx.basi()) return; isi.classList.remove('memuat-ulang'); self._galat(r, er.message || String(er), true); console.error(er); });
  },
  _galat: function (r, pesan, ulang) { this.seq++; var isi = this._wadah(); isi.classList.remove('memuat-ulang'); isi.innerHTML = '<div class="kartu-galat">' + ikon('awas', 'b') + '<h2>' + t('Oops!') + '</h2><p>' + esc(pesan) + '</p><div class="baris-tbl">' + (ulang ? '<button class="tbl utama" onclick="Router.muatUlang(true)">' + ikon('segar') + t('Coba lagi') + '</button>' : '') + '<a class="tbl" href="#/dashboard">' + t('Ke Dashboard') + '</a></div></div>'; },
  segarkanDiam: debounce(function () { if (Router.kini && !document.querySelector('.modal-latar') && !(Halaman[Router.kini.id] || {}).layarPenuh) Router.tampilkan(true); }, 120),
  muatUlang: function (paksa) { var isi = document.getElementById('isi'); if (isi) isi.classList.add('memuat-ulang'); if (paksa) Object.keys(Data.c).forEach(function (k) { Data.c[k].tulis = true; }); this.tampilkan(true); }
};
window.addEventListener('hashchange', function () { Shell.tutupTarik(); Router.tampilkan(); });

/* polling adaptif ringan: hanya saat tab terlihat */
var Polling = { terakhirAktif: Date.now(), mulai: function () {
  ['click', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, function () { Polling.terakhirAktif = Date.now(); }, { passive: true }); });
  var tik = function () { var diam = Date.now() - Polling.terakhirAktif > 120000; setTimeout(tik, diam ? 180000 : 60000); if (document.hidden || !Sesi.token || !Sesi.boot) return; API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b.badge) !== hashData(Sesi.boot.badge)) { Sesi.terapkanBoot(b); Shell.pasang(); Shell.tandaiMenu((Router.kini || {}).id); Router.tampilkan(true); } }).catch(function () { }); };
  setTimeout(tik, 60000);
} };

/* ---------------- boot aplikasi ---------------- */
function mulaiAplikasi() {
  if (!document.getElementById('app')) return;
  var lanjut = function () {
    Sesi.muat();
    var r = Router.parse(), bootLama = Sesi.token ? Sesi.bootTersimpan() : null;
    if (Halaman[r.id] && Halaman[r.id].publik) { Router.tampilkan(); return; }
    if (Sesi.token && bootLama) {
      Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Router.tampilkan();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); Shell.pasang(); Router.tampilkan(true); } }).catch(function () { });
      prefetchPeran();
    } else if (Sesi.token) {
      document.getElementById('app').innerHTML = '<main id="isi">' + kerangka() + '</main>';
      Sesi.muatBoot().then(function () { Shell.terpasang = false; Router.tampilkan(); prefetchPeran(); }, function (er) { if (er.code !== 'AUTH_REQUIRED') { Sesi.hapus(); Toast.tampil(er.message, 'galat'); } Router.pergi('#/masuk'); });
    } else { API.hangatkan('masuk'); Router.tampilkan(); }
    Polling.mulai();
  };
  if (MODE_DEMO) Demo.siapkan().then(lanjut, function (e) { document.getElementById('app').innerHTML = '<div class="kartu-galat" style="margin:20px">' + esc(e.message) + '</div>'; }); else lanjut();
}
function prefetchPeran() {
  if (!Sesi.boot) return; var daftar = [];
  Sesi.boot.menu.filter(function (m) { return m.bawah; }).slice(0, 5).forEach(function (m) { var d = Halaman[m.id]; if (d && d.muat) daftar = daftar.concat(d.muat({}, [])); });
  Data.prefetch(daftar);
}
if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
window.addEventListener('pagehide', function () { Data.simpanSesiSegera(); });
var promptPasang = null; window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); promptPasang = e; document.body.classList.add('bisa-pasang'); });
document.addEventListener('DOMContentLoaded', mulaiAplikasi);
