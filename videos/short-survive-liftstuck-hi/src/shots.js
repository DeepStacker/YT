// "लिफ्ट में फँस गए तो क्या करें?" (Survive It, Hindi, 2026-12-11; promised by closedoor-hi's end line). One world: a
// residential tower at night during a power cut, cut open from the front (core/world.js cutaway): the lift shaft on the
// right (pit, guide rails, counterweight, the traction machine and its brake in the machine room on top) and the
// corridors on the left, one per floor. The car stops between floors 6 and 7 with you inside (desi-f, saffron top).
// Two runs on one clock: run A (up to line 3) is the wrong move happening: you pry the doors onto concrete, the question
// (will it fall?) while you push the landing doors open at your chest, you climb, the car moves; the rewind (line 4)
// plays run A backwards; run B (line 5 on) is the right way: the bell, the power bank, sitting it out, the well-meant
// pull-out (a red ghost shows how a man died in Chennai in 2024), then why it will not fall: the machine's brake.
// Re-cut to 55 s on 2026-12-12 (docs/decisions.md "Shorts 30-60 s"); the 105 s cut (the phone falling, the bell heard
// in the lobby, the call, the air, ropes and safeties, the rescue device) is in ~/PeelTheStack-masters.
// Every moving part is a pure function of film time (frames render in any order on several browsers).
import * as THREE from 'three';
import { people, libsFor } from './core/people.js';
import { act, reachTo } from './core/motion.js';
import { outfit } from './core/outfit.js';
import { T, L, Le, Wd } from './core/timing.js';
import { cutaway, rail, peel, toScreen } from './core/world.js';
import { partLabel } from './core/ui2d.js';
import { preload, surface, fitNow } from './core/library.js';
import { hash, smooth, lerp, V, clamp } from './core/snow.js';
import { carShell, cabInterior, railT, strand, counterweight, tractionMachine, springBuffer, landingDoors } from './core/lift.js';

const YOU = 'female-adult-11', GUARD = 'wood-male-01';               // desi-f and desi-m avatars (people.js AVATARS)
const ACTS = ['idle', 'still', 'flinch', 'sitground', 'kneel', 'freefall', 'refuse'];
const MODELS = [`char-rb-${YOU}`, `char-rb-${GUARD}`, 'doors-wood', 'plant-potted', 'tex-plaster', 'tex-terrazzo', 'tex-concrete', 'tex-wood'];
const RED = '#FF3B2F', SAFFRON = '#E09A22';
const FH = 3.0, NF = 8;                                             // floor to floor (m), top floor index
const SX0 = -0.95, SX1 = 1.15, SZ = 1.05, WT = 0.2;                 // shaft inside (x, +-z), wall thickness
const CX = 0.1, CW = 0.86;                                          // car centre x; the car's door face is at CX - 0.73
const STOP = 6 * FH + 1.75;                                         // where the car stops: 1.25 m under floor 7, your chest
const LURCH = 0.45;                                                 // how far it drops when it moves in run A
const CWX = 1.0, CWK = STOP + 4.0;                                  // counterweight x; its height is CWK - car height
const SHEAVE = { x: 0.55, y: 28.85, R: 0.45 };
const PIT = -1.6, TOPSLAB = 27.8;
const CORR = { x0: -4.6, x1: -1.15, z0: -1.6, z1: 1.6 };
const ZCUT = 0.62;

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
function boxAt(w, h, d, m, x, y, z, parent) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent?.add(o); return o; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export async function buildShots(script, E) {
  window.__modelsUsed = [...MODELS, 'hdri-city-night', ...libsFor(ACTS)];
  await preload([...MODELS, ...libsFor(ACTS)]);
  const env = await E.environment('hdri-city-night');
  const DUR = T.dur, w = (word, line) => Wd(word, line);

  // ---------- the clock of the story ----------
  const t = {
    atak: w('अटक', 0), aapki: w('आपकी', 0), manzil: w('मंज़िलों', 0),
    kheench: w('खींचते', 1), deewar: w('दीवार', 1), andhera: w('अँधेरा', 1),
    haath3: w('हाथ', 3), tabhi: w('तभी', 3), chal: w('चल', 3),
    chhodiye: w('छोड़िए', 5), dabakar: w('दबाकर', 5),
    battery: w('बैटरी', 6), power: w('पावर', 6), link: w('लिंक', 6),
    khol: w('खोलकर', 7), haath13: w('हाथ', 7),
    nikal: w('निकालते', 8), gap: w('गैप', 8), gir: w('गिर', 8),
    mat: w('मत', 9), tech: w('टेक्नीशियन', 9),
    break: w('ब्रेक', 10), kas: w('कस', 10),
    kal: w('कल', 11),
  };
  t.doorsWide = L(2) + 0.5;                                          // under the question you push the car and landing doors wide
  const B0 = L(5) - 0.05;                                            // run B starts with line 5
  const SIT = Le(6) - 0.4;                                          // the power bank in, you slide down the rear wall
  const CLOSE = L(10) - 0.05;                                        // the guard shuts the doors and leaves as the story turns to the machine
  // run A's story time: the film clock until line 4, then (the rewind) back from the end of line 3 to the start of line 1
  const ts = (tt) => (tt < L(4) - 0.05 ? tt : lerp(Le(3) + 0.1, L(1) + 0.05, smooth(L(4) + 0.05, Le(4) - 0.25, tt)));
  const runB = (tt) => tt >= B0;
  const ghostOn = (tt) => tt >= L(8) - 0.05 && tt < L(9) - 0.05;

  // the car's floor height
  const carY = (tt) => {
    if (!runB(tt)) { const s = ts(tt); let y = STOP + Math.max(0, 0.55 - s) * 1.4;                         // dropping in, then the jolt
      if (s > 0.55 && s < 1.3) y -= 0.05 * Math.sin((s - 0.55) * 22) * Math.exp(-(s - 0.55) * 5);          // the bounce on the ropes
      y -= LURCH * smooth(t.chal - 0.15, t.chal + 0.35, s); return y; }
    return STOP;
  };
  const carDoors = (tt) => {
    if (!runB(tt)) { const s = ts(tt); return 0.12 * smooth(t.kheench - 0.2, t.kheench + 0.4, s) + 0.68 * smooth(t.doorsWide - 0.2, t.doorsWide + 0.6, s); }
    if (tt < L(7) - 0.05) return 0;
    if (tt < CLOSE) return 0.8 * smooth(t.khol - 0.3, t.khol + 0.5, tt);
    return 0.8 * (1 - smooth(CLOSE, CLOSE + 0.45, tt));
  };
  const land7 = (tt) => {
    if (!runB(tt)) { const s = ts(tt); return 0.72 * smooth(t.doorsWide, t.doorsWide + 0.8, s); }
    if (tt < L(7) - 0.05 || tt >= CLOSE + 0.5) return 0;
    return 0.8 * smooth(t.khol - 0.5, t.khol + 0.4, tt) * (1 - smooth(CLOSE, CLOSE + 0.45, tt));
  };
  const cabLight = (tt) => { if (!runB(tt)) { const s = ts(tt); return s < 0.62 ? 1 : 0; } return 0; };   // the power cut: dark from the jolt on

  // ---------- the tower ----------
  const S = new THREE.Scene(); S.environment = env; S.environmentIntensity = 0.05; S.background = new THREE.Color('#05070F');
  const CUT = cutaway(E.renderer, { box: { x: [-6, 2], y: [-3, 33], z: [ZCUT, 9] } });
  const conc = surface('tex-concrete', [2, 6], { color: '#6F6A63', roughness: 0.95 });
  const concDark = surface('tex-concrete', [2, 2], { color: '#3E3B37', roughness: 0.95 });
  const wallC = surface('tex-plaster', [3, 2], { color: '#D9CFBC', roughness: 0.9 });       // corridor walls, warm distemper
  const outer = surface('tex-plaster', [4, 3], { color: '#A9A091', roughness: 0.95 });
  const terr = surface('tex-terrazzo', [3, 2], { color: '#CBBFAE', roughness: 0.38 });       // terrazzo corridor floors
  const ceilM = mat('#E8E4DA', { roughness: 0.92 });
  const shell = new THREE.Group(); S.add(shell);
  const slab = (w2, h, d, x, y, z, m) => boxAt(w2, h, d, m, x, y, z, shell);
  // shaft walls: back, right, front (the front is cut away), the landing wall with a door opening on every floor
  const H0 = PIT, H1 = TOPSLAB;
  slab(SX1 - SX0 + 2 * WT + 0.2, H1 - H0, WT, (SX0 + SX1) / 2 - 0.1, (H0 + H1) / 2, -SZ - WT / 2, conc);
  slab(WT, H1 - H0, 2 * SZ + 2 * WT, SX1 + WT / 2, (H0 + H1) / 2, 0, conc);
  slab(SX1 - SX0 + WT, H1 - H0, WT, (SX0 + SX1) / 2 + WT / 2, (H0 + H1) / 2, SZ + WT / 2, conc);
  const LW = { x: SX0 - WT / 2 }, DZ = 0.5, DH = 2.1;
  slab(WT, H1 - H0, SZ - DZ, LW.x, (H0 + H1) / 2, -(SZ + DZ) / 2, [conc, wallC, conc, conc, conc, conc]);
  slab(WT, H1 - H0, SZ - DZ + WT, LW.x, (H0 + H1) / 2, (SZ + DZ + WT) / 2, [conc, wallC, conc, conc, conc, conc]);
  slab(WT, -H0, 2 * DZ, LW.x, H0 / 2, 0, conc);                                                       // below the ground-floor door
  for (let n = 0; n <= NF; n++) { const y0 = n * FH + DH, y1 = n === NF ? H1 : (n + 1) * FH; slab(WT, y1 - y0, 2 * DZ, LW.x, (y0 + y1) / 2, 0, [conc, wallC, conc, conc, conc, conc]); }
  slab(SX1 - SX0 + 2 * WT, 0.3, 2 * SZ + 2 * WT, (SX0 + SX1) / 2, PIT - 0.15, 0, concDark);                // pit floor
  // the machine room on top: a slab with the rope hole, walls, roof
  slab(0.95, 0.2, 2 * SZ + 2 * WT, SX0 - WT + 0.475, TOPSLAB + 0.1, 0, concDark); slab(0.25, 0.2, 2 * SZ + 2 * WT, SX1 + WT - 0.125, TOPSLAB + 0.1, 0, concDark);
  slab(SX1 - SX0 + 2 * WT, 3.2, WT, (SX0 + SX1) / 2, TOPSLAB + 1.6, -SZ - WT / 2, outer);
  slab(WT, 3.2, 2 * SZ + 2 * WT, SX0 - WT / 2, TOPSLAB + 1.6, 0, outer); slab(SX1 - SX0 + 2 * WT, 0.2, 2 * SZ + 2 * WT, (SX0 + SX1) / 2, TOPSLAB + 3.3, 0, concDark);
  // the corridors, one per floor: terrazzo floor slab, ceiling, back wall with a flat door, the end wall with a window
  for (let n = 0; n <= NF; n++) {
    const y = n * FH, cx = (CORR.x0 + CORR.x1) / 2 - 0.1, cw = CORR.x1 - CORR.x0 + 0.2;
    slab(cw + WT, 0.2, CORR.z1 - CORR.z0 + WT, cx - WT / 2 + 0.1, y - 0.1, (CORR.z0 + CORR.z1) / 2 - WT / 2, [concDark, concDark, terr, ceilM, concDark, concDark]);
    slab(cw, FH - 0.2, WT, cx, y + (FH - 0.2) / 2, CORR.z0 - WT / 2, [outer, outer, outer, outer, wallC, outer]);
    const wx = CORR.x0 - WT / 2;                                                                    // end wall with a window (y 0.9..2.2, z -0.6..0.6)
    slab(WT, FH - 0.2, CORR.z1 - 0.6, wx, y + (FH - 0.2) / 2, (CORR.z1 + 0.6) / 2, [outer, wallC, outer, outer, outer, outer]);
    slab(WT, FH - 0.2, -0.6 - CORR.z0 + WT, wx, y + (FH - 0.2) / 2, (-0.6 + CORR.z0 - WT) / 2, [outer, wallC, outer, outer, outer, outer]);
    slab(WT, 0.9, 1.2, wx, y + 0.45, 0, [outer, wallC, outer, outer, outer, outer]); slab(WT, FH - 0.2 - 2.2, 1.2, wx, y + 2.2 + (FH - 2.4) / 2, 0, [outer, wallC, outer, outer, outer, outer]);
  }
  slab(CORR.x1 - CORR.x0 + WT, 0.2, CORR.z1 - CORR.z0 + WT, (CORR.x0 + CORR.x1) / 2 - WT / 2, (NF + 1) * FH - 0.1, (CORR.z0 + CORR.z1) / 2 - WT / 2, concDark);   // roof over the top corridor
  CUT.add(shell, { cap: '#8A7F72', grain: 0.12 });

  // corridor dressing: a wooden flat door, a floor number by the lift, a plant, a battery emergency light on some floors
  const signM = (n) => mat('#FFFFFF', { roughness: 0.6, map: canvasTex(256, 256, (x, w2, h) => { x.fillStyle = '#1F3B63'; x.fillRect(0, 0, w2, h); x.fillStyle = '#FFFFFF'; x.font = '900 170px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), w2 / 2, h / 2 + 8); }) });
  const emerM = new THREE.MeshStandardMaterial({ color: '#EEE', emissive: '#FFE7B8', emissiveIntensity: 1.4 });
  const emerL = [];
  for (let n = 0; n <= NF; n++) {
    const y = n * FH;
    const door = fitNow('doors-wood', 2.1); door.position.set(-3.1, y, CORR.z0 + 0.03); S.add(door);
    boxAt(0.32, 0.32, 0.02, signM(n), -1.65, y + 1.75, CORR.z0 + 0.012, S);
    if (n % 2 === 0) { const p = fitNow('plant-potted', 1.0); p.position.set(-4.15, y, -1.15); S.add(p); }
    if (n >= 5 || n === 0) { boxAt(0.34, 0.09, 0.06, emerM, -2.2, y + 2.45, CORR.z0 + 0.03, S);
      const l = new THREE.PointLight('#FFE2B0', n === 0 ? 3.2 : 1.6, 5.5, 1.6); l.position.set(-2.2, y + 2.3, -1.2); S.add(l); emerL.push(l); }
  }
  // the lobby: the guard's desk and chair (floor 0)
  const wood = surface('tex-wood', [1, 1], { color: '#6A4428', roughness: 0.6 });
  boxAt(1.2, 0.75, 0.55, wood, -3.6, 0.375, -0.55, S); const chair = new THREE.Group(); chair.position.set(-3.6, 0, 0.05); S.add(chair);
  boxAt(0.45, 0.05, 0.45, mat('#2A2B2F'), 0, 0.46, 0, chair); boxAt(0.45, 0.5, 0.05, mat('#2A2B2F'), 0, 0.72, 0.22, chair);
  for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) boxAt(0.03, 0.44, 0.03, mat('#2A2B2F'), a, 0.22, b, chair);
  // the night city behind the tower
  const cityTex = canvasTex(2048, 1024, (x, w2, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#050A1C'); g.addColorStop(1, '#16182A'); x.fillStyle = g; x.fillRect(0, 0, w2, h);
    for (let b = 0; b < 30; b++) { const bx = hash(b * 3.1) * w2, bw = 70 + hash(b * 5.3) * 150, bh = 260 + hash(b * 7.7) * 620; x.fillStyle = `rgb(${14 + b % 4 * 3},${16 + b % 3 * 3},${26 + b % 5 * 3})`; x.fillRect(bx, h - bh, bw, bh);
      for (let r = 0; r < bh / 34; r++) for (let c = 0; c < bw / 26; c++) if (hash(b * 100 + r * 13 + c * 7) < 0.22) { x.fillStyle = hash(b + r + c * 3) < 0.5 ? '#F2C77A' : '#CFE0FF'; x.globalAlpha = 0.4 + hash(r * c + b) * 0.5; x.fillRect(bx + 6 + c * 26, h - bh + 8 + r * 34, 12, 16); x.globalAlpha = 1; } } });
  const city = new THREE.Mesh(new THREE.PlaneGeometry(140, 70), new THREE.MeshBasicMaterial({ map: cityTex, fog: false })); city.position.set(-2, 10, -30); S.add(city);

  // ---------- the lift ----------
  // landing doors on every floor (their sill on the shaft side of the landing wall)
  const LD = []; for (let n = 0; n <= NF; n++) { const d = landingDoors(); d.position.set(LW.x, n * FH, 0); S.add(d); LD.push(d); }
  // guide rails (the blade towards the car), the counterweight rails behind
  for (const s of [-1, 1]) { const r = railT(TOPSLAB - PIT, new THREE.MeshPhysicalMaterial({ color: '#B4BBC3', metalness: 1, roughness: 0.38 })); r.position.set(CX, PIT, s * 0.92); r.rotation.y = s * Math.PI / 2; S.add(r); }
  // the car: the steel sling, roller guides, safety gear and rope hitch of carShell() round the cabin of cabInterior()
  const CAR = new THREE.Group(); S.add(CAR);
  const sling = carShell(); CAR.add(sling); const SU = sling.userData;
  const cabG = sling.children[0]; for (const c of [...cabG.children]) if (!(c.geometry?.parameters?.height === 0.12)) cabG.remove(c);   // keep only the car floor
  SU.doors.forEach((d) => sling.remove(d)); SU.set({ doors: 0, wedge: 0, lamp: 0 });
  const walnut = surface('tex-wood', [1, 2], { color: '#5A3A24', roughness: 0.5 });
  const cabW = new THREE.Group(); cabW.scale.set(1, 1, 1.4 / 1.7); CAR.add(cabW);
  const cab = cabInterior(walnut); cab.rotation.y = -Math.PI / 2; cabW.add(cab); const CU = cab.userData;
  const floorM = boxAt(1.48, 0.01, 1.38, mat('#3A3C40', { roughness: 0.7 }), 0, 0.005, 0, CAR);
  // the licence plate with the emergency number, on the side wall (the number is a placeholder, never a real one)
  const plate = boxAt(0.3, 0.2, 0.01, mat('#FFFFFF', { roughness: 0.35, metalness: 0.3, map: canvasTex(384, 256, (x, w2, h) => {
    x.fillStyle = '#E9ECEF'; x.fillRect(0, 0, w2, h); x.strokeStyle = '#555'; x.lineWidth = 6; x.strokeRect(6, 6, w2 - 12, h - 12);
    x.fillStyle = '#222'; x.textAlign = 'center'; x.font = '800 34px Inter'; x.fillText('LIFT LICENCE', w2 / 2, 58); x.font = '600 26px Inter'; x.fillText('Capacity 8 persons · 544 kg', w2 / 2, 104);
    x.fillStyle = '#B01818'; x.font = '900 34px Inter'; x.fillText('EMERGENCY 24x7', w2 / 2, 166); x.fillStyle = '#222'; x.font = '800 32px Inter'; x.fillText('98XXX XXXXX', w2 / 2, 214); }) }), 0.22, 1.55, -0.685, CAR);
  // hoist ropes and the counterweight
  const ROPES = [...Array(5)].map(() => strand(0.01, 1)), CWROPES = [...Array(5)].map(() => strand(0.01, 1)); [...ROPES, ...CWROPES].forEach((r) => S.add(r));
  const CWT = counterweight(); CWT.position.x = CWX; S.add(CWT);
  // the machine: traction sheave, motor, brake drum with two shoes on springs
  const MACH = tractionMachine(SHEAVE.R); MACH.position.set(SHEAVE.x, SHEAVE.y, 0); MACH.rotation.y = Math.PI; S.add(MACH);   // motor and brake to the back
  { const sh = MACH.userData.wheel.children[0]; sh.material.color.set('#5A6068'); sh.material.roughness = 0.42; sh.material.metalness = 0.7; }
  const shoes = MACH.children.filter((c) => c.geometry?.parameters?.height === 0.5 && Math.abs(c.position.z - 0.52) < 1e-3);
  const springM = new THREE.MeshStandardMaterial({ color: '#E2B32E', metalness: 0.7, roughness: 0.35 });
  const springs = shoes.map((sh) => { const s = Math.sign(sh.position.x); const g = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(60)].map((_, k) => V(k / 59, Math.cos(k * 0.9) * 0.05, Math.sin(k * 0.9) * 0.05))), 160, 0.009, 6), springM);
    g.position.set(s * 0.58, 0, 0.52); g.scale.set(s * 0.22, 1, 1); g.castShadow = true; MACH.add(g); return g; });
  // the machine room's caged bulb (the rescue crew's work light) so the machine reads
  boxAt(0.08, 0.12, 0.08, new THREE.MeshStandardMaterial({ color: '#FFF', emissive: '#FFE6B0', emissiveIntensity: 2 }), SHEAVE.x + 0.9, TOPSLAB + 2.9, 0.2, S);
  const bulb = new THREE.PointLight('#FFE2B0', 7, 6, 1.6); bulb.position.set(SHEAVE.x + 0.9, TOPSLAB + 2.75, 0.3); S.add(bulb);
  const shaftLamp = new THREE.PointLight('#B8C8FF', 4, 9, 1.4); shaftLamp.position.set(0.7, 25.2, 0.4); S.add(shaftLamp);   // the shaft's top lamp, so the ropes read
  // pit buffers
  for (const [x, z] of [[CX, 0.3], [CX, -0.3], [CWX, 0]]) { const b = springBuffer(); b.position.set(x, PIT, z); S.add(b); }
  CUT.add(CAR, { cap: '#9AA1A9', grain: 0.05 }); CUT.add(CWT, { cap: '#55585C' }); 
  LD.forEach((d) => CUT.add(d, { cap: '#9AA1A9' }));

  // ---------- light ----------
  const hemi = new THREE.HemisphereLight('#4A5A8E', '#120E0C', 0.8); S.add(hemi);
  const key = new THREE.DirectionalLight('#9DB0E8', 0.95); key.position.set(-6, 40, 30); key.target.position.set(0, 14, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 18, bottom: -18, near: 1, far: 90 }); S.add(key, key.target);
  const rim = new THREE.DirectionalLight('#7E8FC8', 0.3); rim.position.set(8, 20, -10); S.add(rim);
  const carFill = new THREE.PointLight('#8EA6FF', 1.2, 4, 1.5); S.add(carFill);                     // the night's spill inside the cut car
  const torch = new THREE.SpotLight('#FFF4E2', 0, 9, 0.5, 0.55, 1.4); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); S.add(torch, torch.target);
  const torchDot = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })); S.add(torchDot);
  const screenL = new THREE.PointLight('#9FD4FF', 0, 1.6, 1.5); S.add(screenL);
  const gTorch = new THREE.SpotLight('#FFF0D0', 0, 8, 0.45, 0.5, 1.4); S.add(gTorch, gTorch.target);
  // the phone, the power bank and its cable
  const phoneM = boxAt(0.075, 0.155, 0.009, mat('#15161A', { roughness: 0.3, metalness: 0.4 }), 0, 0, 0, S); phoneM.castShadow = false;
  const scrM = new THREE.MeshBasicMaterial({ color: '#2C6FB0', toneMapped: false }); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.142), scrM); scr.position.z = -0.0055; scr.rotation.y = Math.PI; phoneM.add(scr);
  const bank = boxAt(0.07, 0.13, 0.022, mat('#2B2F36', { roughness: 0.4, metalness: 0.2 }), 0, 0, 0, S); bank.castShadow = false;
  const bankLed = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), new THREE.MeshBasicMaterial({ color: '#4DFF7A' })); bankLed.position.set(0.02, 0.055, -0.012); bank.add(bankLed);
  const cable = strand(0.003, 1, '#111111'); S.add(cable);
  // ---------- people: you, the guard, the ghost of the wrong move ----------
  const crowd = people(S, { style: 'real' });
  const you = crowd.add(YOU, { at: [0, 0], face: 0, seed: 4 }); outfit(you, { torso: SAFFRON, legs: '#2B3550' });
  const guard = crowd.add(GUARD, { at: [-3, 0], face: 0, seed: 7 }); outfit(guard, { torso: '#8FA9C9', legs: '#26324A' });
  const ghost = crowd.add(GUARD, { at: [0, 0], face: 0, seed: 11 });  // a man: the Chennai 2024 case
  const ghostM = new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 0.45, transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.5 });
  ghost.root.traverse((o) => { if (o.isMesh) { o.material = ghostM; o.castShadow = false; } });
  const F = -Math.PI / 2;                                             // facing the doors (-x)
  const wx = (lx) => CX + lx;                                         // car-local x to world
  const DOORX = wx(-0.52), REARX = wx(0.42);
  const handP = (p, side) => { p.root.updateMatrixWorld(true); return p.arm[side][2].getWorldPosition(V(0, 0, 0)); };

  function poseYou(tt) {
    you.root.visible = !ghostOn(tt); ghost.root.visible = ghostOn(tt);
    const cy = carY(tt);
    if (!runB(tt)) {
      const s = ts(tt);
      if (s < L(1) - 0.1) { act(you, [[0, 'still'], [0.6, 'flinch']], s, { place: { x: wx(0.05), z: -0.05, face: F + 0.4, y: cy } }); return; }
      act(you, 'still', s, { place: { x: DOORX, z: 0.15, face: F, y: cy } }); you.root.updateMatrixWorld(true);
      const dd = carDoors(tt) * 0.42, l7 = land7(tt) * 0.47;
      if (s < t.doorsWide - 0.15) { const k = smooth(L(1) - 0.1, t.kheench - 0.1, s);                            // fingers in the door gap, pulling
        reachTo(you, 'R', V(wx(-0.69), cy + 1.08, dd + 0.03), { w: k }); reachTo(you, 'L', V(wx(-0.69), cy + 1.02, -dd - 0.03), { w: k }); return; }
      if (s < L(3) - 0.05) { const k = smooth(t.doorsWide - 0.15, t.doorsWide + 0.3, s);                         // the landing doors, at chest height
        reachTo(you, 'R', V(LW.x + 0.05, 7 * FH + 0.45, l7 + 0.03), { w: k }); reachTo(you, 'L', V(LW.x + 0.05, 7 * FH + 0.4, -l7 - 0.03), { w: k }); return; }
      const k = smooth(L(3) - 0.05, t.haath3 + 0.2, s), up = smooth(t.haath3, t.chal - 0.1, s) * 0.12;            // hands flat on the sill; the car drops away
      you.root.position.y += up; you.root.updateMatrixWorld(true);
      reachTo(you, 'R', V(LW.x + 0.12, 7 * FH + 0.03, 0.17), { w: k }); reachTo(you, 'L', V(LW.x + 0.12, 7 * FH + 0.03, -0.17), { w: k });
      return;
    }
    if (tt < L(6) - 0.05) {                                                                                      // line 5: let go, press and hold the bell
      act(you, 'still', tt, { place: { x: DOORX + 0.05, z: 0.12, face: F + 0.35, y: cy } }); you.root.updateMatrixWorld(true);
      const off = smooth(B0, t.chhodiye + 0.2, tt), on = smooth(t.chhodiye + 0.2, t.dabakar - 0.1, tt);
      reachTo(you, 'R', V(wx(-0.69), cy + 1.08, 0.03), { w: 1 - off }); reachTo(you, 'L', V(wx(-0.69), cy + 1.02, -0.03), { w: 1 - off });
      reachTo(you, 'R', CU.alarm.getWorldPosition(V(0, 0, 0)).add(V(0.035, 0, 0)), { w: on }); return; }
    if (tt < SIT) {                                                                                               // line 6: the power bank
      act(you, 'still', tt, { place: { x: wx(0.12), z: -0.2, face: 0.25, y: cy } }); you.root.updateMatrixWorld(true);
      const h = you.head.getWorldPosition(V(0, 0, 0)), fc = you.root.rotation.y, fx = Math.sin(fc), fz = Math.cos(fc), sx = Math.cos(fc), sz = -Math.sin(fc);   // in front of you, hands either side
      reachTo(you, 'L', V(h.x + fx * 0.3 + sx * 0.08, h.y - 0.32, h.z + fz * 0.3 + sz * 0.08), { w: 1 });
      reachTo(you, 'R', V(h.x + fx * 0.3 - sx * 0.07, h.y - 0.36, h.z + fz * 0.3 - sz * 0.07), { w: smooth(t.power - 0.5, t.power, tt) });
      return; }
    if (tt < L(8) - 0.05) {                                          // sitting against the rear wall
      act(you, [[-20, 'still'], [SIT, 'sitground', { blend: 0.9 }]], tt, { place: { x: REARX, z: -0.05, face: F, y: cy } }); return; }
    if (ghostOn(tt)) {                                                                                             // the ghost takes the hand and slips
      const slip = t.gap - 0.35, fall = Math.max(0, tt - slip);
      const up = smooth(t.nikal - 0.3, slip - 0.1, tt) * 0.45;
      act(ghost, tt < slip ? 'still' : 'freefall', tt, { place: { x: tt < slip ? DOORX - 0.05 : lerp(DOORX - 0.05, (LW.x + WT / 2 + wx(-0.73)) / 2, smooth(slip, slip + 0.25, tt)), z: 0, face: F, y: cy + up - 4.9 * fall * fall } });
      ghost.root.visible = fall < 0.9; ghost.root.updateMatrixWorld(true);
      if (tt < slip) { const g = handP(guard, 'R'); reachTo(ghost, 'R', g, { w: smooth(L(8), t.nikal, tt) }); reachTo(ghost, 'L', V(LW.x + 0.1, 7 * FH + 0.02, -0.15), { w: smooth(t.nikal - 0.2, t.nikal + 0.3, tt) }); }
      return; }
    if (tt < L(10) - 0.05) { act(you, 'refuse', tt, { place: { x: REARX, z: -0.05, face: F, y: cy } }); return; }
    act(you, [[L(10) - 0.05, 'sitground', { blend: 0.9 }]], tt, { place: { x: REARX, z: -0.05, face: F, y: cy } });   // sitting it out, calm
  }
  function poseGuard(tt) {
    guard.root.visible = false;
    if (runB(tt) && tt >= L(7) - 0.05 && tt < CLOSE) { guard.root.visible = true;                         // at floor 7, kneeling at the open doors
      act(guard, 'kneel', tt, { place: { x: LW.x - 0.62, z: 0.08, face: Math.PI / 2, y: 7 * FH } }); guard.root.updateMatrixWorld(true);
      const out = tt >= L(9) - 0.05 ? 1 - smooth(t.mat - 0.2, t.mat + 0.6, tt) : 1;
      reachTo(guard, 'R', V(LW.x + 0.22, 7 * FH - 0.2, 0.06), { w: smooth(t.khol + 0.2, t.haath13, tt) * out });
      reachTo(guard, 'L', V(LW.x - 0.1, 7 * FH + 0.55, -0.2), { w: smooth(L(7), t.khol, tt) }); }
  }

  // ---------- the world's state at film time tt ----------
  const TMP = new THREE.Vector3();
  function state(tt) {
    const cy = carY(tt), s = runB(tt) ? tt : ts(tt);
    CAR.position.set(CX, cy, 0); CWT.position.y = CWK - cy; CAR.updateMatrixWorld(true); CWT.updateMatrixWorld(true);
    // doors, display, bell, cabin light
    const bellOn = runB(tt) && tt >= t.dabakar - 0.1 && tt < L(6) - 0.05;
    CU.set({ floor: 7, dir: 0, doors: carDoors(tt), alarm: bellOn ? 1 : 0, light: cabLight(tt) });
    const lit = cabLight(tt), dark = lit < 0.05;
    { const { ctx: x, w: w2, h } = CU.ind.userData; if (dark) { x.fillStyle = '#050505'; x.fillRect(0, 0, w2, h); CU.ind.needsUpdate = true; } else if (runB(tt)) {
      x.fillStyle = '#07090B'; x.fillRect(0, 0, w2, h); x.fillStyle = '#FF6A3D'; x.font = '900 92px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(cy < 6 * FH + 0.3 ? '6' : '7', w2 * 0.62, h / 2 + 4); CU.ind.needsUpdate = true; } }
    CU.panel.material.color.setScalar(dark ? 0.03 : 0.25 + 0.75 * lit);
    LD.forEach((d, n) => d.userData.set(n === 7 ? land7(tt) : 0));
    // ropes: the car's hitch up to the sheave's left side; the counterweight up to its right side
    ROPES.forEach((r, i) => { const z = -0.2 + i * 0.1; r.userData.set([V(CX, cy + 3.28, z), V(SHEAVE.x - SHEAVE.R - 0.02, SHEAVE.y, z)]); });
    CWROPES.forEach((r, i) => { const z = -0.2 + i * 0.1; r.userData.set([V(CWX, CWK - cy + 2.76, z), V(SHEAVE.x + SHEAVE.R + 0.02, SHEAVE.y, z)]); });
    // the machine: the sheave turns while the car moves; the brake shoes open and close again on the drum in line 10 (shut otherwise)
    MACH.userData.set(-(cy - STOP) / SHEAVE.R);
    const brake = runB(tt) && tt >= L(10) - 0.05 ? smooth(t.break - 0.1, t.kas + 0.1, tt) : 1;
    shoes.forEach((sh) => { const sg = Math.sign(sh.position.x); sh.position.x = sg * (0.5 + 0.07 * (1 - brake)); });
    springs.forEach((g, i) => { const sg = Math.sign(shoes[i].position.x); g.position.x = sg * (0.58 + 0.07 * (1 - brake)); g.scale.x = sg * (0.22 - 0.07 * (1 - brake)); });
    if (runB(tt) && tt >= L(10) - 0.05) MACH.userData.set((1 - brake) * Math.sin(tt * 2) * 0.4 + (tt - L(10)) * (1 - brake) * 1.2);
    SU.set({ doors: 0, wedge: 0, lamp: 0 });   // the safety gear stays set
    // lights
    carFill.position.set(CX + 0.1, cy + 1.9, 0.3); carFill.intensity = 1.8;
    
    CUT.set(1);
  }
  // the phone, its torch and screen, the power bank: they follow your hands, so they are placed after the pose
  function props(tt) {
    const cy = carY(tt), s = runB(tt) ? tt : ts(tt);
    let ph = null, aim = null, torchOn = 0, screenOn = 0.4;
    if (!runB(tt)) {
      ph = handP(you, s >= L(3) - 0.05 ? 'L' : 'R'); if (s >= L(1) - 0.1 && s < L(3) - 0.05) ph = handP(you, 'R');
      aim = s < L(1) - 0.1 ? V(wx(-0.75), cy + 1.6, 0) : s < t.doorsWide - 0.05 ? V(wx(-0.8), cy + 0.8, 0) : V(LW.x - 1, 7 * FH + 1, 0); torchOn = smooth(0.85, 1.15, s);
    } else if (!ghostOn(tt)) {
      ph = handP(you, 'L');
      if (tt < L(6) - 0.05) { aim = CU.alarm.getWorldPosition(V(0, 0, 0)); torchOn = 0; screenOn = 1; }
      else { torchOn = 0; screenOn = tt < t.battery + 0.4 ? 1 : 0.35; }
    }
    phoneM.visible = !!ph && !(runB(tt) && ghostOn(tt));
    if (phoneM.visible) { phoneM.position.copy(ph); if (aim) phoneM.lookAt(aim); else phoneM.rotation.set(-1.2, 0, 0); }
    torch.intensity = phoneM.visible ? torchOn * 6 : 0; torch.position.copy(phoneM.position); if (aim) torch.target.position.copy(aim); torch.target.updateMatrixWorld();
    torchDot.visible = torch.intensity > 0.5; torchDot.position.copy(phoneM.position);
    scrM.color.setRGB(0.17 * screenOn, 0.44 * screenOn, 0.69 * screenOn); screenL.intensity = phoneM.visible ? 0.5 * screenOn : 0; screenL.position.copy(phoneM.position).add(V(0, 0.08, 0.05));
    // the power bank in your right hand while line 6 plays and on your knee after
    const bOn = runB(tt) && tt >= t.power - 0.5 && tt < L(7) - 0.05;
    bank.visible = cable.visible = bOn; bankLed.visible = bOn && tt >= t.power + 0.3;
    if (bOn) { const b = tt < SIT ? handP(you, 'R') : handP(you, 'L').add(V(0.08, -0.02, 0.04)); bank.position.copy(b); bank.rotation.set(-1.0, 0.2, 0); cable.userData.set([b.clone().add(V(0, 0.06, 0)), phoneM.position.clone().add(V(0, -0.07, 0))]); }
    // the guard's torch, while he is at the doors
    const gt = runB(tt) && tt >= L(7) - 0.05 && tt < CLOSE; gTorch.intensity = gt ? 12 * smooth(L(7), t.khol, tt) : 0;
    if (gt) { const gh = handP(guard, 'L'); gTorch.position.copy(gh); gTorch.target.position.set(wx(0.1), cy + 0.6, 0); gTorch.target.updateMatrixWorld(); }
  }

  // ---------- sounds ----------
  const cues = []; const cue = (time, type, o = {}) => cues.push({ t: +Math.max(0, time).toFixed(3), type, ...o });
  cue(0, 'hum', { dur: 0.62, gain: 0.5 }); cue(0.55, 'clank', { gain: 0.8 }); cue(0.6, 'impact', { gain: 0.5 }); cue(0.62, 'subdrop', { gain: 0.4 });
  cue(1.0, 'tick', { gain: 0.35 });
  cue(t.kheench - 0.2, 'scrape', { gain: 0.5 }); cue(t.doorsWide - 0.1, 'slide', { gain: 0.55 }); cue(t.doorsWide + 0.3, 'scrape', { gain: 0.4 });
  cue(t.chal - 0.2, 'clank', { gain: 0.8 }); cue(t.chal - 0.1, 'metalcreak', { gain: 0.6 }); cue(t.chal, 'hum', { dur: 0.5, gain: 0.4 }); cue(t.chal + 0.05, 'gasp', { gain: 0.5 });
  cue(L(2) - 0.05, 'subdrop', { gain: 0.35 }); cue(Le(2) - 0.3, 'silence', { dur: 0.35, fade: 0.06 });
  cue(L(4) - 0.05, 'rewind', { gain: 0.6 });
  cue(t.dabakar - 0.1, 'tick', { gain: 0.5 }); cue(t.dabakar, 'alarm', { dur: L(6) - 0.05 - t.dabakar, gain: 0.25 });
  cue(t.power + 0.2, 'latch', { gain: 0.35 }); cue(SIT, 'cloth', { gain: 0.4 });
  cue(t.khol - 0.5, 'scrape', { gain: 0.6 }); cue(t.khol - 0.1, 'slide', { gain: 0.6 });
  cue(t.gap - 0.4, 'gasp', { gain: 0.45 }); cue(t.gap - 0.3, 'whoosh', { gain: 0.4 }); cue(t.gir + 0.2, 'silence', { dur: 0.6, fade: 0.06 });
  cue(CLOSE, 'slide', { gain: 0.45 }); cue(L(10) - 0.1, 'whoosh', { gain: 0.45 }); cue(t.kas - 0.05, 'clank', { gain: 0.7 }); cue(t.kas, 'thud', { gain: 0.4 });
  cue(Le(10) - 0.6, 'riser', { dur: 0.9, gain: 0.25 });

  // ---------- shots ----------
  const LOOK = (o = {}) => ({ tone: 'neutral', ao: 0, aperture: 0, bloom: 0.22, bloomThreshold: 0.88, exposure: 1.1, vignette: 0.3, warm: 0.0, ...o });
  const shots = [];
  const shot = (a, id, keys, o = {}) => { const cam = rail(keys, { shake: o.shake, near: 0.02 });
    shots.push({ at: a, id, note: o.note || id, scene: S, cam, dip: o.dip ?? false, whoosh: o.whoosh ?? false, cues: a === 0 ? cues : [],
      update(lt, tt) { state(tt); poseGuard(tt); poseYou(tt); props(tt); cam.go(tt);
        const look = LOOK(o.look ? o.look(tt) : {}); look.blur = cam.blur(tt, 0.8); return look; },
      overlay: (ctx, lt, d, tt) => { if (!window.__cleanThumb) o.overlay?.(ctx, cam, tt); } }); };
  const P = (x, y, z) => [x, y, z], K = (time, p, l, fov = 40, ease, roll) => [time, { p, l, fov, ease, roll }];
  const arc = (t0, t1, c, r, a0, a1, y0, y1, { fov = 40, look = [0, 0, 0], n = 4 } = {}) => [...Array(n + 1)].map((_, i) => { const k = i / n, a = (a0 + (a1 - a0) * k) * Math.PI / 180;
    return K(t0 + (t1 - t0) * k, P(c[0] + Math.sin(a) * r, y0 + (y1 - y0) * k, c[2] + Math.cos(a) * r), P(c[0] + look[0], c[1] + look[1], c[2] + look[2]), fov); });
  const inOut = (a, b, tt, f = 0.3) => smooth(a - f, a + 0.1, tt) * (1 - smooth(b - 0.2, b + 0.05, tt));
  const readout = (ctx, s, k, y, color = '#FFFFFF', bg = 'rgba(10,12,18,0.74)', size = 56) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = k; ctx.font = `800 ${size}px Inter`; const wd = ctx.measureText(s).width + 70;
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(540 - wd / 2, y - size, wd, size * 1.8, size * 0.9); ctx.fill(); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 540, y - size * 0.1); ctx.restore(); };
  const Y = STOP, Y7 = 7 * FH, Y6 = 6 * FH;
  const lab = (ctx, cam, at, str, color, k) => partLabel(ctx, toScreen(cam, at), str, color, k);

  // 0 · hook: the lit car drops past the camera in the cut shaft and jolts to a stop; cut close: the light dies, your torch;
  //     cut wide: the car between floors 6 and 7
  const c1 = t.aapki - 0.08, c2 = t.manzil - 0.1;
  shot(0, 'hook', [K(0, P(0.55, Y + 2.0, 3.1), P(0.1, Y + 1.7, 0), 50), K(c1 - 0.02, P(0.45, Y + 1.6, 2.6), P(0.1, Y + 1.25, 0), 48),
    K(c1, P(0.75, Y + 1.5, 1.55), P(wx(0.0), Y + 1.45, -0.25), 38, 'cut'), K(c2 - 0.02, P(0.7, Y + 1.45, 1.35), P(wx(0.0), Y + 1.5, -0.25), 36),
    K(c2, P(-2.2, Y + 0.6, 6.2), P(-0.5, Y + 0.7, 0), 46, 'cut'), K(Le(0) + 0.3, P(-1.9, Y + 0.7, 5.4), P(-0.5, Y + 0.75, 0), 46)],
    { shake: (tt) => (tt < 1.2 ? 0.03 * Math.exp(-Math.max(0, tt - 0.55) * 3) + 0.006 : 0.007), note: 'hook: the car jolts and stops between floors; the light dies; your torch' });
  // 1 · over your shoulder from the back of the car: the doors part a hand's width onto concrete; tilt down to the dark gap
  shot(L(1) - 0.05, 'pry', [K(L(1) - 0.05, P(0.74, Y + 1.95, -0.38), P(-0.85, Y + 1.15, 0.05), 54), K(t.deewar, P(0.66, Y + 1.85, -0.34), P(-0.9, Y + 1.0, 0.05), 50, 'inout'),
    K(Le(1) + 0.2, P(0.2, Y + 2.05, -0.42), P(-0.98, Y + 0.55, 0.02), 46, 'inout')], { dip: true, note: 'doors apart: concrete; the dark gap below' });
  // 2 · open loop: pull back and rise as you push the doors wide: the shaft cut open, the car hanging over the long drop
  shot(L(2) - 0.05, 'wide', [K(L(2) - 0.05, P(-0.6, Y + 1.0, 5.5), P(-0.3, Y + 0.8, 0), 46), K(Le(2) + 0.2, P(-1.0, Y + 1.0, 15.5), P(-0.6, Y - 4.0, 0), 50, 'inout')],
    { dip: true, note: 'will it fall? the shaft and the drop' });
  // 3 · you climb; the car moves (track, handheld)
  shot(L(3) - 0.05, 'climb', [K(L(3) - 0.05, P(-0.1, Y + 1.7, 2.6), P(-0.6, Y + 1.2, 0), 44), K(t.chal - 0.1, P(-0.25, Y + 1.6, 2.3), P(-0.65, Y + 1.15, 0), 42, 'inout'),
    K(Le(3) + 0.2, P(-0.3, Y + 1.25, 2.4), P(-0.7, Y + 0.9, 0), 44, 'inout')], { shake: (tt) => (tt > t.chal - 0.2 && tt < t.chal + 0.8 ? 0.03 : 0.008), note: 'climbing; the car moves' });
  // 4 · rewind: orbit round the car while run A runs backwards
  shot(L(4) - 0.05, 'rewind', arc(L(4) - 0.05, Le(4) + 0.15, [0.0, Y + 1.0, 0.0], 5.0, -18, 16, Y + 1.6, Y + 1.3, { fov: 46, n: 4 }),
    { dip: true, note: 'rewind ten seconds', overlay: (ctx, cam, tt) => peel(ctx, inOut(L(4) + 0.1, Le(4) - 0.05, tt, 0.15), tt, { label: '10 सेकंड पहले' }) });
  // 5 · over your shoulder: you let go and press the yellow bell button (push, pan to the panel)
  shot(L(5) - 0.05, 'bell', [K(L(5) - 0.05, P(0.35, Y + 1.75, 1.55), P(wx(-0.62), Y + 1.0, 0.3), 44), K(t.dabakar - 0.3, P(0.1, Y + 1.4, 1.2), P(wx(-0.7), Y + 0.88, 0.5), 36, 'inout'),
    K(Le(5) + 0.2, P(0.0, Y + 1.25, 1.1), P(wx(-0.71), Y + 0.86, 0.53), 32, 'inout')], { dip: true, note: 'press and hold the bell' });
  // 6 · close on your hands from beside you: the screen dims, the power bank goes in (orbit, push)
  shot(L(6) - 0.05, 'bank', [K(L(6) - 0.05, P(0.6, Y + 2.0, 1.85), P(wx(0.12), Y + 1.3, 0.05), 44), K(Le(6) + 0.25, P(0.5, Y + 1.85, 1.5), P(wx(0.12), Y + 1.2, 0.08), 40, 'inout')],
    { dip: true, note: 'battery; power bank' });
  // 7 · the section from the side: the guard forces the doors open above and reaches down (tilt up, push)
  shot(L(7) - 0.05, 'pull', [K(L(7) - 0.05, P(-0.5, Y + 1.4, 4.4), P(-0.9, Y + 1.1, 0), 46), K(Le(7) + 0.2, P(-0.9, Y + 1.8, 3.4), P(-1.15, Y + 1.4, 0), 44, 'inout')],
    { dip: true, note: 'the guard: give me your hand' });
  // 8 · the ghost takes the hand and slips into the gap (push, tilt down the gap)
  shot(L(8) - 0.05, 'chennai', [K(L(8) - 0.05, P(-0.5, Y + 1.6, 3.0), P(-0.85, Y + 1.35, 0), 42), K(t.gap - 0.4, P(-0.6, Y + 1.5, 2.6), P(-0.85, Y + 1.1, 0), 40, 'inout'),
    K(Le(8) + 0.2, P(-0.7, Y + 0.9, 2.6), P(-0.8, Y - 2.5, 0), 46, 'inout')], { shake: (tt) => (tt > t.gap - 0.4 && tt < t.gap + 0.6 ? 0.02 : 0.005), dip: true, note: 'Chennai 2024: the gap',
    overlay: (ctx, cam, tt) => readout(ctx, 'Chennai, जून 2024 (news report)', inOut(L(8), Le(8), tt), 300, '#FFD2C8', 'rgba(20,6,6,0.72)', 40) });
  // 9 · you, at the back of the car, wave the hand away; the guard stands back (pull, orbit)
  shot(L(9) - 0.05, 'refuse', arc(L(9) - 0.05, Le(9) + 0.2, [0.1, Y + 1.25, 0], 2.7, 14, -12, Y + 1.5, Y + 1.7, { fov: 46, n: 4 }), { dip: true, note: 'say no; call the technician' });
  // 10 · the brake shoes close on the drum, seen from the side of the machine (orbit, push)
  shot(L(10) - 0.05, 'brake', [K(L(10) - 0.05, P(SHEAVE.x + 1.9, SHEAVE.y + 0.9, 1.3), P(SHEAVE.x + 0.2, SHEAVE.y, -0.45), 40), K(t.kas, P(SHEAVE.x + 1.45, SHEAVE.y + 0.6, 0.9), P(SHEAVE.x + 0.3, SHEAVE.y, -0.5), 36, 'inout'),
    K(Le(10) + 0.2, P(SHEAVE.x + 1.25, SHEAVE.y + 0.4, 0.75), P(SHEAVE.x + 0.35, SHEAVE.y - 0.05, -0.5), 34, 'inout')], { dip: true, note: 'the brake',
    overlay: (ctx, cam, tt) => lab(ctx, cam, V(SHEAVE.x + 0.5, SHEAVE.y + 0.28, -0.52), 'BRAKE', '#FFB13B', inOut(t.break, Le(10), tt)) });
  // 11 · subscribe + tomorrow's Short: pull back and rise over the cut tower
  shot(L(11) - 0.05, 'end', [K(L(11) - 0.05, P(-1.0, Y6 + 2.5, 7.0), P(-0.8, Y6 + 1.0, 0), 48), K(DUR, P(-1.6, Y6 + 3.5, 17), P(-1.1, Y6 + 2.0, 0), 50, 'out')],
    { note: 'end card; kal: tyre', overlay: (ctx, cam, tt) => readout(ctx, 'कल: तेज़ रफ़्तार में टायर फटे तो?', smooth(t.kal - 0.1, t.kal + 0.2, tt), 300, '#FFE27A', 'rgba(12,16,30,0.82)', 46) });

  // thumbnails show the clean picture
  const iv = setInterval(() => { if (!window.OP?.thumbFrame || OP.thumbFrame.wrapped) return; const f = OP.thumbFrame;
    OP.thumbFrame = async (...a) => { window.__cleanThumb = true; try { return await f(...a); } finally { window.__cleanThumb = false; } }; OP.thumbFrame.wrapped = true; clearInterval(iv); }, 20);
  return shots;
}
