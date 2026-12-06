/* EduClass — Mengerjakan ujian (layar penuh, timer server, simpan otomatis per batch),
 * analisis hasil per soal (staf), dan review jawaban (kunci hanya setelah ujian ditutup). */
var SesiUjian = null;
window.addEventListener('beforeunload', function (e) { if (SesiUjian && SesiUjian.aktif && SesiUjian.kotor) { e.preventDefault(); e.returnValue = ''; } });

Router.daftar('ujian', { judul: 'Ujian', menu: 'asesmen', layarPenuh: true, peran: ['siswa'], render: function (ctx) {
  var idU = ctx.args[0];
  if (SesiUjian && SesiUjian.aktif && SesiUjian.id !== idU) SesiUjian.hentikan();
  return T('ujian.mulai', { id_ujian: idU }, { tanpaSegar: true }).then(function (d) {
    if (ctx.basi()) return;
    if (d.selesai) { ctx.el.innerHTML = layarSelesai({ skor: d.skor, pesan: d.pesan }); return; }
    var kunciLokal = 'ujian_' + idU + '_' + Sesi.uid, lokal = {}; try { lokal = JSON.parse(localStorage.getItem(kunciLokal) || '{}'); } catch (e) { }
    var s = SesiUjian = { id: idU, aktif: true, kotor: false, jawab: Object.assign({}, d.jawaban, lokal.jawab || {}), ragu: lokal.ragu || {}, i: Math.min(lokal.i || 0, d.soal.length - 1), offset: d.sekarang - Date.now(), batas: d.batas, iv: null, tSimpan: null, statusSimpan: 'ok',
      hentikan: function () { s.aktif = false; clearInterval(s.iv); clearTimeout(s.tSimpan); document.removeEventListener('keydown', tombolKey); } };
    var soal = d.soal, n = soal.length;
    var simpanLokal = function () { try { localStorage.setItem(kunciLokal, JSON.stringify({ jawab: s.jawab, ragu: s.ragu, i: s.i })); } catch (e) { } };
    var tandaSimpan = function (st) { s.statusSimpan = st; var el = $('#status-simpan', ctx.el); if (el) { el.className = 'status-simpan ' + (st === 'ok' ? '' : st); el.lastChild.textContent = t(st === 'ok' ? 'Tersimpan' : st === 'tunggu' ? 'Menyimpan…' : 'Gagal simpan, dicoba ulang'); } };
    var simpanServer = function () { if (!s.aktif || !s.kotor) return; s.kotor = false; tandaSimpan('tunggu'); T('ujian.jawab', { id_ujian: idU, jawaban: s.jawab }, { diam: true, tanpaSegar: true }).then(function () { tandaSimpan('ok'); }, function (er) { s.kotor = true; tandaSimpan('gagal'); if (er.code === 'DITUTUP') kirim(true); }); };
    var jadwalSimpan = function () { s.kotor = true; simpanLokal(); tandaSimpan('tunggu'); clearTimeout(s.tSimpan); s.tSimpan = setTimeout(simpanServer, 4000); };
    var gambar = function () {
      var q = soal[s.i], terjawab = Object.keys(s.jawab).filter(function (k) { return soal.some(function (x) { return x.id === k; }); }).length;
      ctx.el.innerHTML = '<header class="kepala-ujian"><span class="lencana kuning sembunyi-hp" style="font-size:14px;padding:8px 10px;box-shadow:var(--bayang-xs)">' + ikon('cap', 'k') + ' EduClass</span><div class="judul"><span class="label">' + t('Sesi ujian aktif') + '</span><h1>' + esc(d.ujian.judul) + '</h1></div>' +
        '<span class="lencana krem sembunyi-hp" style="padding:8px 10px;font-size:12px">' + ikon('user', 'k') + esc(d.siswa.nama) + ' · ' + esc(d.ujian.nama_kelas) + '</span><span class="waktu" id="waktu" role="timer" aria-live="off">' + ikon('jam') + '<span>--:--:--</span></span></header>' +
        '<div class="badan-ujian"><div class="peta-soal-wadah"><div class="kartu padat" style="display:grid;gap:14px"><div class="baris-tbl" style="justify-content:space-between"><h3>' + t('Peta soal') + '</h3><span class="lencana krem">' + terjawab + ' / ' + n + '</span></div><div class="peta-soal">' +
        soal.map(function (x, k) { return '<button type="button" data-aksi="ke" data-k="' + k + '" class="' + (s.jawab[x.id] ? 'dijawab ' : '') + (s.ragu[x.id] ? 'ragu ' : '') + (k === s.i ? 'kini' : '') + '" aria-label="' + t('Soal') + ' ' + (k + 1) + '">' + (k + 1) + '</button>'; }).join('') + '</div>' +
        '<div class="legenda"><span><i style="background:var(--hijau)"></i>' + t('Dijawab') + ' (' + terjawab + ')</span><span><i style="background:var(--kuning)"></i>' + t('Sekarang') + '</span><span><i style="background:#fff"></i>' + t('Belum') + ' (' + (n - terjawab) + ')</span><span><i style="background:var(--merah);border-radius:50%"></i>' + t('Ragu-ragu') + '</span></div>' +
        '<span class="status-simpan" id="status-simpan"><i></i><span>' + t('Tersimpan') + '</span></span></div></div>' +
        '<div class="tumpuk" style="gap:18px"><div class="kartu" style="display:grid;gap:18px"><div class="baris-tbl" style="justify-content:space-between"><div class="baris-chip"><span class="lencana kuning" style="font-size:14px;padding:6px 10px">' + t('Soal') + ' #' + (s.i + 1) + '</span><span class="lencana krem">' + esc(q.mapel) + '</span></div><button class="tbl kecil ' + (s.ragu[q.id] ? 'bahaya' : '') + '" data-aksi="ragu">' + ikon('bendera', 'k') + t(s.ragu[q.id] ? 'Batal ragu' : 'Tandai ragu') + '</button></div>' +
        '<p style="font:700 clamp(17px,2.4vw,21px)/1.45 var(--f-isi);white-space:pre-wrap">' + esc(q.pertanyaan) + '</p><div class="opsi" role="radiogroup">' +
        q.opsi.map(function (o, k) { var h = 'ABCDEF'[k], on = s.jawab[q.id] === h; return '<button type="button" role="radio" aria-checked="' + on + '" class="' + (on ? 'pilih' : '') + '" data-aksi="pilih" data-h="' + h + '"><span class="huruf">' + h + '</span><span>' + esc(o) + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="kartu padat navigasi-ujian"><button class="tbl" data-aksi="geser" data-d="-1"' + (s.i === 0 ? ' disabled' : '') + '>' + ikon('kiri') + t('Sebelumnya') + '</button><span class="baris-tbl">' + (s.i < n - 1 ? '<button class="tbl info" data-aksi="geser" data-d="1">' + t('Berikutnya') + ikon('kanan') + '</button>' : '') + '<button class="tbl sukses" data-aksi="kirim">' + ikon('cek') + t('Kirim ujian') + '</button></span></div></div></div>';
      tikWaktu(); tandaSimpan(s.statusSimpan);
    };
    var tikWaktu = function () { var sisa = s.batas - (Date.now() + s.offset), el = $('#waktu', ctx.el); if (!el) return; el.lastChild.textContent = sisaWaktu(sisa); el.classList.toggle('genting', sisa < 5 * 60e3); if (sisa <= 0 && s.aktif) kirim(true); };
    var kirim = function (otomatis) {
      if (!s.aktif) return;
      var lanjut = function () {
        s.aktif = false; clearInterval(s.iv); clearTimeout(s.tSimpan);
        ctx.el.innerHTML = '<div class="hal-login"><div class="kartu" style="max-width:520px;text-align:center;display:grid;gap:14px;justify-items:center"><span class="putar" style="width:40px;height:40px;border:5px solid #000;border-right-color:transparent;border-radius:50%;animation:putar .7s linear infinite"></span><h2>' + t('Mengirim jawaban…') + '</h2></div></div>';
        T('ujian.kirim', { id_ujian: idU, jawaban: s.jawab }).then(function (r) { s.hentikan(); localStorage.removeItem(kunciLokal); SesiUjian = null; if (!ctx.basi()) $('#isi').innerHTML = '<div class="isi-hal">' + layarSelesai(r) + '</div>'; }, function (er) {
          if (er.code === 'SUDAH') { s.hentikan(); localStorage.removeItem(kunciLokal); SesiUjian = null; $('#isi').innerHTML = '<div class="isi-hal">' + layarSelesai({ pesan: er.message }) + '</div>'; return; }
          s.aktif = true; Toast.tampil(t(er.message) + ' — ' + t('jawaban aman di perangkat ini, coba kirim lagi.'), 'galat'); s.iv = setInterval(tikWaktu, 1000); gambar();
        });
      };
      if (otomatis) { Toast.tampil(t('Waktu habis — jawaban dikirim otomatis.'), 'info'); return lanjut(); }
      var kosongN = soal.filter(function (x) { return !s.jawab[x.id]; }).length, raguN = soal.filter(function (x) { return s.ragu[x.id]; }).length;
      Modal.konfirmasi(t('Kirim ujian sekarang?'), (kosongN ? '<b>' + kosongN + ' ' + t('soal belum dijawab.') + '</b> ' : '') + (raguN ? raguN + ' ' + t('soal ditandai ragu.') + ' ' : '') + t('Setelah dikirim, jawaban tidak bisa diubah lagi.'), { label: t('Ya, kirim') }).then(function (y) { if (y) lanjut(); });
    };
    var pilihJawab = function (h) { var q = soal[s.i]; if (s.jawab[q.id] === h) delete s.jawab[q.id]; else s.jawab[q.id] = h; jadwalSimpan(); gambar(); };
    var tombolKey = function (e) { if (!s.aktif || document.querySelector('.modal-latar') || /INPUT|TEXTAREA/.test(e.target.tagName)) return; var k = e.key.toUpperCase(); if ('ABCDEF'.indexOf(k) >= 0 && k.length === 1 && soal[s.i].opsi.length > 'ABCDEF'.indexOf(k)) pilihJawab(k); if (e.key === 'ArrowRight' && s.i < n - 1) { s.i++; simpanLokal(); gambar(); } if (e.key === 'ArrowLeft' && s.i > 0) { s.i--; simpanLokal(); gambar(); } };
    document.addEventListener('keydown', tombolKey);
    ctx.aksi({ pilih: function (ds) { pilihJawab(ds.h); }, ke: function (ds) { s.i = +ds.k; simpanLokal(); gambar(); window.scrollTo(0, 0); }, geser: function (ds) { s.i = Math.max(0, Math.min(n - 1, s.i + +ds.d)); simpanLokal(); gambar(); window.scrollTo(0, 0); },
      ragu: function () { var q = soal[s.i]; if (s.ragu[q.id]) delete s.ragu[q.id]; else s.ragu[q.id] = 1; simpanLokal(); gambar(); }, kirim: function () { kirim(false); } });
    gambar();
    if (Object.keys(lokal.jawab || {}).length) { s.kotor = true; simpanServer(); }
    ctx.nanti(function () { s.iv = setInterval(function () { if (ctx.basi() && Router.kini.id !== 'ujian') { simpanServer(); s.hentikan(); return; } tikWaktu(); }, 1000); setInterval(function () { if (s.aktif) simpanServer(); }, 30000); });
  }, function (er) {
    if (ctx.basi()) return;
    ctx.el.innerHTML = '<div class="hal-login"><div class="kartu-galat" style="max-width:520px">' + ikon('awas', 'b') + '<h2>' + t('Ujian tidak bisa dibuka') + '</h2><p>' + esc(t(er.message)) + '</p><a class="tbl" href="#/asesmen">' + ikon('kiri') + t('Kembali ke daftar ujian') + '</a></div></div>';
  });
} });

function layarSelesai(r) {
  return '<div class="hal-login"><div class="kartu" style="max-width:560px;width:100%;display:grid;gap:16px;text-align:center;justify-items:center"><span class="lencana hijau" style="font-size:14px;padding:8px 12px">' + ikon('cek') + t('Ujian terkirim') + '</span>' +
    (r.skor != null ? '<div class="angka" style="font-size:72px;line-height:1">' + angka(r.skor) + '</div><p class="ui-teks"><b>' + (r.benar != null ? r.benar + ' / ' + r.total + ' ' + t('jawaban benar') : '') + '</b></p>' : '') +
    '<p>' + esc(t(r.pesan || (r.bolehReview ? 'Kunci jawaban & pembahasan sudah bisa dilihat.' : 'Kunci & pembahasan dibuka setelah ujian ditutup') + (r.waktu_tutup && !r.bolehReview ? ' (' + tgl(r.waktu_tutup) + ' WIB).' : ''))) + '</p>' +
    '<p class="redup kecil-teks">' + t('Peringkat kelas sudah dihitung ulang otomatis.') + '</p><div class="baris-tbl" style="justify-content:center"><a class="tbl" href="#/asesmen" onclick="document.body.classList.remove(\'mode-ujian\')">' + ikon('kiri') + t('Daftar ujian') + '</a>' + (r.id_hasil ? '<a class="tbl info" href="#/review/' + r.id_hasil + '" onclick="document.body.classList.remove(\'mode-ujian\')">' + ikon('mata') + t('Lihat jawaban') + '</a>' : '') + '<a class="tbl utama" href="#/peringkat" onclick="document.body.classList.remove(\'mode-ujian\')">' + ikon('piala') + t('Peringkat') + '</a></div></div></div>';
}

Router.daftar('hasil', { judul: 'Analisis Hasil Ujian', menu: 'asesmen', peran: ['admin', 'tutor'], muat: function (q, a) { return a && a[0] ? [['hasil.analisis', { id_ujian: a[0] }]] : []; }, render: function (ctx) {
  return ctx.data().then(function (h) {
    if (ctx.basi()) return; var d = h[0], u = d.ujian, r = d.ringkas;
    ctx.el.innerHTML = '<a class="tautan" href="#/asesmen?tab=ujian">' + ikon('kiri', 'k') + ' ' + t('Daftar ujian') + '</a>' + kepalaHal(u.judul, u.nama_kelas + ' · ' + tgl(u.waktu_buka) + ' → ' + tgl(u.waktu_tutup), status(u.fase) + '<button class="tbl kecil" data-aksi="hitung">' + ikon('segar', 'k') + t('Hitung ulang peringkat') + '</button>', 'Analisis hasil') +
      '<div class="tumpuk"><div class="grid g4">' + kpi({ label: 'Peserta', nilai: r.peserta + '<small style="font:600 16px var(--f-ui)"> / ' + r.total_siswa + '</small>', ikon: 'users', warna: 'biru', bawah: r.total_siswa ? Math.round(r.peserta / r.total_siswa * 100) + '% ' + t('mengerjakan') : '' }) +
      kpi({ label: 'Rata-rata', nilai: angka(r.rata), ikon: 'bars', warna: 'kuning', bawah: t('Median') + ' ' + angka(r.median) }) + kpi({ label: 'Tertinggi / Terendah', nilai: angka(r.maks) + ' / ' + angka(r.min), ikon: 'piala' }) +
      kpi({ label: 'Lulus KKM', nilai: (r.peserta ? Math.round(r.lulus / r.peserta * 100) : 0) + '%', ikon: 'cek', warna: 'hijau', bawah: r.lulus + ' ' + t('siswa') + ' ≥ ' + u.kkm }) + '</div>' +
      '<div class="grid g21"><div class="kartu"><div class="kartu-kepala"><h2>' + t('Distribusi Nilai') + '</h2></div>' + grafikBatang(d.distribusi.map(function (n, i) { return { label: (i * 10) + '–' + (i === 9 ? 100 : i * 10 + 9), nilai: n, warna: i * 10 >= u.kkm ? '#3CCF7A' : i * 10 + 9 >= u.kkm ? '#FFD93D' : '#FF5A5F' }; }), { tampilNilai: true, label: t('Distribusi nilai') }) + '</div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>' + t('Belum mengerjakan') + '</h3><span class="lencana merah">' + d.belum.length + '</span></div>' + (d.belum.length ? '<div class="baris-chip">' + d.belum.map(function (n) { return '<span class="lencana krem">' + esc(n) + '</span>'; }).join('') + '</div>' : kosong('Semua siswa sudah mengerjakan.', 'cek')) + '</div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h2>' + t('Analisis per Soal') + '</h2><button class="tbl kecil" data-aksi="ekspor-soal">' + ikon('unduh', 'k') + 'Excel</button></div><div class="tabel-wrap"><table class="tabel"><thead><tr><th>#</th><th>' + t('Soal') + '</th><th>' + t('% Benar') + '</th><th class="sembunyi-hp">' + t('Sebaran jawaban') + '</th><th>' + t('Tingkat') + '</th></tr></thead><tbody>' +
      d.perSoal.map(function (s) { var tot = Object.keys(s.sebaran).reduce(function (a, k) { return a + s.sebaran[k]; }, 0) + s.kosong || 1; return '<tr><td><b>' + s.no + '</b></td><td style="min-width:200px"><small>' + esc(s.pertanyaan.slice(0, 120)) + '</small><br><span class="lencana hijau">' + t('Kunci') + ' ' + s.kunci + '</span></td><td style="min-width:120px"><b>' + s.persen_benar + '%</b>' + progres(s.persen_benar, s.persen_benar >= 75 ? '' : s.persen_benar >= 40 ? 'kuning' : 'biru') + '</td>' +
        '<td class="sembunyi-hp" style="min-width:180px"><div class="batang-sebar">' + Object.keys(s.sebaran).map(function (k) { var p = Math.round(s.sebaran[k] / tot * 100); return '<div><span>' + k + '</span>' + progres(p, k === s.kunci ? '' : 'kuning') + '<span>' + p + '%</span></div>'; }).join('') + '</div></td><td>' + '<span class="lencana ' + (s.label === 'Mudah' ? 'hijau' : s.label === 'Sedang' ? 'kuning' : 'merah') + '">' + t(s.label) + '</span></td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h2>' + t('Peringkat dalam ujian') + '</h2></div><div id="tbl-rank"></div></div></div>';
    Tabel($('#tbl-rank', ctx.el), { id: 'rank-uj', rows: d.peringkat.map(function (x, i) { x.posisi = i + 1; return x; }), cari: ['nama'], ekspor: 'Nilai ' + u.judul, perHal: 15, klik: function (x) { Router.pergi('#/review/' + x.id_hasil); }, kolom: [{ k: 'posisi', label: '#', fmt: function (v) { return '<b class="angka">' + v + '</b>'; } }, { k: 'nama', label: 'Siswa', fmt: function (v) { return '<b>' + esc(v) + '</b>'; } }, { k: 'benar', label: 'Benar', kelas: 'tengah', fmt: function (v, x) { return v + '/' + x.total; } }, { k: 'tanggal', label: 'Dikirim', kelas: 'sembunyi-hp', fmt: function (v) { return tgl(v); } }, { k: 'skor', label: 'Skor', kelas: 'kanan', fmt: function (v) { return nilaiWarna(v, u.kkm); } }] });
    ctx.aksi({ hitung: function (ds, b) { Q('ujian.detail', { id_ujian: u.id_ujian }).then(function (x) { simpanAksi(b, 'peringkat.hitung', { id_kelas: x.ujian.id_kelas }); }); },
      'ekspor-soal': function () { Ekspor.xlsx('Analisis ' + u.judul, ['No', 'Soal', 'Kunci', '% Benar', 'Label', 'Kosong'].concat(['A', 'B', 'C', 'D', 'E']), d.perSoal.map(function (s) { return [s.no, s.pertanyaan, s.kunci, s.persen_benar, s.label, s.kosong].concat(['A', 'B', 'C', 'D', 'E'].map(function (k) { return s.sebaran[k] || 0; })); })); } });
  });
} });

Router.daftar('review', { judul: 'Review Jawaban', menu: 'asesmen', muat: function (q, a) { return a && a[0] ? [['hasil.review', { id_hasil: a[0] }]] : []; }, render: function (ctx) {
  return ctx.data().then(function (h) {
    if (ctx.basi()) return; var d = h[0];
    ctx.el.innerHTML = '<a class="tautan" href="javascript:history.back()">' + ikon('kiri', 'k') + ' ' + t('Kembali') + '</a>' + kepalaHal(d.ujian.judul, d.siswa + ' · ' + tgl(d.tanggal), '<span class="lencana kuning" style="font-size:18px;padding:8px 14px">' + t('Skor') + ' ' + angka(d.skor) + '</span><span class="lencana krem" style="padding:8px 12px">' + d.benar + '/' + d.total + ' ' + t('benar') + '</span>', 'Review jawaban') +
      (d.pesan ? '<div class="kartu krem padat" style="margin-bottom:20px">' + ikon('gembok') + ' ' + esc(t(d.pesan)) + '</div>' : '') + '<div class="tumpuk">' +
      d.item.map(function (it) {
        return '<div class="kartu" style="display:grid;gap:14px"><div class="baris-chip"><span class="lencana kuning">' + t('Soal') + ' #' + it.no + '</span>' + (d.kunciTerbuka ? (it.benar ? status('Terverifikasi', 'Benar') : it.jawaban ? status('Ditolak', 'Salah') : status('belum', 'Kosong')) : '') + '</div><p style="font-weight:700;white-space:pre-wrap">' + esc(it.pertanyaan) + '</p><div class="opsi">' +
          it.opsi.map(function (o, k) { var hf = 'ABCDEF'[k], kls = d.kunciTerbuka ? (hf === it.kunci ? 'benar' : hf === it.jawaban ? 'salah' : '') : (hf === it.jawaban ? 'pilih' : ''); return '<button type="button" class="' + kls + '" tabindex="-1" style="cursor:default"><span class="huruf">' + hf + '</span><span>' + esc(o) + (hf === it.jawaban ? ' <b>← ' + t('jawabanmu') + '</b>' : '') + '</span></button>'; }).join('') + '</div>' +
          (d.kunciTerbuka && it.pembahasan ? '<div class="kartu krem rata padat"><span class="label">' + t('Pembahasan') + '</span><p>' + esc(it.pembahasan) + '</p></div>' : '') + '</div>';
      }).join('') + '</div>';
  });
} });
