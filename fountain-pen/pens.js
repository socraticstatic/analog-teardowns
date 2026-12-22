// pens.js: the pens themselves, for the plate (pen-teardown.js) and for the sheet where they fill together (fill.js).
// Materials, the section plane and its cut faces, the shadow on the page, and every pen's parts and motion. Units are millimetres.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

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
const CLIPS = [CLIP, ...[1, 2].map(() => [new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4)])];   // the same cut, for the rows of parts laid out in front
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
const newShadow = () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), shadowMat); m.renderOrder = -1; m.frustumCulled = false; m.userData.key = ''; return m; };
function castShadow(b, shadowMesh, ex = 0) {
  const all = b.parts.filter((p) => p.g.visible && (p.shade || (p.casts && (!p.flat || ex > 0.3))));
  const key = all.map((p) => p.id + ':' + p.off.toFixed(2) + ':' + (p.z || 0).toFixed(2)).join('|');
  if (key === shadowMesh.userData.key) return;
  shadowMesh.userData.key = key;
  const pos = [], uv = [], idx = [], STEP = 0.5;
  const cast = (p) => p.shade || p.pf, ends = (p) => { const f = cast(p); return [f[0][0] + p.off, f[f.length - 1][0] + p.off]; };
  // one strip for each row of parts that lies on the page
  for (const row of new Set(all.map((p) => p.z || 0))) {
    const ps = all.filter((p) => (p.z || 0) === row);
    let a = Infinity, z = -Infinity;
    ps.forEach((p) => { const [u, v] = ends(p); a = Math.min(a, u); z = Math.max(z, v); });
    const rs = [];
    for (let t = a; t <= z + 1e-6; t += STEP) {
      let r = 0;
      ps.forEach((p) => { const [u, v] = ends(p); if (t >= u && t <= v) r = Math.max(r, rAt(cast(p), t - p.off) * (p.flat || 1)); });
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

// Each cut part's sheet laid in the section plane. m: the plane's normal
const capX = new THREE.Vector3(1, 0, 0), capY = new THREE.Vector3();   // the pen's axis on the page
function faceCuts(b, m, cut) {
  b.parts.forEach((p) => {
    if (!p.cap) return;
    const on = cut && p.g.visible, o = p.cap.sheet; o.visible = on; p.cap.marks.forEach((x) => { x.visible = on; });
    if (!on) return;
    // the sheet lies in the section plane, as long as its part and centred on it
    const pl = CLIPS[p.row][0]; o.position.set(0, (p.pf[0][0] + p.pf[p.pf.length - 1][0]) / 2, 0).applyMatrix4(p.g.matrixWorld);
    pl.projectPoint(o.position, o.position); o.matrix.makeBasis(capX, capY.crossVectors(m, capX), m); o.quaternion.setFromRotationMatrix(o.matrix); o.updateMatrixWorld();
  });
}

const MODEL = {};   // pen -> part id -> geometry, once its file is here; until then the pen is drawn from its outlines
const FILES = { reed: 'reed', quill: 'quill', dip: 'dip', eyedropper: 'eyedropper', crescent: 'crescent', lever: 'lever', button: 'button', piston: 'piston-1929', vacumatic: 'vacumatic', hooded: 'hooded', snorkel: 'snorkel', cartridge: 'cartridge', capless: 'capless' };
const asked = {};
function askModel(pen) {
  asked[pen] = asked[pen] || fetch(new URL(`models/${FILES[pen]}.bin`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((buf) => {
    const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n, got = {};
    for (const [id, [po, nv, io, ni]] of Object.entries(head.parts)) got[id] = solidGeo(new Int16Array(buf.slice(at + po, at + po + nv * 6)), new Uint16Array(buf.slice(at + io, at + io + ni * 2)), head.scale);
    MODEL[pen] = got;
  });
  return asked[pen];
}
// The file holds welded corners, with x along the pen and z up through the nib. Here y runs along the
// pen and the nib faces PHI. Faces that meet at under 38 degrees share a normal; the rest keep an edge.
function solidGeo(q, ix, scale) {
  const nv = q.length / 3, P = new Float32Array(q.length), c = Math.cos(PHI), n = Math.sin(PHI);
  for (let i = 0; i < nv; i++) { const x = q[i * 3] / scale, y = q[i * 3 + 1] / scale, z = q[i * 3 + 2] / scale; P[i * 3] = -c * z - n * y; P[i * 3 + 1] = x; P[i * 3 + 2] = n * z - c * y; }
  const nf = ix.length / 3, F = new Float32Array(nf * 3), A = new Float32Array(nf), thin = new Uint8Array(nf), of = Array.from({ length: nv }, () => []);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let f = 0; f < nf; f++) {
    a.fromArray(P, ix[f * 3] * 3); b.fromArray(P, ix[f * 3 + 1] * 3).sub(a); d.fromArray(P, ix[f * 3 + 2] * 3).sub(a); const side = Math.max(b.length(), d.length(), b.distanceTo(d)); b.cross(d);
    // a needle's own normal is noise, so it borrows its neighbours'
    A[f] = b.length() || 1e-9; thin[f] = A[f] < 0.03 * side ? 1 : 0; b.divideScalar(A[f]).toArray(F, f * 3); for (let k = 0; k < 3; k++) of[ix[f * 3 + k]].push(f);
  }
  const pos = new Float32Array(nf * 9), nor = new Float32Array(nf * 9), out = new Float32Array(nv * 3), CREASE = Math.cos(38 * PI / 180);
  for (let f = 0; f < nf; f++) for (let k = 0; k < 3; k++) {
    const v = ix[f * 3 + k], o = f * 9 + k * 3; a.set(0, 0, 0);
    for (const g of of[v]) if (thin[f] ? !thin[g] : F[f * 3] * F[g * 3] + F[f * 3 + 1] * F[g * 3 + 1] + F[f * 3 + 2] * F[g * 3 + 2] > CREASE) a.addScaledVector(b.fromArray(F, g * 3), A[g]);
    a.normalize().toArray(nor, o); pos[o] = P[v * 3]; pos[o + 1] = P[v * 3 + 1]; pos[o + 2] = P[v * 3 + 2];
  }
  for (let v = 0; v < nv; v++) { a.set(0, 0, 0); for (const g of of[v]) a.add(b.fromArray(F, g * 3)); a.normalize().toArray(out, v * 3); }
  const face = new THREE.BufferGeometry(); face.setAttribute('position', new THREE.BufferAttribute(pos, 3)); face.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.BufferAttribute(P, 3)); hull.setAttribute('normal', new THREE.BufferAttribute(out, 3)); hull.setIndex(new THREE.BufferAttribute(ix, 1));
  // an edge shorter than a quarter of a millimetre would print as a speck
  const e = new THREE.EdgesGeometry(hull, 38).attributes.position.array, keep = [];
  for (let i = 0; i < e.length; i += 6) if (Math.hypot(e[i] - e[i + 3], e[i + 1] - e[i + 4], e[i + 2] - e[i + 5]) > 0.25) for (let k = 0; k < 6; k++) keep.push(e[i + k]);
  return { face, hull, edge: new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)) };
}

// Rubber and spring steel bend. to(x, y, z) says where a point of the part goes, in the model's own axes
// (x along the pen, z up through the nib); key skips the work while nothing has moved. With flat, the
// facets take their light from where they now face.
function bend(p, key, to, flat) {
  if (!p.flex || p.bent === key) return;
  p.bent = key;
  const c = Math.cos(PHI), n = Math.sin(PHI);
  p.flex.forEach((g, i) => {
    const at = g.attributes.position, was = g.userData.was || (g.userData.was = at.array.slice()), A = at.array;
    for (let k = 0; k < A.length; k += 3) {
      const X = was[k], Z = was[k + 2], q = to(was[k + 1], -n * X - c * Z, n * Z - c * X);
      A[k] = -c * q[2] - n * q[1]; A[k + 1] = q[0]; A[k + 2] = n * q[2] - c * q[1];
    }
    at.needsUpdate = true; if (flat && !i) g.computeVertexNormals();
  });
  if (p.flat) { const q = p.flex[1].attributes.position, h = p.hp[0][1], st = Math.ceil(q.count / 160); h.forEach((v, i) => v.fromBufferAttribute(q, i * st)); }   // its label follows it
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
function Builder(pen) {
  const root = new THREE.Group(); const parts = []; const by = {};
  const add = (id, g, o, tc, r) => {
    const outer = new THREE.Group(); outer.add(g); root.add(outer);
    const p = { id, g: outer, tc, r, host: o.host, lift: o.lift || 0, interior: !!o.interior, label: o.label === undefined ? id : o.label, hot: !!o.hot, dt: 0, dr: 0, off: 0 };
    if (p.interior) outer.visible = false;
    parts.push(p); by[id] = p; return p;
  };
  const api = {
    root, parts, by, pen, L: 120,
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
    // and stands in for the solid until the file has loaded. A part that is not round (flat) waits for it
    solid(id, pf, o = {}) {
      const M = MODEL[pen] && MODEL[pen][id], g = new THREE.Group(), clip = CLIPS[o.row || 0]; let R = 0; pf.forEach((q) => { R = Math.max(R, q[1]); });
      const none = o.flat && !M && new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
      const m = new THREE.Mesh(M ? M.face.clone() : none || latheGeo(pf), hatchMat(Object.assign({ R: o.flat ? 0 : R, clip, ends: true }, o)));
      g.add(m, new THREE.Mesh(M ? M.hull.clone() : none || latheGeo(pf), hullMat(Object.assign({ clip }, o))));
      if (M) g.add(new THREE.LineSegments(M.edge.clone(), lineMat(Object.assign({ clip }, o))));
      const p = add(id, g, o, (pf[0][0] + pf[pf.length - 1][0]) / 2, R);
      p.pf = pf; p.mat = m.material; p.casts = true; p.nest = !!o.interior; p.row = o.row || 0; p.flat = o.flat; p.sil = o.sil;
      if (M && o.flex) p.flex = g.children.map((x) => x.geometry);
      p.made = !!o.made; p.quiet = !!o.quiet; p.wall = o.wall;   // quiet: only a rim shows on the whole pen, so no label there. wall: where a leader meets its cut face
      if (o.flat) { const q = M ? M.hull.attributes.position : null, st = q ? Math.ceil(q.count / 160) : 1; p.hp = [[m, q ? Array.from({ length: Math.floor(q.count / st) }, (_, i) => new THREE.Vector3().fromBufferAttribute(q, i * st)) : []]]; }
      else p.hp = [[m, pf.flatMap(([t, r]) => Array.from({ length: 16 }, (_, i) => new THREE.Vector3(Math.cos(i * PI / 8) * r, t, Math.sin(i * PI / 8) * r))), 16]];
      if (M && !o.noclip) {
        const k = 1 + parts.length * 0.01, marks = [[THREE.BackSide, THREE.IncrementWrapStencilOp], [THREE.FrontSide, THREE.DecrementWrapStencilOp]].map(([side, op]) => {
          const x = new THREE.Mesh(g.children[1].geometry, markMat(side, op, clip)); x.renderOrder = k; g.add(x); return x; });
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(pf[pf.length - 1][0] - pf[0][0] + 1, 2 * R + 1), capMat(o)); sheet.renderOrder = k + 0.005; sheet.frustumCulled = false;
        p.cap = { marks, sheet };
      }
      return p;
    },
    // the nib of a filling pen, a solid too. up is the height of its upper side along the slit, where its leader lands
    gold(pf, up, o = {}) {
      const nb = api.solid('nib', pf, Object.assign({ tone: 0.3, noclip: true, lift: 7 }, o)); nb.casts = false;
      const len = pf[pf.length - 1][0];
      nb.nibSpec = { t0: 0, len: o.len || 18, R: pf[pf.length - 1][1] };
      nb.mid = [nb.g.children[0].children[0], Array.from({ length: 21 }, (_, i) => { const t = i * len / 29, r = rAt(up, t); return new THREE.Vector3(-Math.cos(PHI) * r, t, Math.sin(PHI) * r); })];
      return nb;
    },
    // Taken apart, the pen lies in rows: what the hand holds, and in front of it the mechanism. A row is
    // set out end to end about the middle of the pen; parts named together keep together.
    lay(rows, gap = 22) {
      api.open = true;   // what is inside is always there, for when a cap or a hood comes off
      api.layout = {}; api.rowGap = gap; api.rows = rows.length; api.fit = [1, 1, 0.9, 0.82][rows.length];
      rows.forEach((row, n) => {
        const set = row.map((x) => [].concat(x)), ends = set.map((x) => { const q = x.filter((id) => by[id].pf || by[id].ends).map((id) => by[id].pf || by[id].ends.map((t) => [t])); return [Math.min(...q.map((f) => f[0][0])), Math.max(...q.map((f) => f[f.length - 1][0]))]; });
        const sum = ends.reduce((m, e) => m + e[1] - e[0], 0), space = Math.min(9, (198 - sum) / Math.max(1, set.length - 1));
        // seen from the left of square, a row in front looks further to the right, so it is set back by as much
        let at = api.L / 2 - (sum + space * (set.length - 1)) / 2 + (0.5 * (rows.length - 1) - n) * gap * 0.36;
        set.forEach((x, i) => { x.forEach((id) => { api.layout[id] = at - ends[i][0]; by[id].row = n; }); at += ends[i][1] - ends[i][0] + space; });
      });
      api.rank = rows[0].map((x) => [].concat(x)[0]);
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
    // the slit, drawn over the model's own cut so that it reads at arm's length. at: [along, height] on the pen's upper side
    mark(id, at, host) {
      const f = new THREE.Group(), v = at.map(([t, h]) => new THREE.Vector3(-Math.cos(PHI) * (h + 0.05), t, Math.sin(PHI) * (h + 0.05)));
      f.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), lineMat({ hot: true, noclip: true })));
      return add(id, f, { host, hot: true }, at[at.length - 1][0] / 2, 4);
    },
    // One side of the feather, barb by barb. The barbs hook together into locks, and part where a lock ends.
    // They follow the shaft of the model: solid from 62 to 200, bending down 15 and aside 7
    feather(id, side, o) {
      const T0 = 74, T1 = 198, LONG = side > 0 ? 25 : 14, f = new THREE.Group(), tri = [], lines = [], rim = [], rnd = (n) => { const x = Math.sin(n * 91.7 + side) * 43758.5; return x - Math.floor(x); };
      const M3 = (x, y, z) => new THREE.Vector3(-Math.cos(PHI) * z - Math.sin(PHI) * y, x, Math.sin(PHI) * z - Math.cos(PHI) * y);
      const root = (t) => { const u = clamp((t - 62) / 138, 0, 1), r = 2.9 * Math.pow(1 - u, 0.8) + 0.42 * u; return [7 * u * u + side * r * 0.86, -15 * u * u + r * 0.25]; };
      const len = (t) => { const u = (t - T0) / (T1 - T0); return LONG * Math.pow(Math.sin(PI * Math.min(1, 0.1 + u * 0.88)), 0.5) * (1 - 0.25 * u); };
      // a point on the barb that leaves the shaft at t, w of the way out: it sweeps toward the tip and droops
      const at = (t, w, slip) => { const [y, z] = root(t), l = len(t), a = (side > 0 ? 0.72 : 0.62) - 0.18 * w; return M3(t + l * w * Math.cos(a) * 1.15 + slip * w * w, y + side * l * w * Math.sin(a) * 1.35, z + 0.9 * w - 0.13 * l * w * w); };
      const cuts = [T0]; let c = T0, n = 0; while (c < T1 - 14) { c += 13 + 20 * rnd(++n); cuts.push(Math.min(c, T1)); } if (cuts[cuts.length - 1] < T1) cuts.push(T1);
      cuts.slice(1).forEach((end, k) => {
        const from = cuts[k], slip = (rnd(k + 9) - 0.5) * 3, N = Math.ceil((end - from) / 0.8), W = 9, shut = (i) => 1 - 0.1 * Math.pow(Math.abs(2 * i / N - 1), 6), g = [];
        for (let i = 0; i <= N; i++) g.push(Array.from({ length: W + 1 }, (_, w) => at(from + (end - from) * i / N, w / W * shut(i), slip)));
        for (let i = 0; i < N; i++) for (let w = 0; w < W; w++) tri.push(g[i][w], g[i + 1][w], g[i][w + 1], g[i + 1][w], g[i + 1][w + 1], g[i][w + 1]);
        g.forEach((b1, i) => { if (i % 2 === 0 || i === N) for (let w = 0; w < W; w++) lines.push(b1[w], b1[w + 1]); });
        for (let i = 0; i < N; i++) rim.push(g[i][W], g[i + 1][W]);
        for (const e of [0, N]) for (let w = 0; w < W; w++) rim.push(g[e][w], g[e][w + 1]);
      });
      // the down at the foot of the vane, too loose to hook together
      for (let i = 0; i < 26; i++) { const t = 63 + i * 0.44, l = 0.35 + 0.65 * rnd(i + 40), q = (w) => { const [y, z] = root(t); return M3(t + l * (6 * w + 5 * w * w) + Math.sin(w * 5 + i) * 0.8 * w, y + side * l * 9 * w * (1 - 0.25 * w), z - 1.5 * w * w + Math.cos(w * 4 + i) * 0.9 * w); }; for (let w = 0; w < 7; w++) lines.push(q(w / 7), q((w + 1) / 7)); }
      const G = (p) => new THREE.BufferGeometry().setFromPoints(p), sheet = G(tri); sheet.computeVertexNormals();
      const m = hatchMat({ noclip: true, sheet: true }); m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = 1;
      f.add(new THREE.Mesh(sheet, m), new THREE.LineSegments(G(lines), lineMat({ noclip: true, thin: true })), new THREE.LineSegments(G(rim), lineMat({ noclip: true })));
      const p = add(id, f, { host: null, label: side > 0 ? 'vane' : 'vane2' }, 136, 12); p.row = o.row; p.mat = m; p.casts = false; p.ends = [70, 206]; p.mid = [f.children[0], Array.from({ length: 9 }, (_, i) => at(100 + i * 8, 0.6, 0))];
      p.shade = [[72, 2], [92, 0.2 * LONG], [170, 0.22 * LONG], [206, 0.6]];
      p.sil = side > 0 ? [[T0, 1], ...Array.from({ length: 16 }, (_, i) => { const t = T0 + (T1 - T0) * i / 15; return [t + len(t) * 0.9, len(t) * 0.85]; }), [200, 0.5]] : [[T0, -1], ...Array.from({ length: 16 }, (_, i) => { const t = T0 + (T1 - T0) * i / 15; return [t + len(t), -len(t) * 0.7]; }), [200, -0.5]];
      return p;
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
  };
  return api;
}

const GOLD = [[0, 0.3], [5, 1.2], [13.5, 2.9], [26, 2.9]], GOLDUP = [[0, 2.2], [5, 2.72], [10, 2.98], [14, 3.06]], FEED = (z) => [[2.5, 1], [11.5, 2.76], [z, 2.76]];
const spin = (p, a) => { p.g.children[0].rotation.y = a; };
// a part on the 0.8 mm thread: it turns once for each 0.8 mm until it is off
const screw = (p, out, land = 6.4) => { p.dt = out; spin(p, clamp(out, -land, land) / 0.8 * 2 * PI); };
// A sac of radius R in a bore of radius B, under a bar whose underside is at top(x). It sinks to the far
// wall, then flattens and spreads. The nipple holds its mouth round.
function flatten(b, key, top, R, B, x0 = 49.5) {
  const k = (x) => clamp((R - top(x)) / (2 * R), 0, 0.84) * sstep(x0, x0 + 4, x);
  bend(b.by.sac, key, (x, y, z) => { const f = k(x), hi = R - 2 * R * f, lo = -R - (B - R) * f; return [x, y * (1 + 0.35 * f), lo + (z + R) / (2 * R) * (hi - lo)]; });
  const f = k(80), r = R - 0.42, hi = r - 2 * R * f, lo = -r - (B - R) * f, q = b.by.ink.sq;
  q.scale.x = Math.max(0.02, (hi - lo) / (2 * r)); q.position.x = (hi + lo) / 2;
}
// the ink in a sac: driven out as the bar goes down, drawn in as it comes back
const refill = (q, s, mid, k) => { s.level = q < mid ? Math.min(s.level, 0.22 * (1 - k)) : Math.max(q < mid + 0.02 ? 0 : s.level, 1 - k); };
const hold = (q, a, b, c, d) => sstep(a, b, q) - sstep(c, d, q);

// The Vacumatic's pump, s mm further back in the Parker 51. Locked down, the plunger is home. Unlocked, the
// spring throws it back and the diaphragm folds up; each push spreads the rubber again and drives air out.
function pump(b, s, row, hot) {
  const at = (pf) => pf.map(([t, r]) => [t + s, r]), O = { row, interior: true };
  b.solid('diaphragm', at([[77.6, 1.4], [79.6, 2.9], [88, 2.9], [90.5, 3.6]]), { ...O, tone: 0.2, hot, flex: true });
  b.solid('cone', at([[88.6, 2.5], [90.4, 3.1], [90.5, 3.7], [92.4, 3.7]]), { ...O, tone: 0.3, lean: -1 });
  b.solid('bushing', at([[92.5, 3.7], [93.8, 4.15], [99, 4.15], [100.5, 3.7]]), { ...O, tone: 0.3 });
  b.solid('housing', at([[92.5, 2.9], [107, 2.9]]), { ...O, tone: 0.45, lean: -1 });
  b.solid('spring', at([[93.3, 2.2], [98.7, 2.2]]), { ...O, tone: 0.2, noclip: true, flex: true });
  b.solid('plunger', at([[79.9, 1.5], [98.8, 1.55], [98.8, 2.3], [99.8, 2.3], [99.8, 1.55], [108.3, 1.55], [108.3, 2.3], [112.3, 2]]), { ...O, tone: 0.4, hot, noclip: true });
  const P = b.by.plunger, D = 6;
  b.pumpTo = (k, turn) => {   // k: 0 pressed down, 1 thrown back
    const d = D * k; P.dt = d; spin(P, -turn * 37.35 * PI / 180);
    bend(b.by.diaphragm, d, (x, y, z) => [x + d * (1 - clamp((x - s - 80.6) / 7.4, 0, 1)), y, z]);
    bend(b.by.spring, d, (x, y, z) => [93.3 + s + (x - 93.3 - s) * (1 + d / 5.5), y, z]);
  };
}

// Pieces that belong to the making of a pen, not to the pen: they show only once it is being taken apart
const MADE = { interior: true, noclip: true, made: true, row: 1 };
const SLIT = (to, quill) => Array.from({ length: 9 }, (_, i) => [to * i / 8, quill ? 2.8 + 0.02 * to * i / 8 : 3.95]);
// Into the ink and out again: it climbs the point, and writing draws it back down to nothing
function dipping(b, p, deep) {
  b.act = (q, s) => {
    const d = hold(q, 0.02, 0.2, 0.26, 0.42), u = p.mat.uniforms;
    b.parts.forEach((x) => { if (!x.host) x.dt = -7 * d; });
    u.uWash.value = 1.5 * (sstep(0.12, 0.2, q) - sstep(0.94, 1, q)); u.uWashT.value = deep * (1 - 0.8 * sstep(0.45, 1, q));
  };
}

/* ── the thirteen ── */
const PENS = {
  // The three dip pens come apart into their making: the pieces the knife took, and the nib before it was a nib
  reed(b) {
    b.L = 146;
    const p = b.solid('body', [[0, 1.2], [15, 3.7], [34, 3.95], [86, 4], [87.4, 4.22], [89.3, 4], [146, 4.05]], { tone: 0.3, washT: 14, washE: 0.9, label: 'reed' });
    b.mark('slit', SLIT(12, 0), 'body');
    b.solid('scoop', [[0, 3.9], [32.7, 4]], { tone: 0.3, flat: 0.4, ...MADE, label: 'longcut' }); b.solid('cheeks', [[0, 3.7], [15.2, 3.7]], { tone: 0.3, flat: 0.4, ...MADE });
    b.lay([[['body', 'slit']], ['scoop', 'cheeks']], 24); dipping(b, p, 16);
  },
  quill(b) {
    b.L = 200;
    const p = b.solid('barrel', [[0, 0.6], [13, 2.8], [20, 3.05], [45, 3.1], [62, 2.9]], { tone: 0.25, washT: 11, washE: 0.9 });
    b.solid('shaft', [[62, 2.9], [200, 0.45]], { tone: 0.2, flat: 1, noclip: true, host: 'barrel', sil: [[62, -2.9], [62, 2.9], [200, 0.45], [200, -0.45]] }).shade = [[62, 2.9], [200, 0.45]];
    b.mark('slit', SLIT(8, 1), 'barrel');
    b.feather('vane', 1, { row: 1 }); b.feather('vane2', -1, { row: 2 });
    b.solid('membrane', [[20, 2], [54, 2]], { tone: 0.15, ...MADE, row: 2 });
    b.solid('scoop', [[0, 2.9], [31.7, 3.1]], { tone: 0.25, flat: 0.4, ...MADE, label: 'longcut' }); b.solid('cheeks', [[0, 2.8], [12.6, 2.8]], { tone: 0.25, flat: 0.4, ...MADE });
    b.lay([[['barrel', 'shaft', 'slit']], ['scoop', 'cheeks', 'vane'], ['membrane', 'vane2']], 23); dipping(b, p, 12);
  },
  dip(b) {
    b.L = 172;
    const n = b.gold([[0, 0.3], [5, 1.3], [15, 3.45], [34, 3.4]], [[0, 2.3], [5, 2.9], [10, 3.35], [16, 3.6]], { len: 24, lift: 0, hot: true, tone: 0.35, washT: 18, washE: 0.9, label: 'steelnib' });
    b.solid('ferrule', [[22, 3.95], [23, 4.25], [23.8, 4], [40, 4.05]], { tone: 0.2, rings: true });
    b.solid('holder', [[22.5, 2.9], [22.9, 3.33], [36, 3.33], [40, 4.05], [52, 4.75], [66, 4.9], [110, 3.8], [150, 2.7], [169, 2.3], [172, 1.2]], { tone: 0.45, lean: -1 });
    b.solid('strip', [[-3, 6.5], [75, 6.5]], { tone: 0.2, flat: 0.4, ...MADE }); b.solid('blank', [[0, 4.8], [34, 4.8]], { tone: 0.2, flat: 0.4, ...MADE }); b.solid('pierced', [[0, 4.8], [34, 4.8]], { tone: 0.2, flat: 0.4, ...MADE });
    b.lay([['nib', 'ferrule', 'holder'], ['strip', 'blank', 'pierced']], 24); dipping(b, n, 16);
  },
  eyedropper(b) {
    b.L = 122; b.dur = 7;
    b.gold(GOLD, GOLDUP, { host: 'feed' }); b.solid('feed', FEED(39), { tone: 0.7, noclip: true, hot: true });
    b.solid('section', [[18, 3.8], [19, 4], [22, 3.82], [34, 4.3], [34, 3.32], [35.3, 3.75], [41, 3.75], [42.5, 3.32]], { tone: 0.75, lean: -1 });
    b.solid('barrel', [[34, 4.3], [66, 4.88], [112, 4.9], [119, 4.5], [122, 2.7]], { tone: 0.6 });
    const k = b.ink(44, 118, 3.7); k.host = 'barrel'; k.whole = true;
    b.lay([['nib', 'feed', 'section', ['barrel', 'ink']]]);
    b.act = (q, s) => { screw(b.by.barrel, 6.4 * hold(q, 0, 0.2, 0.8, 1) + 26 * hold(q, 0.18, 0.32, 0.68, 0.82)); if (q > 0.36) s.level = Math.max(s.level, sstep(0.36, 0.66, q)); };
  },
  crescent(b) {
    b.L = 124; b.dur = 6;
    b.gold(GOLD, GOLDUP, { host: 'feed' }); b.solid('feed', FEED(36.4), { tone: 0.75, noclip: true });
    b.solid('section', [[18, 4.1], [19, 4.3], [22, 4.05], [35, 5], [35, 4.33], [43, 4.33], [43, 2.6], [49.5, 2.4]], { tone: 0.75, lean: -1 });
    b.solid('barrel', [[35, 5.05], [45, 5.3], [108, 5.3], [116, 4.7], [121, 3.7], [124, 2.4]], { tone: 0.6 });
    const ring = b.solid('ring', [[71.2, 6], [71.5, 6.2], [74.5, 6.2], [74.8, 6]], { tone: 0.5, hot: true, label: 'lockring', row: 1, lean: -1 });
    const cr = b.solid('crescent', [[51, 4], [60, 4.2], [73, 10.9], [86, 4.2], [95, 4]], { tone: 0.3, hot: true, flat: 0.45, noclip: true, row: 1, sil: [[59.6, 5.2], [63, 8], [68, 10.2], [73, 10.9], [78, 10.2], [83, 8], [86.4, 5.2], [82, 5.2], [78.5, 7.6], [73, 8.6], [67.5, 7.6], [64, 5.2]] });
    b.solid('sac', [[43.2, 3], [103, 3], [105, 2], [106, 0.6]], { tone: 0.2, interior: true, row: 1, flex: true });
    const k = b.ink(50, 104, 2.58); k.host = 'barrel'; k.whole = true;
    b.lay([['nib', 'feed', 'section', ['barrel', 'ink']], ['ring', 'crescent', 'sac']], 23);
    // the ring's gap has to be under the crescent before it will go down
    b.act = (q, s) => {
      const d = 5.2 * hold(q, 0.2, 0.38, 0.5, 0.78); spin(ring, PI * hold(q, 0, 0.18, 0.82, 1)); cr.dr = -d;
      flatten(b, d, () => 3.05 - d, 3, 4.35); refill(q, s, 0.5, d / 5.2);
    };
  },
  lever(b) {
    b.L = 120; b.dur = 5;
    b.gold(GOLD, GOLDUP, { host: 'feed' }); b.solid('feed', FEED(36.4), { tone: 0.75, noclip: true });
    b.solid('section', [[18, 4.1], [19, 4.3], [22, 4.05], [35, 5.05], [35, 4.38], [43, 4.38], [43, 2.6], [49.5, 2.4]], { tone: 0.75, lean: -1 });
    b.solid('barrel', [[35, 5.1], [44, 5.4], [118.6, 5.4], [120, 4.6]], { tone: 0.6 });
    const lv = b.solid('lever', [[76.2, 5.4], [108.8, 5.9]], { tone: 0.3, hot: true, flat: 0.35, noclip: true, row: 1, flex: true, sil: [[76.2, 5.1], [108.8, 5.1], [108.6, 6.2], [77, 5.8]] });
    b.solid('pin', [[81.6, 5.4], [82.4, 5.4]], { tone: 0.2, flat: 0.3, noclip: true, interior: true, row: 1 });
    const bar = b.solid('bar', [[50.5, 4.1], [112.5, 4.1]], { tone: 0.3, hot: true, flat: 0.4, interior: true, noclip: true, row: 1 });
    b.solid('endpiece', [[109, 3.9], [113.6, 4], [114, 4.38], [117, 4.38]], { tone: 0.4, interior: true, noclip: true, row: 1 });
    b.solid('sac', [[43.2, 3], [102.5, 3], [104.5, 2], [105.5, 0.6]], { tone: 0.2, interior: true, row: 1, flex: true });
    const k = b.ink(50, 103.5, 2.58); k.host = 'barrel'; k.whole = true;
    b.lay([['nib', 'feed', 'section', ['barrel', 'ink']], ['lever', 'pin', 'bar', 'endpiece', 'sac']], 21);
    // The lever turns on its pin at (82, 4.7). Its short end bears on the bar, so the bar goes as far down as
    // the lowest point of that end.
    const LOW = [[-5.8, -0.6], [-5, -0.88], [0.4, -0.88]];
    b.act = (q, s) => {
      const a = 80 * PI / 180 * hold(q, 0.02, 0.3, 0.45, 0.75), c = Math.cos(a), n = Math.sin(a), d = Math.max(0, 3.75 - Math.min(...LOW.map(([x, z]) => 4.7 + x * n + z * c)));
      bend(lv, a, (x, y, z) => [82 + (x - 82) * c - (z - 4.7) * n, y, 4.7 + (x - 82) * n + (z - 4.7) * c], true); bar.dr = -d;
      flatten(b, d, () => 3.05 - d, 3, 4.4); refill(q, s, 0.45, clamp(d / 4.8, 0, 1));
    };
  },
  button(b) {
    b.L = 126; b.dur = 7;
    b.gold(GOLD, GOLDUP, { host: 'feed' }); b.solid('feed', FEED(36.4), { tone: 0.75, noclip: true });
    b.solid('section', [[18, 4.7], [19, 4.95], [21.5, 4.68], [35, 5.6], [35, 4.88], [43, 4.88], [43, 3.15], [49.5, 2.9]], { tone: 0.75, lean: -1 });
    b.solid('barrel', [[35, 5.62], [46, 5.95], [62, 6.15], [108, 6.15], [108, 4.72], [109.3, 5.15], [114, 5.15], [115.3, 4.72]], { tone: 0.6 });
    const cap = b.solid('blindcap', [[108, 6.15], [116, 6], [121, 5.4], [124.6, 4.2], [126, 2.7]], { tone: 0.6, lean: -1, row: 1 });
    const bt = b.solid('button', [[110.6, 3.5], [111.6, 3.5], [111.6, 2.62], [117.6, 2.62], [118.9, 1.2]], { tone: 0.3, hot: true, interior: true, row: 1 });
    const bar = b.solid('bar', [[43.3, 4.4], [102, 4.4], [108.4, 2], [117.6, 2]], { tone: 0.3, hot: true, flat: 0.4, interior: true, noclip: true, row: 1, flex: true, label: 'springbar' });
    b.solid('sac', [[43.2, 3.55], [96.5, 3.55], [99, 2.4], [100, 0.7]], { tone: 0.2, interior: true, row: 1, flex: true });
    const k = b.ink(50, 98, 3.13); k.host = 'barrel'; k.whole = true;
    b.lay([['nib', 'feed', 'section', ['barrel', 'ink']], ['sac', 'bar', 'button', 'blindcap']], 21);
    // Pushed 2 mm shorter, a strip held at both ends bows by (2 / pi) x root(length x push): 6.9 mm here
    const A = 43.3, N = 102 - A;
    b.act = (q, s) => {
      const d = 2 * hold(q, 0.28, 0.42, 0.52, 0.72), h = 2 / PI * Math.sqrt(N * d), bow = (x) => h * (1 - Math.cos(2 * PI * clamp((x - A) / N, 0, 1))) / 2;
      screw(cap, 5 * hold(q, 0, 0.15, 0.86, 1) + 20 * hold(q, 0.13, 0.26, 0.76, 0.88), 5); bt.dt = -d;
      bend(bar, d, (x, y, z) => [x - d * clamp((x - A) / N, 0, 1), y, z - bow(x)]);
      flatten(b, d, (x) => 3.7 - bow(x), 3.55, 4.9); b.by.ink.sq.scale.x = Math.max(0.05, 1 - 0.8 * h / 6.9); b.by.ink.sq.position.x = -3 * h / 6.9; refill(q, s, 0.52, h / 6.9);
    };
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
    b.layout = { nib: -45, feed: -45, socket: -21, barrel: 2, window: 2, ink: 2, sleeve: 51, rod: -49, seal: -49, guide: -15, knob: 26, spindle: 26 }; b.rowGap = 30; b.rows = 2;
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
    b.L = 120; b.dur = 10;
    b.gold(GOLD, GOLDUP, { host: 'feed' }); b.solid('feed', FEED(39.1), { tone: 0.75, noclip: true });
    b.solid('section', [[18, 4.3], [19, 4.5], [21.5, 4.27], [34, 5.35], [34, 4.42], [35.3, 4.85], [41, 4.85], [42.5, 4.42]], { tone: 0.75, lean: -1 });
    b.solid('barrel', [[34, 5.4], [46, 6], [62, 6.1], [84, 6.1], [96, 5.75], [96, 4.67], [97.3, 5.1], [101.5, 5.1], [102.8, 4.67]], { tone: 0.1, stripes: true });
    const cap = b.solid('blindcap', [[96, 5.72], [104, 5.5], [112, 4.85], [117, 4], [120, 2.2]], { tone: 0.1, stripes: true, lean: -1 });
    b.solid('breather', [[26, 0.83], [76.4, 0.83]], { tone: 0.15, interior: true, noclip: true, row: 1 });
    pump(b, 0, 1, true);
    const k = b.ink(43, 84, 4.95); k.host = 'barrel'; k.whole = true;
    b.lay([['nib', 'feed', 'section', ['barrel', 'ink'], 'blindcap'], ['breather', 'diaphragm', 'cone', 'bushing', 'housing', 'spring', 'plunger']], 21);
    // six strokes, as the 1933 manual asks. Air goes out by the breather tube on each push, and ink comes in as the spring returns
    b.act = (q, s) => {
      screw(cap, 5 * hold(q, 0, 0.1, 0.92, 1) + 26 * hold(q, 0.08, 0.16, 0.86, 0.94), 5);
      const u = clamp((q - 0.24) / 0.54, 0, 1) * 6, f = u % 1, back = u > 0 && u < 6 ? (f < 0.4 ? 1 - sstep(0, 0.4, f) : sstep(0.4, 1, f)) : 1;
      b.pumpTo(q < 0.24 ? sstep(0.18, 0.23, q) : q < 0.78 ? back : 1 - sstep(0.78, 0.83, q), hold(q, 0.15, 0.18, 0.83, 0.86));
      if (u > 0) s.level = Math.max(u < 1 ? 0.12 : s.level, Math.min(0.97, 0.12 + 0.86 * (Math.floor(u) + sstep(0.4, 1, f)) / 6));
    };
  },
  hooded(b) {
    b.L = 124; b.dur = 6;
    b.gold([[0, 1.2], [5, 1.78], [17.2, 1.8]], [[0, 1.2], [2, 1.55], [5, 1.78]], { len: 4, lift: 0, host: 'collector', interior: true, row: 1 }).nibSpec = null;
    b.solid('feed', [[1.6, 1], [6, 1.42], [30.8, 1.42]], { tone: 0.75, noclip: true, interior: true, row: 1 });
    b.solid('breather', [[23.2, 0.83], [80.4, 0.83]], { tone: 0.15, interior: true, noclip: true, row: 1 });
    const h = b.solid('hood', [[2.2, 2.35], [8, 3.05], [16, 3.95], [25, 4.75], [38, 5.55], [44, 5.78]], { tone: 0.5, hot: true });
    b.solid('collector', [[9.8, 2.5], [21.5, 3.88], [43.5, 3.88]], { tone: 0.3, hot: true, interior: true, lean: -1 });
    b.solid('clutch', [[44, 5.85], [44.4, 6.05], [45.4, 6.05], [45.8, 5.9]], { tone: 0.2, label: 'clutchring' });
    b.solid('barrel', [[36.7, 4.72], [38.2, 5.2], [42.6, 5.2], [43.6, 4.98], [45.8, 4.98], [45.8, 5.86], [56, 5.95], [80, 5.95], [100, 5.62], [100, 4.7], [101.3, 5.1], [105.5, 5.1], [106.8, 4.67]], { tone: 0.5 });
    b.solid('blindcap', [[100, 5.6], [108, 5.35], [116, 4.6], [121, 3.7], [124, 1.8]], { tone: 0.5, lean: -1 });
    pump(b, 4, 1, false);   // eight years old by then, so not in red
    const k = b.ink(46, 88, 4.85); k.host = 'barrel'; k.whole = true;
    b.lay([['hood', 'collector', 'clutch', ['barrel', 'ink'], 'blindcap'], ['nib', 'feed', 'breather', 'diaphragm', 'cone', 'bushing', 'housing', 'spring', 'plunger']], 21);
    b.act = (q) => { screw(h, -(6 * hold(q, 0, 0.22, 0.78, 1) + 30 * hold(q, 0.2, 0.4, 0.62, 0.8)), 6); };
  },
  snorkel(b) {
    b.L = 124; b.dur = 11;
    b.gold([[-0.5, 0.6], [4, 1.6], [10, 3.3], [15, 3.95]], [[-0.5, 1.25], [4, 2.25], [9, 3.2], [15, 3.95]], { len: 15, lift: 0 });
    b.solid('feed', [[1.6, 1.2], [9, 2.72], [15, 3.42], [15.2, 3], [27, 3]], { tone: 0.75, noclip: true, interior: true });
    b.solid('gasket', [[28.1, 2.28], [30.3, 2.28]], { tone: 0.2, interior: true });
    b.solid('section', [[15, 3.98], [16, 4.15], [25, 4.45], [36, 5.05], [36, 3.92], [37.3, 4.35], [42.5, 4.35], [44, 3.92]], { tone: 0.7, lean: -1 });
    b.solid('barrel', [[36, 5.08], [50, 5.42], [72, 5.45], [100, 5.15]], { tone: 0.45 });
    const kn = b.solid('knob', [[100.2, 5.12], [108, 4.75], [116, 3.95], [121, 3.2], [124, 1.6]], { tone: 0.45, lean: -1, label: 'plungerknob' });
    const tu = b.solid('tube', [[3.4, 1.1], [49.5, 1.1]], { tone: 0.2, hot: true, noclip: true, row: 1, interior: true });
    const pg = b.solid('plug', [[44.2, 3], [47.6, 3], [47.6, 2.36], [52, 2.36]], { tone: 0.35, interior: true, row: 1 });
    const sc = b.solid('sac', [[47.8, 2.78], [81.5, 2.78], [83.3, 1.8], [84, 0.6]], { tone: 0.15, interior: true, row: 1, flex: true, lean: -1 });
    const pr = b.solid('protector', [[43.6, 3.32], [87, 3.32]], { tone: 0.3, interior: true, row: 1 });
    const sp = b.solid('spring', [[87.1, 3.1], [100, 3.1]], { tone: 0.2, interior: true, noclip: true, row: 2, flex: true });
    b.solid('oring', [[96.8, 4.86], [97.6, 4.86]], { tone: 0.3, interior: true, row: 2 });
    const pl = b.solid('plunger', [[50, 4], [104.5, 4]], { tone: 0.3, hot: true, interior: true, row: 2, label: 'plungertube' });
    const sw = b.solid('screw', [[99.6, 2.2], [100.5, 2.2], [100.5, 1.05], [110, 1.05]], { tone: 0.3, interior: true, noclip: true, row: 2 });
    const k = b.ink(52.5, 82, 2.36); k.host = 'barrel'; k.whole = true;
    b.lay([['nib', 'feed', 'gasket', 'section', ['barrel', 'ink'], 'knob'], ['tube', 'plug', 'sac', 'protector'], ['spring', 'oring', 'plunger', 'screw']], 20);
    // its leader lands where the tube can be seen: behind the feed, or out in front of the nib
    const seen = (a) => Array.from({ length: 9 }, (_, i) => new THREE.Vector3(Math.cos(PHI) * 0.35, a + i, -Math.sin(PHI) * 0.35)), IN = seen(33), OUT = seen(4);
    tu.mid = [tu.g.children[0].children[0], IN];
    // Unscrewing the knob lets the spring push the tube out. The plunger tube is drawn back, then driven home: the
    // air it traps flattens the sac, and when its hole passes the O-ring the pressure goes and the sac drinks.
    b.act = (q, s) => {
      const out = 12 * hold(q, 0.02, 0.18, 0.84, 0.99), un = 4 * hold(q, 0.02, 0.18, 0.84, 0.99), d = 36 * hold(q, 0.2, 0.38, 0.44, 0.58), f = 0.8 * hold(q, 0.47, 0.57, 0.6, 0.8);
      tu.mid[1] = out > 8 ? OUT : IN;
      [tu, pg, pr, sc, k].forEach((p) => { p.dt = -out; }); [pl, kn, sw].forEach((p) => { p.dt = un + d; }); spin(kn, un / 0.8 * 2 * PI);
      const len = Math.min(26, 13 + out + un + d); bend(sp, `${out.toFixed(2)},${len.toFixed(2)}`, (x, y, z) => [87.1 - out + (x - 87.1) * len / 13, y, z]);
      const fx = (x) => 1 - f * sstep(51, 56, x) * (1 - 0.5 * sstep(78, 84, x));
      bend(sc, f, (x, y, z) => [x, y, z * fx(x)]); k.sq.scale.x = 1 - f; k.sq.position.x = 0; refill(q, s, 0.6, f / 0.8);
    };
  },
  cartridge(b) {
    b.L = 122; b.dur = 7;
    b.gold([[0, 0.5], [8, 2.2], [13, 2.9], [22, 3.2]], [[0, 1.35], [5, 2.25], [9, 2.9], [14, 3.65], [20, 4.25]], { len: 5, lift: 0, label: 'inlaidnib' });
    b.solid('feed', [[2.4, 0.9], [5, 1.29], [30.4, 1.29]], { tone: 0.75, noclip: true, interior: true });
    b.solid('section', [[4.2, 1.6], [9, 2.54], [14, 3.29], [20, 3.89], [36, 4.59], [36, 4.95], [37, 4.95], [37, 4.02], [38.3, 4.45], [43.5, 4.45], [45, 4.02], [45, 1.15], [46, 0.95]], { tone: 0.6, interior: true });
    b.solid('overlay', [[5, 2.25], [9, 2.9], [14, 3.65], [20, 4.25], [28, 4.65], [36, 4.95]], { tone: 0.15, row: 1, label: 'sectioncover', lean: -1 });
    const ct = b.solid('cartridge', [[39.2, 2.9], [46, 2.9], [47.4, 3.8], [95, 3.8], [97.4, 2.8]], { tone: 0.15, hot: true, interior: true, wash: true, washE: 0.98, row: 1, lean: -1 });
    const br = b.solid('barrel', [[37, 5.02], [56, 5.3], [98, 5.3], [110, 4.8], [118, 3.8], [122, 2.6]], { tone: 0.5 });
    const k = b.ink(47.6, 96.6, 3.25); k.host = 'cartridge'; k.whole = true;
    b.lay([['nib', 'feed', 'section', 'barrel'], ['overlay', ['cartridge', 'ink']]], 21);
    b.rest = (s) => { ct.mat.uniforms.uWashT.value = 47.6 + 49 * s.level; ct.mat.uniforms.uWash.value = 1 - 0.75 * sstep(0.1, 0.5, s.sec); };
    // off the piercing tube, a full one pushed on in its place
    b.act = (q, s) => { screw(br, 5.6 * hold(q, 0, 0.18, 0.82, 1) + 44 * hold(q, 0.16, 0.34, 0.68, 0.84), 5.6); ct.dt = 26 * hold(q, 0.32, 0.46, 0.54, 0.68); if (q < 0.5) s.level = Math.min(s.level, 0.06); else s.level = 1; b.rest(s); };
  },
  capless(b) {
    b.L = 146; b.dur = 7;
    const n = b.gold([[0, 0.3], [3, 0.8], [8.5, 1.85], [18, 1.88]], [[0, 1.36], [3.1, 1.69], [6.2, 1.85], [8.7, 1.9]], { len: 11, lift: 0, row: 2 });
    const fd = b.solid('feed', [[1.6, 1.3], [8.7, 1.71], [18.3, 1.71], [18.3, 2.4], [44, 2.4], [44, 3], [49, 3]], { tone: 0.6, noclip: true, interior: true, row: 2, label: 'feedstem' });
    const sl = b.solid('sleeve', [[45, 4], [56, 4]], { tone: 0.35, interior: true, row: 2, label: 'sleevepin' });
    const re = b.solid('reservoir', [[49.6, 3.32], [56.1, 3.32], [56.1, 4], [103, 4], [104, 3.4]], { tone: 0.15, interior: true, row: 2, lean: -1 });
    const sp = b.solid('spring', [[104.3, 3.28], [132.4, 3.28]], { tone: 0.2, interior: true, noclip: true, row: 2, flex: true });
    b.solid('fixed', [[26, 4.7], [47.6, 4.7], [47.6, 5.05], [78, 5.05]], { tone: 0.3, interior: true, row: 1, label: 'fixedcylinder' });
    const cm = b.solid('cam', [[26, 5.6], [90, 5.6]], { tone: 0.3, hot: true, interior: true, row: 1, lean: -1, label: 'camcylinder' });
    const sh = b.solid('shutter', [[26, 5.05], [47.2, 5.6]], { tone: 0.25, hot: true, flat: 0.5, interior: true, noclip: true, row: 1, flex: true });
    b.solid('front', [[6, 2.75], [9, 3.7], [14, 4.55], [20, 5.25], [30, 6], [52, 6.5], [76, 6.5]], { tone: 0.5, label: 'frontbarrel' });
    const rr = b.solid('rear', [[76, 6.5], [100, 6.45], [116, 6.25], [130, 5.8], [140, 5.3]], { tone: 0.5, lean: -1, label: 'rearbarrel' });
    const cp = b.solid('cap', [[133, 3.82], [134.3, 4.25], [138.4, 4.25], [140, 3.82], [140, 5.2], [143, 4.8], [146, 2.4]], { tone: 0.5, label: 'screwcap' });
    b.solid('clip', [[13, 6], [17, 8], [22, 8.3], [40, 8], [44, 7]], { tone: 0.25, flat: 0.35, noclip: true, host: 'front', sil: [[13, 5.2], [14.2, 6.1], [17, 7.4], [22, 7.9], [40, 7.6], [44, 6.75], [44, 6.2], [40, 7], [22, 7.3], [17, 6.8]] });
    const k = b.ink(57, 103, 3.45); k.host = 'reservoir'; k.whole = true;
    b.lay([[['front', 'clip'], 'rear', 'cap'], ['shutter', 'fixed', 'cam'], ['nib', 'feed', 'sleeve', ['reservoir', 'ink'], 'spring']], 20);
    // A twist of 150 degrees, read off the two slots in the cam cylinder: over the first part the rear one draws the nib in
    // 17 mm, and only then does the front one push the shutter 18 mm along the barrel and down across the mouth
    const between = (f, [a, z]) => clamp((f - a) / (z - a), 0, 1), NIB = [0.02, 0.6], DOOR = [0.4, 0.98];
    const RHO = 14, TH = 0.489, X0 = 25, Z0 = 4.9;
    b.act = (q) => {
      const f = hold(q, 0.05, 0.42, 0.62, 0.97), d = 17 * between(f, NIB), u = 18 * between(f, DOOR), a = f * 150 * PI / 180;
      [n, fd, sl, re].forEach((p) => { p.dt = d; }); [cm, rr, cp].forEach((p) => spin(p, a));
      bend(sp, d, (x, y, z) => [132.4 - (132.4 - x) * (1 - d / 28.1), y, z]);
      bend(sh, u, (x, y, z) => {
        const s = X0 - (x - u); if (s <= 0) return [x - u, y, z];
        const t = Math.min(s / RHO, TH), l = Math.max(0, s - RHO * TH), h = z - Z0;
        return [X0 - RHO * Math.sin(t) - l * Math.cos(t) - h * Math.sin(t), y, Z0 - RHO * (1 - Math.cos(t)) - l * Math.sin(t) + h * Math.cos(t)];
      }, false);
    };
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
  vane: ['wide vane', '広い羽弁'], vane2: ['narrow vane', '狭い羽弁'], membrane: ['dry skin', '内側の薄皮'], longcut: ['the long cut', '斜めの大きな削ぎ'], cheeks: ['shoulder pieces', '肩の削り片'], strip: ['spent strip', '抜き残りの鋼帯'], blank: ['flat blank', '抜いた板'], pierced: ['pierced blank', '孔をあけた板'], shaft: ['shaft', '羽軸'], reed: ['reed', '葦'], ferrule: ['ferrule', '口金'], holder: ['holder', 'ペン軸'],
  steelnib: ['steel nib', '鋼のペン先'], ink: ['ink', 'インク'],
  pin: ['pivot pin', '支点ピン'], endpiece: ['end piece', '尾端金具'], springbar: ['spring bar', '板ばね'], blindcap: ['blind cap', '尾栓カバー'],
  breather: ['breather tube', 'ブリーザーチューブ'], cone: ['wedge ring', '締め輪'], bushing: ['threaded bushing', 'ねじブッシュ'], housing: ['pump tube', 'ポンプ筒'], spring: ['spring', 'ばね'],
  clutchring: ['clutch ring', 'クラッチリング'], gasket: ['point gasket', '先端パッキン'], plug: ['sac plug', 'サック栓'], protector: ['sac protector', 'サック保護筒'], oring: ['O-ring', 'Oリング'],
  plungertube: ['plunger tube', 'プランジャー筒'], plungerknob: ['plunger knob', 'プランジャーノブ'], screw: ['screw', 'ねじ'], inlaidnib: ['inlaid nib', '象嵌ペン先'], sectioncover: ['section cover', '首軸カバー'],
  feedstem: ['feed stem', 'ペン芯'], sleevepin: ['sleeve and pin', 'スリーブとピン'], reservoir: ['reservoir', 'インクタンク'], fixedcylinder: ['fixed cylinder', '固定筒'], camcylinder: ['cam cylinder', 'カム筒'],
  shutter: ['shutter', 'シャッター'], frontbarrel: ['front barrel', '前軸'], rearbarrel: ['rear barrel', '後軸'], screwcap: ['screw cap', '尾ねじ'],
};

export { THREE, PI, PHI, ALPHA, REDUCED, clamp, sstep, ease, plane, CLIPS, SH, newShadow, castShadow, faceCuts, MODEL, FILES, asked, askModel, rAt, Builder, PENS, LABELS };
