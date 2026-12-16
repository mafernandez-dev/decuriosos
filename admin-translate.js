/* =========================================================
   admin-translate.js — Traductor ES → EN endurecido + UI de estado
   Interfaz que consume admin-ui.js: window.QPS_TRANSLATE_API.body(progress)
   Añade: botón de traducir por campo, badge "EN desactualizado",
   toast de resultado, reintentos, caché y proveedor de respaldo.
   ========================================================= */
(function () {
  'use strict';

  var CACHE_KEY = 'qps_translate_cache_v1';
  var DELAY_MS = 220;
  var MAX_RETRIES = 3;

  function loadCache() { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch (e) { return {}; } }
  function saveCache(c) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch (e) {} }
  var cache = loadCache();
  var lastTranslated = {};

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function field(id) { return document.getElementById(id); }

  /* ---------- Proveedores ---------- */
  async function googleTranslate(text) {
    var url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=en&dt=t&q=' + encodeURIComponent(text);
    var res = await fetch(url);
    if (!res.ok) { var e1 = new Error('HTTP ' + res.status); e1.status = res.status; throw e1; }
    var data = await res.json();
    var out = '';
    (data[0] || []).forEach(function (seg) { if (seg && seg[0]) out += seg[0]; });
    return out;
  }
  async function myMemoryTranslate(text) {
    var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=es|en';
    var res = await fetch(url);
    if (!res.ok) { var e2 = new Error('HTTP ' + res.status); e2.status = res.status; throw e2; }
    var data = await res.json();
    var t = data && data.responseData && data.responseData.translatedText;
    if (!t) throw new Error('Respuesta vacía');
    return t;
  }
  async function translateText(text) {
    if (cache[text]) return cache[text];
    var lastErr = null;
    for (var attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        var out = await googleTranslate(text);
        if (out && out.trim()) { cache[text] = out; saveCache(cache); return out; }
      } catch (e) { lastErr = e; }
      var saturated = lastErr && (lastErr.status === 429 || lastErr.status >= 500);
      await sleep(saturated ? 1200 * Math.pow(2, attempt) : 400);
    }
    try {
      var fb = await myMemoryTranslate(text);
      if (fb && fb.trim()) { cache[text] = fb; saveCache(cache); return fb; }
    } catch (e2) { lastErr = e2; }
    throw new Error('Bloque sin traducir (servicio saturado).');
  }

  /* ---------- Toast propio ---------- */
  var toastEl = null, toastTimer = null;
  function miniToast(msg, isError) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.id = 'qps-tr-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.toggle('is-error', !!isError);
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3500);
  }

  /* ---------- Estilos inyectados ---------- */
  (function injectStyle() {
    if (document.getElementById('qps-tr-style')) return;
    var st = document.createElement('style');
    st.id = 'qps-tr-style';
    st.textContent =
      '.tr-field-btn{margin-left:8px;padding:4px 10px;vertical-align:middle}' +
      '.tr-stale-badge{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:#FDE68A;color:#B45309;font-size:11px;font-weight:700}' +
      '#qps-tr-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;background:#18181B;color:#F4F4F5;padding:10px 16px;border-radius:12px;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.3);opacity:0;pointer-events:none;transition:opacity .2s}' +
      '#qps-tr-toast.show{opacity:1}' +
      '#qps-tr-toast.is-error{background:#7F1D1D}';
    document.head.appendChild(st);
  })();

  /* ---------- Pares de campos ES → EN ---------- */
  var FIELD_PAIRS = [
    ['title-es', 'title-en'],
    ['excerpt-es', 'excerpt-en'],
    ['hook-es', 'hook-en'],
    ['tags-es', 'tags-en']
  ];

  function wrapOf(input) { return input.closest('.admin-form-field') || input.parentElement; }

  function refreshStale(esId, enId) {
    var es = field(esId), en = field(enId);
    if (!es || !en) return;
    var wrap = wrapOf(en);
    if (!wrap) return;
    var stale = !!en.value.trim() && lastTranslated[esId] !== undefined && lastTranslated[esId] !== es.value.trim();
    var badge = wrap.querySelector('.tr-stale-badge');
    if (stale && !badge) {
      badge = document.createElement('span');
      badge.className = 'tr-stale-badge';
      badge.textContent = 'EN desactualizado';
      wrap.appendChild(badge);
    } else if (!stale && badge) { badge.remove(); }
  }

  async function translateField(esId, enId, btn) {
    var es = field(esId), en = field(enId);
    if (!es || !en) return;
    var text = es.value.trim();
    if (!text) { miniToast('El campo en español está vacío.', true); return; }
    var old = btn.innerHTML;
    btn.disabled = true; btn.textContent = '…';
    try {
      var out;
      if (esId === 'tags-es') {
        var parts = text.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        var outs = [];
        for (var i = 0; i < parts.length; i++) { outs.push(await translateText(parts[i])); await sleep(DELAY_MS); }
        out = outs.join(', ');
      } else {
        out = await translateText(text);
      }
      en.value = out;
      lastTranslated[esId] = text;
      btn.textContent = '✓';
      miniToast('Campo traducido al inglés.');
      refreshStale(esId, enId);
    } catch (e) {
      btn.textContent = '✗';
      miniToast('No se pudo traducir este campo: ' + e.message, true);
    }
    setTimeout(function () { btn.disabled = false; btn.innerHTML = old; if (window.lucide) window.lucide.createIcons(); }, 1400);
  }

  function addFieldButtons() {
    FIELD_PAIRS.forEach(function (p) {
      var es = field(p[0]);
      if (!es || es.dataset.trBtn) return;
      es.dataset.trBtn = '1';
      var wrap = wrapOf(es);
      var lab = wrap ? wrap.querySelector('label') : null;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'admin-button admin-button-light tr-field-btn';
      btn.title = 'Traducir este campo al inglés';
      btn.innerHTML = '<i data-lucide="languages" class="lucide-icon"></i>';
      if (lab && lab.parentElement) lab.parentElement.insertBefore(btn, lab.nextSibling);
      else if (es.parentElement) es.parentElement.insertBefore(btn, es);
      btn.addEventListener('click', function () { translateField(p[0], p[1], btn); });
      es.addEventListener('input', function () { refreshStale(p[0], p[1]); });
    });
    if (window.lucide) window.lucide.createIcons();
  }

    /* ---------- Botón de traducir en la toolbar del contenido ---------- */
  function addToolbarTranslate() {
    document.querySelectorAll('.admin-toolbar').forEach(function (bar) {
      var target = bar.getAttribute('data-toolbar') || '';
      if (!/-es$/.test(target)) return;          // solo la toolbar del editor en español
      if (bar.querySelector('[data-tr-all]')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-tr-all', '1');
      btn.title = 'Traducir todo el contenido al inglés';
      btn.innerHTML = '<i data-lucide="languages" class="lucide-icon"></i>';
      bar.appendChild(btn);
      btn.addEventListener('click', function () {
        var T = window.QPS_TRANSLATE_API;
        if (!T || !T.body) { miniToast('El traductor no está disponible.', true); return; }
        var old = btn.innerHTML;
        btn.disabled = true;
        T.body(function (done, total) { btn.textContent = done + '/' + total; })
          .catch(function (err) { miniToast('No se pudo traducir: ' + ((err && err.message) || err), true); })
          .then(function () { btn.disabled = false; btn.innerHTML = old; if (window.lucide) window.lucide.createIcons(); });
      });
    });
    if (window.lucide) window.lucide.createIcons();
  }

  /* ---------- HTML preservado ---------- */
  function collectTextNodes(root) {
    var nodes = [];
    (function walk(n) {
      for (var i = 0; i < n.childNodes.length; i++) {
        var c = n.childNodes[i];
        if (c.nodeType === 3) { if (c.nodeValue && c.nodeValue.trim()) nodes.push(c); }
        else if (c.nodeType === 1 && !/^(SCRIPT|STYLE)$/.test(c.tagName)) walk(c);
      }
    })(root);
    return nodes;
  }

  /* ---------- Traducción completa ---------- */
  async function runBody(onProgress) {
    var es = field('body-es'), en = field('body-en');
    if (!es || !en) throw new Error('No se encontró el editor de contenido.');
    if (en.innerHTML.trim() && en.innerHTML.trim() !== es.innerHTML.trim()) {
      if (!window.confirm('El contenido en inglés ya tiene texto. ¿Sobreescribirlo con la traducción?')) return false;
    }
    var doc = new DOMParser().parseFromString('<div id="qps-tr-root">' + es.innerHTML + '</div>', 'text/html');
    var root = doc.getElementById('qps-tr-root');
    var tasks = [];
    FIELD_PAIRS.forEach(function (p) {
      var a = field(p[0]), b = field(p[1]);
      if (a && b && a.value && a.value.trim()) tasks.push({ type: 'field', id: p[0], to: b, text: a.value.trim(), isTags: p[0] === 'tags-es' });
    });
    collectTextNodes(root).forEach(function (n) { tasks.push({ type: 'node', node: n, text: n.nodeValue }); });

    var total = tasks.length, done = 0, failed = 0;
    if (onProgress) onProgress(0, total);
    for (var i = 0; i < tasks.length; i++) {
      var t = tasks[i];
      try {
        var out;
        if (t.isTags) {
          var parts = t.text.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
          var outs = [];
          for (var k = 0; k < parts.length; k++) { outs.push(await translateText(parts[k])); await sleep(DELAY_MS); }
          out = outs.join(', ');
        } else {
          out = await translateText(t.text);
        }
        if (t.type === 'field') { t.to.value = out; lastTranslated[t.id] = t.text; }
        else t.node.nodeValue = out;
      } catch (e) { failed++; console.warn('Bloque sin traducir:', t.text, e); }
      done++;
      if (onProgress) onProgress(done, total);
      await sleep(DELAY_MS);
    }
    if (total > 0 && failed === total) throw new Error('El servicio no respondió en ningún bloque. Espera ~1 min y reintenta.');
    en.innerHTML = root.innerHTML;
    FIELD_PAIRS.forEach(function (p) { refreshStale(p[0], p[1]); });
    if (failed > 0) miniToast('Traducción completada con ' + failed + ' bloque(s) sin traducir (ver consola).', true);
    else miniToast('Traducción completada: ' + done + ' bloque(s).');
    return true;
  }

  window.QPS_TRANSLATE_API = { 
    body: function (onProgress) { return runBody(onProgress); },
    text: translateText
  };

  function bootTranslateUI() { addFieldButtons(); addToolbarTranslate(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootTranslateUI);
  else bootTranslateUI();
})();