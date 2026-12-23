// Reads a file written by models/pack.py into geometries, in metres, turned from z up to y up. T holds the constructors of
// whichever three.js the page has: fly.html carries its own.
const CREASE = Math.cos(33 * Math.PI / 180);

export async function unpack(T, url, unit, turn = true) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`${url}: ${reply.status}`);
  const file = await reply.arrayBuffer(), size = new DataView(file).getUint32(0, true), body = 4 + size;
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))), out = {};
  for (const [name, [at, points, triAt, indices, step]] of Object.entries(head)) {
    const p = new Int16Array(file, body + at, points * 3), t = new Uint16Array(file, body + triAt, indices);
    const v = new Float32Array(points * 3);
    for (let i = 0; i < points; i++) {
      const x = p[3 * i] * step[0] * unit, y = p[3 * i + 1] * step[1] * unit, z = p[3 * i + 2] * step[2] * unit;
      v[3 * i] = x; v[3 * i + 1] = turn ? z : y; v[3 * i + 2] = turn ? -y : z;
    }
    out[name] = creased(T, v, solid(v, t));
  }
  return out;
}

// Slivers that packing flattened to nothing have no direction to face, and one bad normal blacks out the bloom
function solid(v, t) {
  return t.filter((_, i) => {
    const f = i - i % 3, [a, b, c] = [t[f] * 3, t[f + 1] * 3, t[f + 2] * 3];
    const e = [v[b] - v[a], v[b + 1] - v[a + 1], v[b + 2] - v[a + 2]], g = [v[c] - v[a], v[c + 1] - v[a + 1], v[c + 2] - v[a + 2]];
    return Math.hypot(e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]) > 1e-10;
  });
}

// Smooth across gentle bends and crisp at real edges
function creased(T, v, t) {
  const n = t.length / 3, face = new Float32Array(n * 3), area = new Float32Array(n), around = Array.from({ length: v.length / 3 }, () => []);
  for (let f = 0; f < n; f++) {
    const [a, b, c] = [t[3 * f] * 3, t[3 * f + 1] * 3, t[3 * f + 2] * 3];
    const e = [v[b] - v[a], v[b + 1] - v[a + 1], v[b + 2] - v[a + 2]], g = [v[c] - v[a], v[c + 1] - v[a + 1], v[c + 2] - v[a + 2]];
    const m = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = Math.hypot(...m) || 1;
    area[f] = l;
    for (let k = 0; k < 3; k++) { face[3 * f + k] = m[k] / l; around[t[3 * f + k]].push(f); }
  }
  const pos = new Float32Array(t.length * 3), nor = new Float32Array(t.length * 3);
  for (let i = 0; i < t.length; i++) {
    const f = Math.floor(i / 3), p = t[i];
    let x = 0, y = 0, z = 0;
    for (const g of around[p]) {
      if (face[3 * g] * face[3 * f] + face[3 * g + 1] * face[3 * f + 1] + face[3 * g + 2] * face[3 * f + 2] < CREASE) continue;
      x += face[3 * g] * area[g]; y += face[3 * g + 1] * area[g]; z += face[3 * g + 2] * area[g];
    }
    const l = Math.hypot(x, y, z) || 1;
    pos.set([v[3 * p], v[3 * p + 1], v[3 * p + 2]], 3 * i); nor.set([x / l, y / l, z / l], 3 * i);
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
  return out;
}
