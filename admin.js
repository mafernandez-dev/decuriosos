(function () {
'use strict';

var CFG = window.QPS_CONFIG || {};
var SB = CFG.supabase || {};
var $ = function (id) { return document.getElementById(id); };

var client = null;
var currentArticle = null;
var allArticles = [];
var questionsCache = [];
var pendingCount = 0;
var currentQStatus = 'pending';
var qSearch = '';
var draftKey = 'admin_draft';
var currentView = 'articles';

var loginPanel = $('login-panel');
var workspace = $('admin-workspace');
var loginStatus = $('login-status');
var saveStatus = $('save-status');
var form = $('article-form');
var editorEmpty = $('editor-empty');
var articleList = $('article-list');
var questionList = $('question-list');
var questionStatus = $('question-status');
var toast = $('toast');
var toastMessage = $('toast-message');

function showToast(message, duration) {
  duration = duration || 3000;
  toastMessage.textContent = message;
  toast.hidden = false;
  setTimeout(function () { toast.hidden = true; }, duration);
}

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
  switchView('dashboard');
}

function requireClient() {
  if (!SB.url || !SB.publishableKey) {
    showLogin('No se encontró config.js o falta la URL/clave publicable de Supabase.', true);
    return false;
  }
  if (!window.supabase || !window.supabase.createClient) {
    showLogin('No se pudo cargar la biblioteca de Supabase. Recarga la página.', true);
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

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.admin-tab').forEach(function (t) {
    t.classList.toggle('active', t.getAttribute('data-view') === view);
  });
  document.querySelectorAll('.admin-view').forEach(function (v) { v.classList.remove('active'); v.hidden = true; });
  document.querySelectorAll('.admin-nav-item').forEach(function (n) { n.classList.remove('active'); });

  var viewEl = $(view + '-view');
  if (viewEl) { viewEl.classList.add('active'); viewEl.hidden = false; }

  var navBtn = document.querySelector('.admin-nav-item[data-view="' + view + '"]');
  if (navBtn) navBtn.classList.add('active');

  if (view === 'articles') paintList();
  if (view === 'questions') loadQuestions();
  if (view === 'categories') { loadDatosUsage().then(function () { paintCategories(); }); }
  if (view === 'dashboard') loadDashboard();
}

function updateQuestionBadge() {
  var qc = $('question-count'); if (qc) qc.textContent = pendingCount;
  var sp = $('stat-pending'); if (sp) sp.textContent = pendingCount;
  var tq = $('tab-questions-count'); if (tq) tq.textContent = pendingCount;
}

async function loadPendingCount() {
  try {
    var r = await client.from('community_questions').select('*', { count: 'exact', head: true }).eq('status', 'pending');
    if (!r.error) pendingCount = r.count || 0;
  } catch (e) {}
  updateQuestionBadge();
}

async function loadDashboard() {
  var set = function (id, v) { var el = $(id); if (el) el.textContent = v; };
  var publishedArticles = allArticles.filter(function (a) { return a.status === 'published'; }).length;
  var drafts = allArticles.filter(function (a) { return a.status === 'draft'; }).length;
  var datosCount = 0;
  try {
    var rd = await client.from('datos').select('id', { count: 'exact', head: true });
    if (!rd.error) datosCount = rd.count || 0;
  } catch (e) {}
  set('stat-articles', allArticles.length);
  set('stat-datos', datosCount);
  set('stat-published', publishedArticles + datosCount);
  set('stat-drafts', drafts);
  set('article-count', allArticles.length);
  var ta = $('tab-articles-count'); if (ta) ta.textContent = allArticles.length;
  updateQuestionBadge();

  // Preguntas por estado (3 queries en paralelo)
  try {
    var results = await Promise.all([
      client.from('community_questions').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      client.from('community_questions').select('*', { count: 'exact', head: true }).eq('status', 'approved'),
      client.from('community_questions').select('*', { count: 'exact', head: true }).eq('status', 'rejected'),
      client.from('community_questions').select('*', { count: 'exact', head: true }).eq('status', 'done')
    ]);
    if (!results[0].error) set('stat-pending', results[0].count || 0);
    if (!results[1].error) set('stat-approved', results[1].count || 0);
    if (!results[2].error) set('stat-rejected', results[2].count || 0);
    if (!results[3].error) set('stat-done', results[3].count || 0);
  } catch (e) {}

  // Suscriptores
  try {
    var r = await client.from('newsletter_subscribers').select('*', { count: 'exact', head: true });
    if (!r.error) set('stat-subs', r.count || 0);
  } catch (e) {}
  

  // Barras por categoría
  renderCategoryBars();

  // Actividad reciente
  var recent = allArticles.slice(0, 6);
  var activityList = $('recent-activity-list');
  if (activityList) {
    activityList.innerHTML = '';
    if (!recent.length) {
      activityList.innerHTML = '<div class="admin-empty-mini">Sin actividad reciente.</div>';
    } else {
      recent.forEach(function (article) {
        var item = document.createElement('button');
        item.type = 'button';
        item.className = 'admin-activity-item';
        item.innerHTML = '<strong>' + articleTitle(article) + '</strong><span>' +
          (article.status === 'published' ? '✅ Publicado' : '📝 Borrador') + ' · ' + article.slug + '</span>';
        item.addEventListener('click', function () { selectArticle(article); });
        activityList.appendChild(item);
      });
    }
  }
}

function renderCategoryBars() {
  var container = $('category-bars');
  if (!container) return;
  var total = allArticles.length || 1;
  container.innerHTML = '';
  categories.forEach(function (c) {
    var count = categoryUsage(c.slug);
    var pct = Math.round((count / total) * 100);
    var row = document.createElement('div');
    row.className = 'admin-cat-bar-row';
    row.innerHTML =
      '<div class="admin-cat-bar-label">' +
        '<span class="admin-cat-dot" style="background:' + c.color + '"></span>' +
        '<span>' + c.label_es + '</span>' +
        '<span class="admin-cat-bar-count">' + count + '</span>' +
      '</div>' +
      '<div class="admin-cat-bar-track">' +
        '<div class="admin-cat-bar-fill" style="width:' + pct + '%;background:' + c.color + '"></div>' +
      '</div>';
    container.appendChild(row);
  });
}


function paintList() {
  if (!articleList) return;
  articleList.innerHTML = '';
  var filter = $('article-filter');
  var search = $('article-search');
  var filterValue = filter ? filter.value : 'all';
  var searchValue = search ? search.value.toLowerCase() : '';
  var catFilter = $('article-category-filter');
  var catValue = catFilter ? catFilter.value : 'all';

  var filtered = allArticles.filter(function (article) {
    var matchFilter = filterValue === 'all' || article.status === filterValue;
    var matchCat = catValue === 'all' || article.category === catValue;
    var matchSearch = !searchValue || articleTitle(article).toLowerCase().indexOf(searchValue) !== -1 || article.slug.toLowerCase().indexOf(searchValue) !== -1;
    return matchFilter && matchCat && matchSearch;
  });

  filtered.forEach(function (article) {
    var card = document.createElement('div');
    card.className = 'admin-article-card' + (currentArticle && currentArticle.id === article.id ? ' active' : '');
    card.innerHTML =
      '<div class="admin-article-card-header">' +
        '<div class="admin-article-card-title">' + articleTitle(article) + '</div>' +
        '<div class="admin-article-card-status ' + article.status + '">' + (article.status === 'published' ? 'Publicado' : 'Borrador') + '</div>' +
      '</div>' +
      '<div class="admin-article-card-meta">' + article.slug + ' · ' + article.category + (article.audio_url_es ? ' · 🎧 audio' : '') + '</div>';
    card.addEventListener('click', function () { selectArticle(article); });
    articleList.appendChild(card);
  });

  var statusEl = $('article-list-status');
  if (statusEl) statusEl.textContent = filtered.length ? filtered.length + ' artículos' : 'No hay artículos.';
}

async function loadArticles() {
  status(saveStatus, 'Cargando artículos…');
  try {
    var result = await client.from('articles').select('*').order('published_at', { ascending: false, nullsFirst: false });
    if (result.error) throw result.error;
    allArticles = result.data || [];
    paintList();
    loadDashboard();
    status(saveStatus, '');
  } catch (error) {
    status(saveStatus, friendlyError(error), 'error');
  }
}

/* ---------- CATEGORÍAS ---------- */
var DEFAULT_CATEGORIES = [
  { slug: 'historia', label_es: 'Historia', label_en: 'History', color: '#5B21B6' },
  { slug: 'animales', label_es: 'Animales', label_en: 'Animals', color: '#BE185D' },
  { slug: 'espacio',  label_es: 'Espacio',  label_en: 'Space',   color: '#0E7490' },
  { slug: 'musica',   label_es: 'Música',   label_en: 'Music',   color: '#B45309' },
  { slug: 'internet', label_es: 'Internet', label_en: 'Internet', color: '#15803D' }
];
var categories = DEFAULT_CATEGORIES.slice();

var datosByCat = {};
async function loadDatosUsage() {
  datosByCat = {};
  try {
    var r = await client.from('datos').select('cat');
    if (!r.error) (r.data || []).forEach(function (d) { datosByCat[d.cat] = (datosByCat[d.cat] || 0) + 1; });
  } catch (e) {}
}
function datosUsage(slug) { return datosByCat[slug] || 0; }

function publishCategories() {
  window.QPS_ADMIN_CATEGORIES = categories.slice();
  window.dispatchEvent(new CustomEvent('qps:categories'));
}

function updateCategoryBadge() {
  var el = $('category-count'); if (el) el.textContent = categories.length;
}

function paintCategoryFilter() {
  var sel = $('article-category-filter');
  if (!sel) return;
  var current = sel.value || 'all';
  sel.innerHTML = '<option value="all">Todas las categorías</option>' + categories.map(function (c) {
    return '<option value="' + c.slug + '">' + (c.label_es || c.slug) + '</option>';
  }).join('');
  sel.value = categories.some(function (c) { return c.slug === current; }) ? current : 'all';
}

async function loadCategories() {
  try {
    var r = await client.from('categories').select('slug,label_es,label_en,color').order('created_at', { ascending: true });
    if (r.error) throw r.error;
    categories = (r.data && r.data.length) ? r.data : DEFAULT_CATEGORIES.slice();
  } catch (e) {
    categories = DEFAULT_CATEGORIES.slice();
  }
  updateCategoryBadge();
  renderCategoryOptions($('article-category') ? $('article-category').value : 'historia');
  paintCategories();
  paintCategoryFilter();
  renderCategoryBars();
  publishCategories();
}

function renderCategoryOptions(selected) {
  var sel = $('article-category'); if (!sel) return;
  var value = selected || sel.value || 'historia';
  sel.innerHTML = '';
  var known = categories.some(function (c) { return c.slug === value; });
  if (!known && value && value !== '__new__') {
    var tmp = document.createElement('option');
    tmp.value = value; tmp.textContent = value;
    sel.appendChild(tmp);
  }
  categories.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c.slug; o.textContent = c.label_es;
    sel.appendChild(o);
  });
  var nw = document.createElement('option');
  nw.value = '__new__'; nw.textContent = '➕ Nueva categoría…';
  sel.appendChild(nw);
  sel.value = value;
}

function categoryUsage(slug) {
  return allArticles.filter(function (a) { return a.category === slug; }).length;
}

function paintCategories() {
  var box = $('category-list'); if (!box) return;
  box.innerHTML = '';
  categories.forEach(function (c) {
    var card = document.createElement('article');
    card.className = 'admin-cat-card';
    var dot = document.createElement('span');
    dot.className = 'admin-cat-dot-lg'; dot.style.background = c.color;
    var info = document.createElement('div');
    info.className = 'admin-cat-info';
    var strong = document.createElement('strong'); strong.textContent = c.label_es;
    var sub = document.createElement('span'); sub.textContent = c.label_en + ' · ' + c.slug;
    info.append(strong, sub);
    var usage = document.createElement('span');
    usage.className = 'admin-cat-usage';
    var n = categoryUsage(c.slug);
    var m = datosUsage(c.slug);
    usage.textContent = n + (n === 1 ? ' artículo' : ' artículos') + (m ? ' · ' + m + (m === 1 ? ' dato' : ' datos') : '');
    var actions = document.createElement('div');
    actions.className = 'admin-question-actions';
    actions.append(
      makeAction('Editar', 'admin-button-light', function () { startEditCategory(c, card); }, 'pencil'),
      makeAction('Eliminar', 'admin-button-reject', function () { deleteCategory(c); }, 'trash-2')
    );
    card.append(dot, info, usage, actions);
    box.appendChild(card);
  });
  var st = $('category-list-status');
  if (st) st.textContent = categories.length + ' categorías · las que están en uso no se pueden eliminar';
  if (window.lucide) lucide.createIcons();
}

function startEditCategory(c, card) {
  card.innerHTML = '';
  var es = document.createElement('input'); es.type = 'text'; es.value = c.label_es; es.className = 'admin-cat-edit-input';
  var en = document.createElement('input'); en.type = 'text'; en.value = c.label_en; en.className = 'admin-cat-edit-input';
  var col = document.createElement('input'); col.type = 'color'; col.value = c.color; col.className = 'admin-cat-edit-color';
  var row = document.createElement('div'); row.className = 'admin-question-edit-actions';
  row.append(
    makeAction('Guardar', 'admin-button-primary', function () { saveCategoryEdit(c, es.value.trim(), en.value.trim(), col.value); }, 'save'),
    makeAction('Cancelar', 'admin-button-ghost', function () { paintCategories(); }, 'x')
  );
  card.append(es, en, col, row);
  es.focus();
}

async function saveCategoryEdit(c, es, en, color) {
  var st = $('category-form-status');
  if (!es || !en) { status(st, 'Los dos nombres son obligatorios.', 'error'); return; }
  try {
    var r = await client.from('categories').update({ label_es: es, label_en: en, color: color }).eq('slug', c.slug).select().single();
    if (r.error) throw r.error;
    c.label_es = r.data.label_es; c.label_en = r.data.label_en; c.color = r.data.color;
    renderCategoryOptions($('article-category').value);
    paintCategories(); renderCategoryBars();
    showToast('✏️ Categoría actualizada');
  } catch (e) { showToast(friendlyError(e)); }
  publishCategories();
}

async function deleteCategory(c) {
  var n = categoryUsage(c.slug);
  if (n > 0) { showToast('No se puede eliminar: ' + n + ' artículo(s) la usan.'); return; }
  var m = datosUsage(c.slug);
if (m > 0) { showToast('No se puede eliminar: ' + m + ' dato(s) inútil(es) la usan.'); return; }
  var nd = 0;
  try { var rd = await client.from('datos').select('id', { count: 'exact', head: true }).eq('cat', c.slug); nd = rd.count || 0; } catch (e) {}
  if (nd > 0) { showToast('No se puede eliminar: ' + nd + ' dato(s) inútil(es) la usan.'); return; }
  if (!window.confirm('¿Eliminar la categoría "' + c.label_es + '"?')) return;
  try {
    var r = await client.from('categories').delete().eq('slug', c.slug);
    if (r.error) throw r.error;
    categories = categories.filter(function (x) { return x.slug !== c.slug; });
    updateCategoryBadge();
    renderCategoryOptions($('article-category').value);
    paintCategories(); renderCategoryBars();
    showToast('🗑 Categoría eliminada');
  } catch (e) { showToast(friendlyError(e)); }
  publishCategories();
}

async function createCategory(labelEs, labelEn, color) {
  var slug = slugify(labelEs || '');
  if (!slug) { showToast('Escribe un nombre en español.'); return null; }
  if (!labelEn) { showToast('Escribe el nombre en inglés.'); return null; }
  if (categories.some(function (c) { return c.slug === slug; })) { showToast('Ya existe la categoría "' + slug + '".'); return null; }
  try {
    var r = await client.from('categories').insert({ slug: slug, label_es: labelEs, label_en: labelEn, color: color || '#6D28D9' }).select().single();
    if (r.error) throw r.error;
    categories.push(r.data);
    updateCategoryBadge();
    paintCategories(); renderCategoryBars();
    showToast('🏷 Categoría "' + r.data.label_es + '" creada');
    return r.data.slug;
  } catch (e) { showToast(friendlyError(e)); return null; }
  publishCategories();
}

function readCategory() {
  var sel = $('article-category');
  var v = sel ? sel.value : '';
  if (!v || v === '__new__') throw new Error('Elige una categoría o crea la nueva antes de guardar.');
  return v;
}

var catForm = $('category-form');
if (catForm) catForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  var st = $('category-form-status');
  status(st, 'Creando…');
  var slug = await createCategory($('cat-label-es').value.trim(), $('cat-label-en').value.trim(), $('cat-color').value);
  if (slug) {
    catForm.reset(); $('cat-color').value = '#6D28D9'; $('cat-slug-preview').textContent = '';
    status(st, 'Categoría creada.', 'ok');
    renderCategoryOptions(slug);
  } else status(st, '');
});
var catEsInput = $('cat-label-es');
if (catEsInput) catEsInput.addEventListener('input', function () {
  var p = $('cat-slug-preview');
  if (p) p.textContent = this.value.trim() ? 'slug: ' + slugify(this.value) : '';
});
var reloadCatsBtn = $('reload-categories-btn');
if (reloadCatsBtn) reloadCatsBtn.addEventListener('click', loadCategories);

var artCatSel = $('article-category'), quickBox = $('quickcat-box');
if (artCatSel && quickBox) artCatSel.addEventListener('change', function () {
  quickBox.hidden = artCatSel.value !== '__new__';
  if (!quickBox.hidden) $('quickcat-es').focus();
});
var quickCreateBtn = $('quickcat-create');
if (quickCreateBtn) quickCreateBtn.addEventListener('click', async function () {
  var st = $('quickcat-status');
  status(st, 'Creando…');
  var slug = await createCategory($('quickcat-es').value.trim(), $('quickcat-en').value.trim(), $('quickcat-color').value);
  if (slug) {
    renderCategoryOptions(slug);
    quickBox.hidden = true;
    $('quickcat-es').value = ''; $('quickcat-en').value = ''; $('quickcat-color').value = '#6D28D9';
    status(st, '');
  } else status(st, 'No se pudo crear.', 'error');
});

/* ---------- PREGUNTAS (control completo) ---------- */
function paintQuestions() {
  if (!questionList) return;
  questionList.innerHTML = '';
  var list = questionsCache.filter(function (q) { return !qSearch || q.text.toLowerCase().indexOf(qSearch) !== -1; });

  if (!list.length) {
    var emptyIcon = currentQStatus === 'pending' ? '🎉' : '🔍';
    var emptyMsg = currentQStatus === 'pending' ? 'No hay preguntas pendientes.' : 'Ninguna pregunta en este estado.';
    questionList.innerHTML = '<div class="admin-empty-state"><div class="admin-empty-icon">' + emptyIcon + '</div><p>' + emptyMsg + '</p></div>';
    return;
  }
  list.forEach(buildQuestionCard);
    if (window.lucide) lucide.createIcons();
}

function makeAction(label, cls, fn, iconName) {
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'admin-button ' + cls;
  b.innerHTML = (iconName ? '<i data-lucide="' + iconName + '" class="lucide-icon"></i>' : '') + '<span>' + label + '</span>';
  b.addEventListener('click', fn);
  return b;
}

function buildQuestionCard(q) {
  var card = document.createElement('article');
  card.className = 'admin-question-card';

  var p = document.createElement('p'); p.className = 'admin-question-text'; p.textContent = q.text;
  var meta = document.createElement('div'); meta.className = 'admin-question-meta';
  var time = document.createElement('span'); time.className = 'admin-question-date';
  time.textContent = new Date(q.created_at).toLocaleString();
  var actions = document.createElement('div'); actions.className = 'admin-question-actions';

      if (currentQStatus === 'pending') {
    actions.append(makeAction('Aprobar', 'admin-button-approve', function () { setQuestionStatus(q.id, 'approved'); }, 'check'));
    actions.append(makeAction('Editar', 'admin-button-light', function () { startEditQuestion(q, card); }, 'pencil'));
  } else if (currentQStatus === 'approved') {
    actions.append(makeAction('Revocar', 'admin-button-light', function () { setQuestionStatus(q.id, 'pending'); }, 'undo-2'));
    actions.append(makeAction('Hecha', 'admin-button-approve', function () { setQuestionStatus(q.id, 'done'); }, 'archive'));
  } else if (currentQStatus === 'done') {
    actions.append(makeAction('Restaurar', 'admin-button-light', function () { setQuestionStatus(q.id, 'approved'); }, 'rotate-ccw'));
  } else {
    actions.append(makeAction('Recuperar', 'admin-button-light', function () { setQuestionStatus(q.id, 'pending'); }, 'rotate-ccw'));
  }

  meta.append(time, actions);
  card.append(p, meta);
  questionList.appendChild(card);
}

function startEditQuestion(q, card) {
  card.innerHTML = '';
  var ta = document.createElement('textarea'); ta.className = 'admin-question-edit'; ta.value = q.text; ta.maxLength = 140;
  var row = document.createElement('div'); row.className = 'admin-question-edit-actions';
  row.append(
    makeAction('Guardar', 'admin-button-primary', function () { saveQuestionText(q, ta.value.trim()); }, 'save'),
    makeAction('Cancelar', 'admin-button-ghost', function () { paintQuestions(); }, 'x')
  );
    if (currentQStatus === 'pending') {
    row.append(makeAction('Rechazar', 'admin-button-reject', function () { setQuestionStatus(q.id, 'rejected'); }, 'x'));
  }
  card.append(ta, row);
  ta.focus();
}

async function saveQuestionText(q, text) {
  if (!text) { status(questionStatus, 'El texto no puede quedar vacío.', 'error'); return; }
  if (text.length > 140) { status(questionStatus, 'Máximo 140 caracteres.', 'error'); return; }
  status(questionStatus, 'Guardando…');
  try {
    var r = await client.from('community_questions').update({ text: text }).eq('id', q.id).select('id').single();
    if (r.error) throw r.error;
    showToast('✏️ Pregunta actualizada');
    await loadQuestions();
  } catch (error) {
    status(questionStatus, friendlyError(error), 'error');
  }
}

async function setQuestionStatus(id, next) {
  status(questionStatus, next === 'approved' ? 'Aprobando…' : next === 'rejected' ? 'Rechazando…' : 'Moviendo…');
  try {
    var r = await client.from('community_questions').update({ status: next }).eq('id', id).select('id').single();
    if (r.error) throw r.error;
    showToast(next === 'approved' ? '✅ Aprobada' : next === 'rejected' ? '❌ Rechazada' : next === 'done' ? '📦 Archivada en historial' : '↩︎ Movida a pendientes');
    await loadQuestions();
  } catch (error) {
    status(questionStatus, friendlyError(error), 'error');
  }
}

async function loadQuestions(statusVal) {
  if (statusVal) currentQStatus = statusVal;
  if (!questionList) return;
  status(questionStatus, 'Cargando preguntas…');
  try {
    var r = await client.from('community_questions')
      .select('id,text,created_at')
      .eq('status', currentQStatus)
      .order('created_at', { ascending: true });
    if (r.error) throw r.error;
    questionsCache = r.data || [];
    paintQuestions();
    await loadPendingCount();
    status(questionStatus, '');
  } catch (error) {
    status(questionStatus, friendlyError(error), 'error');
  }
}

/* ---------- EDITOR ---------- */
function localDateTime(value) {
  var date = value ? new Date(value) : new Date();
  if (isNaN(date.getTime())) date = new Date();
  date = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return date.toISOString().slice(0, 16);
}
function splitTags(value) { return value.split(',').map(function (i) { return i.trim(); }).filter(Boolean); }

function fillContent(language, content) {
  content = content || {};
  var t = $('title-' + language); if (t) t.value = content.title || '';
  var e = $('excerpt-' + language); if (e) e.value = content.excerpt || '';
  var h = $('hook-' + language); if (h) h.value = content.hook || '';
  var tg = $('tags-' + language); if (tg) tg.value = Array.isArray(content.tags) ? content.tags.join(', ') : '';
  var b = $('body-' + language); if (b) b.innerHTML = normalizeLabBoxes(content.body || '');
}

  function normalizeLabBoxes(html) {
    var doc = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html');
    var root = doc.body.firstChild;
    if (!root) return html || '';
    root.querySelectorAll('.fact-box, .verdict-box').forEach(function (box) {
      var first = box.querySelector('p');
      if (first && !first.classList.contains('label')) first.classList.add('label');
    });
    return root.innerHTML;
  }

function selectArticle(article) {
  currentArticle = article;
  var delBtn = $('delete-article-btn'); if (delBtn) delBtn.hidden = !article;
  var et = $('editor-title'); if (et) et.textContent = article ? articleTitle(article) : 'Nuevo artículo';
  if (editorEmpty) editorEmpty.hidden = true;
  if (form) form.hidden = false;

  // Crear editor de fuentes si no existe
  ensureSourcesEditor();

  var set = function (id, val) { var el = $(id); if (el) el.value = val; };
  set('article-slug', article ? article.slug : '');
    renderCategoryOptions(article ? article.category : 'historia');
  set('article-status', article ? article.status : 'draft');
  set('article-minutes', article ? article.minutes : 5);
  set('article-published-at', localDateTime(article && article.published_at));
  set('article-filter-tags', article && Array.isArray(article.filter_tags) ? article.filter_tags.join(', ') : '');
  set('article-gradient', article ? article.gradient : 'g-medieval');
  set('article-emoji-start', article ? article.emoji_start : '');
  set('article-emoji-end', article ? article.emoji_end : '');
  set('article-requested-by', article && article.requested_by ? article.requested_by : '');
  set('article-image', article && article.image ? article.image : '');
  set('article-audio', article && article.audio_url_es ? article.audio_url_es : '');
  var audioPlayer = $('article-audio-player');
  if (audioPlayer) { audioPlayer.pause(); audioPlayer.removeAttribute('src'); audioPlayer.hidden = true; }

    // Limpiar editor de fuentes al abrir artículo nuevo o existente
  var sourcesEditor = $('sources-editor');
  if (sourcesEditor && window.QPS_SOURCES) {
    window.QPS_SOURCES.render(sourcesEditor, (article && article.sources) || []);
  }

    fillContent('es', article && article.content_es);
  var bodyEs = $('body-es'); if (bodyEs) bodyEs.setAttribute('spellcheck', 'false');
  var bodyEn = $('body-en'); if (bodyEn) bodyEn.setAttribute('spellcheck', 'false');
  fillContent('en', article && article.content_en);

  // Fuentes de investigación
  ensureSourcesEditor();
  var sourcesEditor = $('sources-editor');
  if (sourcesEditor && window.QPS_SOURCES) {
    window.QPS_SOURCES.render(sourcesEditor, (article && article.sources) || []);
  }

  switchView('editor');
  status(saveStatus, '');
}

function slugify(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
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
    var tag = node.tagName.toLowerCase();
    if (tag === 'b') tag = 'strong';
    var clean = document.createElement(tag);
    if (tag === 'div' || tag === 'span' || tag === 'p') {
      var safe = (node.getAttribute('class') || '').split(/\s+/).filter(function (n) { return classes[n]; });
      if (safe.length) clean.className = safe.join(' ');
    }
    if (node.tagName === 'A') {
      var href = node.getAttribute('href') || '';
      if (/^(https?:|mailto:)/i.test(href)) { clean.setAttribute('href', href); clean.setAttribute('rel', 'noopener noreferrer'); clean.setAttribute('target', '_blank'); }
    }
    clean.appendChild(fragment);
    return clean;
  }
  var output = document.createElement('div');
  Array.prototype.forEach.call(doc.body.childNodes, function (child) { output.appendChild(cleanNode(child)); });
  return output.innerHTML;
}

function contentFrom(language) {
  var g = function (id) { var el = $(id); return el ? el.value : ''; };
  var bodyEl = $('body-' + language);
  return {
    title: g('title-' + language).trim(),
    excerpt: g('excerpt-' + language).trim(),
    hook: g('hook-' + language).trim(),
    tags: splitTags(g('tags-' + language)),
    body: cleanBody(bodyEl || { innerHTML: '' })
  };
}

function updateFromForm() {
  var es = contentFrom('es');
  var en = contentFrom('en');
  var g = function (id) { var el = $(id); return el ? el.value : ''; };
  var date = new Date(g('article-published-at'));
  if (isNaN(date.getTime())) throw new Error('Indica una fecha de publicación válida.');
  var minutes = parseInt(g('article-minutes'), 10);
  if (!minutes || minutes < 1) throw new Error('Los minutos de lectura deben ser al menos 1.');
  
  // Degradados y emojis disponibles
  var gradients = ['g-medieval', 'g-gatos', 'g-luna', 'g-playlist', 'g-egipto', 'g-memes'];
  var emojiPool = ['📱', '🏰', '🌙', '🎵', '🐱', '🚀', '🔥', '🎲', '🧠', '🌊', '🏛️', '🎭'];
  
  var sourcesEditor = $('sources-editor');
  var sources = (sourcesEditor && window.QPS_SOURCES) ? window.QPS_SOURCES.collect(sourcesEditor) : [];

  return {
    slug: g('article-slug').trim(),
    category: readCategory(),
    filter_tags: splitTags(g('article-filter-tags')),
    gradient: g('article-gradient') || gradients[Math.floor(Math.random() * gradients.length)],
    emoji_start: g('article-emoji-start').trim() || emojiPool[Math.floor(Math.random() * emojiPool.length)],
    emoji_end: g('article-emoji-end').trim() || emojiPool[Math.floor(Math.random() * emojiPool.length)],
    minutes: minutes,
    status: g('article-status'),
    published_at: date.toISOString(),
    content_es: es,
    content_en: en,
    requested_by: g('article-requested-by').trim() || null,
    image: g('article-image').trim() || null,
    audio_url_es: g('article-audio').trim() || null,
    sources: sources,
    updated_at: new Date().toISOString()
  };
}

async function saveArticle(event, forceStatus) {
  if (event) event.preventDefault();
  status(saveStatus, 'Guardando…');
  try {
    var row = updateFromForm();
    if (forceStatus) row.status = forceStatus;
    var result = currentArticle
      ? await client.from('articles').update(row).eq('id', currentArticle.id).select().single()
      : await client.from('articles').insert(row).select().single();
    if (result.error) throw result.error;
    currentArticle = result.data;
    showToast(forceStatus === 'published' ? '🚀 Artículo publicado' : '💾 Artículo guardado');
    if (CFG.deploy && CFG.deploy.hook) { fetch(CFG.deploy.hook, { method: 'POST' }).catch(function () {}); }
    await loadArticles();
    selectArticle(currentArticle);
  } catch (error) {
    status(saveStatus, friendlyError(error), 'error');
  }
}

async function deleteCurrentArticle() {
  if (!currentArticle) return;
  if (!window.confirm('¿Eliminar "' + articleTitle(currentArticle) + '"? Esta acción no se puede deshacer.')) return;
  try {
    var r = await client.from('articles').delete().eq('id', currentArticle.id);
    if (r.error) throw r.error;
    allArticles = allArticles.filter(function (a) { return a.id !== currentArticle.id; });
    currentArticle = null;
    showToast('🗑 Artículo eliminado');
    paintList();
    loadDashboard();
    switchView('articles');
  } catch (error) { showToast(friendlyError(error)); }
}

async function signIn(event) {
  event.preventDefault();
  status(loginStatus, 'Verificando acceso…');
  var emailEl = $('login-email'), passwordEl = $('login-password');
  if (!emailEl || !passwordEl) return;
  var result = await client.auth.signInWithPassword({ email: emailEl.value.trim(), password: passwordEl.value });
  if (result.error) { status(loginStatus, friendlyError(result.error), 'error'); return; }
  try {
    await confirmAdmin();
    showWorkspace();
    await loadArticles();
    await loadCategories();
    await loadQuestions();
  } catch (error) {
    showLogin(friendlyError(error), true);
  }
}

async function signOut() {
  if (client) await client.auth.signOut();
  currentArticle = null;
  document.documentElement.setAttribute('data-theme', 'light');
  try { localStorage.setItem('admin_theme', 'light'); } catch (e) {}
  setThemeIcon();
  showLogin('');
}

function showPreview() {
  var es = contentFrom('es');
  if (!es.title) { showToast('Escribe un título para ver la vista previa.'); return; }
  var preview = $('preview-content');
  if (preview) preview.innerHTML =
    '<div class="post-body article-content">' +
      '<h1>' + es.title + '</h1>' +
      '<p style="color:#71717a;margin:16px 0;">' + es.excerpt + '</p>' +
      '<p style="font-weight:600;margin:16px 0;">' + es.hook + '</p>' +
      es.body +
    '</div>';
  var modal = $('preview-modal'); if (modal) modal.hidden = false;
document.body.classList.add('locked');
var cb = $('close-preview-btn'); if (cb) cb.focus();
}

function closePreview() {
  var modal = $('preview-modal'); if (modal) modal.hidden = true;
  document.body.classList.remove('locked');
}

function exportArticles() {
  var blob = new Blob([JSON.stringify(allArticles, null, 2)], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = 'decuriosos-articles-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
  URL.revokeObjectURL(url);
  showToast('📤 Artículos exportados');
}

function importArticles(event) {
  var file = event.target.files[0]; if (!file) return;
  var reader = new FileReader();
  reader.onload = function (e) {
    try {
      var data = JSON.parse(e.target.result);
      if (!Array.isArray(data)) throw new Error('Formato inválido');
      showToast('📥 Archivo leído: ' + data.length + ' artículos (importación pendiente)');
    } catch (error) { showToast('❌ Error al leer el archivo', 4000); }
  };
  reader.readAsText(file);
}

function insertLabBlock(editorId, type) {
  var editor = $(editorId); if (!editor) return;
  editor.focus();
  var es = /-es$/.test(editorId);
  var cls = type === 'fact' ? 'fact-box' : 'verdict-box';
  var label = type === 'fact' ? (es ? 'Dato incómodo' : 'Uncomfortable fact') : (es ? 'Veredicto del laboratorio' : 'Lab verdict');
  var ph = type === 'fact' ? (es ? 'Escribe aquí el dato…' : 'Write the fact here…') : (es ? 'Escribe aquí el veredicto…' : 'Write the verdict here…');
  document.execCommand('insertHTML', false, '<div class="' + cls + '"><p class="label">' + label + '</p><p data-labph>' + ph + '</p></div>');
  var target = editor.querySelector('p[data-labph]');
  if (target) {
    target.removeAttribute('data-labph');
    var range = document.createRange(); range.selectNodeContents(target);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
  }
}

document.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.metaKey) {
    if ((e.key === 'n' || e.key === 'N') && currentView !== 'editor') { e.preventDefault(); selectArticle(null); }
    if ((e.key === 's' || e.key === 'S') && currentArticle && form && !form.hidden) { e.preventDefault(); saveArticle(e, 'draft'); }
    if ((e.key === 'p' || e.key === 'P') && currentArticle && form && !form.hidden) { e.preventDefault(); saveArticle(e, 'published'); }
  }
  if (e.key === 'Escape') { var modal = $('preview-modal'); if (modal && !modal.hidden) closePreview(); }
});

var menuToggle = $('menu-toggle');
var sidebarEl = $('admin-sidebar');
function setMenuIcon(open) {
  if (!menuToggle) return;
  menuToggle.innerHTML = '<i data-lucide="' + (open ? 'x' : 'zap') + '" class="lucide-icon"></i><span>' + (open ? 'Cerrar' : 'Acciones') + '</span>';
  menuToggle.setAttribute('aria-expanded', String(open));
  if (window.lucide) lucide.createIcons();
}
if (menuToggle && sidebarEl) {
  menuToggle.addEventListener('click', function () {
    setMenuIcon(sidebarEl.classList.toggle('is-open'));
  });
}
document.querySelectorAll('.admin-tab').forEach(function (tab) {
  tab.addEventListener('click', function () {
    var v = tab.getAttribute('data-view');
    if (v) switchView(v);
    if (sidebarEl && sidebarEl.classList.contains('is-open')) {
      sidebarEl.classList.remove('is-open');
      setMenuIcon(false);
    }
  });
});

// Navegación del sidebar (escritorio)
document.querySelectorAll('.admin-nav-item').forEach(function (item) {
  item.addEventListener('click', function () {
    var v = item.getAttribute('data-view');
    if (v) switchView(v);
    if (sidebarEl && sidebarEl.classList.contains('is-open')) {
      sidebarEl.classList.remove('is-open');
      setMenuIcon(false);
    }
  });
});

function bindToolbar() {
  document.querySelectorAll('.admin-toolbar').forEach(function (toolbar) {
    toolbar.addEventListener('mousedown', function (event) { event.preventDefault(); });
    toolbar.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-command]'); if (!button) return;
      var editorId = toolbar.getAttribute('data-toolbar');
      var command = button.getAttribute('data-command');
      if (command === 'insertLab') { insertLabBlock(editorId, button.getAttribute('data-type')); return; }
      var editor = $(editorId); if (editor) editor.focus();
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

var loginForm = $('login-form'); if (loginForm) loginForm.addEventListener('submit', signIn);
var logoutBtn = $('logout-button'); if (logoutBtn) logoutBtn.addEventListener('click', signOut);
var reloadQuestionsBtn = $('reload-questions-btn'); if (reloadQuestionsBtn) reloadQuestionsBtn.addEventListener('click', loadQuestions);

// ---- EDITOR: botón principal inteligente + atajos ----
function currentStatusFromForm() {
  var sel = $('article-status');
  return sel && sel.value === 'published' ? 'published' : 'draft';
}
function syncMainButtonLabel() {
  var btn = $('save-article-btn');
  if (!btn) return;
  var isPub = currentStatusFromForm() === 'published';
  btn.innerHTML = '<i data-lucide="' + (isPub ? 'rocket' : 'save') + '" class="lucide-icon"></i><span>' + (isPub ? 'Publicar artículo' : 'Guardar artículo') + '</span>';
  if (window.lucide) lucide.createIcons();
}
if (form) form.addEventListener('submit', function (e) { saveArticle(e, currentStatusFromForm()); });
var newArticleBtn = $('new-article-btn'); if (newArticleBtn) newArticleBtn.addEventListener('click', function () { selectArticle(null); });
var backToListBtn = $('back-to-list-btn'); if (backToListBtn) backToListBtn.addEventListener('click', function () { switchView('articles'); });
var saveDraftBtn = $('save-draft-btn'); if (saveDraftBtn) saveDraftBtn.addEventListener('click', function (e) { saveArticle(e, 'draft'); });
var publishArticleBtn = $('publish-article-btn'); if (publishArticleBtn) publishArticleBtn.addEventListener('click', function (e) { saveArticle(e, 'published'); });
var previewArticleBtn = $('preview-article-btn'); if (previewArticleBtn) previewArticleBtn.addEventListener('click', showPreview);
var deleteArticleBtn = $('delete-article-btn'); if (deleteArticleBtn) deleteArticleBtn.addEventListener('click', deleteCurrentArticle);
var closePreviewBtn = $('close-preview-btn'); if (closePreviewBtn) closePreviewBtn.addEventListener('click', closePreview);
var previewModal = $('preview-modal'); if (previewModal) previewModal.addEventListener('click', function (e) { if (e.target === previewModal) closePreview(); });
var exportArticlesBtn = $('export-articles-btn'); if (exportArticlesBtn) exportArticlesBtn.addEventListener('click', exportArticles);
var importArticlesBtn = $('import-articles-btn'); if (importArticlesBtn) importArticlesBtn.addEventListener('click', function () { var i = $('import-file-input'); if (i) i.click(); });
var importFileInput = $('import-file-input'); if (importFileInput) importFileInput.addEventListener('change', importArticles);
var articleSearch = $('article-search'); if (articleSearch) articleSearch.addEventListener('input', paintList);
var articleFilter = $('article-filter'); if (articleFilter) articleFilter.addEventListener('change', paintList);
var articleCatFilter = $('article-category-filter'); if (articleCatFilter) articleCatFilter.addEventListener('change', paintList);
var audioTestBtn = $('article-audio-test');
if (audioTestBtn) audioTestBtn.addEventListener('click', function () {
  var input = $('article-audio');
  var player = $('article-audio-player');
  var url = input ? input.value.trim() : '';
  if (!url) { showToast('Pega primero la URL pública del MP3.'); return; }
  if (!/^https:\/\//i.test(url)) { showToast('La URL del audio debe empezar con https://'); return; }
  if (player) {
    player.src = url;
    player.hidden = false;
    player.play().catch(function () { showToast('No se pudo reproducir ese audio. Revisa la URL.'); });
  }
});
var statusSel = $('article-status');
if (statusSel) statusSel.addEventListener('change', syncMainButtonLabel);

// ---- PREGUNTAS ----
var qFilter = $('question-status-filter'); if (qFilter) qFilter.addEventListener('change', function () { loadQuestions(this.value); });
var qSearchEl = $('question-search'); if (qSearchEl) qSearchEl.addEventListener('input', function () { qSearch = this.value.toLowerCase(); paintQuestions(); });

// Salto desde tarjetas del dashboard
document.querySelectorAll('[data-jump]').forEach(function (card) {
  card.addEventListener('click', function () {
    var view = card.getAttribute('data-jump');
    if (view === 'articles') {
      var f = $('article-filter'); if (f) f.value = card.getAttribute('data-filter') || 'all';
      switchView('articles');
    } else if (view === 'questions') {
      var newStatus = card.getAttribute('data-status') || 'pending';
      currentQStatus = newStatus;
      var sf = $('question-status-filter'); if (sf) sf.value = newStatus;
      switchView('questions');
    } else if (view === 'datos') {
      var dn = document.querySelector('.admin-nav-item[data-view="datos"]');
      if (dn) dn.click();
    }
  });
});

function ensureSourcesEditor() {
  var form = $('article-form');
  if (!form || $('sources-editor-wrap')) return;
  var wrap = document.createElement('div');
  wrap.className = 'admin-form-field admin-form-field-wide';
  wrap.id = 'sources-editor-wrap';
  wrap.innerHTML = '<label>Fuentes de investigación (título, URL y nota opcional)</label><div id="sources-editor" class="src-editor"></div>';
  form.insertBefore(wrap, form.querySelector('.admin-form-actions'));
}

var themeToggle = $('theme-toggle');
function setThemeIcon() {
  if (!themeToggle) return;
  var dark = document.documentElement.getAttribute('data-theme') === 'dark';
  themeToggle.innerHTML = '<i data-lucide="' + (dark ? 'sun' : 'moon') + '" class="lucide-icon"></i>';
  if (window.lucide) lucide.createIcons();
}
if (themeToggle) {
  themeToggle.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('admin_theme', next);
    setThemeIcon();
  });
}
var savedTheme = localStorage.getItem('admin_theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
setThemeIcon();

// Auto-slug desde título ES (solo en artículos nuevos)
var titleEs = $('title-es');
if (titleEs) {
  titleEs.addEventListener('input', function () {
    var slugEl = $('article-slug');
    if (!currentArticle && slugEl && !slugEl.value) {
      slugEl.value = slugify(this.value);
    }
  });
}

var autoSaveTimer;
if (form) {
  form.addEventListener('input', function () {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(function () {
      if (currentArticle) { try { localStorage.setItem(draftKey + '_' + currentArticle.id, JSON.stringify(updateFromForm())); } catch (e) {} }
    }, 2000);
  });
}

client.auth.getSession().then(async function (result) {
  if (!result.data.session) return;
  try {
    await confirmAdmin();
    showWorkspace();
    await loadArticles();
    await loadCategories();
    await loadQuestions();
  } catch (error) { showLogin(friendlyError(error), true); }
}).catch(function (error) { showLogin(friendlyError(error), true); });

bindToolbar();
if (window.lucide) lucide.createIcons();

window.QPS_ADMIN_API = {
  getSetting: async function (key) {
    var r = await client.from('site_settings').select('value').eq('key', key).maybeSingle();
    return r.data ? r.data.value : null;
  },
  setSetting: async function (key, value) {
    var r = await client.from('site_settings').upsert({ key: key, value: value }, { onConflict: 'key' });
    if (r.error) throw r.error;
  }
};

})();