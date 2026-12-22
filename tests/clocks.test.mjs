// The grandfather clock pages, read as text. Run: node --test tests/clocks.test.mjs
// They are built pages: the kit that builds them is not in this repository, so these tests pin
// the hand changes a rebuild would have to carry. The short names in a bundle are the minifier's and change with any
// rebuild, so they are matched as any name, never by their letters.
// live.html and nine.html are written by hand, not built: clocks-live.test.mjs covers them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../grandfather-clocks/', import.meta.url);
const pages = readdirSync(dir).filter((f) => f.endsWith('.html') && !/^(live|nine)\.html$/.test(f)).map((f) => [f, readFileSync(new URL(f, dir), 'utf8')]);
const front = readFileSync(new URL('index.html', dir), 'utf8');

test('fifteen built pages', () => assert.equal(pages.length, 15));

test('every page the front page lists has its picture: without one the page stops before it draws the clocks', () => {
  const list = front.match(/links\?\?(\{label:"More plates",to:\[.*?\]\]\})/)[1], pages = [...list.matchAll(/"([a-z-]+)\.html"/g)].map((m) => m[1].replace('-teardown', ''));
  const sizes = Object.fromEntries([...front.match(/\{engine:\[[^}]*\}/)[0].matchAll(/([a-z]+):\[(\d+),(\d+)\]/g)].map((m) => [m[1], [+m[2], +m[3]]]));
  assert.ok(pages.length >= 6); for (const p of pages) { assert.ok(sizes[p]?.every((n) => n > 0), p); assert.ok(existsSync(new URL(`assets/plate-${p}.webp`, dir)), p); }
});

test('the front page has a way up to all teardowns, last in its foot', () => {
  assert.match(front, /([\w$]+)\.up&&\([\w$]+\("a","ga-up",\1\.up\[0\],[\w$]+\)\.href=\1\.up\[1\]\)/);
  assert.match(front, /up:\["All teardowns","\.\.\/"\]\}\);/);
  assert.match(front, /\.ga-foot a\.ga-up \{ order: 3; pointer-events: auto;/);
  assert.match(front, /\.ga-foot a\.ga-up:focus-visible \{ outline:/);
});

for (const [f, html] of pages) {
  test(`${f}: says why it is blank when WebGL or JavaScript is missing, and where to go`, () => {
    assert.match(html, /<main id="app"><\/main>\n<div id="nogl" role="alert" hidden>/);
    assert.match(html, /<noscript><style>#nogl\[hidden\]\{display:flex\}<\/style><\/noscript>/);
    assert.match(html, /getContext\('webgl2'\)\|\|c\.getContext\('webgl'\)/);
    assert.match(html, /#nogl\[hidden\] \{ display: none; \}/);
    assert.match(html, /<a href="\.\.\/">All teardowns<\/a><\/p><\/div>/);
    if (f !== 'index.html') assert.match(html, /<a href="index\.html">All the clocks<\/a>/);
    // the probe runs before three.js and the page's module
    assert.ok(html.indexOf("getContext('webgl2')") < html.indexOf('<script src="assets/three.js">'));
  });

  if (f.endsWith('-teardown.html')) {
    test(`${f}: the clock's name is an h1, set as the span was`, () => {
      assert.match(html, /[\w$]+\("h1","nm",[\w$]+\.title,/);
      assert.doesNotMatch(html, /\("span","nm",[\w$]+\.title,/);
      assert.match(html, /\.td-rail h1\.nm \{ margin-bottom: 0; \}/);
    });
  }
}
