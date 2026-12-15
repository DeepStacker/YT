// A small generated city for map-to-street shots: a grid of avenues and streets, its navigation-map picture (the
// same layout drawn as a modern map app would), the real-street ground (asphalt, lane marks, sidewalks), buildings
// with window facades, and real vehicle models from the model library (scripts/models3d.py). Units are metres;
// +x east, -z north (the map's "up"), y up. Everything is deterministic: frames render in any order.
import * as THREE from 'three';
import { pack } from './library.js';

export const AVE = [-150, 0, 150], ST = [-210, -140, -70, 0, 70, 140, 210];   // avenue x positions, street z positions
export const AVE_W = 22, ST_W = 13, SIZE = 600;   // road widths; the city is SIZE x SIZE
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function tex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}
const px = (v, n) => ((v + SIZE / 2) / SIZE) * n;   // metres -> texture pixels

/** blocks between the roads: [x0, z0, x1, z1] in metres */
export function blocks() {
  const xs = [-SIZE / 2, ...AVE, SIZE / 2], zs = [-SIZE / 2, ...ST, SIZE / 2], out = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const x0 = xs[i] + (i ? AVE_W / 2 : 0), x1 = xs[i + 1] - (i < xs.length - 2 ? AVE_W / 2 : 0);
    const z0 = zs[j] + (j ? ST_W / 2 : 0), z1 = zs[j + 1] - (j < zs.length - 2 ? ST_W / 2 : 0);
    out.push([x0, z0, x1, z1, i * 10 + j]);
  }
  return out;
}

/** the navigation-app picture of the city (light theme): pale blocks, white roads with soft edges, a park, street names */
export function mapTexture(n = 4096) {
  return tex(n, n, (x, W) => {
    x.fillStyle = '#E2E5E9'; x.fillRect(0, 0, W, W);
    for (const [x0, z0, x1, z1, id] of blocks()) {
      const park = id === 13; x.fillStyle = park ? '#CDEBC8' : '#F1F3F4';
      x.beginPath(); x.roundRect(px(x0, W) + 6, px(z0, W) + 6, px(x1, W) - px(x0, W) - 12, px(z1, W) - px(z0, W) - 12, 18); x.fill();
      if (!park) { x.fillStyle = '#D9DDE3'; for (let k = 0; k < 6; k++) { const bx = px(x0, W) + 20 + hash(id * 7 + k) * (px(x1, W) - px(x0, W) - 120), bz = px(z0, W) + 20 + hash(id * 13 + k) * (px(z1, W) - px(z0, W) - 120); x.fillRect(bx, bz, 60 + hash(k + id) * 60, 50 + hash(k * 3 + id) * 70); } }
    }
    const road = (w, a, b, c, d) => { x.lineCap = 'butt'; x.strokeStyle = '#C3C8CF'; x.lineWidth = w + 14; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.strokeStyle = '#FFFFFF'; x.lineWidth = w; x.stroke(); };
    for (const z of ST) road(px(ST_W, W) - px(0, W), 0, px(z, W), W, px(z, W));
    for (const a of AVE) road(px(AVE_W, W) - px(0, W), px(a, W), 0, px(a, W), W);
    x.fillStyle = '#5F6670'; x.font = '700 54px Inter'; x.textAlign = 'center';
    const names = ['10th Ave', 'Main Ave', '6th Ave'];
    AVE.forEach((a, i) => { for (const z of [-245, 105]) { x.save(); x.translate(px(a, W), px(z, W)); x.rotate(-Math.PI / 2); x.fillText(names[i], 0, 10); x.restore(); } });
    ST.forEach((z, i) => x.fillText(`W ${41 + i}th St`, px(-75, W), px(z, W) + 10));
    x.fillStyle = '#3E7F3A'; x.font = '700 54px Inter'; x.fillText('Bryant Park', px(-75, W), px(-105, W));
  });
}

/** the real street: asphalt with lane marks and crossings, kerbed concrete sidewalks, block ground */
export function streetTexture(n = 4096) {
  return tex(n, n, (x, W) => {
    x.fillStyle = '#9A9893'; x.fillRect(0, 0, W, W);   // sidewalk concrete
    for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(0,0,0,${0.03 + hash(i) * 0.05})`; x.fillRect(hash(i * 3) * W, hash(i * 5) * W, 3, 3); }
    const asphalt = (a, b, c, d) => { x.fillStyle = '#34363A'; x.fillRect(a, b, c, d); };
    for (const z of ST) asphalt(0, px(z - ST_W / 2, W), W, px(ST_W, W) - px(0, W));
    for (const a of AVE) asphalt(px(a - AVE_W / 2, W), 0, px(AVE_W, W) - px(0, W), W);
    for (let i = 0; i < 40000; i++) { x.fillStyle = `rgba(255,255,255,${hash(i * 7) * 0.035})`; x.fillRect(hash(i * 11) * W, hash(i * 13) * W, 2, 2); }   // asphalt grain
    x.fillStyle = '#E9E4D6';
    for (const a of AVE) {   // lane dashes: two lanes each way, a double yellow centre line
      for (const off of [-5.5, 5.5]) for (let z = -SIZE / 2; z < SIZE / 2; z += 9) x.fillRect(px(a + off, W) - 2, px(z, W), 4, 30);
      x.fillStyle = '#E2B23A'; x.fillRect(px(a, W) - 6, 0, 4, W); x.fillRect(px(a, W) + 2, 0, 4, W); x.fillStyle = '#E9E4D6';
      for (const z of ST) for (let k = -10; k <= 10; k += 1.6) { x.fillRect(px(a + k, W), px(z - ST_W / 2 - 3.5, W), 9, 22); x.fillRect(px(a + k, W), px(z + ST_W / 2 + 0.5, W), 9, 22); }   // crosswalks
    }
  });
}

/** a facade: rows of windows, some lit; tiles once per 3.6 m floor and 3 m bay */
const FACADE = [];
function facade(kind) {
  return (FACADE[kind] ??= tex(256, 256, (x, W) => {
    const wall = ['#B9B2A6', '#8E9AA6', '#C9C2B4', '#6F7C88'][kind]; x.fillStyle = wall; x.fillRect(0, 0, W, W);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const lit = hash(kind * 99 + r * 4 + c) > 0.82;
      x.fillStyle = lit ? '#F6D9A0' : kind % 2 ? '#2B3A4A' : '#334455'; x.fillRect(c * 64 + 12, r * 64 + 14, 40, 38);
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(c * 64 + 12, r * 64 + 14, 40, 6); }
  }));
}
function boxUV(g, sx, sy, sz) {   // facade tiles in metres: windows keep their size on every building
  const uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const [su, sv] = ay > 0.5 ? [0, 0] : ax > 0.5 ? [sz / 12, sy / 14.4] : [sx / 12, sy / 14.4]; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); }
}
/** buildings on every block (not the park): returns a group whose children rise with userData.rise(k) */
export function buildings() {
  const g = new THREE.Group(), list = [];
  for (const [x0, z0, x1, z1, id] of blocks()) {
    if (id === 13) continue;
    const nx = Math.max(1, Math.round((x1 - x0) / 45)), nz = Math.max(1, Math.round((z1 - z0) / 40));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const k = id * 31 + i * 7 + j, w = (x1 - x0) / nx - 4, d = (z1 - z0) / nz - 4, h = 18 + Math.pow(hash(k), 2.2) * 150, kind = Math.floor(hash(k + 5) * 4);
      const geo = new THREE.BoxGeometry(w, h, d); boxUV(geo, w, h, d); geo.translate(0, h / 2, 0);
      const t = facade(kind).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
      const side = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: kind % 2 ? 0.35 : 0.05, emissive: '#FFD9A0', emissiveIntensity: 0, emissiveMap: t });
      const roof = new THREE.MeshStandardMaterial({ color: '#7D7A75', roughness: 0.9 });
      const m = new THREE.Mesh(geo, [side, side, roof, roof, side, side]); m.castShadow = m.receiveShadow = true;
      m.position.set(x0 + (i + 0.5) * (x1 - x0) / nx, 0, z0 + (j + 0.5) * (z1 - z0) / nz); g.add(m); list.push(m);
    }
  }
  g.userData.rise = (k) => list.forEach((m, i) => { const u = Math.min(1, Math.max(0.001, k * 1.6 - hash(i) * 0.6)); m.scale.y = u; m.visible = k > 0.001; });
  g.userData.night = (k) => list.forEach((m) => { m.material[0].emissiveIntensity = k * 0.9; });
  return g;
}

// ---------- vehicles from the model library ----------
// models that come out of normalise() facing backwards (their author built them pointing the other way; the box and
// heading tests cannot tell a car's nose from its tail). Checked by eye against a travel arrow, 2026-11-22.
const BACKWARDS = new Set(['Pickup', 'Offroad', 'SUV', 'Hatchback']);
const LENGTH = { taxi: 5.1, police_sedan: 5.1, postvan: 5.6, ambulance: 6.4, citybus: 12, school_bus: 11, Compact: 4.0, Coupe: 4.5, Hatchback: 4.2, minivan: 5.0, Offroad: 4.7, Pickup: 5.6 };

/** how far (radians) a vehicle's body is turned off the z axis, from the principal axis of its vertices seen from above.
 *  Pack models are often placed askew (six of the generic and service cars sat about 30 degrees off, 2026-11-22), which
 *  the 90-degree box test cannot see: on the street the car then drives straight while pointing at the kerb. Turns
 *  under 44 degrees are corrected (so the front stays the front); a sideways model is the box test's job. */
function headingError(obj) {
  let n = 0, mx = 0, mz = 0, xx = 0, zz = 0, xz = 0; const v = new THREE.Vector3();
  obj.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 4000));
    for (let i = 0; i < p.count; i += step) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); n++; mx += v.x; mz += v.z; xx += v.x * v.x; zz += v.z * v.z; xz += v.x * v.z; } });
  if (n < 10) return 0; mx /= n; mz /= n; const cxx = xx / n - mx * mx, czz = zz / n - mz * mz, cxz = xz / n - mx * mz;
  const axis = 0.5 * Math.atan2(2 * cxz, czz - cxx);   // the long axis' angle from +z (towards +x)
  return Math.abs(axis) < 0.77 ? axis : 0;
}
/** one vehicle, centred, wheels on y=0, facing -z (north), scaled to its real length */
function normalise(obj, len, key) {
  const g = new THREE.Group(); g.add(obj); obj.updateMatrixWorld(true);
  let b = new THREE.Box3().setFromObject(obj), s = b.getSize(new THREE.Vector3());
  if (s.y > s.x && s.y > s.z) { obj.rotation.x -= Math.PI / 2; obj.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(obj); s = b.getSize(new THREE.Vector3()); }   // some files store the vehicle standing on its end
  if (s.x > s.z) { obj.rotation.y += Math.PI / 2; obj.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(obj); s = b.getSize(new THREE.Vector3()); }   // long axis along z
  const yaw = headingError(obj); if (Math.abs(yaw) > 1e-4) { obj.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw)); obj.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(obj); s = b.getSize(new THREE.Vector3()); }
  const k = len / s.z; obj.scale.multiplyScalar(k); obj.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(obj);
  const c = b.getCenter(new THREE.Vector3()); obj.position.sub(new THREE.Vector3(c.x, b.min.y, c.z));
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  if (BACKWARDS.has(key)) obj.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));   // turn about the centre: obj is centred on x/z
  if (BACKWARDS.has(key)) { obj.position.x *= -1; obj.position.z *= -1; }
  return g;
}
/** the vehicle kinds available, each a function returning a fresh copy (shared geometry and materials) */
export async function vehicles() {
  const out = {};
  const svc = await pack('cars-service'); svc.scene.updateMatrixWorld(true);
  for (const name of ['taxi', 'police_sedan', 'citybus']) {   // not 'postvan': its file lies on its side whatever the pack transform
    const n = svc.scene.getObjectByName(name); if (!n) continue;
    const c = n.clone(true); c.applyMatrix4(n.parent.matrixWorld);   // keep the pack's own placement (it stands the vehicle upright; without it the post van lay on its side)
    const proto = normalise(c, LENGTH[name], name); out[name] = () => dress(proto.clone(true));   // wheels are part of these bodies: tail lights only
  }
  const gen = await pack('cars-generic'); gen.scene.updateMatrixWorld(true);   // bodies and wheels are siblings: give each body the wheels inside its outline
  const nodes = []; gen.scene.traverse((o) => { if (o.name && (/^[A-Za-z]+[ _]body$/i.test(o.name) || /^Wheel_[A-Z]\d*$/.test(o.name)) && !nodes.some((p) => p.name === o.name)) nodes.push(o); });   // glTF renames 'Compact Body' to 'Compact_Body'; skip its _Glass_0 / _Optics_0 parts
  for (const body of nodes.filter((o) => /body$/i.test(o.name))) {
    const key = body.name.split(/[ _]/)[0], bb = new THREE.Box3().setFromObject(body).expandByScalar(0.05 * new THREE.Box3().setFromObject(body).getSize(new THREE.Vector3()).length());
    const grp = new THREE.Group(), place = (o) => { const c = o.clone(true); c.applyMatrix4(o.parent.matrixWorld); grp.add(c); return c; }; place(body);   // applyMatrix4 returns nothing: clone, place, then add
    for (const w of nodes.filter((o) => /^Wheel_/.test(o.name))) {
      const c = new THREE.Box3().setFromObject(w).getCenter(new THREE.Vector3()); if (!bb.containsPoint(c)) continue;
      const wheel = place(w), pivot = new THREE.Group(); pivot.name = 'wheel-pivot'; pivot.position.copy(c); grp.add(pivot);   // spin about the wheel's own centre
      wheel.position.sub(c); pivot.add(wheel);
    }
    const proto = normalise(grp, LENGTH[key] || 4.5, key); out[key] = () => dress(proto.clone(true));
  }
  return out;
}

/** tail lights (dim while driving, bright when braking) and the radius the wheels spin at; car-space axes are found
 *  once per copy, so drive() can turn every wheel about the car's own side-to-side axis */
function dress(car) {
  car.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(car), s = b.getSize(new THREE.Vector3());
  const lamp = new THREE.MeshBasicMaterial({ color: '#FF1A1A', toneMapped: false, transparent: true, opacity: 0.35 });
  for (const side of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.32, s.x * 0.16), 0.11, 0.04), lamp); m.position.set(side * (s.x / 2 - 0.28), Math.min(1.05, s.y * 0.58), b.max.z + 0.015); car.add(m); }
  const wheels = [];
  car.traverse((o) => { if (o.name !== 'wheel-pivot') return;
    const toLocal = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().copy(o.parent.matrixWorld).invert().multiply(car.matrixWorld));
    wheels.push({ o, axis: new THREE.Vector3(1, 0, 0).applyMatrix3(toLocal).normalize(), r: new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y / 2 || 0.33 }); });
  car.userData = { lamp, wheels }; return car;
}

/** pose a dressed car from a traffic state (traffic.js): wheels turned by the distance driven, tail lights by braking */
export function drive(car, st) {
  const d = car.userData; if (!d.lamp) return;
  d.lamp.opacity = 0.3 + 0.7 * Math.min(1, st.brake * 1.6 + (st.v < 0.4 ? 1 : 0));   // a stopped car holds its brake
  for (const w of d.wheels) w.o.quaternion.setFromAxisAngle(w.axis, -st.dist / w.r);
}

/** a building model from the library, centred on its footprint, base on y=0, its larger side scaled to `foot` metres */
export async function building(name, foot) {
  const g = (await pack(name)).scene.clone(true), o = new THREE.Group(); o.add(g); g.updateMatrixWorld(true);
  let b = new THREE.Box3().setFromObject(g); const s = b.getSize(new THREE.Vector3()); g.scale.multiplyScalar(foot / Math.max(s.x, s.z)); g.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(g); const c = b.getCenter(new THREE.Vector3()); g.position.sub(new THREE.Vector3(c.x, b.min.y, c.z));
  g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  o.userData.height = b.getSize(new THREE.Vector3()).y; return o;
}
