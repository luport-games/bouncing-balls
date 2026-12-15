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

test('brand is just "Luport" and links to luport.de; language from ?lang=, saved choice or browser', () => {
  assert.match(html, /<a class="brand" id="home" href="https:\/\/luport\.de\/" target="_top"><span class="dot" aria-hidden="true"><\/span> Luport<\/a>/);
  assert.ok(html.includes('lang=(de|en)'));
  assert.ok(html.includes("localStorage.getItem('luport-lang')"));
  assert.match(html, /<html lang="en"/);
  assert.ok(!/luport\.de\/index\.html|postMessage/.test(html));
});

test('framed: own navigation hidden; direct call opens the page in the games.luport.de viewer', () => {
  assert.ok(html.includes("window.self!==window.top"));
  assert.ok(html.includes("className+=' embedded'"));
  assert.ok(html.includes("location.replace(location.origin+'/#bouncing-balls')"));
  assert.match(css, /html\.embedded \.topbar\{display:none\}/);
  assert.ok(html.includes("e.data.type==='luport:lang'"), 'language follows the start page');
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

test('gameplay screenshot is local, cropped (no window title bar), with a bilingual caption', () => {
  assert.match(html, /<img src="media\/screenshot\.webp"[^>]*alt="[^"]{10,}"/);
  const f = new URL('../media/screenshot.webp', import.meta.url);
  assert.ok(existsSync(f));
  assert.ok(readFileSync(f).length <= 150 * 1024);
  assert.ok(html.includes('Screenshot aus dem Spiel') && html.includes('Screenshot from the game'));
});
