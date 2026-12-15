// Cheyenne Mountain, human-scale sets (2026-12-01): inside a chamber, one spring, the shock test, the blast doors, the
// digging and the utilities. Scene types (each returns { scene, cam, update(lt, t, d) → look, overlay(ctx, lt, d, t) }):
//   hall  { view: empty|bare|gap|wide|under|drift|people|people2|end, dim, on }   a chamber with a building on springs
//   coil  { view: count|dims|load|shake|car|ready, big }                           one spring, macro
//   jolt  { view: sprung|goal|box|box2|bolted|inside|both|settle, on }            the shock test on a granite slab
//   door  { view: wide|thick|scale|close|hand|plug|plug2, dim, timer, on, tons }  the blast doors in the side tunnel
//         tons: false drops the '25 TONS OF STEEL' readout from the thick view (one readout per shot when the next line says the weight)
//   dig   { view: drill|blast|haul|pile|esb|crack|bolts|xray|hose, big, on }      drill, blast, haul, bolt
//   plant { view: seep|reservoir|pools|grid|gens|cool|intake|valve|filter, on, names }   water, power and air
//         (names: the reservoir labels shown in turn, default drinking water, industrial water, fuel)
// Every moving thing is a pure function of shot time (lt) or film time (t).
import * as THREE from 'three';
import { W, H } from './stage.js';
import { cutaway } from './world.js';
import { world, MAIN_PORTALS } from './bunker-world.js';
import { people } from './people.js';
import { act } from './motion.js';
import { outfit, helmet } from './outfit.js';
import { clamp, lerp, ease, smooth, V, hash, FT, COL, LAY, BUILDINGS, granite, steel, paint, glow, archShape, springGeo, building, camera, path, shake, project,
  pill, label, bigNumber, dim, tag, kicker, particles, arrowMesh, aim } from './bunker-kit.js';

let E_ = null;
export const useInsideEngine = (E) => { E_ = E; };
const LOOK = { ao: 0.5, aoRadius: 0.6, aperture: 0, exposure: 0.95, bloom: 0.15, bloomThreshold: 0.88, vignette: 0.14, grain: 0.012 };
function base(scene, { env = 0.55 } = {}) { scene.environment = E_.envMap; scene.environmentIntensity = env; scene.background = new THREE.Color('#1B1D21'); }
/** an arched rock tunnel along x (granite walls with steel mesh and bolt plates, a concrete floor, a row of work lamps) */
function tunnel(scene, { w = LAY.chW, h = LAY.chH, len = 120, lamps = 6, mesh = true, x0 = 0, lampI = 1 } = {}) {
  const g = new THREE.Group(), shp = archShape(w, h), geo = new THREE.ExtrudeGeometry(shp, { depth: len, bevelEnabled: false, curveSegments: 28 });
  geo.translate(0, 0, -len / 2); geo.rotateY(Math.PI / 2); const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6, (p.getY(i) + Math.abs(p.getZ(i))) / 6);
  geo.computeVertexNormals(); const rock = granite([1, 1], '#D8D0CA'); rock.side = THREE.BackSide;
  const shell = new THREE.Mesh(geo, rock); shell.receiveShadow = true; g.add(shell);
  if (mesh) {   // the wire mesh and bolt plates over the arch (the 1970 photo): a transparent canvas over the rock
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.strokeStyle = 'rgba(70,74,80,0.45)'; x.lineWidth = 1.5;
    for (let i = -256; i < 512; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke(); x.beginPath(); x.moveTo(i + 256, 0); x.lineTo(i, 256); x.stroke(); }
    x.fillStyle = '#B8BCC0'; for (const [a, b] of [[40, 60], [168, 60], [104, 190], [232, 190]]) { x.fillRect(a - 9, b - 9, 18, 18); x.fillStyle = '#6E7277'; x.fillRect(a - 3, b - 3, 6, 6); x.fillStyle = '#B8BCC0'; }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const mm = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.2, side: THREE.BackSide, metalness: 0.6, roughness: 0.5 }); mm.map.repeat.set(1, 1);
    const ov = new THREE.Mesh(geo.clone(), mm); ov.scale.set(1, 0.995, 0.995); g.add(ov);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(len, w - 0.1), paint('#9A958D', 0.85)); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02; floor.receiveShadow = true; g.add(floor);
  const lampM = glow('#FFE7B8', 2.2);
  for (let i = 0; i < lamps; i++) { const lx = -len / 2 + (i + 0.5) * len / lamps, l = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.5), lampM); l.position.set(lx, h - 1.2, 0); g.add(l);
    const s = new THREE.SpotLight('#FFE3B5', 420 * lampI, 60, 1.05, 0.7, 1.6); s.position.set(lx, h - 1.4, 0); s.target.position.set(lx, 0, 0); s.castShadow = i % 2 === 0; s.shadow.mapSize.set(1024, 1024); g.add(s, s.target); }
  g.add(new THREE.HemisphereLight('#FFF2E0', '#5A5048', 0.5)); g.position.x = x0; scene.add(g); g.lampMat = lampM; return g;
}
const LBL = (ctx, txt, cam, v, k, o) => label(ctx, txt, project(v, cam), k, o);
let CROWD_KINDS = null; void CROWD_KINDS;

// ---------- hall ----------
const HALL_CAM = {
  empty: [[0, [-50, 3, 3], [10, 8, 0], 46], [1, [-20, 3, 3], [40, 8, 0], 46]],
  bare: [[0, [-55, 12, 0], [40, 6, 0], 44], [1, [-35, 10, 0], [40, 6, 0], 44]],
  gap: [[0, [-24, 3.2, 5.6], [0, 2.5, 5.9], 44], [1, [-16, 2.6, 5.6], [0, 2.2, 5.9], 44]],
  wide: [[0, [-30, 2.6, 5.9], [20, 4, 3], 46], [1, [10, 2.6, 5.9], [40, 4, 3], 46]],
  under: [[0, [-22, 9, 6.2], [-6, 3, 2], 42], [1, [-19, 0.9, 6.3], [-6, 0.6, 2], 46]],
  drift: [[0, [-4, 5, 13], [-12, 3, 5.25], 40], [1, [-2, 6, 17], [-12, 4, 5.25], 40]],
  people: [[0, [-40, 2.4, -3.6], [0, 2.2, -5], 46], [1, [-22, 2.4, -3.6], [20, 2.2, -5], 46]],
  people2: [[0, [20, 7, -5], [0, 1.5, -5.6], 42], [1, [22, 7, 4], [0, 1.5, -5.6], 42]],
  end: [[0, [-40, 2.2, -3.4], [0, 2.4, -4.6], 44], [1, [-26, 2.2, -3.4], [0, 2.4, -4.6], 44]],
};
export function hall(p, at) {
  const scene = new THREE.Scene(); base(scene); const v = p.view, keys = HALL_CAM[v] || HALL_CAM.wide;
  const T = tunnel(scene, { len: 120, lamps: 6 });
  const b = { x: 0, z: 0, len: 30, w: LAY.chW - 3.2, floors: 3 };
  const bld = v === 'empty' || v === 'bare' ? null : building(b); if (bld) { bld.position.set(-12, 0, 0); scene.add(bld); }
  // the gap: glowing strips on the floor between the building and the rock (gap view)
  const gapM = glow(COL.cold, 1.4), gaps = v === 'gap' ? [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(30, 0.05, 1.2), gapM); m.position.set(-12, 0.06, s * (b.w / 2 + 0.9)); scene.add(m); return m; }) : [];
  // scale references (empty): a six-storey block outline and a football field outline on the floor
  let block = null; if (v === 'empty') { block = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(14, 18.3, 9)), new THREE.LineBasicMaterial({ color: COL.force })); block.position.set(30, 9.15, 0); scene.add(block); }
  const crowd = people(scene), folks = [];
  if (['people', 'people2', 'end', 'wide'].includes(v)) {
    const kinds = ['suit-m', 'casual-f', 'worker-m', 'formal-f', 'casual-m'];
    for (let i = 0; i < (v === 'wide' ? 2 : 5); i++) { const z = -6.15 + (i % 2) * 0.35, dir = i % 2 ? -1 : 1, x0 = -40 + i * 14; const per = crowd.add(kinds[i], { at: [x0, z], face: dir > 0 ? Math.PI / 2 : -Math.PI / 2, seed: i + 2 });
      per.walk([[x0, z], [x0 + dir * 40, z]], { start: 0, speed: 1.2 + hash(i) * 0.3 }); folks.push(per); }
  }
  const cam = camera(44, 0.05, 400);
  return { scene, cam,
    overlay: (ctx, lt, d) => {
      tag(ctx);
      if (v === 'empty') { const k = clamp((lt - at(p.on) + 1.2) / 0.4); LBL(ctx, '6 STOREYS', cam, V(30, 18.3, 0), clamp((lt - 0.6) / 0.4), { dx: 160, dy: -60 }); pill(ctx, '588 FT LONG ≈ 1.6 FOOTBALL FIELDS', W / 2, 820, 34, COL.force, COL.ink, k); }
      if (v === 'gap') LBL(ctx, 'NEVER TOUCHES THE ROCK', cam, V(-8, 0.1, b.w / 2 + 0.9), clamp((lt - at(p.on)) / 0.35), { dx: 120, dy: -220 });
      if (v === 'wide') LBL(ctx, 'OPEN SPACE ALL AROUND', cam, V(5, 1, b.w / 2 + 0.9), clamp((lt - 1) / 0.4), { dx: 60, dy: -200 });
      if (v === 'under') LBL(ctx, 'SPRINGS', cam, V(-24, 0.7, 4.4), clamp((lt - at(p.on)) / 0.35), { dx: 180, dy: -200 });
      if (v === 'drift' && p.dim) { const k = clamp((lt - at(p.dim.on)) / 0.5); dim(ctx, project(V(-12, 2, b.w / 2 + 0.17), cam), project(V(-12, 2, b.w / 2 + 0.17 + 0.3048), cam), p.dim.text, k); }
    },
    update(lt, t, d) {
      const k = clamp(lt / Math.max(d, 1)), dist = path(cam, keys, k);
      if (v === 'bare') T.lampMat.emissiveIntensity = 2.2 * smooth(0.3, 0.6, lt);
      if (bld) { const drift = v === 'drift' ? 0.3048 * Math.sin(Math.min(Math.PI / 2, lt * 0.8)) * Math.exp(-Math.max(0, lt - 3) * 0.4) : 0; bld.position.z = drift; }
      for (const g of gaps) g.material.emissiveIntensity = 1.4 * smooth(at(p.on) - 0.3, at(p.on) + 0.2, lt);
      crowd.update(lt);
      return { ...LOOK, focus: dist };
    } };
}

// ---------- coil: one spring ----------
export function coil(p, at) {
  const scene = new THREE.Scene(); base(scene, { env: 0.7 }); const v = p.view;
  scene.background = new THREE.Color('#2A2D33'); scene.fog = new THREE.Fog('#2A2D33', 30, 120);
  const key = new THREE.DirectionalLight('#FFF1DE', 3.0); key.position.set(-5, 8, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); scene.add(key);
  const rim = new THREE.DirectionalLight('#BFD8FF', 1.6); rim.position.set(5, 4, -6); scene.add(rim); scene.add(new THREE.HemisphereLight('#F2F0EC', '#4A4440', 0.7));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), granite([1 / 6, 1 / 6], '#CFC4BC')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const sh = 4 * FT, sm = steel('#D2D7DC', 0.26), one = new THREE.Group(); scene.add(one);
  const spring = new THREE.Mesh(springGeo(sh - 0.1), sm); spring.castShadow = true; one.add(spring);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.1), paint('#A9A39B', 0.9)); pad.position.y = 0.06; pad.receiveShadow = true; one.add(pad);
  const beamM = steel('#5D656D', 0.45), beam = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 1.2), beamM); beam.castShadow = true; scene.add(beam); beam.visible = !['count', 'ready'].includes(p.view);
  // rows of springs for the count and ready views
  let rows = null; if (v === 'count' || v === 'ready') { const n = 28 * 14, inst = new THREE.InstancedMesh(springGeo(sh - 0.1), sm, n), m = new THREE.Matrix4(); let i = 0;
    for (let a = 0; a < 28; a++) for (let c = 0; c < 14; c++) { m.makeTranslation(-3.3 * 6 + a * 3.3 - 1.6, 0, -3.4 * c - 3.4 + (c === 0 && a === 6 ? 99 : 0)); inst.setMatrixAt(i++, m); } inst.castShadow = true; scene.add(inst); rows = inst; }
  // a standing man for scale (dims)
  const crowd = people(scene); const man = v === 'dims' ? crowd.add('worker-m', { at: [1.3, 0.4], face: -0.5, seed: 3 }) : null; if (man) helmet(man, { color: '#F2F2F2' });
  // car view: a wheel and its suspension coil beside
  let wheel = null, cs = null; if (v === 'car') { wheel = new THREE.Group(); const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 16, 40), paint('#1C1C1E', 0.8)); const rimM = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 24), steel('#B8BEC4', 0.3)); rimM.rotation.x = Math.PI / 2; wheel.add(tyre, rimM); wheel.position.set(-2.2, 0.43, 0.3); scene.add(wheel);
    cs = new THREE.Mesh(springGeo(0.5, 0.075, 0.012, 6), steel('#D24B3C', 0.35)); cs.position.set(-2.2, 0.55, 0.3); scene.add(cs); }
  const keys = { count: [[0, [0.9, 1.0, 2.2], [0, 0.6, 0], 34], [1, [8, 9, 18], [-4, 0, -10], 40]], dims: [[0, [3.2, 1.4, 3.6], [0.4, 0.9, 0], 34], [1, [1.0, 1.4, 4.4], [0.4, 0.9, 0], 34]],
    load: [[0, [1.6, 0.9, 2.4], [0, 0.7, 0], 32], [1, [1.2, 0.8, 1.9], [0, 0.7, 0], 32]], shake: [[0, [0.6, 0.6, 2.0], [0, 0.7, 0], 34], [1, [0.4, 0.55, 1.8], [0, 0.7, 0], 34]],
    car: [[0, [-1.2, 1.0, 3.6], [-1.1, 0.6, 0], 32], [1, [-0.4, 1.0, 3.4], [-1.1, 0.6, 0], 32]], ready: [[0, [-6, 0.9, 4], [6, 0.7, -4], 36], [1, [-2, 0.9, 3], [8, 0.7, -4], 36]] }[v] || [[0, [2, 1, 3], [0, 0.6, 0], 34], [1, [1.5, 1, 2.6], [0, 0.6, 0], 34]];
  const cam = camera(34, 0.02, 300);
  const onT = at(p.big?.on ?? p.on);
  return { scene, cam,
    overlay: (ctx, lt, d) => {
      tag(ctx);
      if (p.big) bigNumber(ctx, p.big.text, v === 'load' ? 'POUNDS ON ONE SPRING' : 'SPRINGS', W / 2, 250, clamp((lt - at(p.big.on)) / 0.6));
      if (v === 'dims') { const ks = ['4 FT TALL', '20 IN WIDE', '~1,000 LB'].map((_, i) => clamp((lt - 0.6 - i * 1.1) / 0.4));
        dim(ctx, project(V(-0.45, 0.06, 0), cam), project(V(-0.45, sh, 0), cam), '4 FT', ks[0]); dim(ctx, project(V(-0.27, sh + 0.25, 0), cam), project(V(0.27, sh + 0.25, 0), cam), '20 IN', ks[1]); pill(ctx, '≈ 1,000 LB EACH', W * 0.3, 780, 36, COL.force, COL.ink, ks[2]); }
      if (v === 'shake') { const k = clamp((lt - onT) / 0.3); pill(ctx, 'ROCK JOLTS →', W * 0.3, 800, 34, COL.hot, '#FFFFFF', k); pill(ctx, 'BUILDING STAYS', W * 0.68, 240, 34, COL.hero, COL.ink, clamp((lt - onT - 0.5) / 0.3)); }
      if (v === 'car') { LBL(ctx, 'CAR SPRING', cam, V(-2.2, 0.8, 0.3), clamp((lt - 0.5) / 0.4), { dx: -120, dy: -180 }); LBL(ctx, 'BUILDING SPRING', cam, V(0, 1.1, 0), clamp((lt - 1.3) / 0.4), { dx: 150, dy: -200 }); }
    },
    update(lt, t, d) {
      const k = clamp(lt / Math.max(d, 1)), dist = path(cam, keys, k);
      let comp = 0, floorX = 0;
      if (v === 'load') comp = 0.12 * smooth(onT - 0.6, onT + 0.6, lt);
      if (v === 'shake') { const tt = lt - onT; floorX = tt > 0 ? 0.22 * Math.sin(Math.min(tt * 9, Math.PI)) * Math.exp(-tt * 0.6) + 0.08 * Math.sin(tt * 14) * Math.exp(-tt * 2) : 0; }
      if (v === 'car' || v === 'ready') comp = 0.03 * Math.sin(t * 2.2);
      spring.scale.y = (sh - comp) / sh; pad.position.x = floorX; spring.position.x = floorX; spring.rotation.z = -floorX * 0.9;
      const lag = v === 'shake' ? floorX * 0.12 : 0; beam.position.set(lag, sh - comp + 0.36 + 0.3, 0);
      floor.position.x = floorX; if (cs) { cs.scale.y = 1 + 0.12 * Math.sin(t * 6); wheel.position.y = 0.43 + 0.03 * Math.sin(t * 6); }
      crowd.update(lt);
      if (v === 'shake') shake(cam, t, 0.012 * Math.exp(-Math.max(0, lt - onT) * 2) * (lt > onT ? 1 : 0));
      return { ...LOOK, focus: dist, aperture: v === 'count' || v === 'ready' ? 0.0008 : 0, maxblur: 0.004 };
    } };
}

// ---------- jolt: the shock test ----------
/** a damped spring-mass response to a sudden sideways jolt of the ground (x_g(t)): the building's lag; pure function of t */
function sprungX(tt) { if (tt <= 0) return 0; const g = 0.6 * Math.sin(Math.min(tt * 7, Math.PI)) * Math.exp(-tt * 0.5), b = 0.6 * (1 - Math.cos(tt * 1.6) * Math.exp(-tt * 0.9)) * Math.exp(-tt * 0.25); return { g, b }; }
export function jolt(p, at) {
  const scene = new THREE.Scene(); base(scene, { env: 0.8 }); const v = p.view; scene.background = new THREE.Color('#D9DEE4');
  const key = new THREE.DirectionalLight('#FFF3E2', 3.2); key.position.set(-14, 22, 18); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 }); scene.add(key);
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#8D8378', 0.9));
  const slabM = granite([1 / 4, 1 / 4], '#E3D8D0'), slab = new THREE.Mesh(new THREE.BoxGeometry(60, 6, 24), slabM); slab.position.y = -3; slab.receiveShadow = true; scene.add(slab);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), paint('#C9CED4', 1)); ground.rotation.x = -Math.PI / 2; ground.position.y = -6; scene.add(ground);
  const left = ['bolted', 'inside', 'both'].includes(v), right = ['sprung', 'both', 'settle', 'goal'].includes(v);
  const mk = (sp) => { const g = building({ x: 0, z: 0, len: 14, w: 9, floors: 3 }, { springs: sp }); if (!sp) { g.children.forEach((c) => { if (c.position.y > 0.2) c.position.y -= 4 * FT; }); } scene.add(g); return g; };
  const L = left ? mk(false) : null, R = right ? mk(true) : null; if (L) L.position.x = v === 'both' ? -12 : 0; if (R) R.position.x = v === 'both' ? 12 : 0;
  // bolted brackets on the left building
  if (L) for (const sx of [-7.2, 7.2]) for (const sz of [-4.6, 4.6]) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), steel('#3E444A', 0.5)); br.position.set(sx, 0.3, sz); L.add(br); }
  // concrete box in soil (box, box2): a soil block cut open with a grey bunker
  let soil = null, boxM = null, crack = null; if (v === 'box' || v === 'box2') { slab.visible = false; soil = new THREE.Mesh(new THREE.BoxGeometry(60, 14, 12), paint('#8A6E52', 0.95)); soil.position.set(0, -7, -6); scene.add(soil); const grass = new THREE.Mesh(new THREE.BoxGeometry(60, 0.4, 12), paint('#6E8A4A', 0.95)); grass.position.set(0, 0.2, -6); scene.add(grass);
    boxM = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 10), paint('#A8A8A4', 0.9)); scene.add(boxM);
    if (v === 'box2') { crack = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 6), glow(COL.hot, 2)); crack.position.set(8.05, -4, 0); crack.rotation.y = Math.PI / 2; scene.add(crack); } }
  // the inside view: consoles and a rack that topples, a pipe that snaps, a man who falls
  const crowd = people(scene); let rack = null, man = null, pipe = null, screens = null;
  if (v === 'inside' || v === 'goal') { L && (L.visible = v === 'inside' ? false : L.visible); R && (R.visible = false);
    const room = new THREE.Mesh(new THREE.BoxGeometry(14, 4, 9), paint('#8C949C', 0.9)); room.material.side = THREE.BackSide; room.position.y = 2; room.receiveShadow = true; scene.add(room);
    const lamp = new THREE.PointLight('#FFF0D8', 60, 30, 1.5); lamp.position.set(0, 3.6, 0); scene.add(lamp);
    rack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.1, 0.7), paint('#2D3238', 0.6)); rack.geometry.translate(0, 1.05, 0); rack.position.set(-3, 0, -3.6); rack.castShadow = true; scene.add(rack);
    screens = [...Array(3)].map((_, i) => { const c = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.5), paint('#4A535C', 0.6)); c.position.set(-1 + i * 1.6, 0.9, -3.3); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), glow('#57C7FF', 1.2)); s.position.set(-1 + i * 1.6, 1.25, -3.04); s.rotation.x = -0.2; scene.add(c, s); return s; });
    pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6, 12), steel('#A7AFB6', 0.4)); pipe.rotation.z = Math.PI / 2; pipe.position.set(1, 3.4, -4.2); scene.add(pipe);
    man = crowd.add('casual-m', { at: [1.6, -1.2], face: -2.6, seed: 4 }); }
  const keys = { sprung: [[0, [26, 9, 30], [0, 6, 0], 34], [1, [20, 8, 26], [0, 6, 0], 34]], goal: [[0, [5, 2.6, 4.6], [-0.5, 1.4, -3], 46], [1, [3.2, 2.2, 3.8], [-0.5, 1.4, -3], 46]],
    box: [[0, [14, 12, 46], [0, -3, 0], 34], [1, [10, 6, 38], [0, -4, 0], 34]], box2: [[0, [24, 2, 30], [6, -4, 0], 34], [1, [18, 0, 24], [7, -4, 0], 34]],
    bolted: [[0, [-22, 8, 26], [0, 6, 0], 34], [1, [-18, 7, 22], [0, 6, 0], 34]], inside: [[0, [5.2, 2.2, 3.4], [-1, 1.2, -3], 50], [1, [5.4, 2.0, 3.0], [-1, 1.2, -3], 50]],
    both: [[0, [0, 14, 52], [0, 5, 0], 34], [1, [0, 12, 46], [0, 5, 0], 34]], settle: [[0, [24, 10, 26], [0, 6, 0], 34], [1, [-14, 10, 30], [0, 6, 0], 34]] }[v] || [[0, [0, 12, 46], [0, 5, 0], 34], [1, [0, 10, 40], [0, 5, 0], 34]];
  const cam = camera(34, 0.05, 2000), onT = p.on ? at(p.on) : 1.0;
  return { scene, cam,
    overlay: (ctx, lt) => {
      tag(ctx);
      if (v === 'both') { LBL(ctx, 'BOLTED TO THE ROCK', cam, V(-12, 13.5, 4.5), clamp((lt - 0.4) / 0.4), { dx: -40, dy: -110, size: 30 }); LBL(ctx, 'ON SPRINGS', cam, V(12, 14.8, 4.5), clamp((lt - 0.9) / 0.4), { dx: 40, dy: -110, size: 30 }); }
      if (v === 'box') LBL(ctx, 'CONCRETE BOX', cam, V(0, 3.5, 5), clamp((lt - 0.8) / 0.4), { dx: 160, dy: -160 });
      if (v === 'box2') pill(ctx, 'HARD TO MAKE BIGGER', W / 2, 240, 38, COL.hot, '#FFFFFF', clamp((lt - 1.2) / 0.4));
      if (v === 'goal') pill(ctx, 'STILL WORKING', W / 2, 240, 40, COL.green, COL.ink, clamp((lt - 2.2) / 0.4));
    },
    update(lt, t, d) {
      const k = clamp(lt / Math.max(d, 1)), dist = path(cam, keys, k), tt = lt - onT;
      const r = sprungX(tt) || { g: 0, b: 0 }, settle = v === 'settle' ? 0.6 * Math.cos(lt * 1.6) * Math.exp(-lt * 0.7) : 0;
      const gx = v === 'sprung' || v === 'both' || v === 'bolted' ? r.g + 0.12 * Math.sin(tt * 23) * Math.exp(-Math.max(0, tt) * 1.5) * (tt > 0 ? 1 : 0) : 0;
      slab.position.x = gx;
      if (L) L.position.x = (v === 'both' ? -12 : 0) + gx;
      if (R) R.position.x = (v === 'both' ? 12 : 0) + (v === 'settle' ? settle : gx * 0.08 + (v === 'sprung' || v === 'both' ? r.b * 0.25 * Math.sin(Math.max(0, tt) * 1.3) : 0));
      if (R && R.springs) { const shear = (gx - (R.position.x - (v === 'both' ? 12 : 0))); R.springs.position.x = -shear * 0.5; }
      if (boxM) { boxM.position.y = v === 'box' ? lerp(6, -4, smooth(0.2, 2.4, lt)) : -4; }
      if (crack) { crack.scale.y = smooth(1.0, 1.6, lt); crack.visible = lt > 1.0; }
      if (v === 'inside') { const s = smooth(onT, onT + 0.8, lt); rack.rotation.z = s * 1.45; pipe.rotation.x = smooth(onT + 0.5, onT + 0.9, lt) * 0.5; act(man, [[0, 'idle'], [onT + 0.3, 'fall']], lt, { blend: 0.2 }); }
      else if (man) act(man, [[0, 'sitdesk']], lt);
      if (screens) for (const s of screens) s.material.emissiveIntensity = v === 'goal' ? 1.2 + 0.2 * Math.sin(t * 9 + s.position.x) : 1.2 * (1 - smooth(onT, onT + 0.2, lt) * 0.9);
      if (v === 'inside' || v === 'bolted' || v === 'sprung') shake(cam, t, (v === 'sprung' ? 0.15 : 0.08) * Math.exp(-Math.max(0, tt) * 1.5) * (tt > 0 ? 1 : 0));
      if (v === 'goal') shake(cam, t, 0.05 * Math.exp(-Math.max(0, lt - 1.0) * 2) * (lt > 1 ? 1 : 0));
      return { ...LOOK, focus: dist };
    } };
}

// ---------- door: the blast doors ----------
const DOOR = { w: 3.8, h: 4.4, t: 3.5 * FT, taper: 0.18 };
/** a blast door: a thick steel slab whose edge tapers (a plug), hinge on its left; returns a pivot group at the hinge */
function blastDoor(mat) {
  const s = new THREE.Shape(), a = DOOR.w / 2, b = DOOR.h / 2; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b);
  const geo = new THREE.ExtrudeGeometry(s, { depth: DOOR.t, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1 });
  const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i), f = 1 - (z / DOOR.t) * DOOR.taper * 2 / Math.max(DOOR.w, DOOR.h) * 3; P.setX(i, P.getX(i) * lerp(1, 1 - DOOR.taper / a, z / DOOR.t)); P.setY(i, P.getY(i) * lerp(1, 1 - DOOR.taper / b, z / DOOR.t)); void f; }
  geo.computeVertexNormals(); geo.translate(a, b, -DOOR.t);   // hinge edge at x 0, floor at y 0, front face at z 0
  const slab = new THREE.Mesh(geo, mat); slab.castShadow = slab.receiveShadow = true;
  const g = new THREE.Group(); g.add(slab);
  const bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), steel('#6E767E', 0.4), 48), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2); let i = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { m.compose(V(0.45 + c * 0.58, 0.45 + r * 0.5, 0.03), q, V(0.6, 1, 0.6)); bolts.setMatrixAt(i++, m); } g.add(bolts);
  for (const y of [0.6, DOOR.h - 0.6]) { const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.7, 20), steel('#4E555C', 0.4)); hg.position.set(-0.05, y, -DOOR.t / 2); g.add(hg); }
  return g;
}
export function door(p, at) {
  const scene = new THREE.Scene(); base(scene, { env: 0.6 }); const v = p.view;
  const T = tunnel(scene, { w: 7.5, h: 6.4, len: 90, lamps: 7, lampI: 0.7 }); T.rotation.y = Math.PI / 2;   // the side tunnel runs along z here
  const dm = paint('#E4E7EA', 0.4); dm.metalness = 0.2;
  const frames = [], doors = [0, -14].map((z) => {   // two doors, one behind the other; each in a tapered steel frame on the tunnel's right wall
    const fr = new THREE.Mesh(new THREE.BoxGeometry(6.6, 6.0, DOOR.t + 0.3), steel('#7A8188', 0.45)); fr.position.set(0, 3.0, z - DOOR.t / 2); scene.add(fr); frames.push(fr);
    const holeM = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w + 0.02, DOOR.h + 0.02, DOOR.t + 0.35), new THREE.MeshBasicMaterial({ color: '#0E0F11' })); holeM.position.set(0, DOOR.h / 2 + 0.01, z - DOOR.t / 2); holeM.visible = false; scene.add(holeM);
    const pv = blastDoor(dm); pv.position.set(-DOOR.w / 2, 0, z); scene.add(pv); return pv; });
  // the opening in each frame: the frame is cut by a box the door's size (a cutaway with no cap) so we see through it
  const holes = frames.map((f, i) => { const c = cutaway(E_.renderer, { box: { x: [-DOOR.w / 2, DOOR.w / 2], y: [0, DOOR.h], z: [[0, -14][i] - DOOR.t - 0.3, [0, -14][i] + 0.3] } }); c.add(f, { cap: '#5C6368', grain: 0.04 }); c.set(1); return c; });
  void holes;
  // hydraulic ram on the first door
  const ramM = steel('#C9A227', 0.35), ram = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 14), ramM), cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 16), steel('#4A5056', 0.45)); scene.add(ram, cyl);
  // section (plug views): a cut through the door and frame along x
  let sec = null; if (v === 'plug' || v === 'plug2') { sec = cutaway(E_.renderer, { box: { x: [-50, 50], y: [2.2, 50], z: [-50, 50] } }); doors.forEach((d) => sec.add(d, { cap: '#C3C8CC', grain: 0.03 })); frames.forEach((f) => sec.add(f, { cap: '#6A7076', grain: 0.03 })); }
  const arrows = v === 'plug2' ? [0, 1, 2, 3].map(() => { const a = arrowMesh(COL.force, 0.08); scene.add(a); return a; }) : [];
  const crowd = people(scene), pushers = v === 'hand' ? ['worker-m', 'casual-m', 'suit-m'].map((k, i) => crowd.add(k, { at: [-1.2 + i * 0.75, 2.9 + i * 0.35], face: -0.3, seed: 11 + i })) : [];
  pushers.forEach((m) => { outfit(m, { torso: '#4E5A3C', legs: '#3A3D33' }); });
  const walker = v === 'wide' ? crowd.add('suit-m', { at: [1.2, 30], face: Math.PI, seed: 21 }) : null; if (walker) walker.walk([[1.2, 30], [1.2, 6]], { start: 0, speed: 1.1 });
  const keys = { wide: [[0, [-1.6, 1.8, 34], [0.6, 2.2, 0], 44], [1, [-1.6, 1.8, 20], [0.6, 2.2, -6], 44]], thick: [[0, [4.2, 3.0, 8.5], [0, 2.2, 1.5], 40], [1, [5.4, 3.2, 5.2], [0, 2.2, 1.0], 40]],
    scale: [[0, [-2, 2.4, 22], [0, 2.4, 0], 42], [1, [-2, 2.6, 26], [0, 2.4, 0], 42]], close: [[0, [2.2, 2.6, 15], [-0.6, 2.2, -1], 42], [1, [1.8, 2.4, 13], [-0.4, 2.2, -1], 42]],
    hand: [[0, [3.0, 2.4, 11], [-0.6, 1.6, 2], 44], [1, [2.4, 2.2, 9.5], [-0.6, 1.6, 2], 44]], plug: [[0, [2.5, 9, 4.5], [0, 2.2, -0.6], 34], [1, [1.2, 8.5, 3.2], [0, 2.2, -0.6], 34]],
    plug2: [[0, [1.2, 8.5, 3.2], [0, 2.2, -0.6], 34], [1, [0.6, 7.5, 2.6], [0, 2.2, -0.6], 34]] }[v] || [[0, [-2, 2.4, 10], [0, 2.4, 0], 40], [1, [-2, 2.4, 8], [0, 2.4, 0], 40]];
  const cam = camera(40, 0.03, 400), onT = p.on ? at(p.on) : p.timer ? at(p.timer.on) : 0.5;
  return { scene, cam,
    overlay: (ctx, lt, d) => {
      tag(ctx);
      if (v === 'thick' && p.dim) { const k = clamp((lt - at(p.dim.on)) / 0.5), d0 = doors[0], ang = d0.rotation.y; const ex = (z) => V(-DOOR.w / 2 + Math.cos(ang) * DOOR.w, 4.6, -Math.sin(ang) * DOOR.w + z); dim(ctx, project(ex(0), cam), project(ex(-DOOR.t), cam), p.dim.text, k); if (p.tons !== false) pill(ctx, '25 TONS OF STEEL', W * 0.25, 780, 40, COL.force, COL.ink, clamp((lt - at(p.dim.on) - 1.2) / 0.4)); }
      if (v === 'scale') elephants(ctx, clamp((lt - at(p.on) + 0.6) / 1.4));
      if (v === 'close' && p.timer) { const s = clamp((lt - onT) / 2.6), secs = Math.round(40 * s); pill(ctx, `0:${String(secs).padStart(2, '0')}`, W * 0.78, 220, 52, 'rgba(8,10,14,0.85)', '#FFFFFF', clamp((lt - onT + 0.2) / 0.3)); if (p.ram !== false) LBL(ctx, 'HYDRAULIC RAM', cam, ram.position.clone(), clamp((lt - 0.4) / 0.4), { dx: -200, dy: -150, size: 30 }); }
      if (v === 'hand') pill(ctx, 'NO POWER: ABOUT 4½ MINUTES', W / 2, 220, 36, COL.force, COL.ink, clamp((lt - 1.4) / 0.4));
      if (v === 'plug') LBL(ctx, 'TAPERED EDGE', cam, V(DOOR.w / 2 - 0.1, 2.4, -DOOR.t * 0.6), clamp((lt - at(p.on)) / 0.4), { dx: 180, dy: -160 });
      if (v === 'plug2') pill(ctx, 'BLAST PUSHES IT TIGHTER', W / 2, 220, 38, COL.force, COL.ink, clamp((lt - at(p.on)) / 0.4));
      if (v === 'plug' || v === 'plug2') { LBL(ctx, 'DOOR', cam, V(0, 2.2, -DOOR.t / 2), clamp((lt - 0.4) / 0.4), { dx: -260, dy: -60, size: 30 }); LBL(ctx, 'STEEL FRAME', cam, V(-3.0, 2.2, -DOOR.t / 2), clamp((lt - 0.8) / 0.4), { dx: -120, dy: 150, size: 30 }); }
      if (v === 'wide') LBL(ctx, 'BLAST DOORS', cam, V(DOOR.w / 2, 4.6, 0), clamp((lt - at(p.on) + 0.8) / 0.4), { dx: 160, dy: -120 });
    },
    update(lt, t, d) {
      const k = clamp(lt / Math.max(d, 1)), dist = path(cam, keys, k);
      // door angles: open (swung into the tunnel, 80°) unless closing
      const openA = -1.4; let a0 = openA, a1 = openA;
      if (v === 'close') a0 = lerp(openA, 0, ease(clamp((lt - onT) / 2.6)));
      if (v === 'hand') a0 = lerp(openA, openA * 0.55, smooth(0.6, d, lt));
      if (v === 'thick') a0 = openA * 0.5; if (v === 'plug' || v === 'plug2') { a0 = 0; a1 = 0; }
      doors[0].rotation.y = a0; doors[1].rotation.y = a1;
      if (v === 'plug2') { const push = 0.08 * smooth(onT, onT + 0.6, lt); doors[0].position.z = -push; doors[1].position.z = -14 - push; }
      // the ram: from a wall bracket to the door's free edge
      const hingeX = -DOOR.w / 2, tip = V(hingeX + Math.cos(a0) * 2.6, 3.2, -Math.sin(a0) * 2.6), anchor = V(hingeX - 0.4, 3.2, 3.2), dir = tip.clone().sub(anchor), len = dir.length();
      cyl.position.copy(anchor.clone().addScaledVector(dir, 0.8 / len)); cyl.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
      ram.position.copy(anchor.clone().addScaledVector(dir, 0.5)); ram.quaternion.copy(cyl.quaternion); ram.scale.y = len;
      ram.visible = cyl.visible = v !== 'plug' && v !== 'plug2';
      if (sec) sec.set(1);
      arrows.forEach((ar, i) => { const u = (lt * 0.8 + i * 0.25) % 1; aim(ar, V(0.6 + i * 0.9, 1.2 + (i % 2) * 2, 2.6 - u * 1.2), V(0, 0, -1), 1.2); ar.visible = lt > onT - 0.1; });
      pushers.forEach((m, i) => act(m, [[0, 'push']], lt + i * 0.2, { blend: 0.3 }));
      crowd.all.filter((m) => !pushers.includes(m)).forEach(() => {}); if (walker) crowd.update(lt);
      if (v === 'close') shake(cam, t, 0.03 * Math.exp(-Math.max(0, lt - onT - 2.6) * 4) * (lt > onT + 2.6 ? 1 : 0));
      return { ...LOOK, focus: dist, exposure: 1.05 };
    } };
}
/** four elephant silhouettes in a row (2D), about the door's weight together */
function elephants(ctx, k) {
  if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 2) * 0.92;
  for (let i = 0; i < 4; i++) { const kk = clamp(k * 4 - i); if (kk <= 0) continue; const x = W * 0.16 + i * 200, y = 820, s = 1.0 * ease(kk); ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#3B4148'; ctx.strokeStyle = COL.force; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -95, 82, 58, 0, 0, Math.PI * 2); ctx.moveTo(70, -120); ctx.ellipse(88, -118, 34, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (const lx of [-52, -22, 24, 52]) { ctx.fillRect(lx - 11, -60, 22, 60); }
    ctx.beginPath(); ctx.moveTo(110, -108); ctx.quadraticCurveTo(135, -60, 118, -20); ctx.lineWidth = 12; ctx.strokeStyle = '#3B4148'; ctx.stroke(); ctx.restore(); }
  pill(ctx, '≈ 4 ELEPHANTS = 25 TONS', W / 2, 220, 38, COL.force, COL.ink, clamp(k * 1.3 - 0.3)); ctx.restore();
}

// ---------- dig ----------
export function dig(p, at) {
  const v = p.view, scene = new THREE.Scene(); base(scene, { env: 0.6 });
  const outside = v === 'pile' || v === 'esb';
  if (outside) { scene.environment = E_.envs?.['hdri-sky-clear'] || E_.envMap; scene.background = scene.environment; scene.backgroundIntensity = 1.4; }
  const T = outside ? null : tunnel(scene, { w: 12, h: 11, len: 70, lamps: 4, mesh: v === 'hose' || v === 'xray', lampI: 0.55 });
  // the rock face at the tunnel's end (+x): bumpy granite
  const faceG = new THREE.PlaneGeometry(12, 11, 60, 60), fp = faceG.attributes.position; for (let i = 0; i < fp.count; i++) fp.setZ(i, (hash(i * 3.7) - 0.5) * 0.35 + Math.sin(fp.getX(i) * 1.3) * 0.15); faceG.computeVertexNormals();
  const face = new THREE.Mesh(faceG, granite([2, 2], '#CFC6BF')); face.rotation.y = -Math.PI / 2; face.position.set(34.9, 5.5, 0); if (!outside) scene.add(face);
  // drill holes (drill/blast): dark dots appear on the face in a pattern
  const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 10), new THREE.MeshBasicMaterial({ color: '#141210' }), 60), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2);
  const holeAt = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) holeAt.push([-4.5 + c * 1.0 + (r % 2) * 0.5, 1 + r * 1.4]);
  if (!outside) scene.add(holes);
  // a drill rig: a wheeled base and three booms with long drill rods, in safety yellow
  const rig = new THREE.Group(), y = paint('#E9B521', 0.5); const body = new THREE.Mesh(new THREE.BoxGeometry(6, 1.6, 2.6), y); body.position.y = 1.4; rig.add(body);
  for (const sx of [-2, 2]) for (const sz of [-1.4, 1.4]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 20), paint('#1C1C1E', 0.8)); wh.rotation.x = Math.PI / 2; wh.position.set(sx, 0.6, sz); rig.add(wh); }
  const booms = [[-0.8, 3.0], [0.9, 4.2], [0, 2.2]].map(([z, h]) => { const bm = new THREE.Group(); const arm = new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 0.3), steel('#5E6670', 0.4)); arm.position.x = 2.5; const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 8), steel('#C0C6CC', 0.3)); rod.rotation.z = Math.PI / 2; rod.position.x = 6.4; bm.add(arm, rod); bm.position.set(2.6, h, z); bm.rod = rod; rig.add(bm); return bm; });
  rig.position.set(24, 0, 0); if (v === 'drill' || v === 'blast') scene.add(rig);
  // dust and rock (blast), the dump truck (haul), the pile and silhouettes (pile/esb)
  const dust = particles(400, { color: '#D8CFC6', size: 2.6, opacity: 0.55 }); const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.35, 0), paint('#B9ADA3', 0.95), 90);
  if (v === 'blast') scene.add(dust, rocks);
  let truck = null; if (v === 'haul') { truck = new THREE.Group(); const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.6), paint('#C8462E', 0.5)); cab.position.set(3.4, 2.0, 0); const bed = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.6, 2.8), paint('#9E3624', 0.6)); bed.position.set(0, 2.2, 0);
    const load = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 1), paint('#B9ADA3', 1)); load.scale.set(1.4, 0.6, 0.8); load.position.set(0, 3.2, 0); truck.add(cab, bed, load);
    for (const sx of [-1.4, 3.2]) for (const sz of [-1.3, 1.3]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.5, 20), paint('#1C1C1E', 0.8)); wh.rotation.x = Math.PI / 2; wh.position.set(sx, 0.7, sz); truck.add(wh); } truck.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(truck); }
  let pile = null; if (outside) { const g = new THREE.ConeGeometry(60, 30, 48, 8), gp = g.attributes.position; for (let i = 0; i < gp.count; i++) { const r = 1 + (hash(i * 2.3) - 0.5) * 0.12; gp.setX(i, gp.getX(i) * r); gp.setZ(i, gp.getZ(i) * r); } g.computeVertexNormals();
    pile = new THREE.Mesh(g, granite([0.25, 0.25], '#D8CCC2')); pile.castShadow = pile.receiveShadow = true; scene.add(pile);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), paint('#7E8459', 1)); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
    const sun = new THREE.DirectionalLight('#FFF1DC', 3); sun.position.set(-200, 300, 200); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, far: 800 }); scene.add(sun); }
  // cracks and the falling slab (crack); bolts in the roof (bolts); the x-ray section (xray); the hose (hose)
  const crackM = glow(COL.hot, 2.2), crackLine = new THREE.Mesh(new THREE.BoxGeometry(14, 0.06, 0.18), crackM); crackLine.position.set(10, 10.95, 0.5); crackLine.rotation.y = 0.3; if (v === 'crack') scene.add(crackLine);
  const slab = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), granite([1, 1], '#D9CFC7')); slab.scale.set(1.6, 0.5, 1.2); if (v === 'crack') scene.add(slab);
  const plates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), steel('#A8AEB4', 0.4), 70); if (v === 'bolts') scene.add(plates);
  let xr = null; if (v === 'xray') { xr = new THREE.Group(); const solid = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 0.4), granite([0.5, 0.5], '#BFB3AA')); solid.position.set(0, 13.5, 0);
    const cracked = new THREE.Mesh(new THREE.BoxGeometry(14, 1.6, 0.42), paint('#A0948A', 0.95)); cracked.position.set(0, 11.2, 0); xr.add(solid, cracked);
    for (let i = 0; i < 9; i++) { const ln = new THREE.Mesh(new THREE.BoxGeometry(0.9 + hash(i) * 1.6, 0.05, 0.43), glow(COL.hot, 1.4)); ln.position.set(-6 + i * 1.5, 11 + (hash(i * 3) - 0.5) * 1.0, 0); ln.rotation.z = (hash(i * 7) - 0.5) * 0.8; xr.add(ln); }
    xr.bolts = [...Array(6)].map((_, i) => { const b = new THREE.Group(); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 10), glow(COL.force, 0.9)); rod.position.y = 2.1; const pl = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.6), steel('#C9CED3', 0.4)); b.add(rod, pl); b.position.set(-5 + i * 2, 10.4, 0); xr.add(b); return b; });
    xr.position.set(16, -6, 0); scene.add(xr); }
  const crowd = people(scene); let worker = null; if (v === 'hose' || v === 'drill') { worker = crowd.add('worker-m', { at: v === 'hose' ? [14, -3.2] : [20, 3.2], face: v === 'hose' ? -0.3 : Math.PI / 2, seed: 7 }); helmet(worker, { color: '#F2C21B' }); }
  const spray = particles(300, { color: '#D8EEFF', size: 0.12, opacity: 0.8 }); if (v === 'hose') scene.add(spray);
  const keys = { drill: [[0, [14, 2.6, 4.6], [30, 3.4, 0], 44], [1, [18, 2.8, 4.2], [32, 3.4, 0], 44]], blast: [[0, [8, 3.5, 3.5], [32, 4, 0], 46], [1, [7, 3.5, 3.4], [32, 4, 0], 46]],
    haul: [[0, [-6, 2.0, 5.2], [10, 2.4, 0], 46], [1, [-12, 2.0, 5.2], [-30, 2.4, 0], 46]], pile: [[0, [120, 30, 160], [0, 12, 0], 34], [1, [180, 90, 250], [0, 18, 0], 34]],
    esb: [[0, [180, 90, 250], [0, 40, 0], 34], [1, [240, 160, 420], [40, 80, 0], 34]], crack: [[0, [-2, 2, 3], [12, 9.5, 0], 50], [1, [0, 2, 3], [12, 9, 0], 50]],
    bolts: [[0, [-4, 2.2, 0], [12, 10, 0], 52], [1, [2, 2.2, 0], [16, 10, 0], 52]], xray: [[0, [16, 6.5, 14], [16, 6.5, 0], 38], [1, [19, 6.5, 13], [16, 6.5, 0], 38]],
    hose: [[0, [6, 1.8, 2.5], [16, 2.5, -5.5], 44], [1, [8, 1.8, 2.0], [17, 2.5, -5.5], 44]] }[v];
  const cam = camera(44, 0.05, 3000), onT = p.on ? at(p.on) : p.big ? at(p.big.on) : 0.8;
  return { scene, cam,
    overlay: (ctx, lt) => {
      tag(ctx);
      if (p.big) bigNumber(ctx, p.big.text, null, W / 2, 220, clamp((lt - at(p.big.on)) / 0.6));
      if (v === 'drill') LBL(ctx, 'DRILL HOLES', cam, V(34.8, 3.8, -0.5), clamp((lt - 1.6) / 0.4), { dx: -260, dy: -190 });
      if (v === 'esb') esbs(ctx, cam, clamp((lt - at(p.on) + 0.6) / 1.2));
      if (v === 'xray') { LBL(ctx, 'CRACKED LAYER', cam, V(10, 5.2, 0.3), clamp((lt - 0.5) / 0.4), { dx: -260, dy: 160, color: COL.hot, fg: '#FFFFFF' }); LBL(ctx, 'SOLID GRANITE', cam, V(22, 8, 0.3), clamp((lt - 1.4) / 0.4), { dx: 220, dy: -120 }); }
      if (v === 'hose') pill(ctx, 'ONCE A YEAR', W / 2, 220, 38, COL.force, COL.ink, clamp((lt - 1) / 0.4));
    },
    update(lt, t, d) {
      const k = clamp(lt / Math.max(d, 1)), dist = path(cam, keys, k);
      const shown = v === 'drill' ? Math.floor(clamp((lt - 0.8) / Math.max(1, d - 1.2)) * 60) : v === 'blast' ? (lt < onT ? 60 : 0) : 0;
      for (let i = 0; i < 60; i++) { const [hx, hy] = holeAt[i]; m.compose(V(34.7, hy, hx), q, V(i < shown ? 1 : 0.0001, i < shown ? 1 : 0.0001, 1)); holes.setMatrixAt(i, m); } holes.instanceMatrix.needsUpdate = true;
      booms.forEach((b, i) => { b.rod.position.x = 6.4 + 0.5 * Math.sin(t * 3 + i) * (v === 'drill' ? 1 : 0); }); rig.position.x = v === 'blast' ? 10 : 24;
      if (v === 'blast') { const tt = lt - onT, pa = dust.geometry.attributes.position; for (let i = 0; i < 400; i++) { const r = Math.max(0, tt) * (8 + hash(i) * 22), a = hash(i * 3) * Math.PI - Math.PI / 2, e = (hash(i * 5) - 0.3) * 1.2;
          pa.setXYZ(i, 34.5 - Math.cos(a) * r * 0.9, 5 + Math.sin(e) * r * 0.4 + hash(i * 9) * 3, Math.sin(a) * r * 0.5); } pa.needsUpdate = true; dust.visible = tt > 0; dust.material.opacity = 0.7 * clamp(1 - tt / 4);
        for (let i = 0; i < 90; i++) { const tt2 = Math.max(0, tt), vx = -(6 + hash(i) * 14), vy = 2 + hash(i * 2) * 6, vz = (hash(i * 4) - 0.5) * 10, px = 34 + vx * tt2, py = Math.max(0.3, 5 + vy * tt2 - 4.9 * tt2 * tt2), pz = vz * tt2;
          m.compose(V(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(tt2 * 5 + i, tt2 * 3, 0)), V(1, 1, 1).multiplyScalar(tt > 0 ? 0.6 + hash(i * 6) : 0.0001)); rocks.setMatrixAt(i, m); } rocks.instanceMatrix.needsUpdate = true; }
      if (truck) truck.position.x = lerp(20, -40, smooth(0, d, lt)), truck.rotation.y = Math.PI;
      if (pile) { const s = v === 'pile' ? lerp(0.15, 1, ease(clamp(lt / Math.max(1, d * 0.8)))) : 1; pile.scale.set(s, s, s); pile.position.y = 15 * s; }
      if (v === 'crack') { crackLine.scale.x = smooth(0.4, onT, lt); const f = Math.max(0, lt - onT); slab.position.set(12, Math.max(0.6, 10.6 - 4.9 * f * f), 0.5); slab.rotation.set(f * 2, f, 0); }
      if (v === 'bolts') { const n = Math.floor(clamp((lt - 0.3) / Math.max(1, d - 0.8)) * 70); let i = 0; for (let a = 0; a < 10; a++) for (let c = 0; c < 7; c++) { const xx = 4 + a * 2.2, zz = -4.5 + c * 1.5, yy = 10.95 - (zz * zz) / 20; m.makeTranslation(xx, i < n ? yy : -99, zz); plates.setMatrixAt(i++, m); } plates.instanceMatrix.needsUpdate = true; }
      if (xr) xr.bolts.forEach((b, i) => { const s = smooth(0.3 + i * 0.25, 0.9 + i * 0.25, lt); b.scale.set(1, Math.max(0.001, s), 1); b.children[1].position.y = 0; });
      if (v === 'hose') { const pa = spray.geometry.attributes.position; for (let i = 0; i < 300; i++) { const u = (t * 1.4 + i / 300) % 1; pa.setXYZ(i, 14.5 + u * 2.4 + (hash(i) - 0.5) * 0.3 * u, 1.5 + u * 1.4 - u * u * 1.2, -3.4 - u * 2.2 + (hash(i * 3) - 0.5) * 0.4 * u); } pa.needsUpdate = true; act(worker, [[0, 'idle']], lt); }
      if (v === 'drill' && worker) act(worker, [[0, 'idle']], lt);
      if (v === 'blast') shake(cam, t, 0.12 * Math.exp(-Math.max(0, lt - onT) * 2) * (lt > onT ? 1 : 0));
      if (T) T.lampMat.emissiveIntensity = 2.2;
      const flash = v === 'blast' ? Math.exp(-Math.max(0, lt - onT) * 6) * (lt > onT ? 1 : 0) : 0;
      return { ...LOOK, focus: dist, exposure: 0.9 + flash * 0.6, bloom: 0.15 + flash * 0.5, ao: outside ? 0 : 0.5 };
    } };
}
/** two Empire State Building silhouettes (about 365,000 tons each) beside the rock pile, scaled to the pile in screen space */
function esbs(ctx, cam, k) {
  if (k <= 0) return; for (let i = 0; i < 2; i++) { const kk = clamp(k * 2 - i); if (kk <= 0) continue; const a = project(V(-110 + i * 50, 0, 0), cam), b = project(V(-110 + i * 50, 140, 0), cam); if (!a || !b) continue;
    const h = (a[1] - b[1]) * ease(kk), w = h * 0.2; ctx.save(); ctx.globalAlpha = clamp(kk * 2) * 0.92; ctx.translate(a[0], a[1]); ctx.fillStyle = 'rgba(40,44,52,0.9)'; ctx.strokeStyle = COL.force; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w, -h * 0.55); ctx.lineTo(-w * 0.75, -h * 0.55); ctx.lineTo(-w * 0.75, -h * 0.72); ctx.lineTo(-w * 0.5, -h * 0.72); ctx.lineTo(-w * 0.5, -h * 0.82); ctx.lineTo(-w * 0.2, -h * 0.86); ctx.lineTo(0, -h);
    ctx.lineTo(w * 0.2, -h * 0.86); ctx.lineTo(w * 0.5, -h * 0.82); ctx.lineTo(w * 0.5, -h * 0.72); ctx.lineTo(w * 0.75, -h * 0.72); ctx.lineTo(w * 0.75, -h * 0.55); ctx.lineTo(w, -h * 0.55); ctx.lineTo(w, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  pill(ctx, '≈ 2 EMPIRE STATE BUILDINGS', W / 2, 220, 36, COL.force, COL.ink, clamp(k * 1.5 - 0.5));
}

// ---------- plant: water, power, air ----------
export function plant(p, at) {
  const v = p.view, scene = new THREE.Scene(); base(scene, { env: 0.6 });
  const exterior = v === 'grid';
  const flow = particles(500, { color: p.view === 'grid' ? COL.signal : COL.cold, size: p.view === 'grid' ? 3 : 0.22, opacity: 0.9, additive: true }), flow2 = particles(300, { color: COL.hot, size: 0.22, opacity: 0.9, additive: true });
  let T = null, water = null, gens = [], pools = [], duct = null, valve = null, filter = null, pylons = [];
  if (!exterior) T = tunnel(scene, { w: v === 'reservoir' || v === 'pools' ? 11 : 14, h: v === 'reservoir' || v === 'pools' ? 11 : 13, len: 90, lamps: 6, mesh: true, lampI: 0.9 });
  const wM = new THREE.MeshStandardMaterial({ color: '#2B78AE', roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.92, emissive: '#0C3350', emissiveIntensity: 0.35 });
  if (v === 'reservoir' || v === 'pools' || v === 'seep') { water = new THREE.Mesh(new THREE.PlaneGeometry(90, v === 'seep' ? 1.2 : 10.8, 1, 1), wM); water.rotation.x = -Math.PI / 2; water.position.set(0, v === 'seep' ? 0.08 : 4.6, v === 'seep' ? 5 : 0); scene.add(water); }
  if (v === 'seep' || v === 'intake') scene.add(flow);
  if (v === 'pools') {   // seven Olympic pools (50 x 25 m) in a row on a sunny deck, with people on the edge for scale, all full from the first frame
    T && (T.visible = false); if (water) water.visible = false;
    scene.environment = E_.envs?.['hdri-sky-clear'] || E_.envMap; scene.background = scene.environment; scene.backgroundIntensity = 1.4; scene.environmentIntensity = 1;
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(900, 400), paint('#B9B3A8', 0.9)); deck.rotation.x = -Math.PI / 2; deck.receiveShadow = true; scene.add(deck);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), paint('#7E8459', 1)); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.8; scene.add(grass);
    const sun2 = new THREE.DirectionalLight('#FFF4E4', 2.8); sun2.position.set(-80, 120, 140); sun2.castShadow = true; sun2.shadow.mapSize.set(2048, 2048); Object.assign(sun2.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 400 }); scene.add(sun2);
    const laneTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#2E8FD0'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#1B5E99'; for (let i = 1; i < 10; i++) x.fillRect(20, i * 25.6 - 3, 472, 6); return new THREE.CanvasTexture(c); })(); laneTex.colorSpace = THREE.SRGBColorSpace;
    const edgeM = paint('#F2EFE8', 0.7);
    for (let i = 0; i < 7; i++) { const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.PlaneGeometry(50, 25), new THREE.MeshStandardMaterial({ map: laneTex, roughness: 0.12, metalness: 0.05 })); w.rotation.x = -Math.PI / 2; w.position.y = 0.02;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(52, 0.3, 27), edgeM); rim.position.y = -0.14; g.add(rim, w); g.position.set(i * 56, 0, 0); scene.add(g); pools.push(g); }
    const who = people(scene); for (let i = 0; i < 3; i++) { const pp = who.add(['casual-m', 'casual-f', 'suit-m'][i], { at: [-6 + i * 1.8, 14.0 + i * 0.3], face: 2.4, seed: 60 + i }); void pp; } scene.userData.crowd = who; }
  if (v === 'gens' || v === 'cool') { for (let i = 0; i < 6; i++) { const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(7.5, 3.4, 3.2), paint('#5E7A63', 0.45)); body.position.y = 2.0; const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.4, 16), steel('#9AA3AD', 0.35)); top.position.set(-2, 4.2, 0);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), glow('#FF4A2E', 0)); lamp.position.set(3.8, 3.4, 1.7); const gen = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.4, 24), paint('#3E4B57', 0.5)); gen.rotation.z = Math.PI / 2; gen.position.set(4.6, 2.0, 0); g.add(body, top, lamp, gen); g.lamp = lamp;
      g.position.set(-30 + i * 11, 0, -3.2); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g); gens.push(g); }
    if (v === 'cool') { scene.add(flow, flow2); const pm = steel('#8E979F', 0.35); for (const z of [2.4, 3.4]) { const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 60, 12), pm); pp.rotation.z = Math.PI / 2; pp.position.set(0, 0.6, z); scene.add(pp); } } }
  if (v === 'intake' || v === 'valve' || v === 'filter') { duct = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 40, 32, 1, true), steel('#A9B1B8', 0.35)); duct.material.side = THREE.DoubleSide; duct.rotation.z = Math.PI / 2; duct.position.set(0, 3, 0); scene.add(duct);
    const dc = cutaway(E_.renderer, { box: { x: [-30, 30], y: [-1, 20], z: [0, 10] } }); dc.add(duct, { cap: '#7C848B' }); dc.set(1);
    if (v === 'intake') { const grille = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshStandardMaterial({ color: '#40464C', metalness: 0.7, roughness: 0.4, wireframe: true })); grille.rotation.y = Math.PI / 2; grille.position.set(-20, 3, 0); scene.add(grille); }
    if (v === 'valve') { valve = new THREE.Mesh(new THREE.CircleGeometry(1.55, 40), steel('#C9A227', 0.35)); valve.material.side = THREE.DoubleSide; valve.position.set(2, 3, 0); scene.add(valve); }
    if (v === 'filter') { filter = new THREE.Group(); for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 0.3), paint('#E8E4DA', 0.9)); f.position.set(0, 3, -1.4 + i * 0.34); f.rotation.y = 0.25; filter.add(f); } scene.add(filter); scene.add(flow, flow2); } }
  if (exterior) {   // the mountain from the plain: a power line on pylons from town to the north portal
    const w = world({ view: 'grid', stage: 'rock' }, 'closed'); for (const o of [...w.scene.children]) scene.add(o); scene.environment = w.scene.environment; scene.background = w.scene.background; scene.backgroundIntensity = w.scene.backgroundIntensity; scene.fog = w.scene.fog;
    const a = MAIN_PORTALS[0].clone().add(V(-30, 0, 40)), b = V(-200, -18, 1500);
    for (let i = 0; i < 6; i++) { const P = b.clone().lerp(a, i / 5), py = new THREE.Group(), lm = steel('#8F979E', 0.5); const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.6, 30, 4), lm); mast.position.y = 15; const arm = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 0.6), lm); arm.position.y = 28; py.add(mast, arm); py.position.set(P.x, P.y - 0.5 + (i === 5 ? 18 : 0), P.z); scene.add(py); pylons.push(py); }
    scene.add(flow); }
  const keys = { seep: [[0, [-4, 1.6, 2.4], [2, 2.2, 6.4], 34], [1, [-2.8, 1.5, 3.0], [2, 2.0, 6.4], 34]], reservoir: [[0, [-40, 8.5, 0], [20, 4.6, 0], 48], [1, [-10, 8.5, 0], [40, 4.6, 0], 48]],
    pools: [[0, [-46, 24, 54], [90, -2, -5], 40], [1, [-52, 30, 62], [100, -2, -5], 40]], grid: [[0, [100, 70, 1700], [-330, 60, 600], 34], [1, [0, 90, 1500], [-380, 60, 500], 34]],
    gens: [[0, [-38, 3.5, 4.5], [0, 2, -3], 44], [1, [-8, 3.5, 4.5], [30, 2, -3], 44]], cool: [[0, [-6, 5, 8], [0, 1.5, 0], 42], [1, [4, 5, 8], [6, 1.5, 0], 42]],
    intake: [[0, [-14, 4, 8], [-6, 3, 0], 40], [1, [-8, 4, 8], [0, 3, 0], 40]], valve: [[0, [-3, 4, 6.5], [2, 3, 0], 40], [1, [-1, 3.6, 5.2], [2, 3, 0], 40]], filter: [[0, [-6, 4.5, 7], [0, 3, 0], 40], [1, [3, 4.5, 7], [0, 3, 0], 40]] }[v];
  const cam = camera(42, exterior || v === 'pools' ? 0.5 : 0.05, 6000), onT = p.on ? at(p.on) : 1.0;
  return { scene, cam,
    overlay: (ctx, lt, d) => {
      tag(ctx);
      if (v === 'seep') LBL(ctx, 'SPRING WATER FROM THE ROCK', cam, V(3, 2.6, 6.8), clamp((lt - 0.8) / 0.4), { dx: 120, dy: -200 });
      if (v === 'reservoir') { const names = p.names || ['DRINKING WATER', 'INDUSTRIAL WATER', 'FUEL'], n = names.length, i = Math.min(n - 1, Math.floor(lt / (d / n))); pill(ctx, names[i], W / 2, 220, 40, names[i] === 'FUEL' ? '#C9A227' : COL.cold, COL.ink, clamp((lt % (d / n)) / 0.3)); }
      if (v === 'pools') { pill(ctx, 'MILLIONS OF GALLONS', W / 2, 200, 40, COL.cold, COL.ink, clamp(lt / 0.3)); pools.forEach((pm, i) => { const P = project(pm.position.clone().add(V(0, 1.5, 12.5)), cam); if (P[2]) pill(ctx, String(i + 1), P[0], P[1] - 40, 30, '#FFFFFF', COL.ink, clamp((lt - onT + 1.4 - i * 0.18) / 0.25)); }); }
      if (v === 'grid') pill(ctx, 'CITY POWER, NORMALLY', W / 2, 220, 38, COL.signal, COL.ink, clamp((lt - 0.8) / 0.4));
      if (v === 'gens') pill(ctx, '6 DIESEL GENERATORS', W / 2, 220, 40, COL.force, COL.ink, clamp((lt - at(p.on)) / 0.4));
      if (v === 'cool') { LBL(ctx, 'COLD WATER IN', cam, V(-10, 0.6, 3.4), clamp((lt - 0.6) / 0.4), { dx: -80, dy: -160, color: COL.cold }); LBL(ctx, 'HOT WATER BACK', cam, V(8, 0.6, 2.4), clamp((lt - 1.6) / 0.4), { dx: 120, dy: -200, color: COL.hot, fg: '#FFFFFF' }); }
      if (v === 'valve') LBL(ctx, 'BLAST VALVE', cam, V(2, 4.6, 0), clamp((lt - at(p.on) + 0.1) / 0.35), { dx: 140, dy: -170 });
      if (v === 'filter') LBL(ctx, 'FILTERS', cam, V(0, 4.4, 0), clamp((lt - 0.6) / 0.4), { dx: 140, dy: -170 });
      if (v === 'intake') LBL(ctx, 'AIR INTAKE', cam, V(-20, 4.6, 0), clamp((lt - 0.6) / 0.4), { dx: 100, dy: -170 });
    },
    update(lt, t, d) {
      const k = clamp(lt / Math.max(d, 1)), dist = path(cam, keys, k);
      if (water) { water.material.emissiveIntensity = 0.35 + 0.1 * Math.sin(t * 2); }
      const fa = flow.geometry.attributes.position, fb = flow2.geometry.attributes.position;
      for (let i = 0; i < 500; i++) { const u = (t * 0.25 + i / 500) % 1;
        if (v === 'seep') fa.setXYZ(i, 2 + (hash(i) - 0.5) * 0.3, 4.5 - u * 4.4, 6.8 - u * 1.8);
        else if (v === 'intake') fa.setXYZ(i, -20 + u * 40, 3 + (hash(i) - 0.5) * 2.4, (hash(i * 3) - 0.5) * 2.4);
        else if (v === 'cool') fa.setXYZ(i, -30 + u * 60, 0.6 + (hash(i) - 0.5) * 0.25, 3.4 + (hash(i * 3) - 0.5) * 0.25);
        else if (v === 'filter') fa.setXYZ(i, -18 + u * 18, 3 + (hash(i) - 0.5) * 2.6, (hash(i * 3) - 0.5) * 2.6);
        else if (v === 'grid') { const pt = Math.floor(u * 4.999), f = u * 5 - pt, A = pylons[pt].position, B = pylons[pt + 1].position; fa.setXYZ(i, lerp(A.x, B.x, f), lerp(A.y, B.y, f) + 28 - Math.sin(f * Math.PI) * 3, lerp(A.z, B.z, f)); } }
      fa.needsUpdate = true;
      for (let i = 0; i < 300; i++) { const u = (t * 0.25 + i / 300) % 1; if (v === 'cool') fb.setXYZ(i, 30 - u * 60, 0.6 + (hash(i) - 0.5) * 0.25, 2.4 + (hash(i * 3) - 0.5) * 0.25); else if (v === 'filter') fb.setXYZ(i, 0.2 + u * 18, 3 + (hash(i) - 0.5) * 2.4, (hash(i * 3) - 0.5) * 2.4); } fb.needsUpdate = true;
      if (v === 'filter') { flow2.material.color.set('#EAF6FF'); flow.material.color.set('#8A6E52'); flow.material.blending = THREE.NormalBlending; }
      gens.forEach((g, i) => { g.lamp.material.emissiveIntensity = v === 'gens' ? 3 * smooth(onT + i * 0.3, onT + i * 0.3 + 0.2, lt) : 3; g.lamp.material.color.set(v === 'gens' ? '#38E07A' : '#38E07A'); g.lamp.material.emissive.set('#38E07A'); g.position.y = 0.01 * Math.sin(t * 40 + i) * (v === 'gens' && lt > onT + i * 0.3 ? 1 : 0); });
      if (scene.userData.crowd) scene.userData.crowd.update(lt);
      if (valve) { const s = smooth(onT - 0.1, onT + 0.05, lt); valve.rotation.y = lerp(0, Math.PI / 2, 1 - s); }
      if (v === 'valve') shake(cam, t, 0.03 * Math.exp(-Math.max(0, lt - onT) * 3) * (lt > onT ? 1 : 0));
      return { ...LOOK, focus: dist, ao: exterior ? 0 : 0.5, bloom: 0.2 };
    } };
}
