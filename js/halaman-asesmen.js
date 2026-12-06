/* EduClass — Assessment Center: bank soal, ujian (jendela waktu), hasil; tampilan siswa & orang tua */
Router.daftar('asesmen', { judul: 'Assessment Center', kerangka: 'tabel',
  muat: function (q) { var r = Sesi.peran(), tab = (q && q.tab) || (r === 'siswa' || r === 'ortu' ? 'ujian' : 'bank'); if (r === 'siswa' || r === 'ortu') return [['ujian.list', {}], ['hasil.list', {}]]; return tab === 'bank' ? [['soal.list', {}]] : tab === 'ujian' ? [['ujian.list', {}], ['kelas.list', {}]] : [['hasil.list', {}]]; },
  render: function (ctx) {
    var r = Sesi.peran(); return (r === 'siswa' || r === 'ortu') ? asesmenSiswa(ctx, r) : asesmenStaf(ctx);
  } });

function asesmenStaf(ctx) {
  var tab = ctx.q.tab || 'bank', def = Halaman.asesmen;
  return Promise.all(def.muat(ctx.q).map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
    if (ctx.basi()) return;
    ctx.el.innerHTML = kepalaHal('Assessment Center', 'Kelola bank soal, susun ujian UTBK & olimpiade, dan pantau penguasaan siswa.', '<button class="tbl info" data-aksi="soal-baru">' + ikon('plus') + t('Soal Baru') + '</button><button class="tbl utama" data-aksi="ujian-baru">' + ikon('plus') + t('Ujian Baru') + '</button>') +
      '<div class="tab-bar" role="tablist">' + [['bank', 'Bank Soal', 'clip'], ['ujian', 'Ujian', 'kalender'], ['hasil', 'Hasil', 'bars']].map(function (x) { return '<button role="tab" class="' + (tab === x[0] ? 'aktif' : '') + '" data-aksi="tab" data-t="' + x[0] + '">' + ikon(x[2], 'k') + t(x[1]) + '</button>'; }).join('') + '</div><div id="isi-tab"></div>';
    var w = $('#isi-tab', ctx.el);
    if (tab === 'bank') tabBank(w, h[0], ctx);
    if (tab === 'ujian') tabUjian(w, h[0], h[1], ctx);
    if (tab === 'hasil') Tabel(w, { id: 'hasil-staf', rows: h[0].rows, cari: ['nama', 'judul', 'nama_kelas'], filter: [{ k: 'nama_kelas', label: 'Kelas' }, { k: 'mapel', label: 'Mapel' }], ekspor: 'Rekap Nilai', perHal: 15, urutAwal: 'tanggal', arahAwal: -1, klik: function (x) { Router.pergi('#/review/' + x.id_hasil); }, kolom: [
      { k: 'nama', label: 'Siswa', fmt: function (v) { return '<b>' + esc(v) + '</b>'; } }, { k: 'judul', label: 'Ujian' }, { k: 'nama_kelas', label: 'Kelas', kelas: 'sembunyi-hp' }, { k: 'tanggal', label: 'Tanggal', kelas: 'sembunyi-hp', fmt: function (v) { return tgl(v); } },
      { k: 'benar', label: 'Benar', kelas: 'tengah sembunyi-hp', fmt: function (v, x) { return v + '/' + x.total; } }, { k: 'skor', label: 'Skor', kelas: 'kanan', fmt: function (v) { return nilaiWarna(v); } }] });
    if (ctx.q.baru) { setTimeout(function () { if (tab === 'bank') formSoal(null); else formUjian(null); }, 50); history.replaceState(null, '', '#/asesmen?tab=' + tab); }
    if (ctx.q.edit) { setTimeout(function () { formUjian(ctx.q.edit); }, 50); history.replaceState(null, '', '#/asesmen?tab=' + tab); }
    ctx.aksi({ tab: function (ds) { Router.pergi('#/asesmen?tab=' + ds.t); }, 'soal-baru': function () { formSoal(null); }, 'ujian-baru': function () { formUjian(null); } });
  });
}

function tabBank(w, d, ctx) {
  var st = ctx.st; st.mapel = st.mapel || ''; st.tingkat = st.tingkat || ''; st.q = st.q || '';
  var rows = d.rows.filter(function (s) { return (!st.mapel || s.mapel === st.mapel) && (!st.tingkat || s.tingkat === st.tingkat) && (!st.q || (s.pertanyaan + ' ' + s.id_soal).toLowerCase().indexOf(st.q.toLowerCase()) >= 0); });
  var hal = Math.min(st.hal || 1, Math.max(1, Math.ceil(rows.length / 12))); st.hal = hal;
  var wKes = { mudah: 'hijau', sedang: 'kuning', sulit: 'merah' };
  w.innerHTML = '<div class="kartu padat" style="margin-bottom:22px;display:grid;gap:12px"><div class="baris-chip"><span class="label">' + t('Mapel') + ':</span><button class="chip ' + (!st.mapel ? 'aktif' : '') + '" data-aksi="fm" data-v="">' + t('Semua') + '</button>' + d.mapel.map(function (m) { return '<button class="chip ' + (st.mapel === m ? 'aktif' : '') + '" data-aksi="fm" data-v="' + esc(m) + '">' + esc(m) + '</button>'; }).join('') + '</div>' +
    '<div class="baris-chip"><span class="label">' + t('Tingkat') + ':</span><button class="chip biru ' + (!st.tingkat ? 'aktif' : '') + '" data-aksi="ft" data-v="">' + t('Semua') + '</button>' + d.tingkat.map(function (m) { return '<button class="chip biru ' + (st.tingkat === m ? 'aktif' : '') + '" data-aksi="ft" data-v="' + esc(m) + '">' + esc(m) + '</button>'; }).join('') + '</div>' +
    '<div class="alat-tabel" style="margin:0"><label class="kolom-cari">' + ikon('cari') + '<input type="search" id="cari-soal" placeholder="' + t('Cari soal, topik, atau ID…') + '" value="' + esc(st.q) + '"></label><button class="tbl kecil" data-aksi="impor">' + ikon('unggah', 'k') + t('Impor') + '</button><button class="tbl kecil" data-aksi="ekspor-soal">' + ikon('unduh', 'k') + 'Excel</button></div></div>' +
    (rows.length ? '<div class="grid g3">' + rows.slice((hal - 1) * 12, hal * 12).map(function (s) {
      return '<div class="kartu kartu-soal"><div class="baris-chip"><span class="lencana biru">' + esc(s.mapel) + '</span><span class="lencana krem">' + esc(s.tingkat) + '</span><span class="lencana ' + (wKes[s.kesulitan] || 'krem') + '" style="margin-left:auto">' + esc(t(s.kesulitan)) + '</span></div><p class="teks">' + esc(s.pertanyaan.length > 220 ? s.pertanyaan.slice(0, 220) + '…' : s.pertanyaan) + '</p>' +
        '<div class="kaki"><span class="mono">#' + esc(s.id_soal.slice(-6)) + ' · PG' + (s.dipakai ? ' · ' + s.dipakai + '× ' + t('dipakai') : '') + '</span>' + (s.milik ? '<span class="baris-tbl"><button class="tautan" data-aksi="ubah" data-id="' + s.id_soal + '">' + t('Edit') + ' ' + ikon('edit', 'k') + '</button><button class="tautan" style="color:var(--merah-tua)" data-aksi="hapus" data-id="' + s.id_soal + '" aria-label="' + t('Hapus') + '">' + ikon('hapus', 'k') + '</button></span>' : '<button class="tautan" data-aksi="lihat" data-id="' + s.id_soal + '">' + t('Lihat') + '</button>') + '</div></div>';
    }).join('') + '</div><div class="paginasi"><span>' + rows.length + ' ' + t('soal') + '</span>' + (rows.length > 12 ? '<span class="baris-tbl"><button class="tbl kecil" data-aksi="hal" data-d="-1"' + (hal <= 1 ? ' disabled' : '') + '>' + ikon('kiri', 'k') + '</button><b>' + hal + '/' + Math.ceil(rows.length / 12) + '</b><button class="tbl kecil" data-aksi="hal" data-d="1"' + (hal >= Math.ceil(rows.length / 12) ? ' disabled' : '') + '>' + ikon('kanan', 'k') + '</button></span>' : '') + '</div>' : '<div class="kartu">' + kosong('Tidak ada soal yang cocok.', 'clip') + '</div>');
  var c = $('#cari-soal', w); c.oninput = debounce(function () { st.q = c.value; st.hal = 1; Router.tampilkan(true); }, 250);
  var cari = function (id) { return d.rows.filter(function (s) { return s.id_soal === id; })[0]; };
  ctx.aksi({ fm: function (ds) { st.mapel = ds.v; st.hal = 1; Router.tampilkan(true); }, ft: function (ds) { st.tingkat = ds.v; st.hal = 1; Router.tampilkan(true); }, hal: function (ds) { st.hal += +ds.d; Router.tampilkan(true); },
    ubah: function (ds) { formSoal(cari(ds.id)); }, lihat: function (ds) { formSoal(cari(ds.id), true); }, impor: formImpor,
    hapus: function (ds, b) { Modal.konfirmasi(t('Hapus soal?'), t('Soal yang sudah dipakai ujian terbit tidak bisa dihapus.'), { bahaya: true, label: t('Hapus') }).then(function (y) { if (y) simpanAksi(b, 'soal.hapus', { id_soal: ds.id }); }); },
    'ekspor-soal': function () { Ekspor.xlsx('Bank Soal', ['ID', 'Mapel', 'Tingkat', 'Kesulitan', 'Pertanyaan', 'A', 'B', 'C', 'D', 'E', 'Kunci', 'Pembahasan'], rows.map(function (s) { return [s.id_soal, s.mapel, s.tingkat, s.kesulitan, s.pertanyaan, s.opsi[0], s.opsi[1], s.opsi[2], s.opsi[3], s.opsi[4] || '', s.kunci, s.pembahasan]; })); } });
}

function formSoal(s, lihat) {
  s = s || { opsi: ['', '', '', ''], kunci: 'A', kesulitan: 'sedang', tingkat: 'UTBK' };
  var opsi = s.opsi.concat(['', '', '', '', '', '']).slice(0, Math.max(4, s.opsi.length));
  var isiOpsi = function () { return opsi.map(function (o, i) { var h = 'ABCDEF'[i]; return '<div class="isian"><label class="centang" style="min-height:0"><input type="radio" name="kunci" value="' + h + '"' + (s.kunci === h ? ' checked' : '') + '> ' + t('Pilihan') + ' ' + h + (s.kunci === h ? ' (' + t('kunci') + ')' : '') + '</label><input name="opsi_' + i + '" value="' + esc(o) + '"' + (lihat ? ' readonly' : '') + '></div>'; }).join(''); };
  Modal.buka({ judul: t(lihat ? 'Detail soal' : s.id_soal ? 'Edit soal' : 'Soal baru'), lebar: true, isi: '<form id="f-soal" class="form-grid dua">' + isian('mapel', 'Mapel', { wajib: true, nilai: s.mapel, ph: 'Matematika' }) + isian('tingkat', 'Tingkat', { nilai: s.tingkat, opsi: ['UTBK', 'SMA', 'SMP', 'SD', 'OLIMPIADE', 'UMUM'] }) + isian('kesulitan', 'Kesulitan', { nilai: s.kesulitan, opsi: [{ v: 'mudah', l: t('mudah') }, { v: 'sedang', l: t('sedang') }, { v: 'sulit', l: t('sulit') }] }) + '<div></div>' +
    isian('pertanyaan', 'Pertanyaan', { tipe: 'textarea', wajib: true, nilai: s.pertanyaan, penuh: true }) + '<div class="penuh form-grid dua" id="opsi-wrap" data-galat-opsi>' + isiOpsi() + '</div>' + (lihat ? '' : '<div class="penuh baris-tbl"><button type="button" class="tbl kecil" id="tambah-opsi">' + ikon('plus', 'k') + t('Tambah pilihan') + '</button><input type="hidden" name="opsi"></div>') +
    isian('pembahasan', 'Pembahasan', { tipe: 'textarea', nilai: s.pembahasan, penuh: true, bantu: 'Ditampilkan ke siswa setelah ujian ditutup.' }) + '</form>',
    tombol: lihat ? [{ label: t('Tutup'), tutup: true }] : [{ label: t('Batal'), tutup: true }, { label: t('Simpan soal'), kelas: 'utama', aksi: function (m, b) {
      var f = $('#f-soal', m.el), d = bacaForm(f); d.opsi = opsi.map(function (o, i) { return (f['opsi_' + i] || {}).value || ''; }).filter(function (x) { return x.trim(); }); d.id_soal = s.id_soal;
      simpanAksi(b, 'soal.simpan', d, { modal: m, form: f }).catch(function (er) { if (er.fields && (er.fields.opsi || er.fields.kunci)) Toast.tampil(t(er.fields.opsi || er.fields.kunci), 'galat'); });
    } }],
    siap: function (m) { var tb = $('#tambah-opsi', m.el); if (tb) tb.onclick = function () { var f = $('#f-soal', m.el); opsi = opsi.map(function (o, i) { return f['opsi_' + i].value; }); s.kunci = (bacaForm(f).kunci || s.kunci); if (opsi.length < 6) opsi.push(''); $('#opsi-wrap', m.el).innerHTML = isiOpsi(); }; } });
}

function formImpor() {
  Modal.buka({ judul: t('Impor soal dari Excel/Sheets'), lebar: true, isi: '<p>' + t('Salin baris dari Excel/Google Sheets (dengan baris judul) lalu tempel di bawah. Kolom:') + '</p><p class="mono kartu krem padat">mapel · tingkat · kesulitan · pertanyaan · A · B · C · D · E · kunci · pembahasan</p><textarea class="inp" id="impor-teks" style="min-height:220px" placeholder="mapel\ttingkat\tkesulitan\tpertanyaan\tA\tB\tC\tD\tE\tkunci\tpembahasan"></textarea><p class="redup kecil-teks">' + t('Maksimal 300 soal sekali impor. Baris yang tidak valid dilewati.') + '</p>',
    tombol: [{ label: t('Batal'), tutup: true }, { label: t('Impor'), kelas: 'utama', aksi: function (m, b) {
      var tx = $('#impor-teks', m.el).value.trim(); if (!tx) return Toast.tampil(t('Tempel data dulu.'), 'galat');
      var baris = tx.split(/\r?\n/).map(function (l) { return l.split(l.indexOf('\t') >= 0 ? '\t' : /;(?=(?:[^"]*"[^"]*")*[^"]*$)/); }), kep = baris[0].map(function (x) { return x.trim().toLowerCase(); }), mulai = kep.indexOf('pertanyaan') >= 0 ? 1 : 0;
      var kol = mulai ? kep : ['mapel', 'tingkat', 'kesulitan', 'pertanyaan', 'a', 'b', 'c', 'd', 'e', 'kunci', 'pembahasan'];
      var rows = baris.slice(mulai).map(function (r) { var o = {}; kol.forEach(function (k, i) { o[k.length === 1 ? k.toUpperCase() : k] = (r[i] || '').replace(/^"|"$/g, '').trim(); }); return o; });
      simpanAksi(b, 'soal.impor', { baris: rows }, { modal: m });
    } }] });
}

function tabUjian(w, d, kl, ctx) {
  Tabel(w, { id: 'ujian-staf', rows: d.rows, cari: ['judul', 'nama_kelas', 'mapel'], filter: [{ k: 'fase', label: 'Status', opsi: [{ v: 'draf', l: 'Draf' }, { v: 'terjadwal', l: 'Terjadwal' }, { v: 'berlangsung', l: 'Berlangsung' }, { v: 'selesai', l: 'Selesai' }] }, { k: 'nama_kelas', label: 'Kelas' }], ekspor: 'Daftar Ujian', perHal: 12, kolom: [
    { k: 'judul', label: 'Ujian', fmt: function (v, x) { return '<b>' + esc(v) + '</b><br><small class="redup">' + esc(x.mapel) + ' · ' + x.jumlah_soal + ' ' + t('soal') + ' · ' + x.durasi + ' ' + t('menit') + '</small>'; } },
    { k: 'nama_kelas', label: 'Kelas', kelas: 'sembunyi-hp' }, { k: 'waktu_buka', label: 'Jendela waktu', kelas: 'sembunyi-hp', fmt: function (v, x) { return '<small>' + tgl(v) + '<br>→ ' + tgl(x.waktu_tutup) + '</small>'; } },
    { k: 'fase', label: 'Status', fmt: function (v) { return status(v); } }, { k: 'peserta', label: 'Peserta', kelas: 'tengah', fmt: function (v, x) { return v + '/' + x.total_siswa; } }, { k: 'rata', label: 'Rata', kelas: 'kanan', fmt: function (v) { return nilaiWarna(v); } },
    { k: 'aksi', label: '', aksi: true, fmt: function (v, x) { return '<div class="aksi"><a class="tbl kecil info" href="#/hasil/' + x.id_ujian + '" aria-label="' + t('Hasil') + '">' + ikon('bars', 'k') + '</a><button class="tbl kecil" data-aksi="ubah" data-id="' + x.id_ujian + '" aria-label="' + t('Edit') + '">' + ikon('edit', 'k') + '</button>' + (x.peserta ? '' : '<button class="tbl kecil bahaya" data-aksi="hapus" data-id="' + x.id_ujian + '" aria-label="' + t('Hapus') + '">' + ikon('hapus', 'k') + '</button>') + '</div>'; } }] });
  ctx.aksi({ ubah: function (ds) { formUjian(ds.id); }, hapus: function (ds, b) { Modal.konfirmasi(t('Hapus ujian?'), t('Ujian yang belum dikerjakan siswa akan dihapus permanen.'), { bahaya: true, label: t('Hapus') }).then(function (y) { if (y) simpanAksi(b, 'ujian.hapus', { id_ujian: ds.id }); }); } });
}

function formUjian(id) {
  Promise.all([Q('kelas.list', {}), Q('soal.list', {}), id ? Q('ujian.detail', { id_ujian: id }) : Promise.resolve(null)]).then(function (h) {
    var kelas = h[0].rows, bank = h[1].rows, det = h[2], u = det ? det.ujian : { durasi: 90, kkm: 70, acak: 'Y', status: 'draf', soal: [] }, terkunci = det && det.ada_hasil;
    var besok = new Date(Date.now() + 864e5), iso = function (d) { var z = new Date(d.getTime() + 7 * 3600e3); return z.toISOString().slice(0, 16); };
    var pilih = {}; (u.soal || []).forEach(function (x) { pilih[x] = 1; });
    var st = { mapel: '' };
    var daftarSoal = function () { return bank.filter(function (s) { return !st.mapel || s.mapel === st.mapel; }).map(function (s) { return '<label class="kartu-mini" style="grid-template-columns:auto 1fr;align-items:start;box-shadow:none;padding:10px"><input type="checkbox" value="' + s.id_soal + '"' + (pilih[s.id_soal] ? ' checked' : '') + (terkunci ? ' disabled' : '') + ' style="width:22px;height:22px;margin:2px 0 0"><span><span class="baris-chip" style="margin-bottom:4px"><span class="lencana biru">' + esc(s.mapel) + '</span><span class="lencana krem">' + esc(s.tingkat) + '</span><span class="lencana krem">' + esc(t(s.kesulitan)) + '</span></span><small>' + esc(s.pertanyaan.slice(0, 140)) + '</small></span></label>'; }).join(''); };
    var mapel = []; bank.forEach(function (s) { if (mapel.indexOf(s.mapel) < 0) mapel.push(s.mapel); });
    var m = Modal.buka({ judul: t(id ? 'Edit ujian' : 'Ujian baru'), lebar: true, isi: '<form id="f-uj" class="form-grid dua">' + isian('judul', 'Judul ujian', { wajib: true, nilai: u.judul, penuh: true, ph: 'Tryout #6: Matematika' }) +
      isian('id_kelas', 'Kelas', { wajib: true, opsi: kelas.map(function (k) { return { v: k.id_kelas, l: k.nama_kelas }; }), nilai: u.id_kelas, kosong: t('Pilih kelas'), attr: terkunci ? ' disabled' : '' }) + isian('mapel', 'Mapel (label)', { nilai: u.mapel, ph: t('otomatis dari soal') }) +
      isian('waktu_buka', 'Waktu buka (WIB)', { tipe: 'datetime-local', wajib: true, nilai: toLocalInput(u.waktu_buka) || iso(besok).slice(0, 11) + '08:00' }) + isian('waktu_tutup', 'Waktu tutup (WIB)', { tipe: 'datetime-local', wajib: true, nilai: toLocalInput(u.waktu_tutup) || iso(besok).slice(0, 11) + '21:00' }) +
      isian('durasi', 'Durasi (menit)', { tipe: 'number', wajib: true, nilai: u.durasi }) + isian('kkm', 'KKM', { tipe: 'number', nilai: u.kkm }) +
      '<label class="centang"><input type="checkbox" name="acak"' + (u.acak !== 'N' ? ' checked' : '') + '> ' + t('Acak urutan soal per siswa') + '</label>' + isian('status', 'Status', { opsi: [{ v: 'draf', l: t('Draf (belum terlihat siswa)') }, { v: 'terbit', l: t('Terbit (siswa diberi notifikasi)') }], nilai: u.status }) +
      '<div class="isian penuh" data-galat-soal><input type="hidden" name="soal"><div class="baris-tbl" style="justify-content:space-between"><span class="label-isian">' + t('Soal dari bank') + ' · <b id="jml-pilih">' + Object.keys(pilih).length + '</b> ' + t('dipilih') + '</span><select class="inp" id="f-mapel" style="width:auto;min-height:40px"><option value="">' + t('Semua mapel') + '</option>' + mapel.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></div>' + (terkunci ? '<p class="lencana merah">' + t('Sudah ada siswa yang mengerjakan: daftar soal & kelas dikunci.') + '</p>' : '') + '<div id="daftar-soal" style="display:grid;gap:8px;max-height:340px;overflow:auto;padding:4px">' + daftarSoal() + '</div></div></form>',
      tombol: [{ label: t('Batal'), tutup: true }, { label: t('Simpan'), kelas: 'utama', aksi: function (mm, b) {
        var f = $('#f-uj', mm.el), d = bacaForm(f); d.id_ujian = id; d.soal = Object.keys(pilih); d.waktu_buka = fromLocalInput(d.waktu_buka); d.waktu_tutup = fromLocalInput(d.waktu_tutup); if (terkunci) d.id_kelas = u.id_kelas;
        simpanAksi(b, 'ujian.simpan', d, { modal: mm, form: f }).catch(function (er) { if (er.fields && er.fields.soal) Toast.tampil(t(er.fields.soal), 'galat'); });
      } }] });
    var ds = $('#daftar-soal', m.el);
    ds.addEventListener('change', function (e) { if (e.target.type === 'checkbox') { if (e.target.checked) pilih[e.target.value] = 1; else delete pilih[e.target.value]; $('#jml-pilih', m.el).textContent = Object.keys(pilih).length; } });
    $('#f-mapel', m.el).onchange = function (e) { st.mapel = e.target.value; ds.innerHTML = daftarSoal(); };
  }).catch(function (er) { Toast.tampil(t(er.message), 'galat'); });
}

/* ---------- siswa & orang tua ---------- */
function asesmenSiswa(ctx, r) {
  var tab = ctx.q.tab || 'ujian';
  return ctx.data().then(function (h) {
    if (ctx.basi()) return; var uj = h[0].rows, hasil = h[1].rows, now = Date.now();
    var fase = function (u) { if (now < tglMs(u.waktu_buka)) return 'terjadwal'; if (now <= tglMs(u.waktu_tutup)) return 'berlangsung'; return 'selesai'; };
    uj.forEach(function (u) { u.fase = fase(u); });
    ctx.el.innerHTML = kepalaHal(r === 'ortu' ? 'Nilai & Ujian Anak' : 'Ujian Saya', r === 'ortu' ? 'Jadwal ujian dan nilai anak Anda.' : 'Kerjakan ujian saat jendela waktunya terbuka. Jawaban tersimpan otomatis.', '', 'Assessment Center') +
      '<div class="tab-bar">' + [['ujian', r === 'ortu' ? 'Jadwal Ujian' : 'Daftar Ujian', 'kalender'], ['riwayat', 'Riwayat Nilai', 'bars']].map(function (x) { return '<button class="' + (tab === x[0] ? 'aktif' : '') + '" data-aksi="tab" data-t="' + x[0] + '">' + ikon(x[2], 'k') + t(x[1]) + '</button>'; }).join('') + '</div><div id="isi-tab"></div>';
    var w = $('#isi-tab', ctx.el);
    if (tab === 'ujian') {
      var grup = [['berlangsung', 'Sedang dibuka'], ['terjadwal', 'Akan datang'], ['selesai', 'Sudah ditutup']];
      w.innerHTML = '<div class="tumpuk">' + grup.map(function (g) {
        var x = uj.filter(function (u) { return u.fase === g[0]; }); if (!x.length) return '';
        return '<div><h2 style="margin-bottom:14px">' + t(g[1]) + ' <span class="lencana krem">' + x.length + '</span></h2><div class="grid g3">' + x.map(function (u) {
          var saya = u.saya || {}, tombol = '';
          if (r === 'siswa') {
            if (saya.status === 'final') tombol = '<div class="baris-tbl" style="justify-content:space-between"><span>' + t('Nilai') + ' ' + nilaiWarna(saya.skor, u.kkm) + '</span><a class="tbl kecil" href="#/review/' + saya.id_hasil + '">' + ikon('mata', 'k') + t('Review') + '</a></div>';
            else if (u.fase === 'berlangsung') tombol = '<button class="tbl utama penuh" data-aksi="mulai" data-id="' + u.id_ujian + '">' + ikon('putar', 'k') + t(saya.status === 'berjalan' ? 'Lanjutkan ujian' : 'Mulai ujian') + '</button>';
            else if (u.fase === 'terjadwal') tombol = '<span class="mundur" style="background:var(--biru-tua)">' + ikon('jam', 'k') + t('Dibuka') + ' ' + hitungMundur(tglMs(u.waktu_buka) - now) + '</span>';
            else tombol = status('belum', t('Tidak dikerjakan'));
          } else tombol = (u.anak || []).length ? u.anak.map(function (a) { return '<div class="baris-tbl" style="justify-content:space-between"><b class="ui-teks">' + esc(a.nama) + '</b>' + (a.status === 'final' ? nilaiWarna(a.skor, u.kkm) : status(a.status)) + '</div>'; }).join('') : '<small class="redup">' + t('Belum dikerjakan') + '</small>';
          return '<div class="kartu" style="display:grid;gap:10px;align-content:start"><div class="baris-chip"><span class="lencana biru">' + esc(u.mapel) + '</span>' + status(u.fase) + '</div><h3>' + esc(u.judul) + '</h3><small class="redup">' + ikon('kalender', 'k') + ' ' + tgl(u.waktu_buka) + ' → ' + tgl(u.waktu_tutup) + '<br>' + ikon('jam', 'k') + ' ' + u.durasi + ' ' + t('menit') + ' · ' + u.jumlah_soal + ' ' + t('soal') + ' · KKM ' + u.kkm + '</small>' + tombol + '</div>';
        }).join('') + '</div></div>';
      }).join('') + (uj.length ? '' : '<div class="kartu">' + kosong('Belum ada ujian untuk kelasmu.', 'clip') + '</div>') + '</div>';
    } else {
      var nilai = hasil.slice().reverse().map(function (x) { return { label: x.judul.split(':')[0].replace('Tryout ', 'TO').slice(0, 10), nilai: x.skor }; });
      w.innerHTML = '<div class="tumpuk"><div class="kartu"><div class="kartu-kepala"><h2>' + t('Perkembangan nilai') + '</h2></div>' + (nilai.length ? grafikArea([{ nama: 'Nilai', data: nilai }]) : kosong('Belum ada nilai.', 'bars')) + '</div><div class="kartu" id="tbl-riwayat"></div></div>';
      Tabel($('#tbl-riwayat', w), { id: 'riwayat-' + r, rows: hasil, cari: ['judul', 'mapel', 'nama'], ekspor: 'Riwayat Nilai', klik: function (x) { Router.pergi('#/review/' + x.id_hasil); }, kolom: [
        { k: 'judul', label: 'Ujian', fmt: function (v, x) { return '<b>' + esc(v) + '</b>' + (r === 'ortu' ? '<br><small class="redup">' + esc(x.nama) + '</small>' : ''); } }, { k: 'mapel', label: 'Mapel', kelas: 'sembunyi-hp' }, { k: 'tanggal', label: 'Tanggal', fmt: function (v) { return tgl(v, false); } },
        { k: 'benar', label: 'Benar', kelas: 'tengah sembunyi-hp', fmt: function (v, x) { return v + '/' + x.total; } }, { k: 'skor', label: 'Skor', kelas: 'kanan', fmt: function (v) { return nilaiWarna(v); } }] });
    }
    ctx.aksi({ tab: function (ds) { Router.pergi('#/asesmen?tab=' + ds.t); }, mulai: function (ds) { Router.pergi('#/ujian/' + ds.id); } });
  });
}
