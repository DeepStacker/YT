// The river-tunnel world (2026-11-30, the first "built wrong first" Short: "You Dig Under a River. The River Comes In.",
// Inside the Machine). A side-view cutaway of a river valley, sliced along the tunnel (world.js cutaway, holes carved
// with cut.hole), everything in metres, every moving part a pure function of the time or state it is given, so frames
// render in any order (capture.mjs probe).
//   TUN, axisY(x), slopeAt(x), bedY(x)   the world's levels: banks at y 0, the river 0.55 m below them, its bed 3.6 m
//                     down, gravel to 4.8 m, clay to 12.5 m, chalk under it; the tunnel's axis dips from 6.7 m deep at the
//                     shafts (x = ±12) to 7.6 m at the middle (x = 0), where its pumps sit (a diorama: the dip and the thin
//                     cover under the river bed are exaggerated so both read in a 9:16 frame); bore radius 2.3 m, lining
//                     rings 1 m long, inner radius 2.02 m (a small road tunnel; Silvertown's is 11.9 m across)
//   strata(), river(), grass(), pebbles()  the closed soil slabs (cut and capped in their own colours), the river (a
//                     volume tinted by the distance the eye travels through it, a rippling surface with a sinkhole dip),
//                     wind-swayed grass on the banks, stones embedded in the section face
//   boreHoles(cut, i0, x0, x1, r, dy)  the bore as cylinder holes following the V-shaped axis (4 slots from i0)
//   boreWall(r, dy), faceDisc(r)  the raw mud inside a bore, revealed between two x (set(x0, x1)), and its face
//   shaft(), rings(), shield(), cutterhead(), bulkhead(), screw(), belt(), deck(), ventTower(), pump(), pipe(), shovel()
//   waterFill(), jets(), chunks(), crack()  floods, sprays, falling mud and a crack spreading over the section face
// Kit objects are built along +x (the tunnel's direction); onAxis(obj, x) puts one on the axis, pitched to the slope.
import * as THREE from 'three';
import { textures, hash, clamp, smooth, lerp, V } from './snow.js';

export const TUN = { WATER: -0.55, BED: -3.6, TOE: 6.0, BANK: 9.0, GRAVEL: -4.8, CLAY: -12.5, BOT: -17, X: 60, ZB: -70, ZF: 16,
  SX: 12, SR: 2.5, SW: 0.32, SB: -10.6, R: 2.3, RL: 2.02, RO: 2.27, RING: 1.0, YE: -6.7, YM: -7.6 };
/** the tunnel axis height at x (a shallow V: deepest at x = 0, level beyond the shafts) and its slope dy/dx */
export const axisY = (x) => TUN.YM + (TUN.YE - TUN.YM) * Math.min(1, Math.abs(x) / TUN.SX);
export const slopeAt = (x) => (Math.abs(x) >= TUN.SX ? 0 : x < 0 ? (TUN.YM - TUN.YE) / TUN.SX : (TUN.YE - TUN.YM) / TUN.SX);
/** the ground or river-bed height at x (banks flat at 0 beyond |x| 9, a smooth slope down to the bed at |x| 6) */
export function bedY(x) {
  const a = Math.abs(x), { BED, TOE, BANK } = TUN;
  if (a >= BANK) return 0; if (a > TOE) { const k = (a - TOE) / (BANK - TOE); return BED * (1 - k * k * (3 - 2 * k)); }
  return BED - 0.25 * (1 - (x / TOE) ** 2);
}
/** x where the river surface meets the bank */
export const waterEdge = (() => { let x = TUN.TOE; while (bedY(x) < TUN.WATER && x < TUN.BANK) x += 0.005; return x; })();
/** place obj (built along +x) on the tunnel axis at x, pitched to the slope; dy/dz offsets in the tunnel's frame */
export function onAxis(obj, x, { dy = 0, dz = 0 } = {}) {
  const a = Math.atan(slopeAt(x)); obj.position.set(x - Math.sin(a) * dy, axisY(x) + Math.cos(a) * dy, dz); obj.rotation.set(0, 0, a); return obj;
}

// ---------- seeded canvas textures ----------
function tex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
const grainN = (repeat = 4) => { const n = textures().snowN.clone(); n.needsUpdate = true; n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.set(repeat, repeat); return n; };
/** a material whose fragments outside x0..x1 (world x, uniform uRX) are discarded: a bore dug only as far as its face */
function revealX(mat, range) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = (sh, r) => { prev?.call(mat, sh, r); sh.uniforms.uRX = range;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRXW;').replace('#include <project_vertex>', '#include <project_vertex>\nvRXW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uRX; varying vec3 vRXW;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vRXW.x < uRX.x || vRXW.x > uRX.y) discard;'); };
  mat.customProgramCacheKey = () => `${key ? key() : ''}|rx`; return mat;
}

// ---------- the ground: closed slabs, one per stratum ----------
const COL = { topsoil: '#5B3A22', gravel: '#D9A043', clay: '#A8653A', chalk: '#EFE5C9', grass: '#5DAE3C', bed: '#B79A66' };
function slab(top, bottom, x0, x1, { n = 240 } = {}) {   // a closed solid between two height profiles, extruded along z
  const s = new THREE.Shape(); s.moveTo(x0, bottom(x0));
  for (let i = 1; i <= n; i++) { const x = lerp(x0, x1, i / n); s.lineTo(x, bottom(x)); }
  for (let i = n; i >= 0; i--) { const x = lerp(x0, x1, i / n); s.lineTo(x, top(x)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: TUN.ZF - TUN.ZB, bevelEnabled: false, steps: 1 }); g.translate(0, 0, TUN.ZB); return g;
}
/** the outside surfaces coloured by what they are: grass on the banks, sand on the river bed, soil on steep sides */
function groundMat(base) {
  const m = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.92, normalMap: grainN(10), normalScale: new THREE.Vector2(0.6, 0.6) });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW; varying vec3 vGN;').replace('#include <project_vertex>', '#include <project_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz; vGN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vGW; varying vec3 vGN; uniform vec3 uBase;
float gh(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float up = smoothstep(0.55, 0.8, vGN.y), n = gn(vGW.xz * 1.3) * 0.6 + gn(vGW.xz * 6.0) * 0.4;
  vec3 grass = mix(vec3(0.20, 0.47, 0.13), vec3(0.42, 0.66, 0.20), n), sand = mix(vec3(0.55, 0.45, 0.30), vec3(0.72, 0.62, 0.42), n);
  float wet = smoothstep(${(TUN.WATER + 0.25).toFixed(2)}, ${(TUN.WATER - 0.15).toFixed(2)}, vGW.y);
  vec3 c = mix(grass, sand, wet); diffuseColor.rgb = mix(uBase * (0.8 + 0.4 * n), c, up);`);
    sh.uniforms.uBase = { value: new THREE.Color(base) };
  };
  m.customProgramCacheKey = () => `ground-${base}`; return m;
}
/** the four strata as closed slabs; returns { group, pieces: [[mesh, capColour]] } for cut.add(..., { holes: true }) */
export function strata() {
  const { X, GRAVEL, CLAY, BOT, TOE } = TUN, g = new THREE.Group(), pieces = [];
  const th = (x) => 0.75 * smooth(TUN.BANK - 1.4, TUN.BANK + 0.4, Math.abs(x));
  const add = (geo, cap, base) => { const m = new THREE.Mesh(geo, groundMat(base)); m.receiveShadow = true; m.castShadow = false; g.add(m); pieces.push([m, cap]); return m; };
  add(slab((x) => bedY(x), (x) => bedY(x) - th(x), TUN.BANK - 1.2, X), COL.topsoil, COL.topsoil);
  add(slab((x) => bedY(x), (x) => bedY(x) - th(x), -X, -TUN.BANK + 1.2), COL.topsoil, COL.topsoil);
  add(slab((x) => bedY(x) - th(x), () => GRAVEL, -X, X, { n: 480 }), COL.gravel, COL.gravel);
  add(slab(() => GRAVEL, () => CLAY, -X, X, { n: 2 }), COL.clay, COL.clay);
  add(slab(() => CLAY, () => BOT, -X, X, { n: 2 }), COL.chalk, COL.chalk);
  return { group: g, pieces };
}

/** stones and flints set in the section face (they sit just behind the cut, so they show on the cap as relief);
 *  avoid(x, y) → true keeps a spot clear (bores, shafts) */
export function pebbles(avoid, { n = 320, seed = 3 } = {}) {
  const geo = new THREE.IcosahedronGeometry(1, 1), mat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.75, normalMap: grainN(1), normalScale: new THREE.Vector2(0.6, 0.6) });
  const out = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const pal = { gravel: ['#B39A72', '#9A8466', '#C9A66E', '#857563', '#B58A55'], clay: ['#6E3F22', '#8A5634', '#5A3A28'], chalk: ['#3F434C', '#5A5E66', '#2F333A'] };
  for (const [layer, y0, y1, count, r0, r1, flat] of [['gravel', TUN.GRAVEL, 0, n * 0.68, 0.045, 0.13, 0.55], ['clay', TUN.CLAY, TUN.GRAVEL, n * 0.14, 0.09, 0.22, 0.4], ['chalk', TUN.BOT, TUN.CLAY, n * 0.18, 0.08, 0.2, 0.5]]) {
    const im = new THREE.InstancedMesh(geo, mat, Math.floor(count)); let k = 0;
    for (let i = 0; k < im.count && i < count * 6; i++) {
      const x = lerp(-30, 30, hash(seed * 31 + i * 1.7 + y0)), top = layer === 'gravel' ? bedY(x) - 0.12 : y1 - 0.1, y = lerp(y0 + 0.1, top, hash(seed * 17 + i * 3.3 + y0));
      if (y > top || avoid(x, y)) continue; const r = lerp(r0, r1, hash(i * 7.7 + y0) ** 2);
      e.set(hash(i) * 6, hash(i * 2.1) * 6, hash(i * 3.7) * 6); q.setFromEuler(e);
      M.compose(V(x, y, -r * 0.3 - 0.02), q, V(r * (1 + hash(i * 5.1) * 0.7), r, r * flat)); im.setMatrixAt(k, M);
      const P = pal[layer]; im.setColorAt(k++, c.set(P[Math.floor(hash(i * 9.1 + y0) * P.length)]));
    }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = true; out.add(im);
  }
  return out;
}

/** wind-swayed grass blades on both banks; set(t) */
export function grass({ n = 16000, seed = 5, avoid = () => false } = {}) {
  const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.018, 0, 0, 0.018, 0, 0, 0.004, 0.24, 0.01], 3)); blade.computeVertexNormals();
  const u = { time: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.85, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { sh.uniforms.uTime = u.time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float sway = sin(uTime * 2.1 + ip.x * 0.7 + ip.z * 0.5) * 0.5 + sin(uTime * 3.7 + ip.x * 1.9) * 0.25;
      transformed.x += sway * 0.09 * position.y / 0.24; transformed.z += sway * 0.04 * position.y / 0.24;`); };
  m.customProgramCacheKey = () => 'grass2';
  const im = new THREE.InstancedMesh(blade, m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let k = 0;
  for (let i = 0; k < n && i < n * 3; i++) {
    const side = i % 2 ? 1 : -1, x = side * lerp(TUN.BANK - 0.9, 30, hash(seed + i * 1.13) ** 1.5), z = lerp(-30, -0.03, hash(seed * 3 + i * 2.31) ** 0.8);
    if (bedY(x) < -0.05 || avoid(x, z)) continue; q.setFromAxisAngle(V(0, 1, 0), hash(i * 4.1) * 6.3);
    const s = 0.6 + hash(i * 9.3) * 0.8; M.compose(V(x, bedY(x) - 0.01, z), q, V(s, s * (0.7 + hash(i * 3.9) * 0.6), s)); im.setMatrixAt(k, M);
    im.setColorAt(k++, c.setHSL(0.25 + hash(i * 2.2) * 0.06, 0.5, 0.26 + hash(i * 5.5) * 0.14));
  }
  im.count = k; im.receiveShadow = true; im.frustumCulled = false; im.userData.noCut = true; im.u = u; im.set = (t) => { u.time.value = t; };
  return im;
}

// ---------- water ----------
/** a water volume: back faces tinted by the length of the eye's path through the water from the cut plane or the
 *  surface (shallow cyan near the face, deep blue far in), with moving caustics; uLevel cuts it flat (a flood rising) */
export function waterMat({ level = 1e3, shallow = '#5FD0FF', deep = '#0A3F8F', alpha = 0.9 } = {}) {
  const u = { uLevel: { value: level }, uTime: { value: 0 }, uShallow: { value: new THREE.Color(shallow) }, uDeep: { value: new THREE.Color(deep) }, uAlpha: { value: alpha }, uK: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, clipping: true,
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vW; void main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform float uLevel, uTime, uAlpha, uK; uniform vec3 uShallow, uDeep; varying vec3 vW;
      void main(){
      #include <clipping_planes_fragment>
        if (vW.y > uLevel) discard;
        vec3 ro = cameraPosition, d = vW - ro; float L = length(d), s = 0.0;
        if (ro.z > 0.0 && vW.z < 0.0) s = max(s, ro.z / (ro.z - vW.z));
        float top = min(uLevel, ${TUN.WATER.toFixed(3)}); if (ro.y > top && vW.y < top) s = max(s, (ro.y - top) / (ro.y - vW.y));
        float travel = (1.0 - clamp(s, 0.0, 1.0)) * L;
        float depth = clamp((top - vW.y) / 4.0, 0.0, 1.0);
        vec3 c = mix(uShallow, uDeep, clamp(1.0 - exp(-travel / 5.0), 0.0, 1.0) * 0.75 + depth * 0.35);
        float cx = sin(vW.x * 2.3 + uTime * 1.3 + sin(vW.z * 1.7 + uTime)) * sin(vW.z * 2.1 - uTime * 1.1 + sin(vW.x * 1.3));
        c += vec3(0.55, 0.8, 1.0) * smoothstep(0.55, 0.95, cx) * 0.22 * (1.0 - depth * 0.6);
        gl_FragColor = vec4(c, uAlpha * uK * (0.55 + 0.45 * clamp(1.0 - exp(-travel / 2.5), 0.0, 1.0))); }` });
  m.u = u; return m;
}
/** the river: its volume (the channel below the surface), the rippling surface (a sinkhole dip anywhere: set(t, dip)) */
export function river() {
  const g = new THREE.Group(), xw = waterEdge;
  const vol = new THREE.Mesh(slab(() => TUN.WATER, (x) => bedY(x) + 0.03, -xw + 0.02, xw - 0.02, { n: 200 }), waterMat()); vol.renderOrder = 4; g.add(vol);
  const sg = new THREE.PlaneGeometry(2 * xw + 0.4, TUN.ZF - TUN.ZB, 160, 220); sg.rotateX(-Math.PI / 2); sg.translate(0, TUN.WATER, (TUN.ZF + TUN.ZB) / 2);
  const su = { uTime: { value: 0 }, uDip: { value: new THREE.Vector4(0, 0, 0, 1) } };
  const sm = new THREE.MeshPhysicalMaterial({ color: '#2F9BE0', roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.86, normalMap: grainN(26), normalScale: new THREE.Vector2(0.35, 0.35) });
  sm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, su);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec4 uDip;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float rr = length(transformed.xz - uDip.xy); float w = exp(-rr * rr / (uDip.w * uDip.w));
      transformed.y += 0.06 * sin(transformed.z * 1.3 + uTime * 2.0) * sin(transformed.x * 0.9 - uTime * 1.2) - uDip.z * w;
      float ang = atan(transformed.z - uDip.y, transformed.x - uDip.x); transformed.y += uDip.z * 0.12 * w * sin(ang * 3.0 + rr * 4.0 - uTime * 9.0);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n'); };
  sm.customProgramCacheKey = () => 'river-surface';
  const surf = new THREE.Mesh(sg, sm); surf.renderOrder = 5; surf.receiveShadow = true; g.add(surf);
  g.volume = vol; g.surface = surf;
  /** dip: [x, z, depth, radius] of a sinkhole pulling the surface down */
  g.set = (t, dip = null) => { vol.material.u.uTime.value = t; su.uTime.value = t; sm.normalMap.offset.set(t * 0.012, -t * 0.05); if (dip) su.uDip.value.set(...dip); else su.uDip.value.set(0, 0, 0, 1); };
  return g;
}
/** a flood inside a bore or a shaft: the water volume of geometry geo cut flat at a level; set(level, t). It is drawn
 *  without a depth test, after everything else: inside a cut there is nothing between the camera and the water but what
 *  is in it (the builder, falling mud), so those read as under water, tinted, instead of floating in front of it */
export function waterFill(geo, { over = true } = {}) {   // over: false keeps the depth test (a pool that solid things stand in front of)
  const m = waterMat({ level: -100, shallow: '#2FA8EC', deep: '#08357E', alpha: over ? 0.8 : 0.94 }), o = new THREE.Mesh(geo, m); o.renderOrder = over ? 20 : 4; m.depthTest = !over;
  o.set = (level, t) => { m.u.uLevel.value = level; m.u.uTime.value = t; o.visible = level > -99; }; return o;
}

// ---------- the dig ----------
/** the bore as cylinder holes along the V axis from x0 to x1 (radius r, axis raised dy): up to 4 slots from hole i0
 *  (the stretches either side of the shafts and of the dip), each overlapping the next by 0.15 m at the bends */
export function boreHoles(cut, i0, x0, x1, r, dy = 0) {
  const bends = [-40, -TUN.SX, 0, TUN.SX, 40];
  for (let k = 0; k < 4; k++) {
    const a = Math.max(x0, bends[k] - (k ? 0.15 : 0)), b = Math.min(x1, bends[k + 1] + (k < 3 ? 0.15 : 0));
    if (b - a < 0.02 || x1 <= x0) { cut.hole(i0 + k, null); continue; }
    cut.hole(i0 + k, [a, axisY(a) + dy, 0], [b, axisY(b) + dy, 0], r);
  }
}
/** the raw mud inside a bore of radius r (axis raised dy), drawn only between x0 and x1: set(x0, x1) */
export function boreWall(cut, r, dy = 0, { color = '#6E4426' } = {}) {
  const range = { value: new THREE.Vector2(0, 0) }, m = revealX(new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.BackSide, normalMap: grainN(6), normalScale: new THREE.Vector2(1.2, 1.2) }), range);
  m.clippingPlanes = cut.planes; m.clipIntersection = true; const g = new THREE.Group();
  for (const [a, b] of [[-40, -TUN.SX], [-TUN.SX, 0], [0, TUN.SX], [TUN.SX, 40]]) {
    const len = Math.hypot(b - a, axisY(b) - axisY(a)) + 0.3, c = new THREE.CylinderGeometry(r, r, len, 56, 1, true); c.rotateZ(-Math.PI / 2);
    const o = new THREE.Mesh(c, m); onAxis(o, (a + b) / 2, { dy }); o.position.y = (axisY(a) + axisY(b)) / 2 + dy; o.rotation.z = Math.atan2(axisY(b) - axisY(a), b - a); o.receiveShadow = true; o.userData.noCut = true; g.add(o);
  }
  g.set = (x0, x1) => { range.value.set(x0, x1); g.visible = x1 > x0 + 0.01; }; return g;
}
/** the bore's working face: a mud disc facing back down the tunnel; at(x, r, dy) */
export function faceDisc(cut, { color = '#5E3A20' } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, normalMap: grainN(3), normalScale: new THREE.Vector2(1.5, 1.5), side: THREE.DoubleSide });
  m.clippingPlanes = cut.planes; m.clipIntersection = true;
  const d = new THREE.Mesh(new THREE.CircleGeometry(1, 48), m); d.geometry.rotateY(-Math.PI / 2); d.userData.noCut = true; d.receiveShadow = true;
  d.at = (x, r, dy = 0) => { onAxis(d, x, { dy }); d.scale.set(1, r, r); d.visible = true; }; return d;
}
/** a crack spreading over the section face from `from` upwards to `to` ([x, y] on the cut plane), with side branches;
 *  set(k) shows it grown to k (0..1) */
export function crack(from, to, { seed = 4, width = 0.07, branches = 3 } = {}) {
  const paths = [], main = [], n = 22;
  for (let i = 0; i <= n; i++) { const k = i / n; main.push([lerp(from[0], to[0], k) + (hash(seed + i * 3.1) - 0.5) * 0.5 * Math.sin(k * Math.PI), lerp(from[1], to[1], k)]); }
  paths.push([main, 0]);
  for (let b = 0; b < branches; b++) { const at = 4 + Math.floor(hash(seed * 7 + b) * (n - 8)), p = [main[at]], dir = hash(seed + b * 9) > 0.5 ? 1 : -1;
    for (let i = 1; i < 7; i++) p.push([p[i - 1][0] + dir * (0.12 + hash(b * 3 + i) * 0.12), p[i - 1][1] + (hash(b * 5 + i * 2) - 0.3) * 0.18]); paths.push([p, at / n]); }
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#24150B' });
  const strips = paths.map(([p, start]) => { const pos = [];
    for (let i = 0; i < p.length - 1; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, w0 = width * (1 - i / p.length * 0.7), w1 = width * (1 - (i + 1) / p.length * 0.7), nx = -dy / l, ny = dx / l;
      pos.push(x0 + nx * w0, y0 + ny * w0, 0.012, x0 - nx * w0, y0 - ny * w0, 0.012, x1 + nx * w1, y1 + ny * w1, 0.012, x1 + nx * w1, y1 + ny * w1, 0.012, x0 - nx * w0, y0 - ny * w0, 0.012, x1 - nx * w1, y1 - ny * w1, 0.012); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const o = new THREE.Mesh(geo, mat); o.userData.noCut = true; o.renderOrder = 8; g.add(o); return [o, start, p.length - 1]; });
  g.set = (k) => { g.visible = k > 0.001; for (const [o, start, segs] of strips) { const u = clamp((k - start) / Math.max(0.05, 1 - start)); o.geometry.setDrawRange(0, Math.floor(u * segs) * 6); } };
  return g;
}
/** falling lumps of mud and stones (a roof caving in): drop(at, [x, y, z], { n, spread, floor }) at build time; set(t) */
export function chunks(cap = 160) {
  const geo = new THREE.DodecahedronGeometry(1, 0), m = new THREE.MeshStandardMaterial({ color: '#6B4425', roughness: 1, normalMap: grainN(1), normalScale: new THREE.Vector2(1, 1) });
  const im = new THREE.InstancedMesh(geo, m, cap), list = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); im.castShadow = true; im.frustumCulled = false; im.userData.noCut = true;
  im.drop = (at, p, { n = 20, spread = 0.6, floor = -10, size = 0.14, life = 2.5, push = [0, 0] } = {}) => { list.push({ at, p: V(...p), n, spread, floor, size, life, push }); return im; };
  im.set = (t) => { let k = 0;
    for (const [bi, b] of list.entries()) { const u = t - b.at; if (u < 0 || u > b.life) continue;
      for (let i = 0; i < b.n && k < cap; i++) { const d = u - hash(bi * 13 + i) * 0.5; if (d < 0) continue; const r = b.size * (0.5 + hash(bi * 7 + i * 3.3));
        const x = b.p.x + (hash(bi + i * 1.7) - 0.5) * b.spread + b.push[0] * d, z = b.p.z + (hash(bi * 3 + i * 2.9) - 0.5) * b.spread * 0.6, y = Math.max(b.floor + r * 0.6, b.p.y - 4.9 * d * d) + b.push[1] * d;
        e.set(d * 5 + i, d * 3, i); q.setFromEuler(e); M.compose(V(x, y, Math.min(-r, z)), q, V(r, r * 0.8, r)); im.setMatrixAt(k++, M); } }
    im.count = k; im.visible = k > 0; im.instanceMatrix.needsUpdate = true; };
  return im;
}
/** water jets and spray: jet(o, dir, { t0, t1, len, n, color }) at build time (dir is a Vector3 or a function of t,
 *  t0/t1 the window, or k(t) a function giving strength); set(t) */
export function jets(cap = 3000) {
  const pos = new Float32Array(cap * 3), al = new Float32Array(cap), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(al, 1));
  const u = { size: { value: 64 }, color: { value: new THREE.Color('#D8F6FF') } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'uniform float size; attribute float aA; varying float vA; void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = size * 6.0 / -mv.z; }',
    fragmentShader: 'uniform vec3 color; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.15, d) * vA; if (a < 0.01) discard; gl_FragColor = vec4(color * (1.0 + 0.4 * smoothstep(0.3, 0.0, d)), a); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 9; o.userData.noCut = true; const list = [];
  o.jet = (p, dir, { t0 = 0, t1 = 1e9, k = null, len = 1.2, n = 60, rate = 1.6, spread = 0.12, gravity = 1 } = {}) => { list.push({ p: V(...p), dir, t0, t1, k, len, n, rate, spread, gravity, seed: list.length + 1 }); return o; };
  o.set = (t) => { let c = 0;
    for (const j of list) { const kk = j.k ? j.k(t) : (t >= j.t0 && t <= j.t1 ? smooth(j.t0, j.t0 + 0.25, t) * (1 - smooth(j.t1 - 0.25, j.t1, t)) : 0); if (kk <= 0.01) continue;
      const D = typeof j.dir === 'function' ? j.dir(t) : j.dir;
      for (let i = 0; i < j.n && c < cap; i++, c++) { const ph = hash(j.seed * 37 + i), uu = ((t * j.rate + ph) % 1), s = uu * j.len * (0.6 + 0.4 * kk), sp = j.spread * uu;
        pos.set([j.p.x + D.x * s + (hash(i * 3.1 + j.seed) - 0.5) * sp, j.p.y + D.y * s - j.gravity * 2.2 * uu * uu * j.len + (hash(i * 5.3) - 0.5) * sp, Math.min(0.3, j.p.z + D.z * s + (hash(i * 7.9) - 0.5) * sp)], c * 3);
        al[c] = 0.85 * kk * (1 - uu) * smooth(0, 0.06, uu); } }
    for (let i = c; i < cap; i++) al[i] = 0; g.setDrawRange(0, Math.max(1, c)); g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = true; o.visible = c > 0; };
  o.u = u; return o;
}

// ---------- built parts ----------
/** a closed annulus solid along +x (inner r0, outer r1, length L, starting at x = 0): rings, shields, shafts, gaskets */
export function annulus(r0, r1, L, seg = 64, phi = Math.PI * 2, phi0 = 0) {
  const g = new THREE.LatheGeometry([new THREE.Vector2(r0, 0), new THREE.Vector2(r1, 0), new THREE.Vector2(r1, L), new THREE.Vector2(r0, L), new THREE.Vector2(r0, 0)], seg, phi0, phi);
  g.rotateZ(-Math.PI / 2); return g;
}
/** one lining segment: a closed curved slab, 1/6 of a ring, along +x from 0 to L */
function segmentGeo(ri, ro, L, frac = 1 / 6, gap = 0.012) {
  const s = new THREE.Shape(), a0 = gap, a1 = Math.PI * 2 * frac - gap, n = 24;
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); (i ? s.lineTo.bind(s) : s.moveTo.bind(s))(Math.cos(a) * ro, Math.sin(a) * ro); }
  for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n); s.lineTo(Math.cos(a) * ri, Math.sin(a) * ri); }
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: 1 });
  g.rotateY(Math.PI / 2);   // extrusion z → +x; the sector lies in the y-z plane (angle from +z towards... rolled per instance)
  return g;
}
/** the lining: up to `max` rings of six concrete segments (InstancedMesh, cut and capped) and a black rubber gasket at
 *  each ring joint. set(list, gasketK): list of { x (ring start), seg: 0..6 segments in place, fly: { i, k } a segment
 *  still swinging in from the erector }; gasketK 0..1 squeezes the gaskets in */
export function rings(max = 90) {
  const { RL, RO, RING } = TUN, segG = segmentGeo(RL, RO, RING - 0.03);
  const conc = new THREE.MeshStandardMaterial({ color: '#C9C5BB', roughness: 0.86, normalMap: grainN(2), normalScale: new THREE.Vector2(0.5, 0.5) });
  conc.onBeforeCompile = (sh) => {   // bolt pockets and a lifting socket on each segment's inner face: a few dark dots in a fixed pattern
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSL = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSL;').replace('#include <color_fragment>', `#include <color_fragment>
      float rr = length(vSL.yz), ang = atan(vSL.y, vSL.z); float inner = smoothstep(${(RL + 0.03).toFixed(3)}, ${(RL + 0.005).toFixed(3)}, rr);
      vec2 bp = vec2(vSL.x, ang * ${RL.toFixed(3)}); float dots = 0.0;
      for (int i = 0; i < 3; i++) { vec2 c = vec2(${(RING * 0.5).toFixed(3)}, (0.18 + float(i) * 0.25) * ${(Math.PI * 2 / 6 * RL).toFixed(3)}); dots += smoothstep(0.07, 0.05, length(bp - c)); }
      dots += smoothstep(0.05, 0.035, length(bp - vec2(0.12, 0.6))) + smoothstep(0.05, 0.035, length(bp - vec2(${(RING - 0.15).toFixed(3)}, 0.6)));
      diffuseColor.rgb *= 1.0 - inner * clamp(dots, 0.0, 1.0) * 0.55;`); };
  conc.customProgramCacheKey = () => 'lining';
  const im = new THREE.InstancedMesh(segG, conc, max * 6); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0;
  const gasM = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.55 });
  const gas = new THREE.InstancedMesh(annulus(RL + 0.025, RO - 0.01, 0.03, 48), gasM, max); gas.frustumCulled = false; gas.count = 0;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), qr = new THREE.Quaternion(), X = V(1, 0, 0);
  const frame = (x) => { const a = Math.atan(slopeAt(x + RING / 2)); return [V(x, axisY(x), 0), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a)]; };
  const g = new THREE.Group(); g.add(im, gas);
  g.set = (list, gasketK = 0) => {
    let k = 0, j = 0;
    for (const r of list) {
      const [p, qa] = frame(r.x), roll = (Math.round(r.x / RING) % 2) * (Math.PI / 6);
      const nseg = Math.min(6, r.seg ?? 6);
      for (let s = 0; s < nseg; s++) { qr.setFromAxisAngle(X, roll + s * Math.PI / 3); q.copy(qa).multiply(qr); M.compose(p, q, V(1, 1, 1)); im.setMatrixAt(k++, M); }
      if (r.fly && r.fly.k < 1) {   // the next segment swinging up from the erector into its place (in from the axis, turning)
        const kk = smooth(0, 1, r.fly.k), ang = roll + r.fly.i * Math.PI / 3; qr.setFromAxisAngle(X, ang - (1 - kk) * 1.2); q.copy(qa).multiply(qr);
        const inward = V(0, Math.sin(ang + Math.PI / 6), Math.cos(ang + Math.PI / 6)).multiplyScalar(-(1 - kk) * 0.9).applyQuaternion(qa); M.compose(p.clone().add(inward), q, V(1, 1, 1)); im.setMatrixAt(k++, M); }
      if (gasketK > 0.01 && nseg >= 6) { M.compose(p.clone().add(V(-0.03, 0, 0).applyQuaternion(qa)), qa, V(1, 1, gasketK)); gas.setMatrixAt(j++, M); }
    }
    im.count = k; gas.count = j; im.instanceMatrix.needsUpdate = gas.instanceMatrix.needsUpdate = true; im.visible = k > 0; gas.visible = j > 0;
  };
  g.segments = im; g.gaskets = gas; g.material = conc; return g;
}
/** the launch/reception shaft: a concrete ring wall sunk from the bank, a floor slab and a ladder on its back wall */
export function shaft(x) {
  const { SR, SW, SB } = TUN, g = new THREE.Group(), conc = new THREE.MeshStandardMaterial({ color: '#BDB8AD', roughness: 0.85, normalMap: grainN(3), normalScale: new THREE.Vector2(0.6, 0.6) });
  const wall = new THREE.Mesh(new THREE.LatheGeometry([V(SR, SB), V(SR + SW, SB), V(SR + SW, 0.35), V(SR, 0.35), V(SR, SB)].map((v) => new THREE.Vector2(v.x, v.y)), 72), conc);
  wall.castShadow = wall.receiveShadow = true; g.add(wall);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(SR + SW, SR + SW, 0.4, 48), conc); floor.position.y = SB - 0.2; floor.receiveShadow = true; g.add(floor);
  const steel = new THREE.MeshStandardMaterial({ color: '#E2B21C', roughness: 0.5, metalness: 0.3 }), lad = new THREE.Group();
  for (const s of [-0.25, 0.25]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, -SB + 0.9, 0.06), steel); r.position.set(s, (SB + 0.9) / 2 + 0.3, 0); lad.add(r); }
  for (let y = SB + 0.3; y < 0.9; y += 0.3) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), steel); r.rotation.z = Math.PI / 2; r.position.set(0, y, 0); lad.add(r); }
  lad.position.set(0, 0, -SR + 0.12); lad.userData.noCut = true; g.add(lad);
  g.position.x = x; g.wall = wall; g.floor = floor; g.ladder = lad; return g;
}
const paint = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.35, ...o });
/** the tunnelling shield: a steel tube (4 m) with a yellow cutting edge and six thrust jacks at its tail.
 *  Group origin = the front edge, built along -x behind it; set(stroke) extends the jacks (m) */
export function shield() {
  const { R } = TUN, g = new THREE.Group(), L = 4.0, body = paint('#5C6A76', { metalness: 0.35, roughness: 0.6 }), edge = paint('#FFC21A'), dark = paint('#2B2F33', { metalness: 0.6 });
  const tube = new THREE.Mesh(annulus(R - 0.17, R - 0.01, L - 0.25), body); tube.position.x = -L; tube.castShadow = true; tube.receiveShadow = true; g.add(tube);
  const lip = new THREE.Mesh(annulus(R - 0.17, R - 0.01, 0.25), edge); lip.position.x = -0.25; g.add(lip);
  const tail = new THREE.Mesh(annulus(R - 0.55, R - 0.17, 0.18), dark); tail.position.x = -L + 0.6; g.add(tail);
  const jacks = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, j = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 16), paint('#E8E8E8', { metalness: 0.8, roughness: 0.25 })); cyl.rotation.z = Math.PI / 2; cyl.position.x = -0.5; j.add(cyl);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.32), dark); j.add(pad); const body2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 16), edge); body2.rotation.z = Math.PI / 2; body2.position.x = 0.45; j.add(body2);
    j.position.set(-L + 0.6, Math.sin(a) * (R - 0.4), Math.cos(a) * (R - 0.4)); g.add(j); jacks.push([j, cyl, pad]); }
  g.length = L; g.tube = tube;
  g.set = (stroke = 0.1) => { for (const [, cyl, pad] of jacks) { const s = Math.max(0.05, stroke); cyl.scale.y = s; cyl.position.x = -s / 2; pad.position.x = -s; } };
  g.set(0.1); return g;
}
/** the cutter wheel: rim, six spokes, cutting discs and a centre cone, turning about +x; set(angle) */
export function cutterhead() {
  const { R } = TUN, g = new THREE.Group(), wheel = new THREE.Group(), steel = paint('#3B4248', { metalness: 0.7, roughness: 0.35 }), yel = paint('#FFC21A'), disc = paint('#D8DCE0', { metalness: 0.9, roughness: 0.2 });
  const rim = new THREE.Mesh(annulus(R - 0.3, R - 0.02, 0.45, 72), yel); rim.position.x = -0.45; wheel.add(rim);
  const hub = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.6, 32), steel); hub.rotation.z = -Math.PI / 2; hub.position.x = 0.05; wheel.add(hub);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, arm = new THREE.Mesh(new THREE.BoxGeometry(0.35, R - 0.3, 0.32), yel); arm.position.set(-0.2, Math.sin(a) * (R - 0.3) / 2, Math.cos(a) * (R - 0.3) / 2); arm.rotation.x = -a; wheel.add(arm);
    for (let k = 0; k < 4; k++) { const rr = 0.55 + k * 0.42, c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 20), disc); c.rotation.x = -a; c.rotation.z = Math.PI / 2;
      c.position.set(0.04, Math.sin(a + 0.18) * rr, Math.cos(a + 0.18) * rr); wheel.add(c); } }
  wheel.traverse((m) => { if (m.isMesh) m.castShadow = true; }); g.add(wheel); g.wheel = wheel;
  g.set = (angle) => { wheel.rotation.x = angle; }; return g;
}
/** the pressure bulkhead: a steel wall with a man-lock door, hinged at the crown; set(k) swings it shut (0 open) */
export function bulkhead() {
  const { R } = TUN, g = new THREE.Group(), hinge = new THREE.Group(), steel = paint('#5D6770', { metalness: 0.65, roughness: 0.38 });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.18, R - 0.18, 0.14, 64), steel); wall.rotation.z = Math.PI / 2; wall.position.y = -(R - 0.18); hinge.add(wall);
  const door = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 32), paint('#FFC21A')); door.rotation.z = Math.PI / 2; door.position.set(-0.09, -(R - 0.18) - 0.65, -0.6); hinge.add(door);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), paint('#30363C')); b.position.set(-0.08, -(R - 0.18) + Math.sin(a) * (R - 0.35), Math.cos(a) * (R - 0.35)); hinge.add(b); }
  hinge.position.y = R - 0.18; g.add(hinge); g.wall = wall;
  g.set = (k) => { hinge.rotation.z = (1 - smooth(0, 1, k)) * 1.45; g.visible = k > 0.001; }; return g;
}
/** the screw conveyor: an inclined steel tube with a turning flight inside, from the chamber floor up and back;
 *  built from its intake at the origin rising along -x; set(t, k) turns it at k */
export function screw({ len = 4.6, rise = 1.45, r = 0.34 } = {}) {
  const g = new THREE.Group(), steel = paint('#7C858D', { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }), flightM = paint('#FFC21A', { side: THREE.DoubleSide });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 32, 1, true, Math.PI * 0.5, Math.PI * 1.0), steel); tube.rotation.z = Math.PI / 2;
  const pts = []; for (let i = 0; i <= 400; i++) { const k = i / 400, a = k * len / 0.45 * Math.PI * 2; pts.push(V(-len / 2 + k * len, Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82)); }
  const flight = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 800, 0.05, 6, false), flightM);
  const shaftM = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 12), steel); shaftM.rotation.z = Math.PI / 2;
  const inner = new THREE.Group(); inner.add(flight, shaftM);
  const body = new THREE.Group(); body.add(tube, inner); body.position.set(-len / 2 * Math.cos(Math.atan2(rise, len)), rise / 2, 0); body.rotation.z = -Math.atan2(rise, len) + Math.PI;
  g.add(body); g.inner = inner; g.userData.noCut = true; g.traverse((m) => { m.userData.noCut = true; });
  g.set = (t, k = 1) => { inner.rotation.x = -t * 7 * k; }; return g;
}
/** the muck belt: a dark belt on rollers along the tunnel with lumps of mud riding it towards the shaft;
 *  path: [[x, y, z], ...] (from the screw to the shaft); set(t, k): k 0..1 how much mud rides it */
export function belt(path, { w = 0.62, n = 140 } = {}) {
  const g = new THREE.Group(), curve = new THREE.CatmullRomCurve3(path.map((p) => V(...p)), false, 'catmullrom', 0.01), L = curve.getLength();
  const bm = new THREE.MeshStandardMaterial({ color: '#25282B', roughness: 0.8 }), fr = paint('#FFC21A');
  const steps = Math.max(8, Math.ceil(L / 0.5));
  for (let i = 0; i < steps; i++) { const a = curve.getPointAt(i / steps), b = curve.getPointAt((i + 1) / steps), d = b.clone().sub(a), seg = new THREE.Mesh(new THREE.BoxGeometry(d.length() + 0.02, 0.06, w), bm);
    seg.position.copy(a.clone().add(b).multiplyScalar(0.5)); seg.rotation.z = Math.atan2(d.y, d.x); seg.receiveShadow = true; g.add(seg);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, w + 0.1), fr); leg.position.copy(a).add(V(0, -0.28, 0)); g.add(leg); }
  const lump = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.09, 0), new THREE.MeshStandardMaterial({ color: '#5E3B1F', roughness: 1 }), n);
  lump.castShadow = true; lump.frustumCulled = false; g.add(lump); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  g.traverse((m) => { m.userData.noCut = true; });
  g.set = (t, k) => { let c = 0; if (k > 0.01) for (let i = 0; i < n; i++) { if (hash(i * 3.3) > k) continue; const u = ((i / n) + t * 1.4 / L) % 1, p = curve.getPointAt(u);
    e.set(i, i * 2, 0); q.setFromEuler(e); const s = 0.7 + hash(i) * 0.8; M.compose(p.add(V(0, 0.08, (hash(i * 7) - 0.5) * w * 0.6)), q, V(s, s * 0.7, s)); lump.setMatrixAt(c++, M); }
    lump.count = c; lump.instanceMatrix.needsUpdate = true; };
  g.length = L; return g;
}
/** the road deck and the ceiling slab between x0 and x1 (two straight pieces per bend), with kerb slots for fresh air,
 *  lane markings and wall lights; cut and capped. Returns { group, pieces }. set(k) slides it in (0..1 along x) */
export function deck(x0 = -40, x1 = 40) {
  const { RL } = TUN, g = new THREE.Group(), pieces = [], dy = -0.62, cy = 1.32, lights = [];
  const asph = new THREE.MeshStandardMaterial({ color: '#3A3E44', roughness: 0.85, map: tex(512, 64, (c, w, h) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#F2C230'; for (let x = 0; x < w; x += 128) c.fillRect(x, h * 0.62, 64, 5); c.fillStyle = '#DADADA'; c.fillRect(0, h * 0.12, w, 4); }, { repeat: [10, 1] }) });
  const conc = new THREE.MeshStandardMaterial({ color: '#B9B4A9', roughness: 0.85, normalMap: grainN(3), normalScale: new THREE.Vector2(0.5, 0.5) });
  const kerbM = new THREE.MeshStandardMaterial({ color: '#D7D2C6', roughness: 0.8 }), lampM = new THREE.MeshBasicMaterial({ color: '#FFF3C8', toneMapped: false });
  const bends = [x0, -TUN.SX, 0, TUN.SX, x1].filter((v, i, a) => i === 0 || i === a.length - 1 || (v > x0 && v < x1));
  for (let i = 0; i < bends.length - 1; i++) {
    const a = bends[i], b = bends[i + 1], len = Math.hypot(b - a, axisY(b) - axisY(a)), mid = (a + b) / 2, ang = Math.atan2(axisY(b) - axisY(a), b - a);
    const wD = 2 * Math.sqrt(RL * RL - dy * dy) - 0.06, wC = 2 * Math.sqrt(RL * RL - cy * cy) - 0.06;
    const road = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.25, wD), [conc, conc, asph, conc, conc, conc]); road.position.set(mid, (axisY(a) + axisY(b)) / 2 + dy - 0.125, 0); road.rotation.z = ang; road.receiveShadow = true; g.add(road); pieces.push([road, '#6F7177']);
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.32), kerbM); kerb.position.set(mid, (axisY(a) + axisY(b)) / 2 + dy + 0.08, -wD / 2 + 0.2); kerb.rotation.z = ang; g.add(kerb); pieces.push([kerb, '#C8C2B4']);
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.16, wC), conc); ceil.position.set(mid, (axisY(a) + axisY(b)) / 2 + cy, 0); ceil.rotation.z = ang; ceil.receiveShadow = true; g.add(ceil); pieces.push([ceil, '#9E998F']);
    for (let x = Math.ceil(a / 2.5) * 2.5; x < b; x += 2.5) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.05), lampM); l.position.set(x, axisY(x) + 0.75, -Math.sqrt(RL * RL - 0.75 * 0.75) + 0.08); l.rotation.z = ang; l.userData.noCut = true; g.add(l); lights.push(l); }
  }
  g.dy = dy; g.cy = cy; g.road = (x) => axisY(x) + dy;
  return { group: g, pieces, lights };
}
/** a ventilation tower over a shaft: a buff-brick house with a big fan in a round opening on top; set(t, k) spins at k */
export function ventTower() {
  const g = new THREE.Group(), brick = new THREE.MeshStandardMaterial({ color: '#D8B98C', roughness: 0.9, map: tex(256, 256, (c, w, h) => { c.fillStyle = '#D9BB8D'; c.fillRect(0, 0, w, h); c.fillStyle = '#B99A6E';
    for (let y = 0; y < h; y += 16) { c.fillRect(0, y, w, 2); for (let x = (y / 16) % 2 ? 0 : 24; x < w; x += 48) c.fillRect(x, y, 2, 16); } }, { repeat: [3, 3] }) });
  const box = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.2, 6.4), brick); box.position.y = 2.1; box.castShadow = true; box.receiveShadow = true; g.add(box);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.3, 6.8), paint('#8F7B62', { metalness: 0 })); roof.position.y = 4.35; g.add(roof);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.18, 12, 48), paint('#5D6770')); ring.rotation.x = Math.PI / 2; ring.position.y = 4.55; g.add(ring);
  const fan = new THREE.Group(); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 0.42), paint('#C9CED3', { metalness: 0.7 })); b.position.x = 0.78; b.rotation.x = 0.45;
    const arm = new THREE.Group(); arm.add(b); arm.rotation.y = i * Math.PI / 3; fan.add(arm); }
  const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 20), paint('#30363C')); fan.add(hubM); fan.position.y = 4.55; g.add(fan);
  const trim = paint('#B49A74', { metalness: 0 }), louvre = paint('#5B4A38', { metalness: 0 }), glass = paint('#2B3A48', { metalness: 0.6, roughness: 0.2 });
  for (const y of [0.15, 4.05]) { const band = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.25, 6.6), trim); band.position.y = y; g.add(band); }   // plinth and cornice
  for (const side of [-1, 1]) for (const fz of [3.21, -3.21]) {   // tall louvred openings and a window on each long face
    const lv = new THREE.Group(); for (let k = 0; k < 9; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.07, 0.12), louvre); s.position.y = k * 0.2; s.rotation.x = 0.5; lv.add(s); }
    lv.position.set(side * 1.6, 0.9, fz); g.add(lv); const w = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.05), glass); w.position.set(side * 1.6, 3.1, fz); g.add(w); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.06), paint('#2F5E8C', { metalness: 0.2 })); door.position.set(0, 0.95, 3.22); g.add(door);
  g.traverse((m) => { m.userData.noCut = true; });
  g.set = (t, k) => { fan.rotation.y = t * 9 * k; }; return g;
}
/** the sump pump: a green motor on a pump casing with its outlet; set(t, k) runs it (a shake and a turning coupling) */
export function pump() {
  const g = new THREE.Group(), motor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.75, 24), paint('#2E9E57')); motor.position.y = 0.95; g.add(motor);
  const fins = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 24, 1, true), paint('#24804A', { side: THREE.DoubleSide })); fins.position.y = 0.95; g.add(fins);
  const casing = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 16), paint('#3F4A54')); casing.scale.set(1, 0.7, 1); casing.position.y = 0.38; g.add(casing);
  const coupling = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 6), paint('#FFC21A')); coupling.position.y = 0.6; g.add(coupling);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.7), paint('#30363C')); base.position.y = 0.06; g.add(base);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; m.userData.noCut = true; });
  g.set = (t, k) => { coupling.rotation.y = t * 25 * k; motor.position.x = Math.sin(t * 61) * 0.006 * k; }; return g;
}
/** a pipe along a path of points (rounded bends), steel grey; returns the mesh with its curve */
export function pipe(points, { r = 0.11, color = '#7D8A96' } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, 'catmullrom', 0.02);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(64, points.length * 24), r, 14, false), paint(color, { metalness: 0.6, roughness: 0.4 })); m.castShadow = true; m.userData.noCut = true; m.curve = curve; return m;
}
/** a builder's spade: ash handle with a D grip and a steel blade; built along +y from the grip (0) to the blade tip (1.1 m) */
export function shovel(scale = 1) {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#B98A4E', roughness: 0.6 }), steel = paint('#9AA3AB', { metalness: 0.85, roughness: 0.3 });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.8, 10), wood); h.position.y = 0.48; g.add(h);
  const grip = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 20), paint('#25282B', { metalness: 0 })); grip.position.y = 0.04; g.add(grip);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.012), steel); blade.position.y = 0.98; g.add(blade);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 20, 1, false, 0, Math.PI), steel); tip.rotation.set(Math.PI / 2, 0, Math.PI / 2); tip.position.y = 1.12; g.add(tip);
  g.scale.setScalar(scale); g.traverse((m) => { if (m.isMesh) m.castShadow = true; m.userData.noCut = true; }); return g;
}
