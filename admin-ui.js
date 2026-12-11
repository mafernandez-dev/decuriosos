/* =========================================================
   admin-ui.js — Sheet de Ajustes (completo) + sheet rápido de
   Artículos (2 opciones) + conmutador Contenido + burbuja de
   formato al seleccionar texto. Todo dentro de init().
   ========================================================= */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }

  function init() {
    var isNarrow = function () { return window.matchMedia('(max-width:1023px)').matches; };

    /* ---------- Sheet ---------- */
    var scrim = document.createElement('div'); scrim.className = 'admin-unified-scrim';
    var sheet = document.createElement('div'); sheet.className = 'admin-unified-sheet';
    document.body.appendChild(scrim);
    document.body.appendChild(sheet);

    var lockY = 0;
    function lockBody() {
      lockY = window.scrollY || 0;
      var b = document.body;
      b.style.position = 'fixed';
      b.style.top = (-lockY) + 'px';
      b.style.left = '0'; b.style.right = '0'; b.style.width = '100%';
      b.classList.add('admin-sheet-open');
    }
    function unlockBody() {
      var b = document.body;
      b.style.position = ''; b.style.top = ''; b.style.left = ''; b.style.right = ''; b.style.width = '';
      b.classList.remove('admin-sheet-open');
      window.scrollTo(0, lockY);
    }
    function openSheet(mode) {
      buildSheetContent(mode);
      lockBody();
      scrim.classList.add('is-on'); sheet.classList.add('is-open');
    }
    function closeSheet() {
      if (!sheet.classList.contains('is-open')) return;
      scrim.classList.remove('is-on'); sheet.classList.remove('is-open');
      unlockBody();
    }
    function toggleSheet(mode) {
      if (sheet.classList.contains('is-open')) closeSheet(); else openSheet(mode);
    }
    scrim.addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

    var menuToggle = $('menu-toggle');
    if (menuToggle) {
      menuToggle.addEventListener('click', function (e) {
        if (isNarrow()) { e.preventDefault(); e.stopPropagation(); toggleSheet('full'); }
      }, true);
    }

    /* ---------- Pestaña Ajustes en la tabbar ---------- */
    var tabbar = document.querySelector('.admin-tabbar');
    if (tabbar && !$('admin-settings-tab')) {
      var setTab = document.createElement('button');
      setTab.type = 'button'; setTab.className = 'admin-tab'; setTab.id = 'admin-settings-tab';
      setTab.setAttribute('aria-label', 'Ajustes');
      setTab.innerHTML = '<i data-lucide="settings" class="lucide-icon"></i><span>Ajustes</span>';
      setTab.addEventListener('click', function () { toggleSheet('full'); });
      tabbar.appendChild(setTab);
    }

    /* ---------- Contenido del sheet ---------- */
    function group(label) {
      var g = document.createElement('div'); g.className = 'admin-unified-group'; g.textContent = label;
      sheet.appendChild(g);
    }
    function btn(icon, label, cls, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'admin-button ' + (cls || 'admin-button-light');
      b.innerHTML = '<i data-lucide="' + icon + '" class="lucide-icon"></i><span>' + label + '</span>';
      b.addEventListener('click', function () { closeSheet(); fn(); });
      sheet.appendChild(b);
    }
    function clickId(id) { var el = $(id); if (el) el.click(); }
    function clickNav(view) {
      var el = document.querySelector('.admin-nav-item[data-view="' + view + '"]');
      if (el) el.click();
    }
    function buildSheetContent(mode) {
      sheet.innerHTML = '';
      if (mode === 'quick') {
        group('Acciones');
        btn('plus', 'Nuevo artículo', 'admin-button-primary', function () { clickId('new-article-btn'); });
        btn('upload', 'Exportar JSON', '', function () { clickId('export-articles-btn'); });
        if (window.lucide) window.lucide.createIcons();
        return;
      }
      group('Navegación');
      btn('layout-dashboard', 'Dashboard', '', function () { clickNav('dashboard'); });
      btn('file-text', 'Artículos', '', function () { clickNav('articles'); });
      btn('message-circle', 'Preguntas', '', function () { clickNav('questions'); });
      btn('tags', 'Categorías', '', function () { clickNav('categories'); });
      btn('sparkles', 'Datos inútiles', '', function () { clickNav('datos'); });
      group('Acciones rápidas');
      btn('plus', 'Nuevo artículo', 'admin-button-primary', function () { clickId('new-article-btn'); });
      btn('upload', 'Exportar JSON', '', function () { clickId('export-articles-btn'); });
      btn('download', 'Importar JSON', '', function () { clickId('import-articles-btn'); });
      var editorView = $('editor-view');
      if (editorView && !editorView.hidden) {
        group('Editor');
        btn('eye', 'Vista previa', '', function () { clickId('preview-article-btn'); });
        btn('save', 'Guardar borrador', '', function () { clickId('save-draft-btn'); });
        btn('rocket', 'Publicar', 'admin-button-primary', function () { clickId('publish-article-btn'); });
        var delBtn = $('delete-article-btn');
        if (delBtn && !delBtn.hidden) btn('trash-2', 'Eliminar artículo', 'admin-button-danger', function () { clickId('delete-article-btn'); });
      }
      if (window.lucide) window.lucide.createIcons();
    }

    /* ---------- Cabecera de Artículos: pill + Acciones (sheet corto) ---------- */
    var artView = document.getElementById('articles-view');
    if (artView && !document.getElementById('articles-actions-btn')) {
      var row = document.createElement('div');
      row.className = 'admin-articles-head';
      row.innerHTML = '<span class="admin-pill" id="articles-sync">Cargando…</span>' +
        '<button type="button" class="admin-button admin-button-primary" id="articles-actions-btn"><i data-lucide="zap" class="lucide-icon"></i><span>Acciones</span></button>';
      artView.insertBefore(row, artView.firstChild);
      document.getElementById('articles-actions-btn').addEventListener('click', function () { toggleSheet('quick'); });
      var pill = document.getElementById('articles-sync');
      var src = document.getElementById('article-list-status');
      var syncPill = function () { if (src && src.textContent) pill.textContent = src.textContent; };
      if (src && window.MutationObserver) new MutationObserver(syncPill).observe(src, { childList: true, characterData: true, subtree: true });
      syncPill();
    }

    /* ---------- Conmutador Contenido (Artículos | Datos) ---------- */
    var artNav = document.querySelector('.admin-nav-item[data-view="articles"]');
    if (artNav) { var nl = artNav.querySelectorAll('span')[1]; if (nl) nl.textContent = 'Contenido'; }
    var artTab = document.querySelector('.admin-tab[data-view="articles"]');
    if (artTab) { var tl = artTab.querySelector('span'); if (tl) tl.textContent = 'Contenido'; }
    function addSwitch(hostId) {
      var host = document.getElementById(hostId);
      if (!host || host.querySelector('.admin-content-switch')) return;
      var sw = document.createElement('div');
      sw.className = 'admin-content-switch';
      sw.innerHTML = '<button type="button" data-cs="articles">Artículos</button><button type="button" data-cs="datos">Datos inútiles</button>';
      host.insertBefore(sw, host.firstChild);
      sw.querySelectorAll('[data-cs]').forEach(function (b) {
        b.addEventListener('click', function () {
          var nav = document.querySelector('.admin-nav-item[data-view="' + b.getAttribute('data-cs') + '"]');
          if (nav) nav.click();
        });
      });
    }
    addSwitch('articles-view');
    addSwitch('datos-view');
    function syncSwitch() {
      var av = document.getElementById('articles-view'), dv = document.getElementById('datos-view');
      var mode = av && !av.hidden ? 'articles' : (dv && !dv.hidden ? 'datos' : null);
      document.querySelectorAll('.admin-content-switch').forEach(function (sw) {
        sw.querySelectorAll('[data-cs]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-cs') === mode); });
        sw.style.display = mode ? '' : 'none';
      });
    }
    var av = document.getElementById('articles-view'), dv = document.getElementById('datos-view');
    if (av && dv && window.MutationObserver) {
      var mo = new MutationObserver(syncSwitch);
      mo.observe(av, { attributes: true, attributeFilter: ['hidden', 'class'] });
      mo.observe(dv, { attributes: true, attributeFilter: ['hidden', 'class'] });
    }
    syncSwitch();

    /* ---------- Burbuja de formato al seleccionar ---------- */
    var CMDS = [
      { cmd: 'bold', html: '<b>B</b>', title: 'Negrita' },
      { cmd: 'italic', html: '<i>I</i>', title: 'Cursiva' },
      { cmd: 'underline', html: '<u>U</u>', title: 'Subrayado' },
      { cmd: 'insertUnorderedList', html: '•', title: 'Lista' },
      { cmd: 'insertOrderedList', html: '1.', title: 'Lista numerada' },
      { cmd: 'createLink', html: '🔗', title: 'Enlace' },
      { cmd: 'insertLab', type: 'fact', html: 'Dato', title: 'Dato incómodo' },
      { cmd: 'insertLab', type: 'verdict', html: 'Vered.', title: 'Veredicto del laboratorio' },
      { cmd: 'formatBlock', val: 'p', html: '¶', title: 'Párrafo' },
      { cmd: 'formatBlock', val: 'h2', html: 'H2', title: 'Subtítulo' },
      { cmd: 'formatBlock', val: 'h3', html: 'H3', title: 'Sección' },
      { cmd: 'formatBlock', val: 'blockquote', html: '❝', title: 'Cita' },
      { cmd: 'insertHorizontalRule', html: '—', title: 'Separador' }
    ];
    var bar = document.createElement('div');
    bar.className = 'admin-sel-toolbar';
    bar.hidden = true;
    CMDS.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('data-idx', String(i)); b.title = c.title;
      b.innerHTML = c.html;
      bar.appendChild(b);
    });
    document.body.appendChild(bar);

    var activeEditor = null, savedRange = null;
    function hideBar() { bar.hidden = true; }
    function placeBar() {
      var sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) { hideBar(); return; }
      var node = sel.anchorNode;
      if (node && node.nodeType === 3) node = node.parentNode;
      if (node && bar.contains(node)) return;
      var ed = node && node.closest ? node.closest('.admin-rich-editor') : null;
      if (!ed) { hideBar(); return; }
      activeEditor = ed;
      savedRange = sel.getRangeAt(0).cloneRange();
      var r = savedRange.getBoundingClientRect();
      if (!r || (r.width === 0 && r.height === 0)) { hideBar(); return; }
      bar.hidden = false;
      var bw = Math.min(bar.offsetWidth || 260, window.innerWidth - 16);
      var left = Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), window.innerWidth - bw - 8);
      var top = r.top - 52;
      if (top < 64) top = r.bottom + 8;
      bar.style.left = left + 'px';
      bar.style.top = top + 'px';
    }
    var tBar = null;
    document.addEventListener('selectionchange', function () {
      clearTimeout(tBar);
      tBar = setTimeout(placeBar, 120);
    });
    document.addEventListener('scroll', hideBar, true);
    bar.addEventListener('pointerdown', function (e) { e.preventDefault(); });

    function insertLabLocal(editor, type) {
      var es = /-es$/.test(editor.id);
      var cls = type === 'fact' ? 'fact-box' : 'verdict-box';
      var label = type === 'fact' ? (es ? 'Dato incómodo' : 'Uncomfortable fact') : (es ? 'Veredicto del laboratorio' : 'Lab verdict');
      var ph = type === 'fact' ? (es ? 'Escribe aquí el dato…' : 'Write the fact here…') : (es ? 'Escribe aquí el veredicto…' : 'Write the verdict here…');
      document.execCommand('insertHTML', false, '<div class="' + cls + '"><p class="label">' + label + '</p><p data-labph>' + ph + '</p></div>');
      var target = editor.querySelector('p[data-labph]');
      if (target) {
        target.removeAttribute('data-labph');
        var rg = document.createRange(); rg.selectNodeContents(target);
        var s2 = window.getSelection(); s2.removeAllRanges(); s2.addRange(rg);
      }
    }
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-idx]');
      if (!b || !activeEditor) return;
      e.preventDefault();
      var spec = CMDS[parseInt(b.getAttribute('data-idx'), 10)];
      if (!spec) return;
      activeEditor.focus();
      var s = window.getSelection();
      if (savedRange) { s.removeAllRanges(); s.addRange(savedRange); }
      if (spec.cmd === 'createLink') {
        var url = window.prompt('Pega la dirección del enlace (https://…).');
        if (url) document.execCommand('createLink', false, url);
      } else if (spec.cmd === 'insertLab') {
        insertLabLocal(activeEditor, spec.type);
      } else if (spec.cmd === 'formatBlock') {
        document.execCommand('formatBlock', false, spec.val);
      } else {
        document.execCommand(spec.cmd, false, null);
      }
      setTimeout(placeBar, 60);
    });

    if (window.lucide) window.lucide.createIcons();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();