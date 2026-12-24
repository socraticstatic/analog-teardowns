// Every page names a share image that is in the repository, at the size it says. Run: node --test tests/share-image.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const site = 'https://socraticstatic.github.io/analog-teardowns/';
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.name.startsWith('.') || e.name === 'node_modules' ? [] : e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.html') ? [join(d, e.name)] : []);
const meta = (html, key) => html.match(new RegExp(`<meta (?:property|name)="${key}"\\s+content="([^"]*)"`))?.[1];

function size(buf) {
  if (buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  if (buf.readUInt16BE(0) !== 0xffd8) return null;
  for (let i = 2; i < buf.length;) {
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

for (const file of walk(root)) {
  const name = relative(root, file);
  test(`${name}: has a share image`, () => {
    const html = readFileSync(file, 'utf8');
    const image = meta(html, 'og:image');
    assert.ok(image, 'no og:image');
    assert.match(image, /^https:\/\//);
    assert.equal(meta(html, 'twitter:card'), 'summary_large_image');
    if (!image.startsWith(site)) return;
    assert.ok(meta(html, 'og:image:alt'), 'no og:image:alt');
    const path = join(root, image.slice(site.length));
    assert.ok(existsSync(path), `${image} is not in the repository`);
    const real = size(readFileSync(path));
    if (real && meta(html, 'og:image:width')) assert.deepEqual([Number(meta(html, 'og:image:width')), Number(meta(html, 'og:image:height'))], real);
  });
}
