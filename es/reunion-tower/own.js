// Written by scripts/build-es.mjs from reunion-tower/own.js. Change that file, not this one.
// The reader's own show: a flat picture, drawn by finger or typed, that the ball's lights sample like any other.
// One or two letters stand still. More than that run round the ball.
import { FEW, LONG, clean, pack, unpack } from "../../reunion-tower/sent.js";
const WIDE = 256, HIGH = 128, FRONT = 1 / 6;   // the middle of the pad is the side of the ball the page looks at
const INK = ['#ff2bd6', '#00c2ff', '#ffffff', '#ffb000', '#19d36b', '#0a0a3a'], NAMES = ['Magenta', "Cian", "Blanco", "Ámbar", "Verde", "Noche"];
const flat = Object.assign(document.createElement('canvas'), { width: WIDE, height: HIGH }), pen = flat.getContext('2d', { willReadFrequently: true });
const picture = new Float32Array(WIDE * HIGH * 3), wrap = (x) => x - Math.floor(x);

function take() {   // the picture as light: the numbers of a screen picture are not in step with brightness, so they are straightened first
  const px = pen.getImageData(0, 0, WIDE, HIGH).data;
  for (let i = 0; i < WIDE * HIGH; i++) for (let k = 0; k < 3; k++) picture[3 * i + k] = (px[4 * i + k] / 255) ** 2.2;
}
function night() { pen.fillStyle = INK[5]; pen.fillRect(0, 0, WIDE, HIGH); }
function heart() {
  night(); pen.fillStyle = INK[0]; pen.beginPath(); pen.moveTo(128, 112);
  pen.bezierCurveTo(60, 70, 84, 12, 128, 44); pen.bezierCurveTo(172, 12, 196, 70, 128, 112); pen.fill(); take();
}
heart();

export const own = { name: "La tuya", at(lon, lat) {
  const x = Math.min(WIDE - 1, Math.floor(wrap(lon - FRONT + 0.5) * WIDE)), y = Math.min(HIGH - 1, Math.max(0, Math.floor((1 - lat) / 2 * HIGH))), i = 3 * (y * WIDE + x);
  return [picture[i], picture[i + 1], picture[i + 2]];
} };

// the ink nearest to each spot of the picture on a coarse grid, which is what a link carries
const RGB = INK.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))), ACROSS = 64, DOWN = 32;
function coarse() {
  const px = pen.getImageData(0, 0, WIDE, HIGH).data, out = [];
  for (let y = 0; y < DOWN; y++) for (let x = 0; x < ACROSS; x++) { const i = 4 * (((y + 0.5) * HIGH / DOWN | 0) * WIDE + ((x + 0.5) * WIDE / ACROSS | 0)), far = RGB.map((c) => c.reduce((s, v, k) => s + (v - px[i + k]) ** 2, 0)); out.push(far.indexOf(Math.min(...far))); }
  return out;
}

// box: where the pad goes. spots: each light's [longitude, height]. changed: called whenever the picture is
export function pad(box, spots, changed) {
  box.innerHTML = `<canvas id="paper" aria-label="Una imagen plana que envuelve la esfera. Dibuja en ella con el dedo o el mouse, o escribe una línea abajo."></canvas>
    <div class="inks" role="group" aria-label="Color">${INK.map((c, i) => `<button type="button" aria-label="${NAMES[i]}" style="--ink:${c}"></button>`).join('')}</div>
    <div class="own"><label>Texto <input id="letters" maxlength="${LONG}" autocomplete="off" autocapitalize="characters" spellcheck="false" size="8" enterkeyhint="done"></label><button type="button" id="clear">Borrar</button><button type="button" id="send">Copiar enlace</button></div><p id="sent" role="status"></p>`;
  const paper = box.querySelector('canvas'), ctx = paper.getContext('2d'), inks = [...box.querySelectorAll('.inks button')], letters = box.querySelector('#letters'), tell = box.querySelector('#sent');
  let ink = 0, last = null, band = null, at = 0, begun = null;   // band: a line too long to stand still, drawn once and moved past
  const show = () => {
    const w = paper.clientWidth, h = paper.clientHeight, r = Math.min(devicePixelRatio, 2); if (!w) return;
    if (paper.width !== Math.round(w * r)) { paper.width = Math.round(w * r); paper.height = Math.round(h * r); }
    ctx.setTransform(r, 0, 0, r, 0, 0); ctx.fillStyle = '#07070a'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 0.5; ctx.drawImage(flat, 0, 0, w, h); ctx.globalAlpha = 1;
    // every light, where it looks at the picture, in the colour it finds there
    for (const [lon, lat] of spots) {
      const c = own.at(lon, lat).map((v) => Math.round(255 * v ** (1 / 2.2))), x = wrap(lon - FRONT + 0.5) * w, y = (1 - lat) / 2 * h;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, w / 170), 0, 7); ctx.fillStyle = `rgb(${c})`; ctx.fill(); ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
    }
  };
  const done = () => { take(); show(); changed(); };
  const pick = (i) => { ink = i; inks.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
  inks.forEach((b, i) => { b.onclick = () => { pick(i); if (letters.value) write(); }; }); pick(0);
  const spot = (e) => { const q = paper.getBoundingClientRect(); return [(e.clientX - q.left) / q.width * WIDE, (e.clientY - q.top) / q.height * HIGH]; };
  const stroke = (a, b) => {   // the ball has no edge, so a line that leaves one side of the pad comes in at the other
    pen.strokeStyle = INK[ink]; pen.lineCap = 'round'; pen.lineWidth = 17;
    for (const off of [-WIDE, 0, WIDE]) { pen.beginPath(); pen.moveTo(a[0] + off, a[1]); pen.lineTo(b[0] + off + 0.01, b[1]); pen.stroke(); }
    done();
  };
  paper.onpointerdown = (e) => { paper.setPointerCapture(e.pointerId); letters.value = ''; band = null; last = spot(e); stroke(last, last); };
  paper.onpointermove = (e) => { if (!last) return; const p = spot(e); stroke(last, p); last = p; };
  paper.onpointerup = paper.onpointercancel = () => { last = null; };
  function write() {
    const word = clean(letters.value).toUpperCase(); if ([...word].length > FEW) { run(word); return; } band = null; night(); pen.fillStyle = INK[ink]; pen.textAlign = 'center'; pen.textBaseline = 'middle';
    // tall and fat, since the lights are about fourteen feet apart
    pen.font = '700 100px "JetBrains Mono", monospace'; const wide = Math.max(1, pen.measureText(word).width);
    pen.save(); pen.translate(WIDE / 2, HIGH / 2 + 5); pen.scale(Math.min(1, 118 / wide), 1); pen.lineWidth = 5; pen.strokeStyle = INK[ink]; pen.fillText(word, 0, 0); pen.strokeText(word, 0, 0); pen.restore(); done();
  }
  function run(word) {
    // nearly the full height of the ball: the lights are few, so a bigger letter is a clearer one
    const font = '700 124px "JetBrains Mono", monospace'; pen.font = font;
    // room between the letters, except in scripts whose letters join
    const parts = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}\p{P}\s]+$/u.test(word) ? [...word] : [word], step = parts.map((p) => pen.measureText(p).width * 0.92 + 20), long = Math.ceil(step.reduce((a, b) => a + b, 0));
    const c = Object.assign(document.createElement('canvas'), { width: long + 20, height: HIGH }), b = c.getContext('2d'); b.font = font; b.textBaseline = 'middle'; b.fillStyle = INK[ink]; b.translate(10, HIGH / 2 + 6); b.scale(0.92, 1); let x = 0; parts.forEach((p, i) => { b.fillText(p, x / 0.92, 0); x += step[i]; });
    band = c; at = 0; begun = null; move();
  }
  function move() {   // the first letters start on the side the page looks at; the line leaves on the left and comes back on the right
    const round = band.width + 170; night(); for (let x = WIDE / 2 - 44 - at % round; x < WIDE; x += round) if (x > -band.width) pen.drawImage(band, x, 0); done();
  }
  letters.oninput = () => { if (ink === 5) pick(0); if (letters.value.trim()) write(); else { band = null; night(); done(); } };
  box.querySelector('#clear').onclick = () => { letters.value = ''; band = null; night(); done(); };
  const code = () => (letters.value.trim() ? `w${ink}${encodeURIComponent(clean(letters.value))}` : `p${pack(coarse())}`);
  box.querySelector('#send').onclick = async () => {
    const link = `${location.href.split('#')[0]}#draw/${code()}`; history.replaceState(null, '', link);
    let copied = false; try { await navigator.clipboard.writeText(link); copied = true; tell.textContent = "Copiado. La imagen va en el enlace."; } catch { tell.textContent = "El enlace está en la barra de direcciones."; }
    const go = box.querySelector('#send'); go.textContent = copied ? "Copiado" : "En la barra";
    clearTimeout(tell.timer); tell.timer = setTimeout(() => { tell.textContent = ''; go.textContent = "Copiar enlace"; }, 5000);
  };
  // a picture that came with the link
  function receive(sent) {
    if (sent[0] === 'w') {
      let words = ''; try { words = clean(decodeURIComponent(sent.slice(2))); } catch { return; } if (!words.trim()) return;
      pick(Math.min(4, Math.max(0, +sent[1] || 0))); letters.value = words; write(); document.fonts.load('700 100px "JetBrains Mono"').then(() => { if (letters.value === words) write(); }); return;
    }
    const cells = sent[0] === 'p' && unpack(sent.slice(1), ACROSS * DOWN); if (!cells) return;
    letters.value = ''; band = null; cells.forEach((c, i) => { pen.fillStyle = INK[c]; pen.fillRect(i % ACROSS * WIDE / ACROSS, (i / ACROSS | 0) * HIGH / DOWN, WIDE / ACROSS, HIGH / DOWN); }); done();
  }
  new ResizeObserver(show).observe(paper);
  return { show, receive, runs: () => !!band, tick(t) { if (!band) return; begun ??= t; at = (t - begun) * 52; move(); } };
}
