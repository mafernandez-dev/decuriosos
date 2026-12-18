import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const load = f => { const w = {}; new Function('window', fs.readFileSync(path.join(root, f), 'utf8'))(w); return w; };
const CFG = load('config.js').QPS_CONFIG;
let ART = [];
const sb = CFG.supabase || {};
if (sb.enabled && sb.url) {
  try {
    const u = new URL('/rest/v1/articles', sb.url);
    u.searchParams.set('select', 'slug,category,filter_tags,gradient,emoji_start,emoji_end,minutes,published_at,requested_by,image,content_es,sources,seo_title_es,seo_desc_es,seo_title_en,seo_desc_en,audio_url_es');
    u.searchParams.set('status', 'eq.published');
    u.searchParams.set('order', 'published_at.desc');
    const r = await fetch(u, { headers: { apikey: sb.publishableKey } });
    if (r.ok) {
      const rows = await r.json();
      if (rows.length) ART = rows.map(x => ({ slug: x.slug, cat: x.category, filterTags: x.filter_tags || [], grad: x.gradient || 'g-medieval', e1: x.emoji_start || '', e2: x.emoji_end || '', minutes: x.minutes || 5, date: (x.published_at || '').slice(0, 10), req: x.requested_by || '', img: x.image || '', es: x.content_es || {}, sources: x.sources || [], seo_title_es: x.seo_title_es || '', seo_desc_es: x.seo_desc_es || '', seo_title_en: x.seo_title_en || '', seo_desc_en: x.seo_desc_en || '', audio_url_es: x.audio_url_es || '' }));
    }
  } catch (e) { console.warn('Supabase no estuvo disponible durante el build; no hay respaldo local de artículos.', e.message); }
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const domain = CFG.brand.domain.replace(/\/+$/, '');
const clean = s => domain + '/escenarios/' + s;
const cover = a => a.img ? domain + '/' + String(a.img).replace(/^\/+/, '') : domain + '/articles/' + a.slug + '.png';
const card = a => '<article class="scenario-card"><a class="card-hit" href="/escenarios/' + a.slug + '" aria-label="' + esc(a.es.title) + '"></a><div class="card-media"><img src="/' + (a.img || 'articles/' + a.slug + '.png') + '" width="1600" height="1000" loading="lazy" decoding="async" alt="' + esc(a.es.title) + '"></div><div class="card-body"><p class="card-cat cat-' + a.cat + '">' + esc(a.cat) + '</p><h4 class="card-title">' + esc(a.es.title) + '</h4><p class="card-excerpt">' + esc(a.es.excerpt) + '</p></div></article>';
function sourcesHtml(a) {
  if (!a.sources || !a.sources.length) return '';
  const items = a.sources.map(s => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a>' + (s.note ? ' <span class="src-note">— ' + esc(s.note) + '</span>' : '') + '</li>').join('');
  return '<aside class="post-sources"><p class="sources-title">📚 Si quieres seguir leyendo sobre esto</p><ul>' + items + '</ul><p class="sources-note">Estas fuentes nos ayudaron a documentar el experimento. Los veredictos, como siempre, son del laboratorio.</p></aside>';
}
function articleHtml(a) {
  const v = a.es, i = ART.indexOf(a);
  const prev = ART[(i - 1 + ART.length) % ART.length], next = ART[(i + 1) % ART.length];
  const rel = ART.filter(x => x !== a).slice(0, 3);
  return '<header class="post-hero"><div class="container post-hero-inner">' +
    '<div class="post-cover-wrap"><img src="/' + (a.img || 'articles/' + a.slug + '.png') + '" width="1600" height="1000" fetchpriority="high" decoding="async" alt="' + esc(v.title) + '"></div>' +
    '<p class="post-cat cat-' + a.cat + '">' + esc(a.cat) + '</p>' +
    '<h1 class="post-title">' + esc(v.title) + '</h1>' +
    '<p class="post-dek">' + esc(v.excerpt) + '</p>' +
    '<div class="post-meta"><span>' + esc(a.date) + '</span><span>' + a.minutes + ' min</span></div>' +
    '<div class="post-actions"><button class="btn btn-primary" type="button" id="post-share">Compartir</button><button class="btn btn-ghost" type="button" id="post-random">🎲 Otro al azar</button><a class="btn btn-light" href="/articulos">Ver todos</a></div>' +
    '</div></header>' +
    '<div class="container post-layout">' +
    '<aside class="post-aside"><div><p class="toc-title">En este experimento</p><nav class="toc-list" id="toc-list" aria-label="En este experimento"></nav></div></aside>' +
    '<div class="post-body article-content" id="article-body">' +
    (v.hook ? '<aside class="tldr-box"><p class="tldr-label">Respuesta rápida</p><p>' + esc(v.hook) + '</p></aside>' : '') +
    (v.body || '') +
    (a.req ? '<aside class="post-credit">🙏 Este artículo fue solicitado por ' + esc(a.req) + '.</aside>' : '') +
sourcesHtml(a) +
'</div></div>' +
    '<nav class="container post-nav" aria-label="Anterior / Siguiente">' +
    '<a class="post-nav-link" href="/escenarios/' + prev.slug + '"><span>← Anterior</span><strong>' + esc(prev.es.title) + '</strong></a>' +
    '<a class="post-nav-link next" href="/escenarios/' + next.slug + '"><span>Siguiente →</span><strong>' + esc(next.es.title) + '</strong></a></nav>' +
    '<section class="container post-related"><h2>Sigue explorando el caos</h2><div class="scenario-grid" style="margin-top:32px">' + rel.map(card).join('') + '</div></section>';
}
function page(a) {
  const v = a.es;
  const trim = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const c = s.slice(0, n); const i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); return (i > n * 0.5 ? c.slice(0, i + 1) : c.slice(0, n - 1).trim() + '…'); };
  const ovT = a.seo_title_es || '', ovD = a.seo_desc_es || '';
  const seoTitle = ovT ? trim(ovT, 60) : (v.title.length <= 45 ? v.title + ' | ' + CFG.brand.name : trim(v.title, 60));
  const seoDesc = trim(ovD || v.excerpt, 155);
  const jsonld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: v.title, description: v.excerpt, image: cover(a), datePublished: a.date, inLanguage: 'es', author: { '@type': 'Organization', name: CFG.brand.name }, publisher: { '@type': 'Organization', name: CFG.brand.name }, mainEntityOfPage: clean(a.slug) });
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#FAFAFA">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="${CFG.brand.name}">
<link rel="icon" type="image/png" sizes="48x48" href="/img/logos/favicon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/img/logos/pwa-192.png">
<title>${esc(seoTitle)}</title>
<meta name="description" content="${esc(seoDesc)}">
<meta name="twitter:title" content="${esc(seoTitle)}">
<meta name="twitter:description" content="${esc(seoDesc)}">
<link rel="canonical" id="canonical" href="${clean(a.slug)}">
<meta property="og:type" content="article">
<meta property="og:title" id="og-title" content="${esc(seoTitle)}">
<meta property="og:description" id="og-desc" content="${esc(seoDesc)}">
<meta property="og:image" id="og-image" content="${cover(a)}">
<meta property="og:url" id="og-url" content="${clean(a.slug)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="../../styles.css">
<script id="qps-jsonld" type="application/ld+json">${jsonld}</script>
<script>window.QPS_PRERENDERED=${JSON.stringify({ slug: a.slug, article: a })};</script>
</head>
<body data-page="article" data-root="../..">
<a class="skip-link" href="#contenido">Saltar al contenido</a>
<div id="header-mount"></div>
<main id="contenido">
<div id="read-progress" class="read-progress"></div>
<div id="post-mount">${articleHtml(a)}</div>
</main>
<div id="footer-mount"></div>
<div class="toast" id="toast"><span id="toast-msg"></span><button id="toast-action" hidden></button></div>
<script src="../../config.js"></script>
<script src="../../i18n.js"></script>
<script src="../../datos.js"></script>
<script src="../../script.js"></script>
</body>
</html>`;
}
let n = 0;
for (const a of ART) {
  if (!a.slug || !a.es || !a.es.title) continue;
  const dir = path.join(root, 'escenarios', a.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(a));
  n++;
}
const statics = ['/', '/articulos', '/datos', '/agradecimientos', '/legal?page=privacidad', '/legal?page=cookies', '/legal?page=terminos', '/legal?page=contacto'];
const urls = statics.concat(ART.map(a => '/escenarios/' + a.slug));
fs.writeFileSync(path.join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(u => '  <url><loc>' + domain + u + '</loc></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(root, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /admin\n\nSitemap: ' + domain + '/sitemap.xml\n');
const adminPath = path.join(root, 'admin.html');
if (fs.existsSync(adminPath)) {
  let h = fs.readFileSync(adminPath, 'utf8');
  if (!/name="robots"/.test(h)) h = h.replace('</head>', '<meta name="robots" content="noindex,nofollow">\n</head>');
  fs.writeFileSync(adminPath, h);
}
fs.writeFileSync(path.join(root, 'articulo.html'), '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><title>Redirigiendo… — ' + CFG.brand.name + '</title><noscript><meta http-equiv="refresh" content="0;url=/articulos"></noscript><script>var m=location.search.match(/[?&]slug=([\\w-]+)/);location.replace(m?("/escenarios/"+m[1]):"/articulos");</script></head><body><p>Este artículo se mudó a <a href="/articulos">/escenarios/</a>.</p></body></html>');
console.log('✅ Pre-render: ' + n + ' artículos en /escenarios/, sitemap.xml, robots.txt, admin noindex, articulo.html→redirect.');
