/* =====================================================================
 * EduClass — demo.js  · Adaptor MODE DEMO (CC.env di browser)
 * Menjalankan logika bisnis yang SAMA dengan server (js/logika/*.js, dimuat
 * hanya saat demo aktif) di atas database localStorage + latensi buatan
 * 84–140 ms. Cadangan pratinjau sebelum backend GAS dipasang.
 * Rahasia demo BUKAN kriptografi kuat — jangan dipakai untuk data asli.
 * ===================================================================== */
var Demo = {
  KUNCI: 'ec_demo_v1', BERKAS: ['inti', 'skema', 'auth', 'master', 'belajar', 'asesmen', 'peringkat', 'tagihan', 'notif', 'umum', 'seed'],
  tabel: {}, props: {}, idx: {}, unggahan: {}, _nq: 0, siap: false,
  muatSkrip: function (src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); },
  siapkan: function () {
    if (Demo.siap) return Promise.resolve();
    var p = Promise.resolve(); Demo.BERKAS.forEach(function (n) { p = p.then(function () { return Demo.muatSkrip('js/logika/' + n + '.js?v=' + VERSI); }); });
    return p.then(function () {
      Demo.pasangEnv();
      var simpan = null; try { simpan = JSON.parse(localStorage.getItem(Demo.KUNCI) || 'null'); } catch (e) { }
      if (simpan && simpan.versi === VERSI) { Demo.tabel = simpan.tabel; Demo.props = simpan.props; }
      else { Demo.tabel = {}; Object.keys(CC.SKEMA).forEach(function (t) { Demo.tabel[t] = []; }); Demo.props = { SESSION_SECRET: CC.env.acak(40), QR_SECRET: CC.env.acak(40) }; CC.isiDataContoh('demo1234', { demo: true }); Demo.simpan(true); }
      Object.keys(CC.SKEMA).forEach(function (t) { if (!Demo.tabel[t]) Demo.tabel[t] = []; });
      Demo.siap = true; setInterval(function () { try { CC.sistemTik(); Demo.simpan(); } catch (e) { console.warn(e); } }, 60000);
    });
  },
  simpan: function (segera) { clearTimeout(Demo._t); var f = function () { try { localStorage.setItem(Demo.KUNCI, JSON.stringify({ versi: VERSI, tabel: Demo.tabel, props: Demo.props })); } catch (e) { console.warn('Penyimpanan demo penuh', e); } }; if (segera) f(); else Demo._t = setTimeout(f, 400); },
  reset: function () { localStorage.removeItem(Demo.KUNCI); },
  kunciTab: function (t) { return CC.SKEMA[t][0]; },
  index: function (t) { var i = Demo.idx[t]; if (i) return i; i = {}; var k = Demo.kunciTab(t); Demo.tabel[t].forEach(function (r, n) { i[r[k]] = n; }); return Demo.idx[t] = i; },
  hashLemah: function (s) { var h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36); },
  pasangEnv: function () {
    var db = {
      all: function (t) { return Demo.tabel[t] || []; },
      get: function (t, id) { var n = Demo.index(t)[id]; return n === undefined ? null : Demo.tabel[t][n]; },
      insert: function (t, rows) { var h = CC.SKEMA[t]; rows.forEach(function (r) { var o = {}; h.forEach(function (k) { o[k] = r[k] === undefined || r[k] === null ? '' : r[k]; }); Demo.tabel[t].push(o); }); Demo.idx[t] = null; },
      update: function (t, id, patch) { var r = db.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t + '.'); Object.keys(patch).forEach(function (k) { if (CC.SKEMA[t].indexOf(k) >= 0) r[k] = patch[k]; }); },
      hapus: function (t, id) { var n = Demo.index(t)[id]; if (n === undefined) return; Demo.tabel[t].splice(n, 1); Demo.idx[t] = null; },
      tambah: function (t, rows) { db.insert(t, rows); var x = Demo.tabel[t]; if (x.length > 1500) Demo.tabel[t] = x.slice(-1000); Demo.idx[t] = null; },
      ekor: function (t, n) { return Demo.tabel[t].slice(-n); }
    };
    var acak = function (n) { var h = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += h[a[i] % h.length]; return s; };
    var b64e = function (s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
    var b64d = function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); };
    CC.env = {
      mode: 'demo', db: db, now: function () { return new Date(); }, uuid: function () { return crypto.randomUUID ? crypto.randomUUID() : acak(32); }, acak: acak,
      hmac: function (s, k) { var sec = Demo.props[k || 'SESSION_SECRET'] || (Demo.props[k || 'SESSION_SECRET'] = acak(40)); return Demo.hashLemah(sec + '|' + s) + Demo.hashLemah(s + '|' + sec); },
      hashSandi: function (p, salt) { return Demo.hashLemah(salt + ':' + p) + Demo.hashLemah(p + ':' + salt); }, b64e: b64e, b64d: b64d,
      prop: function (k, d) { var v = Demo.props[k]; return v === undefined || v === null || v === '' ? (d === undefined ? '' : d) : v; },
      setProp: function (k, v) { Demo.props[k] = String(v); }, delProp: function (k) { delete Demo.props[k]; },
      kv: { get: function (k) { return sessionStorage.getItem('kv_' + k); }, put: function (k, v) { try { sessionStorage.setItem('kv_' + k, v); } catch (e) { } }, del: function (k) { sessionStorage.removeItem('kv_' + k); } },
      lock: function (fn) { return fn(); }, nq: function (n) { Demo._nq += n || 1; },
      simpanBerkas: function (b) { var id = 'DEMO-UP-' + acak(8); Demo.unggahan[id] = { mime: b.mime, nama: b.nama, data: b.data }; return { id: id, url: '' }; },
      bacaBerkas: function (id) {
        if (Demo.unggahan[id]) return Demo.unggahan[id];
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="560"><rect width="420" height="560" fill="#fff" stroke="#000" stroke-width="8"/><rect x="0" y="0" width="420" height="90" fill="#3A6BED"/><text x="24" y="58" font-family="Arial" font-weight="700" font-size="28" fill="#fff">BUKTI TRANSFER</text><text x="24" y="150" font-family="Arial" font-size="20">Status: BERHASIL</text><text x="24" y="200" font-family="Arial" font-size="18">Ke: EduClass</text><text x="24" y="240" font-family="Arial" font-size="18">Ref: ' + id.slice(-8) + '</text><text x="24" y="320" font-family="Arial" font-weight="700" font-size="34">Rp ••••••</text><text x="24" y="520" font-family="Arial" font-size="15" fill="#555">Contoh bukti (mode demo)</text></svg>';
        return { mime: 'image/svg+xml', nama: 'bukti-demo.svg', data: btoa(svg) };
      },
      googleVerify: function () { throw CC.galat('VALIDATION', 'Login Google hanya tersedia setelah backend terpasang.'); },
      kirim: function (items) { return items.map(function () { return { ok: true, respon: 'mode demo: tidak benar-benar dikirim' }; }); },
      cekWA: function (nomor) { var m = {}; nomor.forEach(function (n) { m[n] = !/[37]$/.test(n); }); return m; },
      kuotaEmail: function () { return 100; }, bersihkanCache: function () { }, info: function () { return { versi: VERSI, zona: 'Asia/Jakarta', pemicu: true, demo: true }; }
    };
  },
  kirim: function (req) {
    return jeda(84 + Math.floor(Math.random() * 56)).then(function () {
      req = JSON.parse(JSON.stringify(req)); Demo._nq = 0; var t0 = performance.now(), res, tulis = false;
      var jalan = function (a, tk, p) { delete p._fresh; var d = CC.A[a]; if (d && d.tulis) tulis = true; return CC.handle({ action: a, token: tk, payload: p }); };
      if (req.action === 'batch') res = { ok: true, data: ((req.payload || {}).calls || []).slice(0, 10).map(function (c) { var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; return jalan(c.action, req.token, c.payload || {}); }) };
      else {
        var ses = req.payload && req.payload._sesudah; if (ses) delete req.payload._sesudah;
        res = jalan(req.action, req.token, req.payload || {});
        if (res.ok && ses) { var tk = res.tokenBaru || (res.data && res.data.token) || req.token; res.sesudah = ses.slice(0, 6).map(function (c) { var a = CC.A[c[0]]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; return jalan(c[0], tk, c[1] || {}); }); }
      }
      res.ms = Math.round(performance.now() - t0); res.v = VERSI + '-demo'; if (Demo._nq) res.nq = Demo._nq;
      if (tulis) Demo.simpan();
      return JSON.parse(JSON.stringify(res));
    });
  }
};
