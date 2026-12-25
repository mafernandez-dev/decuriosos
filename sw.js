/* DeCuriosos — service worker
   Actualización automática: la versión nueva se activa sin esperar a que
   se cierren las pestañas (skipWaiting + clients.claim) y la página
   decide cómo aplicarla (script.js): recarga sola si no hay audio
   sonando, o aviso discreto si lo hay. Nunca fuerza recarga desde aquí.
   HTML network-first (siempre lo último, caché solo offline).
   JS/CSS network-first, imágenes stale-while-revalidate.
   La caché es versionada: al activar se purgan las versiones viejas.
   VERSION la genera el prerender en cada build como hash del contenido
   cacheado (scripts/prerender.mjs); el valor de aquí es solo para local. */
var VERSION = 'decuriosos-v24';
var OFFLINE_FALLBACK = '/';
var PRECACHE = [OFFLINE_FALLBACK, '/styles.css', '/img/logos/logo-decuriosos.png'];
/* Host anterior a la migración al dominio canónico. Un SW registrado
   ahí intercepta la navegación y sirve el sitio bajo la URL vieja, y
   su revisión de actualización fallaría si /sw.js redirigiera a otro
   origen (por eso vercel.json exime /sw.js de la redirección). Al
   activarse en ese host, esta versión se desregistra y limpia su
   caché; la recarga que ya hace script.js al cambiar el controlador
   (o el aviso si hay audio) lleva al visitante a www por la
   redirección de red, sin interrumpir la reproducción. */
var HOST_VIEJO = 'decuriosos.vercel.app';
var MAX_ENTRADAS_CACHE = 120;
var TIMEOUT_HTML_MS = 3000;

function esHostViejo() {
  return location.hostname === HOST_VIEJO;
}

/* Guarda una respuesta y recorta la caché a un máximo de entradas,
   borrando las más antiguas sin tocar el precache. Solo se guardan
   respuestas 200 completas (nunca parciales 206 de rangos). */
function guardarEnCache(req, res) {
  if (!res || res.status !== 200) return Promise.resolve();
  var copy = res.clone();
  return caches.open(VERSION).then(function (c) {
    return c.put(req, copy).then(function () { return c.keys(); }).then(function (keys) {
      var sobran = keys.length - MAX_ENTRADAS_CACHE;
      if (sobran <= 0) return;
      var protegidas = PRECACHE.map(function (u) { return new URL(u, location.origin).href; });
      var borrar = keys.filter(function (k) { return protegidas.indexOf(k.url) === -1; }).slice(0, sobran);
      return Promise.all(borrar.map(function (k) { return c.delete(k); }));
    });
  }).catch(function () {});
}

self.addEventListener('install', function (e) {
  if (esHostViejo()) { e.waitUntil(self.skipWaiting()); return; }
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return Promise.all(PRECACHE.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  if (esHostViejo()) {
    e.waitUntil(
      self.clients.claim()
        .then(function () { return caches.keys(); })
        .then(function (keys) {
          return Promise.all(keys.map(function (k) { return caches.delete(k); }));
        })
        .then(function () { return self.registration.unregister(); })
        .catch(function () {})
    );
    return;
  }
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
  if (esHostViejo()) return; /* que la red redirija a www */
  if (url.pathname.indexOf('/admin') === 0 || url.pathname === '/sw.js') return;

  if (esHtml(req, url)) {
    /* Network-first: el HTML siempre viene fresco de la red para que
       los cambios se vean sin borrar historial; la caché es solo
       respaldo si no hay conexión. */
    var red = fetch(req, { cache: 'no-cache' }).then(function (res) {
      guardarEnCache(req, res);
      return res;
    });
    var limite = new Promise(function (resolve) {
      setTimeout(function () { resolve(null); }, TIMEOUT_HTML_MS);
    });
    e.respondWith(
      Promise.race([red, limite]).then(function (res) {
        if (res) return res;
        /* La red tardó demasiado: sirve la copia en caché si existe;
           si no, sigue esperando la respuesta de red. */
        return caches.match(req).then(function (hit) { return hit || red; });
      }).catch(function () {
        return caches.match(req).then(function (hit) { return hit || caches.match(OFFLINE_FALLBACK); });
      })
    );
    return;
  }

  /* JS/CSS: network-first. Cloudflare sirve .js/.css con
     max-age=14400 (Browser Cache TTL) pese a las cabeceras de Vercel,
     así que stale-while-revalidate podía entregar el archivo anterior
     en la primera carga tras un despliegue. Con network-first y
     cache:'no-cache' siempre llega lo último; la caché es respaldo
     offline. */
  if (req.destination === 'script' || req.destination === 'style' ||
      /\.(js|css)$/.test(url.pathname)) {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then(function (res) {
        guardarEnCache(req, res);
        return res;
      }).catch(function () {
        return caches.match(req);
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
      /* cache:'reload' salta la caché HTTP del navegador: sin esto, el
         refresco puede recibir la copia anterior (revalidación 304 o
         intermediario) y la caché del SW nunca se actualiza, dejando al
         visitante recurrente con el JS viejo pese a los despliegues. */
      var refresh = fetch(req, { cache: 'reload' }).then(function (res) {
        guardarEnCache(req, res);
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
