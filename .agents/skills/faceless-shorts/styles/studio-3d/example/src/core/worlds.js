// Shared 3D sets in the approved look, built from real library models, so every video that needs one shows the same
// tested place (scenes and one-timeline videos alike). Models must be preloaded (library.js preload) before a set is built.
import * as THREE from 'three';
import { fitNow } from './library.js';
import { studio, spot, V } from './stage.js';

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** an AI data hall: two rows of real server racks (Sketchfab "server-rack", CC BY) down an aisle along -z, cool ceiling
 *  light strips, status lights on the rack fronts. First used in the memory-price Short (2026-11-21). Returns { tick(t) }. */
export function dataHall(scene, { rows = 11, x = 1.5, pitch = 0.78, z0 = 1.5 } = {}) {
  studio(scene, { dark: true, near: 5, far: 20 }); scene.background = new THREE.Color('#060A12'); scene.fog.color.set('#060A12'); scene.environmentIntensity = 0.3;
  const leds = [];
  for (const side of [-1, 1]) for (let j = 0; j < rows; j++) {
    const r = fitNow('server-rack', 2.1), z = z0 - j * pitch; r.position.set(side * x, 0, z); r.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(r);
    const front = side * (x - r.userData.size.z / 2 - 0.005);   // turned sideways: the rack's depth (z) now runs across the aisle
    for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: k % 3 ? '#3BD1FF' : '#5BFF9B', toneMapped: false }));
      m.position.set(front, 0.5 + hash(j * 13 + k + side) * 1.3, z + (hash(k * 7 + j) - 0.5) * 0.45); m.userData.ph = hash(j * 31 + k * 3 + side * 5); scene.add(m); leds.push(m); }
  }
  for (const sx of [-0.55, 0.55]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, rows * pitch + 4), new THREE.MeshBasicMaterial({ color: '#CFE6FF', toneMapped: false })); strip.position.set(sx, 2.9, z0 - rows * pitch / 2); scene.add(strip); }
  spot(scene, '#9CC8FF', 70, V(0, 4, 2), V(0, 0, -3), { shadow: true, angle: 0.7 }); for (const z of [-2, -6]) spot(scene, '#BFD9FF', 45, V(0, 3.2, z), V(0, 0, z - 1), { angle: 0.9 });
  scene.add(new THREE.HemisphereLight('#8FAEDF', '#141A26', 1.3));
  return { tick: (t) => leds.forEach((m) => { m.visible = ((t * 2.3 + m.userData.ph * 7) % 1) > 0.25; }) };
}
