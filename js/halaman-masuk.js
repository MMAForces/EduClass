/* EduClass — halaman masuk (email+sandi, Google, akses darurat, peran demo) & verifikasi kwitansi publik */

/* Login Google dengan pindah halaman penuh (OpenID Connect), tanpa popup, sehingga tidak kena pemblokir popup/iklan.
 * ID token kembali di fragmen URL, langsung dihapus dari address bar, lalu diverifikasi di server (auth.google). */
var GoogleMasuk = {
  token: '', gagal: false,
  alamatBalik: function () { return (location.origin + location.pathname).replace(/(index\.html)?\/?$/, ''); },
  mulai: function (clientId) {
    var acak = function () { return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); };
    var state = acak(), nonce = acak();
    sessionStorage.setItem('ec_oauth', JSON.stringify({ state: state, nonce: nonce }));
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: clientId, redirect_uri: this.alamatBalik(), response_type: 'id_token', scope: 'openid email profile', state: state, nonce: nonce, prompt: 'select_account', hl: I18N.bahasa }));
  },
  tangkap: function () {
    if (!/^#(.*&)?(id_token|error)=/.test(location.hash)) return;
    var p = new URLSearchParams(location.hash.slice(1)), simpan = null;
    try { simpan = JSON.parse(sessionStorage.getItem('ec_oauth') || 'null'); } catch (e) { }
    sessionStorage.removeItem('ec_oauth');
    history.replaceState(null, '', location.pathname + location.search + '#/masuk');
    try {
      var tk = p.get('id_token'), isi = JSON.parse(atob(tk.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (!simpan || p.get('state') !== simpan.state || isi.nonce !== simpan.nonce) throw new Error('state');
      this.token = tk;
    } catch (e) { this.gagal = true; }
  }
};
GoogleMasuk.tangkap();

Router.daftar('masuk', { judul: 'Masuk', publik: true, render: function (ctx) {
  document.body.classList.add('titik'); document.body.classList.remove('mode-ujian'); Shell.terpasang = false;
  var app = document.getElementById('app');
  return Q('auth.config', {}).catch(function () { return { nama: 'EduClass', tagline: '' }; }).then(function (cfg) {
    if (ctx.basi()) return;
    var demoAkun = { admin: 'admin@educlass.id', tutor: 'dimas@educlass.id', siswa: 'siswa@educlass.id', ortu: 'ortu@educlass.id' };
    app.innerHTML = '<div class="hal-login">' +
      '<span class="deko" style="top:24px;left:24px;background:var(--kuning)"></span><span class="deko" style="top:60px;right:40px;background:var(--hijau)"></span><span class="deko" style="bottom:30px;right:30px;background:var(--biru);border-radius:50%"></span>' +
      '<div class="wadah-login"><section class="panel-hero"><div class="baris-tbl" style="justify-content:space-between"><span class="lencana" style="font-size:14px;padding:8px 12px;box-shadow:var(--bayang-xs)">' + ikon('cap') + ' EDUCLASS</span><span class="lencana kuning">' + esc(t('Bimbel Studio')) + '</span></div>' +
      '<h1>' + esc(t('Belajar Lebih Terarah, Pantau Progres Secara Real-Time')) + '</h1>' +
      '<div class="fitur sembunyi-sempit"><div class="fitur-grid"><div style="background:var(--kuning)">' + ikon('book', 'b') + t('Materi') + '</div><div style="background:var(--hijau)">' + ikon('clip', 'b') + t('Ujian Online') + '</div><div style="background:var(--biru-muda)">' + ikon('piala', 'b') + t('Peringkat') + '</div></div>' +
      '<div style="display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center;font:600 13px var(--f-ui)">' + ikon('naik') + '<span>' + t('Progres belajar, nilai, dan tagihan dalam satu aplikasi') + '</span></div></div>' +
      '<div class="baris-chip sembunyi-sempit"><span class="lencana" style="padding:8px 12px">' + ikon('users', 'k') + t('Admin · Tutor · Siswa · Orang Tua') + '</span><span class="lencana hijau" style="padding:8px 12px">' + ikon('bars', 'k') + t('Tryout & Analisis') + '</span></div></section>' +
      '<section class="panel-masuk"><div class="judul-masuk">' + ikon('cap', 'b') + '<b>' + esc(cfg.nama || 'EduClass') + '</b></div>' +
      (MODE_DEMO ? '<div class="isian"><span class="label-isian">' + t('Pilih peran demo') + ':</span><div class="peran-demo">' + ['admin', 'tutor', 'siswa', 'ortu'].map(function (r) { return '<button type="button" data-peran="' + r + '">' + esc(t(peranLabel(r))) + '</button>'; }).join('') + '</div></div>' : '') +
      '<form id="form-masuk" class="form-grid" novalidate>' + isian('email', 'Email', { tipe: 'email', wajib: true, ph: 'nama@educlass.id', attr: ' autocomplete="username"' }) +
      '<div class="isian"><label for="f_sandi">' + t('Kata sandi') + ' *</label><div class="input-sandi"><input id="f_sandi" name="sandi" type="password" required autocomplete="current-password" placeholder="••••••••"><button type="button" data-lihat aria-label="' + t('Tampilkan sandi') + '">' + ikon('mata') + '</button></div></div>' +
      '<div class="baris-tbl" style="justify-content:space-between"><label class="centang"><input type="checkbox" name="ingat"> ' + t('Ingat saya') + '</label><button type="button" class="tautan" data-lupa>' + t('Lupa password?') + '</button></div>' +
      '<button class="tbl utama penuh" type="submit">' + t('Masuk / Login') + '</button></form>' +
      '<div class="pemisah">' + t('ATAU') + '</div><div id="g-btn" style="display:grid;justify-items:center;min-height:44px">' + (cfg.googleClientId ? '<button class="tbl penuh" type="button" data-google>' + ikon('google') + t('Login dengan Google') + '</button>' : '<button class="tbl penuh" type="button" disabled>' + ikon('google') + t('Login with Google') + '</button><small class="redup">' + t(MODE_DEMO ? 'Login Google aktif setelah backend terpasang.' : 'Login Google belum diaktifkan admin.') + '</small>') + '</div>' +
      '<p class="redup kecil-teks" style="text-align:center">' + t('Masuk sebagai Admin, Tutor, Siswa, atau Orang Tua') + '</p>' +
      '<div class="baris-tbl" style="justify-content:center"><button class="chip" type="button" data-bahasa>' + ikon('bola', 'k') + (I18N.bahasa === 'en' ? 'Bahasa Indonesia' : 'English') + '</button>' +
      (MODE_DEMO && POLA_GAS.test(CFG.GAS_API_URL || '') ? '<button class="chip" type="button" data-demo="0">' + t('Keluar mode demo') + '</button>' : !MODE_DEMO ? '<button class="chip" type="button" data-demo="1">' + t('Coba mode demo') + '</button>' : '') + '</div><p class="kecil-teks" style="text-align:center"><a class="tautan" href="./privacy/">' + t('Kebijakan Privasi') + '</a></p></section></div></div>';
    var f = $('#form-masuk', app);
    $$('[data-peran]', app).forEach(function (b) { b.onclick = function () { $$('[data-peran]', app).forEach(function (x) { x.classList.toggle('aktif', x === b); }); f.email.value = demoAkun[b.dataset.peran]; f.sandi.value = 'demo1234'; }; });
    $('[data-lihat]', app).onclick = function () { f.sandi.type = f.sandi.type === 'password' ? 'text' : 'password'; };
    $('[data-bahasa]', app).onclick = function () { aturBahasa(I18N.bahasa === 'en' ? 'id' : 'en'); Router.tampilkan(); };
    var dm = $('[data-demo]', app); if (dm) dm.onclick = function () { if (dm.dataset.demo === '1') sessionStorage.setItem('ec_demo', '1'); else sessionStorage.removeItem('ec_demo'); location.reload(); };
    $('[data-lupa]', app).onclick = function () { Modal.buka({ judul: t('Lupa kata sandi'), isi: '<p>' + t('Demi keamanan, kata sandi hanya bisa direset oleh admin bimbel. Hubungi admin, lalu admin membuka menu Manajemen Pengguna → Reset sandi.') + '</p>' + (cfg.kontak ? '<p><b>' + t('Kontak admin') + ':</b> ' + esc(cfg.kontak) + '</p>' : '') + '<p class="redup">' + t('Admin yang lupa sandi dapat masuk memakai akses darurat (username: darurat) yang dicatat saat setup.') + '</p>' }); };
    var selesai = function () { Shell.terpasang = false; document.body.classList.remove('titik'); location.hash = '#/dashboard'; Router.tampilkan(); prefetchPeran(); };
    f.onsubmit = function (e) {
      e.preventDefault(); var d = bacaForm(f), btn = $('button[type=submit]', f), fe = {};
      if (!d.email) fe.email = 'Wajib diisi'; if (!d.sandi) fe.sandi = 'Wajib diisi'; if (Object.keys(fe).length) return tampilGalat(f, fe);
      tombolSibuk(btn, true);
      Sesi.masuk('auth.login', { email: d.email, sandi: d.sandi }, d.ingat).then(function () { tombolSibuk(btn, false); Toast.tampil(t('Selamat datang') + ', ' + Sesi.boot.me.nama + '!', 'sukses'); selesai(); }, function (er) { tombolSibuk(btn, false); if (er.fields) tampilGalat(f, er.fields); Toast.tampil(t(er.message), 'galat'); });
    };
    var tg = $('[data-google]', app);
    if (tg) {
      tg.onclick = function () { tombolSibuk(tg, true); GoogleMasuk.mulai(cfg.googleClientId); };
      if (GoogleMasuk.token) {
        var kredensial = GoogleMasuk.token; GoogleMasuk.token = ''; tombolSibuk(tg, true);
        Sesi.masuk('auth.google', { credential: kredensial }, true).then(function () { Toast.tampil(t('Selamat datang') + ', ' + Sesi.boot.me.nama + '!', 'sukses'); selesai(); }, function (er) { tombolSibuk(tg, false); Toast.tampil(t(er.message), 'galat'); });
      }
    }
    if (GoogleMasuk.gagal) { GoogleMasuk.gagal = false; Toast.tampil(t('Login Google dibatalkan atau gagal. Silakan coba lagi.'), 'galat'); }
    ctx.el.innerHTML = ''; ctx.basi = function () { return true; };
  });
} });

Router.daftar('kwitansi', { judul: 'Verifikasi Kwitansi', publik: true, render: function (ctx) {
  var app = document.getElementById('app'); document.body.classList.add('titik'); Shell.terpasang = false;
  return Q('kwitansi.verifikasi', { kode: ctx.args.join('/') }).then(function (v) {
    app.innerHTML = '<div class="hal-login"><div class="kartu" style="max-width:520px;width:100%;display:grid;gap:16px"><div class="judul-masuk" style="background:' + (v.valid ? 'var(--hijau)' : 'var(--merah)') + '">' + ikon(v.valid ? 'cek' : 'x', 'b') + '<b>' + t(v.valid ? 'Kwitansi ASLI & terverifikasi' : 'Kwitansi TIDAK valid') + '</b></div>' +
      (v.valid ? '<table class="tabel"><tr><td>' + t('Nomor') + '</td><td><b class="mono">' + esc(v.no) + '</b></td></tr><tr><td>' + t('Penerbit') + '</td><td>' + esc(v.bimbel) + '</td></tr><tr><td>' + t('Siswa') + '</td><td>' + esc(v.siswa) + '</td></tr><tr><td>' + t('Tanggal verifikasi') + '</td><td>' + tgl(v.tanggal) + '</td></tr><tr><td>' + t('Jumlah item') + '</td><td>' + v.jumlah_item + '</td></tr><tr><td>' + t('Total') + '</td><td><b>' + rp(v.total) + '</b></td></tr></table><p class="redup kecil-teks">' + t('Nama disamarkan untuk privasi. Kode QR ditandatangani digital (HMAC) oleh server bimbel.') + '</p>' : '<p>' + esc(t(v.pesan)) + '</p>') +
      '<a class="tbl" href="#/masuk">' + t('Ke halaman masuk') + '</a></div></div>';
    ctx.basi = function () { return true; };
  });
} });
