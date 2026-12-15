// Channel art, drawn with the Inside Out kit so it matches the videos (this file replaces the engine's main.js here).
//   node SKILL/tools/capture.mjs frames art "0,1"   → art/t0.00.jpg = icon (800x800), art/t1.00.jpg = banner (2560x1440)
// Text comes from script.json "brand". YouTube shows only the banner's centre 1546x423 on every device: keep the
// name, tagline and mark inside it; the rest is decoration.
// Why the mark (2026-11-20): the owner found the old cartoon-face icon and empty banner unfit for a tech/money channel.
// The mark says the name: three layers, the top one peeling back to show the layer underneath. It has no text and few
// shapes, so it still reads as a 48 px circle next to a video title.
import { setCtx, ctx, C } from './core/lib.js';
import { mark } from './core/brand.js';

const cv = document.getElementById('cv'); setCtx(cv.getContext('2d'));
const NAVY = '#0B1524', NAVY2 = '#16263D', YELLOW = '#FFD23F';
const OP = (window.OP = { ready: false });

function backdrop(w, h, gx, gy, r) {
  const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, NAVY2); g.addColorStop(1, NAVY);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

function icon() {   // YouTube crops to a circle: the mark stays well inside radius ~330
  cv.width = cv.height = 800; backdrop(800, 800, 400, 380, 560);
  mark(400, 405, 268);
}
function banner(B) {
  cv.width = 2560; cv.height = 1440; backdrop(2560, 1440, 1280, 720, 1500);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 2;   // a faint isometric grid: the "stack" world, kept quiet
  for (let x = -1440; x < 2560 + 1440; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 1440 * 2, 1440); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, 1440); ctx.lineTo(x + 1440 * 2, 0); ctx.stroke(); }
  // safe area: x 507-2053, y 508-931. The name and tagline shrink to fit it: at a fixed 150 px the name ran to x 2259
  // and phones cut "STACK" and the tagline end (seen in art/banner-safe-area-preview.jpg, fixed 2026-11-23)
  mark(680, 735, 160);
  const x0 = 890, room = 2033 - x0; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const fit = (weight, px, text) => { ctx.font = `${weight} ${px}px Inter`; const w = ctx.measureText(text).width; if (w > room) ctx.font = `${weight} ${Math.floor(px * room / w)}px Inter`; };
  fit(900, 150, `${B.name[0]} ${B.name[1]}`); ctx.fillStyle = '#FFFFFF'; ctx.fillText(B.name[0], x0, 720);
  const w0 = ctx.measureText(B.name[0] + ' ').width; ctx.fillStyle = YELLOW; ctx.fillText(B.name[1], x0 + w0, 720);
  fit(800, 58, B.tagline); ctx.fillStyle = '#C9D3E3'; ctx.fillText(B.tagline, x0 + 4, 806);
  let x = x0 + 4; ctx.font = '900 38px Inter';   // topic chips
  for (const [label, bg, fg] of B.topics) {
    const w = ctx.measureText(label).width + 56; ctx.beginPath(); ctx.roundRect(x, 846, w, 64, 32); ctx.fillStyle = bg; ctx.fill();
    ctx.fillStyle = fg; ctx.fillText(label, x + 28, 891); x += w + 22;
  }
}

(async () => {
  try {
    await document.fonts.load('900 100px Inter'); await document.fonts.load('800 100px Inter');
    await document.fonts.load('900 100px Inter', 'हिंदी'); await document.fonts.load('800 100px Inter', 'हिंदी');   // the Devanagari face (Hindi channel)
    // ?brand=hi draws script.json "brand_hi" (the Hindi channel's art, 2026-11-23); default "brand"
    const key = new URLSearchParams(location.search).get('brand'), S = await (await fetch('script.json', { cache: 'no-store' })).json();
    const B = S[key ? `brand_${key}` : 'brand'];
    OP.duration = () => 2; OP.shots = () => []; OP.captions = () => []; OP.cues = () => [];
    OP.frame = (t) => { ctx.setTransform(1, 0, 0, 1, 0, 0); if (t < 0.5) icon(); else banner(B); return cv.toDataURL('image/jpeg', 0.95); };
    OP.ready = true;
  } catch (e) { OP.bootError = String(e && e.stack || e); }
})();
