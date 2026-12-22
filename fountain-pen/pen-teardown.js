// pen-teardown.js: the interactive plate on /fountain-pen-incarnations.
//
// Thirteen pens as surfaces of revolution on one axis, drawn at one scale with
// an engraver's ring hatching that follows the light as the pen turns. The copy
// (years, names, notes, both languages) lives in the page's <ol id="pt-plates">;
// this file holds only geometry and behaviour, keyed by each item's data-pen.
// Units are millimetres. Proportions are typical for each type, not measured
// from particular specimens, and the mechanisms are schematic. The piston filler
// is the exception: its nine parts are solids from a CAD model (models/piston-1929.bin),
// with walls, working threads and a true section. See models/README.md.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

const $ = (s, r = document) => r.querySelector(s);
const stage = $('#pt-stage');
const canvas = $('#pt-gl');
const PI = Math.PI;
const PHI = 0.21;             // features (lever, clip, nib face) sit this far round from straight up
const ALPHA = 0.44;           // the section plane tips this far below the eye
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const press = (p) => sstep(0, 0.3, p) - sstep(0.6, 0.9, p);   // down, hold, release

/* ── colour: read the site tokens, whatever colour space they are written in ── */
function token(name) {
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#000';
  x.fillRect(0, 0, 1, 1);
  const d = x.getImageData(0, 0, 1, 1).data;
  return new THREE.Vector3(d[0] / 255, d[1] / 255, d[2] / 255);
}
const C = { paper: token('--paper'), ink: token('--ink'), ox: token('--oxblood'), sap: token('--sapphire') };
const col = (v) => new THREE.Color().setRGB(v.x, v.y, v.z, THREE.SRGBColorSpace);

/* ── materials ── */
const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4);
const CLIP = [plane];
const plane2 = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4);   // the same cut, for a second row of parts laid out in front
const CLIP2 = [plane2];
const SH = { pitch: { value: 1.1 }, hull: { value: 0.26 }, L: { value: new THREE.Vector3(-0.45, 0.62, 0.64).normalize() } };

const VERT = `
varying float vT; varying vec3 vN; varying vec2 vP;
#include <clipping_planes_pars_vertex>
void main(){
  vT = position.y; vP = position.xz; vN = normalMatrix * normal;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  #include <clipping_planes_vertex>
  gl_Position = projectionMatrix * mvPosition;
}`;
const FRAG = `
uniform vec3 uPaper, uInk, uWashCol, uL;
uniform float uTone, uPitch, uStripe, uWash, uWashT, uWashE, uR, uSheet, uEnds;
varying float vT; varying vec3 vN; varying vec2 vP;
#include <clipping_planes_pars_fragment>
float hatch(float u, float w){
  float f = abs(fract(u) - 0.5) * 2.0, aa = fwidth(u) * 1.3;
  return (1.0 - smoothstep(w - aa, w + aa, f)) * step(0.02, w);
}
void main(){
  #include <clipping_planes_fragment>
  vec3 n = normalize(vN);
  bool back = !gl_FrontFacing;
  if (back) n = -n;
  if (uSheet > 0.5) back = false;                                // a flat sheet has two outsides
  float sh = clamp(0.5 - 0.5 * dot(n, uL), 0.0, 1.0);          // 0 in the light, 1 turned away
  float rim = pow(1.0 - abs(n.z), 2.6);                          // the form turning away from the eye
  float body = 0.25 + uTone;
  // graded wash under the line work: this is what gives the form its weight
  float wash = body * (0.34 * smoothstep(0.18, 0.95, sh) + 0.3 * rim) + (back ? 0.2 + 0.2 * sh : 0.0);
  vec3 base = mix(uPaper, uInk, clamp(wash, 0.0, 0.72));
  base = mix(base, uWashCol, uWash * 0.5 * (1.0 - smoothstep(uWashT * uWashE, uWashT, vT)));
  // a soft highlight where the surface faces between eye and light
  float spec = pow(max(dot(n, normalize(uL + vec3(0.0, 0.0, 1.0))), 0.0), 26.0);
  base = mix(base, vec3(1.0, 0.985, 0.95), spec * (0.25 + 0.45 * uTone) * (back ? 0.0 : 1.0));
  // ring hatching that thickens into the shade, then a second set across it
  float on = step(0.001, uTone + uStripe);
  float d = clamp((sh - (0.6 - 0.48 * uTone)) / 0.4, 0.0, 1.0);
  d = max(max(d, rim * 0.8 * body), uStripe * (0.3 + 0.25 * sh)) * on;
  float line = hatch(vT / uPitch, d * 0.62);
  // on a face square to the axis the rings have no spacing, and would fill it with ink
  line *= mix(1.0, smoothstep(0.015, 0.05, fwidth(vT / uPitch)), uEnds);
  float d2 = clamp((sh - (0.86 - 0.3 * uTone)) / 0.3, 0.0, 1.0) * step(0.5, uR) * on;
  line = max(line, hatch(atan(vP.y, -vP.x) * uR / (uPitch * 1.15), d2 * 0.5));
  line *= 1.0 - spec * 0.9;
  gl_FragColor = vec4(mix(base, uInk, line * 0.92), 1.0);
}`;
const HULL_VERT = `
uniform float uW;
#include <clipping_planes_pars_vertex>
void main(){
  vec4 mvPosition = modelViewMatrix * vec4(position + normalize(normal) * uW, 1.0);
  #include <clipping_planes_vertex>
  gl_Position = projectionMatrix * mvPosition;
}`;
const HULL_FRAG = `
uniform vec3 uInk;
#include <clipping_planes_pars_fragment>
void main(){
  #include <clipping_planes_fragment>
  gl_FragColor = vec4(uInk, 1.0);
}`;

function hatchMat(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uPaper: { value: C.paper }, uInk: { value: o.hot ? C.ox : C.ink }, uWashCol: { value: C.sap }, uL: SH.L,
      uTone: { value: o.tone || 0 }, uPitch: SH.pitch, uStripe: { value: o.stripes || o.threads ? 1 : 0 },
      uWash: { value: o.wash ? 1 : 0 }, uWashT: { value: o.washT || 1e6 }, uWashE: { value: o.washE || 0.55 }, uR: { value: o.R || 0 }, uSheet: { value: o.sheet ? 1 : 0 }, uEnds: { value: o.ends ? 1 : 0 },
    },
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
    clipping: true, clippingPlanes: o.noclip ? [] : o.clip || CLIP,
  });
}
function hullMat(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uInk: { value: o.hot ? C.ox : C.ink }, uW: SH.hull },
    vertexShader: HULL_VERT, fragmentShader: HULL_FRAG, side: THREE.BackSide,
    clipping: true, clippingPlanes: o.noclip ? [] : o.clip || CLIP,
  });
}
const lineMat = (o = {}) => new THREE.LineBasicMaterial({ color: col(o.hot ? C.ox : C.ink), clippingPlanes: o.noclip ? [] : o.clip || CLIP });
const inkMat = (op) => new THREE.MeshBasicMaterial({ color: col(C.sap), transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false });

const shadowMat = new THREE.ShaderMaterial({
  uniforms: { uInk: { value: C.ink }, uPitch: SH.pitch },
  transparent: true, depthWrite: false,
  vertexShader: `attribute vec2 aUV; varying vec2 vUV; varying vec3 vW;
    void main(){ vUV = aUV; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 uInk; uniform float uPitch; varying vec2 vUV; varying vec3 vW;
    void main(){
      float soft = (1.0 - smoothstep(0.1, 1.0, abs(vUV.y))) * smoothstep(-0.4, 1.6, vUV.x);
      float u = (vW.x * 0.7 + vW.z) / (uPitch * 1.25), f = abs(fract(u) - 0.5) * 2.0, aa = fwidth(u) * 1.3;
      float line = 1.0 - smoothstep(soft * 0.75 - aa, soft * 0.75 + aa, f);
      gl_FragColor = vec4(uInk, soft * 0.2 + line * soft * 0.55);
    }`,
});
// The shadow the pen throws on the page: one soft hatched strip, cast by the parts where they
// are. It is rebuilt whenever a part moves, so an assembled pen throws one unbroken shadow, the
// shadow parts only where the parts themselves come apart, and its ends fade only at real
// ends. (Each part once cast its own strip, faded at both ends, which left a pale gap at every
// joint of an assembled pen.)
const shadowMesh = new THREE.Mesh(new THREE.BufferGeometry(), shadowMat);
shadowMesh.renderOrder = -1; shadowMesh.frustumCulled = false;
let shadowKey = '';
function castShadow(b) {
  const all = b.parts.filter((p) => p.casts && p.g.visible);
  const key = all.map((p) => p.id + ':' + p.off.toFixed(2) + ':' + (p.z || 0).toFixed(2)).join('|');
  if (key === shadowKey) return;
  shadowKey = key;
  const pos = [], uv = [], idx = [], STEP = 0.5;
  const ends = (p) => [p.pf[0][0] + p.off, p.pf[p.pf.length - 1][0] + p.off];
  // one strip for each row of parts that lies on the page
  for (const row of new Set(all.map((p) => p.z || 0))) {
    const ps = all.filter((p) => (p.z || 0) === row);
    let a = Infinity, z = -Infinity;
    ps.forEach((p) => { const [u, v] = ends(p); a = Math.min(a, u); z = Math.max(z, v); });
    const rs = [];
    for (let t = a; t <= z + 1e-6; t += STEP) {
      let r = 0;
      ps.forEach((p) => { const [u, v] = ends(p); if (t >= u && t <= v) r = Math.max(r, rAt(p.pf, t - p.off)); });
      rs.push([t, r]);
    }
    for (let i = 0; i < rs.length; i++) {
      if (rs[i][1] <= 0) continue;
      let j = i; while (j + 1 < rs.length && rs[j + 1][1] > 0) j++;
      const t0 = rs[i][0], t1 = rs[j][0], base = pos.length / 3;
      for (let k = i; k <= j; k++) {
        const [t, r] = rs[k], zc = row + r * 0.9 + 0.6, hw = r * 1.45 + 0.9, x = t - b.L / 2 + r * 0.25, e = Math.min(t - t0, t1 - t);
        pos.push(x, -b.G, zc - hw, x, -b.G, zc + hw); uv.push(e, -1, e, 1);
        if (k < j) { const q = base + (k - i) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
      i = j;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aUV', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  shadowMesh.geometry.dispose(); shadowMesh.geometry = g;
}

/* ── solids from the CAD model ── */
// A cut face is where a closed solid meets the section plane. The solid's back faces, less its
// front faces, mark it in the stencil buffer, and one sheet per part is then drawn there with the
// draughtsman's slanted section lines, leaning the other way on the part next to it.
const caps = new THREE.Group();
const capMat = (o) => new THREE.ShaderMaterial({
  uniforms: { uPaper: { value: C.paper }, uInk: { value: o.hot ? C.ox : C.ink }, uPitch: SH.pitch, uLean: { value: o.lean || 1 } },
  vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 uPaper, uInk; uniform float uPitch, uLean; varying vec2 vQ;
    void main(){
      float u = (vQ.x + uLean * vQ.y) / (uPitch * 1.25), f = abs(fract(u) - 0.5) * 2.0, aa = fwidth(u) * 1.3;
      gl_FragColor = vec4(mix(mix(uPaper, uInk, 0.1), uInk, (1.0 - smoothstep(0.24 - aa, 0.24 + aa, f)) * 0.85), 1.0);
    }`,
  side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc,
  stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp,
});
const markMat = (side, op, clip) => new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, depthTest: false, clippingPlanes: clip,
  stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op });

const MODEL = {};   // part id -> geometry, once the file is here; until then the pen is drawn from its profiles
let modelAsked = null;
function askModel() {
  modelAsked = modelAsked || fetch(new URL('models/piston-1929.bin', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((buf) => {
    const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n, got = {};
    for (const [id, [po, nv, io, ni]] of Object.entries(head.parts)) got[id] = solidGeo(new Int16Array(buf.slice(at + po, at + po + nv * 6)), new Uint16Array(buf.slice(at + io, at + io + ni * 2)), head.scale);
    Object.assign(MODEL, got);
  });
  return modelAsked;
}
// The file holds welded corners, with x along the pen and z up through the nib. Here y runs along the
// pen and the nib faces PHI. Faces that meet at under 38 degrees share a normal; the rest keep an edge.
function solidGeo(q, ix, scale) {
  const nv = q.length / 3, P = new Float32Array(q.length), c = Math.cos(PHI), n = Math.sin(PHI);
  for (let i = 0; i < nv; i++) { const x = q[i * 3] / scale, y = q[i * 3 + 1] / scale, z = q[i * 3 + 2] / scale; P[i * 3] = -c * z - n * y; P[i * 3 + 1] = x; P[i * 3 + 2] = n * z - c * y; }
  const nf = ix.length / 3, F = new Float32Array(nf * 3), A = new Float32Array(nf), of = Array.from({ length: nv }, () => []);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let f = 0; f < nf; f++) {
    a.fromArray(P, ix[f * 3] * 3); b.fromArray(P, ix[f * 3 + 1] * 3).sub(a); d.fromArray(P, ix[f * 3 + 2] * 3).sub(a); b.cross(d);
    A[f] = b.length() || 1e-9; b.divideScalar(A[f]).toArray(F, f * 3); for (let k = 0; k < 3; k++) of[ix[f * 3 + k]].push(f);
  }
  const pos = new Float32Array(nf * 9), nor = new Float32Array(nf * 9), out = new Float32Array(nv * 3), CREASE = Math.cos(38 * PI / 180);
  for (let f = 0; f < nf; f++) for (let k = 0; k < 3; k++) {
    const v = ix[f * 3 + k], o = f * 9 + k * 3; a.set(0, 0, 0);
    for (const g of of[v]) if (F[f * 3] * F[g * 3] + F[f * 3 + 1] * F[g * 3 + 1] + F[f * 3 + 2] * F[g * 3 + 2] > CREASE) a.addScaledVector(b.fromArray(F, g * 3), A[g]);
    a.normalize().toArray(nor, o); pos[o] = P[v * 3]; pos[o + 1] = P[v * 3 + 1]; pos[o + 2] = P[v * 3 + 2];
  }
  for (let v = 0; v < nv; v++) { a.set(0, 0, 0); for (const g of of[v]) a.add(b.fromArray(F, g * 3)); a.normalize().toArray(out, v * 3); }
  const face = new THREE.BufferGeometry(); face.setAttribute('position', new THREE.BufferAttribute(pos, 3)); face.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.BufferAttribute(P, 3)); hull.setAttribute('normal', new THREE.BufferAttribute(out, 3)); hull.setIndex(new THREE.BufferAttribute(ix, 1));
  return { face, hull, edge: new THREE.EdgesGeometry(hull, 38) };
}

/* ── geometry helpers ── */
const rAt = (pf, t) => {
  if (t <= pf[0][0]) return pf[0][1];
  for (let i = 1; i < pf.length; i++) if (t <= pf[i][0]) { const a = pf[i - 1], b = pf[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / ((b[0] - a[0]) || 1); }
  return pf[pf.length - 1][1];
};
function ring(t, r, mat) {
  const p = []; for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * PI; p.push(new THREE.Vector3(Math.cos(a) * r, t, Math.sin(a) * r)); }
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p), mat);
}
// Lathe with crisp corners: every profile vertex is doubled so the two faces
// that meet there keep their own normals, and the ends are closed unless open.
function latheGeo(pf, open) {
  const pts = [];
  if (open !== 'front' && open !== 'both' && pf[0][1] > 0.25) pts.push([pf[0][0], 0.001]);
  pf.forEach((p) => pts.push(p));
  if (open !== 'rear' && open !== 'both' && pf[pf.length - 1][1] > 0.25) pts.push([pf[pf.length - 1][0], 0.001]);
  const v = [];
  pts.forEach((p, i) => { v.push(new THREE.Vector2(Math.max(p[1], 0.001), p[0])); if (i > 0 && i < pts.length - 1) v.push(new THREE.Vector2(Math.max(p[1], 0.001), p[0])); });
  return new THREE.LatheGeometry(v, 64);
}
const featGroup = () => { const g = new THREE.Group(); g.rotation.y = PI + PHI; return g; };  // +X is outward, +Y the axis

/* ── a pen under construction ── */
function Builder() {
  const root = new THREE.Group(); const parts = []; const by = {};
  const add = (id, g, o, tc, r) => {
    const outer = new THREE.Group(); outer.add(g); root.add(outer);
    const p = { id, g: outer, tc, r, host: o.host, lift: o.lift || 0, interior: !!o.interior, label: o.label === undefined ? id : o.label, hot: !!o.hot, dt: 0, dr: 0, off: 0 };
    if (p.interior) outer.visible = false;
    parts.push(p); by[id] = p; return p;
  };
  const api = {
    root, parts, by, L: 120,
    lathe(id, pf, o = {}) {
      const g = new THREE.Group(); let rmx = 0; pf.forEach((q) => { rmx = Math.max(rmx, q[1]); });
      g.add(new THREE.Mesh(latheGeo(pf, o.open), hatchMat(Object.assign({ R: o.threads || o.stripes ? 0 : rmx }, o))));
      if (!o.nohull) g.add(new THREE.Mesh(latheGeo(pf, o.open), hullMat(o)));
      const lm = lineMat(o);
      pf.forEach((p, i) => { if (p[1] > 0.3 && (i === 0 || i === pf.length - 1 || o.rings)) g.add(ring(p[0], p[1] + 0.02, lm)); });
      if (o.bore) g.add(ring(pf[0][0], o.bore, lm));
      let rm = 0; pf.forEach((p) => { rm = Math.max(rm, p[1]); });
      const p = add(id, g, o, (pf[0][0] + pf[pf.length - 1][0]) / 2, rm);
      p.pf = pf; p.mat = g.children[0].material; p.casts = !o.interior;
      // its outline on the plate is the hull of its profile's rings, sixteen points a ring, in order
      // round the ring so footOf can find where the section plane cuts each one
      p.hp = [[g.children[0], pf.flatMap(([t, r]) => Array.from({ length: 16 }, (_, i) => new THREE.Vector3(Math.cos(i * PI / 8) * r, t, Math.sin(i * PI / 8) * r))), 16]];
      return p;
    },
    // a closed solid from the CAD model. pf is its outline, for the shadow, the labels and the timeline,
    // and stands in for the solid until the file has loaded
    solid(id, pf, o = {}) {
      const M = MODEL[id], g = new THREE.Group(), clip = o.row ? CLIP2 : CLIP; let R = 0; pf.forEach((q) => { R = Math.max(R, q[1]); });
      const m = new THREE.Mesh(M ? M.face.clone() : latheGeo(pf), hatchMat(Object.assign({ R, clip, ends: true }, o)));
      g.add(m, new THREE.Mesh(M ? M.hull.clone() : latheGeo(pf), hullMat(Object.assign({ clip }, o))));
      if (M) g.add(new THREE.LineSegments(M.edge.clone(), lineMat(Object.assign({ clip }, o))));
      const p = add(id, g, o, (pf[0][0] + pf[pf.length - 1][0]) / 2, R);
      p.pf = pf; p.mat = m.material; p.casts = true; p.nest = !!o.interior; p.row = o.row || 0;
      p.quiet = !!o.quiet; p.wall = o.wall;   // quiet: only a rim shows on the whole pen, so no label there. wall: where a leader meets its cut face
      p.hp = [[m, pf.flatMap(([t, r]) => Array.from({ length: 16 }, (_, i) => new THREE.Vector3(Math.cos(i * PI / 8) * r, t, Math.sin(i * PI / 8) * r))), 16]];
      if (M && !o.noclip) {
        const k = 1 + parts.length * 0.01, marks = [[THREE.BackSide, THREE.IncrementWrapStencilOp], [THREE.FrontSide, THREE.DecrementWrapStencilOp]].map(([side, op]) => {
          const x = new THREE.Mesh(M.hull.clone(), markMat(side, op, clip)); x.renderOrder = k; g.add(x); return x; });
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(pf[pf.length - 1][0] - pf[0][0] + 1, 2 * R + 1), capMat(o)); sheet.renderOrder = k + 0.005; sheet.frustumCulled = false;
        p.cap = { marks, sheet };
      }
      return p;
    },
    // a curved sheet lying on the feed: the nib
    nib(id, o) {
      const N = 26, M = 14, pos = [], nor = [], idx = [], edge = [], slit = [];
      const d = new THREE.Vector3(-Math.cos(PHI), 0, Math.sin(PHI)), e = new THREE.Vector3(Math.sin(PHI), 0, Math.cos(PHI));
      const rad = (f) => o.R * (0.3 + 0.7 * Math.min(1, f / 0.38));
      const wid = (f) => { let w = f < 0.5 ? Math.pow(Math.sin(f / 0.5 * PI / 2), 0.85) : 1; if (f > 0.82) w *= 1 - (f - 0.82) * 0.9; return o.w * w; };
      const at = (f, s) => { const a = s * wid(f), r = rad(f); const n = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(e, Math.sin(a)); return [n.clone().multiplyScalar(r).setY(o.t0 + f * o.len), n]; };
      for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const [p, n] = at(i / N, j / M * 2 - 1); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
      for (let i = 0; i <= N; i++) edge.push(at(i / N, -1)[0]);
      for (let j = 0; j <= M; j++) edge.push(at(1, j / M * 2 - 1)[0]);
      for (let i = N; i >= 0; i--) edge.push(at(i / N, 1)[0]);
      for (let i = 0; i <= N * 0.53; i++) { const [p, n] = at(i / N, 0); slit.push(p.addScaledVector(n, 0.04)); }
      const g = new THREE.Group();
      const mat = hatchMat({ tone: 0.35, hot: o.hot, noclip: true, washT: o.len * 0.8 });
      g.add(new THREE.Mesh(geo, mat));
      g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(edge), lineMat({ hot: o.hot, noclip: true })));
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(slit), lineMat({ hot: true, noclip: true })));
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), new THREE.MeshBasicMaterial({ color: col(o.hot ? C.ox : C.ink) }));
      tip.position.copy(at(0, 0)[0]); g.add(tip);
      if (o.len > 9) { const [bp, bn] = at(0.53, 0); const h = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), new THREE.MeshBasicMaterial({ color: col(C.ink), side: THREE.DoubleSide })); h.position.copy(bp).addScaledVector(bn, 0.05); h.lookAt(bp.clone().add(bn)); g.add(h); }
      const p = add(id, g, Object.assign({ lift: 5 }, o), o.t0 + o.len / 2, o.R + 1); p.mat = mat; p.nibSpec = o;
      p.mid = [g.children[0], Array.from({ length: 21 }, (_, i) => at(i / 20, 0)[0])];   // the sheet's midline, where its leader lands
      return p;
    },
    // a flat bar on the feature side of the barrel; pivot (optional) lets it swing
    bar(id, t0, t1, r, o = {}) {
      const f = featGroup(), piv = new THREE.Group(); piv.position.set(r, o.pivot === 'rear' ? t1 : t0, 0);
      const geo = new THREE.BoxGeometry(o.thick || 0.8, t1 - t0, o.wide || 2.4);
      const m = new THREE.Mesh(geo, hatchMat({ tone: 0.3, hot: o.hot, noclip: o.noclip }));
      m.position.set((o.thick || 0.8) / 2, (o.pivot === 'rear' ? -1 : 1) * (t1 - t0) / 2, 0);
      const ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat(o)); ed.position.copy(m.position);
      piv.add(m, ed); f.add(piv);
      const p = add(id, f, o, (t0 + t1) / 2, r + 1.5); p.piv = piv; return p;
    },
    crescent(id, t0, t1, r, h, o = {}) {
      const f = featGroup(), s = new THREE.Shape(), c = (t0 + t1) / 2, half = (t1 - t0) / 2;
      s.moveTo(-3, -half);
      for (let i = 0; i <= 24; i++) { const a = i / 24 * PI; s.lineTo(h * Math.sin(a), -half * Math.cos(a)); }
      s.lineTo(-3, half); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: false }); geo.translate(0, 0, -0.65);
      const grp = new THREE.Group(); grp.position.set(r, c, 0);
      grp.add(new THREE.Mesh(geo, hatchMat({ tone: 0.3, hot: o.hot })), new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat(o)));
      f.add(grp); return add(id, f, o, c, r + h);
    },
    slit(id, pf, t0, t1) {
      const f = featGroup(), pts = [];
      for (let i = 0; i <= 12; i++) { const t = t0 + (t1 - t0) * i / 12; pts.push(new THREE.Vector3(rAt(pf, t) + 0.06, t, 0)); }
      f.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat({ hot: true, noclip: true })));
      return add(id, f, { host: 'body', hot: true }, (t0 + t1) / 2, 4);
    },
    // sapphire ink that rises from t0 toward t1; squish follows a pressed sac
    ink(t0, t1, R) {
      const sq = featGroup(), lv = new THREE.Group(); lv.position.y = t0;
      const len = t1 - t0, shell = new THREE.Mesh(latheGeo([[0, R], [len, R]]), inkMat(0.42));
      shell.material.clippingPlanes = CLIP;
      const cutG = new THREE.Group(); cutG.rotation.y = ALPHA - (PI + PHI);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, len), inkMat(0.78)); face.position.y = len / 2; cutG.add(face);
      lv.add(shell, cutG); sq.add(lv);
      const p = add('ink', sq, { interior: true, label: 'ink' }, (t0 + t1) / 2, R); p.lv = lv; p.sq = sq; return p;
    },
    front(s = 18, R = 3.1) {
      api.lathe('feed', [[3, 1.1], [8, 2.4], [s, 2.8]], { tone: 0.95, noclip: true });
      api.nib('nib', { t0: 0, len: s, R, w: 0.36 * PI, host: 'feed' });
    },
    sac(t0, t1, R) {
      const s = api.lathe('sac', [[t0, 1.4], [t0 + 4, R], [t1 - 3, R], [t1, R * 0.55]], { tone: 0.25, interior: true, nohull: true });
      const k = api.ink(t0 + 1.5, t1 - 2, R - 0.45);
      const inner = s.g.children[0], sq = featGroup(); s.g.remove(inner); sq.add(inner); s.g.add(sq); s.sq = sq;
      return [s, k];
    },
  };
  return api;
}

const SEC = [[18, 4.4], [19.5, 4.05], [30, 4.6], [35, 5.0]];
const squish = (b, k) => { b.by.sac.sq.scale.x = 1 - 0.5 * k; b.by.ink.sq.scale.x = 1 - 0.5 * k; };

/* ── the thirteen ── */
const PENS = {
  reed(b) {
    const P = [[0, 0.5], [3, 1.5], [13, 3.8], [64, 4.0], [66, 4.15], [68, 4.0], [128, 4.1], [130, 4.25], [132, 4.1], [188, 4.2]];
    b.L = 188; const p = b.lathe('body', P, { tone: 0.3, rings: true, washT: 16, label: 'reed' }); b.slit('slit', P, 0, 11);
    b.act = (q, s) => { s.charge = sstep(0, 0.25, q) * (1 - 0.8 * sstep(0.35, 1, q)); p.mat.uniforms.uWash.value = s.charge * 1.6; };
  },
  quill(b) {
    const P = [[0, 0.45], [3, 1.2], [12, 2.5], [58, 2.9], [200, 0.9]]; b.L = 204;
    const f = featGroup(), s = new THREE.Shape(), A = 60, B = 204;
    const up = (t) => 2.5 + 15 * Math.pow(Math.sin(PI * Math.min(1, (t - A) / (B - A) * 0.93 + 0.05)), 0.55);
    const dn = (t) => -(2 + 6.5 * Math.pow(Math.sin(PI * Math.min(1, (t - A) / (B - A) * 0.9 + 0.08)), 0.6));
    const out = []; for (let t = A; t <= B; t += 2) out.push([up(t), t]); out.push([0, B + 3]); for (let t = B; t >= A; t -= 2) out.push([dn(t), t]);
    s.moveTo(out[0][0], out[0][1]); out.forEach((o) => s.lineTo(o[0], o[1])); s.closePath();
    const lm = lineMat({ noclip: true }), barbs = [];
    for (let t = A + 1; t < B - 6; t += 1.7) { barbs.push(new THREE.Vector3(0, t, 0), new THREE.Vector3(up(t + 7) - 0.6, t + 7, 0)); if (Math.round(t * 10) % 3 === 0) barbs.push(new THREE.Vector3(0, t, 0), new THREE.Vector3(dn(t + 5) + 0.5, t + 5, 0)); }
    f.add(new THREE.Mesh(new THREE.ShapeGeometry(s), hatchMat({ noclip: true, sheet: true })),
      new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(out.map((o) => new THREE.Vector3(o[0], o[1], 0))), lm),
      new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(barbs), lm));
    const vane = new THREE.Group(); vane.add(f); b.root.add(vane); b.vaneOut = out;
    b.parts.push(b.by.vane = { id: 'vane', g: vane, tc: 150, r: 16, host: 'body', lift: 0, label: 'vane', dt: 0, dr: 0, off: 0 });
    const p = b.lathe('body', P, { tone: 0.25, washT: 14, label: 'shaft' }); b.slit('slit', P, 0, 9);
    b.act = (q, s) => { s.charge = sstep(0, 0.25, q) * (1 - 0.8 * sstep(0.35, 1, q)); p.mat.uniforms.uWash.value = s.charge * 1.6; };
  },
  dip(b) {
    b.L = 172; b.lathe('holder', [[32, 4.3], [60, 5], [120, 3.6], [172, 2]], { tone: 0.35 });
    b.lathe('ferrule', [[24, 4], [26, 4.05], [30, 4.05], [32, 4]], { rings: true });
    const n = b.nib('nib', { t0: 0, len: 24, R: 3.5, w: 0.3 * PI, hot: true, host: 'ferrule', label: 'steelnib' });
    b.act = (q, s) => { s.charge = sstep(0, 0.25, q) * (1 - 0.8 * sstep(0.35, 1, q)); n.mat.uniforms.uWash.value = s.charge * 1.6; };
  },
  eyedropper(b) {
    b.L = 124; const br = b.lathe('barrel', [[42, 5.2], [116, 5.2], [121, 4.8], [124, 3.6]], { tone: 0.85, open: 'front', hot: true });
    b.lathe('threads', [[33, 3.7], [40, 3.7]], { threads: true, hot: true, label: null, host: 'section' });
    b.lathe('section', [[18, 4.3], [19.5, 4], [30, 4.5], [33, 4.7]], { tone: 0.85 }); b.front();
    const k = b.ink(44, 120, 4.6); k.host = 'barrel';
    b.act = (q, s) => { br.dt = 24 * press(q); if (q > 0.3) s.level = Math.max(s.level, sstep(0.3, 0.62, q)); };
  },
  crescent(b) {
    b.L = 126; b.lathe('barrel', [[35, 5.5], [108, 5.5], [122, 4.2], [126, 3.2]], { tone: 0.85 });
    b.lathe('ring', [[70.2, 5.95], [73.8, 5.95]], { host: 'barrel', label: 'lockring' });
    const c = b.crescent('crescent', 59, 85, 5.3, 5, { hot: true, host: 'barrel', lift: 9 });
    b.lathe('section', SEC, { tone: 0.85 }); b.front();
    const [sc, k] = b.sac(37, 104, 4.1); sc.host = k.host = 'barrel';
    const bar = b.bar('bar', 56, 88, 4.25, { interior: true, host: 'barrel', label: 'bar' });
    b.act = (q, s) => { const k2 = press(q); c.dr = bar.dr = -3.2 * k2; squish(b, k2); if (q > 0.55) s.level = Math.max(s.level, sstep(0.6, 0.95, q)); };
  },
  lever(b) {
    b.L = 120.5; b.lathe('barrel', [[35, 5.6], [119, 5.6], [120.5, 5.1]], { tone: 0.85 });
    const l = b.bar('lever', 62, 90, 5.62, { hot: true, host: 'barrel', pivot: 'rear', lift: 6, wide: 2.1 });
    b.lathe('section', SEC, { tone: 0.85 }); b.front();
    const [sc, k] = b.sac(37, 112, 4.2); sc.host = k.host = 'barrel';
    const bar = b.bar('bar', 50, 100, 4.35, { interior: true, host: 'barrel', label: 'bar' });
    b.act = (q, s) => { const k2 = press(q); l.piv.rotation.z = 1.05 * k2; bar.dr = -3.2 * k2; squish(b, k2); if (q > 0.55) s.level = Math.max(s.level, sstep(0.6, 0.95, q)); };
  },
  button(b) {
    b.L = 119; const bt = b.lathe('button', [[112, 2.5], [118, 2.5], [119.2, 1.8]], { hot: true });
    b.lathe('threads', [[108, 4.6], [112, 4.6]], { threads: true, host: 'barrel', label: null });
    b.lathe('barrel', [[35, 5.9], [108, 5.9]], { tone: 0.85 }); b.lathe('section', SEC, { tone: 0.85 }); b.front();
    const [sc, k] = b.sac(37, 100, 4.4); sc.host = k.host = 'barrel';
    const bar = b.bar('bar', 44, 112, 4.55, { interior: true, host: 'barrel', label: 'bar' });
    b.act = (q, s) => { const k2 = press(q); bt.dt = -3.6 * k2; bar.dr = -3 * k2; squish(b, k2); if (q > 0.55) s.level = Math.max(s.level, sstep(0.6, 0.95, q)); };
  },
  piston(b) {
    b.L = 111.5; b.dur = 9;
    const T = 22, BACK = 4, TURNS = 5, INK = [35, 59];   // the cork's travel, how far the knob backs out, the ink chamber
    const nb = b.solid('nib', [[0, 0.3], [5, 1.2], [13.5, 2.9], [26, 2.9]], { tone: 0.3, noclip: true, lift: 7, host: 'feed' });
    nb.nibSpec = { t0: 0, len: 18, R: 3.1 }; nb.casts = false;
    nb.mid = [nb.g.children[0].children[0], Array.from({ length: 21 }, (_, i) => { const t = i * 0.9, r = rAt([[0, 2.2], [5, 2.72], [10, 2.98], [14, 3.06]], t); return new THREE.Vector3(-Math.cos(PHI) * r, t, Math.sin(PHI) * r); })];
    b.solid('feed', [[2.5, 1], [11.5, 2.76], [36.4, 2.76]], { tone: 0.8, noclip: true });
    b.solid('socket', [[18, 3.68], [35, 3.68]], { tone: 0.6, lean: -1 });
    b.solid('barrel', [[18, 4.7], [19, 5], [23, 4.55], [33, 5.1], [40.5, 5.1], [41, 5.5], [97, 5.5]], { tone: 0.3, label: 'gripbarrel' });
    const win = b.lathe('window', [[41.2, 5.53], [53, 5.53]], { wash: true, washE: 0.985, open: 'both', nohull: true, host: 'barrel' }); win.casts = false;
    b.solid('sleeve', [[53, 5.8], [53.4, 6], [97, 6]], { tone: 0.55, lean: -1 });
    const rod = b.solid('rod', [[59, 4], [65, 4.2], [66, 3.25], [102, 3.25]], { tone: 0.35, hot: true, interior: true, row: 1, lean: -1 });
    b.solid('seal', [[60, 4.5], [64, 4.5]], { tone: 0.15, hot: true, interior: true, row: 1, host: 'rod' });
    b.solid('guide', [[76, 4.4], [87.5, 4.4], [88, 5.05], [97, 5.05], [97, 6], [98.5, 6], [98.6, 4.4], [104.4, 4.2]], { tone: 0.4, hot: true, row: 1, quiet: true, wall: [78, 95, 3.9] });
    const kn = b.solid('knob', [[98.7, 5.8], [99, 6], [102, 6], [108.5, 5.75], [111.5, 3.2]], { tone: 0.55, hot: true, row: 1, lean: -1 });
    const sp = b.solid('spindle', [[71, 1.7], [71.6, 2.3], [105, 2.3]], { tone: 0.25, hot: true, interior: true, noclip: true, row: 1, host: 'knob' });
    const k = b.ink(INK[0], INK[1], 4.44); k.host = 'barrel'; k.whole = true;
    // Apart, the pen lies in two rows: what the hand holds, and in front of it the mechanism that was
    // new. Each entry is how far the part slides along the pen.
    b.layout = { nib: -45, feed: -45, socket: -21, barrel: 2, window: 2, ink: 2, sleeve: 51, rod: -49, seal: -49, guide: -15, knob: 26, spindle: 26 }; b.rowGap = 30;
    b.rank = ['feed', 'socket', 'barrel', 'sleeve', 'guide', 'rod', 'knob'];
    // One turn of the knob: the steep thread sends the rod 5.2 mm forward while the shallow one backs the
    // knob, and the spindle with it, 0.8 mm out. The cork moves the difference, 4.4 mm.
    b.rest = (s) => {
      const out = 1 - (b.q === undefined ? 1 : b.q);
      rod.dt = -T * out; kn.dt = BACK * out; kn.g.children[0].rotation.y = sp.g.children[0].rotation.y = TURNS * 2 * PI * out;
      b.front = (INK[1] - T * out - INK[0]) / (INK[1] - INK[0]);
      win.mat.uniforms.uWashT.value = INK[0] + (INK[1] - INK[0]) * s.level; win.mat.uniforms.uWash.value = 1 - sstep(0.1, 0.5, s.ex);
    };
    b.act = (q, s) => { b.q = 1 - press(q); b.rest(s); s.level = q < 0.45 ? Math.min(s.level, b.front) : Math.max(s.level, b.front); };
  },
  vacumatic(b) {
    b.L = 122; const pl = b.lathe('plunger', [[112, 1.6], [122, 1.6]], { hot: true });
    b.lathe('threads', [[108, 3.6], [112, 3.6]], { threads: true, host: 'barrel', label: null });
    b.lathe('barrel', [[34, 5], [52, 6.1], [92, 6.1], [108, 4.6]], { stripes: true });
    b.lathe('section', [[18, 4.3], [19.5, 4], [34, 4.9]], { tone: 0.85 }); b.front();
    const k = b.ink(34, 100, 4.3); k.host = 'barrel';
    b.lathe('diaphragm', [[100, 4.4], [106, 2.2], [112, 1.5]], { interior: true, hot: true, host: 'barrel', nohull: true });
    b.act = (q, s) => { pl.dt = -5 * Math.abs(Math.sin(3 * PI * q)) * (q < 1 ? 1 : 0); s.level = Math.max(s.level, sstep(0.05, 0.95, q)); };
  },
  hooded(b) {
    b.L = 125; b.lathe('barrel', [[39.5, 5.7], [98, 5.7], [120, 3.8], [125, 2.6]], { tone: 0.5 });
    b.lathe('clutch', [[38, 5.9], [39.5, 5.9]], { host: 'barrel', label: null });
    b.lathe('collector', [[5, 1.6], [20, 3.3], [37, 3.5]], { tone: 0.95, noclip: true });
    b.nib('nib', { t0: 0, len: 20, R: 2.2, w: 0.3 * PI, host: 'collector', lift: 0 });
    const h = b.lathe('hood', [[2.6, 1.15], [6, 2.3], [20, 4.5], [38, 5.6]], { tone: 0.5, hot: true, open: 'both' });
    const [sc, k] = b.sac(44, 112, 4.2); sc.host = k.host = 'barrel';
    b.rank = ['collector', 'hood', 'barrel'];
    b.act = (q) => { h.dt = -26 * press(q); };
  },
  snorkel(b) {
    const B = [[32, 5], [98, 5.1], [106, 4.7], [120, 3.6], [124, 2.6]]; b.L = 124;
    b.lathe('barrel', B, { tone: 0.6, rings: true }); b.lathe('section', [[14, 3.5], [15.2, 3.3], [32, 4.9]], { tone: 0.85 });
    b.lathe('feed', [[4, 1.2], [14, 2.6]], { tone: 0.95, noclip: true });
    const tu = b.lathe('tube', [[2, 0.75], [20, 0.75]], { hot: true, host: 'feed', noclip: true });
    b.nib('nib', { t0: 0, len: 14, R: 2.8, w: 0.36 * PI, host: 'feed' });
    const [sc, k] = b.sac(40, 100, 3.6); sc.host = k.host = 'barrel';
    b.act = (q, s) => { tu.dt = -12 * press(q); squish(b, press(q) * sstep(0.2, 0.4, q) * (1 - sstep(0.45, 0.6, q))); if (q > 0.45) s.level = Math.max(s.level, sstep(0.45, 0.62, q)); };
  },
  cartridge(b) {
    b.L = 132; const br = b.lathe('barrel', [[36, 5.3], [114, 5.3], [128, 3.9], [132, 2.8]], { tone: 0.5, open: 'front' });
    const ct = b.lathe('cartridge', [[36, 2.4], [39, 3.2], [82, 3.2], [84, 2.5]], { hot: true, wash: true });
    b.lathe('section', [[18, 4.3], [19.5, 4], [33, 4.9], [36, 5.2]], { tone: 0.85, open: 'rear' }); b.front();
    const k = b.ink(39, 82, 2.8); k.host = 'cartridge';
    b.rank = ['feed', 'section', 'cartridge', 'barrel'];
    b.act = (q, s) => { const k2 = press(q); br.dt = 34 * k2; ct.dt = 20 * sstep(0.2, 0.45, q) * (1 - sstep(0.55, 0.8, q)); if (q > 0.5) s.level = 1; };
  },
  capless(b) {
    const B = [[5, 2.3], [9, 3.9], [36, 5.7], [66, 6], [70, 6], [122, 5.5], [134, 4.6], [136, 3.6]]; b.L = 136;
    const u = b.lathe('unit', [[9, 1.7], [60, 2.4], [64, 3]], { interior: true, tone: 0.5, noclip: true, label: null });
    const n = b.nib('nib', { t0: 0, len: 10, R: 1.9, w: 0.34 * PI, hot: true, lift: 0 });
    b.lathe('barrel', B, { tone: 0.55, open: 'front' }); b.by.barrel.g.children[0].add(ring(70, 6.02, lineMat()));
    b.bar('clip', 14, 46, 5.6, { hot: true, host: 'barrel', lift: 6, wide: 2.6 });
    const k = b.ink(66, 118, 3.4); k.host = 'barrel';
    b.rank = ['nib', 'barrel'];
    b.act = (q) => { n.dt = u.dt = 13 * press(q); };
  },
};

const LABELS = {
  nib: ['nib', 'ペン先'], feed: ['feed', 'ペン芯'], section: ['section', '首軸'], barrel: ['barrel', '胴軸'], sac: ['sac', 'インクサック'],
  bar: ['pressure bar', '押さえ板'], lever: ['lever', 'レバー'], crescent: ['crescent', 'クレセント'], lockring: ['lock ring', 'ロックリング'],
  button: ['button', 'ボタン'], knob: ['piston knob', '尾栓'], window: ['ink window', 'インク窓'], piston: ['piston', 'ピストン'],
  plunger: ['plunger', 'プランジャー'], diaphragm: ['diaphragm', 'ダイヤフラム'], hood: ['hood', 'フード'], collector: ['collector', 'コレクター'],
  gripbarrel: ['grip and barrel', '首軸と胴軸'], sleeve: ['sleeve', '外筒'], socket: ['nib socket', 'ペン先ソケット'],
  rod: ['piston rod', 'ピストンロッド'], seal: ['cork seal', 'コルク栓'], guide: ['piston guide', 'ピストンガイド'], spindle: ['spindle', 'スピンドル'],
  tube: ['snorkel tube', 'スノーケル管'], cartridge: ['cartridge', 'カートリッジ'], clip: ['clip', 'クリップ'], slit: ['slit', '切り割り'],
  vane: ['vane', '羽弁'], shaft: ['shaft', '羽軸'], reed: ['reed', '葦'], ferrule: ['ferrule', '口金'], holder: ['holder', 'ペン軸'],
  steelnib: ['steel nib', '鋼のペン先'], ink: ['ink', 'インク'],
};

/* ── scene ── */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true }); }
catch (e) { stage.classList.add('pt-nogl'); $('#pt-list').open = true; throw e; }
// the list stands open in the page, so that it is read without JavaScript or when three.js cannot load; the plate is here, so fold it
$('#pt-list').open = false;
renderer.localClippingEnabled = true;
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
const lay = new THREE.Group(); lay.rotation.z = -PI / 2;         // the pen's axis becomes world X, nib toward -X
const turn = new THREE.Group(); lay.add(turn); scene.add(lay);

const shadows = new THREE.Group(); scene.add(shadows, caps);

const S = { i: 0, pen: null, asm: 1, ex: 0, exT: 0, sec: 0, secT: 0, act: -1, level: 0.22, charge: 0,
  az: -0.35, el: 0.56, zoom: 1, focus: 0, vAz: -0.35, vEl: 0.56, vZoom: 1, vFocus: 0, roll: 0.25, px: 4, w: 1, h: 1, idleAt: 0, play: false, playAt: 0, t0: performance.now() };
const items = [...document.querySelectorAll('#pt-plates li')];
const OWN_TEXT = ['#pt-cap', '#pt-scale', '#pt-key', '.pt-view .pt-hint'].map((q) => $(q)).filter(Boolean);
const labelBox = $('#pt-labels'), leads = $('#pt-leads'), scaleSvg = $('#pt-scale svg'), scaleTxt = $('#pt-scale span');

function build(i, keep) {
  const was = keep && { asm: S.asm, act: S.act, level: S.level };
  if (S.pen) { turn.remove(S.pen.root); S.pen.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
  const b = Builder(); PENS[items[i].dataset.pen](b);
  b.root.position.y = -b.L / 2; turn.add(b.root);
  let G = 0; b.parts.forEach((p) => { if (p.casts) G = Math.max(G, p.r); }); b.G = G + 0.5;
  shadows.clear(); shadows.add(shadowMesh); shadowKey = '';
  caps.children.slice().forEach((o) => { caps.remove(o); o.geometry.dispose(); o.material.dispose(); });
  b.parts.forEach((p) => { if (p.cap) caps.add(p.cap.sheet); });
  const ext = b.parts.filter((p) => !p.host && !p.interior).sort((x, y) => x.tc - y.tc);
  const order = b.rank || ext.map((p) => p.id);
  order.forEach((id, k) => { b.by[id].rank = k - (order.length - 1) / 2; b.by[id].seq = k; });
  b.n = order.length;
  labelBox.textContent = ''; leads.textContent = '';
  b.parts.forEach((p) => {
    if (!p.label || !LABELS[p.label]) return;
    const d = document.createElement('div'); d.className = 'pt-lab' + (p.hot ? ' hot' : '');
    d.innerHTML = '<span class="only-en"></span><span class="only-ja" lang="ja"></span>';
    d.children[0].textContent = LABELS[p.label][0]; d.children[1].textContent = LABELS[p.label][1];
    labelBox.appendChild(d); p.el = d; p.li = labelBox.children.length - 1;
    p.ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); if (p.hot) p.ln.setAttribute('class', 'hot'); leads.appendChild(p.ln);
  });
  // every other part's outline comes from its own vertices, thinned to about 120 an object
  b.parts.forEach((p) => {
    if (p.hp) return;
    p.hp = [];
    p.g.traverse((o) => {
      const pos = o.geometry && o.geometry.attributes.position; if (!pos) return;
      const st = Math.ceil(pos.count / 120), pts = [];
      for (let k = 0; k < pos.count; k += st) pts.push(new THREE.Vector3().fromBufferAttribute(pos, k));
      p.hp.push([o, pts]);
    });
  });
  S.pen = b; S.i = i; S.asm = REDUCED ? 1 : 0; S.act = -1; S.level = 0.22; S.charge = 0; Object.assign(S, was);
}

/* ── frame ── */
const v3 = new THREE.Vector3(), v3b = new THREE.Vector3(), capX = new THREE.Vector3(1, 0, 0);   // the pen's axis on the page
const toScreen = (v) => { v.project(cam); return [(v.x * 0.5 + 0.5) * S.w, (-v.y * 0.5 + 0.5) * S.h]; };
// A part's footprint on the plate: the convex hull (monotone chain) of its drawing, projected.
// Cut open, the section plane takes away the near half of a clipped part, so points on the cut
// side are left out and each ring adds the two points where the plane crosses it: counting the
// whole ring put the cartridge's "ink" leader on the shadow below the pen (2026-12-03).
const v3c = new THREE.Vector3(), v3d = new THREE.Vector3();
function footOf(p) {
  const s = [];
  p.hp.forEach(([o, pts, ring]) => {
    if (!o.visible) return;
    const cut = o.material && o.material.clippingPlanes && o.material.clippingPlanes[0], n = ring || 1;
    for (let r0 = 0; r0 < pts.length; r0 += n) for (let k = 0; k < n && r0 + k < pts.length; k++) {
      const a = v3c.copy(pts[r0 + k]).applyMatrix4(o.matrixWorld), da = cut ? cut.distanceToPoint(a) : 1;
      if (n > 1 && cut) {
        const z = v3d.copy(pts[r0 + (k + 1) % n]).applyMatrix4(o.matrixWorld), dz = cut.distanceToPoint(z);
        if ((da < 0) !== (dz < 0)) s.push(toScreen(z.sub(a).multiplyScalar(da / (da - dz)).add(a).clone()));
      }
      if (da >= 0) s.push(toScreen(a));
    }
  });
  p.raw = s;   // the projected points themselves, for what shows of a part inside another
  return hullOf(s);
}
function hullOf(pts) {
  if (pts.length < 3) return pts;
  const s = pts.slice().sort((a, z) => a[0] - z[0] || a[1] - z[1]);
  const cross = (o, a, z) => (a[0] - o[0]) * (z[1] - o[1]) - (a[1] - o[1]) * (z[0] - o[0]);
  const lo = [], hi = [];
  for (const q of s) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let k = s.length - 1; k >= 0; k--) { const q = s[k]; while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  lo.pop(); hi.pop(); return lo.concat(hi);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (S.last || now)) / 1000); S.last = now;
  const b = S.pen; if (!b) return;
  const k = 1 - Math.pow(0.001, dt);
  S.asm = Math.min(1, S.asm + dt / 1.5);
  S.ex += (S.exT - S.ex) * k; S.sec += (S.secT - S.sec) * k;
  S.az += (S.vAz - S.az) * k * 0.8; S.el += (S.vEl - S.el) * k * 0.8; S.zoom += (S.vZoom - S.zoom) * k * 0.8; S.focus += (S.vFocus - S.focus) * k * 0.8;

  // the mechanism
  b.parts.forEach((p) => { p.dt = 0; p.dr = 0; });
  if (S.act >= 0) { S.act = Math.min(1, S.act + dt / (b.dur || 4.2)); b.act(S.act, S); if (S.act >= 1) { S.act = -1; setActing(false); if (b.by.sac) squish(b, 0); } }
  if (b.rest) b.rest(S);
  if (b.by.ink) b.by.ink.lv.scale.y = Math.max(0.001, S.level);

  // idle: the pen turns a little in the hand
  const idle = REDUCED || S.drag || now < S.idleAt ? 0 : 1;
  S.idle = (S.idle || 0) + (idle - (S.idle || 0)) * k * 0.3;
  const tt = (now - S.t0) / 1000;
  turn.rotation.y = 0.3 * Math.sin(tt * 0.5) * S.idle;

  // explode, assemble, mechanism offsets
  const gap = Math.min(15, 78 / Math.max(1, b.n - 1));
  const posOf = (p) => {
    const h = p.host ? b.by[p.host] : p;
    const prog = clamp(S.asm * 1.7 - (h.seq || 0) * 0.7 / b.n, 0, 1);
    const e = Math.max(S.ex, (1 - ease(prog)) * 2.4);
    p.g.visible = prog > 0 && (!p.interior || S.sec > 0.02 || (p.nest && S.ex > 0.02)) && !(p.whole && S.ex > 0.3);
    const lay = b.layout && Math.min(1, e);
    p.off = (b.layout ? b.layout[p.id] * lay : (h.rank || 0) * gap * e) + (p.host ? h.dt : 0) + p.dt;
    p.lifted = p.lift * Math.max(S.ex, (1 - ease(clamp(prog * 1.5 - 0.5, 0, 1))) * 2) + p.dr;
    // a second row stays where it lies on the page, however the pen turns above it
    p.z = p.row && S.ex > 0 ? b.rowGap * S.ex : 0;
    p.g.position.set(-Math.cos(PHI) * p.lifted - Math.sin(turn.rotation.y) * p.z, p.off, Math.sin(PHI) * p.lifted + Math.cos(turn.rotation.y) * p.z);
  };
  b.parts.forEach(posOf);
  castShadow(b);

  // camera
  const ce = Math.cos(S.el), dir = v3.set(Math.sin(S.az) * ce, Math.sin(S.el), Math.cos(S.az) * ce);
  const fx = -b.L / 2 * S.focus;
  cam.position.set(fx, 0, 0).addScaledVector(dir, 600); cam.up.set(0, 1, 0); cam.lookAt(fx, 0, 0); cam.rotateZ(-S.roll * (1 - 0.6 * S.focus));
  cam.translateX(-S.cx * (1 - S.focus)); cam.translateY(S.cy * (1 - S.focus) - (b.rowGap ? b.rowGap * 0.5 * S.ex * Math.sin(S.el) : 0));
  cam.zoom = S.zoom; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const pxmm = S.px * S.zoom;
  // the engraving keeps its own fineness at any zoom: hatch and outline are set in screen px, and
  // their floors sit a quarter of the way down (at 1.05 mm the nib view's hatch swelled into bands)
  SH.pitch.value = Math.max(1.05 / 4, 4.4 / pxmm); SH.hull.value = Math.max(0.03, 1.05 / pxmm);

  // the section plane rides with the pen
  scene.updateMatrixWorld();
  const m = v3b.set(Math.sin(ALPHA), 0, Math.cos(ALPHA)).transformDirection(turn.matrixWorld);
  plane.normal.copy(m).negate(); plane.constant = S.sec > 0.995 ? 0 : (1 - ease(S.sec)) * 9 + (S.sec < 0.01 ? 1e4 : 0);

  if (b.rowGap) { plane2.normal.copy(plane.normal); plane2.constant = plane.constant - plane.normal.z * b.rowGap * S.ex; }
  const cut = S.sec > 0.02;
  b.parts.forEach((p) => {
    if (!p.cap) return;
    const on = cut && p.g.visible, o = p.cap.sheet; o.visible = on; p.cap.marks.forEach((x) => { x.visible = on; });
    if (!on) return;
    // the sheet lies in the section plane, as long as its part and centred on it
    const pl = p.row ? plane2 : plane; o.position.set(0, (p.pf[0][0] + p.pf[p.pf.length - 1][0]) / 2, 0).applyMatrix4(p.g.matrixWorld);
    pl.projectPoint(o.position, o.position); o.matrix.makeBasis(capX, v3c.crossVectors(m, capX), m); o.quaternion.setFromRotationMatrix(o.matrix); o.updateMatrixWorld();
  });

  renderer.render(scene, cam);

  // direct labels, set off perpendicular to the axis
  const a0 = toScreen(v3.set(0, 0, 0).applyMatrix4(b.root.matrixWorld)), a1 = toScreen(v3.set(0, 100, 0).applyMatrix4(b.root.matrixWorld));
  let sx = a1[0] - a0[0], sy = a1[1] - a0[1]; const sl = Math.hypot(sx, sy) || 1; sx /= sl; sy /= sl;
  let nx = -sy, ny = sx; if (ny > 0) { nx = -nx; ny = -ny; }
  // labels are measured before any is moved, so reading their size forces no layout mid-frame
  b.parts.forEach((p) => { if (p.el) { p.lw = p.el.offsetWidth; p.lh = p.el.offsetHeight; } });
  // Every part's footprint is the hull of its drawing on the plate. A leader reads as pointing at
  // whatever it touches, so it starts on its own part, where a line from the part's middle to
  // the label leaves it, and runs across no other part except those its own sits in or on (the
  // ink in the barrel). On 2026-12-03 the exploded eyedropper printed "feed" against the nib, and
  // two parts at one station printed as one word, "pistonink" (tests/teardown-labels.spec.ts).
  // A label is set off perpendicular to the pen, clear of its part. Where that spot is taken (a
  // label or the plate's own text is there, a leader runs through it, a drawing is under it) or
  // falls outside the plate, it goes further out, then slides along the pen, then tries the far
  // side, and takes the nearest clear spot. A label keeps the spot it had while that stays clear,
  // so it does not jump as the pen moves.
  const boxes = [], segs = [], M = 3;
  const crosses = (x0, y0, x1, y1, o) => {   // does the segment cross the box (Liang-Barsky)
    let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
    for (const [pp, qq] of [[-dx, x0 - o[0]], [dx, o[2] - x0], [-dy, y0 - o[1]], [dy, o[3] - y0]]) {
      if (pp === 0) { if (qq < 0) return false; continue; }
      const r = qq / pp;
      if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return true;
  };
  // the stretch [tE, tL] of the segment inside a part's footprint, or null (Cyrus-Beck)
  const clip = ([x0, y0, x1, y1], o) => {
    const f = o.foot, c = o.fc, dx = x1 - x0, dy = y1 - y0; let tE = 0, tL = 1;
    for (let i = 0; i < f.length; i++) {
      const a = f[i], z = f[(i + 1) % f.length];
      let ex = z[1] - a[1], ey = a[0] - z[0]; if (ex * (c[0] - a[0]) + ey * (c[1] - a[1]) > 0) { ex = -ex; ey = -ey; }
      const num = ex * (x0 - a[0]) + ey * (y0 - a[1]), den = ex * dx + ey * dy;
      if (den === 0) { if (num > 0) return null; continue; }
      const t = -num / den; if (den < 0) tE = Math.max(tE, t); else tL = Math.min(tL, t);
      if (tE > tL) return null;
    }
    return [tE, tL];
  };
  const pierce = (l, o) => { const t = clip(l, o); return t ? (t[1] - t[0]) * Math.hypot(l[2] - l[0], l[3] - l[1]) : 0; };
  const within = (pt, o) => !!clip([pt[0], pt[1], pt[0], pt[1] + 0.001], o);
  const onInk = (q, o) => [[q[0], q[1], q[2], q[1]], [q[2], q[1], q[2], q[3]], [q[2], q[3], q[0], q[3]], [q[0], q[3], q[0], q[1]]].some((e) => clip(e, o))
    || (o.fc[0] > q[0] && o.fc[0] < q[2] && o.fc[1] > q[1] && o.fc[1] < q[3]);
  // the plate's own text is in the way too: its caption, its scale bar, its key, the drag hint
  const cr = canvas.getBoundingClientRect();
  const own = OWN_TEXT.flatMap((el) => {
    const r = el.getBoundingClientRect();
    return r.width && r.height && +getComputedStyle(el).opacity > 0.05 ? [[r.left - cr.left, r.top - cr.top, r.right - cr.left, r.bottom - cr.top]] : [];
  });
  const over = (q, o) => q[0] < o[2] && o[0] < q[2] && q[1] < o[3] && o[1] < q[3];
  const inside = (q) => q[0] >= M && q[1] >= M && q[2] <= S.w - M && q[3] <= S.h - M;
  const apart = (q) => !boxes.some((o) => over(q, o)) && !own.some((o) => over(q, o));
  const unlined = (q, l) => !segs.some((g) => crosses(...g, q)) && !boxes.some((o) => crosses(...l, o)) && !own.some((o) => crosses(...l, o));
  const SLOTS = [];
  for (const far of [0, 1]) for (let k = 0; k < 6; k++) for (const t of [0, 1, -1, 2, -2]) SLOTS.push({ far, k, t, cost: k + Math.abs(t) * 0.6 + far * 1.5 });
  SLOTS.sort((a, z) => a.cost - z.cost);
  const shows = (p) => p.el && p.g.visible && S.asm > 0.9 && (p.hot && !p.interior && !p.quiet || (p.quiet && S.sec > 0.5) || S.ex > 0.3 || (p.interior && S.sec > 0.5));
  const labelled = b.parts.some(shows);
  const centre = (p) => { if (p.foot && p.foot.length > 2) { let x = 0, y = 0; p.foot.forEach((v) => { x += v[0]; y += v[1]; }); p.fc = [x / p.foot.length, y / p.foot.length]; } else p.foot = null; };
  b.parts.forEach((p) => { p.foot = labelled && p.g.visible ? footOf(p) : null; centre(p); });
  // A part inside a wider one shows only where it comes out of it, unless the section has cut
  // that one open: the cartridge in a whole barrel is its end and nothing more. Labelled by its
  // full length, "cartridge" pointed at the barrel (2026-12-03).
  const open = S.sec > 0.5, whole = b.parts.filter((p) => p.foot);
  const shown = whole.map((p) => {
    if (p.host) return p.raw;   // a feature on its host's surface (the slit, the lever) is outside it
    const over = whole.filter((q) => q !== p && q.pf && q.r > p.r && within(p.fc, q) && !(open && q.mat.clippingPlanes.length));
    return over.length ? p.raw.filter((v) => !over.some((q) => within(v, q))) : p.raw;
  });
  whole.forEach((p, i) => {
    p.foot = hullOf(shown[i]); centre(p);
    p.midS = p.wall && p.cap && open ? Array.from({ length: 12 }, (_, k) => toScreen(p.cap.sheet.localToWorld(v3c.set(p.wall[0] + (p.wall[1] - p.wall[0]) * k / 11 - (p.pf[0][0] + p.pf[p.pf.length - 1][0]) / 2, p.wall[2], 0.05)).clone()))
      : p.mid && p.mid[1].map((q) => toScreen(v3c.copy(q).applyMatrix4(p.mid[0].matrixWorld)));
  });
  const feet = b.parts.filter((p) => p.foot);
  let n = 0;
  b.parts.forEach((p) => {
    if (!p.el) return;
    const hide = () => { p.el.style.opacity = 0; p.ln.style.opacity = 0; };
    if (!shows(p) || !p.foot) return hide();
    const C = p.fc, side0 = p.interior ? -1 : p.hot ? 1 : (n++ % 2 ? 1 : -1);
    // a part whose middle is off the plate (close in on the nib, the knob is out of frame) gets none
    if (C[0] < 0 || C[1] < 0 || C[0] > S.w || C[1] > S.h) return hide();
    const into = feet.filter((o) => o !== p && within(C, o)), others = feet.filter((o) => o !== p && !into.includes(o));
    // how far the part, with whatever it sits in, reaches out from its middle on that side
    const reach = (d) => { let m = 0; [p, ...into].forEach((o) => o.foot.forEach((v) => { m = Math.max(m, ((v[0] - C[0]) * nx + (v[1] - C[1]) * ny) * d); })); return m; };
    const base = pxmm + (p.hot ? 34 : 20);
    const place = (sl) => {
      const side = sl.far ? -side0 : side0, r1 = reach(side) + base + sl.k * p.lh * 0.8, a = sl.t * (p.lw / 2 + 12);
      const x1 = C[0] + nx * side * r1 + sx * a, y1 = C[1] + ny * side * r1 + sy * a;
      // The leader goes just into the part, onto its outline rather than the paper beside it. A
      // nib is a curved sheet whose hull bridges its hollow, so its leader starts on the sheet's
      // own midline instead: from the hull, the capless's leader started on the barrel's cream.
      const len = Math.hypot(x1 - C[0], y1 - C[1]) || 1, edge = (clip([C[0], C[1], x1, y1], p) || [0, 0])[1] * len;
      const e = Math.max(0, edge - Math.min(3, edge * 0.25)) / len;
      let s0 = [C[0] + (x1 - C[0]) * e, C[1] + (y1 - C[1]) * e];
      if (p.midS) { let bd = Infinity; for (const v of p.midS) { const d = (v[0] - s0[0]) ** 2 + (v[1] - s0[1]) ** 2; if (d < bd) { bd = d; s0 = v; } } }
      const top = side > 0 ? y1 - p.lh : y1;
      return { side, l: [s0[0], s0[1], x1, y1], q: [x1 - p.lw / 2, top, x1 + p.lw / 2, top + p.lh] };
    };
    // first choice: clear of everything; then a leader may cross a label; then the label may sit
    // on its own part's drawing. Never on another part, never across one: a label with nowhere
    // to go is left off.
    const tries = [SLOTS[0], ...(p.slot ? [p.slot] : []), ...SLOTS];
    let slot = null, second = null, third = null;
    for (const t of tries) {
      const g = place(t);
      if (!inside(g.q) || !apart(g.q) || others.some((o) => pierce(g.l, o) > 2)) continue;
      const bare = !feet.some((o) => onInk(g.q, o));
      if (bare && unlined(g.q, g.l)) { slot = t; break; }
      if (bare) second = second || t;
      else if (!others.some((o) => onInk(g.q, o))) third = third || t;
    }
    // with this many parts on a phone, a label that would cross another is left off too
    if (!(b.layout && S.w < 600)) slot = slot || second || third;
    if (!slot) return hide();
    p.el.style.opacity = 1; p.ln.style.opacity = 1;
    p.slot = slot; const o = place(slot);
    boxes.push(o.q); segs.push(o.l);
    const [x0, y0, x1, y1] = o.l;
    p.ln.setAttribute('x1', x0); p.ln.setAttribute('y1', y0); p.ln.setAttribute('x2', x1); p.ln.setAttribute('y2', y1);
    p.el.style.transform = `translate(${x1}px,${y1}px) translate(-50%,${o.side > 0 ? '-100%' : '0'})`;
  });
  // the footprints, for tests/teardown-labels.spec.ts to check each leader against; the test
  // also lifts the shadows (ptShade) to see that each leader starts on its part's own ink
  stage.ptFeet = b.parts.filter((p) => p.foot && p.foot.length > 2).map((p) => ({ id: p.id, lab: p.el ? p.li : -1, foot: p.foot }));
  if (!stage.ptShade) stage.ptShade = (on) => { shadows.visible = on; };
  // the scale bar: a round length along the pen's axis, at whatever the view makes of it
  const per = sl / 100, unit = [100, 50, 20, 10].find((u) => u * per <= Math.min(640, S.w * 0.42)) || 10, key = unit + ':' + Math.round(unit * per);
  if (key !== S.scaleKey) { S.scaleKey = key; const W = unit * per; let d = `M.5 9V1M.5 9H${W}`;
    for (let i = 1; i <= 10; i++) d += `M${(W * i / 10).toFixed(1)} 9V${i % 5 ? 5 : 1}`;
    scaleSvg.setAttribute('width', W + 1); scaleSvg.setAttribute('viewBox', `0 0 ${W + 1} 10`); scaleSvg.firstChild.setAttribute('d', d); scaleTxt.textContent = unit + ' mm'; }

  if (S.play && S.asm >= 1 && S.act < 0 && now > S.playAt) {
    if (!S.played) { S.played = true; runAct(); S.playAt = now + 5200; }
    else { S.played = false; select((S.i + 1) % items.length, true); }
  }
}

function resize() {
  const r = canvas.getBoundingClientRect(); S.w = r.width; S.h = r.height;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(r.width, r.height, false);
  const wide = r.width > 700;
  S.roll = clamp(Math.atan2(r.height * (wide ? 0.3 : 0.62), r.width), 0.08, 0.95);
  const L = 205 * Math.cos(0.35);
  S.px = Math.min(0.94 * r.width / (L * Math.cos(S.roll) + 8), 0.9 * r.height / (L * Math.sin(S.roll) + 50));
  S.cx = wide ? r.width * 0.045 / S.px : 0; S.cy = wide ? 5 : 3;
  cam.left = -r.width / 2 / S.px; cam.right = r.width / 2 / S.px; cam.top = r.height / 2 / S.px; cam.bottom = -r.height / 2 / S.px;
  leads.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
}

/* ── controls ── */
const cap = $('#pt-cap'), rail = $('#pt-rail'), actBtn = $('#pt-act'), secBtn = $('#pt-sec'), exIn = $('#pt-ex'), playBtn = $('#pt-play');
const ACT = { fill: ['Fill it', 'インクを入れる'], dip: ['Dip it', 'インクにつける'], hood: ['Lift the hood', 'フードを外す'], retract: ['Retract the nib', 'ペン先を収める'] };
const YEARS = items.map((li) => +li.dataset.year || 0);

// The timeline is a strip of small multiples: every pen in side elevation at one
// scale, drawn from the same profiles as the plate above it.
function thumb(i) {
  const b = Builder(); PENS[items[i].dataset.pen](b);
  let d = '';
  const path = (pts, hot) => { d += `<path${hot ? ' class="hot"' : ''} d="M${pts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')}Z"/>`; };
  if (b.vaneOut) path(b.vaneOut.map((o) => [o[1], -o[0]]));
  b.parts.filter((p) => p.casts && !p.nest).sort((x, y) => y.tc - x.tc).forEach((p) => path(p.pf.map((q) => [q[0], -q[1]]).concat(p.pf.slice().reverse().map((q) => [q[0], q[1]])), p.hot));
  b.parts.filter((p) => p.nibSpec && !p.interior).forEach((p) => { const o = p.nibSpec, w = o.R * 0.8; path([[o.t0, 0], [o.t0 + o.len * 0.5, -w], [o.t0 + o.len, -w * 0.8], [o.t0 + o.len, w * 0.8], [o.t0 + o.len * 0.5, w]], o.hot); });
  b.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  // ancestors get cells half as wide again, so one scale holds across the strip
  return `<svg viewBox="${YEARS[i] ? '-2 -9 141 18' : '-3 -19 211 29'}" aria-hidden="true">${d}</svg>`;
}
items.forEach((li, i) => {
  const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'pt-thumb';
  bt.innerHTML = thumb(i) + '<span></span>'; bt.lastChild.innerHTML = li.querySelector('.rl').innerHTML;
  bt.setAttribute('aria-label', li.querySelector('.nm .only-en').textContent + ', ' + li.querySelector('.yr .only-en').textContent);
  bt.addEventListener('click', () => select(i)); rail.querySelector(YEARS[i] ? '[data-era="b"] .pt-strip' : '[data-era="a"] .pt-strip').appendChild(bt); li.tick = bt;
});

function setActing(on) { actBtn.disabled = on; }
function setSection(on) { S.secT = on ? 1 : 0; secBtn.setAttribute('aria-pressed', on); }
function select(i, fromPlay) {
  if (!fromPlay) stopPlay();
  build(i);
  // the solids arrive after the plate is up; if this pen is still on it, they take the place of the profiles
  if (items[i].dataset.pen === 'piston' && !MODEL.barrel) askModel().then(() => { if (S.i === i) build(i, true); }).catch(() => { modelAsked = null; });
  items.forEach((li, k) => { li.tick.setAttribute('aria-current', k === i); li.classList.toggle('on', k === i); });
  cap.innerHTML = items[i].innerHTML; $('#pt-note').innerHTML = items[i].querySelector('.nt').innerHTML;
  const a = ACT[items[i].dataset.act]; actBtn.children[0].textContent = a[0]; actBtn.children[1].textContent = a[1]; setActing(false);
  const lone = S.pen.n < 2; exIn.disabled = lone; if (lone) { exIn.value = 0; S.exT = 0; }
  const anc = !YEARS[i]; secBtn.disabled = anc; if (anc) setSection(false);
  const ix = document.createElement('span'); ix.className = 'ix'; ix.textContent = String(i + 1).padStart(2, '0') + ' / ' + items.length; cap.querySelector('.yr').prepend(ix);
}
function runAct() {
  if (S.act >= 0) return;
  const kind = items[S.i].dataset.act;
  if (kind === 'fill' || kind === 'retract') setSection(true);
  if (kind === 'hood') setSection(false);
  S.level = Math.min(S.level, 0.22) || 0.22; if (S.pen) S.pen.q = undefined;
  S.act = 0; setActing(true);
}
function stopPlay() { S.play = false; playBtn.setAttribute('aria-pressed', false); }

actBtn.addEventListener('click', () => { stopPlay(); runAct(); });
secBtn.addEventListener('click', () => { stopPlay(); setSection(S.secT < 0.5); });
exIn.addEventListener('input', () => { stopPlay(); S.exT = exIn.value / 100; });
playBtn.addEventListener('click', () => { S.play = !S.play; playBtn.setAttribute('aria-pressed', S.play); S.played = false; S.playAt = performance.now() + 600; });
$('#pt-prev').addEventListener('click', () => select((S.i + items.length - 1) % items.length));
$('#pt-next').addEventListener('click', () => select((S.i + 1) % items.length));

const VIEWS = { quarter: [-0.35, 0.56, 1, 0], profile: [0, 0.1, 1, 0], above: [-0.2, 1.3, 1, 0], nib: [-0.85, 0.6, 2.7, 1] };
document.querySelectorAll('[data-view]').forEach((bt) => bt.addEventListener('click', () => {
  const v = VIEWS[bt.dataset.view]; S.vAz = v[0]; S.vEl = v[1]; S.vZoom = v[2]; S.vFocus = v[3]; S.idleAt = performance.now() + 2500;
  document.querySelectorAll('[data-view]').forEach((o) => o.setAttribute('aria-pressed', o === bt));
}));

let last = null;
canvas.addEventListener('pointerdown', (e) => { last = [e.clientX, e.clientY]; S.drag = true; canvas.setPointerCapture(e.pointerId); stage.classList.add('pt-drag'); stage.classList.add('pt-touched'); });
canvas.addEventListener('pointermove', (e) => {
  if (!last) return;
  S.vAz = S.az = S.az - (e.clientX - last[0]) * 0.008;
  if (e.pointerType !== 'touch') S.vEl = S.el = clamp(S.el + (e.clientY - last[1]) * 0.006, -0.2, 1.45);
  last = [e.clientX, e.clientY];
  document.querySelectorAll('[data-view]').forEach((o) => o.setAttribute('aria-pressed', false));
});
const up = () => { last = null; S.drag = false; S.idleAt = performance.now() + 4000; stage.classList.remove('pt-drag'); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
  if (document.querySelector('.pp-search-open, [data-search-open="true"]')) return;
  const r = stage.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  if (e.key === 'ArrowRight') $('#pt-next').click(); else if (e.key === 'ArrowLeft') $('#pt-prev').click();
  else if (e.key === 'x') { if (!secBtn.disabled) secBtn.click(); } else if (e.key === 'f') { if (!actBtn.disabled) actBtn.click(); } else return;
  e.preventDefault();
});

// A pen's key in the hash opens its plate: /fountain-pen-incarnations#piston.
// The strips on the home page and the pen archive link each pen this way
// (teardown-strip.js). No element carries a pen's key as its id, so the hash
// never scrolls the page.
const fromHash = () => items.findIndex((li) => '#' + li.dataset.pen === location.hash);
addEventListener('hashchange', () => { const i = fromHash(); if (i >= 0) select(i); });

new ResizeObserver(resize).observe(canvas);
resize();
select(fromHash() >= 0 ? fromHash() : +(stage.dataset.start || 5));
stage.classList.add('pt-ready');
requestAnimationFrame(frame);
