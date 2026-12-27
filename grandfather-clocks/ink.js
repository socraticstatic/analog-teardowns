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
    truth: [["A piece marked ° is in no photograph of this clock and is drawn as the trade books have it.", "A piece marked ° is in no photograph of this clock: the museum’s record names it, or the clock needs it, and its shape is worked out. The hands, the bell and its stand were measured through three of the museum’s photographs, and the castings in the dial’s corners are taken from one of them (© The Trustees of the British Museum, CC BY-NC-SA 4.0)."]],
    steps: {
      2: "Dial downwards. Free the movement from the seat-board; remove the board.",
      4: "Loosen the back cock and lift out the pallets. Set the cock back on: it keeps the back plate off the bench.",
      6: "The dial lifts off.",
      11: "Each barrel comes to pieces: the great wheel, then the click.",
      12: "The dial comes to pieces: the two rings, the spandrels, the date ring.",
    },
  },
  harborough: {
    out: ["seat-board", "rear-wedge", "middle-wedge", "front-wedge", "report-pinion-pin", "lifting-piece", "lifting-piece-pin", "hand-collet", "hand-pin", "sprocket-washer", "sprocket-pin", "count-wheel-pin", "count-pinion", "count-detent", "count-detent-pin", "hammer-spring-screw", "dial-pins", "chapter-ring-pins", "spandrel-screws", "weight", "pendulum-nut"],
    worked: ["escape-wheel", "hoop-wheel", "warning-wheel", "fly", "chain-pulley", "pendulum-rod", "pendulum-bob"],
    shown: ["second-wheel", "back-cock-screws", "report-pinion", "dial-wheel", "strike-sprocket", "hammer-spring", "bell-nut", "bell-stand-screw"],
    bare: true,
    aim: { pendulum: { side: 180 } },
    cover: "As the museum has it: the movement and the dial, with no case. The pulley hangs empty in its loop of chain, for the driving weight is lost; the lead ring keeps the other loop taut. Behind them, a seconds pendulum.",
    case: "The museum holds the movement and dial only. The clock’s case is lost, and none is drawn.",
    truth: [["A piece marked ° is drawn from practice;", "A piece marked ° is named in the record or half in sight, and its shape is worked out;"], ["The museum’s clock has lost its weight and its date ring: the weight is drawn from practice, the date ring is left out.", "The museum’s clock has lost its weight and its date ring: both are left out. The shapes were measured through its two photographs, and the castings in the dial’s corners are taken from one of them (© The Trustees of the British Museum, CC BY-NC-SA 4.0)."]],
    steps: {
      1: ["Pendulum", "Unhook the pendulum from the back cock. The driving weight is lost, and is not drawn."],
      4: "One hand: the clock tells the hour and its quarters.",
      5: "The dial comes away with its ring and spandrels on it.",
      6: "The dial wheel off its stud, the star wheel on its back. The pinion of report off the great wheel’s arbor.",
      7: "The brass spring, then the countwheel off its stud.",
      8: "Two screws and the back cock, then the pallets with their crutch.",
      10: "The fly, the warning wheel, the hoop wheel, the great wheel.",
      9: "Tip the bar’s top back and lift its foot. The hammer and the two arbors that let the strike off come away with it.",
      11: "The bar. The escape wheel, the second wheel and the going great wheel come out behind it.",
      12: "The bar, the dial wheel’s stud riveted in it. Then the hammer spring.",
      13: "The sprocket off the great wheel. It is loose on the arbor, so that the chain can be pulled to wind the clock.",
      14: "The chapter ring and the spandrels.",
      15: "The bob off the rod.",
    },
  },
  bornholm: {
    out: ["pillar-pins", "back-cock-screws", "report-pinion-pin", "lifting-piece-pin", "hand-collet", "hand-pin", "pulley-washer", "pulley-pin", "count-spring", "count-wheel-pin", "count-detent-pin", "hammer-spring", "hammer-spring-screw", "bell-nut", "bell-stand-screw", "dial-pins", "chapter-ring-pins", "name-plate-screw", "ornament-screws", "pendulum-nut"],
    worked: ["back-plate", "escape-wheel", "pallets", "strike-pulley", "count-wheel", "weight", "pendulum-rod", "pendulum-bob", "front-plate", "seat-board", "going-great-wheel", "second-wheel", "back-cock", "report-pinion", "dial-wheel", "lifting-piece", "strike-great-wheel", "hoop-wheel", "warning-wheel", "fly", "count-pinion", "count-detent", "lifting-arbor", "locking-arbor", "hammer", "bell", "bell-stand", "cord-pulley", "counterweight"],
    shown: [],
    cover: "In its painted case, 1.94 m high. The feet are missing. The door is shut, as the museum shows it; the pendulum’s bob swings behind its window.",
    case: "The case is measured off the museum’s photograph against its 194 cm: heights and widths are the photograph’s, every depth is set out, and the mouldings are drawn in steps. The painted flowers are drawn in pen, not copied petal for petal. The engraving has no colour: the paints are told apart by their tone.",
    truth: [["A piece marked ° is drawn from practice;", "A piece marked ° is in no photograph: a source names it, or the clock needs it, and its shape is worked out;"]],
    steps: {
      3: "The bell, then its stand.",
      4: "One hand: the clock tells the hour and its quarters. Under it, the small ring that is all that is left of an alarm.",
      5: "The dial comes away with its ring, its name plate and its ornament on it.",
      7: "The countwheel off its stud. Its pinion off the great wheel’s arbor. The detent off the locking arbor.",
      8: "The back cock. The pallets and their crutch draw out behind, through the opening in the back plate.",
      9: "The front plate lifts off the pillars. Every arbor is now standing in the back plate.",
      10: "The two arbors that let the strike off, then the hammer.",
      11: "The fly, the warning wheel, the hoop wheel, the great wheel with its pins.",
      13: "The pulley off the great wheel. It is loose on the arbor, so that the cord can be pulled to wind the clock.",
      14: "The chapter ring, the name plate and the gilt ornament.",
      15: "The bob off the rod.",
    },
  },
  comtoise: {
    out: ["rear-sheet", "side-doors", "dial-stud-nuts", "half-lever-spring", "fly-spring", "hour-hammer-keeper", "going-wheel-pin", "going-wheel-washer", "going-click-spring", "strike-wheel-pin", "strike-wheel-washer", "strike-click-spring"],
    worked: ["renvoi-spring"],
    shown: ["hour-hand-square", "suspension-bracket-screws", "going-front-pillar-screw", "going-rear-pillar-screw", "strike-front-pillar-screw", "strike-rear-pillar-screw", "going-click-screw", "strike-click-screw"],
    bare: true,
    aim: { pendulum: { y: 1500, side: 0 } },
    cover: "The movement as Lucien Josien photographed it, with two weights and a pendulum of nine links and a lead pear, 1.6 m long. Its case is in none of his pictures, so none is drawn.",
    case: "Josien says the foot of its cage stood 2.23 m above the floor, in a case he does not show.",
    truth: [["A piece marked ° is in none of them and is drawn as his other comtoises have it;", "A piece marked ° is named in his text and is in none of them: its shape is worked out;"], ["The fronton is drawn freehand after the photograph.", "The fronton’s outline is traced from the photograph."]],
    steps: {
      1: ["Weights and pendulum", "Unhook the two weights. Unhook the pendulum from the branche. Lift the movement off its rests: nothing holds it down."],
      2: ["Bell", "The bell keeper, the bell and its stand. Two screws at the back are in his picture; the sheet they held is not."],
      7: "The hammer, its wire spring, its arbor.",
      11: "The hammer’s wire spring, the hammer, the lever’s screw, the lever.",
      15: "Each barrel: the barrel wheel, the click screw, the click. The fly off its arbor. The jointed arm off the large detent. The snail off the hour wheel.",
    },
  },
  amsterdam: {
    out: ["going-click-spring", "going-wheel-pin", "going-wheel-washer", "shutter-spring", "strike-click-screw", "strike-click-spring", "count-wheel-pin", "lifting-piece-pin", "pump-spring", "pump-lever", "pump-lever-screw", "bell-stand-screw", "cannon-spring", "minute-wheel-pin", "calendar-wheel", "date-disc", "day-disc", "calendar-springs", "hand-pin", "chapter-ring-pins", "seconds-ring-pins", "spandrel-screws"],
    worked: ["going-weight", "centre-wheel", "third-wheel", "escape-wheel", "maintaining-bolt", "shutters", "strike-weight", "pin-wheel", "hoop-wheel", "warning-wheel", "fly", "hammer-triggers", "alarm-weights", "pendulum-rod", "pendulum-bob", "pendulum-nut", "going-barrel", "going-click", "going-line", "going-pulley", "strike-click", "strike-pulley", "lifting-piece", "cannon-wheel", "minute-wheel", "hour-wheel"],
    shown: ["going-click-screw", "hammer-springs", "alarm-line", "alarm-detent"],
    truth: [["A piece marked ° is drawn from practice;", "A piece marked ° is named in the museum’s text, half in sight, or needed for the clock to go, and its shape is worked out;"], ["Its back is drawn from those.", "Its back and its dial were measured through those, and the castings in the dial’s corners are taken from one of them."]],
    steps: {
      2: "The nut on top, then the hour bell, then the half-hour bell from inside it. Then the stand.",
      3: "The collet. The minute hand, the hour hand, the alarm disc from under them, and the seconds hand off its arbor.",
      6: ["Motion work", "The hour wheel, the reverse minute wheel, the cannon wheel. None of the front is photographed."],
      7: "The lifting piece and the shutters. Set out as the Fromanteels’ London clocks are described.",
      8: "The detent by its pin, then the countwheel. Two screws and the back cock; then the pallets, out through the slot cut for them.",
      12: "Each barrel: its great wheel and its click. The strike’s wheel is kept by the countwheel.",
      13: "The chapter ring, the seconds ring, the spandrels. The two discs that show the day and the date are in no photograph, and are not drawn.",
    },
  },
  bergisch: {
    out: ["going-wheel-pin", "going-wheel-washer", "going-click-screw", "going-click-spring", "strike-wheel-pin", "strike-wheel-washer", "strike-click-screw", "strike-click-spring", "rack-pin", "lever-pin", "hammer-pin", "bell-nuts", "bell-stand-nails", "motion-cock-screw", "cannon-spring", "hand-collet", "dial-pins", "dial-turnbuckles", "pendulum-nut"],
    worked: ["going-weight", "strike-weight", "repeat-cord", "hammers", "bells", "seat-board", "going-click", "going-line", "going-pulley", "centre-wheel", "strike-click", "strike-line", "strike-pulley", "rack-hook", "gathering-pallet", "bell-stands", "cannon-wheel", "minute-hand", "hour-hand", "pendulum-rod", "pendulum-lower-rod", "pendulum-bob"],
    shown: [],
    truth: [["A piece marked ° is drawn from practice;", "A piece marked ° is in neither’s photographs: it is described, or the clock needs it, and its shape is worked out;"]],
    steps: {
      2: "The double hammer off the arbor’s top. Each bell, then its stand. All of it is after another clock of the kind.",
      4: "The pin through the arbor’s end, the minute hand, the hour hand.",
      5: "The surround comes away with the dial on it.",
      7: "The lever and the rack off their studs. The rack hook by its screw. The gathering pallet off its square. What locks the train is not seen, and not drawn.",
      8: "The cock. The hour wheel with its snail, the minute wheel, the cannon wheel.",
      15: "Each barrel: the great wheel and the click. In the photograph the great wheels are smaller and coarser and the barrels larger: these are set out to run eight days.",
      16: "The dial off the surround.",
      17: "Each line and its pulley off the barrel. The pendulum: the lower rod unscrewed, the bob.",
    },
  },
  mora: {
    out: ["going-wheel-pin", "going-wheel-washer", "going-click-screw", "going-click-spring", "back-cock-screws", "strike-wheel-pin", "strike-wheel-washer", "strike-click-screw", "strike-click-spring", "rack-spring", "bell-sleeve", "bell-stand-screw", "cannon-spring", "hand-pin", "hand-collet", "dial-screws", "pendulum-nut"],
    worked: ["pin-wheel", "gather-wheel", "warning-wheel", "fly", "gathering-pallet", "seat-board", "going-great-wheel", "going-click", "going-line", "going-pulley", "going-weight", "centre-wheel", "third-wheel", "escape-wheel", "strike-click", "strike-line", "strike-pulley", "strike-weight", "cannon-wheel", "pendulum-rod", "pendulum-bob"],
    shown: ["back-cock", "rack-pin", "hook-pin", "lifting-piece-pin", "minute-wheel-pin"],
    cover: "In its case, drawn 2.12 m high: painted red and combed with pale scallops, the year under the hood. A round hood with a glazed ring before the dial, a narrow neck, a swelling trunk, a door of the trunk’s own shape with a black oval low in it, crossed by four pale petals.",
    truth: [["A piece marked ° is drawn from practice;", "A piece marked ° is half in sight, or needed for the clock to go, and its shape is worked out;"]],
    steps: {
      2: "The knob, the larger bell, the smaller bell. Then the stand, off the back plate.",
      3: "The minute hand, then the hour hand.",
      4: "The dial is fixed to the board: that is printed. How it is fixed is not, and nothing is drawn.",
      5: "The hour wheel with the snail on its face, the reverse minute wheel, the cannon wheel.",
      6: "The rack, the long hook that lies across the plate, the gathering pallet off its square, the lifting piece with its ring. The photograph shows them; how they meet is set out.",
      7: "Behind, the back cock. In front, a wedge through each bar’s end; knock the four out and lift the front plate off.",
      10: "Each wooden barrel: its great wheel and the click.",
      11: "Each line and its wooden pulley off the barrel. The pendulum: the bob.",
    },
  },
  roxbury: {
    out: ["going-wheel-pin", "going-wheel-washer", "going-click-screw", "going-click-spring", "strike-wheel-pin", "strike-wheel-washer", "strike-click-screw", "strike-click-spring", "rack-pin", "rack-spring", "hook-pin", "lifting-piece-pin", "bell-stand-screw", "cannon-spring", "minute-wheel-pin", "calendar-wheel-pin", "date-spring", "hand-pin"],
    worked: ["going-pulley", "going-weight", "centre-wheel", "third-wheel", "escape-wheel", "strike-pulley", "strike-weight", "pin-wheel", "gather-wheel", "warning-wheel", "fly", "rack", "rack-hook", "minute-wheel", "hour-wheel", "calendar-wheel", "pendulum-rod", "pendulum-bob", "pendulum-nut", "going-click", "strike-click", "gathering-pallet", "lifting-piece", "cannon-wheel"],
    shown: ["back-cock-screws", "false-plate-pins"],
    truth: [["A piece marked ° is drawn from practice;", "A piece marked ° is half in sight, named on the label inside the door, or needed for the clock to go, and its shape is worked out;"]],
    steps: {
      2: "The square nut, then the bell. Then the stand, off the back plate.",
      3: "The collet. The minute hand, the hour hand, and the seconds hand off its arbor.",
      6: "The calendar wheel off its stud. The hour wheel with the snail on it, the reverse minute wheel, the cannon wheel. None of the front is photographed.",
      7: "The rack, the hook that holds it, the gathering pallet off its square, the lifting piece. Set out as rack striking is described.",
      11: "Each barrel: its great wheel, then the click.",
      12: "On the back of the dial, the date disc on its stud.",
    },
  },
  connecticut: {
    out: ["motion-strip-pegs", "hand-pin", "strike-click-spring", "hammer-spring", "pendulum-nut"],
    worked: ["going-pull-cord", "going-weight", "going-counterweight", "centre-wheel", "escape-wheel", "cannon-wheel", "minute-wheel", "hour-wheel", "strike-barrel", "strike-great-wheel", "strike-cord", "strike-pull-cord", "strike-weight", "strike-counterweight", "pin-wheel", "locking-wheel", "dial-foot-pins", "dial-battens", "dial-feet", "pendulum-rod", "pendulum-bob", "suspension-stud", "motion-strip", "lifting-piece", "strike-click", "fly", "hammer", "locking-arbor"],
    shown: ["hand-collet", "minute-hand", "hour-hand", "seconds-hand", "dial"],
    cover: "In its case, drawn 2.15 m high: pine, stained dark. A stepped base, a plain waist with a long door, an arched hood door before a paper dial, a scrolled pediment and two turned finials.",
    case: "After an account and photographs of an Eli Terry clock of 1800 to 1805 (Delaney Antique Clocks), which gives its height, 84.5 inches, and describes the dial. Every other size is read off in proportion. The dial’s figures are plain pen strokes; its flowers and the maker’s name printed on it are left off. The doors are shut.",
    truth: [["A piece marked ° is drawn from practice;", "A piece marked ° is recorded but not photographed, or needed for the clock to go, and its shape is worked out;"]],
    steps: {
      3: "The collet. The minute hand, the hour hand, then the seconds hand off the escape arbor.",
      5: "The upright strip. The hour wheel, the minute wheel, the cannon wheel. The lifting piece off the front plate.",
      8: "The hammer, the locking arbor. The fly, the locking wheel, the pin wheel, the barrel on its great wheel.",
      10: "Each barrel off its great wheel’s arbor. The click off the wheel’s face, and on the going side its spring.",
      11: "The two cords off each barrel. Then the bob.",
    },
  },
};

// Four clocks were rebuilt from their photographs (harborough.js, comtoise.js, amsterdam.js, london.js). The drawings are
// taken from those same solids: models/ink.json says which solid stands for which piece, what it is made of and where it lies.
const REBUILT = ['harborough', 'comtoise', 'amsterdam', 'london'], here = document.currentScript.src, solids = {};
let layout, kit;
window.INK.load = async (...ids) => {
  try {
    const at = (path) => new URL(path, here).href, { unpack } = await import(at('../spinner/unpack.js'));
    layout = await (await fetch(at('models/ink.json'))).json();
    await Promise.all(ids.filter((id) => REBUILT.includes(id)).map(async (id) => { solids[id] = Object.assign({}, ...await Promise.all([id, `${id}-ink`].map((name) => unpack(window.THREE, at(`models/${name}.bin`), 1)))); }));
  } catch (e) { console.warn('The solids did not load: the drawing keeps its older shapes.', e); }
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
  TEXT.note = TEXT.note.replace(/\d+ (pieces|piezas)/, `${PARTS.reduce((sum, part) => sum + part.n, 0)} pieces`);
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
