// Objects for "How the microwave was invented" (2026-11-25, first How It Was Invented Short): built in metres from
// geometry and canvas textures, every moving part a pure function of the time it is given (frames render in any order).
//   microwave()   a modern countertop oven: door on a hinge, lit cavity, turning glass plate, live display
//   retroOven()   the 1967 countertop Radarange look: chrome trim, wood-grain sides, two timer dials
//   radarange()   the 1947 Radarange: a 1.8 m stainless cabinet, mesh window, dial, water pipes
//   candyBar()    a wrapped peanut-candy bar that sags and drips as it melts (melt 0..1)
//   chocolateBar() a segmented dark chocolate bar (for "it wasn't even chocolate")
//   magnetron()   a cavity magnetron: copper anode block with eight resonant cavities, cooling fins, cathode, magnet
//   hornRig()     a 1940s test bench: steel cabinet, dials, the magnetron, waveguide and horn
//   popcorn(n)    kernels that burst into popped corn and fly (pure function of time)
//   egg(), kettle(), radio(), headphones(), house(), plane(), liner(), dish(), fridge60s(), scale(), patentSheet()
import * as THREE from 'three';
import { roundedBox, canvasTex, MAT } from './models.js';

export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, t) => { const k = clamp((t - a) / Math.max(1e-3, b - a)); return k * k * (3 - 2 * k); };
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };
export const box = (w, h, d, mat) => mesh(new THREE.BoxGeometry(w, h, d), mat);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...o });
export const steel = () => phys('#C4C9CF', { metalness: 1, roughness: 0.3 });
export const copper = () => phys('#C8754A', { metalness: 1, roughness: 0.28 });

/** a perforated metal screen (the door window of any microwave: the holes are smaller than the waves) */
function meshTex(dark = '#0B0C0E', dot = '#3C4048', n = 28) {
  return canvasTex(512, 384, (x, w, h) => { x.fillStyle = dark; x.fillRect(0, 0, w, h); x.fillStyle = dot; const s = w / n;
    for (let i = 0; i < n + 1; i++) for (let j = 0; j < h / s + 1; j++) { x.beginPath(); x.arc(i * s + (j % 2) * s / 2, j * s, s * 0.32, 0, 7); x.fill(); } });
}
/** a door screen you can see through: tinted glass with a fine dark dot pattern (alpha in the texture) */
function seeThrough(n = 48) {
  return canvasTex(512, 384, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(8,9,11,0.28)'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(8,9,11,0.5)'; const s = w / n;
    for (let i = 0; i < n + 1; i++) for (let j = 0; j < h / s + 1; j++) { x.beginPath(); x.arc(i * s + (j % 2) * s / 2, j * s, s * 0.22, 0, 7); x.fill(); }
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
}

// ---------- the modern microwave (0.52 x 0.31 x 0.42 m) ----------
export function microwave({ body = '#24272C', label = '' } = {}) {
  const g = new THREE.Group(), W = 0.52, H = 0.31, D = 0.42;
  // the case is open at the front where the door closes, so the lit cavity shows through the door screen
  const caseM = phys(body, { metalness: 0.6, roughness: 0.32, clearcoat: 0.5 }), part = (w, h, d, x, y, z) => { const m = box(w, h, d, caseM); m.position.set(x, y, z); g.add(m); return m; };
  part(W, 0.025, D, 0, H - 0.0125, 0); part(W, 0.025, D, 0, 0.0125, 0); part(0.02, H, D, -W / 2 + 0.01, H / 2, 0); part(W, H, 0.02, 0, H / 2, -D / 2 + 0.01);
  part(0.14, H, D, W / 2 - 0.07, H / 2, 0);   // the control block on the right
  // the cavity: a lit box behind the door (white enamel walls, the glass plate turning on its roller)
  const cav = new THREE.Group(); cav.position.set(-0.06, H / 2, 0.03); g.add(cav);
  const enamel = std('#E9E3D6', { roughness: 0.5, emissive: '#FFE2A8', emissiveIntensity: 0 });
  const back = box(0.36, 0.23, 0.01, enamel); back.position.z = -0.16; cav.add(back);
  for (const s of [-1, 1]) { const w = box(0.01, 0.23, 0.33, enamel); w.position.set(s * 0.18, 0, 0); cav.add(w); }
  const top = box(0.36, 0.01, 0.33, enamel); top.position.y = 0.115; cav.add(top); const bot = box(0.36, 0.01, 0.33, enamel); bot.position.y = -0.115; cav.add(bot);
  const plate = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.008, 48), phys('#DDE8EE', { transmission: 0.6, roughness: 0.08, thickness: 0.01 })); plate.position.y = -0.105; cav.add(plate);
  const onPlate = new THREE.Group(); onPlate.position.y = -0.1; cav.add(onPlate);   // whatever is cooking (a bowl, an egg, popcorn) turns with the plate
  const lamp = new THREE.PointLight('#FFE6B0', 0, 0.9, 1.6); lamp.position.set(0, 0.09, 0); cav.add(lamp);
  // the door: a frame with the perforated window, hinged on the left edge
  const hinge = new THREE.Group(); hinge.position.set(-W / 2, H / 2, D / 2 + 0.004); g.add(hinge);
  const door = new THREE.Group(); door.position.x = 0.19; hinge.add(door);
  const frameM = phys(body, { metalness: 0.5, roughness: 0.25, clearcoat: 0.8 });   // a frame round the screen (open in the middle, so the cavity shows)
  for (const [w, h, x, y] of [[0.38, 0.04, 0, 0.125], [0.38, 0.04, 0, -0.125], [0.04, 0.29, -0.17, 0], [0.04, 0.29, 0.17, 0]]) { const f = box(w, h, 0.02, frameM); f.position.set(x, y, 0); door.add(f); }
  const winM = new THREE.MeshStandardMaterial({ map: seeThrough(), transparent: true, roughness: 0.1, metalness: 0, depthWrite: false });
  const win = mesh(new THREE.PlaneGeometry(0.3, 0.21), winM, false); win.position.z = 0.0105; door.add(win);
  const handle = box(0.018, 0.22, 0.03, steel()); handle.position.set(0.17, 0, 0.022); door.add(handle);
  // control panel: a display (time counting down) and a keypad
  const disp = canvasTex(256, 96, () => {}), dispM = new THREE.MeshBasicMaterial({ map: disp, toneMapped: false });
  const screen = mesh(new THREE.PlaneGeometry(0.09, 0.034), dispM, false); screen.position.set(W / 2 - 0.065, H - 0.05, D / 2 + 0.002); g.add(screen);
  const keyM = phys('#3A3E45', { roughness: 0.35 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const k = roundedBox(0.022, 0.016, 0.006, 0.004, keyM, 0.001); k.position.set(W / 2 - 0.095 + c * 0.03, H - 0.1 - r * 0.026, D / 2 + 0.003); g.add(k); }
  const start = roundedBox(0.08, 0.022, 0.006, 0.008, phys('#2E8B57', { roughness: 0.35 }), 0.001); start.position.set(W / 2 - 0.065, 0.045, D / 2 + 0.003); g.add(start);
  if (label) { const lt = canvasTex(256, 48, (x, w, h) => { x.fillStyle = '#B9BEC6'; x.font = '700 30px Inter'; x.textAlign = 'center'; x.fillText(label, w / 2, 34); });
    const lm = mesh(new THREE.PlaneGeometry(0.09, 0.017), new THREE.MeshBasicMaterial({ map: lt, transparent: true }), false); lm.position.set(-0.06, 0.012, D / 2 + 0.025); g.add(lm); }
  let shown = '';
  /** s: { t (film time), on (0..1 running), open (0..1 door), secs (display), flash (0..1 a bang inside) } */
  g.userData.set = ({ t = 0, on = 0, open = 0, secs = null, flash = 0 }) => {
    plate.rotation.y = onPlate.rotation.y = t * 0.9 * (on > 0 ? 1 : 0);
    enamel.emissiveIntensity = 0.9 * on + 2.5 * flash; lamp.intensity = 3 * on + 8 * flash;
    hinge.rotation.y = -1.9 * open;
    const sc = secs == null ? null : Math.max(0, secs), txt = sc == null ? '12:00' : `${Math.floor(sc / 60)}:${String(Math.floor(sc % 60)).padStart(2, '0')}`;
    if (txt !== shown) { shown = txt; const { ctx: x, w, h } = disp.userData; x.fillStyle = '#050607'; x.fillRect(0, 0, w, h); x.fillStyle = '#7CF2C8'; x.font = '700 70px "FreeMonoBold", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 4); disp.needsUpdate = true; }
  };
  g.userData.onPlate = onPlate; g.userData.size = [W, H, D]; g.userData.set({});
  return g;
}

// ---------- the 1967 countertop Radarange look (chrome front, wood-grain case, two timer dials) ----------
export function retroOven() {
  const g = new THREE.Group(), W = 0.58, H = 0.36, D = 0.45;
  const wood = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#6B4529'; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${40 + (i * 37) % 40},${22 + (i * 13) % 20},10,${0.25 + hash(i) * 0.35})`; x.lineWidth = 1 + hash(i * 3) * 3; x.beginPath(); const y = hash(i * 7) * h; x.moveTo(0, y); for (let s = 0; s <= w; s += 32) x.lineTo(s, y + Math.sin(s * 0.02 + i) * 6); x.stroke(); } });
  const caseM = phys('#FFFFFF', { map: wood, roughness: 0.45, clearcoat: 0.6 });
  const shell = box(W, H, D, caseM); shell.position.y = H / 2; g.add(shell);
  const face = box(W - 0.02, H - 0.02, 0.012, MAT.chrome()); face.position.set(0, H / 2, D / 2 + 0.003); g.add(face);
  const winM = new THREE.MeshPhysicalMaterial({ map: meshTex('#141210', '#2C2925', 26), roughness: 0.1, clearcoat: 1 });
  const win = mesh(new THREE.PlaneGeometry(0.33, 0.22), winM, false); win.position.set(-0.07, H / 2 + 0.01, D / 2 + 0.01); g.add(win);
  const panel = box(0.13, H - 0.06, 0.006, phys('#1E1C1A', { roughness: 0.4 })); panel.position.set(W / 2 - 0.085, H / 2, D / 2 + 0.011); g.add(panel);
  for (const [y, c] of [[H - 0.1, '#E8E2D4'], [H - 0.21, '#E8E2D4']]) {
    const dial = mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.025, 40), phys(c, { roughness: 0.3 })); dial.rotation.x = Math.PI / 2; dial.position.set(W / 2 - 0.085, y, D / 2 + 0.026); g.add(dial);
    const tick = box(0.004, 0.026, 0.004, std('#222')); tick.position.set(W / 2 - 0.085, y + 0.012, D / 2 + 0.04); g.add(tick);
  }
  const bar = box(0.09, 0.016, 0.02, MAT.chrome()); bar.position.set(W / 2 - 0.085, 0.05, D / 2 + 0.02); g.add(bar);
  g.userData.size = [W, H, D]; return g;
}

// ---------- the 1947 Radarange (0.75 x 1.8 x 0.7 m, after the shipboard RadaRange photographed on Commons) ----------
export function radarange() {
  const g = new THREE.Group(), W = 0.76, H = 1.8, D = 0.68, s = phys('#D5DADF', { metalness: 0.75, roughness: 0.28, clearcoat: 0.4 });
  const panel = (w, h, y, x = 0) => { const p = roundedBox(w, h, 0.03, 0.01, s, 0.006); p.position.set(x, y, D / 2); g.add(p); return p; };
  const body = box(W, H - 0.04, D, phys('#C7CCD2', { metalness: 0.7, roughness: 0.35 })); body.position.y = (H + 0.04) / 2; g.add(body);
  const plinth = box(W + 0.04, 0.06, D + 0.04, phys('#8E949B', { metalness: 1, roughness: 0.45 })); plinth.position.y = 0.03; g.add(plinth);
  panel(W - 0.04, 0.38, H - 0.21); panel(W - 0.04, 0.52, H - 0.68); panel(W - 0.04, 0.42, 0.8); panel(W - 0.04, 0.34, 0.3);
  const dial = mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.04, 48), phys('#F2EFE6', { roughness: 0.3 })); dial.rotation.x = Math.PI / 2; dial.position.set(0, H - 0.15, D / 2 + 0.035); g.add(dial);
  const knob = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 32), std('#1B1C1E', { roughness: 0.3 })); knob.rotation.x = Math.PI / 2; knob.position.set(0, H - 0.15, D / 2 + 0.06); g.add(knob);
  const plate = canvasTex(512, 96, (x, w, h) => { x.fillStyle = '#F4EFE4'; x.fillRect(0, 0, w, h); x.fillStyle = '#B3261E'; x.font = 'italic 900 64px Inter'; x.textAlign = 'center'; x.fillText('Radarange', w / 2, 70); });
  const name = mesh(new THREE.PlaneGeometry(0.3, 0.056), std('#FFFFFF', { map: plate, roughness: 0.4 }), false); name.position.set(0, H - 0.3, D / 2 + 0.017); g.add(name);
  const win = mesh(new THREE.PlaneGeometry(0.34, 0.26), new THREE.MeshPhysicalMaterial({ map: meshTex('#141518', '#4A4E55', 30), roughness: 0.2, clearcoat: 1 }), false); win.position.set(0, H - 0.68, D / 2 + 0.017); g.add(win);
  for (const y of [H - 0.53, H - 0.83]) { const bar = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 16), MAT.chrome()); bar.rotation.z = Math.PI / 2; bar.position.set(0, y, D / 2 + 0.05); g.add(bar); }
  const latch = box(0.05, 0.12, 0.05, MAT.chrome()); latch.position.set(0, H - 0.44, D / 2 + 0.04); g.add(latch);
  const vent = mesh(new THREE.PlaneGeometry(W - 0.14, 0.24), new THREE.MeshStandardMaterial({ map: meshTex('#2A2D31', '#7C828A', 40), roughness: 0.5, metalness: 0.6 }), false); vent.position.set(0, 0.3, D / 2 + 0.017); g.add(vent);
  // the water cooling: two copper pipes into the back, and a clear section where the flow shows
  const pipes = new THREE.Group(); g.add(pipes); const flowTex = canvasTex(64, 512, (x, w, h) => { for (let y = 0; y < h; y += 32) { x.fillStyle = (y / 32) % 2 ? '#2F8FE0' : '#9ED8FF'; x.fillRect(0, y, w, 32); } });
  flowTex.wrapS = flowTex.wrapT = THREE.RepeatWrapping; flowTex.repeat.set(1, 3);
  for (const [x, z] of [[-0.18, -D / 2 - 0.08], [0.18, -D / 2 - 0.08]]) {
    const pipe = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 20), copper()); pipe.position.set(x, 0.75, z); pipes.add(pipe);
    const elbow = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 20), copper()); elbow.rotation.x = Math.PI / 2; elbow.position.set(x, 1.5, z + 0.05); pipes.add(elbow);
    const clear = mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.5, 20, 1, true), new THREE.MeshStandardMaterial({ map: flowTex, emissive: '#1C6FB8', emissiveIntensity: 0.6, roughness: 0.15, transparent: true, opacity: 0.92 })); clear.position.set(x, 0.75, z); pipes.add(clear);
  }
  g.userData.flow = (t) => { flowTex.offset.y = -t * 1.4; };
  g.userData.size = [W, H, D]; return g;
}

// ---------- candy bars ----------
/** a peanut-candy bar half out of its wrapper (0.13 m); set(melt): it sags in the middle and drips at the ends */
export function candyBar() {
  const g = new THREE.Group(), L = 0.13, Wd = 0.045, T = 0.016;
  const geo = new THREE.BoxGeometry(L, T, Wd, 40, 3, 6), base = geo.attributes.position.array.slice();
  const bumps = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#6B3E1E'; x.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(${170 + hash(i) * 40},${118 + hash(i * 2) * 30},${62 + hash(i * 3) * 20},0.55)`; x.beginPath(); x.ellipse(hash(i * 5) * w, hash(i * 7) * h, 4 + hash(i * 11) * 4, 3 + hash(i * 13) * 3, hash(i) * 3, 0, 7); x.fill(); } });
  const barM = phys('#FFFFFF', { map: bumps, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15, bumpMap: bumps, bumpScale: 2 });
  const bar = mesh(geo, barM); g.add(bar);
  const wrapTex = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#C8302A'; x.fillRect(0, 0, w, h); x.fillStyle = '#F6D35B'; x.fillRect(0, h * 0.62, w, h * 0.12); x.fillStyle = '#FFF6E0'; x.font = '900 64px Inter'; x.textAlign = 'center'; x.fillText('CANDY', w / 2, h * 0.5); });
  const wrap = mesh(new THREE.BoxGeometry(L * 0.62, T * 1.35, Wd * 1.12, 20, 2, 4), phys('#FFFFFF', { map: wrapTex, metalness: 0.35, roughness: 0.3, clearcoat: 0.6 })); wrap.position.x = -L * 0.21; g.add(wrap);
  const wbase = wrap.geometry.attributes.position.array.slice();
  const drips = []; for (let i = 0; i < 3; i++) { const d = mesh(new THREE.SphereGeometry(0.006, 16, 10), barM); drips.push(d); g.add(d); }
  g.userData.set = (melt = 0, held = false) => {   // held: in a palm the ends droop over the fingers instead of the middle sagging
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) { const x = base[i], y = base[i + 1], z = base[i + 2], u = x / (L / 2);   // -1..1 along the bar
      const sag = held ? melt * 0.045 * Math.max(0, Math.abs(u) - 0.25) ** 1.5 * 2.6 : melt * 0.03 * (1 - u * u), spread = 1 + melt * 0.35 * (1 - Math.abs(u)) * (y < 0 ? 1 : 0.6);
      p[i] = x * (1 + melt * 0.05); p[i + 1] = y * (1 - melt * 0.45) - sag - Math.abs(Math.sin(x * 90 + z * 40)) * melt * 0.003; p[i + 2] = z * spread; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    const q = wrap.geometry.attributes.position.array; for (let i = 0; i < q.length; i += 3) { const u = (wbase[i] + L * 0.21) / (L / 2); q[i + 1] = wbase[i + 1] - (held ? melt * 0.045 * Math.max(0, Math.abs(u) - 0.25) ** 1.5 * 2.6 : melt * 0.03 * (1 - u * u) * 0.9); q[i] = wbase[i]; q[i + 2] = wbase[i + 2]; }
    wrap.geometry.attributes.position.needsUpdate = true; wrap.geometry.computeVertexNormals();
    drips.forEach((d, i) => { const k = clamp(melt * 1.6 - 0.4 - i * 0.18); d.visible = k > 0; const x = (held ? [-0.97, 0.97, 0.9][i] : 0.2 + i * 0.25) * L / 2;   // held: the drops hang off the ends, clear of the fingers
      d.position.set(x, -T / 2 - (held ? melt * 0.045 * Math.max(0, Math.abs(x) / (L / 2) - 0.25) ** 1.5 * 2.6 : melt * 0.03 * (1 - (x / (L / 2)) ** 2)) - k * 0.035, (i - 1) * 0.012); d.scale.set(1, 1 + k * 2.2, 1); });
  };
  g.userData.set(0); return g;
}
/** a segmented dark chocolate bar (0.15 m) */
export function chocolateBar() {
  const g = new THREE.Group(), M = phys('#3B2113', { roughness: 0.35, clearcoat: 0.4 });
  const slab = box(0.15, 0.006, 0.07, M); g.add(slab);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const c = roundedBox(0.022, 0.02, 0.008, 0.003, M, 0.002); c.rotation.x = -Math.PI / 2; c.position.set(-0.0625 + i * 0.025, 0.006, -0.023 + j * 0.023); g.add(c); }
  return g;
}

// ---------- the cavity magnetron (anode 0.12 m across before scaling) ----------
export function magnetron() {
  const g = new THREE.Group(), cu = copper();
  const R = 0.06, r0 = 0.018, h = 0.05;
  const shape = new THREE.Shape(); shape.absarc(0, 0, R, 0, Math.PI * 2, false);
  const hole = new THREE.Path(); const N = 8, cav = 0.009, slot = 0.0035;   // the bore with eight keyhole cavities round it
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, s = slot / r0;
    const p0 = [Math.cos(a + s) * r0, Math.sin(a + s) * r0]; if (i === 0) hole.moveTo(...p0); else hole.lineTo(...p0);
    hole.absarc(0, 0, r0, a + s, b - s, false);
    const c = b, cx = Math.cos(c) * (r0 + 0.013), cy = Math.sin(c) * (r0 + 0.013);
    hole.lineTo(Math.cos(c - s) * (r0 + 0.004), Math.sin(c - s) * (r0 + 0.004)); hole.absarc(cx, cy, cav, c + Math.PI + 0.45, c + Math.PI - 0.45 + Math.PI * 2, false);
    hole.lineTo(Math.cos(c + s) * r0, Math.sin(c + s) * r0); }
  shape.holes.push(hole);
  const anodeG = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, curveSegments: 24 }); anodeG.translate(0, 0, -h / 2); anodeG.rotateX(Math.PI / 2);
  const anode = mesh(anodeG, cu); g.add(anode);
  for (let i = 0; i < 9; i++) { const fin = mesh(new THREE.BoxGeometry(0.2, 0.003, 0.2), phys('#D9DDE2', { metalness: 1, roughness: 0.35 })); fin.position.y = -0.04 + i * 0.01; fin.visible = false; g.add(fin); }
  const fins = new THREE.Group(); g.add(fins);   // radial cooling fins round the block
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, f = box(0.045, h * 0.95, 0.0025, phys('#D9DDE2', { metalness: 1, roughness: 0.32 })); f.position.set(Math.cos(a) * (R + 0.022), 0, Math.sin(a) * (R + 0.022)); f.rotation.y = -a; fins.add(f); }
  const cathodeM = new THREE.MeshStandardMaterial({ color: '#3A2A1A', emissive: '#FF8A2A', emissiveIntensity: 0.4, roughness: 0.4 });
  const cathode = mesh(new THREE.CylinderGeometry(0.006, 0.006, h * 1.4, 24), cathodeM); g.add(cathode);
  const antenna = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 20), cu); antenna.position.y = h / 2 + 0.035; g.add(antenna);
  const cap = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 20), phys('#EDEFF2', { metalness: 0.2, roughness: 0.15, clearcoat: 1 })); cap.position.y = h / 2 + 0.075; g.add(cap);
  // the magnet: two red pole pieces and a horseshoe yoke behind
  const red = phys('#B3261E', { roughness: 0.4, clearcoat: 0.5 });
  const yoke = mesh(new THREE.TorusGeometry(0.085, 0.016, 20, 48, Math.PI), red); yoke.rotation.set(0, Math.PI / 2, Math.PI / 2); yoke.position.x = -0.05; yoke.scale.set(1, 1, 1.4); g.add(yoke);
  for (const y of [-1, 1]) { const pole = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 32), red); pole.position.y = y * (h / 2 + 0.018); pole.position.x = 0; g.add(pole); }
  // electrons in the interaction space: spokes of glowing points that turn with time (the "rotating space charge")
  const eM = new THREE.MeshBasicMaterial({ color: '#7FD8FF', toneMapped: false, transparent: true, opacity: 0.9 }), electrons = [];
  for (let i = 0; i < 64; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0013, 8, 6), eM); g.add(e); electrons.push(e); }
  const glowM = new THREE.MeshBasicMaterial({ color: '#FF7A2A', toneMapped: false, transparent: true, opacity: 0 }), glows = [];
  for (let i = 0; i < N; i++) { const c = ((i + 1) / N) * Math.PI * 2, gl = new THREE.Mesh(new THREE.CylinderGeometry(cav * 0.9, cav * 0.9, h * 0.9, 20), glowM); gl.position.set(Math.cos(c) * (r0 + 0.013), 0, -Math.sin(c) * (r0 + 0.013)); g.add(gl); glows.push(gl); }
  const poles = g.children.filter((o) => o.geometry?.type === 'CylinderGeometry' && o.material === red);
  /** run: 0..1 power; t film time; cut: 0..1 lifts the top pole away so the cavities show */
  g.userData.set = ({ t = 0, run = 0, cut = 0 }) => {
    cathodeM.emissiveIntensity = 0.4 + 5 * run;
    electrons.forEach((e, i) => { const spoke = i % 8, k = Math.floor(i / 8) / 8, a = (spoke / 8) * Math.PI * 2 + t * 3.2 + k * 0.9, rr = 0.007 + k * 0.011;
      e.position.set(Math.cos(a) * rr, (hash(i) - 0.5) * h * 0.7, Math.sin(a) * rr); e.visible = run > 0.05; });
    glowM.opacity = 0.55 * run * (0.75 + 0.25 * Math.sin(t * 20));
    poles[1].position.y = h / 2 + 0.018 + cut * 0.09; poles[1].material.opacity = 1;
    cap.position.y = h / 2 + 0.075 + cut * 0.09; antenna.position.y = h / 2 + 0.035 + cut * 0.09;
  };
  g.userData.set({}); return g;
}

// ---------- a 1940s test bench: cabinet, dials, magnetron on top, waveguide to a horn (horn mouth faces +z) ----------
export function hornRig() {
  const g = new THREE.Group(), paint = phys('#6F7C72', { roughness: 0.55, clearcoat: 0.2 });
  const cab = box(0.7, 0.9, 0.5, paint); cab.position.y = 0.45; g.add(cab);
  const face = canvasTex(512, 640, (x, w, h) => { x.fillStyle = '#5E6A61'; x.fillRect(0, 0, w, h); for (const [cx, cy] of [[130, 160], [380, 160]]) { x.fillStyle = '#F1ECDD'; x.beginPath(); x.arc(cx, cy, 90, 0, 7); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 4; x.stroke();
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.8 + i * 0.14); x.beginPath(); x.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); x.lineTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84); x.stroke(); } }
    x.fillStyle = '#1C1C1C'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(90 + i * 110, 420, 26, 0, 7); x.fill(); } x.fillStyle = '#E9E2CF'; x.font = '700 30px Inter'; x.fillText('PLATE  CURRENT', 150, 300); x.fillText('FIL.   HV    TUNE   OUT', 40, 500); });
  const fm = mesh(new THREE.PlaneGeometry(0.66, 0.82), std('#FFFFFF', { map: face, roughness: 0.6 }), false); fm.position.set(0, 0.45, 0.251); g.add(fm);
  const needles = [[-0.168, 0.7], [0.155, 0.7]].map(([x, y]) => { const n = box(0.004, 0.06, 0.004, std('#B3261E')); n.geometry.translate(0, 0.03, 0); n.position.set(x, y, 0.256); g.add(n); return n; });
  const lampM = new THREE.MeshStandardMaterial({ color: '#330800', emissive: '#FF5A1F', emissiveIntensity: 0 }); const lamp = mesh(new THREE.SphereGeometry(0.018, 16, 12), lampM); lamp.position.set(0.28, 0.83, 0.25); g.add(lamp);
  const mag = magnetron(); mag.scale.setScalar(1.6); mag.position.set(0, 0.99, -0.05); g.add(mag);
  const wg = box(0.11, 0.055, 0.5, copper()); wg.position.set(0, 1.08, 0.2); g.add(wg);
  const hornG = new THREE.CylinderGeometry(0.09, 0.03, 0.26, 4, 1, true); hornG.rotateY(Math.PI / 4); hornG.rotateX(-Math.PI / 2);
  const horn = mesh(hornG, phys('#C8754A', { metalness: 1, roughness: 0.3, side: THREE.DoubleSide })); horn.scale.set(1.5, 0.9, 1); horn.position.set(0, 1.08, 0.58); g.add(horn);
  g.userData.mag = mag; g.userData.mouth = new THREE.Vector3(0, 1.08, 0.72);
  g.userData.set = ({ t = 0, run = 0 }) => { mag.userData.set({ t, run }); lampM.emissiveIntensity = 3 * run; needles.forEach((n, i) => { n.rotation.z = 0.9 - run * (1.2 + 0.08 * Math.sin(t * 7 + i)); }); };
  g.userData.set({}); return g;
}
/** invisible waves leaving a horn: thin glowing arcs travelling along +z (local), for the shot to place at the mouth */
export function waves(n = 7, color = '#8FD9FF') {
  const g = new THREE.Group(), M = new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const rings = []; for (let i = 0; i < n; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.004, 8, 60, Math.PI * 0.9), M.clone()); r.rotation.z = Math.PI * 0.55; g.add(r); rings.push(r); }
  g.userData.set = (t, on = 1, reach = 1.2, speed = 0.7) => rings.forEach((r, i) => { const u = ((t * speed + i / n) % 1); r.position.z = u * reach; r.scale.setScalar(0.6 + u * 2.2); r.material.opacity = on * 0.75 * Math.sin(u * Math.PI); r.visible = on > 0.01; });
  return g;
}

// ---------- popcorn: kernels that pop (each a small lumpy white puff) ----------
export function popcorn(n = 40, seed = 1) {
  const g = new THREE.Group(), kM = phys('#E7B13E', { roughness: 0.3, clearcoat: 0.7 }), pM = std('#FFF4D6', { roughness: 0.85 });
  const puffG = (() => { const geo = new THREE.IcosahedronGeometry(0.017, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.35 * Math.sin(v.x * 400) * Math.cos(v.y * 380 + v.z * 300)); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; })();
  const items = [...Array(n)].map((_, i) => { const k = mesh(new THREE.SphereGeometry(0.0045, 10, 8), kM); k.scale.set(1, 0.7, 1.2); const p = mesh(puffG, pM); p.visible = false; g.add(k, p);
    return { k, p, x: (hash(i * 3 + seed) - 0.5) * 0.12, z: (hash(i * 5 + seed) - 0.5) * 0.08, at: hash(i * 7 + seed), vx: (hash(i * 11 + seed) - 0.5) * 1.6, vy: 1.2 + hash(i * 13 + seed) * 1.6, vz: 0.4 + hash(i * 17 + seed) * 1.4, spin: hash(i * 19) * 9 }; });
  /** t: seconds since the popping began (pops spread over `spread` s); floor: y of the ground under them, in local units */
  /** box: [half width, ceiling] keeps the popped corn inside an oven (bounces fold back at the walls) */
  g.userData.set = (t, spread = 1.3, floor = -0.6, box = null) => items.forEach((it) => {
    const s = t - it.at * spread; it.k.position.set(it.x, 0.004, it.z); it.k.visible = s < 0; it.p.visible = s >= 0;
    if (s >= 0) { const tf = Math.min(s, 2.5); let y = 0.01 + it.vy * tf - 4.9 * tf * tf; y = Math.max(y, floor);
      let px = it.x + it.vx * tf * (y > floor ? 1 : 0.6), pz = it.z + it.vz * tf * (y > floor ? 1 : 0.6);
      if (box) { const fold = (v, h) => { const p = 4 * h, m = ((v + h) % p + p) % p; return (m < 2 * h ? m : p - m) - h; }; px = fold(px * 0.25, box[0]); pz = fold(pz * 0.25, box[0]); y = Math.min(y, box[1]); }
      it.p.position.set(px, y, pz); it.p.rotation.set(it.spin * tf, it.spin * tf * 0.7, 0); it.p.scale.setScalar(Math.min(1, s * 10)); }
  });
  g.userData.set(-1); return g;
}

// ---------- the egg (6 cm) that shakes, swells and bursts ----------
export function egg() {
  const g = new THREE.Group(), pts = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI, y = -Math.cos(a) * 0.03; pts.push(new THREE.Vector2(Math.sin(a) * 0.022 * (1 - 0.18 * (y / 0.03)), y)); }
  const shellM = phys('#F3E3CC', { roughness: 0.55 }), shell = mesh(new THREE.LatheGeometry(pts, 40), shellM); g.add(shell);
  const bits = [...Array(26)].map((_, i) => { const b = mesh(new THREE.CircleGeometry(0.008 + hash(i) * 0.008, 5), new THREE.MeshStandardMaterial({ color: '#F3E3CC', side: THREE.DoubleSide, roughness: 0.6 })); b.visible = false; g.add(b); return b; });
  const yolkM = phys('#F2A51C', { roughness: 0.2, clearcoat: 1 }), white = phys('#FBF7EE', { roughness: 0.2, clearcoat: 1, transmission: 0.2 });
  const blobs = [...Array(18)].map((_, i) => { const b = mesh(new THREE.SphereGeometry(0.006 + hash(i * 3) * 0.008, 14, 10), i % 3 ? white : yolkM); b.visible = false; g.add(b); return b; });
  /** shake 0..1, swell 0..1, burst: seconds since it burst (<0 = intact); dir: the direction the burst throws (local);
   *  hit: a local point the yolk flies to (a face) in 0.16 s before it drops to `floor` (local y) */
  g.userData.set = ({ t = 0, shake = 0, swell = 0, burst = -1, dir = [0, 1, 1], hit = null, floor = -1 }) => {
    shell.visible = burst < 0; shell.position.set(Math.sin(t * 61) * 0.002 * shake, 0, Math.cos(t * 47) * 0.002 * shake); shell.scale.setScalar(1 + 0.12 * swell);
    bits.forEach((b, i) => { b.visible = burst >= 0 && burst < 3; if (!b.visible) return; const s = Math.min(burst, 1.2), a = hash(i * 7) * Math.PI * 2, up = 0.5 + hash(i * 3);
      b.position.set(Math.cos(a) * s * 0.6 + dir[0] * s * 0.4, up * s * 1.4 - 2.5 * s * s + dir[1] * s * 0.3, Math.sin(a) * s * 0.5 + dir[2] * s * 0.9); b.rotation.set(s * 9 * hash(i), s * 7, 0); });
    blobs.forEach((b, i) => { b.visible = burst >= 0; if (!b.visible) return; const s = Math.min(burst, 0.5), a = hash(i * 13) * Math.PI * 2;
      if (hit) { const k = Math.min(1, burst / 0.16), f = Math.max(0, burst - 1.6 - hash(i) * 0.4) * 0.35, o = [(hash(i * 5) - 0.5) * 0.12, (hash(i * 7) - 0.5) * 0.1, (hash(i * 9) - 0.5) * 0.06];
        b.position.set((hit[0] + o[0]) * k, Math.max(floor, (hit[1] + o[1]) * k + Math.sin(k * Math.PI) * 0.08 - 4.9 * f * f), (hit[2] + o[2]) * k); b.scale.set(1, 1, 1 + (1 - Math.min(1, f * 4)) * 1.2); return; }
      b.position.set(Math.cos(a) * s * 0.25 + dir[0] * s * 1.2, (0.3 + hash(i)) * s * 0.8 + dir[1] * s * 0.6, Math.sin(a) * s * 0.2 + dir[2] * s * 1.6); b.scale.set(1, 1, 1 + Math.min(1, burst * 6) * 1.5); });
  };
  g.userData.set({}); return g;
}
/** a dented aluminium pot (the egg test's "kettle") */
export function kettle() {
  const g = new THREE.Group(), pts = []; for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector2(0.06 + 0.012 * Math.sin(i / 10 * Math.PI), i * 0.0065));
  const pot = mesh(new THREE.LatheGeometry(pts, 40), phys('#B7BCC2', { metalness: 1, roughness: 0.35, side: THREE.DoubleSide })); g.add(pot);
  const bottom = mesh(new THREE.CircleGeometry(0.06, 40), phys('#9EA3A9', { metalness: 1, roughness: 0.4 })); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.002; g.add(bottom);
  const handle = mesh(new THREE.TorusGeometry(0.045, 0.006, 10, 30, Math.PI), phys('#2A2A2A', { roughness: 0.5 })); handle.position.set(0.075, 0.05, 0); handle.rotation.y = Math.PI / 2; g.add(handle);
  return g;
}

// ---------- the Navy radio corner ----------
export function radio() {
  const g = new THREE.Group(), face = canvasTex(768, 384, (x, w, h) => { x.fillStyle = '#18191B'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3A3B3F'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
    for (const [cx, cy, r] of [[150, 170, 80], [384, 150, 110], [620, 170, 80]]) { x.fillStyle = '#E8DFC6'; x.beginPath(); x.arc(cx, cy, r, Math.PI, 0); x.fill(); x.fillStyle = '#18191B'; x.fillRect(cx - r, cy, 2 * r, 4);
      x.strokeStyle = '#2A2A2A'; x.lineWidth = 2; for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75); x.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); x.stroke(); } }
    x.fillStyle = '#C9B98A'; x.font = '700 26px Inter'; x.textAlign = 'center'; x.fillText('U.S. NAVY   ·   RECEIVER', w / 2, 340); });
  const body = box(0.62, 0.3, 0.32, phys('#232528', { roughness: 0.5 })); body.position.y = 0.15; g.add(body);
  const f = mesh(new THREE.PlaneGeometry(0.6, 0.29), std('#FFFFFF', { map: face, roughness: 0.5 }), false); f.position.set(0, 0.15, 0.161); g.add(f);
  for (const x of [-0.2, 0, 0.2]) { const k = mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.025, 32), phys('#0E0E0F', { roughness: 0.3 })); k.rotation.x = Math.PI / 2; k.position.set(x, 0.05, 0.175); g.add(k); }
  const tubeM = new THREE.MeshPhysicalMaterial({ color: '#E8EEF2', transmission: 0.8, roughness: 0.05, thickness: 0.01 }), fil = new THREE.MeshBasicMaterial({ color: '#FF8A3A', toneMapped: false });
  for (let i = 0; i < 4; i++) { const t = mesh(new THREE.CapsuleGeometry(0.018, 0.06, 6, 16), tubeM); t.position.set(-0.18 + i * 0.12, 0.35, -0.05); g.add(t); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 8), fil); w.position.copy(t.position); g.add(w); }
  const glow = new THREE.PointLight('#FF9A4A', 0.6, 0.8, 2); glow.position.set(0, 0.4, 0); g.add(glow);
  // morse key and headphones in front
  const key = new THREE.Group(); const kb = box(0.12, 0.012, 0.06, phys('#2A1E14', { roughness: 0.5 })); key.add(kb); const arm = box(0.1, 0.008, 0.012, MAT.chrome()); arm.position.set(0.01, 0.022, 0); key.add(arm);
  const knob = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 24), phys('#111', { roughness: 0.3 })); knob.position.set(0.06, 0.032, 0); key.add(knob); key.position.set(0.32, 0.006, 0.28); key.rotation.y = -0.4; g.add(key);
  const hp = new THREE.Group(), band = mesh(new THREE.TorusGeometry(0.07, 0.006, 10, 40, Math.PI), phys('#2A2A2A', { metalness: 0.6, roughness: 0.3 })); hp.add(band);
  for (const s of [-1, 1]) { const c = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 30), phys('#1A1A1A', { roughness: 0.4 })); c.rotation.z = Math.PI / 2; c.position.x = s * 0.07; hp.add(c); }
  hp.rotation.x = -Math.PI / 2 + 0.2; hp.position.set(-0.32, 0.03, 0.26); g.add(hp);
  g.userData.key = arm; return g;
}

// ---------- the 1940 transatlantic route, a liner and the black deed box ----------
export function liner() {
  const g = new THREE.Group(), hull = box(0.5, 0.06, 0.08, phys('#1E1F22', { roughness: 0.5 })); hull.position.y = 0.03; g.add(hull);
  const bow = mesh(new THREE.ConeGeometry(0.04, 0.1, 4), phys('#1E1F22', { roughness: 0.5 })); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.scale.set(1, 1, 0.75); bow.position.set(0.3, 0.03, 0); g.add(bow);
  const deck = box(0.34, 0.04, 0.07, std('#EFEAE0')); deck.position.set(-0.02, 0.08, 0); g.add(deck);
  for (const x of [-0.08, 0.05]) { const f = mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.07, 16), std('#C8A23A')); f.position.set(x, 0.135, 0); g.add(f); const top = mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.015, 16), std('#151515')); top.position.set(x, 0.17, 0); g.add(top); }
  return g;
}
export function deedBox() {
  const g = new THREE.Group(), M = phys('#121315', { roughness: 0.35, metalness: 0.4, clearcoat: 0.5 });
  const base = box(0.5, 0.16, 0.32, M); base.position.y = 0.08; g.add(base);
  const inner = box(0.47, 0.01, 0.29, std('#5A1B1B', { roughness: 0.9 })); inner.position.y = 0.15; g.add(inner);
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.16, -0.16); g.add(lidPivot);
  const lid = box(0.5, 0.03, 0.32, M); lid.position.set(0, 0.015, 0.16); lidPivot.add(lid);
  const handle = mesh(new THREE.TorusGeometry(0.05, 0.007, 10, 30, Math.PI), MAT.chrome()); handle.position.set(0, 0.03, 0.16); lid.add(handle); handle.position.set(0, 0.015, 0); handle.rotation.x = -Math.PI / 2;
  g.userData.set = (open) => { lidPivot.rotation.x = -1.9 * open; };
  g.userData.set(0); return g;
}

// ---------- radar: a parabolic dish on a lattice tower, and a four-engine plane ----------
export function radarTower() {
  const g = new THREE.Group(), M = phys('#8B9097', { metalness: 0.8, roughness: 0.45 });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const leg = mesh(new THREE.CylinderGeometry(0.06, 0.08, 9, 8), M); leg.position.set(x * 0.9, 4.5, z * 0.9); leg.rotation.set(-z * 0.08, 0, x * 0.08); g.add(leg); }
  for (let y = 1; y < 9; y += 1.6) for (let s = 0; s < 4; s++) { const b = mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), M); const a = s * Math.PI / 2; b.position.set(Math.cos(a) * 0.85, y, Math.sin(a) * 0.85); b.rotation.set(0, a, Math.PI / 2 * 0 + 0.75); g.add(b); }
  const deck = box(2.4, 0.15, 2.4, M); deck.position.y = 9; g.add(deck);
  const turn = new THREE.Group(); turn.position.y = 9.2; g.add(turn);
  const pts = []; for (let i = 0; i <= 20; i++) { const r = (i / 20) * 2.2; pts.push(new THREE.Vector2(r, r * r * 0.18)); }
  const dishG = new THREE.LatheGeometry(pts, 48); dishG.rotateX(-Math.PI / 2); const dish = mesh(dishG, phys('#D6DADF', { metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }));
  dish.position.set(0, 1.6, 0); dish.rotation.x = -0.35; turn.add(dish);
  const feed = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 10), M); feed.rotation.x = Math.PI / 2 - 0.35; feed.position.set(0, 1.85, 0.6); turn.add(feed);
  const post = mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 16), M); post.position.y = 0.8; turn.add(post);
  g.userData.turn = turn; g.userData.dish = dish; return g;
}
export function plane() {
  const g = new THREE.Group(), M = phys('#8E959D', { metalness: 0.85, roughness: 0.35 });
  const body = mesh(new THREE.CapsuleGeometry(0.55, 7, 8, 20), M); body.rotation.z = Math.PI / 2; g.add(body);
  const wing = box(1.4, 0.12, 13, M); wing.position.set(0.6, 0.1, 0); g.add(wing);
  const tail = box(0.9, 0.1, 4, M); tail.position.set(-3.6, 0.3, 0); g.add(tail); const fin = box(1, 1.8, 0.12, M); fin.position.set(-3.7, 1.2, 0); g.add(fin);
  for (const z of [-4.4, -2.2, 2.2, 4.4]) { const n = mesh(new THREE.CylinderGeometry(0.3, 0.26, 1.4, 16), M); n.rotation.z = Math.PI / 2; n.position.set(1.2, 0, z); g.add(n);
    const prop = mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: '#2A2D31', transparent: true, opacity: 0.25, side: THREE.DoubleSide })); prop.rotation.y = Math.PI / 2; prop.position.set(1.95, 0, z); g.add(prop); }
  return g;
}

// ---------- houses (1986 / 1997 neighbourhood) ----------
export function house(seed = 1) {
  const g = new THREE.Group(), walls = ['#E8DCC8', '#C9D6DF', '#E2C9A6', '#D7E2CF', '#F0E6D8', '#CFC3B6'][Math.floor(hash(seed) * 6)], roof = ['#5A3E36', '#3E4A59', '#6B4F3A', '#4A4A4A'][Math.floor(hash(seed * 3) * 4)];
  const body = box(6, 3.2, 5, std(walls, { roughness: 0.85 })); body.position.y = 1.6; g.add(body);
  const roofG = new THREE.CylinderGeometry(0.01, 4.3, 2.2, 4, 1); roofG.rotateY(Math.PI / 4); const r = mesh(roofG, std(roof, { roughness: 0.8 })); r.scale.set(1.05, 1, 0.85); r.position.y = 4.3; g.add(r);
  const winM = new THREE.MeshStandardMaterial({ color: '#2A3442', emissive: '#FFC86B', emissiveIntensity: 0.25, roughness: 0.2 });
  const wins = [[-1.6, 1.7], [1.6, 1.7]].map(([x, y]) => { const w = box(1.3, 1.1, 0.05, winM); w.position.set(x, y, 2.52); g.add(w); return w; });
  const door = box(0.9, 1.9, 0.05, std('#6B4A30')); door.position.set(0, 0.95, 2.52); g.add(door);
  const glowM = new THREE.MeshBasicMaterial({ color: '#9FE7FF', toneMapped: false }), mw = box(0.5, 0.3, 0.02, glowM); mw.position.set(1.6, 1.55, 2.56); mw.visible = false; g.add(mw);
  const badgeM = new THREE.MeshBasicMaterial({ color: '#7FE3FF', toneMapped: false, transparent: true }), badge = new THREE.Group();
  const bb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.4), badgeM); badge.add(bb); const bw = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.6, 1.42), new THREE.MeshBasicMaterial({ color: '#0E2A3A', toneMapped: false })); bw.position.x = -0.2; badge.add(bw);
  badge.position.set(0, 6.6, 0); g.add(badge);
  g.userData.set = (on) => { mw.visible = on > 0.02; glowM.color.setRGB(0.6 + 0.4 * on, 0.9, 1); winM.emissiveIntensity = 0.25 + 1.4 * on; badge.visible = on > 0.02; badge.scale.setScalar(0.2 + 0.8 * Math.min(1, on)); badge.position.y = 6.6 + 0.4 * Math.min(1, on); };
  g.userData.badge = badge;
  g.userData.set(0); return g;
}

// ---------- the 1960s refrigerator (Amana made freezers and refrigerators in Amana, Iowa) ----------
export function fridge60s(color = '#E8E1CF') {
  const g = new THREE.Group(), M = phys(color, { roughness: 0.25, clearcoat: 1 });
  const body = roundedBox(0.8, 1.7, 0.72, 0.12, M, 0.02); body.position.y = 0.85; g.add(body);
  const seam = box(0.78, 0.008, 0.01, std('#9A9384')); seam.position.set(0, 1.18, 0.365); g.add(seam);
  for (const y of [1.45, 0.85]) { const h = mesh(new THREE.CapsuleGeometry(0.018, 0.16, 6, 12), MAT.chrome()); h.position.set(0.3, y, 0.39); g.add(h); }
  return g;
}

// ---------- a platform scale with a dial (the needle swings to `pounds`) ----------
export function scale() {
  const g = new THREE.Group(), M = phys('#3E4A43', { roughness: 0.45, clearcoat: 0.4 });
  const plat = box(1.1, 0.12, 1.0, phys('#8F969C', { metalness: 0.9, roughness: 0.35 })); plat.position.y = 0.06; g.add(plat);
  const col = box(0.12, 1.2, 0.12, M); col.position.set(-0.75, 0.6, -0.3); g.add(col);
  const face = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#F4EFE2'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 4; x.font = '700 34px Inter'; x.fillStyle = '#222'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i <= 10; i++) { const a = -Math.PI * 1.25 + (i / 10) * Math.PI * 1.5; x.beginPath(); x.moveTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); x.lineTo(256 + Math.cos(a) * 235, 256 + Math.sin(a) * 235); x.stroke(); if (i % 2 === 0) x.fillText(String(i * 100), 256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160); }
    x.font = '900 40px Inter'; x.fillText('LB', 256, 360); });
  const dial = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 48), M); dial.rotation.x = Math.PI / 2; dial.position.set(-0.75, 1.35, -0.3); g.add(dial);
  const fm = mesh(new THREE.CircleGeometry(0.26, 48), std('#FFFFFF', { map: face, roughness: 0.5 }), false); fm.position.set(-0.75, 1.35, -0.267); g.add(fm);
  const needle = box(0.012, 0.22, 0.01, std('#B3261E')); needle.geometry.translate(0, 0.1, 0); needle.position.set(-0.75, 1.35, -0.258); g.add(needle);
  g.userData.set = (lb) => { needle.rotation.z = -(-Math.PI * 1.25 + (lb / 1000) * Math.PI * 1.5) - Math.PI / 2 + Math.PI; };
  g.userData.set(0); return g;
}

// ---------- paper: the patent application (our own drawing of the idea, not a copy of the real sheet) ----------
export function patentSheet(stamp = 0) {
  const tex = canvasTex(1024, 1320, (x, w, h) => {
    x.fillStyle = '#F3EEDF'; x.fillRect(0, 0, w, h); x.fillStyle = '#222'; x.textAlign = 'center'; x.font = '700 38px "Caladea", serif'; x.fillText('PATENT APPLICATION', w / 2, 110);
    x.font = '400 30px "Caladea", serif'; x.fillText('METHOD OF TREATING FOODSTUFFS', w / 2, 160); x.fillText('Inventor: P. L. Spencer  ·  Raytheon Manufacturing Co.', w / 2, 205);
    x.strokeStyle = '#222'; x.lineWidth = 4; x.strokeRect(220, 330, 580, 420); x.strokeRect(260, 380, 360, 320);   // a box (the oven), a waveguide and the magnetron
    x.beginPath(); x.moveTo(620, 470); x.lineTo(720, 470); x.lineTo(720, 280); x.stroke(); x.beginPath(); x.arc(720, 250, 34, 0, 7); x.stroke();
    x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(560, 540, 30 + i * 22, Math.PI * 0.7, Math.PI * 1.3); x.stroke(); }
    x.beginPath(); x.ellipse(400, 640, 90, 22, 0, 0, 7); x.stroke(); x.font = 'italic 26px "Caladea", serif'; x.textAlign = 'left'; for (const [s, px, py] of [['10', 230, 320], ['12', 765, 245], ['14', 470, 630], ['16', 640, 460]]) x.fillText(s, px, py);
    x.font = '400 24px "Caladea", serif'; for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(30,30,30,0.55)'; x.fillRect(120, 830 + i * 34, 780 - (i % 4) * 90, 10); }
  });
  const m = mesh(new THREE.PlaneGeometry(0.42, 0.54), std('#FFFFFF', { map: tex, roughness: 0.9 }), false); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
