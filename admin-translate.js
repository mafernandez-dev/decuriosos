/* =========================================================
   admin-translate.js — Traducción automática ES→EN + UX móvil del editor.
   Se carga DESPUÉS de admin.js. No requiere API key (MyMemory).
   - Campos cortos (título/resumen/gancho/etiquetas): auto-traducen con debounce.
   - Contenido (body): botón "Traducir →" que preserva la estructura HTML.
   - En móvil: pestañas Español/Inglés para no scrollear entre dos editores.
   - Nunca pisa un campo EN que el usuario editó a mano.
   ========================================================= */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var API = 'https://api.mymemory.translated.net/get';
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  /* ---------- Núcleo de traducción ---------- */
  function translateText(text, pair) {
    pair = pair || 'es|en';
    var clean = String(text || '').trim();
    if (!clean) return Promise.resolve('');
    var url = API + '?q=' + encodeURIComponent(clean) + '&langpair=' + pair;
    return fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      var out = (j && j.responseData && j.responseData.translatedText) || '';
      return out ? decodeEntities(out) : clean;
    }).catch(function () { return clean; });
  }
  function decodeEntities(s) {
    var t = document.createElement('textarea');
    t.innerHTML = s; return t.value;
  }

  /* ---------- Campos cortos: auto con debounce ---------- */
  var PAIRS = [
    { es: 'title-es', en: 'title-en' },
    { es: 'excerpt-es', en: 'excerpt-en' },
    { es: 'hook-es', en: 'hook-en' }
  ];
  var timers = {};
  function isAutoOrEmpty(el) {
    if (!el) return false;
    if (!el.value.trim()) return true;
    return el.getAttribute('data-auto') === '1';
  }
  function wireField(esId, enId) {
    var es = $(esId), en = $(enId);
    if (!es || !en) return;
    es.addEventListener('input', function () {
      clearTimeout(timers[enId]);
      timers[enId] = setTimeout(function () {
        if (!isAutoOrEmpty(en)) return;
        var val = es.value.trim();
        if (!val) { en.value = ''; en.removeAttribute('data-auto'); return; }
        translateText(val).then(function (tr) {
          en.value = tr; en.setAttribute('data-auto', '1');
        });
      }, 1100);
    });
    en.addEventListener('input', function () { en.removeAttribute('data-auto'); });
  }

  /* ---------- Etiquetas: traducir cada una ---------- */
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
  function translateBody() {
    var src = $('body-es'), dst = $('body-en');
    if (!src || !dst) return Promise.resolve();
    if (!isAutoOrEmpty(dst) && dst.innerText.trim()) {
      if (!window.confirm('El contenido en inglés ya tiene texto propio. ¿Sobrescribirlo con la traducción automática?')) return Promise.resolve();
    }
    var clone = src.cloneNode(true);
    var walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) { if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode); }
    var chain = Promise.resolve();
    nodes.forEach(function (n) {
      chain = chain.then(function () {
        return translateText(n.nodeValue).then(function (tr) { n.nodeValue = tr; });
      }).then(function () { return wait(320); });
    });
    return chain.then(function () {
      dst.innerHTML = clone.innerHTML;
      dst.setAttribute('data-auto', '1');
    });
  }

  function injectTranslateButton(toolbar, editorId) {
    if (!toolbar || toolbar.querySelector('[data-translate]')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.setAttribute('data-translate', '');
    btn.title = 'Traducir contenido desde español';
    btn.innerHTML = '<i data-lucide="languages" class="lucide-icon"></i><span>Traducir →</span>';
    btn.addEventListener('click', function () {
      btn.disabled = true;
      btn.innerHTML = '<span>Traduciendo…</span>';
      translateBody().then(function () {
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
    bar.className = 'admin-lang-tabs';
    bar.hidden = true;
    sections.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'admin-lang-tab' + (i === 0 ? ' active' : '');
      b.textContent = labels[i] || s.querySelector('.admin-eyebrow').textContent;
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
      if (mq.matches) {
        sections.forEach(function (x, j) { x.hidden = j !== 0; });
      } else {
        sections.forEach(function (x) { x.hidden = false; });
      }
    }
    if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
    sync();
  }

  /* ---------- Arranque ---------- */
  function init() {
    PAIRS.forEach(function (p) { wireField(p.es, p.en); });
    wireTags();
    document.querySelectorAll('.admin-toolbar').forEach(function (tb) {
      injectTranslateButton(tb, tb.getAttribute('data-toolbar'));
    });
    buildLangTabs();
    wireDatosFields();
    buildDatosLangTabs();
    if (window.lucide) window.lucide.createIcons();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

    /* ---------- Extensión para editor de Datos ---------- */
  function wireDatosFields() {
    var pairs = [
      { es: 'da-f-titulo', en: 'da-f-titulo-en' },
      { es: 'da-f-texto', en: 'da-f-texto-en' },
      { es: 'da-f-veredicto', en: 'da-f-veredicto-en' }
    ];
    pairs.forEach(function (p) {
      var es = $(p.es), en = $(p.en);
      if (!es || !en) return;
      es.addEventListener('input', function () {
        clearTimeout(timers[p.en]);
        timers[p.en] = setTimeout(function () {
          if (!isAutoOrEmpty(en)) return;
          var val = es.value.trim();
          if (!val) { en.value = ''; en.removeAttribute('data-auto'); return; }
          translateText(val).then(function (tr) {
            en.value = tr; en.setAttribute('data-auto', '1');
          });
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
    var esSection = body.querySelector('.da-field:has(#da-f-titulo)');
    var enSection = body.querySelector('.da-field:has(#da-f-titulo-en)');
    if (!esSection || !enSection) return;
    
    // Agrupar campos ES y EN
    var esFields = [esSection, esSection.nextElementSibling, esSection.nextElementSibling.nextElementSibling];
    var enFields = [enSection, enSection.nextElementSibling, enSection.nextElementSibling.nextElementSibling];
    
    var bar = document.createElement('div');
    bar.className = 'da-lang-tabs';
    bar.innerHTML = '<button type="button" class="da-lang-tab active" data-lang="es">ES</button><button type="button" class="da-lang-tab" data-lang="en">EN</button>';
    body.insertBefore(bar, esSection);
    
    var mq = window.matchMedia('(max-width:767px)');
    function sync() {
      bar.style.display = mq.matches ? 'flex' : 'none';
      if (mq.matches) {
        esFields.forEach(function (f) { if (f) f.style.display = ''; });
        enFields.forEach(function (f) { if (f) f.style.display = 'none'; });
      } else {
        esFields.forEach(function (f) { if (f) f.style.display = ''; });
        enFields.forEach(function (f) { if (f) f.style.display = ''; });
      }
    }
    bar.querySelectorAll('.da-lang-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var lang = tab.getAttribute('data-lang');
        bar.querySelectorAll('.da-lang-tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
        if (lang === 'es') {
          esFields.forEach(function (f) { if (f) f.style.display = ''; });
          enFields.forEach(function (f) { if (f) f.style.display = 'none'; });
        } else {
          esFields.forEach(function (f) { if (f) f.style.display = 'none'; });
          enFields.forEach(function (f) { if (f) f.style.display = ''; });
        }
      });
    });
    if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
    sync();
  }
})();