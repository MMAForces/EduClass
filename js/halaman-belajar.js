/* EduClass — Learning Center: playlist video (YouTube unlisted), dokumen (Drive), progres siswa */
Router.daftar('belajar', { judul: 'Learning Center', menu: 'belajar', muat: function () { return [['materi.list', {}]]; }, render: function (ctx) {
  if (ctx.args[0] === 'p') return renderPlaylist(ctx);
  return ctx.data().then(function (h) {
    if (ctx.basi()) return; var d = h[0], st = ctx.st, staf = Sesi.peran() !== 'siswa';
    st.mode = st.mode || 'video'; st.mapel = st.mapel || ''; st.q = st.q || '';
    var pl = d.playlist.filter(function (p) { return (!st.mapel || p.mapel === st.mapel) && (!st.q || (p.judul + ' ' + p.mapel).toLowerCase().indexOf(st.q.toLowerCase()) >= 0); });
    var dok = d.materi.filter(function (m) { return m.tipe === 'dokumen' && (!st.mapel || m.mapel === st.mapel); });
    ctx.el.innerHTML = kepalaHal('Playlist & Modul Belajar', 'Seri video bertahap dan dokumen materi sesuai kelasmu.', '<div class="grup-seg" role="tablist"><button data-aksi="mode" data-m="video" class="' + (st.mode === 'video' ? 'aktif' : '') + '">' + ikon('video', 'k') + ' ' + t('Video') + '</button><button data-aksi="mode" data-m="dokumen" class="' + (st.mode === 'dokumen' ? 'aktif' : '') + '">' + ikon('berkas', 'k') + ' ' + t('Dokumen') + '</button></div>' + (staf ? '<button class="tbl utama" data-aksi="baru">' + ikon('plus') + t('Playlist') + '</button>' : ''), 'Learning Center') +
      '<div class="kartu padat" style="margin-bottom:22px"><div class="alat-tabel" style="margin:0"><label class="kolom-cari">' + ikon('filter') + '<input type="search" id="cari-pl" placeholder="' + t('Filter playlist berdasarkan judul…') + '" value="' + esc(st.q) + '"></label><div class="baris-chip"><button class="chip ' + (!st.mapel ? 'aktif' : '') + '" data-aksi="mapel" data-v="">' + t('Semua mapel') + '</button>' + d.mapel.map(function (m) { return '<button class="chip ' + (st.mapel === m ? 'aktif' : '') + '" data-aksi="mapel" data-v="' + esc(m) + '">' + esc(m) + '</button>'; }).join('') + '</div></div></div>' +
      (st.mode === 'video' ? (pl.length ? '<div class="grid g3">' + pl.map(function (p) {
        return '<div class="kartu kartu-playlist" data-aksi="buka" data-id="' + p.id_playlist + '" tabindex="0" role="link">' + thumbPola(p.judul, p.mapel, p.sampul, p.jumlah) +
          '<div class="baris-chip"><span class="lencana ' + ({ 'Matematika': 'biru', 'Fisika': 'hijau', 'Kimia': 'kuning', 'Bahasa Inggris': 'ungu', 'TPS': 'merah' }[p.mapel] || 'krem') + '">' + esc(p.mapel) + '</span><span class="lencana krem">' + ikon('jam', 'k') + Math.floor(p.durasi_menit / 60) + 'j ' + (p.durasi_menit % 60) + 'm</span>' + (p.nama_kelas.length ? '<span class="lencana krem">' + esc(p.nama_kelas.length > 1 ? p.nama_kelas.length + ' ' + t('kelas') : p.nama_kelas[0]) + '</span>' : '<span class="lencana krem">' + t('Umum') + '</span>') + '</div>' +
          '<h3>' + esc(p.judul) + '</h3>' + (Sesi.peran() === 'siswa' ? '<div class="baris-tbl" style="justify-content:space-between"><span class="label">' + t('Progres') + '</span><b class="ui-teks">' + p.progres + '%</b></div>' + progres(p.progres) : '<small class="redup">' + p.jumlah + ' ' + t('materi') + ' · ' + esc(p.deskripsi || '') + '</small>') +
          (p.boleh_ubah ? '<div class="baris-tbl"><button class="tbl kecil" data-aksi="ubah" data-id="' + p.id_playlist + '">' + ikon('edit', 'k') + t('Edit') + '</button><button class="tbl kecil bahaya" data-aksi="hapus" data-id="' + p.id_playlist + '">' + ikon('hapus', 'k') + '</button></div>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="kartu">' + kosong(staf ? 'Belum ada playlist. Buat playlist pertama Anda.' : 'Belum ada materi untuk kelasmu.', 'video') + '</div>')
        : '<div class="kartu" id="tbl-dok"></div>');
    if (st.mode === 'dokumen') Tabel($('#tbl-dok', ctx.el), { id: 'dok', rows: dok, cari: ['judul', 'mapel'], perHal: 12, ekspor: false, kosong: 'Belum ada dokumen.', kolom: [
      { k: 'judul', label: 'Judul', fmt: function (v, r) { return '<b>' + esc(v) + '</b><br><small class="redup">' + esc(r.deskripsi || '') + '</small>'; } }, { k: 'mapel', label: 'Mapel', fmt: function (v) { return '<span class="lencana krem">' + esc(v) + '</span>'; } },
      { k: 'selesai', label: 'Status', urut: false, fmt: function (v) { return Sesi.peran() === 'siswa' ? status(v ? 'selesai' : 'belum', v ? 'Selesai' : 'Belum') : ''; } },
      { k: 'aksi', label: '', aksi: true, kelas: 'kanan', fmt: function (v, r) { return '<a class="tbl kecil utama" href="#/belajar/p/' + r.id_playlist + '?e=' + r.id_materi + '">' + ikon('mata', 'k') + t('Buka') + '</a>'; } }] });
    var cari = $('#cari-pl', ctx.el); cari.oninput = debounce(function () { st.q = cari.value; Router.tampilkan(true); }, 250);
    ctx.aksi({
      mode: function (ds) { st.mode = ds.m; Router.tampilkan(true); }, mapel: function (ds) { st.mapel = ds.v; Router.tampilkan(true); },
      buka: function (ds, el, e) { if (e.target.closest('button')) return; Router.pergi('#/belajar/p/' + ds.id); },
      baru: function () { formPlaylist(null); }, ubah: function (ds) { formPlaylist(d.playlist.filter(function (p) { return p.id_playlist === ds.id; })[0]); },
      hapus: function (ds, b) { Modal.konfirmasi(t('Hapus playlist?'), t('Semua materi di dalam playlist ini ikut terhapus.'), { bahaya: true, label: t('Hapus') }).then(function (y) { if (y) simpanAksi(b, 'playlist.hapus', { id_playlist: ds.id }); }); }
    });
    ctx.el.addEventListener('keydown', function (e) { var k = e.target.closest('[data-aksi="buka"]'); if (k && e.key === 'Enter') Router.pergi('#/belajar/p/' + k.dataset.id); });
  });
} });

function formPlaylist(p) {
  p = p || {}; var peranKini = Sesi.peran();
  Q('kelas.list', {}).then(function (kl) {
    var pilih = (p.kelas || []);
    var m = Modal.buka({ judul: t(p.id_playlist ? 'Edit playlist' : 'Playlist baru'), isi: '<form id="f-pl" class="form-grid dua">' + isian('judul', 'Judul playlist', { wajib: true, nilai: p.judul, penuh: true }) + isian('mapel', 'Mapel', { wajib: true, nilai: p.mapel, ph: 'Matematika' }) + isian('jenjang', 'Jenjang', { nilai: p.jenjang || 'SMA', opsi: ['SD', 'SMP', 'SMA', 'Umum'] }) +
      '<div class="isian penuh"><span class="label-isian">' + t('Kelas') + (peranKini === 'tutor' ? ' *' : '') + '</span><div class="baris-chip">' + kl.rows.map(function (k) { return '<label class="chip"><input type="checkbox" name="kelas" data-multi="1" value="' + k.id_kelas + '"' + (pilih.indexOf(k.id_kelas) >= 0 ? ' checked' : '') + '> ' + esc(k.nama_kelas) + '</label>'; }).join('') + '</div><span class="bantu">' + t(peranKini === 'admin' ? 'Kosongkan = terbuka untuk semua siswa sejenjang.' : 'Pilih kelas yang Anda ajar.') + '</span></div>' +
      isian('deskripsi', 'Deskripsi', { tipe: 'textarea', nilai: p.deskripsi, penuh: true }) + '</form>',
      tombol: [{ label: t('Batal'), tutup: true }, { label: t('Simpan'), kelas: 'utama', aksi: function (mm, b) { var f = $('#f-pl', mm.el), d = bacaForm(f); d.id_playlist = p.id_playlist; simpanAksi(b, 'playlist.simpan', d, { modal: mm, form: f }).catch(function () { }); } }] });
  });
}

function renderPlaylist(ctx) {
  var idp = ctx.args[1];
  return Q('materi.list', {}).then(function (d) {
    if (ctx.basi()) return;
    var p = d.playlist.filter(function (x) { return x.id_playlist === idp; })[0]; if (!p) throw new Error(t('Playlist tidak ditemukan atau bukan untuk kelas Anda.'));
    var eps = d.materi.filter(function (m) { return m.id_playlist === idp; }), siswa = Sesi.peran() === 'siswa';
    var kini = eps.filter(function (m) { return m.id_materi === ctx.q.e; })[0] || eps.filter(function (m) { return !m.selesai; })[0] || eps[0];
    var pemutar = !kini ? '<div class="pemutar"><div class="kosong-video">' + ikon('video', 'b') + '<p>' + t('Belum ada materi di playlist ini.') + '</p></div></div>'
      : kini.tipe === 'video' ? (kini.id_video ? '<div class="pemutar"><iframe src="https://www.youtube-nocookie.com/embed/' + esc(kini.id_video) + '?rel=0&modestbranding=1&playsinline=1" title="' + esc(kini.judul) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>' : '<div class="pemutar"><div class="kosong-video">' + ikon('video', 'b') + '<b class="ui-teks">' + esc(kini.judul) + '</b><p>' + t('Video contoh belum diatur. Tutor/admin dapat menempel tautan YouTube unlisted lewat tombol Edit.') + '</p></div></div>')
      : (kini.id_file_drive ? '<div class="pemutar" style="aspect-ratio:4/5;max-height:80vh;background:#fff"><iframe src="https://drive.google.com/file/d/' + esc(kini.id_file_drive) + '/preview" title="' + esc(kini.judul) + '" loading="lazy"></iframe></div>' : kini.url_dokumen ? '<div class="kartu krem">' + ikon('berkas', 'b') + '<p>' + t('Dokumen tersedia di tautan berikut.') + '</p><a class="tbl utama" target="_blank" rel="noopener" href="' + esc(kini.url_dokumen) + '">' + t('Buka dokumen') + ' ↗</a></div>' : '<div class="pemutar"><div class="kosong-video">' + ikon('berkas', 'b') + '<p>' + t('Dokumen contoh belum diunggah.') + '</p></div></div>');
    ctx.el.innerHTML = '<a class="tautan" href="#/belajar">' + ikon('kiri', 'k') + ' ' + t('Semua playlist') + '</a>' + kepalaHal(p.judul, p.deskripsi, p.boleh_ubah ? '<button class="tbl utama" data-aksi="tambah">' + ikon('plus') + t('Materi') + '</button>' : '', p.mapel) +
      '<div class="grid g21"><div class="tumpuk" style="align-content:start">' + pemutar + (kini ? '<div class="kartu"><div class="kartu-kepala"><div><span class="label">' + t('Episode') + ' ' + kini.episode + (kini.durasi_menit ? ' · ' + kini.durasi_menit + ' ' + t('menit') : '') + '</span><h2>' + esc(kini.judul) + '</h2></div>' +
        (siswa ? '<button class="tbl ' + (kini.selesai ? 'sukses' : 'utama') + '" data-aksi="tandai" data-id="' + kini.id_materi + '" data-sel="' + (kini.selesai ? '0' : '1') + '">' + ikon('cek') + t(kini.selesai ? 'Sudah selesai' : 'Tandai selesai') + '</button>' : '') +
        (p.boleh_ubah ? '<div class="baris-tbl"><button class="tbl kecil" data-aksi="ubah" data-id="' + kini.id_materi + '">' + ikon('edit', 'k') + t('Edit') + '</button><button class="tbl kecil bahaya" data-aksi="hapus" data-id="' + kini.id_materi + '">' + ikon('hapus', 'k') + '</button></div>' : '') + '</div><p class="redup">' + esc(kini.deskripsi || '') + '</p></div>' : '') + '</div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>' + t('Daftar materi') + '</h3>' + (siswa ? '<span class="lencana hijau">' + p.progres + '%</span>' : '<span class="lencana krem">' + eps.length + '</span>') + '</div>' + (siswa ? progres(p.progres) + '<div style="height:14px"></div>' : '') +
      '<div class="daftar-episode">' + (eps.map(function (m) { return '<button class="episode ' + (kini && m.id_materi === kini.id_materi ? 'aktif ' : '') + (m.selesai ? 'selesai' : '') + '" data-aksi="ep" data-id="' + m.id_materi + '"><span class="no">' + (m.selesai ? ikon('cek') : m.episode) + '</span><span><b>' + esc(m.judul) + '</b><small>' + ikon(m.tipe === 'video' ? 'video' : 'berkas', 'k') + ' ' + (m.tipe === 'video' ? (m.durasi_menit || '–') + ' ' + t('menit') : t('Dokumen')) + '</small></span>' + (kini && m.id_materi === kini.id_materi ? ikon('putar', 'k') : '') + '</button>'; }).join('') || kosong('Belum ada materi.')) + '</div></div></div>';
    ctx.aksi({
      ep: function (ds) { Router.pergi('#/belajar/p/' + idp + '?e=' + ds.id); },
      tandai: function (ds, b) { var sel = ds.sel === '1'; simpanAksi(b, 'progres.tandai', { id_materi: ds.id, selesai: sel }, { toast: false, lalu: function () { Toast.tampil(t(sel ? 'Materi ditandai selesai. Mantap!' : 'Tanda selesai dibatalkan.'), 'sukses'); var idx = eps.map(function (m) { return m.id_materi; }).indexOf(ds.id), nx = eps[idx + 1]; if (sel && nx) setTimeout(function () { if (location.hash.indexOf('#/belajar/p/' + idp) === 0) Router.pergi('#/belajar/p/' + idp + '?e=' + nx.id_materi); }, 300); } }); },
      tambah: function () { formMateri(p, null, eps.length + 1); }, ubah: function (ds) { formMateri(p, eps.filter(function (m) { return m.id_materi === ds.id; })[0]); },
      hapus: function (ds, b) { Modal.konfirmasi(t('Hapus materi?'), t('Materi dan progres siswa untuk materi ini tidak bisa dikembalikan.'), { bahaya: true, label: t('Hapus') }).then(function (y) { if (y) simpanAksi(b, 'materi.hapus', { id_materi: ds.id }, { lalu: function () { Router.pergi('#/belajar/p/' + idp); } }); }); }
    });
  });
}
function formMateri(p, m, epBaru) {
  m = m || { tipe: 'video', episode: epBaru };
  var md = Modal.buka({ judul: t(m.id_materi ? 'Edit materi' : 'Materi baru') + ' — ' + p.judul, isi: '<form id="f-mt" class="form-grid dua">' + isian('judul', 'Judul materi', { wajib: true, nilai: m.judul, penuh: true }) + isian('tipe', 'Tipe', { opsi: [{ v: 'video', l: t('Video YouTube') }, { v: 'dokumen', l: t('Dokumen (PDF/PPT/DOC)') }], nilai: m.tipe }) + isian('episode', 'Episode ke-', { tipe: 'number', nilai: m.episode }) +
    '<div class="penuh" data-tipe="video">' + isian('link_video', 'Tautan YouTube (unlisted)', { nilai: m.id_video ? 'https://youtu.be/' + m.id_video : '', ph: 'https://youtu.be/…', bantu: 'Video tetap di YouTube; aplikasi hanya menyimpan ID-nya.' }) + '</div>' + '<div data-tipe="video">' + isian('durasi_menit', 'Durasi (menit)', { tipe: 'number', nilai: m.durasi_menit || '' }) + '</div>' +
    '<div class="penuh" data-tipe="dokumen" hidden><div class="isian"><label for="f-berkas">' + t('Unggah berkas') + '</label><input id="f-berkas" type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,image/*"><span class="bantu">' + t('Maks. 10 MB, disimpan di folder Drive "Dokumen Materi". Atau tempel tautan Google Drive di bawah.') + '</span></div>' + isian('url_dokumen', 'Tautan dokumen (opsional)', { nilai: m.url_dokumen }) + '</div>' +
    isian('deskripsi', 'Deskripsi', { tipe: 'textarea', nilai: m.deskripsi, penuh: true }) + '</form>',
    tombol: [{ label: t('Batal'), tutup: true }, { label: t('Simpan'), kelas: 'utama', aksi: function (mm, b) {
      var f = $('#f-mt', mm.el), d = bacaForm(f); d.id_materi = m.id_materi; d.id_playlist = p.id_playlist;
      bacaBerkas($('#f-berkas', mm.el).files[0]).then(function (bk) { if (bk) d.berkas = bk; return simpanAksi(b, 'materi.simpan', d, { modal: mm, form: f }); }).catch(function (e) { if (!(e instanceof ApiError)) Toast.tampil(e.message, 'galat'); });
    } }] });
  var sel = $('[name=tipe]', md.el), ubahTipe = function () { $$('[data-tipe]', md.el).forEach(function (x) { x.hidden = x.dataset.tipe !== sel.value; }); }; sel.onchange = ubahTipe; ubahTipe();
}
