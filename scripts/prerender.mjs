/* ============================================================
   DECURIOSOS · scripts/prerender.mjs
   ------------------------------------------------------------
   Genera en el build de Vercel las páginas estáticas:
     /articulos/<slug>/index.html
     /categorias/<slug>/index.html
     /sitemap.xml · /robots.txt · /podcast.xml (RSS)
   Fuente de datos:
     1) Artículos publicados en Supabase (la fuente de verdad;
        se editan en el panel admin).
     2) Si Supabase no responde en el build, episodios-respaldo.js.
   Cuando Supabase responde, este build también REGENERA el
   índice ligero episodios-respaldo.js (config, categorías y
   metadatos) y un archivo de contenido por episodio en
   datos/episodios/<slug>.js, que la SPA carga solo al abrirlo:
   sin regenerarlos, lo editado en el admin (fuentes, contenido,
   títulos) no se reflejaba en pantalla aunque el HTML
   prerenderizado ya trajera el cambio.
   Cada página carga /styles.css, /episodios-respaldo.js y
   /script.js (y cada artículo, además, su contenido): el HTML
   prerenderizado sirve para Google y para
   quien entra sin JavaScript, y script.js lo vuelve interactivo
   (buscador, mini-reproductor) al cargar.
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { episodiosDelFeed } from './feed-podcast.mjs';

const root = process.cwd();
const DOMINIO = 'https://www.decuriosos.com';
const MARCA = 'DeCuriosos';
const MARCADOR = '<!-- generado por scripts/prerender.mjs -->';

const CATEGORIAS_BASE = [
  { slug: 'misterios-domesticos', nombre: 'Misterios Domésticos', descripcion: 'Cosas de la casa investigadas como crímenes', metaDescripcion: 'Misterios domésticos con humor absurdo: calcetines desaparecidos, sillas llenas de ropa y otros crímenes cotidianos para leer y escuchar.' },
  { slug: 'animales-con-problemas-humanos', nombre: 'Animales con problemas humanos', descripcion: 'Trabajo, estrés y jefes peludos', metaDescripcion: 'Animales con problemas humanos: gatos jefes, palomas inspectoras y humor absurdo sobre trabajo, estrés y vida cotidiana.' },
  { slug: 'que-pasaria-si', nombre: '¿Qué pasaría si?', descripcion: 'Ideas imposibles llevadas al extremo', metaDescripcion: '¿Qué pasaría si los lunes fueran opcionales o pudiéramos hibernar? Ideas imposibles con humor absurdo para leer y escuchar.' },
  { slug: 'ciencia-sin-bata', nombre: 'Ciencia sin bata', descripcion: 'Datos reales llevados al absurdo', metaDescripcion: 'Ciencia sin bata: datos reales llevados al absurdo, del cuerpo-estufa a Venus, para leer y escuchar en DeCuriosos.' },
  { slug: 'historia-mal-contada', nombre: 'Historia mal contada', descripcion: 'Hechos reales contados como chisme', metaDescripcion: 'Historia mal contada: hechos reales contados como chisme, de la oreja de Jenkins a los mamuts con pirámides, para leer y escuchar en DeCuriosos.' },
  /* Estreno programado: invisible (sin página, sitemap, portada
     estática ni Acerca de) hasta visibleDesde; ese día el build
     la genera sola junto al piloto. Sus episodios viven en
     Supabase con published_at futuro; en el repo solo va el
     metadato de anuncio del piloto en episodios-respaldo.js,
     para que «Próximo episodio» lo anuncie sin filtrar el resto. */
  { slug: 'archivos-raros', nombre: 'Archivos raros', descripcion: 'Casos reales tan raros que parecen inventados', metaDescripcion: 'Archivos raros: casos reales tan raros que parecen inventados, contados con humor absurdo para leer y escuchar en DeCuriosos.', visibleDesde: '2027-01-04' }
];

/* ---------------- Utilidades ---------------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90) || 'seccion';
const recortar = (s, n) => {
  const limpio = String(s || '').replace(/\s+/g, ' ').trim();
  if (limpio.length <= n) return limpio;
  let corte = limpio.slice(0, n - 1);
  const antesDeBarra = corte.split('|')[0].trim();
  if (antesDeBarra.length >= 20) return antesDeBarra;
  corte = corte.replace(/\s+\S*$/, '').replace(/[ ,;:—-]+$/, '');
  return corte + '…';
};
const sinMarkdown = s => String(s || '')
  .replace(/^#{1,6}\s+/gm, '').replace(/^>\s?/gm, '')
  .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1')
  .replace(/<u>([^<]+)<\/u>/g, '$1').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '$1')
  .replace(/\s+/g, ' ').trim();
const sinHtml = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const inline = s => esc(s)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/&lt;u&gt;([^&]+)&lt;\/u&gt;/g, '<u>$1</u>')
  .replace(/\*([^*]+)\*/g, '<em>$1</em>')
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
const jsonLdSeguro = obj => JSON.stringify(obj).replace(/</g, '\\u003c');
const duracionISO = duracion => {
  const m = String(duracion || '').match(/(\d+):(\d{2})/);
  return m ? 'PT' + Number(m[1]) + 'M' + Number(m[2]) + 'S' : undefined;
};
const urlAbsoluta = ruta => DOMINIO + (ruta.startsWith('/') ? ruta : '/' + ruta);
const urlImagenPublica = src => {
  const s = String(src || '');
  if (!s || s.startsWith('data:')) return DOMINIO + '/img/logos/chispa.svg';
  if (/^https?:\/\//.test(s)) return s;
  return urlAbsoluta(s.replace(/^\.?\//, ''));
};

/* ---------------- Datos locales (respaldo) ---------------- */
function leerRespaldo() {
  try {
    const texto = fs.readFileSync(path.join(root, 'episodios-respaldo.js'), 'utf8');
    const inicio = texto.indexOf('{');
    const fin = texto.lastIndexOf('}');
    if (inicio < 0 || fin <= inicio) return null;
    const datos = JSON.parse(texto.slice(inicio, fin + 1));
    /* El índice es ligero: el contenido y las fuentes viven en
       datos/episodios/<slug>.js. Si Supabase no responde, el
       prerender los rehidrata desde ahí para generar el HTML. */
    for (const ep of datos.episodios || []) {
      if (typeof ep.contenido === 'string') continue;
      try {
        const detalleTxt = fs.readFileSync(
          path.join(root, 'datos', 'episodios', ep.slug + '.js'), 'utf8');
        const marca = detalleTxt.indexOf('] =');
        const ini = detalleTxt.indexOf('{', marca);
        const detalle = JSON.parse(detalleTxt.slice(ini, detalleTxt.lastIndexOf('}') + 1));
        ep.contenido = typeof detalle.contenido === 'string' ? detalle.contenido : '';
        ep.fuentes = Array.isArray(detalle.fuentes) ? detalle.fuentes : [];
      } catch { ep.contenido = ''; ep.fuentes = []; }
    }
    return datos;
  } catch (e) {
    console.warn('No se pudo leer episodios-respaldo.js:', e.message);
    return null;
  }
}
const respaldo = leerRespaldo();
const MINIATURAS_CATEGORIA = {
  'misterios-domesticos': '/img/categoria-misterios-domesticos.svg',
  'animales-con-problemas-humanos': '/img/categoria-animales.svg',
  'que-pasaria-si': '/img/categoria-que-pasaria-si.svg',
  'ciencia-sin-bata': '/img/categoria-ciencia-sin-bata.svg',
  'historia-mal-contada': '/img/categoria-historia-mal-contada.svg',
  'archivos-raros': 'https://dgiqjyjzgdwjflcbowlz.supabase.co/storage/v1/object/public/article-covers/categorias/categoria-archivos-raros-thumb.webp'
};
const PORTADAS_CATEGORIA = {
  'misterios-domesticos': '/img/portada-categoria-misterios-domesticos.svg',
  'animales-con-problemas-humanos': '/img/portada-categoria-animales.svg',
  'que-pasaria-si': '/img/portada-categoria-que-pasaria-si.svg',
  'ciencia-sin-bata': '/img/portada-categoria-ciencia-sin-bata.svg',
  'historia-mal-contada': '/img/portada-categoria-historia-mal-contada.svg',
  'archivos-raros': 'https://dgiqjyjzgdwjflcbowlz.supabase.co/storage/v1/object/public/article-covers/categorias/categoria-archivos-raros.webp'
};
const HOY_MX = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());
const categoriaVisible = c => {
  const desde = String((c && c.visibleDesde) || '').slice(0, 10);
  return !desde || desde <= HOY_MX;
};
const categorias = CATEGORIAS_BASE.map(base => {
  const local = respaldo && (respaldo.categorias || []).find(c => c.slug === base.slug);
  const cat = { ...base, ...(local || {}) };
  if (MINIATURAS_CATEGORIA[cat.slug]) { cat.imagen = MINIATURAS_CATEGORIA[cat.slug]; cat.ancho = 384; cat.alto = 384; }
  if (PORTADAS_CATEGORIA[cat.slug]) cat.portada = PORTADAS_CATEGORIA[cat.slug];
  return cat;
}).filter(categoriaVisible);
const categoriaPorSlug = slug => categorias.find(c => c.slug === slug);
const categoriaPorNombre = nombre => categorias.find(c => c.nombre === nombre) || categorias[0];

/* ---------------- Supabase (solo lectura pública) ---------------- */
function leerConfigSupabase() {
  try {
    const texto = fs.readFileSync(path.join(root, 'config.js'), 'utf8');
    const bloque = texto.match(/supabase\s*:\s*\{([\s\S]*?)\}/);
    if (!bloque) return null;
    const url = (bloque[1].match(/url\s*:\s*'([^']+)'/) || [])[1];
    const clave = (bloque[1].match(/publishableKey\s*:\s*'([^']+)'/) || [])[1];
    const activo = /enabled\s*:\s*true/.test(bloque[1]);
    return activo && url && clave ? { url, clave } : null;
  } catch { return null; }
}

async function episodiosDesdeSupabase() {
  const sb = leerConfigSupabase();
  if (!sb) return [];
  try {
    const u = new URL('/rest/v1/articles', sb.url);
    u.searchParams.set('select', 'id,slug,category,filter_tags,minutes,published_at,updated_at,image,cover_image_url,content_es,sources,seo_title_es,seo_desc_es,audio_url_es');
    u.searchParams.set('status', 'eq.published');
    u.searchParams.set('published_at', 'lte.' + new Date().toISOString());
    u.searchParams.set('category', 'in.(' + categorias.map(c => c.slug).join(',') + ')');
    u.searchParams.set('order', 'published_at.desc');
    const r = await fetch(u, { headers: { apikey: sb.clave, Authorization: 'Bearer ' + sb.clave } });
    if (!r.ok) throw new Error('Supabase respondió ' + r.status);
    const filas = await r.json();
    return filas.filter(f => f.slug && f.content_es && f.content_es.title).map(f => {
      const cat = categoriaPorSlug(f.category) || categoriaPorNombre(f.category);
      const local = respaldo && (respaldo.episodios || []).find(e => e.slug === f.slug);
      const imagen = f.cover_image_url || f.image || (local && local.imagen) || '';
      return {
        id: (local && local.id) || 0,
        slug: f.slug,
        titulo: f.content_es.title,
        descripcion: f.content_es.excerpt || '',
        tldr: f.content_es.hook || '',
        contenido: f.content_es.body || '',
        esHtml: true,
        categoria: cat.nombre,
        categoriaSlug: cat.slug,
        metaTitle: f.seo_title_es || '',
        metaDescripcion: f.seo_desc_es || f.content_es.excerpt || '',
        fechaPublicacion: f.published_at || '',
        fechaModificacion: (f.updated_at || f.published_at || '').slice(0, 10),
        duracion: (local && local.duracion) || (f.minutes ? f.minutes + ':00' : ''),
        palabraClave: (f.filter_tags || []).join(', '),
        audio: f.audio_url_es || '',
        imagen: imagen && !/^https?:\/\//.test(imagen) ? '/' + imagen.replace(/^\/+/, '') : imagen,
        altImagen: (local && local.altImagen) || f.content_es.title,
        anchoImagen: (local && local.anchoImagen) || 1200,
        altoImagen: (local && local.altoImagen) || 750,
        fuentes: f.sources || []
      };
    });
  } catch (e) {
    console.warn('Supabase no estuvo disponible en el build; se usa episodios-respaldo.js.', e.message);
    return [];
  }
}

let episodios = await episodiosDesdeSupabase();
let fuente = 'Supabase';
const episodiosSupabase = episodios;
if (!episodios.length) {
  fuente = 'episodios-respaldo.js';
  episodios = ((respaldo && respaldo.episodios) || []).map(ep => ({
    ...ep,
    esHtml: false,
    categoriaSlug: categoriaPorNombre(ep.categoria).slug
  }));
}

/* Rotación por fecha, igual que en script.js: más nuevo primero,
   desempate por id del respaldo y slug. Solo los 3 más recientes
   llevan la etiqueta "Nuevo" en su tarjeta. */
const compararEpisodios = (a, b) => {
  const fa = String(a.fechaPublicacion || ''), fb = String(b.fechaPublicacion || '');
  if (fa !== fb) return fa < fb ? 1 : -1;
  const ia = Number(a.id) || 0, ib = Number(b.id) || 0;
  if (ia !== ib) return ib - ia;
  return String(a.slug).localeCompare(String(b.slug));
};
/* Publicación programada: fuera los de fecha futura (día en
   America/Mexico_City). Entran solos en el redespliegue
   semanal posterior a su fecha. */
episodios = episodios.filter(ep => {
  const fecha = String(ep.publicaEl || ep.fechaPublicacion || '').slice(0, 10);
  return !fecha || fecha <= HOY_MX;
});
episodios.sort(compararEpisodios);
const SLUGS_NUEVOS = new Set(episodios.slice(0, 3).map(ep => ep.slug));

/* ---------------- Contenido: markdown o HTML ---------------- */
function parsearMarkdown(contenido) {
  const bloques = String(contenido || '').split(/\n\s*\n/);
  let h1 = '';
  const html = [];
  const preguntas = [];
  const encabezados = [];
  const ids = {};
  let enFaq = false;
  let preguntaActual = null;
  let faqAbierto = false;
  let faqPrimera = true;
  const cerrarFaq = () => { if (faqAbierto) { html.push('</div></details>'); faqAbierto = false; } };
  const idUnico = texto => {
    const base = slugify(sinMarkdown(texto));
    let id = base, n = 2;
    while (ids[id]) { id = base + '-' + n; n++; }
    ids[id] = true;
    return id;
  };
  for (const crudo of bloques) {
    const bloque = crudo.trim();
    if (!bloque) continue;
    if (bloque.startsWith('# ')) { h1 = sinMarkdown(bloque.slice(2)); continue; }
    if (bloque.startsWith('### ')) {
      const t = bloque.slice(4).trim();
      const id = idUnico(t);
      encabezados.push({ nivel: 3, texto: sinMarkdown(t), id });
      if (enFaq) {
        cerrarFaq();
        preguntaActual = { pregunta: sinMarkdown(t), respuesta: '' }; preguntas.push(preguntaActual);
        html.push('<details class="faq-item"' + (faqPrimera ? ' open' : '') + '><summary><h3 id="' + id + '">' + inline(t) + '</h3><span class="faq-flecha" aria-hidden="true">⌄</span></summary><div class="faq-respuesta">');
        faqPrimera = false; faqAbierto = true;
      } else {
        html.push('<h3 id="' + id + '" tabindex="-1">' + inline(t) + '</h3>');
      }
      continue;
    }
    if (bloque.startsWith('## ')) {
      cerrarFaq();
      const t = bloque.slice(3).trim();
      const id = idUnico(t);
      encabezados.push({ nivel: 2, texto: sinMarkdown(t), id });
      html.push('<h2 id="' + id + '" tabindex="-1">' + inline(t) + '</h2>');
      enFaq = /preguntas frecuentes/i.test(t);
      preguntaActual = null;
      continue;
    }
    if (bloque.startsWith('> ')) {
      html.push('<blockquote><p>' + inline(bloque.replace(/^>\s?/gm, '')) + '</p></blockquote>');
      continue;
    }
    const lineas = bloque.split('\n').map(l => l.trim()).filter(Boolean);
    const esLista = lineas.length && lineas.every(l => /^[-*]\s/.test(l));
    const esOrdenada = lineas.length && lineas.every(l => /^\d+[.)]\s/.test(l));
    if (esLista || esOrdenada) {
      const etiqueta = esOrdenada ? 'ol' : 'ul';
      html.push('<' + etiqueta + '>' + lineas.map(l => '<li>' + inline(l.replace(/^([-*]|\d+[.)])\s/, '')) + '</li>').join('') + '</' + etiqueta + '>');
      continue;
    }
    const parrafo = bloque.replace(/\n/g, ' ');
    html.push('<p>' + inline(parrafo) + '</p>');
    if (enFaq && preguntaActual && !preguntaActual.respuesta) preguntaActual.respuesta = sinMarkdown(parrafo);
  }
  cerrarFaq();
  return { h1, html: html.join('\n'), encabezados, preguntas: preguntas.filter(p => p.pregunta && p.respuesta) };
}

function parsearHtml(contenido) {
  // El cuerpo de Supabase ya es HTML: se quitan scripts y se baja
  // cualquier H1 a H2 para que la página tenga un solo H1.
  let html = String(contenido || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<h1(\s[^>]*)?>/gi, '<h2$1>').replace(/<\/h1>/gi, '</h2>');
  const preguntas = [];
  const encabezados = [];
  const ids = {};
  const idUnico = texto => {
    const base = slugify(sinHtml(texto)) || 'seccion';
    let id = base, n = 2;
    while (ids[id]) { id = base + '-' + n; n++; }
    ids[id] = true;
    return id;
  };
  // Encabezados con id para el índice (si ya traen id, se respeta).
  html = html.replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi, (todo, nivel, attrs, inner) => {
    const existente = /\bid="([^"]+)"/i.exec(attrs || '');
    const id = existente ? existente[1] : idUnico(inner);
    if (existente) ids[id] = true;
    encabezados.push({ nivel: Number(nivel), texto: sinHtml(inner), id });
    return existente ? todo : '<h' + nivel + attrs + ' id="' + id + '" tabindex="-1">' + inner + '</h' + nivel + '>';
  });
  // FAQ desplegable: tras el H2 de preguntas frecuentes, cada
  // H3 + su párrafo se vuelve details/summary (contenido presente
  // en el HTML para SEO; la primera pregunta abierta).
  const corte = html.search(/<h2[^>]*>[^<]*preguntas frecuentes/i);
  if (corte >= 0) {
    const finH2 = html.indexOf('</h2>', corte) + 5;
    let cola = html.slice(finH2);
    let primera = true;
    cola = cola.replace(/<h3([^>]*)>([\s\S]*?)<\/h3>\s*(<p[^>]*>[\s\S]*?<\/p>)/gi, (todo, attrs, inner, parrafo) => {
      preguntas.push({ pregunta: sinHtml(inner), respuesta: sinHtml(parrafo) });
      const abierto = primera ? ' open' : '';
      primera = false;
      return '<details class="faq-item"' + abierto + '><summary><h3' + attrs + '>' + inner + '</h3><span class="faq-flecha" aria-hidden="true">⌄</span></summary><div class="faq-respuesta">' + parrafo + '</div></details>';
    });
    html = html.slice(0, finH2) + cola;
  }
  return { h1: '', html, encabezados, preguntas: preguntas.filter(p => p.pregunta && p.respuesta).slice(0, 10) };
}

/* ---------------- Plantilla ---------------- */
function imagenDe(ep) {
  const cat = categoriaPorSlug(ep.categoriaSlug) || categoriaPorNombre(ep.categoria);
  return {
    src: ep.imagen || cat.imagen || '',
    alt: ep.altImagen || cat.alt || ('Ilustración del episodio ' + ep.titulo),
    ancho: ep.anchoImagen || cat.ancho || 1408,
    alto: ep.altoImagen || cat.alto || 1760
  };
}
/* Mismas variantes responsivas que script.js (optimizador de Vercel,
   ver vercel.json): srcset según el tamaño real en pantalla. */
/* Portadas reemplazadas en las mismas URL (2026-12-24): versionar
   fuerza descarga nueva donde la caché guarda las viejas. */
const versionarPortada = src => /article-covers/.test(src || '') && !(src || '').includes('?') ? src + '?v=20261225' : src;
const urlOptimizada = (src, ancho) =>
  '/_vercel/image?url=' + encodeURIComponent(src) + '&w=' + ancho + '&q=75';
const esOptimizable = src => /^https?:\/\//.test(src || '') || /^\/?img\//.test(src || '');
const ANCHOS_HERO = [640, 828, 1080, 1200];
const SIZES_HERO = '(min-width: 1024px) 500px, (min-width: 768px) 44vw, calc(100vw - 2rem)';
const ANCHOS_TARJETA = [400, 640, 828];
const SIZES_TARJETA = '(min-width: 1024px) 360px, (min-width: 640px) 46vw, 82vw';
const imgTag = (img, prioritaria) => {
  if (!img.src) return '';
  img = { ...img, src: versionarPortada(img.src) };
  const anchos = prioritaria ? ANCHOS_HERO : ANCHOS_TARJETA;
  const sizes = prioritaria ? SIZES_HERO : SIZES_TARJETA;
  const optimizable = esOptimizable(img.src);
  const src = optimizable ? urlOptimizada(img.src, prioritaria ? 828 : 640) : img.src;
  const srcset = optimizable
    ? ' srcset="' + esc(anchos.map(w => urlOptimizada(img.src, w) + ' ' + w + 'w').join(', ')) + '" sizes="' + esc(sizes) + '"'
    : '';
  return '<img' + (img.clase ? ' class="' + esc(img.clase) + '"' : '') + ' src="' + esc(src) + '"' + srcset + ' alt="' + esc(img.alt) + '" width="' + Number(img.ancho) + '" height="' + Number(img.alto) + '" loading="' + (prioritaria ? 'eager' : 'lazy') + '"' + (prioritaria ? ' fetchpriority="high"' : '') + ' decoding="async">';
};

function tarjeta(ep) {
  const img = imagenDe(ep);
  return '<article class="tarjeta"><a href="/articulos/' + ep.slug + '/" aria-label="' + esc(ep.titulo) + '">'
    + '<span class="tarjeta-media">' + imgTag(img, false)
    + '<span class="insignias">'
    + (ep.audio ? '<span class="insignia insignia-audio">Con audio</span>' : '')
    + (SLUGS_NUEVOS.has(ep.slug) ? '<span class="insignia insignia-nuevo">Nuevo</span>' : '')
    + '</span></span>'
    + '<span class="tarjeta-texto"><span class="etiqueta">' + esc(ep.categoria) + '</span>'
    + '<h3>' + esc(ep.titulo) + '</h3>'
    + '<span class="tarjeta-descripcion">' + esc(recortar(ep.descripcion, 140)) + '</span>'
    + (ep.duracion ? '<span class="duracion">' + esc(ep.duracion) + '</span>' : '')
    + '</span></a></article>';
}

function cabeza({ titulo, descripcion, canonical, tipo, imagen, jsonld, contenidoSlug = '', base = '../../' }) {
  const t = recortar(titulo, 60);
  const d = recortar(descripcion, 155);
  return `<!doctype html>
${MARCADOR}
<html lang="es-MX">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <base href="${base}">
  <script>if('scrollRestoration' in window.history)window.history.scrollRestoration='manual';try{var t=JSON.parse(window.localStorage.getItem('dc-tema')||'"auto"');if(t==='claro'||t==='oscuro')document.documentElement.setAttribute('data-theme',t);}catch(e){}</script>
  <title>${esc(t)}</title>
  <meta name="description" content="${esc(d)}">
  <meta name="author" content="DeCuriosos">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="alternate" type="application/rss+xml" title="DeCuriosos (RSS)" href="https://www.decuriosos.com/podcast.xml">
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="#fbf3e4">
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#241a13">
  <meta name="color-scheme" content="light dark">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="${MARCA}">
  <meta property="og:type" content="${tipo}">
  <meta property="og:site_name" content="${MARCA}">
  <meta property="og:locale" content="es_MX">
  <meta property="og:title" content="${esc(t)}">
  <meta property="og:description" content="${esc(d)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(imagen)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(t)}">
  <meta name="twitter:description" content="${esc(d)}">
  <meta name="twitter:image" content="${esc(imagen)}">
  <link rel="icon" href="/img/logos/chispa.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/img/logos/chispa.svg">
  <link rel="manifest" href="/manifest.webmanifest">
  <script type="application/ld+json">${jsonLdSeguro(jsonld)}</script>
  <style>:root{color-scheme:light dark;--bg:#fbf3e4;--surface:#fffaf0;--surface2:#f6e8d2;--text:#3e2f25;--dim:#6f5847;--border:#e2cda9;--accent:#9c4a24} @media (prefers-color-scheme:dark){:root:not([data-theme="claro"]){--bg:#241a13;--surface:#32241a;--surface2:#3d2c20;--text:#f6e9d7;--dim:#d8bfa5;--border:#5a4230;--accent:#eda276}} :root[data-theme="oscuro"]{color-scheme:dark;--bg:#241a13;--surface:#32241a;--surface2:#3d2c20;--text:#f6e9d7;--dim:#d8bfa5;--border:#5a4230;--accent:#eda276} :root[data-theme="claro"]{color-scheme:light} *{box-sizing:border-box}img{max-width:100%;height:auto;border-radius:24px}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--text);font-family:Nunito,ui-rounded,system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.65} a{color:var(--accent);font-weight:700;text-underline-offset:.18em}h1,h2,h3{font-family:"Baloo 2",ui-rounded,system-ui,sans-serif;line-height:1.12} .skip-link{position:fixed;left:1rem;top:-5rem;z-index:100;background:var(--text);color:var(--bg);padding:.75rem 1rem;border-radius:999px;font-weight:800} .skip-link:focus{top:1rem} .contenedor{max-width:72rem;margin:0 auto;padding-inline:1rem}.carga-inicial{max-width:72rem;margin:0 auto;padding:2rem 1rem 3rem}.articulo-ancho{max-width:52rem} .carga-inicial header p:first-child{color:var(--accent);font-weight:800;letter-spacing:.04em;text-transform:uppercase;font-size:.85rem} .carga-inicial h1,.articulo h1{font-size:clamp(2.1rem,7vw,3.4rem);margin:.3rem 0 .8rem} .carga-inicial p,.descripcion-pagina{color:var(--dim);font-size:1.08rem;max-width:42rem} .carga-inicial ul{list-style:none;margin:1rem 0;padding:0;display:grid;gap:.7rem} .carga-inicial li a{display:block;background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:1rem 1.1rem;color:var(--text);text-decoration:none;font-weight:800;box-shadow:0 10px 30px rgba(62,47,37,.10)} .migas ol{list-style:none;display:flex;flex-wrap:wrap;gap:.4rem;margin:0 0 1rem;padding:0;color:var(--dim);font-size:.92rem} .etiqueta a{display:inline-block;background:var(--surface2);border-radius:999px;padding:.3rem .8rem;text-decoration:none} .bloque-episodio{display:grid;gap:1.25rem;margin:1.2rem 0;padding:1.25rem;border:1px solid var(--border);border-radius:24px;background:var(--surface)}.bloque-zona+.bloque-zona{border-top:1px solid var(--border);padding-top:1.25rem}.bloque-zona h2{margin:0 0 .7rem;font-size:1.2rem}.indice ol{margin:0;padding-left:1.2rem;line-height:1.55}.indice li{margin:.35rem 0}.indice li.nivel-3{margin-left:1rem}.indice a{color:var(--dim);text-decoration:none}.datos-episodio{margin:0;display:grid;gap:.65rem}.datos-episodio div{display:grid;grid-template-columns:6.5rem 1fr;gap:.75rem}.datos-episodio dt{color:var(--dim);font-weight:900}.datos-episodio dd{margin:0;font-weight:800}@media(min-width:768px){.bloque-episodio{grid-template-columns:1.15fr 1fr}.bloque-zona+.bloque-zona{border-top:0;border-left:1px solid var(--border);padding-top:0;padding-left:1.25rem}}.faq-item{margin:.75rem 0;border:1px solid var(--border);border-radius:20px;background:var(--surface);overflow:hidden}.faq-item summary{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:1rem 1.25rem;cursor:pointer;list-style:none}.faq-item summary::-webkit-details-marker{display:none}.faq-item summary h3{margin:0;color:var(--accent);font-size:1.08rem}.faq-flecha{color:var(--accent);font-size:1.4rem;font-weight:900;transition:transform .25s ease}.faq-item[open] .faq-flecha{transform:rotate(180deg)}.faq-respuesta{padding:0 1.25rem 1.1rem}.faq-respuesta p{margin:0}.tldr,.fuentes,.veredicto{background:var(--surface);border:1px solid var(--border);border-radius:24px;padding:1rem 1.2rem;margin:1.2rem 0} .parrilla{display:grid;gap:1rem}.tarjeta{background:var(--surface);border:1px solid var(--border);border-radius:24px;padding:1rem} .pie{max-width:72rem;margin:0 auto;padding:1.5rem 1rem;color:var(--dim)} /* Capa de carga: cubre el HTML de respaldo (que sigue en la página para SEO) hasta que la SPA renderiza. Se retira sola por CSS a los 3s si el JS falla: nunca tapa la página. */ .capa-carga{position:fixed;inset:0;z-index:90;background:var(--bg);display:flex;flex-direction:column;animation:carga-fuera .45s ease 3s forwards} .capa-carga.saliendo{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .45s ease,visibility .45s} @keyframes carga-fuera{to{opacity:0;visibility:hidden}} .carga-barra{display:flex;align-items:center;gap:.6rem;min-height:3.25rem;padding:.25rem 1rem;border-bottom:1px solid var(--border)} .carga-icono{width:2.25rem;height:2.25rem;flex:none;border-radius:.85rem;object-fit:cover} .carga-marca{line-height:1.15}.carga-marca strong{display:block;font-family:"Baloo 2",ui-rounded,system-ui,sans-serif;font-size:.98rem} .carga-marca span{display:block;color:var(--dim);font-size:.72rem;font-weight:800} .carga-centro{flex:1;display:grid;place-content:center;justify-items:center;gap:.5rem;text-align:center;padding:1rem} .carga-logo{width:4rem;height:4rem;border-radius:1.4rem;object-fit:cover;box-shadow:0 10px 30px rgba(62,47,37,.18)} .carga-nombre{font-family:"Baloo 2",ui-rounded,system-ui,sans-serif;font-size:2rem;font-weight:800;line-height:1.1} .carga-lema{color:var(--dim);font-weight:800} .carga-puntos{display:flex;gap:.4rem;margin-top:.6rem} .carga-puntos i{width:.55rem;height:.55rem;border-radius:999px;background:var(--accent);animation:carga-pulso 1s ease-in-out infinite} .carga-puntos i:nth-child(2){animation-delay:.15s}.carga-puntos i:nth-child(3){animation-delay:.3s} @keyframes carga-pulso{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-4px)}} @media (prefers-reduced-motion:reduce){.carga-puntos i{animation:none}.capa-carga{animation-delay:.3s;animation-duration:.01s}.capa-carga.saliendo{transition:none}} @media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}</style>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400&display=swap" onload="this.onload=null;this.rel='stylesheet'">
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,400&display=swap"></noscript>
  <link rel="preload" as="style" href="/styles.css" onload="this.onload=null;this.rel='stylesheet'">
  <noscript><link rel="stylesheet" href="/styles.css"></noscript>
  <link rel="preload" as="script" href="/episodios-respaldo.js" fetchpriority="high">
  <link rel="preload" as="script" href="/script.js">
  <script src="/episodios-respaldo.js" defer></script>${contenidoSlug ? `
  <script src="/datos/episodios/${contenidoSlug}.js" defer></script>` : ''}
  <script src="/script.js" defer></script>
  <!-- Google Analytics 4 (solo sitio público; no se carga en el admin).
       gtag.js va async para no bloquear el render; el page_view inicial y
       los de navegación SPA los envía script.js con decuriososPageView(),
       por eso send_page_view va en false: sin duplicados. -->
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag() { dataLayer.push(arguments); }
    /* Consent Mode v2: sin aceptación previa, Analytics no mide ni pone
       cookies _ga. El banner (consent.js) actualiza el consentimiento. */
    try { window.__dcConsent = window.localStorage.getItem('decuriosos-consent'); } catch (e) { window.__dcConsent = null; }
    gtag('consent', 'default', {
      analytics_storage: window.__dcConsent === 'accepted' ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500
    });
    gtag('js', new Date());
    gtag('config', 'G-55KJVXCSCQ', { send_page_view: false });
    window.__dcUltimaRutaMedida = null;
    window.decuriososPageView = function () {
      if (window.__dcConsent !== 'accepted') return;
      var ruta = window.location.pathname + window.location.search;
      if (ruta === window.__dcUltimaRutaMedida) return;
      window.__dcUltimaRutaMedida = ruta;
      gtag('event', 'page_view', {
        page_location: window.location.href,
        page_path: ruta,
        page_title: document.title
      });
    };
  </script>
  <script>
    /* gtag.js solo se descarga si hay consentimiento aceptado: sin él no
       mide nada, así que cargar sus ~76 KiB en cada visita era peso muerto.
       Los eventos previos quedan en dataLayer y se procesan al cargar. */
    window.__dcCargarGA = function () {
      if (window.__dcGACargado) return;
      window.__dcGACargado = true;
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=G-55KJVXCSCQ';
      document.head.appendChild(s);
    };
    if (window.__dcConsent === 'accepted') window.__dcCargarGA();
  </script>
  <script src="/consent.js" defer></script>
</head>`;
}

const capaCarga = `
  <!-- Pantalla de carga temporal: el contenido real sigue debajo en el
       HTML para SEO; script.js retira esta capa al renderizar. -->
  <div class="capa-carga" id="capa-carga" aria-hidden="true">
    <div class="carga-barra"><img class="carga-icono" src="/img/logos/chispa.svg" sizes="72px" alt="" width="72" height="72"><span class="carga-marca"><strong>DeCuriosos</strong><span>Donde la curiosidad no tiene límites</span></span></div>
    <div class="carga-centro"><img class="carga-logo chispa-flota" src="/img/chispa/saludo.svg" alt="Chispa, la mascota de DeCuriosos, saludando" width="128" height="128"><span class="carga-nombre">DeCuriosos</span><span class="carga-lema">Donde la curiosidad no tiene límites.</span><span class="carga-puntos"><i></i><i></i><i></i></span></div>
  </div>
  <noscript><style>.capa-carga{display:none}</style></noscript>
`;

const piePagina = `
  <div id="mini-reproductor" hidden></div>
  <audio id="audio-global" preload="metadata" aria-hidden="true"></audio>
  <p id="anuncios" class="sr-only" role="status" aria-live="polite"></p>
</body>
</html>`;

const migas = items => '<nav class="migas" aria-label="Ruta de navegación"><ol>'
  + items.map((it, i) => '<li>' + (it.href && i < items.length - 1
    ? '<a href="' + it.href + '">' + esc(it.nombre) + '</a>'
    : '<span aria-current="page">' + esc(it.nombre) + '</span>') + '</li>').join('')
  + '</ol></nav>';

const migasJsonLd = items => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.nombre, item: urlAbsoluta(it.href || '/') }))
});

const pieHtml = () => '<footer class="pie"><a class="pie-marca" href="/"><img src="/img/logos/chispa.svg" alt="" width="72" height="72"><strong>' + MARCA + '</strong></a><span class="pie-sep" aria-hidden="true">·</span><span class="pie-lema">Donde la curiosidad no tiene límites.</span><span class="pie-sep" aria-hidden="true">·</span><nav class="pie-enlaces" aria-label="Pie de página"><a href="/acerca-de/">Acerca de</a><span class="pie-sep" aria-hidden="true">·</span><a href="/legal">Legal y privacidad</a><span class="pie-sep" aria-hidden="true">·</span><button type="button" class="dc-cookies-enlace" data-cookies>Cookies</button></nav><span class="pie-sep" aria-hidden="true">·</span><nav class="pie-redes" aria-label="Redes sociales de DeCuriosos"><a href="https://www.facebook.com/share/1AQQNrHrTE/" target="_blank" rel="noopener noreferrer" aria-label="DeCuriosos en Facebook (se abre en otra pestaña)"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg></a><a href="https://www.instagram.com/decuriosos.oficial" target="_blank" rel="noopener noreferrer" aria-label="DeCuriosos en Instagram (se abre en otra pestaña)"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><path d="M17.4 6.6h.01"/></svg></a><a href="https://www.tiktok.com/@decuriosos.com" target="_blank" rel="noopener noreferrer" aria-label="DeCuriosos en TikTok (se abre en otra pestaña)"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 12.5a4 4 0 1 0 4 4V4.5a5.2 5.2 0 0 0 5 5"/></svg></a></nav><span class="pie-sep" aria-hidden="true">·</span><p class="pie-copy">© ' + new Date().getFullYear() + ' ' + MARCA + '</p></footer>';

function paginaArticulo(ep, indice) {
  const cat = categoriaPorSlug(ep.categoriaSlug) || categoriaPorNombre(ep.categoria);
  const parseado = ep.esHtml ? parsearHtml(ep.contenido) : parsearMarkdown(ep.contenido);
  const h1 = parseado.h1 || ep.titulo;
  const canonical = urlAbsoluta('/articulos/' + ep.slug + '/');
  const img = imagenDe(ep);
  const imagenPublica = urlImagenPublica(img.src);
  const anterior = episodios[(indice - 1 + episodios.length) % episodios.length];
  const siguiente = episodios[(indice + 1) % episodios.length];
  const relacionados = episodios.filter(x => x.slug !== ep.slug)
    .sort((a, b) => (b.categoriaSlug === ep.categoriaSlug) - (a.categoriaSlug === ep.categoriaSlug))
    .slice(0, 3);
  const ruta = [
    { nombre: 'Inicio', href: '/' },
    { nombre: cat.nombre, href: '/categorias/' + cat.slug + '/' },
    { nombre: ep.titulo, href: '/articulos/' + ep.slug + '/' }
  ];
  const grafo = [
    {
      '@type': 'BlogPosting',
      headline: h1,
      alternativeHeadline: ep.seoTitle || ep.titulo,
      description: recortar(ep.metaDescripcion || ep.descripcion, 155),
      image: [imagenPublica],
      datePublished: ep.fechaPublicacion || undefined,
      dateModified: ep.fechaModificacion || ep.fechaPublicacion || undefined,
      inLanguage: 'es-MX',
      articleSection: cat.nombre,
      keywords: ep.palabraClave || undefined,
      author: { '@type': 'Organization', name: MARCA, url: DOMINIO + '/' },
      editor: { '@type': 'Organization', name: MARCA, url: DOMINIO + '/' },
      publisher: { '@type': 'Organization', name: MARCA, url: DOMINIO + '/' },
      mainEntityOfPage: canonical,
      ...(ep.audio ? { associatedMedia: { '@type': 'AudioObject', contentUrl: ep.audio, encodingFormat: 'audio/mpeg', duration: duracionISO(ep.duracion) } } : {})
    },
    {
      '@type': 'PodcastEpisode',
      name: ep.titulo,
      description: recortar(ep.metaDescripcion || ep.descripcion, 155),
      url: canonical,
      image: imagenPublica,
      datePublished: ep.fechaPublicacion || undefined,
      inLanguage: 'es-MX',
      partOfSeries: { '@type': 'PodcastSeries', name: MARCA, url: DOMINIO + '/' },
      author: { '@type': 'Organization', name: MARCA, url: DOMINIO + '/' },
      ...(ep.audio ? { associatedMedia: { '@type': 'AudioObject', name: ep.titulo, contentUrl: ep.audio, encodingFormat: 'audio/mpeg', duration: duracionISO(ep.duracion), inLanguage: 'es-MX' } } : {})
    },
    migasJsonLd(ruta)
  ];
  if (parseado.preguntas.length) {
    grafo.push({
      '@type': 'FAQPage',
      mainEntity: parseado.preguntas.map(p => ({
        '@type': 'Question', name: p.pregunta,
        acceptedAnswer: { '@type': 'Answer', text: p.respuesta }
      }))
    });
  }
  const indiceHtml = (parseado.encabezados || []).length
    ? '<nav class="bloque-zona indice" aria-label="Índice de contenidos"><h2>En este episodio</h2><ol>'
      + parseado.encabezados.map(h => '<li class="nivel-' + h.nivel + '"><a href="#' + h.id + '">' + esc(h.texto) + '</a></li>').join('')
      + '</ol></nav>'
    : '';
  const bloqueHtml = indiceHtml ? '<section class="bloque-episodio" aria-label="Contenido del episodio">' + indiceHtml + '</section>' : '';
  const fuentes = (ep.fuentes || []).length
    ? '<aside class="fuentes"><h2>Fuentes</h2><ul>' + ep.fuentes.map(f =>
      '<li><a href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer">' + esc(f.title || f.titulo || f.url) + '</a>'
      + (f.note || f.nota ? ' — ' + esc(f.note || f.nota) : '') + '</li>').join('') + '</ul></aside>'
    : '';
  return cabeza({
    titulo: ep.metaTitle || (ep.titulo + ' | ' + MARCA),
    descripcion: ep.metaDescripcion || ep.descripcion,
    canonical, tipo: 'article', imagen: imagenPublica, contenidoSlug: ep.slug,
    jsonld: { '@context': 'https://schema.org', '@graph': grafo }
  }) + `
<body>
  <a class="skip-link" href="#contenido">Saltar al contenido principal</a>${capaCarga}  <div id="app">
    <main id="contenido" class="pagina contenedor articulo-ancho" tabindex="-1">
      ${migas(ruta)}
      <article class="articulo">
        <p class="etiqueta"><a href="/categorias/${cat.slug}/">${esc(cat.nombre)}</a></p>
        <h1>${esc(h1)}</h1>
        <p class="descripcion-pagina">${esc(ep.descripcion)}</p>
        <p class="datos-episodio">${ep.fechaPublicacion ? '<time datetime="' + esc(String(ep.fechaPublicacion).slice(0,10)) + '">' + esc(String(ep.fechaPublicacion).slice(0,10)) + '</time>' : ''}${ep.duracion ? ' · <span class="duracion">' + esc(ep.duracion) + '</span>' : ''}</p>
        ${imgTag(img, true)}
        ${ep.audio ? '<section class="reproductor" aria-label="Escucha el episodio"><h2>Escucha el episodio</h2><audio controls preload="metadata" src="' + esc(ep.audio) + '"></audio></section>' : ''}
        ${ep.tldr ? '<aside class="tldr"><h2>Respuesta rápida</h2><p>' + esc(ep.tldr) + '</p></aside>' : ''}
        ${bloqueHtml}
        <div class="cuerpo-articulo">
${parseado.html}
        </div>
        ${ep.veredicto ? '<aside class="veredicto"><p>' + esc(ep.veredicto) + '</p></aside>' : ''}
        ${fuentes}
      </article>
      <nav class="anterior-siguiente" aria-label="Episodio anterior y siguiente">
        <a href="/articulos/${anterior.slug}/"><span>← Anterior</span><strong>${esc(anterior.titulo)}</strong></a>
        <a class="siguiente" href="/articulos/${siguiente.slug}/"><span>Siguiente →</span><strong>${esc(siguiente.titulo)}</strong></a>
      </nav>
      <section class="relacionados" aria-labelledby="relacionados-titulo">
        <h2 id="relacionados-titulo">Sigue escuchando</h2>
        <div class="parrilla">${relacionados.map(tarjeta).join('')}</div>
      </section>
    </main>
    ${pieHtml()}
  </div>${piePagina}`;
}

function paginaCategoria(cat) {
  const deLaCategoria = episodios.filter(ep => ep.categoriaSlug === cat.slug);
  const canonical = urlAbsoluta('/categorias/' + cat.slug + '/');
  const ruta = [
    { nombre: 'Inicio', href: '/' },
    { nombre: cat.nombre, href: '/categorias/' + cat.slug + '/' }
  ];
  const img = { src: cat.portada || cat.imagen || '', alt: cat.alt || ('Ilustración de ' + cat.nombre), ancho: cat.portada ? 960 : (cat.ancho || 1408), alto: cat.portada ? 540 : (cat.alto || 1760), clase: 'hero-img categoria-portada' };
  return cabeza({
    titulo: cat.nombre + ' | ' + MARCA,
    descripcion: cat.metaDescripcion || cat.descripcion,
    canonical, tipo: 'website', imagen: urlImagenPublica(img.src),
    jsonld: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage', name: cat.nombre, description: cat.metaDescripcion || cat.descripcion,
          url: canonical, inLanguage: 'es-MX',
          author: { '@type': 'Organization', name: MARCA, url: DOMINIO + '/' }, editor: { '@type': 'Organization', name: MARCA, url: DOMINIO + '/' }
        },
        {
          '@type': 'ItemList', name: cat.nombre, url: canonical, numberOfItems: deLaCategoria.length,
          itemListElement: deLaCategoria.map((ep, i) => ({
            '@type': 'ListItem', position: i + 1,
            url: urlAbsoluta('/articulos/' + ep.slug + '/'), name: ep.titulo
          }))
        },
        migasJsonLd(ruta)
      ]
    }
  }) + `
<body>
  <a class="skip-link" href="#contenido">Saltar al contenido principal</a>${capaCarga}  <div id="app">
    <main id="contenido" class="pagina contenedor" tabindex="-1">
      ${migas(ruta)}
      <section class="categoria-hero">
        <h1>${esc(cat.nombre)}</h1>
        <p class="descripcion-pagina">${esc(cat.descripcion)}</p>
        ${imgTag(img, true)}
      </section>
      <section aria-labelledby="episodios-categoria">
        <h2 id="episodios-categoria">Episodios</h2>
        <div class="parrilla">${deLaCategoria.map(tarjeta).join('')}</div>
      </section>
      <nav aria-label="Otras categorías"><h2>Otras categorías</h2><ul>${categorias.filter(c => c.slug !== cat.slug).map(c => '<li><a href="/categorias/' + c.slug + '/">' + esc(c.nombre) + '</a></li>').join('')}</ul></nav>
    </main>
    ${pieHtml()}
  </div>${piePagina}`;
}

function paginaAcerca() {
  const canonical = urlAbsoluta('/acerca-de/');
  const ruta = [
    { nombre: 'Inicio', href: '/' },
    { nombre: 'Acerca de', href: '/acerca-de/' }
  ];
  /* Acerca de anuncia siempre el publicado más reciente (episodios
     ya viene filtrado y ordenado), no el destacado fijo del hero. */
  const destacado = episodios[0];
  return cabeza({
    titulo: 'Acerca de DeCuriosos | Humor absurdo y curiosidad',
    descripcion: 'DeCuriosos es una página web con episodios cortitos de humor absurdo para leer y escuchar: misterios domésticos, animales con problemas humanos y ¿qué pasaría si?',
    canonical, tipo: 'website',
    imagen: urlImagenPublica(respaldo && respaldo.config && respaldo.config.imagenPrincipal),
    base: '../',
    jsonld: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'AboutPage', name: 'Acerca de DeCuriosos', url: canonical, inLanguage: 'es-MX',
          author: { '@type': 'Organization', name: MARCA, url: DOMINIO + '/' },
          publisher: { '@type': 'Organization', name: MARCA, url: DOMINIO + '/' }
        },
        migasJsonLd(ruta)
      ]
    }
  }) + `
<body>
  <a class="skip-link" href="#contenido">Saltar al contenido principal</a>${capaCarga}  <div id="app">
    <main id="contenido" class="pagina contenedor articulo-ancho" tabindex="-1">
      ${migas(ruta)}
      <article class="articulo">
        <p class="etiqueta">Humor absurdo, sin prisa</p>
        <h1>Acerca de DeCuriosos</h1>
        <img class="chispa-balanceo chispa-acerca" src="/img/chispa/pensativa.svg" alt="Chispa, la mascota de DeCuriosos, con una gran pregunta" width="220" height="220">
        <div class="cuerpo-articulo">
          <p><strong>Chispa es nuestra mascota oficial</strong>: una bolita crema con guantes blancos que vive preguntándose cosas. Si ves un signo de interrogación amarillo flotando por la página, es ella.</p>
          <p><strong>DeCuriosos es una página web con audios</strong>: episodios cortitos de humor absurdo y curiosidad para leer y escuchar con un café en la mano. Calcetines que desaparecen en la lavadora, gatos que son jefes, palomas inspectoras de la ciudad y lunes opcionales: tomamos una idea cotidiana o imposible y la seguimos hasta que empieza a causar problemas.</p>
          <h2>Las categorías</h2>
          <ul>${categorias.map(c => '<li><a href="/categorias/' + c.slug + '/">' + esc(c.nombre) + '</a>: ' + esc(c.descripcion) + '.</li>').join('')}</ul>
          <h2>Cómo se hace cada episodio</h2>
          <p>Cada episodio nace de una pregunta ridícula llevada muy en serio. Primero se escribe el guion en español mexicano hablado, con frases cortas y remates de comedia; después se graba con una sola voz, enérgica y fácil de escuchar, con su saludo y despedida de la casa y unos segundos de silencio al final para que el siguiente episodio no entre de golpe. La portada se ilustra a la medida y el texto completo queda en la página para quien prefiera leerlo.</p>
          <h2>El episodio más reciente</h2>
          <p>El catálogo crece episodio a episodio.${destacado ? ' El más reciente es <a href="/articulos/' + destacado.slug + '/">' + esc(destacado.titulo) + '</a>.' : ' Vuelve pronto para descubrir el siguiente.'}</p>
          <p>Donde la curiosidad no tiene límites.</p>
        </div>
      </article>
    </main>
    ${pieHtml()}
  </div>${piePagina}`;
}


/* ---------------- Respaldo generado desde Supabase ----------------
   La SPA (script.js) renderiza desde episodios-respaldo.js, no
   desde Supabase. Para que no diverja de lo editado en el admin,
   cada build con Supabase disponible reescribe ese archivo:
   - Episodios publicados: mandan los datos de Supabase (título,
     descripción, contenido HTML, fuentes, audio, imagen, SEO).
     Del respaldo del repo solo se conservan los campos que
     Supabase no tiene (id, duración exacta, alt, palabra clave,
     tldr/veredicto según el patrón de cada época).
   - Episodios programados a futuro que solo están en el respaldo
     se conservan tal cual: la SPA los oculta hasta su día y
     aparecen solos; al llegar la fecha, Supabase ya los trae.
   - Un episodio pasado que ya no está publicado en Supabase
     desaparece también de la SPA (despublicar en el admin manda).
   Si Supabase no respondió, no se toca el archivo del repo. */
const fechaMx = iso => {
  const f = new Date(iso);
  if (isNaN(f)) return String(iso || '').slice(0, 10);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(f);
};

function episodioParaRespaldo(ep) {
  const local = respaldo && (respaldo.episodios || []).find(e => e.slug === ep.slug);
  const hook = ep.tldr || '';
  const excerpt = ep.descripcion || '';
  /* Título visible: en los primeros episodios el título de
     Supabase es la versión larga SEO y el respaldo guarda el
     corto de tarjeta/H1. Si el de Supabase empieza por el corto,
     se conserva el corto; un título nuevo del admin se refleja. */
  const tituloCorto = local ? local.titulo.replace(/[?!.]+$/, '') : '';
  const titulo = local && ep.titulo !== local.titulo && tituloCorto && ep.titulo.startsWith(tituloCorto)
    ? local.titulo : ep.titulo;
  /* metaTitle: en algunos paquetes seo_title_es guarda el
     seoTitle y el metaTitle vive solo en el respaldo. Solo manda
     Supabase si su valor es nuevo respecto a ese seoTitle. */
  const metaTitle = ep.metaTitle && (!local || ep.metaTitle !== local.seoTitle)
    ? ep.metaTitle : ((local && local.metaTitle) || ep.metaTitle || '');
  /* tldr/veredicto: hook y excerpt se reparten distinto según la
     época (ver historial). Se actualiza el campo que en el
     respaldo equivalía a hook/excerpt y se conserva el custom. */
  const tldr = !local ? (hook || excerpt)
    : local.tldr === local.descripcion ? (excerpt || local.tldr)
    : (hook || local.tldr);
  const veredicto = !local ? hook
    : hook && (local.veredicto === local.tldr || hook !== local.tldr) ? hook
    : local.veredicto;
  return {
    id: (local && local.id) || 0,
    slug: ep.slug,
    titulo,
    seoTitle: ep.metaTitle || (local && local.seoTitle) || titulo,
    metaTitle,
    descripcion: excerpt,
    metaDescripcion: ep.metaDescripcion || (local && local.metaDescripcion) || excerpt,
    categoria: ep.categoria,
    duracion: ep.duracion || (local && local.duracion) || '',
    palabraClave: (local && local.palabraClave) || ep.palabraClave || '',
    fechaPublicacion: fechaMx(ep.fechaPublicacion),
    fechaModificacion: ep.fechaModificacion || fechaMx(ep.fechaPublicacion),
    audio: ep.audio || (local && local.audio) || '',
    imagen: ep.imagen || (local && local.imagen) || '',
    altImagen: ep.altImagen || (local && local.altImagen) || titulo,
    anchoImagen: ep.anchoImagen || 1200,
    altoImagen: ep.altoImagen || 750,
    tldr,
    veredicto,
    fuentes: ep.fuentes || [],
    esHtml: true,
    contenido: ep.contenido || ''
  };
}

const sinContenido = ep => {
  const { contenido, fuentes, ...ligero } = ep;
  return ligero;
};

function generarRespaldo() {
  const publicados = episodiosSupabase.map(episodioParaRespaldo);
  const slugsPublicados = new Set(publicados.map(e => e.slug));
  const programados = ((respaldo && respaldo.episodios) || []).filter(ep => {
    const fecha = String(ep.publicaEl || ep.fechaPublicacion || '').slice(0, 10);
    return ep.slug && !slugsPublicados.has(ep.slug) && fecha && fecha > HOY_MX;
  });
  const configRespaldo = { ...((respaldo && respaldo.config) || {}) };
  if (Array.isArray(configRespaldo.anunciosProximos)) {
    configRespaldo.anunciosProximos = configRespaldo.anunciosProximos
      .filter(a => a && String(a.publicaEl || a.fechaPublicacion || '').slice(0, 10) > HOY_MX)
      .sort((a, b) => String(a.publicaEl).localeCompare(String(b.publicaEl)))
      .slice(0, 1)
      .map(({ audio, ...anuncio }) => anuncio);
  }
  const datos = {
    config: configRespaldo,
    categorias: (respaldo && respaldo.categorias) || [],
    episodios: [...programados, ...publicados].map(sinContenido).sort(compararEpisodios)
  };
  return '/* ============================================================\n'
    + '   ÍNDICE LIGERO DE DEcuriosos — generado en el build desde Supabase\n'
    + '   ------------------------------------------------------------\n'
    + '   NO EDITAR A MANO en producción: scripts/prerender.mjs\n'
    + '   regenera este archivo en cada despliegue desde los\n'
    + '   artículos publicados en Supabase (panel admin), para que\n'
    + '   la SPA muestre lo mismo que el HTML prerenderizado.\n'
    + '   La copia del repo guarda config, categorías y episodios\n'
    + '   programados a futuro, y es el respaldo si Supabase no\n'
    + '   responde durante el build.\n'
    + '   ============================================================ */\n'
    + 'window.PODCAST_DATA = ' + JSON.stringify(datos, null, 2) + ';\n';
}

/* Contenido por episodio: un archivo chico por slug, generado
   desde Supabase en cada build. Solo publicados: un programado a
   futuro no deja su texto en un archivo adivinable antes de su día.
   Se limpian los archivos de episodios despublicados. */
const MARCADOR_CONTENIDO = '/* Contenido generado por scripts/prerender.mjs */';
function escribirContenidos() {
  const publicados = episodiosSupabase.map(episodioParaRespaldo);
  const vigentes = new Set(publicados.map(ep => ep.slug + '.js'));
  const carpeta = path.join(root, 'datos', 'episodios');
  fs.mkdirSync(carpeta, { recursive: true });
  for (const nombre of fs.readdirSync(carpeta)) {
    if (!nombre.endsWith('.js') || vigentes.has(nombre)) continue;
    const ruta = path.join(carpeta, nombre);
    try {
      if (fs.readFileSync(ruta, 'utf8').startsWith(MARCADOR_CONTENIDO)) fs.rmSync(ruta);
    } catch { /* si no se puede leer, no se toca */ }
  }
  for (const ep of publicados) {
    const detalle = { contenido: ep.contenido || '', fuentes: ep.fuentes || [] };
    fs.writeFileSync(path.join(carpeta, ep.slug + '.js'),
      MARCADOR_CONTENIDO + '\n'
      + 'window.PODCAST_CONTENIDOS = window.PODCAST_CONTENIDOS || {};\n'
      + 'window.PODCAST_CONTENIDOS[' + JSON.stringify(ep.slug) + '] = '
      + JSON.stringify(detalle, null, 2) + ';\n');
  }
}


/* Portada estática (index.html): el HTML inicial que lee Google
   enlaza los episodios recientes y todas las categorías, no solo
   los originales. Se regenera entre marcadores en cada build; la
   SPA reemplaza este contenido al renderizar, igual que antes. */
function actualizarPortadaEstatica() {
  const ruta = path.join(root, 'index.html');
  let htmlPortada;
  try { htmlPortada = fs.readFileSync(ruta, 'utf8'); } catch { return; }
  const recientes = episodios.slice(0, 12);
  const bloque = '      <!-- enlaces-estaticos:inicio (regenerado en cada build por scripts/prerender.mjs) -->\n'
    + '      <section aria-labelledby="episodios-iniciales">\n'
    + '        <h2 id="episodios-iniciales">Episodios recientes</h2>\n        <ul>\n'
    + recientes.map(ep => '          <li><a href="articulos/' + ep.slug + '/">' + esc(ep.titulo) + '</a></li>').join('\n') + '\n'
    + '        </ul>\n      </section>\n'
    + '      <nav aria-labelledby="categorias-iniciales">\n'
    + '        <h2 id="categorias-iniciales">Categorías</h2>\n        <ul>\n'
    + categorias.map(c => '          <li><a href="categorias/' + c.slug + '/">' + esc(c.nombre) + '</a></li>').join('\n') + '\n'
    + '        </ul>\n      </nav>\n'
    + '      <!-- enlaces-estaticos:fin -->';
  const nuevo = htmlPortada.replace(
    /      <!-- enlaces-estaticos:inicio[\s\S]*?<!-- enlaces-estaticos:fin -->/, bloque);
  if (nuevo !== htmlPortada) fs.writeFileSync(ruta, nuevo);
}
actualizarPortadaEstatica();

/* ---------------- Escritura de páginas ---------------- */
function limpiarGeneradas(carpeta, slugsVigentes) {
  const base = path.join(root, carpeta);
  if (!fs.existsSync(base)) return;
  for (const nombre of fs.readdirSync(base)) {
    if (slugsVigentes.has(nombre)) continue;
    const indice = path.join(base, nombre, 'index.html');
    try {
      if (fs.existsSync(indice) && fs.readFileSync(indice, 'utf8').includes(MARCADOR)) {
        fs.rmSync(path.join(base, nombre), { recursive: true, force: true });
      }
    } catch { /* si no se puede leer, no se toca */ }
  }
}
const escribir = (rutaRelativa, contenido) => {
  const destino = path.join(root, rutaRelativa);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, contenido);
};

limpiarGeneradas('articulos', new Set(episodios.map(e => e.slug)));
limpiarGeneradas('categorias', new Set(categorias.map(c => c.slug)));
episodios.forEach((ep, i) => escribir(path.join('articulos', ep.slug, 'index.html'), paginaArticulo(ep, i)));
categorias.forEach(cat => escribir(path.join('categorias', cat.slug, 'index.html'), paginaCategoria(cat)));
escribir(path.join('acerca-de', 'index.html'), paginaAcerca());


/* ---------------- RSS podcast (Spotify / Apple) ----------------
   Feed en /podcast.xml con liberación escalonada: la config y
   la selección viven en scripts/feed-podcast.mjs (lanzamiento,
   12 iniciales, 3 por semana del catálogo, reno en diciembre,
   episodios nuevos el mismo día). Los programados a futuro ya
   vienen filtrados de `episodios`. El tamaño del enclosure se
   pide con HEAD a Supabase; si falla, queda 0 y se avisa. */
async function generarFeedPodcast() {
  const conAudio = episodiosDelFeed(episodios, HOY_MX);
  const tamanos = await Promise.all(conAudio.map(async ep => {
    try {
      const r = await fetch(ep.audio, { method: 'HEAD' });
      return Number(r.headers.get('content-length')) || 0;
    } catch { return 0; }
  }));
  const sinTamano = conAudio.filter((ep, i) => !tamanos[i]).map(ep => ep.slug);
  if (sinTamano.length) console.warn('RSS: sin tamaño de audio para ' + sinTamano.join(', '));
  const fechaRfc = valor => {
    const texto = String(valor || '');
    const d = /^\d{4}-\d{2}-\d{2}$/.test(texto)
      ? new Date(texto + 'T12:00:00-06:00') : new Date(texto);
    return isNaN(d) ? new Date().toUTCString() : d.toUTCString();
  };
  const duracionFeed = duracion => {
    const m = String(duracion || '').match(/(\d+):(\d{2})/);
    return m ? Number(m[1]) + ':' + m[2] : '';
  };
  const descripcionFeed = 'Humor absurdo y curiosidad en español mexicano: misterios domésticos, animales con problemas humanos, ¿qué pasaría si?, ciencia sin bata, historia mal contada y archivos raros. Episodios cortitos para escuchar sin prisa. Dónde la curiosidad no tiene límites.';
  const items = conAudio.map((ep, i) => {
    const enlace = urlAbsoluta('/articulos/' + ep.slug + '/');
    const descripcion = sinHtml(sinMarkdown(ep.descripcion || ep.tldr || ep.metaDescripcion || ep.titulo));
    return [
      '    <item>',
      '      <title>' + esc(ep.titulo) + '</title>',
      '      <link>' + esc(enlace) + '</link>',
      '      <guid isPermaLink="true">' + esc(enlace) + '</guid>',
      '      <pubDate>' + fechaRfc(ep.fechaFeed || ep.fechaPublicacion) + '</pubDate>',
      '      <description>' + esc(descripcion) + '</description>',
      '      <category>' + esc(ep.categoria || '') + '</category>',
      '      <enclosure url="' + esc(ep.audio) + '" length="' + tamanos[i] + '" type="audio/mpeg"/>',
      '      <itunes:author>' + MARCA + '</itunes:author>',
      '      <itunes:summary>' + esc(descripcion) + '</itunes:summary>',
      duracionFeed(ep.duracion) ? '      <itunes:duration>' + duracionFeed(ep.duracion) + '</itunes:duration>' : '',
      ep.imagen ? '      <itunes:image href="' + esc(urlImagenPublica(ep.imagen)) + '"/>' : '',
      '      <itunes:explicit>false</itunes:explicit>',
      '    </item>'
    ].filter(Boolean).join('\n');
  }).join('\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom">\n'
    + '  <channel>\n'
    + '    <title>' + MARCA + '</title>\n'
    + '    <link>' + DOMINIO + '/</link>\n'
    + '    <atom:link href="' + DOMINIO + '/podcast.xml" rel="self" type="application/rss+xml"/>\n'
    + '    <description>' + esc(descripcionFeed) + '</description>\n'
    + '    <language>es-MX</language>\n'
    + '    <copyright>© ' + MARCA + '</copyright>\n'
    + '    <lastBuildDate>' + new Date().toUTCString() + '</lastBuildDate>\n'
    + '    <image><url>' + DOMINIO + '/img/portada-podcast.jpg</url><title>' + MARCA + '</title><link>' + DOMINIO + '/</link></image>\n'
    + '    <itunes:author>' + MARCA + '</itunes:author>\n'
    + '    <itunes:summary>' + esc(descripcionFeed) + '</itunes:summary>\n'
    + '    <itunes:owner><itunes:name>' + MARCA + '</itunes:name><itunes:email>hola@decuriosos.com</itunes:email></itunes:owner>\n'
    + '    <itunes:image href="' + DOMINIO + '/img/portada-podcast.jpg"/>\n'
    + '    <itunes:category text="Comedy"/>\n'
    + '    <itunes:category text="Society &amp; Culture"/>\n'
    + '    <itunes:explicit>false</itunes:explicit>\n'
    + '    <itunes:type>episodic</itunes:type>\n'
    + items + '\n'
    + '  </channel>\n</rss>\n';
}
escribir('podcast.xml', await generarFeedPodcast());

/* ---------------- Sitemap, robots y extras ---------------- */
const urls = [
  { loc: DOMINIO + '/' },
  { loc: DOMINIO + '/legal' },
  { loc: DOMINIO + '/acerca-de/' },
  ...categorias.map(c => ({ loc: urlAbsoluta('/categorias/' + c.slug + '/') })),
  ...episodios.map(ep => ({ loc: urlAbsoluta('/articulos/' + ep.slug + '/'), lastmod: ep.fechaModificacion || ep.fechaPublicacion }))
];
escribir('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + urls.map(u => '  <url><loc>' + u.loc + '</loc>' + (u.lastmod ? '<lastmod>' + u.lastmod + '</lastmod>' : '') + '</url>').join('\n')
  + '\n</urlset>\n');
escribir('robots.txt', 'User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /admin\n\nSitemap: ' + DOMINIO + '/sitemap.xml\n');

const adminPath = path.join(root, 'admin.html');
if (fs.existsSync(adminPath)) {
  const h = fs.readFileSync(adminPath, 'utf8');
  if (!/name="robots"/.test(h)) {
    fs.writeFileSync(adminPath, h.replace('</head>', '<meta name="robots" content="noindex,nofollow">\n</head>'));
  }
}
escribir('articulo.html', '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><title>Redirigiendo… — ' + MARCA + '</title><noscript><meta http-equiv="refresh" content="0;url=/"></noscript><script>var m=location.search.match(/[?&]slug=([\\w-]+)/);location.replace(m?("/articulos/"+m[1]+"/"):"/");</script></head><body><p>Este episodio se mudó a <a href="/">DeCuriosos</a>.</p></body></html>');

/* Respaldo de la SPA regenerado desde Supabase (antes del hash
   del service worker, para que el cambio de contenido también
   cambie la versión y los visitantes recurrentes actualicen). */
if (fuente === 'Supabase' && episodiosSupabase.length) {
  escribir('episodios-respaldo.js', generarRespaldo());
  escribirContenidos();
}

/* Imagen OG: el JPG vive en el repo como base64 (subida binaria
   no disponible) y el build lo materializa como img/og-decuriosos.jpg. */
for (const nombre of ['og-decuriosos.jpg', 'portada-podcast.jpg', 'portada-piloto-archivos-raros.webp']) {
  const rutaB64 = path.join(root, 'img', nombre + '.b64');
  if (fs.existsSync(rutaB64)) {
    fs.writeFileSync(path.join(root, 'img', nombre),
      Buffer.from(fs.readFileSync(rutaB64, 'utf8'), 'base64'));
  }
}

/* Minificación en build (esbuild): script, estilos e índice se
   sirven minificados; el código fuente del repo no cambia porque
   esto corre sobre la copia del build. Si esbuild no está, se
   sigue sin minificar en vez de romper el deploy. */
try {
  const esbuild = await import('esbuild');
  for (const archivo of ['script.js', 'styles.css', 'consent.js']) {
    const ruta = path.join(root, archivo);
    if (!fs.existsSync(ruta)) continue;
    const antes = fs.statSync(ruta).size;
    const resultado = await esbuild.transform(fs.readFileSync(ruta, 'utf8'), {
      loader: archivo.endsWith('.css') ? 'css' : 'js', minifyWhitespace: true, minifySyntax: true
    });
    fs.writeFileSync(ruta, resultado.code);
    console.log('Minificado ' + archivo + ': ' + antes + ' -> ' + resultado.code.length + ' bytes');
  }
} catch (e) {
  console.log('Sin minificar (esbuild no disponible): ' + e.message);
}

/* Versión automática del service worker: hash del contenido de los
   archivos que cachea. Si cambia cualquiera, cambia VERSION y los
   visitantes recurrentes actualizan sin depender de subirla a mano. */
const ARCHIVOS_CACHEADOS = ['index.html', 'legal.html', 'styles.css', 'script.js',
  'config.js', 'consent.js', 'episodios-respaldo.js', 'manifest.webmanifest', 'sw.js'];
const hash = crypto.createHash('sha256');
for (const archivo of ARCHIVOS_CACHEADOS) {
  const ruta = path.join(root, archivo);
  if (fs.existsSync(ruta)) hash.update(archivo).update(fs.readFileSync(ruta));
}
/* El contenido vive fuera del índice: un cambio solo de texto en el
   admin también debe cambiar la versión del service worker. */
const carpetaContenidos = path.join(root, 'datos', 'episodios');
if (fs.existsSync(carpetaContenidos)) {
  for (const nombre of fs.readdirSync(carpetaContenidos).sort()) {
    if (nombre.endsWith('.js')) {
      hash.update('datos/episodios/' + nombre)
        .update(fs.readFileSync(path.join(carpetaContenidos, nombre)));
    }
  }
}
const versionSw = 'decuriosos-' + hash.digest('hex').slice(0, 10);
const rutaSw = path.join(root, 'sw.js');
if (fs.existsSync(rutaSw)) {
  const sw = fs.readFileSync(rutaSw, 'utf8');
  fs.writeFileSync(rutaSw, sw.replace(/var VERSION = '[^']+';/, "var VERSION = '" + versionSw + "';"));
}

console.log('✅ Prerender (' + fuente + '): ' + episodios.length + ' artículos en /articulos/, '
  + categorias.length + ' categorías en /categorias/, sitemap.xml, robots.txt, podcast.xml, admin noindex.');
