// The scripted 3D builder (a video's src/shots.js re-exports it): every script.json line with "scene3d" starts a shot that runs
// until the next line with one (cut 0.08 s before the line, like the 2D engine). "on": "word" cues resolve to when the
// word is spoken, searched in the shot's lines. Photos for "who" scenes load from data/photos/ first.
// Scenes are built when first drawn and only the most recent few are kept (a 10-minute video has ~100 scenes; building
// them all at boot timed the page out, 2026-11-21). Building is deterministic, so a rebuilt scene renders the same.
import { SCENES3D, CUES3D, PHOTOS, useEngine, useVehicles, needs, CC0 } from './scenes3d.js';
import { L, Wd } from './timing.js';
import { preload } from './library.js';
import { vehicles } from './city.js';
import { applyPlates } from './plates.js';
import { sceneIds } from './aiclip.js';

// Every CC BY library model a scene can load (scenes3d.js needs). deliver.py credits each name quoted in this file (CC BY
// requires it), so a scripted video's description lists all of them, used or not; the CC0 Poly Haven skies and textures
// need no credit and are listed in scenes3d.js CC0. A video preloads only what its own scenes need.
const LIBRARY = ['server-rack', 'bus-town', 'ship-container', 'truck-box', 'cars-generic', 'cars-service', 'person-cleanroom',
  'cpu-desktop', 'ssd-m2', 'router-wifi', 'pos-terminal', 'cart-shopping', 'console-handheld', 'gamepad', 'vr-headset',
  'drone-camera', 'rack-pallet', 'robot-cobot', 'robot-arm', 'forklift', 'phone-modern', 'chair-office', 'monitor-desk',
  'shelf-drinks', 'shelf-snacks', 'bld-modern', 'bld-office',
  // Microsoft Rocketbox avatars and motion capture (MIT: credited like CC BY; people.js, scripts/rocketbox.py)
  'char-rb-business-male-01', 'char-rb-business-male-04', 'char-rb-business-male-05', 'char-rb-business-male-06', 'char-rb-business-female-01',
  'char-rb-business-female-02', 'char-rb-business-female-03', 'char-rb-female-adult-05', 'char-rb-female-adult-15', 'char-rb-male-adult-04',
  'char-rb-male-adult-09', 'char-rb-male-adult-12', 'char-rb-male-adult-17', 'char-rb-construction-male-02', 'char-rb-construction-female-01', 'char-rb-wood-male-01', 'char-rb-female-adult-11', 'anim-rb'];

// the approved look's defaults for every scene (2026-11-22): photographed studio light, true-colour tone curve, soft contact
// shadows; a scene's own look values win
const LOOK = { tone: 'neutral', ao: 0.55, aoRadius: 0.3, bloom: 0.15, bloomThreshold: 0.92, exposure: 0.9 };

export async function buildShots(script, E) {
  const need = [...new Set(script.lines.flatMap((l) => (l.scene3d ? needs(l.scene3d) : [])))], unlisted = need.filter((n) => !LIBRARY.includes(n) && !CC0.includes(n));
  window.__modelsUsed = need;   // capture.mjs check writes it to data/models-used.json for deliver.py's credits
  if (unlisted.length) throw new Error(`list ${unlisted.join(', ')} in scripted3d.js LIBRARY (CC BY: deliver.py credits it from there) or scenes3d.js CC0`);
  E.envMap = await E.environment('hdri-studio'); E.envs = {};
  await Promise.all(need.filter((n) => n.startsWith('hdri-')).map(async (n) => { E.envs[n] = await E.environment(n); }));
  useEngine(E); await preload(need.filter((n) => !n.startsWith('hdri-') && !n.startsWith('cars-')));
  if (need.includes('cars-generic')) useVehicles(await vehicles());
  const files = script.lines.map((l) => l.scene3d?.file).filter(Boolean);
  await Promise.all(files.map((f) => new Promise((res) => { const im = new Image(); im.onload = () => { PHOTOS[f] = im; res(); }; im.onerror = () => res(); im.src = `data/photos/${f}`; })));
  const starts = script.lines.map((l, i) => (l.scene3d ? i : -1)).filter((i) => i >= 0);
  if (starts[0] !== 0) throw new Error('scripted 3D video: line 0 needs a "scene3d"');
  return starts.map((i0, n) => {
    const p0 = script.lines[i0].scene3d, p = p0.type === 'aiclip' && !p0.ai ? { ...p0, ai: `line${i0}` } : p0;   // an inline AI prompt's asset is "line<i>" (scripts/aiclip.py)
    const i1 = starts[n + 1] ?? script.lines.length, fn = SCENES3D[p.type], st = i0 === 0 ? 0 : L(i0) - 0.08;
    if (!fn) throw new Error(`line ${i0}: unknown scene3d type "${p.type}" (known: ${Object.keys(SCENES3D).join(', ')})`);
    const at = (on) => {
      if (on == null) return 0; if (typeof on === 'number') return on;
      for (let j = i0; j < i1; j++) { try { return Wd(on, j) - st; } catch { /* not in this line: try the shot's next line */ } }
      throw new Error(`line ${i0} (${p.type}): cue word "${on}" is not spoken in lines ${i0}-${i1 - 1}`);
    };
    const shot = { id: `S${String(n + 1).padStart(3, '0')}`, at: st, note: `${p.type}: ${script.lines[i0].text.slice(0, 48)}`, cues: (CUES3D[p.type] || (() => []))(p, at), _b: null,
      ai: sceneIds(p, i0).length > 0,   // main.js labels the shot "AI ILLUSTRATION"
      get b() { if (!this._b) { this._b = withPlates(fn(p, at), p.plates); keep(this); } return this._b; },
      get scene() { return this.b.scene; }, get cam() { return this.b.cam; },
      update(lt, t, d) { return { ...LOOK, ...this.b.update(lt, t, d) }; }, overlay(ctx, lt, d, t) { return this.b.overlay && this.b.overlay(ctx, lt, d, t); } };
    return shot;
  });
}
/** AI plates (core/plates.js) on the scene's named surfaces, redrawn before each update from shot time */
function withPlates(b, plates) {
  if (!plates) return b; const tick = applyPlates(b.scene, plates), update = b.update;
  return { ...b, update(lt, t, d) { tick(lt); return update.call(b, lt, t, d); } };
}
const LIVE = [], KEEP = 4;
function keep(shot) {   // free the GPU memory of scenes not drawn recently
  LIVE.push(shot);
  while (LIVE.length > KEEP) { const old = LIVE.shift(); dispose(old._b.scene); old._b = null; }
}
function dispose(scene) {
  if (scene.background?.isCanvasTexture) scene.background.dispose();   // an AI plate as the backdrop (plates.js); shared sky maps stay
  scene.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); } });
}
