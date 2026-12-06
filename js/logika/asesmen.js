/* =====================================================================
 * EduClass — logika/asesmen.js  (= Logika_Asesmen.gs)
 * Bank soal, ujian online dengan jendela waktu, simpan jawaban per batch
 * (CacheService, tanpa lock), koreksi otomatis PG, rekap & analisis per soal.
 * KEAMANAN: kunci & pembahasan TIDAK PERNAH dikirim ke siswa/wali sebelum
 * waktu_tutup lewat. Satu siswa = satu jawaban final per ujian.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {}; CC.def = CC.def || function (n, o) { CC.A[n] = o; }; CC.SEMUA = CC.SEMUA || ['admin', 'tutor', 'siswa', 'ortu']; CC.STAF = CC.STAF || ['admin', 'tutor'];
CC.HURUF = 'ABCDEF';

CC.faseUjian = function (u, now) {
  now = now || CC.kini(); if (u.status === 'draf') return 'draf';
  if (now < CC.ms(u.waktu_buka)) return 'terjadwal'; if (now <= CC.ms(u.waktu_tutup)) return 'berlangsung'; return 'selesai';
};
CC.soalUjian = function (u) { return CC.json(u.soal, []); };
CC.idHasil = function (idUjian, idSiswa) { return 'H-' + idUjian + '-' + idSiswa; };
CC.acakUrut = function (arr, benih) {
  var h = 2166136261; for (var i = 0; i < benih.length; i++) { h ^= benih.charCodeAt(i); h = Math.imul(h, 16777619); }
  var a = arr.slice(), rnd = function () { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
  for (var j = a.length - 1; j > 0; j--) { var k = Math.floor(rnd() * (j + 1)), t = a[j]; a[j] = a[k]; a[k] = t; } return a;
};
CC.batasUjian = function (u, h) { return Math.min(CC.ms(h.mulai) + CC.num(u.durasi) * 60e3, CC.ms(u.waktu_tutup)); };
CC.nilaiJawaban = function (u, jawaban) {
  var ids = CC.soalUjian(u), bank = CC.peta('Soal', 'id_soal'), benar = 0, total = 0;
  ids.forEach(function (id) { var s = bank[id]; if (!s) return; total++; if (jawaban[id] && String(jawaban[id]).toUpperCase() === String(s.kunci).toUpperCase()) benar++; });
  return { benar: benar, total: total, skor: total ? CC.bulat(benar / total * 100) : 0 };
};
CC.finalkan = function (ctx, u, h, jawaban) {
  var n = CC.nilaiJawaban(u, jawaban), now = CC.sekarang();
  CC.env.db.update('Hasil_Ujian', h.id_hasil, { status: 'final', skor: n.skor, benar: n.benar, total: n.total, tanggal: now, detail_jawaban: JSON.stringify(jawaban) });
  CC.env.kv.del('jwb_' + h.id_hasil);
  CC.hitungPeringkat(u.id_kelas, CC.periodeDari(now));
  var s = CC.env.db.get('Siswa', h.id_siswa);
  if (s) CC.antreNotif('HASIL_UJIAN', CC.penerimaSiswa(s.id_siswa, true).map(function (p) { p.vars = { judul: u.judul, skor: n.skor, siswa: s.nama }; p.ref = h.id_hasil; return p; }));
  CC.log(ctx, 'kirim_ujian', 'Hasil_Ujian', { ujian: u.judul, siswa: s ? s.nama : h.id_siswa, skor: n.skor });
  return n;
};
CC.finalisasiKedaluwarsa = function () {
  var now = CC.kini(), um = CC.peta('Ujian', 'id_ujian'), n = 0;
  CC.semua('Hasil_Ujian').forEach(function (h) {
    var u = um[h.id_ujian]; if (h.status !== 'berjalan' || !u || now < CC.batasUjian(u, h) + 120e3) return;
    var jw = CC.json(CC.env.kv.get('jwb_' + h.id_hasil), null) || CC.json(h.detail_jawaban, {});
    CC.finalkan({ u: { id: 'sistem', n: 'Sistem (waktu habis)' } }, u, h, jw); n++;
  });
  return n;
};

/* ---------------- BANK SOAL (staf) ---------------- */
CC.def('soal.list', { roles: CC.STAF, fn: function (ctx) {
  var pakai = {}; CC.semua('Ujian').forEach(function (u) { CC.soalUjian(u).forEach(function (id) { pakai[id] = (pakai[id] || 0) + 1; }); });
  var rows = CC.semua('Soal').map(function (s) { return { id_soal: s.id_soal, mapel: s.mapel, tingkat: s.tingkat, kesulitan: s.kesulitan, tipe: s.tipe || 'PG', pertanyaan: s.pertanyaan, opsi: CC.json(s.opsi, []), kunci: s.kunci, pembahasan: s.pembahasan, dibuat_oleh: s.dibuat_oleh, milik: ctx.u.r === 'admin' || s.dibuat_oleh === ctx.u.id, dipakai: pakai[s.id_soal] || 0 }; });
  var f = function (k) { var m = {}; rows.forEach(function (r) { if (r[k]) m[r[k]] = 1; }); return Object.keys(m).sort(); };
  return { rows: rows, mapel: f('mapel'), tingkat: f('tingkat') };
} });

CC.bersihSoal = function (p) {
  var opsi = (p.opsi || []).map(function (o) { return CC.teks(o, 600); }).filter(function (o) { return o !== ''; }), kunci = String(p.kunci || '').toUpperCase(), f = {};
  if (!CC.teks(p.pertanyaan)) f.pertanyaan = 'Wajib diisi'; if (!CC.teks(p.mapel)) f.mapel = 'Wajib diisi';
  if (opsi.length < 2 || opsi.length > 6) f.opsi = 'Isi 2–6 pilihan jawaban';
  if (CC.HURUF.indexOf(kunci) < 0 || CC.HURUF.indexOf(kunci) >= opsi.length || !kunci) f.kunci = 'Kunci harus salah satu pilihan';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian soal.', f);
  return { mapel: CC.teks(p.mapel, 60), tingkat: CC.teks(p.tingkat, 30) || 'UMUM', kesulitan: ['mudah', 'sedang', 'sulit'].indexOf(p.kesulitan) >= 0 ? p.kesulitan : 'sedang', tipe: 'PG', pertanyaan: CC.teks(p.pertanyaan, 3000), opsi: JSON.stringify(opsi), kunci: kunci, pembahasan: CC.teks(p.pembahasan, 3000) };
};
CC.def('soal.simpan', { roles: CC.STAF, tulis: true, fn: function (ctx, p) {
  var db = CC.env.db, b = CC.bersihSoal(p), id = p.id_soal;
  if (id) { var lama = db.get('Soal', id); if (!lama) throw CC.galat('NOT_FOUND', 'Soal tidak ditemukan.'); if (ctx.u.r !== 'admin' && lama.dibuat_oleh !== ctx.u.id) throw CC.galat('FORBIDDEN', 'Hanya pembuat soal atau admin yang dapat mengubah.'); db.update('Soal', id, b); }
  else { id = CC.id('SOL'); db.insert('Soal', [Object.assign({ id_soal: id, dibuat_oleh: ctx.u.id, dibuat: CC.sekarang() }, b)]); }
  CC.log(ctx, p.id_soal ? 'ubah_soal' : 'buat_soal', 'Soal', id);
  return { id_soal: id, pesan: 'Soal disimpan.' };
} });
CC.def('soal.impor', { roles: CC.STAF, tulis: true, fn: function (ctx, p) {
  var rows = p.baris || [], ok = [], gagal = [];
  if (rows.length > 300) throw CC.galat('VALIDATION', 'Maksimal 300 soal sekali impor.');
  rows.forEach(function (r, i) { try { var b = CC.bersihSoal({ mapel: r.mapel, tingkat: r.tingkat, kesulitan: r.kesulitan, pertanyaan: r.pertanyaan, opsi: [r.A, r.B, r.C, r.D, r.E], kunci: r.kunci, pembahasan: r.pembahasan }); ok.push(Object.assign({ id_soal: CC.id('SOL'), dibuat_oleh: ctx.u.id, dibuat: CC.sekarang() }, b)); } catch (e) { gagal.push('Baris ' + (i + 1) + ': ' + Object.keys(e.fields || {}).join(', ')); } });
  if (ok.length) CC.env.db.insert('Soal', ok);
  CC.log(ctx, 'impor_soal', 'Soal', ok.length + ' soal');
  return { masuk: ok.length, gagal: gagal, pesan: ok.length + ' soal diimpor' + (gagal.length ? ', ' + gagal.length + ' dilewati.' : '.') };
} });
CC.def('soal.hapus', { roles: CC.STAF, tulis: true, fn: function (ctx, p) {
  var s = CC.env.db.get('Soal', p.id_soal); if (!s) throw CC.galat('NOT_FOUND', 'Soal tidak ditemukan.');
  if (ctx.u.r !== 'admin' && s.dibuat_oleh !== ctx.u.id) throw CC.galat('FORBIDDEN', 'Hanya pembuat soal atau admin yang dapat menghapus.');
  if (CC.semua('Ujian').some(function (u) { return u.status !== 'draf' && CC.soalUjian(u).indexOf(s.id_soal) >= 0; })) throw CC.galat('VALIDATION', 'Soal dipakai ujian yang sudah terbit, tidak bisa dihapus.');
  CC.env.db.hapus('Soal', s.id_soal); CC.log(ctx, 'hapus_soal', 'Soal', s.id_soal);
  return { pesan: 'Soal dihapus.' };
} });

/* ---------------- UJIAN ---------------- */
CC.def('ujian.list', { roles: CC.SEMUA, fn: function (ctx) {
  var pr = CC.profil(ctx), r = ctx.u.r, km = CC.peta('Kelas', 'id_kelas'), stat = {}, mine = {}, anak = {}, sm = CC.peta('Siswa', 'id_siswa');
  CC.semua('Hasil_Ujian').forEach(function (h) {
    if (h.status === 'final') { var x = stat[h.id_ujian] = stat[h.id_ujian] || { n: 0, s: 0 }; x.n++; x.s += CC.num(h.skor); }
    if (r === 'siswa' && h.id_siswa === pr.idSiswa) mine[h.id_ujian] = { status: h.status, skor: h.status === 'final' ? CC.num(h.skor) : null, id_hasil: h.id_hasil };
    if (r === 'ortu' && pr.anak.indexOf(h.id_siswa) >= 0) (anak[h.id_ujian] = anak[h.id_ujian] || []).push({ nama: (sm[h.id_siswa] || {}).nama, status: h.status, skor: h.status === 'final' ? CC.num(h.skor) : null, id_hasil: h.id_hasil });
  });
  var rows = CC.semua('Ujian').filter(function (u) { if (r === 'admin') return true; if (pr.kelas.indexOf(u.id_kelas) < 0) return false; return r === 'tutor' || u.status !== 'draf'; }).map(function (u) {
    var st = stat[u.id_ujian], o = { id_ujian: u.id_ujian, judul: u.judul, mapel: u.mapel, id_kelas: u.id_kelas, nama_kelas: km[u.id_kelas] ? km[u.id_kelas].nama_kelas : '-', durasi: CC.num(u.durasi), waktu_buka: u.waktu_buka, waktu_tutup: u.waktu_tutup, status: u.status, fase: CC.faseUjian(u), jumlah_soal: CC.soalUjian(u).length, kkm: CC.num(u.kkm) || CC.num(CC.setelan('KKM')), peserta: st ? st.n : 0, rata: st ? CC.bulat(st.s / st.n) : null };
    if (r === 'admin' || r === 'tutor') o.total_siswa = CC.siswaKelas(u.id_kelas).length;
    if (r === 'siswa') o.saya = mine[u.id_ujian] || { status: 'belum', skor: null };
    if (r === 'ortu') o.anak = anak[u.id_ujian] || [];
    return o;
  }).sort(function (a, b) { return CC.ms(b.waktu_buka) - CC.ms(a.waktu_buka); });
  return { rows: rows, sekarang: CC.kini() };
} });

CC.def('ujian.detail', { roles: CC.STAF, fn: function (ctx, p) {
  var u = CC.env.db.get('Ujian', p.id_ujian); if (!u) throw CC.galat('NOT_FOUND', 'Ujian tidak ditemukan.'); CC.cekKelas(ctx, u.id_kelas);
  return { ujian: Object.assign({}, u, { soal: CC.soalUjian(u), durasi: CC.num(u.durasi), kkm: CC.num(u.kkm) }), ada_hasil: CC.semua('Hasil_Ujian').some(function (h) { return h.id_ujian === u.id_ujian; }) };
} });

CC.def('ujian.simpan', { roles: CC.STAF, tulis: true, fn: function (ctx, p) {
  CC.wajib(p, ['judul', 'id_kelas', 'durasi', 'waktu_buka', 'waktu_tutup']); CC.cekKelas(ctx, p.id_kelas);
  var db = CC.env.db, bank = CC.peta('Soal', 'id_soal'), ids = (p.soal || []).filter(function (id) { return bank[id]; }), f = {};
  if (!ids.length) f.soal = 'Pilih minimal 1 soal dari bank';
  var dur = Math.round(CC.num(p.durasi)); if (dur < 5 || dur > 600) f.durasi = '5–600 menit';
  if (CC.ms(p.waktu_tutup) <= CC.ms(p.waktu_buka)) f.waktu_tutup = 'Harus setelah waktu buka';
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian ujian.', f);
  var baris = { judul: CC.teks(p.judul, 140), id_kelas: p.id_kelas, mapel: CC.teks(p.mapel, 60) || (bank[ids[0]] || {}).mapel || '', durasi: dur, waktu_buka: CC.fmt(CC.tgl(p.waktu_buka)), waktu_tutup: CC.fmt(CC.tgl(p.waktu_tutup)), status: p.status === 'terbit' ? 'terbit' : 'draf', soal: JSON.stringify(ids), acak: p.acak ? 'Y' : 'N', kkm: Math.round(CC.num(p.kkm)) || CC.num(CC.setelan('KKM')) };
  var id = p.id_ujian, lama = id ? db.get('Ujian', id) : null;
  if (id) {
    if (!lama) throw CC.galat('NOT_FOUND', 'Ujian tidak ditemukan.'); CC.cekKelas(ctx, lama.id_kelas);
    var adaHasil = CC.semua('Hasil_Ujian').some(function (h) { return h.id_ujian === id; });
    if (adaHasil && (JSON.stringify(CC.soalUjian(lama)) !== baris.soal || lama.id_kelas !== baris.id_kelas)) throw CC.galat('VALIDATION', 'Ujian sudah dikerjakan siswa: daftar soal dan kelas tidak boleh diubah.');
    db.update('Ujian', id, baris);
  } else { id = CC.id('UJN'); db.insert('Ujian', [Object.assign({ id_ujian: id, dibuat_oleh: ctx.u.id, dibuat: CC.sekarang() }, baris)]); }
  if (baris.status === 'terbit' && (!lama || lama.status !== 'terbit')) {
    var pen = []; CC.siswaKelas(baris.id_kelas).forEach(function (s) { pen = pen.concat(CC.penerimaSiswa(s, false)); });
    CC.antreNotif('UJIAN_TERBIT', pen.map(function (x) { x.vars = { judul: baris.judul, mapel: baris.mapel, buka: baris.waktu_buka, tutup: baris.waktu_tutup, durasi: dur }; x.ref = id; return x; }));
  }
  CC.log(ctx, p.id_ujian ? 'ubah_ujian' : 'buat_ujian', 'Ujian', { judul: baris.judul, status: baris.status });
  return { id_ujian: id, pesan: baris.status === 'terbit' ? 'Ujian diterbitkan.' : 'Ujian disimpan sebagai draf.' };
} });

CC.def('ujian.hapus', { roles: CC.STAF, tulis: true, fn: function (ctx, p) {
  var u = CC.env.db.get('Ujian', p.id_ujian); if (!u) throw CC.galat('NOT_FOUND', 'Ujian tidak ditemukan.'); CC.cekKelas(ctx, u.id_kelas);
  if (CC.semua('Hasil_Ujian').some(function (h) { return h.id_ujian === u.id_ujian; })) throw CC.galat('VALIDATION', 'Ujian sudah dikerjakan siswa, tidak bisa dihapus.');
  CC.env.db.hapus('Ujian', u.id_ujian); CC.log(ctx, 'hapus_ujian', 'Ujian', u.judul);
  return { pesan: 'Ujian dihapus.' };
} });

/* ---- siswa mengerjakan ---- */
CC.ambilUjianSiswa = function (ctx, idUjian) {
  var pr = CC.profil(ctx); if (!pr.idSiswa) throw CC.galat('FORBIDDEN', 'Profil siswa tidak ditemukan.');
  var u = CC.env.db.get('Ujian', idUjian); if (!u || u.status === 'draf' || pr.kelas.indexOf(u.id_kelas) < 0) throw CC.galat('NOT_FOUND', 'Ujian tidak tersedia untuk Anda.');
  return { u: u, pr: pr, h: CC.env.db.get('Hasil_Ujian', CC.idHasil(u.id_ujian, pr.idSiswa)) };
};
CC.def('ujian.mulai', { roles: ['siswa'], tulis: true, fn: function (ctx, p) {
  var x = CC.ambilUjianSiswa(ctx, p.id_ujian), u = x.u, h = x.h, now = CC.kini(), fase = CC.faseUjian(u, now);
  if (h && h.status === 'final') throw CC.galat('SUDAH', 'Anda sudah mengirim ujian ini. Nilai: ' + h.skor);
  if (fase === 'terjadwal') throw CC.galat('BELUM_BUKA', 'Ujian belum dibuka. Dibuka ' + u.waktu_buka + ' WIB.');
  if (fase === 'selesai' && !h) throw CC.galat('DITUTUP', 'Jendela ujian sudah ditutup ' + u.waktu_tutup + ' WIB.');
  var ids = CC.soalUjian(u);
  if (!h) { h = { id_hasil: CC.idHasil(u.id_ujian, x.pr.idSiswa), id_siswa: x.pr.idSiswa, id_ujian: u.id_ujian, mulai: CC.sekarang(), status: 'berjalan', skor: '', benar: '', total: ids.length, tanggal: '', detail_jawaban: '{}' }; CC.env.db.insert('Hasil_Ujian', [h]); CC.log(ctx, 'mulai_ujian', 'Hasil_Ujian', u.judul); }
  var simpan = CC.json(CC.env.kv.get('jwb_' + h.id_hasil), null) || CC.json(h.detail_jawaban, {}), batas = CC.batasUjian(u, h);
  if (now > batas + 120e3) { var n = CC.finalkan(ctx, u, h, simpan); return { selesai: true, skor: n.skor, pesan: 'Waktu ujian habis. Jawaban tersimpan sudah dikirim otomatis.' }; }
  var bank = CC.peta('Soal', 'id_soal'), urut = u.acak === 'Y' ? CC.acakUrut(ids, h.id_hasil) : ids;
  var soal = urut.filter(function (id) { return bank[id]; }).map(function (id) { var s = bank[id]; return { id: id, pertanyaan: s.pertanyaan, opsi: CC.json(s.opsi, []), mapel: s.mapel, tingkat: s.tingkat }; });
  var km = CC.env.db.get('Kelas', u.id_kelas);
  return { ujian: { id_ujian: u.id_ujian, judul: u.judul, mapel: u.mapel, durasi: CC.num(u.durasi), nama_kelas: km ? km.nama_kelas : '' }, siswa: { nama: x.pr.siswa.nama, id: x.pr.idSiswa }, soal: soal, jawaban: simpan, batas: batas, sekarang: now };
} });

CC.def('ujian.jawab', { roles: ['siswa'], tulis: true, tanpaKunci: true, fn: function (ctx, p) {
  var x = CC.ambilUjianSiswa(ctx, p.id_ujian), h = x.h;
  if (!h || h.status !== 'berjalan') throw CC.galat('VALIDATION', 'Sesi ujian tidak aktif.');
  if (CC.kini() > CC.batasUjian(x.u, h) + 60e3) throw CC.galat('DITUTUP', 'Waktu ujian habis.');
  var ids = CC.soalUjian(x.u), jw = {}; Object.keys(p.jawaban || {}).forEach(function (k) { if (ids.indexOf(k) >= 0 && CC.HURUF.indexOf(String(p.jawaban[k])) >= 0) jw[k] = String(p.jawaban[k]); });
  CC.env.kv.put('jwb_' + h.id_hasil, JSON.stringify(jw), 21600);
  return { tersimpan: Object.keys(jw).length, waktu: CC.kini() };
} });

CC.def('ujian.kirim', { roles: ['siswa'], tulis: true, fn: function (ctx, p) {
  var x = CC.ambilUjianSiswa(ctx, p.id_ujian), u = x.u, h = x.h;
  if (!h) throw CC.galat('VALIDATION', 'Anda belum memulai ujian ini.');
  if (h.status === 'final') throw CC.galat('SUDAH', 'Ujian ini sudah dikirim. Nilai: ' + h.skor);
  var ids = CC.soalUjian(u), jw = CC.json(CC.env.kv.get('jwb_' + h.id_hasil), null) || CC.json(h.detail_jawaban, {});
  if (CC.kini() <= CC.batasUjian(u, h) + 120e3) Object.keys(p.jawaban || {}).forEach(function (k) { if (ids.indexOf(k) >= 0 && CC.HURUF.indexOf(String(p.jawaban[k])) >= 0) jw[k] = String(p.jawaban[k]); });
  var n = CC.finalkan(ctx, u, h, jw);
  return { skor: n.skor, benar: n.benar, total: n.total, id_hasil: h.id_hasil, bolehReview: CC.kini() > CC.ms(u.waktu_tutup), waktu_tutup: u.waktu_tutup };
} });

/* ---------------- HASIL & ANALISIS ---------------- */
CC.def('hasil.list', { roles: CC.SEMUA, fn: function (ctx, p) {
  var pr = CC.profil(ctx), r = ctx.u.r, um = CC.peta('Ujian', 'id_ujian'), sm = CC.peta('Siswa', 'id_siswa'), km = CC.peta('Kelas', 'id_kelas');
  var baris = function (h) { var u = um[h.id_ujian] || {}; return { id_hasil: h.id_hasil, id_ujian: h.id_ujian, judul: u.judul || '-', mapel: u.mapel || '', nama_kelas: km[u.id_kelas] ? km[u.id_kelas].nama_kelas : '', id_siswa: h.id_siswa, nama: (sm[h.id_siswa] || {}).nama || '-', status: h.status, skor: h.status === 'final' ? CC.num(h.skor) : null, benar: CC.num(h.benar), total: CC.num(h.total), tanggal: h.tanggal || h.mulai, lulus: h.status === 'final' && CC.num(h.skor) >= (CC.num(u.kkm) || 70) }; };
  if (p.id_ujian) {
    var u = um[p.id_ujian]; if (!u) throw CC.galat('NOT_FOUND', 'Ujian tidak ditemukan.');
    if (r === 'admin' || r === 'tutor') {
      CC.cekKelas(ctx, u.id_kelas);
      var hm = {}; CC.semua('Hasil_Ujian').forEach(function (h) { if (h.id_ujian === u.id_ujian) hm[h.id_siswa] = h; });
      return { rows: CC.siswaKelas(u.id_kelas).map(function (s) { return hm[s] ? baris(hm[s]) : { id_siswa: s, nama: (sm[s] || {}).nama, status: 'belum', skor: null, id_ujian: u.id_ujian, judul: u.judul }; }) };
    }
  }
  var mil = r === 'siswa' ? [pr.idSiswa] : r === 'ortu' ? pr.anak : null;
  var rows = CC.semua('Hasil_Ujian').filter(function (h) {
    if (h.status !== 'final') return false; if (p.id_ujian && h.id_ujian !== p.id_ujian) return false;
    if (mil) return mil.indexOf(h.id_siswa) >= 0; if (r === 'tutor') return um[h.id_ujian] && pr.kelas.indexOf(um[h.id_ujian].id_kelas) >= 0; return true;
  }).map(baris).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
  return { rows: r === 'admin' ? rows.slice(0, 500) : rows };
} });

CC.def('hasil.review', { roles: CC.SEMUA, fn: function (ctx, p) {
  var h = CC.env.db.get('Hasil_Ujian', p.id_hasil); if (!h || h.status !== 'final') throw CC.galat('NOT_FOUND', 'Hasil tidak ditemukan.');
  CC.cekSiswa(ctx, h.id_siswa);
  var u = CC.env.db.get('Ujian', h.id_ujian) || {}, staf = ctx.u.r === 'admin' || ctx.u.r === 'tutor', buka = staf || CC.kini() > CC.ms(u.waktu_tutup);
  var bank = CC.peta('Soal', 'id_soal'), jw = CC.json(h.detail_jawaban, {});
  var item = CC.soalUjian(u).filter(function (id) { return bank[id]; }).map(function (id, i) { var s = bank[id], o = { no: i + 1, pertanyaan: s.pertanyaan, opsi: CC.json(s.opsi, []), jawaban: jw[id] || '' }; if (buka) { o.kunci = s.kunci; o.pembahasan = s.pembahasan; o.benar = o.jawaban === s.kunci; } return o; });
  return { ujian: { judul: u.judul, mapel: u.mapel, waktu_tutup: u.waktu_tutup }, siswa: CC.namaSiswa(h.id_siswa), skor: CC.num(h.skor), benar: CC.num(h.benar), total: CC.num(h.total), tanggal: h.tanggal, kunciTerbuka: buka, item: item, pesan: buka ? '' : 'Kunci & pembahasan dibuka setelah ujian ditutup (' + u.waktu_tutup + ' WIB).' };
} });

CC.def('hasil.analisis', { roles: CC.STAF, fn: function (ctx, p) {
  var u = CC.env.db.get('Ujian', p.id_ujian); if (!u) throw CC.galat('NOT_FOUND', 'Ujian tidak ditemukan.'); CC.cekKelas(ctx, u.id_kelas);
  var sm = CC.peta('Siswa', 'id_siswa'), bank = CC.peta('Soal', 'id_soal'), kkm = CC.num(u.kkm) || 70;
  var fin = CC.semua('Hasil_Ujian').filter(function (h) { return h.id_ujian === u.id_ujian && h.status === 'final'; });
  var skor = fin.map(function (h) { return CC.num(h.skor); }).sort(function (a, b) { return a - b; });
  var med = skor.length ? (skor.length % 2 ? skor[(skor.length - 1) / 2] : (skor[skor.length / 2 - 1] + skor[skor.length / 2]) / 2) : null;
  var dist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; skor.forEach(function (s) { dist[Math.min(9, Math.floor(s / 10))]++; });
  var jw = fin.map(function (h) { return CC.json(h.detail_jawaban, {}); });
  var perSoal = CC.soalUjian(u).filter(function (id) { return bank[id]; }).map(function (id, i) {
    var s = bank[id], opsi = CC.json(s.opsi, []), sebar = {}, benar = 0, kosong = 0;
    opsi.forEach(function (o, k) { sebar[CC.HURUF[k]] = 0; });
    jw.forEach(function (j) { var a = j[id]; if (!a) { kosong++; return; } sebar[a] = (sebar[a] || 0) + 1; if (a === s.kunci) benar++; });
    var pct = fin.length ? Math.round(benar / fin.length * 100) : 0;
    return { no: i + 1, id_soal: id, pertanyaan: s.pertanyaan, kunci: s.kunci, opsi: opsi, persen_benar: pct, sebaran: sebar, kosong: kosong, label: pct >= 75 ? 'Mudah' : pct >= 40 ? 'Sedang' : 'Sulit', kesulitan: s.kesulitan };
  });
  var sudah = {}; fin.forEach(function (h) { sudah[h.id_siswa] = 1; });
  var km = CC.env.db.get('Kelas', u.id_kelas);
  return { ujian: { id_ujian: u.id_ujian, judul: u.judul, mapel: u.mapel, nama_kelas: km ? km.nama_kelas : '', waktu_buka: u.waktu_buka, waktu_tutup: u.waktu_tutup, kkm: kkm, fase: CC.faseUjian(u) },
    ringkas: { peserta: fin.length, total_siswa: CC.siswaKelas(u.id_kelas).length, rata: skor.length ? CC.bulat(skor.reduce(function (a, b) { return a + b; }, 0) / skor.length) : null, maks: skor.length ? skor[skor.length - 1] : null, min: skor.length ? skor[0] : null, median: med, lulus: skor.filter(function (s) { return s >= kkm; }).length },
    distribusi: dist, perSoal: perSoal,
    peringkat: fin.map(function (h) { return { id_hasil: h.id_hasil, nama: (sm[h.id_siswa] || {}).nama || '-', skor: CC.num(h.skor), benar: CC.num(h.benar), total: CC.num(h.total), tanggal: h.tanggal }; }).sort(function (a, b) { return b.skor - a.skor; }),
    belum: CC.siswaKelas(u.id_kelas).filter(function (s) { return !sudah[s]; }).map(function (s) { return (sm[s] || {}).nama || s; }) };
} });
