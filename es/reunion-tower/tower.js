// Written by scripts/build-es.mjs from reunion-tower/tower.js. Change that file, not this one.
// Puts the tower together from the models: the building, three lifts, the ball's frame, 259 lights and one light in pieces.
import * as THREE from 'three';
import { INSET, LIFT, fixture } from "../../reunion-tower/fixture.js";
import { bridges, railings, shaft, webs } from "../../reunion-tower/shafts.js";
import { RoomEnvironment } from "../../vendor/three-0.160/environments/RoomEnvironment.js";
import { load } from "../../reunion-tower/models.js";
import { CENTRE, FLOOR_RADIUS, HEIGHT, LEVEL, RADIUS, RING, RISE, STEPS, lattice } from "../../reunion-tower/lattice.js";
import { SHOWS, WARM } from './shows.js';

const { Vector3, Matrix4, Color } = THREE, TAU = Math.PI * 2, UP = new Vector3(0, 1, 0);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const place = (x, y, z, turn = 0, sx = 1, sy = 1, sz = 1) => new Matrix4().makeRotationY(turn).setPosition(x, y, z).multiply(new Matrix4().makeScale(sx, sy, sz));
const round = (r, y, angle, sx, sy, sz) => place(r * Math.cos(angle), y, -r * Math.sin(angle), angle, sx, sy, sz);   // out from the axis, facing outward

// How far each piece of the light moves out when it is taken apart, in metres
export const APART = {
  housing: 0.12, gland: 0.05, driver: 0.27, carrier: 0.31, heat_sink: 0.37, ring_board: 0.42, pixels: 0.45, centre_board: 0.47, optic: 0.5,
  gasket: 0.54, glass: 0.58, clamp: 0.63, screws: 0.7, socket_1978: 0.25, cap_1978: 0.32, bulb_1978: 0.4, light_2011: 0.38,
};
const ERA_PARTS = {
  1978: ['socket_1978', 'cap_1978', 'bulb_1978'], 2011: ['carrier', 'driver', 'light_2011'],
  2026: ['carrier', 'driver', 'heat_sink', 'ring_board', 'pixels', 'centre_board', 'optic'],
};

export async function build(renderer) {
  const [T, L] = await Promise.all([load("../../reunion-tower/models/tower.bin", 0.01), load("../../reunion-tower/models/lamp.bin", 0.001, false)]);
  const F = fixture(), inside = (g, k = INSET) => g.clone().scale(k, k, 1).translate(0, 0, LIFT);
  const scene = new THREE.Scene();
  scene.background = new Color('#07070a');
  scene.fog = new THREE.Fog('#07070a', 1e5, 2e5);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;

  // ---------- light
  const key = new THREE.DirectionalLight('#e6ebff', 2.6), rim = new THREE.DirectionalLight('#b36bff', 1.1), fill = new THREE.HemisphereLight('#8496bd', '#4a3a55', 1.1);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key, key.target, rim, rim.target, fill);

  // ---------- materials. A wedge is cut out by two planes; what shows through it is the inside of a closed
  // solid, so painting back faces one flat colour reads as the cut face.
  const planes = [new THREE.Plane(new Vector3(0, 0, 1), 0), new THREE.Plane(new Vector3(0, 0, -1), 0)];
  const glow = { value: 1 };
  const solid = (color, roughness, metalness, { cut = '#c9b8a6', clip = true, form = false, lit = false, env = 0.35 } = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: env });
    if (clip) { m.clippingPlanes = planes; m.clipIntersection = true; m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; }
    m.onBeforeCompile = (s) => {
      s.uniforms.glow = glow; s.uniforms.cutColour = { value: new Color(cut) };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; ${lit ? 'attribute vec3 near; varying vec3 vNear;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 at4 = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nat4 = instanceMatrix * at4;\n#endif\nvAt = (modelMatrix * at4).xyz; ${lit ? 'vNear = near;' : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; uniform float glow; uniform vec3 cutColour; ${lit ? 'varying vec3 vNear;' : ''}
        float speck(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }`)
        .replace('#include <color_fragment>', form ? `#include <color_fragment>
          // the slip form rose four feet at a time. In the photograph about every third lift is pale: #dfd4be over #bcaf96
          float lift = vAt.y / 1.2192, seam = min(fract(lift), 1. - fract(lift)) * 1.2192, soft = fwidth(vAt.y) + .012;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.7379, .6584, .5149), 1. - smoothstep(.5 - fwidth(lift), .5 + fwidth(lift), abs(mod(lift, 3.) - .5)));
          diffuseColor.rgb *= mix(1., mix(.86, 1., smoothstep(0., soft + .02, seam)), clamp(.1 / soft, 0., 1.));` : '#include <color_fragment>')
        .replace('#include <emissivemap_fragment>', lit ? '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vNear * glow;' : '#include <emissivemap_fragment>')
        .replace('#include <opaque_fragment>', clip ? '#include <opaque_fragment>\nif (!gl_FrontFacing) gl_FragColor.rgb = cutColour * .34;' : '#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => [clip, form, lit].join();
    return m;
  };
  const glass = (color, opacity, { clip = true, glowing = 0, env = 1 } = {}) => new THREE.MeshStandardMaterial({
    color, opacity, transparent: true, depthWrite: false, roughness: 0.08, metalness: 0, envMapIntensity: env, emissive: '#ffb46a', emissiveIntensity: glowing,
    ...(clip ? { clippingPlanes: planes, clipIntersection: true } : {}),
  });
  // Colour is kept for what a photograph shows: the concrete shafts, the struts and discs, the light's steel and glass.
  // Every piece that was worked out to fit stands bare, in plaster. ../sources.html#tower has the list.
  const PLASTER = '#cfc4ae', bare = (o) => solid(PLASTER, 0.95, 0, { env: 0.3, ...o });
  const M = {
    ss: solid('#a0a193', 0.42, 0.8, { cut: '#7fa4b2' }), concrete: solid('#bcaf96', 0.92, 0, { form: true }), slab: bare(), steel: bare(),
    alu: bare(), rail: solid('#dfe2ea', 0.6, 0.2), frame: solid('#dfe2ea', 0.46, 0.7, { lit: true, cut: '#7fa4b2' }), roof: bare(),
    ground: bare({ clip: false }), window: glass('#d5dad9', 0.13, { glowing: 0.1 }), wood: bare(),
    car: bare({ clip: false }), inside: bare({ clip: false }), rope: bare({ clip: false }),
    weight: bare({ clip: false }), carGlass: glass('#d5dad9', 0.16, { clip: false }),
  };
  const add = (parent, geometry, material, at, shadow = true) => {
    const mesh = Array.isArray(at) ? new THREE.InstancedMesh(geometry, material, at.length) : new THREE.Mesh(geometry, material);
    if (Array.isArray(at)) { at.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.frustumCulled = false; }
    else if (at) { mesh.applyMatrix4(at); }
    mesh.castShadow = shadow && !material.transparent; mesh.receiveShadow = !material.transparent;
    parent.add(mesh);
    return mesh;
  };
  const floods = [], FLOOD = 1500, third = [0, 1, 2].map((n) => n * TAU / 3), many = (n, f) => Array.from({ length: n }, (_, i) => f(i));

  // ---------- below ground
  const below = new THREE.Group(), building = new THREE.Group();
  scene.add(below, building);
  const piers = [[32, 12.2], [20, 8.2], [12, 4.2]].flatMap(([n, r]) => many(n, (i) => round(r, -3.65, (i + 0.5) * TAU / n)));
  const pad = add(below, T.pad, M.ground), pier = add(below, T.pier, M.ground, piers);

  // ---------- shafts and stair
  const side = shaft();
  const shafts = [add(building, T.core, M.concrete), ...third.map((a) => add(building, side, M.concrete, round(0, 0, a)))];
  const storeys = many(52, (k) => third.map((a) => round(0, 1 + k * 3, a, 1, 1, 1.13))).flat();
  const glazing = add(building, T.glazing, M.alu, storeys, false), panes = add(building, T.shaft_glass, M.window, storeys, false);
  const turns = third.map((a) => round(0, 0, a)), ties = new THREE.Group(); building.add(ties);
  add(ties, webs(), M.concrete, turns); add(ties, bridges(), M.concrete, turns); add(ties, railings(), M.rail, turns, false);
  const treads = add(building, T.tread, M.steel, many(STEPS, (i) => round(0, LEVEL.lobby + (i + 1) * RISE / STEPS, i * TAU / 20)), false);
  const rails = [[665, 143, -Math.PI / 2], [665, -93.7, Math.PI / 2], [585, -118, 0], [745, -118, Math.PI]];
  const rail = add(building, T.rail, M.steel, many(31, (k) => third.flatMap((a) => rails.map(([x, y, t]) => round(0, 1 + k * 5, a).multiply(place(x / 100, 0, -y / 100, t))))).flat(), false);

  // ---------- floors
  const floors = {};
  const plate = (name, geometry, r, height) => {
    const g = floors[name] = new THREE.Group(); g.position.y = LEVEL[name]; building.add(g);
    add(g, geometry, M.slab);
    if (!height) return g;
    const bays = 36, w = 2 * r * Math.tan(Math.PI / bays), h = height / 4.25;
    add(g, T.mullion, M.alu, many(bays, (i) => round(r / Math.cos(Math.PI / bays), 0, (i + 0.5) * TAU / bays, 1, h, 1)), false);
    add(g, T.pane, M.window, many(bays, (i) => round(r, 0, i * TAU / bays, 1, h, w)), false);
    return g;
  };
  add(plate('deck', T.deck, 10.5, 4.43), T.guard, M.alu, null, false); add(floors.deck, T.dish, M.roof);
  plate('middle', T.middle, FLOOR_RADIUS.middle - 0.3, 4.4);
  const dining = plate('restaurant', T.restaurant, FLOOR_RADIUS.restaurant - 0.3, 4.11);
  const tables = [...many(26, (i) => round(12.9, 0, (i + 0.5) * TAU / 26)), ...many(18, (i) => round(10.2, 0, i * TAU / 18))];
  const seats = add(dining, T.table, M.wood, tables, false);
  const chairs = add(dining, T.chair, M.steel, tables.flatMap((m) => many(4, (k) => m.clone().multiply(new Matrix4().makeRotationY(k * TAU / 4)))), false);
  const top = plate('roof', T.ceiling); add(top, T.roof, M.roof, place(0, 0.2, 0));
  const machines = third.map((a) => { const g = new THREE.Group(); g.applyMatrix4(round(0, 0, a)); building.add(g); add(g, T.machine, M.steel, place(0, 159.01, 0)); return g; });
  const warm = [['deck', 15], ['middle', 15], ['restaurant', 26]].flatMap(([n, power]) => [60, 180, 300].map((a) => {
    const p = new THREE.PointLight('#ffbd85', power, 24, 1.5); p.position.set(9.6 * Math.cos(a * TAU / 360), 3.2, -9.6 * Math.sin(a * TAU / 360)); floors[n].add(p); return p;
  }));
  const plinth = add(building, T.plinth, M.slab);
  const lobbyGlass = add(building, T.pane, M.window, many(28, (i) => round(12.3, LEVEL.lobby, (i + 0.5) * TAU / 28, 1, 0.86, 2.4)), false);

  // the form that rises with the shafts while they are poured
  const form = new THREE.Group(); building.add(form);
  const steel = new THREE.MeshStandardMaterial({ color: '#e040fb', roughness: 0.6, metalness: 0.2, emissive: '#e040fb', emissiveIntensity: 0.25 });
  add(form, new THREE.CylinderGeometry(3.4, 3.4, 1.22, 40, 1, true), steel);
  third.forEach((a) => add(form, new THREE.CylinderGeometry(2.42, 2.42, 1.22, 40, 1, true), steel, round(6.9, 0, a)));

  // ---------- lifts
  const lifts = third.map((a, n) => {
    const g = new THREE.Group(); g.applyMatrix4(round(0, 0, a)); building.add(g);
    const car = new THREE.Group(), weight = add(g, T.counterweight, M.weight);
    add(car, T.car, M.inside); add(car, T.sling, M.car); add(car, T.car_glass, M.carGlass);
    const doors = [add(car, T.door, M.car), add(car, T.door, M.car)];
    const lamp = new THREE.PointLight('#ffd9a8', 5, 5, 1.5); lamp.position.set(6.65, 2.1, -0.25); car.add(lamp);
    const wheel = add(g, T.sheave, M.weight, new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(1, 0, 0), new Vector3(0, -1, 0)).setPosition(6.65, 159.97, 0.465));
    const spin = wheel.quaternion.clone();
    const rope = (z) => add(g, new THREE.CylinderGeometry(0.008, 0.008, 1, 5), M.rope, many(5, (i) => place(6.65 + (i - 2) * 0.03, 0.5, z)), false);
    const ropes = [rope(-0.255), rope(1.185)];
    g.add(car);
    return { car, weight, doors, ropes, wheel, n, set(height, open = 0) {
      const y = LEVEL.lobby + height, w = LEVEL.lobby + 1.4 + RISE - height;
      car.position.y = y; weight.position.y = w;
      doors[0].position.z = 0.02 + open * 0.52; doors[1].position.z = -0.55 - open * 0.52;
      ropes[0].position.y = y + 2.76; ropes[0].scale.y = 159.97 - y - 2.76; ropes[1].position.y = w + 2.66; ropes[1].scale.y = 159.97 - w - 2.66;
      wheel.quaternion.copy(spin).multiply(new THREE.Quaternion().setFromAxisAngle(UP, height / 0.73));
    } };
  });

  // ---------- the ball's frame
  const { joints, struts } = lattice(), ball = new THREE.Group(); ball.position.y = CENTRE; scene.add(ball);
  const out = joints.map((v) => new Vector3(...v)), at = out.map((v) => v.clone().multiplyScalar(RADIUS));
  const facing = (i, toward) => {   // a joint's own axes: x toward a neighbour, z out of the ball
    const z = out[i], x = toward.clone().addScaledVector(z, -toward.dot(z)).normalize();
    return new Matrix4().makeBasis(x, new Vector3().crossVectors(z, x), z).setPosition(at[i]);
  };
  const neighbours = out.map(() => []);
  struts.forEach(([a, b], n) => { neighbours[a].push([b, n]); neighbours[b].push([a, n]); });
  // the light that is taken apart: six struts, facing the camera's side, a little above the middle
  const wish = new Vector3(Math.cos(1.05), 0.16, -Math.sin(1.05)).normalize();
  const focus = out.map((v, i) => i).filter((i) => neighbours[i].length === 6).sort((a, b) => out[b].dot(wish) - out[a].dot(wish))[0];

  const tubeEnd = new Vector3(0.41, 0, -0.0513), tubes = [], ends = [];
  for (const [a, b] of struts) {
    const A = facing(a, at[b].clone().sub(at[a])), B = facing(b, at[a].clone().sub(at[b]));
    const p = tubeEnd.clone().applyMatrix4(A), q = tubeEnd.clone().applyMatrix4(B), d = q.clone().sub(p);
    tubes.push(new Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), new Vector3(1, d.length(), 1)));
    ends.push(a === focus ? new Matrix4().makeScale(0, 0, 0) : A, b === focus ? new Matrix4().makeScale(0, 0, 0) : B);
  }
  const shine = (mesh, count) => { mesh.geometry = mesh.geometry.clone(); const c = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3); mesh.geometry.setAttribute('near', c); return c; };
  const tube = add(ball, new THREE.CylinderGeometry(0.075, 0.075, 1, 18, 1), M.frame, tubes), tubeShine = shine(tube, struts.length);
  const farEnd = new THREE.CylinderGeometry(0.075, 0.03, 0.17, 10).rotateZ(-Math.PI / 2 - 0.11).translate(0.33, 0, -0.043);
  const end = add(ball, farEnd, M.frame, ends, false), endShine = shine(end, ends.length);
  const node = out.map((_, i) => (i === focus ? new Matrix4().makeScale(0, 0, 0) : facing(i, Math.abs(out[i].y) > 0.98 ? new Vector3(1, 0, 0) : UP)));
  const lay = (g, z) => g.rotateX(Math.PI / 2).translate(0, 0, z);
  const hub = add(ball, lay(new THREE.CylinderGeometry(0.22, 0.22, 0.056, 28), -0.034), M.frame, node, false), hubShine = shine(hub, node.length);
  const shell = add(ball, F.whole, M.ss, node, false), domes = add(ball, F.dome, glass('#dfe3e0', 0.16), node, false);
  const flat = (o) => new THREE.MeshBasicMaterial({ clippingPlanes: planes, clipIntersection: true, ...o });
  const face = add(ball, new THREE.CircleGeometry(0.126, 28).translate(0, 0, 0.1675), flat({ color: '#0a0b0e' }), node, false);
  const centre = add(ball, new THREE.CircleGeometry(1, 24).translate(0, 0, 0.169), flat({}), node, false);
  const dots = add(ball, new THREE.CircleGeometry(0.0095, 8), flat({}), node.flatMap((m) => many(RING, (k) => m.clone().multiply(new Matrix4().makeTranslation(0.109 * Math.cos(k * TAU / RING), 0.109 * Math.sin(k * TAU / RING), 0.169)))), false);
  centre.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(node.length * 3), 3);
  dots.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(node.length * RING * 3), 3);

  // from far away a light is a point with a halo; close up the drawn lamp takes over
  const haze = new THREE.BufferGeometry().setFromPoints(at.map((v, i) => v.clone().addScaledVector(out[i], 0.3)));
  haze.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(node.length * 3), 3));
  const halo = new THREE.Points(haze, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clipping: true, clippingPlanes: planes, clipIntersection: true, uniforms: { scale: { value: 1 }, read: { value: 0 } },
    vertexShader: `attribute vec3 tint; varying vec3 vTint; uniform float scale, read; varying float vNear;
      #include <clipping_planes_pars_vertex>
      void main() { vTint = tint; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
        vec3 n = normalize(normalMatrix * normalize(position)); float face = smoothstep(mix(-.1, .1, read), mix(.5, .72, read), dot(n, normalize(-mvPosition.xyz)));
        float d = -mvPosition.z; vNear = smoothstep(6., 45., d) * (mix(.12, 0., read) + mix(.88, 1.15, read) * face); gl_PointSize = clamp(scale * mix(3.6, 4.6, read) / d, scale * .008, 110.);
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `varying vec3 vTint; varying float vNear;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        float r = length(gl_PointCoord - .5) * 2.; float a = exp(-r * r * 26.) * 2.6 + exp(-r * r * 5.) * .3;
        gl_FragColor = vec4(vTint * a * vNear * (1. - smoothstep(.8, 1., r)), 1.); }`,
  }));
  halo.frustumCulled = false; ball.add(halo);

  // ---------- the one light in full detail
  const home = facing(focus, at[neighbours[focus][0][0]].clone().sub(at[focus]));
  const close = new THREE.Group(); close.applyMatrix4(home); ball.add(close);
  const plain = (c, r, m, env = 0.55) => solid(c, r, m, { clip: false, env });
  const N = { ss: plain('#a0a193', 0.34, 0.9), alu: plain('#dfe2ea', 0.42, 0.85), bare: plain(PLASTER, 0.95, 0, 0.3) };
  const lensGlow = () => new THREE.MeshStandardMaterial({ color: '#dfe8ec', roughness: 0.25, metalness: 0, emissive: '#fff', emissiveIntensity: 1, transparent: true, opacity: 0.86 });
  const parts = {}, piece = (name, geometry, material, list) => { const m = add(close, geometry, material, list); parts[name] = m; return m; };
  piece('housing', F.body, N.ss); piece('gland', L.gland, N.bare); piece('driver', inside(L.driver), N.bare); piece('carrier', inside(L.carrier), N.bare); piece('heat_sink', inside(L.heat_sink), N.bare);
  piece('ring_board', inside(L.ring_board), N.bare); piece('centre_board', inside(L.centre_board), N.bare); piece('gasket', F.gasket, N.bare); piece('clamp', F.flange, N.ss);
  const optic = piece('optic', inside(L.optic), lensGlow()), bulb = piece('bulb_1978', inside(L.bulb_1978, 1), lensGlow());
  piece('socket_1978', inside(L.socket_1978, 1), N.bare); piece('cap_1978', inside(L.cap_1978, 1), N.bare); piece('light_2011', inside(L.light_2011), N.bare);
  const beam = add(parts.light_2011, new THREE.CircleGeometry(0.063 * INSET, 40).translate(0, 0, 0.0735 + LIFT), new THREE.MeshBasicMaterial(), null, false);
  const pixels = piece('pixels', L.pixel, new THREE.MeshStandardMaterial({ color: '#0c0d10', roughness: 0.3 }), many(RING, (k) => new Matrix4().makeTranslation(0.109 * Math.cos(k * TAU / RING), 0.109 * Math.sin(k * TAU / RING), 0.0753 + LIFT)));
  const pixelShine = shine(pixels, RING);
  pixels.material = solid('#aab4ba', 0.3, 0, { clip: false, lit: true });
  piece('screws', F.bolts, N.ss);
  const lid = piece('glass', F.dome, new THREE.MeshPhysicalMaterial({ color: '#dfe3e0', roughness: 0.35, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6, clearcoat: 1 }));
  lid.castShadow = false;
  add(close, L.hub, N.alu);
  const arms = neighbours[focus].map(([b]) => home.clone().invert().multiply(facing(focus, at[b].clone().sub(at[focus]))));
  add(close, L.strut_end, N.alu, arms);
  add(close, L.bolt, N.bare, arms.flatMap((m) => [0.09, 0.135, 0.18].map((r) => m.clone().multiply(new Matrix4().makeTranslation(r, 0, -0.006)))));
  const lampLight = new THREE.PointLight('#fff', 0, 2.2, 1.8); close.add(lampLight);

  // ---------- ground
  const ground = new THREE.Mesh(new THREE.CircleGeometry(330, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { solid: { value: 1 }, tint: { value: new Color() } },
    vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; uniform float solid; uniform vec3 tint;
      void main() { float r = length(p.xz), w = fwidth(r / 15.24), k = abs(fract(r / 15.24 - .5) - .5);
        float line = (1. - smoothstep(0., w * 1.4, k)) * clamp(.35 / w, 0., 1.);
        float fade = exp(-r * r / 14000.);
        gl_FragColor = vec4(vec3(.018, .019, .026) + tint * .05 * exp(-r * r / 2600.) + vec3(0., .1, .12) * line * .8, fade * mix(.3, .96, solid)); }`,
  }));
  ground.position.y = -0.02; scene.add(ground);

  // a night sky with the city's glow low down
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main() { p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; void main() { float h = p.y < 0. ? -p.y * 2.2 : p.y, n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      vec3 c = vec3(.0025, .0028, .005) + vec3(.013, .006, .021) * exp(-h * 5.) + vec3(0., .008, .012) * exp(-h * 12.);
      gl_FragColor = vec4(c + n * .0012, 1.); }` }));
  sky.renderOrder = -1; scene.add(sky);
  // floodlights on the plinth, one between each pair of lift shafts
  third.forEach((a) => { const f = new THREE.SpotLight('#ffd9b0', FLOOD, 210, 0.86, 1, 1.35); f.position.set(44 * Math.cos(a + TAU / 6), 2, -44 * Math.sin(a + TAU / 6)); f.target.position.set(0, 44, 0); building.add(f, f.target); floods.push(f); });

  // ---------- what the page asks for, frame by frame
  const lon = out.map((v) => Math.atan2(-v.z, v.x) / TAU), lat = out.map((v) => v.y), mean = new Color(), c = new Color();
  const lens = out.map((_, i) => Array.from({ length: RING }, (_, k) => {
    const p = new Vector3(0.128 * Math.cos(k * TAU / RING), 0.128 * Math.sin(k * TAU / RING), 0).applyMatrix4(i === focus ? home : node[i]).normalize();
    return [Math.atan2(-p.z, p.x) / TAU, p.y];
  }));
  const colours = new Float32Array(node.length * 3);

  function lights({ show, era, t, level }) {
    const picture = SHOWS[show], single = era !== 2026;
    mean.setRGB(0, 0, 0);
    const tint = haze.attributes.tint, ring = new Color();
    for (let i = 0; i < node.length; i++) {
      let q = picture.at(lon[i], lat[i], t, i, -1);
      if (era === 1978) { const on = Math.max(...q) * 0.6 + (q[0] + q[1] + q[2]) / 3 * 0.4 > 0.45 ? 1 : 0.02; q = WARM.map((v) => v * on); }
      colours.set(q, 3 * i);
      centre.instanceColor.setXYZ(i, q[0] * 2.6 * level, q[1] * 2.6 * level, q[2] * 2.6 * level);
      ring.setRGB(0, 0, 0);
      for (let k = 0; k < RING; k++) {
        const r = single ? [0, 0, 0] : picture.at(lens[i][k][0], lens[i][k][1], t, i, k);
        dots.instanceColor.setXYZ(i * RING + k, r[0] * 2.2 * level, r[1] * 2.2 * level, r[2] * 2.2 * level);
        ring.r += r[0] / RING; ring.g += r[1] / RING; ring.b += r[2] / RING;
        if (i === focus) pixelShine.setXYZ(k, r[0] * 1.5 * level, r[1] * 1.5 * level, r[2] * 1.5 * level);
      }
      const a = single ? 1 : 0.62, b = single ? 0 : 0.5;
      tint.setXYZ(i, (q[0] * a + ring.r * b) * level, (q[1] * a + ring.g * b) * level, (q[2] * a + ring.b * b) * level);
      mean.r += q[0] / node.length; mean.g += q[1] / node.length; mean.b += q[2] / node.length;
    }
    const wash = 0.085 * level;
    struts.forEach(([a, b], n) => {
      tubeShine.setXYZ(n, ...[0, 1, 2].map((k) => (colours[3 * a + k] + colours[3 * b + k]) * wash));
      endShine.setXYZ(2 * n, ...[0, 1, 2].map((k) => colours[3 * a + k] * wash * 1.5)); endShine.setXYZ(2 * n + 1, ...[0, 1, 2].map((k) => colours[3 * b + k] * wash * 1.5));
    });
    for (let i = 0; i < node.length; i++) hubShine.setXYZ(i, colours[3 * i] * wash, colours[3 * i + 1] * wash, colours[3 * i + 2] * wash);
    [centre.instanceColor, dots.instanceColor, tint, tubeShine, endShine, hubShine, pixelShine].forEach((x) => { x.needsUpdate = true; });
    dots.visible = !single;
    c.setRGB(colours[3 * focus], colours[3 * focus + 1], colours[3 * focus + 2]);
    optic.material.emissive.copy(c); optic.material.emissiveIntensity = 1.5 * level;
    bulb.material.emissive.copy(c); bulb.material.emissiveIntensity = 2 * level;
    beam.material.color.copy(c).multiplyScalar(2.4 * level);
    lampLight.color.copy(c); lampLight.intensity = 0.5 * level * Math.max(c.r, c.g, c.b);
    ground.material.uniforms.tint.value.copy(mean).multiplyScalar(level);
  }

  function pose({ near = false, wedge = 0, apart = 0, era = 2026, height = 0, open = 0, made = null }) {
    // the cut: the wedge from the first shaft's middle round to the second's, or everything above a height while it is being built
    if (made === null) {
      planes[0].set(new Vector3(0, 0, 1), 0); planes[1].set(new Vector3(-Math.sin(wedge), 0, -Math.cos(wedge)), 0);
    }
    const p = made === null ? 1 : made, poured = -1 + 160.5 * smooth(0.1, 0.56, p) ** 0.9;
    if (made !== null) planes.forEach((q) => q.set(new Vector3(0, -1, 0), p >= 0.56 ? 400 : poured));
    below.visible = p > 0; pier.count = Math.round(piers.length * clamp(p / 0.05)); pad.visible = p > 0.055;
    plinth.visible = lobbyGlass.visible = p > 0.56;
    shafts.forEach((s) => { s.visible = p > 0.09; }); ties.visible = p > 0.1;
    form.visible = made !== null && p > 0.1 && p < 0.56; form.position.y = poured - 0.2;
    treads.count = Math.round(STEPS * smooth(0.12, 0.6, p)); rail.count = 12 * Math.round(31 * smooth(0.5, 0.62, p));
    glazing.count = panes.count = Math.round(storeys.length * smooth(0.56, 0.66, p));
    ['deck', 'middle', 'restaurant', 'roof'].forEach((n, i) => { const q = 0.58 + i * 0.035; floors[n].visible = p > q; floors[n].position.y = LEVEL[n] + 14 * (1 - smooth(q, q + 0.035, p)); });
    treads.visible = wedge > 0 || made !== null; seats.visible = chairs.visible = wedge > 0 || near;   // drawn only where they can be seen
    machines.forEach((m) => { m.visible = p > 0.7; });
    const up = made === null ? node.length : Math.round(node.length * smooth(0.72, 0.93, p));
    [hub, shell, domes, face, centre].forEach((m) => { m.count = up; }); dots.count = up * RING; haze.setDrawRange(0, up);
    let n = 0; while (n < struts.length && struts[n][1] < up) n++;
    tube.count = n; end.count = 2 * n; close.visible = up > focus && wedge < 1.1;
    lifts.forEach((l) => { const on = p > 0.7; l.car.visible = l.weight.visible = l.wheel.visible = on; l.ropes.forEach((r) => { r.visible = on; }); });
    // the lifts: the first is the one to ride, the others keep their own time
    lifts[0].set(height, open); lifts[1].set(RISE - height * 0.999); lifts[2].set(RISE * 0.36);
    // the light
    const old = ERA_PARTS[era], all = Object.values(ERA_PARTS).flat();
    all.forEach((k) => { parts[k].visible = old.includes(k); });
    for (const [k, d] of Object.entries(APART)) parts[k].position.z = d * apart;
    lampLight.position.z = 0.2 + 0.6 * apart;
    ground.material.uniforms.solid.value = made === null ? 1 : smooth(0.12, 0.3, p);
  }
  // the centre light's face: a small one beside its ring, a wide one before that
  let faceSize = 0;
  function eraFace(era) {
    const size = era === 2026 ? 0.072 : era === 2011 ? 0.1 : 0.05;
    if (size === faceSize) return;
    faceSize = size; centre.geometry.dispose(); centre.geometry = new THREE.CircleGeometry(size, 28).translate(0, 0, 0.169);
  }
  // with a picture on the ball, the building goes dark behind it, and the lights that face away from the reader fade sooner
  const sun = [key, rim, fill].map((l) => [l, l.intensity]); let shiny = null, hushed = 0;
  function hush(k) {
    if (k === hushed) return; hushed = k; halo.material.uniforms.read.value = k;
    if (!shiny) { const seen = new Set(); scene.traverse((o) => { for (const m of [o.material ?? []].flat()) if (m.envMapIntensity != null) seen.add(m); }); shiny = [...seen].map((m) => [m, m.envMapIntensity]); }
    for (const [m, full] of shiny) m.envMapIntensity = full * (1 - 0.86 * k); for (const [l, full] of sun) l.intensity = full * (1 - 0.86 * k);
  }
  function light(target, distance, camera, close) {   // the shadow follows whatever is being looked at, at any size
    const s = clamp(distance * 0.62, 1, 110), cam = key.shadow.camera;
    key.target.position.copy(target); // close up it comes over the reader's left shoulder; from afar it stays where it is
    const over = close ? new Vector3(-0.7, 0.9, 1.1).transformDirection(camera.matrixWorld).multiplyScalar(1.5) : new Vector3(1.05, 0.8, -0.45);
    key.position.copy(target).addScaledVector(over, s * 2);
    scene.fog.near = close ? distance * 1.5 : 1e5; scene.fog.far = close ? distance * 4.4 : 2e5; glow.value = close ? 0.3 : 1;
    rim.target.position.copy(target); rim.position.copy(target).add(new Vector3(-1, 0.25, -0.7).multiplyScalar(s));
    cam.left = cam.bottom = -s; cam.right = cam.top = s; cam.near = s * 0.4; cam.far = s * 6; cam.updateProjectionMatrix();
    key.shadow.normalBias = s * 0.0012;
  }
  const world = (v) => v.clone().applyMatrix4(close.matrixWorld);
  scene.updateMatrixWorld(true);
  return { scene, floods, FLOOD, sky, lights, spots: lon.map((v, i) => [v, lat[i]]), pose, eraFace, light, hush, halo, parts, lifts, warm, HEIGHT,
    lamp: { at: world(new Vector3()), out: out[focus].clone(), point: (x, y, z) => world(new Vector3(x, y, z)), joints: neighbours[focus].length } };
}
