// The spinner landing, read as text. Run: node --test tests/spinner.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../spinner/index.html', import.meta.url), 'utf8');

// the same lift as the tower page: #6b6660 was 3.5:1 on the page's black and #605a52 2.9:1,
// both under the 4.5:1 that small text needs. The lifted pair is 6.4:1 and 5.2:1.
test('the dim greys are the lifted pair, as on the tower page', () => {
  assert.match(html, /--dim: #959089; --ghost: #898075;/);
  assert.doesNotMatch(html, /#6b6660|#605a52/i);
});
