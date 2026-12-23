// The nine clocks, running: the page, its data and its models, read as files. Run: node --test tests/clocks-live.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const at = (p) => new URL(`../grandfather-clocks/${p}`, import.meta.url), read = (p) => readFileSync(at(p), 'utf8');
const html = read('live.html'), page = read('live.js') + read('room.js'), clock = read('clock.js');
const IDS = { amsterdam: 'dutch', london: 'clock', harborough: 'thirty', bornholm: 'bornholm', comtoise: 'comtoise', bergisch: 'german', roxbury: 'willard', connecticut: 'wooden', mora: 'mora' };
const glb = (id) => { const b = readFileSync(at(`live/${id}.glb`)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };

for (const [id, drawn] of Object.entries(IDS)) {
  const d = JSON.parse(read(`live/${id}.json`)), g = glb(id), names = new Set(g.nodes.map((n) => n.name));
  test(`${id}: every piece and every motion names a node in the model, and it is light enough for a phone`, () => {
    for (const [i] of d.bodies) assert.ok(names.has(`n${i}`), `n${i}`);
    for (const i of Object.keys(d.go)) assert.ok(names.has(`n${i}`), `n${i}`);
    assert.ok(statSync(at(`live/${id}.glb`)).size < 1.05e6);
  });
  test(`${id}: every material in the model has a real one on the page`, () => {
    for (const m of g.materials) if (m.name !== 'blur') assert.match(clock, new RegExp(`\\b${m.name}: `), m.name);
  });
  test(`${id}: the train keeps true time`, () => {
    const turns = Object.values(d.go).map((m) => Math.abs(m.h ?? 0) * 3600 / d.period / (2 * Math.PI)), has = (n) => turns.some((t) => Math.abs(t - n) < n * 0.002);
    assert.ok(has(1 / 12), 'an hour hand'); if (!['harborough', 'bornholm'].includes(id)) assert.ok(has(1), 'a minute hand');   // those two tell the time with one hand
  });
  test(`${id}: the pieces come away in the drawn page's steps`, () => {
    const steps = new Set(d.bodies.map(([, p]) => d.parts[p]?.[1]).filter((n) => n != null)); for (const n of steps) assert.ok(d.steps[n], `step ${n}`);
  });
  test(`${id}: the drawn page leads here from a phone, and this page leads back`, () => {
    const ink = read(`${drawn}-teardown.html`);
    assert.ok(ink.includes(`location.href="live.html#${id}/apart"`)); assert.match(ink, /send:"Take it apart"/); assert.doesNotMatch(ink, /It comes apart on a larger screen/);
    assert.match(page, new RegExp(`${id}: \\['[^']+', '${drawn}'`));
  });
}
test('no clock is made to strike, and no bell sound is made up', () => {
  for (const id of Object.keys(IDS)) assert.equal(JSON.parse(read(`live/${id}.json`)).strike, undefined);
  for (const f of ['live.js', 'nine.js', 'room.js', 'clock.js', 'live.html', 'nine.html']) assert.doesNotMatch(read(f), /AudioContext|createOscillator|toll\(|striking\(|Strike three|id: 'strike'/, f);
});
test('the front page and the three comparisons list it', () => { for (const f of ['index', 'going', 'escapements', 'striking']) assert.match(read(`${f}.html`), /\["All nine, running","live\.html"/); });
test('a real title, words for when it cannot run, real controls and a visible focus ring', () => {
  assert.match(html, /<title>[^<]{10,}<\/title>/); assert.match(html, /<meta name="description" content="[^"]{40,}">/); assert.match(html, /<div id="nogl" role="alert" hidden>/); assert.match(html, /<noscript>/);
  assert.match(html, /<label for="slide">/); assert.match(html, /<select id="which" aria-label=/); assert.match(html, /:focus-visible \{ outline: 2px solid/);
});
test('motion waits where less is asked for', () => assert.match(page, /still: calm\.matches/));
test('the date ring brings each day to its window, one tooth of 31 a day', async () => {
  const { dateTurn } = await import('../grandfather-clocks/dates.js'), step = Math.PI * 2 / 31;
  for (const [id, drawn] of [['london', 23], ['roxbury', 21]]) { assert.equal(dateTurn(id, drawn), 0); assert.ok(Math.abs(dateTurn(id, drawn + 1) - step) < 1e-9); assert.ok(Math.abs(dateTurn(id, 1) + (drawn - 1) * step) < 1e-9); }
  assert.equal(dateTurn('amsterdam', 5), 0);
  assert.match(read('live.js'), /dated\(c, new Date\(/);
});
test('nine in a row: the page lists all nine, says what is made here, and can be reached', () => {
  const row = read('nine.html'), js = read('nine.js'), room = read('room.js');
  assert.match(js, /from '\.\/room\.js'/); for (const [id, drawn] of Object.entries(IDS)) assert.match(room, new RegExp(`${id}: \\['[^']+, [^']+', '${drawn}'`));
  assert.match(row, /<label for="slide">/); assert.match(row, /<div id="nogl" role="alert" hidden>/); assert.match(js, /matches \? 1 : 0/);
  for (const f of ['index', 'going', 'escapements', 'striking']) assert.match(read(`${f}.html`), /\["Nine in a row","nine\.html"/);
});
test('the French pendulum comes back into step every ten seconds', () => {
  const period = (id) => JSON.parse(read(`live/${id}.json`)).period, odd = Object.keys(IDS).filter((id) => period(id) !== 2); assert.deepEqual(odd, ['comtoise']);
  assert.ok(Math.abs(1 / (1 / 2 - 1 / period('comtoise')) - 10) < 0.1);
});

test('every color on a clock is graded, cited and used, and what rests on practice alone is bare', async () => {
  const { SOURCES, rests } = await import('../grandfather-clocks/sources.js');
  for (const id of Object.keys(IDS)) {
    const { refs, colors } = SOURCES[id], kinds = new Set(glb(id).materials.map((m) => m.name)), rebuilt = id === 'mora' ? /^function petals[^]*?^}/m.exec(read('clock.js'))[0] + /mora: \{ 'bell-knob': 'pine' \}/.exec(read('sources.js'))[0] : /^(amsterdam|harborough|london)$/.test(id) ? read(`${id}.js`) + read('sources.js').split('\n').filter((l) => /^const (DARK|OTHER)/.test(l)).join('') : '';
    for (const [kind, [grade, ref, covers, material, hex]] of Object.entries(colors)) {
      assert.ok(kinds.has(kind) || rebuilt.includes(`'${kind}'`), `${id} ${kind} is in the model`); assert.match(grade, /^(seen|named)$/); assert.match(refs[ref][1], /^https:/, `${id} ${kind} has a link`); assert.ok(covers && material);
      if (grade === 'seen') assert.match(hex, /^#[0-9a-f]{6}$/, `${id} ${kind} has a sampled shade`);
    }
    for (const kind of kinds) if (!/^(ink|glass)$/.test(kind)) { assert.equal(rests(id, kind, 'x', 'practice').grade, 'bare'); if (!colors[kind]) assert.equal(rests(id, kind, 'x', 'photo').grade, 'bare'); }
  }
});

// The Franche-Comté movement, rebuilt in 3D Builds from Lucien Josien's printed sizes and photographs
const part = (name) => read(`models/comtoise/${name}.part.txt`);
test('the French wheels have the teeth Josien printed', () => {
  const printed = { go_wheel: 72, st_wheel: 78, go_ratchet: 13, st_ratchet: 13, time_wheel: 72, strike_wheel: 78, locking_wheel: 72, renvoi_disc: 60, renvoi_pinion: 12, cannon_wheel: 30, hour_disc: 72, contrate_wheel: 62 };
  const points = { go_ratchet: 6, st_ratchet: 6 };   // how many points draw one tooth, where it is not ten
  for (const [name, teeth] of Object.entries(printed)) {
    const text = part(name); assert.match(text, new RegExp(`\\b${teeth} (teeth|leaves), printed`), name);
    const most = Math.max(...[...text.matchAll(/polygon\(\[(.*?)\]\)/g)].map((m) => m[1].split('], [').length)); assert.equal(most, teeth * (name === 'contrate_wheel' ? 4 : points[name] ?? 10), `${name} is cut with ${teeth}`);
  }
});
test('the French cage, pillars, drums, bell and pear have the sizes he printed', () => {
  assert.match(part('cage'), /rect\(245, 140/); assert.match(part('cage'), /xy\(241\.2\)/); assert.match(part('go_drum'), /\[22\.5, /); assert.match(part('bell'), /\[57\.5, 0\]/); assert.match(part('pear'), /\[14\.5, -37\]/); assert.match(part('pear'), /-51\]/);
  for (const n of ['go_front', 'go_rear', 'st_front', 'st_rear']) { const x = [...part(n).matchAll(/\[(-?[\d.]+), 241\.2\]/g)].map((m) => +m[1]); assert.ok(Math.abs(Math.max(...x) - Math.min(...x) - 19.5) < 1e-6, n); assert.match(part(n), /bar = extrude\(bar_plan, 6\)/); }
});
test('every new French piece is on the page, and what no source shows is off it', async () => {
  const js = read('comtoise.js'), data = JSON.parse(read('live/comtoise.json')), list = (name) => new RegExp(`${name} = \\[([^\\]]*)\\]`).exec(js)[1].match(/[a-z][a-z-]+/g), size = Buffer.from(readFileSync(new URL('../grandfather-clocks/models/comtoise.bin', import.meta.url)));
  const head = JSON.parse(size.subarray(4, 4 + size.readUInt32LE(0)).toString()), names = Object.keys(head.parts ?? head), drawn = readdirSync(new URL('../grandfather-clocks/models/comtoise', import.meta.url)).map((f) => f.replace('.part.txt', ''));
  assert.deepEqual(names.slice().sort(), drawn.slice().sort()); for (const n of drawn) assert.match(js, new RegExp(`\\b${n}: '`), n);
  for (const p of [...list('LEFT_OUT'), ...list('SHOWN')]) assert.ok(data.parts[p], p); for (const p of list('LEFT_OUT')) assert.equal(data.parts[p][2], 'practice', `${p} was in no photograph`);
});

// The Amsterdam clock, rebuilt in 3D Builds from the Metropolitan Museum's printed sizes and its four photographs
const dutch = (name) => read(`models/amsterdam/${name}.part.txt`), numbers = (text) => [...text.matchAll(/\[(-?[\d.]+), (-?[\d.]+)\]/g)].map((m) => [+m[1], +m[2]]);
test('the Amsterdam case has the sizes the museum prints, 223.5 by 48.9 by 27.6 cm, and its dial plate 26.7', () => {
  const cornice = numbers(dutch('entablature')), wide = Math.max(...cornice.map(([x]) => x)) - Math.min(...cornice.map(([x]) => x)), deep = Math.max(...cornice.map(([, y]) => y)) - Math.min(...cornice.map(([, y]) => y));
  assert.ok(Math.abs(wide - 489) < 25, `width ${wide}`); assert.ok(Math.abs(deep - 276) < 8, `depth ${deep}`); assert.match(dutch('dial_plate'), /rect\(267, 267/);
  assert.match(read('amsterdam.js'), /2074 \+ 138 \* v/);
});
test('the Amsterdam count wheel is cut for 1, 1, 2, 2 and so on to 12, 12, and its great wheels have the 96 teeth the photograph shows', () => {
  const ring = numbers(dutch('count_wheel')), low = ring.map(([x, y]) => Math.hypot(x, y) < 38), cuts = low.filter((v, i) => v && !low.at(i - 1)).length; assert.ok(cuts >= 22 && cuts <= 24, `${cuts} cuts`);
  assert.match(dutch('great_wheel'), /96 teeth/); assert.equal(Math.max(...[...dutch('great_wheel').matchAll(/polygon\(\[(.*?)\]\)/g)].map((m) => m[1].split('], [').length)), 96 * 7);
});
test('every new Amsterdam piece is on the page, and the inner wheels stay marked as worked out', async () => {
  const js = read('amsterdam.js'), data = JSON.parse(read('live/amsterdam.json')), { rests } = await import('../grandfather-clocks/sources.js'), size = Buffer.from(readFileSync(new URL('../grandfather-clocks/models/amsterdam.bin', import.meta.url)));
  const head = JSON.parse(size.subarray(4, 4 + size.readUInt32LE(0)).toString()), names = Object.keys(head.parts ?? head), drawn = readdirSync(new URL('../grandfather-clocks/models/amsterdam', import.meta.url)).map((f) => f.replace('.part.txt', ''));
  assert.deepEqual(names.slice().sort(), drawn.slice().sort()); for (const n of drawn) assert.match(js, new RegExp(`'${n}'`), n);
  for (const p of ['pin-wheel', 'hoop-wheel', 'warning-wheel']) { assert.equal(data.parts[p][2], 'practice'); assert.equal(rests('amsterdam', 'brass', p, 'practice').kind, 'trainDark'); }
  for (const p of ['going-weight', 'pendulum-bob', 'going-barrel']) assert.equal(rests('amsterdam', 'brass', p, data.parts[p][2]).grade, 'bare', p);
});
test('the row of nine keeps the picture on the Amsterdam dial when it draws many pieces as one', () => { assert.match(read('amsterdam.js'), /setAttribute\('dial'/); assert.match(read('nine.js'), /setAttribute\('dial'/); });

test('on the two British clocks a piece is in a photograph or in the record, or is one of seven London could not go without', async () => {
  const left = {}; for (const id of ['london', 'harborough']) {
    const js = read(`${id}.js`), data = JSON.parse(read(`live/${id}.json`)), lists = [...js.matchAll(/for \(const part of (\[[^\]]*\]|RECORDED)\) data\.parts\[part\]\[2\] = '(\w+)'/g)], list = (t) => [...t.matchAll(/'([\w-]+)'/g)].map((m) => m[1]);
    const out = list(js.match(/LEFT_OUT = (\[[^\]]*\])/)[1]); for (const p of out) assert.ok(data.parts[p], p);
    for (const [, names, how] of lists) for (const p of list(names === 'RECORDED' ? js.match(/RECORDED = (\[[^\]]*\])/)[1] : names)) { assert.ok(data.parts[p] && !out.includes(p), p); data.parts[p][2] = how; }
    left[id] = Object.keys(data.parts).filter((p) => !out.includes(p) && data.parts[p][2] === 'practice').sort();
  }
  assert.deepEqual(left, { london: ['back-cock', 'going-barrel', 'going-click', 'going-pulley', 'strike-click', 'strike-pulley', 'suspension-spring'], harborough: [] });
});
test('on the Amsterdam clock only ten pieces rest on practice, on the French one a single spring, and what is only named stays bare', async () => {
  const { rests } = await import('../grandfather-clocks/sources.js'), list = (t) => [...t.matchAll(/'([\w-]+)'/g)].map((m) => m[1]), left = {};
  for (const id of ['amsterdam', 'comtoise']) {
    const js = read(`${id}.js`), parts = JSON.parse(read(`live/${id}.json`)).parts, named = (n) => list(js.match(new RegExp(`${n} = (\\[[^\\]]*\\])`))?.[1] ?? ''), out = named('LEFT_OUT');
    for (const [, names] of js.matchAll(/for \(const part of (\[[^\]]*\]|SHOWN)\) data\.parts\[part\]\[2\] = 'photo'/g)) for (const p of names === 'SHOWN' ? named('SHOWN') : list(names)) parts[p][2] = 'photo';
    for (const p of named('RECORDED')) { assert.ok(parts[p] && !out.includes(p), p); parts[p][2] = 'record'; } for (const p of out) assert.ok(parts[p], p);
    left[id] = Object.keys(parts).filter((p) => !out.includes(p) && parts[p][2] === 'practice').sort();
  }
  assert.deepEqual(left, { amsterdam: ['cannon-wheel', 'going-barrel', 'going-click', 'going-line', 'going-pulley', 'hour-wheel', 'lifting-piece', 'minute-wheel', 'strike-click', 'strike-pulley'], comtoise: ['renvoi-spring'] });
  for (const p of ['maintaining-bolt', 'shutters', 'pendulum-rod', 'pendulum-nut', 'alarm-weights']) assert.equal(rests('amsterdam', 'ironBright', p, 'record').grade, 'bare', p);
});

test('on the five clocks still drawn as the ink pages have them, every piece without a photograph is named by a source, needed, or gone', async () => {
  const { KEPT, keep } = await import('../grandfather-clocks/kept.js'), { rests } = await import('../grandfather-clocks/sources.js'), needed = {};
  assert.deepEqual(Object.keys(KEPT).sort(), ['bergisch', 'bornholm', 'connecticut', 'mora', 'roxbury']);
  for (const [id, list] of Object.entries(KEPT)) {
    const data = JSON.parse(read(`live/${id}.json`)), before = Object.entries(data.parts).map(([p, v]) => [p, v[2]]), said = Object.values(list).flat();
    assert.equal(new Set(said).size, said.length, `${id} says one thing of each piece`); for (const p of said) assert.ok(data.parts[p], `${id} ${p}`);
    for (const [p, how] of before) if (how !== 'photo') assert.ok(said.includes(p), `${id} ${p} is settled`);
    keep(id, data); needed[id] = Object.values(data.parts).filter((v) => v[2] === 'practice').length;
    assert.ok(!data.bodies.some(([, p]) => list.out.includes(p))); assert.equal(+/(\d+) pieces/.exec(data.text.note)[1], data.bodies.length, `${id} counts its pieces`);
    for (const p of list.needed) for (const kind of ['brass', 'iron', 'ironBright', 'wood', 'gut']) assert.equal(rests(id, kind, p, 'practice').grade === 'seen', false, `${id} ${p} is bare`);
  }
  assert.deepEqual(needed, { bornholm: 21, bergisch: 17, roxbury: 5, connecticut: 7, mora: 16 });
  for (const p of ['going-weight', 'pendulum-bob', 'strike-line']) assert.equal(rests('mora', 'iron', p, 'practice').grade, 'bare', p);
  assert.equal(rests('roxbury', 'brass', 'pendulum-bob', 'record').grade, 'seen'); assert.equal(rests('connecticut', 'wood', 'strike-barrel', 'record').grade, 'bare');
});

test('the pen-and-ink clocks draw what the 3D clocks keep, and no more', async () => {
  const { KEPT } = await import('../grandfather-clocks/kept.js'), window = {}; new Function('window', 'document', 'location', read('ink.js'))(window, { currentScript: { src: 'https://example.org/ink.js' } }, { href: 'https://example.org/' });
  const same = (a, b, what) => assert.deepEqual([...new Set(a)].sort(), [...new Set(b)].sort(), what);
  const list = (id, name) => { const found = new RegExp(`export const ${name} = \\[([^]*?)\\];`).exec(read(`${id}.js`)); return found ? [...found[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : []; };
  for (const [id, drawn] of Object.entries(IDS)) {
    const ink = window.INK[id], parts = JSON.parse(read(`live/${id}.json`)).parts, page = read(`${drawn}-teardown.html`);
    if (KEPT[id]) { same(ink.out, KEPT[id].out, `${id}: left out`); same(ink.worked, [...KEPT[id].record, ...KEPT[id].needed].filter((part) => parts[part][2] !== 'practice' || ink.worked.includes(part)), `${id}: worked out`); }
    else { same(ink.out, list(id, 'LEFT_OUT'), `${id}: left out`); for (const part of list(id, 'RECORDED')) assert.ok(ink.worked.includes(part), `${id} ${part} is marked`); }
    for (const part of [...ink.out, ...ink.worked, ...ink.shown]) assert.ok(parts[part], `${id} ${part} is a piece`);
    for (const part of ink.out) assert.ok(!ink.worked.includes(part) && !ink.shown.includes(part), part);
    assert.ok(page.includes('<script src="ink.js"></script>') && page.includes(`INK.strip("${id}"`) && page.includes(`INK.page("${id}"`), `${drawn} is held to the list`);
    for (const f of ['index', 'going', 'escapements', 'striking']) assert.ok(read(`${f}.html`).includes(`INK.strip("${id}"`), `${f} ${id}`);
  }
  assert.deepEqual(Object.keys(IDS).filter((id) => window.INK[id].bare).sort(), ['comtoise', 'harborough']);   // no source shows a case for these two
  same(Object.keys(JSON.parse(read('models/ink.json'))), ['harborough', 'comtoise', 'amsterdam', 'london'], 'drawn from the photographed solids');
});
