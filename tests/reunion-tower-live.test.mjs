// The Reunion Tower model: its page read as text, and its numbers checked. Run: node --test tests/reunion-tower-live.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { CENTRE, FLOOR_RADIUS, HEIGHT, JOINTS, LEVEL, RADIUS, RIDE, RING, RISE, lattice, ride } from '../reunion-tower/lattice.js';
import { SHOWS } from '../reunion-tower/shows.js';

const at = (p) => new URL(`../reunion-tower/${p}`, import.meta.url), read = (p) => readFileSync(at(p), 'utf8');
const html = read('live.html'), page = read('live.js');
const { joints, struts } = lattice();
const along = (f) => { for (const [a, b] of struts) for (let t = 0; t <= 1; t += 1 / 40) f(joints[a].map((v, k) => (v * (1 - t) + joints[b][k] * t) * RADIUS)); };

test('259 joints and 8,547 lights, the published counts', () => {
  assert.equal(joints.length, JOINTS);
  assert.equal(joints.length * (1 + RING), 8547);
  for (const j of joints) assert.ok(Math.abs(Math.hypot(...j) - 1) < 1e-9);
});

test('the published heights', () => {
  assert.equal(Math.round(HEIGHT * 3.28084), 561);
  assert.equal(Math.round(LEVEL.deck * 3.28084), 470);
  assert.ok(Math.abs(LEVEL.restaurant * 3.28084 - (502 + 11 / 12)) < 0.1);
  assert.equal(Math.round(RADIUS * 2 * 3.28084), 118);
});

test('the lift shafts and the floors stay clear of the frame', () => {
  let shaft = 9, floor = 9;
  along(([x, y, z]) => {
    const up = y + CENTRE;
    if (up < 150) for (let s = 0; s < 3; s++) {
      const h = s * 2 * Math.PI / 3, u = x * Math.cos(h) - z * Math.sin(h), v = x * Math.sin(h) + z * Math.cos(h);
      shaft = Math.min(shaft, Math.hypot(Math.max(5.3 - u, u - 7.9, 0), Math.max(Math.abs(v) - 1.85, 0)));
    }
    for (const k of Object.keys(FLOOR_RADIUS)) floor = Math.min(floor, Math.hypot(Math.max(Math.hypot(x, z) - FLOOR_RADIUS[k], 0), Math.abs(up - LEVEL[k])));
  });
  assert.ok(shaft > 1, `shafts clear by ${shaft} m`);
  assert.ok(floor > 1, `floors clear by ${floor} m`);
});

test('the ride takes 60 seconds, starts and ends at rest, and never jumps', () => {
  assert.equal(ride(0).height, 0); assert.ok(Math.abs(ride(RIDE.seconds).height - RISE) < 1e-6); assert.equal(ride(RIDE.seconds).speed, 0);
  for (let t = 0; t < 60; t += 0.1) { const d = ride(t + 0.1).height - ride(t).height; assert.ok(d >= 0 && d < 0.3); }
});

test('every show gives a colour everywhere, and DALLAS reads left to right', () => {
  for (const s of Object.values(SHOWS)) for (let i = 0; i < 400; i++) {
    const c = s.at(i / 400, Math.sin(i), i * 0.7, i % 259, i % 33 - 1);
    assert.equal(c.length, 3); assert.ok(c.every((v) => v >= 0 && v <= 1.01));
  }
  // the D goes by with its straight stroke leading: a full column of white, and dark to the left of it
  const lit = (lon, t) => Array.from({ length: 14 }, (_, r) => SHOWS.text.at(lon, 0.6 - r * 0.09, t)[1] > 0.5).filter(Boolean).length;
  let t = 0; while (lit(1 / 6, t) < 13 && t < 40) t += 0.05;
  assert.ok(t < 40, 'the D comes round');
  assert.equal(lit(1 / 6 - 0.06, t), 0);
});

test('every file the page asks for is in the repository', () => {
  for (const [, src] of page.matchAll(/from '(\.[^']+)'/g)) assert.ok(existsSync(at(src)), src);
  for (const f of ['models/tower.bin', 'models/lamp.bin', '../vendor/three-0.160/three.module.js']) assert.ok(existsSync(at(f)), f);
});

test('every model the drawing uses is in its file, and every one has its source', () => {
  for (const [name, letter] of [['tower', 'T'], ['lamp', 'L']]) {
    const file = readFileSync(at(`models/${name}.bin`)), head = JSON.parse(file.subarray(4, 4 + file.readUInt32LE(0)).toString());
    const source = readdirSync(at(`models/${name}`)).filter((f) => f.endsWith('.part.txt')).map((f) => f.slice(0, -9));
    assert.deepEqual(Object.keys(head).sort(), source.sort());
    for (const [, part] of read('tower.js').matchAll(new RegExp(`\\b${letter}\\.([a-z]\\w+)`, 'g'))) assert.ok(head[part], part);
  }
});

test('a real title, a way back to the film, and words for when it cannot run', () => {
  assert.match(html, /<title>Reunion Tower, live model · conscious_shell<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]{40,}">/);
  assert.match(html, /<a class="home" href="\.\/" title="Back to the film and notes">/);
  assert.match(html, /<div id="boot">LOADING REUNION TOWER<\/div>/);
  assert.match(html, /<div id="nogl" role="alert" hidden>.*<a href="\.\/">Watch the film instead<\/a>/);
  assert.match(html, /<noscript><style>#nogl\[hidden\]/);
});

test('real controls, a visible focus ring, and lights that wait where less motion is asked for', () => {
  assert.match(html, /<input id="slide" type="range"/); assert.match(html, /<label for="slide">/);
  assert.match(html, /:focus-visible \{ outline: 2px solid var\(--cyan\)/);
  assert.match(page, /still: calm\.matches/); assert.match(page, /S\.playing = !!c\.play && !calm\.matches/);
});

test('each chapter says what is published and what is not', () => {
  const basis = [...page.matchAll(/basis: '([^']+)'/g)].map((m) => m[1]);
  assert.equal(basis.length, 7);
  for (const b of basis) assert.match(b, /published/);
});
test('a drawing goes through a link and comes back the same, and a broken link gives nothing', async () => {
  const { pack, unpack, clean, LONG } = await import('../reunion-tower/sent.js'), n = 64 * 32;
  const heart = Array.from({ length: n }, (_, i) => (Math.hypot(i % 64 - 32, (i >> 6) - 16) < 10 ? 0 : 5)), noise = Array.from({ length: n }, (_, i) => (i * 7919 >> 3) % 6);
  for (const cells of [heart, noise, Array(n).fill(2)]) { const s = pack(cells); assert.match(s, /^[\w-]+$/); assert.deepEqual(unpack(s, n), cells); }
  assert.ok(pack(heart).length < 300); for (const bad of ['', '!!', 'AAAA', pack(heart).slice(4), pack(Array(n + 1).fill(1)), btoa('\x07'.repeat(n))]) assert.equal(unpack(bad, n), null);
  assert.equal([...clean('x'.repeat(99))].length, LONG); assert.equal(clean('a\u202e\n b\u0000'), 'a b');
});
test('words from a link are only ever drawn, and the page says nothing is stored', () => {
  const own = readFileSync(new URL('../reunion-tower/own.js', import.meta.url), 'utf8'), live = readFileSync(new URL('../reunion-tower/live.js', import.meta.url), 'utf8');
  assert.equal(own.match(/innerHTML/g).length, 1); assert.doesNotMatch(own, /fetch\(|localStorage|sessionStorage|XMLHttp/); assert.match(live, /nothing is stored/);
});
