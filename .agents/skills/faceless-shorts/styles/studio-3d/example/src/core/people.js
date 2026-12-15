// Animated 3D people. Two looks, the same API:
//   real (default, 2026-11-24, after the owner found the low-poly people "cartoon, like a child"): Microsoft Rocketbox
//     avatars (MIT; photographed skin and clothes, 7.4 k polygons, an 80-bone 3ds Max Biped rig) playing Rocketbox's own
//     motion capture (idle, walk, sit at a table, talk, phone, clap, cheer...), separate clips for men and women. Library:
//     char-rb-<avatar> and anim-rb (scripts/rocketbox.py fetch converts them with Blender); credited (scripted3d.js LIBRARY).
//   toon (style: 'toon'): Quaternius "Ultimate Modular Men / Women" (CC0, char-<kind>) with clips from the "Universal
//     Animation Library" 1 and 2 (CC0, anim-ual1/2), the first people we had (2026-11-24 morning).
// Acts no clip has (typing, a raised hand, pointing; carrying a box and clapping in toon) are two-bone IK on top of a
// clip; acts Rocketbox lacks (folded arms, picking up, pushing) are Universal Animation Library clips retargeted onto the
// Biped rig at load, the same way the toon rig gets them.
// Every frame is a pure function of shot time: each person's plan is a list of timed acts, and update(lt) samples and blends
// the clips at lt from the rest pose (no AnimationMixer: see update()), so frames render in any order in any browser.
//
//   const crowd = people(scene, { style: 'real' | 'toon' });   a group of people in one scene (metres, y up, +z towards camera)
//   const p = crowd.add('suit-m', { at: [x, z], face: angleY, seed });   a kind (KINDS), or one avatar by name (AVATAR_LIST)
//   p.act('idle', 0).act('raise', 2.4)                  from shot time 2.4 the hand goes up (0.35 s blend)
//   p.walk([[x0, z0], [x1, z1]], { start: 1, speed: 1.3, then: 'idle' })   walks the path, feet matched to the ground
//   p.look([x, y, z], { start: 2 })                     turns the head (and a little of the neck) towards a point
//   p.hold('phone' | 'box' | 'money' | 'folder' | Object3D, 'right' | 'left' | 'both')
//   crowd.update(lt)                                    once per frame, before rendering
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { gltfNow } from './library.js';
import { prepareClip, reach, bonesByName, wq, wp, san, dressReal } from './rig.js';
export { prepareClip };
const _v = () => new THREE.Vector3();

/** the kinds of person scenes ask for, and the default mixes scenes draw from */
export const KINDS = ['suit-m', 'suit-f', 'casual-m', 'casual-f', 'hoodie-m', 'formal-f', 'worker-m', 'worker-f', 'desi-m', 'desi-f'];
export const MIX = { office: ['suit-m', 'formal-f', 'casual-m', 'suit-f', 'hoodie-m', 'casual-f'], street: ['casual-m', 'casual-f', 'hoodie-m', 'suit-f', 'formal-f', 'suit-m', 'worker-m'],
  crowd: ['casual-m', 'casual-f', 'hoodie-m', 'formal-f', 'suit-m', 'suit-f', 'worker-m', 'worker-f'], work: ['worker-m', 'worker-f'] };
/** the realistic avatars each kind draws from (library char-rb-<name>; scripts/rocketbox.py AVATARS): ages, skin tones and
 *  builds vary, and a group spreads its people over the pool before repeating anyone (photographed faces show twins) */
export const AVATARS = {
  'suit-m': ['business-male-01', 'business-male-05', 'business-male-04'], 'suit-f': ['business-female-01', 'business-female-03', 'business-female-02'],
  'casual-m': ['male-adult-12', 'business-male-06', 'male-adult-09', 'male-adult-17'], 'casual-f': ['female-adult-05', 'female-adult-15'],
  'hoodie-m': ['male-adult-04'], 'formal-f': ['female-adult-15', 'business-female-03'], 'worker-m': ['construction-male-02'], 'worker-f': ['construction-female-01'],
  // South Asian-looking faces: the viewer of a Hindi/Mechanism video sees someone like them (2026-12-07, "Hindi first")
  'desi-m': ['male-adult-17', 'business-male-05', 'wood-male-01'], 'desi-f': ['female-adult-11'],
};
export const AVATAR_LIST = [...new Set(Object.values(AVATARS).flat())];
export const STYLES = ['real', 'toon'];

/** named acts. clip: the toon character's own clip; lib + clip: an animation library clip (retargeted); real: the
 *  realistic rig's version, a Rocketbox clip name (anim-rb m_<name> / f_<name>) or an object replacing fields.
 *  move: a walk (speed in m/s comes from the clip); once: plays one time and holds its last frame; ik: arm poses on top
 *  of the `base` act */
export const ACTS = {
  idle: { clip: 'Idle', real: 'idle_neutral_01' }, still: { clip: 'Idle_Neutral', real: 'idle_breathe_01' },
  walk: { clip: 'Walk', move: true, real: 'walk_neutral_01' }, run: { clip: 'Run', move: true, real: 'run_neutral_01' }, wave: { clip: 'Wave', real: 'wave_01' },
  reach: { clip: 'Interact', once: true, real: 'documents_take' },
  sit: { lib: 'anim-ual1', clip: 'Sitting_Idle_Loop', real: 'sit_chair_idle_neutral_01' }, sittalk: { lib: 'anim-ual1', clip: 'Sitting_Talking_Loop', real: 'sit_chair_gestic_thoughtful' },
  sitdesk: { lib: 'anim-ual1', clip: 'Sitting_Idle_Loop', real: 'sit_table_idle_neutral_01' },   // seated at a table, forearms forward (the typing base)
  talk: { lib: 'anim-ual1', clip: 'Idle_Talking_Loop', real: 'gestic_talk_neutral_01' }, phone: { lib: 'anim-ual2', clip: 'Idle_TalkingPhone_Loop', real: 'cell_phone_talk_01' },
  carry: { lib: 'anim-ual2', clip: 'Walk_Carry_Loop', move: true, real: { base: 'walk', ik: 'carry' } }, fold: { lib: 'anim-ual2', clip: 'Idle_FoldArms_Loop' },
  dance: { lib: 'anim-ual1', clip: 'Dance_Loop', real: 'dancing_neutral' }, yes: { lib: 'anim-ual2', clip: 'Yes', once: true, real: { rb: 'gestic_listen_accept_01', once: false } },
  no: { lib: 'anim-ual2', clip: 'Idle_No_Loop', real: 'gestic_listen_deny_01' },
  formal: { lib: 'anim-ual1', clip: 'Walk_Formal_Loop', move: true, real: 'walk_fast_01' }, jog: { lib: 'anim-ual1', clip: 'Jog_Fwd_Loop', move: true, real: 'run_slow_01' },
  pickup: { lib: 'anim-ual1', clip: 'PickUp_Table', once: true }, push: { lib: 'anim-ual1', clip: 'Push_Loop' },
  type: { base: 'sit', ik: 'type', real: { base: 'sitdesk', ik: 'type' } }, raise: { base: 'idle', ik: 'raise' },
  clap: { base: 'idle', ik: 'clap', real: 'claphands_01' }, cheer: { base: 'idle', ik: 'cheer', real: 'cheer_01' },
  point: { base: 'idle', ik: 'point' },
  // the Mesh2Motion human library (CC0, anim-m2m, scripts/motions.py; 2026-11-25): the acting Rocketbox's capture lacks,
  // retargeted onto either rig at load. once: plays one time and holds its last pose (a fall stays down)
  // fall: buckles and falls on the back; collapse: sags to the knees, then face down; thrown: flung sideways (a blast, a
  // car); blownback: blown off the feet backwards, legs over; knockback: a stagger back; getup: from lying to standing
  ...m2m({ fall: 'fall_back', collapse: 'collapse', thrown: 'thrown', blownback: 'blown_back', knockback: 'knocked_back', hit: 'hit_chest',
    hithead: 'hit_head', getup: 'get_up', flinch: 'flinch', kneel: 'kneel', grab: 'pick_up', opendoor: 'open_door', climbup: 'climb_up',
    jumpstart: 'jump_start', jumpland: 'jump_land', throw: 'throw' }, { once: true }),
  ...m2m({ cautious: 'walk_cautious', limp: 'walk_injured', texting: 'walk_texting', crouchwalk: 'crouch_walk', crawl: 'crawl', sprint: 'sprint',
    swim: 'swim', breast: 'swim_breast' }, { move: true }),
  ...m2m({ tread: 'tread', freefall: 'freefall', tumble: 'tumble', dizzy: 'dizzy', lie: 'lie_sleep', crouch: 'crouch', cover: 'cover',
    confused: 'confused', shiver: 'shiver', hurt: 'hurt', exhausted: 'exhausted', kneeltired: 'kneel_tired', sitcry: 'sit_ground_cry',
    sitground: 'sit_ground', help: 'help_two', helpone: 'help_one', nod: 'nod', refuse: 'refuse', angry: 'angry', victory: 'victory',
    greet: 'greet', pray: 'pray', listen: 'listen', shove: 'push', knock: 'knock', climb: 'climb_ladder', climbwall: 'climb_wall',
    hang: 'hang', jumpair: 'jump_air', liftlid: 'lift_lid', dig: 'dig', hammer: 'hammer', drink: 'drink', write: 'sit_write',
    drive: 'drive', pullrope: 'pull_rope' }),
  // IK acts on a standing clip: hands up to A.at (a high shelf, a hatch, a car roof), or above the head
  reachup: { base: 'idle', ik: 'reachup' }, reachone: { base: 'idle', ik: 'reachone' },
};
function m2m(names, extra = {}) { return Object.fromEntries(Object.entries(names).map(([act, clip]) => [act, { lib: 'anim-m2m', clip, ...extra }])); }
/** an act as a rig plays it: the realistic rig's own fields replace the toon ones. Besides ACTS names, any clip of an
 *  installed library by '<library>/<clip>' ('anim-m2m/walk_back'; Rocketbox clips without the m_/f_ prefix:
 *  'anim-rb/idle_neutral_01'), played as a loop (core/motion.js: { once: true } holds its last pose) */
export function spec(name, rig = 'real') {
  const A = ACTS[name] ?? rawSpec(name); if (rig !== 'real' || A.real == null) return A;
  return typeof A.real === 'string' ? { move: A.move, once: A.once, rb: A.real } : { move: A.move, once: A.once, ...A.real };
}
const RAW = {};
function rawSpec(name) {
  const m = /^(anim-[\w-]+)\/(.+)$/.exec(name); if (!m) throw new Error(`unknown act "${name}" (known: ${Object.keys(ACTS).join(', ')}, or '<library>/<clip>')`);
  return (RAW[name] ??= m[1] === 'anim-rb' ? { rb: m[2] } : { lib: m[1], clip: m[2] });
}
/** the animation libraries a list of acts needs (scenes3d.js needs()) */
export const libsFor = (acts, style = 'real') => [...new Set([...(style === 'real' ? ['anim-rb'] : []), ...acts.flatMap((a) => {
  const s = spec(a, style), b = s.base ? spec(s.base, style) : s; return [b.rb ? 'anim-rb' : b.lib]; }).filter(Boolean)])];
/** the library characters a list of kinds (or avatar names) loads in a style */
export const charsFor = (kinds, style = 'real') => [...new Set(kinds.filter(Boolean).flatMap((k) => (style === 'toon' ? (KINDS.includes(k) ? [`char-${k}`] : [])
  : (AVATARS[k] || (AVATAR_LIST.includes(k) ? [k] : [])).map((a) => `char-rb-${a}`))))];

// ---------- retargeting (Universal Animation Library skeleton → the toon rig, or → the Rocketbox Biped rig) ----------
// Our characters' rig: Root → Body (the pelvis: it carries the walk's bob and the drop into a chair) → Hips → Abdomen → Torso
// → Chest → ..., with the thighs on Body and each Foot a separate bone on Root (an IK target in the author's file: the
// foot follows wherever the clip puts it, not the shin). So a retargeted clip moves Body like the source pelvis and places
// each Foot at the end of its shin. AIM: for each target bone, the child whose direction lines the two rest poses up (the
// UAL rest is a T-pose, ours stands with arms down: without lining up, every retargeted arm would sit 80 degrees too low).
const SIDE = (l, r) => [[`clavicle_${l}`, `Shoulder.${r}`], [`upperarm_${l}`, `UpperArm.${r}`], [`lowerarm_${l}`, `LowerArm.${r}`], [`hand_${l}`, `Wrist.${r}`],
  ...['index', 'middle', 'ring', 'pinky'].flatMap((f) => [1, 2, 3].map((k) => [`${f}_0${k}_${l}`, `${f[0].toUpperCase()}${f.slice(1)}${k}.${r}`])),
  ...[1, 2, 3].map((k) => [`thumb_0${k}_${l}`, `Thumb${k}.${r}`]), [`thigh_${l}`, `UpperLeg.${r}`], [`calf_${l}`, `LowerLeg.${r}`], [`foot_${l}`, `Foot.${r}`]];
export const BONE_MAP = [['pelvis', 'Body'], ['spine_01', 'Abdomen'], ['spine_02', 'Torso'], ['spine_03', 'Chest'], ['neck_01', 'Neck'], ['Head', 'Head'], ...SIDE('l', 'L'), ...SIDE('r', 'R')];
const AIM = { Body: 'Abdomen', Abdomen: 'Torso', Torso: 'Chest', Chest: 'Neck', Neck: 'Head', 'Shoulder.L': 'UpperArm.L', 'Shoulder.R': 'UpperArm.R',
  'UpperArm.L': 'LowerArm.L', 'UpperArm.R': 'LowerArm.R', 'LowerArm.L': 'Wrist.L', 'LowerArm.R': 'Wrist.R', 'Wrist.L': 'Middle1.L', 'Wrist.R': 'Middle1.R',
  'UpperLeg.L': 'LowerLeg.L', 'UpperLeg.R': 'LowerLeg.R' };
for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (const s of ['L', 'R']) for (const k of [1, 2, 3]) AIM[`${f}${k}.${s}`] = `${f}${k + 1}.${s}`;
for (const s of ['L', 'R']) { AIM[`Thumb1.${s}`] = `Thumb2.${s}`; AIM[`Thumb2.${s}`] = `Thumb3.${s}`; }
const FEET = [['Foot.L', 'LowerLeg.L'], ['Foot.R', 'LowerLeg.R']];   // a foot bone and the shin whose end it stays on
// the Rocketbox Biped rig: Bip01 (the root, which carries the pelvis height) → Bip01 Pelvis → Spine → Spine1 → Spine2 → Neck
// → Head; fingers 0 (thumb) to 4 (little), three bones each; the feet are ordinary children of the calves
const BSIDE = (l, r) => [[`clavicle_${l}`, `Bip01 ${r} Clavicle`], [`upperarm_${l}`, `Bip01 ${r} UpperArm`], [`lowerarm_${l}`, `Bip01 ${r} Forearm`], [`hand_${l}`, `Bip01 ${r} Hand`],
  ...['thumb', 'index', 'middle', 'ring', 'pinky'].flatMap((f, i) => [1, 2, 3].map((k) => [`${f}_0${k}_${l}`, `Bip01 ${r} Finger${i}${k > 1 ? k - 1 : ''}`])),
  [`thigh_${l}`, `Bip01 ${r} Thigh`], [`calf_${l}`, `Bip01 ${r} Calf`], [`foot_${l}`, `Bip01 ${r} Foot`]];
const RB_MAP = [['pelvis', 'Bip01 Pelvis'], ['spine_01', 'Bip01 Spine'], ['spine_02', 'Bip01 Spine1'], ['spine_03', 'Bip01 Spine2'], ['neck_01', 'Bip01 Neck'], ['Head', 'Bip01 Head'], ...BSIDE('l', 'L'), ...BSIDE('r', 'R')];
const RB_AIM = { 'Bip01 Pelvis': 'Bip01 Spine', 'Bip01 Spine': 'Bip01 Spine1', 'Bip01 Spine1': 'Bip01 Spine2', 'Bip01 Spine2': 'Bip01 Neck', 'Bip01 Neck': 'Bip01 Head' };
for (const s of ['L', 'R']) {
  Object.assign(RB_AIM, { [`Bip01 ${s} Clavicle`]: `Bip01 ${s} UpperArm`, [`Bip01 ${s} UpperArm`]: `Bip01 ${s} Forearm`, [`Bip01 ${s} Forearm`]: `Bip01 ${s} Hand`, [`Bip01 ${s} Hand`]: `Bip01 ${s} Finger2`,
    [`Bip01 ${s} Thigh`]: `Bip01 ${s} Calf`, [`Bip01 ${s} Calf`]: `Bip01 ${s} Foot` });
  for (let f = 0; f < 5; f++) { RB_AIM[`Bip01 ${s} Finger${f}`] = `Bip01 ${s} Finger${f}1`; RB_AIM[`Bip01 ${s} Finger${f}1`] = `Bip01 ${s} Finger${f}2`; }
}
/** what people.js needs to know about each rig: retargeting (map, aim, feet, the bone that carries the pelvis height),
 *  the arm chains the IK moves, the head, and where a held prop sits in the hand (bone-local metres and turn) */
const RIG = {
  toon: { map: BONE_MAP, aim: AIM, feet: FEET, mover: 'Body', arm: { R: ['UpperArm.R', 'LowerArm.R', 'Wrist.R'], L: ['UpperArm.L', 'LowerArm.L', 'Wrist.L'] }, neck: 'Neck', head: 'Head', grip: null },
  real: { map: RB_MAP, aim: RB_AIM, feet: [], mover: 'Bip01', arm: { R: ['Bip01 R UpperArm', 'Bip01 R Forearm', 'Bip01 R Hand'], L: ['Bip01 L UpperArm', 'Bip01 L Forearm', 'Bip01 L Hand'] },
    neck: 'Bip01 Neck', head: 'Bip01 Head', jaw: 'Bip01 MJaw', grip: { R: [0.075, 0.01, -0.035, 0, 0, Math.PI / 2], L: [0.075, 0.01, 0.035, 0, 0, Math.PI / 2] } },
};

/** a clip made for `srcRoot`'s skeleton (rest pose = its node transforms) as a clip for `dstRoot`'s (rest = its node
 *  transforms). Each mapped bone copies the source bone's rotation change from its rest, in world space, onto the target
 *  bone after the target's rest direction has been turned onto the source's (swing only, so the twist carries over). The
 *  pelvis (Body) copies the source pelvis' movement scaled by leg length; each foot stays on its shin's end. Both
 *  arguments are posed while sampling: pass private copies (SkeletonUtils.clone). fps: samples per second. The default
 *  rig is the toon one; the realistic rig passes RIG.real (aim, no separate feet, the root Bip01 carries the pelvis). */
export function retarget(clip, srcRoot, dstRoot, { map = BONE_MAP, aim = AIM, feet: FEET_ = FEET, mover = 'Body', fps = 30 } = {}) {
  const AIM = aim, FEET = FEET_;
  const S = bonesByName(srcRoot), D = bonesByName(dstRoot), src = (n) => S[san(n)] || S[san(n.toLowerCase())];   // Mesh2Motion names the head 'head', the UAL 'Head'
  const pairs = map.map(([s, d]) => [src(s), D[san(d)], d]).filter(([s, d]) => s && d);
  srcRoot.updateMatrixWorld(true); dstRoot.updateMatrixWorld(true);
  const srcRestInv = new Map(pairs.map(([s]) => [s, wq(s).invert()])), dstRest = new Map(), align = new Map();
  for (const [s, d, dn] of pairs) {
    const sAim = src((map.find(([, x]) => x === AIM[dn]) || [])[0] || ''), dAim = D[san(AIM[dn] || '')];   // the source bone mapped to the target's aim child
    let A = wq(d);
    if (sAim && dAim) { const a = wp(dAim).sub(wp(d)).normalize(), b = wp(sAim).sub(wp(s)).normalize(); A = new THREE.Quaternion().setFromUnitVectors(a, b).multiply(A); }
    dstRest.set(d, A); align.set(d, s);
  }
  // the target hierarchy in parent-first order, with each bone's resting local rotation and position
  const order = []; dstRoot.traverse((o) => order.push(o)); const rest = new Map(order.map((o) => [o, [o.quaternion.clone(), o.position.clone()]]));
  const pelS = S.pelvis, pelD = D[san(mover)], pel0S = wp(pelS), pel0D = wp(pelD), ratio = pel0D.y / Math.max(0.01, pel0S.y);
  const feet = FEET.map(([f, sh]) => [D[san(f)], D[san(sh)]]).filter(([f, sh]) => f && sh).map(([f, sh]) => [f, sh, sh.matrixWorld.clone().invert().multiply(f.matrixWorld).elements.slice(12, 15)]);   // the foot's place in its shin's frame
  const mixer = new THREE.AnimationMixer(srcRoot), action = mixer.clipAction(clip); action.play();
  const n = Math.max(2, Math.round(clip.duration * fps) + 1), times = new Float32Array(n), rot = new Map(pairs.map(([, d]) => [d, new Float32Array(n * 4)]));
  const pos = new Map([pelD, ...feet.map(([f]) => f)].map((o) => [o, new Float32Array(n * 3)]));
  const world = new Map(), q = new THREE.Quaternion(), inv = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const t = Math.min(clip.duration, (i / (n - 1)) * clip.duration); times[i] = t;
    action.time = t; mixer.update(0); srcRoot.updateMatrixWorld(true); world.clear();
    for (const o of order) {
      const pw = world.get(o.parent) || (o.parent ? wq(o.parent) : new THREE.Quaternion()), s = align.get(o);
      const local = s ? inv.copy(pw).invert().multiply(q.copy(wq(s)).multiply(srcRestInv.get(s)).multiply(dstRest.get(o))).clone() : rest.get(o)[0].clone();
      world.set(o, pw.clone().multiply(local)); o.quaternion.copy(local); o.position.copy(rest.get(o)[1]);
      if (s) local.toArray(rot.get(o), i * 4);
    }
    const dp = wp(pelS).sub(pel0S).multiplyScalar(ratio).add(pel0D); pelD.parent.updateMatrixWorld(true); pelD.parent.worldToLocal(dp); pelD.position.copy(dp); dp.toArray(pos.get(pelD), i * 3);
    dstRoot.updateMatrixWorld(true);
    for (const [f, sh, off] of feet) { const p = new THREE.Vector3(...off).applyMatrix4(sh.matrixWorld); f.parent.worldToLocal(p); p.toArray(pos.get(f), i * 3); }
  }
  mixer.stopAllAction(); mixer.uncacheRoot(srcRoot);
  for (const o of order) { o.quaternion.copy(rest.get(o)[0]); o.position.copy(rest.get(o)[1]); }
  const out = [...rot].map(([d, v]) => new THREE.QuaternionKeyframeTrack(`${d.name}.quaternion`, times, v));
  for (const [o, v] of pos) out.push(new THREE.VectorKeyframeTrack(`${o.name}.position`, times, v));
  return new THREE.AnimationClip(clip.name, clip.duration, out);
}

// ---------- characters ----------
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const KIT = {};   // per library model: { scene, clips, made: { act: clip }, rig, g (m|f), turn, hip }
function kit(model) {
  if (KIT[model]) return KIT[model];
  const g = gltfNow(model), clips = Object.fromEntries(g.animations.map((c) => [c.name, c])), rig = model.startsWith('char-rb-') ? 'real' : 'toon', K = { scene: g.scene, clips, made: {}, rig };
  if (rig === 'real') {   // which way the avatar faces (foot → toe) and how high its pelvis rests (the clips' root height scales by it)
    g.scene.updateMatrixWorld(true); const B = bonesByName(g.scene), f = wp(B[san('Bip01 L Toe0')]).sub(wp(B[san('Bip01 L Foot')]));
    Object.assign(K, { g: /female/.test(model) ? 'f' : 'm', turn: Math.atan2(f.x, f.z), hip: B.Bip01.position.y });
  }
  return (KIT[model] = K);
}
/** the act's clip for this person's model (made once per model and cached) */
function clipFor(P, act) {
  const K = kit(P.model); if (K.made[act]) return K.made[act];
  const A = spec(act, K.rig); let c;
  if (A.rb) c = rbClip(K, A.rb, A);
  else if (A.lib) { const L = gltfNow(A.lib), src = L.animations.find((x) => x.name === A.clip); if (!src) throw new Error(`${A.lib} has no clip ${A.clip}`);
    const dst = SkeletonUtils.clone(K.scene); if (K.rig === 'real') dst.rotation.y = -K.turn;   // the source faces +z: so must the rest pose it is lined up with
    c = retarget(src, SkeletonUtils.clone(L.scene), dst, RIG[K.rig]); c.userData = { speed: A.move ? strideSpeed(P.model, c) : 0 }; }
  else { c = K.clips[A.clip]; if (c) c.userData = { speed: A.move ? strideSpeed(P.model, c) : 0 }; }
  if (!c) throw new Error(`${P.model} has no clip for "${act}"`);
  return (K.made[act] = c);
}
/** how fast a walking clip travels (m/s): in an in-place walk a planted foot slides back under the body, so the body would
 *  move twice the foot's front-to-back range per cycle. Measured per character, so long legs walk faster than short ones. */
function strideSpeed(model, clip) {
  const o = SkeletonUtils.clone(kit(model).scene), B = bonesByName(o), foot = B[san('Foot.L')] || B[san('Bip01 L Foot')], m = new THREE.AnimationMixer(o), a = m.clipAction(clip); a.play();
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= 40; i++) { a.time = (i / 40) * clip.duration; m.update(0); o.updateMatrixWorld(true); const z = wp(foot).z; lo = Math.min(lo, z); hi = Math.max(hi, z); }
  m.stopAllAction(); return (2 * (hi - lo)) / clip.duration;
}
const REF_HIP = {};   // the standing pelvis height of the skeleton the Rocketbox clips were captured on, per sex
/** a Rocketbox clip (anim-rb, the men's or women's take) for one avatar. Same-rig clips play bone for bone (no
 *  retargeting); prepareClip() fits the root to the avatar */
function rbClip(K, name, A) {
  const lib = gltfNow('anim-rb'), find = (n) => lib.animations.find((c) => c.name === n);
  const src = find(`${K.g}_${name}`) || find(`${K.g === 'f' ? 'm' : 'f'}_${name}`); if (!src) throw new Error(`anim-rb has no clip ${name}`);
  const sex = src.name[0], ref = (REF_HIP[sex] ??= find(`${sex}_idle_neutral_01`)?.tracks.find((x) => x.name === 'Bip01.position')?.values[1] || K.hip);
  const bones = new Set(); K.scene.traverse((o) => bones.add(o.name));
  return prepareClip(src, { ratio: K.hip / ref, once: !!A.once, move: !!A.move, bones });
}
// which material is which part of each character (from where its vertices sit on the body), and the colours each part may
// take: believable clothes, never the random hues a plain hue shift gave (pink trousers, magenta hair, 2026-11-24)
const ROLES = {
  'suit-m': { suit: ['Suit'], tie: ['Tie'], hair: ['Hair', 'Eyebrows'] }, 'suit-f': { suit: ['Black'], hair: ['Hair_Blond', 'Hair_Brown'] },
  'casual-m': { top: ['LightBrown'], bottom: ['LightBlue'], hair: ['Hair', 'Eyebrows'] }, 'casual-f': { top: ['White'], bottom: ['Orange'], hair: ['Hair_Blond', 'Hair_Brown'] },
  'hoodie-m': { top: ['Purple'], bottom: ['LightBlue'], hair: ['Hair', 'Eyebrows'] }, 'formal-f': { dress: ['LimeGreen'], darkhair: ['Red'] },   // one material for her hair and her shoes
  'worker-m': { top: ['LightBrown'], bottom: ['Brown'] }, 'worker-f': { bottom: ['Brown_02'], hair: ['DarkBrown'] },
};
const WEAR = {
  top: ['#E9E6DF', '#9DB7D5', '#2F3E5C', '#7A2E35', '#5C6B47', '#C9A24A', '#6E6E73', '#3E7C74', '#D9D2C3'],
  bottom: ['#2B3240', '#3A3A3D', '#B8A47E', '#4A5B73', '#1F1F22', '#6B5A48'],
  suit: ['#262C31', '#1E2A44', '#4A4F57', '#2B2B2B', '#3D3328', '#33404F'],
  dress: ['#486745', '#7A2E35', '#2F3E5C', '#3E7C74', '#B5893A', '#5A4A78'],
  tie: ['#4A505A', '#7A2E35', '#2F3E5C', '#3E5C3A'],
  hair: ['#1E1712', '#2E2118', '#4A3324', '#6B4A30', '#A47B4A', '#8C8C8C', '#B8975A'], darkhair: ['#1E1712', '#2E2118', '#4A3324', '#672614'],
};
const SKIN = ['#F1C8A8', '#E0AC8A', '#C68B66', '#A56E4C', '#7B4E33', '#5A3825'];
/** skin tone, hair and clothes colours from the seed. Each person gets their own materials, made in the model's own order:
 *  three.js draws opaque parts sorted by material id, the eyes and brows lie exactly on the face, so materials shared
 *  across scenes (made in whatever order the scenes were built) changed which one won and broke the order probe. */
function dress(o, kind, seed) {
  const pickOf = (list, k) => list[Math.floor(hash(seed * k) * list.length)], skin = pickOf(SKIN, 7.7), roles = ROLES[kind] || {}, colour = {}, mine = new Map();
  for (const [role, names] of Object.entries(roles)) { const c = pickOf(WEAR[role], 3.1 + role.length); for (const n of names) colour[n] = c; }
  o.traverse((m) => {
    if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;   // a pose can reach outside the bind-pose bounds
    m.material = [].concat(m.material).map((src) => {
      if (mine.has(src)) return mine.get(src);
      const sk = /^skin/i.test(src.name), c = src.clone();
      if (sk) c.color.set(skin).multiplyScalar(/dark/i.test(src.name) ? 0.88 : 1); else if (colour[src.name]) c.color.set(colour[src.name]);
      c.roughness = sk ? 0.55 : 0.82; c.metalness = 0; mine.set(src, c); return c;
    });
    if (m.material.length === 1) m.material = m.material[0];
  });
}
// ---------- props held in the hands ----------
function prop(kind) {
  const g = new THREE.Group(), box = (w, h, d, color, extra = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra })); m.castShadow = true; return m; };
  if (kind === 'box') { g.add(box(0.42, 0.3, 0.32, '#B98A57', { roughness: 0.9 })); const tape = box(0.43, 0.005, 0.06, '#D8C9A6'); tape.position.y = 0.152; g.add(tape); }
  else if (kind === 'phone') { g.add(box(0.075, 0.155, 0.009, '#15171B', { roughness: 0.3 })); const s = box(0.068, 0.145, 0.001, '#000', { emissive: '#4A8CFF', emissiveIntensity: 0.6 }); s.position.z = 0.005; g.add(s); }
  else if (kind === 'money') { g.add(box(0.156, 0.016, 0.066, '#6E9E6A', { roughness: 0.85 })); const band = box(0.03, 0.017, 0.067, '#E8DCC0'); g.add(band); }
  else if (kind === 'folder') g.add(box(0.24, 0.32, 0.015, '#3A7BD5'));
  return g;
}

// ---------- one person ----------
const BLEND = 0.35, TALKS = ['talk', 'phone', 'sittalk'];
class Person {
  /** model: the library character (char-<kind> or char-rb-<avatar>) */
  constructor(kind, model, { at = [0, 0], face = 0, seed = 1, scale = 1, y = 0 } = {}) {
    const K = kit(model); this.kind = kind; this.model = model; this.rig = K.rig; this.seed = seed; this.o = SkeletonUtils.clone(K.scene);
    if (K.rig === 'real') { dressReal(this.o); this.o.rotation.y = -K.turn; } else dress(this.o, kind, seed);   // every person faces +z at face 0
    this.root = new THREE.Group(); this.root.add(this.o); this.s = scale * (0.95 + 0.1 * hash(seed * 2.3)); this.root.scale.setScalar(this.s);
    this.home = { x: at[0], z: at[1], face, y }; this.acts = []; this.walks = []; this.looks = []; this.props = [];
    this.phase = hash(seed * 9.1) * 7; this.bound = {};
    this.B = bonesByName(this.o); const b = (n) => this.B[san(n)], R = RIG[K.rig];
    this.arm = { R: R.arm.R.map(b), L: R.arm.L.map(b) }; this.mover = b(R.mover); this.neck = b(R.neck); this.head = b(R.head); this.jaw = R.jaw ? b(R.jaw) : null;
    this.rest = []; this.o.traverse((x) => this.rest.push([x, x.quaternion.clone(), x.position.clone(), x.scale.clone()]));
    this.act('idle', -1e3);
  }
  /** from shot time t: one of ACTS; opts.at: a world point the IK act uses (the keyboard for "type", the point for "point") */
  act(name, t = 0, opts = {}) { if (!ACTS[name]) throw new Error(`unknown act "${name}" (known: ${Object.keys(ACTS).join(', ')})`); this.acts.push({ name, t, ...opts }); this.acts.sort((a, b) => a.t - b.t); return this; }
  /** walk a path of [x, z] points from `start`, at `speed` m/s (or to arrive by `end`); act `then` afterwards; `turn`: the
   *  heading (radians, 0 = +z) to turn to once arrived */
  walk(path, { start = 0, speed, end, act = 'walk', then = 'idle', turn = null } = {}) {
    const P = path.map(([x, z]) => new THREE.Vector2(x, z)), seg = P.slice(1).map((p, i) => p.distanceTo(P[i])), len = seg.reduce((a, b) => a + b, 0);
    const v = speed || (end ? len / Math.max(0.1, end - start) : 1.3), t1 = start + len / v;
    this.walks.push({ P, seg, len, start, t1, v, turn }); this.act(act, start, { v }); if (then) this.act(then, t1); return this;
  }
  look(point, { start = 0, end = Infinity, amount = 1 } = {}) { this.looks.push({ p: new THREE.Vector3(...point), start, end, amount }); return this; }
  hold(what, hand = 'right') {
    const o = typeof what === 'string' ? prop(what) : what; this.props.push({ o, hand });
    if (hand === 'both') this.root.add(o);
    else {   // in the palm: the hand bone's own frame (scaled: the realistic rig's bones are in centimetres)
      const side = hand === 'left' ? 'L' : 'R', w = this.arm[side][2]; this.root.updateMatrixWorld(true); const ws = w.getWorldScale(_v()).x / this.s, g = RIG[this.rig].grip?.[side];
      o.scale.setScalar(1 / (ws * this.s)); if (g) { o.position.set(g[0], g[1], g[2]).multiplyScalar(1 / ws); o.rotation.set(g[3], g[4], g[5]); } w.add(o);
    }
    return this;
  }
  /** where the person stands and faces at shot time t (walk paths, else home) */
  where(t) {
    let x = this.home.x, z = this.home.z, face = this.home.face;
    for (const w of this.walks) {
      if (t < w.start) break;
      let d = Math.min(w.len, (t - w.start) * w.v), i = 0; while (i < w.seg.length - 1 && d > w.seg[i]) { d -= w.seg[i]; i++; }
      const a = w.P[i], b = w.P[i + 1], k = Math.min(1, d / Math.max(1e-6, w.seg[i])); x = a.x + (b.x - a.x) * k; z = a.y + (b.y - a.y) * k;
      face = Math.atan2(b.x - a.x, b.y - a.y);
      if (t < w.t1 && w.seg.length > 1) {   // round the corners: blend the heading towards the next leg in the last 0.4 m
        const nb = w.P[i + 2]; if (nb) { const rem = w.seg[i] * (1 - k), f2 = Math.atan2(nb.x - b.x, nb.y - b.y), m = Math.max(0, 1 - rem / 0.4) * 0.5; face = lerpAngle(face, f2, m); }
      }
      if (w.turn != null && t > w.t1) { const u = Math.min(1, (t - w.t1) / 0.7); face = lerpAngle(face, w.turn, u * u * (3 - 2 * u)); }   // turns on the spot once arrived
    }
    return { x, z, face };
  }
  /** the clip's tracks bound to this person's bones (interpolants made once per clip) */
  tracks(clip) {
    return (this.bound[clip.uuid] ??= clip.tracks.map((tr) => { const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(tr.name), node = this.B[nodeName];
      return node && ['quaternion', 'position', 'scale'].includes(propertyName) ? { node, prop: propertyName, it: tr.createInterpolant() } : null; }).filter(Boolean));
  }
  /** pose the person at shot time t. Clips are sampled and blended here rather than by an AnimationMixer: the mixer only
   *  writes a bone whose value changed since its previous update, so after any other frame a bone could keep that
   *  frame's IK or head turn, and frames depended on drawing order (the capture order probe failed, 2026-11-24). Every
   *  bone starts from rest, so nothing carries over from the frame drawn before. */
  update(t) {
    let i = this.acts.length - 1; while (i > 0 && this.acts[i].t > t) i--;
    const cur = this.acts[i], prev = this.acts[i - 1], k = prev ? Math.min(1, (t - cur.t) / BLEND) : 1, kk = k * k * (3 - 2 * k);
    this.pose(t, [[prev, 1 - kk], [cur, kk]]);
  }
  /** pose the person at shot time t from weighted acts, [[A, w], ...] (A: { name, t, v, at, rate, off, phase }, as act()
   *  stores them; core/motion.js builds them per frame), standing at `place` ({ x, z, face }; default: where(t)). The
   *  clips are blended from the rest pose, then the root is placed, then IK, the jaw, head turns and a two-handed prop. */
  pose(t, layers, place = this.where(t)) {
    for (const [x, q, p, sc] of this.rest) { x.quaternion.copy(q); x.position.copy(p); x.scale.copy(sc); }
    const acc = new Map();   // node.prop → { v, w }: the weighted blend of the clips that move it
    const use = (A, w) => {
      if (!A || w <= 0) return; const base = spec(A.name, this.rig).base || A.name, once = A.once ?? spec(base, this.rig).once, c = clipFor(this, base), sp = c.userData.speed;
      // a loop runs on film time (so idle → raise, which both play idle, never jumps); a one-shot starts with its act;
      // a walk runs at the speed that keeps the feet planted. rate, off and phase (motion.js): the clip's pace, a start
      // offset into it, and the person's loop phase replaced
      const rate = sp && A.v ? A.v / sp : A.rate ?? 1;
      let lt = once ? Math.min(Math.max(0, (t - A.t) * rate + (A.off ?? 0)), c.duration - 1e-3) : (t - A.t) * rate + A.t + (A.phase ?? this.phase) + (A.off ?? 0);
      if (!once) lt = ((lt % c.duration) + c.duration) % c.duration;
      for (const { node, prop, it } of this.tracks(c)) {
        const r = it.evaluate(lt), v = prop === 'quaternion' ? new THREE.Quaternion(r[0], r[1], r[2], r[3]).normalize() : new THREE.Vector3(r[0], r[1], r[2]), key = node.uuid + prop, a = acc.get(key);
        if (!a) acc.set(key, { node, prop, v, w }); else { a.w += w; prop === 'quaternion' ? a.v.slerp(v, w / a.w) : a.v.lerp(v, w / a.w); }
      }
    };
    for (const [A, w] of layers) use(A, w);
    for (const { node, prop, v, w } of acc.values()) { if (w >= 0.9999) node[prop].copy(v); else if (prop === 'quaternion') node[prop].slerp(v, w); else node[prop].lerp(v, w); }   // under full weight: blended with rest
    const { x, z, face } = place; this.root.position.set(x, place.y ?? this.home.y, z); this.root.rotation.y = face;
    this.root.updateMatrixWorld(true);
    for (const [A, w] of layers) this.ik(A, t, w);
    if (this.jaw) { const w = layers.reduce((a, [A, k]) => a + (A && TALKS.includes(A.name) ? k : 0), 0);   // the jaw moves while someone talks (syllable-like, seeded)
      if (w > 0) { const u = t * 7.3 + this.phase * 3, open = Math.max(0, Math.sin(u) * 0.6 + Math.sin(u * 2.17 + 1.3) * 0.4) * 0.075 * w; this.jaw.rotateZ(open); } }
    for (const L of this.looks) if (t >= L.start && t < L.end) this.lookAt(L.p, Math.min(1, (t - L.start) / 0.5, (L.end - t) / 0.5) * L.amount);
    const both = this.props.find((p) => p.hand === 'both');
    if (both) { const a = this.root.worldToLocal(wp(this.arm.R[2])), b = this.root.worldToLocal(wp(this.arm.L[2])); both.o.position.copy(a.add(b).multiplyScalar(0.5)).add(_v().set(0, 0.04, 0.1)); both.o.scale.setScalar(1 / this.s); }
  }
  /** where an act's clip puts the pelvis at clip time lt (null: at rest), on the ground plane of the person's own frame
   *  (metres; x their left, z forward). motion.js carries a one-shot's travel (a fall ends half a metre back) into the
   *  clip that follows, so the body does not slide back to its starting spot during the cross-fade. Reads the clip only:
   *  no bone is moved. */
  hipAt(name, lt = null) {
    const v = _v();
    if (lt == null) v.copy(this.rest.find(([x]) => x === this.mover)[2]);
    else { const base = spec(name, this.rig).base || name, c = clipFor(this, base), tr = this.tracks(c).find((x) => x.node === this.mover && x.prop === 'position');
      if (!tr) return [0, 0]; const r = tr.it.evaluate(Math.min(Math.max(0, lt), c.duration)); v.set(r[0], r[1], r[2]); }
    for (let n = this.mover.parent; n && n !== this.root; n = n.parent) { n.updateMatrix(); v.applyMatrix4(n.matrix); }   // up the unposed nodes to the root: no dependence on the frame drawn before
    return [v.x * this.s, v.z * this.s];
  }
  /** arm poses on top of the clip, in the person's own frame (x: their left, y: up, z: forward) */
  ik(A, t, w) {
    const kind = A && spec(A.name, this.rig).ik; if (!kind || w <= 0) return;
    const R = this.root, P = (x, y, z) => R.localToWorld(_v().set(x / this.s, y / this.s, z / this.s)), dir = (x, y, z) => _v().set(x, y, z).applyQuaternion(wq(R)).normalize();
    const sh = (s) => R.worldToLocal(wp(this.arm[s][0])).multiplyScalar(this.s), lt = t - A.t + this.phase * 0.1, ph = hash(this.seed * 4.4);
    const go = (s, target, pole) => reach(...this.arm[s], target, pole, w);
    if (kind === 'raise') { const s = sh('R'), sw = Math.sin(lt * 1.6 + ph * 6) * 0.03; go('R', P(s.x - 0.08 + sw, s.y + 0.62, s.z + 0.08), dir(-1, -0.4, -0.2)); }
    else if (kind === 'cheer') for (const s of ['R', 'L']) { const p = sh(s), side = s === 'R' ? -1 : 1, pump = 0.5 + 0.5 * Math.sin((lt * 2.2 + ph) * Math.PI * 2 + (s === 'L' ? 0.6 : 0)); go(s, P(p.x + side * 0.18, p.y + 0.42 + pump * 0.16, p.z + 0.06), dir(side, -0.3, -0.3)); }
    else if (kind === 'clap') { const c = sh('R').add(sh('L')).multiplyScalar(0.5), gap = 0.035 + 0.11 * (0.5 + 0.5 * Math.cos((lt * 2.3 + ph) * Math.PI * 2));
      for (const s of ['R', 'L']) { const side = s === 'R' ? -1 : 1; go(s, P(c.x + side * gap, c.y - 0.18, c.z + 0.34), dir(side, -1, 0)); } }
    else if (kind === 'point') { const s = sh('R'), tgt = A.at ? new THREE.Vector3(...A.at) : P(s.x - 0.1, s.y + 0.05, s.z + 0.7); go('R', tgt, dir(-0.3, -1, 0)); }
    else if (kind === 'type') {   // both hands on the keyboard at A.at (world), fingers tapping
      const kb = A.at ? new THREE.Vector3(...A.at) : P(0, 0.95, 0.42), across = dir(1, 0, 0);
      for (const s of ['R', 'L']) { const side = s === 'R' ? -1 : 1, tap = Math.max(0, Math.sin((lt * (s === 'R' ? 5.3 : 4.7) + ph * 3) * Math.PI)) * 0.012;
        go(s, kb.clone().addScaledVector(across, side * 0.13).add(_v().set(0, 0.035 + tap, 0)), dir(side, -1, -0.6)); }
    } else if (kind === 'carry') {   // both hands under a box held at the waist (the realistic rig has no carrying walk)
      for (const s of ['R', 'L']) { const p = sh(s), side = s === 'R' ? -1 : 1; go(s, P(p.x * 0.55, p.y - 0.42, p.z + 0.3), dir(side, -1, -0.4)); }
    } else if (kind === 'reachup' || kind === 'reachone') {   // up to A.at (world; both hands a shoulder apart) or above the head, swaying a little
      const across = dir(1, 0, 0);
      for (const s of kind === 'reachone' ? ['R'] : ['R', 'L']) { const p = sh(s), side = s === 'R' ? -1 : 1, sw = Math.sin(lt * 1.3 + ph * 6 + (side > 0 ? 1.1 : 0)) * 0.025;
        const tgt = A.at ? new THREE.Vector3(...A.at).addScaledVector(across, kind === 'reachone' ? 0 : side * 0.17 * this.s) : P(p.x + side * 0.06, p.y + 0.66 + sw, p.z + 0.1);
        go(s, tgt, dir(side, -0.15, -0.5)); }
    }
  }
  lookAt(p, w) {   // yaw and a little pitch towards p, 60 % in the head and 40 % in the neck
    const h = wp(this.head), d = p.clone().sub(h), inv = wq(this.root).invert(); d.applyQuaternion(inv);
    const yaw = Math.max(-1, Math.min(1, Math.atan2(d.x, d.z))) * w, pitch = Math.max(-0.4, Math.min(0.4, Math.atan2(d.y, Math.hypot(d.x, d.z)))) * w;
    for (const [b, f] of [[this.neck, 0.4], [this.head, 0.6]]) {
      const r = new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch * f, yaw * f, 0, 'YXZ')), rw = wq(this.root), world = rw.clone().multiply(r).multiply(rw.clone().invert());
      const pw = wq(b.parent), cur = pw.clone().multiply(b.quaternion); b.quaternion.copy(pw.invert().multiply(world.multiply(cur))); b.updateMatrixWorld(true);
    }
  }
}
const lerpAngle = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };

/** a group of people in one scene; update(lt) poses them all. style: 'real' (Rocketbox avatars, the default) or 'toon' */
export function people(scene, { style = 'real' } = {}) {
  if (!STYLES.includes(style)) throw new Error(`unknown people style "${style}" (known: ${STYLES.join(', ')})`);
  const all = [], used = {};
  /** the realistic avatar for a kind: the pool's least used so far (ties broken by the seed), so a room shows everyone
   *  in the pool before it shows a twin */
  const avatar = (kind, seed) => { const pool = AVATARS[kind] || [kind], n = (a) => used[a] || 0, min = Math.min(...pool.map(n)), free = pool.filter((a) => n(a) === min);
    const a = free[Math.floor(hash(seed * 5.3 + 1.7) * free.length)]; used[a] = n(a) + 1; return a; };
  return {
    all, style,
    add(kind, opts = {}) {
      const real = (opts.style || style) === 'real';
      if (!KINDS.includes(kind) && !(real && AVATAR_LIST.includes(kind))) throw new Error(`unknown person kind "${kind}" (known: ${KINDS.join(', ')}${real ? `, or an avatar: ${AVATAR_LIST.join(', ')}` : ''})`);
      const p = new Person(kind, real ? `char-rb-${avatar(kind, opts.seed ?? 1)}` : `char-${kind}`, opts); scene.add(p.root); all.push(p); return p;
    },
    update(t) { for (const p of all) p.update(t); },
  };
}
/** the kinds (or avatars) for n people drawn from a mix: a realistic group shows every avatar of the mix's kinds once,
 *  in a seeded order, before it repeats anyone (photographed faces make twins obvious); a toon group picks per person */
export function cast(mix, n, seed = 1, style = 'real', except = []) {
  if (style === 'toon') return [...Array(n)].map((_, i) => pick(mix, i, seed));
  const kinds = MIX[mix] || mix, pool = AVATAR_LIST.filter((a) => kinds.some((k) => AVATARS[k]?.includes(a)) && !except.includes(a)), key = new Map(pool.map((a, i) => [a, hash(seed * 7.1 + i * 3.7)]));
  const order = [...pool].sort((a, b) => key.get(a) - key.get(b)); return [...Array(n)].map((_, i) => order[i % order.length]);
}
/** the kind for person i of a mix (deterministic: the same seed gives the same crowd) */
export const pick = (mix, i, seed = 1) => { const m = MIX[mix] || mix; return m[Math.floor(hash(i * 13.7 + seed * 3.3) * m.length)]; };
export { hash as seeded };
