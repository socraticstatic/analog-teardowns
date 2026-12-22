// fill.js: eight fillers on one sheet, cut open, worked by one slider.
// The pens and their motion are the plate's own (pens.js); this file only sets them out and turns the crank.
import { THREE, PI, ALPHA, REDUCED, CLIPS, SH, newShadow, castShadow, faceCuts, askModel, Builder, PENS, clamp } from './pens.js';

const $ = (s, r = document) => r.querySelector(s), sheet = $('#sheet'), canvas = $('#ink'), slide = $('#stroke'), go = $('#go');
const rows = [...document.querySelectorAll('#fillers li')], STEPS = 240;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true }); }
catch (e) { document.documentElement.classList.add('plain'); throw e; }
renderer.localClippingEnabled = true; renderer.autoClear = false; renderer.setClearColor(0, 0);

const scene = new THREE.Scene(), lay = new THREE.Group(), turn = new THREE.Group(); lay.rotation.z = -PI / 2; lay.add(turn); scene.add(lay);
// Every pen is drawn into its own strip by the same camera. The point sits at the same place in each, so
// that lengths compare; there is room on the left for the Snorkel's tube and on the right for a barrel drawn off.
const LEFT = -17, RIGHT = 176, EL = 0.3, cam = new THREE.OrthographicCamera(LEFT, RIGHT, 1, -1, -2000, 2000);
cam.position.set(0, Math.sin(EL) * 600, Math.cos(EL) * 600); cam.lookAt(0, 0, 0);

function make(pen) { const b = Builder(pen); PENS[pen](b); return b; }
const free = (b) => b.root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
// How full a pen is depends on what was done to it before, so the ink's level at every step is worked out
// once, going forward, on the pen's bare outlines. After that the slider can go either way.
function levels(pen) {
  const b = make(pen), s = { level: 0.22, ex: 0, sec: 1 }, out = [];
  for (let i = 0; i <= STEPS; i++) { for (const p of b.parts) p.dt = p.dr = 0; b.act(i / STEPS, s); out.push(s.level); }
  free(b); return out;
}

const pens = rows.map((li) => ({ li, id: li.dataset.pen, level: levels(li.dataset.pen), b: null, shadow: newShadow(), sheets: new THREE.Group() }));
let q = REDUCED ? 0.5 : 0, playing = false, last = 0, dirty = true, W = 0;

function load(p) {
  return askModel(p.id).then(() => {
    p.b = make(p.id); p.b.root.position.y = 0; p.b.G = Math.max(...p.b.parts.filter((x) => x.casts && !x.flat).map((x) => x.r)) + 0.5;
    p.b.L = 0;   // the shadow is laid out from the middle of a pen; here every pen is measured from its point
    for (const x of p.b.parts) if (x.cap) p.sheets.add(x.cap.sheet);
    turn.add(p.b.root); scene.add(p.shadow, p.sheets); p.li.classList.add('on'); dirty = true;
  }).catch(() => p.li.classList.add('off'));
}

function pose(p) {
  const b = p.b, s = { level: p.level[Math.round(q * STEPS)], ex: 0, sec: 1 };
  for (const x of b.parts) x.dt = x.dr = 0;
  b.act(q, s); if (b.rest) b.rest(s);
  b.by.ink.lv.scale.y = Math.max(0.001, p.level[Math.round(q * STEPS)]);
  for (const x of b.parts) {
    x.g.visible = !x.made; x.off = (x.host ? b.by[x.host].dt : 0) + x.dt; x.lifted = x.dr; x.z = 0;
    x.g.position.set(-Math.cos(0.21) * x.lifted, x.off, Math.sin(0.21) * x.lifted);
  }
  castShadow(b, p.shadow);
}

const face = new THREE.Vector3();
function draw() {
  const r = canvas.getBoundingClientRect(); W = r.width;
  const ratio = Math.min(devicePixelRatio || 1, W < 700 ? 3 : 2);
  if (canvas.width !== Math.round(r.width * ratio) || canvas.height !== Math.round(r.height * ratio)) { renderer.setPixelRatio(ratio); renderer.setSize(r.width, r.height, false); }
  renderer.setScissorTest(false); renderer.clear();
  renderer.setScissorTest(true);
  face.set(Math.sin(ALPHA), 0, Math.cos(ALPHA)); lay.updateMatrixWorld(); face.transformDirection(turn.matrixWorld);
  for (const [c] of CLIPS) { c.normal.copy(face).negate(); c.constant = 0; }
  for (const p of pens) {
    if (!p.b) continue;
    const c = p.li.querySelector('.pen').getBoundingClientRect(), mm = c.width / (RIGHT - LEFT), half = c.height / 2 / mm;   // the pen lies low in its strip: a lever stands 25 mm above it
    pose(p);
    for (const o of pens) { const on = o === p; if (o.b) o.b.root.visible = on; o.shadow.visible = o.sheets.visible = on; }
    cam.top = half * 1.47; cam.bottom = -half * 0.53; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    SH.pitch.value = Math.max(0.5, 3.6 / mm); SH.hull.value = Math.max(0.08, 0.85 / mm);
    scene.updateMatrixWorld(); faceCuts(p.b, face, true);
    const x = c.left - r.left, y = r.bottom - c.bottom;
    renderer.setViewport(x, y, c.width, c.height); renderer.setScissor(x, y, c.width, c.height); renderer.clear(false, true, true);
    renderer.render(scene, cam);
  }
  const bar = $('#scale'), mm = pens[0].li.querySelector('.pen').clientWidth / (RIGHT - LEFT); bar.style.width = `${50 * mm}px`;
}

const say = (v) => { slide.value = Math.round(v * 1000); slide.setAttribute('aria-valuetext', `${Math.round(v * 100)}%`); };
function set(on) { playing = on; go.setAttribute('aria-pressed', on); go.firstElementChild.textContent = on ? 'Stop' : 'Fill all eight'; }
slide.oninput = () => { set(false); q = slide.value / 1000; dirty = true; };
go.onclick = () => { if (!playing && q >= 0.999) q = 0; set(!playing); dirty = true; };

function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (playing) { q = clamp(q + dt / 12, 0, 1); say(q); dirty = true; if (q >= 1) set(false); }
  if (dirty) { dirty = false; draw(); }
}
new ResizeObserver(() => { dirty = true; }).observe(sheet);
document.fonts?.ready.then(() => { dirty = true; });
say(q); set(false);
// one after another, so that a phone is not handed eight at once
(async () => { for (const p of pens) await load(p); document.documentElement.classList.add('ready'); if (!REDUCED && !document.hidden && q === 0) set(true); })();
requestAnimationFrame(loop);
