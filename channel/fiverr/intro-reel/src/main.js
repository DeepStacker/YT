// Peel the Stack Studio intro reel (Fiverr gig video): a 16:9 promo with its own renderer, served by the shared
// capture.mjs like any video (script.json "style": "studio-3d" only lends it the shared fonts, three.js and timing.js).
// It implements the page contract capture.mjs expects: OP.ready, duration, shots, captions, cues, draw(t), frame(t).
import { loadTiming, T, Wd } from './core/timing.js';
import { W, H, clamp, settle, loadClipIndex, buildCaptionChunks, drawCaption, peel } from './reel/fx.js';
import { Logo } from './reel/logo3d.js';
import { makeScenes, setClipFrames } from './reel/scenes.js';

const OP = (window.OP = { ready: false });
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const buf = () => { const b = document.createElement('canvas'); b.width = W; b.height = H; return b; };
const A = buf(), B = buf();
let SC, CAPS, DUR;
const NO_CAPTION_LINES = new Set([0, 14]);   // "Peel the Stack Studio." is on screen as the logo's name both times

function sceneAt(t) { let i = SC.scenes.length - 1; while (i > 0 && SC.scenes[i].at > t) i--; return i; }
function draw(t) {
  t = clamp(t, 0, DUR - 1e-4);
  const i = sceneAt(t), s = SC.scenes[i], pd = SC.peels[s.id];
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  if (pd && t < s.at + pd) {   // the outgoing scene folds away like the logo's top sheet
    const a = A.getContext('2d'), b = B.getContext('2d');
    a.setTransform(1, 0, 0, 1, 0, 0); b.setTransform(1, 0, 0, 1, 0, 0);
    SC.scenes[i - 1].draw(a, t); s.draw(b, t);
    peel(ctx, A, B, (t - s.at) / pd);
  } else s.draw(ctx, t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.letterSpacing = '0px';
  drawCaption(ctx, t, CAPS);
}

function cues() {   // sound design for tools/mix.py, on the same beat grid as the cuts
  const c = [], at = (t, type, x = {}) => c.push({ t: +t.toFixed(3), type, ...x });
  [0.5, 1.0, 1.5].forEach((t) => at(t - 0.02, 'impact', { gain: 0.5 }));          // the three layers land
  at(1.62, 'slide', { dur: 0.8, gain: 0.55 }); at(2.25, 'sparkle', { dur: 1.2, gain: 0.6 });   // the corner peels, the name resolves
  at(2.45, 'riser', { dur: 1.5, gain: 0.7 }); at(3.4, 'whoosh', { dur: 0.6, gain: 0.8 }); at(4.0, 'impact', { gain: 0.8 });   // the drop
  for (const t of [5.5, 7.0, 9.0, 11.5, 13.0, 14.5, 16.0]) at(t - 0.16, 'whoosh', { gain: 0.55 });
  at(8.0 - 0.1, 'whoosh', { dur: 0.25, gain: 0.35 });
  SC.tiles.forEach((t) => at(t, 'pop', { gain: 0.55 }));
  at(19.5, 'riser', { dur: 0.5, gain: 0.5 });
  [20.0, 20.5, 21.0].forEach((t) => { at(t - 0.12, 'whoosh', { dur: 0.25, gain: 0.6 }); at(t, 'thud', { gain: 0.45 }); });
  at(21.4, 'whoosh', { dur: 0.6, gain: 0.7 });
  [0, 1, 2, 3, 4].forEach((k) => at(21.65 + k * 0.12, 'tock', { gain: 0.35 }));   // the rail's five steps pop in
  SC.steps.slice(0, 5).forEach((t) => at(t - 0.05, 'whoosh', { dur: 0.3, gain: 0.3 }));
  at(SC.steps[0] + 0.2, 'keys', { dur: 1.3, gain: 0.6 }); at(Wd('fact', 8), 'stamp', { gain: 0.5 });
  [0, 1, 2, 3].forEach((k) => at(SC.steps[4] + 0.3 + k * 0.25, 'tick', { gain: 0.5 }));
  at(35.0, 'riser', { dur: 1.5, gain: 0.6 }); at(36.5, 'impact', { gain: 0.55 }); at(39.0 - 0.12, 'whoosh', { dur: 0.3, gain: 0.35 });
  at(SC.words.full - 0.05, 'ding', { gain: 0.6 });
  at(41.3, 'whoosh', { dur: 0.7, gain: 0.7 }); at(41.95, 'impact', { gain: 0.5 }); at(42.1, 'sparkle', { dur: 1.4, gain: 0.5 });
  return c.filter((x) => x.t >= 0 && x.t < DUR).sort((a, b) => a.t - b.t);
}

(async () => {
  try {
    OP.stage = 'fonts'; await Promise.all([...document.fonts].map((f) => f.load()));
    OP.stage = 'timing'; await loadTiming(); DUR = T.dur;
    OP.stage = 'clips'; await loadClipIndex(); setClipFrames(await (await fetch('data/clips/index.json')).json());
    const env = await (await fetch('data/env.json', { cache: 'no-store' })).json();
    OP.stage = 'logo'; const gl = document.getElementById('gl'), logo = new Logo(gl);
    OP.stage = 'scenes'; SC = makeScenes({ logo, Wd, env });
    CAPS = buildCaptionChunks(T.words, NO_CAPTION_LINES);
    OP.duration = () => DUR;
    OP.draw = (t) => draw(t);
    OP.frame = async (t, q = 0.92) => { await settle(() => draw(t)); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => SC.scenes.map((s, i) => ({ id: s.id, at: s.at, end: SC.scenes[i + 1]?.at ?? DUR, note: s.note }));
    OP.captions = () => CAPS.map((k) => ({ s: +k.s.toFixed(3), e: +k.e.toFixed(3), text: k.words.map((w) => w.txt).join(' ') }));
    OP.cues = cues;
    OP.ready = true;
  } catch (e) { OP.bootError = String((e && e.stack) || e); console.error(e); }
})();
