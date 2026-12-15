/* DeCuriosos — service worker: shell offline + cache de assets */
var VERSION = 'decuriosos-v1';
var SHELL = [
  '/', '/index.html', '/articulos.html', '/datos.html', '/agradecimientos.html', '/legal.html',
  '/styles.css', '/script.js', '/config.js', '/articles.js', '/i18n.js', '/datos.js',
  '/manifest.webmanifest', '/img/logos/logo-decuriosos.png', '/img/logos/pwa-192.png', '/img/logos/pwa-512.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/admin') === 0 || url.pathname === '/admin.html') return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (h) { return h || caches.match('/index.html'); });
      })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () { return hit; });
    })
  );
});