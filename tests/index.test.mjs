// The index page, read as text. Run: node --test tests/index.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];

// pretty, not balance: balance split each two-line description into two
// half-width lines, so the text stopped halfway across the rule under it.
// pretty still keeps a last word from sitting alone.
test('no title, intro or description leaves one word alone on its last line', () => {
  assert.match(css, /main>p,li\{[^}]*text-wrap:pretty/);
});

test('each teardown is one large picture to press, described, with room held for it while it loads', () => {
  assert.match(css.match(/li a\{([^}]*)\}/)?.[1] ?? '', /display:block/);
  const pictures = [...html.matchAll(/<li[^>]*><a href="[^"]+"><img src="([^"]+)" width="(\d+)" height="(\d+)" alt="([^"]*)"/g)];
  assert.equal(pictures.length, 4);
  for (const [, src, w, h, alt] of pictures) {
    assert.ok(existsSync(new URL('../' + src, import.meta.url)), src);
    assert.ok(alt.length > 40, `${src}: ${alt}`);
    assert.ok(h / w * 340 > 44, `${src} is a thin strip on a phone`);
  }
});

test('every teardown folder on the page exists', () => {
  const hrefs = [...html.matchAll(/<li[^>]*><a href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(hrefs.length, 4);
  for (const h of hrefs) assert.ok(existsSync(new URL('../' + h + 'index.html', import.meta.url)), h);
});

test('the share card is served from this site, not another domain', () => {
  assert.match(html, /<meta property="og:image" content="https:\/\/socraticstatic\.github\.io\/analog-teardowns\/spinner\/poster-r23\.jpg">/);
  assert.match(html, /<meta property="og:image:alt" content="[^"]{20,}">/);
});

test('a favicon and a theme colour, as the clock pages have', () => {
  assert.match(html, /<link rel="icon" href="data:image\/svg\+xml,/);
  assert.match(html, /<meta name="theme-color" content="#f4efe4">/);
});

test('a keyboard sees which row it is on', () => {
  assert.match(css, /a:focus-visible\{outline:1\.5px solid #7a1f22;outline-offset:4px\}/);
});
