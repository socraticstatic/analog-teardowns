// The ball's frame and the building's levels: plain numbers, no drawing, so the tests can read them too.
// Metres. x and z are level and y is up; the first lift shaft stands on +x.

export const HEIGHT = 170.993;              // 561 ft
export const RADIUS = 17.983;               // 118 ft across
export const CENTRE = HEIGHT - RADIUS;
export const LEVEL = { lobby: 0.3, deck: 143.256, middle: 148.29, restaurant: 153.289, roof: 157.6, shaftTop: 159 };
export const FLOOR_RADIUS = { deck: 12.5, middle: 14, restaurant: 15, roof: 13.8 };
export const JOINTS = 259;
export const RING = 32;                     // lights around each centre light since 2026
export const STEPS = 837;
export const RIDE = { seconds: 60, accel: 0.8 };

const add = (...v) => v.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / Math.hypot(...a));

// An icosahedron with every face cut in nine, and every small triangle given a joint in its middle: 272 joints.
// Standing on a face and left open at the foot, where the shafts come in, it keeps 259, the published count.
export function lattice() {
  const g = (1 + Math.sqrt(5)) / 2;
  const corners = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(unit);
  const all = [], index = new Map();
  const joint = (v) => {
    const u = unit(v), key = u.map((n) => Math.round(n * 1e5) || 0).join();
    if (!index.has(key)) { index.set(key, all.length); all.push(u); }
    return index.get(key);
  };
  const near = (a, b) => Math.hypot(...add(corners[a], mul(corners[b], -1))) < 1.06;
  const small = [];
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) {
    if (!near(a, b) || !near(b, c) || !near(a, c)) continue;
    const at = (i, j) => joint(add(mul(corners[a], (3 - i - j) / 3), mul(corners[b], i / 3), mul(corners[c], j / 3)));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) {
      small.push([at(i, j), at(i + 1, j), at(i, j + 1)]);
      if (i + j < 2) small.push([at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
    }
  }
  const struts = [], sides = new Map();
  for (const t of small) {
    const m = joint(add(all[t[0]], all[t[1]], all[t[2]]));
    for (const i of t) struts.push([i, m]);
    for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) {
      const key = [t[i], t[j]].sort((p, q) => p - q).join();
      if (sides.has(key)) struts.push([sides.get(key), m]); else sides.set(key, m);
    }
  }
  // stand it on a face, then turn it so that the shafts pass between the lowest struts
  const up = unit(add(corners[0], corners[11], corners[5])), ax = unit(cross(up, [1, 0, 0.3])), az = cross(ax, up);
  const turn = 70 * Math.PI / 180, c = Math.cos(turn), s = Math.sin(turn);
  const stood = all.map((v) => { const x = dot(v, ax), y = dot(v, up), z = dot(v, az); return [x * c + z * s, y, z * c - x * s]; });
  const order = stood.map((_, i) => i).sort((p, q) => stood[q][1] - stood[p][1]).slice(0, JOINTS).reverse(); // lowest first
  const rank = new Map(order.map((i, n) => [i, n]));
  const joints = order.map((i) => stood[i]);
  const kept = struts.filter(([a, b]) => rank.has(a) && rank.has(b)).map(([a, b]) => [rank.get(a), rank.get(b)].sort((p, q) => p - q));
  kept.sort((p, q) => p[1] - q[1]);
  return { joints, struts: kept };
}

// The car's height above the lobby after t seconds: up at 0.8 m/s2, a steady climb, then the same down to rest
export const RISE = LEVEL.deck - LEVEL.lobby;
export const CRUISE = (RIDE.seconds - Math.sqrt(RIDE.seconds ** 2 - 4 * RISE / RIDE.accel)) * RIDE.accel / 2;
export function ride(t) {
  const { seconds: T, accel: a } = RIDE, k = CRUISE / a;
  t = Math.min(T, Math.max(0, t));
  if (t < k) return { height: a * t * t / 2, speed: a * t };
  if (t > T - k) return { height: RISE - a * (T - t) ** 2 / 2, speed: a * (T - t) };
  return { height: CRUISE * (t - k / 2), speed: CRUISE };
}
