// "Baoli Garmi Mein Thandi Kyun Rehti Hai?" (How It Was Invented, Hindi, 2026-12-14). One world: Chand Baori in metres, cut
// open along its middle (z = 0) like a dollhouse, the camera on the open side (+z). 13 levels of 1.5 m (about 20 m deep);
// the square shaft narrows from 34 m at the street to 11.2 m at the green pool; zigzag stair pyramids on the back and right
// walls (and the left wall below the pavilion), the arched pavilion on the left, the hot street, parapet and cloister.
// The removed near half still casts the sun's shadow (shadow-only ghosts), so the lower terraces sit in shade at noon.
// The cut face (a shader plane at z = 0) is the earth in section: strata, the stone lining, the pool in section and the
// heat colours (temperature as a function of depth and season: the top layer swings, below about 10 m it stays at the
// yearly mean). Air is drawn as specks: red heat over the street, blue cool air pouring down the steps and pooling,
// warm specks turning blue over the evaporating water, vapour wisps. One insert outside the world: your flat at noon (1).
// The real stepwell appears as its Commons photo (3). Every state is a pure function of film time; each line picks a rail.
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

const YOU = 'wood-male-01';                                    // you, in your flat (a desi-m avatar, the series' blue shirt)
const VISITORS = ['male-adult-17', 'business-male-05', 'female-adult-11'];
const ACTS = ['walk', 'idle', 'sit', 'sitground'];
const MODELS = [...[YOU, ...VISITORS].map((a) => `char-rb-${a}`), 'tex-plaster', 'tex-terrazzo'];
const BLUE = '#2F6FDE';
// the stepwell, in metres: level i (0..12) is a square void 1.5 m tall, half-width a(i); its floor is the tread T_i
const NL = 13, LH = 1.5, A0 = 17, DA = 0.95, WL = -18.75, BOT = -NL * LH;
const a = (i) => A0 - i * DA, yTop = (i) => -LH * i, yBot = (i) => -LH * (i + 1);
const PAV = { x0: -A0 - 1, x1: -12.6, z0: -9.5, top: 3.2, bot: -12 };   // the pavilion block on the left wall
const PYR = { d: 0.45, steps: 6, rise: 0.25, run: 0.25, S: 3.4 };      // one stair pyramid: depth off the wall, steps, spacing

// ---------- small builders ----------
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const mesh = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent?.add(o); return o; };
/** a box whose UVs are in metres / tile (so one stone texture tiles evenly on every face, whatever the box's size) */
function mbox(x0, x1, y0, y1, z0, z1, m, parent, tile = 2) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];          // px nx py ny pz nz, 4 vertices each
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const j = f * 4 + k; uv.setXY(j, uv.getX(j) * dims[f][0] / tile, uv.getY(j) * dims[f][1] / tile); }
  const o = mesh(g, m, parent); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return o;
}
function canvasTex(w, h, draw, color = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
/** buff sandstone in courses: one 2 m tile */
const stoneTex = (tone, seed) => canvasTex(512, 512, (x, W, H) => { x.fillStyle = '#4E4032'; x.fillRect(0, 0, W, H);
  for (let r = 0; r < 6; r++) { const off = (r % 2) * 52, hh = H / 6; for (let c = -1; c < 6; c++) { const s = hash(r * 11 + c * 3.3 + seed), [R, G, B] = tone;
    x.fillStyle = `rgb(${Math.round(R + s * 34)},${Math.round(G + s * 28)},${Math.round(B + s * 22)})`; x.fillRect(c * 104 + off + 3, r * hh + 3, 98, hh - 6);
    for (let k = 0; k < 26; k++) { x.fillStyle = `rgba(${hash(k + c) > 0.5 ? '40,30,20' : '255,240,215'},${0.05 + 0.08 * hash(k * 1.7 + r * 5 + c)})`; x.fillRect(c * 104 + off + hash(k * 3.1 + c + seed) * 92, r * hh + hash(k * 5.7 + r) * (hh - 10), 4 + 8 * hash(k), 3); } } } });
/** an arcade front: rows of pointed arches, dark openings, on cream plaster */
const arcadeTex = (rows, cols, base, dark) => canvasTex(1024, 1024, (x, W, H) => { x.fillStyle = base; x.fillRect(0, 0, W, H);
  const cw = W / cols, rh = H / rows;
  for (let r = 0; r < rows; r++) { x.fillStyle = 'rgba(80,55,30,0.25)'; x.fillRect(0, r * rh + rh * 0.9, W, rh * 0.1);
    for (let c = 0; c < cols; c++) { const cx = c * cw + cw / 2, y1 = r * rh + rh * 0.88, w = cw * 0.56, top = r * rh + rh * 0.18;
      x.fillStyle = dark; x.beginPath(); x.moveTo(cx - w / 2, y1); x.lineTo(cx - w / 2, top + w * 0.55); x.quadraticCurveTo(cx - w / 2, top, cx, top - w * 0.1);
      x.quadraticCurveTo(cx + w / 2, top, cx + w / 2, top + w * 0.55); x.lineTo(cx + w / 2, y1); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,240,210,0.35)'; x.fillRect(cx - w / 2 - 6, y1 - 6, w + 12, 6); } } });
/** soft round sprites with per-point colour and alpha, sized in metres (the positions are written every frame) */
function specks(n, focal, size, blending = THREE.NormalBlending) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), al = new Float32Array(n);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aA', new THREE.BufferAttribute(al, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending, uniforms: { uSize: { value: size * focal } },
    vertexShader: 'attribute vec3 color; attribute float aA; uniform float uSize; varying vec3 vC; varying float vA; void main(){ vC = color; vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uSize / -mv.z, 1.5, 90.0); }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.12, d) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC, a); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 9; o.n = n;
  o.put = (i, x, y, z, c, A) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; al[i] = A; };
  o.done = () => { g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.aA.needsUpdate = true; };
  return o;
}
/** the sun's heat as glowing bars falling onto the ground: a pure function of t */
function sunBars(n, box) {
  const m = new THREE.MeshBasicMaterial({ color: '#FFC24A', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  const o = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 6), m, n); o.frustumCulled = false; o.renderOrder = 7;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.25)), sc = new THREE.Vector3(1, 1, 1);
  o.set = (t, k) => { o.visible = k > 0.01; if (!o.visible) return; m.opacity = 0.75 * k; const [x0, x1, y0, y1, z0, z1] = box;
    for (let i = 0; i < n; i++) { const ph = (t * 1.1 + hash(i * 3.7)) % 1, y = lerp(y1, y0, ph) + 1.6, p = new THREE.Vector3(lerp(x0, x1, hash(i * 1.17)) + (1 - ph) * 3.5, Math.max(y0 + 1.6, y), lerp(z0, z1, hash(i * 2.31)));
      sc.set(1, ph > 0.92 ? 0.3 : 1, 1); m4.compose(p, q, sc); o.setMatrixAt(i, m4); }
    o.instanceMatrix.needsUpdate = true; };
  return o;
}

export async function buildShots(script, E) {
  window.__modelsUsed = [...MODELS, 'hdri-sky-day', ...libsFor(ACTS)];
  await preload([...MODELS, ...libsFor(ACTS)]);
  const env = await E.environment('hdri-sky-day');
  const DUR = T.dur;
  const w = (word, line, f = 0.5) => { try { return Wd(word, line); } catch { return lerp(L(line), Le(line), f); } };   // a word's time, or a share of its line
  const focal = E.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(17)));
  const t = {
    bijli1: w('बिजली', 1, 0.6), tapa4: w('तपाती', 4, 0.8), mausam5: w('मौसम', 5, 0.4), nahi5: w('नहीं', 5, 0.9), chab6: w('छब्बीस', 6, 0.55),
    paani8: w('पानी', 8, 0.85), bhap9: w('भाप', 9, 0.15), garmi9: w('गर्मी', 9, 0.65), bhari10: w('भारी', 10, 0.35), niche10: w('नीचे', 10, 0.75),
    din11: w('दिन', 11, 0.6), dharti12: w('धरती', 12, 0.15), cooler12: w('कूलर', 12, 0.85),
  };

  // ======================= the stepwell (S) =======================
  const S = new THREE.Scene(); S.environment = env;
  S.environmentIntensity = 0.55;
  const skyU = { uSun: { value: new THREE.Vector3(-0.3, 0.85, 0.42).normalize() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uSun; varying vec3 vD;
      void main(){ float h = clamp(vD.y, 0.0, 1.0); vec3 top = vec3(0.30, 0.52, 0.86), hor = vec3(1.05, 0.92, 0.74);
        vec3 col = mix(hor, top, pow(h, 0.45)); float s = max(dot(normalize(vD), uSun), 0.0);
        col += vec3(1.6, 1.4, 1.0) * pow(s, 400.0) + vec3(0.55, 0.42, 0.25) * pow(s, 8.0);
        gl_FragColor = vec4(col, 1.0); }` }));
  sky.renderOrder = -10; S.add(sky);

  const stoneM = mat('#FFFFFF', { map: stoneTex([150, 128, 100], 1), roughness: 0.92 });
  const stepM = mat('#B9A283', { roughness: 0.9 });
  const streetT = canvasTex(1024, 1024, (x, W, H) => { x.fillStyle = '#B99A70'; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 2600; k++) { const g = hash(k * 1.3); x.fillStyle = `rgba(${g > 0.5 ? '120,95,65' : '235,215,180'},${0.08 + 0.12 * hash(k * 2.9)})`; x.fillRect(hash(k * 3.1) * W, hash(k * 7.7) * H, 3 + 10 * hash(k), 2 + 6 * hash(k * 5)); } });
  streetT.repeat.set(10, 10);
  const streetM = mat('#FFFFFF', { map: streetT, roughness: 0.95 });
  const plasterM = mat('#FFFFFF', { map: arcadeTex(2, 8, '#E3C89A', '#3A2A1E'), roughness: 0.9 });
  const plainPlasterM = mat('#DDBF8E', { roughness: 0.92 });
  const pavM = mat('#FFFFFF', { map: arcadeTex(5, 5, '#C6A27A', '#2A1E16'), roughness: 0.9 });

  // the street round the shaft (behind the cut), a parapet, the cloister behind and a few houses
  const R0 = A0 + 1;
  mbox(-90, 90, -0.4, 0, -160, -R0, streetM, S, 4); mbox(R0, 90, -0.4, 0, -R0, 0, streetM, S, 4); mbox(-90, -R0, -0.4, 0, -R0, 0, streetM, S, 4);
  mbox(-R0, R0, 0, 0.7, -R0 - 0.5, -R0, stoneM, S); mbox(R0, R0 + 0.5, 0, 0.7, -R0, 0, stoneM, S); mbox(-R0 - 0.5, -R0, 0, 0.7, -R0, 0, stoneM, S);
  const clo = A0 + 7;   // the cloister: a two-storey arcade on three sides
  mbox(-clo - 6, clo + 6, 0, 8, -clo - 6, -clo, plasterM, S, 12); mbox(clo, clo + 6, 0, 8, -clo, -3, plasterM, S, 12); mbox(-clo - 6, -clo, 0, 8, -clo, -3, plasterM, S, 12);
  for (const [x, z, wd, h] of [[-52, -60, 14, 7], [-36, -70, 10, 10], [44, -64, 16, 8], [62, -40, 10, 6], [-64, -34, 12, 9], [30, -88, 18, 11]]) mbox(x - wd / 2, x + wd / 2, 0, h, z - 6, z + 6, plainPlasterM, S, 6);
  const treeM = mat('#55703A', { roughness: 0.95 });
  for (const [x, z, r] of [[-46, -48, 4.5], [50, -50, 5], [-70, -80, 6], [74, -70, 5.5], [8, -110, 7]]) { const tr = mesh(new THREE.IcosahedronGeometry(r, 1), treeM, S); tr.position.set(x, r * 1.2, z); tr.scale.y = 0.8; }

  // the shaft: stone lining walls per level (back, right, left below the pavilion), the pool floor and the stair pyramids
  for (let i = 0; i < NL; i++) {
    const ai = a(i), y0 = yBot(i), y1 = yTop(i);
    mbox(-ai - 1, ai + 1, y0, y1, -ai - 1, -ai, stoneM, S);
    mbox(ai, ai + 1, y0, y1, -ai, 0, stoneM, S);
    mbox(-ai - 1, -ai, y0, y1, -ai, 0, stoneM, S);
  }
  mbox(-a(NL - 1), a(NL - 1), BOT - 0.6, BOT, -a(NL - 1), 0, stoneM, S);
  // the pavilion: a five-storey arcade front standing on the left terraces
  mbox(PAV.x0, PAV.x1, PAV.bot, PAV.top, PAV.z0, 0, pavM, S, 15.2);
  mbox(PAV.x1 - 0.05, PAV.x1 + 1.4, 0.2, 0.7, PAV.z0 + 1, -0.5, stoneM, S); mbox(PAV.x1 - 0.05, PAV.x1 + 1.0, -5.6, -5.2, PAV.z0 + 1.5, -1, stoneM, S);
  // stair pyramids: on tread T_i against riser i's face; alternate levels are offset by half a spacing (the zigzag)
  const pyr = [];   // [wall, i, centre along the wall]
  const along = (i, half) => { const out = [], off = (i % 2) * PYR.S / 2; for (let k = -20; k <= 20; k++) { const c = k * PYR.S + off; if (Math.abs(c) < half - 1.5) out.push(c); } return out; };
  for (let i = 0; i < NL; i++) { const ai = a(i);
    for (const c of along(i, ai)) pyr.push(['back', i, c]);
    for (const c of along(i, ai)) if (c < -1.4 && c > -ai + 1.4) { pyr.push(['right', i, c]); if (ai < -PAV.x1 - 0.2 || yTop(i) < PAV.bot) pyr.push(['left', i, c]); }
  }
  const pyrM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stepM, pyr.length * PYR.steps); pyrM.castShadow = pyrM.receiveShadow = true; S.add(pyrM);
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(); let n = 0;
    for (const [wall, i, c] of pyr) { const ai = a(i), base = yBot(i);
      for (let k = 0; k < PYR.steps; k++) { const h = LH - k * PYR.rise, len = 0.3 + 2 * PYR.run * k, y = base + h / 2;
        const p = wall === 'back' ? V(c, y, -ai + PYR.d / 2) : wall === 'right' ? V(ai - PYR.d / 2, y, c) : V(-ai + PYR.d / 2, y, c);
        const s = wall === 'back' ? V(len, h, PYR.d) : V(PYR.d, h, len);
        m4.compose(p, q, s); pyrM.setMatrixAt(n, m4); col.setHSL(0.09, 0.28, 0.52 + 0.08 * hash(n * 1.37)); pyrM.setColorAt(n, col); n++; } }
    pyrM.instanceMatrix.needsUpdate = true; pyrM.instanceColor.needsUpdate = true; }
  // the near half, removed by the cut, still shades the shaft: shadow-only ghosts of its walls and street
  const ghostM = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  for (let i = 0; i < NL; i++) { const ai = a(i), g = mbox(-ai - 1, ai + 1, yBot(i), yTop(i), ai, ai + 1, ghostM, S); g.receiveShadow = false;
    for (const sx of [-1, 1]) { const s2 = mbox(sx > 0 ? ai : -ai - 1, sx > 0 ? ai + 1 : -ai, yBot(i), yTop(i), 0.05, ai, ghostM, S); s2.receiveShadow = false; } }
  { const g = mbox(-90, 90, -0.4, 0.7, R0, 60, ghostM, S); g.receiveShadow = false; }
  // the pool
  const waterM = new THREE.MeshStandardMaterial({ color: '#2F5A3A', roughness: 0.12, metalness: 0.1, envMapIntensity: 1.2 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2 * a(NL - 1), a(NL - 1)), waterM); water.rotation.x = -Math.PI / 2; water.position.set(0, WL, -a(NL - 1) / 2); water.receiveShadow = true; S.add(water);

  // the cut face: the earth in section (a shader plane), with the heat field
  const linC = (h) => new THREE.Color(h);
  const secU = { uHeat: { value: 0 }, uSeason: { value: 1 }, uTen: { value: 0 }, uWall: { value: 0 }, uWallHot: { value: 0 }, uBright: { value: 1.0 },
    uA: { value: new THREE.Vector4(A0, DA, LH, NL) }, uWL: { value: WL }, uPav: { value: new THREE.Vector3(PAV.x0, PAV.x1, PAV.bot) },
    c0: { value: linC('#C49A64') }, c1: { value: linC('#A87644') }, c2: { value: linC('#8C6A4E') }, c3: { value: linC('#6A5A4E') }, cs: { value: linC('#A99377') }, cw: { value: linC('#2C5A44') },
    hHot: { value: linC('#FF3A12') }, hWarm: { value: linC('#FF9A2E') }, hCool: { value: linC('#4E90A6') }, hCold: { value: linC('#3A5CB0') } };
  const section = new THREE.Mesh(new THREE.PlaneGeometry(200, 70), new THREE.ShaderMaterial({ uniforms: secU,
    vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uHeat, uSeason, uTen, uWall, uWallHot, uBright, uWL; uniform vec4 uA; uniform vec3 uPav;
      uniform vec3 c0, c1, c2, c3, cs, cw, hHot, hWarm, hCool, hCold; varying vec2 vP;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      vec3 heat(float T){ // temperature in C -> colour: cold blue, cool teal (the yearly mean), warm orange, hot red
        vec3 c = mix(hCold, hCool, smoothstep(8.0, 24.0, T)); c = mix(c, hWarm, smoothstep(28.0, 36.0, T)); return mix(c, hHot, smoothstep(37.0, 44.0, T)); }
      void main(){
        float x = vP.x, y = vP.y; if (y > 0.0) discard;
        float lvl = floor(-y / uA.z), hw = uA.x - lvl * uA.y, ax = abs(x);
        bool pit = lvl < uA.w && ax < hw;
        bool pav = x > uPav.x && x < uPav.y && y > uPav.z;
        if (pav) discard;                                   // the pavilion block shows its own cut end
        if (pit && y > uWL) discard;                        // open air: the shaft behind shows through
        vec3 col;
        float n = vn(vec2(x, y) * 1.3) * 0.6 + vn(vec2(x, y) * 4.1) * 0.4;
        float d = -y + (vn(vec2(x * 0.08, 3.0)) - 0.5) * 1.4;
        col = d < 1.3 ? c0 : d < 6.0 ? c1 : d < 14.0 ? c2 : c3;
        col *= 0.82 + 0.3 * n;
        // the stone lining: about a metre of block masonry round the shaft (its face is where the pit edge is)
        float hb = uA.x - (uA.w - 1.0) * uA.y;
        float lin = lvl < uA.w ? ax - hw : (ax < hb + 1.0 ? (-uA.w * uA.z) - y : 9.0);
        bool lining = !pit && lin >= 0.0 && lin < 1.0;
        if (pit) { col = mix(cw, cw * 0.55, smoothstep(uWL, uWL - 1.5, y)); }
        else if (lining) { float j = step(0.94, fract(y / 0.5)) + step(0.96, fract((x + floor(y / 0.5) * 0.37) / 0.9)); col = cs * (0.86 + 0.22 * n) * (1.0 - 0.35 * min(j, 1.0)); }
        // the heat field: the yearly mean (about 26) below; the top swings with the season, fading with depth (about 2.6 m)
        float depth = -y, T = 26.0 + 19.0 * uSeason * exp(-depth / 2.6);
        if (!pit) col = mix(col, heat(T) * (0.8 + 0.25 * n), uHeat * (0.26 + 0.56 * smoothstep(30.0, 42.0, T)));
        // the stone holds the cool: a sunlit inner face warms a little, the block behind it stays at the earth's cool
        if (lining && uWall > 0.0) { float u = lin; float Tw = 26.0 + 18.0 * uWallHot * exp(-u / 0.22); col = mix(col, heat(Tw), uWall * (0.3 + 0.55 * smoothstep(30.0, 40.0, Tw))); }
        // the 10 m line
        if (uTen > 0.0 && !pit) { float l = 1.0 - smoothstep(0.05, 0.12, abs(y + 10.0)); l *= step(0.5, fract(x / 1.6)); col = mix(col, vec3(1.0), l * uTen); }
        gl_FragColor = vec4(col * uBright, 1.0); }` }));
  section.position.set(0, -35, 0.012); S.add(section);

  // light: a hard white noon sun from front-left, sky and ground bounce
  const hemi = new THREE.HemisphereLight('#BFD4F0', '#8A6A48', 0.75); S.add(hemi);
  const sun = new THREE.DirectionalLight('#FFF1DC', 3.4); sun.position.set(-34, 92, 44); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 10, far: 220 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; S.add(sun, sun.target);

  // air: red heat over the street, blue cool air down the steps, warm specks cooling over the water; vapour; sun streaks
  const AIR = specks(900, focal, 0.22); S.add(AIR);
  const vapour = emitter(420, focal, { size: 0.9, color: '#F4FAFF', edge: '#B8D4E8', alpha: 0.32, salt: 4 }); S.add(vapour);
  const rays = sunBars(70, [19, 46, 0, 16, -12, -1]); S.add(rays);
  const coolPool = []; const coolM = new THREE.MeshBasicMaterial({ color: '#4FB8FF', transparent: true, opacity: 0.0, depthWrite: false });
  for (let i = 0; i < NL; i++) { const b = mbox(-a(i), a(i), yBot(i), yTop(i), -a(i), -0.02, coolM, S); b.castShadow = b.receiveShadow = false; b.renderOrder = 6; coolPool.push(b); }
  const cHot = new THREE.Color('#FF4A1A'), cWarm = new THREE.Color('#FF9A3A'), cCool = new THREE.Color('#5CC8FF');
  /** the air at film time tt: hot k (0..1), pour k (0..1), evap k (0..1) */
  function air(tt, { hot = 0, pour = 0, evap = 0 }) {
    const c = new THREE.Color(); let i = 0; const N = AIR.n;
    for (; i < 360; i++) {   // heat over the street: specks wander and rise in a hot layer, outside and over the shaft's mouth
      const s = i * 1.731, ph = (tt * 0.12 + hash(s)) % 1, side = hash(s * 3.1), x = side < 0.5 ? lerp(-60, -R0, hash(s * 5.3)) * (hash(s * 9.1) < 0.35 ? 0.4 : 1) : lerp(R0, 60, hash(s * 5.3));
      const xx = hash(s * 7.7) < 0.3 ? lerp(-A0, A0, hash(s * 2.2)) : x, z = -lerp(1, 40, hash(s * 4.4)), y = 0.4 + ph * 7 + Math.sin(tt * 1.7 + s) * 0.3;
      c.copy(cHot).lerp(cWarm, hash(s * 6.6)); AIR.put(i, xx + Math.sin(tt * 0.9 + s * 2) * 0.6, y, z, c, hot * 0.75 * Math.sin(Math.PI * ph)); }
    for (; i < 680; i++) {   // cool air pouring down the three walls toward the pool, a slow staircase waterfall
      const s = i * 2.113, u = (tt * 0.11 + hash(s)) % 1, lvl = Math.min(NL - 1, Math.floor(u * NL)), r = a(lvl) - 0.6 - 0.7 * hash(s * 3.3), y = yTop(lvl) - LH * ((u * NL) % 1) * 0.9 + 0.2;
      const wall = hash(s * 5.9), f = lerp(-1, 1, hash(s * 8.1)); let x, z;
      if (wall < 0.5) { x = f * r; z = -r; } else if (wall < 0.8) { x = r; z = -Math.abs(f) * r; } else { x = -r; z = -Math.abs(f) * r; }
      c.copy(cCool).offsetHSL(0, 0, (hash(s) - 0.5) * 0.15); AIR.put(i, x, y, Math.min(z, -0.2), c, pour * 0.8 * smooth(0, 0.08, u) * (1 - smooth(0.92, 1, u))); }
    for (; i < N; i++) {     // over the water: warm specks sink to the surface and turn cool as the water takes their heat
      const s = i * 3.07, ph = (tt * 0.33 + hash(s)) % 1, x = lerp(-a(NL - 1) + 0.8, a(NL - 1) - 0.8, hash(s * 2.9)), z = -lerp(0.6, a(NL - 1) - 0.6, hash(s * 4.7)), y = WL + 0.15 + (1 - ph) * 4.5;
      c.copy(cWarm).lerp(cCool, smooth(0.45, 0.95, ph)); AIR.put(i, x + Math.sin(tt + s) * 0.2, y, z, c, evap * 0.9 * smooth(0, 0.1, ph) * (1 - smooth(0.9, 1, ph))); }
    AIR.done(); AIR.visible = hot + pour + evap > 0.01;
  }

  // the visitors: they walk down the zigzag on the back wall; the woman in red sits on a low step (line 7)
  const crowd = people(S, { style: 'real' });
  /** a path down the back wall from level L0 at x0: along the tread, onto a pyramid of the next riser, down its side */
  function descent(L0, x0, dirs, levels) {
    const P = []; let x = x0, i = L0; const r0 = i < 0 ? A0 + 0.25 : a(i) - 0.7; P.push(V(x, i < 0 ? 0 : yBot(i), -r0));
    for (let k = 0; k < levels && i < NL - 1; k++, i++) {
      const nxt = i + 1, cs = along(nxt, a(nxt)), c = cs.reduce((b, v) => (Math.abs(v - x) < Math.abs(b - x) ? v : b), cs[0]), dir = dirs[k % dirs.length];
      const yy = i < 0 ? 0 : yBot(i), rf = a(nxt) + 0.25, rp = a(nxt) - 0.22;
      P.push(V(c, yy, -(i < 0 ? A0 + 0.25 : a(i) - 0.7))); P.push(V(c, yy, -rf)); P.push(V(c, yy, -rp));
      x = c + dir * 1.45; P.push(V(x, yBot(nxt), -rp)); P.push(V(x, yBot(nxt), -(a(nxt) - 0.7)));
    }
    const len = [0]; for (let k = 1; k < P.length; k++) len.push(len[k - 1] + P[k].distanceTo(P[k - 1]));
    return { P, len, total: len[len.length - 1],
      at(s) { s = clamp(s, 0, this.total); let k = 1; while (k < len.length - 1 && len[k] < s) k++; const f = (s - len[k - 1]) / Math.max(1e-4, len[k] - len[k - 1]);
        const p = P[k - 1].clone().lerp(P[k], f), d = P[k].clone().sub(P[k - 1]); return { p, face: Math.abs(d.x) + Math.abs(d.z) > 1e-3 ? Math.atan2(d.x, d.z) : 0, down: d.y < -0.01 }; } };
  }
  const V1 = crowd.add(VISITORS[0], { at: [0, -A0], seed: 2 }); outfit(V1, { torso: '#F2B705', legs: '#F4EFE6' });
  const V2 = crowd.add(VISITORS[1], { at: [0, -A0], seed: 3 }); outfit(V2, { torso: '#D23C8C', legs: '#2B3240' });
  const V3 = crowd.add(VISITORS[2], { at: [0, -A0], seed: 4 }); outfit(V3, { torso: '#D7262E', legs: '#D7262E' });
  const walkers = [
    { p: V1, path: descent(-1, 4.5, [1, -1], 13), v: 0.95, t0: 0 },
    { p: V2, path: descent(3, -6.5, [1, 1, -1], 10), v: 0.85, t0: 0 },
    { p: V3, path: descent(8, -2.5, [-1, 1], 3), v: 0.7, t0: 0, sitAt: L(7) + 0.1 },
  ];
  function visitors(tt) {
    for (const wk of walkers) {
      if (wk.sitAt != null && tt >= wk.sitAt - 0.6) {   // the woman stops and sits on the tread, facing the pool
        const e = wk.path.at(wk.path.total), pl = { x: e.p.x, z: e.p.z + 0.05, face: 0, y: e.p.y };
        act(wk.p, [[wk.sitAt - 0.6, 'idle'], [wk.sitAt, 'sitground']], tt, { place: pl, blend: 0.5 }); continue; }
      const s = Math.max(0, tt - wk.t0) * wk.v, st = wk.path.at(s), done = s >= wk.path.total;
      act(wk.p, done ? (wk.sitAt != null ? 'idle' : 'sitground') : 'walk', tt, { place: { x: st.p.x, z: st.p.z, face: done ? 0 : st.face, y: st.p.y }, v: done ? undefined : wk.v * (st.down ? 0.75 : 1) });
    }
  }
  let airMode = {};
  function well(tt) { visitors(tt); air(tt, airMode); }

  // ======================= your flat at noon (R) =======================
  const R = new THREE.Scene(); R.environment = env; R.environmentIntensity = 0.35;
  R.background = new THREE.Color('#E9D2AE');
  const plaster = surface('tex-plaster', [3, 2], { color: '#E8DCCB' }), terr = surface('tex-terrazzo', [3, 3]);
  mbox(-2.6, 2.6, -0.2, 0, -2.2, 2.0, terr, R); mbox(-2.6, 2.6, 0, 3.0, -2.4, -2.2, plaster, R); mbox(-2.8, -2.6, 0, 3.0, -2.4, 2.0, plaster, R);
  const roofM = mat('#8E8A84', { roughness: 0.9, emissive: '#FF3A10', emissiveIntensity: 0 });
  mbox(-2.8, 2.6, 3.0, 3.28, -2.4, 2.0, roofM, R);
  const winM = new THREE.MeshBasicMaterial({ color: '#FFF4D8' }); const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.2), winM); win.position.set(0.9, 1.75, -2.19); R.add(win);
  mbox(0.2, 1.6, 1.1, 1.15, -2.2, -2.1, mat('#5A4636'), R); mbox(0.2, 1.6, 2.35, 2.4, -2.2, -2.1, mat('#5A4636'), R);
  const bed = new THREE.Group(); R.add(bed); bed.position.set(0.9, 0, -1.0);
  mbox(-1.0, 1.0, 0, 0.32, -0.95, 0.95, mat('#6B4A33', { roughness: 0.7 }), bed); mbox(-0.95, 0.95, 0.32, 0.48, -0.9, 0.9, mat('#9FB7D6', { roughness: 0.95 }), bed); mbox(-0.7, 0.2, 0.48, 0.6, -0.85, -0.45, mat('#F1EEE8'), bed);
  const fan = new THREE.Group(); fan.position.set(0, 2.62, -0.4); R.add(fan); const fanM = mat('#E9E5DC', { roughness: 0.5 });
  mbox(-0.02, 0.02, 0.1, 0.38, -0.02, 0.02, fanM, fan); { const hub = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16), fanM, fan); hub.position.y = 0.05; }
  const blades = new THREE.Group(); fan.add(blades); for (let k = 0; k < 3; k++) { const b = mbox(0.1, 0.72, 0.0, 0.015, -0.06, 0.06, fanM, blades); b.parent.remove(b); const g = new THREE.Group(); g.rotation.y = (k / 3) * Math.PI * 2; g.add(b); blades.add(g); }
  const ac = new THREE.Group(); ac.position.set(-2.55, 2.35, -0.6); R.add(ac); mbox(0, 0.26, -0.2, 0.12, -0.5, 0.5, mat('#F2F2EE', { roughness: 0.4 }), ac);
  const flap = mbox(0.24, 0.27, -0.2, -0.16, -0.46, 0.46, mat('#D8D8D2'), ac);
  const acLed = new THREE.Mesh(new THREE.CircleGeometry(0.012, 10), new THREE.MeshBasicMaterial({ color: '#7CFFB0' })); acLed.position.set(0.262, 0.0, 0.4); acLed.rotation.y = Math.PI / 2; ac.add(acLed);
  // the electricity meter beside the door: its digits race
  const meter = new THREE.Group(); meter.position.set(-1.7, 1.55, -2.2); R.add(meter); mbox(-0.17, 0.17, -0.24, 0.24, 0, 0.12, mat('#2D3138', { roughness: 0.5 }), meter);
  const digC = document.createElement('canvas'); digC.width = 512; digC.height = 160; const digT = new THREE.CanvasTexture(digC); digT.colorSpace = THREE.SRGBColorSpace;
  const dig = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.0875), new THREE.MeshBasicMaterial({ map: digT })); dig.position.set(0, 0.07, 0.121); meter.add(dig);
  const disc = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 24), mat('#B8BEC6', { metalness: 0.7, roughness: 0.3 }), meter); disc.rotation.x = Math.PI / 2; disc.position.set(0, -0.09, 0.12);
  const discMark = mbox(0.05, 0.068, -0.005, 0.005, 0.124, 0.128, mat('#D7262E'), meter);
  const roomHeat = specks(260, focal, 0.06); R.add(roomHeat);
  R.add(new THREE.HemisphereLight('#FFE8C8', '#7A5A40', 0.8));
  const rSun = new THREE.DirectionalLight('#FFE6B8', 3.2); rSun.position.set(2.5, 6, -9); rSun.target.position.set(0, 0, 0); rSun.castShadow = true; rSun.shadow.mapSize.set(2048, 2048);
  Object.assign(rSun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); R.add(rSun, rSun.target);
  const rFill = new THREE.PointLight('#FFB070', 0, 8); rFill.position.set(0, 2.8, 0); R.add(rFill);
  const roomCrowd = people(R, { style: 'real' }); const you = roomCrowd.add(YOU, { at: [0.2, -0.2], seed: 5 }); outfit(you, { torso: BLUE, legs: '#2B3240' });
  let lastDig = '';
  function flat(tt) {
    const k = smooth(L(1) - 0.2, Le(1), tt);
    roofM.emissiveIntensity = 0.15 + 1.6 * k; rFill.intensity = 1.5 + 5 * k;
    blades.rotation.y = tt * 14; flap.rotation.z = -0.25 - 0.05 * Math.sin(tt * 3);
    const c = new THREE.Color(); for (let i = 0; i < roomHeat.n; i++) { const s = i * 1.913, ph = (tt * 0.35 + hash(s)) % 1;
      c.set(hash(s * 2) < 0.5 ? '#FF5A1E' : '#FFA040'); roomHeat.put(i, lerp(-2.4, 2.4, hash(s * 3.3)) + Math.sin(tt * 2 + s) * 0.08, 2.95 - ph * 2.6, lerp(-2.1, 1.4, hash(s * 5.1)), c, (0.25 + 0.6 * k) * Math.sin(Math.PI * ph)); }
    roomHeat.done();
    const units = Math.floor(48371 + Math.max(0, tt - L(1)) * 9.7 * (1 + 4 * smooth(t.bijli1 - 0.3, Le(1), tt))), s = String(units).padStart(6, '0');
    if (s !== lastDig) { lastDig = s; const x = digC.getContext('2d'); x.fillStyle = '#0C1A10'; x.fillRect(0, 0, 512, 160); x.font = '700 118px "Courier New", monospace'; x.textBaseline = 'middle'; x.textAlign = 'center';
      for (let j = 0; j < 6; j++) { x.fillStyle = j === 5 ? '#FF6B4A' : '#7CFFB0'; x.fillText(s[j], 48 + j * 83, 84); } digT.needsUpdate = true; }
    discMark.position.set(Math.cos(tt * 12 * (1 + 3 * k)) * 0.03, -0.09 + Math.sin(tt * 12 * (1 + 3 * k)) * 0.03, 0.126);
    act(you, 'sit', tt, { place: { x: 0.25, z: -0.05, face: 0.25, y: 0.02 } });
  }

  // ---------- sound ----------
  const cues = []; const cue = (time, type, o = {}) => cues.push({ t: +Math.max(0, time).toFixed(3), type, ...o });
  const SN = 'sonniss/gdc2024/';
  const cicadas = (t0, t1, level = -24) => cue(t0, 'file', { file: SN + 'Jake Fielding - Sounds of Spain/AMBBird_Cicadas, Crickets, Insects, Birds, Nature,_Jake Fielding_Sounds of Spain_02.wav', kind: 'ambience', dur: t1 - t0, loop: true, fade: 0.2, level, fallback: 'wind' });
  cicadas(0, L(1) - 0.05, -21); cue(0.05, 'gust', { gain: 0.7 }); cue(1.6, 'wind', { dur: L(1) - 1.6, gain: 0.35 });
  cue(L(1), 'file', { file: SN + 'Jake Fielding - Circus Ambiences/MACHFan_Generator, Air Conditioning, Motor, Hum_JF_Circus_02.wav', kind: 'ambience', dur: Le(1) - L(1) + 0.1, fade: 0.15, level: -22, fallback: 'hum' });
  cue(L(1) + 0.2, 'sizzle', { dur: Le(1) - L(1), gain: 0.35 }); for (let k = 0; k < 9; k++) cue(t.bijli1 - 0.1 + k * 0.16, 'tick', { gain: 0.35 + 0.05 * (k % 3) });
  cicadas(L(2), L(4), -23); cue(L(2) + 0.1, 'gust', { gain: 0.5 }); cue(L(3) + 0.05, 'slide', { gain: 0.6 }); cue(L(3) + 0.3, 'riser', { dur: Le(3) - L(3), gain: 0.25 });
  cue(L(4), 'sizzle', { dur: Le(4) - L(4) + 0.2, gain: 0.5 }); cue(L(4), 'hum', { dur: Le(5) - L(4), gain: 0.25 });
  for (let k = 0; k < 4; k++) cue(t.mausam5 + k * 0.42, 'whoosh', { gain: 0.35 }); cue(t.nahi5 - 0.05, 'subdrop', { gain: 0.45 });
  cicadas(L(6), L(8), -24); cue(L(6) + 0.2, 'riser', { dur: t.chab6 - L(6), gain: 0.3 }); cue(t.chab6, 'snick', { gain: 0.5 });
  cue(L(7) + 0.1, 'cloth', { gain: 0.5 }); cue(L(7) + 0.2, 'water', { dur: Le(7) - L(7), gain: 0.3 });
  cue(L(8) + 0.1, 'whoosh', { gain: 0.6 }); cue(L(8) + 0.3, 'water', { dur: Le(9) - L(8), gain: 0.4 }); cue(t.bhap9 - 0.1, 'steam', { dur: Le(9) - t.bhap9, gain: 0.18 });
  cue(t.garmi9, 'drip', { gain: 0.5 }); cue(L(10), 'wind', { dur: Le(10) - L(10) + 0.2, gain: 0.45, lp: 1800 }); cue(t.bhari10, 'gust', { gain: 0.45, lp: 2500 }); cue(t.niche10, 'subdrop', { gain: 0.3 });
  cue(L(11) + 0.1, 'slide', { gain: 0.4 }); cue(L(11), 'hum', { dur: Le(11) - L(11), gain: 0.2 }); cicadas(L(11), Le(11), -26);
  cue(L(12) - 0.4, 'silence', { dur: 0.4, fade: 0.05 }); cue(L(12) + 0.02, 'subdrop', { gain: 0.5 }); cue(L(12) + 0.1, 'water', { dur: Le(12) - L(12), gain: 0.35 }); cue(t.cooler12 - 0.2, 'riser', { dur: 0.5, gain: 0.25 });
  cicadas(L(13), DUR, -25); cue(L(13), 'wind', { dur: DUR - L(13), gain: 0.25 });

  // ---------- shots ----------
  const LOOK = (o = {}) => ({ tone: 'neutral', ao: 0, aperture: 0, bloom: 0.22, bloomThreshold: 0.92, exposure: 1.0, vignette: 0.22, warm: 0.05, ...o });
  const shots = [];
  const shot = (at, id, scene, keys, o = {}) => { const cam = rail(keys, { shake: o.shake, near: o.near ?? 0.1, far: o.far ?? 1500 });
    shots.push({ at, id, note: o.note || id, scene, cam, dip: o.dip ?? true, whoosh: o.whoosh ?? true, cues: at === 0 ? cues : [],
      update(lt, tt) { cam.go(tt); (o.state || (() => {}))(tt); const look = LOOK(o.look ? o.look(tt) : {}); look.blur = cam.blur(tt, 0.7); return look; },
      overlay: (ctx, lt, d, tt) => { if (!window.__cleanThumb) o.overlay?.(ctx, cam, tt); } }); };
  const P = (x, y, z) => [x, y, z], K = (time, p, l, fov = 32, ease, roll) => [time, { p, l, fov, ease, roll }];
  const inOut = (a0, b0, tt, f = 0.3) => smooth(a0 - f, a0 + 0.1, tt) * (1 - smooth(b0 - 0.2, b0 + 0.05, tt));
  const photo = await new Promise((res) => { const p = (script.photos || [])[0]; if (!p?.file) return res(null); const im = new Image(); im.onload = () => res({ im, note: p.note }); im.onerror = () => res(null); im.src = `data/photos/${p.file}`; });
  const hand = (k) => () => k;
  /** the state of the world for a line: air mode, heat in the section, the cool pool */
  const sec = (o) => { secU.uHeat.value = o.heat ?? 0; secU.uSeason.value = o.season ?? 1; secU.uTen.value = o.ten ?? 0; secU.uWall.value = o.wall ?? 0; secU.uWallHot.value = o.wallHot ?? 0; };
  const pool = (h) => { coolM.opacity = h > 0 ? 0.26 : 0; for (let i = 0; i < NL; i++) { const b = coolPool[i], top = BOT + h; b.visible = h > 0 && yBot(i) < top; if (b.visible) { const y1 = Math.min(yTop(i), top), y0 = yBot(i); b.scale.y = (y1 - y0) / LH; b.position.y = (y0 + y1) / 2; } } };
  const world = (tt, o = {}) => { sun.position.set(o.sunX ?? -34, 92, 44); AIR.material.uniforms.uSize.value = (o.speck ?? 0.6) * focal; vapour.U.uSize.value = (o.vap ?? 0.9) * focal; airMode = o.air || {}; sec(o); pool(o.pool ?? 0); well(tt);
    vapour.set(tt, o.vapour ?? 0, { uO: V(0, WL + 0.05, -a(NL - 1) / 2), uD: V(0, 1, 0), uSpeed: 0.35, uSpread: 0.12, uLife: 5.0, uR0: 4.2, uZNeg: 1 });
    rays.set(tt, o.rays ?? 0); };

  // 0 · hook: the whole stepwell cut open at noon; push in and crane down toward the people on the steps
  shot(0, 'hook', S, [K(0, P(0, 10, 122), P(0, -15, -6), 30), K(Le(0) + 0.15, P(2, 0, 80), P(1.5, -15.5, -6), 30, 'out')],
    { state: (tt) => world(tt, { air: { hot: 1 }, heat: 0.0, speck: 0.8 }), dip: false, note: 'hook: the stepwell cut open, people walking down in the heat' });
  // 1 · your flat at noon: pull back from you on the bed to the room under the glowing roof; cut to the racing meter
  shot(L(1) - 0.05, 'flat', R, [K(L(1) - 0.05, P(1.15, 1.55, 1.9), P(0.25, 1.05, -0.3), 40), K(t.bijli1 - 0.02, P(1.5, 2.1, 4.6), P(-0.1, 1.5, -0.8), 42, 'out')],
    { state: flat, shake: hand(0.012), near: 0.05, far: 60, look: (tt) => ({ warm: 0.12 + 0.08 * smooth(L(1), Le(1), tt), exposure: 1.02 }), note: 'your room an oven' });
  shot(t.bijli1, 'meter', R, [K(t.bijli1, P(-1.35, 1.65, -1.2), P(-1.7, 1.56, -2.2), 34), K(Le(1) + 0.15, P(-1.55, 1.62, -1.45), P(-1.7, 1.57, -2.2), 32, 'in')],
    { state: flat, shake: hand(0.006), near: 0.03, far: 60, look: () => ({ warm: 0.18 }), note: 'the meter races: the bill climbs' });
  // 2 · back to the dollhouse: orbit from street level down to the shaded lower steps
  shot(L(2) - 0.05, 'orbit', S, [K(L(2) - 0.05, P(-22, 6, 60), P(4, -6, -8), 34), K(Le(2) + 0.2, P(14, -2, 58), P(-2, -14, -8), 34, 'inout')],
    { state: (tt) => world(tt, { air: { hot: 1 }, speck: 0.5 }), note: 'how does it stay cool without power?' });
  // 3 · the real photograph; behind it the camera tilts down the 13 levels
  shot(L(3) - 0.05, 'photo', S, [K(L(3) - 0.05, P(0, 8, 104), P(0, -6, -6), 30), K(Le(3) + 0.2, P(0, 2, 100), P(0, -17, -6), 30)],
    { state: (tt) => world(tt, { air: { hot: 0.8 }, speck: 0.8 }), note: 'it is Chand Baori, 13 storeys deep (real photo)',
      overlay: (ctx, cam, tt) => photoCard(ctx, photo?.im, inOut(L(3) + 0.05, Le(3) + 0.15, tt, 0.2), smooth(L(3), Le(3), tt), 'असली चाँद बावड़ी · आभानेरी, राजस्थान', photo?.note) });
  // 4 · the earth in section right of the well: sun streaks hammer the ground; only a thin top layer glows red
  shot(L(4) - 0.05, 'sun', S, [K(L(4) - 0.05, P(40, 14, 34), P(32, 2, -4), 34), K(Le(4) + 0.15, P(33, 1, 26), P(31, -3.5, 0), 34, 'inout')],
    { state: (tt) => world(tt, { air: { hot: 0.6 }, speck: 0.35, heat: smooth(L(4), t.tapa4, tt), rays: 1 }), note: 'the sun heats only the top' });
  // 5 · crane down the section: summer and winter flicker at the top; below the 10 m line one steady colour
  const season = (tt) => (tt < t.mausam5 - 0.1 ? 1 : Math.cos((tt - t.mausam5 + 0.1) * Math.PI * 2 / 0.84));
  shot(L(5) - 0.05, 'depth', S, [K(L(5) - 0.05, P(30, 0, 27), P(28, -4, 0), 34), K(Le(5) + 0.15, P(27, -9, 30), P(26, -10, 0), 36)],
    { state: (tt) => world(tt, { heat: 1, season: season(tt), ten: smooth(L(5), L(5) + 0.4, tt) }), dip: false, whoosh: false, note: 'below 10 m the seasons never arrive',
      overlay: (ctx, cam, tt) => partLabel(ctx, toScreen(cam, V(36, -10, 0)), '10 मीटर', '#2752D8', inOut(L(5) + 0.3, Le(5) + 0.1, tt, 0.2), { dy: -150 }) });
  // 6 · pull back to the whole dollhouse: the deep earth calm and cool round the lower terraces; the readout
  shot(L(6) - 0.05, 'mean', S, [K(L(6) - 0.05, P(18, -4, 52), P(14, -10, 0), 34), K(Le(6) + 0.2, P(0, 10, 118), P(0, -14, -6), 30, 'out')],
    { state: (tt) => world(tt, { air: { hot: 1 }, speck: 0.7, heat: 1, season: 1 }), note: 'the deep ground sits near the yearly mean',
      overlay: (ctx, cam, tt) => partLabel(ctx, toScreen(cam, V(24, -16, 0)), '≈ 26°C · साल भर', '#1F8FBF', inOut(t.chab6 - 0.15, Le(6) + 0.15, tt, 0.2), { dy: -140 }) });
  // 7 · the woman in red sits down on a low step in the shade
  const SL = walkers[2].path.at(walkers[2].path.total).p;
  shot(L(7) - 0.05, 'sit', S, [K(L(7) - 0.05, P(SL.x + 5.5, SL.y + 2.4, SL.z + 9), P(SL.x, SL.y + 0.7, SL.z), 32), K(Le(7) + 0.2, P(SL.x + 3.2, SL.y + 1.5, SL.z + 5.2), P(SL.x, SL.y + 0.6, SL.z), 30, 'out')],
    { state: (tt) => world(tt, { heat: 0.5, speck: 0.1 }), note: 'a baoli in your city? (mid ask)' });
  // 8 · whip down the terraces; push low over the pool
  shot(L(8) - 0.05, 'whip', S, [K(L(8) - 0.05, P(8, -6, 22), P(4, -4, -8), 36), K(L(8) + 0.35, P(7, -10, 22), P(0, -18.6, -4), 36, 'in'), K(Le(8) + 0.2, P(3, -15.5, 9), P(0, -18.8, -3), 36)],
    { state: (tt) => world(tt, { heat: 0.5, speck: 0.08, air: { evap: smooth(t.paani8 - 0.4, Le(8), tt) * 0.4 } }), note: 'but the second trick: the water' });
  // 9 · over the water: vapour rises, warm specks sink and turn blue
  shot(L(9) - 0.05, 'evap', S, [K(L(9) - 0.05, P(4, -16.4, 6), P(0, -17.6, -3), 36), K(Le(9) + 0.2, P(-3.5, -14.8, 7), P(0, -17.0, -3), 38)],
    { state: (tt) => world(tt, { heat: 0.5, speck: 0.07, vap: 0.3, air: { evap: 1 }, vapour: 1 }), dip: false, whoosh: false, note: 'evaporation carries the heat away' });
  // 10 · the dollhouse: cool air pours down the steps and fills the shaft from the bottom; heat floats over the street
  shot(L(10) - 0.05, 'pour', S, [K(L(10) - 0.05, P(0, -2, 74), P(0, -14, -6), 34), K(Le(10) + 0.2, P(0, 10, 118), P(0, -14, -6), 30, 'inout')],
    { state: (tt) => world(tt, { heat: 1, speck: 0.75, air: { hot: 1, pour: smooth(L(10) - 0.2, L(10) + 0.6, tt), evap: 0.5 }, vapour: 0.6, pool: lerp(0.5, 9.5, smooth(L(10), Le(10) + 0.3, tt)) }), note: 'cool air is heavy: it sinks down the steps' });
  // 11 · the stone lining in section beside the right wall: the sun crosses, the face warms a little, the stone stays cool
  const wallY = yBot(6) + 0.7, wallX = a(6) + 0.5;
  shot(L(11) - 0.05, 'stone', S, [K(L(11) - 0.05, P(wallX - 3, wallY + 1.5, 13), P(wallX - 0.5, wallY, 0), 34), K(Le(11) + 0.2, P(wallX + 3, wallY + 0.5, 17), P(wallX + 0.5, wallY - 1, 0), 36)],
    { state: (tt) => { const k = smooth(L(11), Le(11), tt); world(tt, { sunX: lerp(-60, 60, k), heat: 1, wall: 1, wallHot: Math.sin(Math.PI * k), air: { pour: 0.6 }, speck: 0.25 }); },
      note: 'thick stone holds the cool all day',
      overlay: (ctx, cam, tt) => partLabel(ctx, toScreen(cam, V(wallX, wallY + 0.4, 0)), 'मोटा पत्थर', '#8C6A4E', inOut(L(11) + 0.2, Le(11) + 0.1, tt, 0.2), { dy: -220 }) });
  // 12 · payoff: pull all the way out to the whole dollhouse
  shot(L(12) - 0.05, 'payoff', S, [K(L(12) - 0.05, P(0, -12, 30), P(0, -16, -4), 34), K(Le(12) + 0.25, P(0, 8, 122), P(0, -14, -6), 30, 'out')],
    { state: (tt) => world(tt, { heat: 1, speck: 0.7, air: { hot: 1, pour: 0.7, evap: 0.6 }, vapour: 0.8, pool: 9.5 }), note: 'payoff: the earth is its AC, the water its cooler' });
  // 13 · crane high over the stepwell into the hazy sky; the end card
  shot(Le(12) + 0.25, 'end', S, [K(Le(12) + 0.25, P(0, 8, 122), P(0, -14, -6), 30), K(DUR, P(-28, 70, 96), P(0, -6, -10), 34, 'inout')],
    { state: (tt) => world(tt, { heat: 0.6, speck: 0.8, air: { hot: 1, pour: 0.5 }, vapour: 0.6, pool: 9.5 }), dip: false, whoosh: false, note: 'end card' });

  // thumbnails show the clean picture
  const iv = setInterval(() => { if (!window.OP?.thumbFrame || OP.thumbFrame.wrapped) return; const f = OP.thumbFrame;
    OP.thumbFrame = async (...x) => { window.__cleanThumb = true; try { return await f(...x); } finally { window.__cleanThumb = false; } }; OP.thumbFrame.wrapped = true; clearInterval(iv); }, 20);
  return shots;
}
