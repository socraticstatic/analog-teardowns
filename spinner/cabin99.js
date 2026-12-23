// The cabin of the 2099 car, put together from the solid parts in models/cabin99.bin.
// Both pages use it: live.html through cars.js, and fly.html, whose three.js is inside its own bundle. So this file
// imports nothing, and takes the constructors it needs as T.
//
// What each piece rests on is in models/README.md. In short: the seats, the hoses and the tray behind them, the worn toe
// board and the lamp follow one production still (galeriemagazine.com, a spinner parked at the Memory House). The rest is
// worked out, in the manner of the LAPD control wall that the same art department built (vfxvoice.com).

// Sampled from the still, where the cabin's own light falls on the piece. The still is lit amber, so the pale metal is lifted.
const LEATHER = '#5a3613', ROLL = '#6d3f25', SHELL = '#a59a8d', HOSE = '#14140e', TAN = '#97674c', TOE = '#a08a6c', RING = '#b9ac9d';
// Estimates, after the gray-green paint, bare metal and black plastic of the control wall.
const PAINT = '#5b6156', DARK = '#40443d', FRAME = '#4a4e47', BARE = '#8f8c86', BLACK = '#1d1d1a', WEB = '#4a463c', RUST = '#8a3a22', ARM = '#4c2d0e', LAMP = '#e09040';

// ---------- the surface of each material, worked out from the piece's own shape: grain, scuffs and dust, no picture files
const NOISE = `
varying vec3 vPiece;
float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float cell(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(x, y, z); vec3 d = g + .5 + .4 * (h31(i + g) - .5) - f; a = min(a, dot(d, d)); } return a; }
vec3 tilt(vec3 n, float k, float size){ vec3 a = dFdx(vViewPosition), b = dFdy(vViewPosition); float fade = 1. - smoothstep(size * .3, size, length(a) + length(b));
  vec3 r = cross(b, n), s = cross(n, a); float d = dot(a, r); vec3 g = sign(d) * (dFdx(k) * r + dFdy(k) * s); vec3 o = abs(d) * n - fade * g; float l = dot(o, o); return l > 1e-20 && l < 1e20 ? o * inversesqrt(l) : n; }`;
// high: how the surface stands up, in metres. tone: what that does to the color and the roughness.
const SURFACE = {
  leather: { size: 0.0016, high: 'float c = cell(vPiece * 420.); float high = .0005 * smoothstep(0., .5, c);', tone: 'float w = n3(vPiece * 13.) * .4 + n3(vPiece * 47.) * .35 + n3(vPiece * 160.) * .25; diffuseColor.rgb *= mix(.76, 1.2, smoothstep(.3, .7, w)); worn = -.1 * smoothstep(.45, .75, w);' },
  paint: { size: 0.0018, high: 'float high = .0003 * n3(vPiece * 480.);', tone: 'float w = n3(vPiece * 9.) * .6 + n3(vPiece * 63.) * .4, q = n3(vPiece * 23.) * .55 + n3(vPiece * 260.) * .45; diffuseColor.rgb *= mix(.72, 1.12, w); float bare = smoothstep(.735, .79, q); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .26, .24), bare * .7); worn = -.2 * bare + .16 * (w - .5);' },
  metal: { size: 0.0014, high: 'float high = .00012 * n3(vPiece * vec3(60., 900., 900.));', tone: 'float w = n3(vPiece * 14.), q = n3(vPiece * 55.); diffuseColor.rgb *= mix(.68, 1.12, w) * mix(.85, 1.05, q); worn = .22 * (w - .5);' },
  worn: { size: 0.0018, high: 'float high = .0002 * n3(vPiece * 500.);', tone: 'float w = n3(vPiece * 5.) * .3 + n3(vPiece * 31.) * .3 + n3(vPiece * 150.) * .4, q = n3(vPiece * vec3(30., 30., 420.)); diffuseColor.rgb *= mix(.66, 1.14, smoothstep(.25, .72, w)) * mix(.88, 1.04, q); worn = .3 * (.5 - w);' },
  web: { size: 0.0016, high: 'float high = .0003 * sin(vPiece.x * 2400.) * sin(vPiece.z * 2400.);', tone: 'diffuseColor.rgb *= mix(.7, 1.1, n3(vPiece * 30.));' },
  black: { size: 0.001, high: 'float high = .0001 * n3(vPiece * 900.);', tone: 'diffuseColor.rgb *= mix(.75, 1.25, n3(vPiece * 24.));' },
};
function surfaced(m, kind) {
  const s = SURFACE[kind], before = m.onBeforeCompile;
  m.onBeforeCompile = function (h, r) {
    before?.call(this, h, r);
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPiece;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiece = position;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nfloat worn = 0.;').replace('void main() {', `${NOISE}\nvoid main() {`)
      // the deeper into the cabin, the less of the sky reaches it
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ ${s.tone} diffuseColor.rgb *= mix(.42, 1., smoothstep(.34, .86, vPiece.y)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + worn, .2, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ ${s.high} normal = tilt(normal, high, ${s.size.toFixed(4)}); }`);
  };
  m.customProgramCacheKey = () => `cabin99 ${kind}`;
  return m;
}

// ---------- the drawn things: dial faces and stencils, on one sheet
const WORDS = ['LIFT', 'TRIM', 'CELL 1', 'CELL 2', 'FANS', 'COMMS', 'HEAT', 'VENT', 'LAMPS', 'DOORS', 'NAV', 'RADAR', 'PUMP', 'MAIN BUS', 'STANDBY', 'NO STEP'];
function sheet(T) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  for (let d = 0; d < 4; d++) {   // four dials along the top, 256 each
    x.save(); x.translate(128 + 256 * d, 128); x.fillStyle = '#0d0e0c'; x.beginPath(); x.arc(0, 0, 127, 0, 7); x.fill();
    const from = Math.PI * 0.75, turn = Math.PI * 1.5, n = [40, 50, 30, 60][d]; x.strokeStyle = x.fillStyle = '#d8cfb4';
    for (let i = 0; i <= n; i++) { const a = from + turn * i / n, big = i % 5 === 0; x.lineWidth = big ? 5 : 2.5; x.beginPath(); x.moveTo(Math.cos(a) * 116, Math.sin(a) * 116); x.lineTo(Math.cos(a) * (big ? 94 : 104), Math.sin(a) * (big ? 94 : 104)); x.stroke(); }
    x.font = '600 25px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i <= n; i += 10) { const a = from + turn * i / n; x.fillText(String(i), Math.cos(a) * 72, Math.sin(a) * 72); }
    x.strokeStyle = '#b8402a'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 113, from + turn * 0.84, from + turn); x.stroke();
    x.font = '500 19px sans-serif'; x.fillText(['CELLS', 'LIFT', 'TEMP', 'FANS'][d], 0, 44);
    const a = from + turn * [0.62, 0.3, 0.45, 0.2][d]; x.strokeStyle = '#e8dcc0'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(-Math.cos(a) * 22, -Math.sin(a) * 22); x.lineTo(Math.cos(a) * 96, Math.sin(a) * 96); x.stroke();
    x.fillStyle = '#2c2c28'; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill(); x.restore();
  }
  x.fillStyle = '#cfc6ae'; x.font = '600 58px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  WORDS.forEach((w, i) => x.fillText(w, 128 + 256 * (i % 4), 304 + 96 * Math.floor(i / 4), 244));
  x.font = '600 52px sans-serif'; [...'789C456D123E0.AB'].forEach((k, i) => x.fillText(k, 32 + 64 * i, 704));   // the keys
  const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 4; return t;
}

// The screens, on a sheet of their own: a map of the way ahead, a radar, a page of readings, a strip of warnings.
const PANES = { map: [0, 0, 1024, 648], radar: [0, 656, 1024, 520], page: [1040, 0, 480, 600], strip: [1040, 616, 992, 116] };
function screens(T) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1184; const x = c.getContext('2d'), A = '#ffb24d', B = '#7fd0c4', DIM = 'rgba(127,208,196,.34)', R = '#ff6a45';
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const line = (P, color, w = 3) => { x.strokeStyle = color; x.lineWidth = w; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
  const say = (t, a, b, size, color, align = 'left') => { x.font = `500 ${size}px ui-monospace, Menlo, monospace`; x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(t, a, b); };
  const pane = (k, color, draw) => { const [a, b, w, h] = PANES[k]; x.save(); x.translate(a, b); x.beginPath(); x.rect(0, 0, w, h); x.clip(); const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.62); g.addColorStop(0, color); g.addColorStop(1, '#030504'); x.fillStyle = g; x.fillRect(0, 0, w, h); draw(w, h);
    x.fillStyle = 'rgba(0,0,0,.26)'; for (let i = 0; i < h; i += 4) x.fillRect(0, i, w, 1.6); x.restore(); };
  pane('map', '#0b2422', (w, h) => {   // towers either side of a lane, seen from the seat, with height and speed at the edges
    const cx = w * 0.5, cy = h * 0.47;
    for (let i = 0; i < 12; i++) { const k = (i / 11) ** 2.2; line([[cx - 40 - 700 * k, cy + 10 + 340 * k], [cx + 40 + 700 * k, cy + 10 + 340 * k]], DIM, 1.5); }
    for (let i = -6; i <= 6; i++) line([[cx + i * 9, cy + 8], [cx + i * 170, h]], DIM, 1.5);
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { const k = 1 - i / 9, a = cx + side * (70 + 330 * k * k), q = (26 + 80 * k * k) * side, t = cy - (60 + 260 * rnd()) * (0.3 + k * 0.8), f = cy + 14 + 190 * k * k; line([[a, f], [a, t], [a + q, t], [a + q, f]], i < 3 ? B : 'rgba(127,208,196,.55)', i < 3 ? 3 : 2); for (let j = t + 16; j < f - 10; j += 22) line([[a + q * 0.2, j], [a + q * 0.8, j]], DIM, 2); }
    line([[cx, h - 60], [cx + 8, h * 0.72], [cx - 14, h * 0.58], [cx + 2, cy + 14]], A, 5); x.strokeStyle = A; x.lineWidth = 4; for (const k of [1, 0.55, 0.25]) x.strokeRect(cx - 78 * k - 4, cy + 14 + 90 * k - 44 * k, 156 * k, 88 * k);
    line([[cx - 120, cy], [cx - 46, cy], [cx - 24, cy + 20]], A, 5); line([[cx + 120, cy], [cx + 46, cy], [cx + 24, cy + 20]], A, 5);
    for (const [a, side, from, step] of [[92, 1, 340, 20], [w - 92, -1, 1180, 50]]) { line([[a, 90], [a, h - 90]], B, 3); for (let i = 0; i < 17; i++) { const y = 98 + i * (h - 196) / 16, big = i % 4 === 0; line([[a, y], [a - side * (big ? 26 : 13), y]], B, 3); if (big) say(String(from - i / 4 * step), a - side * 34, y, 24, B, side > 0 ? 'right' : 'left'); } }
    x.fillStyle = A; x.fillRect(100, cy - 24, 112, 48); say('300', 156, cy + 1, 36, '#120a02', 'center'); x.fillStyle = A; x.fillRect(w - 212, cy - 24, 112, 48); say('1080', w - 156, cy + 1, 36, '#120a02', 'center');
    say('KM/H', 100, 52, 26, B); say('HEIGHT M', w - 100, 52, 26, B, 'right'); say('LANE 4  WEST', cx, 40, 28, A, 'center'); say('CELLS 62', 100, h - 40, 26, B); say('RAIN', w - 100, h - 40, 26, R, 'right');
  });
  pane('radar', '#2a1a08', (w, h) => {
    const cx = w * 0.36, cy = h * 0.52; x.strokeStyle = 'rgba(255,178,77,.5)'; x.lineWidth = 2.5; for (const k of [70, 140, 210]) { x.beginPath(); x.arc(cx, cy, k, 0, 7); x.stroke(); }
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line([[cx + Math.cos(a) * 200, cy + Math.sin(a) * 200], [cx + Math.cos(a) * 222, cy + Math.sin(a) * 222]], A, 3); }
    const g = x.createConicGradient(-1.2, cx, cy); g.addColorStop(0, 'rgba(255,178,77,0)'); g.addColorStop(0.8, 'rgba(255,178,77,0)'); g.addColorStop(1, 'rgba(255,178,77,.5)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 210, 0, 7); x.fill();
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.3, k = 30 + rnd() * 170; x.fillStyle = i < 3 ? R : A; x.fillRect(cx + Math.cos(a) * k, cy + Math.sin(a) * k, i < 3 ? 13 : 7, i < 3 ? 13 : 7); }
    ['TRAFFIC  14', 'NEAREST  220 M', 'ABOVE  3', 'BELOW  11', 'GRID  C7'].forEach((t, i) => say(t, w * 0.64, 110 + i * 56, 30, i === 1 ? R : A)); for (let i = 0; i < 22; i++) { const k = 10 + rnd() * 62; x.fillStyle = 'rgba(255,178,77,.7)'; x.fillRect(w * 0.64 + i * 14, h - 44 - k, 9, k); }
  });
  pane('page', '#241706', (w, h) => {
    say('CELLS', 34, 48, 34, A); line([[34, 78], [w - 34, 78]], A, 3);
    ['CELL 1', 'CELL 2', 'FAN 1', 'FAN 2', 'FAN 3', 'FAN 4', 'HEAT'].forEach((t, i) => { const y = 122 + i * 56, k = 0.35 + rnd() * 0.6; say(t, 34, y, 28, A); x.strokeStyle = 'rgba(255,178,77,.5)'; x.lineWidth = 2; x.strokeRect(190, y - 14, 250, 28); x.fillStyle = i === 6 ? R : A; x.fillRect(194, y - 10, 242 * k, 20); });
    say('ALL STEADY', w / 2, h - 58, 32, B, 'center');
  });
  pane('strip', '#0c0b08', (w, h) => { ['DOORS', 'CELL', 'FAN', 'HEAT', 'LINK', 'TRIM'].forEach((t, i) => { const a = 12 + i * 163, on = i === 0 || i === 4; x.fillStyle = on ? A : '#2b2416'; x.fillRect(a, 16, 152, h - 32); say(t, a + 76, h / 2, 36, on ? '#120a02' : '#8d7a52', 'center'); }); });
  const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 8; return t;
}

// Where the doors are hinged, in metres: how high, and how far from the middle
const HINGE = [1.3, 0.57], DEG = Math.PI / 180;
// Parts are in millimetres, x forward, y left, z up. The page is in metres, x forward, y up, z right.
const at3 = ([x, y, z]) => [x / 1000, z / 1000, -y / 1000];
// Where a small control sits: which way it points, and which way its top is
const FACE = { dash: [[-1, 0, 0], [0, 1, 0]], top: [[0, 1, 0], [1, 0, 0]], riser: [[-0.713, 0.702, 0], [0.702, 0.713, 0]], over: [[-0.205, -0.979, 0], [-0.979, 0.205, 0]], back: [[1, 0, 0], [0, 1, 0]], door_l: [[0, 0, 1], [0, 1, 0]], door_r: [[0, 0, -1], [0, 1, 0]] };

export function cabin99(T, P) {
  const metal = (color, roughness, metalness, kind, more) => surfaced(new T.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.9, ...more }), kind);
  const art = sheet(T), view = screens(T);
  const M = {
    leather: metal(LEATHER, 0.62, 0, 'leather'), roll: metal(ROLL, 0.58, 0, 'leather'), arm: metal(ARM, 0.65, 0, 'leather'), shell: metal(SHELL, 0.55, 0.05, 'paint'), ring: metal(RING, 0.5, 0.1, 'worn'), seam: metal(HOSE, 0.7, 0, 'black'),
    paint: metal(PAINT, 0.72, 0.1, 'paint'), dark: metal(DARK, 0.85, 0.05, 'paint'), frame: metal(FRAME, 0.75, 0.15, 'paint'), pad: metal('#23231f', 0.8, 0, 'leather'),
    bare: metal(BARE, 0.38, 0.7, 'metal'), steel: metal('#33332e', 0.5, 0.5, 'metal'), black: metal(BLACK, 0.45, 0, 'black'), hose: metal(HOSE, 0.6, 0, 'black'), web: metal(WEB, 0.95, 0, 'web'), tan: metal(TAN, 0.8, 0, 'web'), cable: metal('#8a6a45', 0.7, 0, 'black'),
    floor: metal('#4b4a45', 0.6, 0.45, 'worn'), toe: metal(TOE, 0.55, 0.35, 'worn'), rust: metal(RUST, 0.5, 0.1, 'paint'),
    lamp: new T.MeshStandardMaterial({ color: LAMP, emissive: LAMP, emissiveIntensity: 1.1, roughness: 0.5 }), red: new T.MeshStandardMaterial({ color: '#b8402a', emissive: '#b8402a', emissiveIntensity: 0.7, roughness: 0.5 }), off: new T.MeshStandardMaterial({ color: '#6d6a58', roughness: 0.4 }),
    screen: new T.MeshStandardMaterial({ color: '#050505', map: null, emissiveMap: view, emissive: '#ffffff', emissiveIntensity: 1.15, roughness: 0.24, metalness: 0 }),
    art: new T.MeshStandardMaterial({ map: art, emissiveMap: art, emissive: '#ffb765', emissiveIntensity: 0.28, roughness: 0.7, transparent: true, alphaTest: 0.35 }),
  };
  const root = new T.Group(), groups = {}, bins = new Map();
  const group = (name) => (groups[name] ??= (() => { const g = new T.Group(); g.name = name; root.add(g); return g; })());
  const add = (name, m, pos, nor, uv) => { const k = `${name}|${m}`; if (!bins.has(k)) bins.set(k, [name, m, []]); bins.get(k)[2].push([pos, nor, uv]); };
  // set a part down as drawn, or moved
  const put = (g, part, m, move = [0, 0, 0], mirror = false) => {
    const { position: p, normal: n } = P[part].attributes, [x, y, z] = at3(move), q = new Float32Array(p.array);
    if (x || y || z) for (let i = 0; i < q.length; i += 3) { q[i] += x; q[i + 1] += y; q[i + 2] += z; }
    let w = n.array;
    if (mirror) {   // to the other side of the car: turn each triangle round as well, so that it still faces out
      w = new Float32Array(w); for (let i = 2; i < q.length; i += 3) { q[i] *= -1; w[i] *= -1; }
      for (const a of [q, w]) for (let i = 0; i < a.length; i += 9) for (let k = 3; k < 6; k++) [a[i + k], a[i + k + 3]] = [a[i + k + 3], a[i + k]];
    }
    add(g, m, q, w);
  };
  const basis = (face, spin = 0, lean = null) => {
    const [n, u] = lean ?? FACE[face], r = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]], c = Math.cos(spin * DEG), s = Math.sin(spin * DEG);
    return [r.map((v, i) => v * c + u[i] * s), u.map((v, i) => v * c - r[i] * s), n];   // right, up, out
  };
  // a small control on a face: at is where its foot stands
  const fix = (g, part, m, face, at, spin = 0) => {
    const { position: p, normal: n } = P[part].attributes, [r, u, o] = basis(face, spin), a = at3(at), q = new Float32Array(p.count * 3), w = new Float32Array(p.count * 3);
    for (let i = 0; i < q.length; i += 3) for (let k = 0; k < 3; k++) {   // the file is loaded as x right, y out, z down
      q[i + k] = a[k] + p.array[i] * r[k] + p.array[i + 1] * o[k] - p.array[i + 2] * u[k];
      w[i + k] = n.array[i] * r[k] + n.array[i + 1] * o[k] - n.array[i + 2] * u[k];
    }
    add(g, m, q, w);
  };
  const card = (g, m, face, at, w, h, [u0, v0, u1, v1] = [0, 0, 1, 1], lift = 1) => {
    const [r, u, o] = basis(face), a = at3(at), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => a.map((v, k) => v + (i * w * r[k] + j * h * u[k]) / 2000 + o[k] * lift / 1000));
    const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ix = [0, 1, 2, 0, 2, 3];
    add(g, m, new Float32Array(ix.flatMap((i) => c[i])), new Float32Array(ix.flatMap(() => o)), new Float32Array(ix.flatMap((i) => uv[i])));
  };
  const word = (g, face, at, i, w = 34) => card(g, 'art', face, at, w, w * 0.35, [(i % 4) / 4, 1 - (352 + 96 * Math.floor(i / 4)) / 1024, (i % 4 + 1) / 4, 1 - (262 + 96 * Math.floor(i / 4)) / 1024]);
  const dial = (g, face, at, i) => { fix(g, 'n_dial', 'black', face, at); card(g, 'art', face, at, 55, 55, [i / 4, 0.75, (i + 1) / 4, 1], 3); };
  const pane = (g, face, at, w, h, k) => { const [a, b, i, j] = PANES[k]; card(g, 'screen', face, at, w, h, [a / 2048, 1 - (b + j) / 1184, (a + i) / 2048, 1 - b / 1184]); };
  const lampAt = (g, face, at, m = 'lamp') => { fix(g, 'n_button', 'black', face, at); card(g, m, face, at, 12, 12, undefined, 7.4); };

  // ---------- seats
  for (const [side, y] of [['seat_l', 420], ['seat_r', -420]]) {
    for (const [part, m] of [['n_pan', 'shell'], ['n_seam', 'seam'], ['n_cushion', 'leather'], ['n_back_shell', 'shell'], ['n_back_edge', 'seam'], ['n_back', 'leather'], ['n_rolls', 'roll'], ['n_head', 'leather'], ['n_post', 'bare'], ['n_hinge', 'steel'], ['n_rail', 'bare'], ['n_belt', 'web'], ['n_buckle', 'bare'], ['n_seat_strut', 'steel']]) put(side, part, m, [0, y, 0]);
  }
  // ---------- dash
  for (const [part, m] of [['n_dash', 'dark'], ['n_dash_top', 'paint'], ['n_dash_fix', 'bare'], ['n_bezel_l', 'paint'], ['n_bezel_r', 'paint'], ['n_bezel_c', 'paint'], ['n_bezel_s', 'black'], ['n_visor', 'pad'], ['n_racks', 'paint'], ['n_screws', 'bare'], ['n_knee', 'frame'], ['n_loom_a', 'hose'], ['n_loom_b', 'cable'], ['n_clamp', 'bare'], ['n_bar', 'bare']]) put('dash', part, m);
  pane('dash', 'dash', [590, 420, 806], 356, 224, 'map'); pane('dash', 'dash', [590, -415, 775], 404, 198, 'radar'); pane('dash', 'dash', [590, 0, 750], 158, 198, 'page'); pane('dash', 'dash', [606, -250, 930], 336, 38, 'strip');
  dial('dash', 'dash', [606, 718, 844], 0); dial('dash', 'dash', [606, 718, 762], 1); word('dash', 'dash', [606, 718, 712], 12, 40);
  dial('dash', 'dash', [610, -720, 838], 2); word('dash', 'dash', [610, -720, 788], 6, 40);
  for (let i = 0; i < 3; i++) { fix('dash', 'n_toggle', 'bare', 'dash', [622, 132 + i * 25, 850], i % 2 ? 180 : 0); lampAt('dash', 'dash', [622, 132 + i * 25, 818], i === 1 ? 'red' : i ? 'off' : 'lamp'); } word('dash', 'dash', [622, 157, 792], 13, 56);
  fix('dash', 'n_knob', 'black', 'dash', [614, 134, 730], 40); fix('dash', 'n_knob', 'black', 'dash', [614, 180, 730], -30); fix('dash', 'n_knob', 'black', 'dash', [614, 134, 682], 100); fix('dash', 'n_knob', 'black', 'dash', [614, 180, 682], 10); word('dash', 'dash', [614, 157, 654], 5, 44);
  dial('dash', 'dash', [618, -143, 836], 3); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) fix('dash', 'n_button', 'black', 'dash', [618, -114 - i * 19.5, 776 - j * 24]); word('dash', 'dash', [618, -143, 718], 11, 44);
  for (let i = 0; i < 3; i++) fix('dash', 'n_knob', 'black', 'dash', [610, -118 - i * 25, 640], i * 50 - 40);
  for (let i = 0; i < 6; i++) { fix('dash', 'n_toggle', 'bare', 'dash', [616, 450 + i * 26, 634], i % 3 ? 0 : 180); } for (const [i, k] of [[3, 463], [8, 515], [7, 567]]) word('dash', 'dash', [616, k, 611], i, 36);
  for (let i = 0; i < 7; i++) (i % 3 === 1 ? lampAt : (g, f, a) => fix(g, 'n_button', 'black', f, a))('dash', 'dash', [622, -250 - i * 30, 632]); word('dash', 'dash', [622, -520, 628], 14, 60);
  for (const [i, y] of [[4, 480], [10, -320]]) word('dash', 'dash', [560, y, i === 4 ? 680 : 663], i, 26);
  for (const y of [320, 430]) put('dash', 'n_pedal', 'bare', [752, y, 372]);
  // ---------- overhead panel
  const under = (x) => 1197 - (x + 70) * 0.21;
  for (const [part, m] of [['n_over', 'paint'], ['n_over_bars', 'paint'], ['n_over_top', 'dark'], ['n_over_handle', 'bare']]) put('over', part, m);
  for (let b = 0; b < 5; b++) {
    const y = 264 - b * 132;
    for (let i = 0; i < 5; i++) {
      const v = y + 48 - i * 24;
      fix('over', 'n_toggle', 'bare', 'over', [-36, v, under(-36)], (b * 5 + i) % 4 === 1 ? 180 : 0);
      if (b === 1 || b === 3) fix('over', 'n_toggle', 'bare', 'over', [36, v, under(36)], i % 3 ? 0 : 180); else if (b === 2) (i % 2 ? lampAt : (g, f, a) => fix(g, 'n_button', 'black', f, a))('over', 'over', [36, v, under(36)], i === 1 ? 'red' : 'lamp');
    }
    if (b === 0 || b === 4) for (const v of [-34, 0, 34]) fix('over', 'n_knob', 'black', 'over', [34, y + v, under(34)], v * 2 + b * 20);
    if (b === 1) fix('over', 'n_guard', 'rust', 'over', [-36, y, under(-36)]);
    word('over', 'over', [-58, y, under(-58)], [4, 8, 13, 9, 7][b], 44); word('over', 'over', [14, y, under(14)], [6, 12, 14, 0, 5][b], 40);
    for (let i = 0; i < 4; i++) fix('over', 'n_button', 'black', 'over', [100, y + 39 - i * 26, under(100)]);
  }
  // ---------- console
  for (const [part, m] of [['n_tunnel', 'frame'], ['n_quad', 'bare'], ['n_lever', 'bare'], ['n_lever_grip', 'black'], ['n_arm', 'arm'], ['n_pipes', 'bare']]) put('console', part, m);
  put('console', 'n_boot', 'hose', [300, 0, 500]); put('console', 'n_stick', 'bare', [300, 0, 500]); put('console', 'n_grip', 'black', [300, 0, 500]);
  const slope = (u) => [430 + 130 * u, 498 + 132 * u];
  for (const [u, kind] of [[0.2, 0], [0.5, 1], [0.8, 2]]) for (let i = 0; i < 4; i++) { const [x, z] = slope(u), a = [x, 66 - i * 44, z]; if (kind === 1) lampAt('console', 'riser', a, ['lamp', 'off', 'red', 'off'][i]); else fix('console', kind ? 'n_toggle' : 'n_knob', kind ? 'bare' : 'black', 'riser', a, i * 55); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = [-138 - i * 27, 98 - j * 27, 554], k = i * 4 + j; fix('console', 'n_button', 'black', 'top', a); card('console', 'art', 'top', a, 9, 9, [k / 16, 1 - 736 / 1024, (k + 1) / 16, 1 - 672 / 1024], 7.5); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) (i === 1 && j ? lampAt : (g, f, a) => fix(g, 'n_button', 'black', f, a))('console', 'top', [-138 - i * 27, -40 - j * 27, 554]);
  fix('console', 'n_knob', 'rust', 'top', [-150, -105, 554]); fix('console', 'n_dial', 'black', 'top', [-300, 60, 554]); card('console', 'art', 'top', [-300, 60, 554], 55, 55, [0.25, 0.75, 0.5, 1], 3); for (let j = 0; j < 4; j++) fix('console', 'n_toggle', 'bare', 'top', [-310, -10 - j * 28, 554], j % 2 * 180); word('console', 'top', [-282, -52, 554], 10, 44);
  word('console', 'top', [-88, 0, 560], 1, 50); word('console', 'top', [190, 40, 500], 15, 44);
  for (const [i, y] of [[0, -100], [1, 100]]) fix('console', 'n_knob', 'black', 'top', [-60, y, 560], i * 80);
  // ---------- the control by the door
  put('column', 'n_column', 'bare', [0, 640, 0]); put('column', 'n_boot', 'hose', [172, 640, 640]); put('column', 'n_stick', 'bare', [172, 640, 640]); put('column', 'n_grip', 'black', [172, 640, 640]);
  // ---------- the pale ring round each door, the floor, and what is behind the seats
  put('floor', 'n_ring', 'ring'); put('floor', 'n_ring', 'ring', [0, 0, 0], true);
  put('floor', 'n_floor', 'floor'); put('floor', 'n_toe', 'toe');
  for (const [part, m] of [['n_bulk', 'frame'], ['n_bulk_box', 'paint'], ['n_hoses', 'hose']]) put('back', part, m);
  put('back', 'n_bottle', 'rust', [-706, 0, 0]); put('back', 'n_bottle_fit', 'bare', [-706, 0, 0]);
  for (const y of [640, -640]) { put('back', 'n_tray', 'seam', [0, y, 0]); put('back', 'n_tray_edge', 'tan', [0, y, 0]); card('back', 'lamp', 'back', [-771, y - Math.sign(y) * 100, 985], 30, 44, undefined, 3); }
  word('back', 'back', [-752, -110, 1068], 2, 50); word('back', 'back', [-752, 110, 1068], 3, 50);

  // ---------- the linings of the doors, which the page hangs on the doors
  for (const [d, s] of [['door_l', 1], ['door_r', -1]]) {
    for (const [part, m] of [['n_door', 'frame'], ['n_door_pad', 'arm'], ['n_door_fit', 'bare']]) put(d, part, m, [0, 0, 0], s < 0);
    for (let i = 0; i < 3; i++) fix(d, 'n_toggle', 'black', d, [478 + i * 24, s * 743, 676], i === 1 ? 180 : 0); lampAt(d, d, [478, s * 743, 646]); word(d, d, [514, s * 743, 646], 9, 36);
  }

  // one mesh for each material of each group
  for (const [name, m, list] of bins.values()) {
    const n = list.reduce((s, [p]) => s + p.length, 0), pos = new Float32Array(n), nor = new Float32Array(n), uv = m === 'art' || m === 'screen' ? new Float32Array(n / 3 * 2) : null;
    let i = 0; for (const [p, q, t] of list) { pos.set(p, i); nor.set(q, i); if (uv) uv.set(t, i / 3 * 2); i += p.length; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    const o = new T.Mesh(g, M[m]); o.name = `cabin99 ${name} ${m}`; o.castShadow = o.receiveShadow = m !== 'art'; group(name).add(o);
  }
  // the doors hang from the roof, and turn about their hinges
  const doors = ['door_l', 'door_r'].map((k) => { const g = groups[k]; root.remove(g); g.position.set(0, -HINGE[0], k === 'door_l' ? HINGE[1] : -HINGE[1]); return g; });
  return { root, groups, doors, materials: Object.values(M) };
}
