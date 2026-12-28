/* Smoke tests de DeCuriosos: corren después de `npm run build`.
   Verifican que el prerender generó lo esperado y que los JS del sitio
   parsean. Sin dependencias; sale con código 1 si algo falla. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
let fallos = 0;
const ok = (cond, mensaje) => {
  console.log((cond ? '✅ ' : '❌ ') + mensaje);
  if (!cond) fallos++;
};
const leer = rel => fs.existsSync(path.join(root, rel)) ? fs.readFileSync(path.join(root, rel), 'utf8') : '';

/* Sintaxis de los JS que se sirven */
for (const archivo of ['script.js', 'config.js', 'consent.js', 'sw.js', 'admin.js', 'episodios-respaldo.js', 'api/redeploy.js']) {
  try {
    execFileSync(process.execPath, ['--check', path.join(root, archivo)], { stdio: 'pipe' });
    ok(true, archivo + ' parsea');
  } catch {
    ok(false, archivo + ' parsea');
  }
}

/* Salida del prerender */
const sitemap = leer('sitemap.xml');
ok(sitemap.includes('https://www.decuriosos.com/'), 'sitemap incluye la portada');
ok(sitemap.includes('https://www.decuriosos.com/legal'), 'sitemap incluye /legal');
ok((sitemap.match(/\/articulos\//g) || []).length >= 1, 'sitemap incluye artículos');
ok(leer('robots.txt').includes('Sitemap: https://www.decuriosos.com/sitemap.xml'), 'robots.txt apunta al sitemap');

const articulos = fs.existsSync(path.join(root, 'articulos'))
  ? fs.readdirSync(path.join(root, 'articulos')).filter(n => fs.existsSync(path.join(root, 'articulos', n, 'index.html')))
  : [];
ok(articulos.length >= 1, 'hay páginas de artículo generadas (' + articulos.length + ')');
if (articulos.length) {
  const pagina = leer(path.join('articulos', articulos[0], 'index.html'));
  ok(pagina.includes('rel="canonical"'), 'el artículo generado lleva canonical');
  ok(!pagina.includes('role="region"'), 'sin role=region que rompa listas');
}

/* Deploy hook: nunca en código público; solo variable de entorno */
ok(!leer('config.js').includes('api.vercel.com/v1/integrations/deploy'), 'config.js sin deploy hook');
ok(!leer('admin.js').includes('api.vercel.com/v1/integrations/deploy'), 'admin.js sin deploy hook');
ok(leer('admin.js').includes("fetch('/api/redeploy'"), 'admin pide redespliegue a la función protegida');
ok(leer('api/redeploy.js').includes('process.env.VERCEL_DEPLOY_HOOK'), 'función usa VERCEL_DEPLOY_HOOK');
ok(leer('api/redeploy.js').includes('is_site_admin'), 'función verifica administrador en Supabase');

/* Service worker: versión generada por hash en el build */
ok(/var VERSION = 'decuriosos-[a-z0-9]+';/.test(leer('sw.js')), 'sw.js declara VERSION');

/* Analytics no debe cargarse sin consentimiento */
ok(!leer('index.html').includes('<script async src="https://www.googletagmanager.com'),
  'gtag.js no se carga sin consentimiento');


/* Publicación programada: fixture futuro no debe filtrarse */
const hoyMx = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());
const yaPublicado = ep => {
  const f = String(ep.publicaEl || ep.fechaPublicacion || '').slice(0, 10);
  return !f || f <= hoyMx;
};
ok(!yaPublicado({ slug: 'fixture-futuro', fechaPublicacion: '2999-01-01' }), 'episodio futuro queda oculto');
ok(yaPublicado({ slug: 'fixture-hoy', fechaPublicacion: hoyMx }), 'episodio de hoy se muestra');
ok(leer('script.js').includes('yaPublicado(ep)'), 'SPA filtra episodios futuros');
ok(leer('scripts/prerender.mjs').includes("published_at', 'lte.'"), 'prerender pide solo publicados a Supabase');
const respaldoTxt = leer('episodios-respaldo.js');
const futuros = [...respaldoTxt.matchAll(/"slug":\s*"([^"]+)"[\s\S]*?"fechaPublicacion":\s*"(\d{4}-\d{2}-\d{2})"/g)]
  .filter(m => m[2] > hoyMx).map(m => m[1]);
ok(futuros.every(slug => !sitemap.includes('/articulos/' + slug + '/')),
  'sitemap sin episodios futuros (' + futuros.length + ' programados)');

if (fallos) {
  console.error('\n' + fallos + ' smoke test(s) fallaron');
  process.exit(1);
}
console.log('\nTodos los smoke tests pasaron');
