// Industrial models for the Studio 3D engine (2026-11-22 rebuild, owner: the TSMC objects "still look like the 90s").
// The old EUV machine, fab corridor, fab campus and container ship were plain boxes in flat colours. These are built in
// metres with the detail a camera expects from the real thing: panel seams, louvred vents, perforated floors and screws
// as real normal maps (drawn as height maps, converted below), parts on parts (load ports, carriers, ducts, cable trays,
// rooftop plant), and photographed surfaces where the library has them (library.js surface). No search turned up a free
// EUV scanner, clean room or chip fab worth using (2026-11-22: Sketchfab "cleanroom" models were bare steel frames), so
// these stay procedural; the ship and the vehicles are real downloaded models (scenes3d.js).
import * as THREE from 'three';
import { roundedBox, canvasTex, wafer, MAT } from './models.js';
import { fitNow, isReady, surface } from './library.js';

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };

// ---------- surface detail ----------
/** a tiling normal map from a height map drawn on a canvas (white = raised): seams, vents and holes catch the light */
export function normalTex(w, h, drawHeight, strength = 3) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); drawHeight(x, w, h);
  const src = x.getImageData(0, 0, w, h).data, out = x.createImageData(w, h), d = out.data;
  const H = (i, j) => src[((((j + h) % h) * w) + ((i + w) % w)) * 4] / 255;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = (H(i + 1, j) - H(i - 1, j)) * strength, dy = (H(i, j + 1) - H(i, j - 1)) * strength, l = Math.hypot(dx, dy, 1), k = (j * w + i) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;   // canvas rows run down, v runs up
  }
  x.putImageData(out, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/** box-projected UVs in units of `s` metres, so one panel texture keeps its real size on every face and shape */
export function metricUV(geo, s = 1) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ax >= ay && ax >= az) uv.setXY(i, p.getZ(i) / s, p.getY(i) / s); else if (ay >= az) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); else uv.setXY(i, p.getX(i) / s, p.getY(i) / s);
  }
  uv.needsUpdate = true; return geo;
}
const TEX = {};   // detail maps are drawn once per page and shared (a disposed texture re-uploads when a later scene uses it)
const panelNormal = () => TEX.panel ??= normalTex(512, 512, (x, W, H) => {   // one 1.2 m panel: recessed seams, four screws, a faint press line
  x.fillStyle = '#B0B0B0'; x.fillRect(0, 0, W, H); x.fillStyle = '#202020'; x.fillRect(0, 0, W, 5); x.fillRect(0, 0, 5, H);
  x.fillStyle = '#C8C8C8'; x.fillRect(40, 40, W - 80, 2); x.fillRect(40, H - 42, W - 80, 2);
  x.fillStyle = '#F0F0F0'; for (const [a, b] of [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]]) { x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); }
}, 4);
const ventNormal = () => TEX.vent ??= normalTex(512, 512, (x, W, H) => {   // a louvred grille: slanted slats
  x.fillStyle = '#909090'; x.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 32) { const gr = x.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#202020'); gr.addColorStop(0.7, '#E0E0E0'); gr.addColorStop(1, '#303030'); x.fillStyle = gr; x.fillRect(0, y, W, 32); }
}, 3);
const perfNormal = () => TEX.perf ??= normalTex(512, 512, (x, W, H) => {   // a 0.6 m raised-floor tile: bevelled edge, a field of holes
  x.fillStyle = '#C0C0C0'; x.fillRect(0, 0, W, H); x.fillStyle = '#303030'; x.fillRect(0, 0, W, 6); x.fillRect(0, 0, 6, H);
  x.fillStyle = '#202020'; for (let i = 40; i < W - 30; i += 22) for (let j = 40; j < H - 30; j += 22) { x.beginPath(); x.arc(i, j, 5, 0, 7); x.fill(); }
}, 3);
const perfColour = () => TEX.perfC ??= (() => { const t = canvasTex(512, 512, (x, W, H) => {
  x.fillStyle = '#D9DCDF'; x.fillRect(0, 0, W, H); x.fillStyle = '#8F959C'; for (let i = 40; i < W - 30; i += 22) for (let j = 40; j < H - 30; j += 22) { x.beginPath(); x.arc(i, j, 5, 0, 7); x.fill(); }
  x.fillStyle = '#A9AEB4'; x.fillRect(0, 0, W, 6); x.fillRect(0, 0, 6, H); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();

/** an equipment skin: painted metal panels with seams and screws (or a louvred grille), tiled per 1.2 m */
export function skin(color = '#EEF0F2', { vent = false, rough = 0.42, coat = 0.25 } = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0.05, clearcoat: coat, clearcoatRoughness: 0.35, normalMap: vent ? ventNormal() : panelNormal(), normalScale: new THREE.Vector2(0.8, 0.8) });
}
/** a box with panel UVs in metres, standing on y = 0 at (x, z) */
function sbox(g, w, h, d, mat, x, y, z) { const geo = metricUV(new THREE.BoxGeometry(w, h, d), 1.2); const m = mesh(geo, mat); m.position.set(x, y + h / 2, z); g.add(m); return m; }
const glow = (c, i = 3) => new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: i });
const label = (text, bg = '#2A2F37', fg = '#E8ECF2', w = 512, h = 96) => canvasTex(w, h, (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = fg; x.font = `800 ${H * 0.55}px Inter`; x.textBaseline = 'middle'; x.fillText(text, H * 0.35, H / 2 + 2); });

/** an operator touch screen with a generic process dashboard (no brand), on a swivel arm */
function hmi(seed = 0) {
  const g = new THREE.Group(), tex = canvasTex(512, 384, (x, W, H) => {
    x.fillStyle = '#0D1520'; x.fillRect(0, 0, W, H); x.fillStyle = '#1B2A3C'; x.fillRect(0, 0, W, 44); x.fillStyle = '#9FB6CF'; x.font = '700 22px Inter'; x.fillText(`CHAMBER ${1 + (seed % 4)}  ·  RUNNING`, 16, 29);
    x.fillStyle = '#2BD46A'; x.beginPath(); x.arc(W - 30, 22, 9, 0, 7); x.fill();
    for (let r = 0; r < 3; r++) { x.strokeStyle = ['#3BA7FF', '#2BD46A', '#F2C230'][r]; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 40; i++) { const px = 20 + i * 11.5, py = 120 + r * 80 - 25 * Math.sin(i * 0.4 + seed + r) - 15 * hash(i + r * 50 + seed); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    x.fillStyle = '#1B2A3C'; for (let i = 0; i < 4; i++) x.fillRect(20 + i * 122, H - 60, 110, 44);
  });
  const scr = roundedBox(0.4, 0.3, 0.035, 0.02, MAT.blackPlastic(), 0.006); g.add(scr);
  const face = mesh(new THREE.PlaneGeometry(0.37, 0.27), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFFFFF', emissiveMap: tex, emissiveIntensity: 0.85, roughness: 0.15 }), false); face.position.z = 0.019; g.add(face);
  const arm = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.35, 12), MAT.alu()); arm.rotation.x = Math.PI / 2; arm.position.z = -0.19; g.add(arm);
  return g;
}
/** a signal tower: green lit, amber and red dark (or lit when `alarm`) */
function lightTower(alarm = false) {
  const g = new THREE.Group(), pole = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.25, 10), MAT.alu()); pole.position.y = 0.125; g.add(pole);
  [['#2BD46A', true], ['#F2C230', alarm], ['#E4473B', false]].forEach(([c, on], i) => {
    const l = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 20), new THREE.MeshPhysicalMaterial({ color: on ? '#111' : c, emissive: c, emissiveIntensity: on ? 3.5 : 0.08, roughness: 0.25, transparent: !on, opacity: on ? 1 : 0.75 }), false);
    l.position.y = 0.29 + i * 0.075; g.add(l); });
  return g;
}
/** a FOUP: the sealed wafer carrier robots move between tools (smoke-grey shell, light door, the top flange the hoist grips) */
export function foup() {
  const g = new THREE.Group();
  const body = roundedBox(0.39, 0.3, 0.33, 0.05, new THREE.MeshPhysicalMaterial({ color: '#4A5058', roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.15 }), 0.012); body.position.y = 0.17; g.add(body);
  const door = roundedBox(0.36, 0.27, 0.025, 0.03, new THREE.MeshPhysicalMaterial({ color: '#D9DCE0', roughness: 0.4 }), 0.006); door.position.set(0, 0.17, 0.17); g.add(door);
  const post = mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), new THREE.MeshPhysicalMaterial({ color: '#2B2F35', roughness: 0.4 })); post.position.y = 0.34; g.add(post);
  const flange = mesh(new THREE.BoxGeometry(0.2, 0.015, 0.2), new THREE.MeshPhysicalMaterial({ color: '#2B2F35', roughness: 0.4 })); flange.position.y = 0.365; g.add(flange);
  for (const s of [-1, 1]) { const h = mesh(new THREE.BoxGeometry(0.02, 0.05, 0.18), new THREE.MeshPhysicalMaterial({ color: '#2B2F35', roughness: 0.4 })); h.position.set(s * 0.205, 0.2, 0); g.add(h); }
  return g;
}

// ---------- the clean room ----------
/** one process tool facing +z: a skinned cabinet, the front-end unit with load ports (some holding FOUPs), a viewing window,
 *  an operator screen, a signal tower, an ID strip, exhaust ducts up to the ceiling */
function processTool({ w, h, d, seed, ceiling, tone }) {
  const g = new THREE.Group(), body = skin(tone), dark = skin('#9DA3AB', { rough: 0.5 }), vent = skin(tone, { vent: true });
  sbox(g, w + 0.04, 0.1, d + 0.04, dark, 0, 0, 0);
  sbox(g, w, h - 0.1, d, body, 0, 0.1, 0);
  sbox(g, w * 0.96, 0.45, 0.012, vent, 0, 0.25, d / 2 + 0.006);   // intake louvres along the bottom
  const efem = sbox(g, w * 0.94, 1.75, 0.55, skin('#F4F5F7'), 0, 0.1, d / 2 + 0.27); efem.userData.front = true;
  const ports = Math.max(2, Math.min(4, Math.floor(w / 0.55)));
  for (let i = 0; i < ports; i++) {
    const x = (i - (ports - 1) / 2) * (w * 0.9 / ports);
    const shelf = mesh(new THREE.BoxGeometry(0.44, 0.05, 0.42), new THREE.MeshPhysicalMaterial({ color: '#C3C8CE', metalness: 0.6, roughness: 0.35 })); shelf.position.set(x, 0.9, d / 2 + 0.75); g.add(shelf);
    const plate = mesh(new THREE.BoxGeometry(0.44, 0.5, 0.02), new THREE.MeshPhysicalMaterial({ color: '#B9BEC5', metalness: 0.5, roughness: 0.35 })); plate.position.set(x, 1.18, d / 2 + 0.555); g.add(plate);
    if (hash(seed * 7 + i) > 0.35) { const f = foup(); f.position.set(x, 0.925, d / 2 + 0.75); g.add(f); }
    const led = mesh(new THREE.BoxGeometry(0.05, 0.015, 0.01), glow(hash(seed + i) > 0.3 ? '#2BD46A' : '#3BA7FF', 3), false); led.position.set(x + 0.15, 1.38, d / 2 + 0.567); g.add(led);
  }
  const win = mesh(new THREE.PlaneGeometry(w * 0.6, 0.32), new THREE.MeshPhysicalMaterial({ color: '#0F151C', roughness: 0.05, metalness: 0.2, clearcoat: 1 }), false); win.position.set(0, 1.62, d / 2 + 0.552); g.add(win);
  const inner = mesh(new THREE.PlaneGeometry(w * 0.55, 0.05), glow('#BFE3FF', 1.2), false); inner.position.set(0, 1.55, d / 2 + 0.548); g.add(inner);
  const sc = hmi(seed); sc.position.set(w / 2 - 0.25, 1.55, d / 2 + 0.85); sc.rotation.y = -0.35; g.add(sc);
  const lt = lightTower(hash(seed * 3) > 0.85); lt.position.set(-w / 2 + 0.15, h, d / 2 - 0.15); g.add(lt);
  const id = mesh(new THREE.PlaneGeometry(0.9, 0.17), new THREE.MeshStandardMaterial({ map: label(`${['ETCH', 'CVD', 'CMP', 'IMPL', 'METRO', 'CLEAN'][seed % 6]}-${String(10 + seed * 3).padStart(2, '0')}`), roughness: 0.4 }), false);
  id.position.set(-w / 2 + 0.55, h - 0.18, d / 2 + 0.002); g.add(id);
  for (const s of [-0.25, 0.25]) {   // exhaust ducts with clamp rings, up to the ceiling plenum
    const len = ceiling - h; const duct = mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 20), MAT.alu()); duct.position.set(s * w, h + len / 2, -d * 0.2); g.add(duct);
    for (let k = 0.3; k < len; k += 0.6) { const ring = mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 24), MAT.chrome(), false); ring.rotation.x = Math.PI / 2; ring.position.set(s * w, h + k, -d * 0.2); g.add(ring); }
  }
  return g;
}
/** the overhead hoist vehicle that carries FOUPs along the ceiling rail */
function hoistCar() {
  const g = new THREE.Group(); sbox(g, 0.55, 0.32, 0.75, skin('#F5F6F8', { rough: 0.35 }), 0, 0, 0);
  const band = mesh(new THREE.BoxGeometry(0.56, 0.04, 0.76), glow('#3BA7FF', 1.6), false); band.position.y = 0.06; g.add(band);
  const f = foup(); f.position.y = -0.42; g.add(f);
  for (const s of [-1, 1]) { const strap = mesh(new THREE.BoxGeometry(0.02, 0.06, 0.3), MAT.gunmetal()); strap.position.set(s * 0.12, -0.02, 0); g.add(strap); }
  return g;
}
/** a clean-room bay (metres): two rows of process tools down a perforated raised-floor aisle, a fan-filter ceiling with light
 *  rows, overhead hoist rails with carriers moving FOUPs, side walls, a glass end wall. amber: the yellow lithography bay.
 *  people: workers in clean-room suits (needs the 'person-cleanroom' library model). animate(t) moves the carriers. */
export function cleanRoom({ amber = false, people = false, length = 26, ceiling = 4.2 } = {}) {
  const g = new THREE.Group(), carts = [];
  const lamp = amber ? '#FFC24A' : '#F2F7FF';
  const floor = mesh(new THREE.PlaneGeometry(12, length + 8), new THREE.MeshPhysicalMaterial({ map: perfColour(), normalMap: perfNormal(), normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.32, metalness: 0.25, clearcoat: 0.4, clearcoatRoughness: 0.25 }));
  [floor.material.map, floor.material.normalMap].forEach((t) => t.repeat.set(12 / 0.6, (length + 8) / 0.6));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -length / 2 + 2; g.add(floor);
  const ceilTex = canvasTex(512, 512, (x, W, H) => { x.fillStyle = '#E9ECEF'; x.fillRect(0, 0, W, H); x.fillStyle = '#C9CDD2'; for (let i = 20; i < W; i += 14) for (let j = 20; j < H; j += 14) x.fillRect(i, j, 4, 4); x.fillStyle = '#7F868F'; x.fillRect(0, 0, W, 10); x.fillRect(0, 0, 10, H); });
  ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping; ceilTex.repeat.set(12 / 1.2, (length + 8) / 1.2);
  const ceil = mesh(new THREE.PlaneGeometry(12, length + 8), new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.7, emissive: lamp, emissiveMap: ceilTex, emissiveIntensity: 0.12 }), false); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, ceiling, -length / 2 + 2); g.add(ceil);
  for (let z = 1.5; z > -length; z -= 2.4) for (const x of [-2.6, 0, 2.6]) { const l = mesh(new THREE.BoxGeometry(0.16, 0.05, 1.5), glow(lamp, 2.2), false); l.position.set(x, ceiling - 0.03, z); g.add(l); }
  const wallM = skin(amber ? '#F1EBDD' : '#EDEFF1');
  for (const s of [-1, 1]) sbox(g, 0.1, ceiling, length + 8, wallM, s * 6, 0, -length / 2 + 2);
  const glass = mesh(new THREE.PlaneGeometry(12, ceiling), new THREE.MeshPhysicalMaterial({ color: '#A9B8C6', roughness: 0.04, metalness: 0.3, transparent: true, opacity: 0.35 }), false); glass.position.set(0, ceiling / 2, -length - 1.5); g.add(glass);
  for (let x = -6; x <= 6; x += 1.5) { const m = mesh(new THREE.BoxGeometry(0.05, ceiling, 0.06), MAT.alu()); m.position.set(x, ceiling / 2, -length - 1.5); g.add(m); }
  let seed = 0;   // tools of differing size and tone, so the rows read as different machines rather than one box repeated
  for (const side of [-1, 1]) for (let z = 0.5; z > -length; ) {
    const w = 1.6 + hash(seed * 3.1) * 1.1, h = 2.2 + hash(seed * 5.7) * 0.6, d = 2.4 + hash(seed * 1.9) * 0.8, tone = ['#EEF0F2', '#E6E9EC', '#F3F3F1', '#DDE1E5'][seed % 4];
    const t = processTool({ w, h, d, seed, ceiling, tone }); t.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; t.position.set(side * (1.75 + d / 2 + 0.55), 0, z - w / 2); g.add(t);
    z -= w + 0.35 + hash(seed * 9.3) * 0.4; seed++;
  }
  for (const x of [-1.35, 1.35]) {   // hoist rails over the load ports, with hangers
    const rail = mesh(new THREE.BoxGeometry(0.14, 0.12, length + 6), MAT.alu()); rail.position.set(x, ceiling - 0.55, -length / 2 + 1); g.add(rail);
    for (let z = 2; z > -length - 2; z -= 3) { const hg = mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), MAT.gunmetal()); hg.position.set(x, ceiling - 0.25, z); g.add(hg); }
    for (let i = 0; i < 4; i++) { const c = hoistCar(); c.userData = { x, off: i * (length / 4) + (x > 0 ? 3 : 0), dir: x > 0 ? 1 : -1 }; g.add(c); carts.push(c); }
  }
  if (people && isReady('person-cleanroom')) [[-0.95, -10, 1.2], [0.9, -15.5, -2.4]].forEach(([x, z, ry]) => { const p = fitNow('person-cleanroom', 1.75); p.position.set(x, 0, z); p.rotation.y = ry; g.add(p); });
  g.userData.animate = (t) => carts.forEach((c) => { const u = c.userData, span = length + 4, z = 3 - (((t * 0.9 * (u.dir > 0 ? 1 : 1.15) + u.off) % span + span) % span); c.position.set(u.x, ceiling - 0.95, u.dir > 0 ? z : -length + 1 - z + 3); });
  g.userData.animate(0);
  return g;
}

// ---------- the EUV lithography machine ----------
/** an EUV scanner in metres (about 14 m with its light source, 4 m tall: "the size of a bus"): skinned modules (source
 *  vessel, illuminator, projection-optics column, reticle and wafer stages) on a steel plinth, the vacuum tunnel from the
 *  source, exhaust stubs and conduits on top, service stairs, an operator screen, signal towers, and a viewing window onto the
 *  light path (mirrors and the beam) with the wafer stage under it. Front faces +z; centred on x, base on y = 0. */
export function euvMachine() {
  const g = new THREE.Group(), white = skin('#EEF0F2'), grey = skin('#CDD2D8'), vent = skin('#E7E9EC', { vent: true }), plinth = skin('#5A6068', { rough: 0.55 });
  sbox(g, 10.6, 0.3, 3.9, plinth, 0.4, 0, 0);
  for (let x = -4.6; x <= 5.4; x += 1.25) for (const z of [-1.8, 1.8]) { const f = mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.08, 16), MAT.gunmetal()); f.position.set(x, 0.04, z); g.add(f); }
  const mods = [   // x, width, height, depth, material
    [-3.1, 2.4, 2.9, 3.4, white], [-0.6, 2.6, 3.5, 3.6, white], [1.95, 2.5, 3.0, 3.6, grey], [4.4, 2.4, 2.4, 3.6, white]];
  for (const [x, w, h, d, m] of mods) {
    sbox(g, w - 0.04, h, d, m, x, 0.3, 0); sbox(g, w - 0.1, 0.5, 0.012, vent, x, 0.45, d / 2 + 0.006);
    for (const s of [-1, 1]) { const hd = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 10), MAT.chrome()); hd.position.set(x + s * (w / 2 - 0.3), 1.5, d / 2 + 0.05); g.add(hd);
      for (const dy of [-0.25, 0.25]) { const st = mesh(new THREE.BoxGeometry(0.03, 0.03, 0.05), MAT.chrome()); st.position.set(x + s * (w / 2 - 0.25), 1.5 + dy, d / 2 + 0.025); g.add(st); } }
    const warn = mesh(new THREE.PlaneGeometry(0.22, 0.16), new THREE.MeshStandardMaterial({ map: canvasTex(128, 96, (c, W, H) => { c.fillStyle = '#F2C230'; c.fillRect(0, 0, W, H); c.strokeStyle = '#111'; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, 14); c.lineTo(W - 30, H - 14); c.lineTo(30, H - 14); c.closePath(); c.stroke(); c.fillStyle = '#111'; c.fillRect(W / 2 - 3, 36, 6, 22); c.fillRect(W / 2 - 3, 64, 6, 6); }), roughness: 0.5 }), false);
    warn.position.set(x - w / 2 + 0.3, 2.0, d / 2 + 0.003); g.add(warn);
  }
  sbox(g, 2.0, 0.55, 3.0, grey, -0.6, 3.8, 0);   // the reticle stage on top of the optics column
  sbox(g, 1.6, 0.4, 2.6, white, 4.4, 2.7, 0);
  // the source: a vessel module set apart, joined by a ribbed vacuum tunnel
  sbox(g, 2.6, 2.9, 3.0, grey, -5.6, 0.0, 0);
  const vessel = mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.0, 48), new THREE.MeshPhysicalMaterial({ color: '#D3D7DC', metalness: 0.25, roughness: 0.35, clearcoat: 0.4 })); vessel.position.set(-5.6, 3.25, 0); g.add(vessel);
  const dome = mesh(new THREE.SphereGeometry(0.75, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), vessel.material); dome.position.set(-5.6, 3.75, 0); g.add(dome);
  for (let i = 0; i < 16; i++) { const b = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 8), MAT.chrome(), false); const a = (i / 16) * Math.PI * 2; b.position.set(-5.6 + Math.cos(a) * 0.79, 3.25, Math.sin(a) * 0.79); g.add(b); }
  const tunnel = mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.6, 32), new THREE.MeshPhysicalMaterial({ color: '#C3C9D0', metalness: 0.9, roughness: 0.25 })); tunnel.rotation.z = Math.PI / 2; tunnel.position.set(-3.9, 2.3, 0.3); g.add(tunnel);
  for (let k = -0.7; k <= 0.7; k += 0.1) { const r = mesh(new THREE.TorusGeometry(0.33, 0.02, 8, 32), MAT.chrome(), false); r.rotation.y = Math.PI / 2; r.position.set(-3.9 + k, 2.3, 0.3); g.add(r); }
  // the viewing window on the optics column: mirrors and the beam (EUV light is invisible; drawn violet for the picture), lit inside
  sbox(g, 1.8, 1.4, 0.3, skin('#D5D9DE'), -0.6, 1.5, 1.95);   // a viewport housing on the column face, deep enough to see into
  const back = mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshStandardMaterial({ color: '#1A2028', emissive: '#2E3644', emissiveIntensity: 0.8, roughness: 0.6 }), false); back.position.set(-0.6, 2.2, 2.105); g.add(back);
  const win = mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshPhysicalMaterial({ color: '#C8D2DC', roughness: 0.02, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.16 }), false); win.position.set(-0.6, 2.2, 2.33); g.add(win);
  const fm = MAT.gunmetal(); for (const [w, h, x, y] of [[1.7, 0.06, 0, 0.63], [1.7, 0.06, 0, -0.63], [0.06, 1.3, 0.83, 0], [0.06, 1.3, -0.83, 0]]) { const f = mesh(new THREE.BoxGeometry(w, h, 0.24), fm); f.position.set(-0.6 + x, 2.2 + y, 2.22); g.add(f); }
  const beam = glow('#B66BFF', 4), pts = [[-1.2, 1.8], [-0.85, 2.6], [-0.45, 1.85], [-0.05, 2.55]].map(([x, y]) => new THREE.Vector3(x, y, 2.2));
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], s = mesh(new THREE.CylinderGeometry(0.028, 0.028, a.distanceTo(b), 8), beam, false); s.position.copy(a.clone().add(b).multiplyScalar(0.5)); s.lookAt(b); s.rotateX(Math.PI / 2); g.add(s); }
  pts.forEach((p) => { const m = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 40), MAT.chrome(), false); m.position.copy(p); m.rotation.x = Math.PI / 2; g.add(m); });
  const wf = wafer(); wf.scale.setScalar(0.2); wf.position.set(4.4, 1.75, 1.6); g.add(wf);
  const wwin = mesh(new THREE.PlaneGeometry(0.9, 0.55), win.material, false); wwin.position.set(4.4, 1.85, 1.805); g.add(wwin);
  // frame posts and top trims between the modules, so they read as separate machines bolted into one
  const post = skin('#A9AFB7', { rough: 0.5 }), trim = skin('#DADDE1');
  for (const [x, w, h, d] of mods) { for (const s of [-1, 1]) sbox(g, 0.08, h, d + 0.04, post, x + s * (w / 2 - 0.02), 0.3, 0); sbox(g, w + 0.06, 0.12, d + 0.1, trim, x, 0.3 + h, 0); }
  // roof plant: short exhaust stubs with flanges, conduits looping between modules
  const steel = new THREE.MeshPhysicalMaterial({ color: '#9AA1A9', metalness: 0.8, roughness: 0.4 });
  for (const [x, y, z] of [[-0.6, 4.35, -0.9], [-0.2, 4.35, -0.9], [1.95, 3.42, 0.9], [-3.1, 3.32, -1.0], [4.4, 3.1, -0.8]]) {
    const d = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.7, 32), MAT.alu()); d.position.set(x, y + 0.35, z); g.add(d);
    const fl = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 32), steel); fl.position.set(x, y + 0.7, z); g.add(fl); }
  const cond = [[-3.1, 3.3, 0.6, -0.6, 4.4, 0.4], [-0.6, 4.4, 0.8, 1.95, 3.4, 0.2], [1.95, 3.4, -0.4, 4.4, 3.1, 0.3], [-5.6, 2.9, 1.0, -3.1, 3.3, 1.0]];
  cond.forEach(([x0, y0, z0, x1, y1, z1], i) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), mid = a.clone().add(b).multiplyScalar(0.5); mid.y = Math.max(y0, y1) + 0.6;
    for (let k = 0; k < 3; k++) g.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a.clone().add(V3(0, 0, k * 0.09)), mid.clone().add(V3(0, 0, k * 0.09)), b.clone().add(V3(0, 0, k * 0.09))), 32, 0.035, 8), new THREE.MeshPhysicalMaterial({ color: ['#2A2D32', '#5B626B', '#2C5E9E'][(i + k) % 3], roughness: 0.5, clearcoat: 0.2 }))); });
  // service stairs at the wafer end, with handrails
  for (let i = 0; i < 9; i++) { const st = mesh(new THREE.BoxGeometry(0.9, 0.05, 0.28), steel); st.position.set(6.3, 0.3 + i * 0.27, 1.2 - i * 0.26); g.add(st); }
  for (const dx of [-0.45, 0.45]) { const rail = mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.4, 8), MAT.alu()); rail.position.set(6.3 + dx, 2.1, 0.05); rail.rotation.x = -0.81; g.add(rail); }
  const sc = hmi(3); sc.scale.setScalar(1.6); sc.position.set(3.0, 1.55, 2.25); sc.rotation.y = -0.25; g.add(sc);
  for (const x of [-4.4, 5.5]) { const lt = lightTower(); lt.scale.setScalar(1.5); lt.position.set(x, x < 0 ? 2.9 : 2.7, 1.5); g.add(lt); }
  const id = mesh(new THREE.PlaneGeometry(1.8, 0.3), new THREE.MeshStandardMaterial({ map: label('EUV  SCANNER  ·  13.5 nm', '#2A2F37', '#E8ECF2', 768, 128), roughness: 0.4 }), false); id.position.set(1.95, 2.95, 1.803); g.add(id);
  for (const s of [-1, 1]) { const dl = mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 16), new THREE.MeshPhysicalMaterial({ color: '#2B2F35', roughness: 0.5 })); dl.rotation.z = Math.PI / 2; dl.position.set(-8.1, 0.1, s * 0.25); g.add(dl); }   // laser drive lines arriving from the sub-fab
  return g;
}

// ---------- the fab campus (metres) ----------
const grassTex = () => TEX.grass ??= (() => { const t = canvasTex(1024, 1024, (x, W, H) => {
  x.fillStyle = '#5F6E47'; x.fillRect(0, 0, W, H); for (let i = 0; i < 30000; i++) { const v = hash(i), u = hash(i * 1.37 + 9); x.fillStyle = `hsl(${70 + v * 28}, ${16 + u * 14}%, ${26 + hash(i * 3.1) * 16}%)`; x.fillRect(hash(i * 7.7) * W, hash(i * 5.3) * H, 3 + u * 5, 3 + v * 5); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const finTex = () => TEX.fins ??= (() => { const t = canvasTex(512, 512, (x, W, H) => {   // 8 m of facade: vertical aluminium fins, a dark panel line every floor
  x.fillStyle = '#D5D9DE'; x.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 32) { x.fillStyle = '#E9ECEF'; x.fillRect(i, 0, 14, H); x.fillStyle = '#B7BDC4'; x.fillRect(i + 14, 0, 4, H); }
  x.fillStyle = 'rgba(70,80,92,0.35)'; for (let j = 0; j < H; j += 128) x.fillRect(0, j, W, 6); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const curtainTex = () => TEX.curtain ??= (() => { const t = canvasTex(256, 256, (x, W, H) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); x.fillStyle = '#5C6670'; x.fillRect(0, 0, W, 10); x.fillRect(0, 0, 8, H); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const roadTex = () => TEX.road ??= (() => { const t = canvasTex(256, 1024, (x, W, H) => {   // 20 m of two-lane road: centre dashes, edge lines
  x.fillStyle = '#FFFFFF'; x.fillRect(W / 2 - 3, 0, 6, H * 0.45); x.fillRect(10, 0, 6, H); x.fillRect(W - 16, 0, 6, H); }, true);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();

/** a modern fab building: finned facade, a band of office glass near the top, a parapet, rooftop exhaust stacks, air
 *  handlers with fans and a pipe rack */
function fabBuilding(w, h, d, seed) {
  const g = new THREE.Group(), fins = finTex().clone(); fins.needsUpdate = true; fins.repeat.set(1 / 8, 1 / 8);
  const geo = metricUV(new THREE.BoxGeometry(w, h, d), 1); const body = mesh(geo, new THREE.MeshPhysicalMaterial({ map: fins, roughness: 0.55, metalness: 0.1 })); body.position.y = h / 2; g.add(body);
  const ct = curtainTex().clone(); ct.needsUpdate = true; ct.repeat.set(w / 3, 2);
  const band = mesh(new THREE.BoxGeometry(w + 0.4, 5, d + 0.4), new THREE.MeshPhysicalMaterial({ color: '#7F98AE', metalness: 0.8, roughness: 0.06, map: ct })); band.position.y = h - 6; g.add(band);
  const par = mesh(new THREE.BoxGeometry(w + 0.6, 1.2, d + 0.6), new THREE.MeshPhysicalMaterial({ color: '#C4C9CF', roughness: 0.6 })); par.position.y = h + 0.6; g.add(par);
  const dockM = new THREE.MeshPhysicalMaterial({ color: '#5B636C', roughness: 0.6, normalMap: ventNormal(), normalScale: new THREE.Vector2(0.4, 0.4) });
  for (let i = 0; i < Math.floor(w / 30); i++) { const dk = mesh(new THREE.BoxGeometry(5, 5.5, 0.3), dockM); dk.position.set(-w / 2 + 20 + i * 30 + (seed % 2) * 8, 2.75, d / 2 + 0.1); g.add(dk);
    const can = mesh(new THREE.BoxGeometry(7, 0.4, 3), new THREE.MeshPhysicalMaterial({ color: '#D5D9DE', roughness: 0.5 })); can.position.set(dk.position.x, 6.2, d / 2 + 1.5); g.add(can); }
  const ent = mesh(new THREE.BoxGeometry(30, 10, 4), new THREE.MeshPhysicalMaterial({ color: '#7E98AE', metalness: 0.8, roughness: 0.06 })); ent.position.set(w * 0.25, 5, d / 2 + 2); g.add(ent);
  const roof = mesh(new THREE.BoxGeometry(w - 1, 0.3, d - 1), new THREE.MeshPhysicalMaterial({ color: '#8E949B', roughness: 0.9 })); roof.position.y = h + 0.2; g.add(roof);
  const stackM = new THREE.MeshPhysicalMaterial({ color: '#CDD2D7', metalness: 0.6, roughness: 0.35 }), capM = new THREE.MeshPhysicalMaterial({ color: '#4E555D', metalness: 0.6, roughness: 0.4 });
  const stack = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.2, 1.4, 9, 20), stackM, 64), cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5, 1.5, 0.8, 20), capM, 64), m4 = new THREE.Matrix4(); let n = 0;
  for (let i = 0; i < 16 && n < 64; i++) for (let j = 0; j < 3 && n < 64; j++) { const x = -w / 2 + 12 + i * (w - 24) / 15, z = -d / 2 + 14 + j * 7; m4.makeTranslation(x, h + 4.8, z); stack.setMatrixAt(n, m4); m4.makeTranslation(x, h + 9.6, z); cap.setMatrixAt(n, m4); n++; }
  stack.count = cap.count = n; stack.castShadow = cap.castShadow = true; g.add(stack, cap);
  const fanTex = canvasTex(256, 128, (x, W, H) => { x.fillStyle = '#B9BEC4'; x.fillRect(0, 0, W, H); for (const cx of [64, 192]) { x.fillStyle = '#2D3238'; x.beginPath(); x.arc(cx, 64, 50, 0, 7); x.fill(); x.strokeStyle = '#80878F'; x.lineWidth = 4; for (let a = 0; a < 6; a++) { x.beginPath(); x.moveTo(cx, 64); x.lineTo(cx + Math.cos(a) * 48, 64 + Math.sin(a) * 48); x.stroke(); } } });
  const ahuTop = new THREE.MeshPhysicalMaterial({ map: fanTex, roughness: 0.5 }), ahuSide = new THREE.MeshPhysicalMaterial({ color: '#C9CED3', roughness: 0.5, normalMap: ventNormal(), normalScale: new THREE.Vector2(0.6, 0.6) });
  for (let i = 0; i < Math.floor(w / 26); i++) { const a = mesh(new THREE.BoxGeometry(14, 4, 7), [ahuSide, ahuSide, ahuTop, ahuSide, ahuSide, ahuSide]); a.position.set(-w / 2 + 16 + i * 26, h + 2.3, d / 2 - 16); g.add(a); }
  const pipe = new THREE.MeshPhysicalMaterial({ color: '#B4BAC1', metalness: 0.7, roughness: 0.35 });
  for (let k = 0; k < 4; k++) { const p = mesh(new THREE.CylinderGeometry(0.45, 0.45, w - 8, 12), pipe); p.rotation.z = Math.PI / 2; p.position.set(0, h + 1.2 + (k % 2) * 1.0, d / 2 - 6 - Math.floor(k / 2) * 1.2); g.add(p); }
  return g;
}
/** a mechanical-draft cooling-tower block (a fab's central utility plant): cells with fan stacks */
function utilityPlant(w, h, d) {
  const g = new THREE.Group(), side = new THREE.MeshPhysicalMaterial({ color: '#C3C8CE', roughness: 0.6, normalMap: ventNormal(), normalScale: new THREE.Vector2(0.5, 0.5) });
  const geo = metricUV(new THREE.BoxGeometry(w, h, d), 3); const b = mesh(geo, side); b.position.y = h / 2; g.add(b);
  const cells = Math.floor(w / 16);
  for (let i = 0; i < cells; i++) for (const z of [-d / 4, d / 4]) {
    const x = -w / 2 + 8 + i * 16, cell = mesh(new THREE.BoxGeometry(14, 6, 14), side); cell.position.set(x, h + 3, z); g.add(cell);
    const shroud = mesh(new THREE.CylinderGeometry(4.6, 5.2, 3.5, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#E4E7EA', roughness: 0.5, side: THREE.DoubleSide })); shroud.position.set(x, h + 7.7, z); g.add(shroud);
    const fan = mesh(new THREE.CircleGeometry(4.5, 32), new THREE.MeshStandardMaterial({ color: '#30353B', roughness: 0.6 })); fan.rotation.x = -Math.PI / 2; fan.position.set(x, h + 7, z); g.add(fan);
  }
  return g;
}
/** bulk-gas tank farm: tall insulated tanks with domed tops on a bunded slab */
function tankFarm() {
  const g = new THREE.Group(), white = new THREE.MeshPhysicalMaterial({ color: '#F1F2F3', roughness: 0.35, clearcoat: 0.4 });
  const slab = mesh(new THREE.BoxGeometry(56, 0.6, 30), new THREE.MeshPhysicalMaterial({ color: '#B7B9B6', roughness: 0.9 })); slab.position.y = 0.3; g.add(slab);
  for (let i = 0; i < 10; i++) { const r = i < 6 ? 2.6 : 1.6, h = i < 6 ? 22 : 14, x = -22 + (i % 6) * 8.6 + (i >= 6 ? 4 : 0), z = i < 6 ? -6 : 7;
    const t = mesh(new THREE.CylinderGeometry(r, r, h, 32), white); t.position.set(x, h / 2 + 0.6, z); g.add(t);
    const top = mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), white); top.position.set(x, h + 0.6, z); g.add(top);
    const lad = mesh(new THREE.BoxGeometry(0.5, h, 0.1), new THREE.MeshPhysicalMaterial({ color: '#8A9098', metalness: 0.8, roughness: 0.4 })); lad.position.set(x, h / 2 + 0.6, z + r + 0.1); g.add(lad); }
  return g;
}
/** a chip-fab campus (metres; scale it to the scene): two finned fab buildings with rooftop plant, an office block with a
 *  glass curtain wall, the utility plant with cooling cells, a gas tank farm, skybridges, roads, a car park, rows of trees.
 *  cars: a function returning a car model (city.js vehicles), trucks: a function returning a truck model (both optional).
 *  animate(t) drives the trucks along the front road. */
export function fabCampus({ cars = null, trucks = null } = {}) {
  const g = new THREE.Group(), movers = [];
  const gt = grassTex().clone(); gt.needsUpdate = true; gt.repeat.set(200, 200);
  const ground = mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; g.add(ground);
  const pave = new THREE.MeshStandardMaterial({ color: '#B8BAB7', roughness: 0.9 }); if (isReady('tex-concrete')) { const c = surface('tex-concrete', [60, 28]); pave.normalMap = c.normalMap; pave.roughnessMap = c.roughnessMap; }   // the texture's own colour is a painted brown
  const yard = mesh(new THREE.PlaneGeometry(720, 330), pave); yard.rotation.x = -Math.PI / 2; yard.position.set(40, 0.05, -10); g.add(yard);
  const asphalt = isReady('tex-asphalt') ? surface('tex-asphalt', [80, 2]) : new THREE.MeshStandardMaterial({ color: '#3A3D41', roughness: 0.9 });
  const road = mesh(new THREE.PlaneGeometry(1600, 16), asphalt); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.08, 175); g.add(road);
  const rt = roadTex().clone(); rt.needsUpdate = true; rt.rotation = Math.PI / 2; rt.repeat.set(1, 80);
  const marks = mesh(new THREE.PlaneGeometry(1600, 16), new THREE.MeshStandardMaterial({ map: rt, transparent: true, roughness: 0.6 })); marks.rotation.x = -Math.PI / 2; marks.position.set(0, 0.1, 175); g.add(marks);
  const fa = fabBuilding(300, 36, 150, 1); fa.position.set(-40, 0, -50); g.add(fa);
  const fb = fabBuilding(220, 32, 130, 2); fb.position.set(250, 0, -40); g.add(fb);
  const office = new THREE.Group(), ct = curtainTex().clone(); ct.needsUpdate = true; ct.repeat.set(24, 1);
  const ob = mesh(new THREE.BoxGeometry(80, 40, 36), new THREE.MeshPhysicalMaterial({ color: '#B4C7D6', metalness: 0.7, roughness: 0.04, map: ct })); ob.position.y = 20; office.add(ob);
  for (let y = 4; y < 40; y += 4) { const sp = mesh(new THREE.BoxGeometry(80.6, 0.7, 36.6), new THREE.MeshPhysicalMaterial({ color: '#E8EAEC', roughness: 0.5 })); sp.position.y = y; office.add(sp); }   // floor slabs: white bands every storey
  const oc = mesh(new THREE.BoxGeometry(82, 1.5, 38), new THREE.MeshPhysicalMaterial({ color: '#D9DCDF', roughness: 0.5 })); oc.position.y = 40.5; office.add(oc);
  office.position.set(-150, 0, 95); g.add(office);
  const cub = utilityPlant(130, 16, 46); cub.position.set(140, 0, 95); g.add(cub);
  const tanks = tankFarm(); tanks.position.set(-240, 0, -40); g.add(tanks);
  const bridgeM = new THREE.MeshPhysicalMaterial({ color: '#9FB3C4', metalness: 0.7, roughness: 0.1 });
  for (const [x, z, len, rot] of [[-120, 52, 30, 0], [120, -40, 40, Math.PI / 2], [100, 60, 22, 0]]) { const b = mesh(new THREE.BoxGeometry(8, 6, len), bridgeM); b.position.set(x, 14, z); b.rotation.y = rot; g.add(b); }
  const trunkM = new THREE.MeshStandardMaterial({ color: '#5A4632', roughness: 0.9 }), leaf = [new THREE.MeshStandardMaterial({ color: '#46713A', roughness: 0.85 }), new THREE.MeshStandardMaterial({ color: '#5A8445', roughness: 0.85 }), new THREE.MeshStandardMaterial({ color: '#3B5F31', roughness: 0.85 })];
  const crown = new THREE.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 140; i++) {   // street trees along the road, and a stand by the office: three lumps of leaves, not one ball
    const x = i < 110 ? -560 + i * 10.5 + hash(i) * 3 : -230 + hash(i * 3) * 120, z = i < 110 ? 160 - (i % 2) * 31 : 130 + hash(i * 5) * 40, s = 4 + hash(i * 2) * 2.5;
    const t = new THREE.Group(), tr = mesh(new THREE.CylinderGeometry(0.25, 0.35, s * 0.9, 6), trunkM); tr.position.y = s * 0.45; t.add(tr);
    for (let k = 0; k < 3; k++) { const c = mesh(crown, leaf[(i + k) % 3]); c.scale.set(s * (0.55 + hash(i + k) * 0.25), s * (0.5 + hash(i * k + 1) * 0.2), s * (0.55 + hash(i * 2 + k) * 0.25)); c.position.set((hash(i * 7 + k) - 0.5) * s * 0.6, s * (1.0 + k * 0.25), (hash(i * 11 + k) - 0.5) * s * 0.6); t.add(c); }
    t.position.set(x, 0, z); g.add(t);
  }
  const lot = mesh(new THREE.PlaneGeometry(140, 60), asphalt); lot.rotation.x = -Math.PI / 2; lot.position.set(-20, 0.09, 120); g.add(lot);
  if (cars) for (let i = 0; i < 44; i++) { if (hash(i * 4.4) < 0.2) continue; const c = cars(i); c.rotation.y = (i % 2 ? 0 : Math.PI); c.position.set(-82 + (i % 22) * 5.8, 0.1, 104 + Math.floor(i / 22) * 30 + (i % 2 ? 0 : 1)); g.add(c); }
  if (trucks) for (let i = 0; i < 4; i++) { const tr = trucks(i); tr.userData.lane = i; g.add(tr); movers.push(tr); }
  g.userData.animate = (t) => movers.forEach((m) => { const u = m.userData.lane, dir = u % 2 ? -1 : 1; m.position.set(dir * (-300 + ((t * 12 + u * 160) % 600)), 0.1, 175 + dir * 3.8); m.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; });
  g.userData.animate(0);
  return g;
}

// ---------- outdoors ----------
/** a hyperbolic natural-draft cooling tower (metres): ribbed concrete shell on a ring of raking legs, open at the top */
export function coolingTower(h = 150) {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 40; i++) { const y = (i / 40) * h, t = (y - h * 0.78) / h; pts.push(new THREE.Vector2(h * 0.24 * Math.sqrt(1 + (t * t) / 0.045) * 0.62, y)); }
  const conc = new THREE.MeshStandardMaterial({ color: '#C9C8C3', roughness: 0.9, side: THREE.DoubleSide });
  if (isReady('tex-concrete')) { const c = surface('tex-concrete', [24, 10]); conc.normalMap = c.normalMap; conc.roughnessMap = c.roughnessMap; }   // its colour map is a painted brown: keep only the surface relief
  const shell = mesh(new THREE.LatheGeometry(pts, 96), conc); shell.position.y = h * 0.06; g.add(shell);
  const r0 = pts[0].x; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, leg = mesh(new THREE.BoxGeometry(1.2, h * 0.07, 1.2), conc); leg.position.set(Math.cos(a) * r0, h * 0.035, Math.sin(a) * r0); leg.rotation.set(0, -a, (i % 2 ? 0.25 : -0.25)); g.add(leg); }
  return g;
}
/** a sea surface: deep blue water whose small waves come from a tiling normal map (animate(t) drifts the waves) */
export function sea(size = 400) {
  const n = TEX.sea ??= normalTex(512, 512, (x, W, H) => { const img = x.createImageData(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let v = 0; for (let k = 1; k <= 6; k++) { const a = hash(k) * 6.28, fx = Math.round(Math.cos(a) * (2 + k * 2)), fy = Math.round(Math.sin(a) * (2 + k * 2)); v += Math.sin((fx * i / W + fy * j / H) * Math.PI * 2 + hash(k * 3) * 6.28) / k; }
      const c = 128 + v * 45, q = (j * W + i) * 4; img.data[q] = img.data[q + 1] = img.data[q + 2] = c; img.data[q + 3] = 255; }
    x.putImageData(img, 0, 0); }, 2.5);
  const tex = n.clone(); tex.needsUpdate = true; tex.repeat.set(size / 9, size / 9);
  const m = mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshPhysicalMaterial({ color: '#0E3A55', roughness: 0.07, metalness: 0, normalMap: tex, normalScale: new THREE.Vector2(0.55, 0.55), clearcoat: 0.6, clearcoatRoughness: 0.12 }), false);
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.userData.animate = (t) => tex.offset.set(t * 0.012, t * 0.02); return m;
}
