// Real models from the model library (~/.faceless-shorts/models/<name>/scene.gltf or scene.glb, served at /models/ by capture.mjs;
// downloaded with scripts/models3d.py, credited by deliver.py when a video's code names them as '<name>').
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader(), PACKS = {};
/** the model file in a library folder: animated characters (char-*) and animation libraries (anim-*) are compact binary
 *  glTF (models3d.py import), everything downloaded from Sketchfab or Poly Haven is scene.gltf */
export const fileOf = (name) => (/^(char|anim)-/.test(name) ? 'scene.glb' : 'scene.gltf');
/** the loaded glTF of a library model (cached: load once, clone per use) */
export function pack(name) { return (PACKS[name] ??= loader.loadAsync(`models/${name}/${fileOf(name)}`)); }

/** a copy of a library model, its largest side scaled to `size` (scene units), centred on x/z, standing on y = 0;
 *  `upright` turns a model stored lying down (its longest side along y when it should be along z) */
export async function fit(name, size, opts = {}) { return place((await pack(name)).scene, size, opts); }

const READY = {};
/** load library models before scenes that are built synchronously (the scripted builder) ask for them */
export async function preload(names) { await Promise.all(names.map(async (n) => { READY[n] = await pack(n); })); }
/** fit() for a model preload() has loaded */
export function fitNow(name, size, opts = {}) {
  if (!READY[name]) throw new Error(`library model "${name}" was not preloaded`);
  return place(READY[name].scene, size, opts);
}

/** is a library model or texture loaded (preload) */
export const isReady = (name) => !!READY[name];
/** the preloaded glTF itself (scene, animations): animated characters need the clips too (people.js) */
export function gltfNow(name) { if (!READY[name]) throw new Error(`library model "${name}" was not preloaded`); return READY[name]; }

/** a surface material from a Poly Haven texture set in the library ('tex-*', models3d.py haven <slug> tex-<name>: colour,
 *  normal and roughness maps), tiled `repeat` times; preload() it first. Photographed surfaces (concrete, wood, asphalt)
 *  carry the small irregularities that flat colours lack, which is most of what makes a floor or a desk read as real. */
export function surface(name, repeat = [1, 1], { color, roughness, normalScale } = {}) {
  if (!READY[name]) throw new Error(`library texture "${name}" was not preloaded`);
  let src = null; READY[name].scene.traverse((o) => { if (!src && o.isMesh) src = o.material; });
  const m = src.clone(); m.side = THREE.FrontSide;
  for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) {
    const t = m[k].clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); t.anisotropy = 8; t.needsUpdate = true; m[k] = t; }
  if (color) m.color.set(color); if (roughness != null) m.roughness = roughness; if (normalScale != null) m.normalScale.set(normalScale, normalScale);
  return m;
}

function place(src, size, { upright = false, shadows = true } = {}) {
  const g = src.clone(true), o = new THREE.Group(); o.add(g);
  if (upright) g.rotation.x = -Math.PI / 2;
  g.updateMatrixWorld(true); let b = new THREE.Box3().setFromObject(g); const s = b.getSize(new THREE.Vector3());
  g.scale.multiplyScalar(size / Math.max(s.x, s.y, s.z)); g.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(g); const c = b.getCenter(new THREE.Vector3()); g.position.sub(new THREE.Vector3(c.x, b.min.y, c.z));
  if (shadows) g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  o.userData.size = b.getSize(new THREE.Vector3()); return o;
}
