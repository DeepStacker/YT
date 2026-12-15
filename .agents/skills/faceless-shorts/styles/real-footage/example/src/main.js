// Boot: fonts → script + timing → captions → shots. The pictures were placed and the clips cut by footage.py
// (data/broll.json + data/broll/f00001.jpg …, 30 fps); draw(t) paints the picture of time t (a clip frame, a still with
// its punch-in, or a plain ground), then the shot's overlays, the channel watermark and the captions. window.OP is the
// API tools/capture.mjs drives (OP.frame / OP.draw return promises here). A Short opens on its full first picture (no fade
// from black) and, when its last line loops back to line 0, ends without a fade so the replay cuts straight in.
import { W, H, setCtx, ctx, clamp } from './core/lib.js';
import { T, loadTiming } from './core/timing.js';
import { buildCaptions, drawCaption, captionList } from './core/captions.js';
import { mark, linkBadge, endCard } from './core/brand.js';
import { buildShots } from './shots.js';
import { loadImage } from './core/reel.js';

const cv = document.getElementById('cv');
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });
let BR = { fps: 30, frames: 0 }, LOOP = false;
const cache = new Map();
function frameImg(n) {   // keep the last few decoded frames: sheets and video read them in order
  if (!cache.has(n)) {
    cache.set(n, new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = `data/broll/f${String(n).padStart(5, '0')}.jpg`; }));
    if (cache.size > 12) cache.delete(cache.keys().next().value);
  }
  return cache.get(n);
}

// The channel watermark on every frame (as in the other styles): brand mark and name, small and half-transparent,
// top-left, below the player's back arrow and clear of the action buttons on the right.
function watermark() {
  ctx.save(); ctx.globalAlpha = 0.62; ctx.translate(44, 150); ctx.scale(1.25, 1.25);
  ctx.font = '900 26px Inter'; ctx.letterSpacing = '1px'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6; mark(22, -2, 17); ctx.fillStyle = '#FFFFFF'; ctx.fillText('PEEL THE STACK', 50, 0);
  ctx.restore(); ctx.letterSpacing = '0px';
}

async function draw(t, captions = true) {   // captions = false: the clean picture (thumbnails)
  t = clamp(t, 0, T.dur - 1e-4);
  const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur;
  let im = null, still = null;
  if (sh.kind === 'clip' && BR.frames) {
    const last = Math.max(sh.f0 || 1, Math.round(end * BR.fps));
    im = await frameImg(clamp(Math.floor(t * BR.fps + 1e-6) + 1, sh.f0 || 1, Math.min(last, BR.frames)));
  } else if (sh.kind === 'image') still = await loadImage(sh.src);
  ctx.reset(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';   // every frame starts from the same canvas state, so a frame never depends on which frame was drawn before it (frames render in parallel)
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H);
  if (im) ctx.drawImage(im, 0, 0, W, H);
  ctx.save(); sh.draw(t - sh.at, end - sh.at, t, still); ctx.restore();
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  const fade = LOOP ? 1 : clamp((T.dur - t) / 0.4);
  if (fade < 1) { ctx.fillStyle = '#000'; ctx.globalAlpha = 1 - fade; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (captions) { watermark(); linkBadge(t, 540, 330); endCard(t, 540, 560); drawCaption(t); }
}

(async () => {
  try {
    await Promise.all([...document.fonts].map((f) => f.load()));   // every declared face is ready before the first frame: none is drawn with a fallback font
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    await loadTiming();
    BR = await (await fetch('data/broll.json', { cache: 'no-store' })).json().catch(() => BR);
    if (!BR.frames) throw new Error('no footage frames: run footage.py fetch (or placeholder) + footage.py build');
    LOOP = !!script.lines.at(-1)?.loop;
    buildCaptions(script);
    const { shots, cues } = buildShots(script, BR);
    shots.sort((a, b) => a.at - b.at);
    await Promise.all(shots.map((s) => s.prepare && s.prepare()));   // every still is loaded before the first frame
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
