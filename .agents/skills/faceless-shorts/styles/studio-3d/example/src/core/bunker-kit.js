// Cheyenne Mountain kit (2026-12-01): helpers shared by this video's scene types (cm-world.js, cm-inside.js, cm-rooms.js).
// Units are metres. Every function is a pure function of the values it is given (renders run in any frame order).
// Layout after the 1960s NORAD diagram (Commons: "Cheyenne Mountain cutaway mock-up COC.jpg") and the published sizes:
// three chambers 45 ft wide, 60.5 ft high, 588 ft long, crossed by four tunnels 32 ft wide, 56 ft high, 335 ft long
// (Lewiston Daily Sun, 1967); 15 steel buildings (12 three-storey, 3 two-storey) on 1,319 springs (Air Force Magazine 2016).
import * as THREE from 'three';
import { W, H } from './stage.js';
import { surface } from './library.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
export const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const FT = 0.3048;
/** the colour language (storyboard header): one meaning per colour */
export const COL = { hot: '#E4473B', cold: '#3FA9F5', force: '#FFD23F', signal: '#FFF3B0', hero: '#F28C28', air: '#F2F4F7', ink: '#121418', granite: '#B9AFA6', steel: '#8E979F', green: '#34D27A' };

// ---------- the complex (metres; chamber floor y = 0; north portal left -x, south portal right +x; camera side +z) ----------
const CH_W = 45 * FT, CH_H = 60.5 * FT, CH_L = 588 * FT, X_W = 32 * FT, X_H = 56 * FT, X_L = 335 * FT;
export const LAY = {
  chW: CH_W, chH: CH_H, chL: CH_L, xW: X_W, xH: X_H, xL: X_L,
  chambers: [{ id: 'A', z: 44 }, { id: 'B', z: 0 }, { id: 'C', z: -44 }],          // along x, centred at x 0
  cross: [{ id: '1', x: -66 }, { id: '2', x: -22 }, { id: '3', x: 22 }, { id: '4', x: 66 }],   // along z
  res: [{ id: 'R1', x: 132 }, { id: 'R2', x: 147 }, { id: 'R3', x: 162 }],          // reservoirs: along z, beside the grid
  resW: 10, resH: 11, resL: 74,
  plant: { x: -20, z: -84, len: 110, w: 16, h: 15 },                                 // power plant and support cavern behind C
  tunnelW: 9, tunnelH: 8,
  branch: { x: -66, z0: 51, z1: 112 },                                               // the side tunnel from the main tunnel to the grid (blast doors in it)
  doors: [{ z: 92 }, { z: 76 }],
  y0: 6,                                                                             // the stepped cutaway's floor height
  zCut: -58,                                                                         // its vertical face, behind chamber C
};
/** the main tunnel: north portal (left) to south portal (right), passing in front of the complex */
export const MAIN = new THREE.CatmullRomCurve3([V(-430, 0, 268), V(-300, 0, 172), V(-150, 0, 118), V(0, 0, 112), V(150, 0, 118), V(300, 0, 172), V(430, 0, 268)]);
/** buildings: 12 three-storey in the chambers (four each, between and beside the cross tunnels), 3 two-storey in the support cavern */
export const BUILDINGS = (() => {
  const out = [], segs = [[-86, -70], [-62, -26], [-18, 18], [26, 62]];
  for (const c of LAY.chambers) for (const [a, b] of segs) out.push({ ch: c.id, x: (a + b) / 2 + (c.id === 'B' ? 2 : 0), z: c.z, len: b - a - 6, w: CH_W - 3.2, floors: 3 });
  // the first segment is short (between the grid's end and tunnel 1): keep it, so each chamber holds four
  for (let i = 0; i < 3; i++) out.push({ ch: 'P', x: LAY.plant.x - 40 + i * 26, z: LAY.plant.z, len: 20, w: LAY.plant.w - 4, floors: 2 });
  return out;
})();

// ---------- mountain ----------
/** terrain height (m above the chamber floor); the summit stands about 700 m over the complex, the front slope meets the
 *  plain near the portals. A pure function of (x, z). */
export function fbm(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const r = (i, j) => hash(i * 57.3 + j * 131.7); return lerp(lerp(r(xi, yi), r(xi + 1, yi), u), lerp(r(xi, yi + 1), r(xi + 1, yi + 1), u), v); }
export const PLAIN = -18;
export function height(x, z) {
  // a long massif (summit ridge running north-south, a second hump to the north-west), granite ribs and gullies on top
  const m = 1052 * Math.exp(-(((z + 150) / 330) ** 2)) * Math.exp(-((x / 1150) ** 4)) + 300 * Math.exp(-(((x + 700) / 380) ** 2 + ((z + 520) / 300) ** 2)) + 260 * Math.exp(-(((x - 760) / 320) ** 2 + ((z + 600) / 320) ** 2));
  const r = fbm(x * 0.0035 + 7, z * 0.0035 + 3, 6) - 0.5, rib = Math.abs(fbm(x * 0.012 + 2, z * 0.012 + 9, 4) - 0.5);
  const centre = Math.exp(-((x / 260) ** 2 + (z / 260) ** 2));   // keep the rock over the complex at its measured depth
  const ridge = (r * 220 + (0.25 - rib) * 60 + (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 18) * (1 - 0.85 * centre);
  return Math.max(PLAIN, m - 225 + ridge * smooth(-10, 120, m - 225));
}

// ---------- materials ----------
let GRAN = null;
/** Pikes Peak granite's speckle (pink feldspar, grey quartz, black biotite flecks) as a canvas texture, seeded */
export function graniteTex() {
  if (GRAN) return GRAN; const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
  x.fillStyle = '#B9AFA8'; x.fillRect(0, 0, n, n);
  const dot = (i, col, r) => { x.fillStyle = col; x.beginPath(); x.arc(hash(i * 1.7) * n, hash(i * 3.1 + 2) * n, r, 0, Math.PI * 2); x.fill(); };
  for (let i = 0; i < 9000; i++) dot(i, ['#C9A79A', '#D9C6BC', '#A9928A'][i % 3], 2 + hash(i * 5.3) * 6);
  for (let i = 9000; i < 14000; i++) dot(i, ['#D6D4D0', '#A8A6A3'][i % 2], 1.5 + hash(i * 2.9) * 4);
  for (let i = 14000; i < 20000; i++) dot(i, '#2E2926', 0.8 + hash(i * 4.1) * 2.2);
  GRAN = new THREE.CanvasTexture(c); GRAN.wrapS = GRAN.wrapT = THREE.RepeatWrapping; GRAN.colorSpace = THREE.SRGBColorSpace; GRAN.anisotropy = 8; return GRAN;
}
/** granite: our speckle as colour, the photographed rock wall's normal and roughness maps for relief; rep = tiles per UV unit */
export function granite(rep = [1, 1], color = '#FFFFFF') {
  const m = surface('tex-rockwall', rep, { color, roughness: 0.9 }); const t = graniteTex().clone(); t.needsUpdate = true; t.repeat.set(rep[0] * 2, rep[1] * 2); m.map = t; return m;
}
export function steel(color = '#9AA3AD', rough = 0.38) { return new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: rough }); }
export function paint(color, rough = 0.6) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.1 }); }
export function glow(color, i = 1.2) { return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: 0.5 }); }
let PANEL = null;
/** the steel buildings' cladding: orange panels with seams and window bands (canvas texture, repeat per floor) */
export function panelTex() {
  if (PANEL) return PANEL; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#E98A33'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#D07526'; for (let i = 0; i < 256; i += 32) x.fillRect(i, 0, 3, 128);
  x.fillStyle = '#4A5866'; x.fillRect(0, 46, 256, 30); x.fillStyle = '#9FC3DA'; for (let i = 6; i < 256; i += 32) x.fillRect(i, 50, 22, 22);
  x.fillStyle = '#B9601C'; x.fillRect(0, 124, 256, 4);
  PANEL = new THREE.CanvasTexture(c); PANEL.wrapS = PANEL.wrapT = THREE.RepeatWrapping; PANEL.colorSpace = THREE.SRGBColorSpace; PANEL.anisotropy = 8; return PANEL;
}

// ---------- geometry ----------
/** flip a geometry inside out (winding and normals): a closed cavity whose faces look inward, so a cutaway cap reads it as a hole */
export function invert(g) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3) for (const a of [p, n, uv].filter(Boolean)) { for (let c = 0; c < a.itemSize; c++) { const t = a.array[(i + 1) * a.itemSize + c]; a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c]; a.array[(i + 2) * a.itemSize + c] = t; } }
  if (n) for (let i = 0; i < n.array.length; i++) n.array[i] *= -1;
  return g;
}
/** an arched tunnel cross-section (width w, wall height to the arch springing, total height h) as a 2D shape */
export function archShape(w, h) {
  const s = new THREE.Shape(), r = w / 2, wall = h - r; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, wall);
  s.absarc(0, wall, r, 0, Math.PI, false); s.lineTo(-r, 0); return s;
}
/** a straight arched cavity from a to b (Vector3, on the floor line), closed at both ends */
export function archBox(a, b, w, h, { segs = 24 } = {}) {
  const len = a.distanceTo(b), g = new THREE.ExtrudeGeometry(archShape(w, h), { depth: len, bevelEnabled: false, curveSegments: segs });
  g.translate(0, 0, -len / 2);   // extruded along z, centred
  const dir = b.clone().sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir);
  g.applyQuaternion(q); const mid = a.clone().add(b).multiplyScalar(0.5); g.translate(mid.x, mid.y, mid.z);
  // UVs in metres from world position (the extrude UVs stretch along the length)
  const p = g.attributes.position, uv = g.attributes.uv, n = new THREE.Vector3();
  g.computeVertexNormals(); const nn = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(nn, i); const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (Math.abs(n.y) > 0.7) uv.setXY(i, x / 8, z / 8); else if (Math.abs(n.x) > Math.abs(n.z)) uv.setXY(i, z / 8, y / 8); else uv.setXY(i, x / 8, y / 8); }
  return g;
}
/** an arched tube along a curve (the main tunnel), closed at the ends; profile w x h */
export function archTube(curve, w, h, { steps = 120, prof = 18 } = {}) {
  const r = w / 2, wall = h - r, pts = [[-r, 0], [r, 0], [r, wall]];
  for (let i = 1; i < prof; i++) { const a = (i / prof) * Math.PI; pts.push([Math.cos(a) * r, wall + Math.sin(a) * r]); }
  pts.push([-r, wall]); const n = pts.length, pos = [], uv = [], idx = [];
  const len = curve.getLength();
  for (let s = 0; s <= steps; s++) { const u = s / steps, c = curve.getPointAt(u), tng = curve.getTangentAt(u), side = V(-tng.z, 0, tng.x).normalize();
    for (let j = 0; j < n; j++) { const [px, py] = pts[j], q = c.clone().addScaledVector(side, px); q.y += py; pos.push(q.x, q.y, q.z); uv.push(u * len / 8, j / n * 4); } }
  for (let s = 0; s < steps; s++) for (let j = 0; j < n; j++) { const a = s * n + j, b = s * n + (j + 1) % n, c = (s + 1) * n + j, d = (s + 1) * n + (j + 1) % n; idx.push(a, c, b, b, c, d); }
  // end caps (fans), so the solid is closed
  for (const s of [0, steps]) { const base = pos.length / 3, c0 = curve.getPointAt(s / steps); pos.push(c0.x, c0.y + h * 0.45, c0.z); uv.push(0, 0);
    for (let j = 0; j < n; j++) { const a = s * n + j, b = s * n + (j + 1) % n; if (s === 0) idx.push(base, b, a); else idx.push(base, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** one coil spring (height h, radius r, wire t, turns n) with its end plates; base at y 0 */
export function springGeo(h = 4 * FT, r = 10 * 0.0254, t = 0.045, n = 5.5) {
  const pts = []; for (let i = 0; i <= 220; i++) { const u = i / 220, a = u * n * Math.PI * 2; pts.push(V(Math.cos(a) * r, 0.06 + u * (h - 0.12), Math.sin(a) * r)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, t, 8, false);
}
/** a three- or two-storey steel building (len along x, w along z) standing on springs; returns a group with .springs (instanced) */
export function building(b, { springs = true, springMat, bodyMat } = {}) {
  const g = new THREE.Group(), floorH = 4.0, hgt = b.floors * floorH, sh = 4 * FT;
  const tex = panelTex().clone(); tex.needsUpdate = true; tex.repeat.set(b.len / 8, b.floors);
  const mat = bodyMat || new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.25 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(b.len, hgt, b.w), mat); body.position.y = sh + 0.35 + hgt / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(b.len + 0.3, 0.35, b.w + 0.3), paint('#C46A22', 0.7)); roof.position.y = sh + 0.35 + hgt + 0.17; roof.castShadow = true; g.add(roof);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(b.len + 0.6, 0.35, b.w + 0.6), steel('#6E767E', 0.5)); deck.position.y = sh + 0.17; deck.castShadow = deck.receiveShadow = true; g.add(deck);
  if (springs) {
    const nx = Math.max(3, Math.round(b.len / 3.2)), nz = Math.max(2, Math.round(b.w / 3.4)), sg = springGeo(sh - 0.1);
    const sm = springMat || steel('#C9CED3', 0.3), inst = new THREE.InstancedMesh(sg, sm, nx * nz), m = new THREE.Matrix4(); let i = 0;
    for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) { m.makeTranslation(-b.len / 2 + 0.8 + a * (b.len - 1.6) / (nx - 1), 0, -b.w / 2 + 0.8 + c * (b.w - 1.6) / (nz - 1)); inst.setMatrixAt(i++, m); }
    inst.castShadow = true; g.add(inst); g.springs = inst;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(b.len + 0.8, 0.12, b.w + 0.8), paint('#A9A39B', 0.9)); pad.position.y = 0.06; pad.receiveShadow = true; g.add(pad);
  }
  g.body = body; g.position.set(b.x, 0, b.z); g.userData.b = b; g.top = sh + 0.35 + hgt; return g;
}

// ---------- light, sky, camera ----------
export function sunLight(scene, { at = V(0, 0, 0), dir = V(-0.55, 0.75, 0.42), span = 300, i = 3.2, color = '#FFF1DC', far = 3000, map = 4096 } = {}) {
  const s = new THREE.DirectionalLight(color, i); s.position.copy(at.clone().addScaledVector(dir.clone().normalize(), far * 0.45)); s.target.position.copy(at); s.castShadow = true; s.shadow.mapSize.set(map, map);
  Object.assign(s.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 10, far }); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.8; scene.add(s, s.target); return s;
}
export function sky(scene, E, name = 'hdri-sky-clear', { bg = 1.5, env = 1.0 } = {}) { const e = E.envs?.[name] || E.envMap; scene.environment = e; scene.background = e; scene.environmentIntensity = env; scene.backgroundIntensity = bg; }
export const camera = (fov = 30, near = 0.5, far = 6000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
/** camera path: keys [[k, [x, y, z], [tx, ty, tz], fov?], ...] eased (smoothstep per leg) over shot progress k; returns the focus distance */
export function path(cam, keys, k) {
  let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= k) i++;
  const A = keys[i], B = keys[Math.min(i + 1, keys.length - 1)], u = B[0] > A[0] ? ease(clamp((k - A[0]) / (B[0] - A[0]))) : 1;
  const L = (a, b) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)], p = L(A[1], B[1]), t = L(A[2], B[2]);
  cam.position.set(...p); cam.lookAt(...t); if (A[3] || B[3]) { cam.fov = lerp(A[3] || cam.fov, B[3] || A[3], u); cam.updateProjectionMatrix(); }
  cam.updateMatrixWorld(true); return Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]);
}
/** handheld drift (m) added to a camera, a pure function of t */
export function shake(cam, t, a) { if (a <= 0) return; cam.position.x += (Math.sin(t * 7.3) + 0.5 * Math.sin(t * 17.9 + 1)) * a; cam.position.y += (Math.sin(t * 6.1 + 2) + 0.4 * Math.sin(t * 21.3)) * a; cam.updateMatrixWorld(true); }
export function project(v, cam) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z < 1 && p.z > -1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05]; }

// ---------- 2D overlays (kept above the wide captions at y ~975 and clear of the watermark corner) ----------
/** where overlays may sit: clear of the chapter label and watermark at the top and of the captions (y ~975 in 16:9,
 *  ~1430 in a 9:16 Short) */
export const SAFE = { get top() { return H > W ? 300 : 150; }, get bottom() { return H > W ? 1250 : 880; }, left: 70, right: () => W - 70 };
export function pill(ctx, text, x, y, size, bg = 'rgba(8,10,14,0.82)', fg = '#FFFFFF', k = 1) {
  if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.font = `900 ${size}px Inter`; ctx.letterSpacing = '2px';
  const w = ctx.measureText(text).width + size * 1.2, h = size * 1.7; x = Math.min(W - w / 2 - SAFE.left, Math.max(w / 2 + SAFE.left, x)); y = Math.min(SAFE.bottom - h / 2, Math.max(SAFE.top + h / 2, y));
  ctx.translate(x, y + (1 - ease(clamp(k))) * 16); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = bg; ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 2); ctx.restore(); ctx.letterSpacing = '0px';
  return [x, y, w, h];
}
/** a part label: a pill beside the part with a thin leader line ending in a dot on the part (film-grammar §2.7) */
export function label(ctx, text, at, k, { dx = 0, dy = -150, color = COL.force, fg = COL.ink, size = 34 } = {}) {
  if (k <= 0 || !at || !at[2]) return; const [px, py] = at; let lx = px + dx, ly = py + dy;
  ly = Math.min(SAFE.bottom - 40, Math.max(SAFE.top + 30, ly)); lx = Math.min(W - 200, Math.max(200, lx));
  const e = ease(clamp(k * 1.6)); ctx.save(); ctx.globalAlpha = clamp(k * 2.5); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(lerp(px, lx, e), lerp(py, ly, e)); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  if (k > 0.25) pill(ctx, text, lx, ly, size, color, fg, (k - 0.25) / 0.75);
}
function countUp(text, k) {
  if (k >= 1) return text; const m = /^([^\d]*)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(text); if (!m) return text;
  const raw = m[2].replace(/,/g, ''), dec = (raw.split('.')[1] || '').length, v = parseFloat(raw) * ease(clamp(k));
  return m[1] + (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + m[3];
}
/** one big readout (counts up), top centre unless placed */
export function bigNumber(ctx, text, sub, x, y, k, size = 132) {
  if (k <= 0) return; const s = 0.85 + 0.15 * ease(clamp(k * 1.5)); ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = clamp(k * 3);
  const t = countUp(text, k * 1.4); ctx.font = `900 ${size}px Inter`; const fit = Math.min(1, (W * 0.7) / ctx.measureText(t).width); size *= fit;
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.14; ctx.strokeStyle = 'rgba(5,6,9,0.85)'; ctx.strokeText(t, 0, 0); ctx.fillStyle = COL.force; ctx.fillText(t, 0, 0);
  if (sub) { ctx.font = '800 38px Inter'; ctx.lineWidth = 9; ctx.strokeText(sub, 0, size * 0.72); ctx.fillStyle = '#FFFFFF'; ctx.fillText(sub, 0, size * 0.72); }
  ctx.restore();
}
export function stamp(ctx, text, x, y, k, color = COL.green) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(-0.1); const s = 1 + 0.5 * (1 - ease(clamp(k * 2))); ctx.scale(s, s); ctx.globalAlpha = clamp(k * 3);
  ctx.font = '900 84px Inter'; const w = ctx.measureText(text).width + 80; ctx.lineWidth = 12; ctx.strokeStyle = color; ctx.beginPath(); ctx.roundRect(-w / 2, -72, w, 144, 16); ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 6); ctx.restore();
}
/** a dimension line between two screen points, with ticks and a label */
export function dim(ctx, a, b, text, k, color = COL.force) {
  if (k <= 0 || !a || !b) return; const e = ease(clamp(k)); ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ax = lerp(mx, a[0], e), ay = lerp(my, a[1], e), bx = lerp(mx, b[0], e), by = lerp(my, b[1], e);
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  const ang = Math.atan2(by - ay, bx - ax); for (const [px, py] of [[ax, ay], [bx, by]]) { ctx.save(); ctx.translate(px, py); ctx.rotate(ang + Math.PI / 2); ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.stroke(); ctx.restore(); }
  ctx.restore(); if (text) pill(ctx, text, mx + (Math.abs(by - ay) > Math.abs(bx - ax) ? 110 : 0), my - (Math.abs(by - ay) > Math.abs(bx - ax) ? 0 : 50), 36, color, COL.ink, k);
}
/** "3D ILLUSTRATION" tag under the watermark, top right */
export function tag(ctx, text = '3D ILLUSTRATION') { ctx.save(); ctx.font = '800 22px Inter'; ctx.letterSpacing = '2px'; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.78)'; ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 6; ctx.fillText(text, W - 40, 112); ctx.restore(); ctx.letterSpacing = '0px'; }
/** a kicker line at the top centre */
export function kicker(ctx, text, k) { if (text) pill(ctx, String(text).toUpperCase(), W / 2, H > W ? 330 : 190, 30, 'rgba(8,10,14,0.8)', '#FFFFFF', k); }

let PUFF = null;
export function puffTex() { if (PUFF) return PUFF; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); PUFF = new THREE.CanvasTexture(c); return PUFF; }
/** n soft points; set positions every frame (pure function of t) */
export function particles(n, { color = '#FFFFFF', size = 2, opacity = 0.6, additive = false } = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.PointsMaterial({ color, size, map: puffTex(), transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}
/** an arrow mesh (shaft + head) along +y, length 1, coloured; scale.y sets the length */
export function arrowMesh(color, r = 0.12) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8, roughness: 0.4 });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.75, 12), m); s.position.y = 0.375; const h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.4, 0.25, 16), m); h.position.y = 0.875; g.add(s, h); g.mat = m; return g;
}
export function aim(a, from, dir, len) { a.position.copy(from); a.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); a.scale.set(1, len, 1); }
