// Written by scripts/build-es.mjs from grandfather-clocks/ink.js. Change that file, not this one.
// What the pen-and-ink clocks may show, piece by piece. It is the same list the 3D clocks keep (kept.js, london.js,
// harborough.js, amsterdam.js, comtoise.js; a test holds the two equal). A classic script, so that a page still opens by itself.
//   out     in no photograph and in no sentence, and the clock does without it: it is not drawn
//   worked  a source names it, or the clock needs it, and no photograph gives its shape: marked with a ring
//   shown   a photograph shows it, though it was marked as practice before
//   bare    the clock's case is in no source: none is drawn
//   aim     where a label on the cover points: at which height, and from which side
//   steps   what a step says now, or its title and what it says
//   cover, case, truth   the words on the cover, on the case, and on how the clock is drawn
window.INK = {
  london: {
    out: ["seat-screws", "going-click-spring", "going-collet", "going-collet-pin", "strike-click-spring", "strike-collet", "strike-collet-pin", "cock-screws", "rating-nut", "cannon-spring", "dial-foot-pins", "chapter-ring-pins", "seconds-ring-pins", "spandrel-screws", "hammer-spring-screw"],
    worked: ["going-weight", "going-great", "strike-weight", "centre-arbor", "third-arbor", "escape-arbor", "pallets", "pendulum-rod", "bob", "pin-arbor", "hoop-arbor", "warning-arbor", "going-pulley", "going-barrel", "going-click", "strike-pulley", "strike-click", "back-cock", "suspension-spring"],
    shown: ["back-plate", "hand-pin", "hand-collet", "detent-arbor"],
    truth: [["Una pieza con ° no aparece en ninguna fotografía de este reloj y se dibuja como la traen los libros del oficio.", "Una pieza con ° no aparece en ninguna fotografía de este reloj: la ficha del museo la nombra, o el reloj la necesita, y su forma es una deducción. Las agujas, la campana y su soporte se midieron en tres de las fotografías del museo, y las piezas fundidas de las esquinas de la esfera se tomaron de una de ellas (© The Trustees of the British Museum, CC BY-NC-SA 4.0)."]],
    steps: {
      2: "Con la esfera hacia abajo. Suelta el movimiento de la tabla de asiento; retira la tabla.",
      4: "Afloja el puente trasero y levanta las paletas. Vuelve a poner el puente: mantiene la platina trasera separada del banco.",
      6: "La esfera se levanta.",
      11: "Cada tambor se desarma: la rueda primera y luego el trinquete.",
      12: "La esfera se desarma: los dos anillos, las enjutas, el anillo de la fecha.",
    },
  },
  harborough: {
    out: ["seat-board", "rear-wedge", "middle-wedge", "front-wedge", "report-pinion-pin", "lifting-piece", "lifting-piece-pin", "hand-collet", "hand-pin", "sprocket-washer", "sprocket-pin", "count-wheel-pin", "count-pinion", "count-detent", "count-detent-pin", "hammer-spring-screw", "dial-pins", "chapter-ring-pins", "spandrel-screws", "weight", "pendulum-nut"],
    worked: ["escape-wheel", "hoop-wheel", "warning-wheel", "fly", "chain-pulley", "pendulum-rod", "pendulum-bob"],
    shown: ["second-wheel", "back-cock-screws", "report-pinion", "dial-wheel", "strike-sprocket", "hammer-spring", "bell-nut", "bell-stand-screw"],
    bare: true,
    aim: { pendulum: { side: 180 } },
    cover: "Tal como lo tiene el museo: el movimiento y la esfera, sin caja. La polea cuelga vacía en su bucle de cadena, porque la pesa motriz se perdió; el anillo de plomo mantiene tenso el otro bucle. Detrás, un péndulo de segundos.",
    case: "El museo conserva solo el movimiento y la esfera. La caja del reloj se perdió, y no se dibuja ninguna.",
    truth: [["Una pieza con ° está dibujada según la práctica del oficio;", "Una pieza con ° se nombra en la ficha o se ve a medias, y su forma es una deducción;"], ["El reloj del museo ha perdido la pesa y el anillo de la fecha: la pesa se dibuja según la práctica y el anillo se omite.", "El reloj del museo ha perdido la pesa y el anillo de la fecha: los dos se omiten. Las formas se midieron en sus dos fotografías, y las piezas fundidas de las esquinas de la esfera se tomaron de una de ellas (© The Trustees of the British Museum, CC BY-NC-SA 4.0)."]],
    steps: {
      1: ["Péndulo", "Desengancha el péndulo del puente trasero. La pesa motriz se perdió, y no se dibuja."],
      4: "Una sola aguja: el reloj da la hora y sus cuartos.",
      5: "La esfera sale con su anillo y sus enjutas puestos.",
      6: "La rueda de las horas sale de su espiga, con la rueda de estrella en el dorso. El piñón de minutería, del eje de la rueda primera.",
      7: "El muelle de latón y luego la rueda contadora, de su espiga.",
      8: "Dos tornillos y el puente trasero; luego las paletas con su horquilla.",
      10: "El volante, la rueda de aviso, la rueda de aro, la rueda primera.",
      9: "Inclina hacia atrás la parte alta de la barra y levanta el pie. Con ella salen el martillo y los dos ejes que sueltan la sonería.",
      11: "La barra. Detrás salen la rueda de escape, la rueda segunda y la rueda primera de marcha.",
      12: "La barra, con la espiga de la rueda de las horas remachada en ella. Después el muelle del martillo.",
      13: "La rueda de cadena, de la rueda primera. Está suelta en el eje, y así se puede tirar de la cadena para dar cuerda al reloj.",
      14: "El anillo horario y las enjutas.",
      15: "La lenteja, fuera de la varilla.",
    },
  },
  bornholm: {
    out: ["pillar-pins", "back-cock-screws", "report-pinion-pin", "lifting-piece-pin", "hand-collet", "hand-pin", "pulley-washer", "pulley-pin", "count-spring", "count-wheel-pin", "count-detent-pin", "hammer-spring", "hammer-spring-screw", "bell-nut", "bell-stand-screw", "dial-pins", "chapter-ring-pins", "name-plate-screw", "ornament-screws", "pendulum-nut"],
    worked: ["back-plate", "escape-wheel", "pallets", "strike-pulley", "count-wheel", "weight", "pendulum-rod", "pendulum-bob", "front-plate", "seat-board", "going-great-wheel", "second-wheel", "back-cock", "report-pinion", "dial-wheel", "lifting-piece", "strike-great-wheel", "hoop-wheel", "warning-wheel", "fly", "count-pinion", "count-detent", "lifting-arbor", "locking-arbor", "hammer", "bell", "bell-stand", "cord-pulley", "counterweight"],
    shown: [],
    cover: "En su caja pintada, de 1.94 m de alto. Le faltan los pies. La puerta está cerrada, como la muestra el museo; la lenteja del péndulo oscila detrás de su ventana.",
    case: "La caja está medida sobre la fotografía del museo contra sus 194 cm: alturas y anchos son los de la fotografía, todos los fondos son un supuesto y las molduras se dibujan en escalones. Las flores pintadas están dibujadas a pluma, no copiadas pétalo por pétalo. El grabado no tiene color: las pinturas se distinguen por el tono.",
    truth: [["Una pieza con ° está dibujada según la práctica del oficio;", "Una pieza con ° no aparece en ninguna fotografía: una fuente la nombra, o el reloj la necesita, y su forma es una deducción;"]],
    steps: {
      3: "La campana y luego su soporte.",
      4: "Una sola aguja: el reloj da la hora y sus cuartos. Debajo, el pequeño anillo que es todo lo que queda de un despertador.",
      5: "La esfera sale con su anillo, su placa con el nombre y su ornamento puestos.",
      7: "La rueda contadora, de su espiga. Su piñón, del eje de la rueda primera. El fiador, del eje de bloqueo.",
      8: "El puente trasero. Las paletas y su horquilla salen por detrás, por la abertura de la platina trasera.",
      9: "La platina delantera se levanta de los pilares. Todos los ejes quedan de pie en la platina trasera.",
      10: "Los dos ejes que sueltan la sonería y luego el martillo.",
      11: "El volante, la rueda de aviso, la rueda de aro y la rueda primera con sus clavijas.",
      13: "La polea, de la rueda primera. Está suelta en el eje, y así se puede tirar de la cuerda para dar cuerda al reloj.",
      14: "El anillo horario, la placa con el nombre y el ornamento dorado.",
      15: "La lenteja, fuera de la varilla.",
    },
  },
  comtoise: {
    out: ["rear-sheet", "side-doors", "dial-stud-nuts", "half-lever-spring", "fly-spring", "hour-hammer-keeper", "going-wheel-pin", "going-wheel-washer", "going-click-spring", "strike-wheel-pin", "strike-wheel-washer", "strike-click-spring"],
    worked: ["renvoi-spring"],
    shown: ["hour-hand-square", "suspension-bracket-screws", "going-front-pillar-screw", "going-rear-pillar-screw", "strike-front-pillar-screw", "strike-rear-pillar-screw", "going-click-screw", "strike-click-screw"],
    bare: true,
    aim: { pendulum: { y: 1500, side: 0 } },
    cover: "El movimiento como Lucien Josien lo fotografió, con dos pesas y un péndulo de nueve eslabones con una pera de plomo, de 1.6 m de largo. Su caja no aparece en ninguna de sus imágenes, así que no se dibuja.",
    case: "Josien dice que el pie de la jaula estaba a 2.23 m del suelo, en una caja que no muestra.",
    truth: [["Una pieza con ° no aparece en ninguno y se dibuja como la tienen sus otros relojes comtoise;", "Una pieza con ° se nombra en su texto y no aparece en ninguno: su forma es una deducción;"], ["El frontón está dibujado a mano alzada según la fotografía.", "El contorno del frontón está trazado de la fotografía."]],
    steps: {
      1: ["Pesas y péndulo", "Desengancha las dos pesas. Desengancha el péndulo de la branche. Levanta el movimiento de sus apoyos: nada lo sujeta."],
      2: ["Campana", "El sujetador de la campana, la campana y su soporte. En su imagen se ven dos tornillos atrás; la chapa que sujetaban, no."],
      7: "El martillo, su muelle de alambre, su eje.",
      11: "El muelle de alambre del martillo, el martillo, el tornillo de la palanca, la palanca.",
      15: "Cada tambor: la rueda del tambor, el tornillo del trinquete, el trinquete. El volante, de su eje. El brazo articulado, del fiador grande. El caracol, de la rueda de las horas.",
    },
  },
  amsterdam: {
    out: ["going-click-spring", "going-wheel-pin", "going-wheel-washer", "shutter-spring", "strike-click-screw", "strike-click-spring", "count-wheel-pin", "lifting-piece-pin", "pump-spring", "pump-lever", "pump-lever-screw", "bell-stand-screw", "cannon-spring", "minute-wheel-pin", "calendar-wheel", "date-disc", "day-disc", "calendar-springs", "hand-pin", "chapter-ring-pins", "seconds-ring-pins", "spandrel-screws"],
    worked: ["going-weight", "centre-wheel", "third-wheel", "escape-wheel", "maintaining-bolt", "shutters", "strike-weight", "pin-wheel", "hoop-wheel", "warning-wheel", "fly", "hammer-triggers", "alarm-weights", "pendulum-rod", "pendulum-bob", "pendulum-nut", "going-barrel", "going-click", "going-line", "going-pulley", "strike-click", "strike-pulley", "lifting-piece", "cannon-wheel", "minute-wheel", "hour-wheel"],
    shown: ["going-click-screw", "hammer-springs", "alarm-line", "alarm-detent"],
    truth: [["Una pieza con ° está dibujada según la práctica del oficio;", "Una pieza con ° se nombra en el texto del museo, se ve a medias o hace falta para que el reloj ande, y su forma es una deducción;"], ["Su parte trasera se dibuja de ellas.", "Su parte trasera y su esfera se midieron en ellas, y las piezas fundidas de las esquinas de la esfera se tomaron de una."]],
    steps: {
      2: "La tuerca de arriba, luego la campana de las horas y luego, de su interior, la de las medias. Después el soporte.",
      3: "El casquillo. El minutero, el horario, el disco del despertador que hay debajo y el segundero de su eje.",
      6: ["Minutería", "La rueda de las horas, la rueda de minutos inversa, la rueda de cañón. Nada del frente está fotografiado."],
      7: "La palanca de disparo y las cortinillas. Reconstruido según se describen los relojes de Londres de los Fromanteel.",
      8: "El fiador por su pasador y luego la rueda contadora. Dos tornillos y el puente trasero; después las paletas, por la ranura abierta para ellas.",
      12: "Cada tambor: su rueda primera y su trinquete. La rueda de la sonería la sujeta la rueda contadora.",
      13: "El anillo horario, el anillo de segundos, las enjutas. Los dos discos que muestran el día y la fecha no están en ninguna fotografía, y no se dibujan.",
    },
  },
  bergisch: {
    out: ["going-wheel-pin", "going-wheel-washer", "going-click-screw", "going-click-spring", "strike-wheel-pin", "strike-wheel-washer", "strike-click-screw", "strike-click-spring", "rack-pin", "lever-pin", "hammer-pin", "bell-nuts", "bell-stand-nails", "motion-cock-screw", "cannon-spring", "hand-collet", "dial-pins", "dial-turnbuckles", "pendulum-nut"],
    worked: ["going-weight", "strike-weight", "repeat-cord", "hammers", "bells", "seat-board", "going-click", "going-line", "going-pulley", "centre-wheel", "strike-click", "strike-line", "strike-pulley", "rack-hook", "gathering-pallet", "bell-stands", "cannon-wheel", "minute-hand", "hour-hand", "pendulum-rod", "pendulum-lower-rod", "pendulum-bob"],
    shown: [],
    truth: [["Una pieza con ° está dibujada según la práctica del oficio;", "Una pieza con ° no aparece en las fotografías de ninguno de los dos: está descrita, o el reloj la necesita, y su forma es una deducción;"]],
    steps: {
      2: "El martillo doble, de lo alto del eje. Cada campana y luego su soporte. Todo ello según otro reloj del mismo tipo.",
      4: "El pasador de la punta del eje, el minutero, el horario.",
      5: "El marco sale con la esfera puesta.",
      7: "La palanca y la cremallera, de sus espigas. El gancho de la cremallera, por su tornillo. La paleta recogedora, de su cuadrado. Lo que bloquea el tren no se ve, y no se dibuja.",
      8: "El puente. La rueda de las horas con su caracol, la rueda de minutos, la rueda de cañón.",
      15: "Cada tambor: la rueda primera y el trinquete. En la fotografía las ruedas primeras son más pequeñas y de diente más grueso, y los tambores más grandes: estos se reconstruyen para andar ocho días.",
      16: "La esfera, fuera del marco.",
      17: "Cada cuerda y su polea, del tambor. El péndulo: la varilla inferior desenroscada, la lenteja.",
    },
  },
  mora: {
    out: ["going-wheel-pin", "going-wheel-washer", "going-click-screw", "going-click-spring", "back-cock-screws", "strike-wheel-pin", "strike-wheel-washer", "strike-click-screw", "strike-click-spring", "rack-spring", "bell-sleeve", "bell-stand-screw", "cannon-spring", "hand-pin", "hand-collet", "dial-screws", "pendulum-nut"],
    worked: ["pin-wheel", "gather-wheel", "warning-wheel", "fly", "gathering-pallet", "seat-board", "going-great-wheel", "going-click", "going-line", "going-pulley", "going-weight", "centre-wheel", "third-wheel", "escape-wheel", "strike-click", "strike-line", "strike-pulley", "strike-weight", "cannon-wheel", "pendulum-rod", "pendulum-bob"],
    shown: ["back-cock", "rack-pin", "hook-pin", "lifting-piece-pin", "minute-wheel-pin"],
    cover: "En su caja, dibujada de 2.12 m de alto: pintada de rojo y peinada con festones claros, con el año bajo la capota. Una capota redonda con un anillo de vidrio ante la esfera, un cuello estrecho, un cuerpo abombado y una puerta con la misma forma del cuerpo, con un óvalo negro abajo, cruzado por cuatro pétalos claros.",
    truth: [["Una pieza con ° está dibujada según la práctica del oficio;", "Una pieza con ° se ve a medias o hace falta para que el reloj ande, y su forma es una deducción;"]],
    steps: {
      2: "El botón, la campana mayor, la campana menor. Después el soporte, de la platina trasera.",
      3: "El minutero y luego el horario.",
      4: "La esfera va fija a la tabla: eso está publicado. Cómo va fija, no, y no se dibuja nada.",
      5: "La rueda de las horas con el caracol en su cara, la rueda de minutos inversa, la rueda de cañón.",
      6: "La cremallera, el gancho largo que cruza la platina, la paleta recogedora de su cuadrado, la palanca de disparo con su anillo. La fotografía los muestra; cómo se encuentran es un supuesto.",
      7: "Detrás, el puente trasero. Delante, una cuña en la punta de cada barra; saca las cuatro a golpes y levanta la platina delantera.",
      10: "Cada tambor de madera: su rueda primera y el trinquete.",
      11: "Cada cuerda y su polea de madera, del tambor. El péndulo: la lenteja.",
    },
  },
  roxbury: {
    out: ["going-wheel-pin", "going-wheel-washer", "going-click-screw", "going-click-spring", "strike-wheel-pin", "strike-wheel-washer", "strike-click-screw", "strike-click-spring", "rack-pin", "rack-spring", "hook-pin", "lifting-piece-pin", "bell-stand-screw", "cannon-spring", "minute-wheel-pin", "calendar-wheel-pin", "date-spring", "hand-pin"],
    worked: ["going-pulley", "going-weight", "centre-wheel", "third-wheel", "escape-wheel", "strike-pulley", "strike-weight", "pin-wheel", "gather-wheel", "warning-wheel", "fly", "rack", "rack-hook", "minute-wheel", "hour-wheel", "calendar-wheel", "pendulum-rod", "pendulum-bob", "pendulum-nut", "going-click", "strike-click", "gathering-pallet", "lifting-piece", "cannon-wheel"],
    shown: ["back-cock-screws", "false-plate-pins"],
    truth: [["Una pieza con ° está dibujada según la práctica del oficio;", "Una pieza con ° se ve a medias, se nombra en la etiqueta del interior de la puerta o hace falta para que el reloj ande, y su forma es una deducción;"]],
    steps: {
      2: "La tuerca cuadrada y luego la campana. Después el soporte, de la platina trasera.",
      3: "El casquillo. El minutero, el horario y el segundero de su eje.",
      6: "La rueda del calendario, de su espiga. La rueda de las horas con el caracol puesto, la rueda de minutos inversa, la rueda de cañón. Nada del frente está fotografiado.",
      7: "La cremallera, el gancho que la sujeta, la paleta recogedora de su cuadrado, la palanca de disparo. Reconstruido según se describe la sonería de cremallera.",
      11: "Cada tambor: su rueda primera y luego el trinquete.",
      12: "En el dorso de la esfera, el disco de la fecha en su espiga.",
    },
  },
  connecticut: {
    out: ["motion-strip-pegs", "hand-pin", "strike-click-spring", "hammer-spring", "pendulum-nut"],
    worked: ["going-pull-cord", "going-weight", "going-counterweight", "centre-wheel", "escape-wheel", "cannon-wheel", "minute-wheel", "hour-wheel", "strike-barrel", "strike-great-wheel", "strike-cord", "strike-pull-cord", "strike-weight", "strike-counterweight", "pin-wheel", "locking-wheel", "dial-foot-pins", "dial-battens", "dial-feet", "pendulum-rod", "pendulum-bob", "suspension-stud", "motion-strip", "lifting-piece", "strike-click", "fly", "hammer", "locking-arbor"],
    shown: ["hand-collet", "minute-hand", "hour-hand", "seconds-hand", "dial"],
    cover: "En su caja, dibujada de 2.15 m de alto: pino teñido de oscuro. Una base escalonada, un cuerpo sencillo con una puerta larga, una puerta de capota en arco ante una esfera de papel, un frontón de volutas y dos remates torneados.",
    case: "Según una descripción y unas fotografías de un reloj de Eli Terry de 1800 a 1805 (Delaney Antique Clocks), que da su altura, 84.5 pulgadas, y describe la esfera. Todas las demás medidas se leen en proporción. Las cifras de la esfera son trazos sencillos de pluma; sus flores y el nombre del relojero, impresos en ella, se omiten. Las puertas están cerradas.",
    truth: [["Una pieza con ° está dibujada según la práctica del oficio;", "Una pieza con ° está documentada pero no fotografiada, o hace falta para que el reloj ande, y su forma es una deducción;"]],
    steps: {
      3: "El casquillo. El minutero, el horario y luego el segundero, del eje de escape.",
      5: "El listón vertical. La rueda de las horas, la rueda de minutos, la rueda de cañón. La palanca de disparo, de la platina delantera.",
      8: "El martillo, el eje de bloqueo. El volante, la rueda de bloqueo, la rueda de clavijas, el tambor sobre su rueda primera.",
      10: "Cada tambor, del eje de su rueda primera. El trinquete, de la cara de la rueda, y del lado de la marcha también su muelle.",
      11: "Las dos cuerdas, de cada tambor. Después la lenteja.",
    },
  },
};

// Four clocks were rebuilt from their photographs (harborough.js, comtoise.js, amsterdam.js, london.js). The drawings are
// taken from those same solids: models/ink.json says which solid stands for which piece, what it is made of and where it lies.
const REBUILT = ['harborough', 'comtoise', 'amsterdam', 'london'], here = document.currentScript.src, solids = {};
let layout, kit;
window.INK.load = async (...ids) => {
  try {
    const at = (path) => new URL(path, here).href, { unpack } = await import(at("../../spinner/unpack.js"));
    layout = await (await fetch(at("../../grandfather-clocks/models/ink.json"))).json();
    await Promise.all(ids.filter((id) => REBUILT.includes(id)).map(async (id) => { solids[id] = Object.assign({}, ...await Promise.all([id, `${id}-ink`].map((name) => unpack(window.THREE, at(`../../grandfather-clocks/models/${name}.bin`), 1)))); }));
  } catch (e) { console.warn("Los sólidos no se cargaron: el dibujo conserva sus formas anteriores.", e); }
};
// the tools a model is built with, kept so that a piece can be given its new solids
window.INK.kit = (tools) => {
  const { add } = tools; tools.add = (part, geometry, kind, still) => { const mesh = add(part, geometry, kind, still); mesh.userData.kind = kind; return mesh; };
  return kit = tools;
};
const front = (meshes) => Math.max(...meshes.map((m) => { m.geometry.computeBoundingBox(); return new window.THREE.Box3().copy(m.geometry.boundingBox).applyMatrix4((m.updateMatrix(), m.matrix)).max.z; }));
function rebuild(id, clock) {
  for (const [name, { made, keep = [], to }] of Object.entries(layout[id])) {
    const part = clock.parts[name], old = part.spin.children.filter((o) => o.isMesh), kept = old.filter((o) => o.userData.kind === 'ink' || keep.includes(o.userData.kind)), figures = kept.filter((o) => o.userData.kind === 'ink'), was = figures.length && front(figures);
    for (const o of old) if (!kept.includes(o)) o.removeFromParent();
    const now = made.map(([solid, kind, p, q]) => kit.add(name, p ? solids[id][solid].clone().applyMatrix4(new window.THREE.Matrix4().compose(new window.THREE.Vector3(...p), new window.THREE.Quaternion(...(q ?? [0, 0, 0, 1])), new window.THREE.Vector3(1, 1, 1))) : solids[id][solid], kind));
    if (figures.length) { const lift = front(now) - was + 0.3; for (const o of figures) o.position.z += lift; }
    if (to) { part.grp.position.set(...to).sub(clock.mv.position); part.home.copy(part.grp.position); }
  }
}

// takes the pieces with no source off the model itself, and the case where there is none to draw
window.INK.strip = (id, clock) => {
  if (solids[id]) rebuild(id, clock);
  for (const part of window.INK[id].out) clock.parts[part]?.grp.removeFromParent();
  return clock;
};

// a cover label moved to a clear stretch of its piece, or to the other side of the clock
function aimed(use, clock, [label, name], { y, side }) {
  if (y == null) return [label, name, side];
  clock.root.updateMatrixWorld(true);
  const box = new window.THREE.Box3().setFromObject(clock.parts[name].grp), at = box.getCenter(new window.THREE.Vector3()); at.x = box.min.x + 2; at.y = y;   // the links lie folded beside the first one until the clock is posed
  return [label, { bodies: [use.still(at.toArray())] }, side];
}

// a page's plates, steps and words, set to the list
window.INK.page = (id, page) => {
  const ink = window.INK[id], gone = new Set(ink.out), { PARTS, RIDES, SCENES, STEPS, TEXT } = page;
  for (let i = PARTS.length - 1; i >= 0; i--) if (gone.has(PARTS[i].id)) PARTS.splice(i, 1);
  for (const part of PARTS) if (ink.worked.includes(part.id)) part.seen = 'practice'; else if (ink.shown.includes(part.id)) part.seen = 'photo';
  for (const part of ink.out) delete RIDES[part];
  for (const scene of SCENES) {
    scene.rows = scene.rows.map((row) => row.filter((part) => !gone.has(part))).filter((row) => row.length);
    if (scene.point) scene.point = scene.point.filter(([, part]) => !gone.has(part));
  }
  for (const [n, words] of Object.entries(ink.steps)) if (Array.isArray(words)) [STEPS[n].title, STEPS[n].text] = words; else STEPS[n].text = words;
  TEXT.note = TEXT.note.replace(/\d+ (pieces|piezas)/, `${PARTS.reduce((sum, part) => sum + part.n, 0)} piezas`);
  for (const [was, now] of ink.truth) TEXT.truth = TEXT.truth.replace(was, now);
  if (ink.cover) TEXT.cover.text = ink.cover;
  if (ink.case) TEXT.truthCase = ink.case;
  if (!ink.bare) return page;

  // with no case, the cover is the clock itself
  const build = page.build;
  page.build = (tools) => {
    const made = build(tools), drawn = made.cover;
    made.cover = (use) => {
      const { scene } = drawn(use), { case: none, ...layers } = made.clock.layers;
      return { body: use.vertsOf(Object.values(layers).map((layer) => layer.group)), scene: { ...scene, point: scene.point.filter(([, part]) => typeof part === 'string' && !gone.has(part)).map((label) => (ink.aim?.[label[0]] ? aimed(use, made.clock, label, ink.aim[label[0]]) : label)) } };
    };
    return made;
  };
  return page;
};
