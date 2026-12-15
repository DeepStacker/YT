// 2D overlays for Tall Tale money stories (2026-11-24, "How it actually makes money" character Shorts): thought bubbles
// that show the money flow, price chips, a "story character" tag, a month calendar, a 100-dot grid, a phone
// notification stack, a subscribe button and the channel watermark. Drawn on the 2D canvas after blit(), so they sit
// over the 3D picture; every function is a pure function of its arguments (k = 0..1 appear progress), in any script
// (Hindi through the Inter family's Devanagari fallback). Keep them inside y 170..1200: captions sit at y 1340.
import { ctx, clamp, lerp, seg, eob, eo } from './lib.js';
import { mark } from './brand.js';
import { drawToon, INK } from './toon.js';

const font = (w, s) => `${w} ${s}px Inter`;

/** the channel mark and name, top-left under the player's back arrow (every frame, as in the other styles) */
export function watermark() {
  ctx.save(); ctx.globalAlpha = 0.62; ctx.translate(44, 150); ctx.scale(1.25, 1.25);
  ctx.font = font(900, 26); ctx.letterSpacing = '1px'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6; mark(22, -2, 17); ctx.fillStyle = '#FFFFFF'; ctx.fillText('PEEL THE STACK', 50, 0);
  ctx.restore(); ctx.letterSpacing = '0px';
}

/** outlined text: white fill, ink edge (the caption look), centred */
export function inkText(text, x, y, size, { fill = '#FFFFFF', edge = INK, weight = 900, align = 'center', maxW = 960 } = {}) {
  ctx.save(); ctx.font = font(weight, size); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const s = Math.min(1, maxW / ctx.measureText(text).width); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineWidth = size * 0.16; ctx.strokeStyle = edge; ctx.strokeText(text, 0, 0); ctx.fillStyle = fill; ctx.fillText(text, 0, 0); ctx.restore();
}

/** a rounded chip: { bg, fg, size }; pops in with k */
export function chip(text, x, y, k = 1, { bg = '#FFD43B', fg = INK, size = 54, rot = 0 } = {}) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const s = eob(clamp(k)); ctx.scale(s, s);
  ctx.font = font(900, size); const w = ctx.measureText(text).width + size * 0.9, h = size * 1.45;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 6, -h / 2 + 10, w, h, h / 2); ctx.fill();
  ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, size * 0.04); ctx.restore();
}

/** the small label that marks invented characters ("STORY CHARACTER" / "कहानी का किरदार"), under the watermark */
export function storyTag(text, k = 1) {
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.font = font(800, 30); const w = ctx.measureText(text).width + 36;
  ctx.fillStyle = 'rgba(20,18,40,0.72)'; ctx.beginPath(); ctx.roundRect(44, 196, w, 50, 25); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle'; ctx.fillText(text, 62, 222); ctx.restore();
}

/** a name card under a character: big name + one-line role */
export function nameCard(name, role, x, y, k = 1, col = '#FFD43B') {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); const s = eob(clamp(k)); ctx.scale(s, s);
  ctx.font = font(900, 70); const w = Math.max(ctx.measureText(name).width, 300) + 70;
  ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(-w / 2, -60, w, 112, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, 0, -6);
  if (role) { ctx.font = font(800, 34); const rw = ctx.measureText(role).width + 40; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(-rw / 2, 56, rw, 56, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.fillText(role, 0, 85); }
  ctx.restore();
}

/** a thought bubble (cloud) of size w x h centred at (x, y), with three trailing puffs down to (tx, ty).
 *  k: 0..1 grows it in; inner(w, h) draws the content around (0, 0) */
export function bubble(x, y, w, h, k, inner, { tx = x, ty = y + h, fill = '#FFFDF4' } = {}) {
  if (k <= 0) return;
  const s = eob(clamp(k));
  ctx.save();
  [0.25, 0.5, 0.75].forEach((f, i) => {   // the trail: small to large toward the bubble
    const a = seg(k, i * 0.12, i * 0.12 + 0.3); if (a <= 0) return;
    const px = lerp(tx, x, 0.25 + f * 0.6), py = lerp(ty, y + h * 0.45, 0.25 + f * 0.6), r = (10 + i * 8) * eob(a);
    ctx.fillStyle = fill; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.stroke();
  });
  ctx.translate(x, y); ctx.scale(s, s);
  const puffs = 12, rx = w / 2, ry = h / 2;
  const path = () => { ctx.beginPath(); for (let i = 0; i < puffs; i++) { const a = (i / puffs) * Math.PI * 2, b = ((i + 0.5) / puffs) * Math.PI * 2; ctx.arc(Math.cos(a) * rx * 0.86, Math.sin(a) * ry * 0.82, Math.min(rx, ry) * 0.36, b - Math.PI * 0.9, b + Math.PI * 0.2); } ctx.closePath(); };
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.save(); ctx.translate(8, 12); path(); ctx.fill(); ctx.restore();
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.95, ry * 0.92, 0, 0, 7); ctx.fill();
  path(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.86, ry * 0.8, 0, 0, 7); ctx.fill();
  if (inner) { ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.98, ry * 0.95, 0, 0, 7); ctx.clip(); inner(w, h); ctx.restore(); }
  ctx.restore();
}

/** a little cartoon person (the same drawing as the 3D cut-outs) at (x, feetY), height px */
export function toonAt(look, st, x, feetY, height) {
  ctx.save(); const s = height / 1000; ctx.translate(x - 256 * s, feetY - 1000 * s); ctx.scale(s, s); drawToon(ctx, look, st); ctx.restore();
}

/** a coin with a currency mark ('₹' / '$'), radius r; spin 0..1 squashes it like a flip */
export function coin(x, y, r, sym = '₹', { spin = 0, col = '#F2C230', text = null } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(0.08, Math.abs(Math.cos(spin * Math.PI))), 1);
  ctx.fillStyle = '#B8862F'; ctx.beginPath(); ctx.arc(0, r * 0.12, r, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, r * 0.1); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(31,28,51,0.35)'; ctx.lineWidth = Math.max(2, r * 0.05); ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, 7); ctx.stroke();
  ctx.fillStyle = INK; ctx.font = font(900, text ? r * 0.62 : r * 1.05); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text || sym, 0, r * 0.06);
  ctx.restore();
}

/** a banknote (green for $, pink-violet for ₹) */
export function note(x, y, w, rot = 0, sym = '$', label = '') {
  const h = w * 0.48, col = sym === '₹' ? '#D9A7C9' : '#9ED39A', dark = sym === '₹' ? '#8E4F7E' : '#4F8F55';
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 8); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20, 5); ctx.stroke();
  ctx.fillStyle = dark; ctx.font = font(900, h * 0.5); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label || sym, 0, 2); ctx.restore();
}

/** money raining down: n coins/notes falling through the frame over 0..1 (deterministic) */
export function moneyRain(k, sym = '$', n = 18, { notes = true } = {}) {
  if (k <= 0) return;
  for (let i = 0; i < n; i++) {
    const r = (Math.sin(i * 91.7) * 43758.5) % 1, r2 = Math.abs((Math.sin(i * 17.3) * 9123.1) % 1);
    const x = 80 + Math.abs(r) * 920, t0 = r2 * 0.4, y = lerp(-120, 1300, clamp((k - t0) / 0.6));
    if (k < t0) continue;
    if (notes && i % 3 === 0) note(x, y, 150, Math.sin(k * 9 + i) * 0.5, sym); else coin(x, y, 42, sym, { spin: k * 3 + i * 0.3 });
  }
}

/** a month calendar card (w wide) with day marks: checked = day numbers to tick; k shows ticks one by one */
export function calendar(x, y, w, checked, k = 1, { title = 'THIS MONTH', days = 30, tick = '#2FA84F', cross = [] } = {}) {
  const cols = 7, cw = w / cols, rows = Math.ceil(days / cols), h = 120 + rows * cw;
  ctx.save(); ctx.translate(x - w / 2, y - h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.roundRect(8, 12, w, h, 22); ctx.fill();
  ctx.fillStyle = '#FFFDF4'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(0, 0, w, h, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#D8343F'; ctx.beginPath(); ctx.roundRect(0, 0, w, 100, [22, 22, 0, 0]); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.font = font(900, 50); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(title, w / 2, 52);
  for (let d = 1; d <= days; d++) {
    const c = (d - 1) % cols, r = Math.floor((d - 1) / cols), cx = c * cw + cw / 2, cy = 110 + r * cw + cw / 2;
    ctx.fillStyle = '#9A94A8'; ctx.font = font(800, cw * 0.34); ctx.fillText(String(d), cx, cy);
    const i = checked.indexOf(d);
    if (i >= 0) { const a = clamp(k * checked.length - i); if (a > 0) { ctx.save(); ctx.translate(cx, cy); ctx.scale(eob(a), eob(a)); ctx.strokeStyle = tick; ctx.lineWidth = cw * 0.13; ctx.beginPath(); ctx.moveTo(-cw * 0.28, 0); ctx.lineTo(-cw * 0.06, cw * 0.22); ctx.lineTo(cw * 0.3, -cw * 0.25); ctx.stroke(); ctx.restore(); } }
    if (cross.includes(d)) { ctx.strokeStyle = 'rgba(216,52,63,0.8)'; ctx.lineWidth = cw * 0.08; ctx.beginPath(); ctx.moveTo(cx - cw * 0.25, cy - cw * 0.25); ctx.lineTo(cx + cw * 0.25, cy + cw * 0.25); ctx.moveTo(cx + cw * 0.25, cy - cw * 0.25); ctx.lineTo(cx - cw * 0.25, cy + cw * 0.25); ctx.stroke(); }
  }
  ctx.restore();
}

/** a 10 x 10 grid of people dots; the last `off` of them turn grey (k: 0..1 how far the turning has gone) */
export function dotGrid(x, y, size, off, k = 1, { on = '#2FA84F', gone = '#B9B4C4', label = '' } = {}) {
  const step = size / 10, r = step * 0.36;
  ctx.save(); ctx.translate(x - size / 2, y - size / 2);
  ctx.fillStyle = 'rgba(255,253,244,0.94)'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-30, -30, size + 60, size + (label ? 130 : 60), 26); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 100; i++) {
    const c = i % 10, rr = Math.floor(i / 10), cx = c * step + step / 2, cy = rr * step + step / 2, isOff = i >= 100 - off && k > (i - (100 - off)) / off;
    ctx.fillStyle = isOff ? gone : on; ctx.beginPath(); ctx.arc(cx, cy - r * 0.35, r * 0.55, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.roundRect(cx - r * 0.75, cy + r * 0.15, r * 1.5, r * 0.9, r * 0.4); ctx.fill();
  }
  if (label) { ctx.fillStyle = INK; ctx.font = font(900, 46); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, size / 2, size + 50); }
  ctx.restore();
}

/** a phone with stacked notifications sliding in (items: [{ title, amount }]); k reveals them one by one */
export function phone(x, y, h, items, k = 1, { bg = '#1E2238' } = {}) {
  const w = h * 0.5;
  ctx.save(); ctx.translate(x - w / 2, y - h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.roundRect(10, 14, w, h, 46); ctx.fill();
  ctx.fillStyle = '#2A2638'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(0, 0, w, h, 46); ctx.fill(); ctx.stroke();
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(16, 16, w - 32, h - 32, 34); ctx.fill();
  ctx.fillStyle = '#0B0B10'; ctx.beginPath(); ctx.roundRect(w / 2 - 50, 28, 100, 26, 13); ctx.fill();
  const n = items.length;
  items.forEach((it, i) => {
    const a = clamp(k * n - i); if (a <= 0) return;
    const yy = 90 + i * 118, xo = (1 - eo(a)) * w;
    ctx.save(); ctx.translate(xo, 0); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.beginPath(); ctx.roundRect(30, yy, w - 60, 100, 22); ctx.fill();
    ctx.fillStyle = '#2FA84F'; ctx.beginPath(); ctx.roundRect(46, yy + 22, 56, 56, 14); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = font(900, 38); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 74, yy + 52);
    ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.font = font(800, 27); ctx.fillText(it.title, 118, yy + 34, w - 170);
    ctx.font = font(900, 36); ctx.fillStyle = '#2FA84F'; ctx.fillText(it.amount, 118, yy + 72);
    ctx.restore();
  });
  ctx.restore();
}

/** a red subscribe button with a bell; press 0..1 dims it to "SUBSCRIBED" */
export function subscribe(x, y, k = 1, press = 0, { label = 'SUBSCRIBE', done = 'SUBSCRIBED' } = {}) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); const s = eob(clamp(k)) * (1 - 0.08 * Math.sin(clamp(press) * Math.PI)); ctx.scale(s, s);
  const on = press < 0.5, txt = on ? label : done; ctx.font = font(900, 60); const w = ctx.measureText(txt).width + 120;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 8, -48 + 12, w, 96, 48); ctx.fill();
  ctx.fillStyle = on ? '#E5202E' : '#5C5870'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-w / 2, -48, w, 96, 48); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 3);
  ctx.restore();
}

/** rain streaks over the frame (amount 0..1), a pure function of t */
export function rain(t, amount = 1) {
  if (amount <= 0) return;
  ctx.save(); ctx.globalAlpha = 0.55 * amount; ctx.strokeStyle = '#DCE8F5'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 220 * amount; i++) {
    const r1 = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1), r2 = Math.abs((Math.sin(i * 78.233) * 12345.678) % 1);
    const x = r1 * 1180 - 50, y = ((r2 * 1920 + t * 1900 * (0.8 + r1 * 0.4)) % 2100) - 100;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14, y + 70); ctx.stroke();
  }
  ctx.restore();
}

/** a full-screen colour flash or darkening (0..1) */
export function wash(col, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = clamp(a); ctx.fillStyle = col; ctx.fillRect(0, 0, 1080, 1920); ctx.restore(); }
