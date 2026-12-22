// The shafts as a daylight photograph shows them: each lift shaft is round toward the middle and cut flat on the outside, where
// its glass is; concrete walls join it to the stair, with openings that a railed bridge crosses.
// (https://commons.wikimedia.org/wiki/File:Reunion-Tower-0262.jpg) Heights and widths are read off that picture to about a metre.
// Below 45 m the picture stops, and the wall is carried down plain.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three-0.160/utils/BufferGeometryUtils.js';

export const LIFT = { x: 6.9, r: 2.3, inner: 1.75, flat: 7.9 };   // middle, outside, inside and glass side, in metres from the tower's axis
const TOP = 159, DOORS = [0.3, 143.26, 148.29, 153.29], DOOR = [1.1, 2.2];
const box = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

// one length of wall between two heights; a doorway leaves a gap in the round side
function wall(from, to, gap = 0) {
  const { x, r, inner, flat } = LIFT, end = (q) => Math.acos((flat - x) / q), arc = (q, a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + q * Math.cos(t), q * Math.sin(t)]; });
  const stop = (q) => Math.PI - Math.asin(gap / 2 / q);
  const half = (s) => { const pts = [...arc(r, end(r), stop(r)), ...arc(inner, stop(inner), end(inner))].map(([a, b]) => new THREE.Vector2(a, s * b)); return new THREE.Shape(s < 0 ? pts.reverse() : pts); };
  return [1, -1].map((s) => new THREE.ExtrudeGeometry(half(s), { depth: to - from, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, from, 0));
}
export function shaft() {
  const made = []; let at = -0.6;
  for (const y of DOORS) { made.push(...wall(at, y), ...wall(y, y + DOOR[1], DOOR[0])); at = y + DOOR[1]; }
  return mergeGeometries([...made, ...wall(at, TOP)]);
}

const WEBS = [[0, 61], [71, 87], [97, 120]], BRIDGES = [65, 91, 125, 138], X = [3.1, 4.75];
export const webs = () => mergeGeometries(WEBS.map(([a, b]) => box(...X, a, b, -0.25, 0.25)));
export const bridges = () => mergeGeometries(BRIDGES.map((y) => box(...X, y - 0.3, y, -0.6, 0.6)));
export const railings = () => mergeGeometries(BRIDGES.flatMap((y) => [-0.55, 0.55].flatMap((z) => [box(...X, y + 1.06, y + 1.1, z - 0.02, z + 0.02), ...Array.from({ length: 11 }, (_, i) => { const x = 3.25 + i * 0.135; return box(x - 0.02, x + 0.02, y, y + 1.06, z - 0.02, z + 0.02); })])));
