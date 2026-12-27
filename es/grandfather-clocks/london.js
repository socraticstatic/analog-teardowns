// Written by scripts/build-es.mjs from grandfather-clocks/london.js. Change that file, not this one.
// The London clock, rebuilt from the British Museum's three photographs of it and its printed record (sources.js, bm).
// The case, the dial, the hands and the bell are drawn in 3D Builds (models/london holds each one's source, models/london.bin
// what the page loads). The front of the case, the dial and the front plate carry the museum's photographs themselves:
// live/london holds those pictures, laid flat, and is under their own licence, CC BY-NC-SA 4.0. The wheels are the ink page's own.
import * as THREE from 'three';
import { BARE, SOURCES } from './sources.js';
import { carved, cutOut, dialled, form, picture } from './amsterdam.js';
import { unpack } from "../../spinner/unpack.js";

const { Vector3 } = THREE, LIVE = "../../grandfather-clocks/live/london/", HANDS = [0, 1984], FRONT = 20, SECONDS = [1.6, 2027.1];   // the arbor of the hands, the back of the dial plate, the middle of the seconds ring
const POINT = 2.807, high = (y) => (961 - y) * POINT;   // one point of the photograph of the whole clock, in mm, and a height read off it
const at = (x, y, z = 0) => ({ at: [x, y, z] }), BELL = { ...at(4.3, 2093.5, -45.6), lean: 3.7 };
// a piece: its new solids, each [name, what it is made of, where it stands]
const NEW = {
  'dial-plate': [['dial_plate', 'dialBrass', at(...HANDS, FRONT)], ['collet', 'dialBrass', at(-37.5, 1969.6, FRONT + 2)], ['collet', 'dialBrass', at(41.8, 1969.6, FRONT + 2)], ['seconds_collet', 'dialBrass', at(0.3, 2027.8, FRONT + 2)]],
  'chapter-ring': [['chapter_ring', 'dialSilver', at(...HANDS, FRONT + 2)]], 'seconds-ring': [['seconds_ring', 'dialSilver', at(...SECONDS, FRONT + 2)]],
  bell: [['bell', 'castIron', BELL]], 'bell-nut': [['bell_nut', 'brassCast', BELL]], 'bell-stand': [['bell_stand', 'iron']], 'hand-collet': [['hand_collet', 'brass', at(...HANDS, 28.2)]],
};
// what the drawn page took from practice, and neither the photographs nor the record show
export const LEFT_OUT = ['chapter-ring-pins', 'seconds-ring-pins', 'spandrel-screws', 'dial-foot-pins', 'cannon-spring', 'going-click-spring', 'strike-click-spring', 'going-collet-pin', 'strike-collet-pin', 'hammer-spring-screw', 'going-collet', 'strike-collet', 'seat-screws', 'cock-screws', 'rating-nut'];

// what the museum's record names, with its wheel counts or its weight, and no photograph shows: the shape is worked out
export const RECORDED = ['going-great', 'centre-arbor', 'third-arbor', 'escape-arbor', 'pallets', 'pin-arbor', 'hoop-arbor', 'warning-arbor', 'going-weight', 'strike-weight', 'pendulum-rod', 'bob'];

export function asPhotographed(data) {
  const gone = data.bodies.filter(([, part]) => LEFT_OUT.includes(part)); data.hidden = [...data.hidden, ...gone.map(([i]) => i)]; data.bodies = data.bodies.filter((b) => !gone.includes(b));
  for (const part of LEFT_OUT) delete data.parts[part];
  for (const part of ['back-plate', 'detent-arbor', 'hand-collet', 'hand-pin']) data.parts[part][2] = 'photo';   // the photographs show each, or part of it
  for (const part of RECORDED) data.parts[part][2] = 'record';
  data.text.note = data.text.note.replace(/\d+ (pieces|piezas)/, `${data.bodies.length} piezas`);
  data.text.truth = data.text.truth.replace(/ (On the movement the bell is drawn|En el movimiento, la campana lleva)[^.]*\./, '');
}

// ---------- the museum's photographs laid on the solids
const shade = (hex) => { const c = new THREE.Color(hex).convertLinearToSRGB(), t = new THREE.DataTexture(new Uint8Array([c.r, c.g, c.b, 1].map((v) => Math.round(v * 255))), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
// The case was photographed square on. Whatever faces the front shows its own place in that picture; the sides, which no
// picture shows, are plain walnut in the shade of the plain mouldings; the back and the inside are bare.
function wears(base, whole, side, rough = 0.6) {
  const m = base.clone(); m.color.set('#ffffff'); m.clippingPlanes = base.clippingPlanes; m.userData = { ...base.userData }; m.toneMapped = false; m.envMapIntensity = 0.18; m.roughness = rough;
  const plain = new THREE.Color(side), sawn = new THREE.Color(BARE).multiplyScalar(0.8);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { whole: { value: whole }, plain: { value: plain }, sawn: { value: sawn } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 stands; varying vec3 vAt, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = stands; vN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D whole; uniform vec3 plain, sawn; varying vec3 vAt, vN;')
      .replace('#include <map_fragment>', `bool side = abs(vN.x) > .82 && abs(vN.x) > vN.z, reveal = vAt.z > 29. && vAt.y > 1800. && vAt.y < 2190., inner = vN.z < -.5 || (!reveal && abs(vN.x) > .6 && vN.x * vAt.x < 0. && vAt.y < 2180. && abs(vAt.x) > 60.) || (!side && (vAt.z < -150. || (vAt.z < -20. && vAt.y < 2180. && abs(vAt.x) < 150.)));
        diffuseColor.rgb = inner ? sawn : side ? plain : texture2D(whole, vec2(.5 + vAt.x / ${(POINT * 215).toFixed(3)}, 1. - (961. - vAt.y / ${POINT.toFixed(3)} - 15.) / 950.)).rgb;`)
      .replace('#include <opaque_fragment>', 'if (!gl_FrontFacing) outgoingLight = sawn;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'london case'; return m;
}
// a brass or inlaid piece that stands free: the photograph where it faces it, and the same again round the back
function round(base, whole) {
  const m = base.clone(); m.color.set('#ffffff'); m.clippingPlanes = base.clippingPlanes; m.userData = { clear: 1 }; m.toneMapped = false; m.envMapIntensity = 0.45; m.roughness = 0.4;
  m.onBeforeCompile = (s) => {
    s.uniforms.whole = { value: whole };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 stands; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = stands;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D whole; varying vec3 vAt;').replace('#include <map_fragment>', `diffuseColor.rgb = texture2D(whole, vec2(.5 + vAt.x / ${(POINT * 215).toFixed(3)}, 1. - (961. - vAt.y / ${POINT.toFixed(3)} - 15.) / 950.)).rgb;`);
  };
  m.customProgramCacheKey = () => 'london round'; return m;
}
const stood = (g, x = 0, y = 0, z = 0) => { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { a[3 * i] = p.getX(i) + x; a[3 * i + 1] = p.getY(i) + y; a[3 * i + 2] = p.getZ(i) + z; } g.setAttribute('stands', new THREE.BufferAttribute(a, 3)); return g; };
// where each point of a dial piece stands in the picture of the dial, 294 mm across. The rings are fitted to their own edges there.
const onDial = (g, name, x, y) => {
  const [cx, cy, sx, sy] = name === 'chapter_ring' ? [576.5, 587.5, 539.5 / 135.8, 545.5 / 135.8] : name === 'seconds_ring' ? [583, 415, 4, 4] : [576.5 + x * 3.985, 587.5 - y * 4, 3.985, 4], p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[2 * i] = (cx + p.getX(i) * sx) / 1176; uv[2 * i + 1] = 1 - (cy - p.getY(i) * sy) / 1176; } g.setAttribute('dial', new THREE.BufferAttribute(uv, 2)); return g;
};
// a moulding round an opening or a door: its section [in from the edge, forward], mitred at the corners
function framed([x0, y0, x1, y1], section, z) {
  const pos = [], ix = [], ring = section.length; for (const [sx, sy] of [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]) for (const [e, h] of section) pos.push(sx ? x1 - e : x0 + e, sy ? y1 - e : y0 + e, z + h);
  for (let k = 0; k < 4; k++) for (let i = 0; i < ring - 1; i++) { const a = k * ring + i, b = a + ring; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
const bead = (w, h, n = 10, low = 0) => Array.from({ length: n + 1 }, (_, i) => [w / 2 * (1 - Math.cos(i / n * Math.PI)), low + h * Math.sin(i / n * Math.PI)]);

export async function rebuild({ root, scale, bodiesOf, kindOf, material, made }) {
  const [solids, dial, castings, whole, front, date] = await Promise.all([unpack(THREE, new URL("../../grandfather-clocks/models/london.bin", import.meta.url).href, 1), picture('dial', LIVE), form('castings', LIVE), picture('case', LIVE), picture('front', LIVE), picture('date-wheel', LIVE)]);
  root.updateMatrixWorld(true);
  const put = (mesh, holder, use, [x, y, z] = [0, 0, 0]) => { mesh.userData = { ...use }; mesh.castShadow = mesh.receiveShadow = true; mesh.scale.setScalar(scale); mesh.position.set(x, y, z).multiplyScalar(scale); holder.attach(mesh); return mesh; };
  const special = (key, build) => { if (!made.has(key)) made.set(key, build()); return made.get(key); }, back = shade('#7a6446');
  const oldOf = (part) => { const old = []; bodiesOf(part).forEach((n) => n.traverse((o) => { if (o.isMesh) old.push(o); })); const holder = old[0].parent, use = { ...old[0].userData, part }; old.forEach((o) => o.removeFromParent()); return { holder, use }; };
  const flat = (kind, use, part) => special(`${kind} dial|${use.group}`, () => dialled(material(kind, use.group, use.layer, part), dial, back, kind === 'dialSilver' ? '#8d8478' : '#7a6446'));
  for (const [part, pieces] of Object.entries(NEW)) {
    const { holder, use } = oldOf(part);
    for (const [name, kind, where] of pieces) {
      const [x, y, z] = where?.at ?? [0, 0, 0], pictured = /^dial(Brass|Silver)$/.test(kind), mesh = new THREE.Mesh(pictured ? onDial(solids[name].clone(), name, x - HANDS[0], y - HANDS[1]) : solids[name], pictured ? flat(kind, use, part) : material(kind, use.group, use.layer, part));
      if (where?.lean) mesh.rotation.z = where.lean * Math.PI / 180; mesh.name = name; put(mesh, holder, use, [x, y, z]); kindOf.set(mesh, kind);
    }
  }
  // the face of the front plate and of the date wheel, through the camera of the photograph of the movement
  const v = new Vector3(), faced = (part, only, map, place, behind, edge) => bodiesOf(part)[0].traverse((o) => {
    if (!o.isMesh || !only.test(kindOf.get(o) ?? '')) return;
    const g = o.geometry.clone(), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).divideScalar(scale); [uv[2 * i], uv[2 * i + 1]] = place(v.x, v.y); }
    g.setAttribute('dial', new THREE.BufferAttribute(uv, 2)); o.geometry = g; const use = o.userData; o.material = special(`${part} face|${use.group}`, () => { const m = dialled(o.material, map, shade(behind), edge); m.envMapIntensity = 0.4; m.roughness = 0.42; m.metalness = 0.15; return m; });
  });
  faced('front-plate', /plate/, front, (x, y) => [(x + 63.1) / 125.9, (y - 1905.7) / 169.6], '#9d8263', '#b69a72');
  faced('date-wheel', /brass/, date, (x, y) => [0.5 + x / 81, 0.5 + (y - 1941.8) / 81], '#c5ab7a', '#c5ab7a');
  // the castings at the corners of the dial, one to a corner: outline and shade are the photograph's own, their height worked out from it
  bodiesOf('spandrels').forEach((node) => {
    const mid = new THREE.Box3().setFromObject(node).getCenter(new Vector3()), sx = Math.sign(mid.x), sy = Math.sign(mid.y / scale - HANDS[1]), old = []; node.traverse((o) => { if (o.isMesh) old.push(o); }); const holder = old[0].parent, use = { ...old[0].userData }; old.forEach((o) => o.removeFromParent());
    const full = castings.w, n = Math.floor(full * 0.46), { px } = castings, part = { w: n, h: n, px: new Uint8ClampedArray(n * n * 4) }, ox = sx < 0 ? 0 : full - n, oy = sy > 0 ? 0 : full - n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) part.px[(j * n + i) * 4 + k] = px[((j + oy) * full + i + ox) * 4 + k];
    const mm = (u, w, h) => [((ox + u * n) - 576.5) / 3.985, (587.5 - (oy + (1 - w) * n)) / 4, 2.2 + h * 5], g = carved(part, 2.5, mm), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ox + uv.getX(i) * n) / full, 1 - (oy + (1 - uv.getY(i)) * n) / full);
    const look = special('castings|dial', () => { const m = material('gilt', 'dial', 'dial', 'spandrels').clone(); m.color.set('#ffffff'); m.map = dial; m.alphaMap = cutOut(castings); m.alphaTest = 0.5; m.metalness = 0.25; m.roughness = 0.42; m.toneMapped = false; m.envMapIntensity = 0.6; m.userData = { clear: 1 }; return m; });
    put(new THREE.Mesh(g, look), holder, use, [...HANDS, FRONT]);
  });

  // the case
  const old = []; root.traverse((o) => { if (o.isMesh && o.userData.group === 'case') old.push(o); }); const holder = old[0].parent; old.forEach((o) => o.removeFromParent());
  const base = material('caseWood', 'case', 'case', 'case'), wood = special('seen|case', () => wears(base, whole, SOURCES.london.colors['caseDark'][4])), free = special('round|case', () => round(base, whole));
  const piece = (g, m, layer, name, where = [0, 0, 0]) => { const mesh = put(new THREE.Mesh(stood(g, ...where), m), holder, { group: 'case', layer, part: 'case' }, where); mesh.name = name; return mesh; }, closed = (g) => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
  for (const name of ['base', 'trunk', 'throat', 'hood_base', 'hood_sides', 'hood_door', 'entablature', 'blocking', 'caddy', 'door']) kindOf.set(piece(closed(solids[name]), wood, name === 'door' ? 'door' : /^(base|trunk|throat)$/.test(name) ? 'case' : 'hood', name), name === 'door' ? 'caseDoor' : 'caseWood');
  const unseen = special('unseen|case', () => { const m = base.clone(); m.clippingPlanes = base.clippingPlanes; m.color.copy(new THREE.Color(BARE).multiplyScalar(0.8)); return m; }); kindOf.set(piece(closed(solids.cheeks), unseen, 'case', 'cheeks'), 'caseWood');
  base.color.copy(new THREE.Color(BARE).multiplyScalar(0.8));   // and so is a cut through the wood
  const forward = (half) => (half - 57) * POINT - 1, corner = 69.9 * POINT;
  for (const s of [-1, 1]) {
    for (const name of ['column', 'capital', 'foot']) piece(solids[name].clone(), free, 'hood', name, [s * 68.7 * POINT, 0, 26]);
    kindOf.set(piece(closed(solids.block.clone()), wood, 'hood', 'block', [s * corner, 0, forward(74.7) - 13]), 'caseWood');
    piece(solids.ball_side.clone(), free, 'hood', 'ball', [s * corner, high(92.6), forward(74.7) - 13]);
  }
  piece(solids.ball_middle.clone(), free, 'hood', 'ball', [0, high(51), -62]);
  // the wings sweep back a little; the picture shows only how wide they spread
  const winged = (name) => { const g = solids[name].clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)); p.setZ(i, p.getZ(i) * (1 - Math.min(0.6, x / 60)) - 0.34 * Math.max(0, x - 6)); } g.computeVertexNormals(); return g; };
  piece(winged('eagle_middle'), free, 'hood', 'eagle', [0.6, high(41), -62]);
  { const g = winged('eagle_side'); for (const s of [-1, 1]) { const own = closed(g.clone()); if (s > 0) { own.scale(-1, 1, 1); const i = own.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; own.computeVertexNormals(); } piece(own, free, 'hood', 'eagle', [s * corner, high(84), forward(74.7) - 13]); } }
  // the half round moulding of the door, and the hollow edge round the dial
  const D = [46.5 * POINT, high(753.2), high(367)]; piece(framed([-D[0], D[1], D[0], D[2]], [[0, 0], ...bead(5.8 * POINT, 5.4, 10, 2.4), [5.8 * POINT, 0]], -0.9), wood, 'door', 'door moulding');
  piece(framed([-54.4 * POINT, high(308.4), 54.4 * POINT, high(199.8)], [[0, 0], [0.4, 2], [2, 2.6], [4, 1.6], [6.6, -6], [6.6, -17]], 47), wood, 'hood', 'edge of the glass');
  // the lenticle: a brass ring and its glass
  const lens = [0.7 * POINT, high(584.4), 4], ring = new THREE.LatheGeometry([[56.4, -8], [56.4, 3.6], [58, 5.4], [60.6, 5.8], [63.4, 4.6], [66, 1.6], [66.4, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 72); ring.rotateX(Math.PI / 2); piece(ring, free, 'door', 'lenticle', lens);
  const pane = new THREE.CircleGeometry(56.4, 48); const glass = put(new THREE.Mesh(pane, material('glass', 'case', 'door', 'case')), holder, { group: 'case', layer: 'door', part: 'case' }, [lens[0], lens[1], 2]); glass.castShadow = false;
}

// The hands, their outlines and piercings drawn over the photograph of the dial, each with its ringed boss
let solidHands; export async function hand(which, turn, z) {
  solidHands ??= unpack(THREE, new URL("../../grandfather-clocks/models/london.bin", import.meta.url).href, 1); const s = await solidHands;
  const material = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.34, metalness: 0.3, envMapIntensity: 0.7 }); material.toneMapped = false; material.userData = { clear: 1 };
  const made = new THREE.Group(); made.position.set(HANDS[0] / 100, HANDS[1] / 100, which === 'hour' ? 0.244 : 0.266); made.rotation.z = -turn * Math.PI * 2;
  for (const [name, up] of [[`${which}_hand`, 0], ...(which === 'minute' ? [['boss', 1]] : [])]) { const m = new THREE.Mesh(s[name], material); m.scale.setScalar(0.01); m.position.z = up / 100; m.castShadow = true; m.userData = { group: 'hands', layer: 'hands', part: `${which}-hand`, drawn: 1 }; made.add(m); }
  return { made, material };
}
