# DeCuriosos

Laboratorio de experimentos mentales absurdos: episodios de humor para leer y
escuchar en https://www.decuriosos.com

Sitio estático sin frameworks (HTML/CSS/JS vanilla), con prerender en Node,
Supabase como backend (artículos, categorías, preguntas de la comunidad,
newsletter y portadas) y despliegue en Vercel. PWA con service worker.

## Desarrollo

```bash
npm run build   # prerender: genera /articulos, /categorias, sitemap y robots
npm test        # smoke tests sobre lo generado + sintaxis de los JS
```

No hay dependencias: solo Node 22.

## Cómo se publica un episodio

1. Se crea/edita en el panel admin (`/admin.html`), que guarda en Supabase y
   pide el redespliegue a `api/redeploy.js`. Esa función verifica la sesión
   de administrador (`is_site_admin()`) y usa el deploy hook guardado en
   Vercel como variable de entorno `VERCEL_DEPLOY_HOOK`; el hook nunca va
   en código público.
2. Al desplegar, `scripts/prerender.mjs` lee los artículos publicados de
   Supabase y genera las páginas estáticas, el sitemap, robots.txt y
   también regenera el índice ligero `episodios-respaldo.js` (config,
   categorías y metadatos) y un archivo de contenido por episodio en
   `datos/episodios/<slug>.js`, que la SPA carga solo al abrirlo: la
   portada ya no descarga el texto de todo el catálogo. Así lo editado
   en el admin (fuentes, contenido, títulos) se refleja en pantalla
   tras el redespliegue, igual que en el HTML prerenderizado. La copia
   del repo guarda config, categorías y el anuncio de programados a
   futuro, y es el respaldo si Supabase no responde durante el build;
   los episodios ya publicados no se editan ahí a mano.
3. La versión del service worker se genera sola en el build como hash del
   contenido cacheado; no hay que subirla a mano.

## Estructura

- `index.html`, `legal.html`, `404.html` — páginas base.
- `script.js` — router SPA, render, reproductor, buscador.
- `config.js` — centro de control editable (marca, textos, comportamiento).
- `episodios-respaldo.js` — índice ligero de la SPA (metadatos); se
  regenera desde Supabase en cada build (la copia del repo es respaldo
  + anuncio de programados a futuro).
- `datos/episodios/<slug>.js` — contenido y fuentes de cada episodio,
  generados en el build; se cargan solo al abrir el episodio.
- `consent.js` — banner de cookies; Analytics solo carga con consentimiento.
- `sw.js` — service worker (HTML network-first, estáticos stale-while-revalidate).
- `admin.html` + `admin*.js/css` — panel de administración (login Supabase,
  permisos por RLS; ver `supabase/migrations/`).
- `scripts/prerender.mjs` — build. `scripts/smoke-test.mjs` — pruebas.
- `supabase/migrations/` — esquema y políticas RLS. Ojo: la tabla `articles`
  y la función `is_site_admin()` se crearon fuera de migraciones; capturarlas
  aquí es deuda pendiente. Las migraciones se aplican a mano en Supabase.

## Caché y despliegue

Vercel sirve el sitio; Cloudflare va delante y su caché se purga con el
workflow `.github/workflows/cloudflare-purge.yml` tras cada despliegue.
El dominio canónico es `www.decuriosos.com`; el host de Vercel redirige ahí.

## Publicación programada semanal

Para dejar episodios guardados y que salgan solos, uno por semana:

1. Sube audio y portada a Supabase Storage como siempre.
2. Inserta la fila en `articles` con `status = 'published'` y
   `published_at` en la fecha futura elegida (p. ej. un lunes).
   La RLS pública solo deja leer `published_at <= now()`, así que
   nadie lo ve antes de tiempo.
3. Agrega el anuncio del episodio a `episodios-respaldo.js` (solo
   metadatos: título, categoría, fecha, imagen) con
   `fechaPublicacion` (o `publicaEl`) en esa misma fecha futura.
   El texto no va en el repo: llega de Supabase el día de salida.
   La SPA lo oculta de tarjetas, buscador, favoritos, cola,
   Sorpréndeme, conteos y ruta directa hasta ese día
   (America/Mexico_City); al llegar aparece con etiqueta «Nuevo».
4. El prerender excluye futuros de HTML y sitemap. El workflow
   semanal `redeploy-semanal.yml` (lunes 8:00 hora de Ciudad de
   México) dispara un redespliegue vía deploy hook de Vercel para
   que la página estática y el sitemap incluyan el episodio nuevo.

El bloque «Sigue tu curiosidad», bajo los episodios de la portada,
anuncia el próximo programado como destacado visual (imagen, título,
categoría, fecha y cuenta regresiva grande) sin enlazarlo ni
reproducirlo antes de su día, junto a todos los favoritos del
dispositivo (lista tranquila con scroll interno, contador y botón
«Ver todos») y un bloque juguetón «Deja que Chispa elija» con
«Sorpréndeme». Cada pieza tiene un estilo distinto para que no
compitan entre sí. Por eso arriba ya no hay otro «Sorpréndeme»:
«Escuchar todo» vive como botón compacto junto al título de la
lista de episodios.

Hero: rotación semanal automática. Cada lunes (hora de Ciudad de
México) el episodio destacado rota entre los 12 más recientes; si
hay un episodio nuevo esa semana, ese manda toda la semana con la
etiqueta «Nuevo esta semana». No hay que tocar código ni config:
`destacadoFijo: false` en la config del respaldo lo mantiene así, y
`true` solo se usa para fijar un especial de temporada a propósito.
La etiqueta de la semana de estreno puede ser especial con
`etiquetaEspecialDestacado` (slug + etiqueta) en esa misma config,
como «Especial de Año Nuevo · Episodio destacado» para la uva 13;
pasada esa semana, la rotación automática sigue sola.

Portada estática: el HTML inicial de `index.html` enlaza los 12
episodios recientes y las 5 categorías para Google; el prerender
regenera ese bloque entre marcadores en cada build. En Acerca de,
«El episodio más reciente» se actualiza solo con el último
publicado, sin depender del destacado fijo del hero.
