// Boot: fonts → script + timing → captions → shots. Then draw(t) renders film time t (pure function of t).
// window.OP is the API tools/capture.mjs drives: ready, bootError, duration(), draw(t), frame(t, q), cues(), shots().
import { W, H, C, setCtx, ctx, clamp, eo, eio, rr, circle } from './core/lib.js';
import { T, loadTiming, tr } from './core/timing.js';
import { buildCaptions, drawCaption, captionList, CAP } from './core/captions.js';
import * as K from './core/kit.js';
import { buildShots } from './shots.js';
import { still, isBold } from './core/scripted.js';

const cv = document.getElementById('cv');
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });

// Formats: "tall" (9:16 Short, the stage fills the frame) or script.json "format": "wide" (16:9 long video: the same
// portrait stage sits in a card on the left, with a chapter list, a talking host and a progress bar around it).
let WIDE = false, SCRIPT = null;
const STAGE = { x: 60, y: 30, size: 900, top: 170 }, SC = STAGE.size / W;   // stage card shows portrait y 170..1250
const NAVY = '#0E1A2B';

function scene(sh, lt, d, t, flash) {   // camera: punch-in on the cut (classic look) + a slow push across the shot
  const punch = isBold() ? 1 : 1 + 0.13 * (1 - eo(clamp(lt / 0.32))), drift = 1 + (sh.zoom ?? 0.06) * eio(clamp(lt / d)), [cx, cy] = sh.cam || [540, 900];
  ctx.save(); ctx.translate(cx, cy); ctx.scale(punch * drift, punch * drift); ctx.translate(-cx, -cy);
  sh.draw(lt, d, t);
  ctx.restore(); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  if (flash && lt < 0.12 && !isBold()) { ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.55 * (1 - lt / 0.12); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

// The host: one recurring character who talks (mouth follows the spoken words) and reacts to each shot's `mood`.
const MOOD = {
  shock: { eyes: 'wide', mouth: 'o', brow: 1 }, happy: { mouth: 'grin', brow: 0.5 }, worry: { frown: true, brow: 0.2 },
  think: { smirk: true, brow: 0.6, look: -0.6 }, point: { arm: K.ARM.point, brow: 0.5 },
};
function host(x, y, s, t, mood) {
  const talking = T.words.some((w) => t >= w.s && t < w.e), m = MOOD[mood] || {};
  K.man({ x, y, s, mouth: talking ? 'chew' : 'smile', chew: Math.abs(Math.sin(t * 17)), ...m, ...(talking && m.mouth === 'grin' ? { mouth: 'chew' } : {}),
    finger: mood === 'point' ? Math.sin(t * 6) * 0.15 - 0.2 : null });
}
function thumbPicture(TH) {   // picture layout: claim on the left, the subject in a tilted card on the right
  const size = 900, sc = size / W, PAL = { white: C.white, ink: C.ink, yellow: C.yellow, red: C.red }, fg = PAL[TH.color] || C.white, edge = fg === C.ink ? C.white : '#0B0B0E';
  ctx.fillStyle = TH.bg || NAVY; ctx.fillRect(0, 0, cv.width, cv.height);
  const g = ctx.createRadialGradient(520, 480, 80, 520, 480, 1100); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0.28)'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.save(); ctx.translate(1400, 540); ctx.rotate(0.03);
  rr(-size / 2 + 6, -size / 2 + 22, size + 28, size + 28, 54); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  rr(-size / 2 - 14, -size / 2 - 14, size + 28, size + 28, 54); ctx.fillStyle = C.white; ctx.fill();
  rr(-size / 2, -size / 2, size, size, 42); ctx.clip(); ctx.translate(-size / 2, -size / 2 - STAGE.top * sc); ctx.scale(sc, sc); still(TH.scene); ctx.restore();
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  const lines = String(TH.big || '').split('|'); let fs = 330;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (; fs > 120; fs -= 10) { ctx.font = `900 ${fs}px Inter`; if (Math.max(...lines.map((l) => ctx.measureText(l).width)) <= 820) break; }
  const block = (lines.length - 1) * fs * 1.02 + (TH.sub ? fs * 0.5 + 150 : 0), y0 = 540 - block / 2;
  ctx.save(); ctx.translate(70, 0); ctx.rotate(-0.03);
  lines.forEach((l, k) => { const y = y0 + k * fs * 1.02; ctx.lineWidth = fs * 0.16; ctx.strokeStyle = edge; ctx.strokeText(l, 0, y); ctx.fillStyle = fg; ctx.fillText(l, 0, y); });
  if (TH.sub) { const y = y0 + (lines.length - 1) * fs * 1.02 + fs * 0.5 + 90; let ss = 76; ctx.font = `900 ${ss}px Inter`; const tw = ctx.measureText(TH.sub).width; if (tw > 740) ss *= 740 / tw;
    ctx.font = `900 ${ss}px Inter`; const w = ctx.measureText(TH.sub).width + 70; rr(-6, y - 62, w, 124, 28); ctx.fillStyle = C.ink; ctx.fill(); ctx.fillStyle = C.white; ctx.fillText(TH.sub, 28, y + 4); }
  ctx.restore();
}
function sidebar(t, line, mood, hostInScene) {
  const x0 = 1020, ch = SCRIPT.chapters || [], cur = ch.reduce((a, c, k) => (c.line <= line ? k : a), 0);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = '900 34px Inter'; ctx.letterSpacing = '3px'; ctx.fillStyle = C.yellow; ctx.fillText(tr(SCRIPT.short_title || SCRIPT.title).toUpperCase(), x0, 70); ctx.letterSpacing = '0px';
  ch.forEach((c, k) => {
    const y = 150 + k * 52;
    if (k === cur) { ctx.font = '900 32px Inter'; rr(x0 - 16, y - 23, Math.max(420, ctx.measureText(tr(c.title)).width + 84), 46, 23); ctx.fillStyle = C.yellow; ctx.fill(); }   // highlight as wide as its title
    circle(x0 + 8, y, 13, k < cur ? '#3FA45B' : k === cur ? C.ink : '#2C3A52');
    if (k < cur) { ctx.strokeStyle = C.white; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + 2, y); ctx.lineTo(x0 + 7, y + 5); ctx.lineTo(x0 + 15, y - 5); ctx.stroke(); }
    ctx.font = `${k === cur ? 900 : 800} 32px Inter`; ctx.fillStyle = k === cur ? C.ink : k < cur ? '#C9D3E3' : '#5B6B85'; ctx.fillText(tr(c.title), x0 + 36, y + 2);
  });
  if (!hostInScene) host(1650, 1010, 0.75, t, mood);   // a shot that shows the host itself sets hostInScene
  ctx.fillStyle = '#2C3A52'; ctx.fillRect(0, 1068, 1920, 12); ctx.fillStyle = C.yellow; ctx.fillRect(0, 1068, 1920 * clamp(t / T.dur), 12);   // overall progress
}

/** the stage for shot i at film time t. Bold look: the new shot pushes the old one out to the left over 0.35 s */
function stage(S, i, t) {
  if (!WIDE && isBold()) { ctx.save(); ctx.translate(540, 240); ctx.scale(1.1, 1.1); ctx.translate(-540, -240); stageInner(S, i, t); ctx.restore(); return; }   // bold Short: scenes 10% larger, captions moved below them
  stageInner(S, i, t);
}
function stageInner(S, i, t) {
  const at = (j) => [S[j], (j < S.length - 1 ? S[j + 1].at : T.dur) - S[j].at, t - S[j].at];
  const [sh, d, lt] = at(i), k = isBold() && i > 0 && lt < 0.35 ? eio(lt / 0.35) : 1;
  if (k >= 1) return scene(sh, lt, d, t, i > 0);
  const [pv, pd, plt] = at(i - 1);
  ctx.save(); ctx.translate(-W * k, 0); scene(pv, plt, pd, t, false); ctx.restore();
  ctx.save(); ctx.translate(W * (1 - k), 0); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-28, -300, 28, H + 600); scene(sh, lt, d, t, false); ctx.restore();
}

function draw(t, captions = true) {   // captions = false: the clean picture (thumbnails)
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.reset(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';   // every frame starts from the same canvas state, so a frame never depends on which frame was drawn before it (frames render in parallel)
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, d = end - sh.at, lt = t - sh.at;
  if (WIDE) {
    ctx.fillStyle = NAVY; ctx.fillRect(0, 0, cv.width, cv.height);
    rr(STAGE.x + 8, STAGE.y + 12, STAGE.size, STAGE.size, 40); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    ctx.save(); rr(STAGE.x, STAGE.y, STAGE.size, STAGE.size, 40); ctx.clip();
    ctx.translate(STAGE.x, STAGE.y - STAGE.top * SC); ctx.scale(SC, SC); stage(S, i, t); ctx.restore();
    let ln = T.lines.length - 1; while (ln > 0 && T.lines[ln].start - 0.08 > t) ln--;   // chapters are keyed by script line (a shot may span several)
    sidebar(t, ln, sh.mood, sh.hostInScene);
  } else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); stage(S, i, t); }
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  // fade to black at the end; a wide video also fades in. A Short starts on its full picture: its first frame is the hook
  const fade = Math.min(WIDE ? clamp(t / 0.25) : 1, clamp((T.dur - t) / 0.35));
  if (fade < 1) { ctx.fillStyle = '#000'; ctx.globalAlpha = 1 - fade; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
  if (captions) {
    if (WIDE) { const cs = 0.6; ctx.save(); ctx.translate(STAGE.x + STAGE.size / 2 - 540 * cs, 1000 - CAP.y * cs); ctx.scale(cs, cs); drawCaption(t); ctx.restore(); }
    else drawCaption(t);
  }
}

(async () => {
  try {
    await Promise.all([...document.fonts].map((f) => f.load()));   // every declared face is ready before the first frame: none is drawn with a fallback font
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    await loadTiming();
    SCRIPT = script; WIDE = script.format === 'wide'; if (!WIDE && script.look === 'bold') CAP.y = 1640; if (WIDE) { cv.width = 1920; cv.height = 1080; Object.assign(CAP, { maxW: 1450, size: 125, oneLine: true }); }   // wide captions stay on one line under the stage
    buildCaptions(script);
    const { shots, cues } = buildShots(script);   // scripted videos build their shots from script.json (core/scripted.js)
    shots.sort((a, b) => a.at - b.at);
    OP._shots = shots; OP.script = script;
    OP.duration = () => T.dur;
    OP.draw = draw;
    // Thumbnail picture (capture.mjs thumb adds the title on top, if one is given). Built to read at phone size. Two layouts:
    //   "thumb": { "big": "5 DROPS?", "sub": "per AI question", "color": "red" | "yellow" }   ONE big claim next to a big shocked
    //     host, on a dark background with a spotlight. Without "thumb.big" it falls back to a tilted card of the scene at time t.
    //   "thumb": { "scene": { ...a scene spec... }, "big", "sub", "bg": "#D7263D", "color": "white" | "ink" | "yellow" | "red" }
    //     the picture layout: the video's subject (any scene type, drawn finished) fills a card on the right, the claim sits on
    //     the left on a flat colour. No host: give each video its own colour and picture so a row of them does not look alike.
    OP.thumbFrame = (t) => {
      if (!WIDE) return draw(t, false);
      t = clamp(t, 0, T.dur - 1e-4); const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
      const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, TH = SCRIPT.thumb || {};
      ctx.reset(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (TH.scene) return thumbPicture(TH);
      ctx.fillStyle = NAVY; ctx.fillRect(0, 0, cv.width, cv.height);
      const g = ctx.createRadialGradient(1420, 760, 60, 1420, 760, 900); g.addColorStop(0, 'rgba(255,212,59,0.34)'); g.addColorStop(1, 'rgba(255,212,59,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
      if (TH.big) {
        const col = TH.color === 'yellow' ? C.yellow : C.red, lines = String(TH.big).split('|'); let size = 300;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        for (; size > 120; size -= 10) { ctx.font = `900 ${size}px Inter`; if (Math.max(...lines.map((l) => ctx.measureText(l).width)) <= 980) break; }
        const y0 = 700 - (lines.length - 1) * size * 0.5;
        ctx.save(); ctx.translate(80, 0); ctx.rotate(-0.035);
        lines.forEach((l, k) => { const y = y0 + k * size * 1.02; ctx.font = `900 ${size}px Inter`; ctx.lineWidth = size * 0.16; ctx.strokeStyle = '#0B0B0E'; ctx.strokeText(l, 0, y); ctx.fillStyle = col; ctx.fillText(l, 0, y); });
        // the label sits below the claim, never over it
        if (TH.sub) { const y = y0 + (lines.length - 1) * size * 1.02 + size * 0.5 + 90; ctx.font = '900 76px Inter'; const w = ctx.measureText(TH.sub).width + 70; rr(-6, y - 62, w, 124, 28); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.fillStyle = C.ink; ctx.fillText(TH.sub, 28, y + 4); }
        ctx.restore();
      } else {
        const size = 660, sc = size / W;
        ctx.save(); ctx.translate(420, 730); ctx.rotate(-0.04); rr(-size / 2 - 14, -size / 2 - 14, size + 28, size + 28, 46); ctx.fillStyle = C.yellow; ctx.fill();
        rr(-size / 2, -size / 2, size, size, 36); ctx.clip(); ctx.translate(-size / 2, -size / 2 - STAGE.top * sc); ctx.scale(sc, sc); scene(sh, t - sh.at, end - sh.at, t, false); ctx.restore();
      }
      host(1450, 1090, 1.55, -1, 'shock');
    };
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => shots.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +(i < shots.length - 1 ? shots[i + 1].at : T.dur).toFixed(3), note: s.note || '' }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.cues = () => cues.slice().sort((a, b) => a.t - b.t);
    OP.ready = true;
    // preview mode (not capture): play in real time, ?t=12.3 to hold a frame
    const q = new URLSearchParams(location.search);
    if (!q.has('capture')) {
      if (q.has('t')) draw(+q.get('t'));
      else {
        const audio = new Audio('data/mix.wav'); let t0 = null;
        const btn = document.getElementById('play'); btn.hidden = false;
        btn.onclick = () => { btn.hidden = true; t0 = performance.now(); audio.currentTime = 0; audio.play().catch(() => {}); };
        const loop = (now) => { const t = t0 == null ? 0 : (now - t0) / 1000; draw(t0 == null ? 0 : t); if (t0 != null && t > T.dur) { t0 = null; btn.hidden = false; } requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
      }
    }
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
