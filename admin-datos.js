/* =========================================================
   admin-datos.js — CRUD de Datos Inútiles dentro del admin
   Se auto-integra: inyecta su nav/tab, su vista y su drawer.
   ========================================================= */
(function () {
  'use strict';
  var CFG = window.QPS_CONFIG;
  if (!CFG || !CFG.supabase || !CFG.supabase.url) return;
    var CATS = window.QPS_DATOS_CATS || {
    criaturas: { emoji: '🦕', es: 'Criaturas', en: 'Creatures' },
    cuerpo: { emoji: '🧠', es: 'Cuerpo humano', en: 'Human body' },
    planeta: { emoji: '🌊', es: 'Espacio y Tierra', en: 'Space & Earth' },
    historia: { emoji: '🏛️', es: 'Historia absurda', en: 'Absurd history' }
  };
  var EMOJI = { criaturas:'🦕', cuerpo:'🧠', planeta:'🌊', historia:'🏛️', animales:'🐾', espacio:'🚀', musica:'🎵', internet:'🌐' };
  function rebuildCatSelects() {
    var opts = Object.keys(CATS).map(function (k) { return '<option value="' + k + '">' + CATS[k].emoji + ' ' + esc(CATS[k].es) + '</option>'; }).join('');
    var f = $('da-cat');
    if (f) { var kv = f.value; f.innerHTML = '<option value="all">Todas las categorías</option>' + opts; f.value = CATS[kv] ? kv : 'all'; cat = f.value; }
    var g = $('da-f-cat');
    if (g) { var gv = g.value; g.innerHTML = opts; if (CATS[gv]) g.value = gv; }
  }
  function refreshCats() {
    var src = window.QPS_ADMIN_CATEGORIES;
    if (!src || !src.length) return;
    var next = {};
    src.forEach(function (c) { next[c.slug] = { emoji: EMOJI[c.slug] || (CATS[c.slug] && CATS[c.slug].emoji) || '🧪', es: c.label_es, en: c.label_en }; });
    rows.forEach(function (r) { if (!next[r.cat]) next[r.cat] = CATS[r.cat] || { emoji: '🧪', es: r.cat, en: r.cat }; });
    CATS = next;
    rebuildCatSelects();
    if (loaded) render();
  }
  window.addEventListener('qps:categories', refreshCats);
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  var slug = function (s) { return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); };
  var icons = function () { if (window.lucide && window.lucide.createIcons) window.lucide.createIcons(); };
  var fmt = function (iso) { var d = new Date(iso); return isNaN(d.getTime()) ? '' : d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }); };

  var rows = [], loaded = false, loadError = null;
  var q = '', cat = 'all', sort = 'manual', view = 'all';
  var selection = {};
  var editingId = null, idTouched = false, previewFlipped = false;
  var dragId = null, dropHint = null;
  var undoData = null, undoTimer = null, toastTimer = null;
  var token = null;
  var VIEWS_KEY = 'qps_datos_views', STATE_KEY = 'qps_datos_view_state';

  var sb = window.supabase ? window.supabase.createClient(CFG.supabase.url, CFG.supabase.publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storage: window.sessionStorage } }) : null;

  function savedViews() { try { return JSON.parse(localStorage.getItem(VIEWS_KEY) || '{}'); } catch (e) { return {}; } }
  function persistState() { try { localStorage.setItem(STATE_KEY, JSON.stringify({ q: q, cat: cat, sort: sort, view: view })); } catch (e) {} }
  function restoreState() {
    try {
      var s = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
      if (s) { q = s.q || ''; cat = s.cat || 'all'; sort = s.sort || 'manual'; view = s.view || 'all'; }
    } catch (e) {}
  }

  /* ---------- DOM ---------- */
  function build() {
    var anyView = document.querySelector('.admin-view');
    var host = anyView ? anyView.parentNode : (document.getElementById('workspace') || document.body);
    var sec = document.createElement('section');
    sec.className = 'admin-view da-view';
    sec.id = 'datos-view';
    sec.hidden = true;
    sec.innerHTML =
      '<div class="da-head"><div><h1 class="admin-view-title">Datos curiosos</h1>' +
      '<p class="da-sub">Verdades a medias, documentadas con cariño. Se publican al instante en el laboratorio.</p></div>' +
      '<div class="da-head-actions"><span class="da-sync" id="da-sync">Conectando…</span>' +
      '<button type="button" class="da-btn da-btn-primary" id="da-new-mobile"><i data-lucide="zap" class="lucide-icon"></i>Acciones</button></div></div>' +
      '<div class="da-toolbar">' +
      '<input class="da-input da-search" id="da-q" type="search" placeholder="Buscar por título, texto o veredicto…" aria-label="Buscar datos">' +
      '<select class="da-input" id="da-cat" aria-label="Filtrar por categoría"><option value="all">Todas las categorías</option>' +
      Object.keys(CATS).map(function (k) { return '<option value="' + k + '">' + CATS[k].emoji + ' ' + esc(CATS[k].es) + '</option>'; }).join('') + '</select>' +
      '<select class="da-input" id="da-sort" aria-label="Ordenar"><option value="manual">Orden manual</option><option value="title">Título A–Z</option><option value="recent">Más recientes</option><option value="category">Por categoría</option></select>' +
      '<select class="da-input" id="da-views" aria-label="Vistas guardadas"></select>' +
      '<button type="button" class="da-btn" id="da-save-view"><i data-lucide="bookmark-plus" class="lucide-icon"></i>Guardar vista</button>' +
      '<button type="button" class="da-btn" id="da-del-view" hidden><i data-lucide="bookmark-x" class="lucide-icon"></i></button>' +
      '</div>' +
      '<div class="da-bulk" id="da-bulk" hidden><span id="da-bulk-count"></span>' +
      '<button type="button" class="da-btn da-btn-danger" id="da-bulk-del"><i data-lucide="trash-2" class="lucide-icon"></i>Eliminar seleccionados</button>' +
      '<button type="button" class="da-btn" id="da-bulk-clear">Limpiar selección</button></div>' +
      '<div class="da-list-wrap" id="da-list-wrap"><div class="da-list" id="da-list"></div></div>' +
      '<div class="da-empty" id="da-empty" hidden></div>' +
      '<div class="da-error" id="da-error" hidden></div>';
    host.appendChild(sec);

    var scrim = document.createElement('div');
    scrim.className = 'da-scrim'; scrim.id = 'da-scrim'; scrim.hidden = true;
    document.body.appendChild(scrim);
    var drawer = document.createElement('aside');
    drawer.className = 'da-drawer'; drawer.id = 'da-drawer'; drawer.hidden = true;
    drawer.setAttribute('aria-label', 'Editor de dato curioso');
    drawer.innerHTML =
      '<div class="da-drawer-head"><h2 id="da-drawer-title">Nuevo dato</h2>' +
      '<button type="button" class="da-icon-btn" id="da-close" aria-label="Cerrar editor"><i data-lucide="x" class="lucide-icon"></i></button></div>' +
      '<div class="da-drawer-body">' +
      '<div><div class="da-preview-head"><h3>Vista previa en vivo</h3>' +
      '<button type="button" class="da-btn" id="da-flip"><i data-lucide="rotate-3d" class="lucide-icon"></i>Voltear</button></div>' +
      '<div class="da-preview-card" id="da-preview"></div></div>' +
      '<form class="da-form" id="da-form" novalidate>' +
      '<div class="da-field-row"><div class="da-field"><label for="da-f-id">Identificador (slug)</label><input class="da-input" id="da-f-id" type="text" placeholder="trex-plumas"></div>' +
      '<div class="da-field"><label for="da-f-cat">Categoría</label><select class="da-input" id="da-f-cat">' +
      Object.keys(CATS).map(function (k) { return '<option value="' + k + '">' + CATS[k].emoji + ' ' + esc(CATS[k].es) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="da-field"><label for="da-f-img">Ruta de imagen (2:3, ej. datos/trex-plumas.png)</label><input class="da-input" id="da-f-img" type="text" placeholder="datos/mi-dato.png"></div>' +
      '<div class="da-field"><label for="da-f-order">Orden manual</label><input class="da-input" id="da-f-order" type="number" min="1" step="1" value="1"></div>' +
      '<div class="da-field-row"><div class="da-field"><label for="da-f-status">Estado</label><select class="da-input" id="da-f-status"><option value="published">Publicado</option><option value="draft">Borrador</option></select></div>' +
      '<div class="da-field"><label for="da-f-tags">Etiquetas</label><input class="da-input" id="da-f-tags" type="text" placeholder="dinosauros, plumas, ciencia"></div></div>' +
      '<span class="da-lang-tag">ES · obligatorio</span>' +
      '<div class="da-field"><label for="da-f-titulo">Título</label><input class="da-input" id="da-f-titulo" type="text" placeholder="El T-Rex tenía plumas"></div>' +
      '<div class="da-field"><label for="da-f-texto">Texto documental</label><textarea id="da-f-texto" placeholder="En 2016, varios estudios confirmaron…"></textarea></div>' +
      '<div class="da-field"><label for="da-f-veredicto">Veredicto</label><input class="da-input" id="da-f-veredicto" type="text" placeholder="Jurassic Park no era terror…"></div>' +
      '<span class="da-lang-tag">EN · opcional</span>' +
      '<div class="da-field"><button type="button" class="da-btn" id="da-translate"><i data-lucide="languages" class="lucide-icon"></i>Traducir ES → EN</button></div>' +
      '<div class="da-field"><label for="da-f-titulo-en">Title</label><input class="da-input" id="da-f-titulo-en" type="text"></div>' +
      '<div class="da-field"><label for="da-f-texto-en">Documentary text</label><textarea id="da-f-texto-en"></textarea></div>' +
      '<div class="da-field"><label for="da-f-veredicto-en">Verdict</label><input class="da-input" id="da-f-veredicto-en" type="text"></div>' +
      '<div class="da-field"><label for="da-f-tags-en">Tags (separadas por coma)</label><input class="da-input" id="da-f-tags-en" type="text" placeholder="dinosaurs, feathers, science"></div>' +
      '<div class="da-field"><label>Fuentes de investigación</label><div id="dato-sources-editor" class="src-editor"></div></div>' +
      '</form></div>' +
      '<div class="da-drawer-foot"><button type="button" class="da-btn" id="da-cancel">Cancelar</button>' +
      '<button type="button" class="da-btn" id="da-save-draft"><i data-lucide="file-clock" class="lucide-icon"></i><span class="da-lbl-full">Guardar borrador</span><span class="da-lbl-short">Borrador</span></button>' +
      '<button type="button" class="da-btn da-btn-primary" id="da-save"><i data-lucide="save" class="lucide-icon"></i><span class="da-lbl-full">Guardar y publicar</span><span class="da-lbl-short">Publicar</span></button></div>';
    document.body.appendChild(drawer);
    var toast = document.createElement('div');
    toast.className = 'da-toast'; toast.id = 'da-toast'; toast.hidden = true;
    toast.innerHTML = '<span id="da-toast-msg"></span><button type="button" id="da-toast-act" hidden></button>';
    document.body.appendChild(toast);

    /* Nav + tab */
    var navBtn = document.createElement('button');
    navBtn.type = 'button'; navBtn.className = 'admin-nav-item'; navBtn.setAttribute('data-view', 'datos');
    navBtn.innerHTML = '<span class="admin-nav-icon"><i data-lucide="sparkles" class="lucide-icon"></i></span><span>Datos curiosos</span>';
    var navAnchor = document.querySelector('.admin-nav-item[data-view="categories"]');
    if (navAnchor && navAnchor.parentNode) navAnchor.parentNode.insertBefore(navBtn, navAnchor.nextSibling);
    else { var nav = document.querySelector('.admin-nav'); if (nav) nav.appendChild(navBtn); }
    var tabBtn = document.createElement('button');
    tabBtn.type = 'button'; tabBtn.className = 'admin-tab'; tabBtn.setAttribute('data-view', 'datos'); tabBtn.setAttribute('aria-label', 'Datos curiosos');
    tabBtn.innerHTML = '<i data-lucide="sparkles" class="lucide-icon"></i><span>Datos</span>';
    var tabAnchor = document.querySelector('.admin-tab[data-view="categories"]');
    if (tabAnchor && tabAnchor.parentNode) tabAnchor.parentNode.insertBefore(tabBtn, tabAnchor.nextSibling);
    else { var tabbar = document.querySelector('.admin-tabbar'); if (tabbar) tabbar.appendChild(tabBtn); }
    icons();
  }

  /* ---------- Cambio de vista (compatible con admin.js) ---------- */
    function showDatos() {
    document.querySelectorAll('.admin-view').forEach(function (v) {
      var on = v.id === 'datos-view';
      v.hidden = !on;
      v.classList.toggle('active', on);
    });
    document.querySelectorAll('.admin-nav-item,.admin-tab').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-view') === 'datos'); });
    if (!loaded && !loadError) loadRows();
  }
  function hideDatos() {
    var v = $('datos-view');
    if (v) { v.hidden = true; v.classList.remove('active'); }
    document.querySelectorAll('[data-view="datos"]').forEach(function (b) { b.classList.remove('active'); });
    closeDrawer();
  }

  /* ---------- API ---------- */
  function headers(extra) {
    var h = { apikey: CFG.supabase.publishableKey, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return Object.assign(h, extra || {});
  }
  function url(path) { return new URL('/rest/v1/' + path, CFG.supabase.url).toString(); }
  function setSync(state) {
    var el = $('da-sync'); if (!el) return;
    el.classList.toggle('is-loading', state === 'loading');
    el.classList.toggle('is-error', state === 'error');
    el.textContent = state === 'loading' ? 'Sincronizando…' : (state === 'error' ? 'Sin conexión con Supabase' : 'Supabase conectado · ' + rows.length + ' datos');
  }
  async function loadRows() {
    setSync('loading');
    renderSkeleton();
    try {
      await ensureToken();
      var r = await fetch(url('datos?select=*&order=sort_order.asc,created_at.asc'), { headers: headers() });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      rows = await r.json();
      loaded = true; loadError = null;
      setSync('ok'); render();
    } catch (e) {
      loadError = e; setSync('error');
      $('da-list-wrap').hidden = true;
      var box = $('da-error'); box.hidden = false;
      box.innerHTML = '<strong>No se pudieron cargar los datos</strong><p>' + esc(e.message) + '. Revisa tu sesión o la conexión.</p><button type="button" class="da-btn da-btn-primary" id="da-retry">Reintentar</button>';
      $('da-retry').addEventListener('click', function () { box.hidden = true; $('da-list-wrap').hidden = false; loadRows(); });
    }
    refreshCats();
  }
async function ensureToken() {
  if (!sb) return;
  try { var s = await sb.auth.getSession(); token = s && s.data && s.data.session ? s.data.session.access_token : null; } catch (e) { token = null; }
}
async function persist(method, path, body, prefer) {
  await ensureToken();
  var r = await fetch(url(path), { method: method, headers: headers({ Prefer: prefer || 'return=minimal' }), body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r;
} 

  /* ---------- Render ---------- */
  function filtered() {
    var list = rows.filter(function (r) {
      if (cat !== 'all' && r.cat !== cat) return false;
      if (view === 'untranslated' && r.texto_en) return false;
      if (view === 'drafts' && r.status !== 'draft') return false;
      if (view === 'published' && r.status === 'draft') return false;
      if (q) {
        var hay = norm([r.titulo, r.texto, r.veredicto, r.id, r.titulo_en].join(' '));
        if (hay.indexOf(norm(q)) === -1) return false;
      }
      return true;
    });
    if (sort === 'title') list.sort(function (a, b) { return a.titulo.localeCompare(b.titulo, 'es'); });
    else if (sort === 'recent') list.sort(function (a, b) { return (a.updated_at < b.updated_at ? 1 : -1); });
    else if (sort === 'category') list.sort(function (a, b) { return a.cat.localeCompare(b.cat) || (a.sort_order - b.sort_order); });
    else list.sort(function (a, b) { return a.sort_order - b.sort_order; });
    return list;
  }
  function renderSkeleton() {
    $('da-empty').hidden = true; $('da-error').hidden = true; $('da-list-wrap').hidden = false;
    $('da-list').innerHTML = '<div class="da-skeleton">' + [0, 1, 2, 3].map(function () {
      return '<div class="da-skel-row"><div class="da-skel da-skel-thumb"></div><div class="da-skel da-skel-line"></div><div class="da-skel da-skel-line short"></div></div>';
    }).join('') + '</div>';
  }
  function thumbHtml(r) {
    var c = CATS[r.cat] || { emoji: '🧪' };
    return '<div class="da-thumb"><img src="' + esc(r.img) + '" alt="" loading="lazy" data-th="' + esc(r.id) + '"><div class="da-grad da-grad-' + esc(r.cat) + '" hidden>' + c.emoji + '</div></div>';
  }
  function render() {
    var list = filtered();
    var selCount = Object.keys(selection).filter(function (k) { return selection[k]; }).length;
    var bulk = $('da-bulk');
    bulk.hidden = selCount === 0;
    $('da-bulk-count').textContent = selCount + ' seleccionado' + (selCount === 1 ? '' : 's');
    var wrap = $('da-list-wrap'), empty = $('da-empty');
    if (!list.length) {
      wrap.hidden = true; empty.hidden = false;
      empty.innerHTML = rows.length
        ? '<strong>Ningún dato coincide</strong><p>Ajusta la búsqueda, la categoría o la vista guardada.</p><button type="button" class="da-btn" id="da-clear-filters">Limpiar filtros</button>'
        : '<strong>El laboratorio está vacío</strong><p>Crea el primer dato curioso y aparecerá al instante en la portada y en /datos.html.</p><button type="button" class="da-btn da-btn-primary" id="da-empty-new">Crear primer dato</button>';
      var cf = $('da-clear-filters'); if (cf) cf.addEventListener('click', function () { q = ''; cat = 'all'; view = 'all'; $('da-q').value = ''; $('da-cat').value = 'all'; rebuildViews(); render(); persistState(); });
      var en = $('da-empty-new'); if (en) en.addEventListener('click', function () { openDrawer(null); });
    } else {
      empty.hidden = true; wrap.hidden = false;
      $('da-list').innerHTML = list.map(function (r) {
        var c = CATS[r.cat] || { emoji: '🧪', es: r.cat };
        return '<div class="da-row" draggable="true" data-id="' + esc(r.id) + '">' +
          '<label class="da-check"><input type="checkbox" data-sel="' + esc(r.id) + '"' + (selection[r.id] ? ' checked' : '') + ' aria-label="Seleccionar ' + esc(r.titulo) + '"></label>' +
          '<span class="da-grip" title="Arrastrar para reordenar"><i data-lucide="grip-vertical" class="lucide-icon"></i></span>' +
          thumbHtml(r) +
          '<div class="da-row-main"><p class="da-row-title">' + esc(r.titulo) + '</p>' +
          '<p class="da-row-meta"><span class="da-cat-badge">' + c.emoji + ' ' + esc(c.es) + '</span>' +
          '<span class="' + (r.status === 'draft' ? 'da-status-draft' : 'da-status-pub') + '">' + (r.status === 'draft' ? 'Borrador' : 'Publicado') + '</span>' +
          '<span>act. ' + esc(fmt(r.updated_at)) + '</span>' +
          '<span class="' + (r.texto_en ? 'da-lang-ok' : 'da-lang-no') + '">' + (r.texto_en ? 'EN ✓' : 'EN —') + '</span></p></div>' +
          '<div class="da-row-actions"><button type="button" class="da-icon-btn" data-edit="' + esc(r.id) + '" aria-label="Editar ' + esc(r.titulo) + '"><i data-lucide="pencil" class="lucide-icon"></i></button>' +
          '<button type="button" class="da-icon-btn da-danger" data-del="' + esc(r.id) + '" aria-label="Eliminar ' + esc(r.titulo) + '"><i data-lucide="trash-2" class="lucide-icon"></i></button></div></div>';
      }).join('');
      $('da-list').querySelectorAll('img[data-th]').forEach(function (img) {
        img.addEventListener('error', function () {
          img.hidden = true;
          var g = img.parentNode.querySelector('.da-grad'); if (g) g.hidden = false;
        });
      });
    }
    setSync(loadError ? 'error' : 'ok');
    icons();
  }
  function rebuildViews() {
    var sel = $('da-views');
    var saved = savedViews();
    sel.innerHTML = '<option value="all">Vista: todos</option><option value="drafts">Vista: borradores</option><option value="published">Vista: publicados</option><option value="untranslated">Vista: sin traducir</option>' +
      Object.keys(saved).map(function (n) { return '<option value="saved:' + esc(n) + '">★ ' + esc(n) + '</option>'; }).join('');
    sel.value = view;
    if (sel.value !== view) { sel.value = 'all'; view = 'all'; }
    $('da-del-view').hidden = view.indexOf('saved:') !== 0;
  }

  /* ---------- Toast / undo ---------- */
  function toast(msg, actionLabel, fn, isError) {
    var t = $('da-toast');
    t.hidden = false;
    t.classList.toggle('is-error', !!isError);
    $('da-toast-msg').textContent = msg;
    var act = $('da-toast-act');
    if (actionLabel && fn) {
      act.hidden = false; act.textContent = actionLabel;
      act.onclick = function () { fn(); hideToast(); };
    } else { act.hidden = true; act.onclick = null; }
    requestAnimationFrame(function () { t.classList.add('is-show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 6000);
  }
  function hideToast() { var t = $('da-toast'); if (t) { t.classList.remove('is-show'); setTimeout(function () { t.hidden = true; }, 300); } }

  /* ---------- Drawer ---------- */
  function readForm() {
    var sourcesEditor = $('dato-sources-editor');
    var sources = (sourcesEditor && window.QPS_SOURCES) ? window.QPS_SOURCES.collect(sourcesEditor) : [];
    return {
      id: slug($('da-f-id').value), cat: $('da-f-cat').value, img: $('da-f-img').value.trim(),
      sort_order: parseInt($('da-f-order').value, 10) || 1,
      titulo: $('da-f-titulo').value.trim(), texto: $('da-f-texto').value.trim(), veredicto: $('da-f-veredicto').value.trim(),
      titulo_en: $('da-f-titulo-en').value.trim(), texto_en: $('da-f-texto-en').value.trim(), veredicto_en: $('da-f-veredicto-en').value.trim(),
      status: $('da-f-status').value === 'draft' ? 'draft' : 'published',
      tags: $('da-f-tags').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean),
      tags_en: $('da-f-tags-en').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean),
      sources: sources
    };
  }
  function previewHtml(v) {
    var c = CATS[v.cat] || { emoji: '🧪', es: v.cat };
    return '<div class="da-flip">' +
      '<div class="da-face"><div class="da-front-media"><img src="' + esc(v.img) + '" alt="" data-pv-img><div class="da-grad da-grad-' + esc(v.cat) + '" hidden>' + c.emoji + '</div></div>' +
      '<div class="da-front-overlay"><p class="da-front-title">' + esc(v.titulo || 'Título del dato') + '</p><p class="da-front-hint">↻ Toca para voltear</p></div></div>' +
      '<div class="da-face da-back"><div class="da-back-body"><p class="da-back-cat">' + c.emoji + ' ' + esc(c.es) + '</p>' +
      '<p class="da-back-title">' + esc(v.titulo || 'Título del dato') + '</p>' +
      '<p class="da-back-text">' + esc(v.texto || 'El texto documental aparecerá aquí mientras escribes.') + '</p>' +
      '<p class="da-back-verdict"><strong>Veredicto:</strong> ' + esc(v.veredicto || '…') + '</p>' +
      (v.tags && v.tags.length ? '<p class="da-back-tags">' + v.tags.map(function (x) { return '<span class="da-tag-chip">' + esc(x) + '</span>'; }).join('') + '</p>' : '') +
      '</div></div></div>';
  }
  function renderPreview() {
    var box = $('da-preview');
    box.classList.toggle('is-flipped', previewFlipped);
    box.innerHTML = previewHtml(readForm());
    var img = box.querySelector('[data-pv-img]');
    if (img) img.addEventListener('error', function () { img.hidden = true; var g = img.parentNode.querySelector('.da-grad'); if (g) g.hidden = false; });
  }
  function openDrawer(id) {
    editingId = id; idTouched = !!id; previewFlipped = false;
    var r = id ? rows.filter(function (x) { return x.id === id; })[0] : null;
    $('da-drawer-title').textContent = r ? 'Editar dato' : 'Nuevo dato';
    $('da-f-id').value = r ? r.id : '';
    $('da-f-id').disabled = !!r;
    $('da-f-cat').value = r ? r.cat : 'criaturas';
    $('da-f-img').value = r ? r.img : '';
    $('da-f-order').value = r ? r.sort_order : rows.length + 1;
    $('da-f-titulo').value = r ? r.titulo : '';
    $('da-f-texto').value = r ? r.texto : '';
    $('da-f-veredicto').value = r ? r.veredicto : '';
    $('da-f-titulo-en').value = r ? (r.titulo_en || '') : '';
    $('da-f-texto-en').value = r ? (r.texto_en || '') : '';
    $('da-f-veredicto-en').value = r ? (r.veredicto_en || '') : '';
    $('da-f-status').value = r ? (r.status || 'published') : 'published';
    $('da-f-tags').value = r && r.tags ? r.tags.join(', ') : '';
    $('da-f-tags-en').value = r && r.tags_en ? r.tags_en.join(', ') : '';
    
    // Inicializar editor de fuentes
    var sourcesEditor = $('dato-sources-editor');
    if (sourcesEditor && window.QPS_SOURCES) {
      window.QPS_SOURCES.render(sourcesEditor, (r && r.sources) || []);
    }
    
    $('da-scrim').hidden = false; $('da-drawer').hidden = false;
    requestAnimationFrame(function () { $('da-scrim').classList.add('is-open'); $('da-drawer').classList.add('is-open'); });
    renderPreview();
    setTimeout(function () { $('da-f-titulo').focus(); }, 320);
  }
  function closeDrawer() {
    var d = $('da-drawer'), s = $('da-scrim');
    if (!d || d.hidden) return;
    d.classList.remove('is-open'); s.classList.remove('is-open');
    setTimeout(function () { d.hidden = true; s.hidden = true; }, 300);
    editingId = null;
  }
  async function save(forceStatus) {
    if (forceStatus) $('da-f-status').value = forceStatus;
    var v = readForm();
    var isDraft = v.status === 'draft';
    if (!v.titulo || (!isDraft && (!v.texto || !v.veredicto))) { toast(isDraft ? 'El borrador necesita al menos un título.' : 'Faltan campos obligatorios en español (título, texto y veredicto).', null, null, true); return; }
    if (!v.id) { toast('El identificador no puede quedar vacío.', null, null, true); return; }
    if (!editingId && rows.some(function (r) { return r.id === v.id; })) { toast('Ese identificador ya existe: elige otro.', null, null, true); return; }
    var btn = $('da-save'); var btnD = $('da-save-draft'); btn.disabled = true; if (btnD) btnD.disabled = true;
    var snapshot = rows.slice();
    try {
      if (editingId) {
        var i = rows.findIndex(function (r) { return r.id === editingId; });
        rows[i] = Object.assign({}, rows[i], v);
        render();
        await persist('PATCH', 'datos?id=eq.' + encodeURIComponent(editingId), v);
        toast(isDraft ? 'Borrador guardado. No es visible en el sitio.' : 'Dato actualizado. Ya está en el sitio.');
      } else {
        rows.push(v);
        render();
        await persist('POST', 'datos', v);
        toast(isDraft ? 'Borrador creado. Publícalo cuando esté listo.' : 'Dato creado. Aparece en portada y en /datos.html.');
      }
      closeDrawer();
    } catch (e) {
      rows = snapshot; render();
      toast('No se pudo guardar (' + e.message + '). Se revirtió el cambio.', null, null, true);
    } finally { btn.disabled = false; if (btnD) btnD.disabled = false; }
  }
  function removeIds(ids) {
    var removed = [];
    ids.forEach(function (id) {
      var i = rows.findIndex(function (r) { return r.id === id; });
      if (i !== -1) removed.push({ row: rows[i], index: i });
    });
    removed.sort(function (a, b) { return a.index - b.index; });
    rows = rows.filter(function (r) { return ids.indexOf(r.id) === -1; });
    ids.forEach(function (id) { delete selection[id]; });
    render();
    var filter = 'id=in.(' + ids.map(function (id) { return '"' + id + '"'; }).join(',') + ')';
    persist('DELETE', 'datos?' + filter).catch(function (e) {
      removed.forEach(function (x) { rows.splice(Math.min(x.index, rows.length), 0, x.row); });
      render(); toast('No se pudo eliminar (' + e.message + '). Restaurado.', null, null, true);
    });
    toast(removed.length + ' dato' + (removed.length === 1 ? '' : 's') + ' eliminado' + (removed.length === 1 ? '' : 's') + '.', 'Deshacer', function () {
      removed.forEach(function (x) { rows.splice(Math.min(x.index, rows.length), 0, x.row); });
      render();
      persist('POST', 'datos', removed.map(function (x) { return x.row; }), 'return=minimal').catch(function () { toast('No se pudo restaurar en la nube.', null, null, true); });
      toast('Restaurado.');
    });
  }
  function moveRow(drag, target, before) {
    var from = rows.findIndex(function (r) { return r.id === drag; });
    if (from === -1) return;
    var item = rows.splice(from, 1)[0];
    var to = rows.findIndex(function (r) { return r.id === target; });
    rows.splice(before ? to : to + 1, 0, item);
    rows.forEach(function (r, i) { r.sort_order = i + 1; });
    sort = 'manual'; $('da-sort').value = 'manual';
    render(); persistState();
    Promise.all(rows.map(function (r) { return persist('PATCH', 'datos?id=eq.' + encodeURIComponent(r.id), { sort_order: r.sort_order }); }))
      .then(function () { toast('Orden guardado.'); })
      .catch(function (e) { toast('No se pudo guardar el orden (' + e.message + ').', null, null, true); });
  }

    function exportJson() {
    var blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'datos-decuriosos.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast('JSON exportado con ' + rows.length + ' datos.');
  }
  function openSite() { window.open('datos.html', '_blank'); }
   window.QPS_DATOS_API = {
    newDatum: function () { openDrawer(null); },
    exportJson: exportJson,
    importJson: importJson,
    openSite: openSite
  };

    function importJson() {
    var input = document.createElement('input');
    input.type = 'file'; input.accept = 'application/json,.json';
    input.addEventListener('change', function () {
      var file = input.files[0]; if (!file) return;
      var reader = new FileReader();
      reader.onload = async function (e) {
        try {
          var data = JSON.parse(e.target.result);
          if (!Array.isArray(data)) throw new Error('El archivo no contiene una lista de datos.');
          var clean = data.map(function (d) {
            return {
              id: String(d.id || slug(d.titulo || '')), cat: d.cat || 'historia', img: d.img || '',
              titulo: d.titulo || '', texto: d.texto || '', veredicto: d.veredicto || '',
              titulo_en: d.titulo_en || '', texto_en: d.texto_en || '', veredicto_en: d.veredicto_en || '',
              status: d.status === 'draft' ? 'draft' : 'published',
              tags: Array.isArray(d.tags) ? d.tags : [],
              tags_en: Array.isArray(d.tags_en) ? d.tags_en : [],
              sources: Array.isArray(d.sources) ? d.sources : [],
              sort_order: Number(d.sort_order) || (rows.length + 1)
            };
          }).filter(function (d) { return d.id && d.titulo; });
          if (!clean.length) throw new Error('No hay datos válidos en el archivo.');
          await persist('POST', 'datos?on_conflict=id', clean, 'return=minimal,resolution=merge-duplicates');
          toast('📥 ' + clean.length + ' dato(s) importados.');
          await loadRows();
        } catch (err) {
          toast('No se pudo importar (' + err.message + ').', null, null, true);
        }
      };
      reader.readAsText(file);
    });
    input.click();
  }

    /* ---------- Traducción ES → EN del dato ---------- */
  async function translateDato() {
    var T = window.QPS_TRANSLATE_API;
    var fn = T && T.text ? T.text : null;
    if (!fn) { toast('El traductor no está disponible. Revisa admin-translate.js.', null, null, true); return; }
    var pairs = [
      { es: 'da-f-titulo', en: 'da-f-titulo-en' },
      { es: 'da-f-texto', en: 'da-f-texto-en' },
      { es: 'da-f-veredicto', en: 'da-f-veredicto-en' },
      { es: 'da-f-tags', en: 'da-f-tags-en', tags: true }
    ];
    var btn = $('da-translate'); var old = btn.innerHTML; btn.disabled = true;
    var done = 0, failed = 0;
    for (var i = 0; i < pairs.length; i++) {
      var p = pairs[i];
      var src = $(p.es).value.trim();
      if (!src) continue;
      btn.textContent = (i + 1) + '/' + pairs.length;
      try {
        if (p.tags) {
          var parts = src.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
          var outs = [];
          for (var k = 0; k < parts.length; k++) outs.push(await fn(parts[k]));
          $(p.en).value = outs.join(', ');
        } else {
          $(p.en).value = await fn(src);
        }
        done++;
      } catch (e) { failed++; }
    }
    btn.disabled = false; btn.innerHTML = old; icons();
    renderPreview();
    if (failed) toast('Traducción parcial: ' + failed + ' campo(s) sin traducir.', null, null, true);
    else toast(done ? 'Dato traducido al inglés (' + done + ' campos).' : 'No hay texto en español que traducir.', null, null, !done);
  }

  /* ---------- Eventos ---------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-view]');
      if (!btn) return;
      var v = btn.getAttribute('data-view');
      requestAnimationFrame(function () { if (v === 'datos') showDatos(); else hideDatos(); });
    });

    $('da-q').addEventListener('input', function (e) { q = e.target.value.trim(); render(); persistState(); });
    $('da-cat').addEventListener('change', function (e) { cat = e.target.value; render(); persistState(); });
    $('da-sort').addEventListener('change', function (e) { sort = e.target.value; render(); persistState(); });
    $('da-views').addEventListener('change', function (e) {
      var val = e.target.value;
      if (val.indexOf('saved:') === 0) {
        var s = savedViews()[val.slice(6)];
        if (s) { q = s.q || ''; cat = s.cat || 'all'; sort = s.sort || 'manual'; view = val; $('da-q').value = q; $('da-cat').value = cat; $('da-sort').value = sort; }
      } else { view = val; if (val === 'all') { q = ''; cat = 'all'; $('da-q').value = ''; $('da-cat').value = 'all'; } }
      rebuildViews(); render(); persistState();
    });
    $('da-save-view').addEventListener('click', function (e) {
      var old = document.querySelector('.da-pop'); if (old) old.remove();
      var pop = document.createElement('div');
      pop.className = 'da-pop';
      pop.innerHTML = '<h4>Guardar vista actual</h4><input class="da-input" id="da-pop-name" type="text" placeholder="Ej. Criaturas sin traducir">' +
        '<div class="da-pop-actions"><button type="button" class="da-btn" id="da-pop-cancel">Cancelar</button><button type="button" class="da-btn da-btn-primary" id="da-pop-ok">Guardar</button></div>';
      document.body.appendChild(pop);
      var r = e.currentTarget.getBoundingClientRect();
      pop.style.top = Math.min(r.bottom + 8, window.innerHeight - 160) + 'px';
      pop.style.left = Math.max(16, Math.min(r.left, window.innerWidth - 336)) + 'px';
      $('da-pop-name').focus();
      $('da-pop-cancel').addEventListener('click', function () { pop.remove(); });
      $('da-pop-ok').addEventListener('click', function () {
        var name = $('da-pop-name').value.trim();
        if (!name) { $('da-pop-name').focus(); return; }
        var all = savedViews(); all[name] = { q: q, cat: cat, sort: sort };
        try { localStorage.setItem(VIEWS_KEY, JSON.stringify(all)); } catch (err) {}
        view = 'saved:' + name;
        pop.remove(); rebuildViews(); render(); persistState();
        toast('Vista "' + name + '" guardada.');
      });
    });
    $('da-del-view').addEventListener('click', function () {
      if (view.indexOf('saved:') !== 0) return;
      var name = view.slice(6);
      var all = savedViews(); delete all[name];
      try { localStorage.setItem(VIEWS_KEY, JSON.stringify(all)); } catch (err) {}
      view = 'all'; rebuildViews(); render(); persistState();
      toast('Vista "' + name + '" eliminada.');
    });
    $('da-bulk-clear').addEventListener('click', function () { selection = {}; render(); });
    $('da-bulk-del').addEventListener('click', function () {
      var ids = Object.keys(selection).filter(function (k) { return selection[k]; });
      if (ids.length) removeIds(ids);
    });
    var list = $('da-list');
    list.addEventListener('change', function (e) {
      var cb = e.target.closest('[data-sel]');
      if (!cb) return;
      selection[cb.getAttribute('data-sel')] = cb.checked;
      render();
    });
    list.addEventListener('click', function (e) {
      var ed = e.target.closest('[data-edit]');
      if (ed) { openDrawer(ed.getAttribute('data-edit')); return; }
      var del = e.target.closest('[data-del]');
      if (del) { removeIds([del.getAttribute('data-del')]); }
    });
    list.addEventListener('dragstart', function (e) {
      var row = e.target.closest('.da-row'); if (!row) return;
      dragId = row.getAttribute('data-id');
      row.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', dragId); } catch (err) {}
    });
    list.addEventListener('dragend', function () {
      dragId = null; dropHint = null;
      list.querySelectorAll('.da-row').forEach(function (r) { r.classList.remove('is-dragging', 'is-drop-before', 'is-drop-after'); });
    });
    list.addEventListener('dragover', function (e) {
      var row = e.target.closest('.da-row');
      if (!row || !dragId || row.getAttribute('data-id') === dragId) return;
      e.preventDefault();
      var rect = row.getBoundingClientRect();
      var before = (e.clientY - rect.top) < rect.height / 2;
      dropHint = { id: row.getAttribute('data-id'), before: before };
      list.querySelectorAll('.da-row').forEach(function (r) { r.classList.remove('is-drop-before', 'is-drop-after'); });
      row.classList.add(before ? 'is-drop-before' : 'is-drop-after');
    });
    list.addEventListener('drop', function (e) {
      e.preventDefault();
      if (dragId && dropHint) moveRow(dragId, dropHint.id, dropHint.before);
      dragId = null; dropHint = null;
    });
    $('da-close').addEventListener('click', closeDrawer);
    $('da-cancel').addEventListener('click', closeDrawer);
    $('da-scrim').addEventListener('click', closeDrawer);
    $('da-save').addEventListener('click', function () { save('published'); });
    $('da-save-draft').addEventListener('click', function () { save('draft'); });
    $('da-translate').addEventListener('click', translateDato);
    $('da-flip').addEventListener('click', function () { previewFlipped = !previewFlipped; renderPreview(); });
    $('da-form').addEventListener('input', function (e) {
      if (e.target.id === 'da-f-id') idTouched = true;
      if (e.target.id === 'da-f-titulo' && !editingId && !idTouched) $('da-f-id').value = slug(e.target.value);
      renderPreview();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeDrawer(); var p = document.querySelector('.da-pop'); if (p) p.remove(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !$('da-drawer').hidden) { e.preventDefault(); save(); }
    });
  }

    function buildActionsSheet() {
    var scrim = document.createElement('div');
    scrim.className = 'da-actions-scrim'; scrim.id = 'da-actions-scrim'; scrim.hidden = true;
    var sheet = document.createElement('div');
    sheet.className = 'da-actions-sheet'; sheet.id = 'da-actions-sheet'; sheet.hidden = true;
    sheet.innerHTML =
      '<button type="button" class="da-btn" id="da-sheet-export"><i data-lucide="download" class="lucide-icon"></i><span>Exportar JSON</span></button>' +
      '<button type="button" class="da-btn" id="da-sheet-import"><i data-lucide="download" class="lucide-icon"></i><span>Importar JSON</span></button>' +
      '<button type="button" class="da-btn da-btn-primary" id="da-sheet-new"><i data-lucide="plus" class="lucide-icon"></i><span>Nuevo dato</span></button>' +
      '<button type="button" class="da-btn" id="da-sheet-site"><i data-lucide="external-link" class="lucide-icon"></i><span>Ver en el sitio</span></button>';
    document.body.appendChild(scrim);
    document.body.appendChild(sheet);

    var fab = $('da-new-mobile');
    if (!fab) return;

    function openSheet() {
      scrim.hidden = false; sheet.hidden = false;
      requestAnimationFrame(function () { scrim.classList.add('is-open'); sheet.classList.add('is-open'); });
    }
    function closeSheet() {
      scrim.classList.remove('is-open'); sheet.classList.remove('is-open');
      setTimeout(function () { scrim.hidden = true; sheet.hidden = true; }, 300);
    }

    fab.addEventListener('click', openSheet);
    scrim.addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

    $('da-sheet-export').addEventListener('click', function () { closeSheet(); exportJson(); });
    $('da-sheet-import').addEventListener('click', function () { closeSheet(); importJson(); });
    $('da-sheet-new').addEventListener('click', function () { closeSheet(); openDrawer(null); });
    $('da-sheet-site').addEventListener('click', function () { closeSheet(); openSite(); });

    if (window.lucide) window.lucide.createIcons();
  }

  /* ---------- Arranque ---------- */
  restoreState();
  build();
  $('da-q').value = q; $('da-cat').value = cat; $('da-sort').value = sort;
  refreshCats();
  rebuildViews();
  bind();
  buildActionsSheet();
  renderSkeleton();
})();