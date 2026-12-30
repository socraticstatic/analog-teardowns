// Written by scripts/build-es.mjs from spinner/live.js. Change that file, not this one.
// The page: six chapters over three cars, one camera that travels between them, and one slider that means what the chapter needs.
import { labels, columns } from "../../shared/labels.js";
import * as THREE from 'three';
import { EffectComposer } from "../../vendor/three-0.160/postprocessing/EffectComposer.js";
import { RenderPass } from "../../vendor/three-0.160/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "../../vendor/three-0.160/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "../../vendor/three-0.160/postprocessing/OutputPass.js";
import { CARS, build } from './cars.js';
import { displacement, flight, smooth } from "../../spinner/motion.js";
import { city } from "../../spinner/city.js";
import { stage } from "../../spinner/stage.js";

const $ = (id) => document.getElementById(id), { Vector3 } = THREE, RAD = Math.PI / 180;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t);
const fail = (why) => { console.error(why); $('boot').hidden = true; $('nogl').hidden = false; };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { fail(e); throw e; }
renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;

const set = stage(renderer), garage = await build().catch((e) => { fail(e); throw e; });
for (const id of CARS) set.scene.add(garage.cars[id].root);
let town = null;   // made the first time someone sits down
const LENS = 30, camera = new THREE.PerspectiveCamera(LENS, 1, 0.1, 200);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.5, 1);
composer.addPass(new RenderPass(set.scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

// ---------- chapters
const YEAR = { 1982: '2019', k: 'K, 2049', 2099: '2099' }, percent = (v) => `${Math.round(v * 100)}%`;
const PLACE = { 1982: [0.4, -2.75], k: [0, 0], 2099: [-0.4, 2.75] };
// a spot on a piece of a car, wherever that piece has gone
const on = (piece, x, y, z) => () => {   // a piece can sit inside another that has moved too
  const at = new Vector3(x, y, z), root = garage.cars[S.car].root;
  for (let g = garage.cars[S.car].G[piece]; g && g !== root; g = g.parent) at.add(g.position);
  return at.add(root.position);
};
const bit = (piece, x, y, z) => () => garage.cars['1982'].engine.g[piece].localToWorld(new Vector3(x, y, z));
const CHAPTERS = [
  { id: 'cars', nav: "Autos", title: "Tres autos de policía, ochenta años de lluvia",
    text: "Syd Mead dibujó el primero para Blade Runner, ambientada en 2019. K vuela el segundo en 2049. El tercero es de la serie ambientada en 2099.",
    basis: "El auto de 2019 sigue dos planos del departamento de arte. El de K sigue un kit con licencia, y su color, una fotografía. No hay nada publicado sobre el tamaño del auto de 2099, así que está trazado de fotografías. El equipo de los techos del primero y el tercero se omite. Un estudio de aficionado, sin relación con los dueños de las películas.",
    view: { target: [0.1, 0.75, 0], w: 10.6, h: 4.4, tall: [8.2, 7.5], az: 56, el: 17 }, all: true,
    marks: [['2019', "15 ft 5 in de largo", [0.2, 1.3, -2.75], 1], ['2049', "16 ft 10 in, según el kit", [-0.5, 1.36, 0], 1], ['2099', "unos 18 ft, según fotografías", [-0.9, 1.33, 2.75], 1]] },
  { id: 'lift', nav: "Despegar", pick: CARS, title: { 1982: "Las ruedas se pliegan dentro de sus cubiertas", k: "La tercera rueda sube bajo la cola", 2099: "Nada se pliega. Solo se va" },
    text: { 1982: "Dos bielas llevan cada rueda delantera hacia adentro y hacia arriba las mismas diez pulgadas, sin inclinarla nunca. Las ruedas traseras suben sobre brazos de arrastre, y unas tapas se cierran bajo el par delantero.", k: "Una horquilla lleva la rueda trasera, y dos amortiguadores de gas toman su peso. Las ruedas delanteras se quedan donde están, dentro de los brazos largos.", 2099: "Ninguna fotografía muestra una rueda en este auto. Su elevación se dibuja como cuatro ventiladores en la cola, detrás de la cabina." },
    basis: { 1982: "El recorrido sigue la vista frontal del departamento de arte. Las bielas, los brazos y los ventiladores son una deducción.", k: "La rueda que se pliega está en la película. La horquilla, los amortiguadores y los ventiladores son una deducción.", 2099: "La carrocería está trazada de fotografías. El armazón y los ventiladores son una deducción." },
    slide: ["Elevación", percent, 0], play: 7, ghost: 0.8, view: { target: [0.1, 0.78, 0], w: 6.0, h: 2.7, tall: [5.6, 4.2], az: 52, el: 7 }, rise: true,
    marks: { 1982: [["Bielas plegables", "un cuarto de vuelta", on('front', 1.52, 0.5, -0.8), 1], ["Brazo de arrastre", '', on('rear', -0.95, 0.4, -0.56), 1], ["Ventilador de elevación", "uno de seis", on('fans', 0.6, 0.25, -0.3)], ["Cuatro cilindros opuestos", "detrás de los asientos", on('engine', -1.5, 0.75, 0)]],
      k: [["Horquilla", "gira 25 grados", on('frame', -1.3, 0.48, -0.24), 1], ["Amortiguador de gas", '', on('frame', -1.27, 0.8, -0.24)], ["Armazón de tubo", '', on('frame', -0.96, 1.15, -0.3), 1], ["Brazo delantero", "dentro de la cápsula", on('arms', 1.75, 0.47, -0.78), 1]],
      2099: [["Ventilador de elevación", "uno de cuatro", on('fans', -1.22, 0.38, -0.34), 1], ["Armazón de la cola", '', on('frame', -1.5, 1.24, -0.54), 1], ["Soporte de la cápsula", '', on('mounts', 1.6, 0.3, -0.53), 1]] } },
  { id: 'apart', nav: "Piezas", pick: CARS, title: { 1982: "Un auto de exhibición sobre un piso Volkswagen", k: "Una piel colgada de un armazón de tubo", 2099: "Trazado por fuera, conjetura por dentro" },
    text: { 1982: "El taller de Gene Winfield construyó el auto de tamaño real sobre un chasis Volkswagen. Quita la carrocería y eso es lo que queda: un piso plano, un túnel y el motor detrás.", k: "Los autos hechos para la película eran de fibra de vidrio sobre armazones soldados. Aquí el armazón envuelve la cabina y lleva la tercera rueda.", 2099: "Los paneles salen de fotografías del modelo de diseño. Detrás hay una de las maneras en que podría estar armado." },
    basis: { 1982: "El chasis Volkswagen está documentado. Aquí cada pieza se deduce para que quepa en la carrocería medida.", k: "La fibra de vidrio sobre armazones soldados está documentada. Este armazón se deduce para que quepa en la carrocería.", 2099: "Los paneles están trazados. El armazón, los soportes y las celdas de energía son una deducción, y la parte inferior es una conjetura." },
    slide: ["Desarmada", percent, 1], view: { target: [0.15, 1.45, 0], w: 6.9, h: 4.5, tall: [6.2, 6.4], az: 50, el: 13 }, reach: 26,
    marks: { 1982: [["Luces del techo", '', on('roof', -0.6, 1.3, -0.2)], ["Cúpula", '', on('canopy', 0.5, 1.05, -0.3), 1], ["Carrocería", '', on('hull', -1.9, 0.85, -0.6), 1], ["Cabina", "dos asientos, sin volante", on('cabin', 0.3, 0.8, -0.4), 1], ["Puerta", '', on('door_l', 0.2, 0.6, -0.95)], ["Piso", '', on('pan', 0.9, 0.25, -0.3), 1], ["Cuatro cilindros opuestos", "1.6 litros", on('engine', -1.6, 0.75, -0.2)], ["Bielas plegables", '', on('front', 1.52, 0.44, -0.8)], ["Cubierta de la rueda", '', on('pod_l', 2, 1.05, -0.78), 1]],
      k: [['Pilotfish', "el explorador del techo", on('pilotfish', -1.4, 1.2, 0), 1], ["Vidrio", '', on('k_glass', 0.6, 1.15, 0)], ["Carrocería", '', on('k_body', -1.6, 1.15, -0.5), 1], ["Cabina", "dos palancas", on('tub', 0.4, 0.8, -0.3), 1], ["Puerta", "se abre la izquierda", on('k_door', 0, 0.9, -1.1)], ["Base", '', on('dock', -1.8, 0.98, 0)], ["Celda de energía", "una de dos", on('cells', -1.5, 0.92, -0.6), 1], ["Armazón de tubo", '', on('frame', 0.6, 0.29, -0.45), 1], ["Brazo delantero", '', on('arms', 1.75, 0.47, -0.78)]],
      2099: [["Cuerpo de la cabina", '', on('cabin', -0.2, 1.3, 0), 1], ["Puerta", "se abre desde el techo", on('door_l', 0, 0.9, -0.85)], ["Cola", '', on('tail', -2.1, 1.1, -0.4), 1], ["Cabina", "asientos vistos, tablero deducido", on('interior', 0, 0.8, -0.3), 1], ["Cápsula", '', on('pods', 2.3, 0.7, -0.95), 1], ["Soporte de la cápsula", '', on('mounts', 1.8, 0.28, -0.53)], ["Armazón de la cola", '', on('frame', -1.0, 0.24, -0.6), 1], ["Vientre", "una conjetura", on('underside', 0.6, 0.17, -0.7)]] } },
  { id: 'cut', nav: "Abierta en corte", pick: CARS, title: { 1982: "Cortado hasta la mitad", k: "Todo detrás de los asientos", 2099: "Una cola larga con espacio por llenar" },
    text: { 1982: "La piel sale de un lado, una capa a la vez. Las piezas de adentro se dibujaron para el espacio que deja, y se comprobaron contra él.", k: "La cabina termina a la mitad. La rueda, sus amortiguadores, las celdas de energía y la base del pilotfish comparten el resto.", 2099: "El armazón va detrás del mamparo, con cuatro ventiladores y dos celdas de energía dentro." },
    basis: { 1982: "La carrocería queda a menos de una pulgada de los planos en la mayor parte de su superficie. Lo de adentro es una deducción.", k: "La carrocería es el modelo de Lor.Hang.Chuan (CC BY 4.0), ajustado al kit. Lo que hay dentro aquí es una deducción.", 2099: "La carrocería tiene un margen de cerca del diez por ciento, y su tono sale de una sola foto fija, oscura. Lo de adentro es una deducción." },
    slide: ["Piel retirada", percent, 1], view: { target: [0, 0.68, 0], w: 5.7, h: 2.2, tall: [5.5, 3.6], az: 74, el: 9 }, slice: true,
    marks: { 1982: [["Cuatro cilindros opuestos", '', on('engine', -1.55, 0.78, 0), 1], ["Tambor de escape", '', on('engine', -1.8, 0.5, -0.6)], ["Piso", '', on('pan', 0.2, 0.235, -0.55), 1], ["Bielas plegables", '', on('front', 1.52, 0.44, -0.8), 1]],
      k: [["Base", "para el pilotfish", on('dock', -1.5, 0.985, -0.3), 1], ["Celda de energía", '', on('cells', -1.4, 0.95, -0.6)], ["Tercera rueda", '', on('frame', -1.53, 0.36, -0.25), 1], ["Armazón de tubo", '', on('frame', 0.2, 0.28, -0.45), 1], ["Brazo delantero", '', on('arms', 1.75, 0.47, -0.78)]],
      2099: [["Ventiladores de elevación", '', on('fans', -1.22, 0.39, -0.34), 1], ["Celda de energía", '', on('cells', -1.8, 0.95, -0.36), 1], ["Armazón de la cola", '', on('frame', -0.93, 0.8, -0.7)], ["Soporte de la cápsula", '', on('mounts', 1.5, 0.3, -0.53), 1]] } },
  { id: 'engine', nav: "Motor", pick: ['1982'], solo: true, title: "Bajo los reactores, cuatro cilindros opuestos",
    text: "El dossier de prensa de la película le daba al auto tres clases de motor: combustión, reacción y antigravedad. Un chasis Volkswagen solo lleva el primero. Sus pistones se separan por pares, así que gira suave sin eje de equilibrio.",
    basis: `No consta qué motor Volkswagen llevaba el auto. Este es un 1600, por su diámetro, carrera y biela publicados: ${Math.round(displacement * 1e6).toLocaleString('en')} cc. Las piezas fundidas están simplificadas. Sus tonos salen de fotografías de otros motores Volkswagen de cuatro cilindros, o son estimados.`,
    slide: ["Desarmada", percent, 0], runs: true, view: { target: [-1.42, 0.56, 0], w: 1.95, h: 1.05, tall: [1.75, 1.6], az: 128, el: 20 }, spread: [-1.5, 0.62, 0, 2.75, 1.65, 2.6, 2.5], late: true,
    marks: { 1982: [["Cigüeñal", "carrera de 69 mm", bit('crank', -0.03, 0.03, 0), 1], ["Cárter", "se parte por la mitad", bit('case_l', -0.1, 0.09, -0.06)], ["Cilindro", "diámetro de 85.5 mm", () => garage.cars['1982'].engine.sets[2].barrel.localToWorld(new Vector3(0, 0.05, -0.16)), 1], ["Culata", "una por cada dos cilindros", bit('head_l', 0, 0.05, -0.25), 1], ["Tapa de balancines", '', bit('cover_l', 0, 0.03, -0.34)], ["Carcasa del ventilador", "enfriado por aire", bit('shroud', 0.08, 0.34, 0), 1], ["Generador", "mueve el ventilador", bit('dynamo', -0.1, 0.26, 0)], ["Volante de inercia", '', bit('wheel', 0.16, 0.13, 0)], ["Caja de cambios", "delante del motor", bit('gearbox', 0.45, 0.1, 0), 1], ["Carburador", "uno por lado", bit('carb_l', -0.02, 0.23, -0.25)], ["Tambor de escape", '', bit('drum_l', -0.25, 0.12, -0.59)]] } },
  { id: 'cabin', nav: "Cabina", pick: CARS, title: { 1982: "Dos asientos y ningún volante", k: "Dos controles, pantallas viejas", 2099: "Asientos de una fotografía, tablero del mismo taller" },
    text: { 1982: "Los planos le dan al piloto un control de mando y un control de freno. Las dos puertas suben desde el frente. Sigue deslizando y la cabina sale del auto.", k: "Un control está junto a la puerta, otro entre los asientos, y una pantalla entra en un brazo. Las pantallas se dibujaron para verse viejas y poco fiables. Sigue deslizando y la cabina sale en piezas.", 2099: "Cuero pardo en una carcasa clara y dura, acanalado en la zona lumbar, con la bisagra y las barras a la vista. Sigue deslizando y la cabina sale en piezas." },
    basis: { 1982: "Dispuesta según el plano de la cabina del departamento de arte y la película. Las bisagras y los cinturones son una deducción.", k: "Cuatro fotogramas muestran la visera de los instrumentos, sus pantallas, la placa del oficial, la pantalla en su brazo y el control junto a la puerta. Los asientos siguen uno de ellos y una fotografía. Las medidas son una deducción, y lo demás también. El cuerpo que los rodea es el modelo de Lor.Hang.Chuan (CC BY 4.0).", 2099: "Una foto fija de la producción muestra los asientos, el aro de la puerta, el apoyapiés, las mangueras y la bandeja detrás de los asientos. Ninguna fotografía que hayamos encontrado muestra el tablero: se dedujo, junto con el panel superior, la consola y el piso, del muro de control del LAPD del mismo departamento de arte. Sus colores son estimados." },
    slide: ["Las puertas y luego la cabina", (v) => (v <= 0.5 ? `puertas ${percent(v * 2)}` : `cabina fuera ${percent(v * 2 - 1)}`), 0.5], view: { 1982: { target: [0.05, 0.98, -0.2], w: 5.6, h: 2.7, tall: [3.6, 3.1], az: 80, el: 20, out: { target: [0.15, 1.82, 0], w: 2.9, h: 1.7, tall: [2.5, 2.2], az: 62, el: 26 } }, k: { target: [-0.05, 1.12, -0.2], w: 6.3, h: 3, tall: [3.2, 3.1], az: 104, el: 24, out: { target: [0.12, 1.66, 0], w: 3.7, h: 2.3, tall: [3.3, 2.8], az: 118, el: 20 } }, 2099: { target: [0, 0.92, -0.2], w: 6.4, h: 2.5, tall: [3.3, 3.0], az: 80, el: 8, out: { target: [0.12, 1.78, 0], w: 3.7, h: 2.2, tall: [3.1, 2.7], az: 66, el: 22 } } }, cabin: true,
    marks: { 1982: [["Consola principal", "tres pantallas", on('cabin', 0.5, 0.84, -0.3), 1], ["Altavoces", "alrededor del reposacabezas", on('cabin', -0.5, 1.03, -0.43), 1], ["Cinturones", '', on('cabin', -0.5, 0.56, -0.35), 1], ["Control de mano", '', on('cabin', 0.1, 0.62, -0.62), 1], ["Consola central", '', on('cabin', -0.1, 0.62, 0)]], k: [["Visera de instrumentos", "de fotogramas", on('dash', 0.62, 0.94, -0.4)], ["Placa del oficial", "de fotogramas", on('dash', 0.59, 0.84, 0.12)], ["Pantalla del brazo", "de un fotograma", on('screen', 0.33, 0.925, 0.12)], ["Panel superior", "deducida", on('over', 0.32, 1.23, 0), 1], ["Reposacabezas", "de una fotografía", on('head_r', -0.6, 1.08, 0.43)], ["Asiento", "de una fotografía", on('cushion_l', -0.36, 0.8, -0.43), 1], ["Cinturón de cinco puntos", '', on('belt_l', -0.2, 0.54, -0.43)], ["Carcasa del asiento", '', on('shell_l', -0.42, 0.8, -0.64)], ["Rieles del asiento", '', on('rail_l', -0.3, 0.38, -0.58)], ["Consola", "deducida", on('console', -0.3, 0.6, -0.08)], ["Control de la puerta", "de un fotograma", on('column', 0.43, 0.7, -0.63)], ["Mamparo", "deducida", on('back', -0.65, 1.0, 0.3)]], 2099: [["Tablero", "deducida", on('dash', 0.85, 0.92, -0.45), 1], ["Asiento", "visto en la foto fija", on('seat_l', -0.42, 0.86, -0.42), 1], ["Panel superior", "deducida", on('over', 0.04, 1.236, 0), 1], ["Control de la puerta", "deducida", on('column', 0.17, 0.82, -0.64), 1], ["Aro de la puerta", 'seen', on('interior', -0.2, 1.21, -0.56)], ["Mamparo", "deducida", on('back', -0.78, 1.0, -0.55)]] } },
  // eye: where the pilot's eyes are, in the car's own meters. From here the hand turns the head, not the car
  { id: 'seat', nav: "Asiento", pick: CARS, title: { 1982: "El asiento del piloto, 2019", k: "El asiento de K, 2049", 2099: "El asiento del piloto, 2099" },
    text: { 1982: "Vas sentado abajo, bajo una sola cúpula curva, con la consola entre los dos asientos. Pulsa Despegar y arrastra para mirar alrededor.", k: "Dos pantallas van bajo una visera honda, con la placa de K al lado y una tercera pantalla en un brazo. Pulsa Despegar y arrastra para mirar alrededor.", 2099: "Un control está junto a la puerta y otro entre los asientos, con las pantallas de frente y los interruptores arriba. Pulsa Despegar y arrastra para mirar alrededor." },
    basis: { 1982: "El ojo está a la altura del reposacabezas. La cabina sigue el plano del departamento de arte. La ciudad es inventada.", k: "El ojo está a la altura del reposacabezas. El tablero sigue fotogramas, con medidas deducidas. La consola y el panel superior son una deducción. El auto del museo Petersen tiene volante, que ningún fotograma de la cabina en vuelo muestra. La ciudad es inventada.", 2099: "El ojo está a la altura del reposacabezas. El tablero, las pantallas y el panel superior son una deducción, y sus colores, estimados: ninguna fotografía que hayamos encontrado los muestra. La ciudad es inventada." },
    seat: true, slide: ["Altura", (v) => (flight(v).y < 0.5 ? "en la base" : `a ${Math.round(flight(v).y)} m`), 0], play: 16, start: "Despegar", view: { 1982: { eye: [-0.3, 1.0, -0.42], az: 180, el: 12 }, k: { eye: [-0.32, 1.06, -0.43], az: 180, el: 10 }, 2099: { eye: [-0.3, 1.06, -0.42], az: 180, el: 10 } },
    marks: { 1982: [["Consola principal", "tres pantallas", on('cabin', 0.5, 0.84, -0.3), 1], ["Control de mano", '', on('cabin', 0.1, 0.62, -0.62), 1], ["Consola central", '', on('cabin', -0.1, 0.62, 0)]], k: [["Panel de instrumentos", "de fotogramas", on('dash', 0.55, 0.635, -0.5), 1], ["Pantalla del brazo", "de un fotograma", on('screen', 0.33, 0.925, 0.12), 1], ["Panel superior", "deducida", on('over', 0.32, 1.23, 0), 1], ["Consola", "teclas, palanca, apoyabrazos", on('console', 0, 0.6, -0.08)]], 2099: [["Tablero", "deducida", on('dash', 0.56, 0.96, -0.42), 1], ["Panel superior", "deducida", on('over', 0.02, 1.18, 0), 1]] } },
];
const view = () => C().view[S.car] ?? C().view;
const S = { n: -1, car: '1982', still: calm.matches, playing: false, time: 4, crank: 0.5, whirl: 0, values: Object.fromEntries(CHAPTERS.map((c) => [c.id, c.slide ? c.slide[2] : 0])) };
const C = () => CHAPTERS[S.n], said = (x) => (typeof x === 'string' ? x : x[S.car]);

// ---------- controls
const button = (parent, label, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = act; $(parent).append(b); return b; };
const navs = CHAPTERS.map((c, i) => button('chapters', c.nav, () => open(i)));
const cars = CARS.map((k) => [k, button('cars', YEAR[k], () => { S.car = k; if (C().play && !C().seat && !calm.matches) { S.values[C().id] = 0; S.playing = true; } sync(); measure(); })]);
$('still').onclick = () => { S.still = !S.still; sync(); };
$('slide').oninput = () => { S.playing = false; S.values[C().id] = $('slide').value / 1000; sync(); };
$('go').onclick = () => { S.playing = !S.playing; if (S.playing && S.values[C().id] >= 1) S.values[C().id] = 0; sync(); };

const put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
function sync() {
  const c = C(), v = S.values[c.id];
  $('panel').classList.toggle('inside', !!c.seat); put('title', said(c.title)); put('text', said(c.text)); const basis = `${said(c.basis)}${guesses(c) && !c.solo ? " Las piezas marcadas como estimadas tienen también un color estimado." : ''} <a href="../sources.html#spinner">Fuentes</a>`; if ($('basis').innerHTML !== basis) $('basis').innerHTML = basis;
  navs.forEach((b, i) => (i === S.n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  $('cars').hidden = !c.pick || c.pick.length < 2; $('scrub').hidden = !c.slide; $('go').hidden = !c.play;
  cars.forEach(([k, b]) => b.setAttribute('aria-pressed', k === S.car));
  put('still', S.still ? "Seguir" : "Pausar"); $('still').setAttribute('aria-label', S.still ? "Echar a andar la lluvia y el motor" : "Pausar la lluvia y el motor"); put('go', S.playing ? "Pausar" : v >= 1 ? "Otra vez" : v > 0 ? "Iniciar" : c.start ?? "Iniciar");
  slider(); dirty = true;
}
function slider() {
  const c = C(); if (!c.slide) return;
  const v = S.values[c.id]; put('what', c.slide[0]); put('value', c.slide[1](v));
  $('slide').value = Math.round(v * 1000); $('slide').setAttribute('aria-valuetext', c.slide[1](v));
}
function open(n, instantly = false) {
  if (n === S.n) { hand.az = hand.el = 0; hand.zoom = 1; dirty = true; return; }
  from = instantly ? null : { ...now, target: now.target.clone() }; travel = instantly || calm.matches ? 1 : 0;
  if (S.n >= 0 && C().seat) { if (from) from.target.sub(away()); S.values.seat = 0; }   // back to the pad before the camera leaves the car
  S.n = n; hand.az = hand.el = 0; hand.zoom = 1;
  const c = C(); if (c.pick && !c.pick.includes(S.car)) S.car = c.pick[0];
  S.playing = !!c.play && !calm.matches && !c.seat;
  if (S.playing) S.values[c.id] = 0;
  history.replaceState(null, '', `#${c.id}`);
  sync(); measure();
}

// ---------- camera: a target, a distance and two angles, carried from chapter to chapter
const hand = { az: 0, el: 0, zoom: 1 }, now = { target: new Vector3(0, 1, 0), dist: 20, fov: LENS, az: 50, el: 9, x: 0, y: 0 };
let from = null, travel = 1, dirty = true, W = 1, H = 1, frame = { left: 0, right: 0, top: 0, bottom: 0 };
function measure() {   // the part of the screen the words leave free
  const p = $('panel').getBoundingClientRect(), n = $('chapters').getBoundingClientRect(), side = p.width < W * 0.6;
  frame = side ? { left: p.right, right: 0, top: 50, bottom: H - n.top } : { left: 0, right: 0, top: 56, bottom: H - p.top };
}
function goal() {
  if (C().seat) {   // the eye stays put and the look turns around it; zoom narrows the view instead of moving in
    const v = view(), az = v.az + hand.az, el = clamp(v.el + hand.el, -75, 75), a = az * RAD, e = el * RAD, upright = W < H;
    const back = new Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), -Math.cos(e) * Math.sin(a));
    return { target: new Vector3(...v.eye).add(away()).sub(back), dist: 1, fov: clamp((upright ? 88 : 66) * hand.zoom, 20, 100), az, el, x: (frame.right - frame.left) / 2 * 0.6, y: (frame.bottom - frame.top) / 2 };
  }
  const c = C(), v = view(), w = W - frame.left - frame.right, h = Math.max(120, H - frame.top - frame.bottom), upright = w < h, tan = Math.tan(LENS * RAD / 2);
  let [vw, vh] = upright && v.tall ? v.tall : [v.w, v.h]; const target = new Vector3(...v.target);
  if (c.spread) { const [x, y, z, ww, hh, tw, th] = c.spread, t = ease(S.values[c.id]); target.lerp(new Vector3(x, y, z), t); vw += ((upright ? tw : ww) - vw) * t; vh += ((upright ? th : hh) - vh) * t; }
  let { az, el } = v;
  if (c.cabin) { const t = ease(takeOut()), o = v.out, [ow, oh] = upright ? o.tall : [o.w, o.h]; target.lerp(new Vector3(...o.target), t); vw += (ow - vw) * t; vh += (oh - vh) * t; az += (o.az - az) * t; el += (o.el - el) * t; }
  if (c.rise) target.y += height() * 0.72;
  return { target, fov: LENS, dist: Math.max(vh / h, vw / w) * H / (2 * tan) * hand.zoom, az: az + hand.az, el: clamp(el + hand.el, -70, 85), x: (frame.right - frame.left) / 2, y: (frame.bottom - frame.top) / 2 };
}
function aim() {
  const g = goal(), t = ease(travel);
  if (travel < 1 && from) {
    const turn = ((g.az - from.az + 540) % 360) - 180;
    now.dist = Math.exp(Math.log(from.dist) + (Math.log(g.dist) - Math.log(from.dist)) * t);
    // hold the far target steady while closing in: the move across is paced by the distance still to go
    const k = Math.abs(g.dist - from.dist) < 1e-3 ? t : (now.dist - from.dist) / (g.dist - from.dist);
    now.target.lerpVectors(from.target, g.target, clamp(k)); now.az = from.az + turn * t; now.el = from.el + (g.el - from.el) * t; now.fov = from.fov + (g.fov - from.fov) * t;
    now.x = from.x + (g.x - from.x) * t; now.y = from.y + (g.y - from.y) * t;
  } else Object.assign(now, g);
  const a = now.az * RAD, e = now.el * RAD;
  camera.position.set(Math.cos(e) * Math.cos(a), Math.sin(e), -Math.cos(e) * Math.sin(a)).multiplyScalar(now.dist).add(now.target);
  camera.fov = now.fov; camera.near = Math.max(0.03, now.dist * 0.04); camera.far = C().seat ? 2000 : now.dist + 60; camera.aspect = W / H;
  camera.lookAt(now.target); camera.setViewOffset(W, H, now.x, now.y, W, H);
}
const touches = new Map(); let gap = 0;
$('view').onpointerdown = (e) => { $('view').setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
$('view').onpointermove = (e) => {
  const p = touches.get(e.pointerId); if (!p) return;
  const way = C().seat ? -0.6 : 1;   // from inside, the cabin follows the finger
  if (touches.size === 1) { hand.az -= (e.clientX - p[0]) * 0.32 * way; hand.el = clamp(hand.el + (e.clientY - p[1]) * 0.24 * way, -70 - view().el, 85 - view().el); }
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / d); gap = d; }
  dirty = true;
};
$('view').onpointerup = $('view').onpointercancel = (e) => { touches.delete(e.pointerId); gap = 0; };
const zoom = (k) => { hand.zoom = clamp(hand.zoom * k, 0.12, 3); dirty = true; };
$('view').addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)); }, { passive: false });
addEventListener('keydown', (e) => {
  if (e.target.matches('input') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') open((S.n + (e.key === 'ArrowRight' ? 1 : CHAPTERS.length - 1)) % CHAPTERS.length);
  else if (e.key === '+' || e.key === '=') zoom(0.85); else if (e.key === '-') zoom(1 / 0.85);
});

// ---------- somebody was here before you, and folded this. Type its name.
const NS = 'http://www.w3.org/2000/svg';
let typed = '';
addEventListener('keydown', (e) => {
  if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
  typed = (typed + e.key.toLowerCase()).slice(-7);
  if (typed !== 'unicorn' || $('folded')) return;
  const paper = document.createElementNS(NS, 'svg');
  paper.id = 'folded'; paper.setAttribute('viewBox', '0 0 120 110'); paper.setAttribute('aria-hidden', 'true');
  paper.style.cssText = 'position:absolute;right:5vw;bottom:96px;width:112px;pointer-events:none;filter:drop-shadow(0 6px 10px #000)';
  for (const [points, fill] of [
    ['84,30 116,2 91,37', '#f6f3ec'],              // horn
    ['70,34 90,24 108,48 98,54 84,46', '#d9d4c8'],  // head
    ['70,34 84,46 74,72 54,58', '#f1ede3'],         // neck
    ['70,34 54,58 58,36', '#aaa598'],               // mane
    ['54,58 74,72 34,78 22,54', '#cfcabd'],         // back
    ['22,54 34,78 4,70 10,48', '#e9e4d8'],          // tail
    ['60,74 74,72 72,106 66,106', '#f1ede3'],       // legs
    ['74,72 80,62 84,102 79,102', '#a39e91'],
    ['34,78 24,74 22,106 28,106', '#a39e91'],
    ['34,78 46,76 42,106 36,106', '#e9e4d8'],
  ]) { const fold = document.createElementNS(NS, 'polygon'); fold.setAttribute('points', points); fold.setAttribute('fill', fill); paper.append(fold); }
  document.body.append(paper);
  setTimeout(() => paper.remove(), 9000);
});

// ---------- names, each on a line to its part (../shared/labels.js keeps them from blinking)
const marks = labels($('marks'));
// what no source shows is marked on the piece itself
const OURS = {
  1982: ["Bielas plegables", "Brazo de arrastre", "Ventilador de elevación", "Piso", "Tambor de escape", "Cinturones", "Cárter", "Culata", "Tapa de balancines", "Carcasa del ventilador", "Generador", "Volante de inercia", "Caja de cambios", "Carburador"],
  k: ["Horquilla", "Amortiguador de gas", "Armazón de tubo", "Brazo delantero", "Base", "Celda de energía", "Panel superior", "Cinturón de cinco puntos", "Carcasa del asiento", "Rieles del asiento", "Consola", "Mamparo"],
  2099: ["Ventilador de elevación", "Ventiladores de elevación", "Armazón de la cola", "Soporte de la cápsula", "Celda de energía", "Vientre"],
};
// of those, the parts whose color no photograph shows either: shape and color are both an estimate
const GUESSED = {
  1982: ["Brazo de arrastre", "Ventilador de elevación", "Piso", "Tambor de escape", "Cinturones", "Generador", "Volante de inercia", "Caja de cambios"],
  k: ["Amortiguador de gas", "Armazón de tubo", "Brazo delantero", "Base", "Celda de energía", "Panel superior", "Cinturón de cinco puntos", "Carcasa del asiento", "Rieles del asiento", "Consola", "Mamparo"],
  2099: ["Ventilador de elevación", "Ventiladores de elevación", "Armazón de la cola", "Soporte de la cápsula", "Celda de energía"],
};
const guesses = (c) => ((Array.isArray(c.marks) ? [] : c.marks?.[S.car]) ?? []).some(([name]) => GUESSED[S.car].includes(name));
let alive = false;
function names(dt) {
  const c = C(), small = W < 760 || H < 520, list = [], v = new Vector3();
  const showing = travel > 0.97 && !(c.id === 'apart' && S.values.apart < 0.7) && !(c.slice && S.values.cut < 0.6) && !(c.late && S.values.engine < 0.72) && !(c.cabin && S.values.cabin < 0.9) && !(c.seat && S.values.seat > 0.02);
  const all = Array.isArray(c.marks) ? c.marks : c.marks[S.car] ?? [];
  for (const [name, note, where, phone] of showing ? all : []) {
    if (small && !phone) continue;
    const p = typeof where === 'function' ? where() : v.set(...where).clone(); if (!p) continue;
    p.project(camera); if (p.z > 1) continue;
    const key = `${c.id} ${S.car} ${name}`, x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, s = marks.slack(key);
    if (x < frame.left - s || x > W + s || y < frame.top - s || y > H - frame.bottom + s) continue;
    list.push({ key, name, note: GUESSED[S.car].includes(name) ? "estimado" : OURS[S.car].includes(name) ? "deducida" : small && (c.all || c.id === 'apart') ? '' : note, x, y });
  }
  const wide = (m) => Math.max(m.name.length * (small ? 6.7 : 7.3), m.note.length * (small ? 6.4 : 6.7)) + 12;
  const lay = (ms) => {
    if (!c.all) { columns(ms, { left: small && c.hug ? 0 : frame.left, right: W - (small ? 4 : 22), foot: H - frame.bottom - 24, reach: small ? 20 : c.reach ?? 54, hug: small && c.hug, wide }); return; }
    // three cars close together: their names stand in a row above them
    const top = Math.min(...ms.map((m) => m.y)) - 44, line = ms;
    line.forEach((m, i) => { m.side = 0; m.ly = top; m.lx = Math.max(m.x, i ? line[i - 1].lx + wide(line[i - 1]) + 8 : 0); });
    for (let i = line.length - 1, end = W - 10; i >= 0; i--) { line[i].lx = Math.min(line[i].lx, end - wide(line[i]) - 8); end = line[i].lx; }
  };
  alive = marks.step(dt, list, { mid: frame.left + (W - frame.left) / 2, width: W - frame.left, lay, now: calm.matches, ratio, along: c.all ? 'x' : 'y', sides: !c.all });
}

// ---------- drawing
let ratio = Math.min(devicePixelRatio, 2), slow = 0, last = 0, drawn = false;
function resize() {
  W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); composer.setPixelRatio(ratio); composer.setSize(W, H);
  if (C()) sync();
  measure(); dirty = true;
}
const takeOut = () => clamp(S.values.cabin * 2 - 1);
const height = () => 1.05 * smooth(0.35, 1, S.values.lift);
// how far the car has flown from the pad. It hangs in the air by itself, so it moves a little
function away() {
  const f = flight(S.values.seat), sway = S.still ? 0 : smooth(3, 20, f.y); return new Vector3(f.x, f.y + Math.sin(S.time * 0.9) * 0.12 * sway, Math.sin(S.time * 0.53) * 0.2 * sway);
}
function draw(dt = 0) {
  const c = C(), v = S.values, arrive = clamp(travel * 1.5 - 0.2);
  for (const id of CARS) {
    const car = garage.cars[id], [x, z] = c.all ? PLACE[id] : [0, 0]; car.root.visible = c.all || id === S.car; if (!car.root.visible) continue;
    car.root.position.set(x, 0, z);
    const lift = c.rise ? v.lift : c.seat ? flight(v.seat).lift : 0, apart = c.id === 'apart' ? v.apart * arrive : 0;
    car.body.visible = !c.solo;
    if (car.engine) car.engine.root.userData.apart = c.id === 'engine' ? v.engine : 0;
    garage.pose(car, { lift, apart, doors: c.cabin ? ease(clamp(v.cabin * 2)) : 0, out: c.cabin ? takeOut() * arrive : 0, spin: 0, steer: 0, whirl: S.whirl, crank: S.crank, height: c.rise ? height() : 0, scout: 0, inner: !c.all && !(c.cabin && (id === '2099' || takeOut() > 0)) });
    garage.skin(car, { ghost: c.ghost ? c.ghost * arrive : 0, cut: c.slice ? v.cut * arrive : 0, ...(c.cabin && { ghost: 1.08 * smooth(0, 0.5, takeOut()) * arrive, inside: 0 }) });
    for (const [k, g] of Object.entries(car.G)) g.visible = c.solo ? k === 'engine' : !(c.cabin && ['canopy', 'roof', 'k_glass', 'pilotfish'].includes(k)) && !(c.all && k === 'pilotfish');
    if (c.seat) car.root.position.copy(away());
    if (c.rise) set.jet.position.set(0, height() * 0.5 + 0.12, 0);
  }
  set.jet.intensity = c.rise ? 26 * smooth(0.2, 0.6, v.lift) : 0; set.jet.color.set('#5fdcff');
  if (c.seat) {   // the light of the signs goes over the cabin as they pass
    const at = away(), n = Math.floor(at.x / 46), side = n % 2 ? 1 : -1; set.jet.color.set(['#ff3fd8', '#38c8ff', '#ff8a3c'][n % 3]); set.jet.intensity = 34 * smooth(12, 24, at.y) * Math.sin(Math.PI * (at.x / 46 - n)) ** 2; set.jet.position.set(at.x + 23 - (at.x - n * 46), at.y + 2.2, at.z + side * 3.2);
  }
  if (c.seat) { if (!town) { town = city(); set.scene.add(town.root); } }
  town?.set({ t: S.time, car: S.car, show: c.seat ? arrive : 0, tall: H * ratio });
  aim();
  set.set({ t: S.time, target: now.target, eye: camera.position, below: camera.position.y < 0.05 ? 1 : 0, high: c.seat ? flight(v.seat).y : 0, plain: !!c.solo, even: c.solo || c.cabin || c.seat ? arrive : 0, lamp: (c.slice ? 1 : c.cabin || c.seat ? 0.1 : 0) * (S.car === '1982' ? 0.3 : 1) * arrive, reach: c.all ? 6.5 : c.solo ? 1.7 : 4.4 });
  renderer.shadowMap.needsUpdate = true; bloom.strength = c.solo ? 0.08 : 0.26;
  composer.render(); names(dt);
}
function loop(ms) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (ms - last) / 1000 || 0.016); last = ms;
  if (travel < 1) { travel = Math.min(1, travel + dt / 1.7); dirty = true; }
  if (!S.still) { S.time += dt; S.whirl += dt * (C().rise ? 4 + 34 * smooth(0.1, 0.5, S.values.lift) : C().seat ? 4 + 34 * smooth(0, 0.1, S.values.seat) : 1.5); if (C().runs) S.crank += dt * (2.4 - 1.2 * S.values.engine); dirty = true; }
  if (S.playing) { const id = C().id; S.values[id] = Math.min(1, S.values[id] + dt / C().play); if (S.values[id] >= 1) { S.playing = false; sync(); } else slider(); dirty = true; }
  if (!dirty) { if (alive) names(dt); return; }
  dirty = false; draw(dt);
  if (!drawn) { drawn = true; $('boot').hidden = true; }
  // a phone that cannot keep up gets fewer pixels, never fewer parts
  slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 0.5);
  if (slow > 24 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; resize(); }
}
addEventListener('resize', resize);
new ResizeObserver(() => { measure(); dirty = true; }).observe($('panel'));
addEventListener('hashchange', () => { const n = CHAPTERS.findIndex((c) => `#${c.id}` === location.hash); if (n >= 0) open(n); });
open(Math.max(0, CHAPTERS.findIndex((c) => `#${c.id}` === location.hash)), true); resize();
requestAnimationFrame(loop);
