// The "decoder" Short layout (2026-11-24, after Tapri Economist's "Decoding Businesses" Shorts): a 9:16 frame built
// around a 16:9 3D window. script.json: "format": "short", "layout": "decoder", "episode": n, and
//   "decoder": { "headline": "WHY YOUR *PAY* FALLS *BEHIND*", "series": "HOW IT ACTUALLY MAKES MONEY", "colors": [red, yellow] }
// From the top: the hook headline (fixed for the whole Short, up to 2 lines, *marked* words in red then yellow), the 3D
// window (4:3, 1080x810 on the frame, rendered at 1440x1080; "decoder": { "window": "16:9" } gives the older 1080x608
// window rendered at 1920x1080. Overlays and cameras follow the frame size, so every scene3d type works in both), the
// word captions under it, the channel host at the bottom left reacting to each line, and the series bar ("EPISODE 3 ·
// HOW IT ACTUALLY MAKES MONEY"). The watermark sits in the window's bottom-right corner and the AI ILLUSTRATION tag in its
// bottom-left (both inside the picture they label, clear of YouTube's own buttons on the right edge).
// Per line, "host": peek | point | hands | shock | think | worry | none; a line with a "beat" and no "host" puts both
// hands up for its first 1.5 s; otherwise he talks with his hands (presenter.js).
import { ctx, clamp, lerp } from './lib.js';
import { T, tr } from './timing.js';
import { mark } from './brand.js';
import { man, blinkAt, ARM } from './host.js';
import { perform } from './presenter.js';
import { realHost, drawPresenter } from './presenter3d.js';

// 2026-11-24: the window grew from 16:9 (608 px tall, with empty space under the captions) to 4:3 (810 px) after the owner
// found the people too small on a phone; the headline moved up to make room
export const DEC = { W: 1080, H: 1920, winY: 430, winH: 810, capY: 1370, barY: 1668, barH: 84 };
const WINDOWS = { '4:3': { winY: 430, winH: 810, capY: 1370, frame: [1440, 1080] }, '16:9': { winY: 500, winH: 608, capY: 1300, frame: [1920, 1080] } };
let FW = 1440;   // the 3D frame's width in overlay units (its height is 1080)
/** the 3D frame size for this script's window (main.js renders the scenes at it); sets the layout to match */
export function decoderFrame(script) {
  const k = script.decoder?.window || '4:3', w = WINDOWS[k]; if (!w) throw new Error(`decoder.window "${k}": use ${Object.keys(WINDOWS).join(' or ')}`);
  Object.assign(DEC, { winY: w.winY, winH: w.winH, capY: w.capY }); FW = w.frame[0]; return w.frame;
}
const RED = '#FF3B30', YELLOW = '#FFD23F', INK = '#0D1015';
const ease = (k) => 1 - (1 - clamp(k)) ** 3;

/** the line spoken at t */
const lineAt = (t) => { let i = T.lines.length - 1; while (i > 0 && T.lines[i].start - 0.08 > t) i--; return i; };

/** the headline's words with their colours: *word* marks a keyword (the n-th marked word takes colors[n % colors.length]) */
export function markWords(text, colors = [RED, YELLOW]) {
  let n = 0; return String(text).split(/\s+/).filter(Boolean).map((w) => { const m = /^\*(.+)\*([.,!?:]*)$/.exec(w); return m ? { w: m[1] + m[2], c: colors[n++ % colors.length] } : { w, c: '#FFFFFF' }; });
}
/** wrap words into at most 2 lines at the largest size (down to 56 px) that fits 980 px */
function layout(ws) {
  for (let size = 104; size >= 56; size -= 4) {
    ctx.font = `900 ${size}px Inter`; const sp = size * 0.28, lines = [[]]; let x = 0;
    for (const w of ws) { const wd = ctx.measureText(w.w.toUpperCase()).width; if (x && x + wd > 980) { lines.push([]); x = 0; } lines[lines.length - 1].push({ ...w, wd }); x += wd + sp; }
    if (lines.length <= 2) return { size, sp, lines };
  }
  return { size: 56, sp: 15, lines: [ws.map((w) => ({ ...w, wd: ctx.measureText(w.w.toUpperCase()).width }))] };
}
let HEAD = null;
function headline(script) {
  const D = script.decoder || {}, text = D.headline || String(script.title || '').replace(/#\w+/g, '').trim();
  HEAD ??= layout(markWords(tr(text), D.colors));
  const { size, sp, lines } = HEAD, y0 = DEC.winY / 2 + 30 - ((lines.length - 1) * size * 1.08) / 2;
  ctx.save(); ctx.font = `900 ${size}px Inter`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  lines.forEach((ln, i) => {
    let x = DEC.W / 2 - (ln.reduce((a, w) => a + w.wd, 0) + sp * (ln.length - 1)) / 2; const y = y0 + i * size * 1.08;
    for (const w of ln) { const s = w.w.toUpperCase(); ctx.lineWidth = size * 0.16; ctx.strokeStyle = INK; ctx.strokeText(s, x, y); ctx.fillStyle = w.c; ctx.fillText(s, x, y); x += w.wd + sp; }
  });
  ctx.restore();
}
/** the series bar: a yellow "EPISODE n" block and the series name */
function seriesBar(script) {
  const ep = script.episode, name = tr(script.decoder?.series || String(script.series || '').replace(/[-_]/g, ' ')).toUpperCase(), y = DEC.barY, h = DEC.barH;
  ctx.save(); ctx.fillStyle = 'rgba(8,10,14,0.92)'; ctx.fillRect(0, y, DEC.W, h); ctx.fillStyle = YELLOW; ctx.fillRect(0, y, DEC.W, 5);
  ctx.textBaseline = 'middle'; ctx.font = '900 38px Inter'; let x = 36;
  if (ep != null) { const lab = `EPISODE ${ep}`, w = ctx.measureText(lab).width + 36; ctx.fillStyle = YELLOW; ctx.beginPath(); ctx.roundRect(x, y + 17, w, h - 28, 10); ctx.fill(); ctx.fillStyle = INK; ctx.fillText(lab, x + 18, y + h / 2 + 3); x += w + 22; }
  ctx.fillStyle = '#FFFFFF'; ctx.font = '800 34px Inter'; ctx.fillText(name, x, y + h / 2 + 3, DEC.W - x - 36); ctx.restore();
}
/** the host's reaction for the line at t */
function host(t, script) {
  const i = lineAt(t), L = script.lines[i] || {}, lt = t - (T.lines[i]?.start ?? 0), mode = L.host ?? (L.beat && lt < 1.5 ? 'hands' : 'talk');
  if (mode === 'none') return;
  if (realHost()) {   // the realistic presenter (core/presenter3d.js), waist up on the series bar, turned toward the captions
    const k = mode === 'peek' ? ease(lt / 0.6) : 1, mood = ['point', 'shock', 'think', 'worry'].includes(mode) ? mode : undefined;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, DEC.W, DEC.barY); ctx.clip();
    drawPresenter(ctx, { x: mode === 'peek' ? lerp(-150, 175, k) : 175, y: DEC.barY, h: 330, t, mood, lt, side: 'right', hands: mode === 'hands', lean: mode === 'peek' ? -0.12 * k : 0 });
    ctx.restore(); return;
  }
  const s = 0.5, P = perform(t, ['point', 'shock', 'think', 'worry'].includes(mode) ? mode : undefined);
  let x = 200, y = 1530, tilt = 0;
  const o = { ...P.o };
  if (mode === 'hands') { const k = ease(lt / 0.25); Object.assign(o, { arm: lerpPose(P.o.arm || ARM.down, ARM.wave, k), armL: lerpPose(P.o.armL || ARM.down, ARM.wave, k), handR: 'open', handL: 'open', eyes: 'wide', brow: 1 }); y -= 10 * k; }
  if (mode === 'peek') { const k = ease(lt / 0.6); x = lerp(-140, 150, k); tilt = 0.16 * k; }   // leans in from the left edge
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, DEC.W, DEC.barY); ctx.clip();   // he stands behind the series bar, legs hidden
  ctx.translate(x + P.dx * s, y + P.dy * s); ctx.rotate(tilt); ctx.scale(1, P.breathe);
  man({ x: 0, y: 0, s, detail: true, blink: blinkAt(t), ...o, headTilt: (o.headTilt || 0) + tilt * 0.5 }); ctx.restore();
}
const lerpPose = (a, b, k) => ({ e: [lerp(a.e[0], b.e[0], k), lerp(a.e[1], b.e[1], k)], h: [lerp(a.h[0], b.h[0], k), lerp(a.h[1], b.h[1], k)] });
/** the channel watermark, small, in the window's bottom-right corner */
function watermark() {
  ctx.save(); ctx.globalAlpha = 0.7; ctx.font = '900 20px Inter'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6; const y = DEC.winY + DEC.winH - 30, w = ctx.measureText('PEEL THE STACK').width; mark(DEC.W - 28 - w - 24, y - 2, 13); ctx.fillText('PEEL THE STACK', DEC.W - 28, y); ctx.restore();
}

/** one decoder frame: gl is the rendered 3D picture (4:3 or 16:9), overlay(ctx) the shot's own 2D overlay in frame units */
export function drawDecoder({ t, gl, overlay, ai, aiTag, captions, drawCaption, linkBadge, script }) {
  const g = ctx.createLinearGradient(0, 0, 0, DEC.H); g.addColorStop(0, '#10141B'); g.addColorStop(1, '#07090D'); ctx.fillStyle = g; ctx.fillRect(0, 0, DEC.W, DEC.H);
  headline(script);
  ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(gl, 0, DEC.winY, DEC.W, DEC.winH); ctx.restore();   // the GL canvas holds the 16:9 picture at full resolution
  ctx.save(); ctx.beginPath(); ctx.rect(0, DEC.winY, DEC.W, DEC.winH); ctx.clip(); ctx.translate(0, DEC.winY); ctx.scale(DEC.W / FW, DEC.winH / 1080);
  if (overlay) { overlay(ctx); ctx.letterSpacing = '0px'; ctx.globalAlpha = 1; } ctx.restore();
  ctx.fillStyle = YELLOW; ctx.fillRect(0, DEC.winY - 4, DEC.W, 4); ctx.fillRect(0, DEC.winY + DEC.winH, DEC.W, 4);   // the window's frame lines
  if (ai) aiTag(ctx, 28, DEC.winY + DEC.winH - 22, 'left', 22);
  if (captions) {
    watermark(); host(t, script); seriesBar(script);
    ctx.save(); ctx.translate(80, 0); drawCaption(t); ctx.restore();   // centred on the space right of the host
    linkBadge(t, DEC.W / 2, DEC.winY - 44);
  }
}
