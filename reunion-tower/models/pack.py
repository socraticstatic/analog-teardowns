"""Pack a folder of STL files, one a part, into the one file the page loads.

    pip install numpy fast-simplification
    python3 pack.py <folder of STL files> <name>.bin

File: uint32 header length, JSON header, then for each part int16 positions and uint16 triangles.
Header entry: [positions at, vertices, triangles at, indices, [x, y, z step]]. A step a part and an
axis, because a shaft is 160 m tall and its wall is 35 cm thick.
"""
import glob, json, os, struct, sys
import numpy as np
import fast_simplification as fs

# triangles for the parts that need fewer than they were exported with
TARGET = {'roof': 9000, 'tread': 110, 'bulb_1978': 2600, 'cap_1978': 2600, 'pixel': 260, 'strut_end': 2400, 'sheave': 3200,
          'guard': 3600, 'chair': 200, 'table': 260, 'pier': 60, 'glass': 800, 'gasket': 700, 'optic': 1600, 'hub': 2200}

def load(path):
    raw = open(path, 'rb').read()
    n = struct.unpack('<I', raw[80:84])[0]
    rec = np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')])
    v = np.frombuffer(raw[84:], rec, count=n)['v'].astype(float).reshape(-1, 3)
    u, inv = np.unique(np.round(v, 3), axis=0, return_inverse=True)
    f = inv.reshape(-1, 3)
    return u, f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]


def reduce(v, f, target):
    if not target or len(f) <= target:
        return v, f
    v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_count=target, agg=7)
    return v.astype(float), f


head, blob = {}, b''
folder, out = sys.argv[1:3]
for path in sorted(glob.glob(os.path.join(folder, '*.stl'))):
    name = os.path.basename(path)[:-4]
    v, full = load(path)
    v, f = reduce(v, full, TARGET.get(name))
    step = np.maximum(np.abs(v).max(0), 1e-6) / 32000
    assert len(v) < 65536, name
    a, at = np.round(v / step).astype('<i2').tobytes(), len(blob)
    blob += a + b'\0' * (-len(a) % 4)
    t, tri = len(blob), f.astype('<u2').tobytes()
    blob += tri + b'\0' * (-len(tri) % 4)
    head[name] = [at, len(v), t, f.size, [round(float(s), 9) for s in step]]
    print(f'{name:16s} {len(full):6d} to {len(f):5d} triangles')
h = json.dumps(head, separators=(',', ':')).encode()
h += b' ' * (-len(h) % 4)
open(out, 'wb').write(struct.pack('<I', len(h)) + h + blob)
print(out, 4 + len(h) + len(blob), 'bytes')
