/* DeCuriosos — service worker v2
   Shell (html/js/css/manifest) siempre network-first: nunca mezcla versiones.
   Imágenes/fuentes stale-while-revalidate. Caché solo como respaldo offline.
   Al activar: purga cachés antiguas, toma control y recarga clientes abiertos. */
var VERSION = 'decuriosos-v2';
var OFFLINE_FALLBACK = '/index.html';
var PRECACHE = [OFFLINE_FALLBACK, '/styles.css', '/img/logos/logo-decuriosos.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return Promise.all(PRECACHE.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    })
      .then(function () { return self.clients.claim(); })
      .then(function () { return self.clients.matchAll({ type: 'window' }); })
      .then(function (clients) {
        clients.forEach(function (cl) {
          if (cl.url && cl.url.indexOf('/admin') === -1 && cl.navigate) cl.navigate(cl.url).catch(function () {});
        });
      })
  );
});

function isShell(pathname) {
  return pathname === '/' || /\.(js|css|html|webmanifest)$/.test(pathname);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/admin') === 0 || url.pathname === '/admin.html' || url.pathname === '/sw.js') return;

  if (req.mode === 'navigate' || isShell(url.pathname)) {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) { return hit || caches.match(OFFLINE_FALLBACK); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      var refresh = fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () { return hit; });
      return hit || refresh;
    })
  );
});

self.addEventListener('message', function (e) {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});