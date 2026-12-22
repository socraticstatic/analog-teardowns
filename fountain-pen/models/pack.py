"""Pack the piston filler's STL files into the one file the page loads.

    pip install numpy fast-simplification
    python3 pack.py <folder of STL files> piston-1929.bin

The STLs are nib, feed, socket, barrel, sleeve, rod, seal, guide, knob and spindle, in mm, x along
the pen. Knob and spindle are one part in the model. They are exported apart here, so that the page
can cut the knob open and leave the spindle whole.

File: uint32 header length, JSON header, then for each part int16 positions (1/250 mm) and uint16
triangles. Header entry: [positions at, vertices, triangles at, indices].
"""
import json, struct, sys
import numpy as np
import fast_simplification as fs

SCALE = 250
TRIANGLES = {'nib': 2200, 'feed': 1700, 'socket': 500, 'barrel': 8200, 'sleeve': 600, 'rod': 2200,
             'seal': 500, 'guide': 4800, 'knob': 3400, 'spindle': 1800}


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


def main(folder, out):
    head, blob = {}, b''
    for name, target in TRIANGLES.items():
        v, f = load(f'{folder}/{name}.stl')
        if len(f) > target * 1.05:
            v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_count=target)
        u, f = weld(np.round(np.asarray(v, float) * SCALE).astype(np.int64), f)
        edges = np.sort(f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), axis=1)
        if (np.unique(edges, axis=0, return_counts=True)[1] != 2).any():
            sys.exit(f'{name} is not closed, so its cut face would not fill')
        head[name] = [len(blob), len(u), len(blob) + len(u) * 6, int(f.size)]
        blob += u.astype('<i2').tobytes() + f.astype('<u2').tobytes()
    h = json.dumps({'scale': SCALE, 'parts': head}, separators=(',', ':')).encode()
    h += b' ' * (-(4 + len(h)) % 4)
    open(out, 'wb').write(struct.pack('<I', len(h)) + h + blob)


if __name__ == '__main__':
    main(*sys.argv[1:3])
