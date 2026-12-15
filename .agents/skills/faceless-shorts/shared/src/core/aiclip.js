// AI illustrations (2026-11-24): frame sequences from the local LTX-Video model (scripts/aiclip.py writes data/ai/<hash>/
// f00001.jpg ... at the video's fps and data/ai/manifest.json). Shared by the Inside Out (2D) and Studio 3D engines.
// Frames are JPG files, not a <video> element: headless capture cannot seek a video to an exact frame, and every frame of
// our film must be a pure function of time. Drawing is synchronous; a frame that is not decoded yet is recorded as wanted,
// and withAI(draw) loads what the draw asked for and draws again, so a captured frame always shows the exact frames.
// Rules (AGENTS.md, Core Principle 1): generic pictures only, a minority of scenes, and every AI picture labelled: aiTag()
// draws "AI ILLUSTRATION" under the channel watermark on every shot that shows one.
let MAN = null;
const POSTER = {};   // each asset's first frame, kept for good (never evicted): stand-in while a frame loads, and aiMean's source
const CACHE = new Map(), WANT = new Set(), KEEP = 64, AHEAD = 6;   // decoded frames kept per browser (~8 MB each at 1080p), frames loaded ahead (KEEP > a pass's loads)

/** the AI asset ids a scene spec shows: an aiclip scene ("ai", or "line<i>" for an inline prompt), any "ai" value, any
 *  "plates" value (the same rule as scripts/aiclip.py scene_ids) */
export function sceneIds(spec, i) {
  const ids = []; if (!spec) return ids;
  if (spec.type === 'aiclip') ids.push(spec.ai || `line${i}`);
  (function walk(o, top) {
    if (Array.isArray(o)) return o.forEach((x) => walk(x));
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if (k === 'ai' && typeof v === 'string') { if (!(top && spec.type === 'aiclip')) ids.push(v); }
      else if (k === 'plates' && v && typeof v === 'object') ids.push(...Object.values(v).filter((x) => typeof x === 'string'));
      else walk(v);
    }
  })(spec, true);
  return [...new Set(ids)];
}
/** the asset id an aiclip scene plays (inline prompts get "line<i>") */
export const clipId = (spec, i) => spec.ai || `line${i}`;

/** boot: read the manifest and check every asset the script uses was generated from its current prompt */
export async function loadAI(script) {
  const lines = script.lines || [], want = new Map();
  lines.forEach((l, i) => { const sc = l.scene || l.scene3d; for (const id of sceneIds(sc, i)) want.set(id, sc?.type === 'aiclip' && !sc.ai ? sc : null); });
  for (const c of script.chapters || []) if (c.backdrop?.ai) want.set(c.backdrop.ai, null);
  if (!want.size) return;
  MAN = await fetch('data/ai/manifest.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const defs = Object.fromEntries((script.ai_assets || []).map((a) => [a.id, a]));
  const bad = [...want].filter(([id, inline]) => { const m = MAN?.assets?.[id], d = inline || defs[id]; return !m || !m.frames || (d && (String(d.prompt || '').trim() !== m.prompt || +(d.seed || 0) !== m.seed)); }).map(([id]) => id);
  if (bad.length) throw new Error(`AI asset(s) missing or made from an older prompt: ${bad.join(', ')}: run scripts/aiclip.py`);
  await Promise.all([loadFont(), ...[...want.keys()].map(async (id) => { POSTER[id] = await load(id, 0); })]);   // first frames: drawn while capture.mjs check draws without waiting
}
export const aiAsset = (id) => MAN?.assets?.[id];
/** real footage (2026-11-30, hoover-dam: public-domain archive film cut into data/broll/<id>/f00001.jpg by the video): a
 *  frame sequence that aiDraw()/withAI() draw and wait for exactly like an AI clip, so renders stay frame-exact on any
 *  number of browsers. It is NOT an AI asset: main.js labels a shot only when sceneIds() finds an "ai" id, and footage
 *  never passes through the manifest's prompt check. Call it at boot (a video's buildShots), after loadAI(). */
export async function addFootage(id, { dir, frames, fps }) {
  MAN ??= { assets: {} }; MAN.assets ??= {};
  if (MAN.assets[id] && !MAN.assets[id].footage) throw new Error(`footage "${id}" has the id of an AI asset: rename it`);
  MAN.assets[id] = { dir, frames, fps, footage: true }; POSTER[id] = await load(id, 0);
}
/** the average colour of an asset's first frame ('#rrggbb'), so fog and floors can fade into an AI backdrop */
export function aiMean(id) {
  const im = POSTER[id]; if (!im) return null;
  const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 1, 1);
  const [r, g, b] = x.getImageData(0, 0, 1, 1).data; return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function load(id, n) {
  const a = MAN.assets[id], key = `${id}#${n}`; let e = CACHE.get(key);
  if (!e) {
    e = { im: null, p: null }; CACHE.set(key, e);
    e.p = new Promise((res, rej) => { const im = new Image(); im.onload = () => { e.im = im; res(im); }; im.onerror = () => rej(new Error(`AI frame missing: ${a.dir}/f${String(n + 1).padStart(5, '0')}.jpg (run scripts/aiclip.py)`)); im.src = `${a.dir}/f${String(n + 1).padStart(5, '0')}.jpg`; });
    e.p.catch(() => {});
    while (CACHE.size > KEEP) CACHE.delete(CACHE.keys().next().value);
  }
  return e.p;
}
/** the decoded image of frame n, or null (then the frame is wanted and the nearest loaded one stands in) */
function frame(id, n) {
  const e = CACHE.get(`${id}#${n}`); if (e?.im) { CACHE.delete(`${id}#${n}`); CACHE.set(`${id}#${n}`, e); return e.im; }   // most recently used last
  WANT.add(`${id}#${n}`); return POSTER[id] || null;
}
/** draw(), then load every frame it wanted (and a few ahead) and draw again until nothing is missing: the captured frame is exact */
export async function withAI(draw) {
  WANT.clear(); let r = await draw();
  for (let k = 0; k < 3 && WANT.size; k++) {
    const want = [...WANT]; WANT.clear();
    await Promise.all(want.map((w) => { const [id, n] = [w.slice(0, w.lastIndexOf('#')), +w.slice(w.lastIndexOf('#') + 1)], last = MAN.assets[id].frames - 1;
      for (let j = 1; j <= AHEAD; j++) if (n + j <= last) load(id, n + j);   // the next frames, without waiting: the following frame is usually ready
      return load(id, n); }));
    r = await draw();
  }
  if (WANT.size) throw new Error(`AI frames still loading after 3 passes: ${[...WANT].slice(0, 3).join(', ')}`);
  return r;
}

/** which frames of asset a ({ frames, fps }) show at lt seconds into the shot: [[n, alpha], ...] (two while a loop crossfades).
 *  mode 'once': plays at `speed` (default: slowed to fill the shot, never below half speed), then holds the last frame;
 *  'loop': loops with a crossfade of `fade` s at the seam (plates, backdrops); 'pingpong': forward then back. */
export function aiFrames(a, lt, { mode = 'once', speed, d, fade = 0.6 } = {}) {
  const n = a.frames, T = n / a.fps; if (n <= 1) return [[0, 1]];
  const sp = speed ?? (mode === 'once' && d ? Math.max(0.5, Math.min(1, T / d)) : 1), s = Math.max(0, lt * sp);
  const at = (x) => Math.min(n - 1, Math.max(0, Math.floor(x * a.fps + 1e-6)));
  if (mode === 'pingpong') { const u = s % (2 * T); return [[at(u < T ? u : 2 * T - u), 1]]; }
  if (mode !== 'loop') return [[at(s), 1]];
  const X = Math.min(fade, T / 3), Pd = T - X, u = s % Pd, w = u >= Pd - X ? (u - (Pd - X)) / X : 0;   // plays X..T, blending into 0..X before the seam
  return w > 0 ? [[at(u + X), 1], [at(u - (Pd - X)), w]] : [[at(u + X), 1]];
}
/** draw asset id at shot time lt, cover-fitting the box x, y, w, h (zoom > 1 enlarges around focus fx, fy) */
export function aiDraw(ctx, id, lt, x, y, w, h, { zoom = 1, fx = 0.5, fy = 0.5, ...o } = {}) {
  const a = MAN?.assets?.[id]; if (!a) throw new Error(`AI asset "${id}" is not loaded`);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (const [n, alpha] of aiFrames(a, lt, o)) {
    const im = frame(id, n); if (!im) continue;
    const k = Math.max(w / im.width, h / im.height) * zoom, iw = im.width * k, ih = im.height * k;
    ctx.globalAlpha = alpha; ctx.drawImage(im, x + (w - iw) * fx, y + (h - ih) * fy, iw, ih);
  }
  ctx.restore();
}
/** the "AI ILLUSTRATION" label: small typewriter capitals under the channel watermark (where the Dark Files put their
 *  picture-type tags, nvidia-spy 2026-11-24): top right by default, top left under a Short's left-hand watermark */
export function aiTag(ctx, x, y, align = 'right', size = 28) {
  // a disclosure must read on a phone (2026-11-24: 20 px grey text on a bright sky was illegible): bold capitals on a dark pill
  ctx.save(); ctx.font = `700 ${size}px FreeMonoAI, "Courier New", monospace`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.letterSpacing = '1px';
  const w = ctx.measureText('AI ILLUSTRATION').width, px = 12, left = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.beginPath(); ctx.roundRect(left - px, y - size * 0.85, w + px * 2, size * 1.25, size * 0.4); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.fillText('AI ILLUSTRATION', x, y); ctx.restore(); ctx.letterSpacing = '0px';
}
/** the tag's typewriter face (shared/fonts/FreeMonoBold.ttf, the Dark Files' face), loaded at boot by a video that uses AI */
async function loadFont() {
  if ([...document.fonts].some((f) => f.family === 'FreeMonoAI')) return;
  const f = new FontFace('FreeMonoAI', 'url(fonts/FreeMonoBold.ttf)', { weight: '700' }); await f.load(); document.fonts.add(f);
}
