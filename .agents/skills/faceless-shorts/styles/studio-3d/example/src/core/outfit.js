// Re-dressing a person for a story (2026-11-29): one protagonist with a signature colour (the red jacket of the
// teardown's Cutting Plane Short), and clothes that fit the world (a parka at -40, not a T-shirt).
//
//   outfit(p, { torso: '#D23B2E', legs: '#1F2B3D', hands: '#1C1D21', feet: '#2B2522' })
//     recolours the person's own clothes by body region, keeping the photographed folds and seams: each vertex's region
//     is the bone that moves it most (spine and arms = torso, hands and fingers = hands, pelvis and legs = legs, feet),
//     and the texture's brightness is kept under the new colour. Head and neck stay as they are.
//   hood(p, { color, fur }) a parka hood up over the head with a fur ruff round the face, carried by the head bone
//   helmet(p, { color })    a construction hard hat on the crown, carried by the head bone
// Works on the realistic Rocketbox rig (bone names 'Bip01 ...') and the toon rig. Call once, after crowd.add().
import * as THREE from 'three';

const REGION = [   // the first pattern a bone name matches gives its region
  [/hand|finger|wrist|thumb|index|middle|ring|pinky/i, 'hands'], [/foot|toe/i, 'feet'], [/thigh|calf|upperleg|lowerleg|pelvis|hips|body$/i, 'legs'],
  [/spine|clavicle|upperarm|forearm|lowerarm|shoulder|abdomen|torso|chest/i, 'torso'], [/neck|head|jaw|eye|brow|lid|tongue|ponytail|hair/i, 'head'],
];
const regionOf = (name) => (REGION.find(([re]) => re.test(name)) || [null, 'head'])[1];

/** the region (torso, hands, legs, feet, head) each vertex of a skinned mesh belongs to, from its strongest bone */
export function vertexRegions(mesh) {
  const si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight, bones = mesh.skeleton.bones, out = new Array(si.count);
  for (let v = 0; v < si.count; v++) { let best = 0, w = -1; for (let k = 0; k < 4; k++) { const x = sw.getComponent(v, k); if (x > w) { w = x; best = si.getComponent(v, k); } } out[v] = regionOf(bones[best]?.name || ''); }
  return out;
}

export function outfit(p, colors = {}, { strength = 0.92 } = {}) {
  p.root.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    const reg = vertexRegions(m), n = reg.length, tint = new Float32Array(n * 4), c = new THREE.Color();
    for (let v = 0; v < n; v++) { const col = colors[reg[v]]; if (!col) continue; c.set(col).convertSRGBToLinear(); tint.set([c.r, c.g, c.b, strength], v * 4); }
    m.geometry = m.geometry.clone(); m.geometry.setAttribute('aTint', new THREE.BufferAttribute(tint, 4));
    m.material = [].concat(m.material).map((src) => {
      const mat = src.clone(); mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTint; varying vec4 vTint;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = aTint;');
        // the new colour at the texture's own brightness (folds, seams and stitching stay), lifted a little so dark denim
        // does not turn the red to maroon
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTint;').replace('#include <map_fragment>',
          '#include <map_fragment>\nfloat tl = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = mix(diffuseColor.rgb, vTint.rgb * (0.45 + 1.1 * tl), vTint.a);');
      };
      mat.customProgramCacheKey = () => 'outfit'; return mat;
    });
    if (m.material.length === 1) m.material = m.material[0];
  });
  return p;
}

/** the head's bounding box at rest, in world space (from the vertices its strongest bones are head bones) */
function headBox(p) {
  p.root.updateMatrixWorld(true);
  const box = new THREE.Box3(), v = new THREE.Vector3();
  p.root.traverse((m) => {
    if (!m.isSkinnedMesh) return; const reg = vertexRegions(m), pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) if (reg[i] === 'head') { m.getVertexPosition(i, v); box.expandByPoint(v.applyMatrix4(m.matrixWorld)); }
  });
  return box;
}
/** hang group g (built round the origin, +z forward, +y up) on the head bone, placed at world point c at rest */
function onHead(p, g, c) {
  const W = new THREE.Matrix4().compose(c, p.root.getWorldQuaternion(new THREE.Quaternion()), new THREE.Vector3(1, 1, 1));
  p.head.updateMatrixWorld(true); const L = p.head.matrixWorld.clone().invert().multiply(W); L.decompose(g.position, g.quaternion, g.scale);
  p.head.add(g); return g;
}

/** a construction hard hat (2026-11-30, the tunnel builder): a glossy dome shell with a front peak, a raised ridge and
 *  a brim, sitting on the crown of the head; color is the shell */
export function helmet(p, { color = '#FFD21F', scale = 1, lift = 0.0 } = {}) {
  const box = headBox(p), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), r = Math.max(size.x, size.z) * 0.6 * scale;
  const g = new THREE.Group(), mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), mat); shell.scale.set(1, 0.82, 1.12); shell.castShadow = true; g.add(shell);
  const ridge = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.07, 8, 40, Math.PI), mat); ridge.rotation.y = Math.PI / 2; ridge.scale.set(1, 0.82, 1.12); g.add(ridge);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.14, r * 0.07, 40), mat); brim.scale.set(1, 1, 1.12); brim.castShadow = true; g.add(brim);
  const peak = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.8, r * 0.07, 32, 1, false, -Math.PI * 0.35, Math.PI * 0.7), mat); peak.position.set(0, -r * 0.03, r * 0.42); peak.rotation.x = 0.12; g.add(peak);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.0, r * 1.0, r * 0.12, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#2A2A2A', roughness: 0.8, side: THREE.DoubleSide })); band.position.y = -r * 0.06; band.scale.set(1, 1, 1.1); g.add(band);
  p.helmetMesh = onHead(p, g, c.clone().add(new THREE.Vector3(0, size.y * (0.26 + lift), -size.z * 0.02))); return p.helmetMesh;
}

/** a parka hood with a fur ruff, fixed to the head bone (sized from the head's own vertices at rest) */
export function hood(p, { color = '#C8322A', fur = '#E9DFCF', back = 0.02, scale = 1 } = {}) {
  const box = headBox(p);
  const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), r = Math.max(size.x, size.z) * 0.44 * scale;
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color, roughness: 0.78, side: THREE.DoubleSide });
  // a sphere shell open at the face (rotated so its open cap looks forward, +z) closed round the back and under the chin
  const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 24, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.7), mat);
  shell.rotation.x = Math.PI / 2; shell.scale.set(1, 1.22, 1.08); shell.position.z = -r * 0.12; shell.castShadow = true; g.add(shell);   // longer at the back and taller than the head: a hood, not a helmet
  // the ruff: a tube of fur, its surface jittered into tufts (seeded, so every frame and browser agrees)
  const rg = new THREE.TorusGeometry(r * Math.sin(Math.PI * 0.3), r * 0.14, 10, 64), rp = rg.attributes.position, rc = new THREE.Vector3();
  for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), a = Math.atan2(y, x), R0 = r * Math.sin(Math.PI * 0.3); rc.set(Math.cos(a) * R0, Math.sin(a) * R0, 0);
    const d = new THREE.Vector3(x, y, rp.getZ(i)).sub(rc), j = 1 + 0.45 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); rp.setXYZ(i, rc.x + d.x * j, rc.y + d.y * j, d.z * j); }
  rg.computeVertexNormals();
  const ruff = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: fur, roughness: 1, flatShading: true }));
  ruff.position.z = r * Math.cos(Math.PI * 0.3); ruff.castShadow = true; g.add(ruff);
  // world placement at rest: the head's centre, a little back and up, axes of the person's root; then into the head bone
  p.hoodMesh = onHead(p, g, c.clone().add(new THREE.Vector3(0, size.y * 0.06, -back))); return g;
}
