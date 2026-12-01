const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('offline shell uses only local classic resources', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  const source = `${html}\n${css}`;

  assert.doesNotMatch(source, /https?:/i);
  assert.doesNotMatch(source, /(?:src|href)=["']\/\//i);
  assert.doesNotMatch(css, /@import/i);
  assert.doesNotMatch(html, /<script[^>]+type=["']module["']/i);
  assert.match(html, /<noscript>/i);
  assert.match(html, /<script src=["']js\/teams\.js["']><\/script>/i);
});

test('configuration shell exposes labelled controls and only existing local scripts', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

  for (const id of [
    'jogadores-titulo',
    'filtros-titulo',
    'times-titulo',
    'resumo-sorteio',
    'mensagem-validacao',
    'iniciar-sorteio',
    'roleta-dialogo',
    'pular-roleta',
    'resultados-sorteio',
    'historico-sorteios',
  ]) {
    assert.match(html, new RegExp(`(?:id|aria-labelledby)=["']${id}["']`, 'i'));
  }

  const scripts = [...html.matchAll(/<script\s+src=["']([^"']+)["']/gi)].map((match) => match[1]);
  assert.ok(scripts.includes('js/app.js'));
  for (const script of scripts) {
    assert.ok(fs.existsSync(path.join(root, script)), `script local ausente: ${script}`);
  }
});

test('home portal is the only initial page and every navigation target resolves', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const targets = [...html.matchAll(/data-page-target=["']([^"']+)["']/gi)].map((match) => match[1]);
  const pages = [...html.matchAll(/<section[^>]*data-app-page=["']([^"']+)["'][^>]*>/gi)].map((match) => ({
    id: match[1],
    tag: match[0],
  }));

  assert.deepEqual(targets.slice(0, 5), ['inicio', 'kickoff', 'sorteio', 'campeonatos', 'historico']);
  assert.equal(new Set(targets.slice(0, 5)).size, 5);
  assert.deepEqual(pages.map(({ id }) => id), ['inicio', 'kickoff', 'sorteio', 'campeonatos', 'historico']);
  assert.equal(pages.filter(({ tag }) => !/\shidden(?:\s|>)/i.test(tag)).length, 1);
  assert.equal(pages.find(({ tag }) => !/\shidden(?:\s|>)/i.test(tag)).id, 'inicio');
  assert.match(html, /id=["']inicio-shell["']/i);
  const home = html.match(/<section id=["']inicio-shell["'][\s\S]*?<\/section>/i)?.[0] || '';
  const modeIds = [...home.matchAll(/data-mode-id=["']([^"']+)["']/gi)].map((match) => match[1]);
  assert.deepEqual(modeIds, [
    'kickoff',
    'quick-draw',
    'round-robin',
    'knockout',
    'group-knockout',
    'best-of-three',
    'king-of-hill',
  ]);
  assert.match(home, /id=["']home-mode-preview["']/i);
  assert.match(home, /id=["']home-mode-title["']/i);
  assert.match(home, /id=["']home-mode-play["']/i);
  assert.equal((home.match(/id=["']home-mode-play["']/gi) || []).length, 1);
  assert.doesNotMatch(home, /[🏆↻◷🎮⚽👑]/u);
  assert.doesNotMatch(html, /class=["'][^"']*offline-badge/i);
});

test('page navigation does not rebuild an in-progress tournament substage', () => {
  const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
  const renderPage = app.match(/function renderPage\(pageId\) \{([\s\S]*?)\n  \}\n\n  navigation\.subscribe/);

  assert.ok(renderPage, 'renderPage deve existir e assinar o controlador de navegação');
  assert.doesNotMatch(renderPage[1], /renderTournament\(\)/);
  assert.match(app, /renderTeams\(\);\s+renderTournament\(\);/);
});

test('mobile header wraps instead of creating a second horizontal scroller', () => {
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  const mobile = css.match(/@media \(max-width: 40rem\) \{([\s\S]*?)\n\}/)?.[1] || '';

  assert.match(mobile, /\.mode-switcher\s*\{[^}]*flex-wrap:\s*wrap/i);
  assert.match(mobile, /\.mode-switcher\s*\{[^}]*overflow-x:\s*visible/i);
});

test('tournament setup and presentation expose every new mode region', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
  for (const format of ['group-knockout', 'best-of-three', 'king-of-hill']) {
    assert.match(html, new RegExp(`<option value=["']${format}["']`, 'i'));
    assert.match(app, new RegExp(`create${format === 'group-knockout' ? 'GroupKnockout' : format === 'best-of-three' ? 'BestOfThree' : 'KingOfHill'}\\(`));
  }
  for (const id of ['torneio-pontos-wrap', 'torneio-meta-wrap', 'torneio-meta-vitorias', 'torneio-grupos', 'torneio-serie', 'torneio-rei']) {
    assert.match(html, new RegExp(`id=["']${id}["']`, 'i'));
  }
  assert.match(app, /canEditMatch\(/);
  assert.match(app, /function renderTournamentSetup\(format\)/);
  assert.match(app, /function renderGroupKnockout\(tournament\)/);
  assert.match(app, /function renderBestOfThree\(tournament\)/);
  assert.match(app, /function renderKingOfHill\(tournament\)/);
  assert.match(app, /tournament\.format === 'best-of-three'[\s\S]*status !== 'cancelled'/);
});
