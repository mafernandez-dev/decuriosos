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

        /* --- Logo del sitio en el admin (misma ruta que config.js) --- */
    var logoSrc = (window.QPS_CONFIG && window.QPS_CONFIG.brand && window.QPS_CONFIG.brand.logo) || 'img/logos/logo-decuriosos.png';
    document.querySelectorAll('.admin-brand-mark').forEach(function (mark) {
      var img = document.createElement('img');
      img.className = 'admin-brand-logo';
      img.src = logoSrc;
      img.alt = 'DeCuriosos';
      mark.replaceWith(img);
    });

    /* ---------- Sheet ---------- */
    var scrim = document.createElement('div'); scrim.className = 'admin-unified-scrim';
    var sheet = document.createElement('div'); sheet.className = 'admin-unified-sheet';
    document.body.appendChild(scrim);
    document.body.appendChild(sheet);

    var lockY = 0;
    function lockBody() {
      lockY = window.scrollY || 0;
      var b = document.body;
      var prev = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      b.style.position = 'fixed';
      b.style.top = (-lockY) + 'px';
      b.style.left = '0'; b.style.right = '0'; b.style.width = '100%';
      b.classList.add('admin-sheet-open');
      window.scrollTo(0, lockY);
      document.documentElement.style.scrollBehavior = prev || '';
    }
    function unlockBody() {
      var b = document.body;
      var prev = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      b.style.position = ''; b.style.top = ''; b.style.left = ''; b.style.right = ''; b.style.width = '';
      b.classList.remove('admin-sheet-open');
      window.scrollTo(0, lockY);
      requestAnimationFrame(function () { document.documentElement.style.scrollBehavior = prev || ''; });
    }
    var sheetMode = 'full';
    function openSheet(mode) {
      sheetMode = mode || 'full';
      buildSheetContent(sheetMode);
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

        /* --- Sheet vivo: se actualiza si cambias de vista con él abierto --- */
    var sheetViews = ['articles-view', 'editor-view', 'datos-view', 'dashboard-view', 'questions-view', 'categories-view']
      .map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (window.MutationObserver && sheetViews.length) {
      var moSheet = new MutationObserver(function () {
        if (sheet.classList.contains('is-open')) buildSheetContent(sheetMode);
      });
      sheetViews.forEach(function (n) { moSheet.observe(n, { attributes: true, attributeFilter: ['hidden'] }); });
    }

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
      
      var vNow = currentAdminView();
      var API = window.QPS_DATOS_API || {};
      var inContent = (vNow === 'articles' || vNow === 'datos' || vNow === 'editor');
      if (!inContent) {
        group('Navegación');
        btn('layout-dashboard', 'Dashboard', '', function () { clickNav('dashboard'); });
        btn('file-text', 'Contenido', '', function () { clickNav('articles'); });
        btn('message-circle', 'Preguntas', '', function () { clickNav('questions'); });
        btn('tags', 'Categorías', '', function () { clickNav('categories'); });
        btn('sparkles', 'Datos curiosos', '', function () { clickNav('datos'); });
      }
      if (vNow === 'datos') {
        group('Acciones rápidas');
        btn('plus', 'Nuevo dato', 'admin-button-primary', function () { if (API.newDatum) API.newDatum(); });
        btn('upload', 'Exportar JSON', '', function () { if (API.exportJson) API.exportJson(); });
        btn('download', 'Importar JSON', '', function () { if (API.importJson) API.importJson(); });
        btn('external-link', 'Ver en el sitio', '', function () { if (API.openSite) API.openSite(); });
      } else if (vNow === 'editor') {
        group('Editor');
        btn('eye', 'Vista previa', '', function () { clickId('preview-article-btn'); });
        btn('save', 'Guardar borrador', '', function () { clickId('save-draft-btn'); });
        btn('rocket', 'Publicar', 'admin-button-primary', function () { clickId('publish-article-btn'); });
        var delBtn = $('delete-article-btn');
        if (delBtn && !delBtn.hidden) btn('trash-2', 'Eliminar artículo', 'admin-button-danger', function () { clickId('delete-article-btn'); });
      } else if (vNow === 'articles') {
        group('Acciones rápidas');
        btn('plus', 'Nuevo artículo', 'admin-button-primary', function () { clickId('new-article-btn'); });
        btn('upload', 'Exportar JSON', '', function () { clickId('export-articles-btn'); });
        btn('download', 'Importar JSON', '', function () { clickId('import-articles-btn'); });
        btn('external-link', 'Ver en el sitio', '', function () { window.open('index.html', '_blank'); });
      }
      group('Sitio');
      var mb = document.createElement('button');
      mb.type = 'button'; mb.id = 'maint-toggle-sheet';
      mb.addEventListener('click', function () { closeSheet(); toggleMaintenance(); });
      sheet.appendChild(mb);
      paintMaintenanceControls();
      if (window.lucide) window.lucide.createIcons();
    }

    var maintOn = false;
    var maintMsg = 'Estamos ajustando tuercas en el laboratorio. Volvemos en unos minutos.';

    async function refreshMaintenance() {
      var API = window.QPS_ADMIN_API;
      if (!API) return;
      try {
        var cur = await API.getSetting('maintenance');
        maintOn = !!(cur && cur.on);
        if (cur && cur.msg) maintMsg = cur.msg;
      } catch (e) {}
      paintMaintenanceControls();
    }

    function paintMaintenanceControls() {
      var d = $('maint-toggle-desktop');
      if (d) {
        d.className = 'admin-button ' + (maintOn ? 'admin-button-danger' : 'admin-button-light');
        d.innerHTML = '<i data-lucide="' + (maintOn ? 'construction' : 'shield-check') + '" class="lucide-icon"></i><span>' + (maintOn ? 'Mantenimiento: ON' : 'Mantenimiento: OFF') + '</span>';
      }
      var p = $('maint-pill');
      if (p) { p.hidden = !maintOn; p.textContent = '🛠️ En mantenimiento'; }
      var s = $('maint-toggle-sheet');
      if (s) {
        s.className = 'admin-button ' + (maintOn ? 'admin-button-danger' : 'admin-button-light');
        s.innerHTML = '<i data-lucide="construction" class="lucide-icon"></i><span>' + (maintOn ? 'Desactivar mantenimiento' : 'Activar mantenimiento') + '</span>';
      }
      if (window.lucide) window.lucide.createIcons();
    }

    function ensureDesktopMaintenance() {
      var sidebar = $('admin-sidebar');
      if (sidebar && !$('maint-desktop-section')) {
        var sec = document.createElement('div');
        sec.className = 'admin-sidebar-section';
        sec.id = 'maint-desktop-section';
        sec.innerHTML = '<h3 class="maint-side-title">Sitio</h3>';
        var b = document.createElement('button');
        b.type = 'button'; b.id = 'maint-toggle-desktop';
        b.style.width = '100%'; b.style.justifyContent = 'center';
        b.addEventListener('click', function () { toggleMaintenance(); });
        sec.appendChild(b);
        sidebar.appendChild(sec);
      }
      var theme = $('theme-toggle');
      if (theme && theme.parentElement && !$('maint-pill')) {
        var pill = document.createElement('span');
        pill.id = 'maint-pill'; pill.className = 'maint-pill'; pill.hidden = true;
        theme.parentElement.insertBefore(pill, theme);
      }
    }

    async function toggleMaintenance() {
      var API = window.QPS_ADMIN_API;
      if (!API) { window.alert('No hay conexión con el admin.'); return; }
      try {
        var on = !maintOn;
        await API.setSetting('maintenance', { on: on, msg: maintMsg });
        maintOn = on;
        try {
          if (on) localStorage.setItem('qps_maint_bypass', '1');
          else localStorage.removeItem('qps_maint_bypass');
        } catch (e) {}
        paintMaintenanceControls();
        window.alert(on
          ? '🛠️ Modo mantenimiento ACTIVADO. El público ve la pantalla de mantenimiento; este navegador sigue viendo el sitio normal.'
          : '✅ Modo mantenimiento DESACTIVADO. El sitio vuelve a ser visible para todos.');
      } catch (e) {
        window.alert('No se pudo cambiar el modo: ' + (e.message || e));
      }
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
      sw.innerHTML = '<button type="button" data-cs="articles">Artículos</button><button type="button" data-cs="datos">Datos curiosos</button>';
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
      { cmd: 'bold', html: '<i data-lucide="bold" class="lucide-icon"></i>', title: 'Negrita' },
      { cmd: 'insertLab', type: 'fact', html: '<i data-lucide="info" class="lucide-icon"></i>', title: 'Dato incómodo' },
      { cmd: 'insertLab', type: 'verdict', html: '<i data-lucide="scale" class="lucide-icon"></i>', title: 'Veredicto del laboratorio' },
      { cmd: 'formatBlock', val: 'h2', html: '<i data-lucide="heading-2" class="lucide-icon"></i>', title: 'Subtítulo' },
      { cmd: 'formatBlock', val: 'h3', html: '<i data-lucide="heading-3" class="lucide-icon"></i>', title: 'Sección' },
      { cmd: 'translate', html: '<i data-lucide="languages" class="lucide-icon"></i>', title: 'Traducir contenido desde español' }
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
      if (window.matchMedia('(max-width:767px)').matches) {
        bar.style.left = ''; bar.style.top = ''; /* anclada abajo por CSS */
      } else {
        var bw = Math.min(bar.offsetWidth || 260, window.innerWidth - 16);
        var left = Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), window.innerWidth - bw - 8);
        var top = r.top - 52;
        if (top < 64) top = r.bottom + 8;
        bar.style.left = left + 'px';
        bar.style.top = top + 'px';
      }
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
      if (spec.cmd === 'translate') {
        var T = window.QPS_TRANSLATE_API;
        if (!T || !T.body) { window.alert('El traductor no está disponible en este momento.'); return; }
        var label = b.innerHTML;
        b.disabled = true;
        b.innerHTML = '…';
        T.body(function (done, total) { b.innerHTML = done + '/' + total; })
          .catch(function (err) {
            window.alert('No se pudo traducir: ' + ((err && err.message) || err));
            return false;
          })
          .then(function () {
            b.disabled = false;
            b.innerHTML = label;
          });
        return;
      }
      activeEditor.focus();
      var s = window.getSelection();
      if (savedRange) { s.removeAllRanges(); s.addRange(savedRange); }
      if (spec.cmd === 'insertLab') {
        insertLabLocal(activeEditor, spec.type);
      } else if (spec.cmd === 'formatBlock') {
        document.execCommand('formatBlock', false, spec.val);
      } else {
        document.execCommand(spec.cmd, false, null);
      }
      setTimeout(placeBar, 60);
    });
    
        /* ---------- Acciones rápidas contextuales en el sidebar ---------- */
        var qaBox = $('new-article-btn') ? $('new-article-btn').parentElement : null;
    var dyn = null;
    var qaSection = null;
    if (qaBox) {
      qaSection = qaBox.closest('.admin-sidebar-section') || qaBox;
      ['new-article-btn', 'export-articles-btn', 'import-articles-btn'].forEach(function (id) {
        var el = $(id); if (el) el.style.display = 'none';
      });
      dyn = document.createElement('div');
      dyn.id = 'quick-actions-dyn';
      dyn.style.cssText = 'display:flex;flex-direction:column;gap:8px';
      qaBox.appendChild(dyn);
    }
    /* Libera el editor: oculta la fila de botones anclada bajo el título */
    var delBtn0 = $('delete-article-btn');
    if (delBtn0 && delBtn0.parentElement) delBtn0.parentElement.style.display = 'none';

    function currentAdminView() {
      var ids = ['editor-view', 'datos-view', 'articles-view', 'dashboard-view', 'questions-view', 'categories-view'];
      for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (el && !el.hidden) return ids[i].replace('-view', '');
      }
      return 'other';
    }
    function qbtn(icon, label, cls, targetId, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'admin-button ' + (cls || 'admin-button-light');
      b.style.width = '100%';
      b.style.justifyContent = 'center';
      b.innerHTML = '<i data-lucide="' + icon + '" class="lucide-icon"></i><span>' + label + '</span>';
      b.addEventListener('click', function () {
        if (fn) { fn(); return; }
        var t = $(targetId); if (t) t.click();
      });
      dyn.appendChild(b);
    }
    function renderQuick() {
      if (!dyn) return;
      dyn.innerHTML = '';
      var v = currentAdminView();
      var API = window.QPS_DATOS_API || {};
      var inContent = (v === 'articles' || v === 'editor' || v === 'datos');
      if (qaSection) qaSection.style.display = inContent ? '' : 'none';
      if (!inContent) { if (window.lucide) window.lucide.createIcons(); return; }
      if (v === 'editor') {
        qbtn('eye', 'Vista previa', '', 'preview-article-btn');
        qbtn('save', 'Borrador', '', 'save-draft-btn');
        qbtn('rocket', 'Publicar', 'admin-button-primary', 'publish-article-btn');
        var d = $('delete-article-btn');
        if (d && !d.hidden) qbtn('trash-2', 'Eliminar', 'admin-button-danger', 'delete-article-btn');
      } else if (v === 'datos') {
        qbtn('plus', 'Nuevo dato', 'admin-button-primary', null, function () { if (API.newDatum) API.newDatum(); });
        qbtn('upload', 'Exportar JSON', '', null, function () { if (API.exportJson) API.exportJson(); });
        qbtn('download', 'Importar JSON', '', null, function () { if (API.importJson) API.importJson(); });
        qbtn('external-link', 'Ver en el sitio', '', null, function () { if (API.openSite) API.openSite(); });
      } else {
        qbtn('plus', 'Nuevo artículo', 'admin-button-primary', 'new-article-btn');
        qbtn('upload', 'Exportar JSON', '', 'export-articles-btn');
        qbtn('download', 'Importar JSON', '', 'import-articles-btn');
        qbtn('external-link', 'Ver en el sitio', '', null, function () { window.open('index.html', '_blank'); });
      }
      if (window.lucide) window.lucide.createIcons();
    }
    var viewNodes = ['articles-view', 'editor-view', 'datos-view', 'dashboard-view', 'questions-view', 'categories-view']
      .map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (window.MutationObserver && viewNodes.length) {
      var moQ = new MutationObserver(renderQuick);
      viewNodes.forEach(function (n) { moQ.observe(n, { attributes: true, attributeFilter: ['hidden'] }); });
    }
    if (window.MutationObserver && delBtn0) {
      new MutationObserver(renderQuick).observe(delBtn0, { attributes: true, attributeFilter: ['hidden'] });
    }
    renderQuick();
    ensureDesktopMaintenance();
    refreshMaintenance();

    if (window.lucide) window.lucide.createIcons();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ---------- Editor de fuentes reutilizable (artículos y datos) ---------- */
window.QPS_SOURCES = (function () {
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function row(s) {
    s = s || {};
    return '<div class="src-row">' +
      '<input type="text" class="src-title" placeholder="Título (ej. NIH – Understanding Sleep)" value="' + e(s.title) + '">' +
      '<input type="url" class="src-url" placeholder="https://…" value="' + e(s.url) + '">' +
      '<input type="text" class="src-note" placeholder="Nota breve (opcional): qué aporta esta fuente" value="' + e(s.note) + '">' +
      '<button type="button" class="src-del" aria-label="Quitar fuente">✕</button>' +
      '</div>';
  }
  function render(mount, list) {
    if (!mount) return;
    mount.innerHTML = '<div class="src-rows">' + (list || []).map(row).join('') + '</div>' +
      '<button type="button" class="admin-button admin-button-light src-add">＋ Añadir fuente</button>';
    mount.querySelector('.src-add').addEventListener('click', function () {
      mount.querySelector('.src-rows').insertAdjacentHTML('beforeend', row({}));
    });
    mount.addEventListener('click', function (ev) {
      var d = ev.target.closest('.src-del');
      if (d) d.closest('.src-row').remove();
    });
  }
  function collect(mount) {
    var out = [];
    if (!mount) return out;
    mount.querySelectorAll('.src-row').forEach(function (r) {
      var t = r.querySelector('.src-title').value.trim();
      var u = r.querySelector('.src-url').value.trim();
      var n = r.querySelector('.src-note').value.trim();
      if (t && u) out.push({ title: t, url: u, note: n });
    });
    return out;
  }
  return { render: render, collect: collect };
})();
})();