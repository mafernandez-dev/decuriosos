/* admin-datos-extra.js — Datos curiosos: borrador, etiquetas y traductor ES→EN */
(function () {
  'use strict';
  var SB = (window.QPS_CONFIG || {}).supabase || {};
  var client = null;
  
  function db() {
    if (!client && window.supabase && SB.url && SB.publishableKey) {
      client = window.supabase.createClient(SB.url, SB.publishableKey, {
        auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
      });
    }
    return client;
  }
  
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
  function splitTags(v) { return String(v || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean); }

  function findSaveBtn(scope) {
    var bs = (scope || document).querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) {
      if (norm(bs[i].textContent).indexOf('guardar y publicar') === 0) return bs[i];
    }
    return null;
  }

  function rootOf(btn) {
    var p = btn.parentElement;
    while (p && p !== document.body) {
      var labs = p.querySelectorAll('label');
      for (var i = 0; i < labs.length; i++) {
        if (norm(labs[i].textContent).indexOf('identificador') === 0) return p;
      }
      p = p.parentElement;
    }
    return btn.parentElement;
  }

  function mapFields(root) {
    var out = { es: [], en: [], esBadge: null, enBadge: null, slug: null };
    var lang = null;
    var nodes = root.querySelectorAll('*');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var t = norm(n.textContent || '');
      if (t.indexOf('es ·') === 0 && t.length < 22) { lang = 'es'; out.esBadge = n; continue; }
      if (t.indexOf('en ·') === 0 && t.length < 22) { lang = 'en'; out.enBadge = n; continue; }
      if (n.classList && n.classList.contains('admin-form-field')) {
        var lab = n.querySelector('label');
        var ctl = n.querySelector('input, textarea, select');
        if (!lab || !ctl) continue;
        var lt = norm(lab.textContent);
        if (lt.indexOf('identificador') === 0) { out.slug = { control: ctl, wrap: n }; continue; }
        if (lt.indexOf('estado') === 0 || lt.indexOf('etiquetas') === 0) continue;
        if (lang === 'es') out.es.push({ control: ctl, wrap: n });
        else if (lang === 'en') out.en.push({ control: ctl, wrap: n });
      }
    }
    return out;
  }

  var pending = null;
  function tryPatch(p, attempt) {
    var c = db();
    if (!c) { if (attempt < 12) setTimeout(function () { tryPatch(p, attempt + 1); }, 500); return; }
    c.from('datos').update({ status: p.status, tags: p.tags }).eq('slug', p.slug).select()
      .then(function (r) {
        var ok = !r.error && r.data && r.data.length;
        if (!ok && attempt < 12) setTimeout(function () { tryPatch(p, attempt + 1); }, 500);
      });
  }

  function schedulePatch() {
    if (pending && pending.slug) {
      var p = pending;
      pending = null;
      tryPatch(p, 0);
    }
  }

  function translatePairs(m, btn) {
    var T = window.QPS_TRANSLATE_API;
    var fn = T && T.text ? T.text : null;
    if (!fn) { window.alert('El traductor no está disponible.'); return; }
    var old = btn.innerHTML;
    btn.disabled = true;
    var pairs = [[m.es[0], m.en[0]], [m.es[1], m.en[1]], [m.es[2], m.en[2]]];
    var i = 0;
    (function step() {
      if (i >= pairs.length) {
        btn.disabled = false;
        btn.innerHTML = old;
        if (window.lucide) window.lucide.createIcons();
        return;
      }
      var a = pairs[i][0], b = pairs[i][1];
      i++;
      btn.textContent = i + '/' + pairs.length;
      var v = a && a.control ? a.control.value.trim() : '';
      if (!v || !b) { step(); return; }
      fn(v).then(function (out) { b.control.value = out; step(); })
        .catch(function () { step(); });
    })();
  }

  function enhance(root) {
    if (root.getAttribute('data-dxe')) return;
    root.setAttribute('data-dxe', '1');
    var m = mapFields(root);
    if (!m.es.length || !m.en.length) return;
    var anchor = m.esBadge || m.es[0].wrap;

    var statusWrap = document.createElement('div');
    statusWrap.className = 'admin-form-field';
    statusWrap.innerHTML = '<label>Estado</label><select class="dxe-status"><option value="published">Publicado</option><option value="draft">Borrador</option></select>';
    
    var tagsWrap = document.createElement('div');
    tagsWrap.className = 'admin-form-field';
    tagsWrap.innerHTML = '<label>Etiquetas (separadas por coma)</label><input type="text" class="dxe-tags" placeholder="dinosauros, plumas, ciencia">';
    
    anchor.parentNode.insertBefore(statusWrap, anchor);
    anchor.parentNode.insertBefore(tagsWrap, anchor);

    var trBtn = document.createElement('button');
    trBtn.type = 'button';
    trBtn.className = 'admin-button admin-button-light dxe-translate';
    trBtn.style.margin = '0 0 10px';
    trBtn.innerHTML = '<i data-lucide="languages" class="lucide-icon"></i><span>Traducir ES → EN</span>';
    var enAnchor = m.enBadge || m.en[0].wrap;
    enAnchor.parentNode.insertBefore(trBtn, enAnchor);
    trBtn.addEventListener('click', function () { translatePairs(m, trBtn); });

    var sb = findSaveBtn(root);
    var draftBtn = document.createElement('button');
    draftBtn.type = 'button';
    draftBtn.className = 'admin-button';
    draftBtn.textContent = 'Guardar borrador';
    if (sb) {
      sb.parentNode.insertBefore(draftBtn, sb);
      draftBtn.addEventListener('click', function () {
        statusWrap.querySelector('select').value = 'draft';
        sb.click();
      });
      document.addEventListener('click', function (e) {
        if (e.target === sb || sb.contains(e.target)) {
          pending = {
            slug: m.slug ? m.slug.control.value.trim() : '',
            status: statusWrap.querySelector('select').value,
            tags: splitTags(tagsWrap.querySelector('input').value)
          };
          setTimeout(schedulePatch, 300);
        }
      }, true);
    }

    setTimeout(function () {
      var slug = m.slug ? m.slug.control.value.trim() : '';
      if (!slug) return;
      var c = db();
      if (!c) return;
      c.from('datos').select('status,tags').eq('slug', slug).maybeSingle().then(function (r) {
        if (r.data) {
          statusWrap.querySelector('select').value = r.data.status || 'published';
          tagsWrap.querySelector('input').value = (r.data.tags || []).join(', ');
        }
      });
    }, 350);

    if (window.lucide) window.lucide.createIcons();
  }

  function scan() {
    var sb = findSaveBtn(document);
    if (sb) {
      var r = rootOf(sb);
      if (r && !r.getAttribute('data-dxe')) enhance(r);
    }
  }

  if (window.MutationObserver) {
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  }
  scan();
})();