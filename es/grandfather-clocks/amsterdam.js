// Written by scripts/build-es.mjs from grandfather-clocks/amsterdam.js. Change that file, not this one.
// The Amsterdam clock, rebuilt from the Metropolitan Museum's four photographs of it (sources.js, met). The solids are
// drawn in 3D Builds (models/amsterdam holds each one's source, models/amsterdam.bin what the page loads). The wood, the
// dial and the carving carry the photographs themselves: live/amsterdam holds the pictures, cut out and laid flat. The
// pieces ride on the ink page's own arbors, so every wheel turns as it did.
import * as THREE from 'three';
import { BARE } from './sources.js';
import { unpack } from "../../spinner/unpack.js";

const { Vector3 } = THREE, HANDS = [0, 1779], FRONT = 2.6;   // the arbor of the hands, and how far forward the dial plate stands
const at = (x, y, z = 0) => ({ at: [x, y, z] }), corners = (draw) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => draw(x, y));
const PILLARS = [[0.3, 1881.9], [-58.1, 1824], [-58.1, 1703.9], [54.5, 1703.4]];
const XA = 75.3;   // the staff of the alarm
const screw = (x, y, z, size = 1) => ['screw', 'ironBright', { ...at(x, y, z), size, back: 1 }];
// a piece: its new solids, each [name, what it is made of, where it stands]. Those with no place are drawn where they belong,
// or, on an arbor, about that arbor.
const NEW = {
  'back-plate': [['back_plate', 'plate'], ...PILLARS.map(([x, y]) => ['pillar', 'brass', at(x, y)]), screw(59.1, 1864.7, -96, 1.08), screw(58.2, 1837.5, -96, 1.08), screw(40.9, 1875.8, -96, 0.76), screw(40.4, 1866.9, -96, 0.76)], 'front-plate': [['front_plate', 'plate']],
  'hour-bell': [['bell', 'castIron', at(0, 0, -64)], ['washer', 'caseRed']], 'half-bell': [['half_bell', 'castIron', at(0, 0, -64)]], 'bell-nut': [['bell_nut', 'iron']], 'bell-stand': [['bell_stand', 'ironBright']],
  'hour-hammer': [['hour_hammer', 'ironBright'], ['link_eye', 'ironBright', at(-61, 1881, -51)]], 'half-hammer': [['half_hammer', 'ironBright'], ['link_eye', 'ironBright', at(-63, 1869.5, -43)]],
  'hammer-links': [['strap_hour', 'strap', at(-75.6, 1842, -51)], ['strap_half', 'strap', at(-75.6, 1836, -43)]],
  'back-cock': [['back_cock', 'brass']], 'back-cock-screws': [screw(-22, 1858.6, -99), screw(22, 1858.6, -99)], pallets: [['crutch', 'iron']],
  'count-wheel': [['count_wheel', 'count'], ['count_hub', 'iron']], 'count-detent': [['count_detent', 'ironBright']],
  'going-great-wheel': [['great_wheel', 'brass']], 'strike-great-wheel': [['great_wheel', 'brass']],
  'going-barrel': [['barrel', 'brass'], ['rope', 'gut'], ['barrel_arbor', 'ironBright']], 'strike-barrel': [['barrel', 'brass'], ['rope', 'gut'], ['barrel_arbor', 'ironBright']],
  'alarm-bracket': [['alarm_plate', 'brassCast']], 'alarm-bracket-screws': [screw(57.2, 1884.7, -98.2, 1.08), screw(57.2, 1872.8, -98.2, 1.08)],
  'alarm-verge': [['alarm_staff', 'iron'], ['alarm_flag', 'ironBright', at(XA, 1874.8, -94)], ['alarm_flag', 'ironBright', at(XA, 1842, -94)]], 'alarm-detent': [['alarm_lever', 'ironBright'], ['alarm_stud', 'ironBright']],
  'alarm-crown-wheel': [['alarm_wheel', 'brass', { ...at(83.4, 1858.3, -101.4), lie: 1 }], ['alarm_pulley', 'dialDark', { ...at(89.7, 1858.3, -101.4), lie: 1 }], ['alarm_arbor', 'ironBright', { ...at(76.4, 1858.3, -101.4), lie: -1 }]],
  'seat-board': [['seat', 'wood']],
  'dial-plate': [['dial_plate', 'dialBrass', at(...HANDS, FRONT)], ['calendar_ring', 'dialDark', at(...HANDS)], ...corners((x, y) => ['dial_foot', 'brass', at(x * 58, 1779 + y * 86, FRONT)]), ...[-1, 1].map((x) => ['collar', 'dialBrass', at(x * 41.8, 1766.2, FRONT)])],
  'chapter-ring': [['chapter_ring', 'dialSilver', at(...HANDS, FRONT)]], 'seconds-ring': [['seconds_ring', 'dialSilver', at(0, 1830.3, FRONT)]], 'alarm-disc': [['alarm_disc', 'dialBrass', at(...HANDS, FRONT)]],
};
const ABOUT = { 'count-wheel': [-44, 1765], 'count-detent': [-65, 1843.5], 'going-great-wheel': [41, 1765], 'strike-great-wheel': [-44, 1765], 'going-barrel': [41, 1765], 'strike-barrel': [-44, 1765], pallets: [0, 1843.2] };
// kept beside the new solids: the anchor, which the photographs show only through its opening in the plate
const KEEP = { pallets: 1 };
// small pieces the drawn page took from practice: no photograph and no sentence shows them on this clock
export const LEFT_OUT = ['going-click-spring', 'strike-click-spring', 'going-wheel-pin', 'going-wheel-washer', 'chapter-ring-pins', 'seconds-ring-pins', 'spandrel-screws', 'calendar-springs', 'cannon-spring', 'shutter-spring', 'pump-spring', 'calendar-wheel', 'bell-stand-screw', 'date-disc', 'day-disc', 'count-wheel-pin', 'hand-pin', 'strike-click-screw', 'lifting-piece-pin', 'minute-wheel-pin', 'pump-lever', 'pump-lever-screw'];
// what the museum's record names or a photograph shows only in part: the shape is worked out
export const RECORDED = ['centre-wheel', 'third-wheel', 'escape-wheel', 'pin-wheel', 'hoop-wheel', 'warning-wheel', 'fly', 'hammer-triggers', 'maintaining-bolt', 'shutters', 'alarm-weights', 'going-weight', 'strike-weight', 'pendulum-rod', 'pendulum-bob', 'pendulum-nut'];
// the date and day discs lie behind openings that the photograph shows shut on Wednesday the 25th; the count wheel's pin and the hands' pin are part of the new pieces

export function asPhotographed(data) {
  const gone = data.bodies.filter(([, part]) => LEFT_OUT.includes(part)); data.hidden = [...data.hidden, ...gone.map(([i]) => i)]; data.bodies = data.bodies.filter((b) => !gone.includes(b));
  for (const part of LEFT_OUT) delete data.parts[part];
  for (const part of ['alarm-detent', 'hammer-springs', 'going-click-screw', 'alarm-line']) data.parts[part][2] = 'photo';   // the photographs show these
  for (const part of RECORDED) data.parts[part][2] = 'record';
  data.text.note = data.text.note.replace(/\d+ (pieces|piezas)/, (n) => `${parseInt(n, 10) - gone.length} piezas`);
}

// ---------- pictures laid on solids
const LIVE = "../../grandfather-clocks/live/amsterdam/", pictures = new THREE.TextureLoader();
export const picture = async (name, from = LIVE) => { const t = await pictures.loadAsync(`${from}${name}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// the two cameras, worked back from the photographs: the hood's, square on, 3.2 m off with its eye at 2.08 m; the whole case's, from the left
const SEEN = `
  uniform sampler2D hoodPic, casePic, veneerPic; uniform vec3 sawn; varying vec3 vAt, vN;
  vec4 throughHood(vec3 p) { float k = 6625. / (3200. - p.z); vec2 q = vec2(725. + p.x * k, 590. + (2080. - p.y) * k); return texture2D(hoodPic, clamp(vec2((q.x - 190.) / 1070., 1. - (q.y - 580.) / 1140.), .002, .998)); }
  vec4 throughCase(vec3 p) { vec3 d = p - vec3(-1535.1543, 1593.679, 4367.696); float c = cos(.337), s = sin(.337), k = 6934.8265 / -(d.z * c - d.x * s); vec2 q = vec2(1455. + (d.x * c + d.z * s) * k, 1225.0588 - d.y * k); return texture2D(casePic, clamp(vec2((q.x - 1040.) / 820., 1. - (q.y - 220.) / 3520.), .002, .998)); }
  // at the outline the photograph is already the gray behind the clock: there, take the wood just inside it
  bool gray(vec3 c) { return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)) < .05 + .12 * c.g && c.g > .13; }
  vec3 front(vec3 p) { vec3 c = throughHood(p).rgb; for (int i = 0; i < 6 && gray(c); i++) { p.x *= .985; p.y -= 1.2; c = throughHood(p).rgb; } return c; }
  vec3 around(vec3 p, bool side) { vec3 c = throughCase(p).rgb; for (int i = 0; i < 6 && gray(c); i++) { if (side) p.z += 7.; else p.x *= .98; p.y -= 1.2; c = throughCase(p).rgb; } return c; }`;
function wears(base, { hood, whole, veneer, box }) {   // the wood of the case, seen through the cameras; its right side, which no photograph shows, mirrors the left
  const m = base.clone(); m.color.set('#ffffff'); m.clippingPlanes = base.clippingPlanes; m.userData = { ...base.userData }; m.toneMapped = false; m.envMapIntensity = 0.25; m.roughness = 0.45;
  const sawn = new THREE.Color(BARE).multiplyScalar(0.8);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { hoodPic: { value: hood }, casePic: { value: whole }, veneerPic: { value: veneer }, sawn: { value: sawn } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${SEEN}`)
      .replace('#include <map_fragment>', `vec3 p = vAt; bool side = abs(vN.x) > abs(vN.z) + .02; if (side) { p.x = -abs(p.x); p.z += max(0., -60. - p.z) * .32; }
        ${box ? 'diffuseColor.rgb *= side ? texture2D(veneerPic, vec2(p.z / 48.7, p.y / 41.3)).rgb : p.z < 8. ? texture2D(veneerPic, vec2(p.x / 48.7, p.y / 41.3)).rgb : front(p);' : 'diffuseColor.rgb *= (!side && p.y > 1574.) ? front(p) : around(p, side);'} if (vN.z < -.5 || (side && vN.x * vAt.x < 0.) || (!side && vAt.z < -20. && abs(vAt.x) < 150.)) diffuseColor.rgb = sawn;`)
      .replace('#include <opaque_fragment>', 'if (!gl_FrontFacing) outgoingLight = sawn;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `seen${box ? 'box' : ''}`; return m;
}
export function dialled(base, map, behind, edge) {   // the front of a flat piece shows its place in the photograph of the dial; its edges and back are plain metal
  const m = base.clone(); m.color.set('#ffffff'); m.userData = { ...base.userData }; m.toneMapped = false; m.metalness = 0; m.roughness = 0.5; m.envMapIntensity = 0.22;
  const plain = new THREE.Color(edge);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { face: { value: map }, plain: { value: plain }, behind: { value: behind } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN; varying vec2 vDial; attribute vec2 dial;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN = normal; vDial = dial;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D face; uniform sampler2D behind; uniform vec3 plain; varying vec3 vN; varying vec2 vDial;`).replace('#include <map_fragment>', 'diffuseColor.rgb *= vN.z > .3 ? texture2D(face, vDial).rgb : vN.z < -.3 ? texture2D(behind, vec2(1. - vDial.x, vDial.y)).rgb : plain;');
  };
  m.customProgramCacheKey = () => 'dialled'; return m;
}
function turned(base, hood, hex) {   // the front columns: the photograph where they face it, their own shade round the side
  const m = base.clone(); m.clippingPlanes = base.clippingPlanes; m.userData = { clear: 1 }; const own = new THREE.Color(hex);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { hoodPic: { value: hood }, casePic: { value: hood }, veneerPic: { value: hood }, own: { value: own } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${SEEN}\nuniform vec3 own;`).replace('#include <map_fragment>', 'vec3 seen = throughHood(vAt).rgb; diffuseColor.rgb = mix(own, seen * 1.15, gray(seen) && vN.z < .6 ? 0. : smoothstep(.1, .55, vN.z));');
  };
  m.customProgramCacheKey = () => 'turned'; return m;
}
const onDial = (g, x, y) => { const a = g.attributes.position, uv = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { uv[2 * i] = (a.getX(i) + x) / 267 + 0.5; uv[2 * i + 1] = (a.getY(i) + y) / 267 + 0.5; } g.setAttribute('dial', new THREE.BufferAttribute(uv, 2)); return g; };

// Carving. The outline and the shade are the photograph's own. How far each part stands forward is worked out: from its
// distance to the nearest edge, and from the light on it.
export async function form(name, from = LIVE) {
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(`${from}${name}-form.webp`)); i.src = `${from}${name}-form.webp`; });
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  return { w: c.width, h: c.height, px: g.getImageData(0, 0, c.width, c.height).data };
}
// place(u, v, height) gives a point in mm; step is the mesh of the sheet in picture points
export function carved({ w, h, px }, step, place, flip = 1) {
  const nx = Math.ceil(w / step), ny = Math.ceil(h / step), pos = [], uv = [], ix = [], on = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / ny, k = (Math.min(h - 1, Math.round(v * (h - 1))) * w + Math.min(w - 1, Math.round(u * (w - 1)))) * 4;
    pos.push(...place(u, 1 - v, px[k + 1] / 255)); uv.push(u, 1 - v); on.push(px[k] > 20);
  }
  const at = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]; if (!q.some((n) => on[n])) continue; if (flip > 0) ix.push(q[0], q[2], q[1], q[1], q[2], q[3]); else ix.push(q[0], q[1], q[2], q[1], q[3], q[2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function cutOut({ w, h, px }) {   // the outline, as a mask the page can read
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); for (let i = 0; i < px.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = px[i]; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

// a piece less the faces that lie wholly (or with touch, partly) where gone(point) says, in the scene's own units
function without(o, gone, touch = false) {
  const g = o.geometry.clone(), ix = g.index.array, p = g.attributes.position, v = new Vector3(), off = Array.from({ length: p.count }, (_, i) => gone(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld))), keep = [];
  for (let i = 0; i < ix.length; i += 3) if (touch ? !(off[ix[i]] || off[ix[i + 1]] || off[ix[i + 2]]) : !(off[ix[i]] && off[ix[i + 1]] && off[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  g.setIndex(keep); return g;
}

export async function rebuild({ root, scale, bodiesOf, kindOf, material, made }) {
  const names = ['crest', 'crest-side', 'eagles', 'frieze', 'frieze-side', 'swag', 'oval', 'panel'];
  const [solids, hood, whole, dial, count, plate, dialBack, veneer, castings, ...rest] = await Promise.all([unpack(THREE, new URL("../../grandfather-clocks/models/amsterdam.bin", import.meta.url).href, 1), picture('hood'), picture('case'), picture('dial'), picture('count'), picture('plate'), picture('dial-back'), picture('veneer'), form('castings'), ...names.map((n) => picture(n)), ...names.map((n) => form(n))]);
  veneer.wrapS = veneer.wrapT = THREE.MirroredRepeatWrapping;
  const art = Object.fromEntries(names.map((n, i) => [n, { map: rest[i], form: rest[names.length + i] }]));
  root.updateMatrixWorld(true);
  const put = (mesh, holder, use, x = 0, y = 0, z = 0) => { mesh.userData = { ...use }; mesh.castShadow = mesh.receiveShadow = true; mesh.scale.setScalar(scale); mesh.position.set(x, y, z).multiplyScalar(scale); holder.attach(mesh); return mesh; };
  const special = (key, build) => { if (!made.has(key)) made.set(key, build()); return made.get(key); };
  const flat = (kind, use, part) => special(`${kind} dial|${use.group}`, () => dialled(material(kind, use.group, use.layer, part), dial, dialBack, kind === 'dialSilver' ? '#8a7a55' : '#4d4740'));

  // the movement and the dial
  for (const [part, pieces] of Object.entries(NEW)) {
    const node = bodiesOf(part)[0], old = []; bodiesOf(part).forEach((n) => n.traverse((o) => { if (o.isMesh) old.push(o); }));
    const holder = old[0].parent, use = { ...old[0].userData }, [ax, ay] = ABOUT[part] ?? [0, 0]; if (!KEEP[part]) old.forEach((o) => { o.visible = false; o.removeFromParent(); });
    pieces.forEach(([name, kind, where], i) => {
      const [x, y, z] = where?.at ?? [ax, ay, 0], pictured = /^dial(Brass|Silver)$/.test(kind);
      const owner = pieces.length > 1 && bodiesOf(part).length === pieces.length ? (bodiesOf(part)[i]) : node, into = owner === node ? holder : owner;
      const mesh = new THREE.Mesh(pictured ? onDial(solids[name].clone(), x - HANDS[0], y - HANDS[1]) : solids[name], pictured ? flat(kind, use, part) : material(kind, use.group, use.layer, part));
      if (where?.lie) mesh.rotation.z = where.lie * Math.PI / 2; if (where?.back) mesh.rotation.y = Math.PI; mesh.name = name; put(mesh, into, { ...use, part }, x, y, z); if (where?.size) mesh.scale.multiplyScalar(where.size); kindOf.set(mesh, kind);
    });
  }
  // the back of the back plate, as the photograph has it, with its brushing, its stains, the ends of its pivots and pillars and two repairers' notes
  bodiesOf('back-plate')[0].traverse((o) => { if (o.name !== 'back_plate') return; const g = o.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const on = n.getZ(i) < -0.5; uv[2 * i] = on ? (258 - 3.87 * p.getX(i)) / 527 : 0.4; uv[2 * i + 1] = on ? 1 - (480.5 - (p.getY(i) - 1765) * 3.87) / 762 : 0.3; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.geometry = g; o.material = special('plate behind|frame', () => { const m = o.material.clone(); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'count'; m.color.set('#ffffff'); m.map = plate; m.metalness = 0.3; m.roughness = 0.42; m.envMapIntensity = 0.6; m.userData = { clear: 1 }; return m; }); });
  // the drawn page gave the shutters a long tail past the edge of the plate: the photograph shows none there
  bodiesOf('shutters')[0].traverse((o) => { if (o.isMesh) o.geometry = without(o, (v) => v.x > 0.66, true); });
  // the strap of the hour hammer lies behind that of the half hour, and so do the levers and springs that work them
  for (const part of ['hammer-triggers', 'hammer-springs']) bodiesOf(part).forEach((n, i) => { const p = n.getWorldPosition(new Vector3()); p.z += i ? 0.084 : -0.084; n.parent.worldToLocal(p); n.position.copy(p); n.updateMatrixWorld(true); });
  // the face of the count wheel, as the photograph from behind has it
  const wheel = bodiesOf('count-wheel')[0]; wheel.traverse((o) => { if (o.name !== 'count_wheel') return; const g = o.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[2 * i] = n.getZ(i) < -0.5 ? 0.5 - p.getX(i) / 84 : 0.5; uv[2 * i + 1] = n.getZ(i) < -0.5 ? 0.5 + p.getY(i) / 84 : 0.94; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.geometry = g; o.material = special('count face|strike', () => { const m = o.material.clone(); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'count'; m.color.set('#ffffff'); m.map = count; m.metalness = 0.35; m.roughness = 0.5; m.userData = { clear: 1 }; return m; }); });
  // of the old anchor only what lies between the plates: the crutch behind them is the new one
  bodiesOf('pallets')[0].traverse((o) => { if (o.isMesh && o.name !== 'crutch') o.geometry = without(o, (v) => v.z < -0.98 || v.y < 18.1); });
  // the castings at the corners of the dial, one to a corner
  bodiesOf('spandrels').forEach((node) => {
    const old = []; node.traverse((o) => { if (o.isMesh) old.push(o); }); const box = new THREE.Box3().setFromObject(node), mid = box.getCenter(new Vector3()), sx = Math.sign(mid.x), sy = Math.sign(mid.y / scale - HANDS[1]), use = { ...old[0].userData }, holder = old[0].parent; old.forEach((o) => o.removeFromParent());
    const n = 190, full = castings.w, { px } = castings, part = { w: n * 2, h: n * 2, px: new Uint8ClampedArray(n * n * 16) }, ox = sx < 0 ? 0 : full - n * 2, oy = sy > 0 ? 0 : full - n * 2;
    for (let j = 0; j < n * 2; j++) for (let i = 0; i < n * 2; i++) for (let k = 0; k < 4; k++) part.px[(j * n * 2 + i) * 4 + k] = px[((j + oy) * full + i + ox) * 4 + k];
    const mm = (u, v, h) => [((ox + u * n * 2) / full - 0.5) * 267, (0.5 - (oy + (1 - v) * n * 2) / full) * 267, 0.2 + h * 4.2], g = carved(part, 2.5, mm), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ox + uv.getX(i) * n * 2) / full, 1 - (oy + (1 - uv.getY(i)) * n * 2) / full);
    const look = special('castings|dial', () => { const m = material('gilt', 'dial', 'dial', 'spandrels').clone(); m.color.set('#ffffff'); m.map = dial; m.alphaMap = cutOut(castings); m.alphaTest = 0.5; m.metalness = 0.25; m.roughness = 0.42; m.toneMapped = false; m.envMapIntensity = 0.5; m.userData = { clear: 1 }; return m; });
    put(new THREE.Mesh(g, look), holder, use, ...HANDS, FRONT);
  });

  // the case
  const node = bodiesOf('case')[0], gone = []; root.traverse((o) => { if (o.isMesh && o.userData.group === 'case') gone.push(o); }); const layerOf = (y) => (y > 1600 ? 'hood' : 'case'), holder = gone[0].parent; gone.forEach((o) => o.removeFromParent());
  const base = material('caseWood', 'case', 'case', 'case'), wood = special('seen|case', () => wears(base, { hood, whole, veneer })), boxed = special('seen box|case', () => wears(base, { hood, whole, veneer, box: 1 })), polish = (hex, rough) => () => { const m = material('caseDark', 'case', 'case', 'case').clone(); m.clippingPlanes = base.clippingPlanes; m.userData = { clear: 1 }; m.toneMapped = false; m.color.set(hex); m.roughness = rough; m.envMapIntensity = 0.75; m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'polish'; return m; }, shaft = special('shaft|case', polish('#5a3a2a', 0.34)), carvedDark = special('capital|case', polish('#46322a', 0.5));
  const piece = (g, m, layer, x = 0, y = 0, z = 0, turn = 0) => { const mesh = new THREE.Mesh(g, m); mesh.rotation.y = turn; return put(mesh, holder, { group: 'case', layer, part: 'case' }, x, y, z); };
  const closed = (g) => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
  for (const [name, y] of [['base', 0], ['trunk', 1000], ['door', 1000], ['cove', 1550], ['hood', 1800], ['entablature', 2000]]) { const mesh = piece(closed(solids[name]), name === 'hood' ? boxed : wood, layerOf(y)); mesh.name = name; kindOf.set(mesh, name === 'door' ? 'caseDoor' : 'caseWood'); }
  // the back and the inside are in no photograph: bare, and so is a cut through them
  for (const m of [base, material('caseDark', 'case', 'case', 'case')]) m.color.copy(new THREE.Color(BARE).multiplyScalar(0.8));
  // the rear pair half sunk in the boards behind them; the corner of each capital to the front
  for (const s of [-1, 1]) for (const z of [38, -158]) for (const [name, m] of [[s < 0 ? 'column_left' : 'column_right', shaft], ['capital', carvedDark], ['plinth', carvedDark]]) { if (z < 0) { const g = solids[name].clone(), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.max(q.getZ(i), -16)); piece(g, m, 'hood', s * 172, 0, z); } else piece(solids[name].clone().translate(s * 172, 0, z), special(`${name} front|case`, () => turned(m, hood, m.color)), 'hood'); }

  // the carving
  const carve = (name, step, place, { flip = 1, open = true, uvs } = {}) => {
    const { map, form: f } = art[name], g = carved(f, step, place, flip); if (uvs) uvs(g.attributes.uv);
    const look = special(`${name}|case`, () => { const m = base.clone(); m.clippingPlanes = base.clippingPlanes; m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'carved'; m.color.set('#ffffff'); m.map = map; if (open) { m.alphaMap = cutOut(f); m.alphaTest = 0.5; } m.toneMapped = false; m.envMapIntensity = 0.3; m.roughness = 0.5; m.metalness = 0; m.userData = { clear: 1 }; return m; });
    return piece(g, look, 'hood');
  };
  const through = (x0, y0, x1, y1, z) => (u, v) => { const k = (3200 - z) / 6625; return [(x0 + (x1 - x0) * u - 725) * k, 2080 - (y1 + (y0 - y1) * v - 590) * k]; };
  const top = through(198, 248, 1256, 600, 88), thick = (z, front, h) => z + front * h;
  carve('crest', 5, (u, v, h) => [...top(u, v), thick(70, 27, h)]); carve('crest', 9, (u, v, h) => [...top(u, v), thick(70, -9, h)], { flip: -1 });
  for (const s of [-1, 1]) { carve('eagles', 4, (u, v, h) => [...top(u, v), 82 + s * 12 * h], { flip: s });
    carve('crest-side', 9, (u, v, h) => [s * (216 + 26 * h), 2074 + 138 * v, -175 + 267 * u], { flip: -s }); carve('crest-side', 14, (u, v, h) => [s * (216 - 8 * h), 2074 + 138 * v, -175 + 267 * u], { flip: s });
    carve('frieze-side', 9, (u, v, h) => [s * (189 + 6.5 * h), 1987 + 33 * v, -172 + 228 * u], { flip: -s, open: false }); }
  for (const s of [-1, 1]) carve('panel', 6, (u, v, h) => [s * (147.4 + 6 * h), 1660 + 244 * v, -165 + 85 * u], { flip: -s, open: false });
  carve('frieze', 5, (u, v, h) => [...through(312, 715, 1139, 783, 60)(u, v), 55 + 8 * h], { open: false, uvs: (t) => { for (let i = 0; i < t.count; i++) t.setX(i, 0.004 + t.getX(i) * 0.982); } });
  carve('swag', 5, (u, v, h) => [...through(424, 856, 1022, 921, 24)(u, v), 18.6 + 9 * h], { open: false });
  carve('oval', 5, (u, v, h) => [-92 + 184 * u, 812 + 136 * v, 2 + 11 * h]);
  const pane = new THREE.Mesh(new THREE.CircleGeometry(1, 48), material('glass', 'case', 'case', 'case')); put(pane, holder, { group: 'case', layer: 'case', part: 'case' }, 0, 880.2, 0.5); pane.scale.multiply(new Vector3(58, 42.2, 1));
}

// The hands: their outlines drawn over the photograph of the hood, their gilding its own. The hour hand is 76 mm long from
// the arbor to its tip, the minute hand 122, against the printed width of the dial plate.
export async function hand(which, turn, z) {
  const map = await picture(`${which}-hand`), long = which === 'hour' ? 0.759 : 1.35, half = which === 'hour' ? 0.27 : 0.1;   // the picture's own unit, in tenths of a metre
  const material = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.2, envMapIntensity: 0.5 }); material.toneMapped = false; material.userData = { clear: 1 };
  const made = new THREE.Group(); made.position.set(HANDS[0] / 100, HANDS[1] / 100, z); made.rotation.z = -turn * Math.PI * 2;
  for (const d of [0, 0.004, 0.008]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(long * half * 2, long * 1.16), material); m.position.set(0, long * 0.46, d); m.castShadow = d === 0; m.userData = { group: 'hands', layer: 'hands', part: `${which}-hand`, drawn: 1 }; made.add(m); }
  return { made, material };
}
