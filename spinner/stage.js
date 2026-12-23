// Where the cars stand: a wet pad at night that mirrors them, rain, and light enough to read black paint by.
import * as THREE from 'three';
import { Reflector } from '../vendor/three-0.160/objects/Reflector.js';

const { Color, Vector3 } = THREE;

export function stage(renderer) {
  const scene = new THREE.Scene(); scene.background = new Color('#07070a'); scene.fog = new THREE.Fog('#07070a', 16, 46);

  // soft boxes for the paint to mirror: a long white one overhead, magenta behind on one side, cyan on the other
  const room = new THREE.Scene(), box = (w, h, color, power, at) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(...at); m.lookAt(0, 0.6, 0); room.add(m);
  };
  room.background = new Color('#14161d');
  box(14, 2.2, '#f1f4ff', 7, [0, 7, 1.5]); box(9, 1.3, '#dfe8ff', 5, [2, 4, -8]); box(9, 1.3, '#ffe9d2', 4, [2, 3.4, 8]);
  box(3, 5, '#e040fb', 5, [-9, 2.5, -4]); box(3, 5, '#00b4ff', 4, [-8, 2.5, 6]); box(5, 2, '#ffffff', 4, [9, 3.2, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(room, 0.02).texture; pmrem.dispose();

  const key = new THREE.DirectionalLight('#f3f1ff', 2.6), rim = new THREE.DirectionalLight('#d58bff', 2.4), side = new THREE.DirectionalLight('#7fd4ff', 1.2), fill = new THREE.HemisphereLight('#a5b2d6', '#3b3444', 1.1);
  key.position.set(4, 9, -5); rim.position.set(-8, 4, -3); side.position.set(-4, 3, 8);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015; key.shadow.radius = 5;
  scene.add(key, key.target, rim, side, fill);
  const under = new THREE.DirectionalLight('#dfe9ff', 0); under.position.set(1, -6, -2); scene.add(under);
  const lamp = new THREE.DirectionalLight('#dfe8ff', 0); lamp.position.set(6, 3.2, -8); scene.add(lamp);   // held low at the open side, for black paint
  const PINK = rim.color.clone(), CYAN = side.color.clone(), WHITE = new Color('#f1f1ee');
  const jet = new THREE.PointLight('#5fdcff', 0, 7, 1.6); scene.add(jet);

  // ---------- the pad
  const time = { value: 0 }, mirrorOf = 512;
  const pad = new Reflector(new THREE.CircleGeometry(40, 72), { textureWidth: mirrorOf, textureHeight: mirrorOf, clipBias: 0.002, multisample: 0, shader: {
    name: 'WetPad', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time, eye: { value: new Vector3() }, ink: { value: new Color('#e040fb') } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vAt; void main() { vUv = textureMatrix * vec4(position, 1.); vAt = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform vec3 eye; uniform vec3 ink; varying vec4 vUv; varying vec3 vAt;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      vec2 drop(vec2 p) {   // rings where rain lands
        vec2 c = floor(p), push = vec2(0.);
        float h = hash(c), t = fract(time * .9 + h * 7.); vec2 d = p - c - .5 - (vec2(hash(c + 3.), hash(c + 5.)) - .5) * .5; float l = length(d);
        return d / max(l, .01) * sin((l - t * .45) * 60.) * smoothstep(.07, 0., abs(l - t * .45)) * (1. - t) * step(h, .5);
      }
      void main() {
        vec2 p = vAt.xz; float far = length(p), wet = smoothstep(.34, .62, noise(p * .55) * .7 + noise(p * 2.3) * .3);
        vec2 bend = (vec2(noise(p * 5.), noise(p * 5. + 9.)) - .5) * mix(.05, .008, wet) + drop(p * 2.4) * .006 * wet; vec2 uv = vUv.xy / vUv.w + bend;
        vec3 m = vec3(0.); float w = mix(.011, .0025, wet);
        for (int i = -2; i <= 2; i++) m += texture2D(tDiffuse, uv + vec2(float(i) * .3, float(i)) * w).rgb; m /= 5.;
        float grain = noise(p * 42.) * .5 + noise(p * 110.) * .5; vec3 base = vec3(.021, .021, .026) * (.6 + .9 * grain) * mix(1.25, .55, wet);
        float rings = min(abs(far - 4.6), min(abs(far - 4.75), abs(far - 9.))), soft = fwidth(far); float line = 1. - smoothstep(.012, .012 + soft * 1.5, rings);
        float look = pow(1. - abs(normalize(eye - vAt).y), 3.);
        vec3 c = base + m * mix(.14, .5, wet) * (.45 + .55 * look) + ink * line * .16 * (.5 + .5 * grain);
        gl_FragColor = vec4(mix(c, vec3(.0021, .0021, .003), smoothstep(12., 36., far)), 1.);
      }` } });
  pad.rotation.x = -Math.PI / 2; scene.add(pad);
  const shade = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.ShadowMaterial({ opacity: 0.62 })); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.002; shade.receiveShadow = true; scene.add(shade);

  // ---------- rain
  const drops = 520, at = new Float32Array(drops * 6), end = new Float32Array(drops * 2);
  for (let i = 0; i < drops; i++) { const r = 3 + 13 * Math.sqrt(Math.random()), a = Math.random() * 6.283, y = Math.random() * 9; at.set([r * Math.cos(a), y, r * Math.sin(a), r * Math.cos(a), y, r * Math.sin(a)], i * 6); end[i * 2 + 1] = 1; }
  const rainShape = new THREE.BufferGeometry(); rainShape.setAttribute('position', new THREE.BufferAttribute(at, 3)); rainShape.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const rain = new THREE.LineSegments(rainShape, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time }, vertexShader: 'attribute float end; uniform float time; varying float v; void main() { vec3 p = position; p.y = mod(p.y - time * 7.5, 9.) + end * .34; v = end; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'varying float v; void main() { gl_FragColor = vec4(.62, .74, .9, .17 * v); }' }));
  rain.frustumCulled = false; scene.add(rain);

  return { scene, key, jet, pad, rain, set({ t, target, eye, below = 0, high = 0, plain = false, reach = 5, lamp: held = 0, even = 0 }) {
    // a sampled shade has to read true: in the cabin and the engine views the colored lights turn white and drop
    rim.color.lerpColors(PINK, WHITE, even); side.color.lerpColors(CYAN, WHITE, even); rim.intensity = 2.4 - 1.5 * even; side.intensity = 1.2 - 0.6 * even; key.intensity = 2.6 - 0.8 * even; fill.intensity = 1.1 - 0.5 * even;
    time.value = t; pad.material.uniforms.eye.value.copy(eye); pad.visible = shade.visible = eye.y > 0.02 && !plain && high < 40; rain.position.set(target.x, Math.max(0, target.y - 4), target.z); rain.visible = !plain && eye.y > 0; under.intensity = 2.6 * below; lamp.intensity = 5 * held;
    key.target.position.copy(target); key.position.copy(target).add(new Vector3(3.5, 9, -5)); const c = key.shadow.camera;
    if (c.right !== reach) { c.left = c.bottom = -reach; c.right = c.top = reach; c.near = 1; c.far = 24; c.updateProjectionMatrix(); }
  } };
}
