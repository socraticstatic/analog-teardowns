// The two live models (tower and spinner), read as text. Run: node --test tests/live.test.mjs
// Built bundles: these pin the hand changes a rebuild of the kit would have to carry. The short names in a bundle are
// the minifier's and change with any rebuild, so they are matched as any name, never by their letters.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const pages = [['reunion-tower', read('reunion-tower/live.html')], ['spinner', read('spinner/live.html')]];

for (const [name, html] of pages) {
  test(`${name}: a real title and description, not the build's file name`, () => {
    assert.doesNotMatch(html, /<title>[a-z]+-live<\/title>/);
    assert.match(html, /<title>[^<]+, live model · conscious_shell<\/title>/);
    assert.match(html, /<meta name="description" content="[^"]{40,}">/);
    assert.doesNotMatch(html, /document\.title="(Spinner|Reunion Tower)"/);
    assert.match(html, /<link rel="icon" href="data:image\/svg\+xml,/);
  });

  test(`${name}: says why it is blank without WebGL or JavaScript, and offers the film`, () => {
    assert.match(html, /<div id="nogl" role="alert" hidden>.*<a href="\.\/">Watch the film instead<\/a>/);
    assert.match(html, /<noscript><style>#nogl\[hidden\]\{display:flex\}<\/style><\/noscript>/);
    assert.match(html, /getContext\('webgl2'\)\|\|c\.getContext\('webgl'\)/);
    assert.match(html, /addEventListener\('simframe',function\(\)\{b\.hidden=true\}\)/);
    assert.ok(html.indexOf('id="nogl"') < html.indexOf('<script type="module">'));
  });

  test(`${name}: the title in the console leads back to the film and notes`, () => {
    assert.match(html, /<a class="home" href="\.\/" title="Back to the film and notes" style="position:absolute;left:26px;top:44px;/);
    assert.match(html, /\.ui a\.home \{ pointer-events: auto;/);
  });

  test(`${name}: where less motion is asked for, the tour waits to be started and does not come back by itself`, () => {
    assert.match(html, /window\.__rm=matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
    assert.match(html, /\{passive:!1\}\),[\w$]+\(\),window\.__rm\?\.matches&&[\w$]+\(\);/);
    assert.match(html, /&&!window\.__rm\?\.matches&&[\w$]+\(\)/);
    assert.match(html, /@media \(prefers-reduced-motion: reduce\) \{ \.tourchip\.on i \{ animation: none !important; \}/);
  });

  test(`${name}: the console's dim greys are the lifted pair (6.4:1 and 5.2:1, not 3.5:1 and 2.9:1)`, () => {
    assert.match(html, /fgDim:"#959089"/);
    assert.match(html, /ghost:"#898075"/);
    assert.doesNotMatch(html, /fgDim:"#6b6660"|ghost:"#605a52"/);
  });

  test(`${name}: a focused switch shows a ring`, () => {
    assert.match(html, /\.bt:focus-visible \{ outline: 1px solid #00d4ff;/);
  });
}

test('reunion-tower: says it is loading until the first frame', () => {
  const html = pages[0][1];
  assert.match(html, /<div id="boot"[^>]*>LOADING REUNION TOWER<\/div>/);
  assert.match(html, /addEventListener\('simframe',function\(\)\{var x=document\.getElementById\('boot'\)/);
});

test('reunion-tower: the switches are buttons to a keyboard and a screen reader, as on the spinner page', () => {
  const html = pages[0][1];
  assert.match(html, /for\(let\[[\w$]+,([\w$]+)\]of Object\.entries\([\w$]+\.btn\)\)\{\1\.setAttribute\("role","button"\),\1\.setAttribute\("tabindex","0"\)/);
});

test('the Reunion Tower console clips its 1600px stage so a phone page stays screen width', () => {
  const rt = readFileSync(new URL('../reunion-tower/live.html', import.meta.url), 'utf8');
  assert.match(rt, /\nbody \{ position: fixed; inset: 0; contain: paint; \}\n/);
});
