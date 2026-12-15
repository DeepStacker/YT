// Skeleton helpers shared by the 3D people (studio-3d core/people.js) and the channel presenter (core/presenter3d.js),
// both on the Rocketbox Biped rig (2026-11-24: moved here from people.js when the presenter needed them in the 2D engines).
//   prepareClip(src, opts)   a motion-capture clip made ready to play from any time (root fitted, loops cross-faded)
//   reach(upper, lower, wrist, target, pole, w)   two-bone arm IK towards a world point
//   turn(bone, from, to, w)  rotate a bone in world space so `from` points along `to`
//   dressReal(object)        a Rocketbox avatar's own copies of its materials, tuned to read as skin, cloth and hair
import * as THREE from 'three';

export const san = (n) => THREE.PropertyBinding.sanitizeNodeName(n);
export function bonesByName(root) { const m = {}; root.traverse((o) => { m[o.name] = o; }); return m; }
export const wq = (o) => o.getWorldQuaternion(new THREE.Quaternion()), wp = (o) => o.getWorldPosition(new THREE.Vector3());

/** a motion-capture clip made ready to play from any shot time: the root (Bip01) scaled by `ratio` (the avatar's
 *  pelvis height over the capture skeleton's); a walk (move) made in place, its forward travel becoming its speed
 *  (userData.speed, m/s: the feet stay planted at any pace); a loop's last moments cross-faded into its first, so it
 *  repeats without a pop (motion capture never ends where it starts: the loop's period is the clip minus the fade).
 *  Tracks for bones the avatar lacks are dropped (`bones`: node names). */
export function prepareClip(src, { ratio = 1, once = false, move = false, bones = null, fps = 30 } = {}) {
  const D = src.duration, B = once ? 0 : move ? Math.min(0.12, D * 0.1) : Math.min(0.5, D * 0.12), P = D - B;
  let drift = [0, 0, 0], speed = 0;
  const root = src.tracks.find((x) => x.name === 'Bip01.position');
  if (root && move) { const it = root.createInterpolant(), a = [...it.evaluate(0)], b = [...it.evaluate(D)]; drift = [b[0] - a[0], 0, b[2] - a[2]]; speed = (Math.hypot(drift[0], drift[2]) * ratio) / D; }
  const n = Math.max(2, Math.round(P * fps) + 1), times = new Float32Array(n).map((_, i) => (i / (n - 1)) * P), out = [];
  for (const tr of src.tracks) {
    const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(tr.name); if (bones && !bones.has(nodeName)) continue;
    const quat = propertyName === 'quaternion', isRoot = nodeName === 'Bip01' && propertyName === 'position';
    if (tr.times.length === 1 && !isRoot) { out.push(tr.clone()); continue; }   // a bone the clip holds still
    const it = tr.createInterpolant(), k = quat ? 4 : 3, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), vals = new Float32Array(n * k);
    const at = (t) => { const v = [...it.evaluate(Math.min(D, t))]; if (isRoot) for (let j = 0; j < 3; j++) v[j] = (v[j] - drift[j] * (t / D)) * ratio; return v; };
    for (let i = 0; i < n; i++) {
      const t = times[i]; let v = at(t);
      if (t < B) { const w = t / B, u = at(t + P);   // the tail [P, D) fades into the head [0, B)
        if (quat) { qa.fromArray(u); qb.fromArray(v); if (qa.dot(qb) < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w); v = qa.slerp(qb, w).toArray(); } else v = u.map((x, j) => x + (v[j] - x) * w); }
      vals.set(v, i * k);
    }
    out.push(new (quat ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack)(tr.name, times, vals));
  }
  const c = new THREE.AnimationClip(src.name, P, out); c.userData = { speed }; return c;
}
// ---------- two-bone arm IK (poses no clip has) ----------
/** move shoulder→elbow→wrist so the wrist reaches `target` (world), the elbow bending towards `pole` (a world direction);
 *  w blends from the clip's pose (0) to the reach (1) */
export function reach(upper, lower, wrist, target, pole, w) {
  if (w <= 0) return;
  const S = wp(upper), E = wp(lower), H = wp(wrist), l1 = S.distanceTo(E), l2 = E.distanceTo(H);
  const T = target.clone(), u = T.clone().sub(S); let d = u.length(); u.normalize();
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), (l1 + l2) * 0.999); T.copy(S).addScaledVector(u, d);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const p = pole.clone().addScaledVector(u, -pole.dot(u)); if (p.lengthSq() < 1e-6) p.set(0, -1, 0); p.normalize();
  const Ew = S.clone().addScaledVector(u, a).addScaledVector(p, h);
  turn(upper, E.clone().sub(S).normalize(), Ew.clone().sub(S).normalize(), w); upper.updateMatrixWorld(true);
  const E2 = wp(lower), H2 = wp(wrist); turn(lower, H2.clone().sub(E2).normalize(), T.clone().sub(E2).normalize(), w); lower.updateMatrixWorld(true);
}
/** rotate bone b in world space so direction `from` points along `to`, by weight w */
export function turn(b, from, to, w) {
  const r = new THREE.Quaternion().setFromUnitVectors(from, to), pw = wq(b.parent), world = pw.clone().multiply(b.quaternion);
  const goal = r.multiply(world), local = pw.invert().multiply(goal); b.quaternion.slerp(local, w);
}


/** a realistic avatar's own materials (each person owns them, for the same reason as above). The photographed textures
 *  carry skin, hair and clothes; the converted glTF only lacks how they shine: skin a soft sheen (no subsurface light in
 *  real time, so a little less rough than cloth), cloth matte with a faint fabric sheen, and the hair cards (eyelashes,
 *  hair) cut out by their alpha rather than blended (blended cards sorted by depth flickered between neighbours). */
export function dressReal(o) {
  const mine = new Map();
  o.traverse((m) => {
    if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    m.material = [].concat(m.material).map((src) => {
      if (mine.has(src)) return mine.get(src);
      const c = src.clone(), hair = /opacity/.test(src.name), head = /head/.test(src.name);
      c.metalness = 0; c.envMapIntensity = 0.8;
      if (hair) Object.assign(c, { transparent: false, alphaTest: 0.42, depthWrite: true, roughness: 0.6, side: THREE.DoubleSide });
      else { c.side = THREE.FrontSide; c.roughness = head ? 0.52 : 0.78; if (c.isMeshPhysicalMaterial && !head) { c.sheen = 0.35; c.sheenRoughness = 0.8; c.sheenColor = new THREE.Color('#FFFFFF'); } }
      mine.set(src, c); return c;
    });
    if (m.material.length === 1) m.material = m.material[0];
  });
}

