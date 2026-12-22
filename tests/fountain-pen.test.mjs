// The fountain pen page, read as text. Run: node --test tests/fountain-pen.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../fountain-pen/index.html', import.meta.url), 'utf8');
// the pens, and the plate that turns them
const js = ['pens', 'pen-teardown'].map((f) => readFileSync(new URL(`../fountain-pen/${f}.js`, import.meta.url), 'utf8')).join('\n');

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

const PENS = { reed: 'reed', quill: 'quill', dip: 'dip', eyedropper: 'eyedropper', crescent: 'crescent', lever: 'lever', button: 'button', piston: 'piston-1929', vacumatic: 'vacumatic', hooded: 'hooded', snorkel: 'snorkel', cartridge: 'cartridge', capless: 'capless' };
const entry = (pen) => { const a = js.indexOf(`  ${pen}(b) {`); assert.ok(a > 0, pen); return js.slice(a, js.indexOf('\n  },', a)); };
const solids = (text) => [...text.matchAll(/b\.solid\('(\w+)'/g)].map((m) => m[1]);
const source = (pen, file) => readFileSync(new URL(`../fountain-pen/models/${pen}/${file}.txt`, import.meta.url), 'utf8');

for (const [pen, file] of Object.entries(PENS)) test(`the ${pen} model holds every part the page draws from it, each one closed`, () => {
  const buf = readFileSync(new URL(`../fountain-pen/models/${file}.bin`, import.meta.url));
  const n = buf.readUInt32LE(0), { scale, parts } = JSON.parse(buf.subarray(4, 4 + n).toString()), at = 4 + n, pump = js.indexOf('function pump(b');
  const drawn = solids(entry(pen));
  if (/\bb\.gold\(/.test(entry(pen))) drawn.push('nib');
  if (/\bpump\(b,/.test(entry(pen))) drawn.push(...solids(js.slice(pump, js.indexOf('\n}\n', pump))));
  assert.deepEqual([...new Set(drawn)].sort(), Object.keys(parts).sort());
  assert.ok(scale > 0 && buf.length < 250000, 'under 250 KB');
  for (const [id, [, nv, io, ni]] of Object.entries(parts)) {
    // a cut face fills by counting back faces against front faces, which needs every edge shared by two triangles, once each way
    const seen = new Set(), ix = (k) => buf.readUInt16LE(at + io + k * 2);
    for (let t = 0; t < ni; t += 3) for (let k = 0; k < 3; k++) seen.add(ix(t + k) * 65536 + ix(t + (k + 1) % 3));
    assert.equal(seen.size, ni, `${id}: no edge is used twice the same way`);
    for (const e of seen) { const a = Math.floor(e / 65536), b = e % 65536; assert.ok(a < nv && b < nv && seen.has(b * 65536 + a), `${id} is closed`); }
  }
});

test('the page moves the Capless and the pumps as far as their models allow', () => {
  const cap = entry('capless'), asm = source('capless', 'main.asm'), limit = (text, joint) => text.match(new RegExp(`joint ${joint} = .*?limit: (-?[\\d.]+)\\.\\.(-?[\\d.]+)`)).slice(1).map(Number);
  assert.equal(+cap.match(/d = (\d+) \* between\(f, NIB\)/)[1], limit(asm, 'sleeve_slide')[1]);
  assert.equal(-cap.match(/u = (\d+) \* between\(f, DOOR\)/)[1], limit(asm, 'shutter_slide')[0]);
  assert.equal(+cap.match(/a = f \* (\d+) \* PI/)[1], limit(asm, 'twist')[1]);
  const stroke = +js.match(/P = b\.by\.plunger, D = (\d+)/)[1], turn = +js.match(/spin\(P, -turn \* ([\d.]+)/)[1];
  for (const pen of ['vacumatic', 'hooded']) {
    const pump = source(pen, 'main.asm').match(/joint pump = .*?limit: (-[\d.]+)\.\.0 deg.*?limit_z: 0\.\.([\d.]+)/);
    assert.deepEqual([+pump[1], +pump[2]], [-turn, stroke], pen);
  }
});

test('the cork moves by the difference of the two threads', () => {
  const num = (re) => +js.match(re)[1], src = (f) => readFileSync(new URL(`../fountain-pen/models/piston-1929/${f}.part.txt`, import.meta.url), 'utf8');
  const turns = num(/TURNS = (\d+)/), steep = +src('rod').match(/param lead: length = ([\d.]+)/)[1], shallow = +src('guide').match(/param shallow: length = ([\d.]+)/)[1];
  assert.ok(Math.abs(num(/const T = (\d+)/) - turns * (steep - shallow)) < 1e-9);
  assert.ok(Math.abs(num(/BACK = (\d+)/) - turns * shallow) < 1e-9);
});

test('the three dip pens come apart into their making, and those pieces stay out of sight until then', () => {
  assert.match(js, /const MADE = \{[^}]*made: true/);
  assert.match(js, /\(!p\.made \|\| S\.ex > 0\.02\)/);
  for (const [pen, ids] of Object.entries({ reed: ['scoop', 'cheeks'], quill: ['scoop', 'cheeks', 'membrane'], dip: ['strip', 'blank', 'pierced'] })) {
    for (const id of ids) assert.match(entry(pen), new RegExp(`b\\.solid\\('${id}'[^;]*\\.\\.\\.MADE`), `${pen} ${id}`);
  }
});

test('the feather follows the shaft it grows from', () => {
  const shaft = source('quill', 'shaft.part'), last = shaft.match(/sketch s8 on yz\(200\.0\) .*?center: \[([\d.-]+), ([\d.-]+)\]/);
  const [, y, z] = js.match(/return \[(\d+) \* u \* u \+ side.*?, -(\d+) \* u \* u/);
  assert.deepEqual([+last[1], +last[2]], [+y, -z]);
});

test('the sheet that fills eight pens at once', () => {
  const page = readFileSync(new URL('../fountain-pen/fill.html', import.meta.url), 'utf8');
  const pens = [...page.matchAll(/<li data-pen="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(pens, [...html.matchAll(/data-pen="(\w+)" data-year="\d+" data-act="fill"/g)].map((m) => m[1]), 'every pen the plate can fill, in the same order');
  for (const p of pens) assert.ok(page.includes(`href="./#${p}"`), `${p} links to its own plate`);
  assert.match(html, /href="fill\.html"/);
  assert.match(page, /<h1>/); assert.match(page, /aria-label="The filling/); assert.match(page, /onerror="document\.documentElement\.classList\.add\('plain'\)"/);
});
