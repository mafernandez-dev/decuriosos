/* =========================================================
   admin-ui.js — Sheet unificado: navegación + acciones + editor.
   Lo abre el botón Menú del topbar en móvil/tablet. Sin FAB.
   ========================================================= */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }

  function init() {
    var isNarrow = function () { return window.matchMedia('(max-width:1023px)').matches; };

    var scrim = document.createElement('div'); scrim.className = 'admin-unified-scrim';
    var sheet = document.createElement('div'); sheet.className = 'admin-unified-sheet';
    document.body.appendChild(scrim);
    document.body.appendChild(sheet);

    var lockY = 0;
 function lockBody() {
   lockY = window.scrollY || 0;
   document.body.style.position = 'fixed';
   document.body.style.top = (-lockY) + 'px';
   document.body.style.left = '0';
   document.body.style.right = '0';
   document.body.style.width = '100%';
   document.body.classList.add('admin-sheet-open');
 }
 function unlockBody() {
   document.body.style.position = '';
   document.body.style.top = '';
   document.body.style.left = '';
   document.body.style.right = '';
   document.body.style.width = '';
   document.body.classList.remove('admin-sheet-open');
   window.scrollTo(0, lockY);
 }
 function openSheet() {
   buildSheetContent();
   lockBody();
   scrim.classList.add('is-on'); sheet.classList.add('is-open');
 }
 function closeSheet() {
   scrim.classList.remove('is-on'); sheet.classList.remove('is-open');
   unlockBody();
 }

    scrim.addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

    var menuToggle = $('menu-toggle');
    if (menuToggle) {
      menuToggle.addEventListener('click', function (e) {
        if (isNarrow()) { e.preventDefault(); e.stopPropagation(); openSheet(); }
      }, true);
    }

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

    function buildSheetContent() {
      sheet.innerHTML = '';
      group('Navegación');
      btn('layout-dashboard', 'Dashboard', '', function () { clickNav('dashboard'); });
      btn('file-text', 'Contenido', '', function () { clickNav('articles'); });
      btn('message-circle', 'Preguntas', '', function () { clickNav('questions'); });
      btn('tags', 'Categorías', '', function () { clickNav('categories'); });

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

        /* --- Un solo ítem "Contenido" con conmutador interno --- */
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

    if (window.lucide) window.lucide.createIcons();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();