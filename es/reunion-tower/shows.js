// Written by scripts/build-es.mjs from reunion-tower/shows.js. Change that file, not this one.
// The four shows. Each is a picture wrapped around the ball: ask it for the colour at a longitude and a height.
// lon runs 0 to 1 around the ball, left to right as seen from outside, lat runs -1 to 1 from foot to top. These are illustrations, not the tower's own shows.

const FONT = { D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'], S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'] };
const WORD = 'DALLAS', CELLS = WORD.length * 6 + 2;
const FRONT = 1 / 6;   // the side the page looks at first
const wrap = (x) => x - Math.floor(x);
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hash = (n) => wrap(Math.sin(n * 127.1) * 43758.5453);
const MAGENTA = [0.86, 0.12, 1], CYAN = [0, 0.66, 1], WHITE = [1, 0.96, 0.9], RED = [1, 0.05, 0.08], BLUE = [0.02, 0.12, 0.85];

function star(x, y) {   // a five-pointed star of radius 1 around 0, 0, point up
  const s = Math.PI / 5, a = Math.atan2(x, y) + s, t = Math.abs(a - 2 * s * Math.floor(a / (2 * s)) - s);
  return Math.hypot(x, y) < 0.382 * Math.sin(s) / (Math.sin(t) + 0.382 * Math.sin(s - t));
}

export const SHOWS = {
  sweep: { name: "Barrido", at(lon, lat, t) {
    const w = wrap(lon * 2 + lat * 0.55 - t * 0.09), k = step(0, 0.32, w) * (1 - step(0.5, 0.95, w));
    return mix(mix([0.02, 0.07, 0.34], CYAN, step(0, 0.5, w)), MAGENTA, k);
  } },
  flag: { name: "Bandera de Texas", at(lon, lat, t) {
    const u = wrap(lon * 2), ripple = Math.sin(u * 12.6 - t * 1.6) * 0.07, y = lat + ripple;
    const light = 0.78 + 0.22 * Math.sin(u * 12.6 - t * 1.6 + 1);
    let c;
    if (u < 0.36) c = star((u - 0.18) / 0.115, (y - 0.06) / 0.4) ? WHITE : BLUE;
    else c = y > 0.06 ? WHITE : RED;
    return [c[0] * light, c[1] * light, c[2] * light];
  } },
  text: { name: 'Dallas', at(lon, lat, t) {
    // letters 100 feet tall, since 259 lights can draw nothing finer. The word is longer than the ball is round, so it scrolls past.
    const x = wrap(t * 0.03 + 0.18) * (CELLS + 14) - 10 + (wrap(lon - FRONT + 0.5) - 0.5) * 21, y = (0.68 - lat) / 1.36 * 7;
    const cell = Math.floor(x / 6), col = Math.floor(x) - cell * 6;
    if (cell >= 0 && cell < WORD.length && col < 5 && y >= 0 && y < 7 && FONT[WORD[cell]][Math.floor(y)][col] === '1') return WHITE;
    return [0.1, 0.01, 0.2];
  } },
  sparkle: { name: "Destello del anillo", at(lon, lat, t, joint, ring) {
    if (ring < 0) return mix([0.01, 0.05, 0.2], CYAN, 0.18 + 0.12 * Math.sin(t * 0.7 + joint));
    const head = wrap(t * (0.22 + 0.2 * hash(joint)) + hash(joint * 3 + 1)), d = wrap(head - ring / 32);
    return mix([0, 0, 0], d < 0.05 ? WHITE : MAGENTA, Math.max(0, 1 - d * 2.6) ** 2);
  } },
};
export const WARM = [1, 0.56, 0.2];   // a 130 W bulb
