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

