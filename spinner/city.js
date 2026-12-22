// The city round the pad, seen from the driver's seat. None of it is from the films: the towers are set out by chance from a
// fixed seed, so everyone sees the same ones. Boxes and shaders only, a few thousand triangles.
import * as THREE from 'three';
import { FLIGHT } from './motion.js';

const { Color, Vector3 } = THREE;
export function chance(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// where the towers stand: blocks either side of one avenue, none of them nearer to the car than FLIGHT.clear
export function towers() {
  const r = chance(2019), all = [], signs = [];
  for (let n = 0, x = -260; x < 1000; x += 46, n++) for (let i = 0; i < 7; i++) for (const side of [-1, 1]) {
    if (n % 5 === 4) continue;   // a cross street
    const w = 25 + r() * 15, d = 24 + r() * 12, tall = (i === 0 ? 34 : 26) + r() ** 2.1 * (i < 3 ? 190 : 130), at = side * (FLIGHT.clear + 3 + d / 2 + i * 44 + r() * 3), seed = r(), px = x + r() * 5;
    all.push({ x: px, y: 0, z: at, w, h: tall, d, seed });
    if (tall > 70) { const k = 0.5 + r() * 0.28; all.push({ x: px, y: tall, z: at, w: w * k, h: 10 + r() * 38, d: d * k, seed: r() }); }
    if (i === 0 && r() < 0.85) { const h = Math.min(tall * 0.62, 14 + r() * 22), sw = 5 + r() * 9; signs.push({ x: px + (r() - 0.5) * (w - sw), y: tall * (0.35 + r() * 0.25) + h * 0.2, z: at - side * (d / 2 + 0.5), w: sw, h, side, seed: r() }); }
  }
  return { all, signs };
}

const NOISE = 'float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }';
// wet air: what is far goes to the glow of the streets, brighter near the ground
const AIR = 'uniform vec3 haze; uniform float shown; vec3 air(vec3 c, vec3 at) { float d = distance(at, cameraPosition), thick = 1. - exp(-pow(d / 330., 1.3)); return mix(c, haze * (.18 + .95 * exp(-max(at.y, 0.) / 75.)), thick) * shown; }';
const HAZE = { 1982: '#57402f', k: '#6b4423', 2099: '#42376b' };

export function city() {
  const root = new THREE.Group(), time = { value: 0 }, haze = { value: new Color() }, shown = { value: 1 }, { all, signs } = towers(), m = new THREE.Matrix4();
  const shared = { time, haze, shown };
  const boxes = (list, geometry, material, more) => {
    const g = geometry.clone(), o = new THREE.InstancedMesh(g, material, list.length), seed = new Float32Array(list.length);
    list.forEach((t, i) => { m.makeScale(t.w, t.h, t.d ?? 1); if (more) m.premultiply(new THREE.Matrix4().makeRotationY(t.side > 0 ? Math.PI : 0)); m.setPosition(t.x, t.y, t.z); o.setMatrixAt(i, m); seed[i] = t.seed; });
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1)); o.frustumCulled = false; root.add(o); return o;
  };

  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  boxes(all, box, new THREE.ShaderMaterial({ uniforms: shared,
    vertexShader: 'attribute float seed; varying float s; varying vec3 vAt, vN; varying vec2 wall; void main() { s = seed; vec4 p = instanceMatrix * vec4(position, 1.); vec3 size = vec3(length(instanceMatrix[0]), length(instanceMatrix[1]), length(instanceMatrix[2])); vN = normal; wall = vec2(abs(normal.x) > .5 ? (position.z + .5) * size.z : (position.x + .5) * size.x, position.y * size.y); vAt = (modelMatrix * p).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.); }',
    fragmentShader: `uniform float time; varying float s; varying vec3 vAt, vN; varying vec2 wall; ${NOISE} ${AIR}
      void main() {
        vec3 c = vec3(.013, .013, .018) * (.6 + .9 * noise(vAt.xy * .3 + vAt.z * .2));
        if (vN.y < .5) {
          float kind = fract(s * 7.3); vec2 size = vec2(mix(1.5, 3.4, kind), mix(3.2, 4.4, fract(s * 3.1))), at = wall / size, cell = floor(at), f = fract(at), px = fwidth(at);
          float face = floor(s * 911.) + (abs(vN.x) > .5 ? 57. : 0.) * sign(vN.x + vN.z + .01), some = mix(.1, .42, pow(fract(s * 13.7), 2.));
          float whole = step(.93, hash(vec2(cell.y, face))), on = step(1. - some, hash(cell + face)) + whole * step(.25, hash(cell + face + 9.));
          float a = hash(cell + face + 31.), dim = .25 + .75 * a * a; vec3 lamp = a < .62 ? vec3(1., .62, .3) : a < .86 ? vec3(.72, .86, 1.) : vec3(1., .86, .66);
          vec2 e = smoothstep(vec2(.14, .2) - px, vec2(.14, .2) + px, f) * smoothstep(vec2(.14, .24) - px, vec2(.14, .24) + px, 1. - f);
          float near = 1. - smoothstep(.35, 1.1, max(px.x, px.y));   // windows too small to draw become their own average
          // close to, a window is a room: brighter at the ceiling, a bar down the glass, and a blind let down by chance
          vec2 in_ = (f - vec2(.14, .2)) / vec2(.72, .56); float blind = step(1. - hash(cell + face + 77.) * .8, in_.y), bar = smoothstep(.03, .03 + px.x * 2., abs(in_.x - (hash(cell + face + 5.) < .5 ? .5 : .33)));
          lamp *= (.35 + .8 * in_.y * in_.y) * mix(1., .45 + .3 * step(.5, fract(in_.y * 14.)), blind) * mix(.12, 1., bar) * (.8 + .4 * noise(cell * 7. + in_ * 3.)) * 1.25;
          c *= .75 + .25 * smoothstep(0., .06 + px.x, min(f.x, 1. - f.x)) * smoothstep(0., .05 + px.y, min(f.y, 1. - f.y));   // the joints between panels
          c += mix(vec3(.9, .66, .42) * some * .32, lamp * min(on, 1.) * dim * e.x * e.y * (1. + .35 * fract(s * 5.)), near) * .85;
          float strip = step(.8, fract(s * 29.)) * step(abs(wall.x - 1.1), .22) * (.7 + .3 * sin(wall.y * .12 - time * 1.6)); c += strip * (fract(s * 41.) < .5 ? vec3(1.1, .12, 1.3) : vec3(.1, .9, 1.3));
          c += vec3(.9, .5, .28) * .1 * exp(-wall.y / 7.) * (.5 + noise(vec2(wall.x * .35, s * 90.)));   // the street's own light on the lowest floors
        } else c *= .6;
        gl_FragColor = vec4(air(c, vAt), 1.);
      }` }));

  // the signs say nothing: bands and discs of light
  const pane = new THREE.PlaneGeometry(1, 1);
  boxes(signs, pane, new THREE.ShaderMaterial({ uniforms: shared, side: THREE.DoubleSide,
    vertexShader: 'attribute float seed; varying float s; varying vec2 v, size; varying vec3 vAt; void main() { s = seed; v = uv; size = vec2(length(instanceMatrix[0]), length(instanceMatrix[1])); vAt = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.); }',
    fragmentShader: `uniform float time; varying float s; varying vec2 v, size; varying vec3 vAt; ${NOISE} ${AIR}
      void main() {
        vec2 p = (v - .5) * size; float t = time * (.12 + .2 * fract(s * 3.)), pick = fract(s * 17.);
        vec3 a = pick < .4 ? vec3(1., .1, .85) : pick < .72 ? vec3(.05, .75, 1.) : vec3(1., .42, .08), b = pick < .4 ? vec3(.2, .1, .9) : pick < .72 ? vec3(.85, .1, 1.) : vec3(.9, .08, .3);
        float wave = .5 + .5 * sin(p.y * (.25 + .4 * fract(s * 7.)) + sin(p.x * .35 + t * 2.) * 1.4 - t * 6.), r = length(p - vec2(0., size.y * .16)), disc = smoothstep(size.x * .34, size.x * .34 - .3, r), ring = smoothstep(.5, .0, abs(r - size.x * (.4 + .05 * sin(t * 5.))));
        vec3 c = mix(b, a, wave) * (.18 + .5 * wave); c = mix(c, a * 1.5 + .25, disc * step(.35, fract(s * 23.))); c += ring * a * .6;
        c *= .82 + .18 * step(.5, fract(p.y * 2.2)); vec2 e = smoothstep(vec2(0.), vec2(.35), size * .5 - abs(p)); c *= e.x * e.y;
        gl_FragColor = vec4(air(c * 1.15, vAt), 1.);
      }` }), true);

  // streets: wet, lit from their edges, with two lanes of traffic each way. A hole in the middle leaves the pad to stage.js
  const ground = new THREE.Mesh(new THREE.RingGeometry(12, 1500, 96, 1), new THREE.ShaderMaterial({ uniforms: shared, transparent: true,
    vertexShader: 'varying vec3 vAt; void main() { vAt = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.); }',
    fragmentShader: `uniform float time; varying vec3 vAt; ${NOISE} ${AIR}
      float cars(float along, float across, float lane, float way) { float at = along / 15. - way * time * .8 + lane * 7.7, id = floor(at); float l = fract(at) - .2 - .5 * hash(vec2(id, lane)); return step(.42, hash(vec2(id, lane + 4.))) * exp(-l * l * 420.) * exp(-pow(across - lane, 2.) * 2.6); }
      void main() {
        vec2 p = vAt.xz; float d = length(p), cross_ = mod(p.x + 260. + 23. + 23., 230.) - 23.; float street = max(smoothstep(19., 16., abs(p.y)), smoothstep(22., 18., abs(cross_)));
        float wet = noise(p * .5) * .6 + noise(p * 2.) * .4; vec3 c = vec3(.012, .011, .013) + vec3(.55, .28, .12) * .085 * street * (.4 + wet) * (.45 + .55 * smoothstep(4., 17., abs(p.y)));
        float dim = smoothstep(16., 30., d); c += dim * 1.7 * vec3(1., .9, .72) * (cars(p.x, p.y, 8., 1.) + cars(p.x, p.y, 11.5, 1.)); c += dim * 1.7 * vec3(1., .06, .03) * (cars(p.x, p.y, -8., -1.) + cars(p.x, p.y, -11.5, -1.));
        gl_FragColor = vec4(air(c, vAt), smoothstep(12., 26., d));
      }` })); ground.rotation.x = -Math.PI / 2; ground.position.y = 0.012; ground.renderOrder = 1; root.add(ground);

  // other traffic, in lanes in the air
  const r = chance(2049), n = 260, at = new Float32Array(n * 3), go = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const cross = r() < 0.4, way = r() < 0.5 ? -1 : 1, lane = [30, 52, 78, 118][Math.floor(r() * 4)]; at.set(cross ? [Math.floor(r() * 5) * 230 - 76, lane + r() * 3, r() * 700 - 350] : [r() * 1300, lane + r() * 3 + way * 4, way * (10.5 + r() * 3)], i * 3); go.set([cross ? 2 + (way + 1) / 2 : (way + 1) / 2, 14 + r() * 10], i * 2); }
  const air = new THREE.BufferGeometry(); air.setAttribute('position', new THREE.BufferAttribute(at, 3)); air.setAttribute('go', new THREE.BufferAttribute(go, 2));
  const flyers = new THREE.Points(air, new THREE.ShaderMaterial({ uniforms: { ...shared, tall: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec2 go; uniform float time, tall; varying vec3 tint; varying float far; void main() { vec3 p = position; float way = mod(go.x, 2.) * 2. - 1.; if (go.x < 1.5) p.x = mod(p.x + way * time * go.y, 1300.) - 250.; else p.z = mod(p.z + 350. + way * time * go.y, 700.) - 350.; tint = way > 0. ? vec3(1., .1, .06) : vec3(1., .93, .8); vec4 q = viewMatrix * modelMatrix * vec4(p, 1.); far = exp(-length(q.xyz) / 420.) * smoothstep(9., 24., length(q.xyz)); gl_Position = projectionMatrix * q; gl_PointSize = clamp(1.5 * tall / -q.z, 2., 26.); }',
    fragmentShader: 'uniform float shown; varying vec3 tint; varying float far; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(tint * (exp(-d * d * 9.) * 1.8 + exp(-d * 3.) * .16) * far * shown * step(d, 1.), 1.); }' }));
  flyers.frustumCulled = false; flyers.renderOrder = 2; root.add(flyers);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), new THREE.ShaderMaterial({ uniforms: shared, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }',
    fragmentShader: `varying vec3 way; ${NOISE} uniform vec3 haze; uniform float shown; void main() { vec3 w = normalize(way); float up = max(w.y, 0.); float cloud = noise(w.xz / (up + .25) * 2.2) * .6 + noise(w.xz / (up + .25) * 6.) * .4; gl_FragColor = vec4((haze * (.2 + .7 * exp(-up * 5.)) * (.65 + .6 * cloud) + vec3(.0021, .0021, .003)) * shown, 1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = -1; root.add(sky);

  return { root, set({ t, car, show, tall }) { root.visible = show > 0; if (!root.visible) return; time.value = t; shown.value = show; haze.value.set(HAZE[car]); flyers.material.uniforms.tall.value = tall; } };
}
