/* =====================================================================
 * EduClass — logika/peringkat.js  (= Logika_Peringkat.gs)
 * Peringkat per kelas & improvement. Dihitung ulang SETELAH ujian dikirim
 * (bukan saat halaman dibuka). Siswa/wali melihat papan anonim
 * ("Siswa #3 dari 25"); nama lengkap hanya untuk admin & tutor.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {}; CC.def = CC.def || function (n, o) { CC.A[n] = o; }; CC.SEMUA = CC.SEMUA || ['admin', 'tutor', 'siswa', 'ortu']; CC.STAF = CC.STAF || ['admin', 'tutor'];

CC.periodeDari = function (tgl) {
  var mode = CC.setelan('PERINGKAT_PERIODE'), b = CC.fmt(CC.tgl(tgl) || CC.env.now(), 'bln');
  if (mode === 'semua') return 'SEMUA';
  if (mode === 'semester') return b.slice(0, 4) + '-S' + (CC.num(b.slice(5)) <= 6 ? 1 : 2);
  return b;
};
CC.labelPeriode = function (p) { if (p === 'SEMUA') return 'Semua waktu'; var m = String(p).match(/^(\d{4})-S(\d)$/); if (m) return 'Semester ' + m[2] + ' ' + m[1]; return CC.labelBulan(p); };

CC.hitungPeringkat = function (idKelas, periode) {
  var um = {}; CC.semua('Ujian').forEach(function (u) { if (u.id_kelas === idKelas) um[u.id_ujian] = u; });
  var per = {}, minU = Math.max(1, CC.num(CC.setelan('PERINGKAT_MIN_UJIAN')) || 1);
  CC.semua('Hasil_Ujian').forEach(function (h) {
    if (h.status !== 'final' || !um[h.id_ujian] || CC.periodeDari(h.tanggal) !== periode) return;
    (per[h.id_siswa] = per[h.id_siswa] || []).push({ skor: CC.num(h.skor), t: CC.ms(um[h.id_ujian].waktu_buka) || CC.ms(h.tanggal) });
  });
  var list = Object.keys(per).filter(function (s) { return per[s].length >= minU; }).map(function (s) {
    var a = per[s].sort(function (x, y) { return x.t - y.t; }), n = a.length;
    return { id_siswa: s, rata: CC.bulat(a.reduce(function (t, x) { return t + x.skor; }, 0) / n), n: n, akhir: a[n - 1].skor, selisih: n >= 2 ? CC.bulat(a[n - 1].skor - a[n - 2].skor) : null };
  });
  list.sort(function (a, b) { return b.rata - a.rata; });
  list.forEach(function (x, i) { x.rank = i > 0 && list[i - 1].rata === x.rata ? list[i - 1].rank : i + 1; });
  var imp = list.filter(function (x) { return x.selisih !== null; }).sort(function (a, b) { return b.selisih - a.selisih; });
  imp.forEach(function (x, i) { x.rankImp = i > 0 && imp[i - 1].selisih === x.selisih ? imp[i - 1].rankImp : i + 1; });
  var now = CC.sekarang();
  list.forEach(function (x) {
    var id = idKelas + '_' + periode + '_' + x.id_siswa;
    CC.upsert('Peringkat', id, { id_peringkat: id, id_siswa: x.id_siswa, id_kelas: idKelas, periode: periode, skor_rata: x.rata, peringkat: x.rank, dari: list.length, selisih_improvement: x.selisih === null ? '' : x.selisih, peringkat_improvement: x.rankImp || '', jumlah_ujian: x.n, skor_terakhir: x.akhir, dihitung: now });
  });
  return list.length;
};

CC.lencana = function (x, terbaikImp, sempurna) {
  var b = [];
  if (x.peringkat === 1) b.push({ id: 'juara1', label: 'Juara 1' }); else if (x.peringkat <= 3) b.push({ id: 'top3', label: 'Top 3' });
  if (terbaikImp && x.selisih !== null && x.selisih > 0 && x.selisih === terbaikImp) b.push({ id: 'naik', label: 'Paling Meningkat' });
  if (sempurna) b.push({ id: 'sempurna', label: 'Nilai Sempurna' });
  if (x.jumlah_ujian >= 3 && x.skor_rata >= 80) b.push({ id: 'konsisten', label: 'Konsisten 80+' });
  return b;
};

CC.def('peringkat.data', { roles: CC.SEMUA, fn: function (ctx, p) {
  var pr = CC.profil(ctx), r = ctx.u.r, staf = r === 'admin' || r === 'tutor', km = CC.peta('Kelas', 'id_kelas'), sm = CC.peta('Siswa', 'id_siswa');
  var opsi = (r === 'admin' ? CC.semua('Kelas').map(function (k) { return k.id_kelas; }) : pr.kelas).filter(function (k) { return km[k]; });
  var kelas = opsi.map(function (k) { return { id_kelas: k, nama_kelas: km[k].nama_kelas }; });
  if (!opsi.length) return { kelas: [], periode: [], rows: [] };
  var idK = opsi.indexOf(p.id_kelas) >= 0 ? p.id_kelas : opsi[0], semua = CC.semua('Peringkat').filter(function (x) { return x.id_kelas === idK; });
  var pm = {}; semua.forEach(function (x) { pm[x.periode] = 1; }); var periode = Object.keys(pm).sort().reverse(), kini = CC.periodeDari(CC.sekarang());
  var per = periode.indexOf(p.periode) >= 0 ? p.periode : periode.indexOf(kini) >= 0 ? kini : periode[0];
  var milik = r === 'siswa' ? [pr.idSiswa] : r === 'ortu' ? pr.anak : [], byId = {};
  var rows = semua.filter(function (x) { return x.periode === per; }).map(function (x) {
    var sel = x.selisih_improvement === '' ? null : CC.num(x.selisih_improvement), saya = milik.indexOf(x.id_siswa) >= 0, o = { peringkat: CC.num(x.peringkat), dari: CC.num(x.dari), skor_rata: CC.num(x.skor_rata), selisih: sel, peringkat_improvement: x.peringkat_improvement === '' ? null : CC.num(x.peringkat_improvement), jumlah_ujian: CC.num(x.jumlah_ujian), skor_terakhir: CC.num(x.skor_terakhir), saya: saya };
    o.nama = staf || saya ? (sm[x.id_siswa] || {}).nama || '-' : 'Siswa #' + o.peringkat;
    if (staf) { o.id_siswa = x.id_siswa; o.jenjang = (sm[x.id_siswa] || {}).jenjang; }
    byId[x.id_siswa] = o; return o;
  }).sort(function (a, b) { return a.peringkat - b.peringkat || b.skor_rata - a.skor_rata; });
  var imp = rows.filter(function (x) { return x.selisih !== null; }).sort(function (a, b) { return b.selisih - a.selisih; });
  var out = { kelas: kelas, id_kelas: idK, nama_kelas: km[idK].nama_kelas, periode: periode.map(function (x) { return { id: x, label: CC.labelPeriode(x) }; }), periode_aktif: per || '', label_periode: per ? CC.labelPeriode(per) : '-', rows: rows, podium: rows.slice(0, 3), improvement: imp.slice(0, 10), staf: staf, dihitung: (semua.filter(function (x) { return x.periode === per; })[0] || {}).dihitung || '' };
  if (!staf) {
    var um = {}; CC.semua('Ujian').forEach(function (u) { if (u.id_kelas === idK) um[u.id_ujian] = u; });
    out.saya = milik.map(function (idS) {
      var x = byId[idS]; if (!x) return { nama: (sm[idS] || {}).nama, kosong: true };
      var fin = CC.semua('Hasil_Ujian').filter(function (h) { return h.status === 'final' && um[h.id_ujian] && CC.periodeDari(h.tanggal) === per; });
      var sempurna = fin.some(function (h) { return h.id_siswa === idS && CC.num(h.skor) >= 100; });
      var seri = Object.keys(um).map(function (k) { var u = um[k], hs = fin.filter(function (h) { return h.id_ujian === k; }), mine = hs.filter(function (h) { return h.id_siswa === idS; })[0]; return mine ? { judul: u.judul, t: CC.ms(u.waktu_buka), skor: CC.num(mine.skor), rata: CC.bulat(hs.reduce(function (a, h) { return a + CC.num(h.skor); }, 0) / hs.length) } : null; }).filter(Boolean).sort(function (a, b) { return a.t - b.t; });
      return Object.assign({}, x, { lencana: CC.lencana(x, imp[0] ? imp[0].selisih : null, sempurna), seri: seri });
    });
  } else {
    var stat = {}; CC.semua('Peringkat').forEach(function (x) { if (x.periode !== per || !km[x.id_kelas] || (r === 'tutor' && pr.kelas.indexOf(x.id_kelas) < 0)) return; var s = stat[x.id_kelas] = stat[x.id_kelas] || { n: 0, t: 0 }; s.n++; s.t += CC.num(x.skor_rata); });
    out.antarKelas = Object.keys(stat).map(function (k) { return { id_kelas: k, nama_kelas: km[k].nama_kelas, rata: CC.bulat(stat[k].t / stat[k].n), peserta: stat[k].n }; }).sort(function (a, b) { return b.rata - a.rata; });
  }
  return out;
} });

CC.def('peringkat.hitung', { roles: CC.STAF, tulis: true, fn: function (ctx, p) {
  CC.cekKelas(ctx, p.id_kelas);
  var um = {}; CC.semua('Ujian').forEach(function (u) { if (u.id_kelas === p.id_kelas) um[u.id_ujian] = 1; });
  var per = {}; CC.semua('Hasil_Ujian').forEach(function (h) { if (h.status === 'final' && um[h.id_ujian]) per[CC.periodeDari(h.tanggal)] = 1; });
  var n = 0; Object.keys(per).forEach(function (x) { n += CC.hitungPeringkat(p.id_kelas, x); });
  CC.log(ctx, 'hitung_peringkat', 'Peringkat', p.id_kelas);
  return { pesan: 'Peringkat dihitung ulang (' + Object.keys(per).length + ' periode, ' + n + ' baris).' };
} });
