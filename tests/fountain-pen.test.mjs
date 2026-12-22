// The fountain pen page, read as text. Run: node --test tests/fountain-pen.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../fountain-pen/index.html', import.meta.url), 'utf8');
const js = readFileSync(new URL('../fountain-pen/pen-teardown.js', import.meta.url), 'utf8');

// the list is the page's no-JavaScript and no-WebGL edition; closed, it was a single line
test('the list of thirteen stands open until the plate can draw', () => {
  assert.match(html, /<details class="pt-list" id="pt-list" open>/);
  const made = js.indexOf('renderer = new THREE.WebGLRenderer');
  const fold = js.indexOf("$('#pt-list').open = false;");
  assert.ok(made > 0 && fold > made, 'folded only after the renderer is made');
});

test('if the module or three.js cannot load, the list shows instead of an empty plate', () => {
  assert.match(html, /<script type="module" src="pen-teardown\.js" onerror="document\.getElementById\('pt-stage'\)\.classList\.add\('pt-nogl'\);document\.getElementById\('pt-list'\)\.open=true"><\/script>/);
});

test('on a touch screen the controls are 44 px to aim at', () => {
  const coarse = html.match(/@media \(pointer: coarse\) \{([\s\S]*?)\n  \}/);
  assert.ok(coarse);
  for (const rule of [/\.pt-step \{ width: 44px; height: 44px; \}/, /\.pt-chip \{ min-height: 44px; \}/, /\.pt-slide input \{ height: 44px; \}/]) assert.match(coarse[1], rule);
  assert.match(html, /@media \(max-width: 760px\) and \(pointer: coarse\) \{\n    \.pt-thumb \{ height: 44px; \}/);
});

test('og:url matches the canonical page', () => {
  const canon = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  assert.match(html, new RegExp(`<meta property="og:url"\\s+content="${canon.replace(/[.]/g, '\\.')}" />`));
});

test('the piston filler\'s model holds every part the page draws from it, each one closed', () => {
  const buf = readFileSync(new URL('../fountain-pen/models/piston-1929.bin', import.meta.url));
  const n = buf.readUInt32LE(0), { scale, parts } = JSON.parse(buf.subarray(4, 4 + n).toString()), at = 4 + n;
  const pen = js.slice(js.indexOf('  piston(b) {'), js.indexOf('  vacumatic(b) {'));
  const drawn = [...pen.matchAll(/b\.solid\('(\w+)'/g)].map((m) => m[1]);
  assert.equal(drawn.length, 10);
  assert.deepEqual(drawn.slice().sort(), Object.keys(parts).sort());
  assert.ok(scale > 0 && buf.length < 250000, 'under 250 KB');
  for (const [id, [, nv, io, ni]] of Object.entries(parts)) {
    // a cut face fills by counting back faces against front faces, which needs every edge shared by two triangles, once each way
    const seen = new Set(), ix = (k) => buf.readUInt16LE(at + io + k * 2);
    for (let t = 0; t < ni; t += 3) for (let k = 0; k < 3; k++) seen.add(ix(t + k) * 65536 + ix(t + (k + 1) % 3));
    assert.equal(seen.size, ni, `${id}: no edge is used twice the same way`);
    for (const e of seen) { const a = Math.floor(e / 65536), b = e % 65536; assert.ok(a < nv && b < nv && seen.has(b * 65536 + a), `${id} is closed`); }
  }
});

test('the cork moves by the difference of the two threads', () => {
  const num = (re) => +js.match(re)[1], src = (f) => readFileSync(new URL(`../fountain-pen/models/piston-1929/${f}.part.txt`, import.meta.url), 'utf8');
  const turns = num(/TURNS = (\d+)/), steep = +src('rod').match(/param lead: length = ([\d.]+)/)[1], shallow = +src('guide').match(/param shallow: length = ([\d.]+)/)[1];
  assert.ok(Math.abs(num(/const T = (\d+)/) - turns * (steep - shallow)) < 1e-9);
  assert.ok(Math.abs(num(/BACK = (\d+)/) - turns * shallow) < 1e-9);
});
