// Sets for scripted 3D scenes (2026-11-22, owner: "videos feel repeated: same objects, same way of explanation, all look
// similar"). Before, every hero shot stood on the same pale studio floor. A set dresses the scene around the subject at the
// subject's real scale: built in metres in a group scaled by u (scene units per metre), with the subject's support (a desk,
// a checkout counter, a café table, a carton stack, a steel bench) topping out at y = 0 where the subject stands. `raised`
// is that support's height in metres (0: the subject stands on the floor, as a chair, a cart or a truck does).
//   office     a home office by a big window: wooden desk, monitor, plant, chair, daylight and a city outside
//   store      a supermarket: the subject on a checkout counter, stocked shelf aisles behind, a trolley, ceiling lights
//   street     a city street (time: 'day' | 'dusk'): pavement, kerb, road with lanes, parked and passing cars, buildings, sky
//   warehouse  a warehouse floor: pallet racking with cartons, an industrial robot arm, a forklift, high-bay lights
//   cleanroom  a chip fab's clean room (industry.js): the subject on a steel bench between the process tools
//   night      the old dark set (glossy black floor)
// Each returns { tick(t), look } (look: values merged into the shot's look). Library assets a set needs are in SET_NEEDS.
import * as THREE from 'three';
import { fitNow, isReady, surface } from './library.js';
import { canvasTex, mug } from './models.js';
import { cleanRoom, metricUV, skin } from './industry.js';
import { studio } from './stage.js';

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };
const box = (g, w, h, d, mat, x, y, z) => { const m = mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); g.add(m); return m; };
let SKIP = null;   // the subject's own library model: a set never adds a second copy of it as a prop
const lib = (name, size, x, y, z, ry = 0) => { if (!isReady(name) || name === SKIP) return null; const o = fitNow(name, size); o.position.set(x, y, z); o.rotation.y = ry; return o; };
/** a sun (or window light) whose shadow covers `span` metres around the subject, in scene units */
function sun(scene, u, color, intensity, dir, span) {
  const s = new THREE.DirectionalLight(color, intensity); s.position.set(dir[0] * u, dir[1] * u, dir[2] * u); s.target.position.set(0, 0, 0); s.castShadow = true; s.shadow.mapSize.set(4096, 4096);
  Object.assign(s.shadow.camera, { left: -span * u, right: span * u, top: span * u, bottom: -span * u, near: 0.1 * u, far: 40 * u }); s.shadow.bias = -0.0002; s.shadow.normalBias = 0.02 * Math.min(u, 4); s.shadow.radius = 4;
  scene.add(s, s.target); return s;
}
const fog = (scene, color, u, near, far) => { scene.fog = new THREE.Fog(color, near * u, far * u); };

export const SET_NEEDS = {
  office: ['tex-laminate', 'tex-wood', 'tex-plaster', 'monitor-desk', 'plant-potted', 'chair-office', 'hdri-loft', 'hdri-city-day'],
  store: ['tex-terrazzo', 'shelf-drinks', 'shelf-snacks', 'cart-shopping'],
  street: ['tex-asphalt', 'tex-concrete', 'bld-modern', 'bld-office', 'cars-generic', 'cars-service', 'hdri-sky-clear', 'hdri-sky-sunset'],
  warehouse: ['tex-concrete', 'rack-pallet', 'robot-arm', 'forklift', 'hdri-loft'],
  cleanroom: [], night: [], studio: [],
};

/** build set `name` around the subject (opts: u, raised, env, cars, time, subject: its library name) */
export function buildSet(name, scene, opts) { SKIP = opts.subject || null; try { return SETS[name](scene, opts); } finally { SKIP = null; } }

export const SETS = {
  studio(scene) { studio(scene); return { tick() {}, look: {} }; },
  night(scene) { studio(scene, { dark: true }); return { tick() {}, look: {} }; },

  office(scene, { u, raised, env }) {
    const g = new THREE.Group(); g.scale.setScalar(u); scene.add(g); const f = -raised;   // floor height (m)
    scene.environment = env('hdri-loft'); scene.environmentIntensity = 0.55; scene.background = env('hdri-city-day'); scene.backgroundIntensity = 1.3;
    const floor = mesh(new THREE.PlaneGeometry(8, 8), surface('tex-laminate', [3, 3])); floor.rotation.x = -Math.PI / 2; floor.position.set(0, f, -1); g.add(floor);
    const wall = surface('tex-plaster', [2, 2], { color: '#F1EEE9' }), H = 2.7;
    // back wall with a big window (x -0.4..2.2, sill 0.85 m above the floor): four wall pieces round the opening
    const wz = -1.35, x0 = -0.4, x1 = 2.2, y0 = f + 0.85, y1 = f + 2.4;
    box(g, x0 + 3, H, 0.12, wall, (x0 - 3) / 2, f, wz); box(g, 3.5 - x1, H, 0.12, wall, (x1 + 3.5) / 2, f, wz);
    box(g, x1 - x0, y0 - f, 0.12, wall, (x0 + x1) / 2, f, wz); box(g, x1 - x0, f + H - y1, 0.12, wall, (x0 + x1) / 2, y1, wz);
    box(g, 0.12, H, 5, wall, -3, f, 1.1);
    const frameM = new THREE.MeshPhysicalMaterial({ color: '#2B2E33', roughness: 0.4, metalness: 0.6 });
    for (const x of [x0, (x0 + x1) / 2, x1]) box(g, 0.05, y1 - y0, 0.08, frameM, x, y0, wz);
    for (const y of [y0, y1 - 0.03]) box(g, x1 - x0, 0.04, 0.1, frameM, (x0 + x1) / 2, y, wz);
    box(g, x1 - x0 + 0.1, 0.03, 0.25, new THREE.MeshPhysicalMaterial({ color: '#EDEBE6', roughness: 0.4 }), (x0 + x1) / 2, y0 - 0.03, wz + 0.1);   // sill
    const glass = mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0, metalness: 0, transparent: true, opacity: 0.08 }), false); glass.position.set((x0 + x1) / 2, (y0 + y1) / 2, wz); g.add(glass);
    // the view outside, for an AI plate ("plates": { "window": id }, plates.js): a picture 1.5 m behind the glass and large
    // enough to fill the opening from the camera's angles, so it moves with parallax like a real view; hidden otherwise
    const view = mesh(new THREE.PlaneGeometry((x1 - x0) * 2.4, (y1 - y0) * 2.4), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), false); view.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.2, wz - 1.5); view.name = 'window'; view.visible = false; g.add(view);
    if (raised > 0) {   // the desk: a solid oak top on slim black steel legs
      const top = mesh(metricUV(new THREE.BoxGeometry(1.6, 0.035, 0.75), 1.2), surface('tex-wood', [1, 1])); top.position.set(0.15, -0.0175, -0.3); g.add(top);
      for (const [x, z] of [[-0.6, -0.62], [0.9, -0.62], [-0.6, 0.02], [0.9, 0.02]]) box(g, 0.035, raised - 0.035, 0.035, frameM, x, f, z);
      const mon = lib('monitor-desk', 0.62, 0.55, 0, -0.5, -0.15); if (mon) g.add(mon);
      const mg = mug(); mg.scale.setScalar(0.09 / 0.6); mg.position.set(-0.45, 0, -0.35); g.add(mg);
    }
    const plant = lib('plant-potted', 0.9, -1.2, f, -0.9, 0.4); if (plant) g.add(plant);
    if (raised > 0) { const chair = lib('chair-office', 1.05, -1.05, f, 0.2, 0.9); if (chair) g.add(chair); }   // pulled out beside the desk (a floor-standing subject may be the chair itself)
    sun(scene, u, '#FFF1DE', 2.6, [1.8, 2.2, -4], 1.6);   // daylight through the window: mullion shadows across the desk
    scene.add(new THREE.HemisphereLight('#F4F1EA', '#6B5D4E', 0.5));
    fog(scene, '#E9E6E1', u, 3.5, 12);
    return { tick() {}, look: { exposure: 0.95, warm: 0.03 } };
  },

  store(scene, { u, raised, env }) {
    const g = new THREE.Group(); g.scale.setScalar(u); scene.add(g); const f = -raised;
    scene.environment = env('hdri-studio'); scene.environmentIntensity = 0.5; scene.background = new THREE.Color('#D8DCE0');
    const floor = mesh(new THREE.PlaneGeometry(10, 30), surface('tex-terrazzo', [6, 18], { roughness: 0.18 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, f, -10); g.add(floor);
    if (raised > 0) {   // a checkout counter: dark laminate front, a grey stone top, the moving belt running to the subject
      box(g, 2.2, raised - 0.04, 0.7, skin('#3A3F46', { rough: 0.5 }), -0.3, f, 0);
      box(g, 2.3, 0.04, 0.78, new THREE.MeshPhysicalMaterial({ color: '#8E9299', roughness: 0.25, clearcoat: 0.6 }), -0.3, -0.04, 0);
      const belt = mesh(new THREE.BoxGeometry(1.2, 0.006, 0.45), new THREE.MeshPhysicalMaterial({ color: '#16181B', roughness: 0.6 })); belt.position.set(-0.85, 0.003, 0); g.add(belt);
      const div = box(g, 0.02, 0.05, 0.45, new THREE.MeshPhysicalMaterial({ color: '#E4473B', roughness: 0.4 }), -0.4, 0, 0); div.castShadow = true;
    }
    const shelves = ['shelf-drinks', 'shelf-snacks'].filter(isReady);
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {   // two stocked aisles receding behind the counter
      const name = shelves[(i + (side > 0 ? 1 : 0)) % shelves.length]; if (!name) break;
      const s = fitNow(name, 2.4); s.position.set(side * 1.35, f, -2.2 - i * 2.45); s.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(s);
    }
    const cart = lib('cart-shopping', 1.0, 0.45, f, -3.4, 0.5); if (cart) g.add(cart);
    const lampM = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#F6F9FF', emissiveIntensity: 2.2 });
    for (let z = 1; z > -18; z -= 2.4) for (const x of [-1.35, 0, 1.35]) { const l = mesh(new THREE.BoxGeometry(0.12, 0.04, 1.5), lampM, false); l.position.set(x, f + 3.2, z); g.add(l); }
    const ceil = mesh(new THREE.PlaneGeometry(10, 30), new THREE.MeshStandardMaterial({ color: '#C9CDD2', roughness: 0.9 }), false); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, f + 3.3, -10); g.add(ceil);
    const sign = canvasTex(512, 160, (x, W, H) => { x.fillStyle = '#1D5FB8'; x.fillRect(0, 0, W, H); x.fillStyle = '#FFFFFF'; x.font = '900 70px Inter'; x.textAlign = 'center'; x.fillText('AISLE 4', W / 2, 75); x.font = '700 40px Inter'; x.fillText('DRINKS · SNACKS', W / 2, 130); });
    const sg = mesh(new THREE.PlaneGeometry(1.0, 0.31), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5 }), false); sg.position.set(0, f + 2.55, -4.5); g.add(sg);
    scene.add(new THREE.HemisphereLight('#FFFFFF', '#9C9488', 1.1));
    sun(scene, u, '#FFFFFF', 1.4, [0.6, 3, 1.2], 1.5);
    fog(scene, '#D8DCE0', u, 6, 20);
    return { tick() {}, look: { exposure: 0.92 } };
  },

  street(scene, { u, raised, env, cars, time = 'day' }) {
    const g = new THREE.Group(); g.scale.setScalar(u); scene.add(g); const f = -raised, dusk = time === 'dusk';
    const sky = env(dusk ? 'hdri-sky-sunset' : 'hdri-sky-clear'); scene.environment = scene.background = sky; scene.environmentIntensity = dusk ? 0.7 : 0.85; scene.backgroundIntensity = dusk ? 1.2 : 1.6;
    // the subject's side: a pavement 4 m wide along x at z -1..3; the kerb at z = -1; a 2 x 3.5 m road beyond; the far pavement
    const pave = surface('tex-concrete', [20, 4], { color: '#D2D0CB' }), asphalt = surface('tex-asphalt', [12, 2]);
    const p1 = mesh(new THREE.BoxGeometry(60, 0.15, 6), pave); p1.position.set(0, f - 0.075, 2); g.add(p1);
    const road = mesh(new THREE.PlaneGeometry(60, 8), asphalt); road.rotation.x = -Math.PI / 2; road.position.set(0, f - 0.15, -5); g.add(road);
    const marks = canvasTex(1024, 128, (x, W, H) => { x.fillStyle = '#E8E4D8'; for (let i = 0; i < W; i += 64) x.fillRect(i, H / 2 - 4, 36, 8); x.fillRect(0, 6, W, 6); x.fillRect(0, H - 12, W, 6); }); marks.wrapS = THREE.RepeatWrapping; marks.repeat.set(4, 1);
    const mk = mesh(new THREE.PlaneGeometry(60, 7.6), new THREE.MeshStandardMaterial({ map: marks, transparent: true, roughness: 0.7 }), false); mk.rotation.x = -Math.PI / 2; mk.position.set(0, f - 0.145, -5); g.add(mk);
    const p2 = mesh(new THREE.BoxGeometry(60, 0.15, 5), pave); p2.position.set(0, f - 0.075, -11.5); g.add(p2);
    const kerbM = new THREE.MeshPhysicalMaterial({ color: '#B9B8B3', roughness: 0.8 }); for (const z of [-1, -9]) box(g, 60, 0.15, 0.2, kerbM, 0, f - 0.15, z);
    const blds = ['bld-modern', 'bld-office'].filter(isReady);
    for (let i = 0; i < 4 && blds.length; i++) { const b = fitNow(blds[i % blds.length], 22); b.position.set(-30 + i * 22, f, -24); g.add(b); }
    if (blds.length) for (let i = 0; i < 3; i++) { const b = fitNow(blds[(i + 1) % blds.length], 20); b.position.set(-22 + i * 22, f, 16); b.rotation.y = Math.PI; g.add(b); }
    const poleM = new THREE.MeshPhysicalMaterial({ color: '#3A3E44', metalness: 0.7, roughness: 0.4 }), lampM = new THREE.MeshStandardMaterial({ color: '#222', emissive: '#FFD9A0', emissiveIntensity: dusk ? 6 : 0.2 });
    for (let x = -24; x <= 24; x += 12) { box(g, 0.12, 6, 0.12, poleM, x + 3, f, -0.6); const arm = box(g, 0.08, 0.08, 1.4, poleM, x + 3, f + 5.9, -1.3); arm.castShadow = false; box(g, 0.35, 0.1, 0.5, lampM, x + 3, f + 5.8, -1.9); }
    const trunkM = new THREE.MeshStandardMaterial({ color: '#4E3E2E', roughness: 0.9 }), leafM = [new THREE.MeshStandardMaterial({ color: '#3F5A30', roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: '#52673A', roughness: 0.9 })], crown = new THREE.IcosahedronGeometry(1, 2);
    for (let x = -21; x <= 21; x += 14) { box(g, 0.25, 2.6, 0.25, trunkM, x, f, 3.6); for (let k = 0; k < 3; k++) { const c = mesh(crown, leafM[k % 2]); c.scale.set(1.5 + hash(x + k) * 0.6, 1.3, 1.5); c.position.set(x + (hash(x * 3 + k) - 0.5) * 1.2, f + 3.2 + k * 0.5, 3.6 + (hash(k + x) - 0.5)); g.add(c); } }
    const movers = [];
    if (cars) { for (let i = 0; i < 6; i++) { const c = cars(i); c.rotation.y = Math.PI / 2; c.position.set(-22 + i * 8.5 + hash(i) * 2, f - 0.15, -2.1); g.add(c); }   // parked along the kerb
      for (let i = 0; i < 2; i++) { const c = cars(i + 7); c.userData.lane = i; g.add(c); movers.push(c); } }   // one car per lane, each alone in its lane: nothing to queue behind
    if (raised > 0) {   // a café table on the pavement: round stone top on a cast-iron stem
      const top = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 48), new THREE.MeshPhysicalMaterial({ color: '#E6E4DF', roughness: 0.3, clearcoat: 0.5 })); top.position.y = -0.015; g.add(top);
      box(g, 0.06, raised - 0.03, 0.06, poleM, 0, f, 0); const foot = mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.04, 32), poleM); foot.position.y = f + 0.02; g.add(foot);
    }
    sun(scene, u, dusk ? '#FFB277' : '#FFF1DC', dusk ? 2.2 : 2.8, dusk ? [-6, 2.2, -4] : [-4, 7, 3], raised > 0 ? 2 : 10);
    fog(scene, dusk ? '#C9A58E' : '#CBD8E4', u, 25, 90);
    return { tick(t) { movers.forEach((c) => { const d = c.userData.lane ? -1 : 1; c.position.set(d * (-30 + ((t * 9 + c.userData.lane * 25) % 60)), f - 0.15, d > 0 ? -3.4 : -6.6); c.rotation.y = d > 0 ? -Math.PI / 2 : Math.PI / 2; }); },
      look: { exposure: dusk ? 0.95 : 0.92, warm: dusk ? 0.08 : 0.02, bloom: dusk ? 0.35 : 0.15, bloomThreshold: dusk ? 0.85 : 0.95 } };
  },

  warehouse(scene, { u, raised, env }) {
    const g = new THREE.Group(); g.scale.setScalar(u); scene.add(g); const f = -raised;
    scene.environment = env('hdri-loft'); scene.environmentIntensity = 0.5; scene.background = new THREE.Color('#BFC3C6');
    const floor = mesh(new THREE.PlaneGeometry(30, 40), surface('tex-concrete', [10, 14], { color: '#C9C6C0', roughness: 0.55 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, f, -12); g.add(floor);
    const line = new THREE.MeshStandardMaterial({ color: '#F2C230', roughness: 0.6 }); for (const x of [-1.6, 1.6]) { const l = mesh(new THREE.PlaneGeometry(0.1, 36), line, false); l.rotation.x = -Math.PI / 2; l.position.set(x, f + 0.002, -12); g.add(l); }
    const carton = canvasTex(256, 256, (x, W, H) => { x.fillStyle = '#B8915E'; x.fillRect(0, 0, W, H); x.fillStyle = '#A98451'; x.fillRect(0, H * 0.46, W, H * 0.08); x.fillStyle = 'rgba(40,30,20,0.6)'; x.fillRect(20, 20, 60, 34); x.fillStyle = '#FFFFFF'; x.fillRect(W - 90, H - 70, 70, 50); });
    const cartonM = new THREE.MeshStandardMaterial({ map: carton, roughness: 0.85 }), palletM = new THREE.MeshStandardMaterial({ color: '#9C7A50', roughness: 0.9 });
    const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.58, 0.45, 0.58), cartonM, 400), m4 = new THREE.Matrix4(); let n = 0;
    const racks = isReady('rack-pallet');
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {   // racking down both sides, each bay loaded with cartons on three levels
      const z = -3 - i * 3.0, x = side * 3.2; if (racks) { const r = fitNow('rack-pallet', 3.0); r.position.set(x, f, z); r.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(r); }
      for (const lv of [0.15, 1.15, 2.15]) for (let k = 0; k < 4 && n < 400; k++) if (hash(i * 13 + k + lv * 7 + side) > 0.2) { m4.makeTranslation(x + (k % 2 - 0.5) * 0.62, f + lv + 0.23, z + (Math.floor(k / 2) - 0.5) * 0.9); boxes.setMatrixAt(n++, m4); }
    }
    boxes.count = n; boxes.castShadow = boxes.receiveShadow = true; g.add(boxes);
    const robot = lib('robot-arm', 3.0, -1.9, f, -1.6, 0.9); if (robot) g.add(robot);
    const lift = lib('forklift', 3.2, 0.9, f, -6.5, -0.4); if (lift) g.add(lift);
    if (raised > 0) {   // the subject stands on a carton stack on a pallet
      box(g, 1.0, 0.14, 1.0, palletM, 0, f, 0); const st = Math.max(1, Math.round((raised - 0.14) / 0.45));
      for (let k = 0; k < st; k++) { const h = (raised - 0.14) / st; box(g, 0.62, h - 0.004, 0.62, cartonM, 0, f + 0.14 + k * h, 0); }
    }
    const lampM = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#EEF3FF', emissiveIntensity: 3 });
    for (let z = 2; z > -26; z -= 4) for (const x of [-2.5, 2.5]) { const l = mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 32), lampM, false); l.position.set(x, f + 8, z); g.add(l); }
    const steel = new THREE.MeshPhysicalMaterial({ color: '#6B7178', metalness: 0.7, roughness: 0.5 }); for (let z = 4; z > -28; z -= 6) box(g, 14, 0.4, 0.25, steel, 0, f + 8.6, z);
    scene.add(new THREE.HemisphereLight('#E8EEF6', '#6D6A64', 1.0));
    sun(scene, u, '#F4F7FF', 2.0, [1.5, 8, 2], 3);
    fog(scene, '#BFC3C6', u, 8, 30);
    return { tick() {}, look: { exposure: 0.92 } };
  },

  cleanroom(scene, { u, raised }) {
    const g = new THREE.Group(); g.scale.setScalar(u); scene.add(g); const f = -raised;
    scene.environmentIntensity = 0.45; scene.background = new THREE.Color('#DCE2E8');
    const bay = cleanRoom({ length: 20 }); bay.position.set(0, f, 1.0); g.add(bay);
    if (raised > 0) { const steel = new THREE.MeshPhysicalMaterial({ color: '#C9CED4', metalness: 0.9, roughness: 0.28 });
      box(g, 1.4, 0.04, 0.7, steel, 0, -0.04, 0); for (const [x, z] of [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]]) box(g, 0.04, raised - 0.04, 0.04, steel, x, f, z);
      box(g, 1.3, 0.03, 0.6, steel, 0, f + 0.25, 0); }
    scene.add(new THREE.HemisphereLight('#F4F8FF', '#8D96A1', 1.4));
    sun(scene, u, '#F4F8FF', 1.3, [0.6, 4, 1.5], 1.5);
    fog(scene, '#DCE2E8', u, 8, 28);
    return { tick(t) { bay.userData.animate(t); }, look: { exposure: 0.9 } };
  },
};
