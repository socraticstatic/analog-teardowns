// Written by scripts/build-es.mjs from grandfather-clocks/live.js. Change that file, not this one.
// The page: six ways to look at any of nine clocks, one camera, and one slider that means what the view needs.
import * as THREE from 'three';
import { columns, labels } from "../../shared/labels.js";
import { CLOCKS, light } from './room.js';
import { apart, dated, going, read, shown, stepAt, still, KIND } from './clock.js';
import { BARE, SOURCES, WORDS } from './sources.js';

const $ = (id) => document.getElementById(id), { Box3, Vector3 } = THREE, RAD = Math.PI / 180;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t);
const fail = (why) => { console.error(why); $('boot').hidden = true; $('nogl').hidden = false; };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' }); } catch (e) { fail(e); throw e; }
renderer.localClippingEnabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;

// ---------- the room the brass mirrors, a window's light, and the paper the shadow falls on
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);
scene.environment = light(renderer);
const key = new THREE.DirectionalLight('#fff3df', 2.4), fill = new THREE.HemisphereLight('#fffaf0', '#8a7357', 0.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.012; key.shadow.radius = 6;
scene.add(key, key.target, fill);
const paper = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ color: '#4a3416', opacity: 0.2 })); paper.receiveShadow = true; scene.add(paper);

// ---------- the nine, oldest first
const IDS = Object.keys(CLOCKS), percent = (v) => `${Math.round(v * 100)}%`, pace = (v) => (v < 0.02 ? 1 : 600 ** v);
const first = (text) => /^.*?[.](?=\s|$)(?!\s[a-z\d])/.exec(text.replace(/\n/g, ' '))?.[0] ?? text;
const caseless = () => !!SOURCES[S.clock.id].leave;   // two of the nine have come down without a case of their own
const bared = () => V().id === 'clock' && caseless(), behind = () => WORDS[S.clock.id][2];   // with no case to saw open, the slider takes the dial off instead
const oneHand = () => /harborough|bornholm/.test(S.clock.id);
const VIEWS = [
  { id: 'time', nav: "Hora", title: () => "Puesto a tu hora",
    text: () => (oneHand() ? "Solo tiene una aguja. El anillo está marcado en cuartos de hora, y se lee hasta el más cercano. Desliza para adelantar la aguja." : "Marca tu hora mientras lo miras, a su propio ritmo. Desliza para adelantar las agujas, y las ruedas de detrás de la esfera van con ellas."),
    basis: (d) => first(d.text.truthCase), slide: ["Agujas adelantadas", (v) => (v < 0.005 ? "nada" : `${Math.floor(v * 12)} h ${String(Math.floor(v * 720 % 60)).padStart(2, '0')} min`), 0], az: 13, el: 4, frame: ['dial', 'hands'], room: 1.22, across: 1.38, name: /^$/ },
  { id: 'clock', nav: "Reloj", title: () => (bared() && S.values.clock >= 0.5 ? "El movimiento, solo" : "El reloj, entero"), text: (d) => (S.values.clock < 0.5 ? d.text.cover.text : caseless() ? behind() : "Abierto con sierra justo detrás de su cara. Las pesas cuelgan de sus cuerdas y mueven las ruedas de detrás de la esfera; el péndulo cuelga más atrás y marca el paso."), basis: (d) => first(d.text.truthCase),
    slide: ["Frente de la caja cortado", percent, 0], az: 24, el: 7, show: (b) => b.group !== 'none', room: 1.08, name: /^(dial plate|dial|bob|pendulum bob|pear|going weight|weight|pulley|chain pulley|suspension spring|seat-board)$/i },
  { id: 'going', nav: "Marcha", title: () => "El tren que lleva el tiempo",
    text: () => { const n = turnsAnHour(); return `La pesa tira de la primera rueda, y cada rueda mueve la siguiente más rápido. La última da ${n ? `${n} veces por hora` : "más rápido que ninguna"}, y el péndulo la frena.`; },
    basis: () => "Acelera y solo las ruedas se adelantan: el péndulo se muestra a su paso real.",
    slide: ["Velocidad", (v) => (v < 0.02 ? "paso real" : `${Math.round(pace(v))} veces`), 0], az: 38, el: 14, solid: ['going', 'esc', 'motion'], gone: ['dial', 'front', 'case', 'weights', 'strikeweight', 'hands', 'pend', 'seat'], frame: ['going', 'esc'], room: 1.1, name: /wheel|barrel|click$|pallet|escape|verge|crown|cannon/i },
  { id: 'escapement', nav: "Escape", title: () => (S.clock.id === 'comtoise' ? "El tictac, de una rueda corona" : "El tictac, de cerca"),
    text: () => (S.clock.id === 'comtoise' ? "Dos paletas en la varilla se turnan para detener la rueda corona. Cada oscilación la deja avanzar medio diente, y el diente devuelve el empuje justo para que el péndulo siga." : "Los dos brazos del áncora se turnan para detener la rueda. Cada oscilación la deja avanzar medio diente, y el diente devuelve el empuje justo para que el péndulo siga."),
    basis: () => "Mira la rueda después de cada tictac: la oscilación sigue un poco más y la empuja hacia atrás.",
    slide: ["Una oscilación de ida y vuelta", percent, 0], play: 9, loop: true, az: 16, el: 10, solid: ['esc'], faint: 0.94, gone: ['dial', 'front', 'case', 'weights', 'strikeweight', 'hands', 'strike', 'frame', 'seat'], frame: ['esc'], room: 1.15, name: /pallet|anchor|escape|crown|verge/i },
  { id: 'apart', nav: "Piezas", title: () => "Desarmado, en orden", text: (d) => d.text.note.replace(/\s+/g, ' '), basis: () => `El orden es el de la página a tinta, donde se explica cada paso: <a href="${CLOCKS[S.clock.id][1]}-teardown.html">míralo dibujado</a>.`,
    slide: ["Paso", (v) => { const n = stepAt(S.clock, v), all = S.clock.data.steps; return v < 0.02 ? 'whole' : all[n]; }, 1], az: 52, el: 13, gone: ['case'], spread: true, frame: ['dial', 'going', 'strike', 'frame', 'front', 'esc', 'motion', 'hands', 'seat'], room: 1.04, name: /dial plate|^dial$|back plate|back cock|^bell$|hour bell|escape wheel|minute hand|countwheel|count wheel|great wheel|cage|front bar|rear bar|pallets/i },
  { id: 'sources', nav: "Fuentes", title: () => "En qué se apoya el color", list: true,
    text: () => "Una pieza tiene color solo donde su tono se tomó de una fotografía. Todo lo demás queda sin color, en yeso.", basis: (d) => { const all = Object.values(d.parts), of = (how) => all.filter((p) => p[2] === how).length, n = of('practice'), r = of('record'); return `${all.length - n - r} de ${all.length} clases de pieza se dibujan a partir de una fotografía, un dibujo o una ficha. ${r ? `${n ? `Another ${r}` : `Las otras ${r}`} se nombran en la ficha del reloj o se ven a medias, y sus formas son una deducción. ` : ''}${n ? `${n === 1 ? "La otra se reconstruye" : `Las otras ${n} se reconstruyen`} según la práctica del oficio, y sin color, salvo que una fotografía muestre de qué son.` : ''}`.trim(); },
    slide: ['', () => '', 0], az: 24, el: 7, room: 1.08, name: /^$/ },
];
const S = { n: -1, clock: null, playing: false, swings: 0, train: 0, set: 0, still: calm.matches, values: Object.fromEntries(VIEWS.map((v) => [v.id, v.slide[2]])) };
const V = () => VIEWS[S.n];
// The hands are put to the reader's own time by running the wheels on, in whole swings so that the escape stays in step
function setTime() {
  const c = S.clock, t = new Date(), day = 43200, late = t.getHours() * 3600 + t.getMinutes() * 60 + t.getSeconds() - shown0;
  S.set = Math.round((((late - S.swings * c.period) % day + day) % day) / c.period); S.train = S.swings + S.set; dirty = true;
}
let shown0 = 0;
// read off the model's own escape wheel: what it gains in a swing there and back
function turnsAnHour() {
  const c = S.clock, wheel = c.bodies.find((b) => /escape|crown wheel/.test(b.name)); let gain = 0;
  wheel?.node.traverse((o) => { const m = c.data.go[c.nodes.indexOf(o)]; if (m) gain = Math.max(gain, Math.abs(m.h ?? 0)); });
  return Math.round(gain * 3600 / c.period / (2 * Math.PI));
}

// ---------- controls
for (const id of IDS) $('which').append(new Option(CLOCKS[id][0], id));
$('which').onchange = () => choose($('which').value);
$('before').onclick = () => choose(IDS[(IDS.indexOf(S.clock.id) + IDS.length - 1) % IDS.length]); $('after').onclick = () => choose(IDS[(IDS.indexOf(S.clock.id) + 1) % IDS.length]);
const navs = VIEWS.map((v, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = v.nav; b.onclick = () => open(i); $('chapters').append(b); return b; });
$('slide').oninput = () => { S.playing = false; S.values[V().id] = $('slide').value / 1000; sync(); };
$('go').onclick = () => { S.playing = !S.playing; if (S.playing && S.values[V().id] >= 1) S.values[V().id] = 0; sync(); };
const words = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
function sync() {
  const v = V(), d = S.clock.data;
  words('place', CLOCKS[S.clock.id][0]); words('title', v.title(d)); words('text', v.text(d)); const b = v.basis(d); if ($('basis').innerHTML !== b) $('basis').innerHTML = b;
  navs.forEach((q, i) => (i === S.n ? q.setAttribute('aria-current', 'step') : q.removeAttribute('aria-current')));
  $('scrub').hidden = !!v.list; $('list').hidden = !v.list; if (v.list && $('list').dataset.of !== S.clock.id) ledger(S.clock.id);
  $('go').hidden = !v.play; words('go', S.playing ? "Pausar" : "Iniciar"); slider(); dirty = true;
}
function slider() {
  const v = V(), x = S.values[v.id]; words('what', bared() ? "Esfera retirada" : v.slide[0]); words('title', v.title(S.clock.data)); words('text', v.text(S.clock.data)); words('value', v.slide[1](x)); $('slide').value = Math.round(x * 1000); $('slide').setAttribute('aria-valuetext', v.slide[1](x));
}
function open(n, instantly = false) {
  if (n === S.n) { hand.az = hand.el = 0; hand.zoom = 1; dirty = true; return; }
  leave(instantly); S.n = n; const v = V(); setTime(); S.playing = v.loop && !calm.matches; if (v.play) S.values[v.id] = 0;
  history.replaceState(null, '', `#${S.clock.id}/${v.id}`); dress(); sync(); measure();
}
// every color on the clock: the shade, what wears it, what it is made of, and who says so
function ledger(id) {
  const { refs, colors, out } = SOURCES[id], how = { seen: "Tono tomado de la fotografía", named: "Material nombrado, tono desconocido: queda sin color" }, box = $('list'), rows = Object.entries(colors).map(([kind, [grade, ref, covers, material, hex]]) => `<li><i style="background:${grade === 'seen' ? hex : BARE}"></i><span><b>${covers}</b>: ${material}. <a href="${refs[ref][1]}" target="_blank" rel="noopener">${how[grade]}</a></span></li>`);
  box.innerHTML = `<ul>${rows.join('')}<li><i style="background:${BARE}"></i><span><b>Yeso sin color</b>: ${rows.length ? "ninguna fuente da un color" : "el reloj entero, por ahora"}</span></li></ul>${out.map((t) => `<p>${t}</p>`).join('')}${Object.values(refs).map(([t, url]) => `<p><a href="${url}" target="_blank" rel="noopener">${t}</a></p>`).join('')}`;
  box.dataset.of = id; box.scrollTop = 0;
}
let asked = 0;
async function choose(id) {
  const mine = ++asked; $('which').value = id; if (S.clock) { $('boot').className = 'part'; words('boot', "Dando cuerda al siguiente reloj"); $('boot').hidden = false; }
  let clock; try { clock = await read(id); } catch (e) { if (S.clock && mine === asked) { words('boot', "Ese reloj no se cargó. Inténtalo de nuevo."); $('which').value = S.clock.id; return; } if (!S.clock) fail(e); return; }
  if (mine !== asked) return;
  if (S.clock) { scene.remove(S.clock.root, S.clock.cap); for (const m of S.clock.marks) m.dispose(); S.clock.cap.userData.sheet?.material.dispose(); S.clock.root.traverse((o) => o.geometry?.dispose()); for (const m of S.clock.made.values()) { m.map?.dispose(); m.dispose(); } }
  S.clock = clock; S.swings = 0; shown0 = shown(clock).seconds; setTime(); scene.add(clock.root, clock.cap); $('boot').hidden = true;
  if (S.n >= 0) { history.replaceState(null, '', `#${id}/${V().id}`); if (V().play) S.values[V().id] = 0; leave(true); dress(); sync(); measure(); }
}

// ---------- what a view shows: some pieces solid, the rest faint, some put away
let fade = {};
function dress() {
  const v = V(), c = S.clock; still(c);
  fade = {}; for (const g of Object.keys(c.groups)) fade[g] = v.gone?.includes(g) ? 1 : v.solid && !v.solid.includes(g) ? v.faint ?? 0.88 : 0;
  for (const [g, list] of Object.entries(c.groups)) for (const m of list) {
    const f = fade[g], soft = f > 0 || m.userData.clear < 1; m.visible = f < 1; m.transparent = soft; m.depthWrite = !soft; m.opacity = m.userData.clear * (1 - f); m.needsUpdate = true;
  }
  c.root.traverse((o) => { if (o.isMesh && o.userData.group) { o.castShadow = !fade[o.userData.group] && o.material.userData.clear === 1; o.renderOrder = fade[o.userData.group] ? 2 : 0; } });
  // what the camera has to hold, and where the paper stands behind it
  const box = new Box3(), crown = (b) => v.id === 'time' && c.id === 'harborough' && /^bell/.test(b.part);   // its bell stands clear above the dial
  for (const b of c.bodies) if (v.frame ? (v.frame.includes(b.group) && !/hook|cord|line|washer|chain/.test(b.part)) || crown(b) : true) box.union(b.box);
  if (!v.frame) c.root.traverse((o) => { if (o.isMesh && o.userData.group === 'case') box.union(new Box3().setFromObject(o)); });
  // a faint bell, or a faint post that runs off the page, says nothing here and crowds what does
  const tall = box.getSize(new Vector3()).y; for (const b of c.bodies) b.quiet = fade[b.group] > 0 && (/^bell/.test(b.part) || b.size.y > tall * 1.4 || (b.group === 'strike' && b.box.max.y > box.max.y + tall * 0.05));
  hold = [box, box.clone()];
  if (v.spread) { hold[1].makeEmpty(); for (const b of c.bodies) if (v.frame.includes(b.group) && !/hook|cord|line|chain/.test(b.part)) hold[1].union(b.box.clone().translate(b.away)); }
  const whole = new Box3(); if (v.id === 'time') c.root.traverse((o) => { if (o.isMesh && o.userData.group === 'case') whole.union(new Box3().setFromObject(o)); });
  if (bared()) { hold[1].makeEmpty(); for (const b of c.bodies) if (!OFF.includes(b.group) && !/^(weights|strikeweight|pend)$/.test(b.group) && !/hook|cord|line|washer|chain|suspension-(thread|branch)/.test(b.part)) hold[1].union(b.box); }
  const back = Math.min(hold[1].min.z, whole.isEmpty() ? Infinity : whole.min.z - 0.4); paper.position.set(0, 0, back - (v.id === 'clock' ? 0.4 : v.id === 'time' ? 0 : hold[1].getSize(new Vector3()).length() * 0.16));
  caseDepth = [box.min.z, box.max.z];
}

const OFF = ['dial', 'hands'];
function uncover(c, x) {
  for (const g of OFF) for (const m of c.groups[g] ?? []) { const soft = x > 0 || m.userData.clear < 1; if (m.transparent !== soft) { m.transparent = soft; m.needsUpdate = true; } m.visible = x < 1; m.depthWrite = !soft; m.opacity = m.userData.clear * (1 - x); }
  c.root.traverse((o) => { if (o.isMesh && OFF.includes(o.userData.group)) { o.castShadow = x < 0.5 && o.material.userData.clear === 1; o.renderOrder = x > 0 ? 2 : 0; } });
}

// ---------- camera: a target, a distance and two angles, carried from view to view
const hand = { az: 0, el: 0, zoom: 1 }, now = { target: new Vector3(), dist: 60, az: 24, el: 7, x: 0, y: 0 };
let hold = [new Box3(), new Box3()], caseDepth = [0, 1], from = null, travel = 1, dirty = true, W = 1, H = 1, frame = { left: 0, right: 0, top: 0, bottom: 0 };
function leave(instantly) { from = instantly || calm.matches ? null : { ...now, target: now.target.clone() }; travel = from ? 0 : 1; hand.az = hand.el = 0; hand.zoom = 1; }
function measure() {   // the part of the screen the words leave free
  const p = $('panel').getBoundingClientRect(), n = $('chapters').getBoundingClientRect(), side = p.width < W * 0.6;
  frame = side ? { left: p.right + 12, right: 0, top: 64, bottom: H - n.top + 14 } : { left: 0, right: 0, top: 58, bottom: H - p.top - 14 };
}
function goal() {
  const v = V(), t = v.spread || bared() ? ease(S.values[v.id]) : 0, lo = hold[0].min.clone().lerp(hold[1].min, t), hi = hold[0].max.clone().lerp(hold[1].max, t), size = hi.clone().sub(lo), target = lo.clone().add(hi).multiplyScalar(0.5);
  const w = W - frame.left - frame.right, h = Math.max(120, H - frame.top - frame.bottom), tan = Math.tan(camera.fov * RAD / 2), az = (v.az + hand.az) * RAD, el = clamp(v.el + hand.el, -80, 85) * RAD, a0 = v.az * RAD, e0 = v.el * RAD;
  // the size a box shows from this side, held at the view's own angle so that turning it by hand does not pump the zoom
  const vw = size.x * Math.abs(Math.cos(a0)) + size.z * Math.abs(Math.sin(a0)), vh = size.y * Math.cos(e0) + (size.x * Math.abs(Math.sin(a0)) + size.z * Math.abs(Math.cos(a0))) * Math.sin(e0);
  return { target, dist: (Math.max(vh / h, vw * (frame.left ? v.across ?? 1 : 1) / w) * v.room * H / (2 * tan) + size.z * 0.35) * hand.zoom, az: az / RAD, el: el / RAD, x: (frame.right - frame.left) / 2, y: (frame.bottom - frame.top) / 2 };
}
function aim() {
  const g = goal(), t = ease(travel);
  if (travel < 1 && from) {
    const turn = ((g.az - from.az + 540) % 360) - 180; now.dist = Math.exp(Math.log(from.dist) + (Math.log(g.dist) - Math.log(from.dist)) * t);
    const k = Math.abs(g.dist - from.dist) < 1e-3 ? t : (now.dist - from.dist) / (g.dist - from.dist);
    now.target.lerpVectors(from.target, g.target, clamp(k)); now.az = from.az + turn * t; now.el = from.el + (g.el - from.el) * t; now.x = from.x + (g.x - from.x) * t; now.y = from.y + (g.y - from.y) * t;
  } else Object.assign(now, g);
  const a = now.az * RAD, e = now.el * RAD;   // the dial faces +z; 0 degrees looks straight at it
  camera.position.set(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)).multiplyScalar(now.dist).add(now.target);
  camera.near = Math.max(0.05, now.dist * 0.05); camera.far = now.dist + 60; camera.aspect = W / H; camera.lookAt(now.target); camera.setViewOffset(W, H, now.x, now.y, W, H);
}
const touches = new Map(); let gap = 0;
$('view').onpointerdown = (e) => { $('view').setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
$('view').onpointermove = (e) => {
  const p = touches.get(e.pointerId); if (!p) return;
  if (touches.size === 1) { hand.az -= (e.clientX - p[0]) * 0.32; hand.el = clamp(hand.el + (e.clientY - p[1]) * 0.24, -80 - V().el, 85 - V().el); }
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / d); gap = d; }
  dirty = true;
};
$('view').onpointerup = $('view').onpointercancel = (e) => { touches.delete(e.pointerId); gap = 0; };
const zoom = (k) => { hand.zoom = clamp(hand.zoom * k, 0.1, 3); dirty = true; };
$('view').addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)); }, { passive: false });
addEventListener('keydown', (e) => {
  if (e.target.matches('input, select, #list') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') open((S.n + (e.key === 'ArrowRight' ? 1 : VIEWS.length - 1)) % VIEWS.length);
  else if (e.key === '+' || e.key === '=') zoom(0.85); else if (e.key === '-') zoom(1 / 0.85);
});

// ---------- names, each on a line to its part (../shared/labels.js keeps them from blinking)
const marks = labels($('marks'));
let alive = false;
function names(dt) {
  const v = V(), small = W < 760 || H < 520, x = S.values[v.id], list = [], seen = new Set(), p = new Vector3(), key = (b) => `${S.clock.id} ${v.id} ${b.name}`;
  const showing = travel > 0.97 && !(v.id === 'clock' && x < 0.5) && !(v.id === 'apart' && x < 0.93);
  // the parts that no source shows are named first, then the largest, and one that has its name keeps it while the view turns
  const rank = (b) => b.size.length() + (marks.shown(key(b)) ? 1e6 : 0) + (S.clock.data.parts[b.part]?.[2] === 'practice' ? 1e3 : 0);
  const off = bared() && S.values.clock > 0.02, name = off ? /^(bell|crown wheel|snail|rack|fly|large detent)$/i : v.name;
  if (showing) for (const b of S.clock.bodies.slice().sort((a, c) => rank(c) - rank(a))) {
    if (!name.test(b.name) || (off && OFF.includes(b.group)) || /washer|pin$|screw|(?<!suspension )spring|collet|stud|gathering/i.test(b.name) || seen.has(b.name) || fade[b.group] || (v.frame && !v.frame.includes(b.group)) || list.length >= (small ? 4 : 8)) continue;
    p.copy(b.spot); if (v.spread) p.addScaledVector(b.away, 1); p.project(camera); if (p.z > 1) continue;
    const sx = (p.x + 1) / 2 * W, sy = (1 - p.y) / 2 * H, s = marks.slack(key(b)); if (sx < frame.left - s || sx > W + s || sy < frame.top - s || sy > H - frame.bottom + s) continue;
    const said = S.clock.data.parts[b.part]?.[4] ?? b.name;   // the Spanish page's data carries the piece's Spanish name
    seen.add(b.name); list.push({ key: key(b), name: said[0].toUpperCase() + said.slice(1), note: { practice: "deducida", record: "forma deducida" }[S.clock.data.parts[b.part]?.[2]] ?? '', x: sx, y: sy });
  }
  // names stand clear of the clock where there is room for them
  let wall = [W, 0]; if (list.length && !small) for (const b of S.clock.bodies) if (!fade[b.group] && b.node.visible && (!v.frame || v.frame.includes(b.group))) for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? b.box.max.x : b.box.min.x, i & 2 ? b.box.max.y : b.box.min.y, i & 4 ? b.box.max.z : b.box.min.z); if (v.spread) p.add(b.away); p.project(camera); const sx = (p.x + 1) / 2 * W; wall = [Math.min(wall[0], sx), Math.max(wall[1], sx)];
  }
  const out = small ? 26 : 70, reach = (side, col) => (side < 0 ? Math.min(wall[0] - 14, Math.min(...col.map((m) => m.x)) - out) : Math.max(wall[1] > 0 ? wall[1] + 14 : 0, Math.max(...col.map((m) => m.x)) + out));
  const lay = (ms) => columns(ms, { left: frame.left - 10, right: W, foot: H - frame.bottom - 18, reach, line: (m) => (small ? 23 : 28) + (m.note ? 15 : 0), wide: (m) => Math.max(m.name.length, m.note.length) * (small ? 6.6 : 7.4) + 14 });
  alive = marks.step(dt, list, { mid: frame.left + (W - frame.left) / 2, width: W - frame.left, lay, now: calm.matches, ratio });
}

// ---------- drawing
let ratio = Math.min(devicePixelRatio, 2), slow = 0, last = 0;
function resize() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); measure(); dirty = true; }
function draw(dt = 0) {
  const v = V(), c = S.clock, x = S.values[v.id];
  if (v.id === 'escapement') going(c, x); else if (v.id === 'time') { const on = Math.round(x * 43200 / c.period); going(c, S.swings, S.train + on, false, S.set + on); } else going(c, S.swings, S.train, S.train - S.swings - S.set > 2 && pace(S.values.going) > 8 && v.id === 'going', S.set);
  if (dated(c, new Date(Date.now() + (v.id === 'time' ? x * 43200e3 : 0)).getDate())) renderer.shadowMap.needsUpdate = true;
  apart(c, v.spread ? x : 0);
  if (bared()) uncover(c, ease(clamp(x * 1.6)));
  const cut = v.id === 'clock' && !caseless() ? ease(x) : 0; c.clip.constant = cut > 0 ? caseDepth[1] + (c.middle.z - 0.35 - caseDepth[1]) * cut + 0.02 : 1e4;
  c.cap.visible = cut > 0; if (c.cap.userData.sheet) c.cap.userData.sheet.position.z = c.clip.constant - 0.002;
  aim();
  const reach = now.dist * Math.tan(camera.fov * RAD / 2) * 1.25, s = key.shadow.camera; key.target.position.copy(now.target); key.position.copy(now.target).add(new Vector3(-0.55, 0.75, 1).multiplyScalar(reach * 2.2));
  s.left = s.bottom = -reach; s.right = s.top = reach; s.near = 0.1; s.far = reach * 8; s.updateProjectionMatrix(); key.shadow.normalBias = reach * 0.0016; renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera); names(dt);
}
function loop(ms) {
  requestAnimationFrame(loop); if (!S.clock || S.n < 0) return;
  const dt = Math.min(0.1, (ms - last) / 1000 || 0.016), v = V(); last = ms;
  if (travel < 1) { travel = Math.min(1, travel + dt / 1.6); dirty = true; }
  if (!S.still && v.id !== 'escapement') { const n = dt / S.clock.period; S.swings += n; S.train += n * (v.id === 'going' ? pace(S.values.going) : 1); dirty = true; }
  if (S.playing) {
    const id = v.id; let x = S.values[id] + dt / v.play;
    if (x >= 1) { if (v.loop) x -= 1; else { x = 1; S.playing = false; } } S.values[id] = x; if (S.playing) slider(); else sync(); dirty = true;
  }
  if (!dirty) { if (alive) names(dt); return; } dirty = false; draw(dt);
  // a phone that cannot keep up gets fewer pixels, never fewer parts
  slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 24 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; resize(); }
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.clock) setTime(); });   // a hidden page does not run, so the hands fall behind
new ResizeObserver(() => { measure(); dirty = true; }).observe($('panel'));
const wanted = () => { const [id, view] = location.hash.slice(1).split('/'); return [IDS.includes(id) ? id : null, VIEWS.findIndex((v) => v.id === view)]; };
addEventListener('hashchange', async () => { const [id, n] = wanted(); if (id && id !== S.clock?.id) await choose(id); if (n >= 0 && n !== S.n) open(n); });
{ const [id, n] = wanted(); await choose(id ?? 'london'); if (S.clock) { resize(); open(Math.max(0, n), true); requestAnimationFrame(loop); } }
