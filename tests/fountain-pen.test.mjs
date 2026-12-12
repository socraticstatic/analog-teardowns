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
