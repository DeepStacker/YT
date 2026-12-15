// A sedan whose trunk can be cut open (2026-11-30, the first use: "You Wake Up in a Trunk. Look for the Glow.", Survive
// It). Built for world.js cutaway(): every piece around the trunk is a closed solid, so a box cut on the camera's side
// (z > 0.15) shows the trunk in section (floor, lid, tail panel, bumper, the far wheelhouse) while the cabin and the
// front stay whole. Everything is in metres; x runs along the car (front at -x, tail at +x), y up from the ground, z
// across (centre 0, the camera's side +z). Every moving part is a pure function of the state it is given (capture.mjs
// probe). Proportions: a mid-size sedan (4.8 m long, 1.8 m wide, 1.45 m tall; a trunk about 1.1 m deep, 1.7 m wide and
// 0.55 m high inside).
//   CAR                      the levels (trunk floor, sill, lid hinge, latch) the shots place things by
//   sedan({ paint })         { group, pieces: [[mesh, cap colour]] (cut.add each), lid (pivots on its gooseneck hinges:
//                            lid.set(open 0..1)), wheels, nearRear (hide it while the cut is open), taillights (set(k) glow),
//                            exhaust (the tailpipe tip, world point) }
//   latch()                  the rotary latch as the GM patent draws it (US 6,369,395): a fork bolt ("claw") on the lid that
//                            grips the striker loop on the body, held by a spring detent lever ("catch"); the pull cable lifts
//                            the catch and the claw swings open. set({ pull 0..1, open 0..1 }). Its front cover is left off
//                            (a cutaway) so the parts read. Mounted in the lid group; striker() stays on the body.
//   releaseHandle({ kind })  the glow-in-the-dark interior release: kind 'oem' a T-handle with a down arrow and the
//                            "person leaves the trunk" pictogram, 'kit' an aftermarket ring pull with a cable clamp.
//                            set({ glow, sway, turn, pull }) and hang(top) on its cord; .light is its green glow (a PointLight)
//   cord()                   a thin cable between two world points: cord.span(a, b)
import * as THREE from 'three';

export const CAR = { FLOOR: 0.36, SILL: 0.862, X0: 1.18, X1: 2.31, HALF: 0.845, HINGE: [1.40, 0.905], LATCH: [2.332, 0.882], WHEEL_R: 0.33,
  RWX: 1.35, FWX: -1.40, ARCH_R: 0.385, CUTZ: 0.15 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const D = Math.PI / 180;

/** a canvas texture (sRGB) drawn once */
function canvas(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
/** a seeded fibre normal map for trunk carpet (needle-punched felt) */
let CARPET = null;
function carpetNormal() {
  if (CARPET) return CARPET; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), img = x.createImageData(n, n);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const h = new Float32Array(n * n); for (let k = 0; k < 2600; k++) { const cx = r() * n, cy = r() * n, a = r() * 6.28, L = 4 + r() * 9;
    for (let i = 0; i < L; i++) { const px = Math.floor(cx + Math.cos(a) * i + n) % n, py = Math.floor(cy + Math.sin(a) * i + n) % n; h[py * n + px] += 0.6 + r() * 0.4; } }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n], dy = h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i], k = 1 / Math.hypot(dx * 0.6, dy * 0.6, 1), o = (j * n + i) * 4;
    img.data[o] = (-dx * 0.6 * k * 0.5 + 0.5) * 255; img.data[o + 1] = (-dy * 0.6 * k * 0.5 + 0.5) * 255; img.data[o + 2] = (k * 0.5 + 0.5) * 255; img.data[o + 3] = 255; }
  x.putImageData(img, 0, 0); CARPET = new THREE.CanvasTexture(c); CARPET.wrapS = CARPET.wrapT = THREE.RepeatWrapping; CARPET.colorSpace = THREE.NoColorSpace; return CARPET;
}
export const carpet = (color = '#2C2D31', repeat = 6) => { const n = carpetNormal().clone(); n.needsUpdate = true; n.repeat.set(repeat, repeat);
  return new THREE.MeshStandardMaterial({ color, roughness: 0.95, normalMap: n, normalScale: new THREE.Vector2(0.9, 0.9) }); };
export const paint = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
const steel = (color = '#B9BFC6', o = {}) => new THREE.MeshStandardMaterial({ color, metalness: 0.9, roughness: 0.32, ...o });
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };

/** a closed solid: a side profile (points or a Shape in x-y) extruded across z from z0 to z1, edges rounded by `round` */
export function slabXY(shape, z0, z1, m, { round = 0, curve = 12 } = {}) {
  const s = shape instanceof THREE.Shape ? shape : new THREE.Shape(shape.map(([x, y]) => new THREE.Vector2(x, y)));
  // the bevel adds `round` beyond both ends of the extrusion: extrude the rest so the solid spans exactly z0..z1
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, z1 - z0 - 2 * round), bevelEnabled: round > 0, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: 3, curveSegments: curve });
  g.translate(0, 0, z0 + round); return mesh(g, m);
}
/** a closed box from two corners */
function block(x0, x1, y0, y1, z0, z1, m) { const o = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return o; }

// the outer line of the trunk lid (x, y), front (hinge side) to the rear edge that wraps down to the sill
const LID_OUT = [[1.50, 1.020], [1.80, 1.018], [2.05, 1.008], [2.22, 0.990], [2.32, 0.960], [2.372, 0.915], [2.394, 0.875], [2.398, 0.864]];
const LID_IN = [[2.356, 0.864], [2.352, 0.898], [2.312, 0.930], [2.215, 0.952], [2.05, 0.968], [1.80, 0.978], [1.515, 0.982]];

/** the whole sedan (see the header) */
export function sedan({ paint: col = '#B9BEC4', trim = '#16181B' } = {}) {
  const g = new THREE.Group(), pieces = [], body = paint(col), dark = new THREE.MeshStandardMaterial({ color: trim, roughness: 0.55 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0B1015', metalness: 0.1, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2 });
  const capPaint = '#5E646B', capFelt = '#3A3B40';
  const { RWX, FWX, ARCH_R: AR } = CAR, cy = 0.33;
  // the cabin and the front: one solid, from the front bumper to the rear seatback (x 1.18) and up the rear window
  const cab = new THREE.Shape(); const a0 = Math.atan2(Math.sqrt(AR * AR - (CAR.X0 - RWX) ** 2), CAR.X0 - RWX), e = Math.asin((cy - 0.2) / AR);   // e: where an arch meets the sill line
  cab.moveTo(-2.35, 0.22); for (const [x, y] of [[-2.41, 0.34], [-2.425, 0.52], [-2.37, 0.66], [-2.22, 0.75], [-1.75, 0.84], [-1.25, 0.93], [-0.35, 1.42], [0.10, 1.465], [0.70, 1.44], [1.50, 1.022], [1.50, 0.975], [CAR.X0, 0.975]]) cab.lineTo(x, y);
  cab.lineTo(CAR.X0, cy + Math.sin(a0) * AR); cab.absarc(RWX, cy, AR, a0, Math.PI + e, false);
  cab.lineTo(FWX + Math.cos(e) * AR, 0.2); cab.absarc(FWX, cy, AR, -e, Math.PI + e, false); cab.lineTo(-2.30, 0.2);
  const cabin = slabXY(cab, -0.9, 0.9, body, { round: 0.07, curve: 24 }); g.add(cabin);
  // glass: windshield, rear window, side windows (dark, glossy), with the B-pillar left in paint
  const slope = (ax, ay, bx, by, w, inset = 0.012) => { const L = Math.hypot(bx - ax, by - ay), q = mesh(new THREE.BoxGeometry(L, 0.012, w), glass, false);
    q.position.set((ax + bx) / 2, (ay + by) / 2 + inset, 0); q.rotation.z = Math.atan2(by - ay, bx - ax); return q; };
  g.add(slope(-1.18, 0.95, -0.42, 1.40, 1.52), slope(0.78, 1.42, 1.44, 1.045, 1.42));
  for (const s of [-1, 1]) {
    const win = [[-1.12, 0.985], [-0.42, 1.37], [0.68, 1.38], [1.36, 1.03], [1.30, 0.985]];
    const w = slabXY(win, s > 0 ? 0.9 : -0.915, s > 0 ? 0.915 : -0.9, glass); w.castShadow = false; g.add(w);
    const pil = block(0.12, 0.22, 0.98, 1.40, s * 0.912 - 0.006, s * 0.912 + 0.006, body); g.add(pil);
    for (const x of [-1.08, 0.17, 1.02]) g.add(block(x - 0.004, x + 0.004, 0.30, 0.98, s * 0.903 - 0.003, s * 0.903 + 0.003, dark));   // door gaps
    for (const x of [-0.15, 0.85]) g.add(block(x - 0.07, x + 0.07, 0.86, 0.885, s * 0.91 - 0.01, s * 0.91 + 0.01, steel('#C9CED4')));   // door handles
    g.add(block(-0.98, -0.84, 0.97, 1.06, s * 0.93 - 0.04, s * 0.93 + 0.04, body));   // mirror
    g.add(block(-2.42, -2.36, 0.62, 0.70, s * 0.62 - 0.2, s * 0.62 + 0.2, new THREE.MeshStandardMaterial({ color: '#F4F6F8', emissive: '#FFFFFF', emissiveIntensity: 0.2, roughness: 0.2 })));   // headlights
  }
  g.add(block(-2.44, -2.39, 0.36, 0.56, -0.48, 0.48, dark));   // grille
  // the trunk: closed solids around a hollow box (cut and capped)
  const felt = carpet('#2C2D31'), feltLight = carpet('#3B3C42', 4);
  const floor = block(1.10, 2.37, 0.20, CAR.FLOOR, -0.885, 0.885, felt); pieces.push([floor, capFelt]);
  const seat = block(1.10, CAR.X0 + 0.008, CAR.FLOOR, 0.975, -0.86, 0.86, feltLight);   // 8 mm proud of the cabin's rear face: coplanar faces z-fought in blocks pieces.push([seat, capFelt]);
  const shelf = block(CAR.X0 + 0.008, 1.50, 0.932, 0.972, -0.86, 0.86, feltLight); pieces.push([shelf, capFelt]);
  const tail = block(CAR.X1, 2.385, 0.30, CAR.SILL, -0.86, 0.86, body); pieces.push([tail, capPaint]);
  const bump = slabXY([[2.28, 0.22], [2.42, 0.22], [2.455, 0.30], [2.462, 0.50], [2.44, 0.585], [2.30, 0.585]], -0.905, 0.905, body, { round: 0.035 }); pieces.push([bump, capPaint]);
  // the quarter panels with the rear wheel arch, one each side
  const qa = Math.atan2(Math.sqrt(AR * AR - (CAR.X0 - RWX) ** 2), CAR.X0 - RWX), qb = -Math.asin((cy - 0.2) / AR);
  const qp = new THREE.Shape(); qp.moveTo(CAR.X0, cy + Math.sin(qa) * AR); qp.absarc(RWX, cy, AR, qa, qb, true); qp.lineTo(2.40, 0.2);
  for (const [x, y] of [[2.40, CAR.SILL], ...LID_OUT.slice().reverse().map(([x, y]) => [x, y - 0.004]), [CAR.X0, 0.99]]) qp.lineTo(x, y);
  for (const s of [-1, 1]) { const q = slabXY(qp, s > 0 ? CAR.HALF : -0.905, s > 0 ? 0.905 : -CAR.HALF, body, { round: 0.02, curve: 24 }); g.add(q); pieces.push([q, capPaint]); }
  // inner wheelhouses (carpeted humps)
  for (const s of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(AR + 0.02, AR + 0.02, 0.29, 40), felt); w.rotation.x = Math.PI / 2; w.position.set(RWX, cy, s * 0.70); pieces.push([w, capFelt]); }
  // taillights (red lenses wrapping the corners; set(k) lights them) and the reverse lamps
  const red = new THREE.MeshPhysicalMaterial({ color: '#8E0F14', emissive: '#FF1E1E', emissiveIntensity: 0, roughness: 0.15, clearcoat: 1, transmission: 0 });
  const taillights = []; for (const s of [-1, 1]) { const l = slabXY([[2.335, 0.70], [2.392, 0.70], [2.408, 0.80], [2.40, 0.858], [2.345, 0.858]], s > 0 ? 0.42 : -0.908, s > 0 ? 0.908 : -0.42, red, { round: 0.012 }); pieces.push([l, '#7A1216']); taillights.push(l); }
  taillights.set = (k) => { red.emissiveIntensity = 0.9 * k; };
  // the lid and its gooseneck hinges (pivot under the rear window base)
  const lid = new THREE.Group(); lid.position.set(...CAR.HINGE, 0); g.add(lid);
  const lidShape = [...LID_OUT, ...LID_IN].map(([x, y]) => [x - CAR.HINGE[0], y - CAR.HINGE[1]]);
  // the lid in a satin version of the paint: seen mostly from inside, a glossy coat put every lamp's highlight on its underside
  const lidPaint = paint(col, { clearcoat: 0, roughness: 0.62, metalness: 0.3 });
  const lidM = slabXY(lidShape, -0.84, 0.84, lidPaint, { round: 0.015 }); lid.add(lidM); pieces.push([lidM, capPaint]);
  for (const s of [-1, 1]) {   // a gooseneck: from the pivot, down and back, up under the lid's front
    const pts = [[0, 0], [0.06, -0.05], [0.16, -0.04], [0.22, 0.02], [0.26, 0.07]].map(([x, y]) => V(x, y, s * 0.62));
    const arm = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 8, false), steel('#2B2E33', { metalness: 0.6, roughness: 0.5 })); arm.userData.noCut = true; lid.add(arm);
  }
  lid.set = (k) => { lid.rotation.z = 62 * D * clamp(k); };
  // wheels: tyre and rim
  const tyreM = new THREE.MeshStandardMaterial({ color: '#1A1B1D', roughness: 0.85 }), rimM = steel('#C3C8CE', { roughness: 0.25 });
  const wheels = []; for (const x of [FWX, RWX]) for (const s of [-1, 1]) {
    const w = new THREE.Group(), tyre = mesh(new THREE.TorusGeometry(0.255, 0.085, 16, 40), tyreM), rim = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.17, 30), rimM); rim.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const sp = mesh(new THREE.BoxGeometry(0.16, 0.035, 0.02), rimM); sp.position.set(Math.cos(i * 72 * D) * 0.1, Math.sin(i * 72 * D) * 0.1, s * 0.09); sp.rotation.z = i * 72 * D; w.add(sp); }
    w.add(tyre, rim); w.position.set(x, 0.33, s * 0.78); w.traverse((m) => (m.userData.noCut = true)); g.add(w); wheels.push(w); }
  const nearRear = wheels[3];
  // the tailpipe under the bumper (far side, so the cut keeps it)
  const pipe = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.25, 16), steel('#9AA0A6')); pipe.rotation.z = Math.PI / 2; pipe.position.set(2.36, 0.24, -0.5); pipe.userData.noCut = true; g.add(pipe);
  // the striker: a U loop of steel rod on the sill, its bar running across the car
  const strk = striker(); strk.position.set(CAR.LATCH[0], CAR.SILL, 0); g.add(strk);
  for (const [m] of pieces) if (!m.parent) g.add(m);   // the trunk's solids belong to the car (the lid's own piece is already in the lid)
  pieces.push([cabin, capPaint]);   // the cabin is cut too where the box reaches it (the rear window's base above the parcel shelf)
  return { group: g, pieces, lid, wheels, nearRear, taillights, cabin, striker: strk, exhaust: V(2.49, 0.24, -0.5), body, glassMat: glass };
}

/** the striker loop (on the body, at the sill): a U of 10 mm rod, its bar along z, 18 mm above the sill */
export function striker() {
  const g = new THREE.Group(), m = steel('#C6CBD1', { roughness: 0.22 }), r = 0.005;
  const bar = mesh(new THREE.CylinderGeometry(r, r, 0.03, 12), m); bar.rotation.x = Math.PI / 2; bar.position.y = 0.018; g.add(bar);
  for (const s of [-1, 1]) { const leg = mesh(new THREE.CylinderGeometry(r, r, 0.02, 12), m); leg.position.set(0, 0.009, s * 0.015); g.add(leg); }
  const base = mesh(new THREE.BoxGeometry(0.05, 0.006, 0.05), steel('#5B6067')); g.add(base);
  g.traverse((o) => (o.userData.noCut = true)); return g;
}

/** the rotary latch (see the header); built in the lid's frame around its origin, the striker's closed position at (0, -0.002).
 *  set({ pull, open }): pull lifts the catch (detent lever), open turns the claw (fork bolt) off the striker */
export function latch() {
  const g = new THREE.Group(), plate = new THREE.MeshStandardMaterial({ color: '#202327', metalness: 0.6, roughness: 0.45 });
  const zinc = steel('#9EA7B1', { roughness: 0.34 }), lever = steel('#D8B24A', { metalness: 0.8, roughness: 0.3 });
  // back plate with the throat (a slot the striker rides up into), bolted to the lid
  const bp = new THREE.Shape(); bp.moveTo(-0.045, -0.012); bp.lineTo(-0.007, -0.012); bp.lineTo(-0.007, 0.004); bp.absarc(0, 0.004, 0.007, Math.PI, 0, true); bp.lineTo(0.007, -0.012);
  bp.lineTo(0.05, -0.012); bp.lineTo(0.05, 0.05); bp.lineTo(-0.045, 0.05); bp.closePath();
  const back = mesh(new THREE.ExtrudeGeometry(bp, { depth: 0.006, bevelEnabled: false }), plate); back.position.z = -0.013; g.add(back);
  for (const [x, y] of [[-0.035, 0.038], [0.04, 0.038]]) { const b = mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.008, 6), zinc); b.rotation.x = Math.PI / 2; b.position.set(x, y, -0.005); g.add(b); }
  // the claw (fork bolt): a disc with a slot, pivoting at (0.02, 0.008); closed, the slot holds the striker over the throat
  const PIV = [0.012, 0.004], R = 0.021, half = 0.0058, depth = 0.016;
  const sa = Math.PI + Math.atan2(PIV[1] + 0.002, PIV[0]);   // closed, the slot points from the pivot at the striker
  const claw = new THREE.Group(); claw.position.set(PIV[0], PIV[1], 0); g.add(claw);
  const clawShape = new THREE.Shape(); {   // a disc with a round-ended slot cut in from its rim
    const dir = [Math.cos(sa), Math.sin(sa)], c = [dir[0] * (R - depth), dir[1] * (R - depth)], dl = Math.asin(half / R), pts = [];
    for (let i = 0; i <= 48; i++) { const a = sa + dl + (2 * Math.PI - 2 * dl) * i / 48; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
    for (let i = 0; i <= 10; i++) { const a = sa - Math.PI / 2 - Math.PI * i / 10; pts.push([c[0] + Math.cos(a) * half, c[1] + Math.sin(a) * half]); }
    clawShape.moveTo(...pts[0]); for (const q of pts.slice(1)) clawShape.lineTo(...q); clawShape.closePath(); }
  const clawM = mesh(new THREE.ExtrudeGeometry(clawShape, { depth: 0.007, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 1 }), zinc); clawM.position.z = -0.006; claw.add(clawM);
  const notch = mesh(new THREE.BoxGeometry(0.006, 0.006, 0.008), zinc); notch.position.set(-0.004, R - 0.001, -0.002); claw.add(notch);   // the shoulder the catch holds
  const pin = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 12), steel('#8A9097')); pin.rotation.x = Math.PI / 2; pin.position.set(PIV[0], PIV[1], 0); g.add(pin);
  // the catch (detent lever): pivots at (-0.025, 0.03); closed, its tip sits against the claw's shoulder
  const catchG = new THREE.Group(); catchG.position.set(-0.026, 0.032, 0); g.add(catchG);
  const cs = new THREE.Shape(); cs.moveTo(-0.006, -0.006); cs.lineTo(0.040, -0.008); cs.lineTo(0.045, 0.0); cs.lineTo(0.040, 0.006); cs.lineTo(-0.006, 0.007); cs.lineTo(-0.012, 0.0); cs.closePath();
  const catchM = mesh(new THREE.ExtrudeGeometry(cs, { depth: 0.005, bevelEnabled: false }), lever); catchM.position.z = 0.002; catchG.add(catchM);
  const arm = mesh(new THREE.BoxGeometry(0.005, 0.026, 0.005), lever); arm.position.set(-0.008, -0.016, 0.0045); catchG.add(arm);   // the arm the cable pulls
  const cpin = mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.018, 12), steel('#8A9097')); cpin.rotation.x = Math.PI / 2; cpin.position.set(-0.026, 0.032, 0.002); g.add(cpin);
  // its spring: a small coil from the plate to the lever
  const coil = []; for (let i = 0; i <= 60; i++) { const k = i / 60, a = k * Math.PI * 14; coil.push(V(-0.006 + Math.cos(a) * 0.0028, 0.046 - k * 0.01, 0.006 + Math.sin(a) * 0.0028)); }
  const spring = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 120, 0.0007, 6, false), steel('#AAB0B6')); g.add(spring);
  g.traverse((o) => (o.userData.noCut = true));
  g.claw = claw; g.catch = catchG; g.pivot = V(PIV[0], PIV[1], 0); g.slot = { angle: sa, R, depth, half, striker: V(0, -0.002, 0) };   // for tests: the closed slot points at the striker
  /** the point the cable pulls, in the latch's frame */
  g.cablePoint = () => { g.updateMatrixWorld(true); return arm.getWorldPosition(V(0, 0, 0)).add(V(0, -0.012, 0).applyQuaternion(catchG.getWorldQuaternion(new THREE.Quaternion()))); };
  g.set = ({ pull = 0, open = 0 } = {}) => { catchG.rotation.z = 24 * D * clamp(pull); claw.rotation.z = 72 * D * clamp(open); };
  g.set(); return g;
}

/** the release handle's face: the 'oem' T-handle's icons (a down arrow on the stem; a little person running from a car
 *  along a curved arrow on the bar), drawn dark on the glowing plastic; transparent elsewhere */
function handleFace(kind) {
  return canvas(512, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.fillStyle = '#1F2A22'; x.strokeStyle = '#1F2A22'; x.lineCap = 'round'; x.lineJoin = 'round';
    if (kind === 'kit') { x.font = '900 70px Inter, Arial'; x.textAlign = 'center'; x.fillText('PULL', 256, 300); return; }
    // the stem's arrow (top half of the canvas is the stem: x 206..306)
    x.lineWidth = 16; x.beginPath(); x.moveTo(256, 40); x.lineTo(256, 190); x.stroke();
    x.beginPath(); x.moveTo(222, 160); x.lineTo(256, 206); x.lineTo(290, 160); x.closePath(); x.fill();
    // the bar (y 300..470): car on the right, a curved arrow, a running person on the left
    x.beginPath(); x.moveTo(330, 420); x.lineTo(330, 395); x.quadraticCurveTo(352, 372, 382, 370); x.lineTo(410, 352); x.lineTo(452, 352); x.quadraticCurveTo(478, 368, 488, 392); x.lineTo(490, 420); x.closePath(); x.fill();
    x.fillStyle = '#E9F2DC'; x.beginPath(); x.arc(352, 420, 11, 0, 7); x.arc(462, 420, 11, 0, 7); x.fill(); x.fillStyle = '#1F2A22';
    x.lineWidth = 9; x.setLineDash([16, 12]); x.beginPath(); x.moveTo(372, 360); x.quadraticCurveTo(300, 300, 220, 372); x.stroke(); x.setLineDash([]);
    x.beginPath(); x.moveTo(200, 392); x.lineTo(214, 356); x.lineTo(236, 378); x.closePath(); x.fill();
    x.beginPath(); x.arc(110, 352, 15, 0, 7); x.fill(); x.lineWidth = 13;   // the running person
    x.beginPath(); x.moveTo(104, 370); x.lineTo(92, 410); x.lineTo(118, 440); x.moveTo(92, 410); x.lineTo(66, 432); x.moveTo(102, 380); x.lineTo(128, 400); x.moveTo(102, 380); x.lineTo(78, 392); x.stroke();
  });
}

/** the glow-in-the-dark release handle on its cord (see the header). Built hanging from its cord's end at the origin,
 *  the face toward +z. set({ glow, sway, turn, pull }): glow 0..1+ (the phosphor's light), sway (radians, swinging on the
 *  cord), turn (radians about the cord), pull (metres pulled down) */
export function releaseHandle({ kind = 'oem' } = {}) {
  const g = new THREE.Group(), swing = new THREE.Group(); g.add(swing);
  const glowM = new THREE.MeshStandardMaterial({ color: '#E6EBD2', emissive: '#9CFF7E', emissiveIntensity: 1, roughness: 0.55 });
  const sh = new THREE.Shape();
  if (kind === 'kit') { sh.absarc(0, -0.085, 0.045, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, -0.085, 0.028, 0, Math.PI * 2, true); sh.holes.push(hole);
    const tab = new THREE.Shape(); tab.moveTo(-0.012, -0.045); tab.lineTo(0.012, -0.045); tab.lineTo(0.009, -0.005); tab.lineTo(-0.009, -0.005); tab.closePath();
    swing.add(mesh(new THREE.ExtrudeGeometry(tab, { depth: 0.008, bevelEnabled: false }).translate(0, 0, -0.004), glowM)); }
  else { const P = [[-0.012, 0], [0.012, 0], [0.014, -0.075], [0.062, -0.082], [0.066, -0.118], [-0.066, -0.118], [-0.062, -0.082], [-0.014, -0.075]]; sh.moveTo(...P[0]); for (const p of P.slice(1)) sh.lineTo(...p); sh.closePath(); }
  const body = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2 }).translate(0, 0, -0.004), glowM); swing.add(body);
  if (kind !== 'kit') {   // the face's icons: a decal just in front of the plastic
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.136, 0.136), new THREE.MeshBasicMaterial({ map: handleFace(kind), transparent: true, depthWrite: false }));
    face.position.set(0, -0.067, 0.0056); swing.add(face); }
  else { const clamp_ = mesh(new THREE.BoxGeometry(0.03, 0.018, 0.014), steel('#9AA0A6')); clamp_.position.y = 0.004; swing.add(clamp_); }
  const light = new THREE.PointLight('#8DFF74', 0, 1.4, 2); light.position.set(0, -0.08, 0.06); swing.add(light);
  g.light = light; g.mat = glowM; g.swing = swing;
  g.traverse((o) => (o.userData.noCut = true));
  g.set = ({ glow = 1, sway = 0, turn = 0, pull = 0, power = 1.6 } = {}) => {
    glowM.emissiveIntensity = 0.62 * glow; light.intensity = power * glow; swing.rotation.set(sway, turn, sway * 0.4); swing.position.y = -pull; };
  g.set(); return g;
}

/** a thin steel cable between two world points (re-spanned each frame) */
export function cord({ r = 0.0018, color = '#3B3F44' } = {}) {
  const m = mesh(new THREE.CylinderGeometry(r, r, 1, 8), steel(color, { roughness: 0.4 }), false); m.userData.noCut = true;
  const up = V(0, 1, 0);
  m.span = (a, b) => { const d = b.clone().sub(a), L = Math.max(1e-4, d.length()); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(up, d.normalize()); m.visible = true; };
  return m;
}
