// Channel art, drawn with the Inside Out kit so it matches the videos (this file replaces the engine's main.js here).
//   node SKILL/tools/capture.mjs frames art "0,1"   → art/t0.00.jpg = icon (800x800), art/t1.00.jpg = banner (2560x1440)
// Text comes from script.json "brand". YouTube shows only the banner's centre 1546x423 on every device: keep the
// name, tagline and host inside it; the rest is decoration.
import { setCtx, ctx, C, rr } from './core/lib.js';
import * as K from './core/kit.js';
import * as X from './core/tech.js';

const cv = document.getElementById('cv'); setCtx(cv.getContext('2d'));
const NAVY = '#0E1A2B', BARS = ['#3A7BD5', '#3FA45B', '#E39B3B', C.red, '#8C6BC9'];
const OP = (window.OP = { ready: false });

function icon() {   // the host on brand yellow, with one corner of the "stack" peeling up behind him
  cv.width = cv.height = 800; ctx.fillStyle = C.yellow; ctx.fillRect(0, 0, 800, 800);
  BARS.forEach((b, i) => { rr(-60, 470 + i * 70, 920, 56, 20); ctx.fillStyle = b; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1; });
  K.man({ x: 400, y: 720, s: 1.32, mouth: 'grin', brow: 0.6 });
}
function banner(B) {
  cv.width = 2560; cv.height = 1440; ctx.fillStyle = NAVY; ctx.fillRect(0, 0, 2560, 1440);
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 40; y < 1440; y += 80) for (let x = 40; x < 2560; x += 80) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
  for (const [x0, dir] of [[-200, 1], [2760, -1]]) BARS.forEach((b, i) => { const w = 620 - i * 60; rr(dir > 0 ? x0 : x0 - w, 250 + i * 190, w, 130, 40); ctx.fillStyle = b; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1; });
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '900 132px Inter';
  ctx.fillStyle = '#FFFFFF'; ctx.fillText(B.name[0], 560, 640); const w0 = ctx.measureText(B.name[0] + ' ').width;
  ctx.fillStyle = C.yellow; ctx.fillText(B.name[1], 560 + w0, 640);
  ctx.font = '800 54px Inter'; ctx.fillStyle = '#C9D3E3'; ctx.fillText(B.tagline, 564, 780);
  ctx.save(); ctx.beginPath(); ctx.rect(1700, 500, 420, 440); ctx.clip(); K.man({ x: 1880, y: 930, s: 0.62, arm: K.ARM.point, finger: -0.2, mouth: 'grin', brow: 0.6 }); ctx.restore();
}

(async () => {
  try {
    await document.fonts.load('900 100px Inter'); await document.fonts.load('800 100px Inter');
    const B = (await (await fetch('script.json', { cache: 'no-store' })).json()).brand;
    OP.duration = () => 2; OP.shots = () => []; OP.captions = () => []; OP.cues = () => [];
    OP.frame = (t) => { ctx.setTransform(1, 0, 0, 1, 0, 0); if (t < 0.5) icon(); else banner(B); return cv.toDataURL('image/jpeg', 0.95); };
    OP.ready = true;
  } catch (e) { OP.bootError = String(e && e.stack || e); }
})();
