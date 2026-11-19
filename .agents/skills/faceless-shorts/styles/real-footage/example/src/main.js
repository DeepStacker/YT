// Boot: fonts → script + timing → captions → shots. The picture is real footage that footage.py already cut to the
// narration (data/broll/f00001.jpg …, 30 fps); draw(t) awaits that frame, paints it, then the 2D layer (pills) and the
// captions. window.OP is the API tools/capture.mjs drives (OP.frame / OP.draw return promises here).
import { W, H, setCtx, ctx, clamp } from './core/lib.js';
import { T, loadTiming } from './core/timing.js';
import { buildCaptions, drawCaption, captionList } from './core/captions.js';
import { buildShots } from './shots.js';

const cv = document.getElementById('cv');
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });
let BR = { fps: 30, frames: 0 };
const cache = new Map();
function frameImg(n) {   // keep the last few decoded frames: sheets and video read them in order
  if (!cache.has(n)) {
    cache.set(n, new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = `data/broll/f${String(n).padStart(5, '0')}.jpg`; }));
    if (cache.size > 12) cache.delete(cache.keys().next().value);
  }
  return cache.get(n);
}

async function draw(t, captions = true) {   // captions = false: the clean picture (thumbnails)
  t = clamp(t, 0, T.dur - 1e-4);
  const n = clamp(Math.floor(t * BR.fps + 1e-6) + 1, 1, BR.frames), im = BR.frames ? await frameImg(n) : null;
  ctx.reset(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';   // every frame starts from the same canvas state, so a frame never depends on which frame was drawn before it (frames render in parallel)
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  if (im) ctx.drawImage(im, 0, 0, W, H); else { ctx.fillStyle = '#222'; ctx.fillRect(0, 0, W, H); }
  const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur;
  ctx.save(); sh.draw(t - sh.at, end - sh.at, t); ctx.restore();
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  const fade = Math.min(clamp(t / 0.25), clamp((T.dur - t) / 0.4));
  if (fade < 1) { ctx.fillStyle = '#000'; ctx.globalAlpha = 1 - fade; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (captions) drawCaption(t);
}

(async () => {
  try {
    await Promise.all([...document.fonts].map((f) => f.load()));   // every declared face is ready before the first frame: none is drawn with a fallback font
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    await loadTiming();
    BR = await (await fetch('data/broll.json', { cache: 'no-store' })).json().catch(() => BR);
    if (!BR.frames) throw new Error('no footage frames: run footage.py fetch (or placeholder) + footage.py build');
    buildCaptions(script);
    const { shots, cues } = buildShots(script);
    shots.sort((a, b) => a.at - b.at);
    OP._shots = shots; OP.script = script;
    OP.duration = () => T.dur;
    OP.draw = draw;
    OP.frame = async (t, q = 0.92) => { await draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => shots.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +(i < shots.length - 1 ? shots[i + 1].at : T.dur).toFixed(3), note: s.note || '' }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.cues = () => cues.slice().sort((a, b) => a.t - b.t);
    OP.ready = true;
    const q = new URLSearchParams(location.search);
    if (!q.has('capture')) {
      if (q.has('t')) draw(+q.get('t'));
      else {
        const audio = new Audio('data/mix.wav'); let t0 = null, busy = false; const btn = document.getElementById('play'); btn.hidden = false;
        btn.onclick = () => { btn.hidden = true; t0 = performance.now(); audio.currentTime = 0; audio.play().catch(() => {}); };
        const loop = async (now) => { const t = t0 == null ? 0 : (now - t0) / 1000; if (!busy) { busy = true; await draw(t); busy = false; } if (t0 != null && t > T.dur) { t0 = null; btn.hidden = false; } requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
      }
    }
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
