// Written by scripts/build-es.mjs from grandfather-clocks/kept.js. Change that file, not this one.
// The five clocks that still stand as the ink pages drew them, piece by piece against their sources (sources.js).
//   out     no photograph and no sentence shows the piece, and the clock does without it: it is off the page
//   record  a source names the piece, or a photograph shows part of it: its shape is worked out, and it says so
//   photo   a photograph shows it, where the drawn page had it from practice
//   needed  neither, but the clock could not go, strike or show the time without it: it stands bare, and says so
// Every other piece is as the drawn page has it: in a photograph.
export const KEPT = {
  bornholm: {
    out: ['pillar-pins', 'back-cock-screws', 'report-pinion-pin', 'lifting-piece-pin', 'hand-collet', 'hand-pin', 'pulley-washer', 'pulley-pin', 'count-spring', 'count-wheel-pin', 'count-detent-pin', 'hammer-spring', 'hammer-spring-screw', 'bell-nut', 'bell-stand-screw', 'dial-pins', 'chapter-ring-pins', 'name-plate-screw', 'ornament-screws', 'pendulum-nut'],
    record: ['back-plate', 'count-wheel', 'strike-pulley', 'weight', 'escape-wheel', 'pallets', 'pendulum-rod', 'pendulum-bob'],
    photo: [],
    needed: ['front-plate', 'seat-board', 'going-great-wheel', 'second-wheel', 'back-cock', 'report-pinion', 'dial-wheel', 'lifting-piece', 'strike-great-wheel', 'hoop-wheel', 'warning-wheel', 'fly', 'count-pinion', 'count-detent', 'lifting-arbor', 'locking-arbor', 'hammer', 'bell', 'bell-stand', 'cord-pulley', 'counterweight'],
  },
  bergisch: {
    out: ['going-wheel-pin', 'going-wheel-washer', 'going-click-screw', 'going-click-spring', 'strike-wheel-pin', 'strike-wheel-washer', 'strike-click-screw', 'strike-click-spring', 'rack-pin', 'lever-pin', 'hammer-pin', 'bell-nuts', 'bell-stand-nails', 'motion-cock-screw', 'cannon-spring', 'hand-collet', 'dial-pins', 'dial-turnbuckles', 'pendulum-nut'],
    record: ['going-weight', 'strike-weight', 'hammers', 'bells', 'repeat-cord'],
    photo: [],
    needed: ['seat-board', 'going-click', 'going-line', 'going-pulley', 'centre-wheel', 'strike-click', 'strike-line', 'strike-pulley', 'rack-hook', 'gathering-pallet', 'bell-stands', 'cannon-wheel', 'minute-hand', 'hour-hand', 'pendulum-rod', 'pendulum-lower-rod', 'pendulum-bob'],
  },
  roxbury: {
    out: ['going-wheel-pin', 'going-wheel-washer', 'going-click-screw', 'going-click-spring', 'strike-wheel-pin', 'strike-wheel-washer', 'strike-click-screw', 'strike-click-spring', 'rack-pin', 'rack-spring', 'hook-pin', 'lifting-piece-pin', 'bell-stand-screw', 'cannon-spring', 'minute-wheel-pin', 'calendar-wheel-pin', 'date-spring', 'hand-pin'],
    record: ['centre-wheel', 'third-wheel', 'escape-wheel', 'pin-wheel', 'gather-wheel', 'warning-wheel', 'fly', 'rack', 'rack-hook', 'hour-wheel', 'minute-wheel', 'calendar-wheel', 'going-pulley', 'strike-pulley', 'going-weight', 'strike-weight', 'pendulum-rod', 'pendulum-bob', 'pendulum-nut'],
    photo: ['back-cock-screws', 'false-plate-pins'],
    needed: ['going-click', 'strike-click', 'gathering-pallet', 'lifting-piece', 'cannon-wheel'],
  },
  connecticut: {
    out: ['motion-strip-pegs', 'hand-pin', 'strike-click-spring', 'hammer-spring', 'pendulum-nut'],
    record: ['centre-wheel', 'escape-wheel', 'pin-wheel', 'locking-wheel', 'strike-barrel', 'strike-great-wheel', 'strike-cord', 'going-pull-cord', 'strike-pull-cord', 'going-weight', 'strike-weight', 'going-counterweight', 'strike-counterweight', 'cannon-wheel', 'minute-wheel', 'hour-wheel', 'dial-battens', 'dial-feet', 'dial-foot-pins', 'pendulum-rod', 'pendulum-bob'],
    photo: ['hand-collet', 'dial', 'minute-hand', 'hour-hand', 'seconds-hand'],
    needed: ['suspension-stud', 'motion-strip', 'lifting-piece', 'strike-click', 'fly', 'hammer', 'locking-arbor'],
  },
  mora: {
    out: ['going-wheel-pin', 'going-wheel-washer', 'going-click-screw', 'going-click-spring', 'strike-wheel-pin', 'strike-wheel-washer', 'strike-click-screw', 'strike-click-spring', 'back-cock-screws', 'rack-spring', 'bell-sleeve', 'bell-stand-screw', 'cannon-spring', 'hand-pin', 'hand-collet', 'dial-screws', 'pendulum-nut'],
    record: ['pin-wheel', 'gather-wheel', 'warning-wheel', 'fly', 'gathering-pallet'],
    photo: ['back-cock', 'rack-pin', 'hook-pin', 'lifting-piece-pin', 'minute-wheel-pin'],
    needed: ['seat-board', 'going-great-wheel', 'going-click', 'strike-click', 'going-line', 'strike-line', 'going-pulley', 'strike-pulley', 'going-weight', 'strike-weight', 'centre-wheel', 'third-wheel', 'escape-wheel', 'cannon-wheel', 'pendulum-rod', 'pendulum-bob'],
  },
};
const HOW = { record: 'record', photo: 'photo', needed: 'practice' };

export function keep(id, data) {
  const list = KEPT[id]; if (!list) return;
  const gone = data.bodies.filter(([, part]) => list.out.includes(part)); data.hidden = [...data.hidden, ...gone.map(([i]) => i)]; data.bodies = data.bodies.filter((b) => !gone.includes(b));
  for (const part of list.out) delete data.parts[part];
  for (const [name, how] of Object.entries(HOW)) for (const part of list[name]) data.parts[part][2] = how;
  data.text.note = data.text.note.replace(/\d+ (pieces|piezas)/, (n) => `${parseInt(n, 10) - gone.length} piezas`);
}
