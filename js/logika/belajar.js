/* =====================================================================
 * EduClass — logika/belajar.js  (= Logika_Belajar.gs)
 * Learning Center: playlist video (YouTube unlisted, hanya ID disimpan),
 * dokumen materi (Google Drive), progres belajar per siswa.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {}; CC.def = CC.def || function (n, o) { CC.A[n] = o; }; CC.SEMUA = CC.SEMUA || ['admin', 'tutor', 'siswa', 'ortu']; CC.STAF = CC.STAF || ['admin', 'tutor'];

CC.idYoutube = function (s) {
  s = String(s || '').trim(); if (/^[\w-]{11}$/.test(s)) return s;
  var m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? m[1] : '';
};
CC.kelasList = function (s) { return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); };

/* playlist terlihat: admin semua; tutor = kelasnya / umum / buatannya; siswa = kelasnya / umum se-jenjang */
CC.playlistTerlihat = function (ctx, idSiswa) {
  var r = ctx.u.r, kelas, jenjang = '';
  if (idSiswa) { kelas = CC.kelasSiswa(idSiswa); var s = CC.env.db.get('Siswa', idSiswa); jenjang = s ? s.jenjang : ''; r = 'siswa'; }
  else { var pr = CC.profil(ctx); kelas = pr.kelas; if (pr.siswa) jenjang = pr.siswa.jenjang; }
  return CC.semua('Playlist').filter(function (p) {
    if (r === 'admin') return true;
    var kl = CC.kelasList(p.kelas);
    if (r === 'tutor') return !kl.length || p.dibuat_oleh === ctx.u.id || kl.some(function (k) { return kelas.indexOf(k) >= 0; });
    if (!kl.length) return !p.jenjang || !jenjang || p.jenjang === jenjang;
    return kl.some(function (k) { return kelas.indexOf(k) >= 0; });
  });
};
CC.materiTerlihat = function (ctx, idSiswa) {
  var pl = {}; CC.playlistTerlihat(ctx, idSiswa).forEach(function (p) { pl[p.id_playlist] = 1; });
  return CC.semua('Materi').filter(function (m) { return pl[m.id_playlist]; });
};
CC.bolehTulisPlaylist = function (ctx, p) {
  if (ctx.u.r === 'admin') return true; if (p.dibuat_oleh === ctx.u.id) return true;
  var kl = CC.kelasList(p.kelas), pr = CC.profil(ctx); return kl.length > 0 && kl.every(function (k) { return pr.kelas.indexOf(k) >= 0; });
};

CC.def('materi.list', { roles: ['admin', 'tutor', 'siswa'], fn: function (ctx) {
  var pr = CC.profil(ctx), pls = CC.playlistTerlihat(ctx), vis = {}, done = {};
  pls.forEach(function (p) { vis[p.id_playlist] = 1; });
  if (pr.idSiswa) CC.semua('Progres').forEach(function (x) { if (x.id_siswa === pr.idSiswa && x.status === 'selesai') done[x.id_materi] = x.tanggal_selesai || 1; });
  var materi = CC.semua('Materi').filter(function (m) { return vis[m.id_playlist]; }).map(function (m) {
    return { id_materi: m.id_materi, id_playlist: m.id_playlist, judul: m.judul, tipe: m.tipe, id_video: m.id_video, episode: CC.num(m.episode), durasi_menit: CC.num(m.durasi_menit), id_file_drive: m.id_file_drive, url_dokumen: m.url_dokumen, deskripsi: m.deskripsi, mapel: m.mapel, jenjang: m.jenjang, selesai: !!done[m.id_materi] };
  }).sort(function (a, b) { return a.episode - b.episode; });
  var km = CC.peta('Kelas', 'id_kelas');
  var playlist = pls.map(function (p) {
    var eps = materi.filter(function (m) { return m.id_playlist === p.id_playlist; }), sel = eps.filter(function (m) { return m.selesai; }).length, v = eps.filter(function (m) { return m.tipe === 'video'; });
    return { id_playlist: p.id_playlist, judul: p.judul, mapel: p.mapel, jenjang: p.jenjang, deskripsi: p.deskripsi, kelas: CC.kelasList(p.kelas), nama_kelas: CC.kelasList(p.kelas).map(function (k) { return km[k] ? km[k].nama_kelas : k; }),
      jumlah: eps.length, jumlah_video: v.length, durasi_menit: eps.reduce(function (a, m) { return a + m.durasi_menit; }, 0), selesai: sel, progres: eps.length ? Math.round(sel / eps.length * 100) : 0, sampul: (v[0] || {}).id_video || '', boleh_ubah: ctx.u.r !== 'siswa' && CC.bolehTulisPlaylist(ctx, p) };
  });
  var mapel = {}; playlist.forEach(function (p) { if (p.mapel) mapel[p.mapel] = 1; });
  return { playlist: playlist, materi: materi, mapel: Object.keys(mapel).sort() };
} });

CC.def('playlist.simpan', { roles: ['admin', 'tutor'], tulis: true, fn: function (ctx, p) {
  CC.wajib(p, ['judul', 'mapel']);
  var db = CC.env.db, kelas = (Array.isArray(p.kelas) ? p.kelas : CC.kelasList(p.kelas));
  if (ctx.u.r === 'tutor') { var pr = CC.profil(ctx); if (!kelas.length || kelas.some(function (k) { return pr.kelas.indexOf(k) < 0; })) throw CC.galat('VALIDATION', 'Tutor wajib memilih kelas sendiri.', { kelas: 'Pilih kelas Anda' }); }
  var baris = { judul: CC.teks(p.judul, 120), mapel: CC.teks(p.mapel, 60), jenjang: CC.teks(p.jenjang, 30), kelas: kelas.join(','), deskripsi: CC.teks(p.deskripsi, 500) };
  var id = p.id_playlist;
  if (id) { var lama = db.get('Playlist', id); if (!lama) throw CC.galat('NOT_FOUND', 'Playlist tidak ditemukan.'); if (!CC.bolehTulisPlaylist(ctx, lama)) throw CC.galat('FORBIDDEN', 'Playlist ini bukan milik kelas Anda.'); db.update('Playlist', id, baris); }
  else { id = CC.id('PLY'); db.insert('Playlist', [Object.assign({ id_playlist: id, dibuat_oleh: ctx.u.id, dibuat: CC.sekarang() }, baris)]); }
  CC.log(ctx, p.id_playlist ? 'ubah_playlist' : 'buat_playlist', 'Playlist', baris.judul);
  return { id_playlist: id, pesan: 'Playlist disimpan.' };
} });

CC.def('playlist.hapus', { roles: ['admin', 'tutor'], tulis: true, fn: function (ctx, p) {
  var db = CC.env.db, pl = db.get('Playlist', p.id_playlist); if (!pl) throw CC.galat('NOT_FOUND', 'Playlist tidak ditemukan.');
  if (!CC.bolehTulisPlaylist(ctx, pl)) throw CC.galat('FORBIDDEN', 'Playlist ini bukan milik kelas Anda.');
  CC.semua('Materi').filter(function (m) { return m.id_playlist === pl.id_playlist; }).forEach(function (m) { db.hapus('Materi', m.id_materi); });
  db.hapus('Playlist', pl.id_playlist); CC.log(ctx, 'hapus_playlist', 'Playlist', pl.judul);
  return { pesan: 'Playlist dan materinya dihapus.' };
} });

CC.def('materi.simpan', { roles: ['admin', 'tutor'], tulis: true, fn: function (ctx, p) {
  CC.wajib(p, ['id_playlist', 'judul', 'tipe']);
  var db = CC.env.db, pl = db.get('Playlist', p.id_playlist); if (!pl) throw CC.galat('VALIDATION', 'Playlist tidak ditemukan.', { id_playlist: 'Pilih playlist' });
  if (!CC.bolehTulisPlaylist(ctx, pl)) throw CC.galat('FORBIDDEN', 'Playlist ini bukan milik kelas Anda.');
  var baris = { id_playlist: pl.id_playlist, mapel: pl.mapel, jenjang: pl.jenjang, judul: CC.teks(p.judul, 140), tipe: p.tipe === 'dokumen' ? 'dokumen' : 'video', episode: Math.max(1, Math.round(CC.num(p.episode) || 1)), durasi_menit: Math.max(0, Math.round(CC.num(p.durasi_menit))), deskripsi: CC.teks(p.deskripsi, 600) };
  if (baris.tipe === 'video') {
    baris.link_video = CC.teks(p.link_video, 200); baris.id_video = CC.idYoutube(p.link_video);
    if (!baris.id_video) throw CC.galat('VALIDATION', 'Tautan YouTube tidak dikenali.', { link_video: 'Tempel tautan YouTube (unlisted)' });
  } else {
    baris.url_dokumen = CC.teks(p.url_dokumen, 300);
    if (p.berkas && p.berkas.data) { var f = CC.env.simpanBerkas(p.berkas, 'MATERI', true); baris.id_file_drive = f.id; baris.url_dokumen = f.url; }
    else if (!p.id_materi && !baris.url_dokumen) throw CC.galat('VALIDATION', 'Unggah berkas atau tempel tautan dokumen.', { berkas: 'Wajib' });
    var m = String(baris.url_dokumen || '').match(/\/d\/([\w-]{20,})/); if (m && !baris.id_file_drive) baris.id_file_drive = m[1];
  }
  var id = p.id_materi;
  if (id) { if (!db.get('Materi', id)) throw CC.galat('NOT_FOUND', 'Materi tidak ditemukan.'); db.update('Materi', id, baris); }
  else { id = CC.id('MTR'); db.insert('Materi', [Object.assign({ id_materi: id, dibuat_oleh: ctx.u.id, dibuat: CC.sekarang(), id_file_drive: '', link_video: '', id_video: '', url_dokumen: '' }, baris)]); }
  CC.log(ctx, p.id_materi ? 'ubah_materi' : 'buat_materi', 'Materi', baris.judul);
  return { id_materi: id, pesan: 'Materi disimpan.' };
} });

CC.def('materi.hapus', { roles: ['admin', 'tutor'], tulis: true, fn: function (ctx, p) {
  var db = CC.env.db, m = db.get('Materi', p.id_materi); if (!m) throw CC.galat('NOT_FOUND', 'Materi tidak ditemukan.');
  var pl = db.get('Playlist', m.id_playlist); if (pl && !CC.bolehTulisPlaylist(ctx, pl)) throw CC.galat('FORBIDDEN', 'Materi ini bukan milik kelas Anda.');
  db.hapus('Materi', m.id_materi); CC.log(ctx, 'hapus_materi', 'Materi', m.judul);
  return { pesan: 'Materi dihapus.' };
} });

CC.def('progres.tandai', { roles: ['siswa'], tulis: true, fn: function (ctx, p) {
  var pr = CC.profil(ctx); if (!pr.idSiswa) throw CC.galat('FORBIDDEN', 'Profil siswa tidak ditemukan.');
  var ok = CC.materiTerlihat(ctx).some(function (m) { return m.id_materi === p.id_materi; }); if (!ok) throw CC.galat('FORBIDDEN', 'Materi ini bukan untuk kelas Anda.');
  var id = pr.idSiswa + '_' + p.id_materi, sel = p.selesai !== false;
  CC.upsert('Progres', id, { id_progres: id, id_siswa: pr.idSiswa, id_materi: p.id_materi, status: sel ? 'selesai' : 'belum', tanggal_selesai: sel ? CC.sekarang() : '' });
  CC.log(ctx, sel ? 'materi_selesai' : 'materi_batal_selesai', 'Progres', p.id_materi);
  return { selesai: sel };
} });
