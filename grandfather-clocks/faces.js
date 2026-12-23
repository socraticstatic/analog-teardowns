// Dials and hands drawn new from photographs of the three clocks whose photographs were opened: Eli Terry's printed
// paper, Simon Willard's painted iron, and the white dial of the Révolution comtoise. sources.js names each one.
import * as THREE from 'three';

const TAU = Math.PI * 2, FIGURES = "Didot, 'Bodoni 72', 'Bodoni MT', 'Times New Roman', 'Liberation Serif', serif";
// box: what the picture covers, in the model's own tenths of a metre. mid: the arbor of the hands. ring: the outer circle.
export const FACES = {
  connecticut: { on: 'paint', box: [-1.525, 15.015, 1.525, 19.155], mid: [0, 16.54], ring: 1.4, z: 0.2, hands: { minute: 0.93, hour: 0.8 }, seconds: [0, 17.05], draw: terry },
  roxbury: { on: 'paint', box: [-1.525, 16.438, 1.525, 20.608], mid: [0, 17.963], ring: 1.45, hands: { minute: 0.86, hour: 0.64 }, seconds: [0, 18.45], draw: willard },
  comtoise: { on: 'enamel', box: [-1.22, 22.297, 1.22, 24.737], mid: [0, 23.517], ring: 1.09, hands: { minute: 1.02, hour: 0.72 }, draw: josien },
};

export function face(id, colors, tall = 2048) {
  const f = FACES[id]; if (!f) return null;
  const [x0, y0, x1, y1] = f.box, k = tall / (y1 - y0), c = document.createElement('canvas'); c.width = Math.round((x1 - x0) * k); c.height = tall;
  const g = c.getContext('2d'); g.fillStyle = colors[f.on][4]; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(k, 0, 0, -k, -x0 * k, y1 * k); g.lineCap = 'butt'; g.lineJoin = 'round'; f.draw(g, f, colors.ink[4]);
  const art = new THREE.CanvasTexture(c); art.colorSpace = THREE.SRGBColorSpace; art.anisotropy = 8; return art;
}
// lays the picture flat on a mesh, whatever its own shape and holes
export function lay(mesh, id) {
  const [x0, y0, x1, y1] = FACES[id].box, a = mesh.geometry.attributes.position, uv = new Float32Array(a.count * 2), p = new THREE.Vector3(); mesh.updateWorldMatrix(true, false);
  for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(mesh.matrixWorld); uv[i * 2] = (p.x - x0) / (x1 - x0); uv[i * 2 + 1] = (p.y - y0) / (y1 - y0); }
  mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// ---------- figures
const circle = (g, x, y, r, w, ink) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (w) { g.lineWidth = w; g.strokeStyle = ink; g.stroke(); } else { g.fillStyle = ink; g.fill(); } };
const around = (g, [x, y], turn, draw) => { g.save(); g.translate(x, y); g.rotate(-turn * TAU); draw(); g.restore(); };
// a number standing on the ring with its foot to the middle, as all three dials have them
function number(g, mid, turn, r, size, text) { around(g, mid, turn, () => { g.translate(0, r); g.scale(1, -1); g.font = `${size * 100}px ${FIGURES}`; g.scale(0.01, 0.01); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 0); }); }
// thick and thin strokes between two circles
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
function roman(g, mid, r0, r1, thick, ink) {
  const h = r1 - r0, w = { I: thick * 1.75, V: h * 0.5, X: h * 0.52 };
  ROMAN.forEach((t, i) => around(g, mid, i / 12, () => {
    let x = -[...t].reduce((s, l) => s + w[l], 0) / 2; g.fillStyle = ink;
    const bar = (a, b, wide) => { g.beginPath(); g.moveTo(a - wide / 2, r1); g.lineTo(a + wide / 2, r1); g.lineTo(b + wide / 2, r0); g.lineTo(b - wide / 2, r0); g.fill(); };
    const foot = (a, y, wide) => g.fillRect(a - wide / 2, y - 0.004, wide, 0.008);
    for (const l of t) {
      const m = x + w[l] / 2, s = w[l] / 2 - thick * 0.62;
      if (l === 'I') { bar(m, m, thick); foot(m, r1, thick * 1.5); foot(m, r0, thick * 1.5); }
      if (l === 'V') { bar(m - s, m, thick); bar(m + s, m, thick * 0.16); foot(m - s, r1, thick * 1.5); foot(m + s, r1, thick); }
      if (l === 'X') { bar(m - s, m + s, thick); bar(m + s, m - s, thick * 0.16); for (const [q, y] of [[-s, r1], [s, r1], [-s, r0], [s, r0]]) foot(m + q, y, thick * 1.3); }
      x += w[l];
    }
  }));
}
const dots = (g, mid, r, n, size, ink, skip = 0) => { for (let i = 0; i < n; i++) if (!skip || i % skip) circle(g, mid[0] + Math.sin(i / n * TAU) * r, mid[1] + Math.cos(i / n * TAU) * r, size, 0, ink); };

// ---------- flowers
const leaf = (g, x, y, turn, long, wide) => around(g, [x, y], turn, () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wide, long * 0.45, 0, long); g.quadraticCurveTo(-wide, long * 0.45, 0, 0); });
const petals = (g, x, y, r, n, paint) => { for (let i = 0; i < n; i++) around(g, [x, y], i / n, () => { g.beginPath(); g.ellipse(0, r * 0.62, r * 0.3, r * 0.4, 0, 0, TAU); paint(); }); };
function sprig(g, x, y, turn, size, ink) {   // Terry's: one line, no colour
  around(g, [x, y], turn, () => {
    g.strokeStyle = ink; g.lineWidth = 0.007; g.globalAlpha = 0.8;
    const bloom = (a, b, r) => { petals(g, a, b, r, 8, () => g.stroke()); circle(g, a, b, r * 0.28, 0.007, ink); };
    const s = size; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-0.05 * s, 0.3 * s, 0.06 * s, 0.5 * s, 0, 0.78 * s); g.moveTo(0, 0.2 * s); g.quadraticCurveTo(-0.2 * s, 0.35 * s, -0.36 * s, 0.4 * s); g.moveTo(0, 0.3 * s); g.quadraticCurveTo(0.2 * s, 0.45 * s, 0.34 * s, 0.52 * s); g.stroke();
    for (const [a, b, t] of [[-0.02, 0.12, -0.16], [0.02, 0.16, 0.16], [-0.18, 0.33, -0.05], [-0.2, 0.33, -0.34], [0.18, 0.43, 0.05], [0.2, 0.44, 0.33], [0, 0.55, -0.14], [0.01, 0.6, 0.13]]) { leaf(g, a * s, b * s, t, 0.17 * s, 0.05 * s); g.stroke(); }
    bloom(0, 0.86 * s, 0.13 * s); bloom(-0.42 * s, 0.42 * s, 0.1 * s); bloom(0.4 * s, 0.55 * s, 0.1 * s);
  });
}
function rose(g, x, y, r) {
  for (const [k, c] of [[1, '#8e3a26'], [0.86, '#b2523a'], [0.68, '#c76a4c'], [0.46, '#a5442f'], [0.27, '#7d2c1e']]) { g.fillStyle = c; petals(g, x, y, r * k, 6, () => g.fill()); circle(g, x, y, r * k * 0.68, 0, c); }
  g.strokeStyle = '#dc9a78'; g.lineWidth = r * 0.05; for (const [a, b] of [[0.8, 0.1], [0.62, 0.45], [0.42, 0.75]]) { g.beginPath(); g.arc(x, y, r * a, b * TAU, (b + 0.2) * TAU); g.stroke(); }
}
const spray = (g, x, y, turn, long, tone) => around(g, [x, y], turn, () => { g.strokeStyle = tone[0]; g.lineWidth = 0.008; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * 0.12, long * 0.5, 0, long); g.stroke(); for (let i = 1; i < 7; i++) { g.fillStyle = tone[1 + i % (tone.length - 1)]; leaf(g, long * 0.05, long * i / 7, i % 2 ? 0.14 : -0.14, long * 0.26 * (1.15 - i / 9), long * 0.09); g.fill(); } });

// ---------- the three dials
function terry(g, { mid, ring, seconds }, ink) {
  g.strokeStyle = ink; circle(g, ...mid, ring, 0.009, ink); circle(g, ...mid, ring * 0.625, 0.009, ink); g.fillStyle = ink;
  roman(g, mid, ring * 0.655, ring * 0.885, 0.042, ink); dots(g, mid, ring * 0.945, 60, 0.008, ink, 5);
  for (let i = 0; i < 12; i++) number(g, mid, i / 12, ring * 0.96, 0.2, `${i * 5 || 60}`);
  circle(g, ...seconds, 0.36, 0.006, ink); circle(g, ...seconds, 0.235, 0.006, ink); dots(g, seconds, 0.34, 60, 0.005, ink); for (let i = 0; i < 6; i++) number(g, seconds, i / 6, 0.285, 0.1, `${i * 10 || 60}`);
  g.save(); g.translate(0, mid[1] - ring * 0.29); g.scale(0.01, -0.01); g.font = `13px ${FIGURES}`; g.textAlign = 'center'; g.fillText('E. T E R R Y', 0, 0); g.restore();
  for (const [x, y, t] of [[-1.42, 15.12, 0.1], [1.42, 15.12, -0.1]]) sprig(g, x, y, t, 0.62, ink); for (const [x, y, t] of [[-1.36, 17.42, 0.05], [1.36, 17.42, -0.05]]) sprig(g, x, y, t, 0.52, ink);
  sprig(g, 0, 18.0, 0, 0.98, ink); for (const s of [-1, 1]) { sprig(g, s * 0.08, 18.3, s * 0.2, 0.72, ink); }
}
function willard(g, { box, mid, ring, seconds }, ink) {
  const cream = g.fillStyle, square = box[1] + (box[2] - box[0]) + 0.02, paper = '#e3deba';
  g.save(); g.beginPath(); g.rect(box[0] + 0.05, box[1] + 0.05, 2.95, square - box[1] - 0.1); g.arc(...mid, ring + 0.03, 0, TAU, true); g.clip('evenodd'); g.fillStyle = '#4b5b20'; g.fillRect(box[0], box[1], 3.05, square - box[1]);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = sx * 1.25, y = mid[1] + sy * 1.23, gold = ['#a98a3a', '#c9a24a', '#a7823a', '#d3b768']; for (const t of [0.02, 0.23, 0.31, 0.44, 0.7, 0.9]) spray(g, x, y, t, 0.42, gold); rose(g, x, y, 0.17);
  }
  g.restore(); g.strokeStyle = '#c9a04c'; g.lineWidth = 0.022; g.beginPath(); g.arc(...mid, ring + 0.03, 0, TAU); g.stroke(); g.strokeRect(box[0] + 0.05, box[1] + 0.05, 2.95, square - box[1] - 0.1);
  g.fillStyle = paper; g.fillRect(-1.2, square - 0.04, 2.4, 0.2); circle(g, ...mid, ring + 0.018, 0, paper);
  roman(g, mid, ring * 0.7, ring * 0.93 - 0.05, 0.05, ink); circle(g, ...mid, ring * 0.68, 0.006, ink); dots(g, mid, ring * 0.915, 60, 0.007, ink, 5); g.fillStyle = ink;
  for (let i = 0; i < 12; i++) number(g, mid, i / 12, ring * 0.945, 0.17, `${i * 5 || 60}`);
  circle(g, ...seconds, 0.27, 0.005, ink); dots(g, seconds, 0.36, 60, 0.005, ink); g.fillStyle = ink; for (let i = 0; i < 6; i++) number(g, seconds, i / 6, 0.32, 0.095, `${i * 10 || 60}`);
  for (const x of [-0.41, 0.4]) { circle(g, x, mid[1] - 0.12, 0.062, 0, '#a5834f'); circle(g, x, mid[1] - 0.12, 0.047, 0, '#15110f'); circle(g, x, mid[1] - 0.12, 0.018, 0, '#8f8a80'); }
  g.fillStyle = ink; g.save(); g.translate(0, mid[1] - 0.6); g.scale(0.01, -0.01); g.font = `12.5px ${FIGURES}`; g.textAlign = 'center'; g.fillText('Simon Willard.', 0, 0); g.restore();
  // the arch: an oval garland, a bunch of flowers, and a spray on either side
  const top = 20.02, green = ['#6d7138', '#5f6a34', '#8a8344', '#c99a5c'];
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, x = Math.cos(a) * 0.56, y = top + Math.sin(a) * 0.4; circle(g, x, y, 0.014, 0, i % 2 ? '#c98d5c' : '#7b7a3e'); circle(g, x * 1.07, top + Math.sin(a) * 0.43, 0.008, 0.006, '#7b7a3e'); }
  for (const a of [0, 0.25, 0.5, 0.75]) { g.fillStyle = '#c9775a'; petals(g, Math.cos(a * TAU) * 0.57, top + Math.sin(a * TAU) * 0.41, 0.05, 5, () => g.fill()); }
  for (const t of [0.07, 0.2, 0.33, 0.52, 0.68, 0.82, 0.93]) spray(g, 0, top, t, 0.3, green);
  for (const [x, y, r, c] of [[0, 0.03, 0.09, '#d3a04e'], [0.03, -0.05, 0.06, '#33465e'], [-0.05, -0.05, 0.055, '#3d5170'], [0.02, 0.17, 0.045, '#33465e'], [-0.1, -0.18, 0.05, '#3d5170'], [-0.17, 0.07, 0.045, '#cf9a62'], [0.19, 0.08, 0.045, '#cf9a62']]) { g.fillStyle = c; petals(g, x, top + y, r, 5, () => g.fill()); circle(g, x, top + y, r * 0.3, 0, '#e2c47c'); }
  for (const s of [-1, 1]) { spray(g, s * 0.8, 19.62, s * 0.02, 0.42, green); spray(g, s * 0.8, 19.62, s * 0.17, 0.24, green); spray(g, s * 0.8, 19.62, -s * 0.14, 0.24, green); }
  g.fillStyle = cream;
}
function josien(g, { mid, ring }, ink) {
  circle(g, ...mid, ring, 0.006, ink); circle(g, ...mid, ring - 0.035, 0.006, ink); circle(g, ...mid, ring * 0.71, 0.006, ink);
  for (let i = 0; i < 60; i++) around(g, mid, i / 60, () => { g.fillStyle = ink; g.fillRect(-0.003, ring - 0.035, 0.006, 0.035); });
  roman(g, mid, ring * 0.73, ring * 0.935, 0.05, ink); g.fillStyle = ink; for (let i = 0; i < 12; i++) number(g, mid, i / 12, ring + 0.065, 0.15, `${i * 5 || 60}`);
  for (const x of [-0.5, 0.5]) { circle(g, x, mid[1] - 0.49, 0.062, 0, '#1b1b20'); circle(g, x + 0.012, mid[1] - 0.485, 0.026, 0, '#8d8d92'); }
}

// ---------- the hands: each drawn pointing up from its arbor, one long
const line = (g, w, ...paths) => { g.lineWidth = w; g.beginPath(); for (const p of paths) { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) g.bezierCurveTo(...p.slice(i, i + 6)); } g.stroke(); };
const both = (p) => [p, p.map((v, i) => (i % 2 ? v : -v))];
const HANDS = {
  connecticut: {
    minute: (g) => { line(g, 0.024, ...both([0.02, 0.05, 0.1, 0.14, 0.09, 0.2, 0.01, 0.31]), ...both([0.01, 0.31, 0.13, 0.3, 0.15, 0.44, 0.06, 0.42]), ...both([0.01, 0.42, 0.1, 0.44, 0.1, 0.34, 0.06, 0.36])); line(g, 0.026, [0, 0.28, 0, 0.4, 0, 0.6, 0, 0.99]); line(g, 0.018, [-0.05, 0.5, -0.02, 0.48, 0.02, 0.48, 0.05, 0.5]); },
    hour: (g) => { line(g, 0.032, ...both([0.02, 0.05, 0.09, 0.14, 0.09, 0.22, 0, 0.36]), ...both([0, 0.34, 0.06, 0.42, 0.24, 0.36, 0.25, 0.52, 0.26, 0.66, 0.1, 0.66, 0.12, 0.54]), ...both([0, 0.44, 0.1, 0.52, 0.1, 0.6, 0.02, 0.76])); line(g, 0.026, [0, 0.4, 0.02, 0.5, -0.02, 0.6, 0, 0.8, 0, 0.86, 0, 0.92, 0, 0.99]); line(g, 0.02, ...both([0.02, 0.74, 0.05, 0.75, 0.07, 0.78, 0.07, 0.81])); },
  },
  roxbury: {
    minute: (g) => { line(g, 0.021, [0, 0.05, 0.1, 0.12, 0.12, 0.22, 0.02, 0.27, -0.08, 0.32, -0.1, 0.42, -0.02, 0.5, 0.06, 0.57, 0.05, 0.64, 0, 0.7, -0.04, 0.78, 0, 0.88, 0, 0.99], [0, 0.05, -0.09, 0.1, -0.1, 0.2, 0.02, 0.27], [0.02, 0.27, 0.1, 0.33, 0.08, 0.43, -0.02, 0.5]); line(g, 0.014, [0.02, 0.27, 0.06, 0.25, 0.09, 0.27, 0.1, 0.3], [-0.02, 0.5, -0.07, 0.49, -0.09, 0.52, -0.08, 0.55], [0, 0.7, 0.04, 0.7, 0.06, 0.73, 0.05, 0.76], ...both([0, 0.9, 0.03, 0.89, 0.04, 0.87, 0.04, 0.85])); },
    hour: (g) => { line(g, 0.028, ...both([0.02, 0.07, 0.12, 0.15, 0.08, 0.24, 0, 0.32]), [0, 0.3, 0.02, 0.4, -0.02, 0.45, 0, 0.5]); line(g, 0.023, ...both([0, 0.46, 0.06, 0.4, 0.22, 0.42, 0.21, 0.55, 0.2, 0.64, 0.08, 0.62, 0.12, 0.53]), ...both([0, 0.5, 0.03, 0.6, 0.03, 0.64, 0, 0.7]), ...both([0, 0.68, 0.05, 0.62, 0.17, 0.66, 0.15, 0.76, 0.13, 0.84, 0.05, 0.8, 0.08, 0.74]), [0, 0.68, 0, 0.8, 0, 0.9, 0, 0.99]); line(g, 0.018, ...both([0, 0.88, 0.04, 0.87, 0.06, 0.85, 0.06, 0.82])); },
  },
  comtoise: {
    minute: (g) => { for (const [a, b] of [[0.05, 0.24], [0.24, 0.42], [0.42, 0.57]]) line(g, 0.022, ...both([0, a, 0.075, a + 0.06, 0.075, b - 0.06, 0, b])); line(g, 0.018, [-0.05, 0.24, 0, 0.23, 0, 0.23, 0.05, 0.24], [-0.05, 0.42, 0, 0.41, 0, 0.41, 0.05, 0.42]); g.beginPath(); g.moveTo(-0.03, 0.57); g.lineTo(0, 0.99); g.lineTo(0.03, 0.57); g.fill(); },
    hour: (g) => { for (const [a, b] of [[0.07, 0.32], [0.32, 0.56]]) line(g, 0.031, ...both([0, a, 0.1, a + 0.08, 0.1, b - 0.08, 0, b])); line(g, 0.028, ...both([0, 0.56, 0.05, 0.64, 0.05, 0.64, 0.14, 0.68, 0.05, 0.72, 0.05, 0.74, 0, 0.84])); line(g, 0.024, [-0.07, 0.32, 0, 0.31, 0, 0.31, 0.07, 0.32]); g.beginPath(); g.moveTo(-0.04, 0.82); g.lineTo(0, 0.99); g.lineTo(0.04, 0.82); g.fill(); },
  },
};
// three thin sheets, one behind the other, cut to the hand's outline
// polished metal mirrors the room: its warm tint is taken out of the French clock's shades, set against its photographs
export const plain = (color) => color.setRGB(color.r * 0.87, color.g, color.b * 1.24);
export function hand(id, which, spec, turn, z) {
  const f = FACES[id], long = f.ring * f.hands[which], c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.setTransform(900, 0, 0, -900, 256, 960); g.lineCap = 'round'; g.lineJoin = 'round'; HANDS[id][which](g); circle(g, 0, 0, 0.055 / (which === 'hour' ? 0.9 : 1.1), 0, '#fff');
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ color: spec.color, roughness: spec.rough, metalness: spec.metal, map, alphaTest: 0.5, side: THREE.DoubleSide }); material.userData = { clear: 1 }; material.toneMapped = false; if (id === 'comtoise') plain(material.color);
  const made = new THREE.Group(), wide = long * 512 / 900, high = long * 1024 / 900; made.position.set(...f.mid, z); made.rotation.z = -turn * TAU;
  for (const d of [0, 0.004, 0.008]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), material); m.position.set(0, high / 2 - long * 64 / 900, d); m.castShadow = d === 0; m.userData = { group: 'hands', layer: 'hands', part: `${which}-hand`, drawn: true }; made.add(m); }
  return { made, material };
}
