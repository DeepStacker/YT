// The channel presenter, realistic (2026-11-24, owner: the cartoon host "looks like a child and cartoon, with very few
// movements"; replace him with a mature, realistic man who moves a lot more). One fixed man, the channel's face in every
// video: Microsoft Rocketbox "Male_Adult_07" (MIT), late thirties, grey jacket over an open-collar shirt, with the HeadBox
// facial blendshapes Microsoft added to the Rocketbox heads (visemes, ARKit blinks, brows, smile). scripts/rocketbox.py
// host installs him (char-host) and his clips (anim-host: Rocketbox's own motion capture of men talking, presenting,
// shrugging, thinking, nodding). He is drawn with three.js into his own small WebGL canvas (transparent background) and
// composited into the frame's 2D canvas, so the 2D engines (Inside Out) and the 3D one (the decoder Shorts) show the same man.
// script.json "host": "toon" keeps the cartoon host (core/host.js + presenter.js perform()).
//
// The performance is a pure function of film time t and the word timings (frames render in any order, in any browser):
//   body    Rocketbox talking clips while he speaks (a different clip and stretch every 6.5 s, cross-faded), a breathing idle in
//           pauses; the clips carry the weight shifts, shoulder and torso motion of a real speaker
//   hands   each phrase gets an accent chosen from its words (presenter.js gestureOf): counting on his fingers (a number),
//           hand to chest (I, we), pointing at the picture (this, here, look), a chop on the beat (never, billion), a shrug
//           (a question), open palms (but, actually); two-bone IK on top of the clip, fingers posed per gesture
//   moods   the shot's mood: shock (both hands up, or a hand to the chest, for 1.6 s; eyes wide), point (he points at the
//           picture for 2.6 s), think (hand to chin in pauses), worry (brows up, a frown), happy (smile, livelier talk)
//   face    visemes from the spelling of each word, timed across it (presenter.js visemesAt), jaw with the vowels; blinks at
//           irregular seeded moments; eyes on the camera with small saccades; brows lift on stressed words; a nod on them
//   head    turned toward the camera over the clip's own head motion (eye contact), tilts and nods
//
//   await loadPresenter()   once at boot (after loadTiming)
//   drawPresenter(ctx, { x, y, h, t, mood, lt, side, cut, fade, hands })   x: centre, y: the frame's bottom edge (his waist,
//     or his knees with cut 'knees'), h: pixels from that edge to the top of his head; lt: seconds since the mood's shot
//     began; side: where the picture is ('left' | 'right': he turns and points that way); fade: the bottom 12 % fades out
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, eio } from './lib.js';
import { T } from './timing.js';
import { prepareClip, reach, turn, bonesByName, wq, wp, san, dressReal } from './rig.js';
import { speechPlan, phraseAt, talkAt, beatAt, nodAt, blinkOf, saccadeOf, visemesAt, hash } from './presenter.js';

/** the library entries the presenter loads (deliver.py credits them) */
export const HOST_MODELS = ['char-host', 'anim-host'];
export const HOST_STYLES = ['real', 'toon'];
/** which host a script asks for: "host": "toon" keeps the cartoon; the realistic presenter is the default */
export function hostStyle(script) {
  const h = script?.host ?? 'real';
  if (!HOST_STYLES.includes(h)) throw new Error(`script.json "host": "${h}" (use ${HOST_STYLES.join(' or ')})`);
  return h;
}

// clips (anim-host): the talking base cycles through these; moods and accents use the others
const TALK = ['m_gestic_talk_neutral_01', 'm_gestic_talk_neutral_02', 'm_gestic_talk_neutral_03', 'm_gestic_talk_neutral_04',
  'm_gestic_talk_relaxed_01', 'm_gestic_talk_relaxed_02', 'm_gestic_talk_self_assured_01'];
const TALK_HAPPY = ['m_gestic_talk_excited_01', 'm_gestic_talk_self_assured_01', 'm_gestic_talk_neutral_02'];
const IDLE = 'm_idle_neutral_01', BLOCK = 6.5, FADE = 0.8;
const VIS = { Sil: 'AA_VI_00_Sil', PP: 'AA_VI_01_PP', FF: 'AA_VI_02_FF', TH: 'AA_VI_03_TH', DD: 'AA_VI_04_DD', KK: 'AA_VI_05_KK', CH: 'AA_VI_06_CH',
  SS: 'AA_VI_07_SS', nn: 'AA_VI_08_nn', RR: 'AA_VI_09_RR', aa: 'AA_VI_10_aa', E: 'AA_VI_11_E', I: 'AA_VI_12_I', O: 'AA_VI_13_O', U: 'AA_VI_14_U' };
const FACE_BONE = /^Bip01_[LRM][A-Z]/;   // Bip01_LCheek, Bip01_MJaw...: the face is driven by blendshapes, not the clips' face bones

/** the clip stretch the talking base plays at film time t: [[clip, time in clip, weight]] (pure; exported for tests) */
export function talkLayers(t, list = TALK, durOf = () => 30, seed = 0) {
  const b = Math.floor(t / BLOCK), f = t - b * BLOCK, at = (k) => {
    const name = list[Math.floor(hash(k * 1.37 + seed) * list.length)], span = Math.max(0, durOf(name) - BLOCK - FADE - 0.5);
    return [name, hash(k * 2.71 + seed) * span + (t - k * BLOCK)];
  };
  if (f >= FADE || b <= 0) return [[...at(b), 1]];
  const w = eio(f / FADE); return [[...at(b - 1), 1 - w], [...at(b), w]];
}

let STYLE = 'real';
/** the host this video uses, set once at boot from script.json (hostStyle); scenes that draw him read realHost() */
export function useHost(style) { STYLE = style; }
export const realHost = () => STYLE === 'real';

let H = null;
/** load the presenter (avatar, clips, renderer); call once at boot, after loadTiming() */
export async function loadPresenter() {
  if (H) return H;
  const loader = new GLTFLoader(), [av, an] = await Promise.all(HOST_MODELS.map((n) => loader.loadAsync(`models/${n}/scene.glb`).catch((e) => {
    throw new Error(`presenter model ${n} missing (${e.message}): run scripts/py SKILL/scripts/rocketbox.py host once, or set script.json "host": "toon"`); })));
  const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 64;
  let lost = false; canvas.addEventListener('webglcontextlost', (e) => { lost = true; e.preventDefault(); });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
  renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  // a soft studio: warm key from camera left and above (it casts the shadows that model the face), a cool fill, two rims
  // from behind that draw his outline against any background, and sky/ground bounce
  const key = new THREE.DirectionalLight('#FFE6CF', 2.6); key.position.set(-1.6, 2.6, 2.4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -0.8, right: 0.8, top: 2.1, bottom: 0.6, near: 0.5, far: 8 }); key.target.position.set(0, 1.4, 0);
  const fill = new THREE.DirectionalLight('#C9DCFF', 0.7); fill.position.set(2.2, 1.4, 2.0);
  const rimA = new THREE.DirectionalLight('#DDE9FF', 2.4); rimA.position.set(1.4, 2.2, -2.4);
  const rimB = new THREE.DirectionalLight('#FFE3C4', 1.3); rimB.position.set(-1.6, 1.9, -2.0);
  scene.add(key, key.target, fill, rimA, rimB, new THREE.HemisphereLight('#FFF6EC', '#6B5A4C', 0.45));

  const avatar = av.scene; dressReal(avatar);
  avatar.traverse((m) => { if (m.isMesh) for (const mt of [].concat(m.material)) mt.envMapIntensity = 0.9; });
  avatar.updateMatrixWorld(true);
  const B = bonesByName(avatar), b = (n) => B[san(n)];
  const toe = wp(b('Bip01 L Toe0')).sub(wp(b('Bip01 L Foot'))), turnY = Math.atan2(toe.x, toe.z);
  avatar.rotation.y = -turnY;   // he faces +z (the camera)
  const body = new THREE.Group(); body.add(avatar); scene.add(body); body.updateMatrixWorld(true);
  const morphs = []; avatar.traverse((m) => { if (m.isMesh && m.morphTargetDictionary) morphs.push(m); });
  const rest = []; avatar.traverse((x) => rest.push([x, x.quaternion.clone(), x.position.clone(), x.scale.clone()]));
  const bone = { root: b('Bip01'), pelvis: b('Bip01 Pelvis'), spine: b('Bip01 Spine1'), chest: b('Bip01 Spine2'), clav: { R: b('Bip01 R Clavicle'), L: b('Bip01 L Clavicle') }, neck: b('Bip01 Neck'), head: b('Bip01 Head'), eyeL: b('Bip01 LEye'), eyeR: b('Bip01 REye'),
    armR: ['Bip01 R UpperArm', 'Bip01 R Forearm', 'Bip01 R Hand'].map(b), armL: ['Bip01 L UpperArm', 'Bip01 L Forearm', 'Bip01 L Hand'].map(b),
    fingers: { R: [0, 1, 2, 3, 4].map((f) => ['', '1', '2'].map((k) => b(`Bip01 R Finger${f}${k}`))), L: [0, 1, 2, 3, 4].map((f) => ['', '1', '2'].map((k) => b(`Bip01 L Finger${f}${k}`))) } };
  // what is forward for the head and the eyes, in their own frames (from the rest pose, where he looks along +z)
  const fwd = (o) => new THREE.Vector3(0, 0, 1).applyQuaternion(wq(o).invert());
  const look = { head: fwd(bone.head), eyeL: fwd(bone.eyeL), eyeR: fwd(bone.eyeR) };
  // framing heights (metres, rest pose): the top of his head, his hips (so hands gesturing at the waist stay in), his knees
  const headTop = wp(bone.head).y + 0.14, waist = wp(bone.pelvis).y - 0.04, knees = wp(b('Bip01 L Calf')).y;
  // the clips, fitted to him: root scaled by his pelvis height, face tracks dropped, each clip's average place and heading
  // measured so the presenter stays centred and facing the camera whichever clip plays
  const names = new Set(); avatar.traverse((o) => names.add(o.name));
  const hip = bone.root.position.y, ref = an.animations.find((c) => c.name === IDLE)?.tracks.find((x) => x.name === 'Bip01.position')?.values[1] || hip;
  const clips = {};
  for (const src of an.animations) {
    const c = prepareClip(src, { ratio: hip / ref, bones: names }); c.tracks = c.tracks.filter((tr) => !FACE_BONE.test(tr.name));
    clips[src.name] = c;
  }
  H = { renderer, canvas, scene, camera: new THREE.PerspectiveCamera(20, 1, 0.1, 20), avatar, body, B, bone, morphs, rest, look, clips,
    frame: { waist: [waist, headTop], knees: [knees, headTop] }, bound: new Map(), restQ: new Map(rest.map(([x, q]) => [x, q.clone()])), lost: () => lost, fade: null };
  for (const c of Object.values(clips)) Object.assign(c.userData, measure(c));
  rest.forEach(([x, q, p, s]) => { x.quaternion.copy(q); x.position.copy(p); x.scale.copy(s); });
  return H;
}

/** a clip's tracks bound to the avatar's bones (interpolants made once) */
function tracks(c) {
  if (!H.bound.has(c)) H.bound.set(c, c.tracks.map((tr) => { const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(tr.name), node = H.B[nodeName];
    return node && (propertyName === 'quaternion' || propertyName === 'position') ? { node, prop: propertyName, it: tr.createInterpolant() } : null; }).filter(Boolean));
  return H.bound.get(c);
}
/** where a clip keeps the root on average (x, z) and which way it faces on average, against the rest pose */
function measure(c) {
  const yawOf = () => { H.avatar.updateMatrixWorld(true); const v = wp(H.B[san('Bip01 R Thigh')]).sub(wp(H.B[san('Bip01 L Thigh')])); return Math.atan2(-v.z, v.x); };
  H.rest.forEach(([x, q, p, s]) => { x.quaternion.copy(q); x.position.copy(p); x.scale.copy(s); });
  const y0 = yawOf(), n = 24; let sx = 0, sz = 0, cs = 0, sn = 0;
  const tr = tracks(c).filter((k) => k.node === H.bone.root || k.node === H.bone.pelvis);
  for (let i = 0; i < n; i++) {
    const ct = (i / n) * c.duration;
    for (const { node, prop, it } of tr) { const r = it.evaluate(ct); if (prop === 'quaternion') node.quaternion.set(r[0], r[1], r[2], r[3]).normalize(); else node.position.set(r[0], r[1], r[2]); }
    sx += H.bone.root.position.x; sz += H.bone.root.position.z; const a = yawOf() - y0; cs += Math.cos(a); sn += Math.sin(a);
  }
  return { mx: sx / n, mz: sz / n, yaw: Math.atan2(sn, cs) };
}

const loopT = (c, ct) => ((ct % c.duration) + c.duration) % c.duration;
/** the clip layers at t: [[clip, time, weight]] */
function layers(t, o, plan) {
  const C = H.clips, dur = (n) => C[n].duration, talk = talkAt(t, plan), L = [];
  const list = o.mood === 'happy' ? TALK_HAPPY : TALK;
  for (const [n, ct, w] of talkLayers(t, list, dur)) L.push([n, loopT(C[n], ct), w * talk]);
  const idle = o.mood === 'think' ? 'm_gestic_thoughtful_01' : IDLE, lt = o.lt ?? 99;
  L.push([idle, loopT(C[idle], t), 1 - talk]);
  const { p, k } = phraseAt(t, plan);
  if (p?.g.kind === 'shrug' && k > 0) { const n = 'm_gestic_shrug_01', ct = clamp(t - (p.s - 0.3), 0, dur(n) - 1e-3); L.forEach((x) => { x[2] *= 1 - k; }); L.push([n, ct, k]); }
  return L;
}

const _v = () => new THREE.Vector3(), _q = new THREE.Quaternion();
/** rotate a bone by `angle` around a world axis */
function rotWorld(b, axis, angle) {
  const r = _q.setFromAxisAngle(axis, angle), pw = wq(b.parent), w = pw.clone().multiply(b.quaternion);
  b.quaternion.copy(pw.invert().multiply(r.clone().multiply(w))); b.updateMatrixWorld(true);
}
/** fingers: curl 0 (straight, as at rest) .. 1 (a fist) for thumb..little, each segment bending toward the palm; w blends
 *  from the clip's own finger pose */
function fingers(side, curls, w) {
  if (w <= 0) return;
  H.bone.fingers[side].forEach((chain, f) => {
    const c = curls[f]; if (c == null) return;
    chain.forEach((bn, k) => {
      if (!bn) return; const a = c * (f === 0 ? [0.25, 0.5, 0.6][k] : [1.15, 1.35, 0.9][k]);
      bn.quaternion.slerp(H.restQ.get(bn).clone().multiply(_q.setFromAxisAngle(Z, -a)), w);
    });
  });
}
const Z = new THREE.Vector3(0, 0, 1);

/** pose the presenter at t (bones from rest, clips blended, gestures, gaze), set his face, place the camera */
function pose(t, o) {
  const plan = speechPlan(), acc = new Map();
  for (const [x, q, p, s] of H.rest) { x.quaternion.copy(q); x.position.copy(p); x.scale.copy(s); }
  let yaw = 0, mx = 0, mz = 0, wsum = 0;
  for (const [name, ct, w] of layers(t, o, plan)) {
    if (w <= 1e-4) continue; const c = H.clips[name];
    yaw += c.userData.yaw * w; mx += c.userData.mx * w; mz += c.userData.mz * w; wsum += w;
    for (const { node, prop, it } of tracks(c)) {
      const r = it.evaluate(ct), v = prop === 'quaternion' ? new THREE.Quaternion(r[0], r[1], r[2], r[3]).normalize() : new THREE.Vector3(r[0], r[1], r[2]), key = node.uuid + prop, a = acc.get(key);
      if (!a) acc.set(key, { node, prop, v, w }); else { a.w += w; prop === 'quaternion' ? a.v.slerp(v, w / a.w) : a.v.lerp(v, w / a.w); }
    }
  }
  for (const { node, prop, v, w } of acc.values()) { if (w >= 0.9999) node[prop].copy(v); else if (prop === 'quaternion') node[prop].slerp(v, w); else node[prop].lerp(v, w); }
  if (wsum > 0) {   // centred where the clips keep him on average (his own sway stays), facing the camera on average
    const R = H.bone.root; R.position.x -= mx / wsum; R.position.z -= mz / wsum;
    R.quaternion.premultiply(_q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw / wsum));
  }
  // turned a little toward the picture he presents (he still looks at the camera); a peek leans him in
  H.body.rotation.set(0, (o.side === 'right' ? 1 : o.side === 'left' ? -1 : 0) * 0.2, o.lean || 0); H.body.updateMatrixWorld(true);

  // ── hands: the phrase's accent, the mood's pose. Targets are set from his chest (Spine2) in his own frame (x: his left,
  // y: up, z: forward), so a hand on the chest lands on the jacket, not inside it ──
  const { p, k } = phraseAt(t, plan), g = p?.g || { kind: 'talk' }, beat = beatAt(t), lt = o.lt ?? 99;
  const P = (x, y, z) => H.body.localToWorld(_v().set(x, y, z)), dir = (x, y, z) => _v().set(x, y, z).applyQuaternion(wq(H.body)).normalize();
  const c = H.body.worldToLocal(wp(H.bone.chest)), at = (x, y, z) => P(c.x + x, c.y + y, c.z + z);
  const arm = (s) => (s === 'R' ? H.bone.armR : H.bone.armL);
  const go = (s, target, pole, w, fdir) => { reach(...arm(s), target, pole, w); if (fdir) wrist(s, fdir, w); };
  const wrist = (s, d, w) => { const h = arm(s)[2], kn = H.bone.fingers[s][2][0]; h.parent.updateMatrixWorld(true); turn(h, wp(kn).sub(wp(h)).normalize(), d, w); h.updateMatrixWorld(true); };
  const toPic = o.side === 'right' ? 'L' : 'R', sx = toPic === 'R' ? -1 : 1;   // the hand on the picture's side (his right = -x)
  // shock: both hands up for 1.6 s from the shot's start, or (every other shock shot, chosen by its start time, so a run of
  // shock shots does not repeat one reaction) a hand to the chest; the decoder's "hands" lines always put both hands up
  const t0 = t - lt, react = (o.mood === 'shock' || o.hands) ? Math.min(eio(clamp(lt / 0.25)), 1 - eio(clamp((lt - 1.3) / 0.5))) : 0;
  const both = o.hands || hash(Math.round(t0 * 1000) * 0.0137 + 0.5) < 0.55, handsUp = both ? react : 0, gasp = both ? 0 : react;
  const FLAT = [0.15, 0, 0, 0, 0], OPEN = [0, 0, 0.05, 0.1, 0.15];
  const chest = (w) => { go('R', at(0.03, -0.04, 0.2), dir(-1, -0.6, 0), w, dir(1, 0.35, 0.1)); fingers('R', FLAT, w); };
  // point (the shot's mood): he points at the picture for the shot's first 2.6 s, then talks with his hands again
  const pointW = o.mood === 'point' ? Math.min(eio(clamp(lt / 0.4)), 1 - eio(clamp((lt - 2.6) / 0.5))) * (1 - react) : 0;
  if (pointW > 0) { go(toPic, at(sx * 0.36, 0.02, 0.36 + beat * 0.02), dir(sx * 0.5, -1, -0.3), pointW, dir(sx, 0.1, 0.6)); fingers(toPic, [1, 0, 1, 1, 1], pointW); }
  if (k > 0 && g.kind !== 'talk') {
    const w = k * (1 - react) * (1 - pointW);
    if (g.kind === 'shrug') {   // shoulders up, both hands out at the waist with open palms turned up, a tilt of the head
      const up = w * Math.sin(Math.PI * clamp((t - (p.s - 0.3)) / 1.6)) ** 0.7, fwd = dir(0, 0, 1);
      for (const s of ['R', 'L']) { const side = s === 'R' ? -1 : 1; rotWorld(H.bone.clav[s], fwd, side * 0.16 * up); }
      for (const s of ['R', 'L']) { const side = s === 'R' ? -1 : 1; go(s, at(side * 0.32, -0.2, 0.26), dir(side, -1, -0.3), w, dir(side * 0.8, 0.35, 0.5)); fingers(s, OPEN, w); }
    } else
    if (g.kind === 'count') {   // the right hand up in front of his chest, n fingers up (index first), bobbing on the beat
      go('R', at(-0.16, 0.06 + beat * 0.03, 0.33), dir(-1, -1, -0.2), w, dir(0.05, 1, 0.2));
      const n = clamp(g.n, 1, 5); fingers('R', [n >= 5 ? 0 : 1, 0, n >= 2 ? 0 : 1, n >= 3 ? 0 : 1, n >= 4 ? 0 : 1], w);
    } else if (g.kind === 'chest') chest(w);
    else if (g.kind === 'point') {   // toward the picture, at chest height, index out
      go(toPic, at(sx * 0.36, 0, 0.36 + beat * 0.02), dir(sx * 0.5, -1, -0.3), w, dir(sx, 0.05, 0.6)); fingers(toPic, [1, 0, 1, 1, 1], w);
    } else if (g.kind === 'chop') { go('R', at(-0.12, -0.16 - beat * 0.1, 0.36), dir(-1, -1, 0), w, dir(0.1, -0.15, 1)); fingers('R', FLAT, w); }
    else if (g.kind === 'open') {   // both hands forward and apart at the waist, palms open, spreading a little on the beat
      for (const s of ['R', 'L']) { const side = s === 'R' ? -1 : 1; go(s, at(side * (0.24 + beat * 0.03), -0.17, 0.33), dir(side, -1, -0.2), w, dir(side * 0.6, 0.15, 1)); fingers(s, OPEN, w); }
    }
  }
  if (handsUp > 0) for (const s of ['R', 'L']) { const side = s === 'R' ? -1 : 1; go(s, at(side * 0.26, 0.12, 0.28), dir(side * 0.6, -1, -0.2), handsUp, dir(side * 0.15, 1, 0.1)); fingers(s, OPEN, handsUp); }
  if (gasp > 0) chest(gasp);
  // no hand inside the body: a hand (wrist or knuckles) that a clip or a reach puts inside his torso (an ellipse around the
  // spine, jacket included) is moved out to its surface. Motion capture of a slimmer actor on a broader avatar did this.
  H.body.updateMatrixWorld(true);
  const sp = H.body.worldToLocal(wp(H.bone.spine)), yLo = H.body.worldToLocal(wp(H.bone.pelvis)).y - 0.12, yHi = c.y + 0.08;
  for (const s of ['R', 'L']) {
    const h = arm(s)[2], kn = H.bone.fingers[s][2][0]; let worst = null;
    for (const q of [wp(h), wp(kn)]) {
      const l = H.body.worldToLocal(q.clone()); if (l.y < yLo || l.y > yHi) continue;
      const dx = l.x - sp.x, dz = l.z - (sp.z + 0.01), e = Math.hypot(dx / 0.2, dz / 0.15);
      if (e < 1.04 && (!worst || e < worst.e)) worst = { e, l, dx, dz };
    }
    if (!worst) continue;
    const side = s === 'R' ? -1 : 1, { e, l, dx, dz } = worst, f = e > 0.05 ? 1.06 / e : 0;
    const out = f ? _v().set(sp.x + dx * f, l.y, sp.z + 0.01 + dz * f) : _v().set(sp.x + side * 0.22, l.y, l.z);
    const hl = H.body.worldToLocal(wp(h)), goal = hl.add(out.sub(l));   // move the wrist by what the worst point needs
    reach(...arm(s), P(goal.x, goal.y, goal.z), dir(side, -1, 0), 1);
  }

  // ── head and eyes: toward the camera (eye contact), a nod on stressed words, a little tilt ──
  const cam = H.camera.position, talk = talkAt(t, plan);
  const aim = (bn, f, w) => { const from = f.clone().applyQuaternion(wq(bn)).normalize(), to = cam.clone().sub(wp(bn)).normalize(); turn(bn, from, to, w); bn.updateMatrixWorld(true); };
  const away = o.mood === 'think' ? 1 - talk : 0;
  aim(H.bone.neck, H.look.head, 0.45 * (1 - away)); aim(H.bone.head, H.look.head, 0.85 * (1 - away));
  const side = _v().set(1, 0, 0).applyQuaternion(wq(H.body));
  rotWorld(H.bone.head, side, (nodAt(t) * 0.11 + beat * 0.035) * (0.4 + 0.6 * talk));
  rotWorld(H.bone.head, _v().set(0, 0, 1).applyQuaternion(wq(H.body)), Math.sin(t * 0.9 + 1.3) * 0.035 * talk + Math.sin(t * 0.37) * 0.02);
  const [sxa, sya] = saccadeOf(t, 3), tgt = cam.clone().add(_v().set(sxa * 0.12, sya * 0.08 + away * 0.5, 0)).add(_v().set(away * 0.9, 0, 0));
  for (const [bn, f] of [[H.bone.eyeL, H.look.eyeL], [H.bone.eyeR, H.look.eyeR]]) { const from = f.clone().applyQuaternion(wq(bn)).normalize(), to = tgt.clone().sub(wp(bn)).normalize(); turn(bn, from, to, 1); }

  // ── face ──
  const W = {}, set = (n, v) => { W[n] = Math.max(W[n] || 0, clamp(v)); };
  const vis = visemesAt(t); for (const [k2, v] of Object.entries(vis)) if (VIS[k2]) set(VIS[k2], v * 0.85);
  set('AK_25_JawOpen', vis.jaw * 0.25);
  const bl = blinkOf(t, 1.7); set('AK_09_EyeBlinkLeft', bl); set('AK_10_EyeBlinkRight', bl);
  const stress = nodAt(t);
  set('AK_03_BrowInnerUp', stress * 0.45 + beat * 0.15); set('AK_04_BrowOuterUpLeft', stress * 0.35); set('AK_05_BrowOuterUpRight', stress * 0.35);
  set('AK_44_MouthSmileLeft', 0.16); set('AK_45_MouthSmileRight', 0.16);
  const mk = eio(clamp(lt / 0.4));
  if (o.mood === 'shock' || o.hands) { const s = Math.max(react, 0.4) * mk; set('AK_21_EyeWideLeft', s * 0.8); set('AK_22_EyeWideRight', s * 0.8); set('AK_03_BrowInnerUp', s * 0.8); set('AK_04_BrowOuterUpLeft', s * 0.8); set('AK_05_BrowOuterUpRight', s * 0.8); if (!vis.jaw) set('AK_25_JawOpen', react * 0.25); W.AK_44_MouthSmileLeft = W.AK_45_MouthSmileRight = 0; }
  if (o.mood === 'happy') { set('AK_44_MouthSmileLeft', 0.55 * mk); set('AK_45_MouthSmileRight', 0.55 * mk); set('AK_07_CheekSquintLeft', 0.3 * mk); set('AK_08_CheekSquintRight', 0.3 * mk); }
  if (o.mood === 'worry') { set('AK_03_BrowInnerUp', 0.6 * mk); set('AK_30_MouthFrownLeft', 0.35 * mk); set('AK_31_MouthFrownRight', 0.35 * mk); W.AK_44_MouthSmileLeft = W.AK_45_MouthSmileRight = 0; }
  if (o.mood === 'think') { set('AK_04_BrowOuterUpLeft', 0.5 * mk); set('AK_02_BrowDownRight', 0.35 * mk); set('AK_36_MouthPressLeft', 0.3 * (1 - talk)); }
  if (g.kind === 'shrug') { set('AK_03_BrowInnerUp', k * 0.5); set('AK_04_BrowOuterUpLeft', k * 0.5); set('AK_05_BrowOuterUpRight', k * 0.5); }
  for (const m of H.morphs) { const d = m.morphTargetDictionary, inf = m.morphTargetInfluences; inf.fill(0); for (const [n, v] of Object.entries(W)) if (d[n] != null) inf[d[n]] = v; }
}

/** draw the presenter into ctx (see the header for the options) */
export function drawPresenter(ctx, o) {
  if (!H) throw new Error('the realistic presenter is not loaded: call loadPresenter() at boot (or set script.json "host": "toon")');
  if (H.lost() || H.renderer.getContext().isContextLost()) throw new Error('WebGL context lost: the presenter would be blank (GPU memory or load); redraw in a fresh browser');
  const [bottom, top] = H.frame[o.cut || 'waist'], above = 0.34, side = 0.78, V = top - bottom + above;
  const m = ctx.getTransform(), sc = Math.hypot(m.a, m.b), pxm = o.h / (top - bottom);   // ctx pixels per metre
  const SS = 1.5, hd = Math.min(2048, Math.ceil((V * pxm * sc * SS) / 16) * 16), wd = Math.min(2048, Math.ceil((2 * side * pxm * sc * SS) / 16) * 16);
  if (H.canvas.width !== wd || H.canvas.height !== hd) H.renderer.setSize(wd, hd, false);
  const cam = H.camera, D = 3.6, yc = bottom + V / 2; cam.fov = (2 * Math.atan(V / 2 / D) * 180) / Math.PI; cam.aspect = wd / hd;
  cam.position.set(0, yc + 0.05, D); cam.lookAt(0, yc, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  pose(o.t, o);
  H.renderer.render(H.scene, cam);
  if (H.renderer.getContext().isContextLost()) throw new Error('WebGL context lost while drawing the presenter; redraw in a fresh browser');
  const dh = V * pxm, dw = dh * (wd / hd);
  let img = H.canvas;
  if (o.fade) {   // the bottom edge fades out (a presenter cut at the knees inside a scene)
    const f = (H.fade ??= document.createElement('canvas')); f.width = wd; f.height = hd; const c = f.getContext('2d');
    c.clearRect(0, 0, wd, hd); c.drawImage(H.canvas, 0, 0); c.globalCompositeOperation = 'destination-out';
    const g = c.createLinearGradient(0, hd * 0.86, 0, hd); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(0, hd * 0.86, wd, hd * 0.14);
    c.globalCompositeOperation = 'source-over'; img = f;
  }
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, o.x - dw / 2, o.y - dh, dw, dh); ctx.restore();
}
