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

1. Se crea/edita en el panel admin (`/admin.html`), que guarda en Supabase.
2. Al desplegar, `scripts/prerender.mjs` lee los artículos publicados de
   Supabase (con `episodios-respaldo.js` como respaldo) y genera las páginas
   estáticas, el sitemap y robots.txt.
3. La versión del service worker se genera sola en el build como hash del
   contenido cacheado; no hay que subirla a mano.

## Estructura

- `index.html`, `legal.html`, `404.html` — páginas base.
- `script.js` — router SPA, render, reproductor, buscador.
- `config.js` — centro de control editable (marca, textos, comportamiento).
- `episodios-respaldo.js` — datos de respaldo si Supabase no responde.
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
