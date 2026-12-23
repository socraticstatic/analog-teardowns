// What the cabins share: how a surface looks up close, and how a part from models/*.bin is set in its place.
// cabin99.js and cabin49.js build with it. Like them it imports nothing, and takes the constructors it needs as T.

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
  matte: { size: 0.0016, high: 'float high = .0002 * n3(vPiece * 620.);', tone: 'float w = n3(vPiece * 7.) * .5 + n3(vPiece * 41.) * .3 + n3(vPiece * 190.) * .2, q = n3(vPiece * vec3(260., 38., 260.)); diffuseColor.rgb *= mix(.7, 1.16, smoothstep(.2, .8, w)) * (1. + .5 * smoothstep(.8, .92, q)); worn = .2 * (w - .5);' },
  hide: { size: 0.0014, high: 'float high = .00022 * n3(vPiece * 640.) + .0003 * n3(vPiece * 90.);', tone: 'float w = n3(vPiece * 11.) * .45 + n3(vPiece * 39.) * .35 + n3(vPiece * 150.) * .2; diffuseColor.rgb *= mix(.7, 1.14, smoothstep(.25, .75, w)); worn = -.12 * smoothstep(.45, .75, w);' },
  metal: { size: 0.0014, high: 'float high = .00012 * n3(vPiece * vec3(60., 900., 900.));', tone: 'float w = n3(vPiece * 14.), q = n3(vPiece * 55.); diffuseColor.rgb *= mix(.68, 1.12, w) * mix(.85, 1.05, q); worn = .22 * (w - .5);' },
  worn: { size: 0.0018, high: 'float high = .0002 * n3(vPiece * 500.);', tone: 'float w = n3(vPiece * 5.) * .3 + n3(vPiece * 31.) * .3 + n3(vPiece * 150.) * .4, q = n3(vPiece * vec3(30., 30., 420.)); diffuseColor.rgb *= mix(.66, 1.14, smoothstep(.25, .72, w)) * mix(.88, 1.04, q); worn = .3 * (.5 - w);' },
  web: { size: 0.0016, high: 'float high = .0003 * sin(vPiece.x * 2400.) * sin(vPiece.z * 2400.);', tone: 'diffuseColor.rgb *= mix(.7, 1.1, n3(vPiece * 30.));' },
  black: { size: 0.001, high: 'float high = .0001 * n3(vPiece * 900.);', tone: 'diffuseColor.rgb *= mix(.75, 1.25, n3(vPiece * 24.));' },
};
export function surfaced(m, kind) {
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
  m.customProgramCacheKey = () => `cabin ${kind}`;
  return m;
}

const DEG = Math.PI / 180;
// Parts are in millimetres, x forward, y left, z up. The page is in metres, x forward, y up, z right.
export const at3 = ([x, y, z]) => [x / 1000, z / 1000, -y / 1000];

// M: the materials by name. FACE: which way a panel points, and which way its top is. plain: the materials that need a picture's place on them
export function workshop(T, P, M, FACE, label) {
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
  // a part with a middle of its own, turned: axes says where its x, y and z point, in the car's own directions
  const stand = (g, part, m, at, axes) => {
    const { position: p, normal: n } = P[part].attributes, a = at3(at), [i, j, k] = axes.map(([x, y, z]) => [x, z, -y]), q = new Float32Array(p.count * 3), w = new Float32Array(p.count * 3);
    for (let v = 0; v < q.length; v += 3) for (let c = 0; c < 3; c++) {
      q[v + c] = a[c] + p.array[v] * i[c] + p.array[v + 1] * k[c] - p.array[v + 2] * j[c];
      w[v + c] = n.array[v] * i[c] + n.array[v + 1] * k[c] - n.array[v + 2] * j[c];
    }
    add(g, m, q, w);
  };
  const finish = () => {
    // one mesh for each material of each group
    for (const [name, m, list] of bins.values()) {
      const n = list.reduce((s, [p]) => s + p.length, 0), pos = new Float32Array(n), nor = new Float32Array(n), uv = m === 'art' || m === 'screen' ? new Float32Array(n / 3 * 2) : null;
      let i = 0; for (const [p, q, t] of list) { pos.set(p, i); nor.set(q, i); if (uv) uv.set(t, i / 3 * 2); i += p.length; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      const o = new T.Mesh(g, M[m]); o.name = `${label} ${name} ${m}`; o.castShadow = o.receiveShadow = m !== 'art'; group(name).add(o);
    }
  };
  return { root, groups, group, put, fix, card, stand, finish };
}
