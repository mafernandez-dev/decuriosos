/* =========================================================
script.js — MOTOR / CEREBRO
home · archive · article
Los artículos se abren en articulo.html?slug=... (una sola
página para todos). Las imágenes se resuelven por slug desde
config.assets y caen a su degradado si el archivo no existe.
========================================================= */
(function () {
'use strict';
var CFG = window.QPS_CONFIG;
var ART = [];
var EN = (window.QPS_I18N && window.QPS_I18N.en) || { texts: {}, content: {}, articles: {} };
var DATOS = window.QPS_DATOS || [];
var DATOS_CATS = window.QPS_DATOS_CATS || {};
if (!CFG) { console.error('Falta config.js'); return; }
var ASSETS = CFG.assets || {};
var IMG_BASE = ASSETS.imageBase || 'assets/img';
var IMG_EXT = (ASSETS.imageExt || 'png').replace(/^\./, '');
var POST_PAGE = ASSETS.articlePage || 'articulo.html';
var BODY = document.body;
var PAGE = BODY.getAttribute('data-page') || 'home';
var ROOT = BODY.getAttribute('data-root') || '.';
var isHome = PAGE === 'home', isArchive = PAGE === 'archive', isArticle = PAGE === 'article', isLegal = PAGE === 'legal', isThanks = PAGE === 'thanks', isDatos = PAGE === 'datos';
function legalPage() { var m = location.search.match(/[?&]page=([\w-]+)/); return m ? m[1] : 'privacidad'; }
var LEGAL_PAGE = isLegal ? legalPage() : '';
var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var LITE = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
var $ = function (id) { return document.getElementById(id); };
var normalize = function (v) { return (v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
var esc = function (s) {
return String(s).replace(/[&<>"']/g, function (c) {
return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
});
};
function findArticle(slug) { return ART.filter(function (a) { return a.slug === slug; })[0]; }
function querySlug() {
var m = location.search.match(/[?&]slug=([\w-]+)/);
if (m) return m[1];
var p = location.pathname.match(/\/escenarios\/([\w-]+)\/?$/);
return p ? p[1] : '';
}
var SLUG = isArticle ? querySlug() : '';
var PRERENDER = window.QPS_PRERENDERED || null;
if (isArticle && PRERENDER && PRERENDER.slug === SLUG && !findArticle(SLUG) && PRERENDER.article) ART.push(PRERENDER.article);
var CURRENT = isArticle ? findArticle(SLUG) : null;
var cloudArticlesResolved = false;
var trackedArticle = false;
function cloudPending() { return !cloudArticlesResolved && !!((CFG.supabase || {}).enabled); }
var NEW_ART = {}, NEW_DATO = {};
function refreshNewSets() {
var days = (CFG.behavior && CFG.behavior.newBadgeDays) || 7;
var max = (CFG.behavior && CFG.behavior.newBadgeMax) || 3;
var cutoff = Date.now() - days * 86400000;
NEW_ART = {};
ART.slice().sort(function (x, y) { return String(y.date || y.published_at || '').localeCompare(String(x.date || x.published_at || '')); })
.filter(function (x) { var d = new Date(x.date || x.published_at); return !isNaN(d.getTime()) && d.getTime() >= cutoff; })
.slice(0, max)
.forEach(function (x) { NEW_ART[x.slug] = true; });
NEW_DATO = {};
DATOS.slice().sort(function (x, y) { return String(y.created_at || '').localeCompare(String(x.created_at || '')); })
.filter(function (x) { var d = new Date(x.created_at); return !isNaN(d.getTime()) && d.getTime() >= cutoff; })
.slice(0, max)
.forEach(function (x) { NEW_DATO[x.id] = true; });
}
var isLocalPreview = /^(127\.|localhost|::1)/.test(location.hostname) || location.protocol === 'file:';
var postUrl = function (slug) {
if (isLocalPreview) return ROOT + '/articulo.html?slug=' + encodeURIComponent(slug);
return ROOT + '/escenarios/' + encodeURIComponent(slug);
};
var imgUrl = function (slug) { return ROOT + '/' + IMG_BASE + '/' + slug + '.' + IMG_EXT; };
var coverUrl = function (a) {
if (a && a.img) return ROOT + '/' + String(a.img).replace(/^\/+/, '');
return imgUrl(a ? a.slug : SLUG);
};
var coverAbsolute = function (a) {
if (a && a.img) return CFG.brand.domain + '/' + String(a.img).replace(/^\/+/, '');
return CFG.brand.domain + '/' + IMG_BASE.replace(/^\/+/, '') + '/' + (a ? a.slug : SLUG) + '.' + IMG_EXT;
};
var pageHref = function (file, suffix) {
if (isLocalPreview) return ROOT + '/' + file + (suffix || '');
return ROOT + '/' + file.replace(/\.html$/, '') + (suffix || '');
};
var homeUrl = function (hash) { return isLocalPreview ? ROOT + '/index.html' + (hash || '') : ROOT + '/' + (hash || ''); };
var archiveUrl = function () { return pageHref('articulos.html'); };
var thanksUrl = function () { return pageHref('agradecimientos.html'); };
var datosUrl = function () { return pageHref('datos.html'); };
var legalUrl = function (p) { return pageHref('legal.html', '?page=' + p); };
function featuredCount() { var n = parseInt(CFG.content.featuredCount, 10); return isNaN(n) ? 3 : n; }
function pageArticles() { var n = featuredCount(); return isHome ? ART.slice(0, n) : ART.slice(); }
/* ---------- IDIOMA ---------- */
var lang = 'es';
try { lang = localStorage.getItem(CFG.storage.lang) || 'es'; } catch (e) {}
if (lang !== 'en') lang = 'es';
function resolve(o, p) { return p.split('.').reduce(function (a, k) { return (a && a[k] !== undefined) ? a[k] : undefined; }, o); }
function t(path, vars) {
var val = resolve(lang === 'en' ? EN.texts : CFG.texts, path);
if (val === undefined) val = resolve(CFG.texts, path);
if (val === undefined) return path;
if (vars) val = String(val).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
return val;
}
function pick(path, es, en) { var v = t(path); return v === path ? (lang === 'en' ? en : es) : v; }
function content() {
var base = CFG.content, over = EN.content || {};
if (lang !== 'en') return base;
var out = {};
Object.keys(base).forEach(function (key) {
if (Array.isArray(base[key]) && Array.isArray(over[key])) {
out[key] = base[key].map(function (item) {
var o = over[key].filter(function (x) { return x.id === item.id; })[0];
return o ? Object.assign({}, item, o) : item;
});
} else out[key] = over[key] !== undefined ? over[key] : base[key];
});
return out;
}
function articleView(a) {
var loc = (lang === 'en' && EN.articles[a.slug]) ? EN.articles[a.slug] : a.es;
return { slug: a.slug, cat: a.cat, filterTags: a.filterTags, minutes: a.minutes, date: a.date,
title: loc.title, excerpt: loc.excerpt, hook: loc.hook, tags: loc.tags, body: loc.body };
}
async function loadPublishedArticles() {
var sb = CFG.supabase || {};
if (!sb.enabled || !sb.url || !sb.publishableKey || !window.fetch) return;
try {
var baseSelect = 'slug,category,filter_tags,gradient,emoji_start,emoji_end,minutes,published_at,requested_by,image,sources,content_es,content_en';
var selects = [
baseSelect + ',seo_title_es,seo_desc_es,seo_title_en,seo_desc_en,audio_url_es',
baseSelect + ',audio_url_es',
baseSelect
];
var response = null;
for (var si = 0; si < selects.length; si++) {
var endpoint = new URL('/rest/v1/articles', sb.url);
endpoint.searchParams.set('select', selects[si]);
endpoint.searchParams.set('status', 'eq.published');
endpoint.searchParams.set('published_at', 'lte.' + new Date().toISOString());
endpoint.searchParams.set('order', 'published_at.desc');
response = await fetch(endpoint.toString(), { headers: { apikey: sb.publishableKey } });
if (response.ok || response.status !== 400) break;
}
if (!response.ok) throw new Error('HTTP ' + response.status);
var rows = await response.json();
if (!Array.isArray(rows) || !rows.length) { cloudArticlesResolved = true; renderAll(); return; }
var fromCloud = rows.map(function (row) {
if (row.content_en && row.content_en.title) EN.articles[row.slug] = row.content_en;
else delete EN.articles[row.slug];
return {
slug: row.slug,
cat: row.category,
filterTags: row.filter_tags || [],
grad: row.gradient || 'g-medieval',
e1: row.emoji_start || '',
e2: row.emoji_end || '',
minutes: row.minutes || 5,
date: row.published_at.slice(0, 10),
req: row.requested_by || '',
img: row.image || '',
sources: row.sources || [],
es: row.content_es || {}, en: row.content_en || {},
seo_title_es: row.seo_title_es || '', seo_desc_es: row.seo_desc_es || '',
seo_title_en: row.seo_title_en || '', seo_desc_en: row.seo_desc_en || '',
audio_url_es: row.audio_url_es || ''
};
});
ART.splice.apply(ART, [0, ART.length].concat(fromCloud));
CURRENT = isArticle ? findArticle(SLUG) : null;
cloudArticlesResolved = true;
refreshNewSets();
renderAll();
} catch (error) {
console.warn('No se pudieron cargar los artículos de Supabase; se conserva el contenido local.', error);
cloudArticlesResolved = true;
refreshNewSets();
renderAll();
}
}
async function loadDatos() {
var sb = CFG.supabase || {};
if (!sb.enabled || !sb.url || !sb.publishableKey || !window.fetch) return;
try {
var response = null;
for (var withStatus = 1; withStatus >= 0; withStatus--) {
var endpoint = new URL('/rest/v1/datos', sb.url);
endpoint.searchParams.set('select', '*');
if (withStatus) endpoint.searchParams.set('status', 'eq.published');
endpoint.searchParams.set('order', 'sort_order.asc,created_at.asc');
response = await fetch(endpoint.toString(), { headers: { apikey: sb.publishableKey } });
if (response.ok || response.status !== 400) break;
}
if (!response.ok) throw new Error('HTTP ' + response.status);
var rows = await response.json();
if (!Array.isArray(rows) || !rows.length) return;
DATOS.splice.apply(DATOS, [0, DATOS.length].concat(rows.map(function (row) {
return {
id: row.id, cat: row.cat, img: row.img,
titulo: row.titulo, texto: row.texto, veredicto: row.veredicto,
created_at: row.created_at || '',
tags: row.tags || [], tags_en: row.tags_en || [],
sources: row.sources || [],
titulo_en: row.titulo_en || '', texto_en: row.texto_en || '', veredicto_en: row.veredicto_en || ''
};
})));
syncDatosCats();
refreshNewSets();
renderAll();
} catch (error) {
console.warn('No se pudieron cargar los datos de Supabase; se conservan los locales.', error);
}
}
var CLOUD_CATS = {};
function applyCategoryColors() {
var css = Object.keys(CLOUD_CATS).map(function (k) {
return '.cat-' + k + '{color:' + CLOUD_CATS[k].color + '}';
}).join('\n');
var el = document.getElementById('qps-cat-colors');
if (!el) { el = document.createElement('style'); el.id = 'qps-cat-colors'; document.head.appendChild(el); }
el.textContent = css;
}
async function loadSiteCategories() {
var sb = CFG.supabase || {};
if (!sb.enabled || !sb.url || !sb.publishableKey || !window.fetch) return;
try {
var endpoint = new URL('/rest/v1/categories', sb.url);
endpoint.searchParams.set('select', 'slug,label_es,label_en,color');
endpoint.searchParams.set('order', 'created_at.asc');
var response = await fetch(endpoint.toString(), { headers: { apikey: sb.publishableKey } });
if (!response.ok) throw new Error('HTTP ' + response.status);
var rows = await response.json();
if (!Array.isArray(rows)) return;
CLOUD_CATS = {};
rows.forEach(function (r) { CLOUD_CATS[r.slug] = r; });
applyCategoryColors();
syncDatosCats();
renderAll();
} catch (error) {
console.warn('No se pudieron cargar las categorías de Supabase; se usan las locales.', error);
}
}
function tldrHtml(v) {
return v.hook ? '<aside class="tldr-box"><p class="tldr-label">' + esc(pick('reader.tldr', 'Respuesta rápida', 'Quick answer')) + '</p><p>' + esc(v.hook) + '</p></aside>' : '';
}
function catLabel(k) {
var c = CLOUD_CATS[k];
if (c) return lang === 'en' ? (c.label_en || c.label_es) : c.label_es;
var v = t('categories.' + k);
if (v !== 'categories.' + k) return v;
return String(k || '').replace(/[-_]/g, ' ').replace(/\b\w/g, function (ch) { return ch.toUpperCase(); });
}
function syncDatosCats() {
var emoji = { criaturas:'🦕', cuerpo:'🧠', planeta:'🌊', historia:'🏛️', animales:'🐾', espacio:'🚀', musica:'🎵', internet:'🌐' };
var next = {};
Object.keys(CLOUD_CATS).forEach(function (k) { var c = CLOUD_CATS[k]; next[k] = { emoji: emoji[k] || '🧪', es: c.label_es, en: c.label_en }; });
DATOS.forEach(function (d) { if (!next[d.cat]) next[d.cat] = (window.QPS_DATOS_CATS && window.QPS_DATOS_CATS[d.cat]) || { emoji: '🧪', es: d.cat, en: d.cat }; });
DATOS_CATS = next;
}
/* ---------- TEMA ---------- */
function hexToRgba(hex, a) {
var h = hex.replace('#', '');
if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
var n = parseInt(h, 16);
return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + ((n & 255) & 255) + ',' + a + ')';
}
function applyTheme() {
var dark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
var c = (dark && CFG.theme.colorsDark) ? CFG.theme.colorsDark : CFG.theme.colors;
var r = document.documentElement.style;
var map = { bg:'--bg', surface:'--surface', surface2:'--surface-2', ink:'--ink', ink2:'--ink-2', muted:'--muted', faint:'--faint',
line:'--line', lineSoft:'--line-soft', violet:'--violet', violetDeep:'--violet-deep', violetSoft:'--violet-soft',
violetFaint:'--violet-faint', violetMid:'--violet-mid', violetPale:'--violet-pale', cyan:'--cyan', cyanBright:'--cyan-bright',
cyanPale:'--cyan-pale', magenta:'--magenta', magentaBright:'--magenta-bright', magentaPale:'--magenta-pale',
amber:'--amber', amberBright:'--amber-bright', amberPale:'--amber-pale', green:'--green', greenBright:'--green-bright',
greenPale:'--green-pale', blue:'--blue', red:'--red', footer:'--footer', footerLine:'--footer-line',
darkSurface:'--dark-surface', darkLine:'--dark-line', darkText:'--dark-text', darkMuted:'--dark-muted' };
Object.keys(map).forEach(function (k) { if (c[k]) r.setProperty(map[k], c[k]); });
r.setProperty('--radius', (CFG.theme.radius || 16) + 'px');
r.setProperty('--font-body', CFG.theme.fontBody);
r.setProperty('--font-display', CFG.theme.fontDisplay);
r.setProperty('--shadow-sm', '0 8px 24px ' + hexToRgba(c.violet, .10));
r.setProperty('--shadow-md', '0 16px 48px ' + hexToRgba(c.violet, .14));
r.setProperty('--shadow-lg', '0 24px 80px ' + hexToRgba(c.violet, .18));
r.setProperty('--overlay', hexToRgba(c.ink, .62));
BODY.classList.toggle('no-grain', !CFG.features.grain);
if (CFG.theme.fontImportUrl && !$('qps-fonts')) {
var l = document.createElement('link');
l.id = 'qps-fonts'; l.rel = 'stylesheet'; l.href = CFG.theme.fontImportUrl;
document.head.appendChild(l);
}
syncStatusBar();
}
function syncStatusBar() {
var meta = document.querySelector('meta[name="theme-color"]');
if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'theme-color'); document.head.appendChild(meta); }
var c = CFG.theme.colors || {};
var dark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
meta.setAttribute('content', dark ? (c.footer || '#0B0B0D') : (c.bg || '#FAFAFA'));
}
function haptic(ms) {
if (reduced) return;
if (CFG.features && CFG.features.haptics === false) return;
if (navigator.vibrate) { try { navigator.vibrate(ms || 12); } catch (e) {} }
}
/* ---------- IMÁGENES CON RESPALDO ---------- */
function fallbackMarkup(a) {
return '<div class="grad ' + a.grad + '" style="position:absolute;inset:0"></div>' +
'<span class="card-emoji e1" style="position:absolute;left:24px;top:24px;font-size:40px;line-height:1" aria-hidden="true">' + a.e1 + '</span>' +
'<span class="card-emoji e2" style="position:absolute;right:24px;bottom:24px;font-size:40px;line-height:1" aria-hidden="true">' + a.e2 + '</span>';
}
document.addEventListener('error', function (e) {
var el = e.target;
if (!el || el.tagName !== 'IMG') return;
if (el.hasAttribute('data-fallback')) {
var a = findArticle(el.getAttribute('data-fallback'));
var box = el.parentNode;
if (!a || !box) return;
box.innerHTML = fallbackMarkup(a);
box.classList.add('media-fallback');
box.style.position = 'relative';
box.style.aspectRatio = '16 / 10';
box.style.overflow = 'hidden';
return;
}
if (el.hasAttribute('data-datofb')) {
var d = findDato(el.getAttribute('data-datofb'));
var box2 = el.parentNode;
if (!d || !box2) return;
var c = DATOS_CATS[d.cat] || { emoji: '🧪' };
box2.innerHTML = '<div class="dato-grad grad-' + d.cat + '" aria-hidden="true"><span class="dato-emoji">' + c.emoji + '</span></div>';
}
}, true);
/* ---------- CHROME COMPARTIDO ---------- */
function renderHeader() {
var m = $('header-mount'); if (!m) return;
var logoSrc = CFG.brand.logo;
if (logoSrc && logoSrc.charAt(0) !== '/' && !logoSrc.startsWith('http') && !logoSrc.startsWith('data:')) {
logoSrc = ROOT + '/' + logoSrc;
}
m.innerHTML =
'<header class="site-header" id="site-header"><div class="header-inner">' +
'<a class="logo" href="' + homeUrl('#inicio') + '">' + (logoSrc ? '<img class="logo-img" src="' + logoSrc + '" alt="' + esc(CFG.brand.name) + '">' : '<span class="logo-mark" aria-hidden="true">✳</span><span class="logo-text" data-brand-name></span>') + '</a>' +
'<nav class="main-nav" aria-label="Principal">' +
'<a class="nav-link" href="' + homeUrl('#escenarios') + '" data-spy="escenarios" data-i18n="nav.scenarios"></a>' +
'<a class="nav-link" href="' + homeUrl('#como-funciona') + '" data-spy="como-funciona" data-i18n="nav.how"></a>' +
'<a class="nav-link" href="' + homeUrl('#comunidad') + '" data-spy="comunidad" data-i18n="nav.community"></a>' +
'<a class="nav-link" href="' + homeUrl('#faq') + '" data-spy="faq" data-i18n="nav.faq"></a>' +
'<a class="nav-link' + (isArchive ? ' active' : '') + '" href="' + archiveUrl() + '" data-i18n="archive.navArchive"></a>' +
'</nav><div class="header-actions">' +
'<button class="btn btn-light install-btn" id="install-btn" type="button" hidden><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span data-i18n="pwa.install"></span></button>' +
'<button class="lang-btn" id="lang-btn" type="button" data-i18n-aria="a11y.lang">EN</button>' +
'<a class="btn btn-primary header-cta" href="' + homeUrl('#suscripcion') + '" data-i18n="nav.subscribe"></a>' +
'<button class="icon-btn menu-btn" id="menu-button" type="button" aria-expanded="false" aria-controls="mobile-menu">' +
'<svg id="menu-icon-open" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
'<svg id="menu-icon-close" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" style="display:none"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
'</button></div></div>' +
'<div class="mobile-menu" id="mobile-menu"><nav aria-label="Menú móvil">' +
'<a class="mobile-link" href="' + homeUrl('#escenarios') + '" data-close-menu data-i18n="nav.scenarios"></a>' +
'<a class="mobile-link" href="' + homeUrl('#como-funciona') + '" data-close-menu data-i18n="nav.how"></a>' +
'<a class="mobile-link" href="' + homeUrl('#comunidad') + '" data-close-menu data-i18n="nav.community"></a>' +
'<a class="mobile-link" href="' + homeUrl('#faq') + '" data-close-menu data-i18n="nav.faq"></a>' +
'<a class="mobile-link" href="' + archiveUrl() + '" data-close-menu data-i18n="archive.navArchive"></a>' +
'<a class="mobile-link cta" href="' + homeUrl('#suscripcion') + '" data-close-menu data-i18n="nav.subscribe"></a>' +
'</nav></div></header>';
}
function renderFooter() {
document.querySelectorAll('.site-footer').forEach(function (f) { f.remove(); });
var m = $('footer-mount');
if (!m) { m = document.createElement('div'); m.id = 'footer-mount'; document.body.appendChild(m); }
var logoSrcFooter = CFG.brand.logo;
if (logoSrcFooter && logoSrcFooter.charAt(0) !== '/' && !logoSrcFooter.startsWith('http') && !logoSrcFooter.startsWith('data:')) {
logoSrcFooter = ROOT + '/' + logoSrcFooter;
}
m.innerHTML =
'<footer class="site-footer"><div class="container footer-inner">' +
'<div class="footer-top">' +
'<div class="footer-brand"><a class="logo logo-light footer-brand-name" href="' + homeUrl('#inicio') + '">' + (logoSrcFooter ? '<img class="logo-img" src="' + logoSrcFooter + '" alt="' + esc(CFG.brand.name) + '">' : '<span class="logo-text" data-brand-name></span>') + '</a><p data-i18n="footer.tagline"></p></div>' +
'<nav class="footer-nav" aria-label="Explorar">' +
'<a class="footer-link" href="' + homeUrl('#escenarios') + '" data-i18n="nav.scenarios"></a>' +
'<a class="footer-link" href="' + archiveUrl() + '" data-i18n="archive.navArchive"></a>' +
'<a class="footer-link" href="' + thanksUrl() + '" data-i18n="footer.thanks"></a>' +
'<a class="footer-link" href="' + datosUrl() + '" data-i18n="footer.datos"></a>' +
'<a class="footer-link" href="' + homeUrl('#faq') + '" data-i18n="nav.faq"></a>' +
'</nav>' +
'<div class="footer-social">' +
'<a class="social-btn" data-social="instagram" href="#" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37a4 4 0 1 1-7.914 1.174 4 4 0 0 1 7.914-1.174z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg></a>' +
'<a class="social-btn" data-social="tiktok" href="#" target="_blank" rel="noopener noreferrer" aria-label="TikTok"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg></a>' +
'<a class="social-btn" data-social="x" href="#" target="_blank" rel="noopener noreferrer" aria-label="X"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93z"/></svg></a>' +
'</div></div>' +
'<div class="footer-bottom">' +
'<p id="footer-rights"></p>' +
'<nav class="footer-legal" aria-label="Legal">' +
'<a class="legal-link" href="' + homeUrl('#privacidad') + '" data-i18n="footer.privacy"></a>' +
'<a class="legal-link" href="' + homeUrl('#cookies') + '" data-i18n="footer.cookies"></a>' +
'<a class="legal-link" href="' + homeUrl('#terminos') + '" data-i18n="footer.terms"></a>' +
'<a class="legal-link" href="' + homeUrl('#contacto') + '" data-i18n="footer.contact"></a>' +
'</nav>' +
'<p class="footer-made" data-i18n="footer.made"></p>' +
'</div></div></footer>';
}
/* ---------- SEO / TEXTOS ---------- */
function applyStatic() {
document.documentElement.lang = lang;
var v = CURRENT ? articleView(CURRENT) : null;
var title = v ? v.title + ' — ' + CFG.brand.name : t(isArchive ? 'archive.metaTitle' : (isThanks ? 'thanks.metaTitle' : (isDatos ? 'datos.metaTitle' : 'meta.title')));
var desc = v ? v.excerpt : t(isArchive ? 'archive.metaDesc' : (isThanks ? 'thanks.metaDesc' : (isDatos ? 'datos.metaDesc' : 'meta.description')));
var url = CFG.brand.domain + (isArticle
? '/escenarios/' + SLUG
: (isArchive ? '/articulos' : (isThanks ? '/agradecimientos' : (isDatos ? '/datos' : '/'))));
if (isLegal) {
var L0 = content().legal || {};
var pg0 = (L0.pages || {})[LEGAL_PAGE];
if (pg0) { title = pg0.title + ' — ' + CFG.brand.name; desc = pg0.desc || desc; }
url = CFG.brand.domain + '/legal?page=' + LEGAL_PAGE;
}
document.title = title;
var md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', desc);
var set = function (id, val) { var el = $(id); if (el) el.setAttribute('content', val); };
set('og-title', title); set('og-desc', desc); set('og-url', url);
if (CURRENT) set('og-image', coverAbsolute(CURRENT));
var can = $('canonical'); if (can) can.setAttribute('href', url);
document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
document.querySelectorAll('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder'))); });
document.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
document.querySelectorAll('[data-brand-name]').forEach(function (el) { el.textContent = CFG.brand.name; });
document.querySelectorAll('a[href*="#privacidad"], a[href*="#cookies"], a[href*="#terminos"], a[href*="#contacto"]').forEach(function (a) {
var m = (a.getAttribute('href') || '').match(/#(privacidad|cookies|terminos|contacto)$/);
if (m) a.setAttribute('href', legalUrl(m[1]));
});
document.querySelectorAll('[data-social]').forEach(function (el) {
var u = CFG.brand.social[el.getAttribute('data-social')]; if (u) el.setAttribute('href', u);
});
var fr = $('footer-rights'); if (fr) fr.textContent = t('footer.rights', { y: new Date().getFullYear() });
var lb = $('lang-btn'); if (lb) { lb.textContent = lang === 'es' ? 'EN' : 'ES'; lb.hidden = !CFG.features.languageToggle; }
var alc = $('app-lang-current'); if (alc) alc.textContent = lang === 'es' ? 'ES' : 'EN';
var bz = $('buzon'); if (bz) bz.hidden = !CFG.features.questionBox;
var nf = $('newsletter-form'); if (nf) nf.hidden = !CFG.features.newsletter;
var dbi = document.querySelector('.datos-banner img');
if (dbi) {
var want = (lang === 'en' && dbi.getAttribute('data-en')) ? dbi.getAttribute('data-en') : (dbi.getAttribute('data-es') || dbi.getAttribute('src'));
if (want && dbi.getAttribute('src') !== want) dbi.setAttribute('src', want);
}
injectJsonLd();
}
function injectJsonLd() {
var old = $('qps-jsonld'); if (old) old.remove();
var s = document.createElement('script');
s.id = 'qps-jsonld'; s.type = 'application/ld+json';
var graph;
if (CURRENT) {
var v = articleView(CURRENT);
graph = [{
'@type': 'BlogPosting',
headline: v.title,
description: v.excerpt,
image: coverAbsolute(CURRENT),
datePublished: CURRENT.date,
inLanguage: lang,
articleSection: catLabel(CURRENT.cat),
keywords: (v.tags || []).join(', '),
author: { '@type': 'Organization', name: CFG.brand.name },
publisher: { '@type': 'Organization', name: CFG.brand.name },
mainEntityOfPage: CFG.brand.domain + '/escenarios/' + SLUG
}];
} else {
graph = [
{ '@type': 'WebSite', name: CFG.brand.name, url: CFG.brand.domain + '/', description: t('meta.description') },
{ '@type': 'ItemList', name: t(isArchive ? 'archive.title' : 'scenarios.title'),
itemListElement: pageArticles().map(function (a, i) {
return { '@type': 'ListItem', position: i + 1, item: { '@type': 'BlogPosting', headline: articleView(a).title, url: CFG.brand.domain + '/escenarios/' + a.slug } };
}) }
];
}
s.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
document.head.appendChild(s);
}
/* ---------- TOAST ---------- */
var toastEl = $('toast'), toastMsg = $('toast-msg'), toastAction = $('toast-action'), toastTimer = null;
function toast(msg, label, fn) {
if (!toastEl) return;
toastMsg.textContent = msg;
if (label && fn) { toastAction.hidden = false; toastAction.textContent = label; toastAction.onclick = function () { fn(); hideToast(); }; }
else { toastAction.hidden = true; toastAction.onclick = null; }
toastEl.classList.add('show');
clearTimeout(toastTimer);
toastTimer = setTimeout(hideToast, CFG.behavior.toastMs);
}
function hideToast() { if (toastEl) toastEl.classList.remove('show'); }
/* ---------- BURBUJA "PRÓXIMAMENTE" EN REDES ---------- */
var soonEl = null, soonTimer = null;
function showSocialSoon(btn) {
if (!soonEl) {
soonEl = document.createElement('div');
soonEl.className = 'social-soon';
soonEl.setAttribute('role', 'status');
document.body.appendChild(soonEl);
window.addEventListener('scroll', hideSocialSoon, { passive: true });
}
soonEl.textContent = pick('footer.soon', '✨ Próximamente', '✨ Coming soon');
var r = btn.getBoundingClientRect();
soonEl.style.left = (r.left + r.width / 2) + 'px';
soonEl.style.top = r.top + 'px';
soonEl.classList.add('show');
clearTimeout(soonTimer);
soonTimer = setTimeout(hideSocialSoon, 1800);
}
function hideSocialSoon() { if (soonEl) soonEl.classList.remove('show'); }
/* ---------- REVEAL ---------- */
var revealObserver = null;
function initReveals(instant) {
var els = document.querySelectorAll('.reveal:not(.in)');
if (instant || reduced || !('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in'); }); return; }
if (!revealObserver) {
revealObserver = new IntersectionObserver(function (en) {
en.forEach(function (x) {
if (x.isIntersecting) {
x.target.style.transitionDelay = (x.target.getAttribute('data-reveal-delay') || 0) + 'ms';
x.target.classList.add('in');
revealObserver.unobserve(x.target);
}
});
}, { threshold: CFG.behavior.revealThreshold });
}
els.forEach(function (el, i) { el.setAttribute('data-reveal-delay', String((i % 6) * 60)); revealObserver.observe(el); });
}
function cardTitle(t) {
return String(t || '').replace(/^¿?(Y si|Qué pasaría si|Que pasaría si|What if)\s+/i, '');
}
/* ---------- TARJETAS ---------- */
function cardHtml(a) {
var v = articleView(a);
var enArt = EN.articles[a.slug] || {};
var isNew = !!NEW_ART[a.slug];
var search = normalize([a.es.title, a.es.excerpt, enArt.title || '', enArt.excerpt || '', a.filterTags.join(' '), catLabel(a.cat)].join(' '));
return '<article class="scenario-card reveal" data-slug="' + a.slug + '" data-tags="' + a.filterTags.join(' ') + '" data-search="' + esc(search) + '">' +
'<a class="card-hit" href="' + postUrl(a.slug) + '" aria-label="' + esc(v.title) + '"></a>' +
'<div class="card-media"><img src="' + coverUrl(a) + '" data-fallback="' + a.slug + '" width="1600" height="1000" loading="lazy" decoding="async" alt="' + esc(v.title) + '" /></div>' +
'<div class="card-body"><p class="card-cat cat-' + a.cat + '">' + esc(catLabel(a.cat)) + (isNew ? '<span class="card-new-badge">Nuevo</span>' : '') + '</p>' +
'<h4 class="card-title">' + esc(cardTitle(v.title)) + '</h4><p class="card-excerpt">' + esc(v.excerpt) + '</p>' +
'<div class="card-meta"><span>' + esc(t('scenarios.minutes', { n: a.minutes })) + '</span><span class="read" aria-hidden="true">' + esc(t('scenarios.read')) + '</span></div></div>' +
'<img class="card-brand" src="' + ROOT + '/img/logos/sello-que-pasaria-si.png" alt="" aria-hidden="true">' +
'</article>';
}
/* ---------- SECCIONES DE PORTADA ---------- */
function weekNumber(d) {
var date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
var dayNum = date.getUTCDay() || 7;
date.setUTCDate(date.getUTCDate() + 4 - dayNum);
var yearStart = new Date(Date.UTC(date.getFullYear(), 0, 1));
return Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
}
function seeded01(seed) { var x = Math.sin(seed) * 10000; return x - Math.floor(x); }
function statValue(s) {
if (s.mode === 'real') return (s.prefix || '') + ART.length + (s.suffix || '');
if (s.mode === 'weekly') {
var salt = 0;
for (var i = 0; i < s.id.length; i++) salt += s.id.charCodeAt(i);
var r = seeded01(weekNumber(new Date()) * 7919 + salt * 131);
return (s.prefix || '') + Math.round(s.min + r * (s.max - s.min)) + (s.suffix || '');
}
return s.value || '';
}
function renderStats() { var m = $('stats-mount'); if (!m) return;
m.innerHTML = content().stats.map(function (s) { return '<div class="stat reveal"><p class="stat-num">' + esc(statValue(s)) + '</p><p class="stat-label">' + esc(s.label) + '</p></div>'; }).join(''); }
function renderTrust() { var box = $('trust-logos'); if (!box) return;
box.querySelectorAll('.brand').forEach(function (b) { b.remove(); });
content().trustBrands.forEach(function (b) { var s = document.createElement('span'); s.className = 'brand reveal'; s.textContent = b; box.appendChild(s); }); }
function renderPain() { var m = $('pain-mount'); if (!m) return;
m.innerHTML = content().painPoints.map(function (p) { return '<li class="pain-item reveal"><span class="pain-ico" aria-hidden="true">' + p.icon + '</span><div><h3>' + esc(p.title) + '</h3><p>' + esc(p.text) + '</p></div></li>'; }).join('');
var n = $('night-mount'); if (n) n.innerHTML = content().nightItems.map(function (x) { return '<div class="night-item"><time>' + esc(x.time) + '</time><span>' + esc(x.text) + '</span></div>'; }).join(''); }
function renderBento() { var m = $('bento-mount'); if (!m) return;
m.innerHTML = content().benefits.map(function (b) { return '<article class="bento-card reveal ' + b.span + '"><span class="bento-ico ' + b.iconClass + '" aria-hidden="true">' + b.icon + '</span><h3>' + esc(b.title) + '</h3><p>' + esc(b.text) + '</p></article>'; }).join(''); }
function renderSteps() { var m = $('steps-mount'); if (!m) return;
m.innerHTML = content().steps.map(function (s, i) { return '<li class="step reveal"><span class="step-num">' + (i + 1) + '</span><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p></li>'; }).join(''); }
function findDato(id) { return DATOS.filter(function (d) { return d.id === id; })[0]; }
function pickDato(d) {
if (lang === 'en') return { titulo: d.titulo_en || d.titulo, texto: d.texto_en || d.texto, veredicto: d.veredicto_en || d.veredicto };
return { titulo: d.titulo, texto: d.texto, veredicto: d.veredicto };
}
function syncDatoBackdrop(root){
if (!root) return;
root.querySelectorAll('.dato-media').forEach(function (m) {
var im = m.querySelector('img');
if (im && im.getAttribute('src')) m.style.setProperty('--dato-img', 'url("' + im.getAttribute('src') + '")');
});
}
function datoCard(d) {
var c = DATOS_CATS[d.cat] || { emoji: '🧪', es: d.cat, en: d.cat };
var v = pickDato(d);
var catLabel = lang === 'en' ? (c.en || c.es) : c.es;
var isNew = !!NEW_DATO[d.id];
var tgs = (lang === 'en' && d.tags_en && d.tags_en.length) ? d.tags_en : (d.tags || []);
return '<article class="dato-card reveal" tabindex="0" role="button" aria-expanded="false" data-dato="' + d.id + '">' +
'<div class="dato-flip">' +
'<div class="dato-face dato-front">' +
'<div class="dato-media"><img src="' + ROOT + '/' + d.img + '" data-datofb="' + d.id + '" width="800" height="500" loading="lazy" decoding="async" alt="' + esc(v.titulo) + '"></div>' +
'<div class="dato-front-overlay">' +
(isNew ? '<span class="dato-new-badge">' + esc(pick('datos.new', 'Nuevo', 'New')) + '</span>' : '') +
'<h4 class="dato-title">' + esc(v.titulo) + '</h4>' +
'<p class="dato-hint"><span class="dato-hint-icon" aria-hidden="true">↻</span>' + esc(t('datos.hintFront')) + '</p>' +
'</div>' +
'</div>' +
'<div class="dato-face dato-back">' +
'<div class="dato-back-body">' +
'<p class="dato-cat">' + c.emoji + ' ' + esc(catLabel) + '</p>' +
'<h4 class="dato-title">' + esc(v.titulo) + '</h4>' +
'<p class="dato-text">' + esc(v.texto) + '</p>' +
'<p class="dato-verdict"><strong>' + esc(t('datos.veredicto')) + ':</strong> ' + esc(v.veredicto) + '</p>' +
(tgs.length ? '<p class="dato-tags">' + tgs.map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</p>' : '') +
(d.sources && d.sources.length ? '<div class="dato-sources"><span class="dato-sources-label">📚 ' + esc(pick('datos.sources', 'Fuentes', 'Sources')) + '</span>' + d.sources.slice(0, 3).map(function (s) { return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a>'; }).join('') + (d.sources.length > 3 ? '<span class="dato-sources-more">+' + (d.sources.length - 3) + '</span>' : '') + '</div>' : '') +
'<p class="dato-hint-back">' + esc(t('datos.hintBack')) + '</p>' +
'</div>' +
'</div>' +
'</div>' +
'</article>';
}
var datosMQ = window.matchMedia ? window.matchMedia('(max-width:767px)') : null;
var APP_HASH_VIEW = {
'#inicio': 'inicio', '#escenarios': 'inicio', '#solucion': 'inicio',
'#comunidad': 'datos', '#datos': 'datos',
'#como-funciona': 'buzon', '#buzon': 'buzon',
'#apoya': 'unete', '#suscripcion': 'unete',
'#faq': 'inicio'
};
var HOME_VIEW_HASH = { inicio: '#escenarios', datos: '#comunidad', buzon: '#buzon', unete: '#suscripcion' };
function initialAppView() {
if (isHome) return 'inicio'; /* el hash persistido no decide la vista al recargar */
if (isDatos) return 'datos';
return 'inicio';
}
function isMobileApp() { return !!(datosMQ && datosMQ.matches); }
function setAppView(view, hash) {
haptic(10);
BODY.setAttribute('data-appview', view);
document.querySelectorAll('.app-tab[data-appview]').forEach(function (b) {
b.classList.toggle('active', b.getAttribute('data-appview') === view);
});
var bar = $('app-tabbar'); if (bar) bar.classList.remove('is-hidden');
window.scrollTo(0, 0);
if (hash) {
requestAnimationFrame(function () {
var el = document.getElementById(hash.slice(1));
if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
});
}
}
function renderDatos() {
var m = $('datos-mount'); if (!m) return;
var picks = DATOS.slice()
.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); })
.slice(0, 4);
if (!picks.length) { m.innerHTML = ''; return; }
var cta = '<div class="datos-cta"><a class="btn btn-ghost" href="' + datosUrl() + '">' + esc(t('datos.seeAll')) + '</a></div>';
if (datosMQ && datosMQ.matches) {
m.className = 'datos-wrap datos-wrap--deck';
m.innerHTML =
'<div class="dato-deck dato-deck--home">' +
'<div class="dato-deck-track">' + picks.map(datoCard).join('') + '</div>' +
'<div class="dato-deck-nav"><div class="dato-deck-dots">' +
picks.map(function (x, i) { return '<button type="button" class="dato-dot" data-i="' + i + '" aria-label="' + (i + 1) + '"></button>'; }).join('') +
'</div></div>' +
'</div>' + cta;
var deck = m.querySelector('.dato-deck');
if (deck) initDeck(deck);
} else {
m.className = 'datos-wrap';
m.innerHTML = '<div class="datos-grid">' + picks.map(datoCard).join('') + '</div>' + cta;
}
syncDatoBackdrop(m);
}
if (datosMQ) {
var onDatosMQ = function () {
if (datosMQ.matches && !BODY.getAttribute('data-appview')) BODY.setAttribute('data-appview', initialAppView());
renderDatos();
renderCards();
['datos-mount', 'scenario-grid'].forEach(function (id) {
var box = $(id);
if (box) box.querySelectorAll('.reveal:not(.in)').forEach(function (el) { el.classList.add('in'); });
});
};
if (datosMQ.addEventListener) datosMQ.addEventListener('change', onDatosMQ);
else if (datosMQ.addListener) datosMQ.addListener(onDatosMQ);
}

/* ---------- Carrusel cover-flow de datos ---------- */
var flowCat = 'all', flowActive = 0;
var flowDrag = 0, flowLastActive = -1;
var lastCarouselDragEnd = 0;
var pillsResizeBound = false;
function updatePillsScroll() {
var row = $('datos-pills'); if (!row) return;
row.classList.toggle('is-scrollable', row.scrollWidth > row.clientWidth + 4);
}
function flowList() {
return DATOS.filter(function (d) { return flowCat === 'all' || d.cat === flowCat; })
.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
}
function renderDatosPills() {
var box = $('datos-pills'); if (!box) return;
var cats = Object.keys(DATOS_CATS).filter(function (k) { return DATOS.some(function (x) { return x.cat === k; }); });
var html = '<button type="button" class="chip' + (flowCat === 'all' ? ' active' : '') + '" data-dcat="all">' + esc(pick('datos.pillAll', 'Todas', 'All')) + '</button>';
cats.forEach(function (k) {
var c = DATOS_CATS[k];
html += '<button type="button" class="chip' + (flowCat === k ? ' active' : '') + '" data-dcat="' + k + '">' + c.emoji + ' ' + esc(lang === 'en' ? (c.en || c.es) : c.es) + '</button>';
});
box.innerHTML = html;
box.querySelectorAll('[data-dcat]').forEach(function (b) {
b.addEventListener('click', function () {
flowCat = b.getAttribute('data-dcat'); flowActive = 0;
renderDatosPills(); renderFlowCards();
});
});
if (!box.getAttribute('data-wheel')) {
box.setAttribute('data-wheel', '1');
box.addEventListener('wheel', function (e) {
if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { box.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });
}
if (!pillsResizeBound) { pillsResizeBound = true; window.addEventListener('resize', updatePillsScroll); }
updatePillsScroll();
}
function renderFlowCards() {
var stage = $('datos-flow-stage'); if (!stage) return;
var list = flowList();
if (flowActive >= list.length) flowActive = 0;
stage.innerHTML = list.map(datoCard).join('');
syncDatoBackdrop(stage);
flowLastActive = -1; /* fuerza sincronizar dots/contador tras reconstruir */
paintFlow();
}
function paintFlow() {
var stage = $('datos-flow-stage'); if (!stage) return;
var cards = Array.prototype.slice.call(stage.children);
var n = cards.length;
if (!n) return;
if (flowActive >= n) flowActive = 0;
var circular = n >= 3;
for (var i = 0; i < n; i++) {
var card = cards[i];
var off = i - flowActive - flowDrag;
if (circular) {
if (off > n / 2) off -= n;
else if (off < -n / 2) off += n;
}
var abs = Math.abs(off);
var gone = abs >= 1.5;
if (gone) {
if (card._qpsGone) continue;
card._qpsGone = true;
card.style.display = 'none';
card.style.willChange = 'auto';
card.style.pointerEvents = 'none';
card.style.filter = 'none';
if (card.classList.contains('flipped')) { card.classList.remove('flipped'); card.setAttribute('aria-expanded', 'false'); }
continue;
}
if (card._qpsGone) { card._qpsGone = false; card.style.display = ''; }
var center = abs < 0.02;
var slot = Math.round(off);
card.style.willChange = 'transform,opacity';
card.style.zIndex = String(30 - Math.abs(slot));
card.style.pointerEvents = 'auto';
card.classList.toggle('is-center', center);
card.setAttribute('aria-hidden', center ? 'false' : 'true');
if (!center && card.classList.contains('flipped')) { card.classList.remove('flipped'); card.setAttribute('aria-expanded', 'false'); }
/* Opacas en reposo; solo la franja de entrada/salida (1.15→1.5) se funde */
card.style.opacity = abs <= 1.15 ? '1' : String(Math.max(0, (1.5 - abs) / 0.35));
/* "Al fondo": más pequeñas, recogidas detrás de la central y en sombra */
var sc = 1 - Math.min(abs, 1.5) * 0.12;
card.style.transform = 'translate3d(' + (off * 46) + '%,0,0) scale(' + sc.toFixed(3) + ')';
card.style.filter = center ? 'none' : 'brightness(' + (0.78 - Math.min(abs, 1.5) * 0.12).toFixed(2) + ') saturate(.85)';
}
if (flowLastActive !== flowActive) {
flowLastActive = flowActive;
var dots = $('datos-flow-dots'), count = $('datos-flow-count');
var useDots = n <= 7;
if (dots) {
dots.hidden = !useDots;
if (useDots) {
if (dots.childElementCount !== n) {
dots.innerHTML = cards.map(function (x, i) { return '<button type="button" class="dato-dot" data-i="' + i + '" aria-label="' + (i + 1) + '"></button>'; }).join('');
}
var ds = dots.children;
for (var d = 0; d < ds.length; d++) ds[d].classList.toggle('active', d === flowActive);
}
}
if (count) { count.hidden = useDots; count.textContent = (flowActive + 1) + ' / ' + n; }
}
}
function bindFlow() {
var stage = $('datos-flow-stage'); if (!stage) return;
stage.style.touchAction = 'pan-y';
var prev = $('datos-flow-prev'), next = $('datos-flow-next');
function go(n) { var len = flowList().length; if (!len) return; flowDrag = 0; flowActive = ((n % len) + len) % len; flowLastActive = -1; paintFlow(); }
if (prev) prev.addEventListener('click', function () { go(flowActive - 1); });
if (next) next.addEventListener('click', function () { go(flowActive + 1); });
var dots = $('datos-flow-dots');
if (dots) dots.addEventListener('click', function (e) {
var d = e.target.closest('.dato-dot');
if (d) go(parseInt(d.getAttribute('data-i'), 10));
});
stage.addEventListener('click', function (e) {
if (Date.now() - lastCarouselDragEnd < 250) return; /* click fantasma del gesto */
var card = e.target.closest('.dato-card'); if (!card) return;
var idx = Array.prototype.indexOf.call(stage.children, card);
if (idx === flowActive) return; /* ya centrada: el handler global la voltea */
e.stopPropagation();
if (idx !== -1) go(idx);
});
var x0 = null, y0 = null, dragging = false, cardW = 260, v = 0, lastX = 0, lastT = 0;
stage.addEventListener('touchstart', function (e) {
if (e.touches.length !== 1) return;
if (e.target.closest && e.target.closest('.dato-back-body')) { x0 = null; y0 = null; return; }
/* Reseteo de seguridad: ningún gesto anterior puede quedar colgado */
flowDrag = 0; stage.classList.remove('is-dragging'); window.__qpsFxPaused = false;
x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
lastX = x0; lastT = performance.now(); v = 0; dragging = false;
var c = stage.querySelector('.dato-card.is-center') || stage.querySelector('.dato-card');
cardW = (c ? c.getBoundingClientRect().width : 0) || 260;
}, { passive: true });
stage.addEventListener('touchmove', function (e) {
if (x0 === null) return;
var dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
if (!dragging) {
if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4) { dragging = true; stage.classList.add('is-dragging'); window.__qpsFxPaused = true; }
else if (Math.abs(dy) > Math.abs(dx)) { x0 = null; return; }
else return;
}
e.preventDefault();
var now = performance.now(), dt = now - lastT;
if (dt > 0) v = 0.8 * v + 0.2 * ((e.touches[0].clientX - lastX) / dt);
lastX = e.touches[0].clientX; lastT = now;
flowDrag = Math.max(-0.6, Math.min(0.6, -dx / cardW));
paintFlow();
}, { passive: false });
function endDrag(e) {
if (x0 === null) return;
var dx = (e.changedTouches && e.changedTouches.length ? e.changedTouches[0].clientX : lastX) - x0;
x0 = null;
window.__qpsFxPaused = false;
stage.classList.remove('is-dragging');
var len = flowList().length;
var flick = v < -0.3 ? 1 : (v > 0.3 ? -1 : 0);
var target = flowActive;
if (dragging) {
if (flick) target = flowActive + flick;
else if (flowDrag > 0.3 || dx < -40) target = flowActive + 1;
else if (flowDrag < -0.3 || dx > 40) target = flowActive - 1;
lastCarouselDragEnd = Date.now();
}
dragging = false;
flowDrag = 0;
v = 0;
flowActive = ((target % len) + len) % len;
flowLastActive = -1;
paintFlow();
}
stage.addEventListener('touchend', endDrag, { passive: true });
stage.addEventListener('touchcancel', endDrag, { passive: true });
}
function renderDatosPage() {
var m = $('datos-page-mount'); if (!m) return;
m.className = 'datos-page';
var total = DATOS.length;
var cats = Object.keys(DATOS_CATS).filter(function (k) { return DATOS.some(function (x) { return x.cat === k; }); });
if (!total) { m.innerHTML = '<div class="empty-state"><strong>🧪</strong><p>' + esc(t('datos.empty')) + '</p></div>'; return; }
m.innerHTML =
'<div class="datos-page-lead">' +
'<span class="badge">' + esc(pick('datos.pageBadge', 'Laboratorio abierto', 'Open lab')) + '</span>' +
'<p class="datos-page-sub">' + esc(pick('datos.pageSub', 'Cada tarjeta es un dato verificado con fuentes. Tócala para voltearla y leer la historia completa, su veredicto y de dónde salió.', 'Each card is a verified fact with sources. Tap to flip it and read the full story, its verdict and where it came from.')) + '</p>' +
'<div class="datos-page-stats">' +
'<span class="datos-stat"><strong>' + total + '</strong> ' + esc(pick('datos.statDatos', 'datos publicados', 'published facts')) + '</span>' +
'<span class="datos-stat"><strong>' + cats.length + '</strong> ' + esc(pick('datos.statCats', 'categorías', 'categories')) + '</span>' +
'<span class="datos-stat"><strong>📚</strong> ' + esc(pick('datos.statFuentes', 'todos con fuentes', 'all with sources')) + '</span>' +
'</div></div>' +
'<div class="datos-pills" id="datos-pills"></div>' +
'<div class="datos-flow" id="datos-flow">' +
'<div class="datos-flow-stage" id="datos-flow-stage"></div>' +
'<div class="datos-flow-nav">' +
'<button type="button" class="dato-deck-btn" id="datos-flow-prev" aria-label="' + esc(t('datos.prev')) + '">←</button>' +
'<div class="datos-flow-dots" id="datos-flow-dots"></div>' +
'<span class="dato-deck-count" id="datos-flow-count" hidden></span>' +
'<button type="button" class="dato-deck-btn" id="datos-flow-next" aria-label="' + esc(t('datos.next')) + '">→</button>' +
'</div>' +
'</div>' +
'<div class="datos-page-cta"><h3>' + esc(pick('datos.ctaTitle', '¿Conoces un dato que merezca estar aquí?', 'Know a fact that belongs here?')) + '</h3>' +
'<p>' + esc(pick('datos.ctaSub', 'Mándalo al buzón y lo investigamos con el rigor que no merece.', 'Send it to the box and we will research it with the rigor it does not deserve.')) + '</p>' +
'<a class="btn btn-primary" href="' + homeUrl('#buzon') + '">' + esc(pick('datos.ctaBtn', 'Enviar al buzón', 'Send to the box')) + '</a></div>';
renderDatosPills();
renderFlowCards();
bindFlow();
}
function initDeck(deck) {
var cards = Array.prototype.slice.call(deck.querySelectorAll('.dato-card'));
var dotsWrap = deck.querySelector('.dato-deck-dots');
var dots = Array.prototype.slice.call(deck.querySelectorAll('.dato-dot'));
var nav = deck.querySelector('.dato-deck-nav');
var count = deck.querySelector('.dato-deck-nav [data-count]');
var useDots = cards.length <= 7;
if (!count && nav) {
count = document.createElement('span');
count.className = 'dato-deck-count';
count.setAttribute('data-count', '');
if (dotsWrap) nav.insertBefore(count, dotsWrap); else nav.appendChild(count);
}
if (dotsWrap) dotsWrap.hidden = !useDots;
if (count) count.hidden = useDots;
var prev = deck.querySelector('.dato-deck-prev');
var next = deck.querySelector('.dato-deck-next');
var active = 0;
function paint() {
cards.forEach(function (card, i) {
var off = i - active;
var abs = Math.abs(off);
card.classList.toggle('is-center', off === 0);
card.classList.remove('flipped');
card.setAttribute('aria-expanded', 'false');
card.style.zIndex = String(10 - abs);
card.style.transform = 'translateX(' + (off * 58) + '%) scale(' + (1 - Math.min(abs, 2) * 0.12) + ')';
card.style.opacity = abs > 1 ? '0' : (off === 0 ? '1' : '.45');
card.style.pointerEvents = abs > 1 ? 'none' : 'auto';
});
dots.forEach(function (d, i) { d.classList.toggle('active', i === active); });
if (count) count.textContent = (active + 1) + ' / ' + cards.length;
}
function go(n) { active = (n + cards.length) % cards.length; paint(); }
deck._go = go;
if (prev) prev.addEventListener('click', function () { go(active - 1); });
if (next) next.addEventListener('click', function () { go(active + 1); });
dots.forEach(function (d) { d.addEventListener('click', function () { go(parseInt(d.getAttribute('data-i'), 10)); }); });
var x0 = null;
deck.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
deck.addEventListener('touchend', function (e) {
if (x0 === null) return;
var dx = e.changedTouches[0].clientX - x0;
x0 = null;
if (Math.abs(dx) <= 40) return;
var next = (active + (dx < 0 ? 1 : -1) + cards.length) % cards.length;
if (next !== active) { go(next); lastCarouselDragEnd = Date.now(); }
}, { passive: true });
paint();
}
function renderSupport() {
var m = $('plans-mount'); if (!m) return;
var s = content().support || {};
var kofi = (CFG.support && CFG.support.kofi) || '#';
m.className = 'support-wrap';
m.innerHTML =
'<article class="support-banner reveal">' +
'<div class="support-copy">' +
'<h3>' + esc(s.title || '') + '</h3>' +
'<p>' + esc(s.text || '') + '</p>' +
'<p class="support-steps-title">' + esc(t('support.stepsTitle')) + '</p>' +
'<ol class="support-steps">' + (s.steps || []).map(function (st, i) {
return '<li><span class="support-step-num" aria-hidden="true">' + (i + 1) + '</span><div><strong>' + esc(st.title) + '</strong><p>' + esc(st.text) + '</p></div></li>';
}).join('') + '</ol>' +
'<p class="support-steps-title">' + esc(t('support.rulesTitle')) + '</p>' +
'<ul class="support-rules">' + (s.rules || []).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
'<div class="support-ctas">' +
'<a class="btn btn-primary" href="' + esc(kofi) + '" target="_blank" rel="noopener noreferrer">' + esc(t('support.cta')) + '</a>' +
'<a class="btn btn-ghost" href="' + esc(kofi) + '" target="_blank" rel="noopener noreferrer">' + esc(t('support.ctaSecondary')) + '</a>' +
'</div>' +
'<p class="support-foot">' + esc(t('support.footnote')) + ' <a href="' + thanksUrl() + '">' + esc(t('support.footnoteLink')) + '</a> · ' + esc(t('support.priceNote')) + '</p>' +
'</div>' +
'</article>';
}
function sourcesHtml(a) {
if (!a || !a.sources || !a.sources.length) return '';
var items = a.sources.map(function (s) {
return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a>' + (s.note ? ' <span class="src-note">— ' + esc(s.note) + '</span>' : '') + '</li>';
}).join('');
return '<aside class="post-sources" aria-label="Fuentes de investigación">' +
'<p class="sources-title">📚 Si quieres seguir leyendo sobre esto</p>' +
'<ul>' + items + '</ul>' +
'<p class="sources-note">Estas fuentes nos ayudaron a documentar el experimento. Los veredictos, como siempre, son del laboratorio.</p>' +
'</aside>';
}
function creditHtml(a) {
if (!a || !a.req) return '';
return '<aside class="post-credit" aria-label="' + esc(t('support.creditA11y')) + '">🙏 ' + esc(t('support.credit', { name: a.req })) + '</aside>';
}
function renderThanks() {
var m = $('thanks-mount'); if (!m) return;
var list = ART.filter(function (a) { return a.req; }).sort(function (x, y) { return x.date < y.date ? 1 : -1; });
if (!list.length) {
m.innerHTML = '<div class="empty-state"><strong>🙏</strong><p>' + esc(t('thanks.empty')) + '</p></div>';
return;
}
m.innerHTML = '<div class="thanks-grid">' + list.map(function (a) {
var v = articleView(a);
return '<article class="thanks-card reveal">' +
'<p class="thanks-credit">' + esc(t('thanks.credit')) + '</p>' +
'<p class="thanks-name">' + esc(a.req) + '</p>' +
'<a class="thanks-link" href="' + postUrl(a.slug) + '">' + esc(v.title) + '</a>' +
'<span class="thanks-date">' + esc(fmtDate(a.date)) + '</span>' +
'</article>';
}).join('') + '</div>';
}
function renderFaq() { var m = $('faq-mount'); if (!m) return;
m.innerHTML = content().faq.map(function (f, i) {
return '<div class="faq-item reveal"><h3><button class="faq-toggle" type="button" aria-expanded="false" aria-controls="faq-p' + i + '" id="faq-b' + i + '"><span class="q">' + esc(f.q) + '</span><span class="faq-icon" aria-hidden="true">+</span></button></h3>' +
'<div class="faq-panel" id="faq-p' + i + '" role="region" aria-labelledby="faq-b' + i + '"><div><p>' + esc(f.a) + '</p></div></div></div>';
}).join('');
m.querySelectorAll('.faq-toggle').forEach(function (btn) {
btn.addEventListener('click', function () { var it = btn.closest('.faq-item'); btn.setAttribute('aria-expanded', String(it.classList.toggle('open'))); });
}); }
function adsenseOn() {
var a = CFG.adsense || {};
return !!(a.enabled && a.client && allows('ads'));
}
function loadAdsenseScript(client) {
if (document.getElementById('qps-adsense')) return;
var s = document.createElement('script');
s.id = 'qps-adsense';
s.async = true;
s.crossOrigin = 'anonymous';
s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
document.head.appendChild(s);
}
function renderAds() {
var c = content();
var mounts = { top: $('ad-top'), infeed: $('ad-infeed') };
var wraps = { top: $('ad-top-wrap'), infeed: $('ad-infeed-wrap') };
var used = {};
var on = adsenseOn();
if (on) loadAdsenseScript(CFG.adsense.client);
function houseHtml(a) {
var cta = a.action === 'anchor'
? '<a class="btn ' + a.ctaStyle + '" href="' + a.target + '">' + esc(a.cta) + '</a>'
: '<button class="btn ' + a.ctaStyle + '" type="button" data-ad-random>' + esc(a.cta) + '</button>';
return '<aside class="ad-house reveal ' + a.style + '" aria-label="' + esc(t('ads.label')) + '"><span class="ad-tag">' + esc(t('ads.label')) + '</span><div class="ad-copy"><strong>' + esc(a.title) + '</strong><p>' + esc(a.text) + '</p></div>' + cta + '</aside>';
}
function unitHtml(slot) {
var slotId = (CFG.adsense.slots || {})[slot] || '';
return '<ins class="adsbygoogle reveal" style="display:block;width:100%;min-height:96px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);overflow:hidden" data-ad-client="' + esc(CFG.adsense.client) + '"' +
(slotId ? ' data-ad-slot="' + esc(slotId) + '"' : ' data-ad-format="auto" data-full-width-responsive="true"') + '></ins>';
}
Object.keys(mounts).forEach(function (slot) {
var box = mounts[slot]; if (!box) return;
if (on) {
box.innerHTML = unitHtml(slot);
used[slot] = true;
(window.adsbygoogle = window.adsbygoogle || []).push({});
return;
}
var house = (c.ads || []).filter(function (a) { return a.slot === slot; })[0];
if (house) { box.innerHTML = houseHtml(house); used[slot] = true; }
});
Object.keys(mounts).forEach(function (k) {
if (wraps[k]) wraps[k].hidden = !(CFG.features.ads && used[k]);
});
document.querySelectorAll('[data-ad-random]').forEach(function (b) { b.addEventListener('click', randomArticle); });
}
function isoWeek(d) { return weekNumber(d); }
function pickFeatured(c) {
if (c.featuredMode === 'manual' && c.heroFeatured) return findArticle(c.heroFeatured) || ART[0];
if (!c.featuredMode && c.heroFeatured) return findArticle(c.heroFeatured) || ART[0];
if (!ART.length) return null;
return ART[isoWeek(new Date()) % ART.length];
}
function renderFeatured() {
var m = $('featured-mount'); if (!m) return;
if (isHome && cloudPending()) { m.innerHTML = '<div class="featured-card" aria-hidden="true" style="min-height:360px;opacity:.45"></div>'; return; }
var a = pickFeatured(content()); if (!a) return;
var v = articleView(a);
m.innerHTML = '<div class="featured-card"><div class="featured-media"><img src="' + coverUrl(a) + '" data-fallback="' + a.slug + '" width="1600" height="1000" decoding="async" alt="' + esc(v.title) + '" /></div>' +
'<div class="featured-body"><div class="featured-top"><span class="featured-label">' + esc(t('featured.label')) + '</span><span class="card-cat cat-' + a.cat + '">' + esc(catLabel(a.cat)) + '</span></div>' +
'<p class="featured-title">' + esc(v.title) + '</p><p class="featured-desc">' + esc(v.hook) + '</p>' +
'<div class="featured-tags">' + (v.tags || []).map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</div>' +
'<a class="btn btn-dark" href="' + postUrl(a.slug) + '">' + esc(t('featured.cta')) + '</a></div></div>';
}
function renderMoreRow() {
var row = $('more-row'); if (!row) return;
if (cloudPending()) { row.hidden = true; return; }
var rem = ART.length - featuredCount();
row.hidden = rem <= 0;
var h = $('more-hint'); if (h) h.textContent = t('archive.moreHint', { n: rem });
}
function updateChipScroll() {
var row = $('chip-row'); if (!row) return;
row.classList.toggle('is-scrollable', row.scrollWidth > row.clientWidth + 4);
}
/* ---------- CHIPS / FILTROS ---------- */
var chips = [], cards = [], query = '', tag = 'all';
function renderChips() {
var row = $('chip-row'); if (!row) return;
var seen = {}, cats = [];
pageArticles().forEach(function (a) {
var k = a.cat || 'otros';
if (!seen[k]) { seen[k] = 1; cats.push(k); }
});
var html = '<button class="chip' + (tag === 'all' ? ' active' : '') + '" type="button" data-filter="all" aria-pressed="' + (tag === 'all') + '">' + esc(t('hero.all')) + '</button>';
cats.forEach(function (k) { html += '<button class="chip' + (tag === k ? ' active' : '') + '" type="button" data-filter="' + k + '" aria-pressed="' + (tag === k) + '">' + esc(catLabel(k)) + '</button>'; });
row.innerHTML = html;
chips = Array.prototype.slice.call(row.querySelectorAll('.chip'));
chips.forEach(function (chip) {
chip.addEventListener('click', function () {
tag = chip.getAttribute('data-filter');
chips.forEach(function (c) { var on = c === chip; c.classList.toggle('active', on); c.setAttribute('aria-pressed', String(on)); });
updateChipScroll();
applyFilter();
});
});
}
function renderCards() {
var grid = $('scenario-grid'); if (!grid) return;
if (cloudPending() && !pageArticles().length) {
grid.className = 'scenario-grid';
grid.innerHTML = [0, 1, 2, 3, 4, 5].map(function () {
return '<div class="scenario-card skeleton"><div class="card-media skeleton-shimmer"></div><div class="card-body"><div class="skeleton-line skeleton-shimmer" style="width:40%"></div><div class="skeleton-line skeleton-shimmer" style="width:70%"></div><div class="skeleton-line skeleton-shimmer" style="width:55%"></div></div></div>';
}).join('');
cards = []; scenActive = 0;
return;
}
var html = pageArticles().map(function (a) { return cardHtml(a); }).join('');
if (datosMQ && datosMQ.matches) {
grid.className = 'scenario-grid scenario-grid--deck';
grid.innerHTML =
'<div class="dato-deck dato-deck--home scenario-deck">' +
'<div class="dato-deck-track scenario-deck-track" style="padding:0 14%">' + html + '</div>' +
'<div class="dato-deck-nav"><div class="dato-deck-dots scenario-deck-dots"></div><span class="scenario-deck-count" data-scount hidden></span></div>' +
'</div>';
} else {
grid.className = 'scenario-grid';
grid.innerHTML = html;
}
cards = Array.prototype.slice.call(grid.querySelectorAll('.scenario-card'));
applyFilter();
}
function applyFilter() {
var visible = 0;
cards.forEach(function (card) {
var okQ = !query || searchMatches(card.getAttribute('data-search') || '', query);
var okT = tag === 'all' || (card.getAttribute('data-tags') || '').split(' ').indexOf(tag) !== -1;
var show = okQ && okT;
card.style.display = show ? '' : 'none';
if (show) { visible++; card.classList.add('in'); }
});
var st = $('filter-status'); if (st) st.textContent = t('scenarios.status', { v: visible, t: cards.length });
paintScenarioDeck();
var es = $('empty-state'); if (es) es.hidden = visible !== 0;
}
function withinEditDistance(a, b, limit) {
if (Math.abs(a.length - b.length) > limit) return false;
var previous = [];
for (var j = 0; j <= b.length; j++) previous[j] = j;
for (var i = 1; i <= a.length; i++) {
var current = [i], rowMin = i;
for (var k = 1; k <= b.length; k++) {
current[k] = Math.min(current[k - 1] + 1, previous[k] + 1, previous[k - 1] + (a.charAt(i - 1) === b.charAt(k - 1) ? 0 : 1));
rowMin = Math.min(rowMin, current[k]);
}
if (rowMin > limit) return false;
previous = current;
}
return previous[b.length] <= limit;
}
function searchMatches(source, rawQuery) {
var haystack = normalize(source), q = normalize(rawQuery).trim();
if (!q || haystack.indexOf(q) !== -1) return true;
var words = haystack.split(/[^a-z0-9]+/).filter(Boolean);
return q.split(/\s+/).every(function (token) {
if (haystack.indexOf(token) !== -1) return true;
if (token.length < 4) return false;
var limit = token.length >= 8 ? 2 : 1;
return words.some(function (word) { return withinEditDistance(token, word, limit); });
});
}
var scenActive = 0;
function scenarioDeck() { var g = $('scenario-grid'); return g ? g.querySelector('.scenario-deck') : null; }
function scenarioVisible() { return cards.filter(function (c) { return c.style.display !== 'none'; }); }
function paintScenarioDeck() {
var deck = scenarioDeck(); if (!deck) return;
var list = scenarioVisible();
if (!list.length) { scenActive = 0; return; }
if (scenActive >= list.length) scenActive = 0;
var dotsBox = deck.querySelector('.scenario-deck-dots');
var countEl = deck.querySelector('[data-scount]');
var useDots = list.length <= 7;
if (dotsBox) {
dotsBox.hidden = !useDots;
if (useDots) dotsBox.innerHTML = list.map(function (x, i) { return '<button type="button" class="dato-dot" data-i="' + i + '" aria-label="' + (i + 1) + '"></button>'; }).join('');
}
if (countEl) { countEl.hidden = useDots; countEl.textContent = (scenActive + 1) + ' / ' + list.length; }
var dots = (useDots && dotsBox) ? Array.prototype.slice.call(dotsBox.querySelectorAll('.dato-dot')) : [];
cards.forEach(function (card) {
var idx = list.indexOf(card);
if (idx === -1) { card.style.transform = ''; card.style.opacity = ''; card.style.zIndex = ''; card.style.pointerEvents = ''; return; }
var off = idx - scenActive;
var abs = Math.abs(off);
card.classList.toggle('is-center', off === 0);
card.style.zIndex = String(10 - abs);
card.style.transform = 'translateX(' + (off * 72) + '%) scale(' + (1 - Math.min(abs, 2) * 0.14) + ')';
card.style.opacity = abs > 1 ? '0' : (off === 0 ? '1' : '.45');
card.style.pointerEvents = abs > 1 ? 'none' : 'auto';
});
dots.forEach(function (d, i) {
d.classList.toggle('active', i === scenActive);
d.addEventListener('click', function () { scenActive = parseInt(d.getAttribute('data-i'), 10); paintScenarioDeck(); });
if (countEl && !countEl.hidden) countEl.textContent = (scenActive + 1) + ' / ' + list.length;
});
}
function randomArticle() {
var pool = (isArticle ? ART : pageArticles()).filter(function (a) { return a.slug !== SLUG; });
if (!pool.length) pool = ART.slice();
if (!pool.length) return;
location.href = postUrl(pool[Math.floor(Math.random() * pool.length)].slug);
}
/* ---------- PÁGINA DE ARTÍCULO ---------- */
var tocObserver = null;
function renderArticle() {
var mount = $('post-mount'); if (!mount) return;
var cta = $('suscripcion');
if (CURRENT && !trackedArticle) { trackedArticle = true; track('article_open', { article_slug: CURRENT.slug, article_category: CURRENT.cat }); }
if (PRERENDER && PRERENDER.slug === SLUG && lang === 'es' && mount.querySelector('.post-body')) {
if (cta) cta.hidden = true;
var prerenderLayout = mount.querySelector('.post-layout');
if (prerenderLayout && !$('reader-mobile-tools')) prerenderLayout.insertAdjacentHTML('afterbegin', readerToolsHtml());
buildToc(); initReaderControls(); updateProgress(); repairPostLayout(); return;
}
if (!CURRENT) {
if (cloudPending()) {
mount.innerHTML = '<div class="container post-missing"><p class="badge">' + esc(t('archive.badge')) + '</p><h1 style="opacity:.4">Cargando experimento…</h1></div>';
return;
}
if (cta) cta.hidden = true;
var bar = $('read-progress'); if (bar) bar.style.display = 'none';
mount.innerHTML = '<div class="container post-missing">' +
'<p class="badge">' + esc(t('archive.badge')) + '</p>' +
'<h1>' + esc(t('scenarios.emptyTitle')) + '</h1>' +
'<p>' + esc(t('archive.sub')) + '</p>' +
'<a class="btn btn-primary" href="' + archiveUrl() + '">' + esc(t('post.all')) + '</a>' +
'<a class="btn btn-ghost" href="' + homeUrl() + '">' + esc(t('archive.back')) + '</a></div>';
return;
}
if (cta) cta.hidden = true;
var v = articleView(CURRENT);
var i = ART.map(function (a) { return a.slug; }).indexOf(SLUG);
var prev = ART[(i - 1 + ART.length) % ART.length], next = ART[(i + 1) % ART.length];
var currentTags = CURRENT.filterTags || [];
var picks = ART.filter(function (a) { return a.slug !== SLUG; }).map(function (a) {
var sharedTags = (a.filterTags || []).filter(function (tagName) { return currentTags.indexOf(tagName) !== -1; }).length;
return { article: a, score: (a.cat === CURRENT.cat ? 4 : 0) + sharedTags * 2 };
}).sort(function (a, b) {
return b.score - a.score || new Date(b.article.date) - new Date(a.article.date) || a.article.slug.localeCompare(b.article.slug);
}).slice(0, 3).map(function (item) { return item.article; });
mount.innerHTML =
'<header class="post-hero"><div class="container post-hero-inner">' +
'<div class="post-cover-wrap"><img src="' + coverUrl(CURRENT) + '" data-fallback="' + SLUG + '" width="1600" height="1000" fetchpriority="high" decoding="async" alt="' + esc(v.title) + '" /></div>' +
'<p class="post-cat cat-' + CURRENT.cat + '">' + esc(catLabel(CURRENT.cat)) + '</p>' +
'<h1 class="post-title">' + esc(v.title) + '</h1>' +
'<p class="post-dek">' + esc(v.excerpt) + '</p>' +
'<div class="post-meta"><span class="cat-' + CURRENT.cat + '">' + esc(catLabel(CURRENT.cat)) + '</span><span>' + esc(fmtDate(CURRENT.date)) + '</span><span>' + esc(t('scenarios.minutes', { n: CURRENT.minutes })) + '</span></div>' +
'<div class="post-actions">' +
'<button class="btn btn-primary" type="button" id="post-share">' + esc(t('reader.share')) + '</button>' +
'<button class="btn btn-ghost" type="button" id="post-random">' + esc(t('reader.random')) + '</button>' +
'<a class="btn btn-light" href="' + archiveUrl() + '">' + esc(t('post.all')) + '</a>' +
'</div></div></header>' +
'<div class="container post-layout">' +
readerToolsHtml() +
'<aside class="post-aside"><div><p class="toc-title">' + esc(t('post.toc')) + '</p><nav class="toc-list" id="toc-list" aria-label="' + esc(t('post.toc')) + '"></nav></div></aside>' +
'<div class="post-body article-content" id="article-body">' + tldrHtml(v) + v.body + creditHtml(CURRENT) + sourcesHtml(CURRENT) + '</div>' +
'</div>' +
'<nav class="container post-nav" aria-label="' + esc(t('post.prev')) + ' / ' + esc(t('post.next')) + '">' +
'<a class="post-nav-link" href="' + postUrl(prev.slug) + '"><span>← ' + esc(t('post.prev')) + '</span><strong>' + esc(articleView(prev).title) + '</strong></a>' +
'<a class="post-nav-link next" href="' + postUrl(next.slug) + '"><span>' + esc(t('post.next')) + ' →</span><strong>' + esc(articleView(next).title) + '</strong></a>' +
'</nav>' +
'<section class="container post-related"><h2>' + esc(t('reader.related')) + '</h2><p>' + esc(pick('reader.relatedHint', 'Por categoría y temas que comparten.', 'Based on shared topics and category.')) + '</p>' +
'<div class="scenario-grid" style="margin-top:32px">' + picks.map(function (a) { return cardHtml(a); }).join('') + '</div></section>';
buildToc();
initReaderControls();
updateProgress();
repairPostLayout();
}
function readerToolsHtml() {
return '<div class="reader-mobile-tools" id="reader-mobile-tools"><details class="reader-mobile-toc" id="reader-toc"><summary>' + esc(t('post.toc')) + '</summary><nav class="toc-list" id="reader-toc-list" aria-label="' + esc(t('post.toc')) + '"></nav></details><div class="reader-size" role="group" aria-label="' + esc(pick('reader.textSize', 'Tamaño del texto', 'Text size')) + '"><button type="button" class="reader-size-btn" id="reader-size-down" aria-label="' + esc(pick('reader.decreaseText', 'Reducir texto', 'Decrease text size')) + '">A−</button><span id="reader-size-value" aria-live="polite">100%</span><button type="button" class="reader-size-btn" id="reader-size-up" aria-label="' + esc(pick('reader.increaseText', 'Aumentar texto', 'Increase text size')) + '">A+</button><button type="button" class="reader-size-reset" id="reader-size-reset" aria-label="' + esc(pick('reader.resetText', 'Restablecer tamaño', 'Reset text size')) + '"><span aria-hidden="true">↺</span><span class="reader-size-reset-label">' + esc(pick('reader.resetText', 'Restablecer', 'Reset')) + '</span></button></div></div>';
}
/* Las fuentes y el crédito viven DENTRO de la columna de contenido.
   Si quedaron como hermanos del grid (HTML pre-renderizado antiguo),
   se reubican aquí para que nunca caigan bajo el índice lateral. */
function repairPostLayout() {
if (!isArticle) return;
var mount = $('post-mount'), body = $('article-body');
if (!mount || !body) return;
var stray = mount.querySelectorAll('.post-sources, .post-credit');
for (var i = 0; i < stray.length; i++) {
var el = stray[i];
if (el.parentNode !== body) {
body.appendChild(el);
if (!el.style.position) el.style.position = 'relative';
}
}
var layout = mount.querySelector('.post-layout');
if (layout) {
var kids = Array.prototype.slice.call(layout.children);
kids.forEach(function (ch) {
if (ch === body || ch.classList.contains('post-aside')) return;
if (ch.classList.contains('post-sources') || ch.classList.contains('post-credit')) body.appendChild(ch);
});
}
}
function buildToc() {
var lists = [$('toc-list'), $('reader-toc-list')].filter(Boolean), b = $('article-body'); if (!lists.length || !b) return;
var heads = Array.prototype.slice.call(b.querySelectorAll('h2'));
var mobileToc = $('reader-toc'); if (mobileToc) mobileToc.hidden = heads.length === 0;
heads.forEach(function (h, i) { h.id = 'sec-' + (i + 1); });
var linksHtml = heads.map(function (h) { return '<a class="toc-link" href="#' + h.id + '" data-toc="' + h.id + '">' + esc(h.textContent) + '</a>'; }).join('');
lists.forEach(function (list) { list.innerHTML = linksHtml; });
var readerToc = $('reader-toc'), readerLinks = $('reader-toc-list');
if (readerToc && readerLinks) readerLinks.addEventListener('click', function (event) { if (event.target.closest('a')) readerToc.open = false; });
if (tocObserver) tocObserver.disconnect();
if ('IntersectionObserver' in window && heads.length) {
tocObserver = new IntersectionObserver(function (entries) {
entries.forEach(function (en) {
if (en.isIntersecting) document.querySelectorAll('.toc-link[data-toc]').forEach(function (l) { l.classList.toggle('active', l.getAttribute('data-toc') === en.target.id); });
});
}, { rootMargin: '-96px 0px -70% 0px' });
heads.forEach(function (h) { tocObserver.observe(h); });
}
}
function initReaderControls() {
var body = $('article-body'); if (!body) return;
var tools = $('reader-mobile-tools'), idleTimer = null;
var storageKey = 'qps_reader_scale', scale = 1;
try { scale = parseFloat(localStorage.getItem(storageKey)) || 1; } catch (e) {}
scale = Math.min(1.4, Math.max(0.8, scale));
var value = $('reader-size-value'), down = $('reader-size-down'), up = $('reader-size-up');
function applyScale() {
body.style.setProperty('--reader-scale', scale.toFixed(1));
if (value) value.textContent = Math.round(scale * 100) + '%';
if (down) down.disabled = scale <= 0.8;
if (up) up.disabled = scale >= 1.4;
try { localStorage.setItem(storageKey, scale.toFixed(1)); } catch (e) {}
}
if (down) down.addEventListener('click', function () { scale = Math.max(0.8, Math.round((scale - 0.1) * 10) / 10); applyScale(); });
if (up) up.addEventListener('click', function () { scale = Math.min(1.4, Math.round((scale + 0.1) * 10) / 10); applyScale(); });
var reset = $('reader-size-reset');
if (reset) reset.addEventListener('click', function () { scale = 1; applyScale(); });
function scheduleToolsHide() {
if (!tools) return;
var articleTop = body.getBoundingClientRect().top;
if (articleTop > window.innerHeight * 0.78) {
clearTimeout(idleTimer);
tools.classList.add('reader-before-content');
tools.classList.remove('reader-idle');
return;
}
tools.classList.remove('reader-before-content', 'reader-idle');
clearTimeout(idleTimer);
idleTimer = setTimeout(function () {
if ((readerToc && readerToc.open) || tools.contains(document.activeElement)) return;
tools.classList.add('reader-idle');
}, 2600);
}
var readerToc = $('reader-toc');
if (tools) {
window.addEventListener('scroll', scheduleToolsHide, { passive: true });
window.addEventListener('resize', scheduleToolsHide, { passive: true });
tools.addEventListener('pointerdown', scheduleToolsHide);
tools.addEventListener('focusin', function () { tools.classList.remove('reader-before-content', 'reader-idle'); clearTimeout(idleTimer); });
tools.addEventListener('focusout', function () { setTimeout(scheduleToolsHide, 120); });
if (readerToc) readerToc.addEventListener('toggle', scheduleToolsHide);
scheduleToolsHide();
}
applyScale();
}
function updateProgress() {
var bar = $('read-progress'), b = $('article-body'); if (!bar || !b) return;
var rect = b.getBoundingClientRect();
var total = rect.height - window.innerHeight + 240;
var done = Math.min(Math.max(-rect.top + 160, 0), Math.max(total, 1));
bar.style.width = (total > 0 ? (done / total) * 100 : 100) + '%';
bar.setAttribute('aria-valuenow', String(Math.round(total > 0 ? (done / total) * 100 : 100)));
bar.setAttribute('aria-label', pick('reader.progress', 'Progreso de lectura', 'Reading progress'));
}
function mountShareFab() {
if (document.querySelector('.share-fab')) return;
if (!isArticle) return;
var fab = document.createElement('button');
fab.type = 'button'; fab.className = 'share-fab'; fab.setAttribute('aria-label', 'Compartir artículo');
fab.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
fab.addEventListener('click', shareCurrent);
fab.addEventListener('focus', function () { clearTimeout(fab._idleTimer); fab.classList.remove('idle'); });
fab.addEventListener('blur', function () { scheduleFabHide(fab); });
document.body.appendChild(fab);
var onScroll = function () {
var visible = window.scrollY > 400;
fab.classList.toggle('visible', visible);
fab.setAttribute('aria-hidden', String(!visible));
fab.tabIndex = visible ? 0 : -1;
if (visible) scheduleFabHide(fab); else clearTimeout(fab._idleTimer);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();
}
function scheduleFabHide(fab) {
if (!fab) return;
clearTimeout(fab._idleTimer);
fab.classList.remove('idle');
fab._idleTimer = setTimeout(function () {
if (document.activeElement === fab) return;
fab.classList.add('idle');
fab.setAttribute('aria-hidden', 'true');
fab.tabIndex = -1;
}, 3200);
}
function shareCurrent() {
if (!CURRENT) return;
haptic(12);
track('share_article', { article_slug: SLUG, article_category: CURRENT.cat });
var v = articleView(CURRENT);
var url = CFG.brand.domain + '/escenarios/' + SLUG;
if (navigator.share) {
navigator.share({ title: v.title, text: v.title, url: url }).then(function () {
toast(pick('reader.shared', 'Artículo compartido.', 'Article shared.'));
}).catch(function (error) {
if (!error || error.name !== 'AbortError') copyArticleUrl(url);
});
return;
}
copyArticleUrl(url);
}
function copyArticleUrl(url) {
var success = function () { toast(pick('toasts.copied', 'Enlace copiado.', 'Link copied.')); };
var fallback = function () {
var ta = document.createElement('textarea'); ta.value = url; ta.setAttribute('readonly', '');
ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
var copied = false;
try { copied = document.execCommand('copy'); } catch (e) {}
ta.remove();
if (copied) success();
else toast(pick('reader.copyFailed', 'No se pudo copiar el enlace.', 'Could not copy the link.'), pick('reader.showLink', 'Ver enlace', 'Show link'), function () { window.prompt(pick('reader.copyLink', 'Copia este enlace', 'Copy this link'), url); });
};
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(url).then(success).catch(fallback);
return;
}
fallback();
}
/* ---------- AUDIO NARRADO (Escuchar el experimento) ---------- */
function injectAudio() {
if (!isArticle) return;
var mount = $('post-mount'); if (!mount) return;
var url = (lang === 'es' && CURRENT) ? (CURRENT.audio_url_es || '') : '';
var old = $('post-audio');
if (!url) { if (old) old.remove(); return; }
if (old && old.getAttribute('data-src') === url) return;
if (old) old.remove();
var anchor = mount.querySelector('.post-actions');
if (!anchor) return;
var wrap = document.createElement('div');
wrap.className = 'post-audio'; wrap.id = 'post-audio'; wrap.setAttribute('data-src', url);
wrap.innerHTML =
'<button class="btn btn-light audio-toggle" type="button" id="audio-toggle" aria-pressed="false">' +
'<span aria-hidden="true">🔊</span><span>' + esc(pick('reader.listen', 'Escuchar el experimento', 'Listen to the experiment')) + '</span>' +
'<span class="audio-mins"> · ' + esc(String(CURRENT.minutes || 4)) + ' min</span></button>' +
'<div class="audio-player" id="audio-player" hidden>' +
'<button class="audio-play" type="button" id="audio-play" aria-label="Reproducir">▶</button>' +
'<div class="audio-bar" id="audio-bar"><span class="audio-fill" id="audio-fill"></span></div>' +
'<span class="audio-time" id="audio-time">0:00</span>' +
'<button class="audio-speed" type="button" id="audio-speed">1×</button>' +
'</div>' +
'<audio id="audio-el" preload="none" src="' + esc(url) + '"></audio>';
anchor.appendChild(wrap);
bindAudio(wrap);
}
function bindAudio(wrap) {
var el = wrap.querySelector('#audio-el');
var toggle = wrap.querySelector('#audio-toggle');
var player = wrap.querySelector('#audio-player');
var play = wrap.querySelector('#audio-play');
var bar = wrap.querySelector('#audio-bar');
var fill = wrap.querySelector('#audio-fill');
var time = wrap.querySelector('#audio-time');
var speed = wrap.querySelector('#audio-speed');
if (!el || !toggle) return;
var fired = false;
var speeds = [1, 1.25, 1.5];
function fmt(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
toggle.addEventListener('click', function () {
player.hidden = !player.hidden;
toggle.setAttribute('aria-pressed', String(!player.hidden));
if (player.hidden && !el.paused) el.pause();
});
play.addEventListener('click', function () {
if (el.paused) {
el.play().catch(function () {
play.textContent = '▶';
toast(pick('reader.audioUnavailable', 'No se pudo reproducir el audio. Inténtalo de nuevo.', 'Audio could not be played. Please try again.'));
});
if (!fired) { fired = true; track('listen_article', { article_slug: SLUG, article_category: (CURRENT || {}).cat || '', transport_type: 'beacon' }); }
} else el.pause();
});
el.addEventListener('play', function () { play.textContent = '❚❚'; });
el.addEventListener('pause', function () { play.textContent = '▶'; });
el.addEventListener('ended', function () { fill.style.width = '100%'; track('audio_complete', { article_slug: SLUG }); });
el.addEventListener('error', function () {
player.hidden = true;
toggle.setAttribute('aria-pressed', 'false');
toast(pick('reader.audioUnavailable', 'No se pudo cargar el audio. Inténtalo de nuevo.', 'Audio could not be loaded. Please try again.'));
});
el.addEventListener('timeupdate', function () {
if (el.duration) fill.style.width = (el.currentTime / el.duration * 100) + '%';
time.textContent = fmt(el.currentTime);
});
bar.addEventListener('click', function (e) {
if (!el.duration) return;
var r = bar.getBoundingClientRect();
el.currentTime = ((e.clientX - r.left) / r.width) * el.duration;
});
speed.addEventListener('click', function () {
var i = speeds.indexOf(el.playbackRate);
el.playbackRate = speeds[(i + 1) % speeds.length];
speed.textContent = el.playbackRate + '×';
});
}
/* ---------- BUZÓN / NEWSLETTER ---------- */
var questions = null;
var votedIds = null;
var queueExpanded = false;
var legacyRecentQuestionTimes = [];
function votesKey() { return (CFG.storage && CFG.storage.votes) || 'qps_votes'; }
function loadVotes() { try { return JSON.parse(localStorage.getItem(votesKey()) || '[]'); } catch (e) { return []; } }
function saveVotes(v) { try { localStorage.setItem(votesKey(), JSON.stringify(v)); } catch (e) {} }
function isCloudQueueEnabled() {
var sb = CFG.supabase || {};
return !!(sb.enabled && sb.url && sb.publishableKey && window.fetch);
}
function queueStatus(message, isError) {
var el = $('queue-sync-status');
if (!el) return;
el.textContent = message || '';
el.classList.toggle('is-error', !!isError);
}
function queueApiUrl(path) {
return new URL('/rest/v1/' + path, CFG.supabase.url);
}
function queueApiRequest(path, options) {
var sb = CFG.supabase || {};
options = options || {};
options.headers = Object.assign({
apikey: sb.publishableKey,
'Content-Type': 'application/json'
}, options.headers || {});
return fetch(queueApiUrl(path).toString(), options);
}
function submissionTimesKey() { return (CFG.storage && CFG.storage.questions || 'qps_questions') + '_submitted_at'; }
function loadSubmissionTimes() {
try {
var values = JSON.parse(localStorage.getItem(submissionTimesKey()) || '[]');
return Array.isArray(values) ? values.filter(function (value) { return Number.isFinite(value); }) : [];
} catch (e) { return []; }
}
function rememberQuestionSubmission() {
try {
var now = Date.now(), cutoff = now - questionWindowMs();
var values = loadSubmissionTimes().filter(function (value) { return value >= cutoff; });
values.push(now);
localStorage.setItem(submissionTimesKey(), JSON.stringify(values));
} catch (e) {}
}
function getVoterId() {
var key = 'qps_voter_id';
try {
var saved = localStorage.getItem(key);
if (saved) return saved;
var value = window.crypto && window.crypto.randomUUID
? window.crypto.randomUUID()
: 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
var r = Math.random() * 16 | 0;
return (c === 'x' ? r : (r & 3 | 8)).toString(16);
});
localStorage.setItem(key, value);
return value;
} catch (e) { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
var r = Math.random() * 16 | 0;
return (c === 'x' ? r : (r & 3 | 8)).toString(16);
}); }
}
async function loadSharedQuestions() {
if (!isCloudQueueEnabled()) return;
var url = queueApiUrl('community_questions');
url.searchParams.set('select', 'id,text,votes,created_at');
url.searchParams.set('status', 'eq.approved');
url.searchParams.set('order', 'votes.desc,created_at.desc');
try {
var response = await fetch(url.toString(), {
headers: { apikey: CFG.supabase.publishableKey, Authorization: 'Bearer ' + CFG.supabase.publishableKey }
});
if (!response.ok) throw new Error('HTTP ' + response.status);
var rows = await response.json();
questions = normalizeQuestions((rows || []).map(function (row) {
return { id: row.id, text: row.text, votes: Number(row.votes) || 0 };
}));
renderQueue();
renderRanking();
queueStatus('');
} catch (error) {
queueStatus(pick('buzon.cloudReadError', 'No se pudo cargar la cola compartida. Intenta recargar la página.', 'The shared queue could not be loaded. Please reload the page.'), true);
console.warn('No se pudo cargar el buzón de Supabase; se conserva la cola local.', error);
}
}
async function submitSharedQuestion(text) {
var response = await queueApiRequest('community_questions', {
method: 'POST',
headers: { Prefer: 'return=minimal' },
body: JSON.stringify({ text: text })
});
if (!response.ok) throw new Error('HTTP ' + response.status);
rememberQuestionSubmission();
}
function normalizeQuestions(list) {
return list.map(function (q) {
q.votes = typeof q.votes === 'number' ? q.votes : 0;
q.mine = q.id.charAt(0) === 'q';
return q;
});
}
function loadQuestions() {
var stored = [];
try {
var raw = localStorage.getItem(CFG.storage.questions);
if (raw) stored = normalizeQuestions(JSON.parse(raw));
} catch (e) {}
if (isCloudQueueEnabled()) {
var cutoff = Date.now() - questionWindowMs();
legacyRecentQuestionTimes = stored.filter(function (q) { return q.mine; })
.map(function (q) { return parseInt(q.id.slice(1), 10); })
.filter(function (value) { return Number.isFinite(value) && value >= cutoff; });
if (legacyRecentQuestionTimes.length) {
var times = loadSubmissionTimes().concat(legacyRecentQuestionTimes)
.filter(function (value, index, all) { return value >= cutoff && all.indexOf(value) === index; });
try { localStorage.setItem(submissionTimesKey(), JSON.stringify(times)); } catch (e) {}
}
try { localStorage.removeItem(CFG.storage.questions); } catch (e) {}
return [];
}
return stored;
}
function saveQuestions(l) { try { localStorage.setItem(CFG.storage.questions, JSON.stringify(l)); } catch (e) {} }
function questionWindowMs() { return (CFG.behavior.questionWindowDays || 7) * 86400000; }
function myRecentQuestions() {
var now = Date.now(), win = questionWindowMs();
if (isCloudQueueEnabled()) {
var recent = loadSubmissionTimes().concat(legacyRecentQuestionTimes).filter(function (value) { return now - value < win; });
return recent.map(function (value) { return { submittedAt: value }; });
}
return questions.filter(function (q) { return q.mine && (now - parseInt(q.id.slice(1), 10)) < win; });
}
function nextUnlockMs() {
var recent = myRecentQuestions();
if (!recent.length) return 0;
var oldest = Math.min.apply(null, recent.map(function (q) { return q.submittedAt || parseInt(q.id.slice(1), 10); }));
return Math.max(0, oldest + questionWindowMs() - Date.now());
}
function fmtDate(value) {
var d = new Date(value);
if (isNaN(d.getTime())) return '';
return d.toLocaleDateString(lang === 'en' ? 'en-US' : 'es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
}
function fmtLeft(ms) {
var m = Math.ceil(ms / 60000);
var es = lang === 'es';
function u(n, esS, esP, enS, enP) { return n + ' ' + (es ? (n === 1 ? esS : esP) : (n === 1 ? enS : enP)); }
var d = Math.floor(m / 1440), rh = Math.floor((m % 1440) / 60);
if (d >= 1) return u(d, 'día', 'días', 'day', 'days') + (rh > 0 ? (es ? ' y ' : ' and ') + u(rh, 'hora', 'horas', 'hour', 'hours') : '');
var h = Math.ceil(m / 60);
if (h >= 24) return u(1, 'día', 'días', 'day', 'days');
if (m >= 60) return u(h, 'hora', 'horas', 'hour', 'hours');
return u(m, 'minuto', 'minutos', 'minute', 'minutes');
}
function refreshQuestionLimit() {
var form = $('question-form'); if (!form || !questions) return;
var btn = form.querySelector('button[type="submit"]');
var note = $('question-limit-note'); if (note) note.remove();
var left = nextUnlockMs();
var blocked = myRecentQuestions().length >= (CFG.behavior.questionLimit || 1);
if (!btn) return;
btn.disabled = false;
if (blocked && left > 0) {
var msg = pick('buzon.limitToast', '📮 Cupo semanal usado: vuelve en {t}.', '📮 Weekly quota used: back in {t}.').replace('{t}', fmtLeft(left));
btn.title = msg;
btn.setAttribute('aria-label', msg);
} else {
btn.removeAttribute('title');
btn.removeAttribute('aria-label');
}
}
async function toggleVote(q) {
if (q._busy) return;
q._busy = true;
renderQueue();
var i = votedIds.indexOf(q.id);
try {
if (isCloudQueueEnabled()) {
var voterId = getVoterId();
var path = 'community_question_votes?question_id=eq.' + encodeURIComponent(q.id) + '&voter_id=eq.' + encodeURIComponent(voterId);
var response = i === -1
? await queueApiRequest('community_question_votes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ question_id: q.id, voter_id: voterId }) })
: await queueApiRequest(path, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
if (response.status === 409 && i === -1) {
if (votedIds.indexOf(q.id) === -1) votedIds.push(q.id);
saveVotes(votedIds);
toast(pick('buzon.alreadyVoted', 'Ya habías votado por esta pregunta.', 'You already voted for this question.'));
return;
}
if (!response.ok) throw new Error('HTTP ' + response.status);
}
var wasVoted = i !== -1;
if (i === -1) { votedIds.push(q.id); q.votes += 1; }
else { votedIds.splice(i, 1); q.votes = Math.max(0, q.votes - 1); }
haptic(18);
track('question_vote', { action: wasVoted ? 'remove' : 'add', question_id: q.id });
q._pop = true;
saveVotes(votedIds);
if (!isCloudQueueEnabled()) saveQuestions(questions);
toast(pick(wasVoted ? 'buzon.voteRemoved' : 'buzon.voteAdded', wasVoted ? 'Voto retirado.' : 'Voto guardado.', wasVoted ? 'Vote removed.' : 'Vote saved.'));
} catch (error) {
toast(pick('buzon.cloudVoteError', 'No se pudo guardar tu voto. Intenta de nuevo.', 'Your vote could not be saved. Please try again.'));
console.warn('No se pudo guardar el voto en Supabase.', error);
} finally {
q._busy = false;
renderQueue();
renderRanking();
}
}
function renderQueue() {
var list = $('queue-list'); if (!list) return;
var preview = CFG.behavior.queuePreview || 3;
var total = questions.length;
var countEl = $('queue-count');
var headLine = countEl ? countEl.parentNode : null;
if (headLine) {
headLine.innerHTML = total === 0
? '<span class="queue-head-alt">' + esc(pick('buzon.queueHeadEmpty', 'Tu pregunta puede estrenar el buzón', 'Your question could be the first in the queue')) + '</span><span id="queue-count" hidden>0</span>'
: '<span class="queue-head-label">' + esc(pick('buzon.queueHeadNow', 'En la cola ahora', 'In the queue now')) + '</span><span class="queue-head-sep" aria-hidden="true">·</span><span id="queue-count">' + total + '</span>';
}
var emptyBox = $('queue-empty');
if (emptyBox) {
emptyBox.hidden = total !== 0;
if (total === 0) emptyBox.innerHTML = '<p>' + esc(pick('buzon.queueEmptyInvite', 'La comunidad está reuniendo sus mejores preguntas. Lanza la tuya y abre la cola del laboratorio.', 'The community is gathering its best questions. Send yours and open the lab queue.')) + '</p>';
}
list.innerHTML = '';
list.classList.toggle('queue--expanded', queueExpanded);
(queueExpanded ? questions : questions.slice(0, preview)).forEach(function (q) {
var li = document.createElement('li'); li.className = 'queue-item';
var voted = votedIds.indexOf(q.id) !== -1;
var vote = document.createElement('button');
vote.type = 'button';
vote.className = 'queue-vote' + (voted ? ' voted mark-' + (CFG.behavior.voteMark || 'tint') : '') + (q._pop ? ' pop' : '');
vote.setAttribute('aria-pressed', String(voted));
vote.disabled = !!q._busy;
vote.setAttribute('aria-label', pick('buzon.voteA11y', 'Votar por esta pregunta', 'Vote for this question') + ': ' + q.text + ' (' + q.votes + ')');
vote.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>';
vote.addEventListener('click', function () { toggleVote(q); });
var p = document.createElement('p'); p.textContent = q.text;
li.appendChild(vote); li.appendChild(p);
if (q.mine) {
var tagEl = document.createElement('span'); tagEl.className = 'queue-mine'; tagEl.textContent = pick('buzon.mineTag', 'tuya', 'yours');
var del = document.createElement('button');
del.type = 'button'; del.className = 'queue-del';
del.setAttribute('aria-label', t('a11y.deleteQuestion') + ': ' + q.text);
del.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2m-8 0l1 12h8l1-12"/></svg>';
del.addEventListener('click', function () {
var removed = q;
questions = questions.filter(function (x) { return x.id !== q.id; });
saveQuestions(questions); renderQueue(); renderRanking();
toast(t('toasts.questionRemoved'), t('toasts.undo'), function () { questions.unshift(removed); saveQuestions(questions); renderQueue(); renderRanking(); });
});
li.appendChild(tagEl); li.appendChild(del);
}
delete q._pop;
list.appendChild(li);
});
var old = $('queue-toggle'); if (old) old.remove();
if (total > preview) {
var btn = document.createElement('button');
btn.type = 'button'; btn.id = 'queue-toggle'; btn.className = 'btn btn-ghost btn-block queue-toggle';
btn.setAttribute('aria-expanded', String(queueExpanded));
btn.textContent = queueExpanded ? pick('buzon.less', 'Mostrar menos', 'Show fewer') : pick('buzon.more', 'Ver las demás preguntas ({n})', 'See the remaining {n} questions').replace('{n}', String(total - preview));
btn.addEventListener('click', function () { queueExpanded = !queueExpanded; renderQueue(); });
list.parentNode.insertBefore(btn, list.nextSibling);
}
}
function podiumSrc(rank) {
return assetUrl((CFG.mascot.podiumPattern || 'img/mascota-podio-{rank}.png').replace('{rank}', rank));
}
function closeSpeaking() {
document.querySelectorAll('.rank-hero.speaking').forEach(function (b) {
b.classList.remove('speaking'); b.setAttribute('aria-expanded', 'false');
});
}
function toggleSpeaking(btn) {
var wasOn = btn.classList.contains('speaking');
closeSpeaking();
if (!wasOn) { btn.classList.add('speaking'); btn.setAttribute('aria-expanded', 'true'); }
}
function renderRanking() {
var grid = document.querySelector('.buzon-grid'); if (!grid) return;
var wrap = $('buzon-rank');
if (!wrap) { wrap = document.createElement('section'); wrap.id = 'buzon-rank'; wrap.className = 'buzon-rank'; grid.appendChild(wrap); }
var top = questions.slice()
.sort(function (a, b) { return (b.votes - a.votes) || (a.id < b.id ? -1 : 1); })
.filter(function (q) { return q.votes > 0; })
.slice(0, 3);
wrap.hidden = top.length === 0;
if (!top.length) { wrap.innerHTML = ''; return; }
wrap.innerHTML = '<h4>' + esc(pick('buzon.rank', 'Las más votadas del multiverso', 'The multiverse’s most voted')) + '</h4><div class="podium">' + top.map(function (q, i) {
var voted = votedIds.indexOf(q.id) !== -1;
var say = pick('buzon.say' + (i + 1),
['¡Somos el número #1!', '¡Podemos remontar, no te desanimes!', '¡Con tu voto podemos subir!'][i],
['We’re number #1!', 'We can bounce back, don’t give up!', 'With your vote we can climb!'][i]);
return '<article class="rank-card rank-' + (i + 1) + '">' +
'<button type="button" class="rank-hero" data-rank="' + (i + 1) + '" aria-expanded="false" aria-label="' + esc(pick('buzon.sayA11y', 'Escuchar a Chispa', 'Hear Chispa')) + ': ' + esc(say) + '">' +
'<img class="rank-art" src="' + podiumSrc(i + 1) + '" alt="" width="512" height="512" decoding="async" loading="lazy">' +
'<span class="rank-bubble">' + esc(say) + '</span>' +
'</button>' +
'<p class="rank-q">' + esc(q.text) + '</p>' +
'<button type="button" class="queue-vote' + (voted ? ' voted mark-' + (CFG.behavior.voteMark || 'tint') : '') + '" data-vote="' + q.id + '" aria-pressed="' + voted + '" aria-label="' + esc(pick('buzon.voteA11y', 'Votar por esta pregunta', 'Vote for this question')) + ': ' + esc(q.text) + ' (' + q.votes + ')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg></button>' +
'</article>';
}).join('') + '</div>';
wrap.querySelectorAll('.rank-art').forEach(function (img) {
img.addEventListener('error', function () {
var b = img.closest('.rank-hero'); if (!b) return;
var s = document.createElement('span');
s.className = 'rank-medal'; s.textContent = b.getAttribute('data-rank');
b.insertBefore(s, img); img.remove();
});
});
wrap.querySelectorAll('[data-vote]').forEach(function (b) {
b.addEventListener('click', function () {
var q = questions.filter(function (x) { return x.id === b.getAttribute('data-vote'); })[0];
if (q) toggleVote(q);
});
});
}
function loadEmails() { try { return JSON.parse(localStorage.getItem(CFG.storage.emails) || '[]'); } catch (e) { return []; } }
function markSubscribed() {
var btn = $('newsletter-btn'); if (!btn) return;
btn.disabled = true; btn.textContent = t('cta.btnDone');
var st = $('newsletter-status'); if (st) { st.textContent = t('cta.statusOk'); st.classList.add('ok'); }
}
/* ---------- MASCOTA / STICKERS (PNG por convención) ---------- */
function assetUrl(p) {
p = String(p || '');
if (p.charAt(0) === '/' || p.startsWith('http') || p.startsWith('data:')) return p;
return ROOT + '/' + p;
}
function mascotSrc(pose) {
return assetUrl((CFG.mascot.filePattern || 'assets/img/mascota-{pose}.png').replace('{pose}', pose));
}
function setPose(sticker, pose) {
var img = sticker.querySelector('img.sticker-art');
if (img && pose) img.src = mascotSrc(pose);
}
function renderStickers() {
var M = CFG.mascot; if (!M || !M.stickers) return;
document.querySelectorAll('.sticker').forEach(function (s) { s.remove(); });
M.stickers.forEach(function (st) {
var host = document.querySelector(st.target); if (!host) return;
var el = document.createElement('div');
el.className = 'sticker sticker--' + (st.place || 'br') +
(st.bubblePlace && st.bubblePlace !== 'top' ? ' sticker--bubble-' + st.bubblePlace : '') +
(st.flip ? ' sticker--flip' : '') + ' reveal';
el.setAttribute('data-pose', st.pose);
el.setAttribute('data-hover', st.hover || st.pose);
el.setAttribute('aria-hidden', 'true');
var img = document.createElement('img');
img.className = 'sticker-art';
img.alt = '';
img.decoding = 'async';
img.loading = 'lazy';
img.width = 512; img.height = 512;
img.src = mascotSrc(st.pose);
img.addEventListener('error', function () { el.remove(); });
el.appendChild(img);
if (st.hover && st.hover !== st.pose) { var pre = new Image(); pre.src = mascotSrc(st.hover); }
if (st.bubble) {
var txt = t('mascot.' + st.bubble);
if (txt.indexOf('mascot.') !== 0) {
var b = document.createElement('p');
b.className = 'sticker-bubble';
b.textContent = txt;
el.appendChild(b);
}
}
host.appendChild(el);
});
}
/* ---------- PÁGINA LEGAL ---------- */
function legalBlockHtml(b) {
var h = b.h ? '<h2>' + esc(b.h) + '</h2>' : '';
var p = (b.p || []).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
var ul = (b.ul || []).length ? '<ul>' + b.ul.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '';
var tb = b.table ? '<div class="legal-table-wrap"><table class="legal-table"><thead><tr>' + b.table.head.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + b.table.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '';
return h + p + ul + tb;
}
function renderLegal() {
var m = $('legal-mount'); if (!m) return;
var L = content().legal || {};
var pg = (L.pages || {})[LEGAL_PAGE];
if (!pg) {
m.innerHTML = '<div class="container post-missing"><h1>' + esc(t('scenarios.emptyTitle')) + '</h1><a class="btn btn-primary" href="' + homeUrl() + '">' + esc(t('archive.back')) + '</a></div>';
return;
}
m.innerHTML =
'<header class="page-hero"><div class="container page-hero-inner">' +
'<p class="badge">' + esc(t('legal.badge')) + '</p>' +
'<h1>' + esc(pg.title) + '</h1>' +
'<p class="sub">' + esc(pg.desc || '') + '</p>' +
'<p class="more-hint">' + esc(t('legal.updated', { d: fmtDate(L.updated) })) + '</p>' +
'</div></header>' +
'<section class="archive-section"><div class="container"><div class="post-body article-content">' +
(pg.blocks || []).map(legalBlockHtml).join('') +
(LEGAL_PAGE === 'contacto' ? '<p><a class="btn btn-primary" href="mailto:' + esc(L.email) + '">' + esc(t('legal.writeBtn')) + '</a></p>' : '') +
'</div></div></section>';
}
/* ---------- CONSENTIMIENTO DE COOKIES ---------- */
var CONSENT_KEY = (CFG.storage && CFG.storage.consent) || 'qps_consent';
var consent = null;
function loadConsent() { try { consent = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null'); } catch (e) { consent = null; } return consent; }
function saveConsent(c) { consent = c; try { localStorage.setItem(CONSENT_KEY, JSON.stringify(c)); } catch (e) {} }
function allows(cat) { return !!(consent && consent[cat]); }
function loadAnalytics() {
var A = CFG.analytics || {};
if (!A.enabled || !A.measurementId || !allows('analytics') || document.getElementById('qps-gtag')) return;
var s = document.createElement('script');
s.id = 'qps-gtag'; s.async = true;
s.src = 'https://www.googletagmanager.com/gtag/js?id=' + A.measurementId;
document.head.appendChild(s);
window.dataLayer = window.dataLayer || [];
window.gtag = function () { window.dataLayer.push(arguments); };
window.gtag('js', new Date());
window.gtag('config', A.measurementId, { anonymize_ip: true });
}
function track(name, params) {
if (typeof window.gtag !== 'function') return;
try { window.gtag('event', name, params || {}); } catch (e) {}
}
function trackCardClick(e) {
if (!e.target || !e.target.closest) return;
var hit = e.target.closest('.card-hit');
if (hit) {
var card = hit.closest('.scenario-card'); if (!card) return;
var slug = card.getAttribute('data-slug') || '';
var title = hit.getAttribute('aria-label') || '';
var ctx = isArchive ? 'archive' : (card.closest('.post-related') ? 'related' : (card.closest('.scenario-deck') ? 'deck' : 'home'));
var sibs = Array.prototype.slice.call(card.parentElement.children).filter(function (c) {
return c.classList.contains('scenario-card') && c.style.display !== 'none';
});
track('card_click', {
article_slug: slug, article_title: title, card_context: ctx,
card_position: sibs.indexOf(card) + 1, transport_type: 'beacon'
});
return;
}
var feat = e.target.closest('.featured-card a[href]');
if (feat) {
var fm = (feat.getAttribute('href') || '').match(/\/escenarios\/([\w-]+)\/?/);
var fcard = feat.closest('.featured-card');
var ftitle = fcard && fcard.querySelector('.featured-title') ? fcard.querySelector('.featured-title').textContent : '';
track('card_click', {
article_slug: fm ? fm[1] : '', article_title: ftitle,
card_context: 'featured', card_position: 1, transport_type: 'beacon'
});
}
}
function applyConsent() { loadAnalytics(); renderAds(); }
function closeConsent() { var b = $('consent-banner'); if (b) b.remove(); }
function chooseConsent(all) {
saveConsent({ essential: true, analytics: all, ads: all, ts: Date.now() });
closeConsent(); applyConsent();
toast(all
? pick('legal.consentThanks', '✨ El universo te lo agradece.', '✨ The universe thanks you.')
: pick('legal.consentRespect', '🌌 El universo respeta tu decisión.', '🌌 The universe respects your choice.'));
}
function openConsent() {
closeConsent();
var el = document.createElement('div');
el.id = 'consent-banner'; el.className = 'consent';
el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', t('legal.consentTitle'));
el.innerHTML = '<div class="consent-inner">' +
'<a class="consent-copy-link" href="' + legalUrl('cookies') + '">' +
'<span class="consent-ico" aria-hidden="true">🍪</span>' +
'<span class="consent-copy-full">' + esc(pick('legal.consentShort', 'Usamos cookies propias y, con tu permiso, de medición y publicidad.', 'We use our own cookies and, with your permission, analytics and ads.')) + '</span>' +
'<span class="consent-copy-short">' + esc(pick('legal.consentTiny', 'Usamos cookies', 'We use cookies')) + '</span>' +
'</a>' +
'<a class="consent-link" href="' + legalUrl('cookies') + '">' + esc(t('legal.policy')) + '</a>' +
'<div class="consent-actions">' +
'<button class="btn btn-ghost" type="button" data-consent="essential"><span class="c-full">' + esc(t('legal.reject')) + '</span><span class="c-short">' + esc(pick('legal.rejectShort', 'Necesarias', 'Essential')) + '</span></button>' +
'<button class="btn btn-primary" type="button" data-consent="all"><span class="c-full">' + esc(t('legal.accept')) + '</span><span class="c-short">' + esc(pick('legal.acceptShort', 'Aceptar', 'Accept')) + '</span></button>' +
'</div></div>';
document.body.appendChild(el);
el.querySelectorAll('[data-consent]').forEach(function (b) {
b.addEventListener('click', function () { chooseConsent(b.getAttribute('data-consent') === 'all'); });
});
}
function initConsent() {
loadConsent();
var fb = document.querySelector('.footer-bottom');
if (fb && !$('consent-manage')) {
var mb = document.createElement('button');
mb.type = 'button'; mb.id = 'consent-manage'; mb.className = 'legal-link';
mb.textContent = t('legal.manage');
mb.addEventListener('click', openConsent);
fb.appendChild(mb);
}
if (consent) { applyConsent(); return; }
var t0 = Date.now(), shown = false, acc = 0, lastY = window.scrollY || 0, fallback = null;
function show() {
if (shown) return;
if (document.querySelector('.maint-overlay')) { if (fallback) clearInterval(fallback); return; }
shown = true;
openConsent();
window.removeEventListener('scroll', onScroll);
if (fallback) clearInterval(fallback);
}
function onScroll() {
var y = window.scrollY || 0;
acc += Math.abs(y - lastY); lastY = y;
if (Date.now() - t0 > 2000 && (y > 220 || acc > 700)) show();
}
window.addEventListener('scroll', onScroll, { passive: true });
fallback = setInterval(function () {
if (shown) { clearInterval(fallback); return; }
if (Date.now() - t0 > 25000) show();
}, 1000);
}
function renderAppChrome() {
if ($('app-tabbar')) return;
var tabbar = document.createElement('nav');
tabbar.className = 'app-tabbar'; tabbar.id = 'app-tabbar';
tabbar.setAttribute('aria-label', 'Secciones');
tabbar.innerHTML =
'<button type="button" class="app-tab" data-appview="inicio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/></svg><span data-i18n="app.tabArticles">Artículos</span></button>' +
'<button type="button" class="app-tab" data-appview="datos"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 14l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z"/></svg><span data-i18n="app.tabDatos">Datos</span></button>' +
'<button type="button" class="app-tab" data-appview="buzon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7z"/></svg><span data-i18n="app.tabBuzon">Buzón</span></button>' +
'<button type="button" class="app-tab" data-appview="unete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg><span data-i18n="app.tabUnete">Únete</span></button>' +
'<button type="button" class="app-tab" id="app-settings-tab" aria-label="Ajustes"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34 1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87 1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1z"/></svg><span data-i18n="app.tabSettings">Ajustes</span></button>';
var toastNode = $('toast');
if (toastNode) document.body.insertBefore(tabbar, toastNode); else document.body.appendChild(tabbar);
var scrim = document.createElement('div');
scrim.className = 'app-sheet-scrim'; scrim.id = 'app-sheet-scrim'; scrim.hidden = true;
var sheet = document.createElement('div');
sheet.className = 'app-sheet'; sheet.id = 'app-sheet'; sheet.hidden = true;
sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', 'Ajustes');
sheet.innerHTML =
'<div class="app-sheet-grab" aria-hidden="true"></div>' +
'<div class="app-sheet-head"><h2 data-i18n="app.sheetTitle">Ajustes</h2>' +
'<button type="button" class="icon-btn" id="app-sheet-close" aria-label="Cerrar ajustes"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
'<div class="app-sheet-body">' +
'<button type="button" class="app-sheet-row" id="app-lang"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg><span data-i18n="app.langLabel">Idioma</span><strong id="app-lang-current">ES</strong></button>' +
'<div class="app-sheet-group"><h3 data-i18n="app.groupExplore">Explorar</h3><nav class="app-sheet-links" aria-label="Explorar">' +
'<a href="' + archiveUrl() + '" data-i18n="archive.navArchive">Archivo</a>' +
'<a href="' + datosUrl() + '" data-i18n="footer.datos">Datos curiosos</a>' +
'<a href="' + thanksUrl() + '" data-i18n="footer.thanks">Agradecimientos</a>' +
'</nav></div>' +
'<div class="app-sheet-group"><h3 data-i18n="app.groupLegal">Legal</h3><nav class="app-sheet-links" aria-label="Legal">' +
'<a href="' + legalUrl('privacidad') + '" data-i18n="footer.privacy">Privacidad</a>' +
'<a href="' + legalUrl('cookies') + '" data-i18n="footer.cookies">Cookies</a>' +
'<a href="' + legalUrl('terminos') + '" data-i18n="footer.terms">Términos</a>' +
'<a href="' + legalUrl('contacto') + '" data-i18n="footer.contact">Contacto</a>' +
'</nav></div>' +
'<button type="button" class="app-sheet-row" id="app-install" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span data-i18n="pwa.install">Instalar app</span></button>' +
'<button type="button" class="app-sheet-row" id="app-repair"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg><span>Reparar carga</span></button>' +
'<button type="button" class="app-sheet-row" id="app-consent"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01"/><path d="M16 15.5v.01"/><path d="M12 12v.01"/><path d="M11 17v.01"/><path d="M7 14v.01"/></svg><span data-i18n="legal.manage">Preferencias de cookies</span></button>' +
'</div>';
document.body.appendChild(scrim);
document.body.appendChild(sheet);
if (!isHome) {
var main = document.querySelector('main');
if (main && !main.querySelector('.app-brandbar')) {
var bb = document.createElement('div');
bb.className = 'app-brandbar';
var logoSrcBar = CFG.brand.logo || 'img/logos/logo-decuriosos.png';
if (logoSrcBar.charAt(0) !== '/' && !logoSrcBar.startsWith('http') && !logoSrcBar.startsWith('data:')) {
logoSrcBar = ROOT + '/' + logoSrcBar;
}
bb.innerHTML = '<img class="app-brandbar-logo" src="' + esc(logoSrcBar) + '" alt="' + esc(CFG.brand.name) + '">';
main.insertBefore(bb, main.firstChild);
}
}
var active = initialAppView();
tabbar.querySelectorAll('.app-tab[data-appview]').forEach(function (b) {
b.classList.toggle('active', b.getAttribute('data-appview') === active);
});
glueAppTabbar();
}
function glueAppTabbar() {
var bar = $('app-tabbar');
if (!bar) return;
var vv = window.visualViewport;
var raf = 0;
function keyboardOpen() {
var el = document.activeElement;
if (!el) return false;
var tag = el.tagName;
return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}
function apply() {
raf = 0;
var offset = 0;
if (vv && keyboardOpen()) offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
bar.style.bottom = offset ? offset + 'px' : '';
bar.style.setProperty('--glue', offset + 'px');
}
function schedule() { if (!raf) raf = requestAnimationFrame(apply); }
if (vv) { vv.addEventListener('resize', schedule); vv.addEventListener('scroll', schedule); }
window.addEventListener('resize', schedule);
document.addEventListener('focusin', schedule);
document.addEventListener('focusout', function () { setTimeout(schedule, 80); });
apply();
}
function initTabbarAutoHide() {
var bar = $('app-tabbar');
if (!bar) return;
var ticking = false;
var hidden = false;
function nearBottom() {
return window.innerHeight + (window.scrollY || 0) >= document.documentElement.scrollHeight - 96;
}
function update() {
ticking = false;
var y = window.scrollY || 0;
if (!hidden && y > 140 && !nearBottom()) {
hidden = true;
bar.classList.add('is-hidden');
} else if (hidden && (y < 80 || nearBottom())) {
hidden = false;
bar.classList.remove('is-hidden');
}
BODY.classList.toggle('tabbar-hidden', hidden);
}
window.addEventListener('scroll', function () {
if (!ticking) { ticking = true; requestAnimationFrame(update); }
}, { passive: true });
window.addEventListener('resize', update);
update();
}
/* ---------- MODO MANTENIMIENTO: primeiro paint sin loader, sin scroll ---------- */
var maintResolve;
var maintGate = new Promise(function (r) { maintResolve = r; });
var MAINT_CACHE_KEY = 'qps_maint_state_v1';
function maintCacheRead() { try { return JSON.parse(localStorage.getItem(MAINT_CACHE_KEY) || 'null'); } catch (e) { return null; } }
function maintCacheWrite(on, msg) { try { localStorage.setItem(MAINT_CACHE_KEY, JSON.stringify({ on: !!on, msg: msg || null, ts: Date.now() })); } catch (e) {} }
function maintBypass() { try { return localStorage.getItem('qps_maint_bypass') === '1' || /[?&]mant=off/.test(location.search); } catch (e) { return false; } }
function lockMaintenanceScroll() {
var y = window.scrollY || 0;
document.documentElement.classList.add('maint-locked');
var b = document.body;
b.setAttribute('data-maint-y', String(y));
b.style.position = 'fixed';
b.style.top = (-y) + 'px';
b.style.left = '0'; b.style.right = '0'; b.style.width = '100%';
b.style.overflow = 'hidden';
}
function showMaintenance(msg) {
if (document.querySelector('.maint-overlay')) return;
document.documentElement.setAttribute('data-maintenance', 'on');
lockMaintenanceScroll();
var ld = document.querySelector('.site-loader'); if (ld) ld.remove();
var src = 'img/logos/mantenimiento-sitio.png';
if (src.charAt(0) !== '/' && !src.startsWith('http') && !src.startsWith('data:')) src = ROOT + '/' + src;
var m = document.createElement('div');
m.className = 'maint-overlay';
m.setAttribute('role', 'alert');
var img = document.createElement('img');
img.className = 'maint-art';
img.src = src;
img.alt = msg || 'Estamos en mantenimiento. Volvemos en un momento.';
img.addEventListener('error', function () {
m.innerHTML = '<div class="maint-card"><h1>🛠️ En mantenimiento</h1><p>' +
esc(msg || 'Estamos ajustando tuercas en el laboratorio. Volvemos en unos minutos.') + '</p></div>';
});
m.appendChild(img);
m.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
m.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
document.body.appendChild(m);
var mr = document.createElement('meta');
mr.name = 'robots'; mr.content = 'noindex,nofollow';
document.head.appendChild(mr);
}
async function checkMaintenance() {
var sb = CFG.supabase || {};
if (maintBypass() || !sb.enabled || !sb.url || !window.fetch) { maintResolve('off'); return; }
var decision = 'off', msg = null;
try {
var u = new URL('/rest/v1/site_settings', sb.url);
u.searchParams.set('select', 'value');
u.searchParams.set('key', 'eq.maintenance');
var ctrl = ('AbortController' in window) ? new AbortController() : null;
var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 1200);
var r = await fetch(u, { headers: { apikey: sb.publishableKey }, signal: ctrl ? ctrl.signal : undefined });
clearTimeout(to);
if (r.ok) {
var rows = await r.json();
var val = rows && rows[0] && rows[0].value;
if (val && val.on) { decision = 'on'; msg = val.msg; }
}
} catch (e) {}
maintCacheWrite(decision === 'on', msg);
if (decision === 'on') { showMaintenance(msg); }
else if (document.querySelector('.maint-overlay')) { location.reload(); return; }
maintResolve(decision);
}
/* ---------- INSTALACIÓN PWA ---------- */
var deferredInstall = null;
function isStandalone() {
return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}
function isIOS() {
return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function paintInstallEntries() {
var show = !isStandalone();
var row = $('app-install'); if (row) row.hidden = !show;
var hb = $('install-btn'); if (hb) hb.hidden = !show;
}
window.addEventListener('beforeinstallprompt', function (e) {
e.preventDefault();
deferredInstall = e;
paintInstallEntries();
});
window.addEventListener('appinstalled', function () {
deferredInstall = null;
paintInstallEntries();
toast(t('pwa.installed'));
track('app_install', { platform: isIOS() ? 'ios' : 'other' });
});
function closeInstallHelp() { var el = $('install-help'); if (el) el.remove(); }
function openInstallHelp() {
closeInstallHelp();
var ios = isIOS();
var el = document.createElement('div');
el.id = 'install-help'; el.className = 'install-help';
el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('pwa.helpTitle'));
var steps = ios
? [t('pwa.helpIos1'), t('pwa.helpIos2'), t('pwa.helpIos3')]
: [t('pwa.helpOther1'), t('pwa.helpOther2'), t('pwa.helpOther3')];
el.innerHTML = '<div class="install-help-card">' +
'<button type="button" class="install-help-close" aria-label="✕">✕</button>' +
'<h3>📲 ' + esc(t('pwa.helpTitle')) + '</h3>' +
'<ol>' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
'<p class="install-help-note">' + esc(t('pwa.helpNote')) + '</p>' +
'</div>';
document.body.appendChild(el);
el.querySelector('.install-help-close').addEventListener('click', closeInstallHelp);
el.addEventListener('click', function (ev) { if (ev.target === el) closeInstallHelp(); });
}
async function installApp() {
if (isStandalone()) { toast(t('pwa.already')); return; }
if (deferredInstall) {
deferredInstall.prompt();
var choice = await deferredInstall.userChoice;
deferredInstall = null;
paintInstallEntries();
return;
}
openInstallHelp();
}
/* ---------- SEO POR PÁGINA ---------- */
function seoTrim(s, n) {
s = String(s || '').replace(/\s+/g, ' ').trim();
if (s.length <= n) return s;
var cut = s.slice(0, n);
var i = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
return (i > n * 0.5 ? cut.slice(0, i + 1) : cut.slice(0, n - 1).trim() + '…');
}
function applySeo() {
if (!isArticle || !CURRENT) return;
var c = (lang === 'en' && CURRENT.en) ? CURRENT.en : CURRENT.es;
if (!c) return;
var brand = CFG.brand.name;
var ovT = lang === 'en' ? (CURRENT.seo_title_en || '') : (CURRENT.seo_title_es || '');
var ovD = lang === 'en' ? (CURRENT.seo_desc_en || '') : (CURRENT.seo_desc_es || '');
var base = ovT || c.title || brand;
var title = ovT ? seoTrim(base, 60) : (base.length <= 45 ? base + ' | ' + brand : seoTrim(base, 60));
var desc = seoTrim(ovD || c.excerpt || c.hook || '', 155);
document.title = title;
var m = document.querySelector('meta[name="description"]'); if (m) m.setAttribute('content', desc);
var ot = document.querySelector('meta[property="og:title"]'); if (ot) ot.setAttribute('content', title);
var od = document.querySelector('meta[property="og:description"]'); if (od) od.setAttribute('content', desc);
var tt = document.querySelector('meta[name="twitter:title"]'); if (tt) tt.setAttribute('content', title);
var td = document.querySelector('meta[name="twitter:description"]'); if (td) td.setAttribute('content', desc);
}
/* ---------- RENDER GLOBAL ---------- */
var booted = false;
function renderAll() {
applyTheme();
renderStats(); renderTrust(); renderPain(); renderBento(); renderSteps();
renderDatos(); renderSupport(); renderFaq(); renderAds(); renderFeatured(); renderMoreRow();
renderChips(); renderCards();
if (isArticle) renderArticle();
if (isArticle) injectAudio();
if (isArticle) repairPostLayout();
if (isLegal) renderLegal();
if (isThanks) renderThanks();
if (isDatos) renderDatosPage();
renderStickers();
applyStatic();
applySeo();
if (questions) { renderQueue(); renderRanking(); refreshQuestionLimit(); }
if ($('newsletter-btn')) {
var btn = $('newsletter-btn'); btn.disabled = false; btn.textContent = t('cta.btn');
var st = $('newsletter-status'); if (st) { st.textContent = ''; st.classList.remove('ok'); }
}
initReveals(booted);
booted = true;
}

function turnAnim(card){
if (!card) return;
card.classList.remove('is-turning');
void card.offsetWidth;
card.classList.add('is-turning');
}
/* ---------- EVENTOS ---------- */
function bindEvents() {
var header = $('site-header');
var parallaxEls = CFG.features.parallax ? document.querySelectorAll('[data-parallax]') : [];
var ticking = false;
function onScroll() {
if (ticking) return;
ticking = true;
requestAnimationFrame(function () {
var y = window.scrollY || 0;
if (header) header.classList.toggle('scrolled', y > 8);
if (!reduced && y < 1000) parallaxEls.forEach(function (el) { el.style.setProperty('--py', (y * parseFloat(el.getAttribute('data-parallax'))) + 'px'); });
if (isArticle) updateProgress();
ticking = false;
});
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', function () { if (isArticle) updateProgress(); }, { passive: true });
onScroll();
document.addEventListener('click', trackCardClick);
if ('IntersectionObserver' in window && !isArticle) {
var spy = new IntersectionObserver(function (entries) {
entries.forEach(function (en) {
if (en.isIntersecting) document.querySelectorAll('[data-spy]').forEach(function (l) { l.classList.toggle('active', l.getAttribute('data-spy') === en.target.id); });
});
}, { rootMargin: '-40% 0px -55% 0px' });
['escenarios', 'como-funciona', 'comunidad', 'faq'].forEach(function (id) { var s = $(id); if (s) spy.observe(s); });
}
var menuBtn = $('menu-button'), mobileMenu = $('mobile-menu');
function setMenu(open) {
if (!menuBtn || !mobileMenu) return;
mobileMenu.classList.toggle('open', open);
menuBtn.setAttribute('aria-expanded', String(open));
menuBtn.setAttribute('aria-label', t(open ? 'a11y.menuClose' : 'a11y.menuOpen'));
$('menu-icon-open').style.display = open ? 'none' : 'block';
$('menu-icon-close').style.display = open ? 'block' : 'none';
}
if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!mobileMenu.classList.contains('open')); });
document.querySelectorAll('[data-close-menu]').forEach(function (l) { l.addEventListener('click', function () { setMenu(false); }); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (mobileMenu && mobileMenu.classList.contains('open')) { setMenu(false); if (menuBtn) menuBtn.focus(); } closeSpeaking(); closeSheet(); } });
var si = $('search-input');
if (si) si.addEventListener('input', function (e) { query = e.target.value.trim(); applyFilter(); });
var sf = $('search-form');
if (sf) sf.addEventListener('submit', function (e) {
e.preventDefault(); applyFilter();
var g = $('scenario-grid'); if (g) g.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
});
var cf = $('clear-filters');
if (cf) cf.addEventListener('click', function () {
query = ''; tag = 'all'; if (si) si.value = '';
renderChips(); applyFilter(); toast(t('toasts.filtersCleared'));
});
var rh = $('random-hero'); if (rh) rh.addEventListener('click', randomArticle);
document.addEventListener('click', function (e) {
var s = e.target.closest ? e.target.closest('[data-social]') : null;
if (!s) { hideSocialSoon(); return; }
var url = (CFG.brand.social || {})[s.getAttribute('data-social')];
if (url && url !== '#') { hideSocialSoon(); return; }
e.preventDefault();
showSocialSoon(s);
});
function stickerFrom(e) { return e.target && e.target.closest ? e.target.closest('.sticker') : null; }
function withinSticker(node, s) { return !!(node && s && (node === s || s.contains(node))); }
document.addEventListener('mouseover', function (e) {
var s = stickerFrom(e);
if (!s || withinSticker(e.relatedTarget, s)) return;
setPose(s, s.getAttribute('data-hover'));
});
document.addEventListener('mouseout', function (e) {
var s = stickerFrom(e);
if (!s || withinSticker(e.relatedTarget, s)) return;
setPose(s, s.getAttribute('data-pose'));
});
document.addEventListener('click', function (e) {
if (!e.target.closest) return;
if (e.target.closest('#post-share')) shareCurrent();
if (e.target.closest('#post-random')) randomArticle();
var hero = e.target.closest('.rank-hero');
if (hero) { toggleSpeaking(hero); return; }
closeSpeaking();
});
var qForm = $('question-form');
if (qForm) {
var qInput = $('question-input'), qCount = $('char-count');
qInput.maxLength = CFG.behavior.questionMax;
qInput.addEventListener('input', function () {
var n = qInput.value.length;
qCount.textContent = n + ' / ' + CFG.behavior.questionMax;
qCount.classList.toggle('warn', n > CFG.behavior.questionMax - 20);
});
qForm.addEventListener('submit', async function (e) {
e.preventDefault();
var text = qInput.value.trim(); if (!text) { qInput.focus(); return; }
if (text.indexOf('?') === -1 && text.indexOf('¿') === -1) text = t('buzon.autoPrefix') + text.replace(/[.!?]+$/, '') + '?';
if (questions.some(function (q) { return normalize(q.text) === normalize(text); })) {
toast(pick('buzon.dupToast', 'Esa pregunta ya está en la cola del laboratorio.', 'That question is already in the lab queue.'));
qInput.focus(); return;
}
if (myRecentQuestions().length >= (CFG.behavior.questionLimit || 1)) {
toast(pick('buzon.limitToast', '📮 Cupo semanal usado: vuelve en {t}.', '📮 Weekly quota used: back in {t}.').replace('{t}', fmtLeft(nextUnlockMs())));
refreshQuestionLimit(); qInput.focus(); return;
}
if (isCloudQueueEnabled()) {
var submitButton = qForm.querySelector('button[type="submit"]');
submitButton.disabled = true;
try {
await submitSharedQuestion(text);
refreshQuestionLimit();
e.target.reset();
qCount.textContent = '0 / ' + CFG.behavior.questionMax; qCount.classList.remove('warn');
toast(pick('buzon.questionPending', 'Pregunta enviada para revisión. Aparecerá en la cola cuando la aprobemos.', 'Question sent for review. It will appear in the queue after approval.'));
} catch (error) {
toast(pick('buzon.cloudSubmitError', 'No se pudo enviar la pregunta. Intenta de nuevo.', 'Your question could not be sent. Please try again.'));
console.warn('No se pudo enviar la pregunta a Supabase.', error);
} finally { submitButton.disabled = false; }
return;
}
questions.unshift({ id: 'q' + Date.now(), text: text, votes: 0, mine: true });
saveQuestions(questions); renderQueue(); renderRanking(); refreshQuestionLimit(); e.target.reset();
qCount.textContent = '0 / ' + CFG.behavior.questionMax; qCount.classList.remove('warn');
toast(t('toasts.questionAdded'));
});
}
var nForm = $('newsletter-form');
if (nForm) nForm.addEventListener('submit', async function (e) {
e.preventDefault();
var input = $('newsletter-email'), st = $('newsletter-status');
var email = input.value.trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { st.textContent = t('cta.statusInvalid'); st.classList.remove('ok'); input.focus(); return; }
var list = loadEmails();
if (list.indexOf(email) !== -1) {
st.textContent = t('cta.statusDup'); st.classList.add('ok');
toast(t('toasts.already'));
return;
}
if (isCloudQueueEnabled()) {
var btn = $('newsletter-btn');
if (btn) btn.disabled = true;
try {
var res = await queueApiRequest('newsletter_subscribers', {
method: 'POST',
headers: { Prefer: 'return=minimal' },
body: JSON.stringify({ email: email })
});
if (!res.ok && res.status !== 409) throw new Error('HTTP ' + res.status);
} catch (err) {
console.warn('No se pudo guardar la suscripción en Supabase; se conserva en local.', err);
} finally { if (btn) btn.disabled = false; }
}
list.push(email);
try { localStorage.setItem(CFG.storage.emails, JSON.stringify(list)); } catch (err) {}
markSubscribed(); toast(t('toasts.subscribed'));
track('newsletter_signup', { source: isCloudQueueEnabled() ? 'cloud' : 'local' });
});
function toggleLang() {
lang = lang === 'es' ? 'en' : 'es';
try { localStorage.setItem(CFG.storage.lang, lang); } catch (e) {}
renderAll();
toast(t('toasts.langChanged'));
}
var lb = $('lang-btn');
if (lb) lb.addEventListener('click', toggleLang);
var appLang = $('app-lang');
if (appLang) appLang.addEventListener('click', function () { closeSheet(); toggleLang(); });
document.addEventListener('click', function (e) {
var card = e.target.closest('.dato-card');
if (!card) return;
if (e.target.closest('a')) return;
if (Date.now() - lastCarouselDragEnd < 250) return;
var deck = card.closest('.dato-deck');
if (deck) {
if (!card.classList.contains('is-center')) {
var cards = Array.prototype.slice.call(deck.querySelectorAll('.dato-card'));
deck._go(cards.indexOf(card));
return;
}
}
haptic(14);
card.classList.toggle('flipped');
turnAnim(card);
card.setAttribute('aria-expanded', String(card.classList.contains('flipped')));
track('dato_flip', { dato_id: card.getAttribute('data-dato'), flipped: card.classList.contains('flipped') });
});
document.addEventListener('keydown', function (e) {
if (e.key !== 'Enter' && e.key !== ' ') return;
var card = e.target.closest('.dato-card');
if (!card) return;
if (card.closest('.dato-deck') && !card.classList.contains('is-center')) return;
if (card.closest('.datos-flow-stage') && !card.classList.contains('is-center')) return;
e.preventDefault();
card.classList.toggle('flipped');
turnAnim(card);
card.setAttribute('aria-expanded', String(card.classList.contains('flipped')));
track('dato_flip', { dato_id: card.getAttribute('data-dato'), flipped: card.classList.contains('flipped') });
});
document.addEventListener('click', function (e) {
var card = e.target.closest('.scenario-deck .scenario-card');
if (!card || card.classList.contains('is-center')) return;
e.preventDefault();
var idx = scenarioVisible().indexOf(card);
if (idx !== -1) { scenActive = idx; paintScenarioDeck(); }
});
var scenTouch = null;
document.addEventListener('touchstart', function (e) {
if (!e.target.closest('.scenario-deck')) return;
scenTouch = e.touches[0].clientX;
}, { passive: true });
document.addEventListener('touchend', function (e) {
if (scenTouch === null) return;
var dx = e.changedTouches[0].clientX - scenTouch;
scenTouch = null;
var deckEl = e.target.closest ? e.target.closest('.scenario-deck') : null;
if (!deckEl || Math.abs(dx) <= 40) return;
var n = scenarioVisible().length;
if (!n) return;
var next = (scenActive + (dx < 0 ? 1 : -1) + n) % n;
if (next !== scenActive) { scenActive = next; paintScenarioDeck(); lastCarouselDragEnd = Date.now(); }
}, { passive: true });
document.querySelectorAll('.app-tab[data-appview]').forEach(function (b) {
b.addEventListener('click', function () {
var v = b.getAttribute('data-appview');
if (isHome) { setAppView(v); return; }
location.href = homeUrl(HOME_VIEW_HASH[v] || '#inicio');
});
});
document.addEventListener('click', function (e) {
if (!isHome || !isMobileApp() || !e.target.closest) return;
var a = e.target.closest('a[href*="#"]');
if (!a) return;
var m = (a.getAttribute('href') || '').match(/#([\w-]+)$/);
if (!m) return;
var key = '#' + m[1];
var view = APP_HASH_VIEW[key];
if (!view) return;
if (BODY.getAttribute('data-appview') === view) return; /* mismo view: deja el salto nativo */
e.preventDefault();
setAppView(view, key);
if (mobileMenu && mobileMenu.classList.contains('open')) setMenu(false);
});
var sheet = $('app-sheet'), sheetScrim = $('app-sheet-scrim');
function openSheet() {
if (!sheet) return;
sheet.hidden = false; sheetScrim.hidden = false;
requestAnimationFrame(function () { sheet.classList.add('is-open'); sheetScrim.classList.add('is-open'); });
BODY.classList.add('locked');
}
function closeSheet() {
if (!sheet) return;
if (sheet.hidden) { BODY.classList.remove('locked'); return; }
sheet.classList.remove('is-open'); sheetScrim.classList.remove('is-open');
setTimeout(function () {
sheet.hidden = true; sheetScrim.hidden = true;
BODY.classList.remove('locked');
}, 300);
}
var settingsTab = $('app-settings-tab');
if (settingsTab) settingsTab.addEventListener('click', openSheet);
var sheetClose = $('app-sheet-close');
if (sheetClose) sheetClose.addEventListener('click', closeSheet);
if (sheetScrim) sheetScrim.addEventListener('click', closeSheet);
var appConsent = $('app-consent');
if (appConsent) appConsent.addEventListener('click', function () { closeSheet(); openConsent(); });
var appInstall = $('app-install');
if (appInstall) appInstall.addEventListener('click', function () { closeSheet(); installApp(); });
var appRepair = $('app-repair');
if (appRepair) appRepair.addEventListener('click', function () { closeSheet(); repairLoad(); });
var headInstall = $('install-btn');
if (headInstall) headInstall.addEventListener('click', function () { installApp(); });
if (sheet) sheet.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeSheet); });
(function initSheetSwipe() {
if (!sheet) return;
var sY = null, sX = null, dragging = false;
sheet.addEventListener('touchstart', function (e) {
if (sheet.hidden || e.touches.length !== 1) return;
var body = sheet.querySelector('.app-sheet-body');
if (body && body.scrollTop > 0) return;
sY = e.touches[0].clientY; sX = e.touches[0].clientX; dragging = false;
}, { passive: true });
sheet.addEventListener('touchmove', function (e) {
if (sY === null) return;
var dy = e.touches[0].clientY - sY, dx = e.touches[0].clientX - sX;
if (!dragging) {
if (dy > 8 && Math.abs(dy) > Math.abs(dx)) dragging = true;
else if (Math.abs(dx) > Math.abs(dy)) { sY = null; return; }
else return;
}
e.preventDefault();
sheet.style.transition = 'none';
sheet.style.transform = 'translateY(' + dy + 'px)';
}, { passive: false });
sheet.addEventListener('touchend', function () {
if (sY === null) return;
var dy = parseFloat((sheet.style.transform || '').replace('translateY(', '')) || 0;
sheet.style.transition = ''; sheet.style.transform = '';
if (dragging && dy > 110) closeSheet();
sY = null; dragging = false;
}, { passive: true });
})();
document.addEventListener('click', function (e) {
var bb = e.target.closest('.app-brandbar');
if (!bb) return;
e.preventDefault();
if (isHome) setAppView('inicio');
else location.href = homeUrl();
});
var chipRow = $('chip-row');
if (chipRow) {
chipRow.addEventListener('wheel', function (e) {
if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { chipRow.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });
window.addEventListener('resize', updateChipScroll);
}
}
/* ---------- REPARACIÓN DE CARGA (cachés/SW obsoletos) ---------- */
function repairLoad() {
var jobs = [];
if (window.caches) jobs.push(caches.keys().then(function (ks) {
return Promise.all(ks.map(function (k) { return caches.delete(k); }));
}).catch(function () {}));
if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
return Promise.all(rs.map(function (r) { return r.unregister(); }));
}).catch(function () {}));
Promise.all(jobs).then(function () { location.reload(); }, function () { location.reload(); });
}
function showLoadRescue() {
if ($('load-rescue')) return;
var el = document.createElement('div');
el.id = 'load-rescue'; el.className = 'load-rescue';
el.setAttribute('role', 'alert');
el.innerHTML =
'<div class="load-rescue-card">' +
'<strong>🧰 La carga se quedó a medias</strong>' +
'<p>Puede haber quedado una versión antigua guardada en este dispositivo. Repáralo en un toque, sin borrar nada más.</p>' +
'<div class="load-rescue-actions">' +
'<button type="button" class="btn btn-primary" data-rescue="repair">Reparar y recargar</button>' +
'<button type="button" class="btn btn-ghost" data-rescue="retry">Solo recargar</button>' +
'</div></div>';
document.body.appendChild(el);
el.querySelector('[data-rescue="repair"]').addEventListener('click', repairLoad);
el.querySelector('[data-rescue="retry"]').addEventListener('click', function () { location.reload(); });
}
function initLoadRescue() {
if (!isHome) return;
setTimeout(function () {
var grid = $('scenario-grid');
if (grid && grid.querySelector('.skeleton')) showLoadRescue();
}, 6000);
}
/* ---------- LOADER DE ARRANQUE ---------- */
function initLoader() {
if (reduced || CFG.features.loader === false) return;
var logoSrcLoader = CFG.brand.logo || 'img/logos/logo-decuriosos.png';
if (logoSrcLoader.charAt(0) !== '/' && !logoSrcLoader.startsWith('http') && !logoSrcLoader.startsWith('data:')) {
logoSrcLoader = ROOT + '/' + logoSrcLoader;
}
var el = document.createElement('div');
el.className = 'site-loader'; el.setAttribute('aria-hidden', 'true');
el.innerHTML = '<div class="site-loader-inner">' +
'<img class="site-loader-logo" src="' + logoSrcLoader + '" alt="">' +
'<div class="site-loader-dots"><span></span><span></span><span></span></div></div>';
document.body.insertBefore(el, document.body.firstChild);
BODY.classList.add('qps-loading');
var t0 = performance.now(), done = false;
function finish() {
if (done) return; done = true;
maintGate.then(function () {
var wait = Math.max(0, 650 - (performance.now() - t0));
setTimeout(function () {
el.classList.add('is-done');
BODY.classList.remove('qps-loading');
setTimeout(function () { el.remove(); }, 500);
}, wait);
});
}
if (document.readyState === 'complete') finish();
else window.addEventListener('load', finish);
setTimeout(finish, 2600);
}
/* ---------- TRANSICIÓN DE SALIDA (respaldo sin View Transitions) ---------- */
function initPageFade() {
if (reduced || CFG.features.pageFade === false) return;
if (!BODY.classList.contains('qps-loading')) BODY.classList.add('page-enter');
requestAnimationFrame(function () {
requestAnimationFrame(function () { BODY.classList.remove('page-enter'); });
});
if (document.startViewTransition) return; /* Chrome/Edge usan el crossfade nativo */
document.addEventListener('click', function (e) {
if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
var a = e.target.closest ? e.target.closest('a[href]') : null;
if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
var href = a.getAttribute('href') || '';
if (!href || href.charAt(0) === '#') return;
var url; try { url = new URL(a.href, location.href); } catch (err) { return; }
if (url.origin !== location.origin) return;
if (url.pathname === location.pathname && url.hash) return; /* ancla del mismo documento */
e.preventDefault();
BODY.classList.add('page-leave');
setTimeout(function () { location.href = a.href; }, 240);
});
window.addEventListener('pageshow', function (ev) {
if (ev.persisted) BODY.classList.remove('page-leave', 'page-enter');
});
}
/* ---------- FONDO VIVO: auroras + chispas + constelaciones + fugaz + glifos ---------- */
function initSparks() {
if (reduced || (CFG.features && CFG.features.sparks === false) || !window.requestAnimationFrame) return;
if (!document.querySelector('.bg-aurora')) {
var au = document.createElement('div');
au.className = 'bg-aurora';
au.setAttribute('aria-hidden', 'true');
au.innerHTML = '<span></span><span></span><span></span>';
document.body.insertBefore(au, document.body.firstChild);
}
var cv = document.createElement('canvas');
cv.id = 'bg-sparks';
cv.setAttribute('aria-hidden', 'true');
document.body.insertBefore(cv, document.body.firstChild);
var ctx = cv.getContext('2d');
if (!ctx) { cv.remove(); return; }
var palette = ['#8B5CF6', '#22D3EE', '#F472B6', '#C4B5FD'];
var glyphs = ['¿', '?', '¿?'];
var parts = [], floats = [], shoot = null;
var t = 0, nextShoot = 420 + Math.random() * 240;
function spark(fromBottom) {
var x = Math.random() * innerWidth;
return {
x: x, dx: x, da: 0,
y: fromBottom ? innerHeight + 8 : Math.random() * innerHeight,
r: 0.8 + Math.random() * 1.6,
vy: 0.12 + Math.random() * 0.28,
sway: 8 + Math.random() * 18,
ph: Math.random() * Math.PI * 2,
sp: 0.004 + Math.random() * 0.008,
tw: 0.5 + Math.random() * 1.5,
c: palette[(Math.random() * palette.length) | 0],
a: 0.18 + Math.random() * 0.35
};
}
function floatGlyph() {
return {
x: Math.random() * innerWidth,
y: Math.random() * innerHeight,
vy: -(0.05 + Math.random() * 0.10),
vx: (Math.random() - 0.5) * 0.08,
size: 26 + Math.random() * 46,
rot: (Math.random() - 0.5) * 0.5,
vr: (Math.random() - 0.5) * 0.0012,
a: 0.035 + Math.random() * 0.045,
ch: glyphs[(Math.random() * glyphs.length) | 0]
};
}
function resize() {
var dpr = Math.min(window.devicePixelRatio || 1, 2);
cv.width = Math.round(innerWidth * dpr);
cv.height = Math.round(innerHeight * dpr);
cv.style.width = innerWidth + 'px';
cv.style.height = innerHeight + 'px';
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
var target = LITE ? Math.min(24, Math.round((innerWidth * innerHeight) / 46000)) : Math.min(56, Math.round((innerWidth * innerHeight) / 26000));
while (parts.length < target) parts.push(spark(false));
parts.length = target;
var gTarget = LITE ? 0 : Math.min(7, Math.max(3, Math.round(innerWidth / 320)));
while (floats.length < gTarget) floats.push(floatGlyph());
floats.length = gTarget;
}
function drawGlyphs() {
ctx.font = '700 32px ' + (CFG.theme.fontDisplay || "'Space Grotesk', sans-serif");
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillStyle = '#6D28D9';
for (var i = 0; i < floats.length; i++) {
var g = floats[i];
g.x += g.vx; g.y += g.vy; g.rot += g.vr;
if (g.y < -80) { g.y = innerHeight + 60; g.x = Math.random() * innerWidth; }
if (g.x < -80) g.x = innerWidth + 60;
if (g.x > innerWidth + 80) g.x = -60;
ctx.save();
ctx.translate(g.x, g.y);
ctx.rotate(g.rot);
ctx.globalAlpha = g.a;
ctx.font = '700 ' + g.size + 'px ' + (CFG.theme.fontDisplay || "'Space Grotesk', sans-serif");
ctx.fillText(g.ch, 0, 0);
ctx.restore();
}
ctx.globalAlpha = 1;
}
function drawLinks() {
var maxD = 110, maxD2 = maxD * maxD;
ctx.lineWidth = 1;
for (var i = 0; i < parts.length; i++) {
var a = parts[i];
if (a.dx === undefined) continue;
for (var j = i + 1; j < parts.length; j++) {
var b = parts[j];
if (b.dx === undefined) continue;
var dx = a.dx - b.dx, dy = a.y - b.y;
var d2 = dx * dx + dy * dy;
if (d2 > maxD2) continue;
var al = (1 - Math.sqrt(d2) / maxD) * 0.10;
ctx.strokeStyle = 'rgba(139,92,246,' + al.toFixed(3) + ')';
ctx.beginPath(); ctx.moveTo(a.dx, a.y); ctx.lineTo(b.dx, b.y); ctx.stroke();
}
}
}
function drawShoot() {
if (!shoot) {
if (t < nextShoot) return;
var fromLeft = Math.random() < 0.5;
shoot = {
x: fromLeft ? -60 : innerWidth + 60,
y: innerHeight * (0.12 + Math.random() * 0.5),
vx: (fromLeft ? 1 : -1) * (7 + Math.random() * 5),
vy: (Math.random() - 0.5) * 2.2,
life: 0,
max: 90 + Math.random() * 40
};
nextShoot = t + 480 + Math.random() * 360;
}
shoot.x += shoot.vx; shoot.y += shoot.vy; shoot.life++;
var p = shoot.life / shoot.max;
var alpha = (p < 0.2 ? p / 0.2 : (p > 0.75 ? (1 - p) / 0.25 : 1)) * 0.5;
var tailX = shoot.x - shoot.vx * 9, tailY = shoot.y - shoot.vy * 9;
var grad = ctx.createLinearGradient(tailX, tailY, shoot.x, shoot.y);
grad.addColorStop(0, 'rgba(196,181,253,0)');
grad.addColorStop(1, 'rgba(244,114,182,' + alpha.toFixed(3) + ')');
ctx.strokeStyle = grad;
ctx.lineWidth = 2;
ctx.lineCap = 'round';
ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(shoot.x, shoot.y); ctx.stroke();
ctx.globalAlpha = alpha;
ctx.fillStyle = '#FFFFFF';
ctx.beginPath(); ctx.arc(shoot.x, shoot.y, 1.8, 0, 6.2832); ctx.fill();
ctx.globalAlpha = 1;
if (shoot.life >= shoot.max || shoot.x < -120 || shoot.x > innerWidth + 120) shoot = null;
}
function frame() {
requestAnimationFrame(frame);
if (document.hidden || window.__qpsFxPaused) return;
t++;
ctx.clearRect(0, 0, innerWidth, innerHeight);
for (var i = 0; i < parts.length; i++) {
var s = parts[i];
s.y -= s.vy; s.ph += s.sp;
if (s.y < -10) { parts[i] = spark(true); continue; }
s.dx = s.x + Math.sin(s.ph) * s.sway * 0.2;
s.da = Math.max(0, s.a * (0.6 + 0.4 * Math.sin(t * 0.02 * s.tw + s.ph)));
}
if (!LITE) { drawGlyphs(); drawLinks(); }
for (var k = 0; k < parts.length; k++) {
var q = parts[k];
if (q.dx === undefined || q.da === undefined) continue;
ctx.globalAlpha = q.da;
ctx.fillStyle = q.c;
ctx.beginPath(); ctx.arc(q.dx, q.dy !== undefined ? q.dy : q.y, q.r, 0, 6.2832); ctx.fill();
if (!LITE) { ctx.globalAlpha = q.da * 0.25; ctx.beginPath(); ctx.arc(q.dx, q.y, q.r * 3.2, 0, 6.2832); ctx.fill(); }
}
ctx.globalAlpha = 1;
drawShoot();
}
resize();
window.addEventListener('resize', resize);
frame();
}
/* ---------- PULL-TO-REFRESH (gesto nativo) ---------- */
function initPullToRefresh() {
if (!('ontouchstart' in window)) return;
var ind = document.createElement('div');
ind.className = 'ptr-indicator'; ind.setAttribute('aria-hidden', 'true');
ind.innerHTML = '<span class="ptr-spin"></span>';
document.body.appendChild(ind);
var startY = null, startX = null, pulling = false, refreshing = false;
function reset() { ind.classList.remove('show', 'ready'); ind.style.transform = ''; startY = null; pulling = false; }
document.addEventListener('touchstart', function (e) {
if (refreshing) return;
if (window.scrollY > 4) return;
if (BODY.classList.contains('locked')) return;
if (document.querySelector('.maint-overlay')) return;
if (e.target.closest && e.target.closest('.app-sheet, .consent, .maint-overlay')) return;
if (e.target.closest && e.target.closest('.dato-back-body')) return;
if (e.touches.length !== 1) return;
startY = e.touches[0].clientY; startX = e.touches[0].clientX;
}, { passive: true });
document.addEventListener('touchmove', function (e) {
if (startY === null || refreshing) return;
var dy = e.touches[0].clientY - startY, dx = e.touches[0].clientX - startX;
if (!pulling) {
if (dy > 10 && Math.abs(dy) > Math.abs(dx) * 1.4 && window.scrollY <= 0) pulling = true;
else if (Math.abs(dx) > Math.abs(dy)) { startY = null; return; }
else return;
}
if (window.scrollY > 0) { reset(); return; }
e.preventDefault();
var p = Math.min(dy, 140);
ind.classList.add('show');
ind.style.transform = 'translateY(' + (p - 56) + 'px)';
ind.classList.toggle('ready', p > 96);
}, { passive: false });
document.addEventListener('touchend', function () {
if (startY === null) return;
if (pulling && ind.classList.contains('ready')) {
refreshing = true;
ind.classList.add('refreshing');
setTimeout(function () { location.reload(); }, 260);
return;
}
reset();
}, { passive: true });
}

/* ---------- SCROLL DEL REVERSO: driver manual solo Android ---------- */
function initBackScroll() {
if (!(LITE && !isIOS())) return; /* iPhone y escritorio usan scroll nativo */
var el = null, y0 = 0, top0 = 0, v = 0, lastY = 0, lastT = 0, raf = 0;
function stop() { cancelAnimationFrame(raf); raf = 0; }
document.addEventListener('touchstart', function (e) {
if (e.touches.length !== 1) return;
var t = e.target.closest ? e.target.closest('.dato-card.flipped .dato-back-body') : null;
if (!t) { el = null; return; }
stop(); el = t; y0 = e.touches[0].clientY; top0 = t.scrollTop; lastY = y0; lastT = performance.now(); v = 0;
}, { passive: true });
document.addEventListener('touchmove', function (e) {
if (!el) return;
e.preventDefault();
var y = e.touches[0].clientY, now = performance.now(), dt = now - lastT;
if (dt > 0) v = 0.8 * v + 0.2 * ((y - lastY) / dt);
lastY = y; lastT = now;
el.scrollTop = top0 - (y - y0);
}, { passive: false });
function end() {
if (!el) return;
var node = el; el = null;
var vel = -v * 16;
function step() {
if (Math.abs(vel) < 0.5) return;
node.scrollTop += vel; vel *= 0.94;
raf = requestAnimationFrame(step);
}
raf = requestAnimationFrame(step);
}
document.addEventListener('touchend', end, { passive: true });
document.addEventListener('touchcancel', end, { passive: true });
}

/* ---------- ARRANQUE ---------- */
document.querySelectorAll('#reader, [id^="reader-"], .reader, [class*="reader-"]').forEach(function (n) {
if (n.parentNode) n.parentNode.removeChild(n);
});
var cachedMaint = maintCacheRead();
if (cachedMaint && cachedMaint.on && !maintBypass()) {
showMaintenance(cachedMaint.msg);
checkMaintenance();
return;
}
initLoader();
applyTheme();
renderHeader();
renderFooter();
renderAppChrome();
paintInstallEntries();
initSparks();
initPageFade();
initTabbarAutoHide();
initConsent();
if (isHome) {
questions = loadQuestions();
votedIds = loadVotes();
if (!isCloudQueueEnabled()) {
legacyRecentQuestionTimes = questions.filter(function (q) { return q.mine; })
.map(function (q) { return parseInt(q.id.slice(1), 10); }).filter(Number.isFinite);
}
}
checkMaintenance();
refreshNewSets();
renderAll();
bindEvents();
mountShareFab();
initPullToRefresh();
initBackScroll();
initLoadRescue();
if (window.matchMedia) {
var mqDark = window.matchMedia('(prefers-color-scheme: dark)');
var onScheme = function () { applyTheme(); };
if (mqDark.addEventListener) mqDark.addEventListener('change', onScheme);
else if (mqDark.addListener) mqDark.addListener(onScheme);
}
if (isMobileApp()) {
if (isHome && location.hash) history.replaceState(null, '', location.pathname + location.search);
var v0 = initialAppView();
if (isHome) setAppView(v0);
else BODY.setAttribute('data-appview', v0);
}
/* El enlace de salto solo vive con foco de teclado: nunca al cargar */
(function guardSkipLink() {
var sk = document.querySelector('.skip-link');
if (!sk) return;
if (document.activeElement === sk) sk.blur();
window.addEventListener('pageshow', function () {
if (document.activeElement === sk) sk.blur();
});
})();
if ('serviceWorker' in navigator && location.protocol === 'https:' && !isLocalPreview) {
window.addEventListener('load', function () {
navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function (reg) {
reg.update().catch(function () {});
document.addEventListener('visibilitychange', function () {
if (!document.hidden) reg.update().catch(function () {});
});
}).catch(function () {});
});
var hadController = !!navigator.serviceWorker.controller;
var swReloaded = false;
navigator.serviceWorker.addEventListener('controllerchange', function () {
if (!hadController || swReloaded) return;
swReloaded = true;
location.reload();
});
}
loadPublishedArticles();
loadSiteCategories();
loadDatos();
if (isHome) loadSharedQuestions();
setInterval(refreshQuestionLimit, 60000);
})();
