/* EduClass — service worker: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu dengan cadangan offline.
 * API Google Apps Script TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'educlass-v1.0.1';
var ASET = ['./', './privacy/', './index.html', './manifest.json', './css/gaya.css?v=1.0.0', './js/config.js?v=1.0.0', './js/i18n.js?v=1.0.1', './js/inti.js?v=1.0.0', './js/demo.js?v=1.0.0',
  './js/halaman-masuk.js?v=1.0.1', './js/halaman-dashboard.js?v=1.0.0', './js/halaman-belajar.js?v=1.0.0', './js/halaman-asesmen.js?v=1.0.0', './js/halaman-ujian.js?v=1.0.0', './js/halaman-siswa.js?v=1.0.0',
  './js/halaman-peringkat.js?v=1.0.0', './js/halaman-keuangan.js?v=1.0.0', './js/halaman-komunikasi.js?v=1.0.0', './js/halaman-admin.js?v=1.0.0', './ikon/icon-192.png', './ikon/icon-512.png', './ikon/favicon.svg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).catch(function () { })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/script\.google(usercontent)?\.com|accounts\.google\.com|oauth2\.googleapis|youtube|ytimg|drive\.google/.test(u.hostname)) return;   // API & konten luar: langsung jaringan
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(function (res) { if (res.ok && /\/(index\.html)?$/.test(u.pathname) && !/\/privacy\//.test(u.pathname)) { var c = res.clone(); caches.open(VERSI).then(function (x) { x.put('./index.html', c); }); } return res; }).catch(function () { return caches.match(r).then(function (h) { return h || caches.match('./index.html'); }); })); return; }
  if (u.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(function (hit) {
      var jaringan = fetch(r).then(function (res) { if (res && (res.ok || res.type === 'opaque')) { var c = res.clone(); caches.open(VERSI).then(function (x) { x.put(r, c); }); } return res; }).catch(function () { return hit; });
      return hit || jaringan;
    }));
  }
});
