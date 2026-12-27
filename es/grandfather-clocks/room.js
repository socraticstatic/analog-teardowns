// Written by scripts/build-es.mjs from grandfather-clocks/room.js. Change that file, not this one.
// What the two pages of running clocks share: the nine by name, and the room their brass mirrors.
import * as THREE from 'three';

// place and year, the drawn page's name; oldest first
export const CLOCKS = {
  amsterdam: ["Ámsterdam, c. 1690–94", 'dutch'], london: ["Londres, c. 1705", 'clock'], harborough: ['Market Harborough, 1725–35', 'thirty'], bornholm: ['Bornholm, 1745', 'bornholm'], comtoise: ['Franche-Comté, 1789–95', 'comtoise'],
  bergisch: ['Bergisches Land, 1790–1800', 'german'], roxbury: ['Roxbury, c. 1795', 'willard'], connecticut: ['Connecticut, c. 1800–15', 'wooden'], mora: ['Mora, 1835', 'mora'],
};

export function light(renderer) {
  const room = new THREE.Scene(), pane = (w, h, color, power, at) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); room.add(m); };
  room.background = new THREE.Color('#8d8272');
  pane(7, 9, '#fff6e6', 6, [-7, 5, 6]); pane(4, 8, '#ffffff', 4, [8, 3, 5]); pane(12, 4, '#fff3dc', 3, [0, 9, 0]); pane(3, 9, '#1c1a1a', 1, [4.5, -1, 9]); pane(7, 5, '#fff4e2', 1.6, [-1, -3, 10]); pane(6, 10, '#2a2623', 1, [-9, -1, -4]); pane(8, 3, '#5b4a38', 1, [0, -8, 3]); pane(5, 7, '#fff1da', 3, [6, 3, -8]);
  const pmrem = new THREE.PMREMGenerator(renderer); const made = pmrem.fromScene(room, 0.015).texture; pmrem.dispose();
  return made;
}

