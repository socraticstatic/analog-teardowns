// The three cars: the traced bodies from bodies/, the new parts from models/, and the poses that move them.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three-0.160/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three-0.160/libs/meshopt_decoder.module.js';
import { cabin99 } from './cabin99.js';
import { load } from './models.js';
import { CYLINDERS, DOOR_82, DOOR_99, DOOR_K, FORK, LINK, LINK_PIVOTS, REAR_82, clamp, cylinder, legShift, smooth, turned } from './motion.js';

const { Group, Mesh, Vector3 } = THREE, X = new Vector3(1, 0, 0);
export const CARS = ['1982', 'k', '2099'];
const FAN = { '1982': [[0.6, 0.196, 0.3], [0.6, 0.196, -0.3], [-0.13, 0.196, 0.3], [-0.13, 0.196, -0.3], [-1.85, 0.226, 0.3], [-1.85, 0.226, -0.3]], k: [[0.92, 0.232, 0.33], [0.92, 0.232, -0.33]], 2099: [[-1.22, 0.34, 0.34], [-1.22, 0.34, -0.34], [-1.8, 0.4, 0.34], [-1.8, 0.4, -0.34]] };

// Taken apart: how far each piece goes, in metres, and when it leaves and arrives along the slider
const APART = {
  1982: { canopy: [0, 1.75, 0, 0, 0.5], roof: [0, 2.2, 0, 0, 0.45], door_l: [0, 0.15, -1.05, 0.05, 0.55], door_r: [0, 0.15, 1.05, 0.05, 0.55], hull: [0, 1.3, 0, 0.2, 0.8], cabin: [0, 0.62, 0, 0.35, 0.95], nose: [1.0, 0.75, 0, 0.15, 0.7], pod_l: [0.35, 0.75, -0.5, 0.15, 0.7], pod_r: [0.35, 0.75, 0.5, 0.15, 0.7], cover_l: [0.35, 0.75, -0.5, 0.15, 0.7], cover_r: [0.35, 0.75, 0.5, 0.15, 0.7], front: [0.3, 0, 0, 0.5, 1], engine: [-0.35, 0, 0, 0.5, 1], fans: [0, -0.16, 0, 0.6, 1], rear: [0, 0, 0, 0.6, 1], struts: [0, 0.15, 0, 0.05, 0.55] },
  k: { k_body: [0, 1.45, 0, 0.1, 0.75], k_glass: [0, 2.0, 0, 0, 0.6], k_glassLow: [0, 1.45, 0, 0.1, 0.75], k_door: [0, 0.35, -0.95, 0.05, 0.55], pilotfish: [0, 2.05, 0, 0, 0.5], tub: [0, 0.72, 0, 0.3, 0.95], dock: [0, 0.42, 0, 0.4, 1], cells: [-0.4, 0, 0, 0.5, 1], arms: [0.35, 0, 0, 0.5, 1], fans: [0, -0.12, 0, 0.6, 1], hinge: [0, 0.35, -0.35, 0.05, 0.55] },
  2099: { cabin: [0, 1.35, 0, 0.05, 0.7], door_l: [0, 1.35, -0.75, 0, 0.6], door_r: [0, 1.35, 0.75, 0, 0.6], interior: [0, 0.6, 0, 0.25, 0.9], tail: [-0.75, 0.95, 0, 0.15, 0.8], nose: [0.7, 0.25, 0, 0.2, 0.8], pods: [0.35, 0, 0, 0.3, 0.9], underside: [0, -0.14, 0, 0.4, 1], cells: [-0.4, 0, 0, 0.5, 1], mounts: [0.1, 0, 0, 0.4, 1] },
};

// The 2019 cabin, from a color photograph that looks down into the car in Seattle
// (https://commons.wikimedia.org/wiki/File:Blade_Runner_Spinner_car_at_the_SFM.jpg). The room is lit purple, so only how
// light each piece is was taken from it, and the hue is left gray. Keyed by the color the model gives each piece.
const SEAT = '#3e3e3e', DASH = '#444444', HEAD = '#606060', STEEL = '#737373', BACK = '#1e1e1e', FLOOR = '#494949';
const CABIN_2019 = { '#1a1b1e': FLOOR, '#4a3826': SEAT, '#2a2018': SEAT, '#08090a': BACK, '#0b0c0e': DASH, '#0a1120': HEAD, '#05080a': HEAD, '#9aa0a6': STEEL, '#101214': DASH, '#2a2d31': STEEL, '#3b434f': STEEL };

// The 2099 car, from a production still of one parked with its doors open
// (https://galeriemagazine.com/designing-blade-runner-2099s-faded-glory/). The set is dim and lit amber, so the hue of the body
// is left gray, and its shades are lifted together until the pale stone wall behind the car reads as pale stone (fivefold, in light); the seats sit under the white light of the cabin and keep theirs. Keyed by material name.
const STILL_2099 = [[/^(armor|paint|zincLow)/, '#525252'], [/^(machinery|gasket|trim|zinc fins|cast)/, '#3f3f3f'], [/^(steel|wheel steel)/, '#676767'], [/^seat cloth/, '#583f2c'], [/^cabin (pad|overhead|pedal)/, '#1e1e1e'], [/^zinc2099/, '#666666']];
const still2099 = (name) => STILL_2099.find(([what]) => what.test(name))?.[1];

export async function build() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [P, P99, ...bodies] = await Promise.all([load('models/parts.bin', 0.001), load('models/cabin99.bin', 0.001), ...CARS.map((c) => loader.loadAsync(`bodies/${c}.glb`))]);
  const metal = (color, roughness, metalness, more) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.9, ...more });
  // The shapes in this file were worked out to fit, not copied. A color is either sampled from a photograph, and says which,
  // or an estimate. ../sources.html#spinner lists both.
  const strip = (m, color) => { m.map = m.normalMap = m.emissiveMap = m.metalnessMap = m.roughnessMap = m.aoMap = null; m.vertexColors = false; m.color.set(color); m.emissive.set('#000'); m.roughness = 0.95; m.metalness = 0; m.envMapIntensity = 0.45; };
  const M = {
    // Estimates. No photograph shows these parts, so each wears the usual color of what it would be made of; the console,
    // the overhead panel and the armrests of K's car follow the dash and the headrest sampled beside them.
    frame: metal('#3b3f42', 0.6, 0.3), steel: metal('#6d7073', 0.5, 0.45), alu: metal('#a3a5a4', 0.45, 0.45), ss: metal('#8f8c86', 0.4, 0.55), cast: metal('#4a4d4b', 0.7, 0.2), iron: metal('#46484a', 0.6, 0.35),
    copper: metal('#9a6440', 0.4, 0.6), carbon: metal('#242628', 0.5, 0.1), shell: metal('#5f6459', 0.8, 0), pad: metal('#2b2c2a', 0.85, 0), hide: metal('#4b4c39', 0.75, 0), web: metal('#8a7b5c', 0.9, 0),
    cream: metal('#b5ad97', 0.7, 0), glow: metal('#cfd8c8', 0.5, 0, { emissive: '#8fa58c', emissiveIntensity: 0.35 }), amber: metal('#d08a35', 0.5, 0, { emissive: '#c9781c', emissiveIntensity: 0.5 }),
    // K's cabin, through the windscreen of the car in the Petersen museum: seats, dash and headrest, sampled
    kSeat: metal('#7d7f70', 0.5, 0.25), kDash: metal('#5f6459', 0.8, 0), kHead: metal('#4b4c39', 0.75, 0),
    live: metal('#e040fb', 0.4, 0.4, { emissive: '#e040fb', emissiveIntensity: 0.12 }),   // magenta marks the part that moves
  };
  // The engine wears the shades of three photographs of Volkswagen flat fours, none of them this car's own:
  // one cut open in a museum (crankcase, cylinders, heads, pistons, pulley), one standing bare (fan housing, belt, rocker
  // covers, exhaust pipes, carburettor), and one connecting rod. The black paint mirrors the sky, so only its lightness
  // was taken. ../sources.html#spinner has all three. The crank, the flywheel, the gearbox, the fan, the generator and the drums are estimates.
  const FOUR = {
    mag: metal('#c5c2b8', 0.6, 0.1), barrel: metal('#302a28', 0.8, 0.1), head: metal('#827869', 0.6, 0.15), piston: metal('#807a74', 0.45, 0.25),
    pulley: metal('#2b282f', 0.35, 0), rod: metal('#545c60', 0.55, 0.25), housing: metal('#4d4d4d', 0.4, 0), cover: metal('#3a3a3a', 0.35, 0), rubber: metal('#393a3c', 0.85, 0),
    pipe: metal('#9a958e', 0.7, 0.05), carb: metal('#625c62', 0.55, 0.15),
  };
  const mesh = (name, material, parent, { at, mirror, scale } = {}) => {
    const m = new Mesh(P[name], mirror ? twin(material) : material);
    if (!P[name]) throw new Error(`no part named ${name}`);
    if (at) m.position.set(...at); if (scale) m.scale.setScalar(scale); if (mirror) m.scale.z = -1;
    m.castShadow = m.receiveShadow = true; m.name = name; parent.add(m); return m;
  };
  const twin = (m) => m;   // three.js flips the winding itself for a mirrored mesh
  const group = (parent, at) => { const g = new Group(); if (at) g.position.set(...at); parent.add(g); return g; };
  const skins = [], cars = {}, KS = [0.92, 0.88, 0.53];

  CARS.forEach((id, n) => {
    const root = new Group(), G = {}, body = new Group(), gear = new Group(), seen = new Map();
    root.add(body, gear); root.name = id;
    for (const c of [...bodies[n].scene.children[0].children]) {
      const shell = new Group(); shell.add(c); body.add(shell); G[c.name] = shell; shell.userData.inner = c;
      c.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        if (!seen.has(o.material)) {
          const m = o.material; seen.set(m, m); m.envMapIntensity = 1.15;
          // The first car's blue is brought to the shade of the one hanging in Seattle, sampled from a photograph: #2e4e74 in the light.
          if (id === '1982' && !m.transparent && (m.map || m.color.b > 0.3)) m.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(1.), vec3(.8, .82, .37), smoothstep(.08, .2, diffuseColor.b - diffuseColor.g));'); };
          // The third car wears STILL_2099, and the second car's cabin the shade seen through its windscreen; its
          // sticks and screen housings are an estimate, after the headrest. Glass, lamps and the redrawn screens keep theirs.
          if (id === '2099' ? !/glass|lamp|lens|screens|keypad|tablet|line/.test(m.name) : /^k_(cockpit|interior|stick|tub)/.test(c.name) && /^(material|Palette)/.test(m.name)) strip(m, id === '2099' ? still2099(m.name) ?? '#525252' : /^k_(tub|interior)/.test(c.name) ? '#20211c' : '#4b4c39');
          // K's car wears the shade of the one in the Petersen museum, sampled from a photograph: door #4f4d3d, arm #63614c.
          else if (id === 'k' && /^material/.test(m.name) && !m.transparent) m.color.setRGB(...KS);
          m.userData = { opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite, side: m.side };
          if (m.transparent) o.castShadow = false;
        }
      });
    }
    // what is inside the cabin has materials of its own, so that it can stay solid while the body fades
    // the first car's cabin wears CABIN_2019; its glass, screens and lit buttons keep theirs, and small buttons wear an estimate, as the model came
    const fittings = [], own = new Map();
    for (const k of Object.keys(G)) if (/^(cabin|interior|k_(cockpit|stick).*)$/.test(k) && !(id === '2099' && k === 'cabin')) G[k].traverse((o) => {
      if (!o.isMesh) return; const m = o.material; if (!own.has(m)) { const c = m.clone(); c.userData = { ...m.userData }; own.set(m, c); fittings.push(c); if (id === '1982' && c.emissive && !c.transparent && !(c.map?.image.width >= 1024) && c.emissive.r + c.emissive.g + c.emissive.b === 0) strip(c, CABIN_2019[`#${c.color.getHexString()}`] ?? c.color.clone()); } o.material = own.get(m);
    });
    cars[id] = { id, root, body, gear, G, materials: [...seen.keys()], fittings, pieces: [], apart: APART[id], home: new Map() };
    skins.push(...seen.keys());
  });

  // ---------- shared pieces
  // a new piece of the cabin, in a material that fades and is cut like the rest of that car
  const fitting = (car) => {
    const made = new Map();
    return (m) => { if (!made.has(m)) { const c = m.clone(); c.userData = { opacity: 1, transparent: false, depthWrite: true, side: c.side }; made.set(m, c); car.fittings.push(c); } return made.get(m); };
  };
  const fans = (car, scale = 1) => {
    const g = car.G.fans = group(car.gear); car.rotors = [];
    for (const at of FAN[car.id]) { mesh('lift_duct', M.carbon, g, { at, scale }); car.rotors.push(mesh('lift_rotor', M.alu, g, { at, scale })); }
  };
  const strut = (parent, scale = 1) => {
    const a = mesh('strut_body', M.iron, parent, { scale }), b = mesh('strut_rod', M.ss, parent, { scale });
    return (from, to, z) => { const t = Math.atan2(to[1] - from[1], to[0] - from[0]); a.position.set(from[0], from[1], z); b.position.set(to[0], to[1], z); a.rotation.z = b.rotation.z = t; };
  };
  const cells = (car, x, y, z, scale = 1) => { const g = car.G.cells = group(car.gear); for (const s of [-1, 1]) { mesh('cell_case', M.cast, g, { at: [x, y, s * z], scale }); mesh('cell_core', M.copper, g, { at: [x, y, s * z], scale }); } };
  const inner = (car, name) => car.G[name]?.userData.inner;

  // ---------- 1982
  {
    const c = cars['1982'], { G, gear } = c;
    G.pan = group(gear); mesh('p_pan', M.steel, G.pan);
    G.front = group(gear); mesh('p_nose_frame', M.frame, G.front);
    G.rear = group(gear); mesh('p_rear_tube', M.frame, G.rear);
    G.struts = group(gear);
    const legs = [], arms = [], doors = [];
    for (const s of [-1, 1]) {   // -1 is the car's left
      const mirror = s > 0, set = group(G.front); if (mirror) set.scale.z = -1;
      const links = LINK_PIVOTS.map(([y, z]) => { const p = group(set, [0, y, -z]); mesh('p_link', M.live, p); return p; });
      const leg = group(set); mesh('p_leg', M.steel, leg); const hub = mesh('p_hub', M.iron, leg);
      legs.push({ s, links, leg, hub, wheel: inner(c, s < 0 ? 'wheel_fl' : 'wheel_fr'), cover: inner(c, s < 0 ? 'cover_l' : 'cover_r') });
      const swing = group(G.rear, [REAR_82.pivot[0], REAR_82.pivot[1], 0]), hold = group(swing, [-REAR_82.pivot[0], -REAR_82.pivot[1], 0]);
      mesh('p_rear_arm', M.steel, hold, { mirror }); arms.push({ swing, wheel: inner(c, s < 0 ? 'wheel_rl' : 'wheel_rr') });
      const d = inner(c, s < 0 ? 'door_l' : 'door_r'); mesh('p_bracket', M.steel, G.struts, { mirror });
      const h = group(G.struts, [DOOR_82.pivot[0], DOOR_82.pivot[1], 0]); mesh('p_hinge', M.alu, group(h, [-DOOR_82.pivot[0], -DOOR_82.pivot[1], 0]), { mirror });
      doors.push({ d, h, s, strut: strut(G.struts) });
    }
    const F = fitting(c); for (const z of [-0.43, 0.43]) { mesh('p_belt', F(M.web), G.cabin, { at: [0, 0, z] }); mesh('s_buckle', F(M.ss), G.cabin, { at: [-0.127, -0.131, z] }); }
    c.pieces.push([G.cabin, [0, 1.15, 0], 0, 1]);
    fans(c);
    c.engine = engine(mesh, group, { ...M, ...FOUR }); c.engine.root.position.set(-1.53, 0.47, 0); G.engine = group(gear); G.engine.add(c.engine.root);
    const home = new Map(legs.concat(arms).map((l) => [l.wheel, l.wheel.position.clone()]));
    c.pose = ({ lift, doors: open, spin, steer }) => {
      const fold = smooth(0.12, 0.62, lift) * Math.PI / 2, { inward, up } = legShift(fold), cover = smooth(0.55, 0.85, lift), rise = REAR_82.up * smooth(0.12, 0.62, lift);
      for (const l of legs) {
        for (const p of l.links) p.rotation.x = fold; l.leg.position.set(0, up, inward);
        l.wheel.position.copy(home.get(l.wheel)).add(new Vector3(0, up, -l.s * inward)); l.wheel.rotation.set(0, -steer * (1 - cover), -spin, 'YXZ'); l.cover.rotation.x = l.s * Math.PI / 2 * cover;
      }
      const hub = turned(REAR_82.hub, REAR_82.pivot, rise);
      for (const a of arms) { a.swing.rotation.z = -rise; a.wheel.position.copy(home.get(a.wheel)).add(new Vector3(hub[0] - REAR_82.hub[0], hub[1] - REAR_82.hub[1], 0)); a.wheel.rotation.z = -spin; }
      const t = DOOR_82.open * open, to = turned(DOOR_82.door, DOOR_82.pivot, t);
      for (const { d, h, s, strut: aim } of doors) { d.rotation.set(s * -0.12 * open, 0, -t); h.rotation.z = -t; aim(DOOR_82.body, to, s * 0.79); }
    };
  }
  // ---------- K's car
  {
    const c = cars.k, { G, gear } = c, S = G.k_body.userData.inner;
    G.tub = group(c.body); for (const k of Object.keys(G)) if (/^k_(tub|cockpit|interior|stick)/.test(k)) { G.tub.add(G[k]); delete G[k]; }
    // the cabin, piece by piece: each has a place to go when it is lifted out
    const F = fitting(c), piece = (k, to, a = 0, b = 1) => { const g = G[k] = group(G.tub); c.pieces.push([g, to, a, b]); return g; };
    const dash = piece('dash', [0.42, 0.8, 0]); mesh('k_dash', F(M.kDash), dash); mesh('k_trim', F(M.alu), dash); mesh('k_glow', F(M.glow), dash); for (const z of [-0.34, -0.45, -0.56]) mesh('k_pedal', F(M.alu), dash, { at: [0, 0, z] });
    const mid = piece('console', [0, 0.72, 0]); mesh('k_console', F(M.shell), mid); mesh('k_rest', F(M.hide), mid); mesh('k_keys', F(M.cream), mid); mesh('k_lever', F(M.ss), mid);
    const over = piece('over', [0.12, 1.2, 0]); mesh('k_over', F(M.shell), over); mesh('k_lamps', F(M.amber), over);
    for (const z of [-0.31, 0.31]) {   // two arms carry it from the front edge of the roof
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.29, 12), F(M.alu)); arm.position.set(0.115, 1.233, z); arm.rotation.z = Math.PI / 2 - 0.2; arm.castShadow = true; over.add(arm);
    }
    for (let g = -2; g <= 2; g++) for (let i = 0; i < 6; i++) mesh('k_toggle', F(M.ss), over, { at: [0.29, 1.178, -(g * 0.1375 + (i - 2.5) * 0.02)] });
    for (const [q, s] of [['l', -1], ['r', 1]]) for (const [k, parts, to] of [
      ['shell', [['s_shell', M.kSeat], ['s_post', M.ss]], [-0.1, 0.92, 0]], ['rail', [['s_rail', M.alu]], [-0.1, 0.66, 0]], ['cushion', [['s_cushion', M.kSeat]], [0.12, 1.02, 0]],
      ['head', [['s_head', M.kHead]], [-0.06, 1.14, 0]], ['belt', [['s_belt', M.web], ['s_buckle', M.ss]], [0.34, 1.12, 0]]]) {
      const g = piece(`${k}_${q}`, [to[0], to[1], s * 0.32]); for (const [part, m] of parts) mesh(part, F(m), g, { at: [0, 0, s * 0.43] });
    }
    dash.add(G.tub.getObjectByName('k_cockpit_screens')); for (const k of ['k_stickL', 'k_stickC']) mid.add(G.tub.getObjectByName(k));
    openWell(S);
    G.frame = group(gear); mesh('k_frame', M.frame, G.frame);
    const swing = group(G.frame, [...FORK.pivot, 0]), hold = group(swing, [-FORK.pivot[0], -FORK.pivot[1], 0]); mesh('k_fork', M.live, hold); mesh('k_axle', M.ss, hold);
    const legs = [-0.241, 0.241].map((z) => [z, strut(G.frame, 1.3)]);
    G.arms = group(gear); mesh('k_cross', M.frame, G.arms); mesh('k_front_arm', M.alu, G.arms); mesh('k_front_arm', M.alu, G.arms, { mirror: true });
    G.dock = group(gear); mesh('k_dock', M.alu, G.dock);
    G.hinge = group(gear); mesh('k_bracket', M.steel, G.hinge); const h = group(G.hinge, [...DOOR_K.pivot, 0]); mesh('k_hinge', M.alu, group(h, [-DOOR_K.pivot[0], -DOOR_K.pivot[1], 0])); const hold2 = strut(G.hinge);
    cells(c, -1.64, 0.82, 0.6); fans(c);
    const rear = inner(c, 'k_wheelRear'), fronts = ['k_wheelFL', 'k_wheelFR'].map((w) => inner(c, w)), door = inner(c, 'k_door'), fish = inner(c, 'pilotfish');
    const pivots = new Map([rear, ...fronts].map((w) => [w, hubbed(w)])), doorSpin = about(door, new Vector3(...DOOR_K.pivot, 0)), fishHome = fish.position.clone();
    c.pose = ({ lift, doors: open, spin, steer, scout }) => {
      const rise = FORK.up * smooth(0.15, 0.7, lift), hub = turned(FORK.hub, FORK.pivot, rise), lug = turned(FORK.lug, FORK.pivot, rise);
      swing.rotation.z = -rise; for (const [z, aim] of legs) aim(FORK.body, lug, z);
      const r = pivots.get(rear); r.position.copy(r.userData.home).add(new Vector3(hub[0] - FORK.hub[0], hub[1] - FORK.hub[1], 0)); r.rotation.z = -spin;
      for (const w of fronts) { const p = pivots.get(w); p.rotation.set(0, -steer * 0.5, -spin * 1.2, 'YXZ'); }
      const t = DOOR_K.open * open; doorSpin.rotation.z = -t; h.rotation.z = -t; hold2(DOOR_K.body, turned(DOOR_K.door, DOOR_K.pivot, t), -0.88);
      fish.position.copy(fishHome).add(new Vector3(0.3 * scout, 0.1 + 1.1 * scout, 0));
    };
  }
  // ---------- the 2099 car
  {
    const c = cars['2099'], { G, gear } = c;
    G.frame = group(gear); mesh('n_frame', M.frame, G.frame);
    G.mounts = group(gear); mesh('n_mount', M.alu, G.mounts); mesh('n_mount', M.alu, G.mounts, { mirror: true });
    // the cabin is built from parts of its own; the traced one's own is put away
    G.interior.traverse((o) => { if (o.isMesh) o.visible = false; });
    const inside = cabin99(THREE, P99); G.interior.add(inside.root);
    for (const m of inside.materials) { m.userData = { opacity: 1, transparent: m.transparent, depthWrite: true, side: m.side }; c.fittings.push(m); }
    c.pieces.push([G.interior, [0, 0.95, 0], 0, 0.7]);
    for (const [k, to] of [['dash', [0.32, 0.1, 0]], ['over', [0.05, 0.42, 0]], ['console', [0, 0.12, 0]], ['column', [0.05, 0.1, -0.16]], ['seat_l', [0, 0.2, -0.26]], ['seat_r', [0, 0.2, 0.26]], ['back', [-0.3, 0.1, 0]]]) { G[k] = inside.groups[k]; c.pieces.push([G[k], to, 0.4, 1]); }
    cells(c, -2.02, 0.86, 0.36, 0.85); fans(c, 0.76);
    const doors = [['door_l', 1], ['door_r', -1]].map(([k, s], i) => { const d = inner(c, k); bare(d); d.add(inside.doors[i]); return [d, s]; });
    c.pose = ({ doors: open }) => { for (const [d, s] of doors) d.rotation.x = s * DOOR_99.open * open; };
  }

  // ---------- one call a frame
  const cutter = new THREE.Plane(new Vector3(0, 0, 1), 2);
  return {
    cars, M, cutter,
    // ghost: 0 solid, 1 barely there. cut: how far across the car the skin is taken off, 0 to 1.
    // inside: the same for what is in the cabin, which can stay solid while the body fades
    skin(car, { ghost = 0, cut = 0, inside = ghost }) {
      const key = `${ghost.toFixed(2)}${inside.toFixed(2)}${cut > 0}`; cutter.constant = 1.36 - cut * 1.34;
      if (car.look === key) return; car.look = key;
      for (const [list, fade] of [[car.materials, ghost], [car.fittings, inside]]) for (const m of list) {
        const u = m.userData, was = m.transparent, clip = m.clippingPlanes?.length ?? 0;
        m.transparent = u.transparent || fade > 0; m.opacity = u.opacity * (1 - fade * 0.86); m.depthWrite = fade > 0.3 ? false : u.depthWrite;
        m.clippingPlanes = cut > 0 ? [cutter] : null; m.side = cut > 0 ? THREE.DoubleSide : u.side;
        if (was !== m.transparent || clip !== (cut > 0 ? 1 : 0)) m.needsUpdate = true;
      }
    },
    pose(car, { lift = 0, apart = 0, doors = 0, spin = 0, steer = 0, scout = 0, whirl = 0, crank = 0, height = 0, out = 0, inner: innards = true }) {
      car.pose({ lift, doors, spin, steer, scout });
      car.root.position.y = height;
      for (const [k, [x, y, z, a, b]] of Object.entries(car.apart)) { const t = smooth(a, b, apart); car.G[k]?.position.set(x * t, y * t, z * t); }
      for (const [g, [x, y, z], a, b] of car.pieces) { const t = smooth(a, b, out); if (g.parent === car.body && apart > 0) continue; g.position.set(x * t, y * t, z * t); }
      // the wheels are part of the body files, but they go with the arms that carry them
      const go = (k, with_) => { if (car.G[k]) car.G[k].position.copy(car.G[with_].position); };
      if (car.id === '1982') { go('wheel_fl', 'front'); go('wheel_fr', 'front'); go('wheel_rl', 'rear'); go('wheel_rr', 'rear'); } else if (car.id === 'k') { go('k_wheelFL', 'arms'); go('k_wheelFR', 'arms'); }
      car.rotors.forEach((r, i) => { r.rotation.y = whirl * (i % 2 ? -1 : 1); });
      car.gear.visible = innards; car.engine?.turn(crank);
    },
  };
}

// Wheels and doors of K's car come with their origin at the car's middle: hang each one on its own centre or hinge
function hubbed(o) {
  o.updateMatrixWorld(true); const c = new THREE.Box3().setFromObject(o).getCenter(new Vector3());
  const g = about(o, c); g.userData.home = c.clone(); return g;
}
function about(o, at) { const g = new Group(), p = o.parent; p.add(g); g.position.copy(at); g.add(o); o.position.sub(at); return g; }
// The traced doors of the 2099 car carry a plain ledge, a pad and a switch box, where the lining now goes
function bare(door) {
  door.traverse((o) => {
    if (!o.isMesh) return; if (/^(cabin pad|zinc|steel|pod lamps)/.test(o.material.name)) o.visible = false;
    if (!/^trim/.test(o.material.name)) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index, first = new Map(), id = [], up = (i) => { while (id[i] !== i) i = id[i]; return i; };
    for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; if (!first.has(k)) first.set(k, i); id[i] = first.get(k); }
    for (let i = 0; i < ix.count; i += 3) { const a = up(ix.getX(i)); id[up(ix.getX(i + 1))] = a; id[up(ix.getX(i + 2))] = a; }
    const low = new Map(); for (let i = 0; i < p.count; i++) { const k = up(i), y = p.getY(i) * o.scale.y + o.position.y; low.set(k, Math.min(low.get(k) ?? 9, y)); }
    o.geometry.setIndex([...ix.array].filter((_, i) => low.get(up(ix.getX(i - i % 3))) > -1));   // the ledge is the one that reaches the sill
  });
}
// The model's rear wheel well has a roof that the folding wheel would pass through, so it is opened
function openWell(node) {
  node.updateWorldMatrix(true, true); const v = [new Vector3(), new Vector3(), new Vector3()];
  node.traverse((o) => {
    if (!o.isMesh || !o.geometry.index) return; const ix = o.geometry.index, p = o.geometry.attributes.position, keep = [];
    for (let i = 0; i < ix.count; i += 3) {
      v.forEach((q, k) => q.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(o.matrixWorld));
      if (!v.every((q) => Math.abs(q.z) < 0.312 && q.x > -1.95 && q.x < -0.98 && q.y > 0.44 && q.y < 0.66)) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2));
    }
    o.geometry.setIndex(keep);
  });
}

// ---------- the flat four, about the middle of its crank. It takes itself apart along x (the crank) and out to both sides.
function engine(mesh, group, M) {
  const root = new Group(), g = {}, put = (k, name, m, o) => { g[k] ??= group(root); return mesh(name, m, g[k], o); };
  put('case_l', 'e_case_l', M.mag); put('case_r', 'e_case_r', M.mag);
  g.crank = group(root); mesh('e_crank', M.steel, g.crank); g.wheel = group(root); const fly = mesh('e_flywheel', M.iron, g.wheel), pulley = put('belt', 'e_pulley', M.pulley);
  put('belt', 'e_belt', M.rubber); put('gearbox', 'e_gearbox', M.alu); put('shroud', 'e_shroud', M.housing);
  const axis = group(g.fan = group(root), [0, 0.215, 0]), hold = group(axis, [0, -0.215, 0]); mesh('e_fan', M.alu, hold); put('dynamo', 'e_generator', M.iron);
  put('header_l', 'e_header_l', M.pipe); put('header_r', 'e_header_r', M.pipe);
  for (const [k, s] of [['l', 1], ['r', -1]]) {
    for (const [part, m] of [['head', M.head], ['cover', M.cover]]) { const h = put(`${part}_${k}`, `e_${part}`, m, { at: [s * 0.019, 0, 0] }); if (s < 0) h.rotation.y = Math.PI; }
    put(`carb_${k}`, 'e_carb', M.carb, { at: [-0.024, 0, -s * 0.251] }); put(`drum_${k}`, 'e_drum', M.ss, { at: [0, 0.01, -s * 0.59] });
  }
  const sets = CYLINDERS.map((c) => {
    const arm = group(root), rod = group(arm); arm.position.x = c.x; mesh('e_rod', M.rod, rod);
    const piston = group(arm); mesh('e_piston', M.piston, piston); mesh('e_pin', M.ss, piston);
    const barrel = group(arm); mesh('e_barrel', M.barrel, barrel); if (c.side < 0) arm.rotation.y = Math.PI;
    return { c, rod, piston, barrel };
  });
  const out = (k, x, y, z) => { g[k].position.set(x, y, z); };
  return { root, g, sets, turn(t) {
    const e = root.userData.apart ?? 0, a = smooth(0, 0.6, e), b = smooth(0.35, 1, e); root.userData.b = b;
    g.crank.rotation.x = g.wheel.rotation.x = pulley.rotation.x = t; axis.rotation.x = t * 1.62; fly.visible = true;
    for (const { c, rod, piston, barrel } of sets) {
      const k = cylinder(c, t); rod.position.set(0, k.high, -k.out); rod.rotation.x = -k.tilt; piston.position.set(0, 0, -k.piston - 0.17 * b); barrel.position.set(0, 0, -0.33 * b);
    }
    for (const [k, s] of [['l', -1], ['r', 1]]) {
      out(`case_${k}`, 0, 0, s * 0.02 * b); g[`case_${k}`].visible = true; out(`head_${k}`, 0, 0, s * (0.12 * a + 0.4 * b)); out(`cover_${k}`, 0, 0, s * (0.26 * a + 0.4 * b));
      out(`carb_${k}`, 0, 0.3 * a, s * 0.4 * b); out(`header_${k}`, -0.05 * a, -0.3 * a, s * 0.1 * b); out(`drum_${k}`, -0.45 * a, 0, s * 0.12 * b);
    }
    out('gearbox', 0.42 * a + 0.1 * b, 0, 0); out('wheel', 0.2 * a, 0, 0); out('shroud', 0.12 * a, 0.5 * a, 0); out('fan', 0.0, 0.32 * a, 0); g.fan.position.x = -0.02 * a; out('dynamo', -0.28 * a, 0.32 * a, 0); out('belt', -0.4 * a, 0, 0);
  } };
}
export { clamp };
