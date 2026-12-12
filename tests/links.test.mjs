// Every page's relative links and assets, read as text. Run: node --test tests/links.test.mjs
// Each href, src and poster in the markup, and each page a clock bundle names, must be a file in the repository.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.name.startsWith('.') || e.name === 'node_modules' ? [] : e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.html') ? [join(d, e.name)] : []);

for (const file of walk(root)) {
  const name = relative(root, file);
  test(`${name}: every relative link and asset resolves`, () => {
    const html = readFileSync(file, 'utf8');
    const refs = new Set();
    for (const m of html.matchAll(/\b(?:href|src|poster)\s*=\s*"([^"]+)"/g)) refs.add(m[1]);
    for (const m of html.matchAll(/\bhref:"([^"]+)"/g)) refs.add(m[1]);
    for (const m of html.matchAll(/\["[^"]*","([a-z-]+\.html)"/g)) refs.add(m[1]);
    const missing = [];
    for (const r of refs) {
      if (/^(https?:|data:|mailto:|#)/.test(r) || r.includes('${')) continue;
      let p = join(dirname(file), r.split(/[?#]/)[0]);
      if (r.endsWith('/') || (existsSync(p) && statSync(p).isDirectory())) p = join(p, 'index.html');
      if (!existsSync(p)) missing.push(r);
    }
    assert.deepEqual(missing, []);
  });
}

test('no link opens a new tab without rel', () => {
  for (const file of walk(root)) {
    const html = readFileSync(file, 'utf8');
    for (const m of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) assert.match(m[0], /rel="[^"]*noopener/, relative(root, file));
  }
});
