(function () {
  'use strict';

  var CFG = window.QPS_CONFIG || {};
  var SB = CFG.supabase || {};
  var $ = function (id) { return document.getElementById(id); };
  var loginPanel = $('login-panel');
  var workspace = $('admin-workspace');
  var loginStatus = $('login-status');
  var saveStatus = $('save-status');
  var form = $('article-form');
  var editorEmpty = $('editor-empty');
  var list = $('article-list');
  var questionList = $('community-question-list');
  var questionStatus = $('community-question-status');
  var currentArticle = null;
  var allArticles = [];
  var communityQuestions = [];
  var activeQuestionFilter = 'pending';
  var client = null;

  function status(el, message, type) {
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('is-error', type === 'error');
    el.classList.toggle('is-ok', type === 'ok');
  }
  function showLogin(message, isError) {
    loginPanel.hidden = false;
    workspace.hidden = true;
    $('logout-button').hidden = true;
    status(loginStatus, message || '', isError ? 'error' : '');
  }
  function activateAdminSection(name) {
    document.querySelectorAll('[data-admin-panel]').forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-admin-panel') !== name;
    });
    document.querySelectorAll('[data-admin-section]').forEach(function (button) {
      var active = button.getAttribute('data-admin-section') === name;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }
  function showWorkspace() {
    loginPanel.hidden = true;
    workspace.hidden = false;
    $('logout-button').hidden = false;
    activateAdminSection('overview');
  }
  function requireClient() {
    if (!SB.url || !SB.publishableKey) {
      showLogin('No se encontró config.js o falta la URL/clave publicable de Supabase.', true);
      return false;
    }
    if (!window.supabase || !window.supabase.createClient) {
      showLogin(window.supabaseSdkLoadFailed
        ? 'No se pudo descargar la biblioteca de Supabase. Revisa tu conexión a internet y recarga la página.'
        : 'No se pudo cargar la biblioteca de Supabase. Recarga la página e inténtalo de nuevo.', true);
      return false;
    }
    client = window.supabase.createClient(SB.url, SB.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storage: window.sessionStorage }
    });
    return true;
  }
  function friendlyError(error) {
    var message = (error && error.message) || 'Ocurrió un error. Intenta de nuevo.';
    if (/invalid login credentials/i.test(message)) return 'Correo o contraseña incorrectos.';
    if (/row-level security|permission denied/i.test(message)) return 'Supabase rechazó la operación. Revisa la sesión y los permisos de administrador.';
    return message;
  }
  async function confirmAdmin() {
    var result = await client.rpc('is_site_admin');
    if (result.error) throw result.error;
    if (result.data !== true) {
      await client.auth.signOut();
      throw new Error('Esta cuenta no tiene permisos de administrador.');
    }
  }
  function articleTitle(article) {
    return (article.content_es && article.content_es.title) || article.slug;
  }
  function paintList() {
    list.replaceChildren();
    var query = ($('article-search').value || '').trim().toLocaleLowerCase();
    var filter = $('article-filter').value || 'all';
    var visibleArticles = allArticles.filter(function (article) {
      var matchesStatus = filter === 'all' || article.status === filter;
      var matchesText = !query || (articleTitle(article) + ' ' + article.slug).toLocaleLowerCase().includes(query);
      return matchesStatus && matchesText;
    });
    visibleArticles.forEach(function (article) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'admin-article-item' + (currentArticle && currentArticle.id === article.id ? ' is-active' : '');
      var title = document.createElement('strong');
      title.textContent = articleTitle(article);
      var meta = document.createElement('span');
      meta.textContent = (article.status === 'published' ? 'Publicado' : 'Borrador') + ' · ' + article.slug;
      if (article.cover_image_url) {
        var cover = document.createElement('img');
        cover.className = 'admin-article-thumb';
        cover.src = article.cover_image_url;
        cover.alt = '';
        cover.loading = 'lazy';
        button.appendChild(cover);
      }
      var copy = document.createElement('span');
      copy.className = 'admin-article-copy';
      copy.append(title, meta);
      button.appendChild(copy);
      button.addEventListener('click', function () { selectArticle(article); });
      list.appendChild(button);
    });
    $('article-list-status').textContent = visibleArticles.length
      ? (visibleArticles.length === allArticles.length ? allArticles.length + ' artículos' : visibleArticles.length + ' de ' + allArticles.length + ' artículos')
      : (allArticles.length ? 'No hay artículos con esos filtros.' : 'Todavía no hay artículos.');
    updateDashboardCounts();
  }
  async function loadArticles() {
    status(saveStatus, 'Cargando artículos…');
    var result = await client.from('articles').select('*').order('published_at', { ascending: false, nullsFirst: false });
    if (result.error) throw result.error;
    allArticles = result.data || [];
    paintList();
    updateDashboardCounts();
    status(saveStatus, '');
  }
  function updateDashboardCounts() {
    var counts = { pending: 0, approved: 0, rejected: 0 };
    communityQuestions.forEach(function (q) { if (counts[q.status] !== undefined) counts[q.status] += 1; });
    $('dashboard-articles').textContent = allArticles.length;
    $('dashboard-published').textContent = allArticles.filter(function (a) { return a.status === 'published'; }).length;
    Object.keys(counts).forEach(function (key) { $('dashboard-' + key).textContent = counts[key]; $('question-count-' + key).textContent = counts[key]; });
  }
  function setQuestionFilter(filter) {
    activeQuestionFilter = filter;
    document.querySelectorAll('[data-question-filter]').forEach(function (tab) {
      var selected = tab.getAttribute('data-question-filter') === filter;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
    paintCommunityQuestions();
  }
  function questionAction(label, style, callback) {
    var button = document.createElement('button');
    button.type = 'button'; button.className = 'admin-button ' + style; button.textContent = label;
    button.addEventListener('click', callback); return button;
  }
  function paintCommunityQuestions() {
    if (!questionList) return;
    questionList.replaceChildren();
    var query = ($('community-question-search').value || '').trim().toLocaleLowerCase();
    var questions = communityQuestions.filter(function (q) { return q.status === activeQuestionFilter && (!query || q.text.toLocaleLowerCase().includes(query)); });
    questions.forEach(function (q) {
      var card = document.createElement('article'); card.className = 'admin-question-item';
      var body = document.createElement('div'); body.className = 'admin-question-body';
      var text = document.createElement('p'); text.textContent = q.text;
      var meta = document.createElement('div'); meta.className = 'admin-question-meta';
      var badge = document.createElement('span'); badge.className = 'admin-question-badge is-' + q.status;
      badge.textContent = q.status === 'pending' ? 'Pendiente' : q.status === 'approved' ? 'Aprobada' : 'Rechazada';
      var time = document.createElement('time'); time.dateTime = q.created_at; time.textContent = new Date(q.created_at).toLocaleString();
      var votes = document.createElement('span'); votes.textContent = (q.votes || 0) + ((q.votes || 0) === 1 ? ' voto' : ' votos');
      meta.append(badge, time, votes); body.append(text, meta);
      var actions = document.createElement('div'); actions.className = 'admin-question-actions';
      if (q.status === 'pending') actions.append(
        questionAction('Aprobar', 'admin-button-approve', function () { moderateQuestion(q.id, 'approved'); }),
        questionAction('Rechazar', 'admin-button-reject', function () { moderateQuestion(q.id, 'rejected'); })
      );
      else if (q.status === 'approved') actions.append(
        questionAction('Volver a pendientes', 'admin-button-light', function () { moderateQuestion(q.id, 'pending'); }),
        questionAction('Rechazar', 'admin-button-reject', function () { moderateQuestion(q.id, 'rejected'); })
      );
      else actions.append(questionAction('Reabrir', 'admin-button-light', function () { moderateQuestion(q.id, 'pending'); }));
      actions.append(questionAction('Eliminar', 'admin-button-delete', function () { deleteQuestion(q); }));
      card.append(body, actions); questionList.appendChild(card);
    });
    if (!questions.length) {
      var empty = document.createElement('p'); empty.className = 'admin-question-empty';
      empty.textContent = query ? 'No hay preguntas que coincidan con la búsqueda.' : ({ pending: 'No hay preguntas pendientes.', approved: 'Aún no hay preguntas aprobadas.', rejected: 'Aún no hay preguntas rechazadas.' }[activeQuestionFilter]);
      questionList.appendChild(empty);
    }
    updateDashboardCounts();
  }
  function questionListStatus(message, type) { status(questionStatus, message, type || ''); }
  async function loadCommunityQuestions() {
    if (!questionList) return;
    questionListStatus('Cargando preguntas…');
    try {
      var result = await client.from('community_questions').select('id,text,status,votes,created_at')
        .in('status', ['pending', 'approved', 'rejected']).order('created_at', { ascending: false }).limit(500);
      if (result.error) throw result.error;
      communityQuestions = result.data || []; paintCommunityQuestions();
      questionListStatus(communityQuestions.length >= 500 ? 'Se muestran las 500 preguntas más recientes.' : '');
      return true;
    } catch (error) { questionListStatus(friendlyError(error), 'error'); return false; }
  }
  async function moderateQuestion(id, nextStatus) {
    var labels = { pending: 'pendientes', approved: 'aprobadas', rejected: 'rechazadas' };
    questionListStatus('Actualizando pregunta…');
    try {
      var result = await client.from('community_questions').update({ status: nextStatus }).eq('id', id).select('id').single();
      if (result.error) throw result.error;
      if (!(await loadCommunityQuestions())) return;
      setQuestionFilter(nextStatus);
      questionListStatus('Pregunta movida a ' + labels[nextStatus] + '.', 'ok');
    } catch (error) { questionListStatus(friendlyError(error), 'error'); }
  }
  async function deleteQuestion(q) {
    if (!window.confirm('¿Eliminar permanentemente esta pregunta? Se borrará de Supabase y ya no aparecerá en el sitio ni en el historial.')) return;
    questionListStatus('Eliminando pregunta…');
    try {
      var result = await client.from('community_questions').delete().eq('id', q.id).select('id').single();
      if (result.error) throw result.error;
      communityQuestions = communityQuestions.filter(function (item) { return item.id !== q.id; });
      paintCommunityQuestions(); questionListStatus('Pregunta eliminada de Supabase.', 'ok');
    } catch (error) { questionListStatus(friendlyError(error), 'error'); }
  }
  function localDateTime(value) {
    var date = value ? new Date(value) : new Date();
    if (isNaN(date.getTime())) date = new Date();
    date = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return date.toISOString().slice(0, 16);
  }
  function splitTags(value) {
    return value.split(',').map(function (item) { return item.trim(); }).filter(Boolean);
  }
  function fillContent(language, content) {
    content = content || {};
    $('title-' + language).value = content.title || '';
    $('excerpt-' + language).value = content.excerpt || '';
    $('hook-' + language).value = content.hook || '';
    $('tags-' + language).value = Array.isArray(content.tags) ? content.tags.join(', ') : '';
    $('body-' + language).innerHTML = content.body || '';
  }
  function selectArticle(article) {
    currentArticle = article;
    $('editor-title').textContent = article ? articleTitle(article) : 'Nuevo artículo';
    editorEmpty.hidden = true;
    form.hidden = false;
    $('article-slug').value = article ? article.slug : '';
    $('article-category').value = article ? article.category : 'historia';
    $('article-status').value = article ? article.status : 'draft';
    $('article-minutes').value = article ? article.minutes : 5;
    $('article-published-at').value = localDateTime(article && article.published_at);
    $('article-filter-tags').value = article && Array.isArray(article.filter_tags) ? article.filter_tags.join(', ') : '';
    $('article-gradient').value = article ? article.gradient : 'g-medieval';
    $('article-emoji-start').value = article ? article.emoji_start : '';
    $('article-emoji-end').value = article ? article.emoji_end : '';
    $('article-cover-url').value = article ? (article.cover_image_url || '') : '';
    $('article-cover-file').value = '';
    $('delete-article').hidden = !article;
    previewCoverImage();
    fillContent('es', article && article.content_es);
    fillContent('en', article && article.content_en);
    paintList();
    status(saveStatus, '');
  }
  function slugify(value) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function cleanBody(root) {
    var allowed = { P: true, H2: true, H3: true, UL: true, OL: true, LI: true, STRONG: true, B: true, EM: true, I: true, A: true, BLOCKQUOTE: true, BR: true, DIV: true, SPAN: true, HR: true };
    var classes = { 'fact-box': true, 'verdict-box': true, label: true };
    var doc = new DOMParser().parseFromString(root.innerHTML, 'text/html');
    function cleanNode(node) {
      if (node.nodeType === 3) return document.createTextNode(node.nodeValue);
      if (node.nodeType !== 1) return document.createDocumentFragment();
      if (/^(SCRIPT|STYLE|IFRAME|OBJECT|SVG|MATH|FORM|INPUT|BUTTON)$/.test(node.tagName)) return document.createDocumentFragment();
      var fragment = document.createDocumentFragment();
      Array.prototype.forEach.call(node.childNodes, function (child) { fragment.appendChild(cleanNode(child)); });
      if (!allowed[node.tagName]) return fragment;
      var clean = document.createElement(node.tagName.toLowerCase());
      if (node.tagName === 'DIV' || node.tagName === 'SPAN') {
        var safeClasses = (node.getAttribute('class') || '').split(/\s+/).filter(function (name) { return classes[name]; });
        if (safeClasses.length) clean.className = safeClasses.join(' ');
      }
      if (node.tagName === 'A') {
        var href = node.getAttribute('href') || '';
        if (/^(https?:|mailto:)/i.test(href)) {
          clean.setAttribute('href', href);
          clean.setAttribute('rel', 'noopener noreferrer');
          clean.setAttribute('target', '_blank');
        }
      }
      clean.appendChild(fragment);
      return clean;
    }
    var output = document.createElement('div');
    Array.prototype.forEach.call(doc.body.childNodes, function (child) { output.appendChild(cleanNode(child)); });
    return output.innerHTML;
  }
  function contentFrom(language) {
    return {
      title: $('title-' + language).value.trim(),
      excerpt: $('excerpt-' + language).value.trim(),
      hook: $('hook-' + language).value.trim(),
      tags: splitTags($('tags-' + language).value),
      body: cleanBody($('body-' + language))
    };
  }
  function updateFromForm() {
    var es = contentFrom('es');
    var en = contentFrom('en');
    var date = new Date($('article-published-at').value);
    if (isNaN(date.getTime())) throw new Error('Indica una fecha de publicación válida.');
    var minutes = parseInt($('article-minutes').value, 10);
    if (!minutes || minutes < 1) throw new Error('Los minutos de lectura deben ser al menos 1.');
    return {
      slug: $('article-slug').value.trim(),
      category: $('article-category').value,
      filter_tags: splitTags($('article-filter-tags').value),
      gradient: $('article-gradient').value,
      emoji_start: $('article-emoji-start').value.trim(),
      emoji_end: $('article-emoji-end').value.trim(),
      cover_image_url: $('article-cover-url').value.trim() || null,
      minutes: minutes,
      status: $('article-status').value,
      published_at: date.toISOString(),
      content_es: es,
      content_en: en,
      updated_at: new Date().toISOString()
    };
  }
  async function saveArticle(event) {
    event.preventDefault();
    status(saveStatus, 'Guardando…');
    try {
      var intent = event.submitter && event.submitter.getAttribute('data-save-intent');
      if (intent === 'draft') $('article-status').value = 'draft';
      if (intent === 'published') $('article-status').value = 'published';
      var oldCoverUrl = currentArticle && currentArticle.cover_image_url;
      var row = updateFromForm();
      var result = currentArticle
        ? await client.from('articles').update(row).eq('id', currentArticle.id).select().single()
        : await client.from('articles').insert(row).select().single();
      if (result.error) throw result.error;
      currentArticle = result.data;
      if (oldCoverUrl && oldCoverUrl !== currentArticle.cover_image_url) {
        try { await removeStoredCover(oldCoverUrl); } catch (cleanupError) { console.warn('No se pudo limpiar la portada anterior.', cleanupError); }
      }
      status(saveStatus, 'Artículo guardado.', 'ok');
      await loadArticles();
      selectArticle(currentArticle);
    } catch (error) {
      status(saveStatus, friendlyError(error), 'error');
    }
  }
  function previewCoverImage() {
    var preview = $('article-cover-preview');
    var url = $('article-cover-url').value.trim();
    if (!url) { preview.removeAttribute('src'); preview.hidden = true; return; }
    preview.src = url;
    preview.hidden = false;
  }
  function coverImageType(file) {
    var mime = (file.type || '').toLowerCase();
    if (mime === 'image/jpg') mime = 'image/jpeg';
    var byMime = {
      'image/jpeg': { extension: 'jpg', mime: 'image/jpeg' },
      'image/png': { extension: 'png', mime: 'image/png' },
      'image/webp': { extension: 'webp', mime: 'image/webp' },
      'image/avif': { extension: 'avif', mime: 'image/avif' },
      'image/gif': { extension: 'gif', mime: 'image/gif' }
    };
    var byExtension = { jpg: byMime['image/jpeg'], jpeg: byMime['image/jpeg'], png: byMime['image/png'], webp: byMime['image/webp'], avif: byMime['image/avif'], gif: byMime['image/gif'] };
    return byMime[mime] || ((!mime || mime === 'application/octet-stream') ? byExtension[(file.name.split('.').pop() || '').toLowerCase()] : null);
  }
  async function uploadCoverImage() {
    var input = $('article-cover-file');
    var file = input.files && input.files[0];
    var uploadButton = $('upload-cover-image');
    if (uploadButton.disabled) return;
    if (!file) { status($('cover-image-status'), 'Elige primero una imagen.', 'error'); return; }
    if (!file.size) { status($('cover-image-status'), 'El archivo está vacío. Elige otra imagen.', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { status($('cover-image-status'), 'La imagen supera el límite de 5 MB.', 'error'); return; }
    var imageType = coverImageType(file);
    if (!imageType) { status($('cover-image-status'), 'Formato no compatible. Usa JPG, PNG, WebP, AVIF o GIF.', 'error'); return; }
    if (window.createImageBitmap) {
      try {
        var bitmap = await window.createImageBitmap(file);
        bitmap.close();
      } catch (_) {
        status($('cover-image-status'), 'El archivo no parece ser una imagen válida o está dañado.', 'error');
        return;
      }
    }
    var slug = $('article-slug').value.trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      status($('cover-image-status'), 'Escribe primero un identificador válido para el artículo.', 'error'); return;
    }
    uploadButton.disabled = true;
    uploadButton.setAttribute('aria-busy', 'true');
    status($('cover-image-status'), 'Subiendo y verificando la imagen…');
    try {
      var unique = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2);
      var path = slug + '/' + unique + '.' + imageType.extension;
      var result = await client.storage.from('article-covers').upload(path, file, {
        cacheControl: '31536000', upsert: false, contentType: imageType.mime
      });
      if (result.error) throw result.error;
      var publicResult = client.storage.from('article-covers').getPublicUrl(result.data.path);
      var publicUrl = publicResult && publicResult.data && publicResult.data.publicUrl;
      if (!publicUrl) throw new Error('Supabase no devolvió la URL pública de la imagen.');
      $('article-cover-url').value = publicUrl;
      previewCoverImage();
      status($('cover-image-status'), 'Imagen subida. Guarda el artículo para vincularla a la portada.', 'ok');
    } catch (error) {
      status($('cover-image-status'), friendlyError(error), 'error');
    } finally {
      uploadButton.disabled = false;
      uploadButton.removeAttribute('aria-busy');
    }
  }
  function storedCoverPath(publicUrl) {
    var base = SB.url.replace(/\/$/, '') + '/storage/v1/object/public/article-covers/';
    if (!publicUrl || publicUrl.indexOf(base) !== 0) return '';
    try { return decodeURIComponent(publicUrl.slice(base.length).split('?')[0]); } catch (_) { return ''; }
  }
  async function removeStoredCover(publicUrl) {
    var path = storedCoverPath(publicUrl);
    if (!path) return;
    var result = await client.storage.from('article-covers').remove([path]);
    if (result.error) throw result.error;
  }
  async function deleteArticle() {
    if (!currentArticle) return;
    var title = articleTitle(currentArticle);
    var coverUrl = currentArticle.cover_image_url;
    if (!window.confirm('¿Eliminar permanentemente “' + title + '”? Esta acción borra el artículo de Supabase y no se puede deshacer.')) return;
    status(saveStatus, 'Eliminando artículo…');
    try {
      var result = await client.from('articles').delete().eq('id', currentArticle.id).select('id').single();
      if (result.error) throw result.error;
      if (coverUrl) {
        try { await removeStoredCover(coverUrl); } catch (cleanupError) { console.warn('El artículo se borró; no se pudo limpiar su imagen.', cleanupError); }
      }
      allArticles = allArticles.filter(function (article) { return article.id !== currentArticle.id; });
      currentArticle = null;
      await loadArticles();
      selectArticle(null);
      status(saveStatus, 'Artículo eliminado de Supabase.', 'ok');
    } catch (error) { status(saveStatus, friendlyError(error), 'error'); }
  }
  async function signIn(event) {
    event.preventDefault();
    status(loginStatus, 'Verificando acceso…');
    var result = await client.auth.signInWithPassword({ email: $('login-email').value.trim(), password: $('login-password').value });
    if (result.error) { status(loginStatus, friendlyError(result.error), 'error'); return; }
    try {
      await confirmAdmin();
      showWorkspace();
      await loadArticles();
      await loadCommunityQuestions();
    } catch (error) {
      showLogin(friendlyError(error), true);
    }
  }
  async function signOut() {
    if (client) await client.auth.signOut();
    currentArticle = null;
    showLogin('');
  }
  function bindToolbar() {
    document.querySelectorAll('.admin-toolbar').forEach(function (toolbar) {
      toolbar.addEventListener('mousedown', function (event) { event.preventDefault(); });
      toolbar.addEventListener('click', function (event) {
        var button = event.target.closest('button[data-command],button[data-insert-callout]');
        if (!button) return;
        var editor = $(toolbar.getAttribute('data-toolbar'));
        editor.focus();
        var callout = button.getAttribute('data-insert-callout');
        if (callout) {
          var isEnglish = editor.id === 'body-en';
          var label = callout === 'fact-box'
            ? (isEnglish ? 'Uncomfortable fact' : 'Dato incómodo')
            : (isEnglish ? 'Lab verdict' : 'Veredicto del laboratorio');
          var prompt = callout === 'fact-box'
            ? (isEnglish ? 'Write the surprising fact here.' : 'Escribe aquí el dato sorprendente.')
            : (isEnglish ? 'Write the laboratory verdict here.' : 'Escribe aquí el veredicto del laboratorio.');
          document.execCommand('insertHTML', false, '<div class="' + callout + '"><span class="label">' + label + '</span><p>' + prompt + '</p></div><p><br></p>');
          return;
        }
        var command = button.getAttribute('data-command');
        if (command === 'createLink') {
          var url = window.prompt('Pega la dirección del enlace (https://…).');
          if (url) document.execCommand(command, false, url);
        } else {
          document.execCommand(command, false, button.getAttribute('data-value') || null);
        }
      });
    });
  }

  if (!requireClient()) return;
  $('login-form').addEventListener('submit', signIn);
  $('logout-button').addEventListener('click', signOut);
  $('reload-community-questions').addEventListener('click', loadCommunityQuestions);
  $('article-search').addEventListener('input', paintList);
  $('article-filter').addEventListener('change', paintList);
  $('article-cover-url').addEventListener('input', previewCoverImage);
  $('article-cover-preview').addEventListener('error', function () {
    this.hidden = true;
    status($('cover-image-status'), 'No se pudo cargar la vista previa de esta URL.', 'error');
  });
  $('upload-cover-image').addEventListener('click', uploadCoverImage);
  $('clear-cover-image').addEventListener('click', function () {
    $('article-cover-url').value = '';
    $('article-cover-file').value = '';
    previewCoverImage();
    status($('cover-image-status'), 'La portada se quitará al guardar el artículo.', 'ok');
  });
  $('delete-article').addEventListener('click', deleteArticle);
  document.querySelectorAll('[data-question-filter]').forEach(function (tab) {
    tab.addEventListener('click', function () { setQuestionFilter(tab.getAttribute('data-question-filter')); });
  });
  $('community-question-search').addEventListener('input', paintCommunityQuestions);
  document.querySelectorAll('[data-admin-section]').forEach(function (button) {
    button.addEventListener('click', function () {
      activateAdminSection(button.getAttribute('data-admin-section'));
    });
  });
  $('dashboard-review-pending').addEventListener('click', function () {
    setQuestionFilter('pending');
    activateAdminSection('community');
  });
  form.addEventListener('submit', saveArticle);
  $('new-article').addEventListener('click', function () { activateAdminSection('articles'); selectArticle(null); });
  $('reload-articles').addEventListener('click', function () { loadArticles().catch(function (error) { status(saveStatus, friendlyError(error), 'error'); }); });
  $('title-es').addEventListener('input', function () {
    if (!currentArticle && !$('article-slug').value) $('article-slug').value = slugify(this.value);
  });
  bindToolbar();

  client.auth.getSession().then(async function (result) {
    if (!result.data.session) return;
    try {
      await confirmAdmin();
      showWorkspace();
      await loadArticles();
      await loadCommunityQuestions();
    } catch (error) {
      showLogin(friendlyError(error), true);
    }
  }).catch(function (error) { showLogin(friendlyError(error), true); });
})();

