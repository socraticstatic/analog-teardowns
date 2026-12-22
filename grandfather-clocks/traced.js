// Two crests whose outlines are traced from the photographs named in sources.js (live/traced.json, tenths of a metre):
// the cast brass rooster of the comtoise, measured from the arbor of the hands, and the fretwork on Simon Willard's hood,
// measured from the crown of its arch, one half, the other its mirror.
import * as THREE from 'three';

export const traced = () => fetch('live/traced.json').then((r) => { if (!r.ok) throw new Error(`live/traced.json: ${r.status}`); return r.json(); });
const cut = (outline, flip = 1) => { const p = (l) => l.map(([x, y]) => new THREE.Vector2(x * flip, y)), s = new THREE.Shape(p(outline[0])); s.holes = outline.slice(1).map((l) => new THREE.Path(p(l))); return s; };

export function rooster({ crest }, z) {
  const g = new THREE.ExtrudeGeometry(crest.map((o) => cut(o)), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.016, bevelOffset: -0.014, bevelSegments: 3 });
  return [g.translate(0, 23.517, z)];
}
export function fretwork({ fret }) {
  const out = [-1, 1].map((flip) => new THREE.ExtrudeGeometry(fret.map((o) => cut(o, -flip)), { depth: 0.07, bevelEnabled: false }).translate(0, 21.95, 0.4));
  // the arched moulding under it: three steps, struck from one centre
  for (const [r, deep] of [[1.93, 0.56], [1.8, 0.62], [1.66, 0.57], [1.56, 0.6]]) {
    const low = 20.34 - 20.02, a = Math.asin(low / r), s = new THREE.Shape(); s.absarc(0, 0, r, a, Math.PI - a, false); s.absarc(0, 0, 1.4, Math.PI - Math.asin(low / 1.4), Math.asin(low / 1.4), true); s.closePath();
    out.push(new THREE.ExtrudeGeometry(s, { depth: deep - 0.3, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 2, curveSegments: 48 }).translate(0, 20.02, 0.3));
  }
  return out;
}
