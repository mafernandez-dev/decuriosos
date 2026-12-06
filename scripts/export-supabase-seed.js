/* Generate an initial SQL import from the current static article files. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'articles.js'), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'i18n.js'), 'utf8'), sandbox);

const articles = sandbox.window.QPS_ARTICLES || [];
const translations = sandbox.window.QPS_I18N?.en?.articles || {};
if (!articles.length) throw new Error('No articles were found in articles.js');

const sqlText = value => "'" + String(value).replace(/'/g, "''") + "'";
const sqlJson = value => sqlText(JSON.stringify(value || {})) + '::jsonb';
const rows = articles.map(article => {
  const date = article.date + 'T12:00:00Z';
  const values = [
    sqlText(article.slug),
    sqlText(article.cat),
    'array[' + (article.filterTags || []).map(sqlText).join(', ') + ']::text[]',
    sqlText(article.grad || 'g-medieval'),
    sqlText(article.e1 || ''),
    sqlText(article.e2 || ''),
    String(article.minutes || 5),
    "'published'",
    sqlText(date) + '::timestamptz',
    sqlJson(article.es),
    sqlJson(translations[article.slug])
  ];
  return '  (' + values.join(', ') + ')';
});

const output = `-- Initial import. Existing rows are left untouched if this is run again.\n` +
  `insert into public.articles\n` +
  `  (slug, category, filter_tags, gradient, emoji_start, emoji_end, minutes, status, published_at, content_es, content_en)\n` +
  `values\n${rows.join(',\n')}\n` +
  `on conflict (slug) do nothing;\n`;

const outputPath = path.join(root, 'supabase', 'seed_initial_articles.sql');
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, output, 'utf8');
process.stdout.write(`Generated ${articles.length} article rows in ${path.relative(root, outputPath)}\n`);

