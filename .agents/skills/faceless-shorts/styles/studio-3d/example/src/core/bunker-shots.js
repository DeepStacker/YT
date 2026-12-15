// The bunker kit's scripted builder (2026-12-01, moved here from videos/cheyenne-mountain when its Shorts needed the same
// world): a video's src/shots.js is one line, `export { buildShots } from './core/bunker-shots.js';`, and each script.json
// line's "scene3d" picks one of these scene types: the mountain cut open (peak) and in x-ray (plan), a chamber with a
// building on springs (hall), one spring (coil), the shock test (jolt), the blast doors (door), the digging (dig), water,
// power and air (plant), the globe and the map (sky), the operations rooms of 1955, 1966 and 1980 (ops), and real pictures:
// Commons photos (photo) and frames of public-domain archive film (film; script.json "film_clips", data/broll/<id>/).
// Any scene3d may carry "keys": [[k, [x, y, z], [tx, ty, tz], fov], ...] to set its own camera path (k: 0..1 of the shot):
// a 9:16 Short frames each shot for the tall frame this way. "mode" overrides the cut of a peak shot (closed | front | step | slice0 | granite).
import { SCENES3D, CUES3D } from './scenes3d.js';
import { buildShots as scripted } from './scripted3d.js';
import { preload } from './library.js';
import { addFootage } from './aiclip.js';
import { libsFor, charsFor } from './people.js';
import * as THREE from 'three';
import { useWorldEngine, peak, plan } from './bunker-world.js';
import { useInsideEngine, hall, coil, jolt, door, dig, plant } from './bunker-inside.js';
import { useRoomsEngine, sky, ops, photo, film } from './bunker-rooms.js';

import { path, clamp } from './bunker-kit.js';
/** a scene with the script's own camera path ("keys"), applied after the scene placed its camera */
const withKeys = (fn) => (p, at) => {
  const b = fn(p, at); if (!p.keys) return b; const up = b.update;
  b.update = (lt, t, d) => { const look = up(lt, t, d); const dist = path(b.cam, p.keys, clamp(lt / Math.max(d, 1))); return { ...look, focus: dist }; };
  return b;
};
// hq, townmap and adnumber are sets of their own (the 1950s command building on the plain; the town map with the phone
// line; the ad's printed number by the red phone), also reachable as sky/hq, ops/wire and ops/digits, named separately so a script's shot kinds say which set is on screen
const hq = (p, at) => sky({ ...p, view: 'hq' }, at), townmap = (p, at) => ops({ ...p, era: 1955, view: 'wire' }, at),
  adnumber = (p, at) => ops({ ...p, era: 1955, view: 'digits' }, at);
Object.assign(SCENES3D, Object.fromEntries(Object.entries({ peak, plan, hall, coil, jolt, door, dig, plant, sky, ops, photo, film, hq, townmap, adnumber }).map(([k, f]) => [k, withKeys(f)])));
const on = (at, w, dflt) => (w == null ? dflt : at(w));
// the sound of each scene type (tools/mix.py cue names), in shot seconds: diegetic effects on the visible event, a soft
// ambience bed under each set, and the two silences of the video (before the blast and before the phone rings)
const C = (t, type, gain, o = {}) => ({ t, type, gain, ...o });
Object.assign(CUES3D, {
  peak: (p, at) => ({
    hook: [C(0.05, 'rumble', 0.25, { dur: 6 }), C(on(at, p.label?.on, 4), 'metalcreak', 0.4)],
    shock: [C(on(at, p.on, 0.5) - 0.05, 'impact', 0.75), C(on(at, p.on, 0.5), 'rumble', 0.55, { dur: 3.5 })], shock2: [C(0.2, 'rumble', 0.4, { dur: 2.5 }), C(on(at, p.on, 1.5), 'thud', 0.5)],
    build: [...Array(6)].map((_, i) => C(0.7 + i * 0.5, 'clank', 0.3)), granite: [C(0.3, 'grind', 0.35, { dur: 2 })], shield: [0, 1, 2].map((i) => C(1.1 + i * 0.9, 'thud', 0.4)),
    sealed: [C(0.1, 'hydraulic', 0.35), C(1.6, 'thump', 0.45), C(1.8, 'hum', 0.25, { dur: 3 })], pulse: [C(0.4, 'zap', 0.45)], pulse2: [C(0.2, 'hum', 0.2, { dur: 3 })], pulse3: [C(on(at, p.stamp?.on, 1), 'stamp', 0.55)],
    pulse4: [C(0.3, 'zap', 0.3)], cables: [C(0.2, 'hum', 0.3, { dur: 4 })], depth: [C(on(at, p.dim?.on, 1), 'riser', 0.35, { dur: 1.6 })], eiffel: [C(0.4, 'thud', 0.3), C(on(at, p.on, 1.5), 'thud', 0.35)],
    top: [C(0.2, 'wind', 0.25, { dur: 4 })], whole: [C(0.1, 'wind', 0.2, { dur: 4 })], recap: (p.marks || []).map((m) => C(on(at, m.on, 0.5), 'tick', 0.3)), recap2: (p.marks || []).map((m) => C(on(at, m.on, 0.5), 'tick', 0.3)),
    systems: (p.marks || []).map((m) => C(on(at, m.on, 0.5), 'tick', 0.3)), outro: [C(0.2, 'wind', 0.25, { dur: 5 })], night: [C(0.1, 'wind', 0.3, { dur: 4 })],
  }[p.view] || [C(0.1, 'wind', 0.22, { dur: 4 })]),
  plan: (p, at) => (p.show === 'blast' ? [C(on(at, p.on, 0.4) - 0.2, 'roar', 0.5, { dur: 2.8 })] : p.show === 'tunnel' ? [C(on(at, p.on, 0.4), 'slide', 0.3, { dur: 2 })] : [C(on(at, p.on, 0.4), 'tock', 0.35)]),
  hall: (p, at) => [C(0.05, 'hum', 0.18, { dur: 5 }), ...({ gap: [C(on(at, p.on, 1), 'whoosh', 0.3)], under: [C(on(at, p.on, 1), 'metalcreak', 0.35)], drift: [C(0.3, 'creak', 0.35)], bare: [C(0.4, 'thump', 0.4)] }[p.view] || [])],
  coil: (p, at) => ({ count: [C(0.3, 'ping', 0.3)], dims: [0, 1, 2].map((i) => C(0.6 + i * 1.1, 'tick', 0.3)), load: [C(on(at, p.big?.on, 1) - 0.4, 'metalcreak', 0.45), C(on(at, p.big?.on, 1), 'creak', 0.3)],
    shake: [C(on(at, p.on, 0.5) - 0.03, 'impact', 0.6), C(on(at, p.on, 0.5) + 0.1, 'metalcreak', 0.45)], car: [C(0.4, 'thump', 0.3), C(1.6, 'thump', 0.25)], ready: [C(0.1, 'hum', 0.2, { dur: 3 })] }[p.view] || []),
  jolt: (p, at) => ({ sprung: [C(on(at, p.on, 1) - 0.03, 'impact', 0.65), C(on(at, p.on, 1) + 0.2, 'metalcreak', 0.4)], bolted: [C(on(at, p.on, 1) - 0.03, 'slam', 0.6), C(on(at, p.on, 1) + 0.1, 'clank', 0.45)],
    inside: [C(on(at, p.on, 1), 'collapse', 0.5), C(on(at, p.on, 1) + 0.5, 'clank', 0.4), C(on(at, p.on, 1) + 0.9, 'thud', 0.45)], both: [C(0.1, 'hum', 0.15, { dur: 2 })], settle: [C(0.2, 'creak', 0.3)],
    box: [C(2.2, 'thud', 0.45)], box2: [C(1.0, 'crack', 0.5)], goal: [C(1.0, 'impact', 0.45), C(1.2, 'hum', 0.25, { dur: 3 })] }[p.view] || []),
  door: (p, at) => ({ wide: [C(0.1, 'hum', 0.2, { dur: 4 })], thick: [C(on(at, p.dim?.on, 1), 'ping', 0.3)], scale: [0, 1, 2, 3].map((i) => C(on(at, p.on, 1) - 0.6 + i * 0.35, 'thud', 0.3)),
    close: [C(on(at, p.timer?.on, 0.5), 'hydraulic', 0.45), C(on(at, p.timer?.on, 0.5) + 2.6, 'impact', 0.7)], hand: [C(0.6, 'scrape', 0.4, { dur: 3 })], plug: [C(on(at, p.on, 1), 'tick', 0.3)],
    plug2: [C(on(at, p.on, 1) - 0.03, 'impact', 0.55), C(on(at, p.on, 1) + 0.2, 'metalcreak', 0.4)] }[p.view] || []),
  dig: (p, at) => ({ drill: [C(0.8, 'grind', 0.4, { dur: 3 })], blast: [C(0, 'silence', 0, { dur: Math.max(0.4, on(at, p.on, 1) - 0.1) }), C(on(at, p.on, 1) - 0.02, 'impact', 0.85), C(on(at, p.on, 1) + 0.05, 'collapse', 0.6), C(on(at, p.on, 1) + 0.2, 'rumble', 0.5, { dur: 3 })],
    haul: [C(0.1, 'idle', 0.35, { dur: 4 })], pile: [C(0.4, 'crumble', 0.4)], esb: [C(on(at, p.on, 1) - 0.5, 'thud', 0.35), C(on(at, p.on, 1) + 0.1, 'thud', 0.35)], crack: [C(0.4, 'crack', 0.45), C(on(at, p.on, 1.5), 'collapse', 0.5)],
    bolts: [0, 1, 2, 3].map((i) => C(0.5 + i * 0.8, 'wrench', 0.3)), xray: [C(0.6, 'clank', 0.3)], hose: [C(0.1, 'spray', 0.35, { dur: 4 })] }[p.view] || []),
  plant: (p, at) => ({ seep: [C(0.2, 'drip', 0.35), C(1.4, 'drip', 0.3), C(0.1, 'water', 0.25, { dur: 4 })], reservoir: [C(0.1, 'water', 0.3, { dur: 6 })], pools: [C(on(at, p.on, 1) - 0.8, 'splash', 0.35)],
    grid: [C(0.2, 'hum', 0.3, { dur: 4 })], gens: [C(on(at, p.on, 0.5), 'idle', 0.4, { dur: 4 })], cool: [C(0.1, 'water', 0.3, { dur: 5 })], intake: [C(0.1, 'wind', 0.35, { dur: 4 })],
    valve: [C(on(at, p.on, 1) - 0.05, 'slam', 0.6)], filter: [C(0.1, 'wind', 0.25, { dur: 4 })] }[p.view] || []),
  sky: (p, at) => ({ watch: [C(1.0, 'ping', 0.3), C(1.9, 'ping', 0.3), C(2.9, 'ping', 0.3)], threat: [C(0.5, 'riser', 0.3, { dur: 3 })], missile: [C(0.6, 'riser', 0.35, { dur: 3 })],
    blind: [C(on(at, p.on, 1) - 0.03, 'impact', 0.6), C(on(at, p.on, 1) + 0.1, 'subdrop', 0.4)], radar: [0, 1, 2].map((i) => C(0.5 + i * 1.2, 'ping', 0.25)), missiles: [C(1.0, 'ping', 0.3)], orbit: [C(0.5, 'sparkle', 0.25, { dur: 3 })],
    warn: [C(0.6, 'ping', 0.3), C(1.2, 'ping', 0.3)], modern: [C(0.2, 'hum', 0.2, { dur: 3 })], peterson: [C(0.8, 'slide', 0.3, { dur: 2 })], emp0: [C(0.2, 'hum', 0.25, { dur: 3 })], emp: [C(on(at, p.on, 1) - 0.05, 'zap', 0.55)],
    emp2: [C(0.2, 'zap', 0.35)], admiral: [C(1.2, 'ding', 0.3)], santa: [C(0.4, 'sparkle', 0.35, { dur: 3 })], santa2: [C(0.4, 'sparkle', 0.35, { dur: 3 })], hq: [C(0.1, 'wind', 0.3, { dur: 4 })] }[p.view] || []),
  ops: (p, at) => { const ring = (t0, n = 3) => [...Array(n)].flatMap((_, i) => [C(t0 + i * 1.0, 'ding', 0.32), C(t0 + i * 1.0 + 0.09, 'ding', 0.3), C(t0 + i * 1.0 + 0.18, 'ding', 0.28)]);
    return ({ phone: ring(0.4, 3), phone2: ring(0.3, 1), ring: [C(0, 'silence', 0, { dur: Math.max(0.4, on(at, p.on, 1) - 0.05) }), ...ring(on(at, p.on, 1), 2)], board: [C(0.8, 'squeak', 0.3), C(1.6, 'squeak', 0.25)],
      sleigh: [C(on(at, p.on, 1), 'squeak', 0.35), C(on(at, p.on, 1) + 0.8, 'squeak', 0.3)], radio: ring(0.6, 2), radio2: ring(0.4, 2), false0: [C(1.2, 'alarm', 0.35, { dur: 1.5 })], false: [C(0.1, 'alarm', 0.4, { dur: 4 })],
      chip: [C(on(at, p.big?.on, 1), 'zap', 0.35)], relit: [C(0.4, 'hum', 0.3, { dur: 3 })], room: [C(0.2, 'hum', 0.15, { dur: 4 })], room2: [C(0.2, 'hum', 0.15, { dur: 4 })], wall: [C(0.2, 'hum', 0.2, { dur: 4 })], crew: [C(0.2, 'hum', 0.2, { dur: 4 })],
      blip: [C(1.6, 'ping', 0.3)], digits: [C(1.4, 'tick', 0.3), C(1.6, 'tick', 0.3)], wire: [C(0.4, 'slide', 0.3, { dur: 1.8 })] }[p.view] || []); },
  hq: () => [C(0.1, 'wind', 0.3, { dur: 4 })], townmap: () => [C(0.4, 'slide', 0.3, { dur: 1.8 })], adnumber: () => [C(1.4, 'tick', 0.3), C(1.6, 'tick', 0.3)],
  photo: () => [], film: () => [],
});
const SKIES = ['hdri-sky-clear', 'hdri-sky-day', 'hdri-sky-dusk', 'hdri-sky-sunset'];   // CC0 Poly Haven skies
const TEX = ['tex-rockwall'];                                                             // CC0 Poly Haven surface
const KINDS = ['worker-m', 'suit-m', 'casual-m', 'casual-f', 'formal-f', 'suit-f'];       // Rocketbox people (MIT) and the acts they play
const ACTS = ['walk', 'idle', 'fall', 'sitdesk', 'push', 'phone', 'point'];

export async function buildShots(script, E) {
  const shots = await scripted(script, E);
  for (const n of SKIES) E.envs[n] = await E.environment(n);
  const libs = [...TEX, ...charsFor(KINDS), ...libsFor(ACTS)];
  await preload(libs);
  const earth = await new THREE.TextureLoader().loadAsync('data/map/earth.jpg'); earth.colorSpace = THREE.SRGBColorSpace; earth.anisotropy = 8;   // NASA Blue Marble, public domain
  useWorldEngine(E); useInsideEngine(E); useRoomsEngine(E, earth);
  await Promise.all((script.film_clips || []).map(async (c) => {
    const meta = await fetch(`data/broll/${c.id}/clip.json`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
    if (!meta) throw new Error(`film clip "${c.id}" is not cut yet (data/broll/${c.id}/): cut it from script.json "film_clips"`);
    await addFootage(`film:${c.id}`, { dir: `data/broll/${c.id}`, frames: meta.frames, fps: meta.fps });
  }));
  window.__modelsUsed = [...new Set([...(window.__modelsUsed || []), ...libs, ...SKIES])];
  return shots;
}
