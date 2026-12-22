// The nine clocks, running: the page, its data and its models, read as files. Run: node --test tests/clocks-live.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const at = (p) => new URL(`../grandfather-clocks/${p}`, import.meta.url), read = (p) => readFileSync(at(p), 'utf8');
const html = read('live.html'), page = read('live.js') + read('room.js'), clock = read('clock.js');
const IDS = { amsterdam: 'dutch', london: 'clock', harborough: 'thirty', bornholm: 'bornholm', comtoise: 'comtoise', bergisch: 'german', roxbury: 'willard', connecticut: 'wooden', mora: 'mora' };
const glb = (id) => { const b = readFileSync(at(`live/${id}.glb`)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };

for (const [id, drawn] of Object.entries(IDS)) {
  const d = JSON.parse(read(`live/${id}.json`)), g = glb(id), names = new Set(g.nodes.map((n) => n.name));
  test(`${id}: every piece and every motion names a node in the model, and it is light enough for a phone`, () => {
    for (const [i] of d.bodies) assert.ok(names.has(`n${i}`), `n${i}`);
    for (const i of [...Object.keys(d.go), ...Object.keys(d.strike.tracks)]) assert.ok(names.has(`n${i}`), `n${i}`);
    assert.ok(statSync(at(`live/${id}.glb`)).size < 1.05e6);
  });
  test(`${id}: every material in the model has a real one on the page`, () => {
    for (const m of g.materials) if (m.name !== 'blur') assert.match(clock, new RegExp(`\\b${m.name}: `), m.name);
  });
  test(`${id}: the train keeps true time`, () => {
    const turns = Object.values(d.go).map((m) => Math.abs(m.h ?? 0) * 3600 / d.period / (2 * Math.PI)), has = (n) => turns.some((t) => Math.abs(t - n) < n * 0.002);
    assert.ok(has(1 / 12), 'an hour hand'); if (!['harborough', 'bornholm'].includes(id)) assert.ok(has(1), 'a minute hand');   // those two tell the time with one hand
  });
  test(`${id}: strikes three, and the pieces come away in the drawn page's steps`, () => {
    assert.equal(d.strike.blows.filter(([, which]) => which === 0).length, 3);
    const steps = new Set(d.bodies.map(([, p]) => d.parts[p]?.[1]).filter((n) => n != null)); for (const n of steps) assert.ok(d.steps[n], `step ${n}`);
  });
  test(`${id}: the drawn page leads here from a phone, and this page leads back`, () => {
    const ink = read(`${drawn}-teardown.html`);
    assert.ok(ink.includes(`location.href="live.html#${id}/apart"`)); assert.match(ink, /send:"Take it apart"/); assert.doesNotMatch(ink, /It comes apart on a larger screen/);
    assert.match(page, new RegExp(`${id}: \\['[^']+', '${drawn}'`));
  });
}
test('Mora has two hammers on two bells', () => assert.deepEqual([...new Set(JSON.parse(read('live/mora.json')).strike.blows.map((b) => b[1]))], [0, 1]));
test('the front page and the three comparisons list it', () => { for (const f of ['index', 'going', 'escapements', 'striking']) assert.match(read(`${f}.html`), /\["All nine, running","live\.html"/); });
test('a real title, words for when it cannot run, real controls and a visible focus ring', () => {
  assert.match(html, /<title>[^<]{10,}<\/title>/); assert.match(html, /<meta name="description" content="[^"]{40,}">/); assert.match(html, /<div id="nogl" role="alert" hidden>/); assert.match(html, /<noscript>/);
  assert.match(html, /<label for="slide">/); assert.match(html, /<select id="which" aria-label=/); assert.match(html, /:focus-visible \{ outline: 2px solid/);
});
test('motion waits where less is asked for, and sound waits for a press', () => {
  assert.match(page, /still: calm\.matches/); assert.match(page, /if \(!sound\) return/); assert.equal((page.match(/new AudioContext/g) ?? []).length, 1);
  assert.match(page, /\$\('go'\)\.onclick = \(\) => \{[^\n]*new AudioContext/);
});
test('the date ring brings each day to its window, one tooth of 31 a day', async () => {
  const { dateTurn } = await import('../grandfather-clocks/dates.js'), step = Math.PI * 2 / 31;
  for (const [id, drawn] of [['london', 23], ['roxbury', 21]]) { assert.equal(dateTurn(id, drawn), 0); assert.ok(Math.abs(dateTurn(id, drawn + 1) - step) < 1e-9); assert.ok(Math.abs(dateTurn(id, 1) + (drawn - 1) * step) < 1e-9); }
  assert.equal(dateTurn('amsterdam', 5), 0);
  assert.match(read('live.js'), /dated\(c, new Date\(/);
});
test('nine in a row: the page lists all nine, says what is made here, and can be reached', () => {
  const row = read('nine.html'), js = read('nine.js'), room = read('room.js');
  assert.match(js, /from '\.\/room\.js'/); for (const [id, drawn] of Object.entries(IDS)) assert.match(room, new RegExp(`${id}: \\['[^']+, [^']+', '${drawn}'`));
  assert.match(row, /made here, not recorded/); assert.match(row, /<label for="slide">/); assert.match(row, /<div id="nogl" role="alert" hidden>/); assert.match(js, /matches \? 1 : 0/);
  for (const f of ['index', 'going', 'escapements', 'striking']) assert.match(read(`${f}.html`), /\["Nine in a row","nine\.html"/);
});
test('the French pendulum comes back into step every ten seconds', () => {
  const period = (id) => JSON.parse(read(`live/${id}.json`)).period, odd = Object.keys(IDS).filter((id) => period(id) !== 2); assert.deepEqual(odd, ['comtoise']);
  assert.ok(Math.abs(1 / (1 / 2 - 1 / period('comtoise')) - 10) < 0.1);
});
