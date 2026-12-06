/* =====================================================================
 * EduClass — logika/tagihan.js  (= Logika_Tagihan.gs)
 * Pola gas-tagihan-pembayaran: 1 baris = 1 siswa × 1 kode tagihan,
 * terbit banyak bulan sekali klik, 1 bukti untuk banyak tagihan (grup_bayar),
 * verifikasi semua-atau-tidak, kwitansi bernomor + QR HMAC, potongan/beasiswa,
 * batal terbit aman, pengingat H-3 & H-0.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {}; CC.def = CC.def || function (n, o) { CC.A[n] = o; }; CC.SEMUA = CC.SEMUA || ['admin', 'tutor', 'siswa', 'ortu']; CC.STAF = CC.STAF || ['admin', 'tutor'];

CC.tampilTagihan = function (t) {
  var st = t.status_bayar; if ((st === 'Belum Bayar') && t.jatuh_tempo && t.jatuh_tempo < CC.hariIni()) st = 'Terlambat';
  return { id_tagihan: t.id_tagihan, id_siswa: t.id_siswa, jenis: t.jenis, periode: t.periode, kode_tagihan: t.kode_tagihan, nama_tagihan: t.nama_tagihan, jumlah_asal: CC.num(t.jumlah_asal), potongan: CC.num(t.potongan), nominal: CC.num(t.nominal), alasan_potongan: t.alasan_potongan, jatuh_tempo: t.jatuh_tempo, status: st, tanggal_terbit: t.tanggal_terbit, tanggal_lunas: t.tanggal_lunas, keterangan: t.keterangan };
};
CC.belumLunas = function (st) { return st === 'Belum Bayar' || st === 'Terlambat'; };
CC.hargaBulanan = function (idSiswa) {
  var km = CC.peta('Kelas', 'id_kelas'), pg = CC.peta('Program', 'id_program'), seen = {}, total = 0, nama = [];
  CC.kelasSiswa(idSiswa).forEach(function (k) { var pid = km[k] && km[k].id_program; if (!pid || seen[pid] || !pg[pid]) return; seen[pid] = 1; total += CC.num(pg[pid].biaya); nama.push(pg[pid].nama_paket); });
  return { total: total, program: nama };
};
CC.potonganUntuk = function (idSiswa, jenis, kode, jumlah) {
  var terbaik = { potongan: 0, alasan: '' }, bln = jenis === 'Bulanan' ? kode : CC.fmt(CC.env.now(), 'bln');
  CC.semua('Potongan').forEach(function (p) {
    if (p.id_siswa !== idSiswa || p.aktif !== 'Y') return;
    var b = p.berlaku || 'Semua'; if (!(b === 'Semua' || b === jenis || b === 'KODE:' + kode)) return;
    if (p.mulai && bln < p.mulai) return; if (p.sampai && bln > p.sampai) return;
    var pot = p.tipe === 'Gratis' ? jumlah : p.tipe === 'Persen' ? Math.round(jumlah * Math.min(100, CC.num(p.nilai)) / 100) : Math.min(jumlah, CC.num(p.nilai));
    if (pot > terbaik.potongan) terbaik = { potongan: pot, alasan: p.alasan || p.tipe };
  });
  return terbaik;
};
CC.sasaranSiswa = function (p) {
  var aktif = CC.semua('Siswa').filter(function (s) { return s.status === 'aktif'; });
  if (p.sasaran === 'kelas') { var ids = CC.siswaKelas(p.id_kelas); return aktif.filter(function (s) { return ids.indexOf(s.id_siswa) >= 0; }); }
  if (p.sasaran === 'siswa') return aktif.filter(function (s) { return (p.ids || []).indexOf(s.id_siswa) >= 0; });
  return aktif;
};
CC.rencanaTagihan = function (p) {
  var ada = {}; CC.semua('Tagihan').forEach(function (t) { ada[t.id_siswa + '|' + t.kode_tagihan] = 1; });
  var hari = ('0' + Math.min(28, Math.max(1, CC.num(CC.setelan('JATUH_TEMPO_HARI')) || 10))).slice(-2);
  return CC.sasaranSiswa(p).map(function (s) {
    var items = [];
    if (p.jenis === 'Sekali') {
      var kode = CC.teks(p.kode_tagihan, 40).toUpperCase(), j = Math.round(CC.num(p.nominal)), pt = CC.potonganUntuk(s.id_siswa, 'Sekali', kode, j);
      items.push({ jenis: 'Sekali', periode: '', kode: kode, nama: CC.teks(p.nama_tagihan, 100), jumlah_asal: j, potongan: pt.potongan, nominal: j - pt.potongan, alasan: pt.alasan, jatuh_tempo: p.jatuh_tempo || CC.tambahHari(CC.hariIni(), 14), ada: !!ada[s.id_siswa + '|' + kode] });
    } else {
      var h = CC.hargaBulanan(s.id_siswa);
      (p.periode || []).forEach(function (bln) {
        var pt = CC.potonganUntuk(s.id_siswa, 'Bulanan', bln, h.total);
        items.push({ jenis: 'Bulanan', periode: bln, kode: bln, nama: 'Biaya Bimbel ' + CC.labelBulan(bln), jumlah_asal: h.total, potongan: pt.potongan, nominal: h.total - pt.potongan, alasan: pt.alasan, jatuh_tempo: bln + '-' + hari, ada: !!ada[s.id_siswa + '|' + bln], tanpaProgram: !h.total });
      });
    }
    return { id_siswa: s.id_siswa, nama: s.nama, items: items };
  });
};
CC.cekParamTerbit = function (p) {
  var f = {};
  if (p.jenis === 'Sekali') { if (!CC.teks(p.kode_tagihan)) f.kode_tagihan = 'Wajib'; if (!CC.teks(p.nama_tagihan)) f.nama_tagihan = 'Wajib'; if (CC.num(p.nominal) <= 0) f.nominal = 'Harus > 0'; }
  else { if (!(p.periode || []).length) f.periode = 'Pilih minimal 1 bulan'; if ((p.periode || []).length > 24) f.periode = 'Maksimal 24 bulan'; if ((p.periode || []).some(function (b) { return !/^\d{4}-\d{2}$/.test(b); })) f.periode = 'Format yyyy-MM'; }
  if (p.sasaran === 'kelas' && !p.id_kelas) f.id_kelas = 'Pilih kelas'; if (p.sasaran === 'siswa' && !(p.ids || []).length) f.ids = 'Pilih siswa';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian penerbitan.', f);
};
CC.milikTagihan = function (ctx) { var pr = CC.profil(ctx), r = ctx.u.r; return r === 'admin' ? null : r === 'siswa' ? [pr.idSiswa] : r === 'ortu' ? pr.anak : []; };

CC.def('tagihan.list', { roles: ['admin', 'siswa', 'ortu'], fn: function (ctx, p) {
  var mil = CC.milikTagihan(ctx), sm = CC.peta('Siswa', 'id_siswa'), aktif = {}, kw = {};
  CC.semua('Pembayaran').forEach(function (b) { if (b.status === 'Menunggu') aktif[b.id_tagihan] = b.grup_bayar; if (b.status === 'Terverifikasi') kw[b.id_tagihan] = { grup: b.grup_bayar, no: b.no_kwitansi }; });
  var rows = CC.semua('Tagihan').filter(function (t) { return (!mil || mil.indexOf(t.id_siswa) >= 0) && (!p.id_siswa || t.id_siswa === p.id_siswa); }).map(function (t) {
    var o = CC.tampilTagihan(t); o.nama = (sm[t.id_siswa] || {}).nama || '-'; o.grup_menunggu = aktif[t.id_tagihan] || ''; o.kwitansi = kw[t.id_tagihan] || null; return o;
  }).sort(function (a, b) { return a.jatuh_tempo < b.jatuh_tempo ? 1 : a.jatuh_tempo > b.jatuh_tempo ? -1 : a.nama < b.nama ? -1 : 1; });
  var sum = function (f) { return rows.filter(f).reduce(function (a, t) { return a + t.nominal; }, 0); };
  var per = {}; rows.forEach(function (t) { if (t.periode) per[t.periode] = 1; });
  return { rows: rows, ringkas: { total: sum(function () { return true; }), lunas: sum(function (t) { return t.status === 'Lunas'; }), tunggakan: sum(function (t) { return CC.belumLunas(t.status); }), menunggu: sum(function (t) { return t.status === 'Menunggu Verifikasi'; }), terlambat: rows.filter(function (t) { return t.status === 'Terlambat'; }).length },
    periode: Object.keys(per).sort().reverse(), rekening: CC.setelan('REKENING') };
} });

CC.def('tagihan.calon', { roles: ['admin'], fn: function (ctx, p) {
  CC.cekParamTerbit(p);
  var r = CC.rencanaTagihan(p), baru = 0, total = 0, lewati = 0;
  r.forEach(function (s) { s.items.forEach(function (i) { if (i.ada || i.tanpaProgram) lewati++; else { baru++; total += i.nominal; } }); });
  return { rows: r, ringkas: { baru: baru, lewati: lewati, total: total, siswa: r.length } };
} });

CC.def('tagihan.terbit', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  CC.cekParamTerbit(p);
  var rows = [], notif = [], now = CC.sekarang();
  CC.rencanaTagihan(p).forEach(function (s) {
    var baru = s.items.filter(function (i) { return !i.ada && !i.tanpaProgram; }); if (!baru.length) return;
    baru.forEach(function (i) { rows.push({ id_tagihan: CC.id('TGH'), id_siswa: s.id_siswa, jenis: i.jenis, periode: i.periode, kode_tagihan: i.kode, nama_tagihan: i.nama, jumlah_asal: i.jumlah_asal, potongan: i.potongan, nominal: i.nominal, alasan_potongan: i.alasan, jatuh_tempo: i.jatuh_tempo, status_bayar: i.nominal <= 0 ? 'Gratis' : 'Belum Bayar', tanggal_terbit: now, tanggal_lunas: '', diterbitkan_oleh: ctx.u.n, keterangan: CC.teks(p.keterangan, 200) }); });
    var tot = baru.reduce(function (a, i) { return a + i.nominal; }, 0);
    if (tot > 0) CC.penerimaSiswa(s.id_siswa, true).forEach(function (x) { x.vars = { siswa: s.nama, daftar: baru.map(function (i) { return i.nama; }).join(', '), total: CC.rp(tot), jatuhTempo: baru[0].jatuh_tempo }; notif.push(x); });
  });
  if (!rows.length) throw CC.galat('VALIDATION', 'Tidak ada tagihan baru (semua sudah terbit atau siswa belum punya program).');
  CC.env.db.insert('Tagihan', rows); CC.antreNotif('TAGIHAN_TERBIT', notif);
  CC.log(ctx, 'terbit_tagihan', 'Tagihan', { jumlah: rows.length, jenis: p.jenis, periode: p.periode || p.kode_tagihan });
  return { jumlah: rows.length, pesan: rows.length + ' tagihan diterbitkan.' };
} });

CC.def('tagihan.batal', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var ids = p.ids || [], aktif = {}, n = 0, tolak = [];
  CC.semua('Pembayaran').forEach(function (b) { if (b.status !== 'Ditolak') aktif[b.id_tagihan] = 1; });
  ids.forEach(function (id) { var t = CC.env.db.get('Tagihan', id); if (!t) return; if (aktif[id] || ['Lunas', 'Menunggu Verifikasi'].indexOf(t.status_bayar) >= 0) { tolak.push(t.nama_tagihan); return; } CC.env.db.hapus('Tagihan', id); n++; });
  CC.log(ctx, 'batal_tagihan', 'Tagihan', n + ' dibatalkan');
  return { pesan: n + ' tagihan dibatalkan.' + (tolak.length ? ' ' + tolak.length + ' dilewati karena sudah/ sedang dibayar.' : '') };
} });

CC.def('tagihan.ubah', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var t = CC.env.db.get('Tagihan', p.id_tagihan); if (!t) throw CC.galat('NOT_FOUND', 'Tagihan tidak ditemukan.');
  if (!CC.belumLunas(t.status_bayar) && t.status_bayar !== 'Gratis') throw CC.galat('VALIDATION', 'Hanya tagihan yang belum dibayar yang bisa diubah.');
  var nom = Math.round(CC.num(p.nominal)); if (nom < 0) throw CC.galat('VALIDATION', 'Nominal tidak boleh negatif.', { nominal: '≥ 0' });
  var patch = { nominal: nom, potongan: Math.max(0, CC.num(t.jumlah_asal) - nom), alasan_potongan: CC.teks(p.alasan, 120) || t.alasan_potongan, status_bayar: nom <= 0 ? 'Gratis' : 'Belum Bayar' };
  if (p.jatuh_tempo) patch.jatuh_tempo = CC.fmt(CC.tgl(p.jatuh_tempo), 'tgl');
  CC.env.db.update('Tagihan', t.id_tagihan, patch); CC.log(ctx, 'ubah_tagihan', 'Tagihan', { id: t.id_tagihan, dari: t.nominal, ke: nom });
  return { pesan: 'Tagihan diperbarui.' };
} });

/* ---- pembayaran: validasi (tanpa lock) → unggah Drive (tanpa lock) → tulis (lock pendek) ---- */
CC.siapkanBayar = function (ctx, p, admin) {
  var mil = CC.milikTagihan(ctx), ids = p.ids || [], tg = ids.map(function (id) { return CC.env.db.get('Tagihan', id); });
  if (!ids.length) throw CC.galat('VALIDATION', 'Pilih minimal 1 tagihan.');
  if (tg.some(function (t) { return !t; })) throw CC.galat('NOT_FOUND', 'Ada tagihan yang tidak ditemukan.');
  if (mil && tg.some(function (t) { return mil.indexOf(t.id_siswa) < 0; })) throw CC.galat('FORBIDDEN', 'Ada tagihan yang bukan milik Anda.');
  if (tg.some(function (t) { return !CC.belumLunas(t.status_bayar); })) throw CC.galat('VALIDATION', 'Hanya tagihan "Belum Bayar"/"Terlambat" yang bisa dibayar.');
  if (tg.some(function (t) { return t.id_siswa !== tg[0].id_siswa; })) throw CC.galat('VALIDATION', 'Satu bukti hanya untuk tagihan satu siswa.');
  var total = tg.reduce(function (a, t) { return a + CC.num(t.nominal); }, 0), jml = Math.round(CC.num(p.jumlah));
  if (jml < total) throw CC.galat('VALIDATION', 'Nominal transfer (' + CC.rp(jml) + ') kurang dari total tagihan (' + CC.rp(total) + ').', { jumlah: 'Minimal ' + CC.rp(total) });
  if (!admin && !(p.bukti && p.bukti.data)) throw CC.galat('VALIDATION', 'Unggah foto bukti transfer.', { bukti: 'Wajib' });
  return { tg: tg.sort(function (a, b) { return a.jatuh_tempo < b.jatuh_tempo ? -1 : 1; }), total: total, jumlah: jml };
};
CC.tulisBayar = function (ctx, p, siap, idFile, status) {
  var rows = [], grup = '', now = CC.sekarang(), no = '';
  if (status === 'Terverifikasi') { var y = now.slice(0, 4); no = 'KW-' + y + '-' + ('00000' + CC.seq('KW' + y)).slice(-6); }
  siap.tg.forEach(function (t, i) {
    var id = CC.id('PBY'); if (!grup) grup = id;
    var lebih = i === siap.tg.length - 1 && siap.jumlah > siap.total ? siap.jumlah - siap.total : 0;
    rows.push({ id_bayar: id, id_tagihan: t.id_tagihan, id_siswa: t.id_siswa, jumlah: CC.num(t.nominal) + lebih, metode: CC.teks(p.metode, 40) || 'Transfer', no_referensi: CC.teks(p.no_referensi, 60), id_file_bukti: idFile || '', status: status, tanggal: p.tanggal_bayar ? CC.fmt(CC.tgl(p.tanggal_bayar), 'tgl') : CC.hariIni(), diunggah_oleh: ctx.u.n, diverifikasi_oleh: status === 'Terverifikasi' ? ctx.u.n : '', diverifikasi_pada: status === 'Terverifikasi' ? now : '', catatan: (lebih ? 'Kelebihan ' + CC.rp(lebih) + '. ' : '') + CC.teks(p.catatan, 200), grup_bayar: grup, no_kwitansi: no });
    CC.env.db.update('Tagihan', t.id_tagihan, status === 'Terverifikasi' ? { status_bayar: 'Lunas', tanggal_lunas: now } : { status_bayar: 'Menunggu Verifikasi' });
  });
  CC.env.db.insert('Pembayaran', rows);
  return { grup: grup, no: no };
};

CC.def('bayar.kirim', { roles: ['siswa', 'ortu'], tulis: true, tanpaKunci: true, fn: function (ctx, p) {
  var siap = CC.siapkanBayar(ctx, p, false), f = CC.env.simpanBerkas(p.bukti, 'BUKTI', false);
  return CC.env.lock(function () {
    siap = CC.siapkanBayar(ctx, p, false);  // validasi ulang di dalam kunci (anti dobel klik)
    var r = CC.tulisBayar(ctx, p, siap, f.id, 'Menunggu'), s = CC.env.db.get('Siswa', siap.tg[0].id_siswa);
    CC.antreNotif('BUKTI_MASUK', [{ nama: 'Admin', hp: CC.setelan('HP_ADMIN'), email: CC.setelan('EMAIL_ADMIN'), vars: { siswa: s.nama, total: CC.rp(siap.jumlah), daftar: siap.tg.map(function (t) { return t.nama_tagihan; }).join(', ') }, ref: r.grup }]);
    CC.log(ctx, 'unggah_bukti', 'Pembayaran', { grup: r.grup, total: siap.jumlah });
    return { grup: r.grup, pesan: 'Bukti terkirim. Menunggu verifikasi admin.' };
  });
} });

CC.def('bayar.catat', { roles: ['admin'], tulis: true, tanpaKunci: true, fn: function (ctx, p) {
  var siap = CC.siapkanBayar(ctx, p, true), f = p.bukti && p.bukti.data ? CC.env.simpanBerkas(p.bukti, 'BUKTI', false) : { id: '' };
  return CC.env.lock(function () {
    siap = CC.siapkanBayar(ctx, p, true);
    var r = CC.tulisBayar(ctx, p, siap, f.id, 'Terverifikasi');
    CC.notifVerifikasi(r.grup, true, '');
    CC.log(ctx, 'catat_bayar', 'Pembayaran', { grup: r.grup, kwitansi: r.no });
    return { grup: r.grup, no_kwitansi: r.no, pesan: 'Pembayaran dicatat lunas. Kwitansi ' + r.no + '.' };
  });
} });

CC.grupBayar = function (grup) { return CC.semua('Pembayaran').filter(function (b) { return b.grup_bayar === grup; }); };
CC.notifVerifikasi = function (grup, terima, catatan) {
  var rows = CC.grupBayar(grup); if (!rows.length) return; var s = CC.env.db.get('Siswa', rows[0].id_siswa); if (!s) return;
  var tm = CC.peta('Tagihan', 'id_tagihan'), daftar = rows.map(function (b) { return (tm[b.id_tagihan] || {}).nama_tagihan; }).filter(Boolean).join(', ');
  CC.antreNotif('PEMBAYARAN_VERIFIKASI', CC.penerimaSiswa(s.id_siswa, true).map(function (x) { x.vars = { siswa: s.nama, daftar: daftar, status: terima ? 'DITERIMA (Lunas)' : 'DITOLAK', catatan: catatan || '', kwitansi: rows[0].no_kwitansi || '' }; x.ref = grup; return x; }));
};

CC.def('bayar.antrean', { roles: ['admin'], fn: function () {
  var g = {}, sm = CC.peta('Siswa', 'id_siswa'), tm = CC.peta('Tagihan', 'id_tagihan');
  CC.semua('Pembayaran').forEach(function (b) {
    if (b.status !== 'Menunggu') return;
    var x = g[b.grup_bayar] = g[b.grup_bayar] || { grup: b.grup_bayar, id_siswa: b.id_siswa, nama: (sm[b.id_siswa] || {}).nama || '-', tanggal: b.tanggal, metode: b.metode, no_referensi: b.no_referensi, id_file_bukti: b.id_file_bukti, diunggah_oleh: b.diunggah_oleh, jumlah: 0, tagihan: [], catatan: b.catatan };
    x.jumlah += CC.num(b.jumlah); x.tagihan.push({ nama: (tm[b.id_tagihan] || {}).nama_tagihan || b.id_tagihan, nominal: CC.num((tm[b.id_tagihan] || {}).nominal) });
  });
  return { rows: Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }) };
} });

CC.def('bayar.verifikasi', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var rows = CC.grupBayar(p.grup).filter(function (b) { return b.status === 'Menunggu'; });
  if (!rows.length) throw CC.galat('NOT_FOUND', 'Bukti ini sudah diproses atau tidak ditemukan.');
  var now = CC.sekarang(), terima = !!p.terima, no = '';
  if (!terima && !CC.teks(p.catatan)) throw CC.galat('VALIDATION', 'Tulis alasan penolakan.', { catatan: 'Wajib saat menolak' });
  if (terima) { var y = now.slice(0, 4); no = 'KW-' + y + '-' + ('00000' + CC.seq('KW' + y)).slice(-6); }
  rows.forEach(function (b) {
    CC.env.db.update('Pembayaran', b.id_bayar, { status: terima ? 'Terverifikasi' : 'Ditolak', diverifikasi_oleh: ctx.u.n, diverifikasi_pada: now, no_kwitansi: no, catatan: [b.catatan, CC.teks(p.catatan, 200)].filter(Boolean).join(' | ') });
    CC.env.db.update('Tagihan', b.id_tagihan, terima ? { status_bayar: 'Lunas', tanggal_lunas: now } : { status_bayar: 'Belum Bayar' });
  });
  CC.notifVerifikasi(p.grup, terima, p.catatan);
  CC.log(ctx, terima ? 'verifikasi_bayar' : 'tolak_bayar', 'Pembayaran', { grup: p.grup, kwitansi: no });
  return { no_kwitansi: no, pesan: terima ? 'Pembayaran diterima. Kwitansi ' + no + ' terbit.' : 'Pembayaran ditolak, tagihan kembali "Belum Bayar".' };
} });

CC.def('bayar.bukti', { roles: ['admin', 'siswa', 'ortu'], fn: function (ctx, p) {
  var b = CC.cari('Pembayaran', 'id_file_bukti', p.id_file); if (!b || !p.id_file) throw CC.galat('NOT_FOUND', 'Bukti tidak ditemukan.');
  if (ctx.u.r !== 'admin') CC.cekSiswa(ctx, b.id_siswa);
  return CC.env.bacaBerkas(p.id_file);
} });

CC.def('bayar.riwayat', { roles: ['admin', 'siswa', 'ortu'], fn: function (ctx, p) {
  var mil = CC.milikTagihan(ctx), g = {}, tm = CC.peta('Tagihan', 'id_tagihan'), sm = CC.peta('Siswa', 'id_siswa');
  CC.semua('Pembayaran').forEach(function (b) {
    if (mil && mil.indexOf(b.id_siswa) < 0) return; if (p.id_siswa && b.id_siswa !== p.id_siswa) return;
    var x = g[b.grup_bayar] = g[b.grup_bayar] || { grup: b.grup_bayar, nama: (sm[b.id_siswa] || {}).nama, tanggal: b.tanggal, metode: b.metode, status: b.status, no_kwitansi: b.no_kwitansi, jumlah: 0, tagihan: [], id_file_bukti: b.id_file_bukti, catatan: b.catatan };
    x.jumlah += CC.num(b.jumlah); x.tagihan.push((tm[b.id_tagihan] || {}).nama_tagihan || '-');
  });
  return { rows: Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).slice(0, mil ? 200 : 500) };
} });

CC.sigKwitansi = function (no) { return CC.env.hmac('KW|' + no, 'QR_SECRET').slice(0, 12); };
CC.def('kwitansi.data', { roles: ['admin', 'siswa', 'ortu'], fn: function (ctx, p) {
  var rows = CC.grupBayar(p.grup).filter(function (b) { return b.status === 'Terverifikasi'; }); if (!rows.length) throw CC.galat('NOT_FOUND', 'Kwitansi belum tersedia (pembayaran belum diverifikasi).');
  if (ctx.u.r !== 'admin') CC.cekSiswa(ctx, rows[0].id_siswa);
  var tm = CC.peta('Tagihan', 'id_tagihan'), s = CC.env.db.get('Siswa', rows[0].id_siswa) || {}, no = rows[0].no_kwitansi, kode = no + '.' + CC.sigKwitansi(no);
  return { no: no, kode: kode, url: (CC.setelan('APP_URL') || '') + '#/kwitansi/' + kode, tanggal: rows[0].diverifikasi_pada || rows[0].tanggal, siswa: s.nama, jenjang: s.jenjang, metode: rows[0].metode, no_referensi: rows[0].no_referensi, verifikator: rows[0].diverifikasi_oleh, catatan: rows[0].catatan,
    items: rows.map(function (b) { var t = tm[b.id_tagihan] || {}; return { nama: t.nama_tagihan, periode: t.periode, jumlah_asal: CC.num(t.jumlah_asal), potongan: CC.num(t.potongan), nominal: CC.num(t.nominal) }; }),
    total: rows.reduce(function (a, b) { return a + CC.num(b.jumlah); }, 0), bimbel: { nama: CC.setelan('NAMA_BIMBEL'), alamat: CC.setelan('ALAMAT'), hp: CC.setelan('HP_ADMIN') } };
} });

CC.def('kwitansi.verifikasi', { publik: true, fn: function (ctx, p) {
  var kode = String(p.kode || ''), i = kode.lastIndexOf('.'), no = kode.slice(0, i), sig = kode.slice(i + 1);
  if (i < 0 || !CC.samaAman(CC.sigKwitansi(no), sig)) return { valid: false, pesan: 'Kode kwitansi tidak valid / tidak dikenal.' };
  var rows = CC.semua('Pembayaran').filter(function (b) { return b.no_kwitansi === no && b.status === 'Terverifikasi'; });
  if (!rows.length) return { valid: false, pesan: 'Kwitansi ' + no + ' tidak ditemukan atau sudah dibatalkan.' };
  return { valid: true, no: no, tanggal: rows[0].diverifikasi_pada, siswa: CC.samarNama(CC.namaSiswa(rows[0].id_siswa)), jumlah_item: rows.length, total: rows.reduce(function (a, b) { return a + CC.num(b.jumlah); }, 0), bimbel: CC.setelan('NAMA_BIMBEL') };
} });

/* ---- potongan / beasiswa ---- */
CC.def('potongan.list', { roles: ['admin'], fn: function () {
  var sm = CC.peta('Siswa', 'id_siswa');
  return { rows: CC.semua('Potongan').map(function (p) { return Object.assign({}, p, { nama: (sm[p.id_siswa] || {}).nama || '-', nilai: CC.num(p.nilai) }); }) };
} });
CC.def('potongan.simpan', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  CC.wajib(p, ['id_siswa', 'tipe']);
  if (['Persen', 'Nominal', 'Gratis'].indexOf(p.tipe) < 0) throw CC.galat('VALIDATION', 'Tipe potongan tidak dikenal.');
  if (p.tipe !== 'Gratis' && CC.num(p.nilai) <= 0) throw CC.galat('VALIDATION', 'Nilai potongan harus > 0.', { nilai: '> 0' });
  if (p.tipe === 'Persen' && CC.num(p.nilai) > 100) throw CC.galat('VALIDATION', 'Persen maksimal 100.', { nilai: '≤ 100' });
  var b = { id_siswa: p.id_siswa, tipe: p.tipe, nilai: CC.num(p.nilai), berlaku: p.berlaku || 'Semua', mulai: CC.teks(p.mulai, 7), sampai: CC.teks(p.sampai, 7), alasan: CC.teks(p.alasan, 120), aktif: p.aktif === false ? 'N' : 'Y' };
  var id = p.id_potongan || CC.id('POT');
  if (p.id_potongan) CC.env.db.update('Potongan', id, b); else CC.env.db.insert('Potongan', [Object.assign({ id_potongan: id, dibuat_oleh: ctx.u.n, dibuat: CC.sekarang() }, b)]);
  CC.log(ctx, 'simpan_potongan', 'Potongan', b); return { id_potongan: id, pesan: 'Potongan disimpan. Berlaku untuk tagihan yang terbit berikutnya.' };
} });
CC.def('potongan.hapus', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  if (!CC.env.db.get('Potongan', p.id_potongan)) throw CC.galat('NOT_FOUND', 'Potongan tidak ditemukan.');
  CC.env.db.hapus('Potongan', p.id_potongan); CC.log(ctx, 'hapus_potongan', 'Potongan', p.id_potongan); return { pesan: 'Potongan dihapus.' };
} });

/* ---- pengingat H-3 & H-0 (dipanggil pemicu harian atau tombol admin) ---- */
CC.calonPengingat = function () {
  var hari = CC.hariIni(), h3 = CC.tambahHari(hari, 3), sudah = {}, sm = CC.peta('Siswa', 'id_siswa');
  CC.semua('ReminderLog').forEach(function (r) { sudah[r.id_reminder] = 1; });
  return CC.semua('Tagihan').filter(function (t) { return t.status_bayar === 'Belum Bayar' && (t.jatuh_tempo === h3 || t.jatuh_tempo === hari); }).map(function (t) {
    var j = t.jatuh_tempo === hari ? 'H0' : 'H3'; return { kunci: j + '|' + t.id_tagihan, jenis: j, id_tagihan: t.id_tagihan, id_siswa: t.id_siswa, nama: (sm[t.id_siswa] || {}).nama, nama_tagihan: t.nama_tagihan, nominal: CC.num(t.nominal), jatuh_tempo: t.jatuh_tempo, sudah: !!sudah[j + '|' + t.id_tagihan] };
  });
};
CC.jalankanPengingat = function (ctx) {
  var c = CC.calonPengingat().filter(function (x) { return !x.sudah; }), now = CC.sekarang();
  c.forEach(function (x) { CC.antreNotif('PENGINGAT_TAGIHAN', CC.penerimaSiswa(x.id_siswa, true).map(function (pn) { pn.vars = { siswa: x.nama, nama_tagihan: x.nama_tagihan, jumlah: CC.rp(x.nominal), jatuhTempo: x.jatuh_tempo }; pn.ref = x.id_tagihan; return pn; })); });
  if (c.length) CC.env.db.insert('ReminderLog', c.map(function (x) { return { id_reminder: x.kunci, jenis: x.jenis, id_siswa: x.id_siswa, id_tagihan: x.id_tagihan, tanggal: now }; }));
  if (c.length) CC.log(ctx, 'pengingat_tagihan', 'Tagihan', c.length + ' pengingat');
  return c.length;
};
CC.def('pengingat.pratinjau', { roles: ['admin'], fn: function () { return { rows: CC.calonPengingat() }; } });
CC.def('pengingat.jalankan', { roles: ['admin'], tulis: true, fn: function (ctx) { var n = CC.jalankanPengingat(ctx); return { pesan: n + ' pengingat masuk antrean notifikasi.' }; } });
