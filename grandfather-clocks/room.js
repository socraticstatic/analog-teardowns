// What the two pages of running clocks share: the nine by name, the room their brass mirrors, and the sound of their bells.
import * as THREE from 'three';

// place and year, the drawn page's name, and how the strike is counted; oldest first
export const CLOCKS = {
  amsterdam: ['Amsterdam, c. 1690', 'dutch', 'count'], london: ['London, c. 1705', 'clock', 'count'], harborough: ['Market Harborough, c. 1730', 'thirty', 'count'], bornholm: ['Bornholm, 1745', 'bornholm', 'count'], comtoise: ['Franche-Comté, c. 1790', 'comtoise', 'rack'],
  bergisch: ['Bergisches Land, c. 1795', 'german', 'rack'], roxbury: ['Roxbury, c. 1795', 'willard', 'rack'], connecticut: ['Connecticut, c. 1810', 'wooden', 'count'], mora: ['Mora, 1835', 'mora', 'rack'],
};

export function light(renderer) {
  const room = new THREE.Scene(), pane = (w, h, color, power, at) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); room.add(m); };
  room.background = new THREE.Color('#8d8272');
  pane(7, 9, '#fff6e6', 6, [-7, 5, 6]); pane(4, 8, '#ffffff', 4, [8, 3, 5]); pane(12, 4, '#fff3dc', 3, [0, 9, 0]); pane(3, 9, '#1c1a1a', 1, [4.5, -1, 9]); pane(7, 5, '#fff4e2', 1.6, [-1, -3, 10]); pane(6, 10, '#2a2623', 1, [-9, -1, -4]); pane(8, 3, '#5b4a38', 1, [0, -8, 3]); pane(5, 7, '#fff1da', 3, [6, 3, -8]);
  const pmrem = new THREE.PMREMGenerator(renderer); const made = pmrem.fromScene(room, 0.015).texture; pmrem.dispose();
  return made;
}

// a few ringing tones, made here and recorded from none of these clocks. which: 1 for the second bell of a pair
const BELL = { amsterdam: 740, london: 880, harborough: 820, bornholm: 800, comtoise: 1040, bergisch: 1180, roxbury: 700, connecticut: 660, mora: 760 };
export function toll(sound, id, which, loudness = 1) {
  const at = sound.currentTime, base = BELL[id] * (which ? 1.26 : 1);
  [[1, 0.5, 2.6], [2.02, 0.32, 1.7], [2.74, 0.26, 1.2], [4.1, 0.12, 0.6], [5.43, 0.08, 0.35]].forEach(([k, loud, long]) => {
    const tone = sound.createOscillator(), level = sound.createGain(); tone.frequency.value = base * k; level.gain.setValueAtTime(0, at); level.gain.linearRampToValueAtTime(loud * 0.22 * loudness, at + 0.004); level.gain.exponentialRampToValueAtTime(0.0001, at + long);
    tone.connect(level).connect(sound.destination); tone.start(at); tone.stop(at + long + 0.05);
  });
}
