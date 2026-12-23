// The spinners taken apart: the page read as text, and its movements checked. Run: node --test tests/spinner-live.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { CYLINDERS, DOOR_82, DOOR_K, FORK, LINK, RAD, REAR_82, ROD, CRANK, STRUT, cylinder, displacement, gap, legShift, turned } from '../spinner/motion.js';

const at = (p) => new URL(`../spinner/${p}`, import.meta.url), read = (p) => readFileSync(at(p), 'utf8');
const html = read('live.html'), page = read('live.js'), cars = read('cars.js');
const nodes = (id) => { const b = readFileSync(at(`bodies/${id}.glb`)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };

test('the front wheels go in and up by the same amount, ten inches', () => {
  const { inward, up } = legShift(90 * RAD);
  assert.ok(Math.abs(inward - LINK) < 1e-9 && Math.abs(up - LINK) < 1e-9);
  assert.equal(Math.round(LINK / 0.0254), 10);
});

test('the rear wheels rise when they fold', () => {
  for (const { pivot, hub, up } of [REAR_82, FORK]) assert.ok(turned(hub, pivot, up)[1] - hub[1] > 0.1);
});

test('every gas strut stays inside its own travel, from shut to open', () => {
  const span = (car, f) => { for (let i = 0; i <= 50; i++) { const l = f(i / 50); assert.ok(l > STRUT.shut - 0.003 && l < STRUT.out, `${car}: ${l} m`); } };
  span('1982 door', (t) => gap(DOOR_82.body, turned(DOOR_82.door, DOOR_82.pivot, DOOR_82.open * t)));
  span('K door', (t) => gap(DOOR_K.body, turned(DOOR_K.door, DOOR_K.pivot, DOOR_K.open * t)));
  span('K fork', (t) => gap(FORK.body, turned(FORK.lug, FORK.pivot, FORK.up * t)));
});

test('the flat four: published displacement, rods that keep their length, and pistons that move out in pairs', () => {
  assert.equal(Math.round(displacement * 1e6), 1585);
  for (let a = 0; a < 6.3; a += 0.1) {
    const p = CYLINDERS.map((c) => cylinder(c, a));
    for (const c of p) assert.ok(Math.abs(Math.hypot(c.piston - c.out, c.high) - ROD) < 1e-9);
    const left = CYLINDERS.map((c, i) => [c.side, p[i].piston]);
    const reach = (s) => left.filter(([k]) => k === s).map(([, v]) => v).sort();
    reach(1).forEach((v, i) => assert.ok(Math.abs(v - reach(-1)[i]) < 1e-9, 'each piston has a twin opposite'));
  }
  assert.ok(Math.abs(CRANK * 2 - 0.069) < 1e-9);
});

test('every file the page asks for is in the repository', () => {
  for (const f of ['live.js', 'cars.js', 'stage.js', 'models.js', 'cabin49.js', 'cabin99.js', 'workshop.js']) for (const [, src] of read(f).matchAll(/from '(\.[^']+)'/g)) assert.ok(existsSync(at(src)), `${f}: ${src}`);
  for (const f of ['models/parts.bin', 'models/cabin49.bin', 'models/cabin99.bin', 'unpack.js', 'bodies/1982.glb', 'bodies/k.glb', 'bodies/2099.glb', 'fly.html']) assert.ok(existsSync(at(f)), f);
});

test('every part the cars use is in the file, and every one has its source', () => {
  const file = readFileSync(at('models/parts.bin')), head = JSON.parse(file.subarray(4, 4 + file.readUInt32LE(0)).toString());
  const source = readdirSync(at('models/parts')).filter((f) => f.endsWith('.part.txt')).map((f) => f.slice(0, -9));
  assert.deepEqual(Object.keys(head).sort(), source.sort());
  for (const [, part] of cars.matchAll(/mesh\('([a-z]\w+)'/g)) assert.ok(head[part], part);
});

test('the 2049 cabin is one cabin on both pages, every part has its source, and what is worked out says so', () => {
  const file = readFileSync(at('models/cabin49.bin')), head = JSON.parse(file.subarray(4, 4 + file.readUInt32LE(0)).toString());
  const source = readdirSync(at('models/cabin49')).filter((f) => f.endsWith('.part.txt')).map((f) => f.slice(0, -9));
  assert.deepEqual(Object.keys(head).sort(), source.sort());
  const cabin = read('cabin49.js'); for (const n of source) assert.ok(cabin.includes(n), `${n} is never placed`);
  const fly = read('fly.html');
  for (const js of [cars, fly]) { assert.match(js, /cabin49\.js/); assert.match(js, /models\/cabin49\.bin/); }
  assert.match(page, /\['Overhead panel', 'worked out'/); assert.match(page, /Sizes are worked out/);
  const sources = readFileSync(new URL('../sources.html', import.meta.url), 'utf8');
  assert.match(sources, /No source gives the 2049 cabin a size/); assert.match(sources, /Film frames, Territory Studio/);
});

test('the 2099 cabin is one cabin on both pages, every part has its source, and guesses are called guesses', () => {
  const file = readFileSync(at('models/cabin99.bin')), head = JSON.parse(file.subarray(4, 4 + file.readUInt32LE(0)).toString());
  const source = readdirSync(at('models/cabin99')).filter((f) => f.endsWith('.part.txt')).map((f) => f.slice(0, -9));
  assert.deepEqual(Object.keys(head).sort(), source.sort());
  const cabin = read('cabin99.js'); for (const n of source) assert.ok(cabin.includes(n) || cabin.includes(n.replace(/_[a-z0-9]+$/, '')), `${n} is never placed`);
  const fly = read('fly.html');
  for (const js of [cars, fly]) { assert.match(js, /cabin99\.js/); assert.match(js, /models\/cabin99\.bin/); }
  assert.match(page, /No photograph we found shows the dash/); assert.match(page, /\['Dash', 'worked out'/);
  assert.match(readFileSync(new URL('../sources.html', import.meta.url), 'utf8'), /No photograph we found shows the 2099 car’s dash/);
});

test('the bodies are cut into the pieces the page moves', () => {
  for (const [id, names] of [['1982', ['door_l', 'door_r', 'hull', 'canopy', 'roof', 'cabin', 'pod_l', 'wheel_fl', 'cover_l']], ['k', ['k_body', 'k_door', 'k_glass', 'pilotfish']], ['2099', ['cabin', 'door_l', 'door_r', 'interior', 'tail', 'pods', 'underside']]]) {
    const have = nodes(id).nodes.map((n) => n.name);
    for (const n of names) assert.ok(have.includes(n), `${id}: ${n}`);
  }
});

test('the equipment left off the roofs stays off: nothing on the 1982 roof reaches ahead of its lights', () => {
  const g = nodes('1982'), ahead = (i, x) => { const n = g.nodes[i], s = n.scale?.[0] ?? 1, t = x + (n.translation?.[0] ?? 0); let m = -9; if (n.mesh != null) for (const p of g.meshes[n.mesh].primitives) { const a = g.accessors[p.attributes.POSITION], k = a.normalized ? { 5120: 127, 5122: 32767 }[a.componentType] : 1; m = Math.max(m, a.max[0] / k * s + t); } for (const c of n.children ?? []) m = Math.max(m, ahead(c, t)); return m; };
  assert.ok(ahead(g.nodes.findIndex((n) => n.name === 'roof'), 0) < -0.4);
  assert.match(page, /Equipment on the roofs of the first and third is left off/);
});

test('a real title, a way back to the film, the flight, and words for when it cannot run', () => {
  assert.match(html, /<title>[^<]*spinners[^<]*· conscious_shell<\/title>/i);
  assert.match(html, /<meta name="description" content="[^"]{40,}">/);
  assert.match(html, /<a class="home" href="\.\/" title="Back to the film and notes">/);
  assert.match(html, /href="fly\.html"/);
  assert.match(html, /<div id="nogl" role="alert" hidden>.*<a href="\.\/">Watch the film instead<\/a>/);
  assert.match(html, /<noscript><style>#nogl\[hidden\]/);
});

test('real controls, a visible focus ring, and motion that waits where less is asked for', () => {
  assert.match(html, /<input id="slide" type="range"/); assert.match(html, /<label for="slide">/);
  assert.match(html, /:focus-visible \{ outline: 2px solid var\(--cyan\)/);
  assert.match(page, /still: calm\.matches/); assert.match(page, /S\.playing = !!c\.play && !calm\.matches/);
});

test('what is worked out is said to be, and the maker of K\u2019s body is named', () => {
  assert.ok((page.match(/worked out/g) ?? []).length >= 8);
  assert.match(page, /Lor\.Hang\.Chuan/);
});

test('each car goes by the year its story is set, so the first is 2019 and not the film\u2019s 1982', () => {
  assert.match(page, /YEAR = \{ 1982: '2019'/); assert.match(page, /marks: \[\['2019', /);
  assert.doesNotMatch(page, /(the|The) 1982|\['1982', '/); assert.doesNotMatch(read('index.html'), /1982 (car|width|wheelbase)/);
});

test('every car has a cabin that lifts out, and stays solid while its body fades', () => {
  assert.equal((cars.match(/pieces\.push\(\[G\.(cabin|interior)/g) ?? []).length, 2);
  const out = cars.match(/const OUT = .*\n.*/)[0], cabin = read('cabin49.js');
  for (const k of ['dash', 'screen', 'column', 'console', 'over', 'floor', 'back']) { assert.match(out, new RegExp(`\\b${k}: \\[`)); assert.match(cabin, new RegExp(`'${k}'`)); }
  for (const k of ['shell', 'rail', 'cushion', 'head', 'belt']) assert.ok(out.includes(`[\`${k}_${'$'}{q}\`]`), k);
  assert.match(cars, /\[car\.fittings, inside\]/); assert.match(page, /inside: 0/);
});

test('K\u2019s old dash, seats and console are gone, so nothing sits inside the new ones', () => {
  const have = nodes('k').nodes.map((n) => n.name ?? '');
  assert.ok(have.includes('k_cockpit_screens') && have.includes('k_stickL') && have.includes('k_stickC'));
  assert.deepEqual(have.filter((n) => /^k_cockpit_(dash|console|seat)/.test(n)), []);
});
test('the flight from the seat starts on the pad, only climbs, and never comes near a tower', async () => {
  const { flight, FLIGHT } = await import('../spinner/motion.js'), at = Array.from({ length: 201 }, (_, i) => flight(i / 200));
  assert.deepEqual([at[0].x, at[0].y, at[0].lift], [0, 0, 0]); assert.ok(Math.abs(at[200].y - FLIGHT.up) < 0.01); assert.equal(at[200].lift, 1);
  for (let i = 1; i < at.length; i++) { assert.ok(at[i].y >= at[i - 1].y && at[i].x >= at[i - 1].x); assert.ok(at[i].x - at[i - 1].x < 6, 'no jump'); }
  assert.ok(at.find((a) => a.x > 3).y > 4, 'off the ground before it goes forward');
});
test('the towers stand clear of the avenue, are the same for everyone, and the page says the city is invented', () => {
  // city.js needs three.js to draw, but where the towers stand is plain arithmetic
  const js = readFileSync(new URL('../spinner/city.js', import.meta.url), 'utf8'), from = js.indexOf('export function chance'), to = js.indexOf('const NOISE');
  const towers = new Function('FLIGHT', `${js.slice(from, to).replace(/export /g, '')}; return towers;`)({ clear: 17 }), a = towers(), b = towers();
  assert.deepEqual(a, b); assert.ok(a.all.length > 200 && a.all.length < 700);
  for (const t of a.all) assert.ok(Math.abs(t.z) - t.d / 2 >= 17, `${t.x} ${t.z}`); for (const s of a.signs) assert.ok(Math.abs(s.z) >= 17);
  const live = readFileSync(new URL('../spinner/live.js', import.meta.url), 'utf8'); assert.equal(live.match(/The city is invented\./g).length, 3); assert.doesNotMatch(js, /Math\.random/);
});

test('the flight page wears the same shades as the live page, and leaves the roof equipment off', () => {
  const fly = readFileSync(at('fly.html'), 'utf8'), cars = readFileSync(at('cars.js'), 'utf8');
  const still = cars.match(/const STILL_2099 = (.*);/)[1];
  for (const [shade] of still.matchAll(/#[0-9a-f]{6}/g)) assert.ok(fly.match(/shades2099=(.*)/)[1].includes(shade), shade);
  assert.ok(fly.includes('mix(vec3(1.), vec3(.8, .82, .37), smoothstep(.08, .2, diffuseColor.b - diffuseColor.g))'));
  assert.ok(cars.includes('mix(vec3(1.), vec3(.8, .82, .37), smoothstep(.08, .2, diffuseColor.b - diffuseColor.g))'));
  assert.match(cars, /KS = \[0\.92, 0\.88, 0\.53\]/);
  assert.match(fly, /setRGB\(\.92,\.88,\.53\)/);
  assert.match(fly, /getObjectByName\("roof gear"\)\.removeFromParent\(\)/);
  assert.match(fly, /The equipment beside the roof lights of the 2019 car is left off/);
  assert.match(fly, /A part no photograph shows wears an estimate/);
});
