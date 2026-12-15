// Cheyenne Mountain, the one world (2026-12-01): the mountain in metres with the complex inside it, and two scene types.
//   peak  { view, stage: rock|dug|built, label, marks, dim, big, stamp, on, mode, rise }   the mountain from outside or cut open
//         (mode overrides the view's cut; rise: when the first building starts rising in the build view, default 0.6 s)
//   plan  { show, on, from }                                                   the complex as an x-ray inside a ghosted mountain (from: where the blast front starts, 0..1 along the tunnel)
// Cavities (chambers, cross tunnels, reservoirs, the main tunnel...) are closed solids turned inside out, so the engine's
// cutaway (world.js) caps the rock and shows each cavity as a hole; where two cavities meet, each one's walls inside the
// other are discarded in the shader (cavity junctions), and the terrain is discarded inside them (the portals).
// Each scene returns { scene, cam, update(lt, t, d) → look, overlay(ctx, lt, d, t) } like the engine's scenes3d.js.
import * as THREE from 'three';
import { W, H } from './stage.js';
import { cutaway } from './world.js';
import { surface } from './library.js';
import { clamp, lerp, ease, smooth, V, hash, FT, COL, LAY, MAIN, BUILDINGS, height, PLAIN, fbm, granite, steel, paint, glow, invert, archBox, building,
  sunLight, sky, camera, path, shake, project, pill, label, bigNumber, stamp, dim, tag, kicker, particles, arrowMesh, aim } from './bunker-kit.js';

/** the two portals (north, south), where the main tunnel meets the slope */
export const MAIN_PORTALS = [MAIN.points[0], MAIN.points[MAIN.points.length - 1]];
let E_ = null;
export const useWorldEngine = (E) => { E_ = E; };

// ---------- cavities ----------
/** every cavity as { id, group, o (floor start), dir (unit, horizontal), len, hw, wall (wall height below the arch) } */
export const CAVS = (() => {
  const out = [], add = (id, group, a, b, hw, top) => { const d = b.clone().sub(a), len = d.length(); d.normalize(); out.push({ id, group, o: a, dir: d, len, hw, wall: top - hw, top }); };
  for (const c of LAY.chambers) add(`ch${c.id}`, 'chamber', V(-LAY.chL / 2, 0, c.z), V(LAY.chL / 2, 0, c.z), LAY.chW / 2, LAY.chH);
  for (const c of LAY.cross) add(`x${c.id}`, 'cross', V(c.x, 0, c.id === '2' ? LAY.plant.z - 2 : -LAY.xL / 2), V(c.x, 0, LAY.xL / 2), LAY.xW / 2, LAY.xH);
  add('branch', 'branch', V(LAY.branch.x, 0, LAY.branch.z0 - 2), V(LAY.branch.x, 0, LAY.branch.z1 + 3), LAY.tunnelW / 2, LAY.tunnelH);
  const pts = MAIN.points.map((p) => p.clone()); const ext = (a, b) => a.clone().add(a.clone().sub(b).normalize().multiplyScalar(30));
  pts[0] = ext(pts[0], pts[1]); pts[pts.length - 1] = ext(pts[pts.length - 1], pts[pts.length - 2]);
  for (let i = 0; i < pts.length - 1; i++) add(`main${i}`, 'main', pts[i], pts[i + 1], LAY.tunnelW / 2, LAY.tunnelH);
  for (const r of LAY.res) add(r.id, 'reservoir', V(r.x, 0, -36), V(r.x, 0, 38), LAY.resW / 2, LAY.resH);
  add('resx', 'cross', V(LAY.chL / 2 - 2, 0, -40), V(LAY.res[2].x + 6, 0, -40), 4, 8);
  add('plant', 'plant', V(LAY.plant.x - LAY.plant.len / 2, 0, LAY.plant.z), V(LAY.plant.x + LAY.plant.len / 2, 0, LAY.plant.z), LAY.plant.w / 2, LAY.plant.h);
  return out;
})();
const NCAV = CAVS.length;
const CAV_GLSL = `uniform vec4 uCavA[${NCAV}]; uniform vec4 uCavB[${NCAV}]; varying vec3 vCavW;
bool inCav(vec3 p, int i, float e){ vec3 q = p - uCavA[i].xyz; float al = q.x * uCavB[i].x + q.z * uCavB[i].y, ac = -q.x * uCavB[i].y + q.z * uCavB[i].x;
  if (al < e || al > uCavA[i].w - e || abs(ac) > uCavB[i].z - e || q.y < e) return false;
  return q.y < uCavB[i].w || length(vec2(ac, q.y - uCavB[i].w)) < uCavB[i].z - e; }`;
const CAV_U = { A: { value: CAVS.map((c) => new THREE.Vector4(c.o.x, c.o.y, c.o.z, c.len)) }, B: { value: CAVS.map((c) => new THREE.Vector4(c.dir.x, c.dir.z, c.hw, c.wall)) } };
/** discard this material's fragments inside any cavity other than `self` (-1: inside any) */
function patchCav(mat, self) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r); sh.uniforms.uCavA = CAV_U.A; sh.uniforms.uCavB = CAV_U.B;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCavW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCavW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${CAV_GLSL}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nfor (int i = 0; i < ${NCAV}; i++) { if (i != ${self} && inCav(vCavW, i, 0.03)) discard; }`);
  };
  mat.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|cav${self}`;
  mat.needsUpdate = true;
}
const cavGeo = (c) => archBox(c.o, c.o.clone().addScaledVector(c.dir, c.len), c.hw * 2, c.top);

// ---------- terrain ----------
/** the mountain as one closed solid: height field on top, skirts and a bottom, vertex colours (forest, rock, granite) */
function terrainGeo({ x0 = -1500, x1 = 1500, z0 = -1400, z1 = 700, n = 260, m = 200 } = {}) {
  const pos = [], col = [], uv = [], idx = [], c = new THREE.Color(), forest = new THREE.Color('#2F3F26'), rock = new THREE.Color('#7E6A5E'), grass = new THREE.Color('#8C8B5E'), dry = new THREE.Color('#B4A27E');
  const hgt = (x, z) => height(x, z);
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n), z = lerp(z0, z1, j / m), y = hgt(x, z); pos.push(x, y, z); uv.push(x / 40, z / 40);
    const sl = Math.hypot(hgt(x + 4, z) - hgt(x - 4, z), hgt(x, z + 4) - hgt(x, z - 4)) / 8, nn = hash(i * 13.1 + j * 7.7);
    if (y <= PLAIN + 0.5) c.copy(grass).lerp(dry, nn * 0.5); else c.copy(forest).lerp(rock, clamp(smooth(2.6, 4.0, sl) * 0.8 + smooth(820, 1000, y) * 0.5 + (nn - 0.5) * 0.3));
    col.push(c.r, c.g, c.b);
  }
  const row = n + 1; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * row + i, b = a + 1, d = a + row, e = d + 1; idx.push(a, d, b, b, d, e); }
  // skirts down to the base and a bottom, so the solid is closed for the cutaway cap
  const base = -160, pushV = (x, y, z) => { pos.push(x, y, z); col.push(0.55, 0.5, 0.46); uv.push(0, 0); return pos.length / 3 - 1; };
  const edge = (list) => { for (let k = 0; k < list.length - 1; k++) { const a = list[k], b = list[k + 1], A = pos.slice(a * 3, a * 3 + 3), B = pos.slice(b * 3, b * 3 + 3);
    const a2 = pushV(A[0], base, A[2]), b2 = pushV(B[0], base, B[2]); idx.push(a, a2, b, b, a2, b2); } };
  const top = [], right = [], bot = [], left = []; for (let i = 0; i <= n; i++) { top.push(i); bot.push(m * row + (n - i)); } for (let j = 0; j <= m; j++) { right.push(j * row + n); left.push((m - j) * row); }
  edge(top.reverse()); edge(right.reverse()); edge(bot.reverse()); edge(left.reverse());
  const q = [pushV(x0, base, z0), pushV(x1, base, z0), pushV(x1, base, z1), pushV(x0, base, z1)]; idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
let TGEO = null; const tGeo = () => (TGEO ??= terrainGeo());
const TX = [-1500, 1500], TZ = [-1400, 700];
/** the plain around the terrain block (four strips, so no plane runs through the mountain's solid) */
function plainRing() {
  const g = new THREE.Group(), m = paint('#7E8459', 1), y = PLAIN - 0.4, R = 12000;
  for (const [x0, x1, z0, z1] of [[-R, R, TZ[1], R], [-R, R, -R, TZ[0]], [-R, TX[0], TZ[0], TZ[1]], [TX[1], R, TZ[0], TZ[1]]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m); p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); p.receiveShadow = true; g.add(p); }
  return g;
}
/** the forest on the slopes: instanced conifers (Cheyenne Mountain's slopes are wooded), placed by a seeded hash */
let FOREST = null;
function forest() {
  if (!FOREST) { const pts = []; for (let i = 0; i < 26000 && pts.length < 9000; i++) { const x = lerp(TX[0] + 40, TX[1] - 40, hash(i * 1.37)), z = lerp(TZ[0] + 40, TZ[1] - 40, hash(i * 2.91 + 5)), y = height(x, z);
      const sl = Math.hypot(height(x + 5, z) - height(x - 5, z), height(x, z + 5) - height(x, z - 5)) / 10; if (y > PLAIN + 4 && y < 950 && sl < 2.8 && hash(i * 9.1) > 0.1) pts.push([x, y, z, 0.7 + hash(i * 3.3) * 0.7]); }
    FOREST = pts; }
  const g = new THREE.Group(), cone = new THREE.ConeGeometry(3.2, 13, 7); cone.translate(0, 9, 0); const trunk = new THREE.CylinderGeometry(0.5, 0.6, 4, 5); trunk.translate(0, 2, 0);
  const a = new THREE.InstancedMesh(cone, paint('#34452E', 0.95), FOREST.length), b = new THREE.InstancedMesh(trunk, paint('#4B3A2C', 1), FOREST.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  FOREST.forEach(([x, y, z, s], i) => { m.compose(V(x, y - 0.5, z), q, V(s, s, s)); a.setMatrixAt(i, m); b.setMatrixAt(i, m); c.setHSL(0.27 + hash(i * 4.4) * 0.06, 0.32, 0.2 + hash(i * 6.6) * 0.08); a.setColorAt(i, c); });
  a.castShadow = true; g.add(a, b); return g;
}
/** the Front Range behind: a wide, coarse ridge line of peaks beyond the mountain (scenery only, never cut) */
let RANGE = null;
function range() {
  if (!RANGE) { const nx = 160, nz = 40, pos = [], idx = [], col = [], c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-9000, 9000, i / nx), z = lerp(-1500, -9000, j / nz), d = (j / nz);
      const y = Math.max(PLAIN, (700 + 600 * fbm(x * 0.0006 + 3, z * 0.0006, 5)) * Math.sin(Math.PI * Math.min(1, d * 1.6)) * (0.6 + 0.4 * fbm(x * 0.002, z * 0.002, 3)) - 120);
      pos.push(x, y, z); c.set(y > 900 ? '#8F8279' : '#3C4A33').lerp(new THREE.Color('#7D8DA0'), d * 0.5); col.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, dd = cc + 1; idx.push(a, cc, b, b, cc, dd); }
    RANGE = new THREE.BufferGeometry(); RANGE.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); RANGE.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); RANGE.setIndex(idx); RANGE.computeVertexNormals(); }
  return new THREE.Mesh(RANGE, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
}
/** Colorado Springs out on the plain: low blocks and streets far toward the camera side, for scale in the wide shots */
function town() {
  const n = 1600, box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0); const inst = new THREE.InstancedMesh(box, paint('#D8D3CA', 0.8), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const x = lerp(-3500, 3500, hash(i * 3.17)), z = lerp(1100, 4200, hash(i * 7.31)), s = 8 + hash(i * 1.9) * 14, h = 5 + hash(i * 5.3) ** 3 * 40;
    m.compose(V(Math.round(x / 40) * 40, PLAIN - 0.4, Math.round(z / 40) * 40), q, V(s * 1.6, h, s)); inst.setMatrixAt(i, m); c.setHSL(0.08, 0.1, 0.62 + hash(i * 2.2) * 0.25); inst.setColorAt(i, c); }
  inst.castShadow = false; inst.receiveShadow = true; return inst;
}

/** the portal facades: a concrete arch hood where each end of the main tunnel meets the slope */
function portal(at, toward) {
  const g = new THREE.Group(), m = paint('#CFC9BE', 0.85), d = toward.clone().normalize(), w = LAY.tunnelW, h = LAY.tunnelH;
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(w / 2 + 1.2, w / 2 + 1.2, 16, 32, 1, true, -Math.PI / 2, Math.PI), m); hood.material = m.clone(); hood.material.side = THREE.DoubleSide;
  hood.rotation.x = Math.PI / 2; hood.position.set(0, h - w / 2, 0); g.add(hood);
  for (const s of [-1, 1]) { const wall = new THREE.Mesh(new THREE.BoxGeometry(1.2, h - w / 2, 16), m); wall.position.set(s * (w / 2 + 0.6), (h - w / 2) / 2, 0); g.add(wall); }
  const road = new THREE.Mesh(new THREE.BoxGeometry(w + 4, 0.3, 60), paint('#5D5F61', 0.9)); road.position.set(0, -0.1, 30); g.add(road);
  g.position.copy(at); g.rotation.y = Math.atan2(d.x, d.z); g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return g;
}

// ---------- the world ----------
const SKY_OF = { night: 'hdri-sky-dusk', plain3: 'hdri-sky-sunset', plain4: 'hdri-sky-sunset', plain: 'hdri-sky-day' };
/** the mountain world at a stage; mode: closed | front (slice in front of chamber A) | step (stepped cut over the grid) | slice0 (through chamber B) */
export function world(p, mode) {
  const scene = new THREE.Scene(), night = p.view === 'night';
  sky(scene, E_, SKY_OF[p.view] || 'hdri-sky-clear', { bg: night ? 0.9 : 1.45, env: night ? 0.35 : 1.0 });
  scene.fog = new THREE.Fog(night ? '#2A3346' : '#C9D6E2', 3500, 11000);
  const sun = sunLight(scene, { span: 260, i: night ? 0.5 : 3.1, color: p.view === 'plain' ? '#FFD9B0' : '#FFF1DC' });
  const fill = new THREE.HemisphereLight('#E8F0FF', '#6B5E52', night ? 0.25 : 0.55); scene.add(fill);
  const tmat = granite([24, 24], '#FFFFFF'); tmat.map = null; tmat.color.set('#FFFFFF'); tmat.vertexColors = true; tmat.roughness = 0.95; patchCav(tmat, -1);
  const ter = new THREE.Mesh(tGeo(), tmat); ter.receiveShadow = true; ter.castShadow = true; scene.add(ter);
  const extras = [plainRing(), forest(), town(), range()]; for (const o of extras) scene.add(o);
  const w = { scene, sun, ter, cavs: [], buildings: [], parts: {}, clipOnly: [extras[1]], clipped: [] };
  for (const [a, b] of [[MAIN.points[0], MAIN.points[1]], [MAIN.points[6], MAIN.points[5]]]) { const pt = portal(a.clone(), a.clone().sub(b)); scene.add(pt); w.clipOnly.push(pt); }
  if (p.stage !== 'rock') {
    const rockIn = granite([1, 1], '#E2D6CE');
    CAVS.forEach((c, i) => {
      const m = c.group === 'reservoir' ? granite([1, 1], '#BDB0A6') : rockIn.clone(); patchCav(m, i);
      const mesh = new THREE.Mesh(invert(cavGeo(c)), m); mesh.receiveShadow = true; mesh.castShadow = true; mesh.userData.cav = c; scene.add(mesh); w.cavs.push(mesh);
    });
    // water in the reservoirs (below the stepped cut's floor, so it shows as a filled basin when the rock is cut away)
    const water = new THREE.MeshStandardMaterial({ color: '#2C7DB4', roughness: 0.12, metalness: 0.1, emissive: '#0E3A5A', emissiveIntensity: 0.3 });
    w.water = LAY.res.map((r) => { const m = new THREE.Mesh(new THREE.BoxGeometry(LAY.resW - 0.4, 4.6, 72), water); m.position.set(r.x, 2.3, 1); scene.add(m); return m; });
    w.waterMat = water;
    // the blast doors in the side tunnel (simple discs here; the door scene has the full model)
    const dm = steel('#8D959C', 0.35); w.doors = LAY.doors.map((d) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 1.07, 40), dm); m.rotation.x = Math.PI / 2; m.position.set(LAY.branch.x, 3.6, d.z); scene.add(m); return m; });
    w.doorMat = dm;
    // six generators in the plant cavern
    const gm = paint('#6F8A6A', 0.5); w.gens = [...Array(6)].map((_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(7, 3.6, 3.2), gm); m.position.set(LAY.plant.x + 10 + i * 8.5, 1.8, LAY.plant.z + 3); m.castShadow = true; scene.add(m); return m; });
    w.genMat = gm; w.clipOnly.push(...w.doors, ...w.gens);
  }
  if (p.stage === 'built') {
    const sm = steel('#D5DADF', 0.28); sm.emissive = new THREE.Color(COL.force); sm.emissiveIntensity = 0;
    for (const b of BUILDINGS) { const g = building(b, { springMat: sm }); scene.add(g); w.buildings.push(g); }
    w.springMat = sm;
  }
  // cut modes
  if (mode !== 'closed' && p.stage !== 'rock' || mode === 'granite') {
    const box = mode === 'step' ? { x: [-300, 300], y: [LAY.y0, 4000], z: [LAY.zCut, 900] } : mode === 'front' ? { x: [-3000, 3000], y: [PLAIN + 0.3, 4000], z: [LAY.chambers[0].z + 5.6, 900] }
      : mode === 'granite' ? { x: [-3000, 3000], y: [PLAIN + 0.3, 4000], z: [-150, 900] } : { x: [-3000, 3000], y: [PLAIN + 0.3, 4000], z: [0.05, 900] };
    const cut = cutaway(E_.renderer, { box });
    cut.add(ter, { cap: '#C9B9AC', grain: 0.14 });
    for (const m of w.cavs) cut.add(m, { cap: '#C9B9AC', grain: 0.14 });
    if (w.water) for (const m of w.water) cut.add(m, { cap: '#2C7DB4', grain: 0.02 });
    // the caps of the cavities also skip each other's volumes
    w.cavs.forEach((m, i) => m.traverse((o) => { if (o.userData.isCap) patchCav(o.material, i); }));
    ter.traverse((o) => { if (o.userData.isCap) patchCav(o.material, -1); });
    // things that are sliced without a cap (trees, portal hoods, doors and engines inside the removed rock)
    for (const o of w.clipOnly) o.traverse((m) => { if (m.isMesh) for (const mat of [].concat(m.material)) { mat.clippingPlanes = cut.planes; mat.clipIntersection = true; } });
    w.cut = cut;
    // the section faces: lit granite (the photographed rock's maps) where the cut crosses the solid, cavities discarded
    for (const f of sectionFaces(mode, box)) { scene.add(f); }
  }
  return w;
}
/** the cut's visible faces as real, lit surfaces: a vertical face along the terrain profile at the cut's z, and (stepped
 *  cut) the floor at y0 wherever the mountain stands above it */
function sectionFaces(mode, box) {
  const out = [], zc = box.z[0] - 0.04, m = granite([1 / 9, 1 / 9], '#F2E6DE'); m.roughness = 0.9; patchCav(m, -1); m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
  const ylo = Math.max(box.y[0], -150), xs = [];
  for (let x = Math.max(-1500, box.x[0]); x <= Math.min(1500, box.x[1]); x += 6) xs.push(x);
  const sh = new THREE.Shape(); sh.moveTo(xs[0], ylo); for (const x of xs) sh.lineTo(x, Math.max(ylo, height(x, zc))); sh.lineTo(xs[xs.length - 1], ylo); sh.lineTo(xs[0], ylo);
  const face = new THREE.Mesh(new THREE.ShapeGeometry(sh, 1), m); face.position.z = zc; face.receiveShadow = true; out.push(face);
  {   // the floor: a fine grid at y0, kept only where the terrain rises above it (alpha test on a per-vertex flag)
    const nx = 500, nz = 200, x0 = -1500, x1 = 1500, z0 = zc, z1 = 700, pos = [], uv = [], keep = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); pos.push(x, box.y[0] + 0.04, z); uv.push(x / 9, z / 9); keep.push(height(x, z) > box.y[0] + 0.2 && x > box.x[0] && x < box.x[1] ? 1 : 0); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('keep', new THREE.Float32BufferAttribute(keep, 1)); g.setIndex(idx); g.computeVertexNormals();
    const fm = m.clone(); fm.map = m.map; fm.normalMap = m.normalMap; patchCav(fm, -1);
    const prev = fm.onBeforeCompile; fm.onBeforeCompile = (sh2, r) => { prev?.call(fm, sh2, r);
      sh2.vertexShader = sh2.vertexShader.replace('#include <common>', '#include <common>\nattribute float keep; varying float vKeep;').replace('#include <project_vertex>', '#include <project_vertex>\nvKeep = keep;');
      sh2.fragmentShader = sh2.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKeep;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vKeep < 0.5) discard;'); };
    const prevKey = fm.customProgramCacheKey.bind(fm); fm.customProgramCacheKey = () => `${prevKey()}|keep`;
    const floor = new THREE.Mesh(g, fm); floor.receiveShadow = true; out.push(floor);
  }
  return out;
}
/** a part's anchor for labels (world point) */
export function anchor(part) {
  const bA = BUILDINGS.find((b) => b.ch === 'A' && b.x > -50 && b.x < -30);
  return { springs: V(bA.x - bA.len / 2 + 0.8, 0.7, bA.z + bA.w / 2 - 0.8), buildings: V(bA.x, 13, bA.z), reservoirs: V(LAY.res[1].x, 5, 0), power: V(LAY.plant.x + 30, 4, LAY.plant.z),
    air: V(300, 5, 138), doors: V(LAY.branch.x, 6, LAY.doors[0].z), rock: V(-220, 360, LAY.zCut), chambers: V(0, 3, 0), tunnel: V(0, 4, 112) }[part] || V(0, 0, 0);
}

// ---------- peak: the mountain from outside, opening, and in section ----------
const PEAK = {   // view: [mode, camera keys [k, pos, target, fov]]
  hook: ['front', [[0, [-14, 3.2, 70], [-40, 2.2, 47], 38], [1, [-24, 1.7, 61], [-44, 1.2, 48], 40]]],
  systems: ['step', [[0, [210, 150, 230], [40, 0, -15], 32], [1, [110, 140, 270], [40, 0, -15], 32]]],
  plain: ['closed', [[0, [300, 30, 3600], [0, 330, -150], 28], [1, [250, 260, 3200], [0, 360, -150], 28]]],
  plain2: ['closed', [[0, [-250, 200, 1500], [-300, 300, 150], 30], [1, [-100, 300, 3400], [0, 360, -150], 30]]],
  plain3: ['closed', [[0, [-1900, 420, 3000], [0, 330, -150], 30], [1, [-700, 420, 3400], [0, 330, -150], 30]]],
  plain4: ['closed', [[0, [-700, 420, 3400], [0, 330, -150], 30], [1, [300, 420, 3500], [0, 330, -150], 30]]],
  granite: ['granite', [[0, [1500, 900, 2600], [0, 300, -150], 30], [1, [900, 700, 2400], [0, 300, -150], 30]]],
  shield: ['closed', [[0, [0, 900, 3300], [0, 420, -150], 30], [1, [0, 800, 2700], [0, 460, -150], 30]]],
  depth: ['slice0', [[0, [-30, 40, 260], [0, 15, 0], 34], [1, [-100, 330, 2300], [0, 320, 0], 30]]],
  eiffel: ['slice0', [[0, [-100, 330, 2300], [60, 320, 0], 30], [1, [-60, 330, 2050], [80, 320, 0], 30]]],
  top: ['step', [[0, [0, 520, 300], [0, 0, 0], 30], [1, [0, 260, 200], [0, 0, 0], 32]]],
  shock: ['slice0', [[0, [0, 330, 2300], [0, 320, 0], 30], [1, [0, 260, 1800], [0, 260, 0], 30]]],
  shock2: ['slice0', [[0, [0, 220, 1200], [0, 150, 0], 30], [1, [10, 50, 330], [0, 15, 0], 34]]],
  build: ['step', [[0, [-200, 170, 260], [0, 0, 0], 32], [0.75, [190, 300, 560], [0, 60, -40], 32], [1, [300, 420, 760], [0, 140, -60], 34]]],
  portal: ['closed', [[0, [-560, 40, 400], [-430, 6, 268], 32], [1, [-500, 14, 345], [-430, 5, 268], 34]]],
  sealed: ['step', [[0, [-220, 200, 300], [-20, 0, 20], 32], [1, [-100, 170, 330], [-40, 0, 40], 32]]],
  pulse: ['step', [[0, [500, 520, 1100], [0, 120, -50], 30], [1, [300, 460, 1150], [0, 120, -50], 30]]],
  pulse2: ['step', [[0, [190, 160, 250], [30, 5, -15], 32], [1, [120, 130, 240], [30, 5, -15], 32]]],
  pulse3: ['step', [[0, [90, 150, 250], [30, 5, -15], 32], [1, [260, 420, 900], [0, 100, -80], 30]]],
  pulse4: ['step', [[0, [-420, 480, 1000], [0, 100, -50], 30], [1, [-220, 440, 1100], [0, 100, -50], 30]]],
  cables: ['step', [[0, [190, 150, 280], [10, 0, 40], 32], [1, [280, 210, 400], [10, 0, 60], 32]]],
  whole: ['step', [[0, [40, 120, 220], [0, 4, 0], 32], [1, [300, 640, 1500], [0, 150, -100], 30]]],
  recap: ['step', [[0, [220, 160, 250], [40, 0, -15], 32], [1, [120, 150, 280], [40, 0, -15], 32]]],
  recap2: ['step', [[0, [120, 150, 280], [40, 0, -15], 32], [1, [-150, 150, 260], [0, 0, 20], 32]]],
  night: ['step', [[0, [300, 420, 900], [0, 60, -50], 30], [1, [180, 300, 640], [0, 30, -50], 30]]],
  outro: ['front', [[0, [46, 20, 118], [-22, 6, 44], 34], [0.35, [120, 90, 420], [-10, 40, 44], 32], [1, [400, 700, 2800], [0, 300, -150], 28]]],
};
export function peak(p, at) {
  const [mode0, keys] = PEAK[p.view] || PEAK.whole, mode = p.mode || mode0, w = world(p, mode), { scene } = w, cam = camera(30, 0.5, 9000);
  // shock rings in the slice face (shock views) and the blast flash on the summit
  const top = V(0, height(0, 0), 0.4), ringN = 3, rings = [];
  if (p.view === 'shock' || p.view === 'shock2') for (let i = 0; i < ringN; i++) {
    const g = new THREE.BufferGeometry(), seg = 220; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((seg + 1) * 2 * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array((seg + 1) * 2 * 4), 4));
    const idx = []; for (let s = 0; s < seg; s++) { const a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); rings.push({ m, seg });
  }
  const flash = new THREE.PointLight('#FFB070', 0, 3000, 1.2); flash.position.set(0, height(0, 0) + 60, 40); scene.add(flash);
  // the blast, heat and radiation arrows for "shield"
  const arrows = p.view === 'shield' ? [0, 1, 2].map((i) => { const a = arrowMesh([COL.hot, '#FF8A3D', COL.force][i], 6); scene.add(a); return a; }) : [];
  // EMP sheet (pulse views): a glowing plane that sweeps down; the cut volume stays clear of it (the rock keeps it out)
  let sheet = null; if (/^pulse/.test(p.view)) { const m = new THREE.MeshBasicMaterial({ color: COL.signal, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    if (w.cut) { m.clippingPlanes = w.cut.planes; m.clipIntersection = true; } sheet = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000, 1, 1), m); sheet.rotation.x = -Math.PI / 2; scene.add(sheet); }
  // data lines (cables view): dashes along the main tunnel out of both portals
  const dashes = p.view === 'cables' ? particles(260, { color: COL.signal, size: 6, opacity: 0.95, additive: true }) : null; if (dashes) scene.add(dashes);
  const winMat = (on) => { for (const b of w.buildings) { b.body.material.emissive = new THREE.Color('#FFD9A0'); b.body.material.emissiveIntensity = on; } };
  const marks = p.marks || [], lab = p.label;
  return { scene, cam,
    overlay: (ctx, lt, d) => {
      tag(ctx);
      if (lab) { const k = clamp((lt - at(lab.on)) / 0.4); label(ctx, lab.text, project(anchor(lab.part), cam), k, { dx: 160, dy: -170 }); }
      for (const [i, mk] of marks.entries()) { const t0 = at(mk.on), t1 = i + 1 < marks.length ? at(marks[i + 1].on) : d, k = clamp((lt - t0) / 0.35) * clamp((t1 - lt + 0.1) / 0.3);
        const name = { reservoirs: 'WATER RESERVOIRS', power: 'POWER PLANT', air: 'AIR INTAKE', springs: 'SPRINGS', doors: 'BLAST DOORS', rock: 'GRANITE', buildings: 'STEEL BUILDINGS' }[mk.part];
        label(ctx, name, project(anchor(mk.part), cam), k, { dx: mk.part === 'air' ? -180 : 170, dy: -150 }); }
      if (p.dim) { const k = clamp((lt - at(p.dim.on)) / 0.8); const x = -30; dim(ctx, project(V(x, LAY.chH, 0.2), cam), project(V(x, height(x, 0) - 4, 0.2), cam), p.dim.text, k); }
      if (p.view === 'eiffel') eiffels(ctx, cam, clamp((lt - 0.3) / 0.5), clamp((lt - at(p.on)) / 0.6));
      if (p.big) bigNumber(ctx, p.big.text, p.big.sub, W / 2, 300, clamp((lt - at(p.big.on)) / 0.6));
      if (p.stamp) stamp(ctx, p.stamp.text, W * 0.72, 330, clamp((lt - at(p.stamp.on)) / 0.4));
      if (p.view === 'portal') label(ctx, 'NORTH PORTAL', project(V(-430, 9, 212), cam), clamp((lt - 0.6) / 0.4), { dx: 200, dy: -140 });
      if (p.view === 'whole') { const parts = ['rock', 'buildings', 'reservoirs', 'power', 'doors']; const i = Math.min(parts.length - 1, Math.floor(lt / Math.max(0.8, d / parts.length))); const k = clamp((lt % (d / parts.length)) / 0.3);
        label(ctx, { rock: 'GRANITE', buildings: 'STEEL BUILDINGS', reservoirs: 'RESERVOIRS', power: 'POWER PLANT', doors: 'BLAST DOORS' }[parts[i]], project(anchor(parts[i]), cam), k, { dx: 170, dy: -140 }); }
      if (p.view === 'shield') for (const [i, s] of ['BLAST', 'HEAT', 'RADIATION'].entries()) { const tk = 0.5 + i * 0.9; pill(ctx, s, W * (0.3 + 0.2 * i), 230, 34, [COL.hot, '#FF8A3D', COL.force][i], COL.ink, clamp((lt - tk) / 0.3) * clamp((tk + 1.6 - lt) / 0.3)); }
    },
    update(lt, t, d) {
      const k = clamp(lt / Math.max(d, 1)), dist = path(cam, keys, k);
      if (w.cut) {
        const open = p.view === 'granite' ? smooth(0.3, 2.2, lt) : p.view === 'outro' ? 1 - smooth(d * 0.45, d * 0.95, lt) : 1;
        w.cut.set(open);
      }
      // the buildings rise in turn (build; "rise" = when the first starts, below 0 so a Short opens mid-rise), springs glow on
      // their word, windows at night
      if (p.view === 'build') w.buildings.forEach((b, i) => { const r0 = p.rise ?? 0.6, s = smooth(r0 + i * 0.25, r0 + 0.8 + i * 0.25, lt); b.scale.set(1, Math.max(0.001, s), 1); b.visible = s > 0.002; });
      if (w.springMat) w.springMat.emissiveIntensity = lab?.part === 'springs' ? 0.55 * smooth(at(lab.on) - 0.2, at(lab.on) + 0.4, lt) : marks.some((m) => m.part === 'springs') ? 0.5 * smooth(at(marks.find((m) => m.part === 'springs').on) - 0.2, at(marks.find((m) => m.part === 'springs').on) + 0.3, lt) : 0;
      winMat(p.view === 'night' || p.view === 'sealed' ? 0.8 : /^pulse/.test(p.view) ? 0.5 : 0);
      if (w.waterMat) w.waterMat.emissiveIntensity = 0.3 + (marks.some((m) => m.part === 'reservoirs') ? 0.9 * smooth(at(marks.find((m) => m.part === 'reservoirs').on) - 0.1, at(marks.find((m) => m.part === 'reservoirs').on) + 0.4, lt) : 0);
      if (w.genMat) { const mk = marks.find((m) => m.part === 'power'); w.genMat.emissive = new THREE.Color(COL.force); w.genMat.emissiveIntensity = mk ? 0.8 * smooth(at(mk.on) - 0.1, at(mk.on) + 0.4, lt) : 0; }
      if (w.doorMat) { const mk = marks.find((m) => m.part === 'doors'); w.doorMat.emissive = new THREE.Color(COL.force); w.doorMat.emissiveIntensity = mk ? 0.7 * smooth(at(mk.on) - 0.1, at(mk.on) + 0.4, lt) : 0; }
      // shock: rings spread from the summit down through the rock
      let fl = 0;
      if (rings.length) { const t0 = p.view === 'shock' ? at(p.on) - 0.25 : -0.6, speed = p.view === 'shock' ? 260 : 180;
        rings.forEach((r, i) => { const R = Math.max(0, (lt - t0 - i * 0.35) * speed), pa = r.m.geometry.attributes.position, ca = r.m.geometry.attributes.color, wdt = 14;
          for (let s = 0; s <= r.seg; s++) { const a = -Math.PI + (s / r.seg) * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a);
            const x0 = top.x + cx * R, y0 = top.y + cy * R, x1 = top.x + cx * (R + wdt), y1 = top.y + cy * (R + wdt), inRock = y1 < height(x1, 0) - 2 && R > 0 ? 1 : 0, fade = inRock * clamp(1 - R / 900) * 0.95;
            pa.setXYZ(s * 2, x0, y0, 0.6); pa.setXYZ(s * 2 + 1, x1, y1, 0.6); for (const j of [0, 1]) ca.setXYZW(s * 2 + j, 0.89, 0.28, 0.23, fade); }
          pa.needsUpdate = true; ca.needsUpdate = true; });
        fl = p.view === 'shock' ? Math.exp(-Math.max(0, lt - at(p.on)) * 3) * (lt > at(p.on) - 0.05 ? 1 : 0) : 0; }
      flash.intensity = fl * 6e5;
      for (const [i, a] of arrows.entries()) { const tk = 0.5 + i * 0.9, u = clamp((lt - tk) / 0.8), from = V(-200 + i * 200, 1300 - u * 520, 300 - u * 300); aim(a, from, V(0, -1, -0.6), 60 * (1 - 0.5 * smooth(0.7, 1, u))); a.visible = lt > tk && lt < tk + 1.4; a.scale.multiplyScalar(1); }
      if (sheet) { const u = clamp(lt / 2.6); sheet.position.y = lerp(1600, PLAIN + 2, ease(u)) + (u >= 1 ? -9999 : 0); sheet.material.opacity = 0.42 * (1 - u * 0.3); }
      if (dashes) { const pa = dashes.geometry.attributes.position; for (let i = 0; i < 260; i++) { const side = i % 2 ? 1 : -1, u = ((t * 0.08 + i / 130) % 1), q = MAIN.getPointAt(side > 0 ? 0.5 + u * 0.5 : 0.5 - u * 0.5); pa.setXYZ(i, q.x, 4.5, q.z); } pa.needsUpdate = true; }
      if (p.view === 'shock' || p.view === 'shock2') shake(cam, t, p.view === 'shock' ? 2.5 * Math.exp(-Math.max(0, lt - at(p.on)) * 2) * (lt > at(p.on) ? 1 : 0) : 0);
      return { ao: 0, aperture: 0, focus: dist, exposure: p.view === 'night' ? 0.95 : 1.0, bloom: p.view === 'night' || /^pulse/.test(p.view) ? 0.35 : 0.12, bloomThreshold: 0.85, vignette: 0.12, grain: 0.012 };
    } };
}
/** two Eiffel Tower silhouettes (330 m each) stacked beside the section face, drawn in screen space between projected points */
function eiffels(ctx, cam, k1, k2) {
  const x = 120, base = LAY.chH, surf = height(x, 0), unit = 330;
  for (const [i, k] of [[0, k1], [1, k2]]) { if (k <= 0) continue; const y0 = base + i * unit, y1 = Math.min(y0 + unit, surf + 400);
    const a = project(V(x, y0, 0.5), cam), b = project(V(x, y0 + unit, 0.5), cam); if (!a || !b) continue;
    const h = (a[1] - b[1]) * ease(clamp(k)), wd = h * 0.38; ctx.save(); ctx.globalAlpha = clamp(k * 2) * 0.92; ctx.translate(a[0], a[1]);
    ctx.fillStyle = 'rgba(30,34,40,0.88)'; ctx.strokeStyle = COL.force; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-wd / 2, 0); ctx.quadraticCurveTo(-wd * 0.12, -h * 0.35, -wd * 0.06, -h * 0.72); ctx.lineTo(0, -h); ctx.lineTo(wd * 0.06, -h * 0.72); ctx.quadraticCurveTo(wd * 0.12, -h * 0.35, wd / 2, 0);
    ctx.lineTo(wd * 0.22, 0); ctx.quadraticCurveTo(0, -h * 0.14, -wd * 0.22, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); void y1; }
  const s = project(V(x, surf, 0.5), cam); if (s && k2 > 0.6) pill(ctx, 'STILL INSIDE THE ROCK', s[0] + 240, s[1] - 30, 30, COL.force, COL.ink, (k2 - 0.6) / 0.4);
}

// ---------- plan: the complex as an x-ray inside a ghosted mountain ----------
export function plan(p, at) {
  const scene = new THREE.Scene(); scene.environment = E_.envMap; scene.environmentIntensity = 0.6; scene.background = new THREE.Color('#151A22');
  sunLight(scene, { span: 500, i: 2.2 }); scene.add(new THREE.HemisphereLight('#EAF2FF', '#3A3530', 0.8));
  // the mountain as glass: a faint fill and a brighter rim where the surface turns away (fresnel), so its shape reads on a dark ground
  const ghost = new THREE.MeshStandardMaterial({ color: '#8FA0B4', transparent: true, opacity: 0.2, depthWrite: false, roughness: 1, emissive: '#6C819C', emissiveIntensity: 0.7 });
  const ter = new THREE.Mesh(tGeo(), ghost); ter.renderOrder = 5; scene.add(ter);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000), paint('#20262E', 1)); pl.rotation.x = -Math.PI / 2; pl.position.y = PLAIN - 0.6; scene.add(pl);
  const col = { chamber: '#D9D2CA', cross: '#C9C2BA', branch: '#C9C2BA', main: '#BDB6AD', reservoir: COL.cold, plant: '#A9B0B7' };
  const mats = {}, meshes = CAVS.map((c) => { const m = (mats[c.id] = new THREE.MeshStandardMaterial({ color: col[c.group], roughness: 0.6, emissive: COL.force, emissiveIntensity: 0 })); const mesh = new THREE.Mesh(cavGeo(c), m); mesh.castShadow = true; scene.add(mesh); return mesh; });
  void meshes;
  const show = p.show, hi = { chambers: ['chA', 'chB', 'chC'], cross: ['x1', 'x2', 'x3', 'x4'], reservoirs: ['R1', 'R2', 'R3'], tunnel: CAVS.filter((c) => c.group === 'main').map((c) => c.id), tunnel2: CAVS.filter((c) => c.group === 'main').map((c) => c.id), blast: [], branch: ['branch'] }[show] || [];
  // the blast: a glowing front racing along the main tunnel, left to right, and out of the south portal
  let blast = null; if (show === 'blast') { blast = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 16), glow(COL.hot, 3)); scene.add(blast); }
  const trail = show === 'blast' ? particles(220, { color: '#FF7A3A', size: 18, opacity: 0.8, additive: true }) : null; if (trail) scene.add(trail);
  const keys = { chambers: [[0, [-60, 200, 230], [0, 0, 0], 32], [1, [60, 190, 230], [0, 0, 0], 32]], cross: [[0, [0, 300, 160], [0, 0, 0], 32], [1, [0, 230, 140], [0, 0, 0], 32]],
    reservoirs: [[0, [60, 160, 220], [100, 0, 0], 32], [1, [150, 160, 220], [120, 0, 0], 32]], tunnel: [[0, [-260, 420, 760], [0, 0, 140], 30], [1, [260, 420, 760], [0, 0, 140], 30]],
    tunnel2: [[0, [0, 520, 800], [0, 0, 140], 30], [1, [0, 480, 760], [0, 0, 140], 30]], blast: [[0, [-150, 560, 980], [0, 0, 170], 30], [1, [150, 560, 980], [0, 0, 170], 30]],
    branch: [[0, [-160, 190, 330], [-66, 0, 80], 30], [1, [-110, 140, 260], [-66, 0, 80], 32]] }[show] || [[0, [0, 500, 700], [0, 0, 0], 30], [1, [0, 450, 600], [0, 0, 0], 30]];
  const cam = camera(30, 1, 9000);
  const onT = at(p.on);
  return { scene, cam,
    overlay: (ctx, lt) => {
      tag(ctx, '3D ILLUSTRATION · X-RAY');
      const P = (v) => project(v, cam);
      if (show === 'chambers') LAY.chambers.forEach((c, i) => label(ctx, `CHAMBER ${c.id}`, P(V(-LAY.chL / 2 + 10, LAY.chH, c.z)), clamp((lt - onT - i * 0.5) / 0.35), { dx: -140 - i * 10, dy: -110 + i * 40, size: 28 }));
      if (show === 'cross') LAY.cross.forEach((c, i) => pill(ctx, c.id, P(V(c.x, LAY.xH + 4, -LAY.xL / 2))[0], P(V(c.x, LAY.xH + 4, -LAY.xL / 2))[1] - 30, 34, COL.force, COL.ink, clamp((lt - onT - i * 0.35) / 0.3)));
      if (show === 'reservoirs') label(ctx, 'WATER AND FUEL', P(V(LAY.res[1].x, LAY.resH, 0)), clamp((lt - onT) / 0.35), { dx: 150, dy: -140 });
      if (show === 'tunnel' || show === 'tunnel2' || show === 'blast') { label(ctx, 'NORTH PORTAL', P(MAIN.points[0]), clamp((lt - 0.4) / 0.4), { dx: 0, dy: -120, size: 28 }); label(ctx, 'SOUTH PORTAL', P(MAIN.points[6]), clamp((lt - 0.9) / 0.4), { dx: 0, dy: -120, size: 28 }); }
      if (show === 'branch') label(ctx, 'SIDE TUNNEL: 90°', P(V(LAY.branch.x, LAY.tunnelH, 82)), clamp((lt - onT) / 0.35), { dx: -200, dy: -130 });
    },
    update(lt, t, d) {
      const k = clamp(lt / Math.max(d, 1)), dist = path(cam, keys, k);
      for (const c of CAVS) { const m = mats[c.id], i = hi.indexOf(c.id); m.emissiveIntensity = i < 0 ? 0 : 0.85 * smooth(onT - 0.1 + (show === 'tunnel' ? i * 0.12 : i * 0.35), onT + 0.3 + (show === 'tunnel' ? i * 0.12 : i * 0.35), lt); }
      if (show === 'tunnel2') for (const c of CAVS.filter((cc) => cc.group === 'main')) mats[c.id].emissiveIntensity = 0.85;
      if (show === 'branch') { for (const c of CAVS.filter((cc) => cc.group === 'main')) mats[c.id].emissiveIntensity = 0.0; }
      if (blast) { const f0 = p.from || 0, u = clamp(f0 + (1 - f0) * (lt - onT + 0.2) / 2.4), tOut = onT - 0.2 + 2.4, q = MAIN.getPointAt(Math.min(1, u)); blast.position.set(q.x + (u >= 1 ? (lt - tOut) * 120 : 0), 5, q.z + (u >= 1 ? (lt - tOut) * 60 : 0)); blast.visible = lt > onT - 0.2;
        const pa = trail.geometry.attributes.position; for (let i = 0; i < 220; i++) { const uu = clamp(u - (i / 220) * 0.35); const qq = MAIN.getPointAt(uu); pa.setXYZ(i, qq.x + (hash(i) - 0.5) * 6, 4 + hash(i * 3) * 4, qq.z + (hash(i * 7) - 0.5) * 6); } pa.needsUpdate = true; trail.visible = blast.visible;
        mats.branch.emissiveIntensity = 0; }
      return { ao: 0, aperture: 0, focus: dist, exposure: 1.0, bloom: show === 'blast' ? 0.4 : 0.15, bloomThreshold: 0.8, vignette: 0.12, grain: 0.01 };
    } };
}
