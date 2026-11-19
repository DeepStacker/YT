// Bedtime kit (phone-before-bed): a moonlit bedroom that can turn to morning, a phone with a live scrolling feed,
// and x-ray head insides (brain, pineal gland, light-sensing eyes, melatonin specks). Same clay look as sets.js.
import * as THREE from 'three';
import { rbox, ellipsoid, capsule, smin, sphere, mesh, noise3 } from './sdf.js';
import { lightRig } from './engine.js';

const std = (color, rough = 0.7, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const shadowed = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
const sdfMesh = (f, b, step, mat) => shadowed(new THREE.Mesh(mesh(f, b, step), mat));
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return Object.assign(t, { g, c }); }
const C = (hex) => new THREE.Color(hex);

// ═════════════════════════ BEDROOM (moonlight; morning(k) warms it up) ═════════════════════════
// The bed's headboard is at z -2; a person sitting up in bed has hips at BED.hips, legs under the duvet toward +z.
export const BED = { hips: [0, 0.62, -1.5] };
export function bedroom(E) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.06;
  const NIGHT = C('#0A0F1E'), DAY = C('#E9DCC8'); scene.background = NIGHT.clone(); scene.fog = new THREE.Fog(NIGHT.clone(), 6, 16);
  const planks = canvasTex(1024, 1024, (g, w, h) => { for (let i = 0; i < 8; i++) { const l = 120 + (i * 37) % 30; g.fillStyle = `rgb(${l + 10},${l - 22},${l - 58})`; g.fillRect(0, i * h / 8, w, h / 8); g.fillStyle = 'rgba(40,25,10,0.4)'; g.fillRect(0, i * h / 8, w, 3); } });
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set(5, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), std('#ffffff', 0.6, { map: planks })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), std('#7B5EA7', 0.95)); rug.rotation.x = -Math.PI / 2; rug.position.set(0.2, 0.004, 0.2); rug.receiveShadow = true; scene.add(rug);
  const wallM = std('#56628A', 0.9), back = shadowed(new THREE.Mesh(new THREE.BoxGeometry(14, 4, 0.2), wallM)); back.position.set(0, 2, -2.3); scene.add(back);
  const side = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 8), wallM)); side.position.set(-2.4, 2, 1.5); scene.add(side);
  // window: night sky with moon + stars, swapped for a pale morning sky by morning(k)
  const sky = canvasTex(512, 416, () => {});
  const paintSky = (k) => { const { g, c } = sky, gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, `rgb(${18 + 200 * k},${30 + 196 * k},${70 + 175 * k})`); gr.addColorStop(1, `rgb(${40 + 215 * k},${55 + 170 * k},${110 + 110 * k})`); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    if (k < 0.5) { g.fillStyle = `rgba(255,255,255,${0.9 - k * 1.8})`; for (let i = 0; i < 40; i++) { const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * c.width, y = (Math.sin(i * 47.3) * 0.5 + 0.5) * c.height * 0.8; g.fillRect(x, y, 3, 3); } g.beginPath(); g.arc(360, 120, 46, 0, 7); g.fillStyle = `rgba(245,240,215,${1 - k * 2})`; g.fill(); }
    sky.needsUpdate = true; };
  const skyM = new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }), win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), skyM); win.position.set(-1.0, 2.0, -2.19); scene.add(win);
  const frM = std('#E8E4F0', 0.4); for (const [w, h, x, y] of [[1.62, 0.07, -1.0, 2.62], [1.62, 0.07, -1.0, 1.38], [0.07, 1.3, -1.78, 2.0], [0.07, 1.3, -0.22, 2.0], [0.05, 1.2, -1.0, 2.0]]) { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), frM)); b.position.set(x, y, -2.15); scene.add(b); }
  // bed: frame, mattress, headboard, pillows, duvet over the legs
  const frame = sdfMesh((p) => rbox(p, [0, 0.2, 0], [0.62, 0.2, 1.05], 0.04), [[-0.7, -0.02, -1.12], [0.7, 0.44, 1.12]], 0.025, std('#3B4468', 0.6)); frame.position.set(0, 0, -1.0); scene.add(frame);
  const matt = sdfMesh((p) => rbox(p, [0, 0, 0], [0.58, 0.08, 1.0], 0.06), [[-0.66, -0.1, -1.08], [0.66, 0.1, 1.08]], 0.02, std('#DCE2F2', 0.85)); matt.position.set(0, 0.47, -1.0); scene.add(matt);
  const head = sdfMesh((p) => rbox(p, [0, 0.55, 0], [0.66, 0.55, 0.05], 0.05), [[-0.74, -0.02, -0.08], [0.74, 1.14, 0.08]], 0.02, std('#4C5C93', 0.55)); head.position.set(0, 0, -2.08); scene.add(head);
  for (const x of [-0.27, 0.27]) { const pw = sdfMesh((p) => ellipsoid(p, [0, 0, 0], [0.24, 0.12, 0.09]), [[-0.26, -0.14, -0.11], [0.26, 0.14, 0.11]], 0.012, std('#F2F4FA', 0.9)); pw.position.set(x, 0.68, -1.9); pw.rotation.x = -0.35; scene.add(pw); }
  const duvet = sdfMesh((p) => { let d = rbox(p, [0, 0, 0], [0.62, 0.05, 0.62], 0.05); for (const s of [-1, 1]) d = smin(d, capsule(p, [s * 0.09, 0.07, -0.55], [s * 0.1, 0.08, 0.15], 0.085), 0.08); return d + 0.006 * noise3(p[0] * 9, p[1] * 9, p[2] * 9); }, [[-0.7, -0.08, -0.7], [0.7, 0.2, 0.7]], 0.015, std('#5E7FCC', 0.8));
  duvet.position.set(0, 0.55, -0.62); scene.add(duvet);
  // nightstand + lamp (off)
  const ns = sdfMesh((p) => rbox(p, [0, 0.27, 0], [0.22, 0.27, 0.2], 0.03), [[-0.26, -0.02, -0.24], [0.26, 0.58, 0.24]], 0.015, std('#8A6A4E', 0.55)); ns.position.set(1.12, 0, -1.6); scene.add(ns);
  const lamp = sdfMesh((p) => smin(capsule(p, [0, 0, 0], [0, 0.2, 0], 0.02), capsule(p, [0, 0.22, 0], [0, 0.33, 0], 0.1, 0.07), 0.02), [[-0.13, -0.03, -0.13], [0.13, 0.37, 0.13]], 0.01, std('#EFE6D2', 0.6)); lamp.position.set(1.22, 0.55, -1.72); scene.add(lamp);

  const L = lightRig(scene, { key: '#8FA8FF', keyI: 1.0, keyPos: [-1.4, 3.2, -4], target: [0, 0.8, -1], rimCol: '#6A7FD8', rimI: 0.5, sky: '#3A4A80', ground: '#1A1426', hemiI: 0.35, shadowBox: 3 });
  const fill = new THREE.DirectionalLight('#9AA8E0', 0.25); fill.position.set(1, 2.5, 4); scene.add(fill);
  const K0 = { key: C('#8FA8FF'), keyI: 1.0, rimI: 0.5, hemiI: 0.35, fill: 0.25, env: 0.06 }, K1 = { key: C('#FFD2A0'), keyI: 3.6, rimI: 1.0, hemiI: 0.8, fill: 0.9, env: 0.25 };
  const hemi = L.group.children.find((c) => c.isHemisphereLight);
  let lastK = -1;
  /** morning 0 (moonlit night) … 1 (warm morning sun through the window) */
  const morning = (k) => {
    if (Math.abs(k - lastK) > 1e-3) { paintSky(k); lastK = k; }
    L.key.color.copy(K0.key).lerp(K1.key, k); L.key.intensity = THREE.MathUtils.lerp(K0.keyI, K1.keyI, k); L.rim.intensity = THREE.MathUtils.lerp(K0.rimI, K1.rimI, k);
    hemi.intensity = THREE.MathUtils.lerp(K0.hemiI, K1.hemiI, k); fill.intensity = THREE.MathUtils.lerp(K0.fill, K1.fill, k); scene.environmentIntensity = THREE.MathUtils.lerp(K0.env, K1.env, k);
    scene.background.copy(NIGHT).lerp(DAY, k); scene.fog.color.copy(scene.background);
  };
  morning(0);
  return { scene, lights: L, morning, update() {} };
}

// ═════════════════════════ PHONE (glowing screen with a scrolling feed) ═════════════════════════
// group's screen faces +z, so phone.group.lookAt(face) points the screen at the viewer. setFeed(scroll, on) redraws it.
const FEED = ['#FF5A7A', '#FFB347', '#4FD1E8', '#8C7CFF', '#5BE38A', '#FF7ADB', '#FFD43B', '#46A2FF'];
export function phone(scene, lightI = 0.6) {
  const group = new THREE.Group(); scene.add(group);
  const body = shadowed(new THREE.Mesh(mesh((p) => rbox(p, [0, 0, 0], [0.037, 0.077, 0.0045], 0.004), [[-0.042, -0.082, -0.008], [0.042, 0.082, 0.008]], 0.0018), std('#1C1E26', 0.35, { metalness: 0.4 })));
  group.add(body);
  const tex = canvasTex(270, 560, () => {});
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.142), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = 0.0049; group.add(scr);
  const light = new THREE.PointLight('#A8C6FF', lightI, 2.2, 2); light.position.set(0, 0, 0.2); group.add(light);
  let last = '';
  /** scroll: feed offset in cards (fractional = mid-swipe); on 0..1 screen brightness */
  function setFeed(scroll, on = 1) {
    const key = scroll.toFixed(3) + on.toFixed(2); if (key === last) return; last = key;
    const { g, c } = tex, ch = 300, off = (scroll % 1) * ch, first = Math.floor(scroll);
    g.fillStyle = '#0E1118'; g.fillRect(0, 0, c.width, c.height);
    for (let i = -1; i < 3; i++) {
      const y = 30 + i * ch - off, col = FEED[((first + i) % FEED.length + FEED.length) % FEED.length];
      const gr = g.createLinearGradient(0, y, c.width, y + 240); gr.addColorStop(0, col); gr.addColorStop(1, '#1B2140');
      g.fillStyle = gr; g.beginPath(); g.roundRect(14, y, c.width - 28, 230, 18); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(c.width / 2 - 18, y + 92); g.lineTo(c.width / 2 + 24, y + 115); g.lineTo(c.width / 2 - 18, y + 138); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(14, y + 244, 170, 12); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(14, y + 264, 110, 10);
    }
    g.fillStyle = `rgba(0,0,0,${1 - on})`; g.fillRect(0, 0, c.width, c.height); tex.needsUpdate = true;
    light.intensity = lightI * on;
  }
  setFeed(0, 1);
  return { group, light, setFeed, screen: scr };
}
/** put a phone in a person's right hand, screen turned toward their face */
const _v = new THREE.Vector3();
export function holdPhone(h, P, face) {
  h.group.updateMatrixWorld(true);
  h.arm.R.el.localToWorld(_v.set(0.0, -0.36, 0.035)); P.group.position.copy(_v); P.group.lookAt(face);
}
/** a soft volumetric blue beam from a to b (open cone, additive) */
export function beam(scene, color = '#5FA8FF') {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh3 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.03, 1, 40, 1, true), m); scene.add(mesh3);
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  return { mesh: mesh3, set(a, b, op) { dir.subVectors(b, a); mesh3.position.copy(a).addScaledVector(dir, 0.5); mesh3.scale.set(1, dir.length(), 1); mesh3.quaternion.setFromUnitVectors(up, dir.normalize()); m.opacity = op; mesh3.visible = op > 0.001; } };
}

// ═════════════════════════ X-RAY HEAD (brain, pineal gland, light-sensing eyes, melatonin) ═════════════════════════
// Call on a Human whose whole body is x-ray glass (h.setAllMaterial(xray)). Adds to h.head. Head-local coordinates.
export const PINEAL = [0, 0.15, -0.025];
export function xrayHead(h) {
  // the face's solid bits (eyeball whites, irises, eyelids) become glass so the head reads as one x-ray
  const glass = new THREE.MeshPhysicalMaterial({ color: '#BFF3FF', transparent: true, opacity: 0.18, roughness: 0.1, depthWrite: false });
  h.head.children.forEach((c) => { if (!h.parts.includes(c) && !h.eyes.includes(c)) c.visible = false; });
  h.eyes.forEach((e) => e.children.forEach((c, i) => { if (i === 0) c.material = glass; else c.visible = false; }));
  const g = new THREE.Group(); h.head.add(g);
  const brainM = new THREE.MeshPhysicalMaterial({ color: '#F0A6C4', roughness: 0.4, clearcoat: 0.7, emissive: '#E07AA8', emissiveIntensity: 0.25 });
  const brain = new THREE.Mesh(mesh((p) => {
    let d = smin(ellipsoid(p, [0, 0.175, -0.012], [0.084, 0.07, 0.096]), ellipsoid(p, [0, 0.13, -0.055], [0.07, 0.04, 0.05]), 0.03);
    if (p[1] > 0.15) d = Math.max(d, 0.004 - Math.abs(p[0]));                                                // the split between halves
    return d + 0.0045 * Math.sin(p[0] * 160 + 6 * noise3(p[0] * 30, p[1] * 30, p[2] * 30)) * Math.sin(p[2] * 140 + p[1] * 90);   // folds
  }, [[-0.1, 0.08, -0.12], [0.1, 0.26, 0.1]], 0.0028), brainM);
  g.add(brain);
  const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.06, 6, 16), brainM); stem.position.set(0, 0.07, -0.035); stem.rotation.x = 0.2; g.add(stem);
  const pinM = new THREE.MeshStandardMaterial({ color: '#C9A6FF', emissive: '#A57CFF', emissiveIntensity: 1.2, roughness: 0.3 });
  const pineal = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 20, 14), pinM); pineal.position.set(...PINEAL); g.add(pineal);
  // retinas (back of each eye) + optic nerves to the middle of the brain; a signal pulse can run along them
  const retM = new THREE.MeshStandardMaterial({ color: '#4FD1E8', emissive: '#4FD1E8', emissiveIntensity: 0.3, side: THREE.DoubleSide });
  const nerveM = new THREE.MeshStandardMaterial({ color: '#F6E7A8', emissive: '#FFD43B', emissiveIntensity: 0.15 });
  const curves = [];
  h.eyes.forEach((e) => {
    const r = new THREE.Mesh(new THREE.SphereGeometry(0.0205, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), retM); r.rotation.x = -Math.PI / 2;   // cap at the back of the eye e.add(r);
    const ep = e.position, cv = new THREE.CatmullRomCurve3([new THREE.Vector3(ep.x, ep.y, ep.z - 0.02), new THREE.Vector3(ep.x * 0.6, ep.y + 0.005, ep.z - 0.07), new THREE.Vector3(0, 0.14, 0.0), new THREE.Vector3(...PINEAL)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 40, 0.0028, 8), nerveM)); curves.push(cv);
  });
  const sigM = new THREE.MeshBasicMaterial({ color: '#FFE680', toneMapped: false }), sigs = curves.map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 12, 8), sigM); g.add(s); return s; });
  // melatonin specks drifting out of the pineal gland (instanced, head-local)
  const N = 70, sp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0032, 10, 8), new THREE.MeshBasicMaterial({ color: '#C7A4FF', toneMapped: false }), N); g.add(sp);
  const seeds = []; for (let i = 0; i < N; i++) { const a = Math.sin(i * 12.9898) * 43758.5453; const r = (k) => { const x = Math.sin(a + k * 78.233) * 43758.5453; return x - Math.floor(x); }; seeds.push([r(1) * Math.PI * 2, r(2) * 2 - 1, r(3), 0.6 + r(4) * 0.8]); }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const BASE = { brain: 0.25, ret: 0.3, pin: 1.2 };
  return {
    group: g, brain, pineal, curves,
    /** o = { t, mel (0..1 how many specks), flow (speed 1, 0 = frozen), fade (0..1 specks dim), brainGlow, retina, pinealCol, signal (0..1 along nerves, <0 hides) } */
    set(o) {
      const t = o.t ?? 0, mel = o.mel ?? 0, flow = o.flow ?? 1, fade = o.fade ?? 0;
      sp.count = Math.round(N * mel);
      for (let i = 0; i < sp.count; i++) { const [a, y, ph, sz] = seeds[i], life = (ph + t * 0.35 * flow) % 1, rad = 0.012 + life * 0.13;
        V.set(PINEAL[0] + Math.cos(a) * rad, PINEAL[1] + y * rad * 0.6 - life * 0.09, PINEAL[2] + Math.sin(a) * rad * 0.8);
        S.setScalar(sz * Math.sin(Math.PI * life) * (1 - fade)); M4.compose(V, Q, S); sp.setMatrixAt(i, M4); }
      sp.instanceMatrix.needsUpdate = true;
      brainM.emissiveIntensity = o.brainGlow ?? BASE.brain; retM.emissiveIntensity = o.retina ?? BASE.ret;
      pinM.emissive.set(o.pinealCol ?? '#A57CFF'); pinM.emissiveIntensity = o.pinealGlow ?? BASE.pin;
      const s = o.signal ?? -1; sigs.forEach((m, i) => { m.visible = s >= 0 && s <= 1; if (m.visible) m.position.copy(curves[i].getPointAt(s)); });
    },
  };
}
/** world position of a head-local point */
export const headPoint = (h, p) => { h.group.updateMatrixWorld(true); return h.head.localToWorld(new THREE.Vector3(...p)); };
