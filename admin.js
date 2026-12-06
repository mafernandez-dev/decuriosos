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
  var pendingQuestions = [];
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
  function showWorkspace() {
    loginPanel.hidden = true;
    workspace.hidden = false;
    $('logout-button').hidden = false;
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
    allArticles.forEach(function (article) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'admin-article-item' + (currentArticle && currentArticle.id === article.id ? ' is-active' : '');
      var title = document.createElement('strong');
      title.textContent = articleTitle(article);
      var meta = document.createElement('span');
      meta.textContent = (article.status === 'published' ? 'Publicado' : 'Borrador') + ' · ' + article.slug;
      button.append(title, meta);
      button.addEventListener('click', function () { selectArticle(article); });
      list.appendChild(button);
    });
    $('article-list-status').textContent = allArticles.length ? allArticles.length + ' artículos' : 'Todavía no hay artículos.';
  }
  async function loadArticles() {
    status(saveStatus, 'Cargando artículos…');
    var result = await client.from('articles').select('*').order('published_at', { ascending: false, nullsFirst: false });
    if (result.error) throw result.error;
    allArticles = result.data || [];
    paintList();
    status(saveStatus, '');
  }
  function paintPendingQuestions() {
    if (!questionList) return;
    questionList.replaceChildren();
    pendingQuestions.forEach(function (question) {
      var card = document.createElement('article');
      card.className = 'admin-question-item';
      var text = document.createElement('p');
      text.textContent = question.text;
      var created = document.createElement('time');
      created.dateTime = question.created_at;
      created.textContent = new Date(question.created_at).toLocaleString();
      var actions = document.createElement('div');
      actions.className = 'admin-question-actions';
      var approve = document.createElement('button');
      approve.type = 'button';
      approve.className = 'admin-button admin-button-approve';
      approve.textContent = 'Aprobar';
      approve.addEventListener('click', function () { moderateQuestion(question.id, 'approved'); });
      var reject = document.createElement('button');
      reject.type = 'button';
      reject.className = 'admin-button admin-button-reject';
      reject.textContent = 'Rechazar';
      reject.addEventListener('click', function () { moderateQuestion(question.id, 'rejected'); });
      actions.append(approve, reject);
      card.append(text, created, actions);
      questionList.appendChild(card);
    });
    if (!pendingQuestions.length) questionListStatus('No hay preguntas pendientes.');
  }
  function questionListStatus(message, type) {
    status(questionStatus, message, type || '');
  }
  async function loadPendingQuestions() {
    if (!questionList) return;
    questionListStatus('Cargando preguntas…');
    try {
      var result = await client.from('community_questions')
        .select('id,text,created_at')
        .eq('status', 'pending')
        .order('created_at', { ascending: true });
      if (result.error) throw result.error;
      pendingQuestions = result.data || [];
      paintPendingQuestions();
    } catch (error) {
      questionListStatus(friendlyError(error), 'error');
    }
  }
  async function moderateQuestion(id, nextStatus) {
    questionListStatus(nextStatus === 'approved' ? 'Aprobando…' : 'Rechazando…');
    try {
      var result = await client.from('community_questions')
        .update({ status: nextStatus })
        .eq('id', id)
        .eq('status', 'pending')
        .select('id')
        .single();
      if (result.error) throw result.error;
      questionListStatus(nextStatus === 'approved' ? 'Pregunta publicada.' : 'Pregunta rechazada.', 'ok');
      await loadPendingQuestions();
    } catch (error) {
      questionListStatus(friendlyError(error), 'error');
    }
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
      var row = updateFromForm();
      var result = currentArticle
        ? await client.from('articles').update(row).eq('id', currentArticle.id).select().single()
        : await client.from('articles').insert(row).select().single();
      if (result.error) throw result.error;
      currentArticle = result.data;
      status(saveStatus, 'Artículo guardado.', 'ok');
      await loadArticles();
      selectArticle(currentArticle);
    } catch (error) {
      status(saveStatus, friendlyError(error), 'error');
    }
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
      await loadPendingQuestions();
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
        var button = event.target.closest('button[data-command]');
        if (!button) return;
        var editor = $(toolbar.getAttribute('data-toolbar'));
        editor.focus();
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
  $('reload-community-questions').addEventListener('click', loadPendingQuestions);
  form.addEventListener('submit', saveArticle);
  $('new-article').addEventListener('click', function () { selectArticle(null); });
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
      await loadPendingQuestions();
    } catch (error) {
      showLogin(friendlyError(error), true);
    }
  }).catch(function (error) { showLogin(friendlyError(error), true); });
})();

