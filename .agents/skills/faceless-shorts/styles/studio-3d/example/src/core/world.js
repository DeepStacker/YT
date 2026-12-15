// One-world Shorts (2026-11-29, docs/research/viral-shorts-teardown.md §3: "one world that stays and grows, shown in
// cutaway; the picture never rests"). Two general tools for a world built in one scene:
//
//   const cut = cutaway(renderer, { box: { x: [-6, 6], y: [-1.3, 9], z: [0, 40] } })
//   cut.add(mesh | group, { cap: '#DCE8F4', grain: 0.08, bands: 0 })   that geometry is sliced by the box and capped
//   cut.set(k)                                                          k 0..1 slides the box's near face (z) from the
//                                                                       far end to its cut position: the world opens.
//                                                                       Call it after the frame's visibility is set: a cap
//                                                                       copies its piece's visible flag (else it follows the
//                                                                       previous frame and the order probe fails)
//   A capped section without stencils: each sliced mesh gets a twin that draws only its back faces in a flat, lightly
//   grained colour, so wherever the box removes the front of a closed solid (a snow block, the ground slab, a tunnel)
//   the inside reads as a solid cut face. Meshes must be closed (watertight) for the cap to read; skinned people are
//   never sliced. Clipping happens only inside the box (clipIntersection), so the ground beside and behind stays.
//   Post passes do not see clipping (ambient occlusion and depth of field draw the removed part's depth): keep look.ao
//   0 and look.aperture 0 while a cut is open.
//
//   Holes (2026-11-30, the tunnel Short): cutaway(renderer, { box, holes: 6 }) reserves that many cylinders that are
//   carved out of every piece added with { holes: true }, both its surface and its cap: a tunnel bored through the
//   ground, a shaft sunk from the surface, a sinkhole. cut.hole(i, a, b, r) sets cylinder i (axis a → b, radius r, flat
//   ends; a hole ending at a tunnel face stops exactly there), cut.hole(i, null) removes it; call it every frame from the
//   world state (a pure function of t). A hole only removes the solid: put the hole's own inner wall (raw mud, a lining)
//   in as a mesh, as the tunnel kit does.
//
//   const cam = rail([[t, { p: [x, y, z], l: [x, y, z], fov, ease }], ...], { shake })
//   cam.go(t)      places the camera on a Catmull-Rom path through the keys (moving through them, never stopping,
//                  unless a key's ease is 'in' / 'out' / 'inout'); returns the focus distance
//   cam.blur(t)    the camera's image motion over the shutter as { dx, dy, zoom } for film3d's motion blur: a whip pan
//                  streaks, a fast push streaks outwards, a slow drift stays sharp
// Both are pure functions of t (no state between frames), so frames render in any order in any browser.
import * as THREE from 'three';
import { W, H } from './stage.js';

const V3 = (a) => (a?.isVector3 ? a.clone() : new THREE.Vector3(...a));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** hole cylinders shared by every material that opts in (see the header): GLSL and the shader patch */
const HOLE_GLSL = (n) => `uniform vec4 uHoleA[${n}]; uniform vec4 uHoleB[${n}]; uniform float uCutZ; varying vec3 vHoleW;
vec3 onSection(vec3 p){ return (cameraPosition.z > uCutZ && p.z < uCutZ - 1e-3) ? mix(cameraPosition, p, (cameraPosition.z - uCutZ) / (cameraPosition.z - p.z)) : p; }
bool inHole(vec3 p){ for (int i = 0; i < ${n}; i++) { if (uHoleB[i].w < 0.5) continue; vec3 a = uHoleA[i].xyz, ab = uHoleB[i].xyz - a;
  float h = dot(p - a, ab) / max(dot(ab, ab), 1e-6); if (h < 0.0 || h > 1.0) continue; if (length(p - a - ab * h) < uHoleA[i].w) return true; } return false; }
float holeEdge(vec3 p){ float d = 1e3; for (int i = 0; i < ${n}; i++) { if (uHoleB[i].w < 0.5) continue; vec3 a = uHoleA[i].xyz, ab = uHoleB[i].xyz - a;
  float L = length(ab), h = dot(p - a, ab) / max(L * L, 1e-6), along = max(-h, h - 1.0) * L; d = min(d, max(length(p - a - ab * clamp(h, 0.0, 1.0)) - uHoleA[i].w, along)); } return d; }`;
function patchHoles(mat, holes) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.uniforms.uHoleA = holes.A; sh.uniforms.uHoleB = holes.B; sh.uniforms.uCutZ = holes.Z;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHoleW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHoleW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HOLE_GLSL(holes.n)}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (inHole(vHoleW)) discard;');
    if (mat.userData.isCapMat) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.5, 1.0, smoothstep(0.0, 0.32, holeEdge(onSection(vHoleW))));');   // the cap is drawn on the solid's far side: measure where the eye crosses the cut
  };
  mat.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|holes${holes.n}`;
  mat.needsUpdate = true;
}

/** the cap material: unlit, flat colour with a faint grain (and optional horizontal strata, e.g. a snowpack's layers)
 *  in world space, so the cut face of every piece reads as one material */
function capMaterial(color, planes, { grain = 0.07, bands = 0, bandColor = null } = {}, cutZ = { value: 0 }) {
  // polygon offset: where two cut solids touch (strata, a block on a block) the cap of the one the eye is inside must win
  // over the neighbour's coplanar outer face, or the section shows z-fighting streaks (the tunnel's stacked strata, 2026-11-30)
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, clippingPlanes: planes, clipIntersection: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrain = { value: grain }; sh.uniforms.uBands = { value: bands }; sh.uniforms.uBandCol = { value: new THREE.Color(bandColor || color) }; sh.uniforms.uCapZ = cutZ;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCapW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvCapW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCapW; uniform float uGrain, uBands, uCapZ; uniform vec3 uBandCol;
float capH(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float capN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(capH(i), capH(i + vec3(1,0,0)), f.x), mix(capH(i + vec3(0,1,0)), capH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(capH(i + vec3(0,0,1)), capH(i + vec3(1,0,1)), f.x), mix(capH(i + vec3(0,1,1)), capH(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  // the grain is measured where the eye crosses the cut (the cap is drawn on the solid's far side), so it sits still on the section face
  vec3 cq = (cameraPosition.z > uCapZ && vCapW.z < uCapZ - 1e-3) ? mix(cameraPosition, vCapW, (cameraPosition.z - uCapZ) / (cameraPosition.z - vCapW.z)) : vCapW;
  float g = capN(cq * 9.0) * 0.6 + capN(cq * 31.0) * 0.4;
  diffuseColor.rgb *= 1.0 - uGrain + uGrain * 2.0 * g;
  if (uBands > 0.0) { float b = smoothstep(0.35, 0.5, abs(fract(cq.y * uBands + capN(cq * 1.7) * 0.6) - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, uBandCol, b * 0.55); }`);
  };
  m.customProgramCacheKey = () => `cap2-${grain}-${bands}`;
  return m;
}

/** a box-shaped cut through the world (see the header). box: { x: [x0, x1], y: [y0, y1], z: [zCut, zFar] }: the box
 *  removes x0..x1 · y0..y1 · zCut..zFar, the camera's side of a cut at z = zCut. */
export function cutaway(renderer, { box, holes: nHoles = 0 }) {
  renderer.localClippingEnabled = true;
  const [x0, x1] = box.x, [y0, y1] = box.y, [z0, z1] = box.z;
  const cutZ = { value: z1 }, holes = nHoles > 0 ? { n: nHoles, A: { value: Array.from({ length: nHoles }, () => new THREE.Vector4()) }, B: { value: Array.from({ length: nHoles }, () => new THREE.Vector4()) }, Z: cutZ } : null;
  // a fragment is removed when it is on the negative side of every plane (clipIntersection): inside the box
  const near = new THREE.Plane(new THREE.Vector3(0, 0, -1), z0), planes = [near, new THREE.Plane(new THREE.Vector3(1, 0, 0), -x1), new THREE.Plane(new THREE.Vector3(-1, 0, 0), x0),
    new THREE.Plane(new THREE.Vector3(0, 1, 0), -y1), new THREE.Plane(new THREE.Vector3(0, -1, 0), y0), new THREE.Plane(new THREE.Vector3(0, 0, 1), -z1)];
  const caps = [], mats = new Set();
  const api = {
    planes, z: z0,
    /** slice mesh (or every mesh under a group) by the box; cap: the cut face's colour (grain, bands, bandColor) */
    add(obj, { cap = '#E6EEF6', holes: carve = false, ...o } = {}) {
      if (carve && !holes) throw new Error('cut.add(..., { holes: true }): create the cutaway with { holes: n }');
      obj.traverse((m) => {
        if (!m.isMesh || m.isSkinnedMesh || m.userData.isCap || m.userData.noCut) return;
        for (const mat of [].concat(m.material)) { mat.clippingPlanes = planes; mat.clipIntersection = true; mat.clipShadows = true; if (carve && !mats.has(mat)) patchHoles(mat, holes); mats.add(mat); }
        const cm = capMaterial(m.userData.cap || cap, planes, o, cutZ); if (carve) { cm.userData.isCapMat = true; patchHoles(cm, holes); }
        const twin = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, cm, m.count) : new THREE.Mesh(m.geometry, cm);
        if (m.isInstancedMesh) twin.instanceMatrix = m.instanceMatrix;
        twin.userData.isCap = true; twin.castShadow = false; twin.receiveShadow = false; twin.renderOrder = m.renderOrder;
        m.add(twin); caps.push([m, twin]);
      });
      return obj;
    },
    /** hole i: a cylinder from a to b ([x, y, z] or Vector3) of radius r carved out of every { holes: true } piece; null clears it */
    hole(i, a, b, r) {
      if (!holes || i >= holes.n) throw new Error(`cut.hole(${i}): the cutaway has ${holes ? holes.n : 0} holes`);
      if (!a) { holes.B.value[i].w = 0; return api; }
      const A = V3(a), B = V3(b); holes.A.value[i].set(A.x, A.y, A.z, r); holes.B.value[i].set(B.x, B.y, B.z, 1); return api;
    },
    /** true when world point p is inside an active hole (the same test the shaders make), for placing things */
    inHole(p) {
      if (!holes) return false; const P = V3(p);
      for (let i = 0; i < holes.n; i++) { const A = holes.A.value[i], B = holes.B.value[i]; if (B.w < 0.5) continue;
        const a = new THREE.Vector3(A.x, A.y, A.z), ab = new THREE.Vector3(B.x, B.y, B.z).sub(a), h = P.clone().sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-6);
        if (h >= 0 && h <= 1 && P.clone().sub(a).sub(ab.multiplyScalar(h)).length() < A.w) return true; }
      return false;
    },
    /** k = 0: no cut (the box's near face sits at zFar); k = 1: cut at zCut. Caps show only while something is cut. */
    set(k) {
      near.constant = THREE.MathUtils.lerp(z1, z0, clamp(k)); api.k = clamp(k); cutZ.value = near.constant;
      for (const [m, twin] of caps) { twin.visible = api.k > 0.001 && m.visible; if (m.isInstancedMesh) twin.count = m.count; }
      return api;
    },
  };
  api.set(0); return api;
}

const EASE = { in: (k) => k * k * k, out: (k) => 1 - (1 - k) ** 3, inout: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), lin: (k) => k };
/** uniform Catmull-Rom between b and c (a and d the neighbours), parameter k 0..1 */
function cr(a, b, c, d, k) {
  const k2 = k * k, k3 = k2 * k;
  return new THREE.Vector3().addScaledVector(a, -0.5 * k3 + k2 - 0.5 * k).addScaledVector(b, 1.5 * k3 - 2.5 * k2 + 1).addScaledVector(c, -1.5 * k3 + 2 * k2 + 0.5 * k).addScaledVector(d, 0.5 * k3 - 0.5 * k2);
}
/** a camera on a rail (see the header). keys: [[t, { p, l, fov = 40, ease, roll }], ...] sorted by t; shake(t) → metres
 *  of handheld drift. A key's ease ('in' | 'out' | 'inout') shapes the leg that ends at it; 'cut' jumps to it (a hard cut). */
export function rail(keys, { shake = null, near = 0.05, far = 4000, shutter = 0.5 / 30 } = {}) {
  const K = keys.map(([t, o]) => ({ t, p: V3(o.p), l: V3(o.l), fov: o.fov ?? 40, ease: o.ease, roll: o.roll ?? 0 }));
  const cam = new THREE.PerspectiveCamera(K[0].fov, W / H, near, far);
  const at = (t) => {
    if (t <= K[0].t) return K[0]; if (t >= K[K.length - 1].t) return K[K.length - 1];
    let i = 0; while (i < K.length - 2 && K[i + 1].t <= t) i++;
    const A = K[i], B = K[i + 1];
    if (B.ease === 'cut') return A;   // hold A until the cut lands on B
    let k = (t - A.t) / (B.t - A.t); k = (EASE[B.ease] || EASE.lin)(k);
    // neighbours for the curve's tangents; a hard cut on either side starts or ends the path fresh
    const P = i > 0 && A.ease !== 'cut' ? K[i - 1] : A, N = i + 2 < K.length && K[i + 2].ease !== 'cut' ? K[i + 2] : B;
    return { p: cr(P.p, A.p, B.p, N.p, k), l: cr(P.l, A.l, B.l, N.l, k), fov: A.fov + (B.fov - A.fov) * k, roll: A.roll + (B.roll - A.roll) * k };
  };
  const pose = (c, t) => {
    const s = at(t); c.position.copy(s.p); c.fov = s.fov; c.up.set(Math.sin(s.roll), Math.cos(s.roll), 0);
    const look = s.l.clone();
    if (shake) { const a = shake(t); c.position.x += (Math.sin(t * 7.3) + 0.5 * Math.sin(t * 17.9 + 1)) * a; c.position.y += (Math.sin(t * 6.1 + 2) + 0.4 * Math.sin(t * 21.3)) * a; look.x += Math.sin(t * 4.9 + 3) * a * 0.6; }
    c.lookAt(look); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return c.position.distanceTo(look);
  };
  const ghost = cam.clone();
  cam.go = (t) => pose(cam, t);
  /** image motion over the shutter, in frame fractions (and zoom) */
  cam.blur = (t, k = 1) => {
    pose(ghost, t); const d = ghost.position.distanceTo(at(t).l);
    const pts = [new THREE.Vector3(0, 0, 0.5), new THREE.Vector3(0, 0.8, 0.5)].map((n) => {   // the frame centre and a point near the top edge, at the focus depth
      const v = new THREE.Vector3(n.x, n.y, -1).unproject(ghost).sub(ghost.position).normalize(); return ghost.position.clone().addScaledVector(v, d); });
    // the shutter never spans a hard cut: a frame next to one took the jump between the two framings as camera motion and
    // smeared the whole picture (the tunnel Short's hook, 2026-11-30); keep both samples on this frame's side of the cut
    let t0 = t - shutter / 2, t1 = t + shutter / 2;
    for (const k of K) if (k.ease === 'cut' && k.t > t0 && k.t <= t1) { if (t < k.t) t1 = k.t - 1e-4; else t0 = k.t; }
    const span = Math.max(1e-4, t1 - t0);
    pose(ghost, t0); const a = pts.map((p) => p.clone().project(ghost));
    pose(ghost, t1); const b = pts.map((p) => p.clone().project(ghost));
    const f = shutter / span, dx = (b[0].x - a[0].x) / 2 * f, dy = (b[0].y - a[0].y) / 2 * f, zoom = ((b[1].y - b[0].y) - (a[1].y - a[0].y)) / Math.max(0.2, Math.abs(a[1].y - a[0].y)) * f;
    return { dx: dx * k, dy: dy * k, zoom: zoom * k };
  };
  cam.state = at;
  return cam;
}
/** project a world point to frame pixels [x, y] (behind the camera: null) */
export function toScreen(cam, p) { const q = V3(p).project(cam); if (q.z > 1) return null; return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; }

/** "Peel back", the channel's rewind (2026-11-30, first used in the "built wrong first" tunnel Short; our own design,
 *  not a tape-deck REW): the finished frame on ctx is sliced into horizontal layers that slide back to the right one
 *  after another, like layers of a stack being peeled, under a cyan duotone with a rewind mark and a label.
 *  Draw it in a shot's overlay (2D, after the 3D frame) while the world itself runs backwards (state(t) at a reversed
 *  time). k: 0..1 strength (fade it in and out), t: film time (drives the strip motion; a pure function of t). */
export function peel(ctx, k, t, { label = 'REWIND', strips = 14, tint = '#29C4FF', ink = '#FFFFFF' } = {}) {
  if (k <= 0.001) return;
  const cv = ctx.canvas, sx = cv.width / W, sy = cv.height / H;
  const snap = peel.snap && peel.snap.width === cv.width && peel.snap.height === cv.height ? peel.snap : (peel.snap = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }));
  const s = snap.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, snap.width, snap.height); s.drawImage(cv, 0, 0);
  ctx.save();
  const h = H / strips;
  for (let i = 0; i < strips; i++) {   // each layer slides right by its own amount, wrapping round (the stack moving backwards)
    const ph = (i * 0.618) % 1, off = ((t * (0.9 + ph * 1.6) * W * 0.9 + ph * W) % W) * Math.min(1, k * 1.4) * (0.35 + 0.65 * ((i % 3) / 2));
    const y = i * h;
    ctx.drawImage(snap, 0, y * sy, cv.width, h * sy + 1, off, y, W, h + 1 / sy);
    ctx.drawImage(snap, 0, y * sy, cv.width, h * sy + 1, off - W, y, W, h + 1 / sy);
    ctx.fillStyle = `rgba(255,255,255,${0.10 * k})`; ctx.fillRect(0, y, W, 3);   // the layer edges catch the light
  }
  ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = 0.75 * k; ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  for (let y = 0; y < H; y += 6) { ctx.fillStyle = `rgba(0,20,40,${0.10 * k})`; ctx.fillRect(0, y, W, 2); }   // fine scan lines
  // the mark: a ring turning backwards with two back-pointing chevrons, and the label under it
  const cx = W / 2, cy = H * 0.36, R = 120, a = clamp(k * 1.6);
  ctx.globalAlpha = a; ctx.lineCap = 'round'; ctx.strokeStyle = ink; ctx.lineWidth = 16; ctx.shadowColor = 'rgba(0,30,60,0.5)'; ctx.shadowBlur = 24;
  ctx.beginPath(); ctx.arc(cx, cy, R, -t * 9, -t * 9 + Math.PI * 1.55); ctx.stroke();
  ctx.fillStyle = ink;
  for (const dx of [-38, 22]) { ctx.beginPath(); ctx.moveTo(cx + dx - 30, cy); ctx.lineTo(cx + dx + 22, cy - 40); ctx.lineTo(cx + dx + 22, cy + 40); ctx.closePath(); ctx.fill(); }
  ctx.font = '900 72px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '8px'; ctx.fillText(label, cx, cy + R + 90);
  ctx.restore(); ctx.letterSpacing = '0px';
}
