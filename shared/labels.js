// Labels on lines to moving parts, shared by the pages that turn a model under the reader's hand.
// Each label is one element for as long as its part is named. It fades in and out, it keeps the side
// it started on until its part is well across the middle, and it glides when the others make room.
// Nothing here may change from one frame to the next by more than the fade allows: a label whose part
// stood exactly on the middle line once swapped sides on every other frame.
const FADE = 0.4, GLIDE = 0.25, CROSS = 0.09;

export function labels(root) {
  const svg = root.querySelector('svg'), held = new Map();
  const make = (tag, parent) => parent.appendChild(tag === 'div' ? document.createElement('div') : document.createElementNS('http://www.w3.org/2000/svg', tag));
  const fresh = (key) => { const s = { key, a: 0, side: 0, row: null, ord: null, ox: 0, oy: 0, el: make('div', root), line: make('line', svg), dot: make('circle', svg) }; s.dot.setAttribute('r', 2.2); held.set(key, s); return s; };
  const drop = (s) => { s.el.remove(); s.line.remove(); s.dot.remove(); held.delete(s.key); };

  return {
    // a part already named may stray a little over the edge before its label goes
    slack: (key) => (held.get(key)?.a > 0 ? 26 : -6),
    shown: (key) => held.get(key)?.a > 0,
    clear: () => { for (const s of [...held.values()]) drop(s); },
    // list: { key, name, note, x, y, spot }, every part that should carry a name now. spot tells apart the
    // places on one part a line may go to: when it changes, the label fades out there and in at the new one.
    // lay(list): gives each one lx and ly, and may use side (-1 left, 1 right) and row (0 or 1).
    // Returns true while anything is still moving, so the page knows to call again.
    step(dt, list, { mid, width, lay, now = false, ratio = 1, along = 'y', sides = true }) {
      const rate = now ? 1 : dt / FADE, wanted = new Set(), live = [];
      for (const m of list) {
        const s = held.get(m.key) ?? fresh(m.key), natural = m.x < mid ? -1 : 1;
        if (s.a <= 0) { s.side = natural; s.ord = null; s.row = null; s.turning = false; s.new = true; s.spot = m.spot; }
        else if (s.spot !== m.spot) s.turning = s.moved = true;
        else if (sides && natural !== s.side && Math.abs(m.x - mid) > width * CROSS) s.turning = true;
        if (s.turning && now) { s.side = natural; s.spot = m.spot; s.turning = s.moved = false; s.new = true; }
        if (!s.turning) wanted.add(s);
        m.held = s; m.side = s.side; m.row = s.row; live.push(m);
      }
      inOrder(live, along);
      const both = [0, 0]; for (const m of live) if (m.row != null) both[m.row]++;
      for (const m of live) if (m.row == null) { m.row = m.held.row = both[0] <= both[1] ? 0 : 1; both[m.row]++; }
      if (live.length) lay(live);
      let busy = false; const k = now ? 1 : 1 - Math.exp(-dt / GLIDE);
      for (const m of live) {
        const s = m.held, ox = m.lx - m.x, oy = m.ly - m.y;
        if (s.new) { s.ox = ox; s.oy = oy; s.new = false; }
        else { s.ox += (ox - s.ox) * k; s.oy += (oy - s.oy) * k; if (Math.abs(ox - s.ox) + Math.abs(oy - s.oy) > 0.4) busy = true; }
        if (s.moved) { busy = true; continue; }
        s.x = m.x; s.y = m.y; s.up = m.side === 0 && oy < 0; s.lean = m.side;
        const text = m.note ? `${m.name}<small>${m.note}</small>` : m.name; if (s.text !== text) { s.el.innerHTML = text; s.text = text; s.note = !!m.note; }
        const cls = `mark${m.side < 0 ? ' left' : ''}`; if (s.el.className !== cls) s.el.className = cls;
      }
      const px = (v) => Math.round(v * ratio) / ratio;
      for (const s of [...held.values()]) {
        const to = wanted.has(s) ? 1 : 0; s.a = to ? Math.min(1, s.a + rate) : Math.max(0, s.a - rate * 1.6); if (s.a !== to) busy = true;
        if (s.a <= 0 && !to) { if (s.turning) { s.turning = s.moved = false; busy = true; s.el.style.opacity = s.line.style.opacity = s.dot.style.opacity = 0; } else drop(s); continue; }
        const lx = s.x + s.ox, ly = s.y + s.oy, rise = s.up ? (s.note ? 36 : 20) : s.lean ? 9 : -4;
        s.el.style.transform = `translate(${px(lx + s.lean * 8)}px, ${px(ly - rise)}px)${s.lean < 0 ? ' translateX(-100%)' : ''}`;
        for (const [n, v] of [['x1', s.x], ['y1', s.y], ['x2', lx], ['y2', ly]]) s.line.setAttribute(n, v.toFixed(2));
        s.dot.setAttribute('cx', s.x.toFixed(2)); s.dot.setAttribute('cy', s.y.toFixed(2));
        s.el.style.opacity = s.line.style.opacity = s.dot.style.opacity = s.a * s.a * (3 - 2 * s.a);
      }
      return busy;
    },
  };
}

// Down the page (or along it, for names in a row), but two labels trade places only when their parts are clearly out of order.
function inOrder(list, along) {
  list.sort((a, b) => (a.held.ord ?? 1e6) - (b.held.ord ?? 1e6) || a[along] - b[along]);
  for (let pass = list.length; pass--;) for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1], list[i]], ease = a.held.ord == null || b.held.ord == null ? 0 : along === 'x' ? 60 : 18;
    if (b[along] < a[along] - ease) { list[i - 1] = b; list[i] = a; }
  }
  list.forEach((m, i) => { m.held.ord = i; });
}

// Two columns, one each side of the model, no label on top of another.
export function columns(list, { left, right, foot, reach, hug = false, line = (m) => (m.note ? 40 : 26), wide }) {
  for (const side of [-1, 1]) {
    const col = list.filter((m) => m.side === side); if (!col.length) continue;
    const reachOut = typeof reach === 'function' ? reach(side, col) : side < 0 ? Math.min(...col.map((m) => m.x)) - reach : Math.max(...col.map((m) => m.x)) + reach;
    const edge = hug ? (side < 0 ? left : right) : reachOut; let last = -1e9, tall = 0;
    for (const m of col) { m.lx = side < 0 ? Math.max(edge, left + wide(m) + 10) : Math.min(edge, right - wide(m) - 10); m.ly = Math.max(m.y, last + tall); last = m.ly; tall = line(m); }
    let lim = foot; for (let i = col.length - 1; i >= 0; i--) { col[i].ly = Math.min(col[i].ly, lim); lim = col[i].ly - (i ? line(col[i - 1]) : 0); }
  }
}
