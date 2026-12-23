/* DeCuriosos — service worker
   Actualización automática: la versión nueva se activa sin esperar a que
   se cierren las pestañas (skipWaiting + clients.claim) y la página
   decide cómo aplicarla (script.js): recarga sola si no hay audio
   sonando, o aviso discreto si lo hay. Nunca fuerza recarga desde aquí.
   HTML network-first (siempre lo último, caché solo offline).
   CSS/JS/imágenes stale-while-revalidate.
   La caché es versionada: al activar se purgan las versiones viejas.
   IMPORTANTE: sube VERSION en cada despliegue que toque archivos
   cacheados; eso es lo que dispara la actualización en los visitantes. */
var VERSION = 'decuriosos-v18';
var OFFLINE_FALLBACK = '/';
var PRECACHE = [OFFLINE_FALLBACK, '/styles.css', '/img/logos/logo-decuriosos.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return Promise.all(PRECACHE.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function esHtml(req, url) {
  return req.mode === 'navigate' || /\.html$/.test(url.pathname) ||
    url.pathname === '/' || url.pathname === '/legal' ||
    /^\/(articulos|categorias)\//.test(url.pathname);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/admin') === 0 || url.pathname === '/sw.js') return;

  if (esHtml(req, url)) {
    /* Network-first: el HTML siempre viene fresco de la red para que
       los cambios se vean sin borrar historial; la caché es solo
       respaldo si no hay conexión. */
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

  /* CSS/JS/imágenes/fuentes: stale-while-revalidate. Se sirve al
     instante desde caché y se refresca en segundo plano; al activarse
     una versión nueva la caché vieja se purga, así que nunca se mezcla
     una versión anterior tras la actualización. */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var refresh = fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () { return hit; });
      e.waitUntil(refresh.catch(function () {}));
      return hit || refresh;
    })
  );
});

self.addEventListener('message', function (e) {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});
