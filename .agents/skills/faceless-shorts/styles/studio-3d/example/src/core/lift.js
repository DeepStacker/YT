// Objects for "Your Elevator Cable Just Snapped" (2026-11-25, first Inside the Machine Short): a traction elevator built in
// metres from geometry and canvas textures, every moving part a pure function of the state it is given (frames render in
// any order, on several browsers).
//   strand(r)        a wire rope drawn through a list of points (intact: 2 points; snapped: a whipping chain)
//   railT(h)         a T-section steel guide rail
//   carShell()       the car seen from the shaft: cab, sling (stiles, crosshead, plank), rope hitch with springs, car-top
//                    rail and lamp, roller guides, safety gear (housings and wedges on the rails), governor arm
//   counterweight()  a frame of stacked iron filler plates
//   tractionMachine() the grooved traction sheave, motor, brake drum and bedplate
//   governor()       the overspeed governor: grooved sheave, two flyweights that swing out, a jaw that clamps the rope
//   springBuffer(), oilBuffer()  the pit buffers (compress 0..1)
//   landingDoors()   two stainless panels that slide apart (open 0..1)
//   sparks(n)        hot specks flying from a point (pure function of time since the bite)
//   cabInterior()    the inside of a passenger car: steel and walnut walls, handrail, lit ceiling, button panel, floor display
//   otisTower()      1854: two timber posts with toothed ratchet strips, a pulley, a wagon spring, the hoisting platform
import * as THREE from 'three';
import { roundedBox, canvasTex, MAT } from './models.js';

export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, t) => { const k = clamp((t - a) / Math.max(1e-3, b - a)); return k * k * (3 - 2 * k); };
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };
export const box = (w, h, d, mat) => mesh(new THREE.BoxGeometry(w, h, d), mat);
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
export const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...o });
export const steel = (c = '#B8BEC6', r = 0.32) => phys(c, { metalness: 1, roughness: r });
export const paint = (c, r = 0.45) => phys(c, { metalness: 0.2, roughness: r, clearcoat: 0.3, clearcoatRoughness: 0.4 });
const UP = new THREE.Vector3(0, 1, 0);

// ---------- wire rope ----------
/** the lay of a wire rope: diagonal strands, dark valleys, bright crowns (tiled along the rope) */
let ROPE_TEX = null;
function ropeTex() {
  return ROPE_TEX ??= (() => { const t = canvasTex(64, 256, (x, w, h) => { x.fillStyle = '#5E646B'; x.fillRect(0, 0, w, h);
    for (let i = -8; i < 16; i++) { const y0 = i * 32; const g = x.createLinearGradient(0, y0, 0, y0 + 32); g.addColorStop(0, '#2E3236'); g.addColorStop(0.5, '#C9CED4'); g.addColorStop(1, '#2E3236');
      x.fillStyle = g; x.beginPath(); x.moveTo(0, y0); x.lineTo(w, y0 + 40); x.lineTo(w, y0 + 72); x.lineTo(0, y0 + 32); x.closePath(); x.fill(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); return t; })();
}
const ROPE_LAY = 0.06;   // metres of rope per tile of the lay texture
/** a rope through points: n segments (cylinders) laid end to end; set(points) bends it (unused segments hide) */
export function strand(r = 0.011, n = 14, color = '#AEB4BB') {
  const g = new THREE.Group(), segs = [];
  const geo = new THREE.CylinderGeometry(r, r, 1, 10, 1, true); geo.translate(0, 0.5, 0);
  for (let i = 0; i < n; i++) { const tex = ropeTex().clone(); tex.needsUpdate = true; const m = mesh(geo, phys(color, { metalness: 0.9, roughness: 0.38, map: tex })); g.add(m); segs.push(m); }
  const joints = []; for (let i = 0; i < n; i++) { const j = mesh(new THREE.SphereGeometry(r, 10, 8), segs[0].material); g.add(j); joints.push(j); }
  const tmp = new THREE.Vector3();
  g.userData.set = (pts) => {
    for (let i = 0; i < n; i++) {
      const s = segs[i], j = joints[i], on = i < pts.length - 1; s.visible = on; j.visible = on && i > 0;
      if (!on) continue; const a = pts[i], b = pts[i + 1]; tmp.copy(b).sub(a); const len = Math.max(1e-4, tmp.length());
      s.position.copy(a); s.quaternion.setFromUnitVectors(UP, tmp.normalize()); s.scale.set(1, len, 1); s.material.map.repeat.set(1, len / ROPE_LAY);
      j.position.copy(a);
    }
  };
  return g;
}
/** frayed wire ends at a break: short splayed wires (shown at a snapped rope's end) */
export function fray(r = 0.011) {
  const g = new THREE.Group(), m = phys('#C9CED4', { metalness: 1, roughness: 0.3, emissive: '#000000' });
  for (let i = 0; i < 9; i++) { const w = mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.15, 0.07 + hash(i) * 0.05, 5), m, false); w.geometry.translate(0, 0.03, 0);
    const a = hash(i * 3) * Math.PI * 2, tilt = 0.3 + hash(i * 5) * 0.7; w.rotation.set(Math.cos(a) * tilt, 0, Math.sin(a) * tilt); w.position.set(Math.cos(a) * r * 0.5, 0, Math.sin(a) * r * 0.5); g.add(w); }
  return g;
}

// ---------- guide rail ----------
export function railT(h, mat = steel('#8E959D', 0.45)) {
  const g = new THREE.Group();
  const flange = box(0.012, h, 0.11, mat); g.add(flange);                       // against the bracket (x is across, z along the face)
  const blade = box(0.07, h, 0.016, phys('#D7DCE2', { metalness: 1, roughness: 0.22 })); blade.position.x = 0.041; g.add(blade);   // the machined blade the guides and safeties run on
  g.children.forEach((c) => (c.position.y = h / 2));
  return g;
}

// ---------- the car seen from the shaft ----------
/** the car: floor at y = 0, door on the -x face. Sizes: cab 1.5 (x) x 1.4 (z) x 2.4; sling stiles beside the cab at z = +-0.8 */
export function carShell() {
  const g = new THREE.Group(), U = {};
  const panelM = paint('#8A929B', 0.42), frameM = paint('#2D5F8A', 0.5), darkM = paint('#24272B', 0.55);
  // the cab: panels with seams (a box per panel so the seams catch light)
  const cab = new THREE.Group(); g.add(cab);
  for (let i = 0; i < 5; i++) { const p = box(0.29, 2.4, 0.02, panelM); p.position.set(-0.6 + i * 0.3, 1.2, -0.7); cab.add(p); const q = p.clone(); q.position.z = 0.7; cab.add(q); }
  for (let i = 0; i < 5; i++) { const p = box(0.02, 2.4, 0.27, panelM); p.position.set(0.75, 1.2, -0.56 + i * 0.28); cab.add(p); }
  for (const z of [-0.5, 0.5]) { const p = box(0.02, 2.4, 0.4, panelM); p.position.set(-0.75, 1.2, z); cab.add(p); }   // door wall either side of the door
  const head = box(0.02, 0.3, 0.6, panelM); head.position.set(-0.75, 2.25, 0); cab.add(head);
  const roof = box(1.52, 0.04, 1.42, panelM); roof.position.y = 2.42; cab.add(roof);
  const floorB = box(1.52, 0.12, 1.42, darkM); floorB.position.y = -0.06; cab.add(floorB);
  // car doors (two panels on the -x face)
  U.doors = []; for (const s of [-1, 1]) { const d = box(0.025, 2.1, 0.3, steel('#C3C8CE', 0.3)); d.position.set(-0.775, 1.05, s * 0.15); g.add(d); U.doors.push(d); }
  // the sling: stiles either side, crosshead on top, plank below
  for (const s of [-1, 1]) { const st = box(0.1, 3.0, 0.08, frameM); st.position.set(0, 1.25, s * 0.78); g.add(st); }
  const cross = box(0.2, 0.22, 1.7, frameM); cross.position.set(0, 2.84, 0); g.add(cross);
  const plank = box(0.22, 0.2, 1.7, frameM); plank.position.set(0, -0.22, 0); g.add(plank);
  // roller guides top and bottom on each rail (three wheels round the blade)
  const wheelM = phys('#1B1C1E', { roughness: 0.7 });
  for (const s of [-1, 1]) for (const y of [2.84, -0.22]) { const gb = box(0.18, 0.12, 0.06, frameM); gb.position.set(0, y, s * 0.83); g.add(gb);
    for (const dx of [-0.05, 0.05]) { const w = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 20), wheelM); w.rotation.z = Math.PI / 2; w.position.set(dx, y + 0.08, s * 0.865); g.add(w); } }
  // the rope hitch: a plate on the crosshead with six spring-loaded shackle rods
  U.hitch = []; const plate = box(0.24, 0.03, 0.7, steel('#7C838B', 0.4)); plate.position.set(0, 2.97, 0); g.add(plate);
  for (let i = 0; i < 6; i++) { const z = -0.25 + i * 0.1;
    const sp = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(40)].map((_, k) => new THREE.Vector3(Math.cos(k * 0.9) * 0.022, 3.0 + k * 0.004, z + Math.sin(k * 0.9) * 0.022))), 80, 0.004, 6), phys('#D9A23A', { metalness: 0.8, roughness: 0.35 }));
    g.add(sp); const rod = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8), steel()); rod.position.set(0, 3.08, z); g.add(rod);
    const sock = mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.09, 12), steel('#9AA1A9')); sock.position.set(0, 3.24, z); g.add(sock); U.hitch.push(new THREE.Vector3(0, 3.28, z)); }
  // car-top balustrade (guard rail), inspection box, a work lamp
  const railM = paint('#E2B32E', 0.5);
  for (const [x, z, w, d] of [[0.72, 0, 0.04, 1.4], [0, -0.68, 1.4, 0.04], [0, 0.68, 1.4, 0.04]]) { const r1 = box(w, 0.04, d, railM); r1.position.set(x, 3.3, z); g.add(r1); const r2 = r1.clone(); r2.position.y = 2.9; g.add(r2); }
  for (const [x, z] of [[0.72, -0.68], [0.72, 0.68], [-0.4, -0.68], [-0.4, 0.68]]) { const p = box(0.04, 0.9, 0.04, railM); p.position.set(x, 2.88, z); g.add(p); }
  const insp = box(0.3, 0.18, 0.2, paint('#3B3F45')); insp.position.set(0.45, 2.53, 0.45); g.add(insp);
  const stop = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 20), MAT.glow('#FF2A1A', 2)); stop.position.set(0.45, 2.64, 0.45); g.add(stop);
  const lampH = box(0.1, 0.08, 0.14, paint('#202226')); lampH.position.set(-0.45, 2.6, -0.45); g.add(lampH);
  const lens = mesh(new THREE.CircleGeometry(0.045, 20), new THREE.MeshBasicMaterial({ color: '#FFF2D6', toneMapped: false }), false); lens.position.set(-0.45, 2.6, -0.379); g.add(lens);
  U.lamp = new THREE.PointLight('#FFE2B8', 3, 7, 1.4); U.lamp.position.set(-0.45, 2.9, -0.2); g.add(U.lamp);
  // safety gear: a housing straddling each rail blade under the car, two wedges that rise into it
  U.wedges = []; U.housings = [];
  for (const s of [-1, 1]) { const hz = s * 0.87;
    const hs = new THREE.Group(); hs.position.set(0, -0.5, hz); g.add(hs); U.housings.push(hs);   // below the plank and its roller guides
    const hang = box(0.04, 0.2, 0.04, paint('#C2432B')); hang.position.set(0, -0.3, s * 0.8); g.add(hang);
    const topB = box(0.24, 0.06, 0.13, paint('#C2432B', 0.45)); topB.position.set(0, 0.1, 0); hs.add(topB);
    const back = box(0.24, 0.26, 0.02, paint('#C2432B', 0.45)); back.position.set(0, -0.02, -s * 0.06); hs.add(back);
    for (const dx of [-1, 1]) { const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.03, 0), new THREE.Vector2(0.012, 0.16), new THREE.Vector2(0, 0.16)]);
      const wg = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }), phys('#E2B32E', { metalness: 0.9, roughness: 0.3 })); wg.geometry.translate(0, 0, -0.035);
      if (dx < 0) wg.scale.x = -1; const holder = new THREE.Group(); holder.add(wg); holder.position.set(dx * 0.02, -0.2, 0); hs.add(holder); U.wedges.push({ o: holder, dx }); } }
  // the governor arm: from the crosshead back to the governor rope at (x -0.3+... local), with a rod down to the safety linkage
  const arm = box(0.05, 0.05, 0.36, paint('#C2432B')); arm.position.set(0.3, 2.84, -0.84); g.add(arm);   // reaches back from the crosshead to the governor rope
  const link = box(0.03, 3.0, 0.03, paint('#C2432B')); link.position.set(0.3, 1.3, -0.72); g.add(link);   // the linkage down to the safety gear
  const tie = box(0.03, 0.03, 1.5, paint('#C2432B')); tie.position.set(0.3, -0.2, 0); g.add(tie);
  U.armPoint = new THREE.Vector3(0.3, 2.84, -1.0);   // where the governor rope clamps on (car-local)
  const clampB = box(0.07, 0.1, 0.07, steel('#555B61')); clampB.position.copy(U.armPoint); g.add(clampB);
  g.userData = U;
  /** state: { doors: 0..1 open, wedge: 0..1 risen, lamp: 0..1 } */
  U.set = ({ doors = 0, wedge = 0, lamp = 1 } = {}) => {
    U.doors.forEach((d, i) => { d.position.z = (i ? 1 : -1) * (0.15 + doors * 0.3); });
    U.wedges.forEach(({ o, dx }) => { o.position.set(dx * (0.02 - 0.006 * wedge), -0.2 + wedge * 0.09, 0); });
    U.lamp.intensity = 3 * lamp; lens.material.color.set(lamp > 0.1 ? '#FFF2D6' : '#3A3A3A');
  };
  return g;
}

// ---------- counterweight: a steel frame of stacked iron filler plates (y = 0 at its bottom, 2.6 m tall) ----------
export function counterweight() {
  const g = new THREE.Group(); const frameM = paint('#2D5F8A', 0.5), ironM = phys('#4A4C50', { metalness: 0.7, roughness: 0.55 });
  for (const s of [-1, 1]) { const st = box(0.24, 2.6, 0.06, frameM); st.position.set(0, 1.3, s * 0.42); g.add(st); }
  const top = box(0.26, 0.16, 0.92, frameM); top.position.y = 2.6; g.add(top); const bot = box(0.26, 0.16, 0.92, frameM); bot.position.y = 0.05; g.add(bot);
  for (let i = 0; i < 26; i++) { const p = box(0.2, 0.085, 0.76, ironM); p.position.set((hash(i) - 0.5) * 0.006, 0.18 + i * 0.09, 0); g.add(p); }
  const hitch = box(0.12, 0.08, 0.6, steel('#7C838B')); hitch.position.y = 2.72; g.add(hitch);
  g.userData.ropeAt = (i) => new THREE.Vector3(0, 2.76, -0.25 + i * 0.1);
  return g;
}

// ---------- the machine at the top: a grooved traction sheave (axis along z), motor, brake drum, bedplate ----------
export function tractionMachine(R = 0.7) {
  const g = new THREE.Group(), U = {};
  const prof = []; prof.push(new THREE.Vector2(0.05, -0.4)); prof.push(new THREE.Vector2(R + 0.06, -0.4));
  for (let i = 0; i < 6; i++) { const z0 = -0.3 + i * 0.1; prof.push(new THREE.Vector2(R + 0.03, z0 - 0.045)); for (let k = 0; k <= 6; k++) { const a = Math.PI * k / 6; prof.push(new THREE.Vector2(R + 0.03 - Math.sin(a) * 0.022, z0 - 0.04 + 0.08 * k / 6)); } }
  prof.push(new THREE.Vector2(R + 0.06, 0.3)); prof.push(new THREE.Vector2(R + 0.06, 0.36)); prof.push(new THREE.Vector2(0.05, 0.36));
  const sheaveGeo = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p.x, p.y)), 96); sheaveGeo.rotateX(Math.PI / 2);   // lathe axis y → z
  const wheel = new THREE.Group(); g.add(wheel); U.wheel = wheel;
  wheel.add(mesh(sheaveGeo, phys('#9AA0A7', { metalness: 1, roughness: 0.3 })));
  for (let k = 0; k < 6; k++) { const sp = box(R * 1.7, 0.08, 0.06, paint('#2D5F8A')); sp.rotation.z = k * Math.PI / 6; sp.position.z = 0.33; wheel.add(sp); }
  const hub = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.9, 32), steel('#6E757D')); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  // motor housing behind the sheave (along -z), brake drum between, a bedplate under
  const motor = mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 48), paint('#2D5F8A', 0.4)); motor.rotation.x = Math.PI / 2; motor.position.z = 1.2; g.add(motor);   // on the +z side, clear of the governor behind
  for (let k = 0; k < 12; k++) { const rib = mesh(new THREE.TorusGeometry(0.56, 0.018, 8, 48), paint('#24506F', 0.5)); rib.position.z = 0.72 + k * 0.085; g.add(rib); }
  const drum = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 48), steel('#C5CAD0', 0.25)); drum.rotation.x = Math.PI / 2; drum.position.z = 0.52; g.add(drum);
  for (const s of [-1, 1]) { const shoe = box(0.16, 0.5, 0.2, paint('#C2432B')); shoe.position.set(s * 0.5, 0, 0.52); g.add(shoe); }
  for (const z of [-0.55, 1.75]) { const ped = box(0.3, R + 0.5, 0.3, paint('#3B3F45', 0.6)); ped.position.set(0, -(R + 0.5) / 2, z); g.add(ped);
    const beam = box(3.0, 0.2, 0.22, paint('#3B3F45', 0.6)); beam.position.set(0, -R - 0.5 - 0.1 + 0.1, z); g.add(beam); }   // on two beams across the rope hole
  g.userData = U; U.set = (angle) => { wheel.rotation.z = angle; };
  return g;
}

// ---------- the overspeed governor (axis along z): a grooved sheave, two flyweights, a jaw over the rope ----------
export function governor(R = 0.25, side = -1) {   // side: which face (z) carries the flyweights (-1: the machine room's open side)
  const g = new THREE.Group(), U = {};
  const prof = [new THREE.Vector2(0.02, -0.05), new THREE.Vector2(R + 0.03, -0.05), new THREE.Vector2(R + 0.03, -0.02)];
  for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; prof.push(new THREE.Vector2(R + 0.01 - Math.sin(a) * 0.012, -0.015 + 0.03 * k / 8)); }
  prof.push(new THREE.Vector2(R + 0.03, 0.02), new THREE.Vector2(R + 0.03, 0.05), new THREE.Vector2(0.02, 0.05));
  const geo = new THREE.LatheGeometry(prof, 72); geo.rotateX(Math.PI / 2);
  const wheel = new THREE.Group(); g.add(wheel); wheel.add(mesh(geo, phys('#B9BFC6', { metalness: 1, roughness: 0.28 })));
  const face = mesh(new THREE.CircleGeometry(R * 0.92, 48), paint('#2D5F8A', 0.4)); face.position.z = side * 0.052; if (side < 0) face.rotation.y = Math.PI; wheel.add(face);
  // flyweights: two arms pivoted on the face; swing (0..1) pulls them outward
  U.flies = [];
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.06, 0, side * 0.07); wheel.add(piv);
    const arm = box(0.03, 0.17, 0.02, steel('#D9DEE3', 0.25)); arm.position.y = s * 0.085; piv.add(arm);
    const wt = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 24), paint('#E2B32E', 0.35)); wt.rotation.x = Math.PI / 2; wt.position.set(0, s * 0.17, side * 0.005); piv.add(wt);
    U.flies.push({ piv, s }); }
  const hub = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 24), steel('#6E757D')); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  // the frame and the jaw: a red block above the rope that drops to pinch it
  const frame = new THREE.Group(); g.add(frame); const fM = paint('#3B3F45', 0.5);
  const post = box(0.08, 0.5, 0.03, fM); post.position.set(0, -0.25, -side * 0.09); frame.add(post);   // behind the wheel, so the flyweight face stays clear
  for (const z of [-0.09, 0.09]) { const p = box(0.08, 0.26, 0.03, fM); p.position.set(0, -R - 0.15, z); frame.add(p); }
  const axle = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 16), steel('#6E757D')); axle.rotation.x = Math.PI / 2; axle.position.z = -side * 0.05; frame.add(axle);
  const base = box(0.36, 0.06, 0.4, fM); base.position.y = -0.55; frame.add(base); const foot = box(0.36, 0.3, 0.5, fM); foot.position.y = -0.73; frame.add(foot);
  U.jaw = new THREE.Group(); U.jaw.position.set(R + 0.02, 0.0, 0); g.add(U.jaw);
  const jawB = box(0.07, 0.12, 0.09, paint('#C2432B')); jawB.position.x = 0.07; U.jaw.add(jawB);
  const pad = box(0.02, 0.1, 0.06, steel('#D9DEE3')); pad.position.x = 0.03; U.jaw.add(pad);
  const sw = box(0.08, 0.05, 0.05, paint('#E2B32E')); sw.position.set(-0.05, R + 0.12, side * 0.08); g.add(sw);   // the overspeed switch
  g.userData = U;
  /** angle: wheel turn; swing 0..1 (flyweights out); lock 0..1 (jaw closed onto the rope) */
  U.set = ({ angle = 0, swing = 0, lock = 0 } = {}) => { wheel.rotation.z = angle; U.flies.forEach(({ piv, s }) => (piv.rotation.z = s * swing * 0.75)); U.jaw.position.x = R + 0.02 + 0.03 * (1 - lock); };
  return g;
}

// ---------- pit buffers ----------
export function springBuffer() {
  const g = new THREE.Group(), U = {};
  const base = mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 32), paint('#3B3F45')); base.position.y = 0.03; g.add(base);
  const coilGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(140)].map((_, k) => new THREE.Vector3(Math.cos(k * 0.42) * 0.11, k / 139, Math.sin(k * 0.42) * 0.11))), 400, 0.016, 8);
  U.coil = mesh(coilGeo, paint('#E2B32E', 0.35)); U.coil.position.y = 0.06; g.add(U.coil);
  U.cap = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 32), paint('#3B3F45')); g.add(U.cap);
  g.userData = U; const H = 0.55;
  U.set = (k = 0) => { const h = H * (1 - 0.55 * k); U.coil.scale.y = h; U.cap.position.y = 0.06 + h + 0.025; };
  U.set(0); return g;
}
export function oilBuffer() {
  const g = new THREE.Group(), U = {};
  const cyl = mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.7, 32), paint('#C2432B', 0.4)); cyl.position.y = 0.35; g.add(cyl);
  const ring = mesh(new THREE.TorusGeometry(0.12, 0.012, 8, 32), steel()); ring.rotation.x = Math.PI / 2; ring.position.y = 0.7; g.add(ring);
  U.plunger = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 24), phys('#E4E8EC', { metalness: 1, roughness: 0.12 })); g.add(U.plunger);
  U.cap = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 32), paint('#3B3F45')); g.add(U.cap);
  const gauge = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), MAT.glow('#FFB13B', 0.6)); gauge.rotation.z = Math.PI / 2; gauge.position.set(0.13, 0.25, 0); g.add(gauge);
  g.userData = U; U.set = (k = 0) => { const top = 0.7 + 0.45 * (1 - k); U.plunger.position.y = top - 0.3; U.cap.position.y = top + 0.025; };
  U.set(0); return g;
}

// ---------- landing doors (two panels in the z direction, on a wall facing +x) ----------
export function landingDoors() {
  const g = new THREE.Group(), U = { panels: [] }; const m = steel('#CDD2D8', 0.22);
  for (const s of [-1, 1]) { const p = box(0.03, 2.1, 0.5, m); p.position.set(0, 1.05, s * 0.25); g.add(p); U.panels.push({ p, s }); }
  const sill = box(0.2, 0.03, 1.2, steel('#9AA1A9', 0.35)); sill.position.set(0, 0.015, 0); g.add(sill);
  const head = box(0.12, 0.12, 1.2, paint('#3B3F45')); head.position.set(0, 2.16, 0); g.add(head);
  U.set = (k = 0) => U.panels.forEach(({ p, s }) => (p.position.z = s * (0.25 + 0.47 * k)));
  g.userData = U; return g;
}

// ---------- sparks: hot specks thrown from a point, falling (a pure function of time since the bite) ----------
export function sparks(n = 40, w = 0.01, l = 0.09) {
  const g = new THREE.Group(), list = [];
  for (let i = 0; i < n; i++) { const m = mesh(new THREE.BoxGeometry(w, w, l), new THREE.MeshBasicMaterial({ color: '#FFC46B', toneMapped: false, transparent: true }), false); g.add(m); list.push(m); }
  /** u: seconds since the sparks started; dur: how long new sparks are thrown; dir: main direction (x, z) */
  g.userData.set = (u, dur = 1.2, dir = [1, 0]) => {
    list.forEach((m, i) => { const born = hash(i * 1.7) * dur, age = u - born; m.visible = age > 0 && age < 0.55; if (!m.visible) return;
      const a = hash(i * 3.1) * Math.PI * 2, sp = 1.5 + hash(i * 5.3) * 2.5, vx = dir[0] * 1.2 + Math.cos(a) * sp * 0.6, vz = dir[1] * 1.2 + Math.sin(a) * sp * 0.6, vy = 0.8 + hash(i * 7.9) * 1.6;
      m.position.set(vx * age, vy * age - 4.9 * age * age, vz * age); m.lookAt(m.position.x + vx, m.position.y + vy - 9.8 * age, m.position.z + vz); m.material.opacity = 1 - age / 0.55; });
  };
  return g;
}

// ---------- the inside of the car (floor y = 0; doors on the +z wall; 1.7 wide x 1.5 deep x 2.4 high) ----------
export function cabInterior(woodMat) {
  const g = new THREE.Group(), U = {}; const W = 1.7, D = 1.5, H = 2.4;
  const ss = phys('#C9CED4', { metalness: 1, roughness: 0.28 }), dark = paint('#2A2C30', 0.5);
  // walls: brushed steel frames with walnut panels
  const wall = (w, x, z, ry) => { const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = ry; g.add(p);
    const back = box(w, H, 0.02, ss); back.position.y = H / 2; p.add(back);
    const n = Math.round(w / 0.55); for (let i = 0; i < n; i++) { const pw = w / n - 0.06; const wp = box(pw, 1.5, 0.02, woodMat); wp.position.set(-w / 2 + (i + 0.5) * (w / n), 1.35, 0.012); p.add(wp); }
    const kick = box(w, 0.12, 0.03, dark); kick.position.set(0, 0.06, 0.015); p.add(kick); return p; };
  wall(W, 0, -D / 2, 0); wall(D, -W / 2, 0, Math.PI / 2); wall(D, W / 2, 0, -Math.PI / 2);
  // the door wall: steel returns, the two door panels, the button panel on the right
  for (const s of [-1, 1]) { const r = box(0.4, H, 0.03, ss); r.position.set(s * (W / 2 - 0.2), H / 2, D / 2); g.add(r); }
  const hd = box(W, 0.3, 0.03, ss); hd.position.set(0, H - 0.15, D / 2); g.add(hd);
  // satin steel doors: a mirror finish reflected the dark set as near black
  U.doors = []; for (const s of [-1, 1]) { const d = box(0.45, 2.1, 0.025, phys('#C9CED4', { metalness: 0.55, roughness: 0.38 })); d.position.set(s * 0.225, 1.05, D / 2 - 0.02); g.add(d); U.doors.push({ d, s }); }
  const gap = box(0.006, 2.1, 0.01, new THREE.MeshBasicMaterial({ color: '#0A0A0A' }), false); gap.position.set(0, 1.05, D / 2 - 0.035); g.add(gap); U.gap = gap;
  // button panel: a tall steel strip with round buttons, the alarm bell button in yellow
  const cop = box(0.16, 1.1, 0.012, phys('#B4BAC1', { metalness: 1, roughness: 0.2 })); cop.position.set(W / 2 - 0.2, 1.2, D / 2 - 0.035); g.add(cop);
  U.buttons = [];
  for (let i = 0; i < 10; i++) { const r = Math.floor(i / 2), c = i % 2; const b = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 24), new THREE.MeshStandardMaterial({ color: '#E8EBEE', emissive: '#7FC8FF', emissiveIntensity: 0, metalness: 0.8, roughness: 0.25 }));
    b.rotation.x = Math.PI / 2; b.position.set(W / 2 - 0.235 + c * 0.07, 1.55 - r * 0.09, D / 2 - 0.044); g.add(b); U.buttons.push(b); }
  U.alarm = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 24), new THREE.MeshStandardMaterial({ color: '#F2C230', emissive: '#FFB000', emissiveIntensity: 0, roughness: 0.35 }));
  U.alarm.rotation.x = Math.PI / 2; U.alarm.position.set(W / 2 - 0.2, 0.86, D / 2 - 0.045); g.add(U.alarm);
  const bell = canvasTex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#1A1A1A'; x.beginPath(); x.moveTo(64, 26); x.quadraticCurveTo(96, 30, 96, 80); x.lineTo(32, 80); x.quadraticCurveTo(32, 30, 64, 26); x.fill(); x.fillRect(24, 82, 80, 10); x.beginPath(); x.arc(64, 100, 9, 0, 7); x.fill(); });
  const bellM = mesh(new THREE.PlaneGeometry(0.04, 0.04), new THREE.MeshBasicMaterial({ map: bell, transparent: true }), false); bellM.rotation.y = Math.PI; bellM.position.set(W / 2 - 0.2, 0.86, D / 2 - 0.053); g.add(bellM);
  // floor indicator over the door (inside face): a digit and an arrow
  U.ind = canvasTex(256, 128, () => {}); const ind = mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshBasicMaterial({ map: U.ind, toneMapped: false }), false); ind.rotation.y = Math.PI; ind.position.set(0, 2.32, D / 2 - 0.04); g.add(ind);
  // handrails on three walls
  const railM = phys('#E4E8EC', { metalness: 1, roughness: 0.15 });
  for (const [w, x, z, ry] of [[W - 0.3, 0, -D / 2 + 0.07, 0], [D - 0.3, -W / 2 + 0.07, 0, Math.PI / 2], [D - 0.3, W / 2 - 0.07, 0, Math.PI / 2]]) {
    const r = mesh(new THREE.CylinderGeometry(0.018, 0.018, w, 16), railM); r.rotation.z = Math.PI / 2; const p = new THREE.Group(); p.add(r); p.position.set(x, 0.92, z); p.rotation.y = ry; g.add(p); }
  // the ceiling: a lit panel in a steel frame, small downlights
  const ceil = box(W, 0.04, D, ss); ceil.position.y = H + 0.02; g.add(ceil);
  U.panel = mesh(new THREE.PlaneGeometry(W - 0.4, D - 0.4), new THREE.MeshBasicMaterial({ color: '#FFF6E6', toneMapped: false }), false); U.panel.rotation.x = Math.PI / 2; U.panel.position.y = H - 0.001; g.add(U.panel);
  U.light = new THREE.PointLight('#FFF1DC', 5, 5, 1.2); U.light.position.set(0, H - 0.25, 0); g.add(U.light);
  g.userData = U;
  /** floor: the digit shown; dir: 1 up, -1 down, 0 none; doors 0..1; alarm 0..1 glow; light 0..1 */
  U.set = ({ floor = 7, dir = 0, doors = 0, alarm = 0, light = 1 } = {}) => {
    const { ctx: x, w, h } = U.ind.userData; x.fillStyle = '#07090B'; x.fillRect(0, 0, w, h); x.fillStyle = '#FF6A3D'; x.font = '900 92px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(floor), w * 0.62, h / 2 + 4);
    if (dir) { x.beginPath(); const cy = h / 2, s = dir > 0 ? -1 : 1; x.moveTo(52, cy + s * 26); x.lineTo(82, cy - s * 22); x.lineTo(22, cy - s * 22); x.closePath(); x.fill(); } U.ind.needsUpdate = true;
    U.doors.forEach(({ d, s }) => (d.position.x = s * (0.225 + doors * 0.42))); U.gap.visible = doors < 0.01;
    U.alarm.material.emissiveIntensity = alarm * 2.5; U.light.intensity = 5 * light; U.panel.material.color.setScalar(0.25 + 0.75 * light);
  };
  return g;
}

// ---------- 1854: Otis's hoisting tower (centre x = 0, posts at x = +-1.15, platform floor at y = lift) ----------
export function otisTower(woodMat) {
  const g = new THREE.Group(), U = {}; const H = 9.5, timber = woodMat;
  for (const s of [-1, 1]) { const post = box(0.26, H, 0.3, timber); post.position.set(s * 1.15, H / 2, 0); g.add(post);
    // the toothed ratchet strip on the inner face: saw teeth pointing up
    const sh = new THREE.Shape(); sh.moveTo(0, 0); const n = 70; for (let i = 0; i < n; i++) { sh.lineTo(0.06, i * 0.12 + 0.11); sh.lineTo(0, i * 0.12 + 0.12); } sh.lineTo(-0.02, n * 0.12); sh.lineTo(-0.02, 0); sh.closePath();
    const teeth = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }), phys('#5C5248', { metalness: 0.6, roughness: 0.5 })); teeth.geometry.translate(0, 0, -0.06);
    teeth.scale.x = -s; teeth.position.set(s * 1.0, 0.4, 0); g.add(teeth);
    const brace = box(0.12, 3.2, 0.12, timber); brace.position.set(s * 1.75, 1.5, 0); brace.rotation.z = s * 0.45; g.add(brace); }
  const top = box(2.8, 0.3, 0.36, timber); top.position.y = H + 0.1; g.add(top);
  const pulley = mesh(new THREE.TorusGeometry(0.22, 0.05, 12, 40), phys('#3A3230', { metalness: 0.6, roughness: 0.5 })); pulley.position.set(0, H - 0.25, 0.0); g.add(pulley);
  // the hoisting platform: deck, side frames rising to the spring, a crate and a barrel
  const plat = new THREE.Group(); g.add(plat); U.plat = plat;
  const deck = box(1.95, 0.1, 1.7, timber); deck.position.y = -0.05; plat.add(deck);
  for (let i = 0; i < 8; i++) { const b = box(1.95, 0.012, 0.2, std('#6E5136', { roughness: 0.8 })); b.position.set(0, 0.006, -0.75 + i * 0.215); plat.add(b); }
  const ironM = phys('#2B2A2A', { metalness: 0.7, roughness: 0.45 });
  for (const s of [-1, 1]) { const up = box(0.06, 2.6, 0.06, ironM); up.position.set(s * 0.9, 1.3, 0); plat.add(up); }
  const crate = box(0.45, 0.4, 0.4, std('#8A6A45', { roughness: 0.85 })); crate.position.set(-0.55, 0.2, -0.35); plat.add(crate);
  const barrel = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 24), std('#6B4A2E', { roughness: 0.7 })); barrel.position.set(0.55, 0.25, -0.4); plat.add(barrel);
  for (const y of [0.12, 0.38]) { const hoop = mesh(new THREE.TorusGeometry(0.205, 0.01, 6, 32), ironM); hoop.rotation.x = Math.PI / 2; hoop.position.set(0.55, y, -0.4); plat.add(hoop); }
  // the wagon spring: a stack of curved leaves over the platform (bend 1 = arched by the rope's pull, 0 = flat)
  U.leaves = []; for (let i = 0; i < 4; i++) { const leaf = mesh(new THREE.BoxGeometry(1, 0.025, 0.12, 24, 1, 1), phys('#3F3C3A', { metalness: 0.8, roughness: 0.4 })); leaf.userData.base = leaf.geometry.attributes.position.array.slice(); leaf.userData.i = i; plat.add(leaf); U.leaves.push(leaf); }
  U.pawls = []; for (const s of [-1, 1]) { const p = box(0.14, 0.05, 0.1, phys('#C9A24A', { metalness: 1, roughness: 0.3 })); plat.add(p); U.pawls.push({ p, s }); }
  const eye = mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20), ironM); plat.add(eye); U.eye = eye;
  g.userData = U;
  /** lift: platform height; bend 0..1 (spring arched) */
  U.set = ({ lift = 0.3, bend = 1 } = {}) => {
    plat.position.y = lift; const span = 2.0 - 0.22 * bend, sag = 0.28 * bend, y0 = 2.7;
    U.leaves.forEach((leaf) => { const b = leaf.userData.base, p = leaf.geometry.attributes.position, L = span * (1 - leaf.userData.i * 0.18);
      for (let k = 0; k < p.count; k++) { const u = b[k * 3] * 2; p.setX(k, b[k * 3] * L); p.setY(k, b[k * 3 + 1] + y0 - leaf.userData.i * 0.028 + sag * (1 - u * u)); p.setZ(k, b[k * 3 + 2]); } p.needsUpdate = true; leaf.geometry.computeVertexNormals(); });
    U.pawls.forEach(({ p, s }) => p.position.set(s * (span / 2 + 0.02), y0, 0)); U.eye.position.set(0, y0 + sag + 0.06, 0);
  };
  U.ropeTop = new THREE.Vector3(0, H - 0.47, 0); U.springTop = (lift, bend) => new THREE.Vector3(0, lift + 2.7 + 0.28 * bend + 0.1, 0);
  return g;
}
