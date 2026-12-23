"""Pack a folder of STL files, one a part, into the one file the page loads.

    pip install numpy fast-simplification
    python3 pack.py <folder of STL files> <name>.bin

File: uint32 header length, JSON header, then for each part int16 positions and uint16 triangles.
Header entry: [positions at, vertices, triangles at, indices, [x, y, z step]]. A step a part and an
axis, because a tube frame is 3.6 m long and its walls are millimetres.
"""
import glob, json, os, struct, sys
import numpy as np
import fast_simplification as fs

# triangles for the parts that need fewer than they were exported with
TARGET = {'e_drum': 5000, 'e_header_l': 2400, 'e_header_r': 2400, 'e_gearbox': 5200, 'e_shroud': 2600, 'e_fan': 2600, 'e_flywheel': 2400, 'k_frame': 9000, 'n_frame': 7000, 'p_nose_frame': 4200, 'lift_rotor': 4200, 'e_head': 1800,
          'e_barrel': 2600, 'cell_case': 3400, 'e_drum': 2600, 'e_generator': 1500, 'k_front_arm': 1600, 'p_leg': 1500,
          # the cabin of the 2099 car
          'n_grip': 1800, 'n_floor': 9000, 'n_hoses': 6500, 'n_pipes': 3200, 'n_cushion': 5200, 'n_bottle': 1600, 'n_bar': 1500, 'n_back': 5200, 'n_head': 2600, 'n_over_handle': 1500,
          'n_pan': 1600, 'n_loom_a': 5200, 'n_loom_b': 2200, 'n_arm': 1800, 'n_pedal': 2600, 'n_bottle_fit': 1800, 'n_dial': 760, 'n_buckle': 1800, 'n_bezel_l': 2000, 'n_bezel_r': 2000, 'n_bezel_c': 1900,
          'n_bezel_s': 1500, 'n_bulk_box': 4200, 'n_column': 2000, 'n_hinge': 2400, 'n_boot': 1500, 'n_seat_strut': 1600, 'n_knob': 700, 'n_door_pad': 3000, 'n_door_fit': 2200, 'n_door': 2400, 'n_ring': 2600,
          # the cabin of K's car
          'u_head': 6000, 'u_wing': 7000, 'u_thigh': 5600, 'u_back': 4200, 'u_cushion': 4600, 'u_rest': 3000, 'u_pedal': 3000, 'u_loom': 6000, 'u_cord': 1600, 'u_bulk_fit': 2600,
          'u_head_l': 2400, 'u_hump': 3600, 'u_palm': 2400, 'u_gaiter': 2600, 'u_yoke': 1600, 'u_knob': 500, 'u_toggle': 420, 'u_tab_keys': 2000, 'u_screws': 1100, 'u_over_fit': 1600}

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
    # a blade or a drilled wall can stall the first pass, so press harder until it gives
    for agg in (7, 9, 11, 13):
        w, g = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_count=target, agg=agg)
        if len(g) <= target * 1.25:
            break
    return w.astype(float), g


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
