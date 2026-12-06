/* =====================================================================
 * EduClass — logika/notif.js  (= Logika_Notif.gs)
 * Pola gas-notifikasi-wa-crm: antrean non-blocking (transaksi hanya menulis
 * baris AntrianNotif), saklar 2 lapis (kanal + matriks kejadian), Fonnte & email
 * dikirim DI LUAR lock (klaim → kirim → catat), blast ber-batch dengan jeda,
 * CRM kontak (sinkron, tag, opt-out, cek nomor WA, riwayat interaksi).
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {}; CC.def = CC.def || function (n, o) { CC.A[n] = o; }; CC.SEMUA = CC.SEMUA || ['admin', 'tutor', 'siswa', 'ortu']; CC.STAF = CC.STAF || ['admin', 'tutor'];

CC.NOTIF_EVENTS = {
  AKUN_DIBUAT: { label: 'Akun pengguna dibuat', wa: true, email: true, subjek: 'Akun EduClass Anda aktif', pesan: 'Halo {nama},\nAkun EduClass Anda sudah aktif. Masuk di {link} dengan email *{email}*. Kata sandi awal diberikan langsung oleh admin.\n— {bimbel}' },
  UJIAN_TERBIT: { label: 'Ujian baru diterbitkan', wa: true, email: false, subjek: 'Ujian baru: {judul}', pesan: 'Halo {nama},\nUjian *{judul}* ({mapel}, {durasi} menit) dibuka {buka} s.d. {tutup} WIB. Semangat!\n— {bimbel}' },
  HASIL_UJIAN: { label: 'Nilai ujian keluar', wa: true, email: true, subjek: 'Nilai {judul}', pesan: 'Halo {nama},\nNilai *{siswa}* untuk ujian *{judul}*: *{skor}*. Lihat detail di {link}\n— {bimbel}' },
  TAGIHAN_TERBIT: { label: 'Tagihan terbit', wa: true, email: true, subjek: 'Tagihan {siswa}', pesan: 'Halo {nama},\nTagihan *{daftar}* untuk {siswa} sebesar *{total}* telah terbit. Jatuh tempo: {jatuhTempo}. Bayar & unggah bukti di {link}\n— {bimbel}' },
  BUKTI_MASUK: { label: 'Bukti bayar masuk (ke admin)', wa: true, email: true, subjek: 'Bukti bayar baru: {siswa}', pesan: 'Bukti bayar baru dari *{siswa}* sebesar *{total}* ({daftar}). Cek menu Keuangan → Verifikasi.' },
  PEMBAYARAN_VERIFIKASI: { label: 'Pembayaran diverifikasi / ditolak', wa: true, email: true, subjek: 'Status pembayaran {siswa}', pesan: 'Halo {nama},\nPembayaran {daftar} untuk {siswa}: *{status}*. {catatan} {kwitansi}\n— {bimbel}' },
  PENGINGAT_TAGIHAN: { label: 'Pengingat jatuh tempo (H-3 & H-0)', wa: true, email: false, subjek: 'Pengingat tagihan {siswa}', pesan: 'Halo {nama},\nPengingat: tagihan *{nama_tagihan}* ({siswa}) sebesar *{jumlah}* jatuh tempo {jatuhTempo}. Abaikan bila sudah membayar.\n— {bimbel}' },
  PENGUMUMAN: { label: 'Pengumuman baru', wa: true, email: true, subjek: '{judul}', pesan: '*{judul}*\n{isi}\n— {bimbel}' }
};
CC.matriksNotif = function () {
  var simpan = CC.json(CC.setelan('NOTIF_MATRIKS'), {}), out = {};
  Object.keys(CC.NOTIF_EVENTS).forEach(function (k) { out[k] = Object.assign({}, CC.NOTIF_EVENTS[k], simpan[k] || {}); }); return out;
};
CC.isiTemplate = function (t, v) { return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? String(v[k]) : ''; }).replace(/[ \t]+\n/g, '\n').trim(); };
CC.penerimaSiswa = function (idSiswa, denganWali) {
  var s = CC.env.db.get('Siswa', idSiswa); if (!s) return [];
  var u = CC.env.db.get('Users', s.id_user) || {}, out = [{ nama: s.nama, hp: s.hp || u.hp, email: u.email }];
  if (denganWali && s.id_orang_tua) { var o = CC.env.db.get('Users', s.id_orang_tua); if (o && o.status === 'aktif') out.push({ nama: o.nama, hp: o.hp, email: o.email }); }
  return out;
};
/* Hook transaksi: hanya MENULIS baris antrean (1 setValues saat flush). Tidak pernah melempar galat. */
CC.antreNotif = function (event, daftar, blastId) {
  try {
    var wa = CC.setelan('NOTIF_WA_AKTIF') === 'on', em = CC.setelan('NOTIF_EMAIL_AKTIF') === 'on', m = blastId ? { wa: true, email: false, pesan: event } : CC.matriksNotif()[event];
    if ((!wa && !em) || !m || (!m.wa && !m.email)) return 0;
    var dasar = { bimbel: CC.setelan('NAMA_BIMBEL'), link: CC.setelan('APP_URL') }, now = CC.sekarang(), rows = [];
    (daftar || []).forEach(function (d) {
      var v = Object.assign({}, dasar, { nama: d.nama || 'Bapak/Ibu' }, d.vars || {}), base = { event: blastId ? 'BLAST' : event, ref_id: d.ref || '', blast_id: blastId || '', status: 'Antri', percobaan: 0, respon: '', dibuat: now, dikirim: '', nama: d.nama || '' };
      if (wa && m.wa && CC.hpValid(d.hp)) rows.push(Object.assign({ id_antrian: CC.id('ANT'), kanal: 'WA', tujuan: CC.hp62(d.hp), subjek: '', pesan: CC.isiTemplate(m.pesan, v) }, base));
      if (em && m.email && CC.emailValid(d.email)) rows.push(Object.assign({ id_antrian: CC.id('ANT'), kanal: 'EMAIL', tujuan: String(d.email).trim(), subjek: CC.isiTemplate(m.subjek, v), pesan: CC.isiTemplate(m.pesan, v) }, base));
    });
    if (!rows.length) return 0;
    CC.env.db.insert('AntrianNotif', rows); CC.env.setProp('ANTRIAN_ADA', '1'); CC.env.nq(rows.length);
    return rows.length;
  } catch (e) { try { console.error('antreNotif: ' + e.message); } catch (x) { } return 0; }
};

/* Proses antrean: klaim (lock) → kirim (tanpa lock) → catat hasil (lock). */
CC.prosesAntrean = function (maks, termasukBlast) {
  if (CC.env.prop('ANTRIAN_ADA', '0') !== '1' && !termasukBlast) return { dikirim: 0 };
  var basi = CC.kini() - 10 * 60e3;
  var klaim = CC.env.lock(function () {
    var ambil = [], adaSisa = false, aktifBlast = {};
    CC.semua('BlastWA').forEach(function (b) { if (b.status === 'Berjalan') aktifBlast[b.id_blast] = b; });
    CC.semua('AntrianNotif').forEach(function (r) {
      if (r.status === 'Proses' && CC.ms(r.dibuat) < basi && CC.num(r.percobaan) < 3) CC.env.db.update('AntrianNotif', r.id_antrian, { status: 'Antri' });
      if (r.status !== 'Antri') return;
      if (r.blast_id && (!termasukBlast || !aktifBlast[r.blast_id])) { if (r.blast_id && aktifBlast[r.blast_id]) adaSisa = true; return; }
      if (ambil.length >= maks) { adaSisa = true; return; }
      ambil.push({ id_antrian: r.id_antrian, kanal: r.kanal, tujuan: r.tujuan, subjek: r.subjek, pesan: r.pesan, blast_id: r.blast_id, percobaan: CC.num(r.percobaan) + 1, ref_id: r.ref_id, nama: r.nama });
      CC.env.db.update('AntrianNotif', r.id_antrian, { status: 'Proses', percobaan: CC.num(r.percobaan) + 1 });
    });
    if (!ambil.length && !adaSisa) CC.env.setProp('ANTRIAN_ADA', '0');
    return ambil;
  });
  if (!klaim.length) return { dikirim: 0 };
  var jeda = klaim.some(function (k) { return k.blast_id; }) ? Math.max(2, CC.num(CC.setelan('BLAST_JEDA')) || 5) : 0;
  var hasil = CC.env.kirim(klaim, { jeda: jeda });
  CC.env.lock(function () {
    var now = CC.sekarang(), kontak = {}, blast = {};
    CC.semua('CRM_Kontak').forEach(function (k) { if (k.no_wa) kontak['WA|' + CC.hp62(k.no_wa)] = k; if (k.email) kontak['EMAIL|' + String(k.email).toLowerCase()] = k; });
    var interaksi = [];
    klaim.forEach(function (k, i) {
      var h = hasil[i] || { ok: false, respon: 'tanpa respon' }, gagalAkhir = !h.ok && k.percobaan >= 3;
      CC.env.db.update('AntrianNotif', k.id_antrian, { status: h.ok ? 'Terkirim' : gagalAkhir ? 'Gagal' : 'Antri', respon: String(h.respon || '').slice(0, 300), dikirim: h.ok ? now : '' });
      if (k.blast_id && (h.ok || gagalAkhir)) { var b = blast[k.blast_id] = blast[k.blast_id] || { ok: 0, gagal: 0 }; if (h.ok) b.ok++; else b.gagal++; }
      var kt = kontak[k.kanal + '|' + String(k.tujuan).toLowerCase()];
      if (kt && h.ok) { CC.env.db.update('CRM_Kontak', kt.id_kontak, { jumlah_pesan: CC.num(kt.jumlah_pesan) + 1, terakhir_dihubungi: now }); interaksi.push({ id_interaksi: CC.id('INT'), id_kontak: kt.id_kontak, kanal: k.kanal, arah: 'Keluar', ringkasan: (k.subjek || k.pesan).slice(0, 120), ref_id: k.blast_id || k.ref_id, oleh: 'Sistem', tanggal: now }); }
    });
    if (interaksi.length) CC.env.db.insert('CRM_Interaksi', interaksi);
    Object.keys(blast).forEach(function (id) {
      var b = CC.env.db.get('BlastWA', id); if (!b) return; var ok = CC.num(b.terkirim) + blast[id].ok, gg = CC.num(b.gagal) + blast[id].gagal;
      CC.env.db.update('BlastWA', id, { terkirim: ok, gagal: gg, status: ok + gg >= CC.num(b.total) ? 'Selesai' : b.status, selesai: ok + gg >= CC.num(b.total) ? now : '' });
    });
    CC.env.setProp('ANTRIAN_ADA', '1');
  });
  return { dikirim: hasil.filter(function (h) { return h && h.ok; }).length, total: klaim.length };
};

/* ---------------- notifikasi: setelan & antrean (admin) ---------------- */
CC.def('notif.kuras', { roles: CC.SEMUA, tulis: true, tanpaKunci: true, fn: function () { return CC.prosesAntrean(10, false); } });

CC.def('notif.setelan', { roles: ['admin'], fn: function () {
  var tok = CC.env.prop('FONNTE_TOKEN', '');
  return { waAktif: CC.setelan('NOTIF_WA_AKTIF') === 'on', emailAktif: CC.setelan('NOTIF_EMAIL_AKTIF') === 'on', matriks: CC.matriksNotif(), bawaan: CC.NOTIF_EVENTS, token: { ada: !!tok, tersamar: tok ? (tok.length <= 8 ? '••••••' : tok.slice(0, 4) + '••••••' + tok.slice(-3)) : '' }, kuotaEmail: CC.env.kuotaEmail(), hpAdmin: CC.setelan('HP_ADMIN'), emailAdmin: CC.setelan('EMAIL_ADMIN'), batch: CC.num(CC.setelan('BLAST_BATCH')), jeda: CC.num(CC.setelan('BLAST_JEDA')) };
} });

CC.def('notif.simpan', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  CC.aturSetelan('NOTIF_WA_AKTIF', p.waAktif ? 'on' : 'off'); CC.aturSetelan('NOTIF_EMAIL_AKTIF', p.emailAktif ? 'on' : 'off');
  if (p.matriks) { var m = {}; Object.keys(CC.NOTIF_EVENTS).forEach(function (k) { var x = p.matriks[k]; if (x) m[k] = { wa: !!x.wa, email: !!x.email, pesan: CC.teks(x.pesan, 1000) || CC.NOTIF_EVENTS[k].pesan, subjek: CC.teks(x.subjek, 150) || CC.NOTIF_EVENTS[k].subjek }; }); CC.aturSetelan('NOTIF_MATRIKS', JSON.stringify(m)); }
  if (p.hpAdmin !== undefined) { if (p.hpAdmin && !CC.hpValid(p.hpAdmin)) throw CC.galat('VALIDATION', 'Nomor HP admin tidak valid.', { hpAdmin: 'Format 08…' }); CC.aturSetelan('HP_ADMIN', p.hpAdmin ? CC.hp08(p.hpAdmin) : ''); }
  if (p.emailAdmin !== undefined) CC.aturSetelan('EMAIL_ADMIN', CC.teks(p.emailAdmin, 120));
  if (p.batch) CC.aturSetelan('BLAST_BATCH', String([10, 20, 50].indexOf(CC.num(p.batch)) >= 0 ? CC.num(p.batch) : 20));
  if (p.jeda) CC.aturSetelan('BLAST_JEDA', String(Math.min(30, Math.max(3, CC.num(p.jeda)))));
  CC.log(ctx, 'ubah_setelan_notif', 'Pengaturan', { wa: p.waAktif, email: p.emailAktif });
  return { pesan: 'Setelan notifikasi disimpan.' };
} });

CC.RAHASIA_BOLEH = ['FONNTE_TOKEN', 'GOOGLE_CLIENT_ID'];
CC.def('rahasia.simpan', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  if (CC.RAHASIA_BOLEH.indexOf(p.kunci) < 0) throw CC.galat('FORBIDDEN', 'Kunci tidak diizinkan.');
  var v = String(p.nilai == null ? '' : p.nilai).trim(); if (!v) return { pesan: 'Tidak ada perubahan.' };
  if (p.kunci === 'GOOGLE_CLIENT_ID' && v !== '__HAPUS__' && !/\.apps\.googleusercontent\.com$/.test(v)) throw CC.galat('VALIDATION', 'Client ID harus berakhiran .apps.googleusercontent.com', { nilai: 'Format salah' });
  if (v === '__HAPUS__') CC.env.delProp(p.kunci); else CC.env.setProp(p.kunci, v);
  CC.log(ctx, v === '__HAPUS__' ? 'hapus_rahasia' : 'simpan_rahasia', 'ScriptProperties', p.kunci);
  return { pesan: p.kunci + (v === '__HAPUS__' ? ' dihapus.' : ' disimpan dengan aman di Script Properties.') };
} });

CC.def('notif.tes', { roles: ['admin'], tulis: true, tanpaKunci: true, fn: function (ctx, p) {
  var kanal = p.kanal === 'EMAIL' ? 'EMAIL' : 'WA', t = CC.teks(p.tujuan);
  if (kanal === 'WA' && !CC.hpValid(t)) throw CC.galat('VALIDATION', 'Nomor WA tidak valid.', { tujuan: 'Format 08…' });
  if (kanal === 'EMAIL' && !CC.emailValid(t)) throw CC.galat('VALIDATION', 'Email tidak valid.', { tujuan: 'Format email' });
  if (kanal === 'WA' && !CC.env.prop('FONNTE_TOKEN', '') && CC.env.mode !== 'demo') throw CC.galat('VALIDATION', 'Token Fonnte belum disimpan.');
  var h = CC.env.kirim([{ kanal: kanal, tujuan: kanal === 'WA' ? CC.hp62(t) : t, subjek: 'Tes notifikasi ' + CC.setelan('NAMA_BIMBEL'), pesan: 'Tes notifikasi EduClass berhasil ✅ (' + CC.sekarang() + ' WIB)' }], { jeda: 0 })[0];
  CC.env.lock(function () { CC.log(ctx, 'tes_notif', kanal, t + ': ' + (h.ok ? 'ok' : 'gagal')); });
  if (!h.ok) throw CC.galat('KIRIM_GAGAL', 'Gagal mengirim: ' + h.respon);
  return { pesan: 'Pesan tes terkirim ke ' + t + '.' };
} });

CC.def('notif.antrean', { roles: ['admin'], fn: function (ctx, p) {
  var rows = CC.semua('AntrianNotif'), hit = { Antri: 0, Proses: 0, Terkirim: 0, Gagal: 0, Batal: 0 };
  rows.forEach(function (r) { hit[r.status] = (hit[r.status] || 0) + 1; });
  return { hitung: hit, rows: rows.filter(function (r) { return !p.status || r.status === p.status; }).slice(-300).reverse().map(function (r) { return { id_antrian: r.id_antrian, kanal: r.kanal, tujuan: r.tujuan, nama: r.nama, event: r.event, status: r.status, percobaan: CC.num(r.percobaan), respon: r.respon, dibuat: r.dibuat, dikirim: r.dikirim, pesan: String(r.pesan).slice(0, 160) }; }) };
} });

CC.def('notif.ulang', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var n = 0; (p.ids || []).forEach(function (id) { var r = CC.env.db.get('AntrianNotif', id); if (r && (r.status === 'Gagal' || r.status === 'Batal')) { CC.env.db.update('AntrianNotif', id, { status: 'Antri', percobaan: 0 }); n++; } });
  CC.env.setProp('ANTRIAN_ADA', '1'); CC.env.nq(n); CC.log(ctx, 'ulang_notif', 'AntrianNotif', n + ' pesan');
  return { pesan: n + ' pesan dimasukkan ulang ke antrean.' };
} });

/* ---------------- CRM KONTAK ---------------- */
CC.def('crm.list', { roles: ['admin'], fn: function () {
  var rows = CC.semua('CRM_Kontak').map(function (k) { return { id_kontak: k.id_kontak, nama: k.nama, email: k.email, no_wa: k.no_wa, segmen: k.segmen, sumber: k.sumber, tag: k.tag, status_wa: k.status_wa || 'Belum dicek', opt_out: k.opt_out === 'YA', catatan: k.catatan, jumlah_pesan: CC.num(k.jumlah_pesan), terakhir_dihubungi: k.terakhir_dihubungi, info: k.info }; });
  var seg = {}, tag = {}; rows.forEach(function (r) { seg[r.segmen] = (seg[r.segmen] || 0) + 1; String(r.tag || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean).forEach(function (t) { tag[t] = (tag[t] || 0) + 1; }); });
  return { rows: rows, segmen: seg, tag: tag };
} });

CC.def('crm.sinkron', { roles: ['admin'], tulis: true, fn: function (ctx) {
  var ada = {}, now = CC.sekarang(), baru = [], ubah = 0, km = CC.peta('Kelas', 'id_kelas'), sm = {};
  CC.semua('Siswa').forEach(function (s) { sm[s.id_user] = s; });
  CC.semua('CRM_Kontak').forEach(function (k) { if (k.ref_id) ada[k.ref_id] = k; });
  var seg = { siswa: 'Siswa', ortu: 'Orang Tua', tutor: 'Tutor', admin: 'Admin' };
  CC.semua('Users').forEach(function (u) {
    if (u.role === 'admin') return;
    var info = ''; if (sm[u.id_user]) info = CC.kelasSiswa(sm[u.id_user].id_siswa).map(function (k) { return km[k] ? km[k].nama_kelas : k; }).join(', ');
    var data = { nama: u.nama, email: u.email, no_wa: u.hp ? CC.hp08(u.hp) : (sm[u.id_user] ? CC.hp08(sm[u.id_user].hp) : ''), segmen: seg[u.role], sumber: 'Users', info: (u.status === 'aktif' ? '' : '[nonaktif] ') + info, diperbarui: now };
    var k = ada[u.id_user];
    if (k) { if (k.nama !== data.nama || k.email !== data.email || k.no_wa !== data.no_wa || k.info !== data.info) { if (k.no_wa !== data.no_wa) { data.status_wa = ''; } CC.env.db.update('CRM_Kontak', k.id_kontak, data); ubah++; } }
    else baru.push(Object.assign({ id_kontak: CC.id('KTK'), ref_id: u.id_user, tag: '', status_wa: '', cek_wa: '', opt_out: 'TIDAK', catatan: '', jumlah_pesan: 0, terakhir_dihubungi: '', dibuat: now }, data));
  });
  if (baru.length) CC.env.db.insert('CRM_Kontak', baru);
  CC.log(ctx, 'sinkron_crm', 'CRM_Kontak', { baru: baru.length, ubah: ubah });
  return { pesan: 'Sinkron selesai: ' + baru.length + ' kontak baru, ' + ubah + ' diperbarui. Tag, catatan & opt-out tidak diubah.' };
} });

CC.def('crm.simpan', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var db = CC.env.db, f = {};
  if (p.no_wa && !CC.hpValid(p.no_wa)) f.no_wa = 'Format 08…'; if (p.email && !CC.emailValid(p.email)) f.email = 'Format email';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian kontak.', f);
  var b = { tag: CC.teks(p.tag, 200), catatan: CC.teks(p.catatan, 500), opt_out: p.opt_out ? 'YA' : 'TIDAK', diperbarui: CC.sekarang() };
  if (p.id_kontak) { var k = db.get('CRM_Kontak', p.id_kontak); if (!k) throw CC.galat('NOT_FOUND', 'Kontak tidak ditemukan.'); if (k.sumber === 'Manual') Object.assign(b, { nama: CC.teks(p.nama, 80) || k.nama, no_wa: p.no_wa ? CC.hp08(p.no_wa) : k.no_wa, email: CC.teks(p.email) || k.email, segmen: CC.teks(p.segmen, 30) || k.segmen }); db.update('CRM_Kontak', k.id_kontak, b); }
  else { CC.wajib(p, ['nama']); db.insert('CRM_Kontak', [Object.assign({ id_kontak: CC.id('KTK'), nama: CC.teks(p.nama, 80), email: CC.teks(p.email), no_wa: p.no_wa ? CC.hp08(p.no_wa) : '', segmen: CC.teks(p.segmen, 30) || 'Calon Siswa', sumber: 'Manual', ref_id: '', status_wa: '', cek_wa: '', jumlah_pesan: 0, terakhir_dihubungi: '', info: '', dibuat: CC.sekarang() }, b)]); }
  CC.log(ctx, 'simpan_kontak', 'CRM_Kontak', p.id_kontak || p.nama); return { pesan: 'Kontak disimpan.' };
} });

CC.def('crm.interaksi', { roles: ['admin'], fn: function (ctx, p) {
  return { rows: CC.semua('CRM_Interaksi').filter(function (i) { return i.id_kontak === p.id_kontak; }).slice(-100).reverse() };
} });
CC.def('crm.catat', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  CC.wajib(p, ['id_kontak', 'ringkasan']); var k = CC.env.db.get('CRM_Kontak', p.id_kontak); if (!k) throw CC.galat('NOT_FOUND', 'Kontak tidak ditemukan.');
  var now = CC.sekarang(); CC.env.db.insert('CRM_Interaksi', [{ id_interaksi: CC.id('INT'), id_kontak: k.id_kontak, kanal: CC.teks(p.kanal, 20) || 'Telepon', arah: p.arah === 'Masuk' ? 'Masuk' : 'Keluar', ringkasan: CC.teks(p.ringkasan, 500), ref_id: '', oleh: ctx.u.n, tanggal: now }]);
  CC.env.db.update('CRM_Kontak', k.id_kontak, { terakhir_dihubungi: now }); CC.log(ctx, 'catat_interaksi', 'CRM_Interaksi', k.nama);
  return { pesan: 'Interaksi dicatat.' };
} });

CC.def('crm.cekWA', { roles: ['admin'], tulis: true, tanpaKunci: true, fn: function (ctx, p) {
  if (!CC.env.prop('FONNTE_TOKEN', '') && CC.env.mode !== 'demo') throw CC.galat('VALIDATION', 'Simpan token Fonnte dulu.');
  var kt = CC.semua('CRM_Kontak').filter(function (k) { return k.no_wa && CC.hpValid(k.no_wa) && (!p.ids || p.ids.indexOf(k.id_kontak) >= 0); }).slice(0, 50);
  if (!kt.length) return { pesan: 'Tidak ada nomor untuk dicek.' };
  var hasil = CC.env.cekWA(kt.map(function (k) { return CC.hp62(k.no_wa); }));
  CC.env.lock(function () { var now = CC.sekarang(); kt.forEach(function (k) { var v = hasil[CC.hp62(k.no_wa)]; if (v === undefined) return; CC.env.db.update('CRM_Kontak', k.id_kontak, { status_wa: v ? 'Terdaftar' : 'Tidak Terdaftar', cek_wa: now }); }); CC.log(ctx, 'cek_wa', 'CRM_Kontak', kt.length + ' nomor'); });
  return { pesan: kt.length + ' nomor dicek (maks. 50 per klik).' };
} });

/* ---------------- BLAST WA ---------------- */
CC.sasaranBlast = function (s) {
  s = s || {}; var seg = s.segmen || [], tag = CC.teks(s.tag).toLowerCase(), kls = s.id_kelas ? CC.siswaKelas(s.id_kelas) : null, uk = {};
  if (kls) CC.semua('Siswa').forEach(function (x) { if (kls.indexOf(x.id_siswa) >= 0) { uk[x.id_user] = 1; if (x.id_orang_tua) uk[x.id_orang_tua] = 1; } });
  return CC.semua('CRM_Kontak').filter(function (k) {
    if (k.opt_out === 'YA' || !CC.hpValid(k.no_wa) || k.status_wa === 'Tidak Terdaftar') return false;
    if (seg.length && seg.indexOf(k.segmen) < 0) return false; if (tag && String(k.tag).toLowerCase().split(',').map(function (t) { return t.trim(); }).indexOf(tag) < 0) return false;
    if (kls && !uk[k.ref_id]) return false; return true;
  });
};
CC.def('blast.list', { roles: ['admin'], fn: function () { return { rows: CC.semua('BlastWA').slice().reverse() }; } });
CC.def('blast.hitung', { roles: ['admin'], fn: function (ctx, p) { var k = CC.sasaranBlast(p.sasaran); return { jumlah: k.length, contoh: k.slice(0, 5).map(function (x) { return x.nama; }) }; } });
CC.def('blast.buat', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  CC.wajib(p, ['judul', 'pesan']);
  if (CC.setelan('NOTIF_WA_AKTIF') !== 'on') throw CC.galat('VALIDATION', 'Aktifkan saklar WhatsApp dulu di tab Setelan.');
  var kt = CC.sasaranBlast(p.sasaran); if (!kt.length) throw CC.galat('VALIDATION', 'Tidak ada kontak yang cocok (opt-out & nomor tidak valid otomatis dikecualikan).');
  if (kt.length > 1000) throw CC.galat('VALIDATION', 'Maksimal 1000 penerima per blast.');
  var id = CC.id('BLW'), batch = [10, 20, 50].indexOf(CC.num(p.batch)) >= 0 ? CC.num(p.batch) : CC.num(CC.setelan('BLAST_BATCH')) || 20;
  CC.env.db.insert('BlastWA', [{ id_blast: id, judul: CC.teks(p.judul, 100), pesan: CC.teks(p.pesan, 1500), sasaran: JSON.stringify(p.sasaran || {}), total: kt.length, terkirim: 0, gagal: 0, ukuran_batch: batch, jeda_detik: CC.num(CC.setelan('BLAST_JEDA')) || 5, status: 'Berjalan', oleh: ctx.u.n, tanggal: CC.sekarang(), selesai: '' }]);
  var n = CC.antreNotif(CC.teks(p.pesan, 1500), kt.map(function (k) { return { nama: k.nama, hp: k.no_wa, ref: k.id_kontak }; }), id);
  CC.log(ctx, 'buat_blast', 'BlastWA', { judul: p.judul, total: kt.length });
  return { id_blast: id, pesan: 'Blast dijadwalkan ke ' + n + ' kontak. Dikirim ' + batch + ' pesan/menit dengan jeda acak oleh pemicu.' };
} });
CC.def('blast.hentikan', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var b = CC.env.db.get('BlastWA', p.id_blast); if (!b) throw CC.galat('NOT_FOUND', 'Blast tidak ditemukan.');
  var n = 0; CC.semua('AntrianNotif').forEach(function (r) { if (r.blast_id === b.id_blast && r.status === 'Antri') { CC.env.db.update('AntrianNotif', r.id_antrian, { status: 'Batal' }); n++; } });
  CC.env.db.update('BlastWA', b.id_blast, { status: 'Dihentikan', selesai: CC.sekarang() }); CC.log(ctx, 'hentikan_blast', 'BlastWA', b.judul);
  return { pesan: 'Blast dihentikan. ' + n + ' pesan dibatalkan.' };
} });
