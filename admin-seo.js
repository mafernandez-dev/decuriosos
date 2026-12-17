/* admin-seo.js — Títulos y descripciones SEO opcionales en el editor de artículos */
(function () {
  'use strict';
  var SB = (window.QPS_CONFIG || {}).supabase || {};
  var client = null;
  function db() {
    if (!client && window.supabase && SB.url && SB.publishableKey) {
      client = window.supabase.createClient(SB.url, SB.publishableKey, { auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    }
    return client;
  }
  function field(id) { return document.getElementById(id); }
  function wrapOf(el) { return el.closest('.admin-form-field') || el.parentElement; }
  function val(id) { var el = field(id); return el ? el.value.trim() : ''; }
  function count(id, max) {
    var el = field(id), c = field(id + '-count');
    if (el && c) { c.textContent = el.value.length + '/' + max; c.style.color = el.value.length > max ? '#DC2626' : ''; }
  }
  function makeField(id, label, ph, multiline, max) {
    var d = document.createElement('div'); d.className = 'admin-form-field';
    d.innerHTML = '<label for="' + id + '">' + label + ' <span class="seo-count" id="' + id + '-count"></span></label>' +
      (multiline ? '<textarea id="' + id + '" placeholder="' + ph + '"></textarea>' : '<input id="' + id + '" type="text" placeholder="' + ph + '">');
    var ctl = d.querySelector('input,textarea');
    ctl.addEventListener('input', function () { count(id, max); });
    return d;
  }
  (function injectStyle() {
    if (document.getElementById('seo-style')) return;
    var st = document.createElement('style'); st.id = 'seo-style';
    st.textContent = '.seo-count{font-weight:600;color:#6B7280;font-size:11px;margin-left:6px}';
    document.head.appendChild(st);
  })();

  var injected = false;
  function inject() {
    if (injected) return;
    var es = field('excerpt-es'), en = field('excerpt-en');
    if (!es || !en) return;
    injected = true;
    var wes = wrapOf(es), wen = wrapOf(en);
    var tEs = makeField('seo-title-es', 'Título SEO (opcional)', 'Cómo se verá en Google…', false, 60);
    var dEs = makeField('seo-desc-es', 'Descripción SEO (opcional)', 'Resumen para el resultado de búsqueda…', true, 160);
    wes.parentNode.insertBefore(tEs, wes.nextSibling);
    tEs.parentNode.insertBefore(dEs, tEs.nextSibling);
    var tEn = makeField('seo-title-en', 'SEO title (optional)', 'How it will look on Google…', false, 60);
    var dEn = makeField('seo-desc-en', 'SEO description (optional)', 'Search result summary…', true, 160);
    wen.parentNode.insertBefore(tEn, wen.nextSibling);
    tEn.parentNode.insertBefore(dEn, tEn.nextSibling);
  }

  function findByTitle(title, cb) {
    var c = db(); if (!c || !title) { cb(null); return; }
    c.from('articles').select('id,seo_title_es,seo_desc_es,seo_title_en,seo_desc_en')
      .eq('content_es->>title', title).limit(1).maybeSingle()
      .then(function (r) { cb(r.data || null); });
  }
  function set(id, v, max) { var el = field(id); if (el) { el.value = v || ''; count(id, max); } }

  var lastTitle = null;
  function sync() {
    inject();
    var es = field('excerpt-es');
    if (!es || !es.offsetParent) { lastTitle = null; return; }
    var t = val('title-es');
    if (t === lastTitle) return;
    lastTitle = t;
    if (!t) { set('seo-title-es', '', 60); set('seo-desc-es', '', 160); set('seo-title-en', '', 60); set('seo-desc-en', '', 160); return; }
    findByTitle(t, function (row) {
      if (!row) return;
      set('seo-title-es', row.seo_title_es, 60); set('seo-desc-es', row.seo_desc_es, 160);
      set('seo-title-en', row.seo_title_en, 60); set('seo-desc-en', row.seo_desc_en, 160);
    });
  }
  setInterval(sync, 600);

  var patching = false;
  function tryPatch(vals, attempt) {
    var t = val('title-es'); var c = db();
    if (!c || !t) { patching = false; return; }
    c.from('articles').update(vals).eq('content_es->>title', t).select('id').then(function (r) {
      var ok = !r.error && r.data && r.data.length;
      if (!ok && attempt < 12) setTimeout(function () { tryPatch(vals, attempt + 1); }, 500);
      else patching = false;
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    var es = field('excerpt-es'); if (!es || !es.offsetParent) return;
    if (!/guardar|publicar/i.test(b.textContent || '')) return;
    if (patching) return;
    patching = true;
    setTimeout(function () {
      tryPatch({ seo_title_es: val('seo-title-es'), seo_desc_es: val('seo-desc-es'), seo_title_en: val('seo-title-en'), seo_desc_en: val('seo-desc-en') }, 0);
    }, 400);
  }, true);
})();