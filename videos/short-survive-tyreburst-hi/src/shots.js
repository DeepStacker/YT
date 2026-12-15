// "Tyre phat jaye to kya kare" (Survive It, Hindi, 2026-12-12). One world: a six-lane concrete expressway across flat
// north-Indian farmland on a hot afternoon that turns golden by the end. India drives on the left: our carriageway is the
// left half (paved shoulder, lanes 1-3), the median (kerb, crash barrier, oleander) on the right, the opposite carriageway
// beyond it. Your blue hatchback (you at the wheel, right-hand drive) runs at 100 km/h in the fast lane when the
// front-right tyre bursts. Run A (lines 0-4): the yank towards the median, the panicked brake, the spin in slow motion,
// frozen a hand's width from the barrier at "रुकिए", then the world runs backwards to the burst. Run B (lines 5-9): both
// hands on the wheel, a moment of accelerator, the foot off, the car coasts down, a gentle brake, hazards, the shoulder.
// Then the reasons in the same world: a soft tyre flexing and heating on the hot concrete, a pressure gauge on the valve,
// and from above the burst wheel's drag (one red arrow) that a hard brake turns into a spin (a red ghost of your car).
// The world's state is a pure function of film time; run A follows a story clock that slows, freezes and rewinds.
import * as THREE from 'three';
import { T, L, Le, Wd } from './core/timing.js';
import { rail } from './core/world.js';
import { preload, surface } from './core/library.js';
import { packVehicle, cabin } from './core/sink.js';
import { hash, smooth, lerp, V, clamp, sky } from './core/snow.js';
import { people, libsFor } from './core/people.js';
import { act, reachTo } from './core/motion.js';
import { outfit } from './core/outfit.js';
import { emitter } from './core/emit.js';
import { reach, san } from './core/rig.js';

const YOU = 'male-adult-17';                       // a desi-m avatar (people.js AVATARS['desi-m']), the series' driver
const ACTS = ['sit', 'kneel', 'idle'];
const MODELS = ['cars-generic', 'truck-box', `char-rb-${YOU}`, 'tex-concrete', 'tex-asphalt', 'hdri-sky-day'];
const BLUE = '#1F63D8', RED = '#FF3B2F', HOT = '#FF5A1F', SHIRT = '#2E8B57', AMBER = '#FFA51F';
const LANE = [-9.25, -5.75, -2.25];                // our lanes' centres (lane 1 by the shoulder, lane 3 by the median)
const OPP = [4.45, 7.95, 11.45];                   // the opposite carriageway (traffic towards +z)
const EDGE_L = -11.0, MED0 = -0.3, BAR = -0.08, MED1 = 2.7, EDGE_R = 13.2, SHOULDER = -12.35;
const V100 = 27.8;                                 // 100 km/h in m/s
const CY = 0.0;
const CAB = V(0, CY, -0.12);

// ---------- small builders ----------
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...o });
const mesh = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent?.add(o); return o; };
function canvasTex(w, h, draw, repeat = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; return t; }
const GLOW_TEX = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,0.7)'); g.addColorStop(0.55, 'rgba(255,255,255,0.15)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
function glow(color, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false }));
  s.scale.setScalar(size); s.renderOrder = 5; return s; }
/** a strip along the road from s0 to s1 (road runs to -z); f(s) gives the cross-section points [x, y] left to right */
function strip(s0, s1, step, f, m, parent) {
  const rows = [], pos = [], uv = [], idx = []; for (let s = s0; s <= s1 + 1e-6; s += step) rows.push(s);
  const n = f(rows[0]).length;
  rows.forEach((s) => { const pts = f(s); let acc = 0; pts.forEach(([x, y], i) => { if (i) acc += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); pos.push(x, y, -s); uv.push(acc / 4, s / 4); }); });
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n - 1; i++) { const a = r * n + i, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return mesh(g, m, parent);
}
/** an instanced box laid out by a list of [x, y, z, sx, sy, sz, yaw] */
function boxes(list, m, parent) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  list.forEach(([x, y, z, sx, sy, sz, yaw = 0], i) => { Q.setFromAxisAngle(V(0, 1, 0), yaw); M.compose(V(x, y, z), Q, V(sx, sy, sz)); im.setMatrixAt(i, M); }); im.receiveShadow = true; parent.add(im); return im; }
function arrow(color) {   // a flat 3D force arrow lying on the road, pointing +z from its origin; length set by scale.z
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.92, depthTest: false });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 1), m); shaft.position.z = 0.5; g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 3), m); head.rotation.x = Math.PI / 2; head.position.z = 1.0; head.scale.set(1, 1, 0.25); g.add(head);
  g.renderOrder = 20; shaft.renderOrder = head.renderOrder = 20;
  g.set = (len) => { g.visible = len > 0.05; shaft.scale.z = len; shaft.position.z = len / 2; head.position.z = len + 0.15; };
  return g; }

export async function buildShots(script, E) {
  window.__modelsUsed = [...MODELS, ...libsFor(ACTS)];
  await preload([`char-rb-${YOU}`, 'tex-concrete', 'tex-asphalt', ...libsFor(ACTS)]);
  const DUR = T.dur, w = (word, line) => Wd(word, line);
  const env = await E.environment('hdri-sky-day');
  const focal = E.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(20)));

  // ---------- the clock of the story ----------
  const t = {
    dharam: w('धड़ाम', 0), divider: w('डिवाइडर', 1), dabaya: w('दबाया', 2), ghoom: w('घूम', 2), aathvan: w('आठवाँ', 3), rukiye: w('रुकिए', 4),
    kaskar: w('कसकर', 5), seedha: w('सीधा', 5), ajeeb: w('अजीब', 6), accel: w('एक्सिलरेटर', 6), seedhi: w('सीधी', 6),
    uthaiye: w('उठाइए', 8), dheemi: w('धीमी', 8), halka: w('हल्का', 9), hazard: w('हैज़र्ड', 9), kinare: w('किनारे', 9),
    garmi: w('गर्मी', 10), tapta: w('तपता', 10), hawa: w('हवा', 11), link: w('लिंक', 11), ghaseet: w('घसीटता', 12), brake13: w('ब्रेक', 13), ghuma: w('घुमाता', 13),
  };
  const tB = clamp(t.dharam - 0.15, 0.85, 1.35);                       // the burst: on screen by 1.5 s (2026-12-07 hook rule)
  const tK = t.dabaya - 0.3;                                          // run A: the foot stamps the brake
  const SPIN = Math.max(2.6, (L(3) + 1.1 - tK) * 1.25);               // the spin lasts into line 3 so it can run there in slow motion

  // ---------- run A (the wrong way): lateral place, heading and speed by story time ----------
  const pullA = (s) => smooth(tB, tB + 2.1, s);
  const spinK = (s) => { const u = clamp((s - tK) / SPIN); return 1 - (1 - u) * (1 - u); };   // the yaw races, then slows as the car scrubs speed
  const xA = (s) => LANE[2] + 0.5 * pullA(s) + 1.35 * smooth(tK + 0.15, tK + SPIN, s);
  const yawA = (s) => -0.09 * pullA(s) - 1.25 * spinK(s);              // negative: the nose swings right, towards the median
  const vA = (s) => (s < tK ? V100 : Math.max(3, V100 - 7.2 * (s - tK)));
  const DT = 1 / 240, NA = Math.ceil((L(5) + 2) / DT) + 2, SA = new Float64Array(NA);
  for (let k = 1; k < NA; k++) SA[k] = SA[k - 1] + 0.5 * (vA((k - 1) * DT) + vA(k * DT)) * DT;
  const look = (arr, n, tt) => { const x = clamp(tt / DT, 0, n - 1.001), i = Math.floor(x), f = x - i; return arr[i] * (1 - f) + arr[i + 1] * f; };
  const sA = (s) => look(SA, NA, s);
  // the freeze: the first story moment the car's front-right corner comes within a hand's width of the barrier
  let CS = V(1.75, 1.5, 4.0);                                         // replaced by the model's size below
  const cornerX = (s) => { const y = yawA(s), hx = CS.x / 2, hz = CS.z / 2; let m = -99; for (const [a, b] of [[hx, -hz], [-hx, -hz], [hx, hz], [-hx, hz]]) m = Math.max(m, xA(s) + a * Math.cos(y) + b * Math.sin(y)); return m; };
  // ---------- run B (the right way), film time ----------
  const B0 = L(5) - 0.05, tStop = Le(9) + 0.25;
  const yawB = (tt) => -0.085 * smooth(B0, B0 + 0.5, tt) * (1 - 0.55 * smooth(t.kaskar - 0.2, t.seedha + 0.3, tt)) * (1 - smooth(t.accel - 0.1, t.seedhi + 0.4, tt))
    + 0.07 * smooth(t.halka - 0.3, t.hazard + 0.4, tt) * (1 - smooth(t.kinare - 0.2, tStop, tt));
  const xB = (tt) => LANE[2] + 0.42 * smooth(B0, t.kaskar + 0.4, tt) - 0.3 * smooth(t.accel, t.seedhi + 0.5, tt) - (LANE[2] + 0.12 - SHOULDER) * smooth(t.halka - 0.35, tStop - 0.1, tt);
  const vB = (tt) => Math.max(0, V100 + 0.7 * smooth(t.accel, t.accel + 0.4, tt) * (1 - smooth(t.uthaiye - 0.3, t.uthaiye + 0.2, tt))
    - (V100 - 11) * smooth(t.uthaiye - 0.1, L(9) + 0.2, tt) - 11 * smooth(t.halka - 0.1, tStop, tt));
  const NB = Math.ceil((DUR + 2) / DT) + 2, SB = new Float64Array(NB);
  const sB0 = () => sA(tB + 0.25);
  for (let k = 1; k < NB; k++) { const a = (k - 1) * DT, b = k * DT; SB[k] = SB[k - 1] + (b > B0 ? 0.5 * (vB(Math.max(a, B0)) + vB(b)) * (b - Math.max(a, B0)) : 0); }
  const sB = (tt) => sB0() + look(SB, NB, tt);
  // the world's own clock (traffic): run A's story clock, then from the burst again in run B
  // ---------- the second take for the reasons (lines 10-13), well down the road ----------
  const sC = (tt) => 1100 + 25 * (tt - L(10));

  // ---------- the world ----------
  const S = new THREE.Scene(); S.environment = env; S.environmentIntensity = 0.55; S.fog = new THREE.Fog('#E8DCC2', 140, 1300);
  const SKY = sky(1400); S.add(SKY); SKY.u.zenith.value.set('#5F95D2'); SKY.u.horizon.value.set('#EFE4CF'); SKY.u.glow.value = 0.7;
  const hemi = new THREE.HemisphereLight('#DCE8F6', '#A08C62', 1.05); S.add(hemi);
  const sun = new THREE.DirectionalLight('#FFF0D6', 3.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 160 }); S.add(sun, sun.target);
  // the sun sinks through the Short: hot white afternoon at the burst, golden at the end card
  const sunDir = (tt) => { const k = smooth(0, DUR, tt), el = THREE.MathUtils.degToRad(lerp(58, 17, k)), az = THREE.MathUtils.degToRad(lerp(35, 18, k));
    return V(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az)); };
  // the carriageways: pale concrete, with transverse joints every 5 m; the paved shoulders in asphalt
  const conc = surface('tex-concrete', [0.5, 0.5], { color: '#C9C3B6', roughness: 0.88 }); conc.map = null; conc.needsUpdate = true;
  const asph = surface('tex-asphalt', [0.5, 0.5], { color: '#6F6C68', roughness: 0.92 });
  const S0 = -300, S1 = 2200;
  strip(S0, S1, 5, () => [[EDGE_L, 0], [MED0, 0]], conc, S);
  strip(S0, S1, 5, () => [[MED1, 0], [EDGE_R, 0]], conc, S);
  strip(S0, S1, 5, () => [[-14.0, -0.02], [EDGE_L, 0]], asph, S);
  strip(S0, S1, 5, () => [[EDGE_R, 0], [16.0, -0.02]], asph, S);
  const lineW = new THREE.MeshStandardMaterial({ color: '#F4F1E8', roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  const lineY = new THREE.MeshStandardMaterial({ color: '#E9B92C', roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const [x, m] of [[EDGE_L + 0.2, lineW], [MED0 - 0.25, lineY], [MED1 + 0.25, lineY], [EDGE_R - 0.2, lineW]]) strip(S0, S1, 5, () => [[x - 0.08, 0.008], [x + 0.08, 0.008]], m, S);
  { const list = []; for (let s = S0; s < S1; s += 12) for (const x of [-7.5, -4.0, 6.2, 9.7]) list.push([x, 0.009, -s, 0.14, 0.01, 6]);
    boxes(list, lineW, S); }
  { const list = []; for (let s = S0; s < S1; s += 5) { list.push([(EDGE_L + MED0) / 2, 0.004, -s, MED0 - EDGE_L, 0.006, 0.05]); list.push([(MED1 + EDGE_R) / 2, 0.004, -s, EDGE_R - MED1, 0.006, 0.05]); }
    boxes(list, std('#8F897D', { roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 }), S); }
  // the median: kerbs, soil, oleander bushes, a W-beam crash barrier on each side
  const kerb = std('#D8D4CB', { roughness: 0.85 }), soilM = std('#8E7553', { roughness: 0.95 });
  strip(S0, S1, 5, () => [[MED0, 0], [MED0, 0.18], [MED0 + 0.25, 0.18]], kerb, S);
  strip(S0, S1, 5, () => [[MED1 - 0.25, 0.18], [MED1, 0.18], [MED1, 0]], kerb, S);
  strip(S0, S1, 5, () => [[MED0 + 0.25, 0.18], [MED1 - 0.25, 0.18]], soilM, S);
  const beamM = new THREE.MeshPhysicalMaterial({ color: '#C3C8CC', metalness: 0.85, roughness: 0.35, side: THREE.DoubleSide });
  for (const x of [BAR, MED1 - 0.4 + 0.08]) strip(S0, S1, 5, () => [[x, 0.48], [x - 0.04, 0.6], [x, 0.66], [x - 0.04, 0.76]], beamM, S);
  { const list = []; for (let s = S0; s < S1; s += 2) for (const x of [BAR + 0.12, MED1 - 0.32 + 0.08]) list.push([x, 0.42, -s, 0.1, 0.84, 0.12]); const pm = boxes(list, phys('#70767B', { metalness: 0.6, roughness: 0.5 }), S); pm.castShadow = true; }
  { const n = Math.floor((S1 - S0) / 2.2), leaf = std('#2F6A2A', { roughness: 0.85 }), flower = std('#E86A9A', { roughness: 0.7 });
    const bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), leaf, n), fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), flower, n * 4), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) { const s = S0 + i * 2.2 + hash(i) * 0.8, x = 1.2 + (hash(i * 3.1) - 0.5) * 0.4, r = 0.7 + 0.3 * hash(i * 1.7);
      M.compose(V(x, 0.18 + r * 0.8, -s), Q, V(r, r * 1.15, r * 0.9)); bush.setMatrixAt(i, M);
      for (let k = 0; k < 4; k++) { const a = hash(i * 7 + k) * 6.28, h = 0.4 + 0.5 * hash(i * 11 + k); M.compose(V(x + Math.cos(a) * r * 0.85, 0.18 + r * (0.5 + h), -s + Math.sin(a) * r * 0.85), Q, V(1, 1, 1)); fl.setMatrixAt(i * 4 + k, M); } }
    bush.castShadow = true; S.add(bush, fl); }
  // the land: earth verges, then harvested wheat fields to the horizon, eucalyptus rows and lone trees, a village tank of trees far off
  const field = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#C9A866'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++) { x.fillStyle = i % 2 ? 'rgba(150,118,62,0.35)' : 'rgba(222,196,130,0.35)'; x.fillRect(0, i * 8, w, 4); }
    for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(${110 + 60 * Math.random()},${90 + 40 * Math.random()},50,0.25)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [60, 120]) });
  strip(S0, S1, 10, () => [[-600, -0.4], [-16, -0.25], [-14.0, -0.02]], field, S);
  strip(S0, S1, 10, () => [[16.0, -0.02], [18, -0.25], [600, -0.4]], field, S);
  { const far = mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ color: '#B89A5E', roughness: 1 }), S); far.rotation.x = -Math.PI / 2; far.position.set(0, -0.6, -900); far.receiveShadow = false; }
  { const n = 1400, leaf = std('#4B6B32', { roughness: 0.9 }), leaf2 = std('#5E7A3A', { roughness: 0.9 }), trunkM = std('#BDB3A2', { roughness: 0.9 });
    const crowns = [new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), leaf, n), new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), leaf2, n)], trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.16, 1, 6), trunkM, n);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) { trunks.setMatrixAt(i, Z0); crowns[0].setMatrixAt(i, Z0); crowns[1].setMatrixAt(i, Z0); }
    for (let i = 0; i < n; i++) { const side = hash(i * 1.3) < 0.5 ? -1 : 1, row = hash(i * 2.9) < 0.55;   // eucalyptus rows along the field edges, lone trees beyond
      const s = S0 + hash(i * 3.9) * (S1 - S0), d = row ? 22 + Math.floor(hash(i * 5.1) * 3) * 90 : 30 + Math.pow(hash(i * 2.3), 1.4) * 420;
      const x = side < 0 ? -d - 2 : EDGE_R + d, tall = row ? 9 + 5 * hash(i * 6.1) : 5 + 3 * hash(i * 6.1), cw = row ? 1.4 + 0.6 * hash(i) : 2.6 + 1.2 * hash(i);
      M.compose(V(x, tall * 0.4 - 0.3, -s), Q, V(0.9, tall * 0.8, 0.9)); trunks.setMatrixAt(i, M);
      M.compose(V(x, tall * 0.85, -s), Q, V(cw, row ? tall * 0.32 : cw * 0.75, cw)); crowns[i % 2].setMatrixAt(i, M); }
    for (const m of [trunks, ...crowns]) { m.castShadow = true; S.add(m); } }
  // overhead power line far out on the right: lattice-free steel poles and three sagging conductors
  { const poles = [], pm = phys('#8D9297', { metalness: 0.6, roughness: 0.5 }); for (let s = S0; s < S1; s += 60) poles.push([70, 7, -s, 0.35, 14, 0.35]); boxes(poles, pm, S);
    const wireM = new THREE.LineBasicMaterial({ color: '#4A4E52' });
    for (const dy of [13.2, 12.4, 11.6]) { const pts = []; for (let s = S0; s < S1; s += 4) { const u = ((s - S0) % 60) / 60; pts.push(V(70, dy - 1.6 * 4 * u * (1 - u), -s)); } S.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireM)); } }

  // ---------- vehicles ----------
  const paint = (car, c, metal = 0.45) => { car.traverse((o) => { if (o.isMesh && /body/i.test(o.name + (o.material?.name || '')) && !/glass|optic/i.test(o.name + (o.material?.name || ''))) { o.material.map = null; o.material.color?.set(c); o.material.metalness = metal; o.material.roughness = 0.28; o.material.side = THREE.FrontSide; o.material.needsUpdate = true; } }); return car; };
  const cloneV = (proto) => { const c = proto.clone(true); c.traverse((o) => { if (o.isMesh) o.material = o.material.clone(); }); c.userData = { ...proto.userData }; return c; };
  const hatchP = await packVehicle('cars-generic', 'Hatchback_Body', 4.0, { withWheels: true, square: true });
  const sedanP = await packVehicle('cars-generic', 'Sedan_Body', 4.5, { withWheels: true, flip: true, square: true });
  const truckP = await packVehicle('truck-box', 'Truck', 7.6, { flip: true });
  const rig = (car) => { car.updateMatrixWorld(true); const wheels = [], found = []; car.traverse((o) => { if (/^Wheel_/.test(o.name) && !/_0$/.test(o.name)) found.push(o); });
    for (const o of found) { const b = new THREE.Box3().setFromObject(o), c = b.getCenter(V()), r = b.getSize(V()).y / 2; const piv = new THREE.Group(); piv.position.copy(c); car.add(piv); piv.updateMatrixWorld(true); piv.attach(o);
      const meshes = []; o.traverse((m) => { if (m.isMesh) meshes.push(m); }); wheels.push({ piv, r, c, meshes }); }
    return wheels; };
  const xrayMat = (color, rim, base) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) } },
    vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 c; varying vec3 vN, vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(c * (0.7 + 0.8 * f), ${base.toFixed(3)} + ${rim.toFixed(3)} * pow(f, 2.2)); }` });
  const ghostCyan = xrayMat('#7FD8FF', 0.8, 0.10), ghostRed = xrayMat('#FF4A3D', 0.85, 0.14), wheelRed = new THREE.MeshBasicMaterial({ color: '#FF3B2F', toneMapped: false });

  // your car
  const car = paint(cloneV(hatchP), BLUE, 0.5); S.add(car); CS = car.userData.size.clone();
  const wheels = rig(car); const carMeshes = []; car.traverse((o) => { if (o.isMesh) { carMeshes.push(o); o.userData.orig = o.material; } });
  carMeshes.filter((o) => /glass/i.test(o.name + (o.material?.name || ''))).forEach((o) => { o.material.transparent = true; o.material.opacity = 0.3; o.material.color?.set('#2A3440'); o.material.depthWrite = false; });
  const wheelAt = (W, front, left) => W.find((q) => (q.c.z < 0) === front && (q.c.x < 0) === left) || W[0];
  /** every mesh of a wheel, tyre included (the rig skips the tyre meshes named *_0): the meshes centred within its radius */
  const wheelParts = (cr, q) => { cr.updateMatrixWorld(true); const out = []; cr.traverse((m) => { if (!m.isMesh) return; const c = cr.worldToLocal(new THREE.Box3().setFromObject(m).getCenter(V()));
    if (c.distanceTo(q.c) < q.r * 1.05) out.push(m); }); return out; };
  const FR = wheelAt(wheels, true, false), RL = wheelAt(wheels, false, true), WR = FR.r; FR.meshes = wheelParts(car, FR);
  // lamps: brake lights and the four hazard blinkers
  const lamp = (c, x, y, z, size, parent) => { const g = glow(c, size); g.position.set(x, y, z); parent.add(g); return g; };
  const mkLamps = (cr, size) => ({ tails: [-1, 1].map((sd) => lamp('#FF2A1A', sd * (size.x / 2 - 0.22), 0.86, size.z / 2 + 0.03, 0.55, cr)),
    haz: [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => lamp(AMBER, sx * (size.x / 2 - 0.12), sz < 0 ? 0.72 : 0.9, sz * (size.z / 2 + 0.04), 0.5, cr)) });
  const lampsA = mkLamps(car, CS);
  // the burst wheel: the model's front-right wheel hides; a rim on a collapsed, torn tyre takes its place, one strip flapping
  const flat = new THREE.Group(); flat.position.copy(FR.c); car.add(flat); flat.visible = false;
  const rimG = new THREE.Group(); flat.add(rimG);
  { const rm = phys('#B8BDC2', { metalness: 0.9, roughness: 0.3 }); const disc = mesh(new THREE.CylinderGeometry(WR * 0.66, WR * 0.66, 0.17, 32), rm, rimG); disc.rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const sp = mesh(new THREE.BoxGeometry(0.02, WR * 1.1, 0.05), phys('#4A4E54', { metalness: 0.7, roughness: 0.4 }), rimG); sp.position.x = 0.09; sp.rotation.x = i / 5 * Math.PI * 2; } }
  const rubber = std('#141416', { roughness: 0.9 });
  { const g = new THREE.TorusGeometry(WR * 0.8, WR * 0.17, 12, 64), p = g.attributes.position;   // collapsed: the bottom pressed flat under the rim, the sides splayed, the tread torn in places
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x); const bot = smooth(-0.1, -0.85, y / (WR * 0.8));
      const torn = 1 - 0.35 * smooth(0.6, 0.95, Math.sin(a * 5 + 1.3)); p.setXYZ(i, x * torn + (1 - torn) * x * 0.8, Math.max(y * (torn * 0.2 + 0.8), -WR * 0.7), z * (1 + 1.6 * bot)); }
    g.computeVertexNormals(); const ty = mesh(g, rubber, flat); ty.rotation.y = Math.PI / 2; }
  for (let k = 0; k < 2; k++) { const f = mesh(new THREE.BoxGeometry(0.1, 0.008, 0.16 + 0.06 * k), rubber, flat); f.position.set(0.06, -WR * 0.62, -0.12 + 0.24 * k); f.rotation.set(0.35 - 0.6 * k, 0.15 * k, 0.25); }
  const flap = mesh(new THREE.BoxGeometry(0.16, 0.012, 0.5), rubber, rimG); flap.position.set(0.02, WR * 0.72, 0.2);
  // rubber strips flung off at the burst (run A only), and the dust of the burst
  const STRIPS = Array.from({ length: 16 }, (_, i) => ({ m: mesh(new THREE.BoxGeometry(0.03 + 0.04 * hash(i), 0.008, 0.08 + 0.16 * hash(i * 3)), rubber, S),
    v: V(2.5 + 5 * hash(i * 2.1), 1.2 + 4 * hash(i * 4.3), -V100 * (0.55 + 0.35 * hash(i * 5.7))), spin: V(9 * hash(i * 6), 14 * hash(i * 8), 7 * hash(i * 9)) }));
  const dust = emitter(220, focal, { size: 0.08, color: '#D9C9A8', edge: '#9C8C70', alpha: 0.45, salt: 3, u: { uSpeed: 2.2, uSpread: 1.4, uLife: 1.6, uRise: 0.3, uRadial: 1 } }); S.add(dust);
  const smoke = emitter(420, focal, { size: 0.14, color: '#E4E4E2', edge: '#A9ADB2', alpha: 0.35, salt: 7, u: { uSpeed: 10, uSpread: 0.9, uLife: 1.5, uRise: 0.4 } }); S.add(smoke);
  // the cabin, mirrored for right-hand drive (as in the brake-fail Short)
  const CB = cabin(); const cab = CB.g; cab.scale.set(-1, 1, 1); cab.position.copy(CAB); car.add(cab);
  for (const k of ['childSeat', 'strap', 'tongue', 'buckle']) CB.P[k].visible = false; CB.P.water(-5, 0, 0);
  cab.children.forEach((o) => { if (o.isGroup && o.children.some((c) => c.geometry?.type === 'ShapeGeometry')) o.visible = false; });
  cab.traverse((o) => { if (o.isMesh && o.material?.isMeshBasicMaterial && o.material.map) o.visible = false;
    if (o.isMesh && o.parent === cab && (o.position.y > 1.5 || o.position.z > 1.5)) o.visible = false;
    if (o.isMesh && o.material === CB.P.glassM) o.visible = false; });
  const doorsPillars = [CB.P.doors[-1], CB.P.doors[1]]; cab.children.forEach((o) => { if (o.isMesh && Math.abs(o.position.x) > 0.7) doorsPillars.push(o); });
  const inLight = new THREE.PointLight('#FFF3E2', 2.2, 3.2, 1.2); inLight.position.set(0.1, 1.35, -0.2); car.add(inLight);
  const footLight = new THREE.PointLight('#FFF3E2', 0, 1.6, 1.4); footLight.position.set(0.05, 0.55, -0.55); car.add(footLight);
  const inside = new THREE.Group(); car.add(inside);
  const dark = phys('#17191D', { roughness: 0.5, clearcoat: 0.3 }), padM = std('#111214', { roughness: 0.85 }), alu = phys('#9AA1A8', { metalness: 0.9, roughness: 0.35 });
  const toe = mesh(new THREE.BoxGeometry(0.75, 0.02, 0.5), std('#24262A', { roughness: 0.95 }), inside); toe.position.set(0.3, CY + 0.12, -0.74); toe.rotation.x = 0.55;
  const firewall = mesh(new THREE.BoxGeometry(1.5, 0.62, 0.03), std('#1E2023', { roughness: 0.9 }), inside); firewall.position.set(0, CY + 0.3, -1.12);
  const pedal = (x, padW, len) => { const p = new THREE.Group(); p.position.set(x, CY + 0.6, -0.8); inside.add(p);
    const arm = mesh(new THREE.BoxGeometry(0.025, len, 0.025), alu, p); arm.position.y = -len / 2; arm.rotation.x = 0.25;
    const pad = mesh(new THREE.BoxGeometry(padW, 0.1, 0.03), padM, p); pad.position.set(0, -len * 0.97, 0.1 * len * 0.97 + 0.02);
    for (let i = 0; i < 4; i++) { const r = mesh(new THREE.BoxGeometry(padW * 0.9, 0.006, 0.006), dark, pad); r.position.set(0, -0.035 + i * 0.023, 0.017); }
    p.userData.pad = pad; return p; };
  const brakeP = pedal(0.34, 0.085, 0.36), clutchP = pedal(0.16, 0.075, 0.36), accP = pedal(0.54, 0.05, 0.34);
  // the instrument cluster: speed, rpm, the gear and a hazard tell-tale
  const clC = document.createElement('canvas'); clC.width = 1024; clC.height = 384; const clX = clC.getContext('2d'); const clT = new THREE.CanvasTexture(clC); clT.colorSpace = THREE.SRGBColorSpace;
  const cluster = mesh(new THREE.PlaneGeometry(0.4, 0.15), new THREE.MeshBasicMaterial({ map: clT, toneMapped: false }), inside); cluster.position.set(0.38, CY + 0.99, -0.8); cluster.rotation.x = -0.25; cluster.castShadow = false;
  let clLast = '';
  const drawCluster = (kmh, haz) => { const r = clamp(kmh * 30, 800, 6500), key = Math.round(kmh * 2) + '|' + haz; if (key === clLast) return; clLast = key;
    const x = clX; x.fillStyle = '#05070A'; x.fillRect(0, 0, 1024, 384);
    const dial = (cx, v, vmax, ticks, lab, num) => { x.strokeStyle = '#2B6FA8'; x.lineWidth = 10; x.beginPath(); x.arc(cx, 205, 150, Math.PI * 0.75, Math.PI * 2.25); x.stroke();
      x.fillStyle = '#9FD3FF'; x.font = '700 30px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle';
      ticks.forEach((tv) => { const a = Math.PI * 0.75 + tv / vmax * Math.PI * 1.5; x.strokeStyle = '#7FB8E6'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx + Math.cos(a) * 126, 205 + Math.sin(a) * 126); x.lineTo(cx + Math.cos(a) * 142, 205 + Math.sin(a) * 142); x.stroke();
        x.fillText(num(tv), cx + Math.cos(a) * 100, 205 + Math.sin(a) * 100); });
      const a = Math.PI * 0.75 + clamp(v / vmax) * Math.PI * 1.5; x.strokeStyle = '#FF5A1F'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, 205); x.lineTo(cx + Math.cos(a) * 135, 205 + Math.sin(a) * 135); x.stroke();
      x.fillStyle = '#FF5A1F'; x.beginPath(); x.arc(cx, 205, 14, 0, 7); x.fill(); x.fillStyle = '#9FD3FF'; x.font = '700 28px Inter'; x.fillText(lab, cx, 330); };
    dial(240, kmh, 160, [0, 20, 40, 60, 80, 100, 120, 140, 160], 'km/h', (v) => String(v));
    dial(784, r, 7000, [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000], 'x1000 rpm', (v) => String(v / 1000));
    x.fillStyle = '#FFFFFF'; x.font = '900 96px Inter'; x.textAlign = 'center'; x.fillText(String(Math.round(kmh)), 512, 170); x.font = '700 28px Inter'; x.fillStyle = '#9FD3FF'; x.fillText('km/h', 512, 230);
    if (haz) { x.fillStyle = '#FF3B2F'; x.beginPath(); x.moveTo(512, 262); x.lineTo(548, 322); x.lineTo(476, 322); x.closePath(); x.fill(); x.fillStyle = '#05070A'; x.beginPath(); x.moveTo(512, 280); x.lineTo(534, 314); x.lineTo(490, 314); x.closePath(); x.fill(); }
    clT.needsUpdate = true; };
  // you: at the wheel, the series' green shirt
  const crowd = people(S, { style: 'real' });
  const you = crowd.add(YOU, { at: [0.38, CAB.z + 0.12], face: Math.PI, seed: 4, scale: 0.9 }); outfit(you, { torso: SHIRT, legs: '#2B2F3A', feet: '#2A2420' }); car.add(you.root); you.act('sit', -100);
  const bone = (n) => you.B[san(n)];
  const LEG = { R: [bone('Bip01 R Thigh'), bone('Bip01 R Calf'), bone('Bip01 R Foot')], L: [bone('Bip01 L Thigh'), bone('Bip01 L Calf'), bone('Bip01 L Foot')] };
  CB.P.seatD.position.z -= 0.22;
  const SEAT = V(0.38, CAB.y + 0.47, CAB.z + 0.12 - 0.22);
  const seatOn = () => { you.root.updateMatrixWorld(true); const pel = car.worldToLocal(you.mover.getWorldPosition(V())); you.root.position.add(V(SEAT.x - pel.x, SEAT.y + 0.1 - pel.y, SEAT.z + 0.06 - pel.z)); you.root.updateMatrixWorld(true); };
  const W2 = (p) => car.localToWorld(p.clone());
  const padWorld = (P, dz = 0.07, dy = 0.06) => { P.updateMatrixWorld(true); return P.userData.pad.localToWorld(V(0, dy, dz)); };
  // you again, outside: kneeling at the parked car with the gauge, then standing clear on the verge
  const you2 = crowd.add(YOU, { at: [SHOULDER - 2, 0], face: Math.PI / 2, seed: 5, scale: 0.9 }); outfit(you2, { torso: SHIRT, legs: '#2B2F3A', feet: '#2A2420' });
  // traffic: a loaded truck in lane 1 and a few cars on the far carriageway, all on the world clock
  const truck = cloneV(truckP); truck.traverse((o) => { if (o.isMesh && !/glass/i.test(o.name + (o.material?.name || ''))) { o.material.map = null; o.material.color?.set('#E8692A'); o.material.roughness = 0.5; o.material.needsUpdate = true; } }); S.add(truck);
  const oncoming = [0, 1, 2, 3, 4, 5].map((k) => { const v = paint(cloneV(k % 2 ? sedanP : hatchP), ['#F2F2EF', '#A9AEB5', '#7A1E1B', '#1F3E78', '#EDEDED', '#2B2B2E'][k], 0.4); S.add(v); return { v, s0: [140, 300, 470, 650, 820, 1000][k], vel: 24 + 2 * (k % 3), x: OPP[k % 3] }; });
  // the second take (lines 10-13): your car again, and the red ghost of the hard brake
  const car2 = paint(cloneV(hatchP), BLUE, 0.5); S.add(car2); const wheels2 = rig(car2); const car2Meshes = []; car2.traverse((o) => { if (o.isMesh) { car2Meshes.push(o); o.userData.orig = o.material; } });
  const FR2 = wheelAt(wheels2, true, false), FL2 = wheelAt(wheels2, true, true); FR2.meshes = wheelParts(car2, FR2); FL2.meshes = wheelParts(car2, FL2);
  const arrow2 = arrow('#FF3B2F'); car2.add(arrow2); arrow2.position.set(FR2.c.x + 0.35, 0.05, FR2.c.z);
  const ghost = cloneV(hatchP); ghost.traverse((o) => { if (o.isMesh) { o.material = ghostRed; o.castShadow = false; } }); S.add(ghost);
  const lampsG = mkLamps(ghost, CS); const arrowG = arrow('#FF3B2F'); ghost.add(arrowG); arrowG.position.set(FR2.c.x + 0.35, 0.05, FR2.c.z);
  // the hot tyre (line 10): a soft tyre on car2's front-left, squashed where it meets the road, its rubber heating up
  const tyreC = document.createElement('canvas'); tyreC.width = 1024; tyreC.height = 128; { const x = tyreC.getContext('2d'); x.fillStyle = '#1A1A1C'; x.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 64; i++) { x.fillStyle = '#0B0B0C'; x.fillRect(i * 16, 30, 7, 68); } x.fillStyle = '#2A2A2D'; x.fillRect(0, 0, 1024, 14); x.fillRect(0, 114, 1024, 14); }
  const tyreT = new THREE.CanvasTexture(tyreC); tyreT.wrapS = tyreT.wrapT = THREE.RepeatWrapping; tyreT.colorSpace = THREE.SRGBColorSpace;
  const hotM = new THREE.MeshStandardMaterial({ map: tyreT, roughness: 0.85, emissive: '#000000' });
  const hot = new THREE.Group(); hot.position.copy(FL2.c); car2.add(hot); hot.visible = false;
  const hotGeo = new THREE.TorusGeometry(FL2.r * 0.78, FL2.r * 0.24, 24, 96), HP0 = hotGeo.attributes.position.array.slice();
  const hotTyre = mesh(hotGeo, hotM, hot); hotTyre.rotation.y = Math.PI / 2;
  const hotRim = new THREE.Group(); hot.add(hotRim);
  { const rm = phys('#C3C8CD', { metalness: 0.9, roughness: 0.28 }); const d = mesh(new THREE.CylinderGeometry(FL2.r * 0.6, FL2.r * 0.6, 0.18, 40), rm, hotRim); d.rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const sp = mesh(new THREE.BoxGeometry(0.03, FL2.r * 1.05, 0.05), phys('#3E4248', { metalness: 0.7, roughness: 0.4 }), hotRim); sp.position.x = -0.095; sp.rotation.x = i / 6 * Math.PI * 2; } }
  const squash = (k) => { const p = hotGeo.attributes.position, R = FL2.r; for (let i = 0; i < p.count; i++) { const x = HP0[i * 3], y = HP0[i * 3 + 1], z = HP0[i * 3 + 2];
      const bot = smooth(-0.35 * R, -1.0 * R, y), floorY = -R * (1.0 - 0.17 * k); p.setXYZ(i, x, Math.max(y, floorY), z * (1 + 0.55 * k * bot)); }
    p.needsUpdate = true; hotGeo.computeVertexNormals(); };
  const shimmer = emitter(300, focal, { size: 0.05, color: '#FFD2A0', edge: '#FF8A40', alpha: 0.18, salt: 11, u: { uSpeed: 0.3, uSpread: 0.5, uLife: 1.8, uRise: 0.35 } }); S.add(shimmer);
  // the pressure gauge (line 11): a digital gauge pressed onto the parked car's rear-left valve, its screen counting up
  const gC = document.createElement('canvas'); gC.width = 256; gC.height = 128; const gX = gC.getContext('2d'); const gT = new THREE.CanvasTexture(gC); gT.colorSpace = THREE.SRGBColorSpace;
  const gauge = new THREE.Group(); S.add(gauge); gauge.visible = false;
  mesh(new THREE.BoxGeometry(0.045, 0.16, 0.03), std('#1E2226', { roughness: 0.5 }), gauge).position.y = 0.06;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.05), new THREE.MeshBasicMaterial({ map: gT, toneMapped: false })); scr.position.set(0, 0.09, 0.0155); scr.rotation.z = -(Math.PI / 2 - 0.35); scr.scale.set(1.4, 0.7, 1); gauge.add(scr);
  const chuck = mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.04, 16), alu, gauge); chuck.position.y = -0.04;
  const fill = new THREE.PointLight('#FFE6C8', 0, 4, 1.5); S.add(fill);
  const valve = mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.045, 12), std('#1A1A1A', { roughness: 0.6 }), car); valve.visible = false;
  let gLast = -1; const drawGauge = (psi) => { const v = Math.round(psi); if (v === gLast) return; gLast = v; gX.fillStyle = '#B9D7A8'; gX.fillRect(0, 0, 256, 128); gX.fillStyle = '#10200E'; gX.font = '900 82px Inter'; gX.textAlign = 'center'; gX.textBaseline = 'middle'; gX.fillText(String(v), 108, 66); gX.font = '800 28px Inter'; gX.fillText('PSI', 214, 86); gT.needsUpdate = true; };

  // ---------- where things are at film time tt ----------
  const runA = (tt) => tt < B0;
  let tF = tK + SPIN;   // story time of the freeze
  for (let s = tK; s < tK + SPIN; s += 0.005) if (cornerX(s) >= BAR - 0.3) { tF = s; break; }
  const tR = t.rukiye, RW0 = Math.max(tR + 0.9, Le(4) - 0.85);
  const ease = (u) => 1 - (1 - u) * (1 - u);
  const ts = (tt) => {                                              // run A's story clock
    if (tt < L(3)) return Math.min(tt, tF - 0.6);
    if (tt < tR) { const a = Math.min(L(3), tF - 0.6); return lerp(a, tF, ease(clamp((tt - L(3)) / Math.max(0.3, tR - L(3))))); }
    if (tt < RW0) return tF;
    return lerp(tF, tB - 0.35, smooth(RW0, B0, tt));
  };
  const wc = (tt) => (runA(tt) ? ts(tt) : tB + 0.25 + (tt - B0));   // the world's clock for the traffic
  const tmp = new THREE.Euler();
  const poseCar = (o, s, x, yaw, roll = 0, pitch = 0) => { o.position.set(x, 0, -s); o.rotation.copy(tmp.set(pitch, yaw, roll, 'YXZ')); o.updateMatrixWorld(true); };
  const hazOn = (tt) => tt > t.hazard - 0.1 && (Math.floor((tt - t.hazard) * 3) % 2 === 0);
  const carState = (tt) => {                                        // your car's pose, speed, pedals and wheel
    if (runA(tt)) { const s = ts(tt), burst = s >= tB;
      return { s: sA(s), x: xA(s), yaw: yawA(s), v: vA(s), burst, story: s, brake: smooth(tK - 0.05, tK + 0.15, s), acc: 0.25 * (1 - smooth(tK - 0.45, tK - 0.25, s)), footB: smooth(tK - 0.45, tK - 0.1, s),
        steer: 0.35 * pullA(s) * (1 - smooth(tK, tK + 0.6, s)) + 1.6 * smooth(tK + 0.1, tK + 1.2, s), haz: false, smoke: s > tK + 0.1 ? 1 : 0, dip: burst ? 1 : 0 }; }
    const s = sB(tt), stopped = tt >= tStop;
    return { s, x: xB(tt), yaw: yawB(tt), v: vB(tt), burst: true, story: tt, brake: 0.3 * smooth(t.halka - 0.1, t.halka + 0.3, tt) * (1 - smooth(tStop + 0.3, tStop + 0.8, tt)),
      acc: 0.2 + 0.25 * smooth(t.accel - 0.1, t.accel + 0.2, tt) * (1 - smooth(t.accel + 1.0, t.uthaiye - 0.2, tt)) - 0.2 * smooth(t.uthaiye - 0.3, t.uthaiye, tt),
      footB: smooth(t.halka - 0.5, t.halka - 0.1, tt), lift: smooth(t.uthaiye - 0.3, t.uthaiye, tt) * (1 - smooth(t.halka - 0.5, t.halka - 0.1, tt)),
      steer: 0.3 * smooth(B0, B0 + 0.4, tt) * (1 - smooth(t.kaskar - 0.1, t.seedha + 0.2, tt)) + 0.12 * Math.sin(tt * 9) * smooth(B0, B0 + 0.3, tt) * (1 - smooth(t.seedha, t.seedhi, tt)) - 0.25 * smooth(t.halka - 0.3, t.hazard, tt) * (1 - smooth(t.kinare, tStop, tt)),
      haz: hazOn(tt), smoke: 0, dip: 1, stopped };
  };
  let CUR = null;
  const state = (tt, o = {}) => {
    const c = CUR = carState(tt);
    poseCar(car, c.s, c.x, c.yaw, -0.045 * c.dip, -0.02 * c.dip);
    wheels.forEach((q) => (q.piv.rotation.x = -c.s / q.r));
    FR.meshes.forEach((m) => (m.visible = !c.burst)); flat.visible = c.burst; rimG.rotation.x = -c.s / WR; flap.rotation.x = 0.5 * Math.sin(c.s * 3.1);
    const inCab = !!(typeof o.inside === 'function' ? o.inside(tt) : o.inside); you.root.visible = inCab; inside.visible = inCab; cab.visible = inCab;
    doorsPillars.forEach((m) => (m.visible = inCab && !o.noDoors));
    carMeshes.forEach((m) => { m.visible = !inCab; }); FR.meshes.forEach((m) => (m.visible = !inCab && !c.burst)); if (inCab) flat.visible = false;
    lampsA.tails.forEach((g) => (g.material.opacity = 0.12 + 0.88 * clamp(c.brake * 3)));
    lampsA.haz.forEach((g) => (g.material.opacity = c.haz ? 1 : 0.0));
    brakeP.rotation.x = 0.45 * c.brake; accP.rotation.x = 0.4 * clamp(c.acc); clutchP.rotation.x = 0; accP.visible = true;
    CB.P.wheel.rotation.z = -c.steer; footLight.intensity = o.foot ? 4 : 0;
    if (inCab) drawCluster(c.v * 3.6, c.haz);
    if (you.root.visible) { you.update(tt); seatOn(); const up = W2(V(0, 1, -0.5)).sub(W2(V(0, 0, 0))).normalize();
      const foot = padWorld(accP).lerp(padWorld(brakeP), c.footB).add(W2(V(0, 0.07 * (c.lift || 0), 0)).sub(W2(V(0, 0, 0))));
      reach(...LEG.R, foot, up, 1); reach(...LEG.L, padWorld(clutchP, 0.14, 0.12), up, 1);
      CB.P.wheel.updateMatrixWorld(true); const rim = [V(0.18, 0, 0), V(-0.18, 0, 0)].map((p) => CB.P.wheel.localToWorld(p)).sort((a, b) => car.worldToLocal(a.clone()).x - car.worldToLocal(b.clone()).x);
      const elbowOut = (side) => W2(V(side * 0.6, -0.4, 0.3)).sub(W2(V(0, 0, 0))).normalize();
      reach(...you.arm.L, rim[0], elbowOut(-1), 1); reach(...you.arm.R, rim[1], elbowOut(1), 1); }
    // the burst: strips, dust and the smoke of the skid (run A's story clock, so they rewind with it)
    const sAt = runA(tt) ? c.story : -1, age = sAt - tB;
    const at0 = (() => { const keep = car.matrixWorld.clone(); poseCar(car, sA(tB), xA(tB), yawA(tB)); const p = car.localToWorld(FR.c.clone()); car.matrixWorld.copy(keep); poseCar(car, c.s, c.x, c.yaw, -0.045 * c.dip, -0.02 * c.dip); return p; })();
    STRIPS.forEach(({ m, v, spin }) => { m.visible = runA(tt) && age > 0 && age < 6; if (!m.visible) return; const k = 1.6, d = (1 - Math.exp(-k * age)) / k;
      const p = at0.clone().add(V(v.x * d, 0, -V100 * age + (V100 + v.z) * d)); p.y = Math.max(0.02, WR + v.y * age - 4.9 * age * age); m.position.copy(p);
      const fly = p.y > 0.03 ? age : 0.4; m.rotation.set(spin.x * fly, spin.y * fly, spin.z * fly); });
    dust.set(Math.max(0, sAt), runA(tt) && age > 0 ? 1 : 0, { uO: at0, uBurst: tB });
    if (c.smoke && runA(tt)) { const p = car.localToWorld(V(FR.c.x, 0.15, FR.c.z)); smoke.set(c.story, Math.min(1, c.smoke), { uO: p, uD: V(0, 0.05, 1).normalize(), uSpeed: Math.max(2, c.v * 0.9) }); } else smoke.set(0, 0);
    // traffic
    const wct = wc(tt); poseCar(truck, 48 + 16.7 * wct, LANE[0], 0); truck.visible = !o.noTraffic;
    oncoming.forEach(({ v, s0, vel, x }) => { poseCar(v, s0 - vel * wct, x, Math.PI); v.visible = !o.noTraffic; });
    // the second take and the ghost
    car2.visible = !!o.car2; ghost.visible = false; hot.visible = false; arrow2.set(0); shimmer.set(0, 0);
    if (car2.visible) { const s2 = sC(tt), yaw2 = o.drag ? -0.06 * smooth(t.ghaseet - 0.2, t.ghaseet + 0.8, tt) * (1 - smooth(L(13), L(13) + 0.8, tt)) : 0;
      poseCar(car2, s2, LANE[2], yaw2); wheels2.forEach((q) => (q.piv.rotation.x = -s2 / q.r));
      car2Meshes.forEach((m) => { m.material = o.xray ? ghostCyan : m.userData.orig; m.castShadow = !o.xray; m.visible = true; });
      if (o.xray) FR2.meshes.forEach((m) => (m.material = wheelRed));
      if (o.hot) { FL2.meshes.forEach((m) => (m.visible = false)); hot.visible = true; const k = smooth(L(10) - 0.05, t.garmi + 0.3, tt);
        squash(0.35 + 0.65 * k); hotRim.rotation.x = -s2 / FL2.r; tyreT.offset.x = -s2 / (FL2.r * 2 * Math.PI) * 1;
        const heat = smooth(t.garmi, t.tapta + 0.5, tt); hotM.emissive.set('#000000').lerp(new THREE.Color('#E0400F'), heat); hotM.emissiveIntensity = 0.04 + 0.22 * heat;
        shimmer.set(tt, 0.3 + 0.7 * heat, { uO: car2.localToWorld(V(FL2.c.x, 0.02, FL2.c.z)), uD: V(0, 1, 0) }); }
      if (o.drag) arrow2.set(1.9 * smooth(t.ghaseet - 0.3, t.ghaseet + 0.5, tt));
      if (o.ghostRun) { ghost.visible = true; const gb = t.brake13 - 0.1, v0 = 25, gs = (q) => (q < gb ? v0 * (q - L(12)) : v0 * (gb - L(12)) + v0 * (q - gb) - 0.5 * 7 * (q - gb) ** 2);
        const q = Math.min(tt, gb + v0 / 7), yawG = -0.06 - 2.3 * smooth(gb + 0.2, t.ghuma + 0.8, tt);
        poseCar(ghost, 1100 + gs(q), LANE[1] + 0.9 * smooth(gb + 0.3, t.ghuma + 0.9, tt), yawG);
        lampsG.tails.forEach((g) => (g.material.opacity = tt > gb ? 1 : 0.1)); lampsG.haz.forEach((g) => (g.material.opacity = 0));
        arrowG.set(1.9 + 2.2 * smooth(gb, gb + 0.6, tt)); arrow2.set(1.9); } }
    // the gauge on the parked car's valve
    gauge.visible = !!o.gauge; valve.visible = !!o.gauge; fill.intensity = o.gauge ? 5 : 0; if (o.gauge) fill.position.copy(car.localToWorld(V(RL.c.x - 1.2, 0.9, RL.c.z + 0.8)));
    if (o.gauge) { valve.position.set(RL.c.x - 0.11, RL.c.y + RL.r * 0.5, RL.c.z + 0.05); valve.rotation.set(0, 0, Math.PI / 2 - 0.35);
      const dirL = V(-Math.cos(0.35), Math.sin(0.35), 0), tip = car.localToWorld(valve.position.clone().addScaledVector(dirL, 0.0225)), k = smooth(L(11) - 0.05, t.hawa + 0.2, tt);
      const dirW = dirL.clone().applyQuaternion(car.quaternion); gauge.position.copy(tip).addScaledVector(dirW, 0.06 + 0.25 * (1 - k)); gauge.quaternion.copy(car.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2 - 0.35)));
      drawGauge(33 * smooth(t.hawa + 0.15, t.hawa + 1.1, tt)); }
    // you outside: kneeling with the gauge, or standing clear behind the verge at the end
    you2.root.visible = !!(o.gauge || o.standing);
    if (o.gauge) { const p = car.localToWorld(V(RL.c.x - 0.75, 0, RL.c.z + 0.2)); act(you2, 'kneel', tt, { place: { x: p.x, z: p.z, face: Math.PI / 2 } }); you2.root.updateMatrixWorld(true);
      reachTo(you2, 'R', gauge.localToWorld(V(0, 0.08, 0)), { w: 1 }); }
    if (o.standing) { const p = car.localToWorld(V(-2.6, 0, 1.2)); act(you2, 'idle', tt, { place: { x: p.x, z: p.z, face: Math.PI * 0.85 } }); }
    // the sun and the shadows follow the subject
    const focus = o.focus === 'car2' ? car2.position : car.position, d = sunDir(tt);
    sun.target.position.copy(focus); sun.position.copy(focus).add(d.clone().multiplyScalar(80)); sun.target.updateMatrixWorld(); SKY.u.sun.value.copy(d);
    sun.color.set('#FFF0D6').lerp(new THREE.Color('#FFC27A'), smooth(L(10), DUR, tt));
  };

  // ---------- sound ----------
  const cues = []; const cue = (time, type, o = {}) => cues.push({ t: +Math.max(0, time).toFixed(3), type, ...o });
  const MW = 'sonniss/gdc2024/InMotionAudio - UK Motorway/';
  cue(0, 'file', { file: MW + 'AMBTraf_Day09_Traffic_NTG4_InMotionAudio_UKMotorwaySamples.wav', start: 2, dur: DUR, loop: true, level: -30, kind: 'ambience', fallback: 'wind' });
  cue(0, 'wind', { dur: L(9), gain: 0.22 });
  cue(tB - 0.02, 'impact', { gain: 0.8 }); cue(tB, 'rip', { gain: 0.45 }); cue(tB + 0.05, 'subdrop', { gain: 0.4 });
  for (let k = 0; k < 6; k++) cue(tB + 0.3 + k * 0.32, 'thump', { gain: 0.18 });                     // the torn tyre slapping round
  cue(t.divider - 0.2, 'heartbeat', { gain: 0.4 });
  cue(tK, 'thud', { gain: 0.45 }); cue(tK + 0.15, 'scrape', { dur: Math.max(0.5, L(3) - tK), gain: 0.4 }); cue(t.ghoom, 'whoosh', { gain: 0.35 });
  cue(L(3), 'riser', { dur: Math.max(0.5, tR - L(3)), gain: 0.2 });
  cue(tR - 0.05, 'silence', { dur: Math.max(0.3, RW0 - tR), fade: 0.05 }); cue(tR - 0.05, 'impact', { gain: 0.35, keep: true });
  cue(RW0, 'rewind', { gain: 0.55 });
  cue(B0 + 0.05, 'whoosh', { gain: 0.3 }); for (let k = 0; k < 5; k++) cue(B0 + 0.2 + k * 0.32, 'thump', { gain: 0.15 });
  cue(t.accel, 'riser', { dur: 0.7, gain: 0.15 });
  cue(L(7) - 0.1, 'whoosh', { gain: 0.25 });
  for (let tt = t.hazard; tt < L(10) - 0.1; tt += 1 / 1.5) { cue(tt, 'tick', { gain: 0.3 }); cue(tt + 1 / 3, 'tick', { gain: 0.22 }); }
  cue(L(10) - 0.05, 'whoosh', { gain: 0.3 }); cue(t.garmi, 'sizzle', { dur: Math.max(0.5, Le(10) - t.garmi), gain: 0.22 });
  cue(t.hawa + 0.15, 'latch', { gain: 0.3 }); cue(t.hawa + 0.25, 'steam', { dur: 0.3, gain: 0.12 });
  cue(L(12) - 0.05, 'whoosh', { gain: 0.3 }); cue(t.ghaseet, 'scrape', { dur: 1.0, gain: 0.25 });
  cue(L(13) - 0.35, 'silence', { dur: 0.3, fade: 0.05 }); cue(t.brake13, 'thud', { gain: 0.35 }); cue(t.brake13 + 0.2, 'scrape', { dur: 1.2, gain: 0.35 }); cue(t.ghuma, 'whoosh', { gain: 0.35 });
  cue(L(14), 'wind', { dur: DUR - L(14), gain: 0.16 });

  // ---------- shots ----------
  const LOOK = (o = {}) => ({ tone: 'neutral', ao: 0, aperture: 0, bloom: 0.2, bloomThreshold: 0.9, exposure: 1.0, vignette: 0.22, warm: 0.08, ...o });
  const shots = [];
  const M_car = new THREE.Matrix4(), M_road = new THREE.Matrix4(), M_car2 = new THREE.Matrix4();
  /** a camera whose rail is written in a moving frame: 'car' (rides on your car), 'road' (follows your car along the road
   *  but not its yaw, so a swerve or a spin shows), 'car2' (rides on the second take) */
  const follow = (keys, frame, o = {}) => { const loc = rail(keys, { near: 0.02, far: 4000 }); const cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.02, 4000);
    cam.go = (tt) => { const s = loc.state(tt), M = frame(); const p = s.p.clone().applyMatrix4(M), l = s.l.clone().applyMatrix4(M); const a = o.shake ? o.shake(tt) : 0;
      if (a) { p.x += (Math.sin(tt * 7.3) + 0.5 * Math.sin(tt * 17.9 + 1)) * a; p.y += (Math.sin(tt * 6.1 + 2) + 0.4 * Math.sin(tt * 21.3)) * a; }
      cam.position.copy(p); cam.fov = s.fov; cam.up.set(0, 1, 0); if (o.up) cam.up.copy(o.up); cam.lookAt(l); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); };
    cam.blur = (tt, k) => loc.blur(tt, k); return cam; };
  const M_ghost = new THREE.Matrix4(); const frames = { car: () => M_car, road: () => M_road, car2: () => M_car2, ghost: () => M_ghost };
  const shot = (a, id, kind, keys, o = {}) => {
    const cam = kind === 'world' ? rail(keys, { shake: o.shake, near: 0.03, far: 4000 }) : follow(keys, frames[kind], o);
    shots.push({ at: a, id, note: o.note || id, scene: S, cam, dip: o.dip ?? false, whoosh: o.whoosh ?? false, cues: a === 0 ? cues : [],
      update(lt, tt) { state(tt, o.st || {}); M_car.copy(car.matrixWorld); M_road.makeTranslation(car.position.x, 0, car.position.z); M_car2.copy(car2.matrixWorld); M_ghost.makeTranslation(ghost.position.x, 0, ghost.position.z);
        cam.go(tt); SKY.position.copy(cam.position);
        const look = LOOK(o.look ? o.look(tt) : {}); look.blur = cam.blur(tt, 0.8); return look; },
      overlay: (ctx, lt, d, tt) => { if (!window.__cleanThumb) o.overlay?.(ctx, cam, tt); } }); };
  const P = (x, y, z) => [x, y, z], K = (time, p, l, fov = 40, ease) => [time, { p, l, fov, ease }];
  const inOut = (a, b, tt, f = 0.3) => smooth(a - f, a + 0.1, tt) * (1 - smooth(b - 0.2, b + 0.05, tt));
  const readout = (ctx, s, k, color = '#FFFFFF', bg = 'rgba(12,16,26,0.72)', y = 300) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = k; ctx.font = '800 56px Inter'; const wd = ctx.measureText(s).width + 72;
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(540 - wd / 2, y - 50, wd, 100, 50); ctx.fill(); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 540, y); ctx.restore(); };
  const tag = (ctx, s, k = 1, y = 380) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = k; ctx.font = '700 30px Inter'; const wd = ctx.measureText(s).width + 40; ctx.fillStyle = 'rgba(10,12,16,0.6)'; ctx.beginPath(); ctx.roundRect(540 - wd / 2, y - 26, wd, 52, 26); ctx.fill();
    ctx.fillStyle = '#E8ECF2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 540, y); ctx.restore(); };
  const freezeLook = (tt) => { const k = smooth(tR - 0.1, tR + 0.15, tt) * (1 - smooth(RW0, RW0 + 0.3, tt)); return { exposure: 1.0 - 0.08 * k, warm: 0.08 - 0.2 * k, vignette: 0.22 + 0.25 * k }; };

  // 0 · hook: low behind-right of your car at 100 km/h, the front-right tyre bursting; then the torn wheel close up
  const tC = Math.min(tB + 1.1, L(1) - 0.6);
  shot(0, 'hook', 'car', [K(0, P(1.45, 0.75, 5.6), P(0.5, 0.45, -1.2), 36), K(tB, P(1.35, 0.65, 4.4), P(0.7, 0.35, -1.3), 34), K(tC - 0.02, P(1.3, 0.55, 3.6), P(0.75, 0.3, -1.3), 32),
    K(tC, P(1.45, 0.4, -2.7), P(0.7, 0.25, -1.25), 40, 'cut'), K(L(1) + 0.05, P(1.35, 0.42, -2.35), P(0.72, 0.25, -1.3), 34)],
    { shake: (tt) => (tt > tB && tt < tB + 0.5 ? 0.06 : 0.02), st: {}, note: 'hook: the front-right tyre bursts at 100 km/h' });
  // 1 · ahead and low on the median side: the nose swings towards the barrier, the torn tyre flapping
  shot(L(1) - 0.05, 'yank', 'road', [K(L(1) - 0.05, P(-3.0, 1.1, -10), P(0.6, 0.6, 0), 36), K(L(2) + 0.05, P(-2.6, 0.95, -7.5), P(0.9, 0.6, 0), 34)],
    { shake: () => 0.03, note: 'the car pulls towards the divider' });
  // 2 · the foot stamps the brake (side cutaway), then from above the car snaps round
  const tTop = Math.min(t.dabaya + 0.3, Le(2) - 1.4);
  shot(L(2) - 0.05, 'brake', 'car', [K(L(2) - 0.05, P(1.55, 0.62, -0.35), P(0.36, 0.3, -0.76), 40), K(tTop - 0.02, P(1.4, 0.55, -0.5), P(0.36, 0.27, -0.82), 36)],
    { st: { foot: true, noDoors: true, inside: true }, shake: () => 0.006, note: 'the foot stamps the brake' });
  shot(tTop, 'spin', 'road', [K(tTop, P(-4.5, 9, 6.5), P(0.2, 0, -2.5), 42), K(L(3) + 0.05, P(-6.5, 12, 2.5), P(0.4, 0, -3.5), 44)],
    { dip: true, note: 'the car spins' });
  // 3 · slow motion: low on the lanes, the car slides broadside towards the barrier; the camera pulls up and away
  shot(L(3) - 0.05, 'slowmo', 'road', [K(L(3) - 0.05, P(-7.5, 1.0, -7), P(-0.5, 0.7, 0), 36), K(lerp(L(3), L(4), 0.55), P(-9.5, 3.5, -10), P(-0.5, 0.6, 0), 40), K(L(4) + 0.05, P(-12, 9, -12), P(-0.6, 0.4, 0), 44)],
    { dip: true, note: 'about one crash in eight', overlay: (ctx, cam, tt) => { readout(ctx, 'हर 8 में 1 हादसा', inOut(t.aathvan - 0.2, Le(3) + 0.1, tt), '#FFD23F'); tag(ctx, 'YEIDA data, 2012-2018', inOut(t.aathvan - 0.2, Le(3) + 0.1, tt) * 0.9); } });
  // 4 · "रुकिए": frozen a hand's width from the barrier; the camera circles the still car, then the world runs back to the burst
  shot(L(4) - 0.05, 'freeze', 'road', [K(L(4) - 0.05, P(-2.5, 1.3, -6.8), P(0.0, 0.6, 0), 36), K(lerp(L(4), RW0, 0.5), P(-6.6, 1.5, -1.5), P(0.0, 0.6, 0), 36), K(RW0, P(-5.0, 1.8, 4.8), P(0.0, 0.6, 0), 38),
    K(B0 + 0.05, P(-2.5, 2.6, 9), P(-0.5, 0.6, -2), 40)],
    { look: freezeLook, note: 'freeze, then rewind to the burst' });
  // 5 · over your shoulder: both hands clamp the wheel as it tugs
  shot(B0, 'hands', 'car', [K(B0, P(0.62, CY + 1.36, 0.36), P(0.38, CY + 0.9, -0.6), 44), K(L(6) + 0.05, P(0.5, CY + 1.24, 0.12), P(0.38, CY + 0.9, -0.6), 36)],
    { dip: true, shake: (tt) => 0.012 * (1 - smooth(t.seedha - 0.2, t.seedha + 0.4, tt)), st: { inside: true }, note: 'both hands on the wheel' });
  // 6 · the right foot presses the accelerator a little; then outside, the car runs straight
  const tOut = Math.min(Le(6) - 1.1, Math.max(t.accel + 0.9, t.seedhi - 0.5));
  shot(L(6) - 0.05, 'accel', 'car', [K(L(6) - 0.05, P(1.4, 0.5, -0.45), P(0.52, 0.28, -0.82), 36), K(tOut - 0.02, P(1.25, 0.45, -0.55), P(0.54, 0.26, -0.86), 30)],
    { st: { foot: true, noDoors: true, inside: true }, note: 'a moment of accelerator' });
  shot(tOut, 'straight', 'road', [K(tOut, P(-2.2, 1.0, -9.5), P(0, 0.6, 0), 34), K(L(7) + 0.05, P(-2.6, 1.3, -11), P(0, 0.6, 0), 36)], { dip: true, note: 'running straight' });
  // 7 · mid ask: the camera rises beside the car, the fields opening behind
  shot(L(7) - 0.05, 'midask', 'road', [K(L(7) - 0.05, P(-4.2, 1.1, -1.5), P(0, 0.7, -0.5), 40), K(L(8) + 0.05, P(-6.5, 5.0, 2.5), P(0, 0.4, -2), 44)], { dip: true, note: 'mid ask' });
  // 8 · the foot comes off; on the cluster the speed falls
  shot(L(8) - 0.05, 'cluster', 'car', [K(L(8) - 0.05, P(0.52, CY + 1.05, -0.42), P(0.38, CY + 0.99, -0.8), 40), K(L(9) + 0.05, P(0.42, CY + 1.03, -0.5), P(0.32, CY + 0.99, -0.8), 34)],
    { st: { inside: true }, note: 'the speed falls' });
  // 9 · hazards on, gently across to the shoulder, stopped
  const t9 = Math.min(t.hazard + 0.6, Le(9) - 1.2);
  shot(L(9) - 0.05, 'hazard', 'road', [K(L(9) - 0.05, P(-0.6, 1.2, 8.5), P(-0.6, 0.7, 0), 34), K(t9, P(-1.4, 1.3, 7.5), P(-1.0, 0.7, 0), 34)], { dip: true, note: 'hazards' });
  shot(t9, 'shoulder', 'world', [K(t9, P(-4.5, 7, -sB(t9) + 16), P(SHOULDER, 0.5, -sB(tStop)), 42), K(L(10) + 0.05, P(-7, 9.5, -sB(tStop) + 20), P(SHOULDER, 0.4, -sB(tStop)), 44)],
    { note: 'on the shoulder' });
  // 10 · macro: a soft tyre flexing on the hot concrete, its rubber heating up
  shot(L(10) - 0.05, 'hottyre', 'car2', [K(L(10) - 0.05, P(-2.4, 0.3, -3.4), P(-0.8, 0.28, -1.3), 34), K(lerp(L(10), L(11), 0.5), P(-1.9, 0.18, -2.3), P(-0.8, 0.22, -1.3), 32),
    K(L(11) + 0.05, P(-2.4, 0.35, -0.45), P(-0.8, 0.22, -1.3), 34)], { dip: true, st: { car2: true, hot: true, focus: 'car2', noTraffic: true }, note: 'the soft tyre heats up' });
  // 11 · a pressure gauge on the valve: 33 PSI
  shot(L(11) - 0.05, 'gauge', 'car', [K(L(11) - 0.05, P(-2.0, 1.0, 2.3), P(-0.9, 0.42, 1.25), 34), K(L(12) + 0.05, P(-1.55, 0.7, 1.75), P(-0.95, 0.45, 1.27), 28)],
    { dip: true, st: { gauge: true }, note: 'check the air' });
  // 12 · from above, your car in x-ray: the burst wheel's drag, one red arrow, turns the nose
  shot(L(12) - 0.05, 'drag', 'car2', [K(L(12) - 0.05, P(-1.5, 11, 1.5), P(0, 0, -0.6), 40), K(L(13) + 0.05, P(-0.6, 8.0, 0.6), P(0.1, 0, -0.6), 40)],
    { dip: true, up: V(0, 0, -1), st: { car2: true, xray: true, drag: true, focus: 'car2', noTraffic: true }, note: 'the drag of the burst tyre' });
  // 13 · payoff: the red ghost brakes hard; its drag arrow swells and it spins away while your car runs straight
  shot(L(13) - 0.05, 'ghost', 'ghost', [K(L(13) - 0.05, P(-3.0, 10, 6), P(1.2, 0, -2.5), 44), K(L(14) + 0.05, P(-6, 14, 9), P(0.5, 0, -4), 46)],
    { dip: true, st: { car2: true, xray: true, ghostRun: true, focus: 'car2', noTraffic: true }, note: 'payoff: the hard brake spins it' });
  // 14 · end: high over the parked car, hazards blinking, the expressway running into the low sun
  shot(L(14) - 0.05, 'end', 'world', [K(L(14) - 0.05, P(SHOULDER - 3.5, 2.0, -sB(tStop) + 9), P(SHOULDER, 0.7, -sB(tStop)), 40), K(DUR, P(SHOULDER + 6, 26, -sB(tStop) + 32), P(SHOULDER + 4, 0, -sB(tStop) - 60), 50)],
    { dip: true, st: { standing: true }, note: 'end card' });

  // thumbnails show the clean picture
  const iv = setInterval(() => { if (!window.OP?.thumbFrame || OP.thumbFrame.wrapped) return; const f = OP.thumbFrame;
    OP.thumbFrame = async (...a) => { window.__cleanThumb = true; try { return await f(...a); } finally { window.__cleanThumb = false; } }; OP.thumbFrame.wrapped = true; clearInterval(iv); }, 20);
  return shots;
}
