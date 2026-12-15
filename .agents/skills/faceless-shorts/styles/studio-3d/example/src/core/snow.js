// The snow world (2026-11-29, first one-world Short at the teardown bar: "How a house of snow keeps you warm", Survive
// It). Everything is in metres, built from geometry and seeded canvas textures, every moving part a pure function of the
// time it is given, so frames render in any order (capture.mjs probe).
//   SNOW              the igloo's real dimensions (inner base radius 1.75 m, inner height 2.05 m, blocks 0.78 x 0.40 x
//                     0.24 m: Inuit blocks were about 90 x 50 x 20 cm) and the levels (floor dug 0.3 m, tunnel floor
//                     0.9 m below the snow, sleeping platform 0.35 m above it)
//   sky()             a gradient sky dome with a low sun glow, stars and an aurora (day..night by uniforms)
//   ground()          the snowpack as one closed slab (sastrugi ripples, the floor pit, the entrance trench), so a
//                     cutaway (world.js) shows a solid section; lids() fill the pit and the trench before they are dug
//   igloo()           the dome as real blocks laid in one rising spiral (each a curved piece of the shell, seams between
//                     them), the key block, the glaze skin, the entrance tunnel's arch blocks, platform, hide, lamp,
//                     vent and ice window
//   flakes(), spindrift()  a ground blizzard: blowing snow in the air and snow streaming over the surface
//   burst()           snow puffs (a block set down, a wall collapsing), pure functions of time
//   flow()            animated air arrows (warm out, cold in) along a path; haze() a soft coloured air volume
//   qulliq(), knife(), hide()  the seal-oil stone lamp with a moss wick and live flames, the snow knife, a caribou hide
import * as THREE from 'three';

export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, t) => { const k = clamp((t - a) / Math.max(1e-4, b - a)); return k * k * (3 - 2 * k); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const SNOW = { R0: 1.75, HI: 2.05, T: 0.24, BH: 0.40, BL: 0.78, GAP: 0.018, FLOOR: -0.3, TUNNEL: -0.9, PLATFORM: 0.35, KEY_R: 0.30,
  trench: { x0: 1.45, x1: 4.6, w: 0.86, ramp: 3.6 }, door: 0 };   // the trench runs along +x on the cut plane (z = 0); its floor rises to the surface from x = ramp to x1

// ---------- seeded textures ----------
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function tex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
/** a tileable value-noise field 0..1 (size x size), octaves summed */
function noiseField(size, seed, octaves = [[8, 0.5], [16, 0.3], [32, 0.2]]) {
  const out = new Float32Array(size * size);
  for (const [cells, amp] of octaves) {
    const R = rng(seed + cells * 7), g = Array.from({ length: cells * cells }, () => R()), at = (i, j) => g[((j % cells) + cells) % cells * cells + ((i % cells) + cells) % cells];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * cells, fy = y / size * cells, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
      out[y * size + x] += amp * lerp(lerp(at(i, j), at(i + 1, j), su), lerp(at(i, j + 1), at(i + 1, j + 1), su), sv);
    }
  }
  return out;
}
/** a normal map from a height field (tileable) */
function normalFrom(hf, size, strength = 2) {
  return tex(size, size, (x) => { const im = x.createImageData(size, size), H = (i, j) => hf[((j + size) % size) * size + ((i + size) % size)];
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const dx = (H(i + 1, j) - H(i - 1, j)) * strength, dy = (H(i, j + 1) - H(i, j - 1)) * strength, l = Math.hypot(dx, dy, 1), k = (j * size + i) * 4;
      im.data[k] = (-dx / l * 0.5 + 0.5) * 255; im.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0); }, { srgb: false });
}
let TX = null;
/** the shared textures (built once per page) */
export function textures() {
  if (TX) return TX;
  const N = 256, grain = noiseField(N, 11, [[16, 0.4], [48, 0.35], [128, 0.25]]), drift = noiseField(N, 23, [[4, 0.55], [8, 0.3], [16, 0.15]]);
  const snowN = normalFrom(grain, N, 3); snowN.wrapS = snowN.wrapT = THREE.RepeatWrapping;
  // blocks: fine grain plus the knife's saw marks, diagonal strokes across each face
  const cut = noiseField(N, 37, [[24, 0.5], [64, 0.5]]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cut[y * N + x] += 0.05 * Math.sin((x + y * 0.6) * 0.3 + 3 * grain[y * N + x]);
  const blockN = normalFrom(cut, N, 4); blockN.wrapS = blockN.wrapT = THREE.RepeatWrapping;
  // blowing snow: soft streaks stretched along the wind (x), alpha
  const streak = tex(512, 512, (x, w, h) => { const im = x.createImageData(w, h), f = noiseField(128, 5, [[4, 0.5], [8, 0.3], [32, 0.2]]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = f[(Math.floor(j / 4) % 128) * 128 + (Math.floor(i / 16) % 128)], k = (j * w + i) * 4, a = clamp((v - 0.45) * 2.6); im.data[k] = im.data[k + 1] = im.data[k + 2] = a * 255; im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0); }, { srgb: false, repeat: [3, 3] });
  const fur = normalFrom(noiseField(N, 91, [[32, 0.3], [96, 0.7]]), N, 6); fur.wrapS = fur.wrapT = THREE.RepeatWrapping;
  TX = { snowN, blockN, streak, fur, drift };
  return TX;
}

// ---------- materials ----------
export function snowMat({ color = '#EEF3F8', rough = 0.82, normal = 'snowN', repeat = 6, ns = 0.35 } = {}) {
  const T = textures(), n = T[normal].clone(); n.needsUpdate = true; n.repeat.set(repeat, repeat); n.wrapS = n.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ color, roughness: rough, normalMap: n, normalScale: new THREE.Vector2(ns, ns) });
}

/** the blocks' material: snow with a darker groove along every edge of each block face (uv 0..1 per face), the seams
 *  that make a snow house read as blocks at any distance */
export function blockMat(o = {}) {
  const m = snowMat({ normal: 'blockN', ns: 0.35, ...o, repeat: 1 }), seam = o.seam ?? 0.4;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 eu = min(vNormalMapUv, 1.0 - vNormalMapUv); float edge = 1.0 - smoothstep(0.0, 0.035, min(eu.x * 0.5, eu.y));
      diffuseColor.rgb *= 1.0 - ${seam.toFixed(2)} * edge;`);
  };
  m.customProgramCacheKey = () => `block-${seam}`; return m;
}
// ---------- the sky ----------
/** a gradient dome: uniforms zenith, horizon, sun (direction), sunCol, glow, stars (0..1), aurora (0..1), time */
export function sky(radius = 1500) {
  const u = { zenith: { value: new THREE.Color('#5E9BD6') }, horizon: { value: new THREE.Color('#DDEBF6') }, sun: { value: V(-0.6, 0.18, 0.78).normalize() },
    sunCol: { value: new THREE.Color('#FFD7A8') }, glow: { value: 1 }, stars: { value: 0 }, aurora: { value: 0 }, time: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 zenith, horizon, sun, sunCol; uniform float glow, stars, aurora, time; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
      void main(){ float y = clamp(vD.y, 0.0, 1.0); vec3 c = mix(horizon, zenith, pow(y, 0.55));
        float s = max(dot(normalize(vD), sun), 0.0); c += sunCol * (pow(s, 8.0) * 0.35 + pow(s, 120.0) * 1.4) * glow;
        if (stars > 0.0) { vec3 q = floor(vD * 420.0); float st = step(0.9965, h(q)) * smoothstep(0.05, 0.3, y); c += vec3(st) * stars * (0.6 + 0.4 * sin(time * 3.0 + h(q + 1.0) * 30.0)); }
        if (aurora > 0.0) { float a = atan(vD.z, vD.x); float band = exp(-pow((y - 0.42 - 0.08 * sin(a * 3.0 + time * 0.15)) * 7.0, 2.0));
          float curtain = 0.55 + 0.45 * sin(a * 23.0 + sin(a * 7.0 + time * 0.4) * 2.0 + time * 0.3); c += mix(vec3(0.1, 0.95, 0.55), vec3(0.45, 0.3, 0.95), smoothstep(0.38, 0.6, y)) * band * curtain * aurora * 0.55; }
        gl_FragColor = vec4(c, 1.0); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), m); o.renderOrder = -10; o.frustumCulled = false; o.userData.noCut = true; o.u = u; return o;
}

// ---------- the ground: one closed slab ----------
/** snow surface height at x, z (the pit and the trench included when dug is true) */
export function groundHeight(x, z, { pit = true, trench = true } = {}) {
  const { R0, FLOOR, TUNNEL, trench: Tr } = SNOW, r = Math.hypot(x, z);
  const n = 0.05 * Math.sin(x * 0.9 + Math.sin(z * 0.4) * 2) * Math.sin(z * 1.7 + x * 0.3) + 0.03 * Math.sin(x * 3.1 - z * 2.3);
  let y = n * smooth(2.4, 5, r);   // wind ripples (sastrugi), flattened near the igloo
  if (pit && r < R0 + 0.02) y = FLOOR;
  if (trench && x > Tr.x0 && x < Tr.x1 && Math.abs(z) < Tr.w / 2) y = Math.min(y, lerp(TUNNEL, 0, smooth(Tr.ramp, Tr.x1, x)));
  return y;
}
/** a closed snow slab over [-S, S]^2: dense near the igloo (5 cm), coarse far out; bottom at y = -1.6 */
export function ground({ S = 60, dense = 6, step = 0.05, mat = null } = {}) {
  const axis = []; for (let v = -S; v < -dense; v += 1.5) axis.push(v); for (let v = -dense; v <= dense + 1e-6; v += step) axis.push(+v.toFixed(4)); for (let v = dense + 1.5; v <= S; v += 1.5) axis.push(v);
  const n = axis.length, pos = [], idx = [], B = -1.6;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pos.push(axis[i], groundHeight(axis[i], axis[j]), axis[j]);
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
  // skirts and bottom, so the slab is watertight (the cutaway's cap needs a closed solid)
  const base = pos.length / 3, ring = [];
  for (let i = 0; i < n; i++) ring.push(i); for (let j = 1; j < n; j++) ring.push(j * n + n - 1); for (let i = n - 2; i >= 0; i--) ring.push((n - 1) * n + i); for (let j = n - 2; j > 0; j--) ring.push(j * n);
  ring.forEach((k) => pos.push(pos[k * 3], B, pos[k * 3 + 2]));
  for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length], c = base + k, d = base + (k + 1) % ring.length; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const bot = pos.length / 3; pos.push(-S, B, -S, S, B, -S, S, B, S, -S, B, S); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); idx.push(bot, bot + 1, bot + 2, bot, bot + 2, bot + 3);
  g.setIndex(idx); g.computeVertexNormals();
  const uv = new Float32Array(pos.length / 3 * 2); for (let k = 0; k < pos.length / 3; k++) { uv[k * 2] = pos[k * 3] / 2; uv[k * 2 + 1] = pos[k * 3 + 2] / 2; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, mat || snowMat({ repeat: 1 })); m.receiveShadow = true; m.castShadow = false; return m;
}
/** closed lids filling the pit and the trench before they are dug: k 1 = full, 0 = dug out (hidden) */
export function lids(mat) {
  const { R0, FLOOR, TUNNEL, trench: Tr } = SNOW;
  const pit = new THREE.Mesh(new THREE.CylinderGeometry(R0 + 0.02, R0 + 0.02, -FLOOR, 64), mat); pit.position.y = FLOOR / 2; pit.receiveShadow = true;
  const tr = new THREE.Mesh(new THREE.BoxGeometry(Tr.x1 - Tr.x0, -TUNNEL, Tr.w), mat); tr.position.set((Tr.x0 + Tr.x1) / 2, TUNNEL / 2 - 0.001, 0); tr.receiveShadow = true;
  const g = new THREE.Group(); g.add(pit, tr);
  /** pit: 1 filled .. 0 dug; trench: how much of its length is still filled (digging runs from the igloo outwards) */
  g.set = (kPit, kTrench) => { pit.visible = kPit > 0.001; pit.scale.y = Math.max(kPit, 0.001); pit.position.y = FLOOR * (1 - kPit / 2) + 0.0005;
    tr.visible = kTrench > 0.001; const L = Tr.x1 - Tr.x0; tr.scale.x = Math.max(kTrench, 0.001); tr.position.x = Tr.x1 - L * kTrench / 2; };
  return g;
}

// ---------- the dome: profile, spiral of blocks ----------
const prof = (() => {   // the inner surface's profile: r(θ), y(θ) for θ 0 (base) .. π/2 (top); taller than a hemisphere, like a catenary
  const { R0, HI } = SNOW, N = 600, th = [], s = [0], P = (t) => [R0 * Math.pow(Math.cos(t), 0.82), HI * Math.sin(t)];
  for (let i = 0; i <= N; i++) th.push(i / N * Math.PI / 2);
  for (let i = 1; i <= N; i++) { const a = P(th[i - 1]), b = P(th[i]); s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const thetaAt = (x) => { x = clamp(x, 0, s[N]); let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m] < x) lo = m; else hi = m; } return lerp(th[lo], th[hi], (x - s[lo]) / Math.max(1e-9, s[hi] - s[lo])); };
  const normal = (t) => { const e = 1e-4, a = P(Math.max(0, t - e)), b = P(Math.min(Math.PI / 2, t + e)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; };
  return { P, total: s[N], thetaAt, normal };
})();
export const domeProfile = prof;
/** a point of the shell: angle a round the y axis, arc length s up the inner profile, depth d (0 inner .. T outer) */
export function shellPoint(a, s, d = 0) { const t = prof.thetaAt(s), [r, y] = prof.P(t), [nr, ny] = prof.normal(t), R = r + nr * d; return V(R * Math.cos(a), y + ny * d, R * Math.sin(a)); }
const sKey = (() => { let s = 0; while (prof.P(prof.thetaAt(s))[0] > SNOW.KEY_R) s += 0.005; return s; })();
/** one curved block of the shell between angles a0..a1, its bottom and top edges given as functions of the angle */
function shellBlock(a0, a1, bot, top, { gap = SNOW.GAP, na = 6, ns = 4, T = SNOW.T } = {}) {
  const pos = [], uv = [], idx = [], groups = [], r0 = prof.P(prof.thetaAt(bot((a0 + a1) / 2)))[0] + T / 2, ga = gap / 2 / Math.max(0.2, r0);
  const A0 = a0 + ga, A1 = a1 - ga, S = (a, v) => lerp(bot(a) + gap / 2, top(a) - gap / 2, v);
  // flip: the winding that turns the face's normal outwards from the solid (checked from outside and inside,
  // 2026-11-29: the cutaway caps and back-face culling both need every face's front side out)
  const face = (fn, nu, nv, flip, group = 0) => { const b = pos.length / 3, start = idx.length;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; if (flip) idx.push(a, c, a + 1, a + 1, c, c + 1); else idx.push(a, a + 1, c, a + 1, c + 1, c); }
    groups.push([start, idx.length - start, group]); };
  const A = (u) => lerp(A0, A1, u);
  face((u, v) => shellPoint(A(u), S(A(u), v), T), na, ns, true);              // outer
  face((u, v) => shellPoint(A(u), S(A(u), v), 0), na, ns, false, 1);          // inner (the glaze material)
  face((u, v) => shellPoint(A(u), S(A(u), 1), v * T), na, 1, false);          // top edge
  face((u, v) => shellPoint(A(u), S(A(u), 0), v * T), na, 1, true);           // bottom edge
  face((u, v) => shellPoint(A0, S(A0, u), v * T), ns, 1, false);              // side a0
  face((u, v) => shellPoint(A1, S(A1, u), v * T), ns, 1, true);               // side a1
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  for (const [s, c, m] of groups) g.addGroup(s, c, m); g.computeVertexNormals();
  const c = new THREE.Vector3(); g.computeBoundingBox(); g.boundingBox.getCenter(c); g.translate(-c.x, -c.y, -c.z); return [g, c];
}
/** the spiral: blocks laid in one continuous course that climbs one block height per turn (the first ring cut to a
 *  slope, so the second starts on it); returns [{ a0, a1, s, c (centre), geo }] in laying order, plus the key block */
export function spiralBlocks() {
  const { BH, BL } = SNOW, out = [], o = 0.06, TOP = (a) => Math.min(sKey, BH * a / (2 * Math.PI) + o), BOT = (a) => (a < 2 * Math.PI - 1e-6 ? 0 : TOP(a - 2 * Math.PI));
  const first = Math.round(2 * Math.PI * (SNOW.R0 + SNOW.T / 2) / BL);
  let a = 0;
  for (let k = 0; k < 400; k++) {
    const sb = BOT(a); if (sb > sKey - 0.12) break;
    const r = prof.P(prof.thetaAt(sb + BH / 2))[0] + SNOW.T / 2; let da = a < 2 * Math.PI - 1e-6 ? 2 * Math.PI / first : Math.min(BL / Math.max(0.25, r), Math.PI / 2.2);
    if (a < 2 * Math.PI && a + da > 2 * Math.PI) da = 2 * Math.PI - a;
    const [geo, c] = shellBlock(a, a + da, BOT, TOP); out.push({ a0: a, a1: a + da, s: sb, c, geo }); a += da;
  }
  // the key block: the cap above sKey, cut to fit the hole, slightly proud of the shell
  const pts = []; for (let i = 0; i <= 12; i++) { const s = lerp(sKey - 0.02, prof.total, i / 12), p = shellPoint(0, s, SNOW.T); pts.push(new THREE.Vector2(Math.max(0.001, p.x), p.y)); }
  for (let i = 12; i >= 0; i--) { const s = lerp(sKey - 0.02, prof.total, i / 12), p = shellPoint(0, s, 0); pts.push(new THREE.Vector2(Math.max(0.001, p.x), p.y)); }
  pts.push(pts[0].clone()); pts.reverse();   // closed outline, ordered so the lathe's faces point out of the solid (the cutaway cap needs it)
  const kg = new THREE.LatheGeometry(pts, 40); kg.computeBoundingBox(); const kc = new THREE.Vector3(); kg.boundingBox.getCenter(kc); kg.translate(-kc.x, -kc.y, -kc.z);
  return { blocks: out, key: { geo: kg, c: kc }, sKey };
}
/** the smooth inner skin (the glaze that forms when the lamp melts the surface and it freezes again) */
export function glazeSkin(mat) {
  const pts = []; for (let i = 0; i <= 48; i++) { const p = shellPoint(0, prof.total * i / 48, -0.006); pts.push(new THREE.Vector2(Math.max(0.001, p.x), p.y)); }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), mat); return m;
}
/** the tunnel's roof: arch blocks over the trench, laid from the igloo outwards (n segments), each a closed half-ring */
export function tunnelArch(mat, { n = 5 } = {}) {
  const { trench: Tr } = SNOW, g = new THREE.Group(), x0 = SNOW.R0 + 0.1, x1 = Tr.ramp + 0.2, L = (x1 - x0) / n, rIn = Tr.w / 2 + 0.02, th = 0.2;
  for (let i = 0; i < n; i++) {
    const sh = new THREE.Shape(); sh.absarc(0, 0, rIn + th, 0, Math.PI, false); sh.absarc(0, 0, rIn, Math.PI, 0, true);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: L - SNOW.GAP, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: 18 });
    geo.rotateY(Math.PI / 2); geo.translate(0, 0.0, 0);
    const m = new THREE.Mesh(geo, mat); m.position.set(x0 + i * L, 0, 0); m.castShadow = m.receiveShadow = true; m.userData.home = m.position.clone(); g.add(m);
  }
  return g;
}

// ---------- blowing snow ----------
/** snow in the air: points blown by the wind, wrapped in a box that follows the camera's target (pure function of
 *  uniforms time and centre); none inside the dome */
export function flakes(n = 9000, { box = [26, 12, 26], size = 9 } = {}) {
  const R = rng(77), seed = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) seed[i] = R();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  const u = { time: { value: 0 }, centre: { value: V(0, 2, 0) }, box: { value: V(...box) }, wind: { value: V(9, -1.2, 2) }, size: { value: size }, opacity: { value: 0.85 }, dome: { value: new THREE.Vector4(0, 0, 0, SNOW.R0 + 0.25) }, color: { value: new THREE.Color('#FFFFFF') } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `uniform float time, size; uniform vec3 centre, box, wind; uniform vec4 dome; attribute vec3 aSeed; varying float vA;
      void main(){ vec3 lo = centre - box * 0.5; vec3 p = mod(aSeed * box + wind * time * (0.7 + 0.6 * aSeed.y) + vec3(sin(time * 1.7 + aSeed.z * 40.0), sin(time * 2.3 + aSeed.x * 30.0), 0.0) * 0.25 - lo, box) + lo;
        p.y = max(p.y, 0.02); vA = 1.0; vec2 d = p.xz - dome.xy; if (dot(d, d) < dome.w * dome.w && p.y < 2.6) vA = 0.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(size * (0.6 + aSeed.x) * 6.0 / -mv.z, 1.0, 34.0);
        vA *= smoothstep(0.3, 1.2, -mv.z); }`,
    fragmentShader: `uniform float opacity; uniform vec3 color; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.15, length(c)) * opacity * vA; if (a < 0.01) discard; gl_FragColor = vec4(color, a); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.userData.noCut = true; o.u = u; o.renderOrder = 5; return o;
}
/** snow streaming over the surface: three translucent layers whose streak texture slides with the wind; a ring that
 *  leaves the igloo's inside clear */
export function spindrift() {
  const T = textures(), g = new THREE.Group(), layers = [];
  [[0.05, 0.5, 1], [0.2, 0.3, 1.6], [0.45, 0.14, 2.3]].forEach(([y, op, sp], i) => {
    const a = T.streak.clone(); a.needsUpdate = true; a.wrapS = a.wrapT = THREE.RepeatWrapping; a.repeat.set(5 + i, 5 + i);
    const m = new THREE.MeshBasicMaterial({ color: '#FFFFFF', alphaMap: a, transparent: true, opacity: op, depthWrite: false });
    // seen edge-on, a layer would stack into a white wall: fade it as the view grazes the surface
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGraze;').replace('#include <project_vertex>', '#include <project_vertex>\nvec3 wN = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0)); vec3 wP = (modelMatrix * vec4(transformed, 1.0)).xyz; vGraze = abs(dot(wN, normalize(cameraPosition - wP)));');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGraze;').replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a *= smoothstep(0.04, 0.35, vGraze);'); };
    const o = new THREE.Mesh(new THREE.RingGeometry(SNOW.R0 + SNOW.T + 0.15, 40, 96, 1), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.renderOrder = 4; g.add(o); layers.push([o, a, sp, op]);
  });
  /** t: film time; k: strength 0..1 */
  g.set = (t, k = 1) => { for (const [o, a, sp, op] of layers) { a.offset.set(-t * 0.35 * sp, t * 0.05 * sp); o.material.opacity = op * k; o.visible = k > 0.01; } };
  return g;
}

// ---------- puffs of snow (pure functions of time) ----------
/** a pool of snow puffs: burst(at, [x, y, z], { n, spread, up }) once at build time; set(t) shows them */
export function puffs(cap = 1400) {
  const pos = new Float32Array(cap * 3), al = new Float32Array(cap), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(al, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { size: { value: 26 } }, transparent: true, depthWrite: false,
    vertexShader: 'uniform float size; attribute float aA; varying float vA; void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = size * 6.0 / -mv.z; }',
    fragmentShader: 'varying float vA; void main(){ float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vA; if (a < 0.01) discard; gl_FragColor = vec4(0.97, 0.98, 1.0, a); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; o.userData.noCut = true; const list = [];
  o.burst = (at, p, { n = 24, spread = 0.5, up = 1.2, life = 1.1, seed = list.length + 1 } = {}) => { list.push({ at, p: V(...p), n, spread, up, life, seed }); return o; };
  o.set = (t) => { let k = 0;
    for (const b of list) { const u = (t - b.at) / b.life; if (u < 0 || u > 1) continue;
      for (let i = 0; i < b.n && k < cap; i++, k++) { const h1 = hash(b.seed * 31 + i), h2 = hash(b.seed * 17 + i * 3.1), h3 = hash(b.seed * 7 + i * 5.7), a = h1 * Math.PI * 2, sp = b.spread * (0.4 + h2), e = 1 - Math.pow(1 - u, 2.2);
        pos.set([b.p.x + Math.cos(a) * sp * e, b.p.y + b.up * (0.3 + h3) * (e - u * u * 0.8), b.p.z + Math.sin(a) * sp * e], k * 3); al[k] = 0.75 * (1 - u) * smooth(0, 0.08, u); } }
    for (let i = k; i < cap; i++) al[i] = 0; g.setDrawRange(0, Math.max(1, k)); g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = true; };
  return o;
}

// ---------- air: arrows along a path, and soft coloured volumes ----------
/** chevrons streaming along a path (warm '#FF8A3D' out, cold '#57B8FF' in). set(t, k): k opacity 0..1 */
export function flow(points, { color = '#FF8A3D', radius = 0.07, speed = 0.9, count = 5 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)));
  const u = { time: { value: 0 }, k: { value: 0 }, color: { value: new THREE.Color(color) }, count: { value: count } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time, k, count; uniform vec3 color; varying vec2 vUv;
      void main(){ float x = fract(vUv.x * count - time); float head = smoothstep(0.0, 0.08, x) * smoothstep(0.62, 0.3, x); float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
        float a = head * smoothstep(0.0, 0.25, across) * k * smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.9, vUv.x); if (a < 0.01) discard; gl_FragColor = vec4(color * 1.6, a * 0.95); }` });
  const o = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, radius, 10, false), m); o.renderOrder = 7; o.userData.noCut = true; o.u = u;
  o.set = (t, k) => { u.time.value = t * speed; u.k.value = k; o.visible = k > 0.01; }; return o;
}
/** a soft coloured air volume (cold air pooled in the tunnel, warm air under the dome): any closed geometry, its
 *  alpha fading towards edges seen side-on; set(t, k) */
export function haze(geo, { color = '#57B8FF', alpha = 0.45 } = {}) {
  const u = { k: { value: 0 }, color: { value: new THREE.Color(color) }, alpha: { value: alpha }, time: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true,   // both sides: a cut volume shows its far wall
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vN, vV, vW; void main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform float k, alpha, time; uniform vec3 color; varying vec3 vN, vV, vW;
      void main(){
      #include <clipping_planes_fragment>
        float f = pow(abs(dot(vN, vV)), 0.6); float n = 0.75 + 0.25 * sin(vW.x * 5.0 + time * 1.3) * sin(vW.y * 7.0 - time * 0.9 + vW.z * 3.0);
        gl_FragColor = vec4(color, alpha * k * f * n); }` });
  const o = new THREE.Mesh(geo, m); o.renderOrder = 6; o.u = u; o.set = (t, k) => { u.k.value = k; u.time.value = t; o.visible = k > 0.01; }; return o;
}

// ---------- props ----------
/** the snow knife: a long thin blade (bone or, later, steel) with a wrapped handle; blade along +y, 0.46 m long */
export function knife() {
  const g = new THREE.Group(), blade = new THREE.Shape(); blade.moveTo(-0.025, 0); blade.lineTo(0.03, 0); blade.lineTo(0.034, 0.3); blade.quadraticCurveTo(0.03, 0.34, 0.0, 0.36); blade.lineTo(-0.025, 0.31); blade.lineTo(-0.025, 0);
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(blade, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }), new THREE.MeshStandardMaterial({ color: '#E8DFCB', roughness: 0.45 }));
  b.position.set(0, 0.1, -0.003); b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.12, 12), new THREE.MeshStandardMaterial({ color: '#5A3A22', roughness: 0.8 })); h.position.y = 0.05; h.castShadow = true; g.add(h);
  return g;
}
/** a caribou hide rolled out on the platform (unroll 0..1) */
export function hide() {
  const T = textures(), n = T.fur.clone(); n.needsUpdate = true; n.repeat.set(3, 3);
  const m = new THREE.MeshStandardMaterial({ color: '#8A6A4A', roughness: 1, normalMap: n, normalScale: new THREE.Vector2(1.2, 1.2) });
  const sh = new THREE.Shape(); const pts = 24; for (let i = 0; i <= pts; i++) { const a = i / pts * Math.PI * 2, r = 1 + 0.08 * Math.sin(a * 5) + 0.05 * Math.sin(a * 11); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.75 * r, Math.sin(a) * 0.55 * r); }
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.02, bevelSegments: 2 }), m); o.rotation.x = -Math.PI / 2; o.castShadow = o.receiveShadow = true;
  const g = new THREE.Group(); g.add(o); g.set = (k) => { g.visible = k > 0.01; o.scale.set(Math.max(0.01, k), 1, 1); }; return g;
}
/** the qulliq: a half-moon soapstone dish of seal oil with a moss wick along its straight edge and a row of small
 *  flames (flame 0..1 grows them); light() is its warm point light */
export function qulliq() {
  const g = new THREE.Group(), r = 0.24, stone = new THREE.MeshStandardMaterial({ color: '#7D8579', roughness: 0.7 });
  const sh = new THREE.Shape(); sh.absarc(0, 0, r, 0, Math.PI, true); sh.lineTo(r, 0);
  const dish = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 24 }), stone);
  dish.rotation.x = -Math.PI / 2; dish.castShadow = dish.receiveShadow = true; g.add(dish);
  const oil = new THREE.Mesh(new THREE.CircleGeometry(r * 0.86, 32, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: '#C7A24A', roughness: 0.1, metalness: 0.1 }));
  oil.rotation.x = -Math.PI / 2; oil.position.set(0, 0.075, -0.01); g.add(oil);
  const wick = new THREE.Mesh(new THREE.BoxGeometry(r * 1.6, 0.02, 0.03), new THREE.MeshStandardMaterial({ color: '#6F7A4A', roughness: 1 })); wick.position.set(0, 0.085, -0.03); g.add(wick);
  const flames = [], fm = new THREE.MeshBasicMaterial({ color: '#FFB347', transparent: true, opacity: 0.95, toneMapped: false });
  for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.09, 10), fm); f.position.set(lerp(-r * 0.7, r * 0.7, i / 6), 0.13, -0.03); g.add(f); flames.push(f); }
  const core = new THREE.MeshBasicMaterial({ color: '#FFF1C9', toneMapped: false });
  flames.forEach((f) => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.045, 8), core); c.position.y = -0.015; f.add(c); });
  const glowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,230,170,1)'); g.addColorStop(0.35, 'rgba(255,170,80,0.45)'); g.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.position.set(0, 0.15, -0.03); glow.scale.set(0.7, 0.4, 1); g.add(glow);
  const light = new THREE.PointLight('#FFAA55', 0, 9, 1.6); light.position.set(0, 0.35, 0.05); g.add(light);
  g.light = light;
  /** t: film time; k: 0 unlit .. 1 full; i: light intensity at full */
  g.set = (t, k, i = 7) => { flames.forEach((f, n) => { const fl = 0.8 + 0.2 * Math.sin(t * 17 + n * 2.1) + 0.12 * Math.sin(t * 31 + n); const on = clamp(k * 7 - n * 0.6 * (1 - k)); f.visible = on > 0.02; f.scale.set(on, on * fl, on); f.position.y = 0.09 + 0.045 * on * fl; });
    light.intensity = i * k * (0.92 + 0.08 * Math.sin(t * 13)); light.visible = k > 0.01; glow.visible = k > 0.01; glow.material.opacity = 0.85 * k * (0.9 + 0.1 * Math.sin(t * 11)); };
  return g;
}
