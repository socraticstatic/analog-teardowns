// What the two film pages (tower and spinner) share, read as text. Run: node --test tests/landings.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pages = ['reunion-tower', 'spinner'].map((d) => [d, readFileSync(new URL(`../${d}/index.html`, import.meta.url), 'utf8')]);

for (const [name, html] of pages) {
  test(`${name}: a keyboard can see where it is`, () => {
    assert.match(html, /a:focus-visible, \.btn:focus-visible \{ outline: 1px solid var\(--cyan\)/);
  });

  test(`${name}: on a touch screen the buttons are 44 px tall`, () => {
    const coarse = html.match(/@media \(pointer: coarse\) \{([\s\S]*?)\n  \}/);
    assert.ok(coarse, 'a block for touch screens');
    assert.match(coarse[1], /\.btn \{ height: 44px; \}/);
  });

  test(`${name}: a link in the sources is underlined, not told apart by colour alone`, () => {
    assert.match(html, /\.src a \{ text-decoration: underline;/);
  });

  test(`${name}: the header leads back to all teardowns`, () => {
    assert.match(html, /<div class="tag"><a href="\.\.\/"[^>]*aria-label="All teardowns">teardown<\/a>/);
  });

  test(`${name}: a favicon and a theme colour, so the browser does not ask for /favicon.ico`, () => {
    assert.match(html, /<link rel="icon" href="data:image\/svg\+xml,/);
    assert.match(html, /<meta name="theme-color" content="#07070a">/);
  });

  test(`${name}: the film has a name for a screen reader`, () => {
    assert.match(html, /<video aria-label="[^"]+" controls/);
  });

  test(`${name}: the fact figures shrink on a narrow phone instead of breaking`, () => {
    assert.match(html, /\.facts b \{ font-size: clamp\(18px, 5\.4vw, 22px\); \}/);
  });
}
