// The outside of one light, drawn from two photographs of a real one on a bench: a round flange held by twelve bolts, a frosted
// glass dome, a round finned body, and three threaded rods to a round plate. The flange is taken as the published 16 inches across
// and the rest is read off against it. (https://commons.wikimedia.org/wiki/File:Reunion_Tower_Light_Fixture_Side_View.jpg)
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three-0.160/utils/BufferGeometryUtils.js';

export const BOLTS = 12, INSET = 0.85, LIFT = 0.07;   // what sits behind the glass is drawn in a little and moved up into the dome
const lathe = (points, n = 56) => new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2).toNonIndexed();
const rod = (r, long, x, y, z, n = 12) => new THREE.CylinderGeometry(r, r, long, n).rotateX(Math.PI / 2).translate(x, y, z).toNonIndexed();
const ring = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + turn; return [r * Math.cos(a), r * Math.sin(a), a]; });

const flange = () => lathe([[0.129, 0.145], [0.201, 0.145], [0.203, 0.147], [0.203, 0.165], [0.201, 0.167], [0.129, 0.167], [0.129, 0.145]]);
function body() {
  const fins = ring(12, 0.128).map(([x, y, a]) => new THREE.BoxGeometry(0.05, 0.008, 0.045).rotateZ(a).translate(x, y, 0.066).toNonIndexed());
  return mergeGeometries([lathe([[0, 0], [0.098, 0], [0.1, 0.002], [0.1, 0.016], [0.098, 0.018], [0, 0.018]]), lathe([[0.128, 0.145], [0.172, 0.145], [0.171, 0.12], [0.16, 0.098], [0.14, 0.088], [0, 0.084]]), ...fins, ...ring(3, 0.066, 0.5).map(([x, y]) => rod(0.009, 0.08, x, y, 0.05))]);
}
const arc = (r, z, from, to, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [Math.max(0, r * Math.cos(a)), z + r * Math.sin(a)]; });
export const fixture = () => ({
  body: body(), flange: flange(), dome: lathe([[0.126, 0.15], [0.126, 0.205], ...arc(0.126, 0.205, 0.05, Math.PI / 2)]), gasket: lathe([[0.127, 0.141], [0.17, 0.141], [0.17, 0.145], [0.127, 0.145]]),
  bolts: mergeGeometries(ring(BOLTS, 0.179).flatMap(([x, y]) => [rod(0.0105, 0.009, x, y, 0.1715, 6), rod(0.0055, 0.03, x, y, 0.153)])),
  whole: mergeGeometries([body(), flange()]),
});
