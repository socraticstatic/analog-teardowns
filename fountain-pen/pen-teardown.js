// pen-teardown.js: the interactive plate on /fountain-pen-incarnations.
//
// Thirteen pens as surfaces of revolution on one axis, drawn at one scale with
// an engraver's ring hatching that follows the light as the pen turns. The copy
// (years, names, notes, both languages) lives in the page's <ol id="pt-plates">;
// pens.js holds the geometry and this file the behaviour, keyed by each item's data-pen.
// Units are millimetres.
// All thirteen are solids from CAD models (models/*.bin, one a pen, loaded when
// the pen is opened), with walls, working threads and true sections. What was
// published and what was worked out is in models/README.md.
import { THREE, PI, PHI, ALPHA, REDUCED, clamp, ease, plane, CLIPS, SH, newShadow, castShadow, faceCuts, MODEL, FILES, asked, askModel, Builder, PENS, LABELS } from './pens.js';

const $ = (s, r = document) => r.querySelector(s);
const stage = $('#pt-stage');
const canvas = $('#pt-gl');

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

const shadowMesh = newShadow(), shadows = new THREE.Group(), caps = new THREE.Group(); scene.add(shadows, caps);

const S = { i: 0, pen: null, asm: 1, ex: 0, exT: 0, sec: 0, secT: 0, act: -1, level: 0.22, charge: 0,
  az: -0.35, el: 0.56, zoom: 1, focus: 0, vAz: -0.35, vEl: 0.56, vZoom: 1, vFocus: 0, roll: 0.25, px: 4, w: 1, h: 1, idleAt: 0, play: false, playAt: 0, t0: performance.now() };
const items = [...document.querySelectorAll('#pt-plates li')];
const OWN_TEXT = ['#pt-cap', '#pt-scale', '#pt-key', '.pt-view .pt-hint'].map((q) => $(q)).filter(Boolean);
const labelBox = $('#pt-labels'), leads = $('#pt-leads'), scaleSvg = $('#pt-scale svg'), scaleTxt = $('#pt-scale span');

function build(i, keep) {
  const was = keep && { asm: S.asm, act: S.act, level: S.level };
  if (S.pen) { turn.remove(S.pen.root); S.pen.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
  const b = Builder(items[i].dataset.pen); PENS[items[i].dataset.pen](b);
  b.root.position.y = -b.L / 2; turn.add(b.root);
  let G = 0; b.parts.forEach((p) => { if (p.casts) G = Math.max(G, p.r); }); b.G = G + 0.5;
  shadows.clear(); shadows.add(shadowMesh); shadowMesh.userData.key = '';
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
const v3 = new THREE.Vector3(), v3b = new THREE.Vector3();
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
  if (S.act >= 0) { S.act = Math.min(1, S.act + dt / (b.dur || 4.2)); b.act(S.act, S); if (S.act >= 1) { S.act = -1; setActing(false); } }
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
    p.g.visible = prog > 0 && (!p.made || S.ex > 0.02) && (!p.interior || S.sec > 0.02 || (p.nest && (S.ex > 0.02 || b.open))) && !(p.whole && S.ex > 0.3);
    const lay = b.layout && Math.min(1, e);
    p.off = (b.layout ? b.layout[p.id] * lay : (h.rank || 0) * gap * e) + (p.host ? h.dt : 0) + p.dt;
    p.lifted = p.lift * Math.max(S.ex, (1 - ease(clamp(prog * 1.5 - 0.5, 0, 1))) * 2) + p.dr;
    // a second row stays where it lies on the page, however the pen turns above it
    p.z = p.row && S.ex > 0 ? p.row * b.rowGap * S.ex : 0;
    p.g.position.set(-Math.cos(PHI) * p.lifted - Math.sin(turn.rotation.y) * p.z, p.off, Math.sin(PHI) * p.lifted + Math.cos(turn.rotation.y) * p.z);
  };
  b.parts.forEach(posOf);
  castShadow(b, shadowMesh, S.ex);

  // camera
  const ce = Math.cos(S.el), dir = v3.set(Math.sin(S.az) * ce, Math.sin(S.el), Math.cos(S.az) * ce);
  const fx = -b.L / 2 * S.focus;
  cam.position.set(fx, 0, 0).addScaledVector(dir, 600); cam.up.set(0, 1, 0); cam.lookAt(fx, 0, 0); cam.rotateZ(-S.roll * (1 - 0.6 * S.focus));
  cam.translateX(-S.cx * (1 - S.focus)); cam.translateY(S.cy * (1 - S.focus) - (b.rowGap ? b.rowGap * (b.rows - 1) * 0.5 * S.ex * Math.sin(S.el) : 0));
  cam.zoom = S.zoom * (1 - (1 - (b.fit || 1)) * S.ex); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const pxmm = S.px * cam.zoom;
  // the engraving keeps its own fineness at any zoom: hatch and outline are set in screen px, and
  // their floors sit a quarter of the way down (at 1.05 mm the nib view's hatch swelled into bands)
  SH.pitch.value = Math.max(1.05 / 4, 4.4 / pxmm); SH.hull.value = Math.max(0.03, 1.05 / pxmm);

  // the section plane rides with the pen
  scene.updateMatrixWorld();
  const m = v3b.set(Math.sin(ALPHA), 0, Math.cos(ALPHA)).transformDirection(turn.matrixWorld);
  plane.normal.copy(m).negate(); plane.constant = S.sec > 0.995 ? 0 : (1 - ease(S.sec)) * 9 + (S.sec < 0.01 ? 1e4 : 0);

  if (b.rowGap) CLIPS.forEach(([c], n) => { if (n) { c.normal.copy(plane.normal); c.constant = plane.constant - plane.normal.z * n * b.rowGap * S.ex; } });
  faceCuts(b, m, S.sec > 0.02);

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
  // a part laid out between two rows of others has no way out sideways: its label goes off one end of it
  const ENDS = b.layout && S.ex > 0.9 ? [1, 2, 3].flatMap((k) => [{ end: 1, k }, { end: -1, k }]) : [];
  // failing that, its leader starts nearer one end and slips out through a gap between its neighbours
  const GAPS = [];
  if (ENDS.length && S.w >= 600) for (let r = 34; r <= 230; r += 14) for (const u of [0.9, -0.9, 0.6, -0.6, 0.3, -0.3]) for (const side of [1, -1]) for (const w of [0, 0.3, -0.3, 0.6, -0.6]) GAPS.push({ gap: r, u, side, w, cost: r + Math.abs(w) * 40 });
  GAPS.sort((a, z) => a.cost - z.cost);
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
  // taken apart, what was new in the pen chooses its spot first
  const order = ENDS.length ? [...b.parts].sort((x, y) => (y.hot ? 1 : 0) - (x.hot ? 1 : 0)) : b.parts;
  order.forEach((p) => {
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
      if (sl.gap) {
        const d = sl.u < 0 ? -1 : 1, m = Math.max(...p.foot.map((v) => ((v[0] - C[0]) * sx + (v[1] - C[1]) * sy) * d)) * sl.u * d;
        const x0 = C[0] + sx * m, y0 = C[1] + sy * m, x1 = x0 + (nx * sl.side + sx * sl.w) * sl.gap, y1 = y0 + (ny * sl.side + sy * sl.w) * sl.gap;
        const top = sl.side > 0 ? y1 - p.lh : y1;
        return { side: sl.side, l: [x0, y0, x1, y1], q: [x1 - p.lw / 2, top, x1 + p.lw / 2, top + p.lh] };
      }
      if (sl.end) {
        const d = sl.end, m = Math.max(...p.foot.map((v) => ((v[0] - C[0]) * sx + (v[1] - C[1]) * sy) * d)), g = m + 8 * sl.k, h = d * (sx < 0 ? -1 : 1);
        const x1 = C[0] + sx * d * g, y1 = C[1] + sy * d * g, x = x1 + h * (p.lw / 2 + 3);
        return { side: 1, l: [C[0] + sx * d * (m - 2), C[1] + sy * d * (m - 2), x1, y1], q: [x - p.lw / 2, y1 - p.lh / 2, x + p.lw / 2, y1 + p.lh / 2] };
      }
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
    const tries = [SLOTS[0], ...(p.slot && !p.slot.end && !p.slot.gap ? [p.slot] : []), ...SLOTS, ...ENDS];
    let slot = null, second = null, third = null;
    for (const t of tries) {
      const g = place(t);
      if (!inside(g.q) || !apart(g.q) || others.some((o) => pierce(g.l, o) > 2)) continue;
      const bare = !feet.some((o) => onInk(g.q, o));
      if (bare && unlined(g.q, g.l)) { slot = t; break; }
      if (bare) second = second || t;
      else if (!others.some((o) => onInk(g.q, o))) third = third || t;
    }
    if (!slot) slot = GAPS.find((t) => { const g = place(t); return inside(g.q) && apart(g.q) && unlined(g.q, g.l) && !others.some((o) => pierce(g.l, o) > 1) && !feet.some((o) => onInk(g.q, o)); }) || null;
    // with this many parts on a phone, a label that would cross another is left off too
    if (!(b.layout && S.w < 600)) slot = slot || second || third;
    if (!slot) return hide();
    p.el.style.opacity = 1; p.ln.style.opacity = 1;
    p.slot = slot; const o = place(slot);
    boxes.push(o.q); segs.push(o.l);
    const [x0, y0, x1, y1] = o.l;
    p.ln.setAttribute('x1', x0); p.ln.setAttribute('y1', y0); p.ln.setAttribute('x2', x1); p.ln.setAttribute('y2', y1);
    p.el.style.transform = `translate(${(o.q[0] + o.q[2]) / 2}px,${o.side > 0 ? o.q[3] : o.q[1]}px) translate(-50%,${o.side > 0 ? '-100%' : '0'})`;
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
  const b = Builder(items[i].dataset.pen); PENS[items[i].dataset.pen](b);
  let d = '';
  const path = (pts, hot) => { d += `<path${hot ? ' class="hot"' : ''} d="M${pts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')}Z"/>`; };
  b.parts.filter((p) => p.sil && !p.made).forEach((p) => path(p.sil.map((q) => [q[0], -q[1]]), p.hot));
  b.parts.filter((p) => p.casts && !p.nest && !p.flat && p.pf).sort((x, y) => y.tc - x.tc).forEach((p) => path(p.pf.map((q) => [q[0], -q[1]]).concat(p.pf.slice().reverse().map((q) => [q[0], q[1]])), p.hot));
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
  const pen = items[i].dataset.pen;
  if (FILES[pen] && !MODEL[pen]) askModel(pen).then(() => { if (S.i === i) build(i, true); }).catch(() => { delete asked[pen]; });
  items.forEach((li, k) => { li.tick.setAttribute('aria-current', k === i); li.classList.toggle('on', k === i); });
  cap.innerHTML = items[i].innerHTML; $('#pt-note').innerHTML = items[i].querySelector('.nt').innerHTML;
  const a = ACT[items[i].dataset.act]; actBtn.children[0].textContent = a[0]; actBtn.children[1].textContent = a[1]; setActing(false);
  const lone = S.pen.n < 2; exIn.disabled = lone; if (lone) { exIn.value = 0; S.exT = 0; }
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
