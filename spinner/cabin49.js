// The cabin of K's car, put together from the solid parts in models/cabin49.bin.
// Both pages use it: live.html through cars.js, and fly.html, whose three.js is inside its own bundle.
import { surfaced, workshop } from './workshop.js';
// What each piece rests on is in models/README.md. In short: the instrument hood, its two screens and two small signs, the
// officer's plate, the screen on its arm, the control by the door, the ribbed one by the seats, the display box, the air vents
// and the window rail follow four film frames on Territory Studio's page for Blade Runner 2049. The seats follow one of those
// frames and a photograph of the car in the Petersen museum. The console, the overhead panel, the floor, the pedals' arms and
// the wall behind the seats are worked out. Faces on the screens are outlines, nobody's.

// The hue is sampled from the frames and the photograph, where daylight falls on the piece. The frames are dark, so it is lifted
const PLATE = '#4c585a', ALLOY = '#a3aca6', PAD = '#435152', HOOD = '#283032', HIDE = '#7d7f70', HEAD = '#4b4c39', OFFICER = '#23292c';
// Estimates, after the pieces beside them
const DARK = '#262c2e', GRIP = '#4a4e4a', BLACK = '#17191a', FRAME = '#33393a', PAINT = '#3f4748', STEEL = '#7a7d79', WEB = '#2f3230', FLOOR = '#3a3934', REST = '#6d6f60';

const WORDS = ['LIFT', 'TRIM', 'SELECT', 'PURGE', 'FANS', 'COMMS', 'HEAT', 'VENT', 'LAMPS', 'DOORS', 'NAV', 'WHEEL', 'CELL 1', 'CELL 2', 'MAIN BUS', 'STANDBY', 'AUTO', 'MODE', 'SCOUT', 'NO STEP'];
function letters(T) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#c3c8c0'; x.font = '600 58px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  WORDS.forEach((w, i) => x.fillText(w, 128 + 256 * (i % 4), 51 + 102 * Math.floor(i / 4), 240));
  const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 8; return t;
}

// The screens, drawn after the studio's boards: the way ahead, the engine, a record, the officer's plate, and the small signs
const SHEET = [2048, 1536], PANES = { ahead: [0, 0, 1020, 750], engine: [1028, 0, 1020, 750], record: [0, 760, 1080, 762], officer: [1090, 760, 600, 720], police: [1700, 760, 340, 95], reg: [1700, 865, 340, 95], small: [1700, 970, 340, 120] };
function screens(T) {
  const c = document.createElement('canvas'); [c.width, c.height] = SHEET; const x = c.getContext('2d');
  const TEAL = '#58e0d6', DIM = 'rgba(88,224,214,.3)', PALE = '#d9fff8', GOLD = '#f0bd55', RED = '#ff4a3c';
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const line = (P, color, w = 2) => { x.strokeStyle = color; x.lineWidth = w; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
  const box = (a, b, w, h, color, k = 2) => { x.strokeStyle = color; x.lineWidth = k; x.strokeRect(a, b, w, h); };
  const say = (t, a, b, size, color, align = 'left', weight = 500) => { x.font = `${weight} ${size}px ui-monospace, Menlo, Consolas, monospace`; x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(t, a, b); };
  const pane = (k, inner, outer, draw, rows = 4) => {
    const [a, b, w, h] = PANES[k]; x.save(); x.translate(a, b); x.beginPath(); x.rect(0, 0, w, h); x.clip();
    const g = x.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.68); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, w, h);
    draw(w, h); x.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < h; i += rows) x.fillRect(0, i, w, rows * 0.35); x.restore();
  };
  // a worn tube: the edge glows more than the middle
  const rim = (w, h, color) => { for (const [k, o] of [[26, 0.1], [16, 0.16], [8, 0.4], [3, 0.9]]) { x.globalAlpha = o; x.strokeStyle = color; x.lineWidth = k; x.beginPath(); x.roundRect(18, 18, w - 36, h - 36, 26); x.stroke(); } x.globalAlpha = 1; };
  const tags = (w) => { box(58, 46, 54, 24, PALE, 3); line([[72, 64], [84, 52]], PALE, 3); x.fillStyle = RED; x.fillRect(126, 46, 74, 22); box(w - 112, 46, 54, 24, PALE, 3); line([[w - 98, 64], [w - 86, 52]], PALE, 3); };
  pane('ahead', '#0a1d1c', '#0d4a4c', (w, h) => {
    const cx = w / 2, cy = h * 0.52;
    for (let i = 0; i < 16; i++) { x.strokeStyle = `rgba(88,224,214,${0.1 + rnd() * 0.25})`; x.lineWidth = 2; x.beginPath(); x.moveTo(140, 80 + i * 13); x.quadraticCurveTo(cx, 130 + i * 16 + rnd() * 12, w - 140, 80 + i * 13); x.stroke(); }
    for (let i = 0; i < 1500; i++) { const k = rnd() ** 0.6, s = (rnd() - 0.5) * 2; x.fillStyle = `rgba(${200 + rnd() * 55},${130 + rnd() * 70},40,${0.2 + rnd() * 0.5})`; x.fillRect(cx + s * (60 + 330 * k), cy + 30 + 260 * k + rnd() * 14, 2 + 7 * k, 2 + 2 * k); }
    for (const [a, d] of [[62, 1], [w - 62, -1]]) for (let i = 0; i < 24; i++) line([[a, 104 + i * 19], [a + d * (i % 4 ? 42 : 58), 104 + i * 19]], PALE, 4);
    for (const [a, b, m] of [[128, 190, GOLD], [204, 176, GOLD], [w - 280, 268, GOLD], [w - 204, 172, GOLD], [128, 610, '#4e9bd8'], [204, 604, '#4e9bd8'], [w - 280, 588, RED], [w - 204, 612, RED]]) { const g = x.createLinearGradient(0, b, 0, b + 60); g.addColorStop(0, m); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(a, b, 72, 60); x.fillStyle = PALE; x.fillRect(a, b, 72, 4); }
    for (const [a, t] of [[132, '73'], [208, '65'], [w - 276, '85'], [w - 200, '59']]) { box(a, 484, 26, 32, PALE, 3); say(t, a, 690, 30, PALE, 'left', 700); line([[a - 4, 528], [a + 64, 528]], TEAL, 2); }
    x.fillStyle = 'rgba(2,10,10,.86)'; x.fillRect(cx - 132, cy - 76, 264, 152); box(cx - 122, cy - 66, 244, 132, TEAL, 2); for (const s of [-1, 1]) { line([[cx + s * 140, cy - 50], [cx + s * 140, cy + 50]], TEAL, 4); line([[cx - 90, cy + s * 82], [cx + 90, cy + s * 82]], PALE, 4); x.fillStyle = RED; x.fillRect(cx - 14, cy + s * 58 - 2, 28, 5); }
    say('AUTO-PILOT', cx, cy - 4, 34, PALE, 'center', 700); say('24556', cx - 96, cy + 30, 17, TEAL); say('DRS', cx + 96, cy + 30, 17, TEAL, 'right'); tags(w); rim(w, h, TEAL);
  });
  pane('engine', '#081716', '#0b3d42', (w, h) => {
    x.fillStyle = 'rgba(88,224,214,.12)'; for (let i = 40; i < w - 40; i += 15) for (let j = 40; j < 460; j += 15) x.fillRect(i, j, 2, 2);
    ['73', '12', '65', '65'].forEach((n, k) => {
      const a = 112 + k * 204; box(a, 86, 190, 374, 'rgba(217,255,248,.5)', 2);
      let y = 170; const P = [[a, y]]; for (let i = 1; i <= 5; i++) { const q = 130 + rnd() * 70; P.push([a + i * 38, y], [a + i * 38, q]); y = q; } P.pop(); line(P, PALE, 3);
      line(Array.from({ length: 24 }, (_, i) => [a + i * 8.2, 222 + rnd() * 24]), DIM, 2); line([[a, 330], [a + 60, 290 + rnd() * 60], [a + 120, 240 + rnd() * 60], [a + 190, 380]], 'rgba(240,189,85,.45)', 2);
      for (let i = 0; i < 4; i++) { const b = 270 + rnd() * 130, g = x.createLinearGradient(0, b, 0, b + 34); g.addColorStop(0, '#ffe9a6'); g.addColorStop(1, 'rgba(240,189,85,0)'); x.fillStyle = g; x.fillRect(a + 6 + i * 45, b, 42, 34); }
      say('TVE  1/2   2/2', a, 484, 17, TEAL); say(n, a, 520, 38, PALE, 'left', 700); say('24556  DR', a, 552, 17, TEAL); x.strokeStyle = GOLD; x.lineWidth = 3; x.beginPath(); x.arc(a + 128, 520, 12, 0, 7); x.stroke(); x.beginPath(); x.arc(a + 168, 520, 12, 0, 7); x.stroke();
      ['ENGINE', 'A', 'B', 'C', 'D'].forEach((t, i) => { say(i ? `${t}-Engine` : 'ENGINE SEC', a, 588 + i * 20, 16, i ? TEAL : PALE); say(i ? (rnd() * 9).toFixed(2) : 'TIF%', a + 184, 588 + i * 20, 16, i ? TEAL : PALE, 'right'); });
    });
    x.fillStyle = '#3f7bff'; for (const [a, b] of [[74, 688], [100, 688], [87, 706], [113, 706]]) x.fillRect(a, b, 20, 14); x.fillStyle = RED; x.fillRect(478, 686, 30, 26); box(514, 686, 30, 26, RED, 3); x.fillStyle = '#ffd83c'; x.fillRect(670, 686, 30, 26); tags(w); rim(w, h, TEAL);
  });
  // a head and shoulders with no one's features
  const bust = (a, b, s, side, tone) => { x.save(); x.translate(a, b); x.scale(s, s); x.fillStyle = tone; x.beginPath(); if (side) { x.ellipse(4, -6, 27, 33, 0.1, 0, 7); x.moveTo(28, -4); x.lineTo(37, 6); x.lineTo(26, 12); } else x.ellipse(0, -6, 25, 34, 0, 0, 7); x.fill(); x.fillRect(-13, 18, 26, 26); x.beginPath(); x.moveTo(-60, 84); x.quadraticCurveTo(-56, 42, -12, 38); x.lineTo(12, 38); x.quadraticCurveTo(56, 42, 60, 84); x.fill(); x.restore(); };
  pane('record', '#0a2026', '#06141a', (w, h) => {
    for (let i = 0; i < 10; i++) { const a = 62 + i * 106; line([[a + 53, 20], [a + 53, 108]], DIM, 1); x.strokeStyle = 'rgba(140,240,230,.7)'; x.lineWidth = 2.5; for (let k = 4; k < 32; k += 5) { x.beginPath(); x.ellipse(a + (rnd() - 0.5) * 3, 64, k * 0.72, k * 1.15, (rnd() - 0.5) * 0.3, rnd() * 2, 4.4 + rnd() * 1.6); x.stroke(); } }
    say('M', 92, 142, 30, PALE, 'left', 700); say('RECORD', 640, 134, 18, TEAL, 'right'); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(120,220,214,.35)'; x.fillRect(40 + i * 156, 174 + j * 24, 60 + rnd() * 70, 8); }
    ['NEXUS 8|', 'Incept Date|2020', 'Function|Field Medic', 'Section|Calantha', 'Manufacture|Tyrell Corp', 'Physical Class|LEV A', 'Mental Class|LEV A', '', 'Charge|Homicide', 'Location|AWOL'].forEach((t, i) => { const y = 298 + i * 38; if (!t) return; const [k, v] = t.split('|'); say(k, 60, y, 24, TEAL, 'left', 600); say(v, 640, y, 24, PALE, 'right'); line([[60, y + 17], [640, y + 17]], DIM, 2); });
    for (const [a, s] of [[782, false], [964, true]]) { const g = x.createRadialGradient(a, 240, 10, a, 260, 170); g.addColorStop(0, '#d5fffb'); g.addColorStop(1, '#1f7f88'); x.fillStyle = g; x.fillRect(a - 86, 150, 172, 280); bust(a, 280, 1.4, s, '#0d2c31'); }
    x.fillStyle = 'rgba(120,220,214,.32)'; for (let i = 0; i < 16; i++) x.fillRect(706, 480 + i * 14, 240 + rnd() * 100, 5); box(690, 462, 372, 254, DIM, 2); line([[w - 6, 0], [w - 6, h]], 'rgba(88,224,214,.5)', 5);
  }, 3);
  pane('officer', '#0d5566', '#0a3f52', (w, h) => {
    x.fillStyle = 'rgba(120,235,255,.16)'; for (let i = 0; i < h; i += 12) x.fillRect(0, i, w, 5);
    x.fillStyle = '#7fe9ff'; x.fillRect(0, 26, w, 5); x.fillRect(4, 26, 7, h); x.fillRect(w - 11, 26, 7, h); const g = x.createLinearGradient(0, 30, 0, 110); g.addColorStop(0, 'rgba(127,233,255,.75)'); g.addColorStop(1, 'rgba(127,233,255,0)'); x.fillStyle = g; x.fillRect(0, 30, w, 80);
    x.fillStyle = '#0a3a48'; x.fillRect(74, 150, 160, 190); bust(154, 256, 1.3, false, '#a9eef7'); box(68, 144, 172, 202, PALE, 4);
    say('DETECTIVE', 262, 172, 29, PALE, 'left', 700); say('KD6-3.7', 262, 214, 32, TEAL); line([[262, 248], [540, 248]], PALE, 3); say('STATUS', 262, 282, 29, PALE, 'left', 700); say('ACTIVE', 262, 324, 32, TEAL);
    x.font = '700 92px sans-serif'; x.textAlign = 'center'; x.strokeStyle = PALE; x.lineWidth = 3; x.strokeText('LAPD', w / 2, 470); line([[60, 560], [w - 60, 560]], DIM, 2);
  }, 6);
  for (const [k, L] of [['police', ['LOS ANGELES', 'POLICE']], ['reg', ['VEHICLE REG.', 's99821']], ['small', ['', 'LINK  OK']]]) pane(k, '#2f8fd0', '#1c62a8', (w, h) => { L.forEach((t, i) => say(t, w / 2, h * (0.3 + 0.42 * i), 37, '#e4fbff', 'center', 600)); }, 5);
  const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 8; return t;
}

// Three pieces stand at an angle. Each has the ways its own x, y and z point, and where its middle is. models/cabin49/cabin_49.asm.txt has the same
const TAB = [[0.9004954, -0.4002202, -0.1700936], [0.4061385, 0.9138115, 0], [0.1554335, -0.0690815, 0.9854279]], TAB_AT = [309.907, -127.855, 739.422];
const ARM = [[-0.755788, 0.6548163, 0], [-0.6548163, -0.755788, 0], [0, 0, 1]], ARM_AT = [520, -300, 735];
const LEAN = [[0.9781476, 0, 0.2079117], [0, 1, 0], [-0.2079117, 0, 0.9781476]], BOOT_AT = [147.109, 40, 606.645], PALM_AT = [146.59, 40, 609.091];
const flip = ([x, y, z]) => [x, z, -y];
// Which way each panel points, and which way its top is
const FACE = { dash: [[-1, 0, 0], [0, 1, 0]], top: [[0, 1, 0], [1, 0, 0]], pad: [[0.0995, 0.995, 0], [0.995, -0.0995, 0]], over: [[0, -1, 0], [-1, 0, 0]], back: [[1, 0, 0], [0, 1, 0]], tab: [flip(TAB[0].map((v) => -v)), flip(TAB[2])] };

// ---------- room for it in Lor.Hang.Chuan's model
const middle = (v) => ['x', 'y', 'z'].map((k) => (v[0][k] + v[1][k] + v[2][k]) / 3);
const inCar = (root, o) => { root.updateWorldMatrix(true, true); return root.matrixWorld.clone().invert().multiply(o.matrixWorld); };
// Leaves out the triangles that gone() picks, given their three corners in the car's own metres
export function trim(T, root, node, gone) {
  const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  node.traverse((o) => {
    if (!o.isMesh) return; const ix = o.geometry.index, p = o.geometry.attributes.position, m = inCar(root, o), keep = [], n = ix ? ix.count : p.count, at = (i) => (ix ? ix.getX(i) : i);
    for (let i = 0; i < n; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(p, at(i + k)).applyMatrix4(m)); if (!gone(v)) keep.push(at(i), at(i + 1), at(i + 2)); }
    if (keep.length < n) o.geometry.setIndex(keep);
  });
}
// The model's shell comes with a console and a floor that would bury the ones built here, a bar across the feet, and a cowl
// that stands above the dash. The first three are left out, and the cowl is laid flat.
export function makeRoom(T, root, { body, tub, interior }) {
  for (const node of [tub, interior]) trim(T, root, node, (v) => { const [x, y, z] = middle(v); return (Math.abs(z) < 0.24 && x > -0.72 && x < 0.66 && y > 0.34 && y < 0.82) || (Math.abs(z) < 0.62 && x > -0.72 && x < 0.76 && y > 0.345 && y < 0.4); });
  trim(T, root, body, (v) => { const [x, y, z] = middle(v); return Math.abs(z) < 0.6 && x > 0.4 && x < 0.7 && y > 0.35 && y < 0.47; });
  const q = new T.Vector3();
  tub.traverse((o) => {
    if (!o.isMesh) return; const p = o.geometry.attributes.position, m = inCar(root, o), back = m.clone().invert();
    for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).applyMatrix4(m); if (Math.abs(q.z) < 0.4 && q.x > 0.6 && q.x < 1.12 && q.y > 0.95 && q.y < 1.1) { q.y = 0.95; q.applyMatrix4(back); p.setXYZ(i, q.x, q.y, q.z); } }
    p.needsUpdate = true;
  });
}

// own: whether the screens show the pictures drawn here. fly.html has moving ones of its own, and hangs them in the same places
export function cabin49(T, P, { own = true } = {}) {
  const metal = (color, roughness, metalness, kind) => surfaced(new T.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.28 }), kind);
  const view = screens(T), art = letters(T);
  const M = {
    hide: metal(HIDE, 0.6, 0.05, 'hide'), head: metal(HEAD, 0.66, 0, 'hide'), rest: metal(REST, 0.66, 0, 'hide'), pad: metal(PAD, 0.82, 0, 'hide'), hood: metal(HOOD, 0.78, 0, 'hide'),
    officer: metal(OFFICER, 0.6, 0.1, 'matte'), plate: metal(PLATE, 0.7, 0, 'matte'), alloy: metal(ALLOY, 0.5, 0.3, 'worn'), paint: metal(PAINT, 0.7, 0.1, 'matte'), frame: metal(FRAME, 0.8, 0.05, 'matte'), dark: metal(DARK, 0.6, 0.1, 'matte'), box: metal('#6b7472', 0.6, 0.15, 'matte'),
    steel: metal(STEEL, 0.4, 0.6, 'metal'), black: metal(BLACK, 0.5, 0, 'black'), rubber: metal('#141616', 0.75, 0, 'black'), grip: metal(GRIP, 0.6, 0.05, 'worn'), web: metal(WEB, 0.95, 0, 'web'), floor: metal(FLOOR, 0.65, 0.35, 'worn'),
    lamp: new T.MeshStandardMaterial({ color: '#d08a35', emissive: '#c9781c', emissiveIntensity: 1, roughness: 0.5 }), cool: new T.MeshStandardMaterial({ color: '#58c8d8', emissive: '#3aa9c4', emissiveIntensity: 0.9, roughness: 0.5 }),
    screen: new T.MeshStandardMaterial({ color: '#050606', emissiveMap: view, emissive: '#ffffff', emissiveIntensity: 1.05, roughness: 0.2, metalness: 0, envMapIntensity: 0.15 }),
    art: new T.MeshStandardMaterial({ map: art, emissiveMap: art, emissive: '#cfe6e2', emissiveIntensity: 0.22, roughness: 0.7, transparent: true, alphaTest: 0.35 }),
  };
  const { root, groups, put, fix, card, stand, finish } = workshop(T, P, M, FACE, 'cabin49');
  const pane = (g, face, at, w, h, k) => { if (!own && k !== 'small') return; const [a, b, i, j] = PANES[k], [W, H] = SHEET; card(g, 'screen', face, at, w, h, [a / W, 1 - (b + j) / H, (a + i) / W, 1 - b / H], 0); };
  const word = (g, face, at, t, w = 30) => { const i = WORDS.indexOf(t), a = i % 4, b = Math.floor(i / 4); card(g, 'art', face, at, w, w * 0.4, [a / 4, 1 - (b + 1) * 102 / 512, (a + 1) / 4, 1 - b * 102 / 512], 0.6); };
  const key = (g, face, at, lit) => { fix(g, 'u_key', 'black', face, at); if (lit) card(g, lit, face, at, 10, 6.5, undefined, 7.3); };
  // a point on the arm screen: how far to the pilot's right of its middle, and how far up
  const onTab = (across, up, out = 0) => TAB_AT.map((v, i) => v - TAB[0][i] * out - TAB[1][i] * across + TAB[2][i] * up);

  // ---------- seats
  for (const [side, y] of [['l', 430], ['r', -430]]) for (const [g, part, m] of [
    ['shell', 'u_pan', 'dark'], ['shell', 'u_shell', 'dark'], ['shell', 'u_pivot', 'frame'], ['rail', 'u_rail', 'steel'], ['cushion', 'u_cushion', 'hide'], ['cushion', 'u_thigh', 'hide'], ['cushion', 'u_back', 'hide'], ['cushion', 'u_wing', 'hide'],
    ['head', 'u_head', 'head'], ['head', 'u_yoke', 'frame'], ['belt', 'u_belt', 'web'], ['belt', 'u_buckle', 'steel']]) put(`${g}_${side}`, part, m, [0, y, 0]);
  // ---------- dash
  for (const [part, m] of [['u_dash', 'pad'], ['u_hood', 'hood'], ['u_brow', 'rubber'], ['u_face', 'black'], ['u_panels', 'dark'], ['u_wells', 'black'], ['u_sills', 'dark'], ['u_strip', 'black'], ['u_screws', 'steel'], ['u_hump', 'pad'], ['u_plate', 'officer'], ['u_shelf', 'hood'], ['u_louvres', 'black'], ['u_box', 'box'], ['u_under', 'frame'], ['u_loom', 'rubber'], ['u_sill', 'black']]) put('dash', part, m);
  pane('dash', 'dash', [633, 511, 748], 212, 156, 'ahead'); pane('dash', 'dash', [633, 216, 748], 212, 156, 'engine');
  pane('dash', 'dash', [622, 286, 866], 86, 24, 'police'); pane('dash', 'dash', [622, 182, 866], 86, 24, 'reg'); pane('dash', 'dash', [593, -121, 697], 176, 212, 'officer'); pane('dash', 'dash', [562, -446, 872], 74, 26, 'small');
  for (let i = 0; i < 3; i++) fix('dash', 'u_rocker', 'black', 'dash', [611, 618 - i * 18, 880], i === 1 ? 180 : 0);
  for (let i = 0; i < 6; i++) key('dash', 'dash', [611, 540 - i * 19, 876], i === 2 ? 'cool' : null); word('dash', 'dash', [611, 494, 857], 'COMMS', 30); word('dash', 'dash', [611, 600, 862], 'LAMPS', 24);
  for (const z of [846, 814, 684, 656]) fix('dash', 'u_knob', 'black', 'dash', [605, 364, z], z); for (const z of [788, 776]) key('dash', 'dash', [605, 364, z]);
  word('dash', 'dash', [600, 364, 745], 'SELECT', 21); word('dash', 'dash', [600, 364, 711], 'PURGE', 21); card('dash', 'cool', 'dash', [600, 364, 758], 3, 3, undefined, 0.4); card('dash', 'cool', 'dash', [600, 364, 725], 3, 3, undefined, 0.4);
  for (let i = 0; i < 5; i++) fix('dash', 'u_rocker', 'black', 'dash', [596, -384 - i * 24, 742], i % 2 * 180); word('dash', 'dash', [596, -432, 716], 'VENT', 34); for (let i = 0; i < 3; i++) fix('dash', 'u_knob', 'black', 'dash', [596, -396 - i * 36, 676], i * 60); word('dash', 'dash', [596, -432, 648], 'HEAT', 34);
  for (const y of [360, 480]) put('dash', 'u_pedal', 'frame', [570, y, 368]);
  // ---------- the screen on its arm
  put('screen', 'u_mount', 'dark'); for (const [part, m] of [['u_arm', 'alloy'], ['u_elbow', 'black'], ['u_bolts', 'steel']]) stand('screen', part, m, ARM_AT, ARM);
  for (const [part, m] of [['u_tab', 'plate'], ['u_tab_keys', 'black'], ['u_cord', 'rubber']]) stand('screen', part, m, TAB_AT, TAB);
  pane('screen', 'tab', onTab(2, 2, -7.5), 278, 196, 'record'); word('screen', 'tab', onTab(-120, 123), 'MODE', 24); word('screen', 'tab', onTab(-120, -122), 'STANDBY', 34);
  // ---------- the control by the door
  put('column', 'u_stand', 'frame', [430, 630, 0]); for (const [part, m] of [['u_post_l', 'alloy'], ['u_rod_l', 'rubber'], ['u_head_l', 'grip']]) put('column', part, m, [430, 630, 468]);
  // ---------- console
  for (const [part, m] of [['u_tunnel', 'frame'], ['u_tray', 'plate'], ['u_rest', 'rest']]) put('console', part, m);
  stand('console', 'u_gaiter', 'rubber', BOOT_AT, LEAN); stand('console', 'u_palm', 'grip', PALM_AT, LEAN);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) key('console', 'top', [100 + i * 16, -22 - j * 21, 538], i === 3 && j === 1 ? 'lamp' : null); for (let j = 0; j < 3; j++) fix('console', 'u_toggle', 'steel', 'top', [190, -22 - j * 21, 538], j % 2 * 180); word('console', 'top', [212, -44, 538], 'SCOUT', 34);
  const pad = (x) => 577 - (x + 96) * 0.1;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) key('console', 'pad', [-78 + i * 16, 64 - j * 20, pad(-78 + i * 16)], i === 4 && j === 0 ? 'cool' : null); word('console', 'pad', [14, 34, pad(14)], 'NAV', 30);
  for (let j = 0; j < 2; j++) { fix('console', 'u_knob', 'black', 'pad', [-62, -36 - j * 32, pad(-62)], j * 70); fix('console', 'u_knob', 'black', 'pad', [-22, -36 - j * 32, pad(-22)], 40 - j * 90); } word('console', 'pad', [14, -52, pad(14)], 'TRIM', 30);
  // ---------- overhead panel
  put('over', 'u_over', 'paint'); put('over', 'u_over_fit', 'steel');
  for (let b = 0; b < 5; b++) {
    const y = 264 - b * 134.64, z = 1173;
    for (let i = 0; i < 5; i++) { const v = y + 46 - i * 23; fix('over', 'u_toggle', 'steel', 'over', [282, v, z], (b * 5 + i) % 4 === 1 ? 180 : 0); if (b % 2) fix('over', 'u_rocker', 'black', 'over', [338, v, z], i % 3 ? 0 : 180); else if (b === 2) key('over', 'over', [338, v, z], i === 1 ? 'lamp' : i === 3 ? 'cool' : null); }
    if (b === 0 || b === 4) for (const v of [-38, 0, 38]) fix('over', 'u_knob', 'black', 'over', [338, y + v, z], v * 2 + b * 20);
    word('over', 'over', [263, y, z], ['LIFT', 'CELL 1', 'MAIN BUS', 'CELL 2', 'LAMPS'][b], 42); word('over', 'over', [312, y, z], ['HEAT', 'FANS', 'AUTO', 'WHEEL', 'DOORS'][b], 38);
    for (let i = 0; i < 4; i++) key('over', 'over', [366, y + 36 - i * 24, z], i === b % 4 ? 'cool' : null);
  }
  // ---------- the floor, and the wall behind the seats
  put('floor', 'u_floor', 'floor'); put('floor', 'u_toe', 'floor'); put('back', 'u_bulk', 'frame'); put('back', 'u_bulk_fit', 'steel');
  word('back', 'back', [-660, 320, 1040], 'CELL 1', 60); word('back', 'back', [-660, -320, 1040], 'CELL 2', 60);
  finish();
  return { root, groups, materials: Object.values(M) };
}
