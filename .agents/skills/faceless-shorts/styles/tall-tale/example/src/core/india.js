// The Indian street kit for Tall Tale (2026-11-24, Hindi "how it makes money" character Shorts): a colony lane (gali) of
// two- and three-storey houses with balconies, grilles, roof water tanks, shop shutters with Hindi boards and tangled
// wires; the kabadiwala's handcart (thela) with a hanging beam balance; newspaper bundles, sacks, a desert cooler with
// its copper-wound motor, a big beam balance, a scrap godown and an Indian lorry. Same painted-texture look as world.js.
//   gali(E, { sunset, shops })        -> { scene, sun, houses }        road along -z, x -3.2..3.2, house fronts at x ±4.2
//   thela() -> group (.beam, .panL, .panR, .load)    balance({ h }) -> group (.set(angle), .left, .right)
//   godown(E) -> { scene, sun, scale, desk, door }   truck() · newsBundle() · sack() · cooler() (.front, .motor) · copperCoil()
import * as THREE from 'three';
import { canvasTex, mat, sky, clouds, sunlight, tree, pole, wire, T } from './world.js';
import { INK } from './toon.js';

const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const box = (w, h, d, m, x = 0, y = 0, z = 0, parent) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (parent) parent.add(b); return b; };
const cyl = (r1, r2, h, m, x, y, z, parent, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; if (parent) parent.add(c); return c; };
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
export const COPPER = () => new THREE.MeshStandardMaterial({ color: '#D07438', metalness: 0.85, roughness: 0.28, emissive: '#5A2208', emissiveIntensity: 0.25 });

// ---------- textures ----------
/** a house front: painted plaster with grime, a window per bay on each floor (grilles, sunshade), a shutter or door below */
function houseTex(wall, { w, floors, seed, sign, signBg = '#2E5FA8', shutter = true }) {
  const px = 100, cw = Math.round(w * px), fh = 3.1 * px, ch = Math.round(floors * fh);
  return canvasTex('house' + wall + w + floors + seed + sign, cw, ch, (g) => {
    g.fillStyle = wall; g.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd(i + seed) > 0.5 ? '255,255,255' : '60,40,30'},${0.03 + rnd(i * 3) * 0.04})`; g.fillRect(rnd(i * 7 + seed) * cw, rnd(i * 11) * ch, 4 + rnd(i) * 30, 2 + rnd(i * 5) * 14); }
    const gr = g.createLinearGradient(0, ch - 120, 0, ch); gr.addColorStop(0, 'rgba(70,50,40,0)'); gr.addColorStop(1, 'rgba(70,50,40,0.35)'); g.fillStyle = gr; g.fillRect(0, ch - 120, cw, 120);
    for (let f = 0; f < floors; f++) {
      const y0 = ch - (f + 1) * fh;
      g.fillStyle = shade(wall, 0.82); g.fillRect(0, y0 + fh - 14, cw, 14);   // floor band
      if (f === 0) {
        if (shutter) {   // a shop: rolling shutter half up, a board above
          const sx = cw * 0.12, sw = cw * 0.76, sy = y0 + fh * 0.36;
          g.fillStyle = '#3A3036'; g.fillRect(sx, sy, sw, fh - fh * 0.36);
          g.fillStyle = '#8E949C'; g.fillRect(sx, sy, sw, fh * 0.22); for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? '#7A8088' : '#A3A9B0'; g.fillRect(sx, sy + k * fh * 0.024, sw, fh * 0.012); }
          for (let k = 0; k < 6; k++) { g.fillStyle = ['#E7B04A', '#D8584A', '#7DB36A', '#F2E6CF', '#5FA3D9', '#C98AC9'][(k + seed) % 6]; g.fillRect(sx + 20 + k * (sw - 40) / 6, sy + fh * 0.36, (sw - 40) / 6 - 12, fh * 0.2); }
          if (sign) {
            g.fillStyle = signBg; g.fillRect(cw * 0.06, y0 + fh * 0.08, cw * 0.88, fh * 0.22); g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.strokeRect(cw * 0.06 + 8, y0 + fh * 0.08 + 8, cw * 0.88 - 16, fh * 0.22 - 16);
            g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = fh * 0.14; g.font = `900 ${fs}px Inter`;
            while (g.measureText(sign).width > cw * 0.8 && fs > 10) { fs -= 2; g.font = `900 ${fs}px Inter`; }
            g.fillText(sign, cw / 2, y0 + fh * 0.19 + 2);
          }
        } else {   // a home: door with a nameplate, one window
          g.fillStyle = '#7A4A2A'; g.fillRect(cw * 0.15, y0 + fh * 0.28, cw * 0.22, fh * 0.72); g.fillStyle = '#5A3420'; g.fillRect(cw * 0.17, y0 + fh * 0.31, cw * 0.18, fh * 0.3);
          g.fillStyle = '#E8C060'; g.beginPath(); g.arc(cw * 0.33, y0 + fh * 0.66, 5, 0, 7); g.fill();
          win(g, cw * 0.55, y0 + fh * 0.3, cw * 0.3, fh * 0.4, wall, seed);
        }
      } else {
        const n = Math.max(1, Math.round(w / 2.4)), bw = cw / n;
        for (let k = 0; k < n; k++) win(g, k * bw + bw * 0.2, y0 + fh * 0.25, bw * 0.6, fh * 0.45, wall, seed + k + f * 5);
      }
    }
    g.fillStyle = shade(wall, 0.75); g.fillRect(0, 0, cw, 18);   // parapet edge
  });
}
function win(g, x, y, w, h, wall, seed) {
  g.fillStyle = shade(wall, 0.7); g.fillRect(x - 16, y - 26, w + 32, 18);   // chajja sunshade
  g.fillStyle = ['#2F6F5E', '#2E5FA8', '#7A4A2A'][seed % 3]; g.fillRect(x - 8, y - 8, w + 16, h + 16);
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#9CC7E4'); gr.addColorStop(1, '#3F6E9A'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  if (rnd(seed) > 0.4) { g.fillStyle = ['#E58A9A', '#F2C230', '#8FD08A', '#B98ACF'][seed % 4]; g.fillRect(x, y, w * 0.45, h); }   // curtain
  g.strokeStyle = '#2A2A33'; g.lineWidth = 4; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x + (w * k) / 6, y); g.lineTo(x + (w * k) / 6, y + h); g.stroke(); }   // iron grille
  g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
}
const roadTex = () => canvasTex('indroad', 512, 512, (g) => {
  g.fillStyle = '#8D8A86'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd(i) > 0.5 ? 255 : 40},${rnd(i) > 0.5 ? 250 : 38},${rnd(i) > 0.5 ? 240 : 36},0.08)`; g.fillRect(rnd(i * 3) * 512, rnd(i * 7) * 512, 3, 3); }
  g.fillStyle = 'rgba(70,64,60,0.35)'; g.fillRect(140, 60, 120, 70); g.fillRect(300, 330, 90, 60);   // patches
  g.strokeStyle = 'rgba(50,45,40,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(60, 200); g.lineTo(120, 230); g.lineTo(160, 220); g.stroke();
});
const newsTex = () => canvasTex('newsprint', 256, 256, (g) => {
  g.fillStyle = '#EDE8DA'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#1F1C33'; g.font = '900 40px Inter'; g.textAlign = 'center'; g.fillText('समाचार', 128, 46);
  g.fillRect(14, 60, 228, 4);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 14; r++) { g.fillStyle = '#9B958A'; g.fillRect(16 + c * 78, 76 + r * 12, r % 5 === 4 ? 40 : 66, 5); }
  g.fillStyle = '#B9B2A2'; g.fillRect(96, 80, 70, 50);
});
const edgeTex = () => canvasTex('newsedge', 128, 128, (g) => { for (let y = 0; y < 128; y += 3) { g.fillStyle = y % 6 ? '#E9E3D3' : '#CFC8B6'; g.fillRect(0, y, 128, 3); } });

// ---------- props ----------
/** a tied stack of old newspapers, w x h x d metres */
export function newsBundle(w = 0.5, h = 0.3, d = 0.38) {
  const g = new THREE.Group(), side = mat({ map: edgeTex() }), top = mat({ map: newsTex() });
  box(w, h, d, [side, side, top, side, side, side], 0, h / 2, 0, g);
  const rope = mat({ color: '#B8862F' });
  box(w + 0.01, h + 0.012, 0.02, rope, 0, h / 2, 0, g); box(0.02, h + 0.012, d + 0.01, rope, 0, h / 2, 0, g);
  return g;
}
/** a white woven-plastic sack (bottles, cans) */
export function sack(s = 1, col = '#ECE8DE') {
  const g = new THREE.Group(), m = mat({ color: col, roughness: 1 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 16, 12), m); b.scale.set(1, 1.25, 0.85); b.position.y = 0.45 * s; b.castShadow = b.receiveShadow = true; g.add(b);
  cyl(0.07 * s, 0.13 * s, 0.25 * s, m, 0, 1.0 * s, 0, g, 10);
  const band = cyl(0.405 * s, 0.405 * s, 0.05 * s, mat({ color: '#3C6FB6' }), 0, 0.55 * s, 0, g, 16); band.scale.set(1, 1, 0.85);
  return g;
}
/** a coil of copper wire (r metres) */
export function copperCoil(r = 0.18) {
  const g = new THREE.Group(), m = COPPER();
  for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(r * (1 - i * 0.035), r * 0.07, 10, 40), m); t.rotation.x = Math.PI / 2; t.position.y = r * 0.08 + i * r * 0.12; t.rotation.z = i * 0.4; t.castShadow = true; g.add(t); }
  return g;
}
/** an electric motor, its casing cut open to show the copper winding */
export function motor(s = 1) {
  const g = new THREE.Group(), steel = mat({ color: '#6E7680', metalness: 0.6, roughness: 0.4 });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.2 * s, 0.32 * s, 32, 1, true, 0, Math.PI * 1.25), new THREE.MeshStandardMaterial({ color: '#6E7680', metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }));
  shell.rotation.z = Math.PI / 2; shell.castShadow = true; g.add(shell);
  const wind = COPPER();
  for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.15 * s, 0.035 * s, 10, 32), wind); t.rotation.y = Math.PI / 2; t.position.x = (-0.12 + i * 0.03) * s; g.add(t); }
  const shaft = cyl(0.025 * s, 0.025 * s, 0.6 * s, steel, 0, 0, 0, g, 10); shaft.rotation.z = Math.PI / 2;
  return g;
}
/** an Indian desert cooler: honeycomb pads on the sides, a fan grille, motor inside. .front lifts off; .motor is the motor */
export function cooler() {
  const g = new THREE.Group(), body = mat({ color: '#DCE4E8', roughness: 0.5 }), trim = mat({ color: '#2E5FA8', roughness: 0.5 });
  const pad = mat({ map: canvasTex('coolerpad', 256, 256, (c) => { c.fillStyle = '#B98A4E'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#8A5E2E'; c.lineWidth = 3; for (let i = -256; i < 256; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 256, 256); c.stroke(); c.beginPath(); c.moveTo(i + 256, 0); c.lineTo(i, 256); c.stroke(); } }) });
  box(0.86, 0.12, 0.7, trim, 0, 0.06, 0, g); box(0.86, 0.1, 0.7, trim, 0, 1.18, 0, g);
  box(0.06, 1.0, 0.7, body, -0.4, 0.62, 0, g); box(0.06, 1.0, 0.7, body, 0.4, 0.62, 0, g); box(0.86, 1.0, 0.04, body, 0, 0.62, -0.33, g);
  [-1, 1].forEach((s) => { const p = box(0.012, 0.8, 0.56, pad, s * 0.435, 0.62, 0, g); p.castShadow = false; });
  const front = new THREE.Group(); g.add(front); front.position.set(0, 0.62, 0.34);
  box(0.86, 1.0, 0.04, body, 0, 0, 0, front);
  const grille = new THREE.Mesh(new THREE.CircleGeometry(0.33, 40), mat({ map: canvasTex('grille', 256, 256, (c) => { c.fillStyle = '#2A2A33'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#C9CED4'; c.lineWidth = 5; for (let r = 20; r < 128; r += 18) { c.beginPath(); c.arc(128, 128, r, 0, 7); c.stroke(); } for (let a = 0; a < 8; a++) { c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); c.stroke(); } }) }));
  grille.position.z = 0.025; front.add(grille);
  const m = motor(0.9); m.position.set(0, 0.62, 0); m.rotation.y = Math.PI / 2; g.add(m);
  g.front = front; g.motor = m; return g;
}
/** a tangle of old wire */
export function wireTangle() {
  const g = new THREE.Group();
  [['#1F1C33', 0], ['#D8343F', 1], ['#D07438', 2]].forEach(([c, i]) => { const k = new THREE.Mesh(new THREE.TorusKnotGeometry(0.16, 0.014, 120, 8, 2 + i, 3 + i), c === '#D07438' ? COPPER() : mat({ color: c, roughness: 0.6 })); k.position.set(i * 0.06, 0.16, i * 0.04); k.rotation.set(i, i * 2, 0); k.castShadow = true; g.add(k); });
  return g;
}
/** a beam balance (taraazu) on a stand: .set(angle) tilts the beam (+ = right pan down); objects go in .left / .right */
export function balance({ h = 1.6, arm = 0.9, pan = 0.42 } = {}) {
  const g = new THREE.Group(), brass = mat({ color: '#C9A13B', metalness: 0.7, roughness: 0.3 }), wood = mat({ map: T.planks('#7A4A2A', [0.4, 1]) });
  box(0.9, 0.08, 0.6, wood, 0, 0.04, 0, g); cyl(0.05, 0.06, h, brass, 0, h / 2, 0, g, 12);
  const beam = new THREE.Group(); beam.position.y = h; g.add(beam);
  box(arm * 2, 0.05, 0.05, brass, 0, 0, 0, beam); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 8), brass); tip.position.y = 0.13; beam.add(tip);
  const hang = (s) => {
    const p = new THREE.Group(); g.add(p);
    const chainM = new THREE.LineBasicMaterial({ color: '#3A3036' }); const L = h * 0.55;
    const pts = []; [0, 1, 2].forEach((i) => { const a = (i / 3) * Math.PI * 2; pts.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * pan * 0.9, -L, Math.sin(a) * pan * 0.9)); });
    p.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), chainM));
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(pan, pan * 0.8, 0.06, 32), brass); dish.position.y = -L; dish.castShadow = dish.receiveShadow = true; p.add(dish);
    const on = new THREE.Group(); on.position.y = -L + 0.03; p.add(on); p.on = on; p.side = s; return p;
  };
  const L = hang(-1), R = hang(1);
  g.left = L.on; g.right = R.on; g.beam = beam;
  g.set = (a) => { beam.rotation.z = -a; [L, R].forEach((p) => p.position.set(Math.cos(a) * arm * p.side, h - Math.sin(a) * arm * p.side, 0)); };
  g.set(0); return g;
}
/** the kabadiwala's handcart: plank bed on four spoked wheels, push handle, a small hanging balance, a load */
export function thela({ sign = 'कबाड़ी' } = {}) {
  const g = new THREE.Group(), wood = mat({ map: T.planks('#A8693E', [1, 0.5]) }), iron = mat({ color: '#3A3A44', metalness: 0.5, roughness: 0.5 });
  box(1.9, 0.08, 1.0, wood, 0, 0.72, 0, g); [-1, 1].forEach((s) => box(1.9, 0.18, 0.05, wood, 0, 0.84, s * 0.5, g));
  box(0.05, 0.18, 1.0, wood, -0.95, 0.84, 0, g);
  [[-0.65, 1], [0.65, 1], [-0.65, -1], [0.65, -1]].forEach(([x, s]) => {
    const w = new THREE.Group(); w.position.set(x, 0.34, s * 0.56); g.add(w);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 8, 32), iron); rim.castShadow = true; w.add(rim);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 8, 32), mat({ color: '#1E1E24' })); w.add(tyre);
    for (let k = 0; k < 8; k++) { const sp = box(0.012, 0.62, 0.012, iron, 0, 0, 0, w); sp.rotation.z = (k / 8) * Math.PI; }
    g['wheel' + (x < 0 ? 'B' : 'F') + (s < 0 ? 'L' : 'R')] = w;
  });
  [-1, 1].forEach((s) => { const h = box(0.9, 0.04, 0.04, iron, 1.3, 0.92, s * 0.38, g); h.rotation.z = 0.25; });
  box(0.05, 0.05, 0.85, iron, 1.72, 1.03, 0, g);
  // load: newspaper bundles, a sack, flattened cartons, bottles
  const load = new THREE.Group(); load.position.y = 0.76; g.add(load); g.load = load;
  [[-0.55, 0, -0.2], [-0.55, 0.3, -0.2], [-0.1, 0, -0.25]].forEach(([x, y, z], i) => { const b = newsBundle(0.5, 0.3, 0.38); b.position.set(x, y, z); b.rotation.y = i * 0.2; load.add(b); });
  const s1 = sack(0.6); s1.position.set(-0.35, 0, 0.22); load.add(s1);
  const ct = box(0.6, 0.12, 0.45, mat({ color: '#B9844E' }), 0.35, 0.06, -0.15, load); ct.rotation.y = 0.3;
  for (let i = 0; i < 5; i++) { const b = cyl(0.04, 0.04, 0.24, new THREE.MeshStandardMaterial({ color: ['#9ED3E8', '#B8E0C8', '#E8E2B8'][i % 3], roughness: 0.2, transparent: true, opacity: 0.8 }), 0.3 + (i % 3) * 0.1, 0.12, 0.25 + Math.floor(i / 3) * 0.1, load, 10); b.rotation.z = Math.PI / 2; }
  // the hanging balance on a post at the front
  const post = cyl(0.025, 0.025, 1.3, iron, 0.85, 1.4, -0.42, g, 8);
  const bal = new THREE.Group(); bal.position.set(0.85, 2.0, -0.2); g.add(bal); bal.rotation.y = Math.PI / 2;
  const brass = mat({ color: '#C9A13B', metalness: 0.7, roughness: 0.3 });
  box(0.05, 0.05, 0.45, iron, 0.85, 2.05, -0.42, g);
  const beam = new THREE.Group(); bal.add(beam); box(0.8, 0.03, 0.03, brass, 0, 0, 0, beam);
  const pans = [-1, 1].map((s) => { const p = new THREE.Group(); bal.add(p); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.03, 20), brass); d.position.y = -0.42; d.castShadow = true; p.add(d);
    const pts = []; [0, 1, 2].forEach((i) => { const a = (i / 3) * Math.PI * 2; pts.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * 0.14, -0.42, Math.sin(a) * 0.14)); }); p.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#3A3036' }))); p.side = s; return p; });
  g.tilt = (a) => { beam.rotation.z = -a; pans.forEach((p) => p.position.set(Math.cos(a) * 0.4 * p.side, -Math.sin(a) * 0.4 * p.side, 0)); };
  g.tilt(0); g.panL = pans[0]; g.panR = pans[1];
  // sign board on the side
  const sb = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), mat({ map: canvasTex('thelasign' + sign, 360, 88, (c) => { c.fillStyle = '#F2C230'; c.fillRect(0, 0, 360, 88); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, 354, 82); c.fillStyle = '#B5372E'; c.font = '900 52px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sign, 180, 48); }) }));
  sb.position.set(-0.2, 0.86, 0.53); g.add(sb);
  return g;
}
/** a parked scooter */
export function scooter(col = '#D8343F') {
  const g = new THREE.Group(), m = mat({ color: col, roughness: 0.35, metalness: 0.2 }), dark = mat({ color: '#1E1E24' });
  box(0.35, 0.35, 1.0, m, 0, 0.45, 0, g); box(0.3, 0.12, 0.55, dark, 0, 0.68, -0.15, g); box(0.25, 0.6, 0.12, m, 0, 0.75, 0.48, g);
  box(0.6, 0.04, 0.04, dark, 0, 1.08, 0.5, g);
  [-0.45, 0.48].forEach((z) => { const w = cyl(0.2, 0.2, 0.1, dark, 0, 0.2, z, g, 18); w.rotation.z = Math.PI / 2; });
  return g;
}

/** one house: w metres wide (along z), floors 2-3, front facing +x or -x (side = -1 left of road: front faces +x) */
function house(scene, { x, z, w, floors, wall, seed, sign, side, shutter }) {
  const depth = 7, h = floors * 3.1, front = mat({ map: houseTex(wall, { w, floors, seed, sign, shutter }) }), plain = mat({ color: shade(wall, 0.88) });
  const mats = side < 0 ? [front, plain, plain, plain, plain, plain] : [plain, front, plain, plain, plain, plain];
  const b = new THREE.Mesh(new THREE.BoxGeometry(depth, h, w), mats); b.position.set(x - side * 0 + (side < 0 ? -depth / 2 : depth / 2), h / 2, z); b.castShadow = b.receiveShadow = true; scene.add(b);
  const fx = x;   // the front plane
  const rail = mat({ color: '#2A2A33', metalness: 0.4, roughness: 0.5 }), slab = mat({ color: shade(wall, 0.92) });
  for (let f = 1; f < floors; f++) {   // balcony with a railing on each upper floor
    if (rnd(seed * 3 + f) < 0.3) continue;
    const bw = w * 0.55, by = f * 3.1 + 0.05, bz = z + (rnd(seed + f) - 0.5) * (w - bw) * 0.6, out = 1.0;
    box(out, 0.14, bw, slab, fx + (side < 0 ? out / 2 : -out / 2), by, bz, scene);
    box(0.04, 0.9, bw, rail, fx + (side < 0 ? out : -out), by + 0.5, bz, scene);
    for (let k = 0; k <= 8; k++) box(0.03, 0.9, 0.03, rail, fx + (side < 0 ? out : -out), by + 0.5, bz - bw / 2 + (k * bw) / 8, scene);
    if (rnd(seed + f * 9) > 0.5) { const p = cyl(0.14, 0.1, 0.28, mat({ color: '#C8734A' }), fx + (side < 0 ? out * 0.7 : -out * 0.7), by + 0.2, bz + bw * 0.35, scene, 10); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), mat({ color: '#4E9A3C' })); lf.position.set(p.position.x, by + 0.5, p.position.z); scene.add(lf); }
  }
  // roof: parapet, a black water tank on a stand, a stair room
  const cx = x + (side < 0 ? -depth / 2 : depth / 2);
  box(depth, 0.5, 0.15, slab, cx, h + 0.25, z - w / 2 + 0.08, scene); box(depth, 0.5, 0.15, slab, cx, h + 0.25, z + w / 2 - 0.08, scene); box(0.15, 0.5, w, slab, fx + (side < 0 ? -0.08 : 0.08), h + 0.25, z, scene);
  const tank = cyl(0.55, 0.6, 1.1, mat({ color: '#1F2024', roughness: 0.6 }), cx + (rnd(seed) - 0.5) * 2, h + 1.35, z + (rnd(seed * 2) - 0.5) * (w - 1.6), scene, 20);
  for (let k = 0; k < 4; k++) box(0.06, 0.8, 0.06, rail, tank.position.x + (k % 2 ? 0.4 : -0.4), h + 0.4, tank.position.z + (k < 2 ? 0.4 : -0.4), scene);
  if (rnd(seed * 5) > 0.5) box(2.2, 2.2, 2.0, slab, cx + side * -1.2, h + 1.1, z + (rnd(seed * 4) - 0.5) * (w - 2.2), scene);
  // an AC box on some walls
  if (rnd(seed * 7) > 0.5 && floors > 1) box(0.4, 0.5, 0.8, mat({ color: '#E8E8E4' }), fx + (side < 0 ? 0.22 : -0.22), 3.1 * 1 + 2.4, z - w * 0.3, scene);
  return { x: fx, z, w, h, side };
}

const HOUSE_COLS = ['#F2B8C6', '#BFE3D0', '#F7D774', '#A9D3F0', '#F6C29A', '#E8D5F2', '#F4EFE4', '#C9E39A'];
const SIGNS = ['शर्मा किराना स्टोर', 'मोबाइल रिचार्ज', 'गुप्ता डेयरी', 'टेलर्स', 'मेडिकल स्टोर', 'चाय नाश्ता', 'हार्डवेयर', 'फोटो स्टूडियो'];

/** a colony lane along -z (z +10 .. -len). Road x -3.2..3.2 with a strip of paving each side; house fronts at x ±4.2 */
export function gali(E, { len = 60, sunset = false, seed = 1 } = {}) {
  const scene = new THREE.Scene();
  sky(scene, sunset ? { top: '#4B4FA8', horizon: '#FF9E6E' } : { top: '#3D8EE0', horizon: '#CFEAF8' });
  const sun = sunlight(scene, E, sunset ? { col: '#FFB27A', i: 2.3, pos: [-10, 5, -12], sky: '#C9A6E0', ground: '#7A4A3A', hemi: 1.0, box: 18 } : { pos: [9, 14, 4], box: 18, hemi: 1.3 });
  clouds(scene, [[-30, 30, -100, 16], [25, 36, -110, 20], [60, 26, -90, 12], [-60, 32, -80, 14]], sunset ? '#FFC9B0' : '#FFFFFF');
  const road = new THREE.Mesh(new THREE.PlaneGeometry(6.4, len + 30), mat({ map: roadTex() })); road.material.map.repeat.set(1.5, (len + 30) / 4); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -len / 2 + 5); road.receiveShadow = true; scene.add(road);
  const pave = mat({ color: '#C9B9A0', map: T.dirt('#C9B9A0', [1, 10], false) });
  [-1, 1].forEach((s) => { const p = box(1.0, 0.12, len + 30, pave, s * 3.7, 0.06, -len / 2 + 5, scene); p.receiveShadow = true; box(0.18, 0.1, len + 30, mat({ color: '#3A3A3A' }), s * 3.25, 0.03, -len / 2 + 5, scene); });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat({ color: '#B9A585' })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);
  const houses = [];
  [-1, 1].forEach((s) => {
    let z = 10, k = s > 0 ? 3 : 0;
    while (z > -len) {
      const w = 5 + rnd(k * 7 + seed) * 3, floors = 2 + Math.round(rnd(k * 3 + seed)), shop = rnd(k * 5 + seed) > 0.45;
      houses.push(house(scene, { x: s * 4.2, z: z - w / 2, w, floors, wall: HOUSE_COLS[k % HOUSE_COLS.length], seed: k + seed * 10, sign: shop ? SIGNS[k % SIGNS.length] : null, side: s, shutter: shop }));
      z -= w + 0.05; k++;
    }
    for (let zz = 6; zz > -len; zz -= 11) { const p = pole(8); p.position.set(s * 3.4, 0, zz); scene.add(p); }
  });
  for (let zz = 6; zz > -len + 11; zz -= 11) [-1, 1].forEach((s) => [-0.8, -0.3, 0.3, 0.8].forEach((dx, i) => scene.add(wire(new THREE.Vector3(s * 3.4 + dx, 7.45, zz), new THREE.Vector3(s * 3.4 + dx * (i % 2 ? 1 : -1), 7.45, zz - 11), 0.5 + i * 0.15))));
  for (let zz = 1; zz > -len + 11; zz -= 22) scene.add(wire(new THREE.Vector3(-3.4, 7.2, zz), new THREE.Vector3(3.4, 7.3, zz - 3), 0.9));   // wires across the lane
  [[-3.0, -8], [3.1, -26], [-3.1, -40]].forEach(([x, z], i) => { const t = tree(1.25, '#4E9A3C'); t.position.set(x, 0.12, z); scene.add(t); });
  [[2.4, -14, '#D8343F'], [-2.5, -31, '#2E5FA8'], [2.5, -34, '#F2F2F2']].forEach(([x, z, c]) => { const sc = scooter(c); sc.position.set(x, 0, z); sc.rotation.y = 0.15; scene.add(sc); });
  return { scene, sun, houses };
}

/** a scrap godown: concrete floor, corrugated tin walls, bales of paper, sacks, a platform scale with a digital reading,
 *  Sethji's desk, a wide door onto a sunny yard (truck outside). Door opening at z = 0 (x -2.5..2.5), back wall z = -12 */
export function godown(E) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2A2420');
  scene.environment = E.envMap; scene.environmentIntensity = 0.4;
  const tin = (col, rep) => mat({ map: canvasTex('tin' + col, 256, 256, (c) => { c.fillStyle = col; c.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 16) { const gr = c.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0.18)'); c.fillStyle = gr; c.fillRect(x, 0, 16, 256); } for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(140,70,30,${0.1 + rnd(i) * 0.25})`; c.fillRect(rnd(i * 3) * 256, rnd(i * 7) * 256, 6 + rnd(i) * 18, 10 + rnd(i * 2) * 50); } }, rep) });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 30), mat({ color: '#9C968C', map: T.dirt('#9C968C', [3, 6], false) })); floor.rotation.x = -Math.PI / 2; floor.position.z = -3; floor.receiveShadow = true; scene.add(floor);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), mat({ color: '#C9A77A', map: T.dirt('#C9A77A', [6, 6]) })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, -0.01, 15); yard.receiveShadow = true; scene.add(yard);
  const H = 5.5;
  box(0.1, H, 12, tin('#8E9AA3', [3, 1]), -6, H / 2, -6, scene); box(0.1, H, 12, tin('#8E9AA3', [3, 1]), 6, H / 2, -6, scene); box(12, H, 0.1, tin('#7E8A93', [3, 1]), 0, H / 2, -12, scene);
  box(3.5, H, 0.1, tin('#7E8A93', [1, 1]), -4.25, H / 2, 0, scene); box(3.5, H, 0.1, tin('#7E8A93', [1, 1]), 4.25, H / 2, 0, scene); box(5, 1.3, 0.1, tin('#7E8A93', [1, 0.3]), 0, H - 0.65, 0, scene);
  const roof = box(12.4, 0.08, 12.4, tin('#9AA6AE', [3, 3]), 0, H + 0.1, -6, scene); roof.castShadow = true;
  // skylight gap: a light shaft
  const bales = mat({ map: baleTex() });
  for (let i = 0; i < 18; i++) { const x = -5 + (i % 3) * 1.25, z = -10.5 + Math.floor(i / 3) % 3 * 1.3, y = Math.floor(i / 9) * 1.0; box(1.2, 1.0, 1.2, bales, x, 0.5 + y, z, scene).rotation.y = (rnd(i) - 0.5) * 0.15; }
  for (let i = 0; i < 9; i++) { const s = sack(1.1); s.position.set(3.4 + (i % 3) * 0.9, 0, -10.5 + Math.floor(i / 3) * 0.9); scene.add(s); }
  [[-4.6, -4.5], [-4.6, -3.6], [-3.9, -4.1]].forEach(([x, z]) => { const b = newsBundle(0.6, 0.35, 0.45); b.position.set(x, 0, z); scene.add(b); });
  // platform scale with a digital reading (.show(kg))
  const scale = new THREE.Group(); scale.position.set(1.2, 0, -3.2); scene.add(scale);
  box(1.6, 0.12, 1.2, mat({ color: '#4A5058', metalness: 0.5, roughness: 0.4 }), 0, 0.06, 0, scale);
  box(0.08, 1.1, 0.08, mat({ color: '#2A2A33' }), 0.75, 0.6, -0.55, scale);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const disp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.08), [mat({ color: '#2A2A33' }), mat({ color: '#2A2A33' }), mat({ color: '#2A2A33' }), mat({ color: '#2A2A33' }), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), mat({ color: '#2A2A33' })]);
  disp.position.set(0.75, 1.25, -0.55); scale.add(disp);
  let shown = null; scale.show = (txt) => { if (txt === shown) return; shown = txt; const c = cv.getContext('2d'); c.fillStyle = '#10200F'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#7CFF6A'; c.font = '900 64px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 128, 52); tex.needsUpdate = true; };
  scale.show('0.0 kg');
  // Sethji's desk with a ledger and a calculator, a wall calendar
  const desk = new THREE.Group(); desk.position.set(-2.2, 0, -6.2); scene.add(desk);
  box(2.0, 0.08, 0.9, mat({ map: T.planks('#7A4A2A', [1, 0.5]) }), 0, 0.8, 0, desk); [[-0.9, -0.38], [0.9, -0.38], [-0.9, 0.38], [0.9, 0.38]].forEach(([x, z]) => box(0.07, 0.8, 0.07, mat({ color: '#4A2E1E' }), x, 0.4, z, desk));
  box(0.5, 0.05, 0.35, mat({ color: '#B5372E' }), -0.3, 0.86, 0.1, desk); box(0.2, 0.04, 0.28, mat({ color: '#2A2A33' }), 0.4, 0.86, 0.1, desk);
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), mat({ map: canvasTex('wallcal', 160, 200, (c) => { c.fillStyle = '#FFFDF4'; c.fillRect(0, 0, 160, 200); c.fillStyle = '#D8343F'; c.fillRect(0, 0, 160, 60); c.fillStyle = '#F2C230'; c.beginPath(); c.arc(80, 30, 18, 0, 7); c.fill(); c.fillStyle = '#9A94A8'; for (let i = 0; i < 30; i++) c.fillRect(14 + (i % 6) * 23, 76 + Math.floor(i / 6) * 22, 14, 10); }) }));
  cal.position.set(-2.2, 2.6, -11.93); scene.add(cal);
  // light: the sun through the door and a shaft from a skylight
  const sun = new THREE.DirectionalLight('#FFE4B8', 3.0); sun.position.set(4, 9, 12); sun.target.position.set(0, 0, -4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.5, far: 40 }); sun.shadow.bias = -0.0006; sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target); scene.add(new THREE.HemisphereLight('#FFE9D2', '#5A4A3A', 1.2));
  const bulb = new THREE.PointLight('#FFD9A0', 10, 14, 1.4); bulb.position.set(-1, 4.5, -6); scene.add(bulb);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshStandardMaterial({ color: '#FFF6DA', emissive: '#FFE7A0', emissiveIntensity: 2.2 })); b.position.set(-1, 4.6, -6); scene.add(b);
  sky(scene, { top: '#3D8EE0', horizon: '#CFEAF8' });
  [[-8, 18], [9, 22]].forEach(([x, z]) => { const t = tree(1.4); t.position.set(x, 0, z); scene.add(t); });
  return { scene, sun: { key: sun }, scale, desk };
}

/** an Indian lorry: bonneted cab, high painted wooden body, "HORN OK PLEASE" on the back. .cargo holds the load */
export function truck(col = '#F2A23A') {
  const g = new THREE.Group(), paint = mat({ color: col, roughness: 0.45 }), dark = mat({ color: '#1E1E24' }), blue = mat({ color: '#2E5FA8', roughness: 0.5 });
  box(2.3, 0.3, 6.5, dark, 0, 0.75, 0, g);
  box(2.3, 1.4, 1.6, paint, 0, 1.6, 2.4, g); box(2.2, 0.9, 1.1, paint, 0, 1.25, 3.55, g);
  box(2.0, 0.6, 0.05, mat({ color: '#9CC7E4', roughness: 0.1 }), 0, 1.95, 3.21, g);
  const back = canvasTex('lorryback', 512, 256, (c) => { c.fillStyle = '#2E5FA8'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#F2C230'; c.fillRect(0, 0, 512, 34); c.fillRect(0, 222, 512, 34); c.fillStyle = '#FFFFFF'; c.font = '900 56px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HORN OK PLEASE', 256, 128); c.fillStyle = '#D8343F'; c.beginPath(); c.arc(40, 128, 22, 0, 7); c.arc(472, 128, 22, 0, 7); c.fill(); });
  const side = canvasTex('lorryside', 512, 128, (c) => { c.fillStyle = '#2E5FA8'; c.fillRect(0, 0, 512, 128); for (let i = 0; i < 8; i++) { c.fillStyle = ['#D8343F', '#F2C230', '#2FA84F', '#FFFFFF'][i % 4]; c.beginPath(); c.moveTo(20 + i * 62, 100); c.lineTo(50 + i * 62, 28); c.lineTo(80 + i * 62, 100); c.fill(); } });
  const bm = [mat({ map: side }), mat({ map: side }), blue, blue, blue, mat({ map: back })];
  [-1, 1].forEach((s) => box(0.08, 1.3, 4.6, bm[0], s * 1.12, 1.55, -0.9, g)); box(2.3, 1.3, 0.08, bm[5], 0, 1.55, -3.2, g);
  [[-1.0, 2.6], [1.0, 2.6], [-1.0, -1.6], [1.0, -1.6], [-1.0, -2.6], [1.0, -2.6]].forEach(([x, z]) => { const w = cyl(0.48, 0.48, 0.3, dark, x, 0.48, z, g, 18); w.rotation.z = Math.PI / 2; const hb = cyl(0.2, 0.2, 0.32, mat({ color: '#D9D2C2' }), x, 0.48, z, g, 10); hb.rotation.z = Math.PI / 2; });
  const cargo = new THREE.Group(); cargo.position.set(0, 0.9, -0.9); g.add(cargo); g.cargo = cargo;
  return g;
}
/** a paper bale (1 m cube, strapped) */
export function bale(s = 1) { const g = new THREE.Group(); box(s, s, s, mat({ map: baleTex() }), 0, s / 2, 0, g); return g; }
function baleTex() { return canvasTex('bale', 256, 256, (c) => { for (let y = 0; y < 256; y += 4) { c.fillStyle = ['#E9E3D3', '#CFC8B6', '#DCCFA8', '#B9B2A2', '#E6D9C9'][Math.floor(rnd(y) * 5)]; c.fillRect(0, y, 256, 4); } c.fillStyle = '#2E5FA8'; c.fillRect(60, 0, 10, 256); c.fillRect(186, 0, 10, 256); }); }
