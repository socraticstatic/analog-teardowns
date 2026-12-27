// The Spanish pages are written from the English ones by scripts/build-es.mjs.
// These hold the two together: change an English line and this stops until its
// Spanish is in i18n/es.json and `npm run es` has been run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { build } from '../scripts/build-es.mjs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const made = build();
const pages = Object.keys(made.files).filter((f) => f.startsWith('es/') && f.endsWith('.html')).map((f) => f.slice(3));

test('every English line has its Spanish, and no Spanish is left over', () => {
  assert.deepEqual([...made.missing.keys()], []);
  assert.deepEqual(made.unused, []);
  assert.deepEqual(made.wrong, []);
});

test('the Spanish pages on disk are the ones the build writes', () => {
  for (const [f, text] of Object.entries(made.files)) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)) && read(f) === text, `${f} is out of date: npm run es`);
  const onDisk = readdirSync(new URL('../es', import.meta.url), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).length;
  assert.equal(onDisk, Object.keys(made.files).filter((f) => f.startsWith('es/')).length, 'a file under es/ that the build did not write');
});

test('each page and its twin lead to each other', () => {
  assert.ok(pages.length >= 24);
  for (const f of pages) {
    const [en, es] = [read(f), read(`es/${f}`)];
    assert.match(en, /<html lang="en"/, f);
    assert.match(es, /<html lang="es"/, f);
    assert.match(en, /<a class="lang" href="[^"]*es\/[^"]*" lang="es" hreflang="es">Español<\/a>/, f);
    assert.match(es, /<a class="lang" href="[^"]*" lang="en" hreflang="en">English<\/a>/, f);
    const marks = (html) => html.match(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">/g);
    assert.equal(marks(en)?.length, 3, f);
    assert.deepEqual(marks(en), marks(es), f);
  }
});

test('Pen, paper and ink stay in English and Japanese', () => {
  assert.ok(!existsSync(new URL('../es/fountain-pen', import.meta.url)));
});

// ink.js corrects each clock's page as it opens: it swaps sentences by their words and counts the pieces again.
// If a Spanish sentence did not match, the page would quietly keep the old claim.
test('what ink.js corrects on an English page it corrects on the Spanish one', () => {
  const ink = (f) => { const window = {}; runInContext(read(f), createContext({ window, document: { currentScript: { src: '' }, querySelector: () => null, addEventListener() {} }, location: { pathname: '' } })); return window.INK; };
  const [en, es] = [ink('grandfather-clocks/ink.js'), ink('es/grandfather-clocks/ink.js')];
  const page = Object.fromEntries(pages.map((f) => [read(f).match(/INK\.page\("(\w+)"/)?.[1], f]));
  let held = 0;
  for (const [id, clock] of Object.entries(en)) {
    if (!clock.truth || !page[id]) continue;
    const plain = (f) => read(f).replace(/\\x([0-9a-f]{2})|\\u([0-9a-f]{4})/gi, (_, a, b) => String.fromCharCode(parseInt(a ?? b, 16)));
    const [one, two] = [plain(page[id]), plain(`es/${page[id]}`)];
    clock.truth.forEach(([was], i) => { if (one.includes(was)) { assert.ok(two.includes(es[id].truth[i][0]), `${id}: ${es[id].truth[i][0]}`); held++; } });
    if (/note:`[^`]*\d+ pieces/.test(one)) assert.match(two, /note:`[^`]*\d+ piezas/, id);
  }
  assert.ok(held >= 9, `only ${held} corrections found`);
});
