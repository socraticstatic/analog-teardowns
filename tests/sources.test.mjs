// The sources page: every claim links to what it rests on, and every teardown leads to it. Run: node --test tests/sources.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SOURCES } from '../grandfather-clocks/sources.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const page = read('sources.html');

test('every claim has at least one https source', () => {
  const rows = [...page.matchAll(/<ul class="rows">([\s\S]*?)<\/ul>/g)].flatMap((m) => m[1].match(/<li>[\s\S]*?<\/li>/g) ?? []);
  assert.ok(rows.length > 30);
  for (const row of rows) assert.match(row, /<a href="https:\/\//, row);
});

test('every clock has a name on the page', () => {
  for (const id of Object.keys(SOURCES)) assert.match(page, new RegExp(`\\b${id}: '`));
});

test('each teardown says what was corrected and what is not verified, and links here', () => {
  for (const [id, file] of [['pens', 'fountain-pen/index.html'], ['tower', 'reunion-tower/index.html'], ['spinner', 'spinner/index.html']]) {
    const part = page.split(`<section id="${id}">`)[1].split('</section>')[0];
    assert.match(part, /<h3>Corrected<\/h3>/); assert.match(part, /<h3>Not verified<\/h3>/);
    assert.ok(read(file).includes(`../sources.html#${id}`), file);
  }
  assert.ok(read('index.html').includes('href="sources.html"'));
});
