import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const css = readFileSync(join(root, 'detail-base.css'), 'utf8');

test('static project: index.html, detail-base.css, README, no CNAME, no build chain', () => {
  for (const f of ['index.html', 'detail-base.css', 'README.md']) assert.ok(existsSync(join(root, f)), f);
  assert.ok(!existsSync(join(root, 'CNAME')));
  assert.ok(!existsSync(join(root, 'package.json')));
});

test('relative stylesheet path (works as project page under /bouncing-balls/)', () => {
  assert.match(html, /<link rel="stylesheet" href="detail-base\.css">/);
  assert.ok(!/(src|href)="\/(?!\/)/.test(html), 'no root-absolute paths');
});

test('no external requests: src=, <link href>, CSS url(), @import', () => {
  const ext = /^(https?:)?\/\//i;
  for (const m of html.matchAll(/\bsrc="([^"]*)"/g)) assert.ok(!ext.test(m[1]), 'src ' + m[1]);
  for (const m of html.matchAll(/<link\b[^>]*\bhref="([^"]*)"/g)) assert.ok(!ext.test(m[1]), 'link ' + m[1]);
  for (const src of [html, css]) {
    for (const m of src.matchAll(/url\(\s*['"]?([^'")]*)/g)) assert.ok(!ext.test(m[1]), 'url() ' + m[1]);
    assert.ok(!/@import/.test(src));
  }
  assert.ok(!/<script\b[^>]*\bsrc=/i.test(html));
  assert.ok(!/<img\b/i.test(html) || !/lexaloffle\.com\/media/.test(html));
});

test('back link goes to the overview, EN and DE; language from ?lang= or browser', () => {
  assert.match(html, /<a class="brand" id="home" href="https:\/\/games\.luport\.de\/"/);
  assert.ok(html.includes("'https://games.luport.de/'+(de?'de/':'')"));
  assert.ok(html.includes('lang=(de|en)'));
  assert.match(html, /<html lang="en"/);
  assert.ok(!/luport\.de\/index\.html|target="_top"|postMessage/.test(html));
});

test('both languages present, language toggle works without parent frame', () => {
  assert.ok(html.includes('data-lang="de"') && html.includes('data-lang="en"'));
  assert.ok(html.includes('id="btn-de"') && html.includes('id="btn-en"'));
});

test('footer links to the central legal pages on games.luport.de (EN and DE)', () => {
  for (const u of ['https://games.luport.de/impressum/', 'https://games.luport.de/privacy/', 'https://games.luport.de/de/impressum/', 'https://games.luport.de/de/datenschutz/']) {
    assert.ok(html.includes('href="' + u + '"'), u);
  }
  assert.ok(!existsSync(join(root, 'LICENSE')));
});
