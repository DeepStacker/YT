// Acting for 3D people, driven from shot code frame by frame (2026-11-25). people.js plans a person's acts when the
// scene is built (p.act('idle', 0).act('raise', 2.4)); this module poses a person from whatever the shot decides at
// time t, as a pure function of t: no mixer and no state carried between frames (Person.pose() starts every bone from
// rest), so frames render in any order in any browser and the capture order probe passes.
//
//   act(p, 'walk', t, { from, speed, offset, v, once, at, place, w })        one clip
//   act(p, [[0, 'walk'], [2.4, 'fall'], [6, 'getup']], t, { blend: 0.4 })     a timeline: each cue cross-fades into the next
//   act(p, [['tread', 0.7], ['help', 0.3]], t)                                 a weighted mix of clips at once
//   reachTo(p, 'R', [x, y, z], { pole, w })                                    after act(): a hand to a world point (two-bone IK)
//
// Names: any people.js ACTS name (idle, walk, run, talk, fall, swim, tread, flinch, help, reachup ...) or any clip of an
// installed library as '<library>/<clip>' ('anim-m2m/walk_back', 'anim-rb/idle_look_around_01' when installed).
// Options per clip (on a cue: [t0, name, opts]):
//   from    shot time the clip starts at (a timeline cue's own t0); a one-shot (fall, flinch, getup) plays from here once
//           and holds its last pose; a loop keeps running on shot time (same-clip cues never jump)
//   speed   the clip's pace (1 = as captured); v: ground speed in m/s for a walking clip (the feet stay planted)
//   offset  seconds into the clip at `from`; phase: the loop phase (default: the person's seeded phase, so a crowd is
//           never in step)
//   once    play a loop clip one time and hold (for '<library>/<clip>' names)
//   at      the world point an IK act reaches for (reachup, reachone, point, type)
// Placement (opts.place): { x, z, face, y }; default: where the person's plan puts them (home, or along a p.walk path).
import * as THREE from 'three';
import { reach } from './rig.js';
import { spec } from './people.js';

const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
/** one clip's layer entry as Person.pose() reads it */
const entry = (name, from = 0, o = {}) => ({ name, t: o.from ?? from, v: o.v, rate: o.speed, off: o.offset, phase: o.phase, once: o.once, at: o.at });

/** the weighted layers for `what` at time t (exported for tests: act() is this plus Person.pose()) */
export function layersAt(what, t, { blend = 0.35, ...o } = {}) {
  if (typeof what === 'string') return [[entry(what, 0, o), 1]];
  if (!Array.isArray(what) || !what.length) throw new Error('act(): give a name, a timeline [[t0, name, opts], ...] or a mix [[name, weight, opts], ...]');
  if (typeof what[0][0] === 'string') {   // a mix: weights normalised so they add up to 1
    const sum = what.reduce((a, [, w]) => a + Math.max(0, w), 0) || 1;
    return what.map(([name, w, oo = {}]) => [entry(name, 0, { ...o, ...oo }), Math.max(0, w) / sum]);
  }
  const cues = [...what].sort((a, b) => a[0] - b[0]);   // a timeline: the cue in force and the one it fades from
  let i = cues.length - 1; while (i > 0 && cues[i][0] > t) i--;
  const [t1, n1, o1 = {}] = cues[i], cur = entry(n1, t1, { ...o, ...o1, from: undefined });
  if (i === 0) return [[cur, 1]];
  const [t0, n0, o0 = {}] = cues[i - 1], b = o1.blend ?? blend, k = b > 0 ? smooth((t - t1) / b) : 1;
  return [[entry(n0, t0, { ...o, ...o0, from: undefined }), 1 - k], [cur, k]];
}

/** pose person p at shot time t (see the header); returns p. Call it after p's scene is set up for the frame, before
 *  rendering, instead of crowd.update(t) for that person (update() would re-pose them from their plan). */
export function act(p, what, t, opts = {}) {
  const layers = layersAt(what, t, opts), w = opts.w ?? 1, place = opts.place ? { ...p.where(t), ...opts.place } : p.where(t);
  const [dx, dz] = carried(p, what, t, opts.blend ?? 0.35);
  if (dx || dz) { const c = Math.cos(place.face), s = Math.sin(place.face); place.x += dx * c + dz * s; place.z += -dx * s + dz * c; }   // the person's frame turned by face
  if (w < 1) layers.unshift([{ name: 'idle', t: 0 }, 1 - w]);   // w: how much of the motion shows over standing idle
  p.pose(t, layers.filter(([, k]) => k > 0), place);
  return p;
}

const isOnce = (p, name, o) => o.once ?? (spec(spec(name, p.rig).base || name, p.rig).once === true);
/** a timeline's root travel at t: each one-shot (a fall, a stagger back) leaves the pelvis somewhere else than the next
 *  clip starts it, so the next clip is moved by that difference, faded in with the cross-fade (the body stays where the
 *  one-shot left it). [dx, dz] in the person's own frame. */
export function carried(p, what, t, blend = 0.35) {
  if (!Array.isArray(what) || !what.length || typeof what[0][0] !== 'number') return [0, 0];
  const cues = [...what].sort((a, b) => a[0] - b[0]); let x = 0, z = 0;
  for (let i = 1; i < cues.length && cues[i][0] <= t; i++) {
    const [t0, n0, o0 = {}] = cues[i - 1], [t1, n1, o1 = {}] = cues[i]; if (!isOnce(p, n0, o0)) continue;
    const a = p.hipAt(n0, (t1 - t0) * (o0.speed ?? 1) + (o0.offset ?? 0)), b = isOnce(p, n1, o1) ? p.hipAt(n1, o1.offset ?? 0) : p.hipAt(n1, null);
    const b0 = o1.blend ?? blend, k = b0 > 0 ? smooth((t - t1) / b0) : 1; x += (a[0] - b[0]) * k; z += (a[1] - b[1]) * k;
  }
  return [x, z];
}

/** after act(): bring p's hand ('R' | 'L') to a world point, the elbow bending towards `pole` (a world direction; default
 *  out to the side and down), by weight w. The wrist's twist stays the clip's. */
export function reachTo(p, side, target, { pole, w = 1 } = {}) {
  if (w <= 0) return p;
  const T = Array.isArray(target) ? new THREE.Vector3(...target) : target, s = side === 'L' ? 1 : -1;
  const P = pole || new THREE.Vector3(s, -0.6, -0.3).applyQuaternion(p.root.getWorldQuaternion(new THREE.Quaternion())).normalize();
  reach(...p.arm[side], T, P, w); return p;
}
