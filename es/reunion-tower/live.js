// Written by scripts/build-es.mjs from reunion-tower/live.js. Change that file, not this one.
// The page: seven chapters over one model, one camera that travels between them, and one slider that means what the chapter needs.
import { labels, columns } from "../../shared/labels.js";
import * as THREE from 'three';
import { EffectComposer } from "../../vendor/three-0.160/postprocessing/EffectComposer.js";
import { RenderPass } from "../../vendor/three-0.160/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "../../vendor/three-0.160/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "../../vendor/three-0.160/postprocessing/OutputPass.js";
import { APART, build } from './tower.js';
import { HEIGHT, LEVEL, RIDE, ride } from "../../reunion-tower/lattice.js";
import { own, pad } from './own.js';
import { SHOWS } from './shows.js';

SHOWS.own = own;

const $ = (id) => document.getElementById(id), { Vector3 } = THREE, TAU = Math.PI * 2, RAD = Math.PI / 180, FEET = 3.28084;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t);
const fail = (why) => { console.error(why); $('boot').hidden = true; $('nogl').hidden = false; };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { fail(e); throw e; }
renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;

const tower = await build(renderer).catch((e) => { fail(e); throw e; });
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 2000);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.5, 0.55, 0.95);
composer.addPass(new RenderPass(tower.scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

// ---------- chapters
const { at: lampAt, out: lampOut, point } = tower.lamp, lampAz = Math.atan2(-lampOut.z, lampOut.x) / RAD, lampEl = Math.asin(lampOut.y) / RAD;
const ft = (m) => `${Math.round(m * FEET)} ft`;
const stage = (p) => (p < 0.1 ? "Losa y pilotes" : p < 0.56 ? `Colando los fustes, ${ft(Math.max(0, -1 + 160.5 * ease(clamp((p - 0.1) / 0.46)) ** 0.9))}` : p < 0.72 ? "Pisos, de la cubierta al techo" : p < 0.93 ? "Cierre de la esfera" : "Luces encendidas");
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const CHAPTERS = [
  { id: 'tower', nav: "Torre", title: "561 pies, y una sola imagen que envuelve la cima",
    text: "Cada show es una imagen puesta sobre la esfera. Cada una de las 259 luces toma el color del punto donde está.",
    basis: "La altura y el número están publicados. Los fustes, sus bandas y los muros entre ellos siguen una fotografía de día, que llega hasta 45 m de altura. Los cuatro shows son ilustraciones.", shows: true, eras: true,
    view: { target: [0, 87, 0], w: 62, h: 186, az: 60, el: 5 }, bloom: 0.55,
    marks: [['561 ft', "punto más alto de la esfera", [0, HEIGHT, 0]], ["118 pies de ancho", "259 luces", [0, 159, 17], 1], ['470 ft', 'GeO-Deck', [0, LEVEL.deck, 12]], ["837 escalones", "en el fuste central", [-3, 60, 0], 1], ["Tres ascensores", "vidrio en la pared exterior", [7.9, 80, 0]]] },
  { id: 'inside', nav: "Dentro", title: "Tres pisos en una jaula que nunca tocan",
    text: "Los pisos cuelgan de cuatro fustes de concreto. La esfera es una estructura aparte que los rodea, abierta al pie, donde entran los fustes.",
    basis: "Las alturas del mirador y del restaurante están publicadas. El piso intermedio, las vigas y los muros son una deducción.",
    slide: ["Abierta en corte", (v) => `${Math.round(v * 120)} grados`, 1], view: { target: [0, 150.5, 0], w: 41, h: 45, az: 62, el: 12 }, bloom: 0.3, reach: 90, hug: true,
    marks: [["Restaurante", '502 ft 11 in', [-9, LEVEL.restaurant + 1, -11.5], 1], ["Piso intermedio", "deducida", [-9, LEVEL.middle + 1, -10.5]], ['GeO-Deck', '470 ft', [11.2, LEVEL.deck + 1, 1.4], 1], ["Máquina del ascensor", "deducida", [6.6, 160, 0]], ["Escalera", "deducida", [0.6, 141, 0.6]], ["Esfera", "barras de aluminio, 18 m de radio", [13.4, 164.9, 0.5]]] },
  { id: 'lift', nav: "Ascensor", title: "Un minuto, mirando afuera",
    text: "La cabina sube con el vidrio hacia la ciudad mientras un contrapeso baja a su lado. El motor solo levanta la diferencia.",
    basis: "Las 20 personas por cabina están publicadas. La subida se da como 60 segundos en un lugar y 68 en otro. La cabina, los cables y el motor son una deducción, así que quedan sin color.",
    slide: ["Subida", (v) => { const r = ride(v * RIDE.seconds); return `${ft(r.height)}, ${(r.speed * FEET).toFixed(1)} pies/s, ${clock(v * RIDE.seconds)}`; }, 0.32], play: RIDE.seconds,
    view: { target: [6.7, 1.4, 0], w: 5.4, h: 7.6, az: 13, el: 8 }, bloom: 0.25, follow: true, lamps: 0.6 },
  { id: 'joint', nav: "Unión", title: "Seis barras, dos placas, una luz",
    text: "El extremo de cada barra se aplana y se atornilla entre dos placas. La luz va sobre la placa exterior, y su cable sube por las dos.",
    basis: "El acero y las 16 pulgadas están publicados. La forma de la luz se dibuja de dos fotografías de una real. La unión de detrás es una deducción.", shows: true, eras: true,
    view: { target: lampAt.clone().addScaledVector(lampOut, 0.02).toArray(), w: 1.15, h: 1.1, az: lampAz + 26, el: lampEl + 16 }, bloom: 0.28, close: true,
    marks: [["Barra", "tubo de aluminio", () => point(0.36, 0, 0.02), 1], ["Carcasa", 'about 16 in', () => point(-0.1, -0.13, 0.12), 1], ["Vidrio", "3/4 de pulgada de grueso", () => point(-0.05, 0.07, 0.3)], ["Placas de la unión", "deducida", () => outermost(0.216, -0.03, 0.12)]] },
  { id: 'light', nav: "Luz", title: "Una luz, tres generaciones",
    text: { 1978: "Un foco de 130 vatios. Encendido o apagado, de un solo color.", 2011: "Una luz de rojo, verde y azul, con menos de la quinta parte de la energía. El blanco había que mezclarlo con los tres.", 2026: "Un centro más potente con su propio blanco, y 32 luces más pequeñas en un anillo a su alrededor." },
    basis: "Los 130 vatios, el ahorro y las 32 luces están publicados. La carcasa y el domo se dibujan de fotografías de una luz. El vidrio es esmerilado; se dibuja transparente para mostrar lo que hay detrás, que es una deducción y queda sin color.", shows: true, eras: true,
    slide: ["Desarmada", (v) => `${Math.round(v * 100)}%`, 1], view: { target: lampAt.clone().addScaledVector(lampOut, 0.36).toArray(), w: 1.22, h: 0.95, tall: [0.8, 1.32], az: lampAz + 66, el: lampEl + 16 }, bloom: 0.22, close: true, rows: true,
    marks: [["Carcasa", '', () => part('housing', -0.12, -0.11, 0.11), 1], ["Controlador", "deducida", () => part('driver', 0.03, 0.02, 0.11, [2011, 2026])], ["Placa portadora", "deducida", () => part('carrier', 0.1, 0.07, 0.133, [2011, 2026])], ["Disipador de calor", "deducida", () => part('heat_sink', 0.05, -0.04, 0.12, [2026])],
      ["32 luces", '', () => (S.era === 2026 ? outermost(0.109, 0.155 + APART.pixels * S.values.light, 0.155 + APART.pixels * S.values.light) : null), 1], ["Luz central", "con blanco", () => part('optic', 0.02, -0.05, 0.16, [2026]), 1], ["Luz", "rojo, verde y azul", () => part('light_2011', 0.06, 0.05, 0.16, [2011]), 1],
      ["Portalámparas", "deducida", () => part('socket_1978', 0.03, 0, 0.082, [1978])], ["Foco", '130 W', () => part('bulb_1978', 0.02, 0.02, 0.15, [1978]), 1], ["Junta", "deducida", () => part('gasket', 0.1, -0.1, 0.143)], ["Vidrio", '3/4 in', () => part('glass', 0.05, 0.07, 0.3), 1], ["Brida", "doce pernos", () => part('clamp', 0.13, -0.13, 0.16)]] },
  { id: 'built', nav: "Obra", title: "Colada a un pie por hora",
    text: "Los fustes subieron en 68 días dentro de un molde de cuatro pies de alto que nunca dejó de trepar. La esfera se cerró a su alrededor después.",
    basis: "La losa, los 64 pilotes y la colada están publicados. Cómo se reparten los pilotes, y el orden después de la colada, son una deducción.",
    slide: ["Obra", stage, 0.34], play: 26, view: { target: [0, 74, 0], w: 66, h: 214, az: 48, el: 8 }, bloom: 0.5, made: true,
    marks: [["64 pilotes", "60 pies de largo", [9, -14, 9], 1], ["Losa", "90 pies de ancho, 10 de grueso", [12, -2, 6.5], 1]] },
  { id: 'draw', nav: "Dibuja", title: "Pon tu propia imagen",
    text: "Dibuja en la imagen plana, o escribe una línea y dará la vuelta a la esfera. Con 259 luces una letra queda tosca: mira el centro, una letra a la vez.",
    basis: "El número de 259 está publicado. Dónde va cada una es una deducción. La imagen va en el enlace; no se guarda nada.", draws: true,
    view: { target: [0, 150, 0], w: 44, h: 44, az: 60, el: 4 }, bloom: 0.42, marks: [] },
];
// the spot on a ring around the light's axis that shows furthest from the point it is measured against, wherever the reader has turned to
const kept = {};
function outermost(radius, height, against) {
  const eye = (p) => p.clone().project(camera), mid = eye(point(0, 0, against));
  const off = (a) => { const p = eye(point(radius * Math.cos(a * RAD), radius * Math.sin(a * RAD), height)); return Math.hypot((p.x - mid.x) * W, (p.y - mid.y) * H); };
  const spots = [30, 90, 150, 210, 270, 330], best = spots.reduce((a, b) => (off(b) > off(a) ? b : a)), id = radius + '/' + height.toFixed(0);
  // it stays where it is until another spot is clearly further out, or its label would hop about
  if (!(id in kept) || off(best) > off(kept[id]) * 1.2) kept[id] = best;
  const a = kept[id] * RAD; return Object.assign(point(radius * Math.cos(a), radius * Math.sin(a), height), { spot: kept[id] });
}
function part(name, x, y, z, eras) { return !eras || eras.includes(S.era) ? point(x, y, z + APART[name] * S.values.light) : null; }

const S = { n: -1, show: 'sweep', era: 2026, still: calm.matches, playing: false, time: 4, values: Object.fromEntries(CHAPTERS.map((c) => [c.id, c.slide ? c.slide[2] : 0])) };
const C = () => CHAPTERS[S.n];

// ---------- controls
const button = (parent, label, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = act; $(parent).append(b); return b; };
const navs = CHAPTERS.map((c, i) => button('chapters', c.nav, () => open(i)));
const shows = Object.entries(SHOWS).map(([k, s]) => [k, button('shows', s.name, () => { S.show = k; sync(); })]);
const eras = [1978, 2011, 2026].map((e) => [e, button('eras', String(e === 2011 ? 2012 : e),   /* its parts are named light_2011; two reports date it to January 1, 2012 */ () => { S.era = e; sync(); })]);
const mine = pad($('pad'), tower.spots, () => { dirty = true; if (S.n >= 0 && C().draws) $('still').hidden = !mine.runs(); });
$('still').onclick = () => { S.still = !S.still; sync(); };
$('slide').oninput = () => { S.playing = false; S.values[C().id] = $('slide').value / 1000; sync(); };
$('go').onclick = () => { S.playing = !S.playing; if (S.playing && S.values[C().id] >= 1) S.values[C().id] = 0; sync(); };

const put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
function sync() {
  const c = C(), v = S.values[c.id];
  put('title', c.title); put('text', typeof c.text === 'string' ? c.text : c.text[S.era]); const basis = `${c.basis} <a href="../sources.html#tower">Fuentes</a>`; if ($('basis').innerHTML !== basis) $('basis').innerHTML = basis;
  navs.forEach((b, i) => (i === S.n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  $('shows').hidden = !c.shows; $('eras').hidden = !c.eras; $('pad').hidden = !c.draws; $('still').hidden = !!c.draws && !mine.runs(); if (c.draws) mine.show(); $('scrub').hidden = !c.slide; $('go').hidden = !c.play;
  shows.forEach(([k, b]) => b.setAttribute('aria-pressed', k === S.show)); eras.forEach(([k, b]) => b.setAttribute('aria-pressed', k === S.era));
  put('still', W < 480 ? (S.still ? "Encender" : "Pausar") : S.still ? "Encender luces" : "Pausar luces"); $('still').setAttribute('aria-label', S.still ? "Encender las luces" : "Pausar las luces"); put('go', S.playing ? "Pausar" : "Iniciar");
  slider(); dirty = true;
}
function slider() {
  const c = C(); if (!c.slide) return;
  const v = S.values[c.id]; put('what', c.slide[0]); put('value', c.slide[1](v));
  $('slide').value = Math.round(v * 1000); $('slide').setAttribute('aria-valuetext', c.slide[1](v));
}
let before = null;   // the show to go back to after drawing
function open(n, instantly = false) {
  if (n === S.n) { hand.az = hand.el = 0; hand.zoom = 1; dirty = true; return; }
  from = instantly ? null : { ...now, target: now.target.clone() }; travel = instantly || calm.matches ? 1 : 0;
  S.n = n; hand.az = hand.el = 0; hand.zoom = 1;
  const c = C(); S.playing = !!c.play && !calm.matches;
  if (c.draws) { before = S.show; S.show = 'own'; S.era = 2026; } else if (before) { S.show = before; before = null; }
  if (c.play && !calm.matches) S.values[c.id] = 0;
  if (!(instantly && location.hash.startsWith(`#${c.id}/`))) history.replaceState(null, '', `#${c.id}`);
  sync(); measure();
}

// ---------- camera: a target, a distance and two angles, carried from chapter to chapter
const hand = { az: 0, el: 0, zoom: 1 }, now = { target: new Vector3(0, 87, 0), dist: 400, az: 60, el: 5, x: 0, y: 0, lean: 0 };
let from = null, travel = 1, dirty = true, W = 1, H = 1, frame = { left: 0, right: 0, top: 0, bottom: 0 };
function measure() {   // the part of the screen the words leave free
  const p = $('panel').getBoundingClientRect(), n = $('chapters').getBoundingClientRect(), side = p.width < W * 0.6;
  frame = side ? { left: p.right, right: 0, top: 50, bottom: H - n.top } : { left: 0, right: 0, top: 56, bottom: H - p.top };
}
function goal() {
  const c = C(), v = c.view, w = W - frame.left - frame.right, h = Math.max(120, H - frame.top - frame.bottom), upright = w < h, tan = Math.tan(camera.fov * RAD / 2);
  const [vw, vh] = upright && v.tall ? v.tall : [v.w, v.h], target = new Vector3(...v.target);
  if (c.follow) target.y += tower.lifts[0].car.position.y;
  return { target, dist: Math.max(vh / h, vw / w) * H / (2 * tan) * hand.zoom, az: v.az + hand.az, el: clamp(v.el + hand.el, -80, 85), x: (frame.right - frame.left) / 2, y: (frame.bottom - frame.top) / 2, lean: upright && v.tall ? 1 : 0 };
}
function aim() {
  const g = goal(), t = ease(travel);
  if (travel < 1 && from) {
    const turn = ((g.az - from.az + 540) % 360) - 180;
    now.dist = Math.exp(Math.log(from.dist) + (Math.log(g.dist) - Math.log(from.dist)) * t);
    // hold the far target steady while closing in: the move across is paced by the distance still to go
    const k = Math.abs(g.dist - from.dist) < 1e-3 ? t : (now.dist - from.dist) / (g.dist - from.dist);
    now.target.lerpVectors(from.target, g.target, clamp(k)); now.az = from.az + turn * t; now.el = from.el + (g.el - from.el) * t;
    now.x = from.x + (g.x - from.x) * t; now.y = from.y + (g.y - from.y) * t; now.lean = from.lean + (g.lean - from.lean) * t;
  } else Object.assign(now, g);
  const a = now.az * RAD, e = now.el * RAD;
  camera.position.set(Math.cos(e) * Math.cos(a), Math.sin(e), -Math.cos(e) * Math.sin(a)).multiplyScalar(now.dist).add(now.target);
  camera.up.set(0, 1, 0).lerp(lampOut, now.lean).normalize();
  camera.near = Math.max(0.02, now.dist * 0.03); camera.far = now.dist * 4 + 1100; camera.aspect = W / H;
  camera.lookAt(now.target); camera.setViewOffset(W, H, now.x, now.y, W, H);
}
const touches = new Map(); let gap = 0;
$('view').onpointerdown = (e) => { $('view').setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
$('view').onpointermove = (e) => {
  const p = touches.get(e.pointerId); if (!p) return;
  if (touches.size === 1) { hand.az -= (e.clientX - p[0]) * 0.32; hand.el = clamp(hand.el + (e.clientY - p[1]) * 0.24, -80 - C().view.el, 85 - C().view.el); }
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / d); gap = d; }
  dirty = true;
};
$('view').onpointerup = $('view').onpointercancel = (e) => { touches.delete(e.pointerId); gap = 0; };
const zoom = (k) => { hand.zoom = clamp(hand.zoom * k, 0.12, 3); dirty = true; };
$('view').addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)); }, { passive: false });
addEventListener('keydown', (e) => {
  if (e.target.matches('input') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') open((S.n + (e.key === 'ArrowRight' ? 1 : CHAPTERS.length - 1)) % CHAPTERS.length);
  else if (e.key === '+' || e.key === '=') zoom(0.85); else if (e.key === '-') zoom(1 / 0.85);
});

// ---------- names, each on a line to its part (../shared/labels.js keeps them from blinking)
const marks = labels($('marks'));
let alive = false;
function names(dt) {
  const c = C(), small = W < 760 || H < 520, list = [], v = new Vector3();
  const showing = travel > 0.97 && (!c.made || S.values.built > 0.05) && !(c.id === 'light' && S.values.light < 0.55) && !(c.id === 'inside' && S.values.inside < 0.55);
  const all = c.follow ? riding() : c.marks;
  for (const [name, note, where, phone] of showing ? all : []) {
    if (small && !phone) continue;
    const p = typeof where === 'function' ? where() : v.set(...where).clone(); if (!p) continue;
    p.project(camera); if (p.z > 1) continue;
    const key = `${c.id} ${name}`, x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, s = marks.slack(key);
    if (x < frame.left - s || x > W + s || y < frame.top - s || y > H - frame.bottom + s) continue;
    list.push({ key, name, note, x, y, spot: p.spot });
  }
  const wide = (m) => Math.max(m.name.length * (small ? 6.7 : 7.3), m.note.length * (small ? 6.4 : 6.7)) + 12;
  const rows = c.rows && W - frame.left > H - frame.bottom, lay = (ms) => {
    if (!rows) { columns(ms, { left: small && c.hug ? 0 : frame.left, right: W, foot: H - frame.bottom - 24, reach: small ? 20 : c.reach ?? 54, hug: small && c.hug, wide }); return; }
    // pieces strung out in a line: names above and below in turn
    const top = Math.max(frame.top + 40, Math.min(...ms.map((m) => m.y)) - H * 0.21), foot = Math.min(H - frame.bottom - 44, Math.max(...ms.map((m) => m.y)) + H * 0.21);
    for (const row of [0, 1]) {
      const line = ms.filter((m) => m.row === row); let at = -1e9;
      for (const m of line) { m.side = 0; m.lx = Math.max(m.x, at); at = m.lx + wide(m) + 14; m.ly = row ? foot : top; }
      const over = at - W - 10; if (over > 0) for (const m of line) m.lx -= over;
    }
  };
  alive = marks.step(dt, list, { mid: frame.left + (W - frame.left) / 2, width: W - frame.left, lay, now: calm.matches, ratio, along: rows ? 'x' : 'y', sides: !rows });
}
function riding() {
  const l = tower.lifts[0], y = l.car.position.y, w = l.weight.position.y;
  return [["Cabina", "20 personas", [7.4, y + 1.9, -0.9], 1], ["Pared de vidrio", "del lado de la ciudad", [7.6, y - 1.2, 1.2]], ...(Math.abs(w - y) < 4 ? [["Contrapeso", "deducida", [7, w + 1.4, 1.2], 1]] : [])];
}

// ---------- drawing
let ratio = Math.min(devicePixelRatio, 2), slow = 0, last = 0, drawn = false;
function resize() {
  W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); composer.setPixelRatio(ratio); composer.setSize(W, H);
  if (C()) sync();
  measure(); dirty = true;
}
function draw(dt = 0) {
  const c = C(), v = S.values, r = ride((c.id === 'lift' ? v.lift : 0.32) * RIDE.seconds);
  if (c.draws) mine.tick(S.time);
  tower.eraFace(S.era);
  tower.pose({ near: !!c.close, wedge: c.id === 'inside' ? v.inside * 120 * RAD * clamp(travel * 1.4) : 0, apart: c.id === 'light' ? ease(v.light) * clamp(travel * 1.6 - 0.6) : 0, era: S.era, height: r.height, open: v.lift <= 0 || v.lift >= 1 ? 1 : 0, made: c.made ? v.built : null });
  const on = c.made ? clamp((v.built - 0.93) / 0.05) : 1;
  tower.lights({ show: S.show, era: S.era, t: S.time, level: on * (c.lamps ?? 1) });
  tower.warm.forEach((p) => { p.intensity = p.userData.full * on * (c.draws ? 0.04 : 1); });
  tower.floods.forEach((f) => { f.intensity = tower.FLOOD * (c.draws ? 0.25 : c.follow ? 0.35 : 0.55 + 0.45 * on); });
  tower.hush(c.draws ? clamp(travel * 1.5 - 0.5) : 0);
  aim();
  tower.light(now.target, now.dist, camera, c.close); tower.sky.position.copy(camera.position); tower.sky.visible = !c.close; renderer.shadowMap.needsUpdate = true;
  tower.halo.material.uniforms.scale.value = H * ratio / (2 * Math.tan(camera.fov * RAD / 2));
  bloom.strength = c.bloom;
  composer.render(); names(dt);
}
function loop(ms) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (ms - last) / 1000 || 0.016); last = ms;
  if (travel < 1) { travel = Math.min(1, travel + dt / 1.9); dirty = true; }
  if (!S.still) { S.time += dt; dirty = true; }
  if (S.playing) { const id = C().id; S.values[id] = Math.min(1, S.values[id] + dt / C().play); if (S.values[id] >= 1) { S.playing = false; sync(); } else slider(); dirty = true; }
  if (!dirty) { if (alive) names(dt); return; }
  dirty = false; draw(dt);
  if (!drawn) { drawn = true; $('boot').hidden = true; }
  // a phone that cannot keep up gets fewer pixels, never fewer parts
  slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 0.5);
  if (slow > 24 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; resize(); }
}
addEventListener('resize', resize);
new ResizeObserver(() => { measure(); dirty = true; }).observe($('panel'));
// #chapter, or #draw/ and a picture that somebody sent
const asked = () => { const [id, sent] = location.hash.slice(1).split('/'); if (sent && id === 'draw') mine.receive(sent); return CHAPTERS.findIndex((c) => c.id === id); };
addEventListener('hashchange', () => { const n = asked(); if (n >= 0) open(n); });
tower.warm.forEach((p) => { p.userData.full = p.intensity; });
open(Math.max(0, asked()), true); resize();
requestAnimationFrame(loop);
