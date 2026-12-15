// Boot: fonts → script + timing → captions → shots. Then draw(t) renders film time t (pure function of t).
// window.OP is the API tools/capture.mjs drives: ready, bootError, duration(), draw(t), frame(t, q), cues(), shots().
import { W, H, C, VIEW, SCREEN, setCtx, ctx, clamp, eo, eio, rr } from './core/lib.js';
import { T, loadTiming, tr } from './core/timing.js';
import { buildCaptions, drawCaption, captionList, CAP } from './core/captions.js';
import * as K from './core/kit.js';
import { buildShots } from './shots.js';
import { still, isBold } from './core/scripted.js';
import { perform } from './core/presenter.js';
import { hostStyle, useHost, realHost, loadPresenter, drawPresenter, HOST_MODELS } from './core/presenter3d.js';
import { brandFor, linkBadge, endCard } from './core/brand.js';
import { isThumbLayout, prepareThumb, drawThumb, loadImage } from './core/thumbs.js';
import { loadAI, withAI, aiTag } from './core/aiclip.js';

const cv = document.getElementById('cv');
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });

// Formats: "tall" (9:16 Short, the stage fills the frame) or script.json "format": "wide" (16:9 long video, full screen
// since 2026-11-21: the scene fills the whole frame, its background and photos widened to the edges (lib.js VIEW/SCREEN),
// with a small chapter label, a talking host in the corner and a progress bar. Before, the stage sat in a card on the
// left beside a chapter list, so the picture used under half the screen; the owner found it looked "set aside").
let WIDE = false, SCRIPT = null, THUMB_IMG = null;   // THUMB_IMG: the drawn spec's "image", a picture (e.g. a 3D frame) for the poster sticker
const STAGE = { x: 60, y: 30, size: 900, top: 170 };   // thumbnails: a stage card showing portrait y 170..1250
const FULL = { s: 0.86, top: 150 }, FULL_X = 960 - 540 * FULL.s;   // wide frame: portrait y 150..1406 fills the height, centred
const NAVY = '#0E1A2B';

// shot flags (2026-12-03, one-world Shorts whose camera runs on its own rail across cuts): punch: false skips the punch-in,
// flash: false the white flash at the cut
function scene(sh, lt, d, t, flash) {   // camera: punch-in on the cut (classic look) + a slow push across the shot
  const punch = isBold() || sh.punch === false ? 1 : 1 + 0.13 * (1 - eo(clamp(lt / 0.32))), drift = 1 + (sh.zoom ?? 0.06) * eio(clamp(lt / d)), [cx, cy] = sh.cam || [540, 900];
  ctx.save(); ctx.translate(cx, cy); ctx.scale(punch * drift, punch * drift); ctx.translate(-cx, -cy);
  sh.draw(lt, d, t);
  ctx.restore(); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  if (flash && sh.flash !== false && lt < 0.12 && !isBold()) { ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.55 * (1 - lt / 0.12); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

// The host: one recurring character who talks (mouth follows the spoken words) and reacts to each shot's `mood`.
const MOOD = {
  shock: { eyes: 'wide', mouth: 'o', brow: 1 }, happy: { mouth: 'grin', brow: 0.5 }, worry: { frown: true, brow: 0.2 },
  think: { smirk: true, brow: 0.6, look: -0.6 }, point: { arm: K.ARM.point, brow: 0.5 },
};
function host(x, y, s, t, mood, lt) {   // lip-sync, nods, breathing and hand gestures come from core/presenter.js
  if (t >= 0 && realHost()) return drawPresenter(ctx, { x, y: 1068, h: 360, t, mood, lt, side: 'left' });   // the realistic presenter (core/presenter3d.js), waist up on the progress bar
  if (t < 0) { const m = MOOD[mood] || {}; return K.man({ x, y, s, detail: true, ...m }); }   // thumbnails: a still pose
  const P = perform(t, mood);
  ctx.save(); ctx.translate(x + P.dx * s, y + P.dy * s); ctx.scale(1, P.breathe); K.man({ x: 0, y: 0, s, detail: true, blink: K.blinkAt(t), ...P.o }); ctx.restore();
}
/** a scene spec drawn finished into a thumbnail box (core/thumbs.js "scene" pictures): the stage square (portrait y
 *  STAGE.top..+1080) fills the box's height; zoom enlarges it around focus [fx, fy] of that square */
function sceneIn(sc, x, y, w, h, { zoom = 1, focus = [0.5, 0.5] } = {}) {
  const k = (h / 1080) * zoom;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(k, k); ctx.translate(-focus[0] * 1080, -(STAGE.top + focus[1] * 1080));
  still(sc); ctx.restore(); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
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
// Poster layout (2026-11-20, "thumb.layout": "poster"): built for the click. A shocked host face, a 2-4 word claim with
// one highlighted word (*word), the key object as a tilted sticker, a red arrow at the surprising detail, and a spotlight
// with rays on a saturated colour. "thumb": { "layout": "poster", "big": "HALF|THE *PROFIT", "bg": "#1D5FB4",
// "scene": {...} or "image": "renders/frame.jpg" (a picture, e.g. a 3D video frame; "focus": [fx, fy] picks the crop), "arrow": [x, y]
// (target, thumbnail px; default the sticker centre), "circle": [x, y, r] (optional), "tag": "small label" }
function thumbPoster(TH) {
  if (!TH.scene?.type && !THUMB_IMG) throw new Error('thumb layout "poster" needs "thumb.scene" (a scene drawn as the sticker) or "thumb.image" (a picture file, e.g. a 3D frame)');
  const Wt = cv.width, Ht = cv.height, bg = TH.bg || '#1D5FB4';
  ctx.fillStyle = bg; ctx.fillRect(0, 0, Wt, Ht);
  ctx.save(); ctx.translate(1250, 560); ctx.fillStyle = 'rgba(255,255,255,0.10)';   // sunburst rays behind the subject
  for (let i = 0; i < 18; i++) { ctx.rotate(Math.PI / 9); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1600, -140); ctx.lineTo(1600, 140); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  const g = ctx.createRadialGradient(1250, 560, 60, 1250, 560, 1100); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, Wt, Ht);
  // the subject as a sticker: thick white border, hard shadow, slight tilt
  const size = 780, sc = size / W, cx = 1300, cy = 590;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.05);
  rr(-size / 2 + 18, -size / 2 + 26, size, size, 46); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
  rr(-size / 2 - 16, -size / 2 - 16, size + 32, size + 32, 52); ctx.fillStyle = C.white; ctx.fill();
  rr(-size / 2, -size / 2, size, size, 40); ctx.clip();
  if (THUMB_IMG) { const k = Math.max(size / THUMB_IMG.width, size / THUMB_IMG.height), [fx, fy] = TH.focus || [0.5, 0.5];   // a picture, cover-fit around its focus point
    ctx.drawImage(THUMB_IMG, -size / 2 - (THUMB_IMG.width * k - size) * fx, -size / 2 - (THUMB_IMG.height * k - size) * fy, THUMB_IMG.width * k, THUMB_IMG.height * k); }
  else { ctx.translate(-size / 2, -size / 2 - STAGE.top * sc); ctx.scale(sc, sc); still(TH.scene); }
  ctx.restore();
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  if (TH.circle) { const [x, y, r] = TH.circle; ctx.save(); ctx.strokeStyle = '#FF2A2A'; ctx.lineWidth = 16; ctx.beginPath(); ctx.ellipse(x, y, r * 1.15, r, -0.1, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  // the shocked host, big, cut off by the bottom edge: a face is the strongest click cue
  host(330, 1330, 1.55, -1, 'shock');
  // the claim: 1-2 short lines, heavy outline, *word in yellow
  const lines = String(TH.big || '').split('|').map((l) => l.trim()).filter(Boolean);
  let fs = 210; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const plain = (l) => l.replace(/\*/g, '');
  for (; fs > 90; fs -= 6) { ctx.font = `900 ${fs}px Inter`; if (Math.max(...lines.map((l) => ctx.measureText(plain(l)).width)) <= 900) break; }
  ctx.save(); ctx.translate(48, 150); ctx.rotate(-0.035);
  lines.forEach((l, k) => { let x = 0; const y = k * fs * 1.0;
    l.split(/(\*\w[\w$%.,'’!?-]*)/).filter(Boolean).forEach((part) => { const hi = part.startsWith('*'), t = plain(part);
      ctx.font = `900 ${fs}px Inter`; ctx.lineJoin = 'round'; ctx.lineWidth = fs * 0.2; ctx.strokeStyle = '#0B0B0E'; ctx.strokeText(t, x, y);
      ctx.fillStyle = hi ? C.yellow : C.white; ctx.fillText(t, x, y); x += ctx.measureText(t).width; }); });
  if (TH.tag) { const y = lines.length * fs + 10; ctx.font = '900 54px Inter'; const w = ctx.measureText(TH.tag).width + 56; rr(0, y - 44, w, 88, 22); ctx.fillStyle = '#E4322B'; ctx.fill(); ctx.fillStyle = C.white; ctx.fillText(TH.tag, 28, y + 2); }
  ctx.restore();
  // a red arrow from the claim to the detail that matters
  const [tx, ty] = TH.arrow || [cx - 300, cy + 120], sx = 820, sy = 610;
  ctx.save(); ctx.lineCap = 'round'; const ang = Math.atan2(ty - (sy + ty) / 2 + 60, tx - (sx + tx) / 2);
  [['#FFFFFF', 46], ['#FF2A2A', 30]].forEach(([col, w]) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + tx) / 2, sy - 120, tx - Math.cos(ang) * 40, ty - Math.sin(ang) * 40); ctx.stroke(); });
  ctx.translate(tx, ty); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-70, -48); ctx.lineTo(-70, 48); ctx.closePath();
  ctx.lineWidth = 12; ctx.strokeStyle = '#FFFFFF'; ctx.stroke(); ctx.fillStyle = '#FF2A2A'; ctx.fill(); ctx.restore();
}
// ── more thumbnail layouts (2026-11-20, owner: "every video looks the same; it must grab people") ──
// By 2026-11-23 these four looked alike too (same host, type and colour blocks): prefer the shared layouts in core/thumbs.js.
//   "vs":     a diagonal split, two sides in clashing colours, a huge VS: { left: { text, sub }, right: { text, sub }, winner: "left"|"right" }
//   "money":  one giant glowing number with cash raining around it and a gasping face: { big: "$8.2B", sub: "FROM A CREDIT CARD" }
//   "xcheck": the obvious answer crossed out, the real one ticked: { wrong: "THE PLANES", right: "THE CARD", top: "DELTA'S MONEY" }
function outlined(t, x, y, size, fill, align = 'center', rot = 0, stroke = 0.18) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `900 ${size}px Inter`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * stroke; ctx.strokeStyle = '#0B0B0E'; ctx.strokeText(t, 0, 0); ctx.fillStyle = fill; ctx.fillText(t, 0, 0); ctx.restore();
}
function fit(t, size, maxW) { ctx.font = `900 ${size}px Inter`; const w = ctx.measureText(t).width; return w > maxW ? size * maxW / w : size; }
function rays(x, y, col) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; for (let i = 0; i < 20; i++) { ctx.rotate(Math.PI / 10); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1700, -120); ctx.lineTo(1700, 120); ctx.closePath(); ctx.fill(); } ctx.restore(); }
function gasp(x, y, s) { K.man({ x, y, s, detail: true, eyes: 'wide', mouth: 'o', brow: 1, arm: K.ARM.mouth }); }   // hand at the mouth: the strongest "no way" pose we have
function bill(x, y, s, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); rr(-90, -45, 180, 90, 10); ctx.fillStyle = '#6DCB86'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#1E6B3A'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fillStyle = '#A8E6B8'; ctx.fill(); ctx.font = '900 40px Inter'; ctx.fillStyle = '#1E6B3A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, 2); ctx.restore(); }
function thumbVs(TH) {
  const A = TH.left || {}, B = TH.right || {}, ca = TH.leftBg || '#1F5FD0', cb = TH.rightBg || '#D7263D';
  ctx.fillStyle = ca; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1060, 0); ctx.lineTo(860, 1080); ctx.lineTo(0, 1080); ctx.closePath(); ctx.fill();
  ctx.fillStyle = cb; ctx.beginPath(); ctx.moveTo(1060, 0); ctx.lineTo(1920, 0); ctx.lineTo(1920, 1080); ctx.lineTo(860, 1080); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1060, 0); ctx.lineTo(860, 1080); ctx.lineTo(0, 1080); ctx.clip(); rays(480, 470, 'rgba(255,255,255,0.08)'); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.moveTo(1060, 0); ctx.lineTo(1920, 0); ctx.lineTo(1920, 1080); ctx.lineTo(860, 1080); ctx.clip(); rays(1450, 470, 'rgba(255,255,255,0.10)'); ctx.restore();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(1060, 0); ctx.lineTo(860, 1080); ctx.stroke();
  const side = (S, x, win) => { const t = S.text || ''; outlined(t, x, 360, fit(t, 230, 620), win ? C.yellow : C.white, 'center', -0.04);
    if (S.sub) outlined(S.sub, x, 580, fit(S.sub, 92, 600), C.white, 'center', -0.04, 0.22); };
  side(A, 420, TH.winner === 'left'); side(B, 1520, TH.winner === 'right');
  ctx.save(); ctx.translate(960, 470); ctx.rotate(-0.12); ctx.beginPath(); ctx.arc(0, 0, 125, 0, Math.PI * 2); ctx.fillStyle = '#0B0B0E'; ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = C.yellow; ctx.stroke();
  outlined('VS', 0, 6, 125, C.yellow, 'center', 0, 0.08); ctx.restore();
  gasp(960, 1330, 1.35);
}
function thumbMoney(TH) {
  const bg = TH.bg || '#0E3B24'; ctx.fillStyle = bg; ctx.fillRect(0, 0, cv.width, cv.height); rays(1100, 430, 'rgba(255,215,90,0.10)');
  const g = ctx.createRadialGradient(1100, 430, 50, 1100, 430, 900); g.addColorStop(0, 'rgba(255,220,120,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
  const R = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < 26; i++) bill(R(i) * 1920, R(i + 99) * 1080, 0.7 + R(i + 7) * 0.8, (R(i + 3) - 0.5) * 1.6);
  const t = TH.big || '$1B', fs = fit(t, 330, 1250);
  ctx.save(); ctx.shadowColor = 'rgba(255,200,40,0.9)'; ctx.shadowBlur = 60; outlined(t, 1150, 420, fs, C.yellow, 'center', -0.05, 0.14); ctx.restore();
  outlined(t, 1150, 420, fs, C.yellow, 'center', -0.05, 0.14);
  if (TH.sub) { ctx.save(); ctx.translate(1150, 690); ctx.rotate(-0.05); const s = fit(TH.sub, 90, 1150); ctx.font = `900 ${s}px Inter`; const w = ctx.measureText(TH.sub).width + 80;
    rr(-w / 2, -s * 0.75, w, s * 1.5, 26); ctx.fillStyle = '#E4322B'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#FFFFFF'; ctx.stroke(); ctx.restore(); outlined(TH.sub, 1150, 690, s, C.white, 'center', -0.05, 0.12); }
  gasp(270, 1330, 1.5);
}
function thumbXcheck(TH) {
  const bg = TH.bg || '#141821'; ctx.fillStyle = bg; ctx.fillRect(0, 0, cv.width, cv.height); rays(1180, 540, 'rgba(255,255,255,0.05)');
  if (TH.top) outlined(TH.top, 1180, 150, fit(TH.top, 110, 1300), C.white, 'center', -0.03, 0.2);
  const row = (t, y, ok) => { const s = fit(t, 160, 860); ctx.save(); ctx.translate(1180, y); ctx.rotate(-0.03);
    rr(-560, -130, 1120, 260, 40); ctx.fillStyle = ok ? '#1F8A4C' : '#3A3F4B'; ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = ok ? C.yellow : '#0B0B0E'; ctx.stroke(); ctx.restore();
    outlined(t, 1090, y, s, ok ? C.yellow : '#C9CDD4', 'center', -0.03);
    ctx.save(); ctx.translate(1665, y - 10); ctx.lineCap = 'round'; ctx.lineWidth = 34;
    if (ok) { ctx.strokeStyle = '#0B0B0E'; ctx.lineWidth = 50; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(-10, 45); ctx.lineTo(70, -60); ctx.stroke(); ctx.strokeStyle = '#3BE07A'; ctx.lineWidth = 32; ctx.stroke(); }
    else { [['#0B0B0E', 50], ['#FF2A2A', 32]].forEach(([c, w]) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-60, -60); ctx.lineTo(60, 60); ctx.moveTo(60, -60); ctx.lineTo(-60, 60); ctx.stroke(); }); }
    ctx.restore(); };
  row(TH.wrong || 'THE OBVIOUS', 430, false);
  ctx.save(); ctx.strokeStyle = '#FF2A2A'; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(680, 452); ctx.lineTo(1500, 416); ctx.stroke(); ctx.restore();   // struck through
  row(TH.right || 'THE REAL ANSWER', 790, true);
  gasp(250, 1330, 1.6);
}
/** wide frame furniture: the chapter label (pops large when a chapter starts, then settles top-left), the host, progress */
function chrome(t, line, mood, hostInScene, lt) {
  const ch = SCRIPT.chapters || [], cur = ch.reduce((a, c, k) => (c.line <= line ? k : a), 0);
  if (ch.length) {
    const since = t - (T.lines[ch[cur].line]?.start ?? 0), pop = 1 + 0.15 * (1 - eo(clamp((since - 1.6) / 0.5)));   // a little larger and yellow for 1.6 s; more grew into the scene's top tag
    const label = `${cur + 1}/${ch.length}  ${tr(ch[cur].title).toUpperCase()}`;
    ctx.save(); ctx.translate(40, 40); ctx.scale(pop, pop); ctx.font = '900 30px Inter'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const w = Math.min(560, ctx.measureText(label).width + 48); rr(0, 0, w, 54, 27); ctx.fillStyle = since < 2.1 ? C.yellow : 'rgba(14,26,43,0.85)'; ctx.fill();
    ctx.fillStyle = since < 2.1 ? C.ink : C.white; ctx.fillText(label, 24, 29, w - 48); ctx.restore();
  }
  if (!hostInScene) host(1720, 1010, 0.66, t, mood, lt);   // a shot that shows the host itself sets hostInScene
  ctx.fillStyle = 'rgba(14,26,43,0.6)'; ctx.fillRect(0, 1068, 1920, 12); ctx.fillStyle = C.yellow; ctx.fillRect(0, 1068, 1920 * clamp(t / T.dur), 12);   // overall progress
  ch.forEach((c) => { const s = T.lines[c.line]?.start; if (s > 0) { ctx.fillStyle = C.ink; ctx.fillRect(1920 * s / T.dur - 2, 1068, 4, 12); } });   // chapter ticks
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
  const [pv, pd, plt] = at(i - 1), SW = SCREEN.w, edge = SCREEN.x;   // slide by the width the frame shows
  ctx.save(); ctx.translate(-SW * k, 0); scene(pv, plt, pd, t, false); ctx.restore();
  ctx.save(); ctx.translate(SW * (1 - k), 0); ctx.beginPath(); ctx.rect(edge, VIEW.y, VIEW.w, VIEW.h); ctx.clip();   // the incoming scene starts at the frame's left edge, not under the outgoing one
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(edge - 28, VIEW.y, 28, VIEW.h); scene(sh, lt, d, t, false); ctx.restore();
}

// The channel watermark on every frame (2026-11-21, owner: "no logo or watermark, so others can reuse our videos"):
// the brand mark and name, small and half-transparent, burned in so a re-upload still carries it. Top-right in wide
// videos; top-left in Shorts, below the player's back arrow and clear of the action buttons on the right.
function watermark() {
  const [x, y, s, align] = WIDE ? [1880, 66, 1, 'right'] : [44, 150, 1.25, 'left'];
  ctx.save(); ctx.globalAlpha = 0.62; ctx.translate(x, y); ctx.scale(s, s);
  ctx.font = '900 26px Inter'; ctx.letterSpacing = '1px'; ctx.textBaseline = 'middle'; ctx.textAlign = align;
  const B = brandFor(SCRIPT?.channel), name = B.name, w = ctx.measureText(name).width, mx = align === 'right' ? -w - 30 : 22;   // script.json "channel" picks the brand (Mechanism for "mirror")
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6; B.mark(mx, -2, 17); ctx.fillStyle = '#FFFFFF'; ctx.fillText(name, align === 'right' ? 0 : 50, 0);
  ctx.restore(); ctx.letterSpacing = '0px';
}
function draw(t, captions = true) {   // captions = false: the clean picture (thumbnails)
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.reset(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';   // every frame starts from the same canvas state, so a frame never depends on which frame was drawn before it (frames render in parallel)
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, d = end - sh.at, lt = t - sh.at;
  if (WIDE) {
    ctx.fillStyle = NAVY; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, cv.width, cv.height); ctx.clip();
    ctx.translate(FULL_X, -FULL.top * FULL.s); ctx.scale(FULL.s, FULL.s); stage(S, i, t); ctx.restore();
    let ln = T.lines.length - 1; while (ln > 0 && T.lines[ln].start - 0.08 > t) ln--;   // chapters are keyed by script line (a shot may span several)
    chrome(t, ln, sh.mood, sh.hostInScene, lt);
  } else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); stage(S, i, t); }
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  if (sh.ai) { if (WIDE) aiTag(ctx, 1880, 116, 'right', 28); else aiTag(ctx, 44, 196, 'left', 30); }   // an AI picture is always labelled, under the watermark (thumbnails too)
  // fade to black at the end; a wide video also fades in. A Short starts on its full picture: its first frame is the hook
  // a looping Short (last line "loop", made from 2026-12-03, so older renders stay as they were) ends on its picture, no
  // fade: the replay cuts straight back into frame 0, as studio-3d does since 2026-11-28
  const loops = !WIDE && String(SCRIPT.made || '') >= '2026-12-03' && SCRIPT.lines.some((l) => l.loop);
  const fade = Math.min(WIDE ? clamp(t / 0.25) : 1, loops ? 1 : clamp((T.dur - t) / 0.35));
  if (fade < 1) { ctx.fillStyle = '#000'; ctx.globalAlpha = 1 - fade; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
  if (captions) {
    watermark(); linkBadge(t, WIDE ? 290 : 540, WIDE ? 1005 : 250); if (!WIDE) endCard(t, 540, 560);   // badge wide: bottom-left, clear of the scene tag, captions and host; end card below the top labels
    if (WIDE) { const cs = 0.6; ctx.save(); ctx.translate(960 - 540 * cs, 995 - CAP.y * cs); ctx.scale(cs, cs); drawCaption(t); ctx.restore(); }
    else drawCaption(t);
  }
}

(async () => {
  try {
    await Promise.all([...document.fonts].map((f) => f.load()));   // every declared face is ready before the first frame: none is drawn with a fallback font
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    await loadTiming();
    SCRIPT = script; WIDE = script.format === 'wide';
    if (!WIDE && script.look === 'bold') CAP.y = 1640;
    if (WIDE) {   // wide captions stay on one line at the bottom; the stage window becomes the whole 16:9 frame
      cv.width = 1920; cv.height = 1080; Object.assign(CAP, { maxW: 2400, size: 125, oneLine: true });
      Object.assign(SCREEN, { x: -FULL_X / FULL.s, y: FULL.top, w: 1920 / FULL.s, h: 1080 / FULL.s });
      Object.assign(VIEW, { x: SCREEN.x - 80, y: SCREEN.y - 80, w: SCREEN.w + 160, h: SCREEN.h + 160 });
    }
    buildCaptions(script);
    // the host: the realistic presenter (default) or the cartoon ("host": "toon"); loaded only when a frame shows him (the
    // wide layout's corner, or a CTA scene). The thumbnails' retired host layouts keep the cartoon's still poses.
    useHost(hostStyle(script));
    const showsHost = WIDE || (script.lines || []).some((l) => l.scene?.type === 'cta');
    if (realHost() && showsHost) await loadPresenter();
    window.__modelsUsed = realHost() && showsHost ? [...HOST_MODELS] : [];   // capture.mjs check → data/models-used.json → deliver.py credits
    const { shots, cues } = buildShots(script);
    if (window.__preload) await window.__preload(script);   // scenes that draw images (money.js photo) load them before the first frame   // scripted videos build their shots from script.json (core/scripted.js)
    await loadAI(script);   // AI illustrations (scripts/aiclip.py): manifest checked, first frames decoded
    shots.sort((a, b) => a.at - b.at);
    OP._shots = shots; OP.script = script;
    OP.duration = () => T.dur;
    OP.draw = draw;
    // Thumbnail picture (capture.mjs thumb/thumbs; spec = script.json "thumb" or one "thumb_variants" entry). Built to read at
    // phone size. The ten shared layouts (core/thumbs.js: photo, dossier, rocket, ...) come first; then this engine's own:
    //   "poster" · "vs" · "money" · "xcheck" (above), the picture layout ("scene" without "layout": the subject in a card on
    //   the right, the claim on the left on a flat colour), and the host layout ("big", "sub" next to a shocked host; without
    //   "big", a tilted card of the frame at time t).
    OP.thumbFrame = async (t, TH = SCRIPT.thumb || {}) => {
      if (!WIDE) return withAI(() => draw(t, false));
      if (isThumbLayout(TH.layout)) { await prepareThumb(TH); return drawThumb(TH, { scene: sceneIn }); }
      if (TH.layout && !['poster', 'vs', 'money', 'xcheck'].includes(TH.layout)) throw new Error(`thumb: unknown layout "${TH.layout}"`);
      THUMB_IMG = TH.image ? await loadImage(TH.image) : null;
      t = clamp(t, 0, T.dur - 1e-4); const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
      const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur;
      ctx.reset(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (TH.layout === 'poster') return thumbPoster(TH);
      if (TH.layout === 'vs') return thumbVs(TH);
      if (TH.layout === 'money') return thumbMoney(TH);
      if (TH.layout === 'xcheck') return thumbXcheck(TH);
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
    OP.frame = async (t, q = 0.92) => { await withAI(() => draw(t)); return cv.toDataURL('image/jpeg', q); };   // withAI: a frame showing an AI clip waits for its exact frame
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
