// The Reunion Tower landing, read as text. Run: node --test tests/reunion-tower.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../reunion-tower/index.html', import.meta.url), 'utf8');

test('on a wide screen the lead and notes run the width of the film', () => {
  const wide = html.match(/@media \(min-width: 1000px\) \{([\s\S]*?)\n  \}/);
  assert.ok(wide, 'a wide-screen block');
  assert.match(wide[1], /\.dek \{ max-width: none; \}/);
  assert.match(wide[1], /\.how \{ max-width: none; grid-template-columns: 1fr 1fr;/);
  assert.equal(html.match(/<div class="col">/g)?.length, 2);
});

test('the dim greys are the lifted pair, not the old 3.5:1 ones', () => {
  assert.match(html, /--dim: #959089; --ghost: #898075;/);
  assert.doesNotMatch(html, /#6b6660|#605a52/i);
});
