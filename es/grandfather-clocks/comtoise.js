// Written by scripts/build-es.mjs from grandfather-clocks/comtoise.js. Change that file, not this one.
// The Franche-Comté movement, rebuilt in 3D Builds from Lucien Josien's printed sizes and his photographs of its four
// sides (sources.js, atr). models/comtoise holds each piece's source, models/comtoise.bin what the page loads. The pieces
// ride on the ink page's own arbors, so every wheel turns as it did.
import * as THREE from 'three';
import { unpack } from "../../spinner/unpack.js";

// piece: [its new solids and what each is made of, which of the old solids they replace (all, unless named)]
const NEW = {
  cage: [{ cage: 'iron' }],
  'going-front-pillar': [{ go_front: 'ironBright' }], 'going-rear-pillar': [{ go_rear: 'ironBright' }], 'strike-front-pillar': [{ st_front: 'ironBright' }], 'strike-rear-pillar': [{ st_rear: 'ironBright' }],
  'going-barrel': [{ go_drum: 'wood', go_disc: 'iron', go_ratchet: 'ironBright', go_arbor: 'ironBright' }], 'strike-barrel': [{ st_drum: 'wood', st_disc: 'iron', st_ratchet: 'ironBright', st_arbor: 'ironBright' }],
  'going-barrel-wheel': [{ go_wheel: 'brass' }], 'strike-barrel-wheel': [{ st_wheel: 'brass' }],
  'time-wheel': [{ time_wheel: 'brass' }, 'brass'], 'contrate-wheel': [{ contrate_wheel: 'brass' }, 'brass'], 'strike-wheel': [{ strike_wheel: 'brass' }, 'brass'], 'locking-wheel': [{ locking_wheel: 'brass' }, 'brass'],
  'renvoi-wheel': [{ renvoi_disc: 'iron', renvoi_pinion: 'brass' }], chaussee: [{ cannon_wheel: 'brass', cannon_arbor: 'ironBright' }], 'hour-wheel': [{ hour_disc: 'iron', hour_pipe: 'brass' }],
  limacon: [{ snail: 'ironBright' }], 'limacon-screw': [{ snail_screw: 'ironBright' }], 'potence-nut': [{ potence_nut: 'iron', potence_end: 'ironBright' }],
  bell: [{ bell: 'bronze' }], 'bell-stand': [{ bell_stand: 'iron' }], 'bell-keeper': [{ bell_key: 'iron' }], 'suspension-bracket': [{ bracket: 'iron' }],
  'going-weight': [{ go_lead: 'lead', eye: 'iron' }], 'strike-weight': [{ st_lead: 'lead', eye: 'iron' }], pear: [{ pear: 'lead' }],
  'hour-hammer': [{ hour_hammer: 'iron' }], 'hour-hammer-arbor': [{ hour_arbor: 'ironBright' }], 'hour-hammer-spring': [{ hour_spring: 'ironBright' }], 'half-hammer': [{ half_hammer: 'iron', half_arbor: 'ironBright' }],
  'half-lever': [{ half_lever: 'ironBright' }], rack: [{ rack: 'iron' }], 'rack-guide': [{ guide: 'ironBright' }], 'large-detent': [{ large_detent: 'ironBright' }], 'jointed-arm': [{ jointed_arm: 'ironBright' }], fly: [{ fly: 'iron' }],
};
// where a piece is drawn from, when that is not its own arbor
const FOOT = new THREE.Vector3(0, 22.3, 0), FROM = { bell: [0, 290, -65], 'going-weight': [-26.3, -177.5, -81], 'strike-weight': [73.5, -200.4, -81], pear: [0, -1293, -142.5], 'hour-hammer': [49.5, 0, -118], 'hour-hammer-arbor': [49.5, 0, -118], 'half-hammer': [-66, 0, -29], 'half-lever': [-53.1, 56.8, 0], fly: [49.3, 186.5, 0] };
const TURNED = { fly: 0.6 };   // the slant of its vanes in the front view
const ABOUT_ITS_ARBOR = /barrel|-wheel$|chaussee|limacon/;
// what the drawn page took from the restorer's other clocks: on this one, no photograph and no sentence shows it
export const LEFT_OUT = ['rear-sheet', 'side-doors', 'hour-hammer-keeper', 'half-lever-spring', 'fly-spring', 'dial-stud-nuts', 'going-wheel-pin', 'going-wheel-washer', 'going-click-spring', 'strike-wheel-pin', 'strike-wheel-washer', 'strike-click-spring'];
// what the drawn page took for practice, though the photographs show it: the nuts and screws on the top plate, the rivets of the clicks, the square of the hour hand
export const SHOWN = ['going-front-pillar-screw', 'going-rear-pillar-screw', 'strike-front-pillar-screw', 'strike-rear-pillar-screw', 'suspension-bracket-screws', 'going-click-screw', 'strike-click-screw', 'hour-hand-square'];

// the model's own list of pieces, corrected before it is read
export function asPhotographed(data) {
  const gone = data.bodies.filter(([, part]) => LEFT_OUT.includes(part)); data.hidden = [...data.hidden, ...gone.map(([i]) => i)]; data.bodies = data.bodies.filter((b) => !gone.includes(b));
  for (const part of LEFT_OUT) delete data.parts[part];
  for (const part of SHOWN) data.parts[part][2] = 'photo';
  data.text.note = data.text.note.replace(/\d+ (pieces|piezas)/, (n) => `${parseInt(n, 10) - gone.length} piezas`);
}

export async function rebuild({ root, scale, bodiesOf, kindOf, material }) {
  const solids = await unpack(THREE, new URL("../../grandfather-clocks/models/comtoise.bin", import.meta.url).href, 1);
  root.updateMatrixWorld(true);
  for (const [part, [made, only]] of Object.entries(NEW)) {
    const node = bodiesOf(part)[0], at = FROM[part] ? new THREE.Vector3(...FROM[part]).multiplyScalar(scale).add(FOOT) : ABOUT_ITS_ARBOR.test(part) ? node.getWorldPosition(new THREE.Vector3()).setZ(0) : FOOT;
    const old = []; node.traverse((o) => { if (o.isMesh && (!only || kindOf.get(o) === only)) old.push(o); });
    const holder = old[0].parent, use = old[0].userData; old.forEach((o) => o.removeFromParent());
    for (const [name, kind] of Object.entries(made)) {
      const mesh = new THREE.Mesh(solids[name], material(kind, use.group, use.layer, part));
      Object.assign(mesh.userData, { group: use.group, layer: use.layer, part }); mesh.castShadow = mesh.receiveShadow = true; mesh.name = name;
      mesh.scale.setScalar(scale); mesh.position.copy(at); mesh.rotation.z = TURNED[name] ?? 0; holder.attach(mesh);
    }
  }
}
