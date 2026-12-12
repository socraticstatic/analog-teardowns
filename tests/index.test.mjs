// The index page, read as text. Run: node --test tests/index.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];

// pretty, not balance: balance split each two-line description into two
// half-width lines, so the text stopped halfway across the rule under it.
// pretty still keeps a last word from sitting alone.
test('no title, intro or description leaves one word alone on its last line', () => {
  assert.match(css, /main>p,li\{[^}]*text-wrap:pretty/);
});

test('each row link is tall enough for a thumb', () => {
  const a = css.match(/li a\{([^}]*)\}/);
  assert.ok(a, 'a rule for the row links');
  assert.match(a[1], /display:block/);
  assert.match(a[1], /padding:1rem 0 0/);
  assert.match(css, /\nli\{[^}]*padding:0[;}]/);
  assert.match(css, /li span\{[^}]*padding-bottom:1rem/);
});

test('every teardown folder on the page exists', async () => {
  const { existsSync } = await import('node:fs');
  const hrefs = [...html.matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]);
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
