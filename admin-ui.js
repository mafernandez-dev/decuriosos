/* =========================================================
   admin-ui.js — Velo del drawer móvil del admin.
   Se sincroniza con la clase .is-open que ya maneja admin.js.
   ========================================================= */
(function () {
  'use strict';
  function init() {
    var sidebar = document.getElementById('admin-sidebar');
    var toggle = document.getElementById('menu-toggle');
    if (!sidebar || !toggle) return;
    var scrim = document.createElement('div');
    scrim.className = 'admin-ui-scrim';
    document.body.appendChild(scrim);
    var sync = function () { scrim.classList.toggle('is-on', sidebar.classList.contains('is-open')); };
    if (window.MutationObserver) new MutationObserver(sync).observe(sidebar, { attributes: true, attributeFilter: ['class'] });
    scrim.addEventListener('click', function () { toggle.click(); });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();