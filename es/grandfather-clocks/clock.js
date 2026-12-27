// Written by scripts/build-es.mjs from grandfather-clocks/clock.js. Change that file, not this one.
// One clock: its solids (live/<id>.glb), what each is made of, and how it moves (live/<id>.json).
// Shapes, tooth counts and motion are taken from the ink pages' own model, piece by piece. What may be coloured, and what
// is left out, is settled in sources.js; three dials and their hands are drawn new in faces.js.
import * as THREE from 'three';
import { GLTFLoader } from "../../vendor/three-0.160/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "../../vendor/three-0.160/libs/meshopt_decoder.module.js";
import * as amsterdam from './amsterdam.js';
import * as comtoise from './comtoise.js';
import * as harborough from './harborough.js';
import * as london from './london.js';
import { keep } from './kept.js';
import { DATES, dateTurn } from "../../grandfather-clocks/dates.js";
import { plain, FACES, face as picture, hand, lay } from "../../grandfather-clocks/faces.js";
import { BARE, SOURCES, WORDS, rests } from './sources.js';
import { fretwork, rooster, traced } from "../../grandfather-clocks/traced.js";

const { Vector3, Quaternion, Box3 } = THREE, TAU = Math.PI * 2;
export const SCALE = 0.01;   // the models are in millimetres; the scene is in tenths of a metre
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ---------- what things are made of
const metal = (color, rough) => ({ color, rough, metal: 1 }), stuff = (color, rough = 0.7) => ({ color, rough, metal: 0 }), wood = (color, rough = 0.55) => ({ color, rough, metal: 0, grain: 1 });
export const KIND = {
  brass: metal('#dfb562', 0.3), plate: metal('#dab061', 0.36), count: metal('#dfb562', 0.34), dialBrass: metal('#cfa14a', 0.42), brassCast: metal('#c79543', 0.5), trainDark: metal('#46392d', 0.45), strap: metal('#7a5a48', 0.6), brassGilt: metal('#e2b455', 0.38), gilt: metal('#e2b455', 0.38), caseBrass: metal('#d8a94c', 0.34), caseFlute: metal('#c99b45', 0.4),
  bell: metal('#c99a62', 0.24), bronze: metal('#c99a62', 0.24), silver: metal('#dcdcd6', 0.42), pewter: metal('#a9abab', 0.45), tin: metal('#b8babb', 0.42), lead: metal('#7d8187', 0.62), weight: metal('#7d8187', 0.6),
  steel: metal('#c3c7cc', 0.3), ironBright: metal('#b7bbc0', 0.34), pallet: metal('#dfe3e8', 0.2), iron: metal('#6a6c70', 0.5), castIron: metal('#55565a', 0.62), sheet: metal('#4a4f5c', 0.4), blued: metal('#2f4a9c', 0.28),
  gut: stuff('#c39a62', 0.6), hemp: stuff('#b79a6c', 0.9), thread: stuff('#d8ccb4', 0.9), ink: stuff('#171b28', 0.6), enamel: stuff('#f7f3e8', 0.22), paint: { ...stuff('#f1eadb', 0.45), pale: 1 }, paintGreen: stuff('#476552', 0.5), dialDark: stuff('#2a2c33', 0.5), bush: stuff('#d8c7a0', 0.6),
  oak: wood('#a87b48'), wood: wood('#9a6d40'), pine: wood('#c9a26a'), walnut: wood('#6d472c'), walnutDark: wood('#4a2f1e'), walnutInner: wood('#8a6340', 0.8), walnutFigured: wood('#7a5030', 0.42),
  caseWood: wood('#7a5030'), caseDark: wood('#4a2f1e'), caseHead: wood('#6d472c'), caseDoor: wood('#7f5433'), caseInlay: stuff('#dfc498', 0.5), caseBlue: stuff('#4f6f8f', 0.6), caseRed: stuff('#963a2c', 0.6), caseInk: stuff('#2a2520', 0.6), caseRing: wood('#6d472c'),
  dialFace: metal('#e0b35a', 0.46), dialSilver: metal('#f4f2ec', 0.5), dateFace: metal('#f4f2ec', 0.5), glass: { color: '#eef2ee', rough: 0.05, metal: 0, clear: 0.12 },
};
// the Franche-Comté movement is forged and filed, not polished: its photographs show grain in the iron, the bell and the lead, and soft lights on the brass
const FORGED = { iron: [0.56, 0.2], ironBright: [0.4, 0.09], bronze: [0.44, 0.1], lead: [0.5, 0.26], brass: [0.4, 0.06], sheet: [0.6, 0.26] };
// the Amsterdam movement: brushed plates, a dull gray bell, a count wheel gone green and brown, wheels gone dark
const WORN = { plate: [0.42, 0.12, 'brushed'], brass: [0.34, 0.03, '', 1], count: [0.5, 0.34], castIron: [0.5, 0.04, '', 0.45], trainDark: [0.45, 0.06], ironBright: [0.38, 0.08], iron: [0.5, 0.14], brassCast: [0.5, 0.12], dialDark: [0.6, 0.4] };
// Market Harborough: dull, handled brass with dust on it, rusted steel, a pitted bell
const AGED = { plate: [0.7, 0.05, '', 0], brass: [0.38, 0.05, '', 0.95], count: [0.6, 0.05, '', 0], brassCast: [0.44, 0.07, '', 0.95], strap: [0.6, 0.08, '', 0], castIron: [0.52, 0.16, '', 0], ironBright: [0.55, 0.16], iron: [0.6, 0.2], sheet: [0.45, 0.12], trainDark: [0.55, 0.1], lead: [0.75, 0.4] };
// London: handled brass, bright steel levers and dark ones, a cast gray bell with a rough skin
const KEPT = { plate: [0.46, 0.08, '', 0.6], brass: [0.34, 0.04, '', 0.9], brassCast: [0.44, 0.07, '', 0.9], count: [0.42, 0.06, '', 0.7], steel: [0.36, 0.06], iron: [0.5, 0.14], ironBright: [0.36, 0.06], castIron: [0.5, 0.14, '', 0.35] };
const REBUILT = { amsterdam, comtoise, harborough, london }, WORKED = { amsterdam: WORN, comtoise: FORGED, harborough: AGED, london: KEPT };
// what no source gives a colour to: bare plaster
const PLASTER = { color: BARE, rough: 0.95, metal: 0, pale: 1 };
const GRAIN = `
  float gh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float gn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gh(i), gh(i + vec3(1, 0, 0)), f.x), mix(gh(i + vec3(0, 1, 0)), gh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(gh(i + vec3(0, 0, 1)), gh(i + vec3(1, 0, 1)), f.x), mix(gh(i + vec3(0, 1, 1)), gh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;

function make(spec, map, clip) {
  const m = new THREE.MeshStandardMaterial({ color: spec.color, roughness: spec.rough, metalness: spec.metal, map: map ?? null, side: THREE.DoubleSide, transparent: !!spec.clear, opacity: spec.clear ?? 1, depthWrite: !spec.clear });
  m.envMapIntensity = spec.metal ? 1 : spec.pale ? 0.36 : 0.55; if (!spec.metal && spec.color !== '#f7f3e8') m.color.multiplyScalar(spec.pale || spec.seen ? 1 : 0.8);
  m.userData = { clear: spec.clear ?? 1 }; if (spec.seen) { m.toneMapped = false; if (spec.forged && spec.metal) plain(m.color); if (!spec.metal) m.envMapIntensity = 0.3; }   // a sampled shade is shown as sampled
  if (clip) { m.clippingPlanes = [clip]; m.clipShadows = true; m.shadowSide = THREE.DoubleSide; }
  if (spec.forged) {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;${GRAIN}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${spec.brushed ? 'float f1 = gn(vAt * vec3(1.4, .02, 1.)), f2 = gn(vAt * vec3(6., .05, 1.) + 7.)' : 'float f1 = gn(vAt * .16), f2 = gn(vAt * .55 + 7.)'}, fw = (f1 * .6 + f2 * .4 - .5) * 2.; diffuseColor.rgb *= 1. + fw * ${spec.forged.toFixed(2)}; roughnessFactor = clamp(roughnessFactor - fw * ${spec.even ? '.02' : '.16'}, .05, 1.);`);
    };
    m.customProgramCacheKey = () => `forged${spec.forged}${spec.brushed ?? ''}${spec.even ?? ''}`;
  }
  if (spec.grain || clip) {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrain;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGrain;${GRAIN}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${spec.grain ? 'float g1 = gn(vGrain * vec3(7., .55, 7.) + gn(vGrain * vec3(1.5, .3, 1.5)) * 3.), g2 = gn(vGrain * vec3(42., 1.6, 42.)); diffuseColor.rgb *= .74 + .34 * g1 + .16 * g2;' : ''}`)
        // the inside of a sliced board is what a saw would show: flat end grain
        .replace('#include <opaque_fragment>', clip ? 'if (!gl_FrontFacing) outgoingLight = diffuse * 1.15 + vec3(.05, .035, .02);\n#include <opaque_fragment>' : '#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => `${spec.grain ? 'grain' : ''}${clip ? 'cut' : ''}`;
  }
  return m;
}

// ---------- reading one clock
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), pictures = new THREE.TextureLoader();
export async function read(id) {
  const [file, data] = await Promise.all([loader.loadAsync(`../../grandfather-clocks/live/${id}.glb`), fetch(`live/${id}.json`).then((r) => { if (!r.ok) throw new Error(`../../grandfather-clocks/live/${id}.json: ${r.status}`); return r.json(); })]);
  const [cover, basis] = WORDS[id] ?? []; if (cover) data.text.cover.text = cover; if (basis) data.text.truthCase = basis;
  const screws = id === 'mora' && data.bodies.filter(([, part]) => part === 'dial-screws').map(([i]) => i);
  REBUILT[id]?.asPhotographed(data); keep(id, data);
  const root = new THREE.Group(), nodes = []; root.scale.setScalar(SCALE); root.add(file.scene);
  file.scene.traverse((o) => { const m = /^n(\d+)$/.exec(o.name); if (m) nodes[+m[1]] = o; });
  const clip = new THREE.Plane(new Vector3(0, 0, -1), 1e4), made = new Map(), art = {};
  if (id === 'london') for (const k of ['dateFace']) { art[k] = await pictures.loadAsync(`../../grandfather-clocks/live/london-${k}.webp`); art[k].colorSpace = THREE.SRGBColorSpace; art[k].anisotropy = 8; }
  const drawn = FACES[id], leave = SOURCES[id].leave; if (drawn) art[drawn.on] = picture(id, SOURCES[id].colors);
  const isCase = (layer) => /^(case|hood|door)$/.test(layer);

  const hidden = new Set(data.hidden), bodies = [], boxes = new Map();
  for (const i of data.hidden) nodes[i].visible = false;
  // a piece keeps materials of its own group, so that a group can fade while the rest stays solid
  const material = (named, group, layer, part = '') => {
    const r = rests(id, named, part, data.parts[part]?.[2]), bare = r.grade === 'bare', key = `${bare ? (art[named] ? `bare ${named}` : 'bare') : r.kind}|${group}`;
    if (!made.has(key)) { let spec = KIND[r.kind] ?? KIND.iron; const f = WORKED[id]?.[r.kind]; if (f) spec = { ...spec, rough: f[0], forged: f[1], brushed: f[2], metal: f[3] ?? spec.metal, even: f[3] !== undefined }; made.set(key, make(bare ? PLASTER : r.hex ? { ...spec, color: drawn?.on === named ? '#ffffff' : r.hex, seen: 1 } : spec, art[named] ?? null, isCase(layer) ? clip : null)); }
    return made.get(key);
  };
  const bodiesOf = (part) => data.bodies.filter((b) => b[1] === part).map((b) => nodes[b[0]]);
  const kindOf = new Map(), owner = new Map(data.bodies.map(([i, part]) => [nodes[i], part]));
  root.updateMatrixWorld(true);
  for (const [i, layer] of Object.entries(data.layers)) {
    const node = nodes[i]; let q = node; while (q && !owner.has(q)) q = q.parent; const part = q ? owner.get(q) : layer;
    const group = groupOf(layer, part, data.parts[part]?.[0] ?? '');
    for (const mesh of node.children) if (mesh.isMesh) {
      if (mesh.material.name === 'blur') { mesh.visible = false; continue; }
      const kind = mesh.material.name; if (drawn && group === 'dial' && part === 'dial' && /^(ink|gilt|paintGreen)$/.test(kind)) { mesh.visible = false; continue; } if (drawn && kind === drawn.on) lay(mesh, id);
      if (leave && isCase(layer)) { mesh.visible = false; continue; } if (id === 'connecticut' && kind === 'caseDark') drop(mesh, (p) => p.y > 19 && Math.abs(p.x) < 1);
      if (id === 'roxbury' && isCase(layer)) drop(mesh, (p) => p.y > 20.3 && p.z > 0.42 && p.z < 0.52);
      kindOf.set(mesh, kind); mesh.material = material(mesh.material.name, group, layer, part); mesh.castShadow = !mesh.material.transparent; mesh.receiveShadow = true; mesh.userData = { group, layer, part };
    }
  }
  if (id === 'comtoise' || id === 'roxbury') {
    const outlines = await traced(), node = id === 'comtoise' ? bodiesOf('fronton')[0] : bodiesOf('case')[0] ?? root, was = new Box3().setFromObject(node);
    const [use, solids] = id === 'comtoise' ? [{ group: 'dial', layer: 'dial', part: 'fronton' }, rooster(outlines, was.min.z + 0.03)] : [{ group: 'case', layer: 'hood', part: 'case' }, fretwork(outlines)];
    if (id === 'comtoise') node.traverse((o) => { if (o.isMesh) { Object.assign(use, { group: o.userData.group, layer: o.userData.layer }); o.visible = false; } });
    for (const g of solids) { const m = new THREE.Mesh(g, material(id === 'comtoise' ? 'brassCast' : 'caseHead', use.group, use.layer, use.part)); m.scale.setScalar(1 / SCALE); m.castShadow = m.receiveShadow = true; m.userData = { ...use }; root.add(m); root.updateMatrixWorld(true); node.attach(m); }
  }
  await REBUILT[id]?.rebuild({ root, scale: SCALE, bodiesOf, kindOf, material, made });
  if (id === 'mora') { heal(screws.map((i) => nodes[i]), bodiesOf('dial')[0], made.get('paint|dial')); petals(file.scene, material); }
  for (const [i, part] of data.bodies) {
    const node = nodes[i], box = new Box3().setFromObject(node); let group = '', layer = ''; node.traverse((o) => { if (o.isMesh && o.userData.group) ({ group, layer } = o.userData); });
    if (box.isEmpty()) continue;
    const [name, step] = data.parts[part] ?? [part, 0];
    bodies.push({ node, part, name: name.replace(/\?$/, ''), step, group, layer, shown: node.visible, box, at: box.getCenter(new Vector3()), size: box.getSize(new Vector3()), spot: spot(node, box), home: node.position.clone(), away: new Vector3(), order: 0 });
  }
  // some of the drawn cases have no board behind the join of hood and trunk; from the front, sliced, that would be a hole
  const shell = new Box3(), face = new Box3(); file.scene.traverse((o) => { if (o.isMesh && o.userData.group === 'case') shell.union(new Box3().setFromObject(o)); }); for (const b of bodies) if (b.group === 'dial') face.union(b.box);
  if (!shell.isEmpty() && id !== 'london') {
    const tall = shell.max.y - shell.min.y, board = new THREE.Mesh(new THREE.PlaneGeometry((face.max.x - face.min.x) * 0.86, tall * 0.6), material('caseDark', 'case', 'case'));
    board.position.set((face.min.x + face.max.x) / 2, face.min.y - tall * 0.17, shell.min.z + 0.02).divideScalar(SCALE); board.scale.setScalar(1 / SCALE); board.userData = { group: 'case', layer: 'case', part: 'case' }; board.receiveShadow = true; root.add(board);
  }
  // Cut open, the solid parts of a case show a flat sawn face: a sheet in the cutting plane, drawn only where the plane
  // is inside wood, which is where more backs than fronts lie behind it
  const cap = new THREE.Group(), mark = (side, op) => new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, depthTest: false, clippingPlanes: [clip], stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op });
  const marks = [mark(THREE.BackSide, THREE.IncrementWrapStencilOp), mark(THREE.FrontSide, THREE.DecrementWrapStencilOp)], solids = [];
  file.scene.updateMatrixWorld(true); file.scene.traverse((o) => { if (o.isMesh && o.userData.group === 'case' && /^case(Wood|Dark|Head|Door)$/.test(kindOf.get(o)) && closed(o.geometry)) solids.push(o); });
  for (const o of solids) for (const m of marks) { const x = new THREE.Mesh(o.geometry, m); x.matrixAutoUpdate = false; x.matrix.copy(o.matrixWorld); x.renderOrder = 3; cap.add(x); }
  if (solids.length) {
    const wood = made.get('caseWood|case') ?? made.get('walnut|case') ?? solids[0].material, sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: wood.toneMapped, color: wood.color.clone().multiplyScalar(1.15).add(new THREE.Color(0.05, 0.035, 0.02)), stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 0, stencilFail: THREE.ZeroStencilOp, stencilZFail: THREE.ZeroStencilOp, stencilZPass: THREE.ZeroStencilOp }));
    const wide = shell.getSize(new Vector3()), mid = shell.getCenter(new Vector3()); sheet.scale.set(wide.x * 1.1, wide.y * 1.1, 1); sheet.position.copy(mid); sheet.renderOrder = 4; cap.add(sheet); cap.userData.sheet = sheet;
  }
  cap.visible = false;
  const ring = DATES[id] && calendar(bodiesOf(DATES[id].part)[0], DATES[id]);
  // the hands as photographed, put on at the time the old ones showed, so that they turn with the same wheels
  if (drawn || REBUILT[id]?.hand) {
    const was = shown({ root, nodes, data, period: data.period });
    for (const [which, turn] of [['hour', was.hour / 12], ['minute', was.minute]]) {
      const node = bodiesOf(`${which}-hand`)[0], z = new Box3().setFromObject(node).min.z, r = rests(id, id === 'connecticut' ? 'pewter' : id === 'comtoise' ? 'brass' : 'sheet', `${which}-hand`, 'photo');
      const { made: h, material: m } = REBUILT[id]?.hand ? await REBUILT[id].hand(which, turn, z) : hand(id, which, { ...KIND[r.kind], color: r.hex ?? KIND[r.kind].color }, turn, z); let turns = node; node.traverse((o) => { if (o.isMesh) { o.visible = false; o.userData.old = true; turns = o.parent; } }); made.set(`${which}|hands`, m); root.add(h); h.scale.setScalar(1 / SCALE); h.position.divideScalar(SCALE); root.updateMatrixWorld(true); turns.attach(h);
    }
  }
  const rest = nodes.map((o) => o && { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() });
  const groups = {}; for (const [key, m] of made) (groups[key.split('|')[1]] ??= []).push(m);
  const clock = { id, data, root, nodes, bodies, groups, clip, cap, marks, made, rest, ring, period: data.period };
  spread(clock);
  return clock;
}
// ---------- the date
function calendar(node, { at: [x, y] }) {
  const ring = new THREE.Group(); ring.matrixAutoUpdate = false; ring.add(...node.children); node.add(ring); node.updateWorldMatrix(true, false);
  ring.userData = { mid: node.worldToLocal(new Vector3(x, y, 0)), ax: new Vector3(0, 0, 1).transformDirection(node.matrixWorld.clone().invert()) };
  return ring;
}
export function dated(clock, day) {
  const r = clock.ring; if (!r || r.userData.day === day) return false;
  const { mid, ax } = r.userData; r.userData.day = day;
  r.matrix.makeTranslation(mid.x, mid.y, mid.z).multiply(new THREE.Matrix4().makeRotationAxis(ax, dateTurn(clock.id, day))).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z)); r.matrixWorldNeedsUpdate = true;
  return true;
}
// The drawn Mora dial had two screws through it, on the VII and the V. No photograph shows them: the dial is made good there.
function heal(screws, dial, paint) {
  for (const node of screws) {
    const c = new Box3().setFromObject(node).getCenter(new Vector3()), plug = new THREE.Mesh(new THREE.CircleGeometry(0.026, 24), paint); plug.userData = { group: 'dial', layer: 'dial', part: 'dial' }; plug.receiveShadow = true;
    plug.position.set(c.x, c.y, -0.039); dial.attach(plug);
  }
}
// The Mora door as photographed: a black oval with four pale petals, three quarters of the way down it, where the drawn
// page had a round window. Sizes in millimetres, read off the photograph against the door's own height.
function petals(scene, material) {
  const doors = [], own = { group: 'case', layer: 'case', part: 'case' }; let ring;
  scene.traverse((o) => { if (!o.isMesh || o.userData.layer !== 'case') return; const b = new Box3().setFromObject(o); if (o.material === material('caseDoor', 'case', 'case')) doors.push(b); if (o.material === material('caseRing', 'case', 'case') && !(ring?.[1].min.y < b.min.y)) ring = [o, b]; });   // the lower ring: the upper one frames the dial
  const door = doors[0], hole = ring[1].getCenter(new Vector3()), z = door.max.z / SCALE, oval = [0, door.max.y / SCALE - 0.745 * (door.max.y - door.min.y) / SCALE]; ring[0].visible = false;
  const put_ = (shape, kind, x, y, deep, lift) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: 40 }), material(kind, 'case', 'case')); m.position.set(x, y, z + lift); m.castShadow = m.receiveShadow = true; m.userData = own; scene.add(m); };
  const round = (w, h) => new THREE.Shape().absellipse(0, 0, w, h, 0, TAU), leaf = (long, wide, up) => { const s = new THREE.Shape(), at_ = (a, b) => (up ? [b, a] : [a, b]); s.moveTo(...at_(4, 0)); s.quadraticCurveTo(...at_(long * 0.55, wide), ...at_(long, 0)); s.quadraticCurveTo(...at_(long * 0.55, -wide), ...at_(4, 0)); return s; };
  put_(round(37, 37), 'caseDoor', hole.x / SCALE, hole.y / SCALE, 5, -5.2);
  put_(round(43, 57), 'caseInk', ...oval, 0.8, 0.1);
  for (const [long, wide, up] of [[52, 9, true], [-52, 9, true], [38, 8, false], [-38, 8, false]]) put_(leaf(long, wide, up), 'caseInlay', ...oval, 0.6, 0.9);
}
// takes out the triangles that lie wholly where the photographs show nothing: the middle finial of the Connecticut clock,
// and the drilled board that stood in for the Roxbury fretwork
function drop(mesh, gone) {
  const g = mesh.geometry, ix = g.index.array, p = new Vector3(), out = Array.from({ length: g.attributes.position.count }, (_, i) => gone(p.fromBufferAttribute(g.attributes.position, i).applyMatrix4(mesh.matrixWorld))), keep = [];
  for (let i = 0; i < ix.length; i += 3) if (!(out[ix[i]] && out[ix[i + 1]] && out[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  if (keep.length < ix.length) g.setIndex(keep);
}
// every edge met by two faces, once each way
function closed(g) {
  const ix = g.index?.array, p = g.attributes.position; if (!ix) return false;
  const at = new Map(), id = []; for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; if (!at.has(k)) at.set(k, at.size); id.push(at.get(k)); }
  const n = at.size, sum = new Map(); for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { const a = id[ix[t + k]], b = id[ix[t + (k + 1) % 3]]; if (a === b) continue; const e = Math.min(a, b) * n + Math.max(a, b); sum.set(e, (sum.get(e) ?? 0) + (a < b ? 1 : -1)); }
  return [...sum.values()].every((v) => v === 0);
}
// where a name can point: the piece's own surface nearest its middle, which in a ring or a fork is not the middle itself
function spot(node, box) {
  const mid = box.getCenter(new Vector3()), p = new Vector3(), best = mid.clone(); let near = Infinity;
  node.traverse((o) => { if (!o.isMesh || !o.visible) return; const a = o.geometry.attributes.position, hop = Math.max(1, Math.floor(a.count / 500)); for (let i = 0; i < a.count; i += hop) { const d = p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).distanceToSquared(mid); if (d < near) { near = d; best.copy(p); } } });
  return best;
}
function groupOf(layer, part, name) {
  if (/^(case|hood|door)$/.test(layer)) return 'case';
  if (layer === 'weights') return /strike|striking/.test(part) ? 'strikeweight' : 'weights';
  if (layer === 'pend') return 'pend';
  if (layer === 'esc' || (layer === 'going' && /escape|crown wheel|pallet|verge/.test(name))) return 'esc';
  if (layer === 'going') return 'going'; if (layer === 'motion') return 'motion'; if (layer === 'hands') return 'hands';
  if (/^(strike|work|hammer|count|half|bells|above)$/.test(layer) || /^bell|hammer/.test(part)) return 'strike';
  if (/^(dial|front|cal|alarm)$/.test(layer)) return 'dial';
  if (/^(seat|board)$/.test(layer) || /seat|^board/.test(part)) return 'seat';
  return /front/.test(part) || layer === 'plateF' ? 'front' : 'frame';
}

// ---------- taking it apart: every piece slides along the clock's own depth, outermost first, in the trade's order of steps
function spread(clock) {
  const works = clock.bodies.filter((b) => !['weights', 'strikeweight', 'pend', 'case'].includes(b.group)), box = new Box3(); works.forEach((b) => box.union(b.box));
  const size = box.getSize(new Vector3()), frame = clock.bodies.filter((b) => ['frame', 'front'].includes(b.group) && !/seat|board/.test(b.part)), mid = new Box3(); (frame.length ? frame : works).forEach((b) => mid.union(b.box));
  const centre = mid.getCenter(new Vector3()), steps = [...new Set(clock.bodies.map((b) => b.step))].sort((a, b) => a - b); clock.works = box; clock.middle = centre; clock.steps = steps;
  for (const b of clock.bodies) b.on = clock.bodies.find((c) => c !== b && c.part === clock.data.rides[b.part]);
  for (const b of clock.bodies) {
    b.order = steps.indexOf(b.step); const d = b.at.z - centre.z;
    b.away.set(0, 0, d * 2.1);
    if (b.group === 'weights' || b.group === 'strikeweight' || b.group === 'pend') b.away.set(0, -size.y * 1.1, d * 2.1);
    else if (/^bell/.test(b.part)) b.away.y = size.y * 0.32;
    else if (/seat|^board/.test(b.part) || b.layer === 'board') b.away.set(0, -size.y * 0.3, 0);
  }
}

// ---------- motion
const turn = new Quaternion(), axis = new Vector3(), at = (a, x) => { const i = Math.min(a.length - 2, Math.floor(x)), f = x - i; return a[i] + (a[i + 1] - a[i]) * f; };
const put = (clock, i, from, angle, ax, p, s) => {
  const o = clock.nodes[i], r = from ?? clock.rest[i]; o.position.copy(r.p); o.quaternion.copy(r.q); o.scale.copy(r.s);
  if (ax && angle) o.quaternion.premultiply(turn.setFromAxisAngle(axis.fromArray(ax), angle % TAU));
  if (p) { o.position.x += p[0]; o.position.y += p[1]; o.position.z += p[2]; } if (s) { o.scale.x += s[0]; o.scale.y += s[1]; o.scale.z += s[2]; }
};
export function still(clock) { clock.nodes.forEach((o, i) => { const r = clock.rest[i]; o.position.copy(r.p); o.quaternion.copy(r.q); o.scale.copy(r.s); }); }

// The time the hands stand at when the clock is at rest, in seconds after twelve, read off the hands themselves:
// each points where its furthest reach from its own arbor is. A clock with one hand is read from that hand alone.
export function shown(clock) {
  const v = new Vector3(), pole = new Vector3(), read = { 1: null, 12: null }; clock.root.updateMatrixWorld(true);
  for (const [i, m] of Object.entries(clock.data.go)) {
    const node = clock.nodes[i], turns = m.h ?? m.r, hours = turns && Math.round(TAU / Math.abs(turns) * clock.period / 3600); if (!(hours in read) || Math.abs(m.ax?.[2] ?? 0) < 0.9) continue;
    node.getWorldPosition(pole);
    node.traverse((o) => { if (!o.isMesh || o.userData.group !== 'hands' || o.userData.drawn) return; const a = o.geometry.attributes.position; for (let k = 0; k < a.count; k++) { v.fromBufferAttribute(a, k).applyMatrix4(o.matrixWorld).sub(pole); const far = Math.hypot(v.x, v.y); if (far > (read[hours]?.far ?? 0)) read[hours] = { far, turn: ((Math.atan2(v.x, v.y) / TAU) + 1) % 1 }; } });
  }
  const hour = (read[12]?.turn ?? 0) * 12, minute = read[1]?.turn;
  return { seconds: (minute == null ? hour : Math.round(hour - minute) + minute) * 3600, hour, minute };
}

// swings: pendulum periods gone by, for the pendulum. train: the same count for the wheels, which can be run ahead of it.
// set: how much of train went into setting the hands, which lets no cord off the barrels
export function going(clock, swings, train = swings, smooth = false, set = 0) {
  const times = (v, k) => v && v.map((x) => x * k);
  for (const [i, m] of Object.entries(clock.data.go)) {
    const beats = m.a && Math.abs(m.a[m.a.length - 1]) < 1e-3, n = beats ? swings : train, run = beats ? n : n - set, whole = Math.floor(n), part = n - whole, on = m.h ?? m.r ?? m.a?.[m.a.length - 1] ?? 0;
    const angle = m.a && !(smooth && !beats) ? whole * (beats ? 0 : on) + at(m.a, part * (m.a.length - 1)) : n * on;
    put(clock, i, null, angle, m.ax, m.p?.length === 1 ? times(m.p[0], Math.min(run, 9e3)) : m.p?.[Math.round(part * (m.p.length - 1))], m.s?.length === 1 ? times(m.s[0], Math.min(run, 9e3)) : m.s?.[Math.round(part * (m.s.length - 1))]);
  }
}
// how much of each piece's way out has been travelled, 0 to 1 over the whole order
export function apart(clock, p) {
  const n = clock.steps.length + 1, shift = new Vector3(), turnBack = new Quaternion();
  const out = (b) => { const t = clamp((p * n - b.order) / 1.6); return t * t * (3 - 2 * t); };
  for (const b of clock.bodies) {
    const e = out(b), with_ = b.on ? Math.max(out(b.on), e) : 0; b.node.position.copy(b.home); b.node.visible = b.shown && !b.quiet && !(e > 0.96 && ['weights', 'strikeweight', 'pend'].includes(b.group)); if (!e && !with_) continue;
    shift.copy(b.away).multiplyScalar(e); if (with_ > e) shift.addScaledVector(b.on.away, with_ - e);   // it rides on its carrier until its own turn comes
    shift.divideScalar(SCALE); b.node.parent.getWorldQuaternion(turnBack).invert(); b.node.position.add(shift.applyQuaternion(turnBack));
  }
}
export const stepAt = (clock, p) => { const n = clock.steps.length + 1, k = Math.min(clock.steps.length - 1, Math.max(0, Math.floor(p * n - 0.15))); return p < 0.02 ? 0 : clock.steps[k]; };
