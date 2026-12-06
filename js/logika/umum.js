/* =====================================================================
 * EduClass — logika/umum.js  (= Logika_Umum.gs)
 * Dashboard per peran (1 panggilan), pengumuman, audit log, pengaturan,
 * tik sistem (finalisasi ujian kedaluwarsa, pengingat harian, antrean).
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {}; CC.def = CC.def || function (n, o) { CC.A[n] = o; }; CC.SEMUA = CC.SEMUA || ['admin', 'tutor', 'siswa', 'ortu']; CC.STAF = CC.STAF || ['admin', 'tutor'];

CC.LABEL_AKSI = { login: 'masuk ke aplikasi', kirim_ujian: 'mengirim ujian', mulai_ujian: 'mulai ujian', buat_ujian: 'membuat ujian', ubah_ujian: 'mengubah ujian', materi_selesai: 'menyelesaikan materi', buat_materi: 'mengunggah materi', unggah_bukti: 'mengunggah bukti bayar', verifikasi_bayar: 'memverifikasi pembayaran', tolak_bayar: 'menolak pembayaran', terbit_tagihan: 'menerbitkan tagihan', buat_pengguna: 'menambah pengguna', daftar_kelas: 'mendaftarkan siswa', buat_pengumuman: 'membuat pengumuman', buat_soal: 'menambah soal', impor_soal: 'mengimpor soal', buat_kelas: 'membuat kelas', buat_playlist: 'membuat playlist', catat_bayar: 'mencatat pembayaran', buat_blast: 'mengirim blast WA' };

/* ---------------- DASHBOARD ---------------- */
CC.trenHarian = function (fin, hari) {
  var out = [], now = CC.kini();
  for (var i = hari - 1; i >= 0; i--) { var t = CC.fmt(new Date(now - i * 864e5), 'tgl'), hs = fin.filter(function (h) { return String(h.tanggal).slice(0, 10) === t; }); out.push({ tgl: t, n: hs.length, rata: hs.length ? CC.bulat(hs.reduce(function (a, h) { return a + CC.num(h.skor); }, 0) / hs.length) : null }); }
  return out;
};
CC.streak = function (idSiswa) {
  var hari = {}; CC.semua('Progres').forEach(function (p) { if (p.id_siswa === idSiswa && p.tanggal_selesai) hari[String(p.tanggal_selesai).slice(0, 10)] = 1; });
  CC.semua('Hasil_Ujian').forEach(function (h) { if (h.id_siswa === idSiswa && h.status === 'final') hari[String(h.tanggal).slice(0, 10)] = 1; });
  var n = 0, t = CC.hariIni(); if (!hari[t]) t = CC.tambahHari(t, -1);
  while (hari[t] && n < 365) { n++; t = CC.tambahHari(t, -1); } return n;
};
CC.ringkasSiswa = function (ctx, idSiswa) {
  var s = CC.env.db.get('Siswa', idSiswa) || {}, km = CC.peta('Kelas', 'id_kelas'), pg = CC.peta('Program', 'id_program'), um = CC.peta('Ujian', 'id_ujian'), now = CC.kini();
  var kelas = CC.kelasSiswa(idSiswa), vis = CC.materiTerlihat(ctx, idSiswa), done = {};
  CC.semua('Progres').forEach(function (p) { if (p.id_siswa === idSiswa && p.status === 'selesai') done[p.id_materi] = 1; });
  var sel = vis.filter(function (m) { return done[m.id_materi]; }).length;
  var fin = CC.semua('Hasil_Ujian').filter(function (h) { return h.id_siswa === idSiswa && h.status === 'final'; }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
  var sudah = {}; CC.semua('Hasil_Ujian').forEach(function (h) { if (h.id_siswa === idSiswa && h.status === 'final') sudah[h.id_ujian] = 1; });
  var calon = CC.semua('Ujian').filter(function (u) { return u.status === 'terbit' && kelas.indexOf(u.id_kelas) >= 0 && !sudah[u.id_ujian] && CC.ms(u.waktu_tutup) >= now; }).sort(function (a, b) { return CC.ms(a.waktu_buka) - CC.ms(b.waktu_buka); });
  var per = CC.periodeDari(CC.sekarang()), rk = CC.semua('Peringkat').filter(function (x) { return x.id_siswa === idSiswa; }).sort(function (a, b) { return a.periode < b.periode ? 1 : -1; });
  var rkIni = rk.filter(function (x) { return x.periode === per; })[0] || rk[0], rkLalu = rkIni ? rk.filter(function (x) { return x.id_kelas === rkIni.id_kelas && x.periode < rkIni.periode; })[0] : null;
  var tg = CC.semua('Tagihan').filter(function (t) { return t.id_siswa === idSiswa; }).map(CC.tampilTagihan).filter(function (t) { return CC.belumLunas(t.status) || t.status === 'Menunggu Verifikasi'; });
  var k0 = km[kelas[0]] || {}, p0 = pg[k0.id_program] || {};
  return { id_siswa: idSiswa, nama: s.nama, jenjang: s.jenjang, sekolah: s.sekolah, kelas: kelas.map(function (k) { return km[k] ? km[k].nama_kelas : k; }), program: p0.nama_paket || '', mapel: p0.mapel || '',
    progres: { selesai: sel, total: vis.length, persen: vis.length ? Math.round(sel / vis.length * 100) : 0 },
    rata: fin.length ? CC.bulat(fin.reduce(function (a, h) { return a + CC.num(h.skor); }, 0) / fin.length) : null,
    nilai: fin.slice(-8).map(function (h) { var u = um[h.id_ujian] || {}; return { id_hasil: h.id_hasil, judul: u.judul || '-', mapel: u.mapel, skor: CC.num(h.skor), tanggal: h.tanggal }; }),
    ujianBerikut: calon[0] ? { id_ujian: calon[0].id_ujian, judul: calon[0].judul, mapel: calon[0].mapel, waktu_buka: calon[0].waktu_buka, waktu_tutup: calon[0].waktu_tutup, durasi: CC.num(calon[0].durasi), fase: CC.faseUjian(calon[0], now) } : null, jumlahUjianTerbuka: calon.filter(function (u) { return CC.ms(u.waktu_buka) <= now; }).length,
    peringkat: rkIni ? { peringkat: CC.num(rkIni.peringkat), dari: CC.num(rkIni.dari), periode: CC.labelPeriode(rkIni.periode), naik: rkLalu ? CC.num(rkLalu.peringkat) - CC.num(rkIni.peringkat) : null, selisih: rkIni.selisih_improvement === '' ? null : CC.num(rkIni.selisih_improvement) } : null,
    tagihan: { jumlah: tg.length, total: tg.reduce(function (a, t) { return a + t.nominal; }, 0), terlambat: tg.filter(function (t) { return t.status === 'Terlambat'; }).length, terdekat: tg.sort(function (a, b) { return a.jatuh_tempo < b.jatuh_tempo ? -1 : 1; })[0] || null },
    streak: CC.streak(idSiswa) };
};

CC.def('dash.data', { roles: CC.SEMUA, fn: function (ctx) {
  var r = ctx.u.r, pr = CC.profil(ctx), now = CC.kini(), km = CC.peta('Kelas', 'id_kelas'), tm = CC.peta('Tutor', 'id_tutor'), um = CC.peta('Ujian', 'id_ujian');
  var info = CC.infoTerlihat(ctx).slice(0, 3).map(function (i) { return { judul: i.judul, isi: String(i.isi).slice(0, 160), tanggal: i.tanggal }; });
  if (r === 'siswa') {
    var rs = pr.idSiswa ? CC.ringkasSiswa(ctx, pr.idSiswa) : null, ml = rs ? CC.A['materi.list'].fn(ctx, {}) : { playlist: [], materi: [] };
    var lanjut = ml.playlist.filter(function (p) { return p.jumlah > 0 && p.progres < 100; }).sort(function (a, b) { return b.progres - a.progres; }).slice(0, 4).map(function (p) { var next = ml.materi.filter(function (m) { return m.id_playlist === p.id_playlist && !m.selesai; })[0] || {}; return { id_playlist: p.id_playlist, judul: p.judul, mapel: p.mapel, progres: p.progres, sampul: p.sampul, berikut: next.judul || '', id_materi: next.id_materi || '' }; });
    return { peran: r, siswa: rs, lanjut: lanjut, info: info, term: CC.setelan('TERM_LABEL') };
  }
  if (r === 'ortu') return { peran: r, anak: pr.anak.map(function (a) { return CC.ringkasSiswa(ctx, a); }), info: info };
  var fin = CC.semua('Hasil_Ujian').filter(function (h) { return h.status === 'final'; });
  var kelasSaya = r === 'admin' ? CC.semua('Kelas').map(function (k) { return k.id_kelas; }) : pr.kelas;
  var finK = fin.filter(function (h) { return um[h.id_ujian] && kelasSaya.indexOf(um[h.id_ujian].id_kelas) >= 0; });
  var statK = {}; finK.forEach(function (h) { var k = um[h.id_ujian].id_kelas, x = statK[k] = statK[k] || { n: 0, s: 0 }; x.n++; x.s += CC.num(h.skor); });
  var isi = {}; CC.semua('Pendaftaran').forEach(function (d) { if (d.status === 'aktif') isi[d.id_kelas] = (isi[d.id_kelas] || 0) + 1; });
  var daftarKelas = kelasSaya.filter(function (k) { return km[k]; }).map(function (k) { var s = statK[k]; return { id_kelas: k, nama_kelas: km[k].nama_kelas, tutor: (tm[km[k].id_tutor] || {}).nama || '-', jadwal: km[k].jadwal, siswa: isi[k] || 0, kapasitas: CC.num(km[k].kapasitas), rata: s ? CC.bulat(s.s / s.n) : null }; });
  var ujK = CC.semua('Ujian').filter(function (u) { return kelasSaya.indexOf(u.id_kelas) >= 0 && u.status === 'terbit'; });
  var berl = ujK.filter(function (u) { return CC.faseUjian(u, now) === 'berlangsung'; }), jadwal = ujK.filter(function (u) { return CC.faseUjian(u, now) === 'terjadwal'; }).sort(function (a, b) { return CC.ms(a.waktu_buka) - CC.ms(b.waktu_buka); });
  var terbaru = ujK.filter(function (u) { return CC.faseUjian(u, now) !== 'terjadwal'; }).sort(function (a, b) { return CC.ms(b.waktu_buka) - CC.ms(a.waktu_buka); })[0];
  var ringUj = function (u) { if (!u) return null; var hs = finK.filter(function (h) { return h.id_ujian === u.id_ujian; }); return { id_ujian: u.id_ujian, judul: u.judul, mapel: u.mapel, nama_kelas: km[u.id_kelas] ? km[u.id_kelas].nama_kelas : '', peserta: hs.length, total: isi[u.id_kelas] || 0, rata: hs.length ? CC.bulat(hs.reduce(function (a, h) { return a + CC.num(h.skor); }, 0) / hs.length) : null, waktu_buka: u.waktu_buka, waktu_tutup: u.waktu_tutup, fase: CC.faseUjian(u, now) }; };
  var out = { peran: r, kelas: daftarKelas.sort(function (a, b) { return (b.rata || 0) - (a.rata || 0); }), tren: CC.trenHarian(finK, 14), ujianTerbaru: ringUj(terbaru), ujianBerlangsung: berl.map(ringUj), ujianJadwal: jadwal.slice(0, 5).map(ringUj), info: info, term: CC.setelan('TERM_LABEL'),
    rataUmum: finK.length ? CC.bulat(finK.reduce(function (a, h) { return a + CC.num(h.skor); }, 0) / finK.length) : null };
  var siswaK = {}; kelasSaya.forEach(function (k) { CC.siswaKelas(k).forEach(function (s) { siswaK[s] = 1; }); });
  out.jumlahSiswa = Object.keys(siswaK).length;
  var kkm = CC.num(CC.setelan('KKM')) || 70, rataS = {}; finK.forEach(function (h) { var x = rataS[h.id_siswa] = rataS[h.id_siswa] || { n: 0, s: 0 }; x.n++; x.s += CC.num(h.skor); });
  var sm = CC.peta('Siswa', 'id_siswa');
  out.perhatian = Object.keys(rataS).map(function (s) { return { id_siswa: s, nama: (sm[s] || {}).nama || '-', rata: CC.bulat(rataS[s].s / rataS[s].n), n: rataS[s].n }; }).filter(function (x) { return x.rata < kkm && siswaK[x.id_siswa]; }).sort(function (a, b) { return a.rata - b.rata; }).slice(0, 6);
  if (r === 'tutor') { out.trenUjian = ujK.filter(function (u) { return CC.faseUjian(u, now) !== 'terjadwal'; }).sort(function (a, b) { return CC.ms(a.waktu_buka) - CC.ms(b.waktu_buka); }).slice(-8).map(function (u) { var x = ringUj(u); return { judul: x.judul, rata: x.rata, nama_kelas: x.nama_kelas }; }); return out; }
  /* admin */
  var siswa = CC.semua('Siswa').filter(function (s) { return s.status === 'aktif'; }), awalBulan = CC.fmt(CC.env.now(), 'bln') + '-01';
  var lalu = siswa.filter(function (s) { return s.tanggal_daftar && s.tanggal_daftar < awalBulan; }).length;
  var grupM = {}; CC.semua('Pembayaran').forEach(function (b) { if (b.status === 'Menunggu') grupM[b.grup_bayar] = 1; });
  var tg = CC.semua('Tagihan').map(CC.tampilTagihan), bln = CC.fmt(CC.env.now(), 'bln'), pend = {};
  for (var i = 5; i >= 0; i--) pend[CC.tambahBulan(bln, -i)] = 0;
  CC.semua('Pembayaran').forEach(function (b) { if (b.status !== 'Terverifikasi') return; var m = String(b.diverifikasi_pada || b.tanggal).slice(0, 7); if (pend[m] !== undefined) pend[m] += CC.num(b.jumlah); });
  out.kpi = { siswa: siswa.length, siswaNaik: lalu ? CC.bulat((siswa.length - lalu) / lalu * 100) : null, kelas: CC.semua('Kelas').filter(function (k) { return k.status !== 'nonaktif'; }).length, ujianBerlangsung: berl.length, ujianJadwal: jadwal.length, menunggu: Object.keys(grupM).length, tunggakan: tg.filter(function (t) { return CC.belumLunas(t.status); }).reduce(function (a, t) { return a + t.nominal; }, 0), terlambat: tg.filter(function (t) { return t.status === 'Terlambat'; }).length, tutor: CC.semua('Tutor').filter(function (t) { return t.status === 'aktif'; }).length };
  out.pendapatan = Object.keys(pend).map(function (m) { return { bulan: m, label: CC.BULAN[+m.slice(5) - 1].slice(0, 3), total: pend[m] }; });
  out.aktivitas = CC.env.db.ekor('Log_Aktivitas', 10).reverse().map(function (l) { return { nama: l.nama, aksi: CC.LABEL_AKSI[l.aksi] || l.aksi.replace(/_/g, ' '), entitas: l.entitas, detail: String(l.detail || '').replace(/^\{|\}$/g, '').replace(/"/g, '').slice(0, 80), waktu: l.waktu }; });
  return out;
} });

/* ---------------- PENGUMUMAN ---------------- */
CC.infoTerlihat = function (ctx) {
  var r = ctx.u.r, pr = CC.profil(ctx);
  return CC.semua('Pengumuman').filter(function (i) { var t = String(i.target || 'semua'); if (r === 'admin' || t === 'semua' || t === r || i.oleh_id === ctx.u.id) return true; return t.indexOf('kelas:') === 0 && pr.kelas.indexOf(t.slice(6)) >= 0; })
    .sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
};
CC.def('info.list', { roles: CC.SEMUA, fn: function (ctx) {
  var km = CC.peta('Kelas', 'id_kelas');
  return { rows: CC.infoTerlihat(ctx).map(function (i) { var t = String(i.target || 'semua'); return { id_info: i.id_info, judul: i.judul, isi: i.isi, target: t, label_target: t.indexOf('kelas:') === 0 ? 'Kelas ' + (km[t.slice(6)] ? km[t.slice(6)].nama_kelas : t.slice(6)) : t, tanggal: i.tanggal, oleh: i.oleh, boleh_hapus: ctx.u.r === 'admin' || i.oleh_id === ctx.u.id }; }), bolehTulis: ctx.u.r === 'admin' || ctx.u.r === 'tutor' };
} });
CC.def('info.simpan', { roles: CC.STAF, tulis: true, fn: function (ctx, p) {
  CC.wajib(p, ['judul', 'isi', 'target']);
  var t = String(p.target);
  if (ctx.u.r === 'tutor') { if (t.indexOf('kelas:') !== 0) throw CC.galat('FORBIDDEN', 'Tutor hanya dapat mengirim pengumuman ke kelas sendiri.', { target: 'Pilih kelas Anda' }); CC.cekKelas(ctx, t.slice(6)); }
  else if (['semua', 'admin', 'tutor', 'siswa', 'ortu'].indexOf(t) < 0 && t.indexOf('kelas:') !== 0) throw CC.galat('VALIDATION', 'Target tidak dikenal.');
  var id = CC.id('INF'), b = { id_info: id, judul: CC.teks(p.judul, 140), isi: CC.teks(p.isi, 3000), target: t, tanggal: CC.sekarang(), oleh: ctx.u.n, oleh_id: ctx.u.id };
  CC.env.db.insert('Pengumuman', [b]);
  var n = 0;
  if (p.kirimNotif) {
    var us = CC.semua('Users').filter(function (u) { return u.status === 'aktif'; }), sasaran;
    if (t.indexOf('kelas:') === 0) { var ids = CC.siswaKelas(t.slice(6)), pen = []; ids.forEach(function (s) { pen = pen.concat(CC.penerimaSiswa(s, true)); }); sasaran = pen; }
    else sasaran = us.filter(function (u) { return t === 'semua' || u.role === t; }).map(function (u) { return { nama: u.nama, hp: u.hp, email: u.email }; });
    n = CC.antreNotif('PENGUMUMAN', sasaran.map(function (x) { x.vars = { judul: b.judul, isi: b.isi }; x.ref = id; return x; }));
  }
  CC.log(ctx, 'buat_pengumuman', 'Pengumuman', b.judul);
  return { id_info: id, pesan: 'Pengumuman diterbitkan.' + (p.kirimNotif ? ' ' + n + ' notifikasi masuk antrean.' : '') };
} });
CC.def('info.hapus', { roles: CC.STAF, tulis: true, fn: function (ctx, p) {
  var i = CC.env.db.get('Pengumuman', p.id_info); if (!i) throw CC.galat('NOT_FOUND', 'Pengumuman tidak ditemukan.');
  if (ctx.u.r !== 'admin' && i.oleh_id !== ctx.u.id) throw CC.galat('FORBIDDEN', 'Hanya pembuat atau admin yang dapat menghapus.');
  CC.env.db.hapus('Pengumuman', i.id_info); CC.log(ctx, 'hapus_pengumuman', 'Pengumuman', i.judul); return { pesan: 'Pengumuman dihapus.' };
} });

/* ---------------- AUDIT LOG & PENGATURAN (admin) ---------------- */
CC.def('log.list', { roles: ['admin'], fn: function (ctx, p) {
  var q = String(p.q || '').toLowerCase();
  return { rows: CC.env.db.ekor('Log_Aktivitas', 3000).filter(function (l) { return !q || (l.nama + ' ' + l.aksi + ' ' + l.entitas + ' ' + l.detail).toLowerCase().indexOf(q) >= 0; }).slice(-500).reverse() };
} });

CC.SETELAN_EDIT = ['NAMA_BIMBEL', 'TAGLINE', 'TERM_LABEL', 'ALAMAT', 'HP_ADMIN', 'EMAIL_ADMIN', 'REKENING', 'JATUH_TEMPO_HARI', 'PERINGKAT_PERIODE', 'PERINGKAT_MIN_UJIAN', 'KKM', 'APP_URL', 'PENGINGAT_AKTIF'];
CC.def('setelan.get', { roles: ['admin'], fn: function () {
  var nilai = {}; CC.SETELAN_EDIT.forEach(function (k) { nilai[k] = CC.setelan(k); });
  var tok = CC.env.prop('FONNTE_TOKEN', '');
  return { nilai: nilai, rahasia: { GOOGLE_CLIENT_ID: CC.env.prop('GOOGLE_CLIENT_ID', ''), FONNTE_TOKEN: tok ? tok.slice(0, 4) + '••••••' + tok.slice(-3) : '' }, sistem: CC.env.info() };
} });
CC.def('setelan.simpan', { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var v = p.nilai || {}, f = {};
  if (v.KKM !== undefined && (CC.num(v.KKM) < 0 || CC.num(v.KKM) > 100)) f.KKM = '0–100';
  if (v.JATUH_TEMPO_HARI !== undefined && (CC.num(v.JATUH_TEMPO_HARI) < 1 || CC.num(v.JATUH_TEMPO_HARI) > 28)) f.JATUH_TEMPO_HARI = '1–28';
  if (v.PERINGKAT_PERIODE !== undefined && ['bulan', 'semester', 'semua'].indexOf(v.PERINGKAT_PERIODE) < 0) f.PERINGKAT_PERIODE = 'bulan/semester/semua';
  if (v.HP_ADMIN && !CC.hpValid(v.HP_ADMIN)) f.HP_ADMIN = 'Format 08…'; if (v.EMAIL_ADMIN && !CC.emailValid(v.EMAIL_ADMIN)) f.EMAIL_ADMIN = 'Format email';
  if (v.APP_URL && !/^https:\/\//.test(v.APP_URL)) f.APP_URL = 'Harus diawali https://';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian pengaturan.', f);
  var ubah = []; CC.SETELAN_EDIT.forEach(function (k) { if (v[k] !== undefined && String(v[k]) !== CC.setelan(k)) { CC.aturSetelan(k, k === 'HP_ADMIN' && v[k] ? CC.hp08(v[k]) : k === 'APP_URL' ? String(v[k]).replace(/\/?#.*$/, '').replace(/([^/])$/, '$1/') : CC.teks(v[k], 300)); ubah.push(k); } });
  CC.log(ctx, 'ubah_pengaturan', 'Pengaturan', ubah.join(', '));
  return { pesan: ubah.length ? 'Pengaturan disimpan (' + ubah.length + ' perubahan).' : 'Tidak ada perubahan.' };
} });
CC.def('sistem.segarkan', { roles: ['admin'], tulis: true, tanpaKunci: true, fn: function () { CC.env.bersihkanCache(); return { pesan: 'Cache server dibersihkan. Data terbaru dari Sheets akan dimuat.' }; } });

/* Tik sistem: dipanggil pemicu tiap 1 menit (GAS) / interval (demo). */
CC.sistemTik = function () {
  var ctx = { u: { id: 'sistem', n: 'Sistem' } }, hasil = {};
  CC.env.lock(function () {
    hasil.final = CC.finalisasiKedaluwarsa();
    var hari = CC.hariIni();
    if (CC.setelan('PENGINGAT_AKTIF') === 'on' && CC.env.prop('PENGINGAT_TERAKHIR', '') !== hari && CC.fmt(CC.env.now()).slice(11, 13) >= '07') { hasil.pengingat = CC.jalankanPengingat(ctx); CC.env.setProp('PENGINGAT_TERAKHIR', hari); }
  });
  hasil.notif = CC.prosesAntrean(Math.max(10, CC.num(CC.setelan('BLAST_BATCH')) || 20), true);
  return hasil;
};
