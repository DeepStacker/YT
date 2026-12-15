// Studio 3D stage helpers: a dark studio with a glossy floor, soft-shadowed spotlights, small math. Used by the scene
// library (scenes3d.js) and by hand-built shot files (references/short-memory-price/src/shots.js).
import * as THREE from 'three';

export let W = 1920, H = 1080;   // the frame: 16:9, or 9:16 for Shorts (setFrame, called by main.js before any shot is built)
export function setFrame(w, h) { W = w; H = h; }
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
export const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** the product-shot studio (2026-11-22, the approved bright look replacing the dark set the owner called "80s"): a seamless
 *  pale backdrop the floor fades into, a matte floor with a soft sheen, real studio reflections from the HDRI the scripted
 *  builder loads. { dark: true } keeps the old night set (fog-dark background, glossy black floor) for night scenes. */
export function studio(scene, { dark = false, near = 8, far = 24 } = {}) {
  const bg = dark ? '#050608' : '#E4E6EA';
  scene.background = new THREE.Color(bg); scene.fog = new THREE.Fog(bg, dark ? near : 9, dark ? far : 30); scene.environmentIntensity = dark ? 0.35 : 0.7;
  const mat = dark ? new THREE.MeshPhysicalMaterial({ color: '#08090C', roughness: 0.38, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.2 })
    : new THREE.MeshPhysicalMaterial({ color: '#D9DCE1', roughness: 0.55, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45 });
  const f = new THREE.Mesh(new THREE.CircleGeometry(30, 96), mat); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f); return f;
}
export function spot(scene, color, intensity, pos, target, { shadow = false, angle = 0.5, penumbra = 0.8 } = {}) {
  const s = new THREE.SpotLight(color, intensity, 0, angle, penumbra, 1.6); s.position.copy(pos); s.target.position.copy(target);
  if (shadow) { s.castShadow = true; s.shadow.mapSize.set(4096, 4096); s.shadow.bias = -0.0002; s.shadow.normalBias = 0.02; s.shadow.radius = 5; }
  scene.add(s, s.target); return s;
}
