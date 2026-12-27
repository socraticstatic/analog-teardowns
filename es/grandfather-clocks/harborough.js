// Written by scripts/build-es.mjs from grandfather-clocks/harborough.js. Change that file, not this one.
// The Market Harborough clock, rebuilt from the British Museum's two photographs of it and its printed record (sources.js,
// bm). The solids are drawn in 3D Builds (models/harborough holds each one's source, models/harborough.bin what the page
// loads). The dial carries the museum's photograph of it: live/harborough holds that picture, laid flat, with the hand lifted
// off, and is under the photograph's own licence, CC BY-NC-SA 4.0. The pieces turn at the rates of the ink page's own wheels.
import * as THREE from 'three';
import { carved, cutOut, dialled, form, picture } from './amsterdam.js';
import { unpack } from "../../spinner/unpack.js";

const { Vector3 } = THREE, HANDS = [0, 1813.5], FRONT = 11.5, FOOT = 1761, WIDE = 260;   // the arbor of the hand, how far forward the dial plate stands, and its printed width
const at = (x, y, z = 0) => ({ at: [x, y, z] }), BASE = 1717;
const corners = (x, z) => [[x[0], z[0]], [x[1], z[0]], [x[0], z[1]], [x[1], z[1]]];
const POSTS = corners([-81.2, 67.2], [-116, -4]);   // the four corner posts, 13 by 7.5 mm
// the arbors, as the photograph of the movement has them, each with the pieces that ride on it
const ARBOR = {
  'going-great-wheel': [0, 1768.5], 'report-pinion': [0, 1768.5], 'strike-great-wheel': [0, 1768.5], 'strike-sprocket': [0, 1768.5], 'second-wheel': [5, 1817.1], 'escape-wheel': [0, 1855.3], pallets: [0, 1896.5],
  'dial-wheel': HANDS, hand: HANDS, 'hoop-wheel': [0, 1816], 'warning-wheel': [9, 1853.9], fly: [-3, 1870], 'count-wheel': [0, 1802], 'count-spring': [0, 1802], 'pendulum-rod': [0, 1896.5], 'pendulum-bob': [0, 1896.5],
};
const SWING = -150, BOB = 1896.5 - 994;   // the pendulum hangs in the slit of the back cock; one second a beat is 994 mm
// a piece: its new solids, each [name, what it is made of, where it stands]. Those with no place are drawn where they belong,
// or, on an arbor, about that arbor. upright: drawn standing in the clock's own place, though it rides on an arbor
const NEW = {
  frame: [['plate_bottom', 'plate'], ['plate_top', 'plate'], ...POSTS.flatMap(([x, z]) => [[z > -60 ? 'pillar_front' : 'pillar', 'brass', at(x, 0, z)], ['rivet', 'plate', at(x, 0, z)]]), ['block', 'brassCast'], ['screw', 'ironBright', { ...at(-71, BASE + 174.4, -42) }]],
  'front-bar': [['bar_front', 'brass']], 'middle-bar': [['bar_middle', 'brass']], 'rear-bar': [['bar_rear', 'brass']],
  'going-great-wheel': [['great_going', 'brass'], ['sprocket_going', 'brass'], ['arbor_going', 'ironBright']], 'report-pinion': [['report', 'brass']], 'second-wheel': [['second', 'brass'], ['arbor_second', 'ironBright']], 'escape-wheel': [['escape', 'brass'], ['arbor_escape', 'ironBright']],
  'dial-wheel': [['dial_wheel', 'brass'], ['star', 'brass'], ['hour_pipe', 'brass']],
  'strike-great-wheel': [['great_strike', 'brass'], ['arbor_strike', 'ironBright']], 'strike-sprocket': [['sprocket_strike', 'brass']], 'hoop-wheel': [['hoop', 'brass'], ['arbor_hoop', 'ironBright']], 'warning-wheel': [['warning', 'brass'], ['arbor_warning', 'ironBright']], fly: [['fly', 'brass']],
  pallets: [['pallet_arbor', 'iron'], ['anchor', 'iron'], ['crutch', 'ironBright']], 'back-cock': [['cock_rear', 'brassCast'], ['cock_front', 'brassCast']], 'back-cock-screws': [['screw', 'ironBright', { ...at(6, BASE + 174, -106) }]],
  'count-wheel': [['count_wheel', 'count'], ['count_stud', 'ironBright']], 'count-spring': [['count_spring', 'strap']],
  'lifting-arbor': [['lifting', 'ironBright']], 'locking-arbor': [['locking', 'ironBright']], hammer: [['hammer', 'iron']], 'hammer-spring': [['hammer_spring', 'iron']],
  bell: [['bell', 'castIron', at(2, 0, -79)]], 'bell-nut': [['bell_washer', 'brassCast', at(2, 0, -79)], ['bell_nut', 'brassCast', at(2, 0, -79)]], 'bell-stand': [['bell_stand', 'iron']], 'bell-stand-screw': [['stand_screw', 'ironBright', at(53, BASE + 172, -64)]],
  'dial-plate': [['dial_plate', 'dialBrass', at(...HANDS, FRONT)], ...[-81.2, 67.2].map((x) => ['dial_foot', 'brass', at(x, FOOT, FRONT)])], 'chapter-ring': [['chapter_ring', 'dialSilver', at(...HANDS, FRONT)]],
  hand: [['hand', 'sheet', at(...HANDS, 16.4)], ['hand_square', 'ironBright', at(...HANDS, 16.4)]],
  'chain-pulley': [['pulley', 'brass', { ...at(-25, 1345, -68.7), lie: 1 }]], counterweight: [['lead_ring', 'lead', { ...at(25, 649.3, -68.7), up: 1 }]],
  'pendulum-rod': [['pendulum_rod', 'ironBright', at(0, 1896.5, SWING)]], 'pendulum-bob': [['bob_lead', 'lead', at(0, BOB, SWING)], ['bob_face', 'brass', at(0, BOB, SWING)]],
};
// what the drawn page took from practice, and neither the photographs nor the record show; and the driving weight, which the museum says is lost
export const LEFT_OUT = ['seat-board', 'rear-wedge', 'middle-wedge', 'front-wedge', 'report-pinion-pin', 'lifting-piece', 'lifting-piece-pin', 'hand-collet', 'hand-pin', 'sprocket-washer', 'sprocket-pin', 'count-wheel-pin', 'count-pinion', 'count-detent', 'count-detent-pin', 'hammer-spring-screw', 'dial-pins', 'chapter-ring-pins', 'spandrel-screws', 'weight', 'pendulum-nut'];

export function asPhotographed(data) {
  const gone = data.bodies.filter(([, part]) => LEFT_OUT.includes(part)); data.hidden = [...data.hidden, ...gone.map(([i]) => i)]; data.bodies = data.bodies.filter((b) => !gone.includes(b));
  for (const part of LEFT_OUT) delete data.parts[part];
  for (const part of ['second-wheel', 'report-pinion', 'dial-wheel', 'strike-sprocket', 'count-spring', 'hammer-spring', 'back-cock-screws', 'bell-nut', 'bell-stand-screw']) data.parts[part][2] = 'photo';   // the photographs show these
  for (const part of ['pendulum-rod', 'pendulum-bob', 'chain-pulley', 'fly', 'escape-wheel', 'hoop-wheel', 'warning-wheel']) data.parts[part][2] = 'record';   // the record names each and what it is made of, or it is half in sight; its shape is worked out
  data.text.note = data.text.note.replace(/\d+ (pieces|piezas)/, `${data.bodies.length} piezas`);
}

// The chain, link by link: over the going sprocket, down to the pulley, up and over the striking sprocket, and down to the
// lead ring. Its links are read off the photograph of the dial, beside which it lies; its length is worked out.
function chain() {
  const R = 25, [, y] = ARBOR['going-great-wheel'], za = -43.4, zb = -94, r = (za - zb) / 2, zm = (za + zb) / 2, low = 1345, foot = 676, path = [], arc = (n, draw) => { for (let i = 0; i <= n; i++) path.push(draw(i / n * Math.PI)); };
  arc(24, (a) => new Vector3(R * Math.cos(a), y + R * Math.sin(a), za)); arc(24, (a) => new Vector3(-R, low - r * Math.sin(a), zm + r * Math.cos(a)));
  arc(24, (a) => new Vector3(-R * Math.cos(a), y + R * Math.sin(a), zb)); arc(24, (a) => new Vector3(R, foot - r * Math.sin(a), zm - r * Math.cos(a))); path.push(path[0].clone());
  const LONG = 9.5, BROAD = 6, WIRE = 1.7, far = [0]; for (let i = 1; i < path.length; i++) far.push(far[i - 1] + path[i].distanceTo(path[i - 1]));
  const whole = far[far.length - 1], count = 2 * Math.round(whole / (LONG - 2 * WIRE) / 2), step = whole / count, on = (s) => { const q = ((s % whole) + whole) % whole; let i = 1; while (i < far.length - 1 && far[i] < q) i++; return path[i - 1].clone().lerp(path[i], (q - far[i - 1]) / (far[i] - far[i - 1] || 1)); };
  const around = 14, thick = 6, pos = [], nor = [], ix = [], X = new Vector3(), Y = new Vector3(), Z = new Vector3(), p = new Vector3(), side = new Vector3(), half = (LONG - BROAD) / 2, bend = (BROAD - WIRE) / 2;
  for (let k = 0; k < count; k++) {
    const c = on(k * step), first = pos.length / 3; Y.subVectors(on(k * step + 2), on(k * step - 2)).normalize(); side.set(0, 0, 1); if (Math.abs(Y.z) > 0.1 || Math.abs(c.x) === R) side.set(1, 0, 0); X.crossVectors(Y, side).normalize(); Z.crossVectors(X, Y).normalize();
    if (k % 2) { p.copy(X); X.copy(Z); Z.copy(p).negate(); }   // every other link stands a quarter turn round
    for (let i = 0; i < around; i++) {
      const a = i / around * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), mx = bend * ca, my = bend * sa + Math.sign(Math.round(sa * 1e6)) * half;
      for (let j = 0; j < thick; j++) { const b = j / thick * Math.PI * 2, o = Math.cos(b), h = Math.sin(b), nx = ca * o, ny = sa * o; for (const q of ['x', 'y', 'z']) { pos.push(c[q] + X[q] * (mx + nx * WIRE / 2) + Y[q] * (my + ny * WIRE / 2) + Z[q] * h * WIRE / 2); nor.push(X[q] * nx + Y[q] * ny + Z[q] * h); } }
    }
    for (let i = 0; i < around; i++) for (let j = 0; j < thick; j++) { const u = (i + 1) % around, v = (j + 1) % thick, q = [i * thick + j, u * thick + j, i * thick + v, u * thick + v].map((n) => n + first); ix.push(q[0], q[1], q[2], q[1], q[3], q[2]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return g;
}
const LIVE = "../../grandfather-clocks/live/harborough/", onDial = (g, x = 0, y = 0) => { const a = g.attributes.position, uv = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { uv[2 * i] = (a.getX(i) + x) / WIDE + 0.5; uv[2 * i + 1] = (a.getY(i) + y) / WIDE + 0.5; } g.setAttribute('dial', new THREE.BufferAttribute(uv, 2)); return g; };
const shade = (hex) => { const c = new THREE.Color(hex).convertLinearToSRGB(), t = new THREE.DataTexture(new Uint8Array([c.r, c.g, c.b, 1].map((v) => Math.round(v * 255))), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };

export async function rebuild({ root, scale, bodiesOf, kindOf, material, made }) {
  const [solids, dial, castings] = await Promise.all([unpack(THREE, new URL("../../grandfather-clocks/models/harborough.bin", import.meta.url).href, 1), picture('dial', LIVE), form('castings', LIVE)]);
  root.updateMatrixWorld(true); const v = new Vector3();
  // each arbor to its place in the photograph
  const moved = new Set(); for (const [part, [x, y]] of Object.entries(ARBOR)) { const node = bodiesOf(part)[0]; if (moved.has(node)) continue; moved.add(node); node.getWorldPosition(v); v.set(x * scale, y * scale, /^pendulum/.test(part) ? SWING * scale : v.z); node.parent.worldToLocal(v); node.position.copy(v); node.updateMatrixWorld(true); }
  const put = (mesh, holder, use, x = 0, y = 0, z = 0) => { mesh.userData = { ...use }; mesh.castShadow = mesh.receiveShadow = true; mesh.scale.setScalar(scale); mesh.position.set(x, y, z).multiplyScalar(scale); holder.attach(mesh); return mesh; };
  const special = (key, build) => { if (!made.has(key)) made.set(key, build()); return made.get(key); }, back = shade('#473c37');   // the back of the dial plate, as the photograph of the movement has it
  const flat = (kind, use, part) => special(`${kind} dial|${use.group}`, () => dialled(material(kind, use.group, use.layer, part), dial, back, kind === 'dialSilver' ? '#8d8478' : '#7d5f3a'));
  const oldOf = (part) => { const old = []; bodiesOf(part).forEach((n) => n.traverse((o) => { if (o.isMesh) old.push(o); })); const holder = old[0].parent, use = { ...old[0].userData, part }; old.forEach((o) => o.removeFromParent()); return { holder, use }; };
  for (const [part, pieces] of Object.entries(NEW)) {
    const many = bodiesOf(part), { holder, use } = oldOf(part), [ax, ay] = ARBOR[part] ?? [0, 0];
    pieces.forEach(([name, kind, where], i) => {
      const [x, y, z] = where?.at ?? [ax, ay, 0], pictured = /^dial(Brass|Silver)$/.test(kind);
      const mesh = new THREE.Mesh(pictured ? onDial(solids[name].clone()) : solids[name], pictured ? flat(kind, use, part) : material(kind, use.group, use.layer, part));
      if (where?.up) mesh.rotation.x = Math.PI / 2; if (where?.lie) mesh.rotation.y = Math.PI / 2; mesh.name = name; put(mesh, many.length > 1 ? many[i] : holder, use, x, y, z); if (where?.size) mesh.scale.multiplyScalar(where.size); kindOf.set(mesh, kind);
    });
  }
  { const { holder, use } = oldOf('chain'), mesh = put(new THREE.Mesh(chain(), material('trainDark', use.group, use.layer, 'chain')), holder, use); mesh.name = "cadena"; kindOf.set(mesh, 'trainDark'); }
  // the castings at the corners of the dial, one to a corner: outline and shade are the photograph's own, their height worked out from it
  bodiesOf('spandrels').forEach((node) => {
    const mid = new THREE.Box3().setFromObject(node).getCenter(new Vector3()), sx = Math.sign(mid.x), sy = Math.sign(mid.y / scale - 1813.5), old = []; node.traverse((o) => { if (o.isMesh) old.push(o); }); const holder = old[0].parent, use = { ...old[0].userData }; old.forEach((o) => o.removeFromParent());
    const full = castings.w, n = Math.floor(full * 0.46), { px } = castings, part = { w: n, h: n, px: new Uint8ClampedArray(n * n * 4) }, ox = sx < 0 ? 0 : full - n, oy = sy > 0 ? 0 : full - n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) part.px[(j * n + i) * 4 + k] = px[((j + oy) * full + i + ox) * 4 + k];
    const mm = (u, w, h) => [((ox + u * n) / full - 0.5) * WIDE, (0.5 - (oy + (1 - w) * n) / full) * WIDE, 0.2 + h * 4], g = carved(part, 2.5, mm), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ox + uv.getX(i) * n) / full, 1 - (oy + (1 - uv.getY(i)) * n) / full);
    const look = special('castings|dial', () => { const m = material('gilt', 'dial', 'dial', 'spandrels').clone(); m.color.set('#ffffff'); m.map = dial; m.alphaMap = cutOut(castings); m.alphaTest = 0.5; m.metalness = 0.25; m.roughness = 0.42; m.toneMapped = false; m.envMapIntensity = 0.5; m.userData = { clear: 1 }; return m; });
    put(new THREE.Mesh(g, look), holder, use, ...HANDS, FRONT);
  });
}
