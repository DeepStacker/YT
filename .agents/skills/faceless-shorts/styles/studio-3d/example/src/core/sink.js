// Objects for "Your Car Is Sinking" (Survive It, 2026-11-25), built for this story: lake water with a moving normal
// map, splash and bubbles, a broken guardrail, the car interior (dash, wheel, seats, a door whose window slides, the
// window switch, a seat belt that follows the driver and retracts, a rear child seat whose harness opens), the 911
// phone, the water-pressure arrows, the spring-loaded window punch on a key ring, tempered and laminated test panes
// (one bursts into cubes, one spiders and holds), and the glass label in a window's corner. Every moving part takes
// film time (or a 0..1 state) and sets its whole state, so frames render in any order in any browser.
import * as THREE from 'three';
import { roundedBox, canvasTex, MAT } from './models.js';
import { pack } from './library.js';
import { reach } from './rig.js';

export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
export const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...o });
export function box(w, h, d, m) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.castShadow = o.receiveShadow = true; return o; }
export function put(parent, o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; }
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };

// ---------- water ----------
/** a tileable normal map of small wind ripples (sum of sines on a torus, so it repeats without a seam) */
let WN = null;
export function waterNormal() {
  if (WN) return WN; const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), img = x.createImageData(n, n);
  const waves = [...Array(9)].map((_, i) => ({ kx: Math.round(1 + hash(i) * 6) * (hash(i * 3) > 0.5 ? 1 : -1), ky: Math.round(1 + hash(i * 5) * 6), a: 0.6 / (1 + i * 0.35), p: hash(i * 7) * 6.28 }));
  const hgt = (u, v) => waves.reduce((s, w) => s + w.a * Math.sin((w.kx * u + w.ky * v) * Math.PI * 2 + w.p), 0);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / n, v = j / n, e = 1 / n, dx = (hgt(u + e, v) - hgt(u - e, v)) * 1.2, dy = (hgt(u, v + e) - hgt(u, v - e)) * 1.2, k = 1 / Math.hypot(dx, dy, 1), o = (j * n + i) * 4;
    img.data[o] = (-dx * k * 0.5 + 0.5) * 255; img.data[o + 1] = (-dy * k * 0.5 + 0.5) * 255; img.data[o + 2] = (k * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0); WN = new THREE.CanvasTexture(c); WN.wrapS = WN.wrapT = THREE.RepeatWrapping; WN.colorSpace = THREE.NoColorSpace; return WN;
}
/** water surface material; flow(t) slides two copies of the ripple map (pure function of t) */
export function waterMat({ color = '#1C3A3C', opacity = 0.9, repeat = 40, rough = 0.05, side = THREE.FrontSide, normal = 0.55, coat = 1, coatRough = 0.08, env = 1 } = {}) {
  const nm = waterNormal().clone(); nm.needsUpdate = true; nm.repeat.set(repeat, repeat);
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, normalMap: nm, normalScale: new THREE.Vector2(normal, normal), transparent: opacity < 1, opacity, side, clearcoat: coat, clearcoatRoughness: coatRough, envMapIntensity: env, depthWrite: true });
  m.userData.flow = (t) => { nm.offset.set((t * 0.013) % 1, (t * 0.021) % 1); };
  return m;
}
/** a flat water surface (y = 0) of the given size */
export function waterPlane(size, opts) { const m = waterMat(opts), o = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; o.userData.flow = m.userData.flow; return o; }

/** spray thrown up when the car lands: n droplets on ballistic paths from a point; set(dt) at dt seconds after impact */
export function splash(n = 520, { spread = 2.2, up = 6.5, size = 0.035 } = {}) {
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshPhysicalMaterial({ color: '#E8F2F2', roughness: 0.15, transparent: true, opacity: 0.55, depthWrite: false }), n);
  im.frustumCulled = false; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const D = [...Array(n)].map((_, i) => { const a = hash(i * 1.7) * Math.PI * 2, r = Math.sqrt(hash(i * 2.9)), v = up * (0.45 + 0.55 * hash(i * 4.1)) * (1 - 0.6 * r);
    return { vx: Math.cos(a) * spread * r * 2.2, vz: Math.sin(a) * spread * r * 1.4, vy: v, sz: size * (0.4 + hash(i * 6.3)), ox: Math.cos(a) * r * 1.2, oz: Math.sin(a) * r * 2.2 }; });
  im.userData.set = (dt, at = new THREE.Vector3()) => {
    for (let i = 0; i < n; i++) { const d = D[i], live = dt > 0 ? Math.max(0, d.vy * dt - 4.9 * dt * dt) : -1;
      if (live <= 0 && dt > 0.05) { m.makeScale(0, 0, 0); im.setMatrixAt(i, m); continue; }
      if (dt <= 0) { m.makeScale(0, 0, 0); im.setMatrixAt(i, m); continue; }
      p.set(at.x + d.ox + d.vx * dt, at.y + live, at.z + d.oz + d.vz * dt); const k = d.sz * (1 - 0.4 * clamp(dt / 1.5)); s.set(k, k * 2.6, k); m.compose(p, q, s); im.setMatrixAt(i, m); }
    im.instanceMatrix.needsUpdate = true; im.visible = dt > 0 && dt < 2.2;
  };
  im.userData.set(-1); return im;
}
/** expanding ripple rings on the water after an impact; set(dt, at) */
export function ripples(n = 5) {
  const g = new THREE.Group(), rings = [...Array(n)].map(() => { const r = mesh(new THREE.RingGeometry(0.96, 1, 96), new THREE.MeshBasicMaterial({ color: '#DDEEEE', transparent: true, opacity: 0, depthWrite: false }), false); r.rotation.x = -Math.PI / 2; g.add(r); return r; });
  g.userData.set = (dt, at = new THREE.Vector3(), base = 1) => { g.position.set(at.x, at.y + 0.02, at.z); rings.forEach((r, i) => { const u = dt - i * 0.35, R = base + Math.max(0, u) * 2.6; r.scale.set(R * 1.3, R, 1); r.material.opacity = u > 0 ? 0.32 * Math.exp(-u * 0.9) : 0; }); };
  return g;
}
/** rising air bubbles from a point (a trunk seam): set(t, from, amount 0..1) */
export function bubbles(n = 90) {
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#CFF6F2', roughness: 0.05, transparent: true, opacity: 0.55, emissive: '#2E6E6A', emissiveIntensity: 0.25 }), n);
  im.frustumCulled = false; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  im.userData.set = (t, from, amount = 1, height = 6, size = 1) => {
    for (let i = 0; i < n; i++) { const u = ((t * (0.35 + 0.25 * hash(i)) + hash(i * 3.1)) % 1), on = hash(i * 7.7) < amount; const k = on ? (0.02 + 0.05 * hash(i * 5.3)) * (1 + u * 0.8) * size : 0;
      p.set(from.x + (hash(i * 2.2) - 0.5) * 0.9 + Math.sin(t * 3 + i) * 0.05, from.y + u * height, from.z + (hash(i * 4.4) - 0.5) * 0.5); s.set(k, k * 0.8, k); m.compose(p, q, s); im.setMatrixAt(i, m); }
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// ---------- vehicles from the library (cars-generic, cars-service: Comrade1280, CC BY) ----------
/** one vehicle node from a pack, upright, its long axis along z (nose towards -z), wheels on y = 0, scaled to len metres */
/** one vehicle out of a model pack, nose to -z (flip: +z), length `len` m, standing on y = 0 and centred on x/z.
 *  square (2026-12-06, the snow-car Short): some packs lay their cars out at an angle (cars-generic's hatchback is turned
 *  35 degrees); square turns the body to the yaw of its tightest footprint and picks the wheels inside the body's own
 *  outline, so they stop coming from the neighbouring car. Off by default, so earlier videos render as they did. */
export async function packVehicle(packName, nodeName, len, { flip = false, withWheels = false, square = false } = {}) {
  const gl = await pack(packName); gl.scene.updateMatrixWorld(true);
  const node = gl.scene.getObjectByName(nodeName); if (!node) throw new Error(`no ${nodeName} in ${packName}`);
  const grp = new THREE.Group(), place = (o) => { const c = o.clone(true); c.applyMatrix4(o.parent.matrixWorld); grp.add(c); return c; }; place(node);
  if (withWheels) {   // the generic pack keeps wheels beside the bodies: take the ones inside this body's outline
    let inside;
    if (square) {   // the body's outline in its own frame: an axis-aligned world box of a turned car takes in its neighbours' wheels
      const inv = node.matrixWorld.clone().invert(), lb = new THREE.Box3();
      node.traverse((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); lb.union(m.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld))); } });
      lb.expandByScalar(0.03 * lb.getSize(new THREE.Vector3()).length()); inside = (p) => lb.containsPoint(p.clone().applyMatrix4(inv));
    } else { const bb = new THREE.Box3().setFromObject(node); bb.expandByScalar(0.05 * bb.getSize(new THREE.Vector3()).length()); inside = (p) => bb.containsPoint(p); }
    const seen = new Set(); gl.scene.traverse((o) => { if (!/^Wheel_[A-Z]\d*$/.test(o.name) || seen.has(o.name)) return; seen.add(o.name); const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); if (inside(c)) place(o); });
  }
  const g = new THREE.Group(); g.add(grp); grp.updateMatrixWorld(true);
  let b = new THREE.Box3().setFromObject(grp), s = b.getSize(new THREE.Vector3());
  if (s.y > s.x && s.y > s.z) { grp.rotation.x -= Math.PI / 2; grp.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(grp); s = b.getSize(new THREE.Vector3()); }
  if (square) { grp.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), footprintYaw(grp)); grp.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(grp); s = b.getSize(new THREE.Vector3()); }
  if (s.x > s.z) { grp.rotation.y += Math.PI / 2; grp.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(grp); s = b.getSize(new THREE.Vector3()); }
  grp.scale.multiplyScalar(len / s.z); grp.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(grp);
  const c = b.getCenter(new THREE.Vector3()); grp.position.sub(new THREE.Vector3(c.x, b.min.y, c.z));
  if (flip) { grp.rotation.y += Math.PI; grp.position.x *= -1; grp.position.z *= -1; }
  grp.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material = o.material.clone(); } });
  g.userData.size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()); return g;
}
/** the turn about +y (radians) that gives an object's meshes their smallest axis-aligned footprint (half-degree steps) */
function footprintYaw(o) {
  const pts = [], v = new THREE.Vector3(); o.updateMatrixWorld(true);
  o.traverse((m) => { if (!m.isMesh) return; const p = m.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / 3000)); for (let i = 0; i < p.count; i += st) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); pts.push(v.x, v.z); } });
  let best = 0, area = Infinity;
  for (let k = 0; k < 360; k++) { const a = k * Math.PI / 360, c = Math.cos(a), sn = Math.sin(a); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < pts.length; i += 2) { const x = pts[i] * c + pts[i + 1] * sn, z = -pts[i] * sn + pts[i + 1] * c; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const ar = (x1 - x0) * (z1 - z0); if (ar < area - 1e-9) { area = ar; best = a; } }
  return best;
}
/** headlamps on a car (nose towards -z): two glowing lenses and two spot lights; set(on 0..1) */
export function headlamps(car, { y = 0.72, x = 0.62, z = null, I = 60, color = '#FFF1D6' } = {}) {
  const sz = car.userData.size, front = z ?? -sz.z / 2 - 0.01, lens = new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true });
  const lamps = [-1, 1].map((side) => { const l = mesh(new THREE.CircleGeometry(0.09, 24), lens, false); l.position.set(side * x, y, front); l.rotation.y = Math.PI; car.add(l);
    const s = new THREE.SpotLight(color, I, 40, 0.42, 0.6, 1.3); s.position.set(side * x, y, front - 0.05); s.target.position.set(side * x * 1.3, y - 0.6, front - 12); car.add(s, s.target); return s; });
  car.userData.lamps = (on) => { lens.opacity = on; lamps.forEach((s) => (s.intensity = I * on)); };
  return car;
}
/** the glass meshes of a pack vehicle (named *Glass* or *glass*) */
export const glassOf = (car) => { const out = []; car.traverse((o) => { if (o.isMesh && /glass/i.test(o.name + ' ' + (o.material?.name || ''))) out.push(o); }); return out; };

// ---------- roadside ----------
/** a W-beam guardrail along x from x0 to x1 (posts every 2 m); a gap section [g0, g1] can be bent out by set(k) */
export function guardrail(x0, x1, { g0 = -2, g1 = 2 } = {}) {
  const g = new THREE.Group(), steel = phys('#AEB4B8', { metalness: 0.85, roughness: 0.35 }), post = phys('#6E7377', { metalness: 0.7, roughness: 0.5 });
  const beamGeo = (len) => { const sh = new THREE.Shape(); sh.moveTo(0, -0.16); sh.bezierCurveTo(0.06, -0.12, 0.06, -0.06, 0, -0.02); sh.bezierCurveTo(-0.03, 0, -0.03, 0.02, 0, 0.04); sh.bezierCurveTo(0.06, 0.08, 0.06, 0.13, 0, 0.17); sh.lineTo(-0.01, 0.17); sh.lineTo(-0.01, -0.16);
    const e = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); e.rotateY(Math.PI / 2); return e; };
  const left = mesh(beamGeo(g0 - x0), steel); left.position.set(x0, 0.62, 0); g.add(left);
  const right = mesh(beamGeo(x1 - g1), steel); right.position.set(g1, 0.62, 0); g.add(right);
  const gap = new THREE.Group(); gap.position.set(g0, 0, 0); g.add(gap); const gb = mesh(beamGeo(g1 - g0), steel); gb.position.set(0, 0.62, 0); gap.add(gb);
  for (let x = x0; x <= x1; x += 2) { const p = box(0.1, 0.75, 0.12, post); p.position.set(x, 0.37, -0.06); (x > g0 && x < g1 ? gap : g).add(p); if (x > g0 && x < g1) p.position.x -= g0; }
  g.userData.set = (k) => { gap.rotation.set(0, -0.55 * k, 0.3 * k); gap.position.set(g0, -0.25 * k, -1.6 * k); };   // the section folds out towards the lake
  return g;
}

// ---------- the car interior (metres; floor y = 0, the driver at x = -0.38 facing -z) ----------
const fabricTex = () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#2E3034'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) for (let i = 0; i < w; i += 2) { const v = 40 + ((i * 7 + y * 13) % 9) + hash(i * 0.37 + y * 1.91) * 6; x.fillStyle = `rgb(${v},${v + 1},${v + 4})`; x.fillRect(i, y, 2, 1); }
  x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 6; for (let y = 64; y < h; y += 128) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } });
function clusterTex() { return canvasTex(1024, 384, (x, w, h) => { x.fillStyle = '#05070A'; x.fillRect(0, 0, w, h);
  for (const [cx, lab] of [[250, 'km/h'], [774, 'rpm']]) { x.strokeStyle = '#3FA9F5'; x.lineWidth = 10; x.beginPath(); x.arc(cx, 200, 150, Math.PI * 0.8, Math.PI * 2.2); x.stroke(); x.strokeStyle = '#1C3550'; x.lineWidth = 4;
    for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.8 + i / 10 * Math.PI * 1.4; x.beginPath(); x.moveTo(cx + Math.cos(a) * 128, 200 + Math.sin(a) * 128); x.lineTo(cx + Math.cos(a) * 142, 200 + Math.sin(a) * 142); x.stroke(); }
    x.fillStyle = '#9FD3FF'; x.font = '700 34px Inter'; x.textAlign = 'center'; x.fillText(lab, cx, 300); }
  x.fillStyle = '#FFB020'; x.beginPath(); x.arc(512, 120, 18, 0, 7); x.fill(); x.fillStyle = '#E4473B'; x.beginPath(); x.arc(512, 190, 18, 0, 7); x.fill(); }); }
/** the cabin: returns the group and its moving parts. Seat belt and window are posed per frame by the caller. */
export function cabin() {
  const g = new THREE.Group(), dark = phys('#17191D', { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5 }), soft = phys('#2B2E33', { roughness: 0.8 }), trim = phys('#3A3E45', { roughness: 0.35, clearcoat: 0.6 });
  const chrome = MAT.chrome(), fab = new THREE.MeshStandardMaterial({ map: fabricTex(), roughness: 0.95 }); fab.map.wrapS = fab.map.wrapT = THREE.RepeatWrapping; fab.map.repeat.set(3, 3);
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#B9D3DA', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
  const P = {};
  // floor, tunnel, roof, pillars
  const floor = box(1.6, 0.04, 2.7, soft); floor.position.set(0, -0.02, 0.2); g.add(floor);
  const tunnel = box(0.26, 0.24, 1.2, dark); tunnel.position.set(0, 0.12, -0.25); g.add(tunnel);
  const roof = box(1.56, 0.05, 2.0, phys('#C9C3B8', { roughness: 0.9 })); roof.position.set(0, 1.58, 0.35); g.add(roof);
  for (const sx of [-1, 1]) { const a = box(0.08, 0.75, 0.1, dark); a.position.set(sx * 0.74, 1.22, -0.78); a.rotation.x = -0.75; g.add(a);
    const b = box(0.1, 0.62, 0.14, trim); b.position.set(sx * 0.76, 1.27, 0.42); g.add(b); }
  // dashboard: a long padded shell with the cluster hood, vents and the centre screen
  const dash = roundedBox(1.56, 0.34, 0.55, 0.08, soft, 0.02); dash.position.set(0, 0.86, -0.98); g.add(dash);
  const lower = box(1.5, 0.3, 0.3, dark); lower.position.set(0, 0.62, -0.95); g.add(lower);
  const hood = roundedBox(0.46, 0.12, 0.2, 0.05, dark, 0.01); hood.position.set(-0.38, 1.06, -0.84); g.add(hood);
  const cl = mesh(new THREE.PlaneGeometry(0.4, 0.15), new THREE.MeshBasicMaterial({ map: clusterTex(), color: '#7A7A7A', toneMapped: false }), false); cl.position.set(-0.38, 0.98, -0.745); cl.rotation.x = -0.25; g.add(cl);
  const scr = mesh(new THREE.PlaneGeometry(0.26, 0.16), new THREE.MeshBasicMaterial({ map: canvasTex(512, 320, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0F2740'); gr.addColorStop(1, '#173C2C'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#6FC3FF'; x.lineWidth = 8; x.beginPath(); x.moveTo(40, 260); x.bezierCurveTo(160, 200, 260, 250, 470, 60); x.stroke(); x.fillStyle = '#FFFFFF'; x.font = '700 30px Inter'; x.fillText('Lakeshore Dr', 40, 60); }), toneMapped: false }), false);
  scr.position.set(0.02, 0.98, -0.74); scr.rotation.x = -0.3; g.add(scr);
  for (const vx of [-0.62, -0.12, 0.16, 0.62]) { const v = roundedBox(0.12, 0.05, 0.03, 0.015, trim, 0.004); v.position.set(vx, 0.93, -0.715); g.add(v); }
  // steering wheel on its column
  const wheel = new THREE.Group(); wheel.position.set(-0.38, 0.92, -0.56); wheel.rotation.x = 0.32; g.add(wheel);
  wheel.add(mesh(new THREE.TorusGeometry(0.18, 0.022, 16, 64), phys('#141518', { roughness: 0.5 })));
  const hub = roundedBox(0.11, 0.09, 0.05, 0.03, dark, 0.008); wheel.add(hub);
  for (const a of [0, Math.PI, -Math.PI / 2]) { const s = box(0.17, 0.03, 0.02, dark); s.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0); s.rotation.z = a; wheel.add(s); }
  const col = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.36, 16), dark); col.rotation.x = Math.PI / 2 + 0.32; col.position.set(-0.38, 0.86, -0.72); g.add(col);
  P.wheel = wheel;
  // seats: cushion, backrest, headrest (fabric), front two and the rear bench
  const seat = (x, z, w = 0.52) => { const s = new THREE.Group(); const cu = roundedBox(w, 0.14, 0.52, 0.06, fab, 0.02); cu.position.set(0, 0.4, 0); s.add(cu);
    const bk = roundedBox(w, 0.7, 0.14, 0.06, fab, 0.02); bk.position.set(0, 0.8, 0.27); bk.rotation.x = -0.18; s.add(bk);
    const hr = roundedBox(w * 0.52, 0.18, 0.1, 0.05, fab, 0.02); hr.position.set(0, 1.27, 0.38); hr.rotation.x = -0.12; s.add(hr);
    const base = box(w * 0.8, 0.33, 0.4, dark); base.position.y = 0.17; s.add(base); s.position.set(x, 0, z); g.add(s); return s; };
  P.seatD = seat(-0.38, 0.12); P.seatP = seat(0.38, 0.12);
  const bench = seat(0, 1.05, 1.4); P.bench = bench;
  // doors: the driver's door panel (inner trim, armrest, switch pod, handle) and its window; a matching passenger side
  P.doors = {}; P.glass = {};
  for (const side of [-1, 1]) {
    const d = new THREE.Group(); d.position.set(side * 0.78, 0, -0.05); g.add(d);
    const panel = box(0.06, 0.78, 1.05, soft); panel.position.set(0, 0.62, 0); d.add(panel);
    const arm = roundedBox(0.1, 0.06, 0.42, 0.025, trim, 0.008); arm.position.set(-side * 0.06, 0.66, 0.05); d.add(arm);
    const pocket = box(0.05, 0.12, 0.6, dark); pocket.position.set(-side * 0.045, 0.32, -0.05); d.add(pocket);
    const handle = roundedBox(0.03, 0.04, 0.13, 0.015, chrome, 0.005); handle.position.set(-side * 0.045, 0.86, -0.26); d.add(handle);
    const sill = box(0.08, 0.05, 1.05, trim); sill.position.set(0, 1.0, 0); d.add(sill);
    const win = mesh(new THREE.PlaneGeometry(0.92, 0.48), glassM, false); win.rotation.y = side * Math.PI / 2; win.position.set(0.0, 1.25, 0.0); d.add(win);
    const edge = box(0.92, 0.014, 0.008, phys('#0B0C0E', { roughness: 0.6 })); edge.position.y = 0.235; win.add(edge);   // the glass's rubber top edge: shows the window moving
    const upper = box(0.03, 0.12, 1.0, phys('#8C877F', { roughness: 0.7 })); upper.position.set(-side * 0.035, 0.92, 0); d.add(upper);
    const rearWin = mesh(new THREE.PlaneGeometry(0.62, 0.42), glassM, false); rearWin.rotation.y = side * Math.PI / 2; rearWin.position.set(side * 0.78, 1.22, 1.02); g.add(rearWin);
    const rearPanel = box(0.06, 0.78, 0.8, soft); rearPanel.position.set(side * 0.78, 0.62, 1.0); g.add(rearPanel);
    const rsill = box(0.08, 0.05, 0.8, trim); rsill.position.set(side * 0.78, 1.0, 1.0); g.add(rsill);
    P.doors[side] = d; P.glass[side] = win;
    if (side < 0) {   // the window switch pod on the driver's armrest: four rocker switches; the front one is the driver's
      const pod = roundedBox(0.06, 0.025, 0.16, 0.01, dark, 0.004); pod.position.set(0.06, 0.7, -0.05); d.add(pod);
      P.switches = [0, 1, 2, 3].map((k) => { const s = roundedBox(0.022, 0.018, 0.03, 0.006, phys('#0A0B0D', { roughness: 0.3, clearcoat: 1 }), 0.003); s.position.set(0.06 + (k % 2 ? 0.015 : -0.015), 0.716, -0.1 + Math.floor(k / 2) * 0.05); d.add(s); return s; });
      const glow = mesh(new THREE.PlaneGeometry(0.008, 0.008), new THREE.MeshBasicMaterial({ color: '#FFB347', toneMapped: false }), false); glow.rotation.x = -Math.PI / 2; glow.position.set(0.045, 0.7265, -0.1); d.add(glow);
    }
  }
  const ws = mesh(new THREE.PlaneGeometry(1.5, 0.82), glassM, false); ws.position.set(0, 1.28, -1.02); ws.rotation.x = -0.95; g.add(ws);
  const rw = mesh(new THREE.PlaneGeometry(1.3, 0.5), glassM, false); rw.position.set(0, 1.25, 1.62); rw.rotation.x = 0.9; g.add(rw);
  // the window slides down into the door: set(k) 0 closed .. 1 open
  P.window = (k, side = -1) => { const w = P.glass[side]; w.position.y = 1.25 - 0.5 * k; w.scale.y = 1; w.visible = k < 0.98; };
  // seat belt buckle by the driver's right hip, with the tongue; the strap itself is a ribbon rebuilt each frame
  const buckle = new THREE.Group(); const bb = roundedBox(0.045, 0.1, 0.03, 0.01, phys('#121316', { roughness: 0.45, clearcoat: 0.6 }), 0.004); buckle.add(bb);
  const btn = roundedBox(0.03, 0.018, 0.012, 0.004, phys('#C8221B', { roughness: 0.35, clearcoat: 1 }), 0.002); btn.position.set(0, 0.03, 0.017); buckle.add(btn);
  buckle.position.set(-0.08, 0.53, 0.22); buckle.rotation.set(-0.4, 0, 0.15); g.add(buckle); P.buckle = buckle; P.button = btn;
  const tongue = new THREE.Group(); const tm = box(0.04, 0.07, 0.006, chrome); tongue.add(tm); const tp = box(0.05, 0.03, 0.014, phys('#121316')); tp.position.y = 0.045; tongue.add(tp); g.add(tongue); P.tongue = tongue;
  const strapM = new THREE.MeshStandardMaterial({ color: '#1B1D22', roughness: 0.75, side: THREE.DoubleSide });
  const strap = new THREE.Mesh(new THREE.BufferGeometry(), strapM); strap.castShadow = true; strap.frustumCulled = false; g.add(strap); P.strap = strap;
  const anchor = new THREE.Vector3(-0.73, 1.38, 0.4), hipL = new THREE.Vector3(-0.68, 0.48, 0.3);
  /** pose the belt across a seated person (world points from their bones, given in cabin space) and release it by k */
  P.belt = (pts, k) => {
    const lock = buckle.localToWorld(new THREE.Vector3(0, 0.07, 0)); g.worldToLocal(lock);
    const up = anchor.clone().lerp(new THREE.Vector3(-0.73, 1.0, 0.42), 0), tongueAt = lock.clone().lerp(anchor.clone().add(new THREE.Vector3(0.02, -0.25, 0.02)), k);
    const path = [anchor, ...pts.map((p, i) => p.clone().lerp(new THREE.Vector3(-0.72, lerp(1.25, 0.6, i / Math.max(1, pts.length - 1)), 0.38), k)), tongueAt, ...pts.slice().reverse().map((p) => p.clone()).slice(0, 0), hipL.clone().lerp(new THREE.Vector3(-0.72, 0.5, 0.36), k)];
    const lap = [hipL.clone().lerp(new THREE.Vector3(-0.72, 0.5, 0.36), k)];
    const sh = path.slice(0, pts.length + 2), curve = new THREE.CatmullRomCurve3(sh), lapC = new THREE.CatmullRomCurve3([tongueAt, tongueAt.clone().lerp(lap[0], 0.5).add(new THREE.Vector3(0, 0.03 * (1 - k), 0.06 * (1 - k))), lap[0]]);
    const verts = [], idx = [], ribbon = (c, n, base) => { for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), t = c.getTangent(i / n), side = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 0, 1)).normalize().multiplyScalar(0.024);
      if (side.lengthSq() < 1e-6) side.set(0.024, 0, 0); verts.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z); if (i < n) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } return base + (n + 1) * 2; };
    let b = ribbon(curve, 40, 0); ribbon(lapC, 16, b);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geo.setIndex(idx); geo.computeVertexNormals(); strap.geometry.dispose(); strap.geometry = geo;
    tongue.position.copy(tongueAt); tongue.rotation.set(-0.4, 0, 0.15 + k * 0.6);
  };
  // the rear child seat (passenger side): shell, padding, two shoulder straps, chest clip and crotch buckle; open(k)
  const cs = new THREE.Group(); cs.position.set(0.4, 0.47, 1.0); cs.rotation.y = Math.PI; g.add(cs);
  const shellM = phys('#2E3440', { roughness: 0.5, clearcoat: 0.3 }), padM = new THREE.MeshStandardMaterial({ color: '#3D6F8E', roughness: 0.9 });
  const sb = roundedBox(0.42, 0.12, 0.4, 0.05, shellM, 0.015); sb.position.set(0, 0.06, 0); cs.add(sb);
  const back = roundedBox(0.42, 0.62, 0.1, 0.06, shellM, 0.015); back.position.set(0, 0.42, -0.2); back.rotation.x = 0.12; cs.add(back);
  for (const sx of [-1, 1]) { const w = roundedBox(0.06, 0.5, 0.3, 0.03, shellM, 0.01); w.position.set(sx * 0.21, 0.4, -0.08); cs.add(w); }
  const pad = roundedBox(0.32, 0.52, 0.04, 0.05, padM, 0.01); pad.position.set(0, 0.42, -0.14); pad.rotation.x = 0.12; cs.add(pad);
  const cush = roundedBox(0.32, 0.05, 0.3, 0.02, padM, 0.01); cush.position.set(0, 0.13, 0.0); cs.add(cush);
  const harnM = new THREE.MeshStandardMaterial({ color: '#15161A', roughness: 0.7 }), straps = [-1, 1].map((sx) => { const s = box(0.035, 0.36, 0.008, harnM); s.position.set(sx * 0.065, 0.42, -0.1); cs.add(s); return s; });
  const clipL = roundedBox(0.04, 0.035, 0.015, 0.006, phys('#C8221B', { clearcoat: 1 }), 0.002), clipR = clipL.clone(); cs.add(clipL, clipR);
  const crotch = roundedBox(0.05, 0.06, 0.02, 0.008, phys('#121316'), 0.003); crotch.position.set(0, 0.2, 0.03); cs.add(crotch);
  P.childSeat = cs;
  P.harness = (k) => { straps.forEach((s, i) => { const sx = i ? 1 : -1; s.position.set(sx * lerp(0.065, 0.13, k), lerp(0.42, 0.45, k), lerp(-0.1, -0.12, k)); s.rotation.set(0, 0, sx * -0.25 * k); });
    clipL.position.set(lerp(-0.021, -0.11, k), lerp(0.47, 0.44, k), -0.08); clipR.position.set(lerp(0.021, 0.11, k), lerp(0.47, 0.44, k), -0.08); };
  P.harness(0);
  // water: the outside surface and the murky walls right outside the glass up to it; the inside water rising on the floor
  const outM = waterMat({ color: '#163437', opacity: 0.93, repeat: 14 });
  const outside = new THREE.Group(); g.add(outside);
  const lake = new THREE.Shape([[-30, -30], [30, -30], [30, 30], [-30, 30]].map(([x, y]) => new THREE.Vector2(x, y)));   // the lake round the car, with a hole where the cabin is (the water is outside, not through the seats)
  lake.holes.push(new THREE.Path([[-0.86, -1.6], [-0.86, 1.75], [0.86, 1.75], [0.86, -1.6]].map(([x, y]) => new THREE.Vector2(x, y))));
  const surf = mesh(new THREE.ShapeGeometry(lake), outM, false); surf.rotation.x = -Math.PI / 2; outside.add(surf);
  const wallM = new THREE.MeshPhysicalMaterial({ color: '#0A2224', roughness: 0.3, transparent: true, opacity: 0.92, emissive: '#04120F', emissiveIntensity: 0.4, side: THREE.DoubleSide, depthWrite: false });
  const walls = [[0.86, 0, Math.PI / 2, 3.2], [-0.86, 0, Math.PI / 2, 3.2]].map(([x, , ry, w]) => { const m = mesh(new THREE.PlaneGeometry(w, 4), wallM, false); m.rotation.y = ry; m.position.set(x, 0, 0.3); outside.add(m); return m; });
  const front = mesh(new THREE.PlaneGeometry(2.2, 4), wallM, false); front.position.set(0, 0, -1.5); outside.add(front); walls.push(front);
  const inM = waterMat({ color: '#1E3633', opacity: 0.6, repeat: 3, rough: 0.2 }); inM.clearcoat = 0.2;
  const inside = mesh(new THREE.PlaneGeometry(1.52, 2.6), inM, false); inside.rotation.x = -Math.PI / 2; inside.position.set(0, 0.02, 0.2); g.add(inside);
  P.water = (outY, inY, t, pitch = 0) => { outM.userData.flow(t); inM.userData.flow(t * 1.6); outside.rotation.x = -pitch; surf.position.y = outY; walls.forEach((w) => { w.scale.y = 1; w.position.y = outY - 2; });
    inside.visible = inY > 0.025; inside.position.y = inY; };
  P.glassM = glassM;
  return { g, P };
}

/** a seated person's belt path from their bones: left shoulder, chest, right hip (cabin space), for P.belt */
export function beltPoints(person, cab) {
  const B = person.B, pick = (re) => Object.values(B).find((o) => o && re.test(o.name)), v = (o, dx = 0, dy = 0, dz = 0) => { const p = o.getWorldPosition(new THREE.Vector3()); cab.worldToLocal(p); p.x += dx; p.y += dy; p.z += dz; return p; };
  const shL = pick(/L_?Clavicle$/i) || pick(/L Clavicle/), chest = pick(/Spine2$/) || pick(/Spine1$/), pelvis = pick(/Pelvis$/);
  return [v(shL, -0.02, 0.06, -0.06), v(chest, 0.0, -0.02, -0.15), v(pelvis, 0.12, 0.06, -0.14)];
}
/** an arm placed on a target point (cabin-independent world point), elbow towards `pole` (world direction) */
export function armTo(person, side, target, pole, w = 1) { if (w <= 0) return; const [u, l, h] = person.arm[side]; reach(u, l, h, target, pole, w); }

// ---------- the phone dialling 911 ----------
export function phone911() {
  const g = new THREE.Group(), body = roundedBox(0.075, 0.155, 0.009, 0.01, phys('#121418', { roughness: 0.25, clearcoat: 1, metalness: 0.3 }), 0.002); g.add(body);
  const tex = canvasTex(360, 760, () => {}), scr = mesh(new THREE.PlaneGeometry(0.068, 0.146), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), false); scr.position.z = 0.0052; g.add(scr);
  g.userData.set = (t, calling = 1) => { const { ctx: x, w, h } = tex.userData; const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1B2A3A'); gr.addColorStop(1, '#0B1118'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.font = '900 170px Inter'; x.fillText('911', w / 2, 270); x.font = '700 46px Inter'; x.fillStyle = '#CFE2F2'; x.fillText(calling > 0.5 ? 'Calling…' : 'Emergency', w / 2, 320);
    const s = Math.max(0, Math.floor(t)); x.font = '600 40px Inter'; x.fillStyle = '#FFFFFF'; x.fillText(`0:${String(s % 60).padStart(2, '0')}`, w / 2, 390);
    x.fillStyle = '#E4473B'; x.beginPath(); x.arc(w / 2, 640, 56, 0, 7); x.fill(); x.fillStyle = '#FFFFFF'; x.fillRect(w / 2 - 28, 632, 56, 16); tex.needsUpdate = true; };
  g.userData.set(0); return g;
}

// ---------- water-pressure arrows on a door face (pointing -x into the door at x = 0) ----------
export function pressureArrows(cols = 5, rows = 5, { w = 1.0, h = 0.7, y0 = 0.25 } = {}) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#FF4A3D', emissive: '#C21B10', emissiveIntensity: 0.6, roughness: 0.4 });
  const A = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = new THREE.Group(); const shaft = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 12), m); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.5; a.add(shaft);
    const head = mesh(new THREE.ConeGeometry(0.035, 0.08, 16), m); head.rotation.z = Math.PI / 2; head.position.x = 0.0; a.add(head); a.position.set(0.04, y0 + (r + 0.5) * h / rows, -w / 2 + (c + 0.5) * w / cols); a.userData.y = a.position.y; g.add(a); A.push({ a, shaft, head }); }
  /** water surface at height wy: each arrow's length grows with its depth below the surface */
  g.userData.set = (wy, k = 1) => A.forEach(({ a, shaft, head }) => { const depth = wy - a.userData.y, L = clamp(depth / 0.7) * 0.42 * k; a.visible = L > 0.01; shaft.scale.y = Math.max(0.001, L); shaft.position.x = 0.04 + L / 2; head.position.x = 0.03; });
  return g;
}

// ---------- the spring-loaded window punch (keychain size) and the key ring ----------
export function punch() {
  const g = new THREE.Group(), orange = phys('#F26B1D', { roughness: 0.35, clearcoat: 0.8 }), steel = phys('#D7DBE0', { metalness: 1, roughness: 0.25 });
  const body = roundedBox(0.022, 0.085, 0.016, 0.007, orange, 0.003); g.add(body);
  for (let i = 0; i < 5; i++) { const gr = box(0.0225, 0.002, 0.0165, phys('#B94E12', { roughness: 0.6 })); gr.position.y = -0.02 + i * 0.008; g.add(gr); }
  const nose = mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.012, 20), steel); nose.position.y = -0.048; g.add(nose);
  const tip = mesh(new THREE.ConeGeometry(0.0025, 0.006, 12), steel); tip.rotation.x = Math.PI; tip.position.y = -0.057; g.add(tip); g.userData.tip = tip;
  const blade = mesh(new THREE.TorusGeometry(0.006, 0.002, 8, 24, Math.PI), steel); blade.position.set(0, 0.03, 0.0085); g.add(blade);
  const eye = mesh(new THREE.TorusGeometry(0.006, 0.0022, 8, 24), steel); eye.position.y = 0.049; g.add(eye);
  return g;
}
export function keyRing() {
  const g = new THREE.Group(), steel = phys('#C9CED6', { metalness: 1, roughness: 0.28 }), brass = phys('#C9A24A', { metalness: 1, roughness: 0.3 });
  const ring = mesh(new THREE.TorusGeometry(0.015, 0.0016, 10, 48), steel); g.add(ring);
  const key = (m, ang) => { const k = new THREE.Group(); const head = roundedBox(0.024, 0.024, 0.0025, 0.008, m, 0.0008); head.position.y = -0.03; k.add(head);
    const sh = new THREE.Shape(); sh.moveTo(-0.004, 0); sh.lineTo(0.004, 0); sh.lineTo(0.004, -0.04); sh.lineTo(0.001, -0.045); sh.lineTo(0.001, -0.038); sh.lineTo(-0.002, -0.036); sh.lineTo(-0.004, -0.03); sh.closePath();
    const blade = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: false }), m); blade.position.set(0, -0.042, -0.001); k.add(blade); k.rotation.z = ang; k.position.set(Math.sin(ang) * 0.012, -Math.cos(ang) * 0.012, 0); return k; };
  g.add(key(steel, 0.5), key(brass, -0.35));
  const fob = new THREE.Group(); fob.add(roundedBox(0.032, 0.062, 0.012, 0.012, phys('#16181C', { roughness: 0.4, clearcoat: 0.7 }), 0.003));
  for (let i = 0; i < 3; i++) { const b = roundedBox(0.016, 0.009, 0.003, 0.003, phys('#2A2D33', { roughness: 0.6 }), 0.001); b.position.set(0, 0.012 - i * 0.013, 0.0065); fob.add(b); }
  fob.position.set(0.0, -0.05, 0.004); fob.rotation.z = 0.12; g.add(fob);
  const p = punch(); p.position.set(-0.02, -0.06, -0.006); p.rotation.z = -0.25; g.add(p);
  return g;
}

// ---------- test panes: a car side window in a rubber frame on a stand ----------
const paneShape = (w = 0.9, h = 0.5) => { const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2 - 0.05); s.quadraticCurveTo(w / 2, h / 2, w / 2 - 0.08, h / 2); s.lineTo(-w / 2 + 0.28, h / 2); s.quadraticCurveTo(-w / 2 + 0.12, h / 2, -w / 2, h / 2 - 0.22); s.closePath(); return s; };
function crackTex(seed = 1) {   // a spider-web crack drawn up to k (0..1) from the impact point; redraw(k) repaints it fully
  const t = canvasTex(1024, 576, () => {});
  const rays = [...Array(16)].map((_, i) => { const a = (i / 16) * Math.PI * 2 + hash(i * seed) * 0.3; const pts = [[0, 0]]; let r = 0, aa = a; for (let s = 0; s < 9; s++) { r += 50 + hash(i * 9 + s) * 70; aa += (hash(i * 5 + s * 3) - 0.5) * 0.35; pts.push([Math.cos(aa) * r, Math.sin(aa) * r]); } return pts; });
  t.userData.redraw = (k, cx = 860, cy = 470) => { const { ctx: x, w, h } = t.userData; x.clearRect(0, 0, w, h); if (k <= 0) { t.needsUpdate = true; return; }
    x.lineCap = 'round'; x.strokeStyle = 'rgba(235,245,250,0.95)'; x.shadowColor = 'rgba(255,255,255,0.8)'; x.shadowBlur = 3;
    rays.forEach((pts) => { x.lineWidth = 2.6; x.beginPath(); x.moveTo(cx, cy); const n = Math.max(1, Math.floor(k * (pts.length - 1))); for (let i = 1; i <= n; i++) x.lineTo(cx + pts[i][0], cy + pts[i][1]); x.stroke(); });
    for (let ring = 1; ring <= 6; ring++) { if (k * 7 < ring) break; x.lineWidth = 1.6; x.beginPath(); rays.forEach((pts, i) => { const p = pts[Math.min(ring, pts.length - 1)]; i ? x.lineTo(cx + p[0], cy + p[1]) : x.moveTo(cx + p[0], cy + p[1]); }); x.closePath(); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(cx, cy, 10 + 8 * k, 0, 7); x.fill(); t.needsUpdate = true; };
  return t;
}
export function testPane({ laminated = false, label = '' } = {}) {
  const g = new THREE.Group(), w = 0.9, h = 0.5, frameM = phys('#111214', { roughness: 0.7 }), steel = phys('#8E939C', { metalness: 0.9, roughness: 0.35 });
  const sh = paneShape(w, h), geo = new THREE.ShapeGeometry(sh, 24); const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  const glassM = new THREE.MeshPhysicalMaterial({ color: laminated ? '#9FD9C2' : '#A9CFDC', roughness: 0.02, metalness: 0, transparent: true, opacity: laminated ? 0.2 : 0.14, side: THREE.DoubleSide, envMapIntensity: 0.6, depthWrite: false });
  const glass = mesh(geo, glassM, false); g.add(glass);
  const edge = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false }), glassM); edge.position.z = -0.002; g.add(edge);
  const pts = sh.getPoints(48).map((p) => new THREE.Vector3(p.x, p.y, 0)); pts.push(pts[0].clone());
  const rim = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.018, 8, true), frameM); g.add(rim);
  const post = box(0.04, 1.0, 0.04, steel); post.position.set(0, -h / 2 - 0.5, 0); g.add(post); const foot = box(0.5, 0.03, 0.35, steel); foot.position.set(0, -h / 2 - 1.0, 0); g.add(foot);
  let crack = null; if (laminated) { const t = crackTex(3); crack = mesh(new THREE.ShapeGeometry(sh, 24), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), false); const cu = crack.geometry.attributes.uv; for (let i = 0; i < cu.count; i++) cu.setXY(i, uv.getX(i), uv.getY(i)); crack.position.z = 0.004; g.add(crack); crack.userData.tex = t; }
  if (label) { const lt = canvasTex(256, 96, (x, W, H) => { x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = '800 34px Inter'; x.textAlign = 'center'; x.fillText(label, W / 2, 44); x.font = '600 22px Inter'; x.fillText('AS2  SAFETY GLASS', W / 2, 80); });
    const l = mesh(new THREE.PlaneGeometry(0.14, 0.052), new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false }), false); l.position.set(-w / 2 + 0.14, -h / 2 + 0.06, 0.005); g.add(l); }
  // tempered: the pane bursts into small cubes that fall to the floor (floorY in the pane's frame)
  const N = 26 * 15, cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial({ color: '#D3E8EE', roughness: 0.08, transparent: true, opacity: 0.7 }), N); cubes.frustumCulled = false; g.add(cubes);
  const cells = []; for (let j = 0; j < 15; j++) for (let i = 0; i < 26; i++) { const x = -w / 2 + (i + 0.5) * w / 26, y = -h / 2 + (j + 0.5) * h / 15; cells.push({ x, y, in: true }); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  g.userData.set = ({ burst = -1, flex = 0, crackK = 0, hit = [0.35, -0.17] } = {}) => {
    glass.visible = edge.visible = burst < 0; glass.scale.z = 1; glass.position.z = -flex * 0.02; if (crack) { crack.userData.tex.userData.redraw(crackK, (hit[0] / w + 0.5) * 1024, (0.5 - hit[1] / h) * 576); crack.position.z = 0.004 - flex * 0.02; }
    cubes.visible = burst >= 0;
    if (burst >= 0) cells.forEach((c, i) => { const d = Math.hypot(c.x - hit[0], c.y - hit[1]), t0 = d * 0.25, dt = Math.max(0, burst - t0);
      const vx = (c.x - hit[0]) * 0.6 + (hash(i) - 0.5) * 0.4, vz = 0.3 + hash(i * 3) * 0.7, y = c.y - 4.9 * dt * dt, floor = -h / 2 - 1.0 + 0.01;
      p.set(c.x + vx * dt, Math.max(floor, y), vz * dt * 0.6); e.set(dt * 6 * hash(i * 5), dt * 5 * hash(i * 7), dt * 4); q.setFromEuler(e); const k = 0.013 + 0.008 * hash(i * 11); s.set(k * 1.2, k, 0.005); m4.compose(p, q, s); cubes.setMatrixAt(i, m4); });
    cubes.instanceMatrix.needsUpdate = true;
  };
  g.userData.set({}); return g;
}

/** a glass marking (the small print in a window's lower corner) as a transparent decal */
export function glassLabel(kind = 'LAMINATED', scale = 1) {
  const t = canvasTex(512, 220, (x, w, h) => { x.fillStyle = 'rgba(245,248,250,0.92)'; x.textAlign = 'left'; x.font = '900 64px Inter'; x.fillText(kind, 20, 80); x.font = '700 38px Inter'; x.fillText(kind === 'TEMPERED' ? 'AS3  M-121  DOT-24' : 'AS2  M-433  DOT-36', 20, 140); x.font = '600 30px Inter'; x.fillText('SAFETY GLASS  ·  E6 43R', 20, 190); });
  const m = mesh(new THREE.PlaneGeometry(0.16 * scale, 0.069 * scale), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), false); return m;
}

/** the foam edge where the water meets a floating car: a soft, broken white band round its outline (len x wid metres),
 *  laid on the water surface; set(car, waterY, t) follows the car's position and heading */
export function foamRing(len = 4.7, wid = 1.9) {
  const pad = 0.9, W = len + pad * 2, D = wid + pad * 2, tex = canvasTex(1024, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h); const sx = w / D, sz = h / W;   // canvas x = car width, y = car length
    for (let i = 0; i < 6000; i++) { const u = hash(i * 1.37), side = Math.floor(hash(i * 2.91) * 4), r = (hash(i * 4.7) - 0.5) * 0.5, along = u;
      let px, pz; const hw = wid / 2 + 0.02 + Math.abs(r) * 0.6, hl = len / 2 + 0.02 + Math.abs(r) * 0.6;
      if (side < 2) { px = side ? hw : -hw; pz = (along - 0.5) * len; } else { pz = side === 2 ? hl : -hl; px = (along - 0.5) * wid; }
      const a = (0.08 + 0.35 * hash(i * 6.1)) * (1 - Math.abs(r) * 1.8); x.fillStyle = `rgba(235,245,245,${Math.max(0, a)})`; x.beginPath(); x.arc((px + D / 2) * sx, (pz + W / 2) * sz, 1 + hash(i * 8.3) * 3.5, 0, 7); x.fill(); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(D, W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.9 }));
  m.rotation.order = 'YXZ'; m.renderOrder = 2;
  m.userData.set = (car, y = 0.012, t = 0) => { m.position.set(car.position.x, y, car.position.z); m.rotation.set(-Math.PI / 2, car.rotation.y, 0); const k = 1 + 0.015 * Math.sin(t * 2.3); m.scale.set(k, k, 1); };
  return m;
}
