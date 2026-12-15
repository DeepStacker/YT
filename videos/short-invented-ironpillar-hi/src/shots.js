// "Delhi Iron Pillar Me Jang Kyun Nahi Lagta?" (How It Was Invented, Hindi, 2026-12-13). One world: the Qutb courtyard
// in metres, the iron pillar at the origin on its round stone platform inside the railing, the ruined arch screen behind it
// (z = -11), colonnades on both sides and the Qutb Minar far behind on the right. The light carries the story: a monsoon
// storm at dusk (lines 0-7), a time-lapse of the pillar's first years (8), rain and sun flicking past (10), clear golden
// evening for the payoff and the end. Close-ups go inside that world: your gate at home rusting in one monsoon (1), one
// bar of it in section (3-4), the forging of the pillar as a labelled reconstruction (6) and the pillar's skin in section
// (9-12: phosphorus specks, the thin dark misawite layer on a thinner phosphate layer under the outer rust, drawn enlarged,
// and a sheet of paper for scale). The real pillar appears as its Commons photo (2). Every state is a pure function of
// film time; each line picks a camera rail.
import * as THREE from 'three';
import { T, L, Le, Wd } from './core/timing.js';
import { rail, toScreen } from './core/world.js';
import { partLabel, photoCard } from './core/ui2d.js';
import { preload, surface } from './core/library.js';
import { hash, smooth, lerp, V, clamp } from './core/snow.js';
import { people, libsFor } from './core/people.js';
import { act } from './core/motion.js';
import { outfit } from './core/outfit.js';
import { emitter } from './core/emit.js';

const YOU = 'wood-male-01';                                   // a desi-m avatar (people.js AVATARS['desi-m'])
const ACTS = ['shove'];
const MODELS = [`char-rb-${YOU}`, 'tex-plaster'];
const BLUE = '#2F6FDE', RUST = '#B4561E', P_YEL = '#F2D53C', MISA = '#2B1D17';
const PY = 0.32;                                              // the stone platform's top: the pillar's foot

// ---------- small builders ----------
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const mesh = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent?.add(o); return o; };
const blk = (x0, x1, y0, y1, z0, z1, m, parent) => { const o = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, parent); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return o; };
function canvasTex(w, h, draw, repeat, color = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(...repeat); return t; }
/** smooth value noise 0..1 on a w x h canvas (a few octaves); used as rust masks: alphaTest 1 - k shows a share k of it */
function noiseTex(seed, rep, cells = 8) {
  return canvasTex(256, 256, (x, w, h) => { const img = x.createImageData(w, h);
    const v = (cx, cy, n) => hash(((cx % n) + n) % n * 31.7 + (((cy % n) + n) % n) * 17.3 + seed * 5.1);
    const sn = (u, vv, n) => { const fx = u * n, fy = vv * n, ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy, sx = ax * ax * (3 - 2 * ax), sy = ay * ay * (3 - 2 * ay);
      return lerp(lerp(v(ix, iy, n), v(ix + 1, iy, n), sx), lerp(v(ix, iy + 1, n), v(ix + 1, iy + 1, n), sx), sy); };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, vv = j / h;
      const n = 0.55 * sn(u, vv, cells) + 0.3 * sn(u, vv, cells * 2) + 0.15 * sn(u, vv, cells * 4), c = Math.round(255 * clamp((n - 0.2) / 0.6)), k = (j * w + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = c; img.data[k + 3] = 255; }
    x.putImageData(img, 0, 0); }, rep, false);
}
const speckle = (base, dots, n, rep, size = 3) => canvasTex(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { x.fillStyle = dots[Math.floor(hash(i * 3.7) * dots.length)]; const s = 1 + hash(i * 1.3) * size; x.globalAlpha = 0.35 + 0.65 * hash(i * 4.1); x.fillRect(hash(i * 1.1) * w, hash(i * 2.3) * h, s, s); } x.globalAlpha = 1; }, rep);
/** a lathe from [y, r] profile points with r'(y, angle) for flutes; uv: u round, v up */
function lathe(prof, seg, rf = (y, a, r) => r) {
  const pos = [], uv = [], idx = [], n = prof.length, y1 = prof[n - 1][0];
  for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2, [y, r0] = prof[i], r = rf(y, a, r0);
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(j / seg, y / y1); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** a pointed (two-centred) arch as a closed path from the floor: half width h, springing at y0, arc centres c in from the middle */
function archPts(cx, h, y0, c, n = 14) {
  const R = h + c, top = Math.sqrt(R * R - c * c), aL = Math.atan2(top, -c), aR = Math.atan2(top, c), pts = [[cx - h, 0]];
  for (let i = 0; i <= n; i++) { const a = Math.PI + (aL - Math.PI) * (i / n); pts.push([cx + c + R * Math.cos(a), y0 + R * Math.sin(a)]); }   // left arc, centred right of the middle
  for (let i = 1; i <= n; i++) { const a = aR * (1 - i / n); pts.push([cx - c + R * Math.cos(a), y0 + R * Math.sin(a)]); }                   // right arc, centred left of the middle
  pts.push([cx + h, 0]); return pts;
}
/** rain as falling streaks in a box round a centre: a pure function of t */
function rainLines(n, box, color = '#C8D4E0') {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 6); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }); const o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 7;
  o.set = (t, k, c, len = 0.42, speed = 9.5) => { o.visible = k > 0.01; if (!o.visible) return; m.opacity = 0.18 + 0.32 * k; const [bx, by, bz] = box, cnt = Math.floor(n * clamp(k));
    for (let i = 0; i < n; i++) { const p = i * 6; if (i >= cnt) { pos.fill(0, p, p + 6); continue; }
      const x = c.x + (hash(i * 1.17) - 0.5) * bx, z = c.z + (hash(i * 2.31) - 0.5) * bz, ph = (t * speed / by + hash(i * 3.7)) % 1, y = c.y + by / 2 - ph * by, dx = 0.06;
      pos[p] = x; pos[p + 1] = y; pos[p + 2] = z; pos[p + 3] = x - dx; pos[p + 4] = y - len; pos[p + 5] = z; }
    g.attributes.position.needsUpdate = true; };
  return o;
}

export async function buildShots(script, E) {
  window.__modelsUsed = [...MODELS, 'hdri-sky-dusk', ...libsFor(ACTS)];
  await preload([...MODELS, ...libsFor(ACTS)]);
  const env = await E.environment('hdri-sky-dusk');
  const DUR = T.dur, w = (word, line) => Wd(word, line);
  const focal = E.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(21)));
  const t = {
    solah0: w('सोलह', 0), jang0: w('ज़ंग', 0), mon1: w('मॉनसून', 1), lal1: w('लाल', 1), loha2: w('लोहा', 2), bacha2: w('बचा', 2),
    paani3: w('पानी', 3), jang3: w('ज़ंग', 3), phool4: w('फूलकर', 4), jhad4: w('झड़ती', 4), khul4: w('खुलता', 4), khambe5: w('खंभे', 5),
    hath6: w('हथौड़े', 6), aaj6: w('आज', 6), dog6: w('दोगुना', 6), tezi8: w('तेज़ी', 8), niche9: w('नीचे', 9), patli9: w('पतली', 9), misa9: w('मिसावाइट', 9),
    dhoop10: w('धूप', 10), chak10: w('चक्कर', 10), kagaz11: w('काग़ज़', 11), dhaal12: w('ढाल', 12),
  };
  const B12 = L(12) + 1.05;                                   // the payoff's bead shot hands over to the pull-out of the courtyard

  // ======================= the courtyard (S) =======================
  const S = new THREE.Scene(); S.environment = env; S.fog = new THREE.Fog('#5A616B', 14, 110);
  const skyU = { uMix: { value: 0 }, uFlash: { value: 0 }, uT: { value: 0 }, uN: { value: noiseTex(7, [1, 1], 6) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uMix, uFlash, uT; uniform sampler2D uN; varying vec3 vD;
      void main(){ float h = clamp(vD.y, -0.1, 1.0); vec2 uv = vec2(atan(vD.x, vD.z) / 6.2832 + 0.5, h * 1.6);
        float c = texture2D(uN, uv * vec2(3.0, 1.2) + vec2(uT * 0.004, 0.0)).r * 0.65 + texture2D(uN, uv * vec2(7.0, 2.5) - vec2(uT * 0.007, 0.0)).r * 0.35;
        vec3 stormTop = vec3(0.10, 0.12, 0.16), stormHor = vec3(0.34, 0.37, 0.42);
        vec3 goldTop = vec3(0.26, 0.42, 0.66), goldHor = vec3(1.00, 0.70, 0.42);
        vec3 storm = mix(stormHor, stormTop, pow(max(h, 0.0), 0.6)) * (0.75 + 0.5 * c);
        vec3 gold = mix(goldHor, goldTop, pow(max(h, 0.0), 0.55)); gold = mix(gold, vec3(1.0, 0.86, 0.72), smoothstep(0.55, 0.85, c) * 0.55 * (1.0 - h));
        vec3 col = mix(storm, gold, uMix) + vec3(0.75, 0.8, 1.0) * uFlash * (0.4 + c);
        gl_FragColor = vec4(col, 1.0); }` }));
  sky.renderOrder = -10; S.add(sky);
  // the courtyard floor: grey-buff flagstones
  const flagT = canvasTex(1024, 1024, (x, W, H) => { x.fillStyle = '#4A4640'; x.fillRect(0, 0, W, H);
    let y = 0, r = 0; while (y < H) { const hh = 90 + hash(r * 7.7) * 110; let xx = -hash(r) * 120; let c = 0;
      while (xx < W) { const ww = 110 + hash(r * 13 + c * 3.1) * 190, s = hash(r * 5 + c * 9.3), g = 150 + Math.round(s * 45);
        x.fillStyle = `rgb(${g + 8},${g},${g - 14})`; x.fillRect(xx + 4, y + 4, ww - 8, hh - 8);
        for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${hash(k + c) > 0.5 ? '90,80,70' : '230,220,200'},0.12)`; x.fillRect(xx + hash(k * 3 + c) * ww, y + hash(k * 7 + r) * hh, 6, 4); }
        xx += ww; c++; } y += hh; r++; } }, [24, 24]);
  const groundM = mat('#FFFFFF', { map: flagT, roughness: 0.8 });
  const ground = mesh(new THREE.PlaneGeometry(240, 240), groundM, S); ground.rotation.x = -Math.PI / 2;
  // red-buff sandstone in courses, for the arch screen and the Minar's lower storeys
  const sandT = (tone) => canvasTex(512, 512, (x, W, H) => { x.fillStyle = '#5A3A2A'; x.fillRect(0, 0, W, H);
    for (let r = 0; r < 8; r++) { const off = (r % 2) * 40; for (let c = -1; c < 7; c++) { const s = hash(r * 11 + c * 3.3), [R, G, B] = tone;
      x.fillStyle = `rgb(${Math.round(R + s * 30)},${Math.round(G + s * 22)},${Math.round(B + s * 16)})`; x.fillRect(c * 80 + off + 2, r * 64 + 2, 76, 60);
      for (let k = 0; k < 18; k++) { x.fillStyle = `rgba(40,20,10,${0.08 + 0.1 * hash(k + r * 5 + c)})`; x.fillRect(c * 80 + off + hash(k * 3.1 + c) * 70, r * 64 + hash(k * 5.7 + r) * 56, 8, 3); } } } }, [0.25, 0.25]);
  const screenM = mat('#FFFFFF', { map: sandT([150, 92, 64]), roughness: 0.9 });
  const pierM = mat('#FFFFFF', { map: sandT([152, 132, 108]), roughness: 0.9 });
  // the ruined arch screen behind the pillar: a tall pointed central arch between two smaller ones, a broken top edge
  const outer = [[-13.5, -0.5], [13.5, -0.5], [13.5, 8.6], [12.4, 9.8], [10.6, 9.3], [9.3, 11.6], [8.0, 13.6], [6.6, 15.4], [4.2, 15.8], [0, 16.0], [-4.0, 15.7], [-6.2, 15.2], [-7.8, 13.0], [-9.6, 12.2], [-10.8, 9.6], [-12.6, 10.1], [-13.5, 8.9]];
  const shp = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [cx, h, y0, c] of [[0, 3.3, 8.2, 1.2], [-8.4, 1.8, 5.2, 0.6], [8.4, 1.8, 5.2, 0.6]]) shp.holes.push(new THREE.Path(archPts(cx, h, y0, c).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  const screen = mesh(new THREE.ExtrudeGeometry(shp, { depth: 2.4, bevelEnabled: false, curveSegments: 4 }), screenM, S); screen.position.set(0, 0, -13.4);
  for (const y of [4.6, 8.2]) for (const [x0, x1] of [[-13.5, -10.2], [-6.6, -3.3], [3.3, 6.6], [10.2, 13.5]]) blk(x0, x1, y, y + 0.32, -11.0, -10.8, screenM, S);   // carved string courses
  for (const [x0, x1] of [[-3.75, -3.3], [3.3, 3.75]]) blk(x0, x1, 0, 8.2, -11.0, -10.85, screenM, S);    // the arch's carved frame bands
  // colonnades both sides and a low back wall: foreground and depth
  for (const sx of [-1, 1]) { for (let z = -8; z <= 16; z += 2.6) blk(sx * 15 - 0.22, sx * 15 + 0.22, 0, 3.6, z - 0.22, z + 0.22, pierM, S);
    blk(sx * 15 - 1.6, sx * 15 + 1.6, 3.6, 4.0, -8.6, 16.6, pierM, S); blk(sx * 16.6 - 0.25, sx * 16.6 + 0.25, 0, 4.0, -8.6, 16.6, pierM, S); }
  blk(-30, -13.5, 0, 5.5, -12.5, -11.5, pierM, S); blk(13.5, 30, 0, 4.2, -12.5, -11.5, pierM, S);
  // trees beyond the walls
  const leafM = mat('#2E4A2A', { roughness: 0.95 });
  for (let i = 0; i < 14; i++) { const x = (hash(i * 3.3) - 0.5) * 70, z = -16 - hash(i * 5.1) * 30; if (Math.abs(x) < 6 && z > -24) continue;
    for (let k = 0; k < 4; k++) { const b = mesh(new THREE.IcosahedronGeometry(2.2 + hash(i * 7 + k) * 1.6, 1), leafM, S); b.position.set(x + (hash(i + k * 9) - 0.5) * 3, 6 + hash(i * 2 + k) * 3, z + (hash(i * 4 + k) - 0.5) * 3); } }
  // the Qutb Minar, far behind on the right: fluted storeys with balconies, red sandstone, marble above
  const minarG = lathe([[0, 7.15], [29.5, 5.0], [29.6, 4.9], [50.5, 3.6], [61.5, 3.0], [67.5, 2.3], [72.5, 1.6], [72.6, 0.01]], 72,
    (y, a, r) => r * (1 + (y < 50.5 ? (y < 29.5 ? 0.075 * Math.abs(Math.cos(a * 12)) : 0.06 * Math.max(0, Math.cos(a * 12))) : 0)));
  const minarCol = []; const mp = minarG.attributes.position; for (let i = 0; i < mp.count; i++) { const y = mp.getY(i), band = y > 50.5 && y < 61.5 ? (Math.floor(y / 1.6) % 2 ? [0.86, 0.83, 0.79] : [0.66, 0.4, 0.3]) : y > 61.5 ? [0.85, 0.82, 0.78] : [0.62 + 0.04 * Math.sin(y), 0.36, 0.25]; minarCol.push(...band); }
  minarG.setAttribute('color', new THREE.Float32BufferAttribute(minarCol, 3));
  const minar = new THREE.Group(); minar.position.set(22, 0, -64); S.add(minar);
  mesh(minarG, mat('#FFFFFF', { vertexColors: true, roughness: 0.85 }), minar);
  for (const y of [29.5, 50.5, 61.5, 67.5]) { const r = y < 30 ? 5.9 : y < 51 ? 4.5 : y < 62 ? 3.8 : 3.0; const b = mesh(new THREE.CylinderGeometry(r, r * 0.86, 1.0, 48), mat('#9C5A3E', { roughness: 0.9 }), minar); b.position.y = y; }
  // the round stone platform and the railing round the pillar
  const plinthM = mat('#9A938A', { roughness: 0.85, map: speckle('#A49C90', ['#6E675F', '#C9C1B4'], 900, [3, 1]) });
  mesh(new THREE.CylinderGeometry(1.35, 1.42, PY, 48), plinthM, S).position.y = PY / 2;
  const fenceM = mat('#3B2A22', { roughness: 0.55, metalness: 0.4 });
  const fence = new THREE.Group(); S.add(fence); const F = 2.1, bars = [];
  for (let s = 0; s < 4; s++) for (let k = 0; k < 34; k++) { const u = -F + (k / 34) * 2 * F; bars.push(s === 0 ? [u, F] : s === 1 ? [F, -u] : s === 2 ? [-u, -F] : [-F, u]); }
  const barI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 1.3, 0.022), fenceM, bars.length); const mm = new THREE.Matrix4();
  bars.forEach(([x, z], i) => barI.setMatrixAt(i, mm.makeTranslation(x, 0.65, z))); barI.castShadow = true; fence.add(barI);
  const tipI = new THREE.InstancedMesh(new THREE.ConeGeometry(0.03, 0.12, 6), fenceM, bars.length); bars.forEach(([x, z], i) => tipI.setMatrixAt(i, mm.makeTranslation(x, 1.36, z))); fence.add(tipI);
  for (const y of [0.12, 1.12, 1.24]) for (const [x0, x1, z0, z1] of [[-F, F, F - 0.02, F + 0.02], [-F, F, -F - 0.02, -F + 0.02], [F - 0.02, F + 0.02, -F, F], [-F - 0.02, -F + 0.02, -F, F]]) blk(x0, x1, y, y + 0.04, z0, z1, fenceM, fence);
  // the pillar: a shaft tapering from 0.42 m to 0.31 m, a fluted bell capital, rings, the abacus block
  const PROF = [[0, 0.212], [0.06, 0.21], [4.92, 0.156], [4.96, 0.176], [5.02, 0.176], [5.05, 0.16], [5.1, 0.172], [5.24, 0.212], [5.42, 0.25], [5.56, 0.262], [5.63, 0.242], [5.66, 0.2],
    [5.7, 0.2], [5.72, 0.172], [5.75, 0.19], [5.79, 0.19], [5.81, 0.168], [5.84, 0.2], [5.9, 0.2], [5.91, 0.001]];
  const pillarG = lathe(PROF, 64, (y, a, r) => (y > 5.1 && y < 5.63 ? r * (1 + 0.07 * Math.pow(Math.abs(Math.cos(a * 8)), 0.6) - 0.035) : r));
  const ironT = canvasTex(512, 1024, (x, W, H) => { x.fillStyle = '#3C2D26'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { const s = hash(i * 1.7); x.fillStyle = s > 0.6 ? 'rgba(96,58,38,0.22)' : s > 0.3 ? 'rgba(20,14,12,0.25)' : 'rgba(120,96,80,0.16)'; x.beginPath(); x.ellipse(hash(i * 2.9) * W, hash(i * 4.3) * H, 3 + hash(i * 5.1) * 18, 2 + hash(i * 6.7) * 10, 0, 0, 7); x.fill(); }
    const y0 = H * (1 - 1.75 / 5.91), y1 = H * (1 - 1.1 / 5.91), g = x.createLinearGradient(0, y0, 0, y1);   // the band polished by hands at chest height
    g.addColorStop(0, 'rgba(120,104,92,0)'); g.addColorStop(0.3, 'rgba(120,104,92,0.55)'); g.addColorStop(0.7, 'rgba(120,104,92,0.55)'); g.addColorStop(1, 'rgba(120,104,92,0)'); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0); });
  ironT.wrapT = THREE.ClampToEdgeWrapping; ironT.flipY = true;
  const ironM = mat('#FFFFFF', { map: ironT, roughness: 0.55, metalness: 0.35 });
  const steelM = mat('#A7ABAF', { roughness: 0.32, metalness: 0.85, map: speckle('#B9BCC0', ['#8E9296', '#D2D5D8'], 1400, [4, 8], 2) });
  const pillar = new THREE.Group(); pillar.position.y = PY; S.add(pillar);
  const pillarMesh = mesh(pillarG, ironM, pillar);
  const abacus = mesh(new THREE.BoxGeometry(0.44, 0.1, 0.44), ironM, pillar); abacus.position.y = 5.96; const post = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.16, 16), ironM, pillar); post.position.y = 6.09;
  // the rust of the first years (line 8): a shell revealed through a noise mask
  const rustNoise = noiseTex(3, [3, 6], 10);
  const rustColT = speckle('#9A4A1C', ['#C66A2A', '#6E3214', '#D88A44'], 2400, [3, 6], 4);
  const firstRustM = mat('#FFFFFF', { map: rustColT, roughness: 0.95, alphaMap: rustNoise, alphaTest: 0.999 });
  const shell = mesh(pillarG, firstRustM, pillar); shell.scale.set(1.012, 1.0, 1.012); shell.castShadow = false;
  // water running down the shaft in the rain
  const streakT = canvasTex(128, 512, (x, W, H) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { const xx = hash(i * 3.3) * W, y = hash(i * 5.9) * H, l = 30 + hash(i * 7.7) * 180; x.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * hash(i)})`; x.fillRect(xx, y, 1 + hash(i * 2.2) * 2, l); x.fillRect(xx, y - H, 1 + hash(i * 2.2) * 2, l); } }, [5, 1.5], false);
  const wetM = new THREE.MeshStandardMaterial({ color: '#D6E4EE', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.85, alphaMap: streakT, depthWrite: false });
  const wet = mesh(lathe(PROF.slice(0, 4), 48), wetM, pillar); wet.scale.set(1.02, 1, 1.02); wet.castShadow = false; wet.renderOrder = 5;
  // light
  const hemi = new THREE.HemisphereLight('#8FA2BE', '#3A3029', 0.6); S.add(hemi);
  const sun = new THREE.DirectionalLight('#FFE2B8', 2.5); sun.position.set(-18, 14, 16); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 18, bottom: -4, near: 1, far: 80 }); sun.shadow.bias = -0.0005; S.add(sun, sun.target);
  const bolt = new THREE.DirectionalLight('#DCE6FF', 0); bolt.position.set(6, 30, -30); S.add(bolt, bolt.target);
  const rainS = rainLines(5200, [26, 16, 26]); S.add(rainS);
  const splash = emitter(500, focal, { size: 0.02, color: '#E8F0F8', edge: '#9FB2C6', alpha: 0.5, salt: 3 }); S.add(splash);
  // lightning moments
  const flashes = [0.55, t.jang0 + 0.05, L(2) + 0.6];
  const flashAt = (tt) => flashes.reduce((a, f) => Math.max(a, tt >= f && tt < f + 0.45 ? Math.exp(-(tt - f) * 9) * (tt - f < 0.06 || (tt - f > 0.12 && tt - f < 0.2) ? 1 : 0.35) : 0), 0);
  // the courtyard's weather on one clock: rain 0..1, clear 0..1 (golden sky), years (line 8 time-lapse), flicker
  function weather(tt) {
    if (tt < L(7)) return { rain: 1, clear: 0 };
    if (tt < L(8)) return { rain: lerp(1, 0.35, smooth(L(7), Le(7), tt)), clear: 0.15 * smooth(L(7), Le(7), tt) };
    if (tt < L(9)) { const d = Math.sin((tt - L(8)) * 11); return { rain: d > 0.55 ? 0.8 : 0, clear: d > 0.55 ? 0.1 : 0.75, lapse: true }; }   // days and rains flick past
    if (tt < B12) { const d = Math.sin((tt - L(10)) * 9); return { rain: d > 0.3 ? 0.9 : 0, clear: d > 0.3 ? 0.1 : 0.85, lapse: true }; }
    return { rain: 0, clear: 1 };
  }
  function court(tt) {
    const wz = weather(tt), fl = tt < L(8) ? flashAt(tt) : 0;
    skyU.uMix.value = wz.clear; skyU.uFlash.value = fl; skyU.uT.value = tt;
    bolt.intensity = 9 * fl; hemi.intensity = lerp(0.55, 0.9, wz.clear) + 1.6 * fl; hemi.color.set(wz.clear > 0.5 ? '#B8C8E0' : '#8FA2BE');
    sun.intensity = lerp(0.35, 3.2, wz.clear); sun.color.set(wz.clear > 0.5 ? '#FFC98A' : '#C8D2E0');
    S.environmentIntensity = lerp(0.35, 0.8, wz.clear);
    S.fog.color.set(wz.clear > 0.5 ? '#E8B890' : '#5A616B'); S.fog.near = lerp(14, 60, wz.clear); S.fog.far = lerp(110, 420, wz.clear);
    groundM.roughness = lerp(0.18, 0.85, 1 - wz.rain); groundM.color.set(wz.rain > 0.3 ? '#8A8680' : '#FFFFFF');
    ironM.roughness = lerp(0.6, 0.18, wz.rain); ironM.color.set(wz.rain > 0.3 ? '#9A9A9A' : '#FFFFFF');
    wet.visible = wz.rain > 0.3; wetM.alphaMap.offset.y = -tt * 0.55;
    const cam = court.cam; const c = cam ? cam.position.clone().lerp(V(0, 3, 0), 0.5) : V(0, 3, 0); c.y = Math.max(5, c.y);
    rainS.set(tt, wz.rain, c);
    splash.set(tt, wz.rain > 0.3 ? 0.8 : 0, { uO: V(0, PY + 0.02, 0), uD: V(0, 1, 0), uSpeed: 0.6, uSpread: 0.9, uLife: 0.35, uRise: -5, uR0: 1.2 });
    // line 8: the pillar new and bright, rust creeping over it in its first years
    const lapse8 = tt >= L(8) && tt < L(9);
    pillarMesh.material = lapse8 ? steelM : ironM; abacus.material = post.material = pillarMesh.material;
    shell.visible = lapse8; firstRustM.alphaTest = clamp(1 - 0.92 * smooth(L(8) + 0.2, Le(8) + 0.1, tt), 0.02, 0.999);
  }

  // ======================= your gate at home (G) =======================
  const G = new THREE.Scene(); G.environment = env; G.environmentIntensity = 0.3; G.background = new THREE.Color('#2A3038'); G.fog = new THREE.Fog('#343B44', 8, 40);
  const plasterM = surface('tex-plaster', [3, 1.5], { color: '#D9CBAE' });
  const pathT = speckle('#7E7C78', ['#5E5C58', '#9A9893'], 2600, [6, 6], 3);
  const pathM = mat('#FFFFFF', { map: pathT, roughness: 0.25 }); const gGround = mesh(new THREE.PlaneGeometry(60, 60), pathM, G); gGround.rotation.x = -Math.PI / 2;
  blk(-9, -2.05, 0, 2.0, -0.12, 0.12, plasterM, G); blk(2.05, 9, 0, 2.0, -0.12, 0.12, plasterM, G);
  for (const sx of [-1, 1]) { blk(sx * 1.85 - 0.22, sx * 1.85 + 0.22, 0, 2.3, -0.22, 0.22, plasterM, G); blk(sx * 1.85 - 0.27, sx * 1.85 + 0.27, 2.3, 2.4, -0.27, 0.27, mat('#B9AD96'), G); }
  blk(-7, 7, 0, 6.5, -7.3, -7.0, plasterM, G);                                                       // the house behind the yard
  const winM = mat('#FFD49A', { emissive: '#FFB866', emissiveIntensity: 1.4 }); blk(-4.2, -2.4, 1.6, 3.0, -6.99, -6.95, winM, G); blk(2.0, 3.0, 0, 2.3, -6.99, -6.95, mat('#5A3B26'), G);
  const bulb = new THREE.PointLight('#FFC27A', 4, 9, 1.6); bulb.position.set(1.85, 2.6, 0.5); G.add(bulb);
  G.add(new THREE.HemisphereLight('#8796AE', '#2C2620', 0.7));
  const gKey = new THREE.DirectionalLight('#C9D4E2', 1.2); gKey.position.set(-6, 9, 8); gKey.castShadow = true; G.add(gKey, gKey.target);
  // the gate: two leaves of square tube with vertical bars and arrow tips, green paint over steel; a rust skin through a noise mask
  const paintM = mat('#2E6A3C', { roughness: 0.45, metalness: 0.3 });
  const gateRustM = mat('#FFFFFF', { map: rustColT, roughness: 1, alphaMap: noiseTex(11, [1, 1], 6), alphaTest: 0.999 });
  const leaves = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * 1.6, 0.06, 0); G.add(pivot); const leaf = new THREE.Group(); pivot.add(leaf); leaves.push(pivot);
    const part = (x0, x1, y0, y1, d = 0.04) => { const lo = -sx * x1, hi = -sx * x0; blk(Math.min(lo, hi), Math.max(lo, hi), y0, y1, -d / 2, d / 2, paintM, leaf);
      const r = blk(Math.min(lo, hi) - 0.003, Math.max(lo, hi) + 0.003, y0 - 0.003, y1 + 0.003, -d / 2 - 0.004, d / 2 + 0.004, gateRustM, leaf); r.castShadow = false; };
    part(0, 0.045, 0.05, 1.75); part(1.53, 1.58, 0.05, 1.75); part(0, 1.58, 0.05, 0.1); part(0, 1.58, 0.85, 0.9); part(0, 1.58, 1.62, 1.67);
    for (let k = 1; k < 13; k++) { const x = k * 0.12; part(x - 0.009, x + 0.009, 0.1, 1.86, 0.018); const tip = mesh(new THREE.ConeGeometry(0.025, 0.09, 4), paintM, leaf); tip.position.set(-sx * x, 1.9, 0); }
    for (const y of [0.25, 1.5]) { const h = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 10), mat('#3A3632', { metalness: 0.6, roughness: 0.5 }), pivot); h.position.set(0, y, 0); }
  }
  const flakes = emitter(260, focal, { size: 0.035, color: '#A4521F', edge: '#3E6B3F', alpha: 0.95, salt: 9 }); G.add(flakes);
  const rainG = rainLines(2600, [12, 8, 10]); G.add(rainG);
  const crowd = people(G, { style: 'real' });
  const you = crowd.add(YOU, { at: [0.6, 0.75], face: Math.PI, seed: 5 }); outfit(you, { torso: BLUE, legs: '#2B3240' });
  function gate(tt) {
    const k = smooth(L(1) - 0.1, t.lal1, tt); gateRustM.alphaTest = clamp(1 - 0.85 * k, 0.05, 0.999);
    paintM.color.set(tt > t.mon1 ? '#3B5A36' : '#2E6A3C');
    const push = smooth(t.lal1 - 0.5, t.lal1 + 0.2, tt), brk = smooth(t.lal1 + 0.15, t.lal1 + 0.5, tt);
    leaves[1].rotation.set(0, -0.32 * push, 0.075 * brk); leaves[0].rotation.set(0, -0.02, 0);
    flakes.set(tt, 0.25 + 0.75 * k, { uO: V(0, 1.2, 0), uD: V(0, -1, 0.2), uSpeed: 0.35, uSpread: 0.7, uLife: 1.4, uRise: -1.8, uR0: 1.3 });
    rainG.set(tt, 1, V(0, 3.5, 1));
    you.root.visible = tt >= t.mon1;
    if (you.root.visible) act(you, 'shove', tt, { place: { x: 0.75, z: 0.62, face: Math.PI, y: 0 }, speed: 1.1 });
  }

  // ======================= macro: one bar of your gate in section (MB) =======================
  const studio = (bg) => { const sc = new THREE.Scene(); sc.environment = env; sc.environmentIntensity = 0.35; sc.background = new THREE.Color(bg);
    sc.add(new THREE.HemisphereLight('#B9C6D8', '#1A1512', 0.9)); const k = new THREE.DirectionalLight('#FFFFFF', 2.4); k.position.set(-10, 22, 18); k.castShadow = true;
    Object.assign(k.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 1, far: 90 }); sc.add(k, k.target); const r = new THREE.DirectionalLight('#9FC8FF', 1.2); r.position.set(14, 6, -12); sc.add(r); return { sc, key: k, rim: r }; };
  const MB = studio('#0D1116');
  const capT = (base, lines) => canvasTex(512, 256, (x, W, H) => { x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,255,255,${0.04 + 0.06 * hash(i)})`; x.fillRect(hash(i * 1.9) * W, hash(i * 3.1) * H, 2 + hash(i) * 5, 1); }
    for (let i = 0; i < lines; i++) { x.strokeStyle = 'rgba(25,20,18,0.55)'; x.lineWidth = 1 + hash(i * 3) * 2; x.beginPath(); const y = hash(i * 7.1) * H; x.moveTo(0, y);
      for (let xx = 0; xx <= W; xx += 32) x.lineTo(xx, y + Math.sin(xx * 0.02 + i) * 6 + (hash(i + xx) - 0.5) * 3); x.stroke(); } });
  const barSide = mat('#8E9398', { roughness: 0.35, metalness: 0.85 }), barCap = mat('#FFFFFF', { map: capT('#7C8186', 0), roughness: 0.5, metalness: 0.5 });
  // the bar runs along z (a 8 x 8 square tube's solid stand-in, cut at z = +20 to show its end); rust skin round its last 8 units
  const BZ = 20, SKZ = 8;
  const bar = mesh(new THREE.BoxGeometry(1, 1, 40), [barSide, barSide, barSide, barSide, barCap, barSide], MB.sc);
  const eaten = (tt) => 1.3 * smooth(t.jhad4, t.khul4 - 0.1, tt);   // the steel the rust ate, off each side
  const rustCap = canvasTex(256, 128, (x, W, H) => { x.fillStyle = '#A9521C'; x.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { x.fillStyle = hash(i) > 0.5 ? 'rgba(60,24,8,0.7)' : 'rgba(220,140,70,0.5)'; x.beginPath(); x.arc(hash(i * 2.1) * W, hash(i * 3.7) * H, 1 + hash(i * 5.3) * 4, 0, 7); x.fill(); } });
  const flakeSide = mat('#9C4A1A', { roughness: 1, map: rustColT }), flakeCapM = mat('#FFFFFF', { map: rustCap, roughness: 1 });
  const skinB = []; for (let s = 0; s < 4; s++) for (let j = 0; j < 3; j++) { const f = mesh(new THREE.BoxGeometry(1, 1, SKZ), [flakeSide, flakeSide, flakeSide, flakeSide, flakeCapM, flakeSide], MB.sc); f.userData = { s, j, i: s * 3 + j }; skinB.push(f); }
  const newSkin = []; for (let s = 0; s < 4; s++) newSkin.push(mesh(new THREE.BoxGeometry(1, 1, SKZ), [flakeSide, flakeSide, flakeSide, flakeSide, flakeCapM, flakeSide], MB.sc));
  const dropM = new THREE.MeshStandardMaterial({ color: '#8FC4EE', roughness: 0.03, metalness: 0.15, transparent: true, opacity: 0.38, envMapIntensity: 3 });
  const drop = mesh(new THREE.SphereGeometry(1.5, 32, 16), dropM, MB.sc); drop.castShadow = false;
  const bloomT = canvasTex(256, 256, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(150,62,20,1)'); g.addColorStop(0.6, 'rgba(176,86,30,0.9)'); g.addColorStop(1, 'rgba(176,86,30,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 300; i++) { const a = hash(i) * 6.28, r = hash(i * 2.2) * W * 0.45; x.fillStyle = 'rgba(90,35,10,0.5)'; x.fillRect(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, 3, 3); } }, null);
  const bloom = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ map: bloomT, transparent: true, roughness: 1, depthWrite: false })); bloom.rotation.x = -Math.PI / 2; MB.sc.add(bloom);
  function barState(tt) {
    const half = 4 - eaten(tt); bar.scale.set(2 * half, 2 * half, 1); bar.position.set(0, -4, BZ - 20);
    const tDrop = t.paani3 - 0.25, fall = clamp((tt - (tDrop - 0.45)) / 0.45), dz = BZ - 5;
    drop.visible = tt < t.phool4; drop.position.set(0, lerp(11, 1.5, fall * fall), dz);
    const flat = smooth(tDrop, tDrop + 0.15, tt); drop.scale.set(1 + 0.25 * flat, 1 - 0.3 * flat, 1 + 0.25 * flat); if (flat > 0) drop.position.y = 1.5 * (1 - 0.3 * flat);
    const b = smooth(tDrop + 0.1, Le(3) + 0.2, tt); bloom.visible = b > 0.01 && tt < L(4) + 0.2; bloom.scale.setScalar(0.5 + 3.6 * b); bloom.position.set(0, 0.03, dz);
    // the rust skin round the end: appears (4), swells and cracks, falls off in flakes; new rust on the bared, smaller steel
    const grow = smooth(L(4) - 0.3, L(4) + 0.3, tt), swell = smooth(t.phool4, t.phool4 + 0.7, tt), th = 0.05 + 0.45 * grow + 0.9 * swell, H0 = 4, zc = BZ - SKZ / 2;
    skinB.forEach((f) => { const { s, j, i } = f.userData, go = clamp((tt - (t.jhad4 + 0.09 * i * (0.4 + hash(i)))) / 1.2), n = [[0, 1], [1, 0], [0, -1], [-1, 0]][s];
      const along = -H0 + (j + 0.5) * (2 * H0 / 3), crack = 0.18 * swell * (hash(i * 3.3) - 0.5);
      f.visible = grow > 0.02 && go < 1; const len = 2 * H0 / 3 - 0.12 * swell;
      f.scale.set(s % 2 ? th : len, s % 2 ? len : th, 1);
      const off = H0 + th / 2 + 0.15 * swell * hash(i * 7.7);
      f.position.set(n[0] * off + (s % 2 ? 0 : along) + n[0] * 3 * go, -4 + n[1] * off + (s % 2 ? along : 0) + n[1] * 2 * go - 11 * go * go, zc + 3 * go * hash(i * 4.4));
      f.rotation.set(go * (hash(i) - 0.5) * 3, 0, crack + go * (hash(i * 6.1) - 0.5) * 5); });
    const nr = smooth(t.khul4 + 0.2, Le(4) + 0.4, tt), nt = 0.05 + 0.3 * nr;
    newSkin.forEach((f, s) => { const n = [[0, 1], [1, 0], [0, -1], [-1, 0]][s]; f.visible = nr > 0.01; const len = 2 * half + 2 * nt;
      f.scale.set(s % 2 ? nt : len, s % 2 ? len : nt, 1); f.position.set(n[0] * (half + nt / 2), -4 + n[1] * (half + nt / 2), zc); });
  }

  // ======================= macro: the pillar's skin in section (MS) =======================
  const MS = studio('#0E0F13');
  const XL = -30, XR = 8;                                     // the layers' extent; the paper slides in right of XR
  const ironCap = mat('#FFFFFF', { map: capT('#5E6166', 14), roughness: 0.55, metalness: 0.5 }), ironSide = mat('#4A4D52', { roughness: 0.4, metalness: 0.8 });
  const skin = mesh(new THREE.BoxGeometry(70, 14, 12), [ironSide, ironSide, ironSide, ironSide, ironCap, ironSide], MS.sc); skin.position.set(-5, -7, 0);
  const NS = 150, specks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 12, 8), mat(P_YEL, { emissive: P_YEL, emissiveIntensity: 0.6, roughness: 0.4 }), NS); MS.sc.add(specks);
  const SP = Array.from({ length: NS }, (_, i) => ({ x: XL + hash(i * 1.3) * (XR - XL + 8), y: -0.6 - hash(i * 2.9) * 12, z: 6.0 + hash(i * 5.3) * 0.04 }));
  const layer = (color, o = {}) => { const m = mat(color, o); const g = mesh(new THREE.BoxGeometry(1, 1, 12), m, MS.sc); g.castShadow = false; return g; };
  const phos = layer('#D8CFB2', { roughness: 0.25 });
  const misa = layer(MISA, { roughness: 0.18, metalness: 0.2 });
  const poreT = canvasTex(512, 64, (x, W, H) => { x.clearRect(0, 0, W, H); for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(150,110,80,0.9)'; x.beginPath(); x.ellipse(hash(i * 2.3) * W, hash(i * 4.1) * H, 2 + hash(i) * 4, 1.5 + hash(i * 3) * 2, 0, 0, 7); x.fill(); } }, null);
  const poreM = new THREE.MeshBasicMaterial({ map: poreT, transparent: true, depthWrite: false }); const pores = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), poreM); pores.renderOrder = 6; MS.sc.add(pores);
  const outerRust = []; for (let i = 0; i < 8; i++) { const f = mesh(new THREE.BoxGeometry(3.4, 1, 12), [flakeSide, flakeSide, flakeSide, flakeSide, flakeCapM, flakeSide], MS.sc); f.userData.i = i; outerRust.push(f); }
  const film = mesh(new THREE.BoxGeometry(XR - XL + 2, 0.6, 12.2), new THREE.MeshStandardMaterial({ color: '#7FB8E8', transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false }), MS.sc); film.castShadow = false;
  const paper = mesh(new THREE.BoxGeometry(12, 1, 0.8), mat('#F4F1E8', { roughness: 0.9 }), MS.sc);
  const bead = mesh(new THREE.SphereGeometry(1.1, 32, 16), dropM, MS.sc); bead.castShadow = false;
  const TH = { C: 0.35, B: 0.95, A: 1.7 };                     // drawn thicknesses: phosphate, misawite, outer rust (enlarged; the real film is about 0.05 mm)
  function skinState(tt) {
    const seal = smooth(t.patli9 - 0.3, t.misa9 + 0.1, tt), gather = smooth(L(9), t.patli9, tt), tight = tt >= L(10) ? smooth(L(10), t.chak10 + 0.4, tt) : 0;
    const xEdge = lerp(XL, XR, seal), C = TH.C * seal, B = TH.B * (0.9 + 0.1 * (1 - tight));
    phos.visible = misa.visible = seal > 0.01;
    phos.scale.set(xEdge - XL, Math.max(0.01, C), 1); phos.position.set((XL + xEdge) / 2, C / 2, 0);
    misa.scale.set(xEdge - XL, Math.max(0.01, B * Math.min(1, seal * 1.4)), 1); misa.position.set((XL + xEdge) / 2, C + misa.scale.y / 2, 0);
    pores.visible = seal > 0.01 && tight < 0.98; poreM.opacity = 0.85 * (1 - tight); pores.scale.set(xEdge - XL, misa.scale.y * 0.9, 1); pores.position.set((XL + xEdge) / 2, misa.position.y, 6.02);
    const top = seal > 0.01 ? C + misa.scale.y : 0;
    outerRust.forEach((f) => { const i = f.userData.i, h = TH.A * (0.75 + 0.5 * hash(i * 3.1)); f.scale.y = h; f.position.set(XL + 1.7 + i * 3.45, top + h / 2, 0); f.rotation.z = (hash(i * 7.3) - 0.5) * 0.04; });
    specks.count = NS; const m4 = new THREE.Matrix4();
    SP.forEach((p, i) => { const near = 1 - smooth(0, 6, -p.y), k = gather * (0.35 + 0.65 * near), x = p.x; const y = lerp(p.y, -0.25 - 0.15 * hash(i), k * (x < xEdge + 3 ? 1 : 0.4));
      m4.makeTranslation(x, y, p.z); specks.setMatrixAt(i, m4); }); specks.instanceMatrix.needsUpdate = true;
    const wetK = tt >= L(10) && tt < t.chak10 + 0.3 ? Math.max(0, Math.sin((tt - L(10)) * 7)) : 0;
    film.visible = wetK > 0.05; film.scale.y = 0.2 + 0.8 * wetK; film.position.set((XL + XR) / 2, top + TH.A + 0.3 * film.scale.y, 0);
    MS.key.color.set(wetK > 0.05 ? '#9FC0FF' : '#FFE0B0'); MS.key.intensity = 2.4 + (tt >= L(10) && tt < t.chak10 + 0.3 ? 0.8 * (1 - wetK) : 0);
    const pk = smooth(L(11) - 0.1, t.kagaz11, tt); paper.visible = pk > 0.01 && tt < L(12); const thick = 2 * (TH.C + TH.B);   // paper ~0.1 mm against the film's ~0.05 mm
    paper.scale.y = thick; paper.position.set(lerp(48, XR + 6.6, pk), thick / 2, 5.6);
    const bt = clamp((tt - L(12)) / 1.0); bead.visible = tt >= L(12) - 0.2 && tt < B12; const yTop = top + TH.A + 1.0;
    bead.position.set(-6 - 7 * Math.max(0, bt - 0.4) ** 1.5, bt < 0.25 ? lerp(yTop + 4.5, yTop, (bt / 0.25) ** 2) : yTop + 0.9 * Math.abs(Math.sin((bt - 0.25) * 9)) * Math.exp(-(bt - 0.25) * 5), 0);
    bead.scale.set(1, bt > 0.24 && bt < 0.3 ? 0.7 : 1, 1);
  }

  // ======================= reconstruction: forging the pillar (FG) =======================
  const FG = new THREE.Scene(); FG.environment = env; FG.environmentIntensity = 0.12; FG.background = new THREE.Color('#07080A'); FG.fog = new THREE.Fog('#07080A', 4, 14);
  const earth = mesh(new THREE.PlaneGeometry(30, 30), mat('#FFFFFF', { map: speckle('#2A2420', ['#3A322B', '#191512', '#4A3F35'], 3000, [6, 6], 3), roughness: 1 }), FG); earth.rotation.x = -Math.PI / 2;
  const stoneM = mat('#6A645C', { roughness: 0.95 }); for (const x of [-0.4, 1.4]) blk(x - 0.25, x + 0.25, 0, 0.42, -0.35, 0.35, stoneM, FG);
  const hotT = noiseTex(21, [2, 1], 8);
  const hotM = mat('#5A2A10', { emissive: '#FF6A14', emissiveIntensity: 2.2, emissiveMap: hotT, roughness: 0.6 });
  const xrayM = new THREE.MeshStandardMaterial({ color: '#1C4A66', emissive: '#2FA8FF', emissiveIntensity: 0.45, transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.2 });
  const shaft = mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.6, 40), hotM, FG); shaft.rotation.z = Math.PI / 2; shaft.position.set(0.7, 0.62, 0);
  const lumps = []; for (let i = 0; i < 4; i++) { const l = mesh(new THREE.IcosahedronGeometry(0.2, 1), hotM, FG); lumps.push(l); }
  const strikes = []; for (let s = L(6) - 0.05 + 0.25; s < t.aaj6 + 0.05; s += 0.42) strikes.push(s);
  const hammer = new THREE.Group(); FG.add(hammer); const hamM = mat('#2E2E30', { metalness: 0.8, roughness: 0.4 });
  const head = mesh(new THREE.BoxGeometry(0.13, 0.13, 0.3), hamM, hammer); head.position.set(0, -1.05, 0); head.rotation.x = Math.PI / 2;
  const handle = mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.05, 10), mat('#6B4A2E'), hammer); handle.position.y = -0.52;
  const sparks = emitter(500, focal, { size: 0.03, color: '#FFE2A0', edge: '#FF7A10', alpha: 0.95, salt: 4 }); FG.add(sparks);
  const glow = new THREE.PointLight('#FF7A2A', 6, 6, 1.6); glow.position.set(-0.3, 1.0, 0.6); FG.add(glow);
  FG.add(new THREE.HemisphereLight('#3A4A60', '#120C08', 0.35));
  const NP = 90, pIn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6), mat(P_YEL, { emissive: P_YEL, emissiveIntensity: 1.4 }), NP); FG.add(pIn);
  for (let i = 0; i < NP; i++) { const a = hash(i * 3.1) * 6.28, r = Math.sqrt(hash(i * 5.7)) * 0.18; pIn.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-1.2 + hash(i * 1.9) * 3.2, 0.62 + Math.sin(a) * r, Math.cos(a) * r)); }
  function forge(tt) {
    const xr = smooth(t.dog6 - 0.3, t.dog6 + 0.2, tt) > 0.5; shaft.material = xr ? xrayM : hotM; pIn.visible = xr;
    let last = -1, k = 0; strikes.forEach((s, i) => { if (tt >= s) { last = s; k = i; } });
    lumps.forEach((l, i) => { l.material = shaft.material; const join = strikes[i * 2] ?? 99, j = smooth(join - 0.35, join, tt), x = -0.78 - 0.33 * i;
      l.position.set(lerp(-1.5, x, j), lerp(0.25, 0.62, j), lerp(0.9 + 0.25 * i, 0, j)); l.scale.set(lerp(1, 0.95, j), lerp(1, 0.95, j) * (tt > join ? 0.92 : 1), lerp(1, 1.0, j)); l.visible = true; });
    const tgt = V(-0.78 - 0.33 * Math.min(3, Math.floor(k / 2)), 0.78, 0), nxt = strikes.find((s) => s > tt), dN = nxt == null ? 9 : nxt - tt, dP = last < 0 ? 9 : tt - last;
    const swing = dN < 0.17 ? 1.1 * (dN / 0.17) ** 2 : dP < 0.25 ? 1.1 * smooth(0, 0.25, dP) : 1.1;   // falls onto the strike, rises after it
    hammer.visible = tt < t.dog6; hammer.position.set(tgt.x + 0.05, tgt.y + 1.12, 0.3); hammer.rotation.set(swing, 0, 0.1);
    sparks.set(tt, last >= 0 && tt - last < 0.6 && !xr ? 1 : 0, { uO: tgt, uBurst: Math.max(0, last), uRadial: 1, uSpeed: 2.6, uLife: 0.55, uRise: -6, uSpread: 0.6 });
    glow.intensity = (xr ? 1.5 : 6) + (last >= 0 ? 14 * Math.exp(-(tt - last) * 14) : 0); hotM.emissiveIntensity = 2.0 + 0.3 * Math.sin(tt * 13);
  }

  // ---------- sound ----------
  const cues = []; const cue = (time, type, o = {}) => cues.push({ t: +Math.max(0, time).toFixed(3), type, ...o });
  cue(0, 'storm', { dur: L(3) - 0.1, gain: 0.55 }); flashes.forEach((f, i) => cue(f + 0.05, 'rumble', { gain: i ? 0.55 : 0.7 }));
  cue(L(1) + 0.2, 'drip', { gain: 0.3 }); cue(t.mon1, 'metalcreak', { dur: 1.2, gain: 0.35 }); cue(t.lal1 + 0.2, 'clank', { gain: 0.6 }); cue(t.lal1 + 0.35, 'scrape', { gain: 0.5 });
  cue(t.paani3 - 0.2, 'drip', { gain: 0.6 }); cue(t.jang3, 'sizzle', { dur: Le(3) - t.jang3, gain: 0.15 });
  cue(t.phool4, 'crack', { gain: 0.45 }); for (let k = 0; k < 4; k++) cue(t.jhad4 + 0.1 + k * 0.22, 'crumble', { gain: 0.3 });
  cue(L(5) - 0.08, 'whoosh', { gain: 0.5 }); cue(L(5), 'storm', { dur: L(6) - L(5), gain: 0.4 });
  strikes.forEach((s, i) => cue(s, i % 2 ? 'clank' : 'rivet', { gain: 0.6 })); cue(L(6), 'flame', { dur: Le(6) - L(6), gain: 0.35 }); cue(t.dog6 - 0.1, 'riser', { dur: 0.8, gain: 0.25 });
  cue(L(7), 'storm', { dur: Le(7) - L(7) + 0.2, gain: 0.3, lp: 2500 });
  cue(L(8), 'wind', { dur: Le(8) - L(8), gain: 0.25 }); cue(L(8) + 0.2, 'whoosh', { gain: 0.25 });
  cue(t.patli9, 'riser', { dur: t.misa9 - t.patli9 + 0.2, gain: 0.25 }); cue(t.misa9 + 0.05, 'snick', { gain: 0.4 });
  for (let k = 0; k < 4; k++) cue(L(10) + k * 0.9 + 0.1, 'drip', { gain: 0.35 }); cue(t.chak10, 'wind', { dur: Le(10) - t.chak10 + 0.3, gain: 0.3 });
  cue(t.kagaz11 - 0.3, 'slide', { gain: 0.4 });
  cue(L(12) - 0.45, 'silence', { dur: 0.45, fade: 0.05 }); cue(L(12) + 0.25, 'drip', { gain: 0.6 }); cue(B12, 'subdrop', { gain: 0.35 }); cue(B12, 'wind', { dur: DUR - B12, gain: 0.18 });

  // ---------- shots ----------
  const LOOK = (o = {}) => ({ tone: 'neutral', ao: 0, aperture: 0, bloom: 0.2, bloomThreshold: 0.9, exposure: 1.05, vignette: 0.24, warm: 0.0, ...o });
  const shots = [];
  const shot = (a, id, scene, keys, o = {}) => { const cam = rail(keys, { shake: o.shake, near: o.near ?? 0.03, far: o.far ?? 900 });
    shots.push({ at: a, id, note: o.note || id, scene, cam, dip: o.dip ?? true, whoosh: o.whoosh ?? false, cues: a === 0 ? cues : [],
      update(lt, tt) { court.cam = cam; cam.go(tt); (o.state || (() => {}))(tt); const look = LOOK(o.look ? o.look(tt) : {}); look.blur = cam.blur(tt, 0.7); return look; },
      overlay: (ctx, lt, d, tt) => { if (!window.__cleanThumb) o.overlay?.(ctx, cam, tt); } }); };
  const P = (x, y, z) => [x, y, z], K = (time, p, l, fov = 40, ease, roll) => [time, { p, l, fov, ease, roll }];
  const inOut = (a, b, tt, f = 0.3) => smooth(a - f, a + 0.1, tt) * (1 - smooth(b - 0.2, b + 0.05, tt));
  const readout = (ctx, s, k, color = '#FFFFFF', bg = 'rgba(12,14,18,0.78)', y = 300) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = k; ctx.font = '800 54px Inter'; const wd = ctx.measureText(s).width + 76;
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(540 - wd / 2, y - 50, wd, 100, 50); ctx.fill(); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 540, y + 2); ctx.restore(); };
  const tag = (ctx, s) => { ctx.save(); ctx.font = '800 30px Inter'; const wd = ctx.measureText(s).width + 36; ctx.fillStyle = 'rgba(10,12,16,0.72)'; ctx.beginPath(); ctx.roundRect(40, 40, wd, 52, 26); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle'; ctx.fillText(s, 58, 67); ctx.restore(); };
  const photo = await new Promise((res) => { const p = (script.photos || [])[0]; if (!p?.file) return res(null); const im = new Image(); im.onload = () => res({ im, note: p.note }); im.onerror = () => res(null); im.src = `data/photos/${p.file}`; });
  const hand = (k) => () => k;
  const storm = (tt) => ({ exposure: 1.0 + 0.5 * flashAt(tt), vignette: 0.3 });

  // 0 · hook: low at the pillar's foot in the storm, crane up the wet shaft; cut wide and low as lightning lights the arch
  shot(0, 'hook', S, [K(0, P(2.5, 0.75, 3.3), P(0, 3.3, 0), 50), K(t.solah0 - 0.02, P(1.5, 2.6, 2.2), P(0, 4.9, 0), 44),
    K(t.solah0, P(3.0, 0.8, 8.2), P(0, 4.6, -2), 46, 'cut'), K(Le(0) + 0.2, P(2.2, 0.9, 6.0), P(0, 4.4, -2), 44)],
    { state: court, shake: hand(0.01), dip: false, look: storm, note: 'hook: the pillar in the monsoon storm' });
  // 1 · your gate in the rain: track along the wall as the rust spreads in a time-lapse; cut close as you push and the hinge gives
  shot(L(1) - 0.05, 'gate', G, [K(L(1) - 0.05, P(-4.5, 1.5, 4.2), P(-0.5, 1.0, 0), 42), K(t.mon1 - 0.02, P(-2.4, 1.3, 3.3), P(0.3, 1.0, 0), 40),
    K(t.mon1, P(3.6, 1.55, 4.3), P(0.7, 1.0, 0), 42, 'cut'), K(Le(1) + 0.25, P(3.0, 1.2, 3.6), P(0.9, 0.8, 0), 40)],
    { state: gate, shake: hand(0.012), note: 'your gate rusts in one monsoon; the hinge gives' });
  // 2 · orbit the pillar in the rain and pull back; the real photograph slides in
  shot(L(2) - 0.05, 'orbit', S, [K(L(2) - 0.05, P(3.4, 1.9, 2.6), P(0, 3.0, 0), 44), K(Le(2) + 0.2, P(-3.6, 2.4, 5.6), P(0, 3.4, 0), 46)],
    { state: court, look: storm, note: 'six tonnes: how did it survive? (real photo)',
      overlay: (ctx, cam, tt) => photoCard(ctx, photo?.im, inOut(t.loha2 - 0.1, Le(2) + 0.15, tt, 0.25), smooth(L(2), Le(2), tt), 'असली लौह स्तंभ · क़ुतुब परिसर, दिल्ली', photo?.note) });
  // 3 · one bar of your gate, macro from above: a raindrop lands and rust blooms from under it
  shot(L(3) - 0.05, 'drop', MB.sc, [K(L(3) - 0.05, P(-8, 15, 34), P(0, 0, 14), 34), K(Le(3) + 0.25, P(-3, 9, 26), P(0, 0, 15), 32)],
    { state: barState, near: 0.1, far: 400, note: 'water and air on bare steel: rust' });
  // 4 · the bar in section: the rust swells, cracks, falls off in flakes; the steel under it is eaten and rusts again
  shot(L(4) - 0.05, 'flake', MB.sc, [K(L(4) - 0.05, P(-10, 3, 60), P(0, -4.5, 18), 32), K(Le(4) + 0.3, P(9, 0.5, 57), P(0, -5, 18), 32)],
    { state: barState, near: 0.1, far: 400, dip: false, note: 'the rust flakes off; new steel bared' });
  // 5 · whip from the colonnade back to the pillar, dark and whole in the rain; push in on its foot
  shot(L(5) - 0.05, 'whip', S, [K(L(5) - 0.05, P(4.5, 1.6, 6.5), P(14, 2.0, 4), 46), K(L(5) + 0.35, P(4.2, 1.6, 6.2), P(0, 2.2, 0), 44, 'in'),
    K(Le(5) + 0.2, P(1.3, 0.95, 2.4), P(0, 1.2, 0), 40)], { state: court, look: storm, note: 'but this iron was made differently' });
  // 6 · reconstruction: hot lumps hammered onto the shaft, sparks; then x-ray: phosphorus specks all through the iron
  shot(L(6) - 0.05, 'forge', FG, [K(L(6) - 0.05, P(-1.6, 1.3, 2.2), P(-0.6, 0.7, 0), 38), K(t.dog6, P(-0.2, 1.6, 2.4), P(-0.3, 0.7, 0), 38), K(Le(6) + 0.25, P(1.2, 1.9, 2.2), P(0.1, 0.65, 0), 40)],
    { state: forge, near: 0.05, far: 60, note: 'forged by hammer; more phosphorus',
      overlay: (ctx) => tag(ctx, '3D पुनर्निर्माण · गुप्त काल') });
  // 7 · crane up the pillar past its bell capital as the rain thins
  shot(L(7) - 0.05, 'capital', S, [K(L(7) - 0.05, P(1.9, 1.6, 2.4), P(0, 2.6, 0), 42), K(Le(7) + 0.25, P(1.25, 6.3, 1.7), P(0, 5.75, 0), 40)],
    { state: court, note: 'your oldest piece of iron?' });
  // 8 · reconstruction: the pillar new and bright; days and rains flick past and rust creeps over it
  shot(L(8) - 0.05, 'firstyears', S, [K(L(8) - 0.05, P(-4.2, 2.4, 5.2), P(0, 2.8, 0), 42), K(Le(8) + 0.2, P(-1.9, 2.0, 2.8), P(0, 2.4, 0), 40)],
    { state: court, note: 'it rusted fast at first', overlay: (ctx) => tag(ctx, '3D पुनर्निर्माण · शुरू के साल') });
  // 9 · the skin in section: phosphorus gathers at the line under the rust and a thin dark layer seals it (one label)
  shot(L(9) - 0.05, 'seal', MS.sc, [K(L(9) - 0.05, P(-16, 3.5, 24), P(-12, 0.2, 0), 32), K(t.misa9, P(-6, 2.2, 15), P(-4, 0.9, 0), 30), K(Le(9) + 0.2, P(-3, 2.6, 13.5), P(-2, 1.1, 0), 30)],
    { state: skinState, near: 0.1, far: 400, note: 'misawite: the layer under the rust',
      overlay: (ctx, cam, tt) => partLabel(ctx, toScreen(cam, V(-3, TH.C + 0.5, 6)), 'Misawite (δ-FeOOH)', '#4A3226', inOut(t.misa9, Le(9) + 0.15, tt, 0.15), { dy: -260 }) });
  // 10 · wet and dry, again and again: the layer packs tight; cut out to the courtyard flicking between rain and sun
  shot(L(10) - 0.05, 'cycles', MS.sc, [K(L(10) - 0.05, P(-14, 2.6, 15), P(-12, 1.4, 0), 30), K(t.chak10, P(-4, 2.8, 15), P(-3, 1.4, 0), 30)],
    { state: skinState, near: 0.1, far: 400, dip: false, note: 'wet, dry: tighter each time' });
  shot(t.chak10, 'lapse', S, [K(t.chak10, P(-7, 2.6, 10), P(0, 3.4, -2), 46), K(Le(10) + 0.2, P(-3.5, 2.4, 9.6), P(0, 3.4, -2), 46)],
    { state: court, note: 'the courtyard: rain, sun, rain' });
  // 11 · a sheet of paper slides in edge-on beside the layer: the layer is thinner
  shot(L(11) - 0.05, 'paper', MS.sc, [K(L(11) - 0.05, P(5.5, 1.4, 22), P(6.8, 1.3, 0), 30), K(Le(11) + 0.2, P(8.3, 1.3, 25), P(8.3, 1.3, 0), 30)],
    { state: skinState, near: 0.1, far: 400, note: 'thinner than paper after 1600 years',
      overlay: (ctx, cam, tt) => readout(ctx, 'परत ≈ 0.05 mm · काग़ज़ ≈ 0.1 mm', inOut(t.kagaz11, Le(11) + 0.1, tt), '#FFFFFF', 'rgba(20,16,14,0.82)') });
  // 12 · payoff: a drop beads off the sealed skin; then pull out from the pillar's surface to the whole pillar in golden sun
  shot(L(12) - 0.05, 'bead', MS.sc, [K(L(12) - 0.05, P(-2.5, 5.2, 17), P(-6.5, 3.4, 0), 30), K(B12, P(-3.5, 4.8, 15.5), P(-7.5, 3.4, 0), 30)],
    { state: skinState, near: 0.1, far: 400, note: 'payoff: the rust is its shield' });
  shot(B12, 'reveal', S, [K(B12, P(0.32, 1.7, 0.42), P(0, 1.7, 0), 34), K(Le(12) + 0.3, P(3.6, 2.6, 8.0), P(0, 3.2, -1), 44, 'out')],
    { state: court, look: () => ({ exposure: 1.08, warm: 0.06 }), note: 'the whole pillar in golden sun' });
  // 13 · crane high over the courtyard and orbit; the Minar behind; the end card
  shot(Le(12) + 0.3, 'end', S, [K(Le(12) + 0.3, P(3.6, 2.6, 8.0), P(0, 3.2, -1), 44), K(DUR, P(-7.5, 15, 16), P(2, 5, -10), 48, 'out')],
    { state: court, dip: false, look: () => ({ exposure: 1.08, warm: 0.06 }), note: 'end card' });

  // thumbnails show the clean picture
  const iv = setInterval(() => { if (!window.OP?.thumbFrame || OP.thumbFrame.wrapped) return; const f = OP.thumbFrame;
    OP.thumbFrame = async (...a) => { window.__cleanThumb = true; try { return await f(...a); } finally { window.__cleanThumb = false; } }; OP.thumbFrame.wrapped = true; clearInterval(iv); }, 20);
  return shots;
}
