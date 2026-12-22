// How the parts move, as plain numbers: metres and radians, x forward, y up, z to the car's right. No drawing here, so the tests can read it.
export const RAD = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- the 1982 car
// A front wheel hangs on two parallel links. They swing a quarter turn, so the wheel goes 258 mm in and 258 mm up without tilting.
export const LINK = 0.258, LINK_PIVOTS = [[0.375, 0.655], [0.475, 0.700]];   // height, distance from the middle
export const legShift = (turn) => ({ inward: LINK * (1 - Math.cos(turn)), up: LINK * Math.sin(turn) });
// A rear wheel hangs on a trailing arm
export const REAR_82 = { pivot: [-0.79, 0.377], hub: [-1.098, 0.307], up: 25.6 * RAD };
export const DOOR_82 = { pivot: [1.049, 0.65], open: 1.05, body: [0.72, 0.42], door: [0.899, 0.665] };

// ---------- K's car
export const FORK = { pivot: [-1.04, 0.566], hub: [-1.533, 0.355], up: 25.2 * RAD, body: [-1.25, 0.945], lug: [-1.3, 0.47] };
export const DOOR_K = { pivot: [0.987, 0.778], open: 1.25, body: [0.66, 0.55], door: [0.847, 0.79] };

// ---------- the 2099 car
export const DOOR_99 = { open: 0.9774 };

// a point turned about a pivot in the plane of the car's side: a positive turn lifts what lies behind the pivot
export function turned([x, y], [px, py], turn) {
  const c = Math.cos(turn), s = Math.sin(turn), dx = x - px, dy = y - py;
  return [px + dx * c + dy * s, py - dx * s + dy * c];
}
export const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// A gas strut: a cylinder and a rod that slide in one another. Shut at 280 mm, and the rod leaves the cylinder at 482 mm.
export const STRUT = { shut: 0.28, out: 0.482 };

// ---------- the flat four. Bore 85.5 mm, stroke 69 mm, 137 mm rods.
export const CRANK = 0.0345, ROD = 0.137, BORE = 0.0855;
// along the crank, which side the cylinder is on (1 is left), and which way its throw points
export const CYLINDERS = [{ x: 0.075, side: 1, pin: 1 }, { x: 0.037, side: -1, pin: -1 }, { x: -0.037, side: 1, pin: -1 }, { x: -0.075, side: -1, pin: 1 }];
export function cylinder({ side, pin }, turn) {
  const out = side * pin * CRANK * Math.cos(turn), high = pin * CRANK * Math.sin(turn);   // the crank pin: outward along its own cylinder, and up
  return { out, high, piston: out + Math.sqrt(ROD * ROD - high * high), tilt: Math.asin(high / ROD) };
}
export const displacement = 4 * Math.PI / 4 * BORE ** 2 * CRANK * 2;

// ---------- the flight from the driver's seat: straight up off the pad, then along the avenue and up between the towers
export const FLIGHT = { up: 96, along: 430, clear: 17 };   // metres; clear is half the width kept free of towers
export const flight = (v) => ({ y: 9 * smooth(0.04, 0.26, v) + (FLIGHT.up - 9) * smooth(0.2, 1, v), x: FLIGHT.along * smooth(0.14, 1.06, v) , lift: smooth(0, 0.2, v) });
