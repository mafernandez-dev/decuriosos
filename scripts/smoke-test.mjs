/* Smoke tests de DeCuriosos: corren después de `npm run build`.
   Verifican que el prerender generó lo esperado y que los JS del sitio
   parsean. Sin dependencias; sale con código 1 si algo falla. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { FEED_PODCAST, episodiosDelFeed } from './feed-podcast.mjs';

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
const futuros = (() => {
  try {
    const iniF = respaldoTxt.indexOf('{');
    const datosF = JSON.parse(respaldoTxt.slice(iniF, respaldoTxt.lastIndexOf('}') + 1));
    return (datosF.episodios || []).filter(ep => !yaPublicado(ep)).map(ep => ep.slug);
  } catch { return []; }
})();
ok(futuros.every(slug => !sitemap.includes('/articulos/' + slug + '/')),
  'sitemap sin episodios futuros (' + futuros.length + ' programados)');

/* Categoría con estreno programado («Archivos raros», visibleDesde
   2027-01-04): antes de su día no deja chip, página, sitemap,
   portada estática ni Acerca de; el día del piloto el build la
   genera sola. Solo el metadato de anuncio del piloto vive en el
   repo, para que «Próximo episodio» lo anuncie; el resto de la
   serie vive en Supabase y no se filtra. */
try {
  const iniCat = respaldoTxt.indexOf('{');
  const datosCat = JSON.parse(respaldoTxt.slice(iniCat, respaldoTxt.lastIndexOf('}') + 1));
  const archivosRaros = (datosCat.categorias || []).find(c => c.slug === 'archivos-raros');
  ok(!!archivosRaros && archivosRaros.visibleDesde === '2027-01-04',
    'Archivos raros programada con visibleDesde 2027-01-04');
  const categoriaVisible = c => !c.visibleDesde || String(c.visibleDesde).slice(0, 10) <= hoyMx;
  ok(categoriaVisible({ slug: 'fixture', visibleDesde: hoyMx }) &&
     !categoriaVisible({ slug: 'fixture', visibleDesde: '2999-01-01' }),
    'categoría visible solo desde su fecha');
  ok(leer('script.js').includes('categoriaVisible') &&
     leer('scripts/prerender.mjs').includes('categoriaVisible'),
    'SPA y prerender filtran categorías por visibleDesde');
  const deArchivosRaros = (datosCat.episodios || [])
    .filter(ep => ep.categoria === 'Archivos raros');
  ok(deArchivosRaros.length >= 1 &&
     deArchivosRaros[0].slug === 'el-enmascarado-que-secuestro-la-television' &&
     String(deArchivosRaros[0].publicaEl || deArchivosRaros[0].fechaPublicacion).slice(0, 10) === '2027-01-04',
    'solo el piloto de Archivos raros va en el índice, programado 2027-01-04');
  ok(deArchivosRaros[0] && deArchivosRaros[0].imagen === '/img/portada-piloto-archivos-raros.webp' &&
     fs.existsSync(path.join(root, 'img', 'portada-piloto-archivos-raros.webp.b64')),
    'Próximo episodio usa la portada real del piloto (no el fallback de palomas)');
  ok(!leer('script.js').includes('categoriaVisible(catProgramada)'),
    'Próximo episodio anuncia el piloto aunque su categoría aún no sea visible');
  if (archivosRaros && !categoriaVisible(archivosRaros)) {
    ok(!sitemap.includes('/articulos/el-enmascarado-que-secuestro-la-television/') &&
       !leer('index.html').includes('el-enmascarado-que-secuestro-la-television'),
      'piloto anunciado sin página ni enlace estático antes del 2027-01-04');
    ok(!sitemap.includes('/categorias/archivos-raros/') &&
       !leer('index.html').includes('categorias/archivos-raros/') &&
       !leer(path.join('acerca-de', 'index.html')).includes('/categorias/archivos-raros/') &&
       !fs.existsSync(path.join(root, 'categorias', 'archivos-raros', 'index.html')),
      'Archivos raros invisible antes del 2027-01-04 (sin página, sitemap ni enlaces)');
  } else if (archivosRaros) {
    ok(sitemap.includes('/categorias/archivos-raros/'),
      'Archivos raros visible desde el 2027-01-04 (página y sitemap)');
  }
} catch (e) {
  ok(false, 'verificación de categoría programada (' + e.message + ')');
}

try {
  const iniA = respaldoTxt.indexOf('{');
  const datosA = JSON.parse(respaldoTxt.slice(iniA, respaldoTxt.lastIndexOf('}') + 1));
  const anuncios = (datosA.config && datosA.config.anunciosProximos) || [];
  ok(anuncios.length >= 1 && anuncios.length <= 10 && anuncios.every(a => !a.audio),
    'anuncios próximos sin audio reproducible (' + anuncios.length + ')');
  ok(leer('scripts/prerender.mjs').includes('anunciosProximos') &&
     leer('script.js').includes('anunciosProximos'),
    'anuncio continuo rota en SPA y build filtra al siguiente');
  ok(leer('scripts/prerender.mjs').includes('archivos raros. Episodios cortitos'),
    'descripción del feed incluye Archivos raros');
} catch (e) { ok(false, 'anuncios próximos (' + e.message + ')'); }

/* Respaldo regenerado desde Supabase: la SPA no debe diverger
   de lo editado en el admin. Tras el build, episodios-respaldo.js
   debe parsear, cubrir al menos los artículos del sitemap y la
   SPA debe saber renderizar el contenido HTML de Supabase. */
ok(leer('scripts/prerender.mjs').includes('generarRespaldo'), 'prerender regenera episodios-respaldo.js desde Supabase');
ok(leer('script.js').includes('parsearHtml(ep.contenido)'), 'SPA renderiza contenido HTML de Supabase (esHtml)');
/* Carga diferida: el índice que descarga la portada es ligero (sin
   texto completo ni fuentes) y cada episodio trae su contenido en
   datos/episodios/<slug>.js, que solo se pide al abrirlo. */
ok(leer('script.js').includes('function cargarContenido(ep)') &&
   leer('script.js').includes('"/datos/episodios/"'),
  'SPA carga el contenido por episodio solo al abrirlo');
ok(leer('scripts/prerender.mjs').includes('escribirContenidos'),
  'prerender genera el contenido por episodio desde Supabase');
ok(!/<script[^>]+datos\/episodios\//.test(leer('index.html')),
  'portada no descarga contenido de episodios');
try {
  const ini = respaldoTxt.indexOf('{');
  const datosRespaldo = JSON.parse(respaldoTxt.slice(ini, respaldoTxt.lastIndexOf('}') + 1));
  const eps = datosRespaldo.episodios || [];
  ok(eps.length >= articulos.length, 'respaldo cubre los artículos publicados (' + eps.length + ' episodios)');
  ok(eps.every(ep => ep.slug && ep.titulo), 'respaldo: cada episodio trae slug y título');
  ok(eps.every(ep => !('contenido' in ep) && !('fuentes' in ep)),
    'índice ligero: sin contenido ni fuentes en episodios-respaldo.js');
  ok(Buffer.byteLength(respaldoTxt) < 150000,
    'índice ligero pesa menos de 150 KB (' + Math.round(Buffer.byteLength(respaldoTxt) / 1024) + ' KB)');
  const slugsRespaldo = new Set(eps.map(ep => ep.slug));
  const slugsSitemap = [...sitemap.matchAll(/\/articulos\/([a-z0-9-]+)\//g)].map(m => m[1]);
  ok(slugsSitemap.every(slug => slugsRespaldo.has(slug)), 'todo artículo del sitemap está en el respaldo de la SPA');
  const detalleDe = slug => {
    const txt = leer(path.join('datos', 'episodios', slug + '.js'));
    const marca = txt.indexOf('] =');
    return JSON.parse(txt.slice(txt.indexOf('{', marca), txt.lastIndexOf('}') + 1));
  };
  ok(slugsSitemap.every(slug => {
    const d = detalleDe(slug);
    return typeof d.contenido === 'string' && d.contenido.length > 0 && Array.isArray(d.fuentes);
  }), 'cada artículo del sitemap trae contenido y fuentes en su archivo');
  if (articulos.length) {
    ok(leer(path.join('articulos', articulos[0], 'index.html'))
      .includes('/datos/episodios/' + articulos[0] + '.js'),
      'artículo prerenderizado incluye solo su propio contenido');
  }
} catch (e) {
  ok(false, 'episodios-respaldo.js parsea como datos (' + e.message + ')');
}

/* Barra inferior en móvil/tablet: buscador y chips fuera de la portada,
   acceso por Buscar/Categorías; escritorio intacto. */
/* Sin espacios: el build minifica script/styles y los patrones
   deben valer igual antes y después de minificar. */
const sinEspacios = s => s.replace(/\s+/g, '');
const cssTxt = sinEspacios(leer('styles.css'));
const jsTxt = sinEspacios(leer('script.js'));
ok(cssTxt.includes('@media(max-width:1023px)') &&
   cssTxt.includes('.herramientas.buscador,.herramientas.chips-nav{display:none'),
  'móvil/tablet: buscador y chips ocultos en la lista');
ok(cssTxt.includes('.herramientas.buscador-abierto.buscador{display:flex;'),
  'móvil/tablet: Buscar despliega el buscador');
ok(cssTxt.includes('@media(min-width:768px)and(max-width:1023px)') &&
   cssTxt.includes('.nav-inferior{') && cssTxt.includes('@media(min-width:1024px){.nav-inferior{display:none'),
  'barra inferior en móvil/tablet, oculta en escritorio');
ok(jsTxt.includes('aria-controls="panel-buscador"') && jsTxt.includes('id="panel-buscador"'),
  'botón Buscar controla el panel del buscador (aria)');
ok(jsTxt.includes('data-action="favoritos-hoja"'), 'Favoritos accesible desde la hoja de categorías');
ok(cssTxt.includes('.buscadorinput::-webkit-search-cancel-button') &&
   !jsTxt.includes('class="limpiar-busqueda"'),
  'buscador con una sola X (sin la nativa ni botón duplicado)');
ok(jsTxt.includes('functionprogramarCierreBuscador()') &&
   (jsTxt.includes('cerrarBuscador(null,!1)') || jsTxt.includes('cerrarBuscador(null,false)')),
  'buscador se cierra solo al dejar de usarlo, conservando la búsqueda');
ok(jsTxt.includes('enlace.getAttribute("data-route")==="/"') &&
   (jsTxt.includes('&&(estado.busqueda="")') || jsTxt.includes('estado.busqueda="";')),
  'ir a Todos/Inicio limpia la búsqueda guardada y muestra todos');

/* Bloque «Sigue tu curiosidad»: programado anunciado sin filtrarse a
   la lista reproducible, favoritos recientes y Sorpréndeme con Chispa. */
ok(jsTxt.includes('id="bloque-curiosidad"') && jsTxt.includes('Siguetucuriosidad'),
  'portada lleva el bloque Sigue tu curiosidad bajo los episodios');
ok(jsTxt.includes('EPISODIOS_PROGRAMADOS') && jsTxt.includes('datosCuentaRegresiva(fechaProximo)'),
  'bloque anuncia el próximo programado con cuenta regresiva');
ok(jsTxt.includes('functionfavoritosGuardados()') && jsTxt.includes('Object.keys(FAVORITOS).reverse()') &&
   !jsTxt.includes('favoritosRecientes'),
  'bloque muestra todos los favoritos guardados, sin cortar en tres');
ok(cssTxt.includes('.curiosidad-favoritos-lista') && cssTxt.includes('overflow-y:auto') &&
   cssTxt.includes('overscroll-behavior:contain'),
  'favoritos con scroll interno dentro de la tarjeta');
ok(jsTxt.includes('curiosidad-contador') && jsTxt.includes('curiosidad-ver-todos') &&
   jsTxt.includes('Deslizaparaverlos'),
  'favoritos con contador, pista de scroll y botón Ver todos');
ok(jsTxt.includes('curiosidad-sorpresa') && jsTxt.includes('/img/chispa/celebrando.svg'),
  'bloque trae Sorpréndeme grande con Chispa');
ok(cssTxt.includes('.curiosidad-rejilla') && cssTxt.includes('@media(min-width:1024px)'),
  'bloque responsive: una columna en móvil, destacado y favoritos en escritorio');
ok(jsTxt.includes('curiosidad-programado-imagen') && jsTxt.includes('curiosidad-cuenta-grande') &&
   cssTxt.includes('.curiosidad-programado-imagen'),
  'próximo episodio como destacado con imagen y cuenta regresiva grande');
ok(cssTxt.includes('.curiosidad-programado-imagen{display:block;width:100%;height:clamp(10.5rem,30vw,14.5rem);object-fit:cover') &&
   cssTxt.includes('text-shadow:01px3pxrgba(0,0,0,.55)') &&
   cssTxt.includes('.curiosidad-programadoh3{max-width:24em;margin-top:0;font-size:clamp(1.15rem,2.6vw,1.4rem)') &&
   cssTxt.includes('.curiosidad-cuenta-grande{display:flex;align-items:center;flex-wrap:nowrap') &&
   cssTxt.includes('.curiosidad-cuenta-grandespan{white-space:nowrap'),
  'próximo episodio: tarjeta compacta, portada con zoom llenando los lados y cuenta en una línea');
ok(jsTxt.includes('curiosidad-confeti') && jsTxt.includes('curiosidad-sorpresa-texto') &&
   cssTxt.includes('.curiosidad-sorpresa'),
  'Deja que Chispa elija como bloque juguetón distinto');
ok((jsTxt.match(/data-action="sorprendeme"/g) || []).length === 2 &&
   jsTxt.includes('boton-escuchar-todo') && jsTxt.includes('encabezado-acciones') &&
   cssTxt.includes('.encabezado-acciones.boton-escuchar-todo'),
  'sin Sorpréndeme duplicado arriba; Escuchar todo compacto junto al título');

/* Portada estática y Acerca de automático: el HTML inicial enlaza
   recientes y las 5 categorías; Acerca de anuncia el más reciente. */
const portadaTxt = leer('index.html');
ok((portadaTxt.match(/href="articulos\//g) || []).length >= 12,
  'portada estática enlaza al menos 12 episodios recientes');
ok(['misterios-domesticos','animales-con-problemas-humanos','que-pasaria-si','ciencia-sin-bata','historia-mal-contada']
  .every(slug => portadaTxt.includes('href="categorias/' + slug + '/"')),
  'portada estática enlaza las 5 categorías');
ok(leer('scripts/prerender.mjs').includes('actualizarPortadaEstatica'),
  'prerender regenera los enlaces estáticos de la portada en cada build');
ok(jsTxt.includes('vardestacado=EPISODIOS[0]') &&
   leer('scripts/prerender.mjs').includes('const destacado = episodios[0];'),
  'Acerca de anuncia el episodio más reciente, no el destacado fijo');
try {
  const ini2 = respaldoTxt.indexOf('{');
  const datos2 = JSON.parse(respaldoTxt.slice(ini2, respaldoTxt.lastIndexOf('}') + 1));
  const publicados = (datos2.episodios || []).filter(yaPublicado).sort((a, b) => {
    const fa = String(a.fechaPublicacion || ''), fb = String(b.fechaPublicacion || '');
    if (fa !== fb) return fa < fb ? 1 : -1;
    const ia = Number(a.id) || 0, ib = Number(b.id) || 0;
    if (ia !== ib) return ib - ia;
    return String(a.slug).localeCompare(String(b.slug));
  });
  ok(publicados.length && leer(path.join('acerca-de', 'index.html'))
    .includes('/articulos/' + publicados[0].slug + '/'),
    'Acerca de prerenderizado enlaza el episodio más reciente (' + (publicados[0] || {}).slug + ')');
  ok(publicados.slice(0, 12).every(ep => portadaTxt.includes('href="articulos/' + ep.slug + '/"')),
    'portada estática enlaza los 12 episodios más recientes');
} catch (e) {
  ok(false, 'verificación de recientes (' + e.message + ')');
}


/* Hero: rotación semanal automática cada lunes entre los 12
   recientes; episodio nuevo de la semana manda; sin destacado
   fijo ni programado que se quede para siempre. */
ok(jsTxt.includes('functionlunesDeLaSemana(fecha)') &&
   jsTxt.includes('EPISODIOS.slice(0,12)') &&
   jsTxt.includes('Nuevoestasemana'),
  'hero rota cada lunes entre los 12 recientes y el nuevo de la semana manda');
ok(!respaldoTxt.includes('"destacadoFijo": true') &&
   !respaldoTxt.includes('destacadoProgramado'),
  'hero sin destacado fijo ni programado permanente en la config');
ok(jsTxt.includes('etiquetaEspecialDestacado') &&
   respaldoTxt.includes('"etiquetaEspecialDestacado"') &&
   respaldoTxt.includes('que-pasaria-si-apareciera-la-uva-numero-13') &&
   respaldoTxt.includes('Especial de Año Nuevo · Episodio destacado'),
  'hero muestra «Especial de Año Nuevo» en la semana de estreno de la uva 13');

/* Entrada siempre arriba: sin restauración automática de scroll
   (portada y páginas prerenderizadas) y carga inicial en el
   header/hero salvo ancla interna real; la pill activa se centra
   moviendo solo su fila, nunca la página. */
ok(leer('index.html').includes('scrollRestoration') &&
   jsTxt.includes('scrollRestoration="manual"') &&
   jsTxt.includes('anclaInicial') &&
   !jsTxt.includes('chipActivo.scrollIntoView'),
  'la página abre arriba, sin restauración de scroll ni salto por la pill activa');
if (articulos.length) {
  ok(leer(path.join('articulos', articulos[0], 'index.html')).includes('scrollRestoration'),
    'artículo prerenderizado también abre arriba');
}


/* Endurecimiento SEO/catálogo: sitemap exacto contra publicados,
   longitudes meta de todos, programados ocultos y audio/imagen
   presentes. Si un metaTitle vive en Supabase y pasa de 60, este
   test falla hasta corregirlo en el admin/SQL y redesplegar. */
try {
  const ini3 = respaldoTxt.indexOf('{');
  const datos3 = JSON.parse(respaldoTxt.slice(ini3, respaldoTxt.lastIndexOf('}') + 1));
  const todos = datos3.episodios || [];
  const publicados = todos.filter(yaPublicado);
  const programados = todos.filter(ep => !yaPublicado(ep));
  const slugsSitemap2 = [...sitemap.matchAll(/\/articulos\/([a-z0-9-]+)\//g)].map(m => m[1]);
  ok(slugsSitemap2.length === publicados.length &&
     publicados.every(ep => slugsSitemap2.includes(ep.slug)),
    'sitemap = episodios publicados exactos (' + slugsSitemap2.length + ' en sitemap, ' + publicados.length + ' publicados)');
  const titulosLargos = publicados.filter(ep => (ep.metaTitle || '').length > 60)
    .map(ep => ep.slug + ' (' + ep.metaTitle.length + ')');
  ok(titulosLargos.length === 0,
    'metaTitle ≤60 en todos los publicados' + (titulosLargos.length ? ': ' + titulosLargos.join(', ') : ''));
  const descripcionesLargas = publicados.filter(ep => (ep.metaDescripcion || '').length > 155)
    .map(ep => ep.slug + ' (' + ep.metaDescripcion.length + ')');
  ok(descripcionesLargas.length === 0,
    'metaDescripcion ≤155 en todos los publicados' + (descripcionesLargas.length ? ': ' + descripcionesLargas.join(', ') : ''));
  ok(programados.every(ep => !sitemap.includes('/articulos/' + ep.slug + '/') &&
     !fs.existsSync(path.join(root, 'datos', 'episodios', ep.slug + '.js')) &&
     !fs.existsSync(path.join(root, 'articulos', ep.slug, 'index.html'))),
    'programados ocultos de sitemap, datos y páginas (' + programados.map(ep => ep.slug).join(', ') + ')');
  ok(publicados.every(ep => ep.audio && ep.imagen),
    'audio e imagen presentes en el índice de todos los publicados');
} catch (e) {
  ok(false, 'verificación SEO/catálogo (' + e.message + ')');
}

/* Admin: librerías CDN con versión exacta y SRI, sin flotantes */
const adminTxt = leer('admin.html');
ok(!/supabase-js@2["/]/.test(adminTxt) && !adminTxt.includes('lucide@latest') &&
   /supabase-js@\d+\.\d+\.\d+"/.test(adminTxt) && /lucide@\d+\.\d+\.\d+\//.test(adminTxt),
  'admin carga supabase-js y lucide con versión exacta');
ok((adminTxt.match(/integrity="sha384-/g) || []).length >= 2,
  'admin verifica integridad SRI de sus librerías CDN');

/* Admin categorías: sin lista fija de slugs; salen de Supabase y el
   respaldo incluye las 5 vigentes. Botón crear en una línea. */
const adminJsTxt = leer('admin.js');
ok(!adminJsTxt.includes('NEW_CATEGORY_SLUGS') &&
   adminJsTxt.includes("from('categories')") &&
   adminJsTxt.includes("'ciencia-sin-bata'") &&
   adminJsTxt.includes("'historia-mal-contada'"),
  'admin lista todas las categorías de Supabase sin lista fija de 3');
ok(leer('admin.css').includes('.admin-cat-form-action .admin-button{white-space:nowrap'),
  'botón Crear categoría compacto en una línea');
ok(leer('admin.css').includes('grid-template-columns:minmax(240px,340px) 160px auto') &&
   leer('admin.css').includes('.admin-cat-form-action{display:flex;align-items:flex-start;padding-top:24px}'),
  'formulario de categoría con Nombre moderado y Color/botón alineados');

/* Seguridad: CSP en modo prueba y Permissions-Policy activa */
const vercelTxt = leer('vercel.json');
ok(vercelTxt.includes('Content-Security-Policy-Report-Only') &&
   vercelTxt.includes("default-src 'self'") &&
   vercelTxt.includes('dgiqjyjzgdwjflcbowlz.supabase.co') &&
   !/"key":\s*"Content-Security-Policy"/.test(vercelTxt),
  'CSP en modo prueba (report-only) sin bloquear todavía');
ok(vercelTxt.includes('Permissions-Policy') &&
   vercelTxt.includes('camera=()') &&
   vercelTxt.includes('microphone=()') &&
   vercelTxt.includes('geolocation=()'),
  'Permissions-Policy apaga cámara, micrófono y geolocalización');

/* RSS podcast escalonado: XML, conteo según liberación,
   sin programados, enclosures y portada cuadrada de marca. */
try {
  const feed = leer('podcast.xml');
  const ini4 = respaldoTxt.indexOf('{');
  const datos4 = JSON.parse(respaldoTxt.slice(ini4, respaldoTxt.lastIndexOf('}') + 1));
  const publicados4 = (datos4.episodios || []).filter(yaPublicado);
  const programados4 = (datos4.episodios || []).filter(ep => !yaPublicado(ep));
  const items = [...feed.matchAll(/<item>[\s\S]*?<\/item>/g)].map(m => m[0]);
  ok(feed.startsWith('<?xml') && feed.includes('<rss version="2.0"') &&
     feed.includes('xmlns:itunes=') && feed.includes('</channel>') && feed.trimEnd().endsWith('</rss>'),
    'podcast.xml es RSS 2.0 con namespace iTunes');
  ok(feed.includes('<title>DeCuriosos</title>') && feed.includes('<language>es-MX</language>') &&
     feed.includes('<itunes:email>hola@decuriosos.com</itunes:email>') &&
     feed.includes('/img/portada-podcast.jpg'),
    'feed con título, idioma, email de contacto y portada de marca');
  const hoyMx4 = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
  const esperados4 = episodiosDelFeed(publicados4, hoyMx4);
  ok(items.length === esperados4.length,
    'feed escalonado = liberados a hoy (' + items.length + ' items, ' + esperados4.length + ' esperados)');
  ok(esperados4.every(ep => feed.includes('/articulos/' + ep.slug + '/')),
    'feed trae exactamente los episodios liberados');
  /* Fechas simuladas de la liberación escalonada */
  /* La liberación escalonada se simula sobre el catálogo ya
     publicado: el piloto programado entra al feed el día de su
     estreno como episodio nuevo, no en la tanda semanal. */
  const catalogo4 = publicados4;
  const antes = episodiosDelFeed(catalogo4, '2026-12-29');
  const lanzamiento = episodiosDelFeed(catalogo4, FEED_PODCAST.lanzamiento);
  const semana1 = episodiosDelFeed(catalogo4, '2027-01-11');
  const semana2 = episodiosDelFeed(catalogo4, '2027-01-18');
  ok(antes.length === 0, 'feed vacío antes del lanzamiento (' + FEED_PODCAST.lanzamiento + ')');
  ok(lanzamiento.length === 12 &&
     FEED_PODCAST.iniciales.every(slug => lanzamiento.some(ep => ep.slug === slug)),
    'día del lanzamiento: los 12 iniciales de redes');
  ok(semana1.length === 15 && semana2.length === 18,
    'después del lanzamiento: +3 por semana (' + semana1.length + ', ' + semana2.length + ')');
  const categoriasSemana1 = new Set(semana1.slice(0, 3).map(ep => ep.categoria));
  ok(categoriasSemana1.size === 3, 'la tanda semanal mezcla categorías');
  ok(!semana2.some(ep => FEED_PODCAST.reservadosDiciembre.includes(ep.slug)),
    'reno navideño guardado fuera del feed hasta diciembre');
  const conNuevo = episodiosDelFeed(
    [{ slug: 'episodio-nuevo-simulado', titulo: 'Nuevo', categoria: 'Ciencia sin bata',
       fechaPublicacion: '2027-01-06', audio: 'https://ejemplo.com/nuevo.mp3' }, ...catalogo4],
    '2027-01-06');
  ok(conNuevo.some(ep => ep.slug === 'episodio-nuevo-simulado'),
    'episodio nuevo tras el lanzamiento entra el mismo día');
  ok(programados4.every(ep => !episodiosDelFeed([...programados4, ...catalogo4], hoyMx4)
       .some(x => x.slug === ep.slug)) &&
     programados4.every(ep => episodiosDelFeed([{ ...ep, audio: ep.audio || 'https://ejemplo.com/programado.mp3' }, ...catalogo4],
       String(ep.publicaEl || ep.fechaPublicacion).slice(0, 10)).some(x => x.slug === ep.slug)),
    'programado fuera del feed hasta su día y dentro el día del estreno');
  ok(programados4.every(ep => !feed.includes(ep.slug)),
    'feed sin episodios programados (' + programados4.map(ep => ep.slug).join(', ') + ')');
  ok(items.every(item => /<enclosure url="https:[^"]+\.mp3" length="[1-9]\d*" type="audio\/mpeg"\/>/.test(item)),
    'cada item trae enclosure MP3 con tamaño y tipo');
  ok(items.every(item => item.includes('<guid isPermaLink="true">https://www.decuriosos.com/articulos/') &&
     /<pubDate>[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4}/.test(item) &&
     item.includes('<itunes:duration>') && item.includes('<itunes:image href="https:')),
    'cada item trae GUID estable, fecha, duración e imagen');
  ok(leer('index.html').includes('rel="alternate" type="application/rss+xml"') &&
     leer('index.html').includes('https://www.decuriosos.com/podcast.xml'),
    'portada enlaza el RSS en el head');
  const portada = fs.existsSync(path.join(root, 'img', 'portada-podcast.jpg'))
    ? fs.readFileSync(path.join(root, 'img', 'portada-podcast.jpg')) : Buffer.alloc(0);
  ok(portada.length > 10000 && portada[0] === 0xff && portada[1] === 0xd8,
    'portada podcast JPG materializada en el build (' + Math.round(portada.length / 1024) + ' KB)');
} catch (e) {
  ok(false, 'verificación RSS podcast (' + e.message + ')');
}


ok(!/lofi/i.test(leer('index.html') + leer('404.html') + leer('manifest.webmanifest')),
  'sin LoFi en título/meta/OG/manifest públicos');
ok(leer('index.html').includes('<title>DeCuriosos | Humor absurdo, sin prisa</title>'),
  'título portada Humor absurdo, sin prisa');

ok(/Lector Kidory: solo teléfonos[\s\S]*@media \(max-width:639px\)/.test(leer('styles.css')) && !leer('styles.css').includes('INICIO Kidory'), 'lector Kidory solo teléfonos, inicio original');
ok(leer('script.js').includes('kidory-toggle') && leer('script.js').includes('kidory-brillo') && leer('script.js').includes('data-lector-tono'), 'lector Kidory Audio/Texto con controles');

if (fallos) {
  console.error('\n' + fallos + ' smoke test(s) fallaron');
  process.exit(1);
}
console.log('\nTodos los smoke tests pasaron');
