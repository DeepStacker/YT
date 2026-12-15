// Cheyenne Mountain: the globe, the maps, the operations rooms and the real pictures (2026-12-01). Scene types:
//   sky   { view, on }        the globe (NASA Blue Marble) with tracks, radar, missiles, orbits, the pulse, Santa; and two
//                             small sets: the above-ground command building (hq) and a schematic Colorado Springs map (peterson)
//   ops   { era: 1955|1966|1980, view, on, big }   the 1955 CONAD room with its glass plotting board and red phone; the
//                             1960s combat operations center with its map wall and consoles; a 46-cent chip
//   photo { file, label, note, archive, card }       a real photo full frame (or a framed card for a small one)
//   film  { clip, kicker }                           frames of public-domain archive film (data/broll/<clip>/)
import * as THREE from 'three';
import { W, H } from './stage.js';
import { PHOTOS } from './scenes3d.js';
import { aiDraw } from './aiclip.js';
import { people } from './people.js';
import { act } from './motion.js';
import { outfit } from './outfit.js';
import { clamp, lerp, ease, smooth, V, hash, COL, steel, paint, glow, camera, path, shake, project, pill, label, bigNumber, tag, kicker, particles } from './bunker-kit.js';

let E_ = null, EARTH = null;
export const useRoomsEngine = (E, earth) => { E_ = E; EARTH = earth; };
const LOOK = { ao: 0, aperture: 0, exposure: 1.0, bloom: 0.25, bloomThreshold: 0.8, vignette: 0.14, grain: 0.012 };
const R = 100;
/** a point on the globe (lon, lat in degrees) at radius r */
export function ll(lon, lat, r = R) { const ph = (lon + 180) * Math.PI / 180, th = (90 - lat) * Math.PI / 180; return V(-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th)); }
/** a great-circle arc from a to b (lon, lat), lifted by apex h at the middle; returns a curve */
function arc(a, b, h = 4, r = R) { const A = ll(a[0], a[1]).normalize(), B = ll(b[0], b[1]).normalize(), pts = [];
  for (let i = 0; i <= 64; i++) { const u = i / 64, q = new THREE.Vector3().copy(A).lerp(B, u).normalize(); pts.push(q.multiplyScalar(r + Math.sin(Math.PI * u) * h)); } return new THREE.CatmullRomCurve3(pts); }
const PLACES = { cheyenne: [-104.85, 38.74], washington: [-77.04, 38.9], ottawa: [-75.7, 45.42], pole: [0, 89.5], moscow: [37.6, 55.75], siberia: [100, 64], denver: [-104.99, 39.74] };
const CITIES = [[-74, 40.7], [-118.2, 34], [-87.6, 41.9], [-95.4, 29.8], [-112, 33.4], [-75.2, 40], [-98.5, 29.4], [-117.2, 32.7], [-96.8, 32.8], [-122.4, 37.8], [-122.3, 47.6], [-104.99, 39.74], [-71.06, 42.36], [-84.4, 33.75], [-80.2, 25.8], [-93.3, 45],
  [-90.2, 38.6], [-79.4, 43.7], [-73.6, 45.5], [-123.1, 49.3], [-114.1, 51], [-113.5, 53.5], [-97.1, 49.9], [-75.7, 45.4], [-77, 38.9], [-86.8, 36.2], [-90, 35.1], [-81.7, 41.5], [-83, 42.3], [-111.9, 40.8], [-115.1, 36.2], [-106.6, 35.1], [-94.6, 39.1], [-97.5, 35.5], [-104.8, 38.8], [-76.6, 39.3], [-77.4, 37.5], [-80.8, 35.2], [-82.5, 27.9], [-122.7, 45.5]];
function globe(scene, { night = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: EARTH, roughness: 0.9, metalness: 0, color: night ? '#8A96B8' : '#FFFFFF' });
  const g = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), m); scene.add(g);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(R * 1.025, 96, 64), new THREE.MeshBasicMaterial({ color: '#7FB8FF', transparent: true, opacity: night ? 0.08 : 0.14, side: THREE.BackSide, blending: THREE.AdditiveBlending })); scene.add(atm);
  const sun = new THREE.DirectionalLight('#FFFFFF', night ? 0.9 : 3.2); sun.position.copy(ll(-80, 30, 600)); scene.add(sun); scene.add(new THREE.AmbientLight('#8FA6C8', night ? 0.25 : 0.35));
  const stars = particles(1500, { color: '#FFFFFF', size: 1.2, opacity: 0.8 }); const sp = stars.geometry.attributes.position; for (let i = 0; i < 1500; i++) { const d = V(hash(i) - 0.5, hash(i * 2) - 0.5, hash(i * 3) - 0.5).normalize().multiplyScalar(2500); sp.setXYZ(i, d.x, d.y, d.z); } scene.add(stars);
  scene.background = new THREE.Color('#05070C'); return g;
}
/** a glowing marker dot on the globe */
function dot(scene, lonlat, color, s = 1.4) { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), glow(color, 2)); m.position.copy(ll(lonlat[0], lonlat[1], R + 0.4)); scene.add(m); return m; }
/** a tube along part of a curve (u0..u1), rebuilt each frame */
function trail(scene, color, r = 0.45) { const m = new THREE.Mesh(new THREE.BufferGeometry(), glow(color, 2.2)); scene.add(m); return { m, set(curve, u0, u1) { m.geometry.dispose(); if (u1 - u0 < 0.004) { m.visible = false; return; } m.visible = true;
  const pts = []; for (let i = 0; i <= 40; i++) pts.push(curve.getPointAt(lerp(u0, u1, i / 40))); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 8, false); } }; }

// ---------- sky ----------
const SKY_CAM = { watch: [[0, ll(-60, 35, 360), ll(-100, 45, 0)], [1, ll(-95, 45, 330), ll(-100, 45, 0)]], threat: [[0, ll(-40, 80, 380), ll(-60, 70, 0)], [1, ll(-80, 75, 360), ll(-80, 65, 0)]],
  missile: [[0, ll(-60, 75, 420), ll(-40, 65, 0)], [1, ll(-40, 70, 470), ll(-30, 60, 0)]], blind: [[0, ll(-100, 40, 300), ll(-100, 42, 0)], [1, ll(-100, 40, 290), ll(-100, 42, 0)]],
  radar: [[0, ll(-150, 70, 330), ll(-110, 65, 0)], [1, ll(-80, 70, 330), ll(-110, 65, 0)]], missiles: [[0, ll(-100, 45, 300), ll(-100, 50, 0)], [1, ll(-100, 45, 380), ll(-100, 50, 0)]],
  orbit: [[0, ll(-110, 30, 420), ll(-100, 40, 0)], [1, ll(-70, 30, 420), ll(-100, 40, 0)]], warn: [[0, ll(-95, 40, 250), ll(-90, 42, 0)], [1, ll(-92, 40, 300), ll(-90, 42, 0)]],
  modern: [[0, ll(-110, 38, 300), ll(-97, 40, 0)], [1, ll(-85, 38, 300), ll(-97, 40, 0)]], emp0: [[0, ll(-97, 30, 340), ll(-97, 40, 0)], [1, ll(-97, 32, 310), ll(-97, 40, 0)]],
  emp: [[0, ll(-97, 32, 310), ll(-97, 40, 0)], [1, ll(-97, 30, 400), ll(-97, 40, 0)]], emp2: [[0, ll(-110, 30, 360), ll(-97, 40, 0)], [1, ll(-85, 30, 360), ll(-97, 40, 0)]],
  admiral: [[0, ll(-104, 36, 260), ll(-104.8, 38.7, 0)], [1, ll(-104, 37, 220), ll(-104.8, 38.7, 0)]], santa: [[0, ll(-90, 70, 380), ll(-95, 60, 0)], [1, ll(-100, 60, 360), ll(-100, 55, 0)]],
  santa2: [[0, ll(-100, 55, 300), ll(-100, 48, 0)], [1, ll(-100, 50, 460), ll(-100, 45, 0)]] };
export function sky(p, at) {
  const v = p.view;
  if (v === 'hq') return hqSet(p, at);
  if (v === 'peterson' || v === 'peterson2') return mapSet(p, at);
  const scene = new THREE.Scene(), night = /^emp|admiral/.test(v); globe(scene, { night });
  const cam = camera(30, 1, 6000), K = SKY_CAM[v] || SKY_CAM.watch, keys = K.map(([k, pos, tgt]) => [k, pos.toArray(), tgt.toArray()]);
  const onT = p.on ? at(p.on) : 1.0, home = dot(scene, PLACES.cheyenne, COL.force, 1.6);
  const things = {};
  if (v === 'watch' || v === 'threat') { things.b = [[60, 66], [90, 70], [120, 68]].map(([lo, la], i) => ({ c: arc([lo, la], [-95 - i * 8, 48 + i * 2], 3), tr: trail(scene, COL.hot, 0.35), pl: dot(scene, [lo, la], COL.hot, 1.0) })); }
  if (v === 'watch' || v === 'missile') { things.m = { c: arc([75, 55], [-100, 40], 38), tr: trail(scene, COL.hot, 0.5), pl: dot(scene, [75, 55], '#FFFFFF', 1.2) }; }
  if (v === 'watch' || v === 'orbit') { const n = v === 'orbit' ? 3000 : 400; things.sat = particles(n, { color: '#EAF4FF', size: v === 'orbit' ? 1.0 : 1.8, opacity: 0.95, additive: true }); scene.add(things.sat);
    things.orb = [...Array(n)].map((_, i) => ({ r: R + 6 + hash(i) * (hash(i * 7) > 0.85 ? 60 : 18), inc: (hash(i * 3) - 0.5) * Math.PI, raan: hash(i * 5) * Math.PI * 2, ph: hash(i * 9) * Math.PI * 2, w: 0.12 + hash(i * 11) * 0.1 })); }
  if (v === 'radar') { things.fans = [...Array(9)].map((_, i) => { const lo = -162 + i * 12.5, la = 69 + Math.sin(i) * 1.5, f = new THREE.Mesh(new THREE.CircleGeometry(9, 32, -0.7, 1.4), new THREE.MeshBasicMaterial({ color: '#53F28F', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      const P = ll(lo, la, R + 0.3); f.position.copy(P); f.lookAt(P.clone().multiplyScalar(2)); f.rotateZ(Math.PI / 2); scene.add(f); dot(scene, [lo, la], '#53F28F', 0.8); return f; });
    things.b = [{ c: arc([90, 72], [-110, 60], 3), tr: trail(scene, COL.hot, 0.35), pl: dot(scene, [90, 72], COL.hot, 1.0) }]; }
  if (v === 'missiles') { things.satm = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 1.2), steel('#D8DDE2', 0.3)); things.satm.position.copy(ll(-100, 20, 175)); scene.add(things.satm);
    const pan = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 2.4), glow('#2A4C9A', 0.6)); things.satm.add(pan); things.m = { c: arc([75, 55], [-100, 40], 38), tr: trail(scene, COL.hot, 0.5), pl: dot(scene, [75, 55], '#FFFFFF', 1.2) };
    things.beam = trail(scene, COL.signal, 0.25); }
  if (v === 'warn') { things.w = [PLACES.washington, PLACES.ottawa].map((to) => ({ c: arc(PLACES.cheyenne, to, 4), tr: trail(scene, COL.signal, 0.35), d: dot(scene, to, COL.signal, 1.2) })); }
  if (v === 'blind' || v === 'modern') { const st = [[-120, 49], [-95, 49], [-70, 46], [-123, 40], [-80, 32], [-97, 27], [-150, 61], [-135, 69], [-110, 68], [-85, 70], [-65, 64], [-117, 33]];
    things.st = st.map((s) => ({ d: dot(scene, s, '#53F28F', 0.9), c: arc(s, PLACES.cheyenne, 1.5), tr: trail(scene, '#53F28F', 0.2) })); }
  if (v === 'modern') { things.air = particles(600, { color: COL.force, size: 1.1, opacity: 0.9, additive: true }); scene.add(things.air); things.st.forEach((s) => { s.d.visible = false; }); }
  if (/^emp|admiral/.test(v)) { things.city = CITIES.map((c) => dot(scene, c, '#FFD9A0', 0.75)); things.burst = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), glow('#FFFFFF', 4)); things.burst.position.copy(ll(-97, 39, R + 12)); scene.add(things.burst);
    things.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 8, 160), glow(COL.signal, 2.5)); scene.add(things.ring); }
  if (v === 'santa' || v === 'santa2') { things.s = { c: arc([-60, 88], [-100, 40], 5), tr: trail(scene, '#FF5A4A', 0.35) }; things.sleigh = sleigh(); scene.add(things.sleigh); }
  home.visible = !['santa', 'santa2', 'orbit'].includes(v);
  return { scene, cam,
    overlay: (ctx, lt) => {
      tag(ctx, v === 'santa' || v === 'santa2' ? 'ILLUSTRATION' : '3D ILLUSTRATION');
      const P = (lonlat, r = R) => project(ll(lonlat[0], lonlat[1], r), cam);
      if (v === 'watch') { const ws = [['MISSILES', 1.0], ['BOMBERS', 1.9], ['SATELLITES', 2.9]]; ws.forEach(([s, t0], i) => pill(ctx, s, W * (0.28 + i * 0.22), 220, 36, [COL.hot, COL.hot, '#EAF4FF'][i], i === 2 ? COL.ink : '#FFFFFF', clamp((lt - t0) / 0.3))); }
      if (v !== 'watch' && home.visible && v !== 'radar') label(ctx, 'CHEYENNE MOUNTAIN', P(PLACES.cheyenne), clamp((lt - 0.4) / 0.4), { dx: -180, dy: 150, size: 28 });
      if (v === 'threat') pill(ctx, 'OVER THE NORTH POLE', W / 2, 220, 36, COL.hot, '#FFFFFF', clamp((lt - 1) / 0.4));
      if (v === 'missile') pill(ctx, 'UNDER AN HOUR', W / 2, 220, 40, COL.hot, '#FFFFFF', clamp((lt - 1.5) / 0.4));
      if (v === 'radar') pill(ctx, 'ARCTIC RADAR LINE', W / 2, 220, 36, '#53F28F', COL.ink, clamp((lt - 0.6) / 0.4));
      if (v === 'orbit') pill(ctx, 'THOUSANDS OF OBJECTS IN ORBIT', W / 2, 220, 36, '#EAF4FF', COL.ink, clamp((lt - 0.8) / 0.4));
      if (v === 'warn') { label(ctx, 'WASHINGTON', P(PLACES.washington), clamp((lt - 1.2) / 0.4), { dx: 160, dy: 100, size: 28, color: COL.signal }); label(ctx, 'OTTAWA', P(PLACES.ottawa), clamp((lt - 1.8) / 0.4), { dx: 150, dy: -120, size: 28, color: COL.signal }); }
      if (v === 'blind') pill(ctx, 'ONE HIT = BLIND', W / 2, 220, 40, COL.hot, '#FFFFFF', clamp((lt - onT - 0.4) / 0.4));
      if (v === 'emp') pill(ctx, 'ELECTRIC PULSE', W / 2, 220, 40, COL.signal, COL.ink, clamp((lt - onT) / 0.4));
      if (v === 'admiral') label(ctx, 'UNHARMED', P(PLACES.cheyenne), clamp((lt - 1.2) / 0.4), { dx: 200, dy: -140, color: COL.green });
      if (v === 'santa' || v === 'santa2') { const sp = project(things.sleigh.position, cam); if (sp[2]) label(ctx, "SANTA'S SLEIGH", sp, clamp((lt - 0.8) / 0.4), { dx: 200, dy: -120, color: '#FF5A4A', fg: '#FFFFFF', size: 30 }); }
    },
    update(lt, t, d) {
      const k = clamp(lt / Math.max(d, 1)), dist = path(cam, keys, k);
      for (const [i, b] of (things.b || []).entries()) { const t0 = v === 'watch' ? 1.9 : 0.5 + i * 0.4, u = clamp((lt - t0) / 3.5); b.tr.set(b.c, Math.max(0, u - 0.35), u); b.pl.position.copy(b.c.getPointAt(u)); b.pl.visible = lt > t0; }
      if (things.m) { const t0 = v === 'watch' ? 1.0 : 0.6, u = clamp((lt - t0) / 3.2); things.m.tr.set(things.m.c, Math.max(0, u - 0.5), u); things.m.pl.position.copy(things.m.c.getPointAt(u)); things.m.pl.visible = lt > t0; }
      if (things.beam && things.m) { const u = clamp((lt - 0.6) / 3.2); if (u > 0.05) { const a = things.satm.position.clone(), b = things.m.c.getPointAt(Math.min(0.12, u)); things.beam.set(new THREE.LineCurve3(a, b), 0, 1); things.beam.m.visible = lt > 1.0; } else things.beam.m.visible = false; }
      if (things.sat) { const pa = things.sat.geometry.attributes.position, sh = v === 'watch' ? smooth(2.8, 3.4, lt) : 1; things.orb.forEach((o, i) => { const a = o.ph + t * o.w, x = Math.cos(a) * o.r, y = Math.sin(a) * o.r, P = V(x, 0, y).applyAxisAngle(V(1, 0, 0), o.inc).applyAxisAngle(V(0, 1, 0), o.raan); pa.setXYZ(i, P.x, P.y * sh + (1 - sh) * 9999, P.z); }); pa.needsUpdate = true; }
      if (things.fans) things.fans.forEach((f, i) => { f.material.opacity = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 3 - i * 0.7)); });
      if (things.w) things.w.forEach((w, i) => { const u = clamp((lt - 0.6 - i * 0.6) / 1.2); w.tr.set(w.c, 0, u); });
      if (things.st) things.st.forEach((s, i) => { const u = clamp((lt - 0.2 - i * 0.08) / 1.0), dead = v === 'blind' ? smooth(onT + 0.2 + i * 0.12, onT + 0.5 + i * 0.12, lt) : 0; s.tr.set(s.c, 0, u * (1 - dead)); s.d.material.emissiveIntensity = 2 * (1 - dead); s.tr.m.visible = v === 'blind' && u * (1 - dead) > 0.01; });
      if (v === 'blind') { home.material.emissive.set(lt > onT ? COL.hot : COL.force); home.scale.setScalar(1 + 3 * Math.exp(-Math.max(0, lt - onT) * 3) * (lt > onT ? 1 : 0)); }
      if (things.air) { const pa = things.air.geometry.attributes.position; for (let i = 0; i < 600; i++) { const a = [-125 + hash(i) * 55, 26 + hash(i * 2) * 22], b = [-125 + hash(i * 3) * 55, 26 + hash(i * 4) * 22], u = (t * 0.03 + hash(i * 5)) % 1, P = ll(lerp(a[0], b[0], u), lerp(a[1], b[1], u), R + 1.5); pa.setXYZ(i, P.x, P.y, P.z); } pa.needsUpdate = true; }
      if (things.ring) { const t0 = v === 'emp' ? onT : v === 'emp2' ? -0.6 : v === 'admiral' ? -3 : 99, u = clamp((lt - t0) / 2.2), ang = u * 0.45, c = ll(-97, 39, 1).normalize();
        things.ring.visible = lt > t0 && u < 1; things.ring.position.copy(c.clone().multiplyScalar(R * Math.cos(ang) + 0.5)); things.ring.scale.setScalar(Math.max(0.01, R * Math.sin(ang))); things.ring.lookAt(c.clone().multiplyScalar(500)); things.ring.material.emissiveIntensity = 2.5 * (1 - u);
        things.burst.visible = v === 'emp0' || (v === 'emp' && lt < onT + 0.6); things.burst.material.emissiveIntensity = v === 'emp0' ? 2 + 2 * Math.sin(t * 4) : 6;
        things.city.forEach((cd, i) => { const ccc = ll(CITIES[i][0], CITIES[i][1], 1).normalize(), hit = Math.acos(clamp(ccc.dot(c), -1, 1)) < ang; const isHome = Math.abs(CITIES[i][0] + 104.8) < 0.3; cd.material.emissiveIntensity = isHome && v === 'admiral' ? 3 : hit ? (v === 'emp2' || v === 'admiral' ? 0.2 + 1.5 * (hash(Math.floor(t * 12) + i) > 0.6 ? 1 : 0) : 0.4) : 2; });
        home.material.emissive.set(COL.green); home.material.emissiveIntensity = v === 'admiral' ? 2.5 + Math.sin(t * 4) : 2; }
      if (things.s) { const u = clamp((lt - 0.3) / Math.max(1.5, d - 0.6)) * (v === 'santa2' ? 0.6 : 1) + (v === 'santa2' ? 0.4 : 0); things.s.tr.set(things.s.c, Math.max(0, u - 0.3), u); things.sleigh.position.copy(things.s.c.getPointAt(Math.min(1, u))); things.sleigh.lookAt(things.s.c.getPointAt(Math.min(1, u + 0.01))); }
      return { ...LOOK, focus: dist, bloom: night ? 0.45 : 0.25 };
    } };
}
/** a small red sleigh glyph (box body, gold runners) with a soft glow, for the globe */
function sleigh() { const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 1.4), glow('#D8342C', 1.2)); const run = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.15, 0.15), glow('#FFD23F', 1.6));
  run.position.y = -0.7; const run2 = run.clone(); run.position.z = 0.6; run2.position.z = -0.6; g.add(body, run, run2); const halo = new THREE.PointLight('#FF6A50', 600, 40, 1.6); g.add(halo); g.scale.setScalar(1.4); return g; }
/** the above-ground 1950s command building on the plain (hq) */
function hqSet(p, at) {
  const scene = new THREE.Scene(); scene.environment = E_.envs?.['hdri-sky-clear'] || E_.envMap; scene.background = scene.environment; scene.backgroundIntensity = 1.4;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), paint('#8A8A62', 1)); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
  const sun = new THREE.DirectionalLight('#FFF1DC', 3.2); sun.position.set(-60, 90, 70); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 400 }); scene.add(sun);
  const bld = new THREE.Mesh(new THREE.BoxGeometry(34, 8, 18), paint('#C9C3B8', 0.9)); bld.position.y = 4; bld.castShadow = bld.receiveShadow = true; scene.add(bld);
  const roofM = paint('#8C877E', 0.9), roof = new THREE.Mesh(new THREE.BoxGeometry(35, 0.6, 19), roofM); roof.position.y = 8.3; scene.add(roof);
  for (let i = 0; i < 8; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 0.1), paint('#3C4A55', 0.3)); w.position.set(-14 + i * 4, 5, 9.05); scene.add(w); }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 6, 10), steel('#8E979F')); mast.position.set(10, 11.6, 0); scene.add(mast);
  const dish = new THREE.Mesh(new THREE.BoxGeometry(7, 2.4, 0.3), steel('#C9CED3', 0.4)); dish.position.set(10, 14.6, 0); scene.add(dish);
  const cars = [...Array(5)].map((_, i) => { const c = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 1.9), paint(['#2F4E6E', '#6E2F2F', '#2F2F2F', '#D9D3C4', '#4E6E3A'][i], 0.5)); c.position.set(-16 + i * 6, 0.7, 16); c.castShadow = true; scene.add(c); return c; }); void cars;
  const town = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), paint('#D8D3CA', 0.8), 300), m = new THREE.Matrix4(); for (let i = 0; i < 300; i++) { const h = 4 + hash(i) * 10; m.compose(V(-500 + hash(i * 2) * 1000, h / 2, -200 - hash(i * 3) * 600), new THREE.Quaternion(), V(10 + hash(i * 4) * 10, h, 10)); town.setMatrixAt(i, m); } scene.add(town);
  const cam = camera(32, 0.5, 5000), keys = [[0, [70, 18, 80], [0, 6, 0], 32], [1, [52, 14, 60], [0, 6, 0], 32]];
  return { scene, cam, overlay: (ctx, lt) => { tag(ctx); label(ctx, 'COMMAND CENTER, ABOVE GROUND', project(V(0, 9, 0), cam), clamp((lt - 0.8) / 0.4), { dx: 140, dy: -170 }); },
    update(lt, t, d) { const dist = path(cam, keys, clamp(lt / Math.max(1, d))); dish.rotation.y = t * 1.2; return { ...LOOK, ao: 0.4, aoRadius: 2, focus: dist }; } };
}
/** a schematic map of Colorado Springs: the mountain, the city grid, Peterson base out on the plain (peterson, peterson2) */
let MAPTEX = null;
function mapSet(p, at) {
  if (!MAPTEX) { const c = document.createElement('canvas'); c.width = 2048; c.height = 1280; const x = c.getContext('2d');
    x.fillStyle = '#C9C7A8'; x.fillRect(0, 0, 2048, 1280); const g = x.createLinearGradient(0, 0, 700, 0); g.addColorStop(0, '#5E6B48'); g.addColorStop(1, 'rgba(94,107,72,0)'); x.fillStyle = g; x.fillRect(0, 0, 900, 1280);
    x.strokeStyle = 'rgba(120,112,98,0.35)'; x.lineWidth = 3; for (let i = 600; i < 2048; i += 60) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1280); x.stroke(); } for (let j = 0; j < 1280; j += 60) { x.beginPath(); x.moveTo(600, j); x.lineTo(2048, j); x.stroke(); }
    x.strokeStyle = '#E9E2C8'; x.lineWidth = 12; x.beginPath(); x.moveTo(1050, 0); x.lineTo(1000, 1280); x.stroke();
    MAPTEX = new THREE.CanvasTexture(c); MAPTEX.colorSpace = THREE.SRGBColorSpace; MAPTEX.anisotropy = 8; }
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1A1D22');
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(200, 125), new THREE.MeshStandardMaterial({ map: MAPTEX, roughness: 1 })); plane.rotation.x = -Math.PI / 2; plane.receiveShadow = true; scene.add(plane);
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#555555', 1.4)); const sun = new THREE.DirectionalLight('#FFFFFF', 1.6); sun.position.set(-40, 80, 40); scene.add(sun);
  const mtn = new THREE.Mesh(new THREE.ConeGeometry(14, 10, 6), paint('#6E5E52', 0.9)); mtn.position.set(-62, 5, 20); mtn.castShadow = true; scene.add(mtn);
  const base = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 9), paint('#5E6670', 0.6)); base.position.set(48, 0.3, -18); scene.add(base);
  const line = new THREE.Mesh(new THREE.BufferGeometry(), glow(COL.force, 2)); scene.add(line);
  const cv = new THREE.CatmullRomCurve3([V(-62, 3, 20), V(-10, 6, 6), V(48, 2, -18)]);
  const cam = camera(34, 0.5, 2000), keys = p.view === 'peterson' ? [[0, [-20, 120, 140], [-5, 0, 0], 34], [1, [-10, 95, 115], [-5, 0, 0], 34]] : [[0, [-10, 95, 115], [-5, 0, 0], 34], [1, [10, 80, 100], [10, 0, 0], 34]];
  return { scene, cam,
    overlay: (ctx, lt) => { tag(ctx, 'MAP ILLUSTRATION'); label(ctx, 'CHEYENNE MOUNTAIN', project(V(-62, 10, 20), cam), clamp((lt - 0.3) / 0.4), { dx: -60, dy: -150, size: 30 }); label(ctx, 'PETERSON BASE', project(V(48, 1, -18), cam), clamp((lt - (p.view === 'peterson' ? 1.6 : 0.3)) / 0.4), { dx: 80, dy: -150, size: 30 }); pill(ctx, 'COLORADO SPRINGS', W / 2, 820, 30, 'rgba(8,10,14,0.8)', '#FFFFFF', clamp((lt - 0.6) / 0.4)); },
    update(lt, t, d) { const dist = path(cam, keys, clamp(lt / Math.max(1, d))); const u = p.view === 'peterson' ? clamp((lt - 0.8) / 2.2) : 1; line.geometry.dispose(); if (u > 0.01) { const pts = []; for (let i = 0; i <= 30; i++) pts.push(cv.getPointAt(u * i / 30)); line.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.8, 8, false); } return { ...LOOK, focus: dist }; } };
}

// ---------- ops: the rooms ----------
let LAND = null;
/** North America from the Blue Marble as a land mask (coasts traced), drawn into a canvas in the style asked */
function landMap(style) {
  const w = 1600, h = 1000, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (!LAND) { const im = EARTH.image, sx = (-170 + 180) / 360 * im.width, ex = (-45 + 180) / 360 * im.width, sy = (90 - 85) / 180 * im.height, ey = (90 - 12) / 180 * im.height;
    const t = document.createElement('canvas'); t.width = w; t.height = h; const tx = t.getContext('2d'); tx.drawImage(im, sx, sy, ex - sx, ey - sy, 0, 0, w, h); const d = tx.getImageData(0, 0, w, h).data;
    LAND = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; LAND[i] = b > r * 1.15 && b > g * 1.0 && b < 140 ? 0 : 1; } }
  const id = x.createImageData(w, h), o = id.data, S = style === 'glass' ? { land: [255, 255, 255, 26], sea: [0, 0, 0, 0], edge: [250, 250, 245, 255] } : { land: [16, 52, 34, 255], sea: [6, 16, 22, 255], edge: [90, 255, 150, 255] };
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { const i = y * w + xx, l = LAND[i], nb = (dx, dy) => { const X = xx + dx, Y = y + dy; return X >= 0 && X < w && Y >= 0 && Y < h && !LAND[Y * w + X]; }, e = l && (nb(-1, 0) || nb(1, 0) || nb(0, -1) || nb(0, 1) || nb(-2, 0) || nb(2, 0) || nb(0, -2) || nb(0, 2));
    const col = e ? S.edge : l ? S.land : S.sea; o.set(col, i * 4); }
  x.putImageData(id, 0, 0);
  x.strokeStyle = style === 'glass' ? 'rgba(255,255,255,0.18)' : 'rgba(90,255,150,0.18)'; x.lineWidth = 2; for (let i = 0; i < w; i += 80) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j < h; j += 80) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
  return c;
}
/** map coordinates (lon, lat) to the land map canvas */
const mapXY = (lon, lat) => [(lon + 170) / 125 * 1600, (85 - lat) / 73 * 1000];
/** a red 1950s desk telephone (body, rotary dial, handset on its cradle); .handset for ringing */
function redPhone() {
  const g = new THREE.Group(), red = new THREE.MeshPhysicalMaterial({ color: '#B3201A', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.22), red); body.position.y = 0.05; const top = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.06, 24), red); top.position.y = 0.12; top.rotation.x = 0.0;
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.012, 32), paint('#EDE6D6', 0.4)); dial.rotation.x = Math.PI / 2 - 0.5; dial.position.set(0, 0.08, 0.1);
  const hs = new THREE.Group(), grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.18, 6, 12), red); grip.rotation.z = Math.PI / 2; const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), red); e1.scale.set(1, 0.7, 1); e1.position.x = -0.1; const e2 = e1.clone(); e2.position.x = 0.1; hs.add(grip, e1, e2); hs.position.y = 0.17;
  g.add(body, top, dial, hs); g.handset = hs; g.traverse((m) => { if (m.isMesh) m.castShadow = true; }); return g;
}
export function ops(p, at) {
  const v = p.view, era = p.era || 1966;
  if (v === 'chip') return chipSet(p, at);
  if (v === 'digits') return digitsSet(p, at);
  if (v === 'wire') return wireSet(p, at);
  const scene = new THREE.Scene(); scene.environment = E_.envMap; scene.environmentIntensity = 0.5; scene.background = new THREE.Color('#14171C');
  const old = era === 1955, wallC = old ? '#8E9A88' : '#6F7880';
  const room = new THREE.Mesh(new THREE.BoxGeometry(old ? 16 : 26, old ? 4.2 : 6, old ? 12 : 18), paint(wallC, 0.85)); room.material.side = THREE.BackSide; room.position.y = old ? 2.1 : 3; room.receiveShadow = true; scene.add(room);
  const floorM = paint(old ? '#6B5B4A' : '#3E4247', 0.7), fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), floorM); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; fl.receiveShadow = true; scene.add(fl);
  scene.add(new THREE.HemisphereLight('#FFF4E2', '#4A4540', 0.8));
  const lamps = [...Array(old ? 3 : 4)].map((_, i) => { const l = new THREE.PointLight(old ? '#FFE2B0' : '#E8F0FF', old ? 30 : 60, 20, 1.4); l.position.set(-5 + i * (old ? 5 : 4), old ? 3.8 : 5.6, 0); l.castShadow = i === 1; scene.add(l); return l; }); void lamps;
  // the map: a glass plotting board (1955) or a lit wall screen (1966/1980)
  const mc = landMap(old ? 'glass' : 'screen'), mx = mc.getContext('2d'), base = mx.getImageData(0, 0, mc.width, mc.height), mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace; mt.anisotropy = 8;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(old ? 6.4 : 12, old ? 4 : 7.5), old ? new THREE.MeshPhysicalMaterial({ map: mt, transparent: true, roughness: 0.05, transmission: 0, opacity: 1, color: '#FFFFFF', emissive: '#FFFFFF', emissiveMap: mt, emissiveIntensity: 0.3 })
    : new THREE.MeshBasicMaterial({ map: mt })); board.position.set(0, old ? 2.3 : 3.4, old ? -4.2 : -8.6); scene.add(board);
  if (old) { const glass = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.2), new THREE.MeshPhysicalMaterial({ color: '#BFD8E8', transparent: true, opacity: 0.14, roughness: 0.05 })); glass.position.copy(board.position).add(V(0, 0, -0.02)); scene.add(glass);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.15, 0.2), steel('#5E6670', 0.4)); frame.position.set(0, 0.25, -4.2); scene.add(frame); }
  // desks, phones, consoles
  const desk = new THREE.Mesh(new THREE.BoxGeometry(old ? 2.4 : 3, 0.75, 1), paint(old ? '#5A4636' : '#9BA3AB', 0.6)); desk.geometry.translate(0, 0.375, 0); desk.position.set(old ? 1.6 : 0, 0, old ? 1.2 : 2); desk.castShadow = desk.receiveShadow = true; scene.add(desk);
  const phone = redPhone(); phone.position.set(old ? 1.9 : 0.6, 0.76, old ? 1.15 : 2); phone.rotation.y = -0.4; scene.add(phone);
  const extraPhones = old ? [0, 1, 2, 3].map((i) => { const ph = redPhone(); ph.children.forEach((m) => { if (m.material?.color) m.material = m.material.clone(); }); ph.children.forEach((m) => { if (m.material?.color) m.material.color.set('#202226'); }); ph.position.set(-4.5 + i * 0.9, 0.76, 1.6); scene.add(ph); return ph; }) : [];
  if (old) { const d2 = new THREE.Mesh(new THREE.BoxGeometry(5, 0.75, 0.9), paint('#5A4636', 0.6)); d2.geometry.translate(0, 0.375, 0); d2.position.set(-3.2, 0, 1.6); scene.add(d2); }
  const consoles = old ? [] : [...Array(10)].map((_, i) => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 0.9), paint('#8F99A3', 0.55)); b.position.y = 0.55; const scr = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), glow('#57FF9A', 0.9)); scr.position.set(0, 0.95, 0.46); scr.rotation.x = -0.35;
    g.add(b, scr); g.scr = scr; g.position.set(-7 + (i % 5) * 3.5, 0, -3 + Math.floor(i / 5) * 2.6); scene.add(g); return g; });
  const alarm = era === 1980 ? new THREE.PointLight('#FF2A1A', 0, 30, 1.2) : null; if (alarm) { alarm.position.set(0, 5.5, -6); scene.add(alarm); }
  // people
  const crowd = people(scene), crew = [], officer = old ? crowd.add('suit-m', { at: [1.6, 2.0], face: Math.PI, seed: 31 }) : null;
  if (officer) outfit(officer, { torso: '#5C6A7E', legs: '#3E4654' });
  if (old) for (let i = 0; i < 2; i++) { const a = crowd.add(['casual-m', 'suit-m'][i], { at: [-1.5 + i * 2.6, -4.7], face: 0, seed: 40 + i }); outfit(a, { torso: '#6D7B8F', legs: '#3E4654' }); crew.push(a); }
  if (!old) for (let i = 0; i < 6; i++) { const a = crowd.add(['casual-m', 'suit-f', 'suit-m', 'casual-f', 'casual-m', 'suit-m'][i], { at: [-7 + (i % 5) * 3.5, -2.2 + Math.floor(i / 5) * 2.6], face: Math.PI, seed: 50 + i }); outfit(a, { torso: '#7C8EA6', legs: '#2E3644' }); crew.push(a); }
  const keys = {
    phone: [[0, [2.5, 1.15, 1.9], [1.9, 0.85, 1.15], 30], [1, [2.3, 1.05, 1.65], [1.9, 0.85, 1.15], 30]], room: [[0, [2.3, 1.1, 1.8], [1.9, 0.9, 1.1], 34], [1, [4.5, 2.4, 6.4], [0, 1.8, -2], 40]],
    phone2: [[0, [2.7, 1.3, 2.2], [1.9, 0.85, 1.15], 30], [1, [2.4, 1.15, 1.8], [1.9, 0.85, 1.15], 30]], room2: [[0, [3.5, 3.8, 5.5], [0, 2, -3], 40], [1, [3, 2.0, 5.0], [0, 2, -3], 40]],
    board: [[0, [-3, 1.8, 0.5], [0, 2.3, -4.2], 40], [1, [2.4, 1.8, 0.4], [0, 2.3, -4.2], 40]], phone3: [[0, [2.6, 1.2, 1.7], [1.9, 0.85, 1.15], 30], [1, [1.3, 1.25, 1.85], [1.9, 0.85, 1.15], 30]],
    ring: [[0, [2.15, 0.98, 1.4], [1.9, 0.88, 1.15], 26], [1, [2.1, 0.96, 1.36], [1.9, 0.88, 1.15], 26]], desk: [[0, [3.4, 1.6, 4.4], [1.6, 1.3, 2.0], 32], [1, [3.0, 1.5, 3.8], [1.6, 1.3, 2.0], 32]],
    desk2: [[0, [0.2, 1.5, 4.2], [1.6, 1.3, 2.0], 32], [1, [-0.4, 1.6, 3.8], [1.6, 1.3, 2.0], 32]], sleigh: [[0, [0.5, 2.0, 1.5], [0, 2.6, -4.2], 40], [1, [0.2, 2.2, 0.6], [-0.4, 3.0, -4.2], 40]],
    sleigh2: [[0, [-1.0, 2.6, 0.6], [-0.4, 3.0, -4.2], 40], [1, [-0.6, 2.4, 1.4], [0, 2.6, -4.2], 40]], radio: [[0, [-6.4, 1.6, 4.4], [-3, 1, 1.6], 40], [1, [-5.5, 1.6, 4.0], [-1, 1.6, -1], 40]],
    radio2: [[0, [3.6, 2.2, 4.4], [0, 2.2, -4.2], 38], [1, [2.4, 2.2, 3.4], [0, 2.4, -4.2], 38]],
    blip: [[0, [0, 3.4, 4], [0, 4.2, -8.6], 36], [1, [0, 3.6, 1], [0, 4.6, -8.6], 30]], wall: [[0, [8, 4.2, 7], [0, 3, -6], 40], [1, [4, 3.6, 7], [0, 3, -6], 40]],
    crew: [[0, [-9, 2.0, 2], [-3, 1.2, -3], 40], [1, [-5, 2.0, 2], [1, 1.2, -3], 40]], false0: [[0, [0, 3.4, 2.4], [0, 3.6, -8.6], 34], [1, [0, 3.4, 0.8], [0, 3.6, -8.6], 30]],
    false: [[0, [6, 3.2, 6], [0, 3, -6], 40], [1, [-4, 3.2, 6], [0, 3, -6], 40]], calm: [[0, [0, 4.5, 9], [0, 3, -6], 40], [1, [0, 5.0, 10], [0, 3, -6], 40]],
    dark: [[0, [9, 3, 5], [0, 2.2, -4], 40], [1, [5, 3, 5], [-3, 2.2, -4], 40]], relit: [[0, [0, 3.5, 7], [0, 3.4, -8.6], 36], [1, [0, 3.5, 5], [0, 3.6, -8.6], 34]] }[v] || [[0, [4, 3, 6], [0, 2, -4], 40], [1, [3, 3, 5], [0, 2, -4], 40]];
  const cam = camera(36, 0.02, 200), onT = p.on ? at(p.on) : 1.0;
  // what the map shows, redrawn into its canvas only when its state changes (a pure function of the state key)
  let lastKey = null;
  const draw = (state) => { const key = JSON.stringify(state); if (key === lastKey) return; lastKey = key; mx.putImageData(base, 0, 0);
    const ink = old ? '#FFFFFF' : '#7DFFB0', red = '#FF4A3A';
    if (state.tracks) { mx.strokeStyle = old ? '#FFE27A' : ink; mx.lineWidth = old ? 7 : 5; for (const [a, b] of [[[-150, 62], [-120, 52]], [[-60, 50], [-80, 44]], [[-130, 35], [-110, 38]]]) { const A = mapXY(...a), B = mapXY(...b); mx.beginPath(); mx.moveTo(...A); mx.lineTo(...B); mx.stroke(); } }
    if (state.blip != null) { const P = mapXY(-100 + state.blip * 5, 82 - state.blip * 10); mx.fillStyle = '#FFE27A'; mx.beginPath(); mx.arc(P[0], P[1], 16, 0, Math.PI * 2); mx.fill(); mx.strokeStyle = '#FFE27A'; mx.lineWidth = 4; mx.beginPath(); mx.arc(P[0], P[1], 40, 0, Math.PI * 2); mx.stroke(); }
    if (state.missiles) { mx.strokeStyle = red; mx.lineWidth = 8; for (let i = 0; i < state.missiles; i++) { const A = mapXY(-60 + i * 9, 84), B = mapXY(-90 - i * 6, 42 + i); mx.beginPath(); mx.moveTo(...A); mx.quadraticCurveTo(A[0] - 120, (A[1] + B[1]) / 2 - 140, ...B); mx.stroke(); } mx.fillStyle = red; mx.font = '900 64px Inter'; mx.fillText(`MISSILES DETECTED: ${String(state.count).padStart(4, '0')}`, 420, 940); }
    if (state.sleigh != null) { const s = state.sleigh, P = mapXY(-102 - s * 6, 71 - s * 24); mx.save(); mx.translate(P[0], P[1]); mx.scale(2.4, 2.4); mx.strokeStyle = '#C8241C'; mx.lineWidth = 6; mx.lineCap = 'round'; const k = state.draw ?? 1;
      const strokes = [() => { mx.beginPath(); mx.moveTo(-90, 20); mx.quadraticCurveTo(-60, 40, 0, 30); mx.quadraticCurveTo(30, 28, 40, 5); mx.stroke(); }, () => { mx.beginPath(); mx.moveTo(-80, 20); mx.lineTo(-80, -10); mx.lineTo(-10, -10); mx.lineTo(0, 20); mx.stroke(); }];
      for (let i = 0; i < 8; i++) strokes.push(() => { const x0 = 70 + (i >> 1) * 55, y0 = -6 + (i % 2) * 26; mx.beginPath(); mx.moveTo(x0, y0); mx.lineTo(x0 + 30, y0); mx.moveTo(x0 + 6, y0); mx.lineTo(x0 + 2, y0 + 16); mx.moveTo(x0 + 26, y0); mx.lineTo(x0 + 30, y0 + 16); mx.moveTo(x0 + 30, y0); mx.lineTo(x0 + 36, y0 - 14); mx.stroke(); });
      strokes.slice(0, Math.ceil(strokes.length * k)).forEach((f) => f()); mx.beginPath(); mx.moveTo(40, 5); mx.lineTo(70, 0); mx.stroke(); mx.restore(); }
    mt.needsUpdate = true; };
  return { scene, cam,
    overlay: (ctx, lt, d) => {
      tag(ctx, old || v === 'false' || v === 'false0' ? '3D RECONSTRUCTION' : '3D ILLUSTRATION');
      if (old && (v === 'room' || v === 'room2')) pill(ctx, era === 1955 && v === 'room2' ? 'COLORADO SPRINGS, 1955' : 'AIR DEFENSE OPERATIONS CENTER, 1955', W / 2, 820, 30, 'rgba(8,10,14,0.8)', '#FFFFFF', clamp((lt - 0.6) / 0.4));
      if (v === 'board') label(ctx, 'GLASS PLOTTING BOARD', project(V(1.5, 3.6, -4.2), cam), clamp((lt - 0.8) / 0.4), { dx: 160, dy: -120 });
      if (v === 'phone3') label(ctx, 'THE HOTLINE', project(phone.position.clone().add(V(0, 0.15, 0)), cam), clamp((lt - 0.6) / 0.4), { dx: 200, dy: -160 });
      if (v === 'blip') pill(ctx, 'UNKNOWN', W * 0.62, 260, 34, '#FFE27A', COL.ink, clamp((lt - 1.6) / 0.4));
      if (v === 'false') pill(ctx, 'FALSE ALARM', W / 2, 220, 40, COL.hot, '#FFFFFF', clamp((lt - d + 1.0) / 0.3));
      if (v === 'calm') pill(ctx, 'NOTHING LAUNCHED', W / 2, 220, 40, COL.green, COL.ink, clamp((lt - 1.0) / 0.4));
      if (v === 'dark') pill(ctx, 'WARM STANDBY', W / 2, 220, 40, '#C9CED3', COL.ink, clamp((lt - 0.8) / 0.4));
      if (v === 'relit') pill(ctx, 'NORAD BACKUP COMMAND CENTER', W / 2, 220, 36, COL.green, COL.ink, clamp((lt - 1.4) / 0.4));
      if (v === 'sleigh') label(ctx, "SANTA'S SLEIGH", project(V(-0.35, 3.1, -4.2), cam), clamp((lt - at(p.on) - 0.6) / 0.4), { dx: 200, dy: -100, color: '#FF5A4A', fg: '#FFFFFF' });
      if (v === 'radio' || v === 'radio2') pill(ctx, "“WHERE'S SANTA NOW?”", W / 2, 220, 40, COL.force, COL.ink, clamp((lt - 1.0) / 0.4));
    },
    update(lt, t, d) {
      const k = clamp(lt / Math.max(d, 1)), dist = path(cam, keys, k);
      // the map's state
      const st = {};
      if (old) { st.tracks = true; if (v === 'sleigh') { st.sleigh = 0; st.draw = Math.round(clamp((lt - onT + 0.3) / 2.5) * 10) / 10; } if (v === 'sleigh2') st.sleigh = 0; if (v === 'radio2' || v === 'radio') st.sleigh = Math.round(clamp(lt / Math.max(1, d)) * 20) / 20; }
      else { st.tracks = true; if (v === 'blip') st.blip = Math.round(clamp((lt - 0.6) / 3) * 30) / 30; if (v === 'false') { st.missiles = Math.min(4, Math.floor(lt / 0.8) + 1); st.count = Math.floor(lt * 37) % 2200; } if (v === 'false0') { st.missiles = lt > 1.4 ? 1 : 0; st.count = 2; } }
      draw(st);
      board.material.color && !old && (board.material.color.set(v === 'dark' ? '#3A3F44' : v === 'relit' ? (lt > 0.8 ? '#FFFFFF' : '#3A3F44') : '#FFFFFF'));
      if (v === 'false0') board.material.color.set(lt > 1.2 && Math.floor(t * 10) % 2 ? '#FF8A80' : '#FFFFFF');
      consoles.forEach((c, i) => { c.scr.material.emissiveIntensity = v === 'dark' ? (i % 2 ? 0.0 : 0.9) : v === 'relit' ? 0.9 * smooth(0.4 + i * 0.12, 0.6 + i * 0.12, lt) : v === 'false' ? 1.2 : 0.9; c.scr.material.emissive.set(v === 'false' ? '#FF5A4A' : '#57FF9A'); });
      if (alarm) alarm.intensity = v === 'false' ? 80 * (0.5 + 0.5 * Math.sin(t * 9)) : 0;
      // the phone rings (handset rattles) in its ringing views
      const ringing = v === 'ring' ? lt > onT : ['phone', 'phone2'].includes(v) ? lt > 0.4 : false;
      phone.handset.position.y = 0.17 + (ringing ? Math.abs(Math.sin(t * 60)) * 0.008 * (Math.sin(t * 6) > 0 ? 1 : 0) : 0); phone.handset.rotation.z = ringing ? Math.sin(t * 70) * 0.03 * (Math.sin(t * 6) > 0 ? 1 : 0) : 0;
      if (v === 'desk' || v === 'desk2' || v === 'room') phone.handset.visible = false; else phone.handset.visible = true;
      extraPhones.forEach((ph, i) => { const r = (v === 'radio' || v === 'radio2') && Math.sin(t * 5 + i * 1.7) > 0.3; ph.handset.position.y = 0.17 + (r ? Math.abs(Math.sin(t * 55 + i)) * 0.008 : 0); });
      if (officer) act(officer, v === 'desk' || v === 'desk2' || v === 'room' ? [[0, 'phone']] : [[0, 'sitdesk']], lt, { place: { x: 1.6, z: 2.0, face: Math.PI } });
      crew.forEach((c, i) => act(c, old ? [[0, v === 'board' || v === 'sleigh' ? 'point' : 'idle']] : [[0, v === 'dark' ? 'idle' : 'sitdesk']], lt + i * 0.37));
      if (v === 'dark') crew.forEach((c, i) => { c.root.visible = i < 2; });
      if (v === 'false') shake(cam, t, 0.01);
      return { ...LOOK, focus: dist, ao: 0.35, aoRadius: 0.5, bloom: old ? 0.2 : 0.35 };
    } };
}
/** the 46-cent chip on a green circuit board, macro */
function chipSet(p, at) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0D1013'); scene.environment = E_.envMap; scene.environmentIntensity = 0.7;
  const key = new THREE.DirectionalLight('#FFF0DC', 2.6); key.position.set(-2, 4, 3); scene.add(key); scene.add(new THREE.HemisphereLight('#E8F0FF', '#203020', 0.6));
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(6, 0.06, 4), paint('#1E5A33', 0.45)); scene.add(pcb);
  const traces = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.01, 0.03), steel('#C9A227', 0.3), 80), m = new THREE.Matrix4(); for (let i = 0; i < 80; i++) { m.compose(V((hash(i) - 0.5) * 5, 0.035, (hash(i * 3) - 0.5) * 3.6), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), hash(i * 7) > 0.5 ? 0 : Math.PI / 2), V(0.4 + hash(i * 5) * 1.2, 1, 1)); traces.setMatrixAt(i, m); } scene.add(traces);
  const chips = [...Array(6)].map((_, i) => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.4), paint('#18191B', 0.5)); c.position.set(-1.8 + (i % 3) * 1.6, 0.09, -0.8 + Math.floor(i / 3) * 1.4); scene.add(c);
    for (let j = 0; j < 7; j++) for (const s of [-1, 1]) { const pin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.1), steel('#C9CED3', 0.3)); pin.position.set(c.position.x - 0.36 + j * 0.12, 0.05, c.position.z + s * 0.24); scene.add(pin); } return c; });
  const bad = chips[1], glowM = glow(COL.hot, 0); const halo = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 0.5), glowM); halo.position.copy(bad.position).add(V(0, 0.08, 0)); scene.add(halo);
  const cam = camera(26, 0.01, 100), keys = [[0, [0.6, 1.6, 2.4], [-0.2, 0.05, -0.8], 26], [1, [0.2, 1.1, 1.3], [-0.2, 0.05, -0.8], 24]], onT = at(p.big?.on);
  return { scene, cam, overlay: (ctx, lt) => { tag(ctx); if (p.big) bigNumber(ctx, p.big.text, 'ONE FAILED CHIP', W / 2, 230, clamp((lt - onT) / 0.6)); },
    update(lt, t, d) { const dist = path(cam, keys, clamp(lt / Math.max(1, d))); glowM.emissiveIntensity = 2.5 * (Math.floor(t * 8) % 2 ? 1 : 0.3); return { ...LOOK, focus: dist, aperture: 0.002, maxblur: 0.006, bloom: 0.5 }; } };
}
/** the printed number and a rotary dial: two digits swap (digits) */
function digitsSet(p, at) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2A241E'); scene.environment = E_.envMap; scene.environmentIntensity = 0.6;
  const key = new THREE.SpotLight('#FFE6C0', 60, 20, 0.6, 0.6, 1.5); key.position.set(-1, 4, 2); key.target.position.set(0, 0, 0); scene.add(key, key.target); scene.add(new THREE.HemisphereLight('#FFF2E0', '#3A3028', 0.5));
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), paint('#6B5340', 0.6)); desk.rotation.x = -Math.PI / 2; scene.add(desk);
  const ph = redPhone(); ph.scale.setScalar(6); ph.position.set(1.0, 0, 0.2); ph.rotation.y = -0.6; scene.add(ph);
  const cam = camera(30, 0.05, 100), keys = [[0, [-0.4, 2.6, 2.6], [0.4, 0.4, 0], 30], [1, [-0.2, 2.2, 2.1], [0.4, 0.4, 0], 30]];
  return { scene, cam,
    overlay: (ctx, lt) => { tag(ctx, 'ILLUSTRATION');
      const k = clamp((lt - 0.3) / 0.4), sw = smooth(1.4, 2.2, lt); if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = 'rgba(244,238,224,0.95)'; ctx.beginPath(); ctx.roundRect(150, 300, 760, 300, 18); ctx.fill();
      ctx.fillStyle = '#1A1A1A'; ctx.font = '700 34px Inter'; ctx.fillText('THE AD SAID:', 190, 360); ctx.font = '900 96px Inter'; const digits = ['M', 'E', ' ', '2', '-', '6', '6', '8', '1'];
      digits.forEach((ch, i) => { const swapA = i === 7, swapB = i === 8, x = 190 + i * 70 + (swapA ? sw * 70 : swapB ? -sw * 70 : 0), y = 500 - (swapA || swapB ? Math.sin(sw * Math.PI) * 50 : 0); ctx.fillStyle = swapA || swapB ? (sw > 0 ? '#C0281E' : '#1A1A1A') : '#1A1A1A'; ctx.fillText(ch, x, y); });
      ctx.restore(); pill(ctx, 'MISPRINT OR MISDIAL?', W * 0.72, 220, 38, COL.force, COL.ink, clamp((lt - 1.8) / 0.4)); },
    update(lt, t, d) { const dist = path(cam, keys, clamp(lt / Math.max(1, d))); return { ...LOOK, focus: dist }; } };
}
/** a phone line from a house across a schematic town into the operations center (wire); the call is already on its way at
 *  the first frame, so the shot never opens on a bare map */
function wireSet(p, at) {
  const r = mapSetBase(); const { scene } = r;
  const house = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 6), paint('#D9C9A8', 0.8)); house.position.set(-60, 2, 30); const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3, 4), paint('#8C3B2E', 0.8)); roof.rotation.y = Math.PI / 4; roof.position.set(-60, 5.5, 30); scene.add(house, roof);
  const hq = new THREE.Mesh(new THREE.BoxGeometry(16, 5, 10), paint('#C9C3B8', 0.9)); hq.position.set(50, 2.5, -20); scene.add(hq);
  const cv = new THREE.CatmullRomCurve3([V(-60, 4, 30), V(-30, 8, 20), V(0, 8, 0), V(30, 8, -14), V(50, 5, -20)]), line = new THREE.Mesh(new THREE.BufferGeometry(), glow(COL.hot, 2.4)); scene.add(line);
  const cam = camera(34, 0.5, 2000), keys = [[0, [-80, 60, 110], [-20, 0, 10], 34], [1, [-20, 70, 120], [10, 0, 0], 34]];
  return { scene, cam,
    overlay: (ctx, lt) => { tag(ctx, 'ILLUSTRATION'); label(ctx, 'A CHILD CALLS SANTA', project(V(-60, 6, 30), cam), clamp((lt + 0.1) / 0.3), { dx: -40, dy: -160, size: 30 }); label(ctx, 'AIR DEFENSE HOTLINE', project(V(50, 5, -20), cam), clamp((lt - 1.0) / 0.4), { dx: 60, dy: -160, size: 30, color: COL.hot, fg: '#FFFFFF' }); },
    update(lt, t, d) { const dist = path(cam, keys, clamp(lt / Math.max(1, d))); const u = clamp((lt + 0.5) / 1.9); line.geometry.dispose(); if (u > 0.01) { const pts = []; for (let i = 0; i <= 30; i++) pts.push(cv.getPointAt(u * i / 30)); line.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.7, 8, false); } return { ...LOOK, focus: dist }; } };
}
function mapSetBase() { const scene = new THREE.Scene(); scene.background = new THREE.Color('#1A1D22'); if (!MAPTEX) mapSet({ view: 'peterson2' }, () => 0);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(200, 125), new THREE.MeshStandardMaterial({ map: MAPTEX, roughness: 1 })); plane.rotation.x = -Math.PI / 2; scene.add(plane);
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#555555', 1.4)); const sun = new THREE.DirectionalLight('#FFFFFF', 1.6); sun.position.set(-40, 80, 40); scene.add(sun); return { scene }; }

// ---------- real pictures ----------
export function photo(p, at) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#000000'); const cam = camera(30), im = PHOTOS[p.file];
  const dir = hash((p.file || '').length * 7.3) > 0.5 ? 1 : -1, zoomIn = hash((p.file || '').length * 3.1) > 0.4;
  return { scene, cam,
    overlay: (ctx, lt, d) => {
      const k = clamp(lt / Math.max(d, 1));
      if (!im) pill(ctx, 'PHOTO MISSING: run photos.py', W / 2, H / 2, 40, COL.hot);
      else if (p.card) {   // a small original (the 1955 ad): a framed card on a blurred, darkened copy of itself
        ctx.save(); ctx.filter = 'blur(28px) brightness(0.45)'; ctx.drawImage(im, -100, -100, W + 200, H + 200); ctx.restore();
        const h = 720 * lerp(1, 1.06, ease(k)), w = h * im.width / im.height; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40; ctx.fillStyle = '#F4EFE4'; ctx.fillRect(W / 2 - w / 2 - 16, H / 2 - h / 2 - 40, w + 32, h + 32); ctx.restore();
        ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, W / 2 - w / 2, H / 2 - h / 2 - 24, w, h);
      } else { const s = Math.max(W / im.width, H / im.height) * (zoomIn ? lerp(1.04, 1.14, ease(k)) : lerp(1.14, 1.05, ease(k))), w = im.width * s, h = im.height * s;
        const dx = (W - w) / 2 + dir * lerp(-1, 1, k) * (w - W) * 0.4, dy = (H - h) / 2 + lerp(0.6, -0.6, k) * (h - H) * 0.25; ctx.drawImage(im, dx, dy, w, h);
        const g = ctx.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      if (p.kicker) kicker(ctx, p.kicker, clamp(lt / 0.3));
      if (p.label) pill(ctx, String(p.label).toUpperCase(), 380, 820, 32, COL.force, COL.ink, clamp((lt - 0.3) / 0.35));
      if (p.note) { ctx.save(); ctx.font = '800 20px Inter'; ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.textAlign = 'right'; ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 6; ctx.fillText(p.note, W - 40, H - 22); ctx.restore(); }
    },
    update() { return { exposure: 1, bloom: 0, ao: 0, aperture: 0, sharpen: 0.2, grain: p.archive ? 0.03 : 0.006, vignette: 0.2 }; } };
}
export function film(p, at) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#000000'); const cam = camera(30);
  return { scene, cam,
    overlay: (ctx, lt, d) => {
      aiDraw(ctx, `film:${p.clip}`, lt, 0, 0, W, H, { mode: 'once', d, zoom: lerp(1.0, 1.05, clamp(lt / Math.max(d, 1))) });
      const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (p.kicker) kicker(ctx, p.kicker, clamp(lt / 0.3));
      ctx.save(); ctx.font = '800 20px Inter'; ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.textAlign = 'right'; ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 6; ctx.fillText('Archive film: U.S. Air Force, Aerospace Defense Command News Digest No. 93 (public domain)', W - 40, H - 22); ctx.restore();
    },
    update() { return { exposure: 1, bloom: 0, ao: 0, aperture: 0, sharpen: 0.25, grain: 0.03, vignette: 0.2 }; } };
}
