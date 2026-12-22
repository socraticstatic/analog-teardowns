// The page: all nine clocks on one floor, at one scale and at the reader's own time, each at its own beat.
import * as THREE from 'three';
import { CLOCKS, light, toll } from './room.js';
import { dated, going, read, shown, still, striking } from './clock.js';

const $ = (id) => document.getElementById(id), { Box3, Vector3 } = THREE, RAD = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t);
const fail = (why) => { console.error(why); $('boot').hidden = true; $('nogl').hidden = false; };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' }); } catch (e) { fail(e); throw e; }
renderer.localClippingEnabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(16, 1, 1, 400); scene.environment = light(renderer);
const key = new THREE.DirectionalLight('#fff3df', 2.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 5;
scene.add(key, key.target, new THREE.HemisphereLight('#fffaf0', '#8a7357', 0.5));
const paper = new THREE.ShadowMaterial({ color: '#4a3416', opacity: 0.2 }), wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), paper), floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 60), paper);
floor.rotation.x = -Math.PI / 2; floor.position.z = 29.9; wall.position.z = -0.1; wall.receiveShadow = floor.receiveShadow = true; scene.add(wall, floor);

// A clock comes as some four hundred pieces. Seen from across the room, pieces that move together and are made of
// the same thing can be drawn as one, which is what lets a phone draw nine clocks.
function gather(clock, saw) {
  const { root, data } = clock, movers = new Set([...Object.keys(data.go), ...Object.keys(data.strike.tracks), ...Object.keys(data.strike.from)].map((i) => clock.nodes[i])), sets = new Map(), old = [];
  if (clock.ring) movers.add(clock.ring); root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return; old.push(o); let with_ = root, seen = true;
    for (let q = o; q && q !== root; q = q.parent) { if (!q.visible) seen = false; if (with_ === root && movers.has(q)) with_ = q; } if (!seen) return;
    const name = `${with_.uuid} ${o.material.uuid}`; if (!sets.has(name)) sets.set(name, { with_, material: o.material, list: [] }); sets.get(name).list.push(o);
  });
  // A finial or a cresting stands forward of the saw's last cut, which leaves a crumb of it hanging in the air. What is
  // higher than any wood that stays behind the saw goes with the front, as one piece.
  let top = -Infinity; const q = new Vector3(), wood = [...sets.values()].filter((s) => s.with_ === root).flatMap((s) => s.list).filter((o) => o.userData.group === 'case');
  for (const o of wood) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { q.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); if (q.z < saw - 0.35 && q.y > top) top = q.y; } }
  const p = new Vector3(), m = new THREE.Matrix4(), n = new THREE.Matrix3(), made = [], crest = [];
  for (const { with_, material, list } of sets.values()) {
    const total = list.reduce((s, o) => s + o.geometry.attributes.position.count, 0), at = new Float32Array(total * 3), up = new Float32Array(total * 3), uv = material.map ? new Float32Array(total * 2) : null, index = [], above = []; let k = 0;
    for (const o of list) {
      const g = o.geometry, a = g.attributes.position, b = g.attributes.normal, from = k; m.copy(with_.matrixWorld).invert().multiply(o.matrixWorld); n.getNormalMatrix(m); const flip = m.determinant() < 0;
      for (let i = 0; i < a.count; i++, k++) { p.fromBufferAttribute(a, i).applyMatrix4(m).toArray(at, k * 3); p.fromBufferAttribute(b, i).applyMatrix3(n).normalize().toArray(up, k * 3); if (uv && g.attributes.uv) { uv[k * 2] = g.attributes.uv.getX(i); uv[k * 2 + 1] = g.attributes.uv.getY(i); } }
      const ix = g.index, c = ix ? ix.count : a.count; for (let i = 0; i < c; i += 3) { const t = [0, 1, 2].map((j) => from + (ix ? ix.getX(i + j) : i + j)), high = o.userData.group === 'case' && with_ === root && t.every((v) => q.fromArray(at, v * 3).applyMatrix4(root.matrixWorld).y > top + 0.01); (high ? above : index).push(t[0], t[flip ? 2 : 1], t[flip ? 1 : 2]); }
    }
    for (const part of [index, above]) {
      if (!part.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(part);
      const mesh = new THREE.Mesh(g, material); mesh.castShadow = !material.transparent; mesh.receiveShadow = true; made.push([with_, mesh]); if (part === above) crest.push(mesh);
    }
  }
  const solid = new Set(clock.cap.children.map((o) => o.geometry));   // the sawn faces of the case still need its boards
  for (const o of old) { o.removeFromParent(); if (!solid.has(o.geometry)) o.geometry.dispose(); }
  for (const [with_, mesh] of made) with_.add(mesh);
  return crest;
}

// ---------- the row
const IDS = Object.keys(CLOCKS), GAP = 1.5, row = [];
let width = 0, tall = 0, open = calm.matches ? 1 : 0, opening = false, dirty = true, W = 1, H = 1;
const frame = { top: 0, bottom: 0 }, pan = { x: 0, turn: 0 };
const names = IDS.map((id) => { const a = document.createElement('a'), [place, year] = CLOCKS[id][0].split(', '); a.href = `live.html#${id}/clock`; a.innerHTML = '<b></b><span></span>'; a.children[0].textContent = place; a.children[1].textContent = year; a.hidden = true; $('names').append(a); return a; });
function setTime(c) { const t = new Date(), day = 43200, late = t.getHours() * 3600 + t.getMinutes() * 60 + t.getSeconds() - c.shown0; c.set = Math.round((((late - c.swings * c.clock.period) % day + day) % day) / c.clock.period); }
async function bring(id, i) {
  const clock = await read(id), box = new Box3(), c = { id, clock, swings: 0, set: 0, shown0: shown(clock).seconds, name: names[i] };
  clock.root.traverse((o) => { if (o.isMesh && o.visible && o.userData.group === 'case') box.union(new Box3().setFromObject(o)); });
  const size = box.getSize(new Vector3()), x = width + (row.length ? GAP : 0) + size.x / 2, holder = new THREE.Group(); width = x + size.x / 2; tall = Math.max(tall, size.y);
  const saw = clock.middle.z - 0.35; c.crest = gather(clock, saw); holder.add(clock.root, clock.cap); holder.position.set(x - (box.min.x + box.max.x) / 2, -box.min.y, -box.min.z);
  // the saw runs in the clock's own depth, and stops in front of the movement
  Object.assign(c, { x, depth: [box.max.z, saw], push: holder.position.z, half: size.x / 2 }); setTime(c);
  // the boards were marked where the clock was built; carry them to where it stands
  holder.updateMatrixWorld(true); row.push(c); scene.add(holder); c.name.hidden = false; dirty = true;
}

// ---------- looking along it: where the row is wider than the screen it is walked, and where it is not it is turned
function measure() {
  if (H <= 520 && W >= 600) { frame.top = 6; frame.bottom = H - $('foot').getBoundingClientRect().top + 40; return; }   // a phone on its side: the clocks take the height
  frame.top = $('head').getBoundingClientRect().bottom + 6; frame.bottom = H - $('foot').getBoundingClientRect().top + 72;
}
function view() {
  const h = Math.max(160, H - frame.top - frame.bottom), tan = Math.tan(camera.fov * RAD / 2), full = Math.max(tall, 22), wide = Math.max(width, 40);
  const byHeight = full * 1.03 * H / (2 * tan * h), byWidth = (wide * 1.04) * H / (2 * tan * W), fits = byWidth < byHeight * 1.45, dist = fits ? Math.max(byHeight, byWidth) : byHeight;
  return { dist, fits, seen: 2 * tan * dist * W / H, mid: fits ? wide / 2 : null, px: H / (2 * tan * dist) };
}
let look = null;
function aim() {
  look = view(); const v = look, a = v.fits ? pan.turn * RAD : 0;
  const lim = Math.max(0, width - v.seen + 2) / 2; if (!v.fits) pan.x = clamp(pan.x, -lim, lim);
  const x = v.fits ? v.mid : width / 2 + pan.x, y = Math.max(tall, 22) / 2, z = 3;
  camera.position.set(x + Math.sin(a) * v.dist, y + v.dist * 0.05, z + Math.cos(a) * v.dist); camera.aspect = W / H; camera.near = v.dist * 0.3; camera.far = v.dist * 2.2; camera.lookAt(x, y, z);
  camera.setViewOffset(W, H, 0, (frame.bottom - frame.top) / 2, W, H); camera.updateMatrixWorld();
}
const p = new Vector3();
function label() { for (const c of row) { p.set(c.x, 0, c.depth[0] + c.push).project(camera); const x = (p.x + 1) / 2 * W; c.name.style.transform = `translate(${x.toFixed(1)}px, ${(H - frame.bottom + 8).toFixed(1)}px) translateX(-50%)`; c.name.style.width = `${Math.max(W < 900 ? 58 : 64, (c.half * 2 + GAP) * look.px - 4)}px`; } }

function resize() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); measure(); dirty = true; shade = true; }
let ratio = Math.min(devicePixelRatio, 2), slow = 0, last = 0, shade = true, sound = null, struck = -1;

function draw() {
  const cut = ease(open);
  for (const c of row) {
    const k = c.clock, s = k.data.strike;
    if (struck >= 0) striking(k, Math.min(1, struck * s.hz / s.n)); else { going(k, c.swings, c.swings + c.set, false, c.set); if (dated(k, new Date().getDate())) shade = true; }
    const z = c.depth[0] + (c.depth[1] - c.depth[0]) * cut + 0.02; k.clip.constant = cut > 0 ? z + c.push : 1e4;
    k.cap.visible = cut > 0; for (const m of c.crest) m.visible = cut < 0.97; if (k.cap.userData.sheet) k.cap.userData.sheet.position.z = z - 0.002;
  }
  aim(); label();
  if (shade) {
    shade = false; const s = key.shadow.camera, half = Math.min(look.seen, width + 6) / 2 + 3, x = look.fits ? width / 2 : width / 2 + pan.x;
    key.target.position.set(x, 11, 0); key.position.set(x - 26, 11 + 34, 52); s.left = -half; s.right = half; s.top = 20; s.bottom = -20; s.near = 5; s.far = 130; s.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true;
  }
  renderer.render(scene, camera);
}

// ---------- controls
const words = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
function sync() { $('slide').value = Math.round(open * 1000); const t = open < 0.02 ? 'shut' : open > 0.98 ? 'open' : `${Math.round(open * 100)}%`; words('value', t); $('slide').setAttribute('aria-valuetext', t); }
$('slide').oninput = () => { opening = false; open = $('slide').value / 1000; sync(); dirty = shade = true; };
const longest = () => Math.max(...row.map((c) => c.clock.data.strike.n / c.clock.data.strike.hz));
function rest() { struck = -1; words('go', 'Strike three'); for (const c of row) { still(c.clock); setTime(c); } dirty = shade = true; }
$('go').onclick = () => {
  if (struck >= 0) { rest(); return; }
  sound ??= window.AudioContext ? new AudioContext() : null; sound?.resume(); struck = 0; words('go', 'Stop'); for (const c of row) still(c.clock); dirty = shade = true;
};
let held = null, drift = 0;
$('view').onpointerdown = (e) => { $('view').setPointerCapture(e.pointerId); held = e.clientX; drift = 0; };
$('view').onpointermove = (e) => {
  if (held == null || !look) return; const d = e.clientX - held; held = e.clientX;
  if (look.fits) { pan.turn = clamp(pan.turn - d * 0.08, -32, 32); } else { drift = -d / look.px; pan.x += drift; shade = true; } dirty = true;
};
$('view').onpointerup = $('view').onpointercancel = () => { held = null; };
addEventListener('keydown', (e) => {
  if (e.target.matches('input') || e.metaKey || e.ctrlKey || e.altKey || !/^Arrow(Left|Right)$/.test(e.key) || !look) return; const s = e.key === 'ArrowRight' ? 1 : -1;
  if (look.fits) pan.turn = clamp(pan.turn + s * 6, -32, 32); else { pan.x += s * width / 9; shade = true; } dirty = true;
});
// a name reached by keyboard is brought into view
names.forEach((a, i) => { a.onfocus = () => { if (look && !look.fits && row[i]) { pan.x = row[i].x - width / 2; dirty = shade = true; } }; });

function loop(ms) {
  requestAnimationFrame(loop); if (!row.length) return; const dt = Math.min(0.1, (ms - last) / 1000 || 0.016); last = ms;
  if (struck >= 0) {
    const was = struck; struck += dt; for (const c of row) { const s = c.clock.data.strike; for (const [f, which] of s.blows) { const at = f / s.hz; if (was < at && struck >= at && sound) toll(sound, c.id, which, 0.4); } }
    if (struck > longest() + 0.5) rest(); dirty = true;
  } else if (!calm.matches) { for (const c of row) c.swings += dt / c.clock.period; dirty = true; }
  if (opening) { open = Math.min(1, open + dt / 2.6); sync(); if (open >= 1) opening = false; dirty = shade = true; }
  if (held == null && Math.abs(drift) > 0.002) { pan.x += drift; drift *= Math.exp(-dt * 4); dirty = shade = true; }
  if (!dirty) return; dirty = false; draw();
  slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 24 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; resize(); }
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (!document.hidden && struck < 0) for (const c of row) setTime(c); });
sync(); resize(); requestAnimationFrame(loop);
let missing = 0;
for (const [i, id] of IDS.entries()) { try { await bring(id, i); } catch (e) { console.error(e); missing++; continue; } $('boot').hidden = true; words('count', row.length < 9 ? `${row.length} of 9 are in` : ''); }
if (!row.length) fail('no clock loaded'); else { words('count', missing ? `${missing} did not load` : ''); for (const c of row) { c.swings = 0; setTime(c); } if (!pan.x && !view().fits) pan.x = -1e3; opening = !calm.matches && open === 0; document.documentElement.classList.add('ready'); dirty = shade = true; }
