// The reader's own show: a flat picture, drawn by finger or as a few letters, that the ball's lights sample like any other.
const WIDE = 256, HIGH = 128, FRONT = 1 / 6;   // the middle of the pad is the side of the ball the page looks at
const INK = ['#ff2bd6', '#00c2ff', '#ffffff', '#ffb000', '#19d36b', '#0a0a3a'], NAMES = ['Magenta', 'Cyan', 'White', 'Amber', 'Green', 'Night'];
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

export const own = { name: 'Your own', at(lon, lat) {
  const x = Math.min(WIDE - 1, Math.floor(wrap(lon - FRONT + 0.5) * WIDE)), y = Math.min(HIGH - 1, Math.max(0, Math.floor((1 - lat) / 2 * HIGH))), i = 3 * (y * WIDE + x);
  return [picture[i], picture[i + 1], picture[i + 2]];
} };

// box: where the pad goes. spots: each light's [longitude, height]. changed: called whenever the picture is
export function pad(box, spots, changed) {
  box.innerHTML = `<canvas id="paper" aria-label="A flat picture that wraps around the ball. Draw on it with a finger or the mouse, or type letters below."></canvas>
    <div class="inks" role="group" aria-label="Color">${INK.map((c, i) => `<button type="button" aria-label="${NAMES[i]}" style="--ink:${c}"></button>`).join('')}</div>
    <div class="own"><label>Letters <input id="letters" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" size="4"></label><button type="button" id="clear">Clear</button></div>`;
  const paper = box.querySelector('canvas'), ctx = paper.getContext('2d'), inks = [...box.querySelectorAll('.inks button')], letters = box.querySelector('#letters');
  let ink = 0, last = null;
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
  paper.onpointerdown = (e) => { paper.setPointerCapture(e.pointerId); letters.value = ''; last = spot(e); stroke(last, last); };
  paper.onpointermove = (e) => { if (!last) return; const p = spot(e); stroke(last, p); last = p; };
  paper.onpointerup = paper.onpointercancel = () => { last = null; };
  function write() {
    const word = letters.value.toUpperCase(); night(); pen.fillStyle = INK[ink]; pen.textAlign = 'center'; pen.textBaseline = 'middle';
    // tall and fat, since the lights are about fourteen feet apart
    pen.font = '700 100px "JetBrains Mono", monospace'; const wide = Math.max(1, pen.measureText(word).width);
    pen.save(); pen.translate(WIDE / 2, HIGH / 2 + 5); pen.scale(Math.min(1, 118 / wide), 1); pen.lineWidth = 5; pen.strokeStyle = INK[ink]; pen.fillText(word, 0, 0); pen.strokeText(word, 0, 0); pen.restore(); done();
  }
  letters.oninput = () => { if (ink === 5) pick(0); if (letters.value.trim()) write(); };
  box.querySelector('#clear').onclick = () => { letters.value = ''; night(); done(); };
  new ResizeObserver(show).observe(paper);
  return show;
}
