"""Pack a pen's STL files into the one file the page loads.

    pip install numpy fast-simplification
    python3 pack.py <folder of STL files> <pen>.bin

One STL a part, in mm, x along the pen, named as in the pen's folder here. For the piston filler, knob
and spindle are one part in the model. They are exported apart, so that the page can cut the knob open
and leave the spindle whole.

File: uint32 header length, JSON header, then for each part int16 positions (1/scale mm) and uint16
triangles. Header entry: [positions at, vertices, triangles at, indices].
"""
import glob, json, os, struct, sys
import numpy as np
import fast_simplification as fs

SCALE = 220   # steps a millimetre; a pen longer than 146 mm gets fewer, so that it still fits an int16
BENDS = {'sac': 760, 'bar': 300, 'shutter': 1200}   # triangles for parts the page bends, before they are cut into short lengths
LIMIT = 245000   # bytes a pen
FINE = {'collector': 8500}   # its fins need more than their share
def weld(points, faces):
    u, inv = np.unique(points, axis=0, return_inverse=True)
    f = inv.reshape(-1)[faces]
    return u, f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]


def load(path):
    raw = open(path, 'rb').read()
    n = struct.unpack('<I', raw[80:84])[0]
    rec = np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')])
    v = np.frombuffer(raw[84:], rec, count=n)['v'].astype(float)
    u, f = weld(np.round(v * 1000).astype(np.int64).reshape(-1, 3), np.arange(n * 3).reshape(-1, 3))
    return u / 1000, f


def slice_long(v, f, step):
    # a part that the page bends needs corners along its length: cut its triangles into slabs along x
    v, out, new = [tuple(p) for p in v], [], {}
    lo, hi = min(p[0] for p in v), max(p[0] for p in v)
    cuts = list(np.arange(lo + step * 0.53, hi - step * 0.3, step))

    def on_edge(a, b, n):
        k = (min(a, b), max(a, b), n)
        if k not in new:
            p, q = v[k[0]], v[k[1]]
            t = (cuts[n] - p[0]) / (q[0] - p[0])
            new[k] = len(v)
            v.append(tuple(m + (o - m) * t for m, o in zip(p, q)))
        return new[k]

    slab = [sum(p[0] >= c for c in cuts) for p in v]
    for t in f:
        rings = {n: [] for n in range(min(slab[i] for i in t), max(slab[i] for i in t) + 1)}
        for a, b in zip(t, (t[1], t[2], t[0])):
            rings[slab[a]].append(a)
            up = slab[b] > slab[a]
            for n in range(slab[a], slab[b]) if up else range(slab[a] - 1, slab[b] - 1, -1):
                m = on_edge(a, b, n)
                rings[n].append(m)
                rings[n + 1].append(m)
        for r in rings.values():
            out += [(r[0], r[i], r[i + 1]) for i in range(1, len(r) - 1)]
    return np.array(v), np.array(out)


def closed(f):
    # every edge is used by two triangles, once each way
    e = f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2).astype(np.int64)
    n = f.max() + 1
    there, back = np.sort(e[:, 0] * n + e[:, 1]), np.sort(e[:, 1] * n + e[:, 0])
    return (np.diff(there) > 0).all() and (there == back).all()


def share(counts, budget):
    # finely curved parts (threads, springs) get more, but not in proportion
    want = {k: n ** 0.62 for k, n in counts.items()}
    k = budget / sum(want.values())
    for _ in range(20):
        got = {i: min(counts[i], max(300, w * k)) for i, w in want.items()}
        k *= budget / sum(got.values())
    return {i: min(counts[i], FINE.get(i, int(n))) for i, n in got.items()}


def main(folder, out):
    parts = {os.path.basename(p)[:-4]: load(p) for p in sorted(glob.glob(f'{folder}/*.stl'))}
    budget = 26000
    while len(data := pack(parts, share({k: len(f) for k, (v, f) in parts.items()}, budget), out)) > LIMIT:
        budget *= 0.92
    open(out, 'wb').write(data)


def pack(parts, targets, out):
    head, blob, scale = {}, b'', min(SCALE, int(32000 / max(np.abs(v).max() for v, f in parts.values())))
    for name, (v, f) in parts.items():
        # now and then thinning pinches a fine edge shut; a slightly different target gets past it
        for nudge in (1, 1.06, 0.94, 1.13, 0.88, 1.25, 1.5):
            target, u, g = int(BENDS.get(name, targets[name]) * nudge), v, f
            if len(f) > target * 1.05:
                u, g = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_count=target)
            if name in BENDS:
                u, g = slice_long(np.asarray(u, float), g, 4)
            u, g = weld(np.round(np.asarray(u, float) * scale).astype(np.int64), g)
            if closed(g):
                break
        else:
            sys.exit(f'{out}: {name} is not closed, so its cut face would not fill')
        f = g
        head[name] = [len(blob), len(u), len(blob) + len(u) * 6, int(f.size)]
        blob += u.astype('<i2').tobytes() + f.astype('<u2').tobytes()
    h = json.dumps({'scale': scale, 'parts': head}, separators=(',', ':')).encode()
    h += b' ' * (-(4 + len(h)) % 4)
    return struct.pack('<I', len(h)) + h + blob


if __name__ == '__main__':
    main(*sys.argv[1:3])
