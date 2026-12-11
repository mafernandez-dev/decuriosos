/* =========================================================
   admin-translate.js — Traducción automática ES→EN + UX móvil del editor.
   MyMemory (sin key). Campos cortos auto con debounce; body con botón
   que trocea por oraciones, preserva HTML y nunca deja el botón pegado.
   ========================================================= */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var API = 'https://api.mymemory.translated.net/get';
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  /* ---------- Helpers de campo (input / textarea / contenteditable) ---------- */
  function fieldText(el) {
    if (!el) return '';
    return el.isContentEditable ? (el.innerText || '') : (el.value || '');
  }
  function isAutoOrEmpty(el) {
    if (!el) return false;
    if (!fieldText(el).trim()) return true;
    return el.getAttribute('data-auto') === '1';
  }
  function decodeEntities(s) {
    var t = document.createElement('textarea'); t.innerHTML = s; return t.value;
  }

  /* ---------- Troceado por oraciones (límite MyMemory ~500 chars) ---------- */
  function splitChunks(text, max) {
    max = max || 450;
    var s = String(text || '').trim();
    if (!s) return [];
    if (s.length <= max) return [s];
    var sentences = s.match(/[^.!?…]+[.!?…]*\s*/g) || [s];
    var out = [], cur = '';
    sentences.forEach(function (sent) {
      if (sent.length > max) {
        if (cur) { out.push(cur); cur = ''; }
        for (var i = 0; i < sent.length; i += max) out.push(sent.slice(i, i + max));
        return;
      }
      if ((cur + sent).length > max) { out.push(cur); cur = sent; }
      else cur += sent;
    });
    if (cur) out.push(cur);
    return out;
  }

  /* ---------- Fetch con timeout ---------- */
  function fetchOnce(q, pair) {
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
    var url = API + '?q=' + encodeURIComponent(q) + '&langpair=' + (pair || 'es|en');
    return fetch(url, ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (timer) clearTimeout(timer);
        var out = j && j.responseData && j.responseData.translatedText;
        if (!out || /QUERY LENGTH LIMIT|MYMEMORY WARNING|INVALID LANGUAGE/i.test(out)) return null;
        return decodeEntities(out);
      })
      .catch(function () { if (timer) clearTimeout(timer); return null; });
  }
  function translateText(text, pair) {
    var chunks = splitChunks(text, 450);
    if (!chunks.length) return Promise.resolve('');
    var acc = [], chain = Promise.resolve();
    chunks.forEach(function (c) {
      chain = chain.then(function () { return fetchOnce(c, pair); })
        .then(function (tr) { acc.push(tr == null ? c : tr); return wait(160); });
    });
    return chain.then(function () { return acc.join(' ').replace(/\s+([,.!?;:])/g, '$1'); });
  }

  /* ---------- Campos cortos: auto con debounce ---------- */
  var PAIRS = [
    { es: 'title-es', en: 'title-en' },
    { es: 'excerpt-es', en: 'excerpt-en' },
    { es: 'hook-es', en: 'hook-en' }
  ];
  var timers = {};
  function wireField(esId, enId) {
    var es = $(esId), en = $(enId);
    if (!es || !en) return;
    es.addEventListener('input', function () {
      clearTimeout(timers[enId]);
      timers[enId] = setTimeout(function () {
        if (!isAutoOrEmpty(en)) return;
        var val = es.value.trim();
        if (!val) { en.value = ''; en.removeAttribute('data-auto'); return; }
        translateText(val).then(function (tr) { en.value = tr; en.setAttribute('data-auto', '1'); });
      }, 1100);
    });
    en.addEventListener('input', function () { en.removeAttribute('data-auto'); });
  }
  function wireTags() {
    var es = $('tags-es'), en = $('tags-en');
    if (!es || !en) return;
    es.addEventListener('input', function () {
      clearTimeout(timers['tags-en']);
      timers['tags-en'] = setTimeout(function () {
        if (!isAutoOrEmpty(en)) return;
        var list = es.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        if (!list.length) { en.value = ''; en.removeAttribute('data-auto'); return; }
        Promise.all(list.map(function (t) { return translateText(t); }))
          .then(function (out) { en.value = out.join(', '); en.setAttribute('data-auto', '1'); });
      }, 1100);
    });
    en.addEventListener('input', function () { en.removeAttribute('data-auto'); });
  }

  /* ---------- Body: traducir preservando HTML ---------- */
  function translateBody(onProgress) {
    var src = $('body-es'), dst = $('body-en');
    if (!src || !dst) return Promise.resolve(false);
    if (fieldText(dst).trim() && dst.getAttribute('data-auto') !== '1') {
      if (!window.confirm('El contenido en inglés ya tiene texto propio. ¿Sobrescribirlo con la traducción automática?')) return Promise.resolve(false);
    }
    var clone = src.cloneNode(true);
    var walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) { if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode); }
    if (!nodes.length) { dst.innerHTML = ''; dst.setAttribute('data-auto', '1'); return Promise.resolve(true); }
    var chain = Promise.resolve(), done = 0;
    nodes.forEach(function (n) {
      chain = chain.then(function () { return translateText(n.nodeValue); })
        .then(function (tr) { n.nodeValue = tr; done++; if (onProgress) onProgress(done, nodes.length); });
    });
    return chain.then(function () {
      dst.innerHTML = clone.innerHTML;
      dst.setAttribute('data-auto', '1');
      return true;
    });
  }

  function injectTranslateButton(toolbar) {
    if (!toolbar || toolbar.querySelector('[data-translate]')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.setAttribute('data-translate', '');
    btn.title = 'Traducir contenido desde español';
    btn.innerHTML = '<i data-lucide="languages" class="lucide-icon"></i><span>Traducir →</span>';
    btn.addEventListener('click', function () {
      btn.disabled = true;
      btn.innerHTML = '<span>Traduciendo…</span>';
      translateBody(function (done, total) {
        btn.innerHTML = '<span>Traduciendo… ' + done + '/' + total + '</span>';
      }).catch(function (err) {
        window.alert('No se pudo traducir el contenido: ' + ((err && err.message) || err));
        return false;
      }).then(function () {
        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="languages" class="lucide-icon"></i><span>Traducir →</span>';
        if (window.lucide) window.lucide.createIcons();
      });
    });
    toolbar.appendChild(btn);
  }

  /* ---------- Pestañas de idioma en móvil ---------- */
  function buildLangTabs() {
    var form = $('article-form');
    if (!form) return;
    var sections = Array.prototype.slice.call(form.querySelectorAll('.admin-language-section'));
    if (sections.length < 2) return;
    var labels = ['Español', 'English'];
    var bar = document.createElement('div');
    bar.className = 'admin-lang-tabs'; bar.hidden = true;
    sections.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'admin-lang-tab' + (i === 0 ? ' active' : '');
      b.textContent = labels[i];
      b.addEventListener('click', function () {
        sections.forEach(function (x, j) { x.hidden = j !== i; });
        bar.querySelectorAll('.admin-lang-tab').forEach(function (t, j) { t.classList.toggle('active', j === i); });
      });
      bar.appendChild(b);
    });
    form.insertBefore(bar, sections[0]);
    var mq = window.matchMedia('(max-width:767px)');
    function sync() {
      bar.hidden = !mq.matches;
      sections.forEach(function (x, j) { x.hidden = mq.matches ? j !== 0 : false; });
      if (mq.matches) bar.querySelectorAll('.admin-lang-tab').forEach(function (t, j) { t.classList.toggle('active', j === 0); });
    }
    if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
    sync();
  }

  /* ---------- Campos del editor de Datos ---------- */
  function wireDatosFields() {
    [
      { es: 'da-f-titulo', en: 'da-f-titulo-en' },
      { es: 'da-f-texto', en: 'da-f-texto-en' },
      { es: 'da-f-veredicto', en: 'da-f-veredicto-en' }
    ].forEach(function (p) {
      var es = $(p.es), en = $(p.en);
      if (!es || !en) return;
      es.addEventListener('input', function () {
        clearTimeout(timers[p.en]);
        timers[p.en] = setTimeout(function () {
          if (!isAutoOrEmpty(en)) return;
          var val = es.value.trim();
          if (!val) { en.value = ''; en.removeAttribute('data-auto'); return; }
          translateText(val).then(function (tr) { en.value = tr; en.setAttribute('data-auto', '1'); });
        }, 1100);
      });
      en.addEventListener('input', function () { en.removeAttribute('data-auto'); });
    });
  }
  function buildDatosLangTabs() {
    var drawer = document.getElementById('da-drawer');
    if (!drawer) return;
    var body = drawer.querySelector('.da-drawer-body');
    if (!body) return;
    var esFirst = body.querySelector('.da-field:has(#da-f-titulo)');
    var enFirst = body.querySelector('.da-field:has(#da-f-titulo-en)');
    if (!esFirst || !enFirst) return;
    var esFields = [esFirst, esFirst.nextElementSibling, esFirst.nextElementSibling && esFirst.nextElementSibling.nextElementSibling];
    var enFields = [enFirst, enFirst.nextElementSibling, enFirst.nextElementSibling && enFirst.nextElementSibling.nextElementSibling];
    var bar = document.createElement('div');
    bar.className = 'da-lang-tabs';
    bar.innerHTML = '<button type="button" class="da-lang-tab active" data-lang="es">ES</button><button type="button" class="da-lang-tab" data-lang="en">EN</button>';
    body.insertBefore(bar, esFirst);
    var mq = window.matchMedia('(max-width:767px)');
    function show(lang) {
      esFields.forEach(function (f) { if (f) f.style.display = lang === 'es' ? '' : 'none'; });
      enFields.forEach(function (f) { if (f) f.style.display = lang === 'en' ? '' : 'none'; });
    }
    function sync() {
      bar.style.display = mq.matches ? 'flex' : 'none';
      if (mq.matches) show('es'); else { esFields.forEach(function (f) { if (f) f.style.display = ''; }); enFields.forEach(function (f) { if (f) f.style.display = ''; }); }
    }
    bar.querySelectorAll('.da-lang-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        bar.querySelectorAll('.da-lang-tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
        show(tab.getAttribute('data-lang'));
      });
    });
    if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
    sync();
  }

    /* ---------- API pública para la burbuja de admin-ui.js ---------- */
  window.QPS_TRANSLATE_API = { text: translateText, body: translateBody };

  /* ---------- Arranque ---------- */
  function init() {
    PAIRS.forEach(function (p) { wireField(p.es, p.en); });
    wireTags();
    document.querySelectorAll('.admin-toolbar').forEach(injectTranslateButton);
    buildLangTabs();
    wireDatosFields();
    buildDatosLangTabs();
    var dst = $('body-en');
    if (dst) dst.addEventListener('input', function () { dst.removeAttribute('data-auto'); });
    if (window.lucide) window.lucide.createIcons();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();