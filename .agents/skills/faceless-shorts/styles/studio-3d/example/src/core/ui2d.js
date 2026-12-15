// 2D interface pieces drawn over the 3D picture (screen pixels): rounded cards, text, pill chips. Shared by the
// one-timeline videos (map-to-street look), which key each piece to its spoken word.
export function card(ctx, x, y, w, h, r, fill, shadow = true) { ctx.save(); if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8; } ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.restore(); }
export function text(ctx, s, x, y, font, color, align = 'left') { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y); }
/** a pill with white text centred on (x, y), faded by a */
export function chip(ctx, x, y, s, color, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.font = '800 34px Inter'; const w = ctx.measureText(s).width + 36; card(ctx, x - w / 2, y - 30, w, 56, 28, color); text(ctx, s, x, y + 10, '800 34px Inter', '#FFFFFF', 'center'); ctx.restore(); }
/** the red Subscribe button and the series name under it, popping in with s (0..1) */
export function subscribe(ctx, s, series, y = 520) {
  if (s <= 0) return; ctx.save(); ctx.globalAlpha = s; ctx.translate(540, y); ctx.scale(0.85 + 0.15 * s, 0.85 + 0.15 * s);
  card(ctx, -260, -70, 520, 140, 70, '#E62117'); text(ctx, 'SUBSCRIBE', 0, 24, '900 64px Inter', '#FFFFFF', 'center'); ctx.restore();
  ctx.globalAlpha = s; text(ctx, series, 540, y + 160, '900 52px Inter', '#FFFFFF', 'center'); ctx.globalAlpha = 1;
}

// One-world Shorts (2026-11-30; first written inline in the igloo Short, moved here for the tunnel Short): one part label
// at a time, pinned to the 3D part it names, and a real photo or engraving card. Screen pixels, 1080 wide.
const clamp01 = (v) => Math.max(0, Math.min(1, v)), ease = (k) => { k = clamp01(k); return k * k * (3 - 2 * k); };
/** a rounded label pill centred on (x, y), popping in with k (0..1); yellow pills take dark text */
export function pill(ctx, s, x, y, color, k, size = 64) {
  if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = clamp01(k * 1.5); ctx.translate(x, y); const sc = 0.75 + 0.25 * ease(k) + 0.08 * Math.sin(clamp01(k) * Math.PI); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px Inter`; ctx.letterSpacing = '1px'; const w = ctx.measureText(s).width + size * 1.0, h = size * 1.5;
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.fillStyle = /^#FF(D|E|F)/i.test(color) ? '#121418' : '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, size * 0.04); ctx.restore(); ctx.letterSpacing = '0px';
}
/** a part's name: a pill above the part's screen point p ([x, y] from world.js toScreen, or null when behind the camera),
 *  with a leader line down to it; k 0..1. clampY keeps the pill clear of the caption zone. */
export function partLabel(ctx, p, s, color, k, { dy = -170, clampY = [230, 1120], W = 1080 } = {}) {
  if (!p || k <= 0.01) return; ctx.save(); ctx.font = '900 64px Inter'; const half = (ctx.measureText(s).width + 64) / 2 + 24; ctx.restore();   // keep the whole pill on screen
  const x = Math.max(Math.min(W / 2, half), Math.min(W - Math.min(W / 2, half), p[0])), y = Math.max(clampY[0], Math.min(clampY[1], p[1] + dy)), e = ease(k);
  ctx.save(); ctx.globalAlpha = clamp01(k * 1.5); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(x, y + 40); ctx.lineTo(x + (p[0] - x) * e, y + 40 + (p[1] - 12 - y - 40) * e); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(p[0], p[1] - 6, 11 * ease((k - 0.5) * 2), 0, 7); ctx.fill(); ctx.restore();
  pill(ctx, s, x, y, color, k);
}
/** a real photo or engraving on a paper card with its caption and credit line; im: a loaded Image, k: 0..1 in, pan:
 *  0..1 slow drift across the picture */
export function photoCard(ctx, im, k, pan, cap, note, { y0 = 250, w = 940, h = 640, W = 1080 } = {}) {
  if (!im || k <= 0.01) return; const x = (W - w) / 2, y = y0 + (1 - ease(k)) * 120; ctx.save(); ctx.globalAlpha = clamp01(k * 1.3);
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 40; ctx.fillStyle = '#F7F3EA'; ctx.beginPath(); ctx.roundRect(x, y, w, h + 150, 26); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 20, y + 20, w - 40, h - 20, 14); ctx.clip(); const s = Math.max((w - 40) / im.width, (h - 20) / im.height) * (1.08 + pan * 0.2), iw = im.width * s, ih = im.height * s;
  ctx.drawImage(im, x + w / 2 - iw / 2 + (0.5 - pan) * (iw - w + 40) * 0.5, y + 10 + h / 2 - ih / 2, iw, ih); ctx.restore();
  ctx.fillStyle = '#121418'; ctx.font = '800 38px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(cap, W / 2, y + h + 62, w - 60); ctx.font = '600 25px Inter'; ctx.fillStyle = '#5F6368'; ctx.fillText(note || '', W / 2, y + h + 108, w - 60); ctx.restore();
}
