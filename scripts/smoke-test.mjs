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
for (const archivo of ['script.js', 'config.js', 'consent.js', 'sw.js', 'admin.js', 'episodios-respaldo.js']) {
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

/* Service worker: versión generada por hash en el build */
ok(/var VERSION = 'decuriosos-[a-z0-9]+';/.test(leer('sw.js')), 'sw.js declara VERSION');

/* Analytics no debe cargarse sin consentimiento */
ok(!leer('index.html').includes('<script async src="https://www.googletagmanager.com'),
  'gtag.js no se carga sin consentimiento');

if (fallos) {
  console.error('\n' + fallos + ' smoke test(s) fallaron');
  process.exit(1);
}
console.log('\nTodos los smoke tests pasaron');
