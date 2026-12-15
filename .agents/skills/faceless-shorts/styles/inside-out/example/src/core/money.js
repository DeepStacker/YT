// Money-explainer scenes (first made for videos/gas-stations and videos/costco, 2026-11-19): illustrated animations that
// show a business mechanism happening, not just a number on a card. A video opts in with `import './core/money.js'` in
// its src/shots.js (after scripted.js), then uses the types in script.json like any scene. All drawn in the portrait
// stage; the wide layout shows y 170..1250, so everything stays between y 230 and 1220. Every scene is a pure function
// of time (c.lt), so frames render in any order.
//   pump      a fuel pump fills a car; the display counts to the total, then what the station keeps pops up
//             { total: 50, gallons: 15, keep: { text, on }, kicker }
//   split     a bill at the top pays out into labelled jars, coins flying to each on its word
//             { top: '$50', items: [{ label, text, on, color }], kicker }
//   swipe     a card taps a terminal; a coin is skimmed off to the bank on every tap after `feeOn`;
//             tag = `fee` + `per` (e.g. "8¢" + " A GALLON"; with no `fee` it shows "8¢ A GALLON")
//             { fee: '8¢', bank: 'BANKS + CARD NETWORKS', tapOn, feeOn, kicker }
//   shrink    a column of coins (one coin = one unit) loses chunks to named costs until what's left remains
//             { start: 35, end: 13, unit: '¢', cuts: [{ label, on, n }], endOn, kicker }
//   store     a car pulls up, the driver walks in, and the items that make the money light up with profit coins
//             { items: [{ icon: coffee | drink | snacks | pizza | hotdog | chicken | plane, label, on }], kicker }
//   loop      nodes on a circle joined by arrows, a dot running round once all are shown { nodes: [{ label, on }], centre, kicker }
//   gate      a members-only warehouse: shoppers queue, show a card, get a tick; the fee box fills
//             { sign, counter: { from, to, label }, fee, kicker }
//   hotdog    a hot dog and drink (or any `icon`) with a fixed price tag while a calendar runs through the years { price, from, to, icon, on, kicker }
//   timeline  dated events popping along a line { events: [{ year, label, on }], kicker }
//   chart     oil vs pump price drawn over time: up fast (rocket), down slowly (feather), the gap shaded { kicker, upOn, downOn }
//   grid100   100 coins (one dollar in cents), n of them lit: "2 of every 100" { n, label, on, color, kicker }
//   card      a membership card flips in, with price chips { title, chips: [{ text, on, color }], kicker }
import { ctx, C, VIEW, SCREEN, clamp, lerp, seg, eo, eio, eob, rr, circle, TAU } from './lib.js';
import { SCENES, tech, soon, PHOTOS } from './scripted.js';
import { tr } from './timing.js';
import * as K from './kit.js';

// The palette and drawing helpers below are exported for objects.js (the objects library), so both files share one look.
export const INK = C.ink, GOLD = '#F5B82E', GOLD2 = '#C98A12', GREEN = '#3FA45B', BLUE = '#3A7BD5', RED = C.red, WHITE = '#FFFFFF', GREY = '#9AA0AA', CREAM = '#FFFDF8';
export const COLS = { red: RED, ok: GREEN, green: GREEN, blue: BLUE, yellow: C.yellow, grey: GREY, ink: INK, purple: '#8C6BC9', orange: '#E39B3B' };

export function text(s, x, y, size, color = INK, align = 'center', weight = 900, maxW = 0) {
  ctx.font = `${weight} ${size}px Inter`; if (maxW) { const w = ctx.measureText(s).width; if (w > maxW) { size *= maxW / w; ctx.font = `${weight} ${size}px Inter`; } }
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
export function box(x, y, w, h, r, fill, lw = 7, stroke = INK) { rr(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } }
export function shadowBox(x, y, w, h, r, fill, lw = 7) { rr(x + 8, y + 12, w, h, r); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fill(); box(x, y, w, h, r, fill, lw); }
export function coin(x, y, r, label = '$', k = 1) {
  if (k <= 0) return; const s = eob(clamp(k));
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); circle(0, 4, r, GOLD2); circle(0, 0, r, GOLD); ctx.lineWidth = Math.max(3, r * 0.14); ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, TAU); ctx.strokeStyle = GOLD2; ctx.lineWidth = Math.max(2, r * 0.08); ctx.stroke();
  if (label) text(label, 0, 2, r * 1.0, INK); ctx.restore();
}
/** a point along a curved throw from a to b (u 0..1), arcing up by `lift` */
export function fly(x0, y0, x1, y1, u, lift = 220) { const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - lift; return [lerp(lerp(x0, mx, u), lerp(mx, x1, u), u), lerp(lerp(y0, my, u), lerp(my, y1, u), u)]; }
export function tag(s, x, y, size, bg, k = 1, maxW = 940) {   // a pill, shrunk and nudged so it always stays inside the frame
  if (k <= 0) return; ctx.font = `900 ${size}px Inter`; let w = ctx.measureText(s).width + size * 1.3; if (w > maxW) { size *= maxW / w; w = maxW; }
  x = clamp(x, 70 + w / 2, 1010 - w / 2); K.pill(s, x, y, size, bg, bg === C.yellow ? INK : WHITE, eob(clamp(k)));
}
export function kicker(p) { if (p.kicker) tag(tr(p.kicker), 540, 262, 42, INK, 1); }
export function person(x, y, s, col = BLUE, walk = 0) {   // a simple flat shopper: head, body, swinging legs
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
  const sw = Math.sin(walk) * 0.5; ctx.strokeStyle = INK; ctx.lineWidth = 16;
  [[sw, -1], [-sw, 1]].forEach(([a]) => { ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(Math.sin(a) * 40, 30); ctx.stroke(); });
  rr(-34, -140, 68, 110, 30); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 6; ctx.stroke(); circle(0, -172, 30, C.skin); ctx.beginPath(); ctx.arc(0, -172, 30, 0, TAU); ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
}
export function car(x, y, s, col = BLUE) {   // side view, facing left
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(-190, -70, 380, 90, 34); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-110, -70); ctx.lineTo(-70, -135); ctx.lineTo(80, -135); ctx.lineTo(130, -70); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-90, -76); ctx.lineTo(-62, -122); ctx.lineTo(0, -122); ctx.lineTo(0, -76); ctx.closePath(); ctx.fillStyle = '#CFE6F5'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(14, -76); ctx.lineTo(14, -122); ctx.lineTo(72, -122); ctx.lineTo(108, -76); ctx.closePath(); ctx.fill();
  [-110, 110].forEach((wx) => { circle(wx, 22, 42, INK); circle(wx, 22, 18, '#C9CDD4'); }); ctx.restore();
}

// ─────────────────────────────── pump ───────────────────────────────
SCENES.pump = (p, c) => {
  tech(); kicker(p);
  const ka = p.keep ? c.at(p.keep.on) : c.d, u = eio(seg(c.lt, 0.15, Math.max(0.6, ka - 0.15)));
  car(lerp(1300, 760, eo(seg(c.lt, 0, 0.5))), 1080, 1, '#E39B3B');
  // hose from the pump to the car's filler
  ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(520, 760); ctx.bezierCurveTo(640, 1000, 560, 1110, 640, 990); ctx.stroke();
  shadowBox(150, 380, 380, 760, 40, RED); box(185, 420, 310, 230, 22, '#14161B', 0);
  text('$' + (p.total * u).toFixed(2), 340, 495, 70, '#7CF29A', 'center', 900, 280); text((p.gallons * u).toFixed(3) + ' GAL', 340, 590, 44, '#7CF29A', 'center', 800, 280);
  box(220, 700, 240, 70, 16, WHITE, 5); text('REGULAR', 340, 736, 34, INK); box(220, 800, 240, 300, 20, '#B5202E', 0);
  for (let i = 0; i < 3; i++) circle(280 + i * 60, 880, 18, i === 0 ? C.yellow : '#7A141F');
  if (c.lt > 0.15 && c.lt < ka) for (let i = 0; i < 3; i++) { const v = (c.lt * 2.2 + i / 3) % 1; circle(lerp(560, 640, v), lerp(820, 990, v), 8, '#F5B82E'); }
  if (p.keep && c.lt > ka - 0.1) { const k = seg(c.lt, ka - 0.1, ka + 0.3); coin(800, 560, 70, '$', k); tag(tr('STATION KEEPS ' + p.keep.text), 600, 1175, 58, RED, k); }
};

// ─────────────────────────────── split ───────────────────────────────
SCENES.split = (p, c) => {
  tech(); kicker(p); const n = p.items.length, gap = 900 / n, x0 = 90 + gap / 2;
  ctx.save(); const bk = eob(c.k(undefined, 0.35)); ctx.translate(540, 410); ctx.scale(bk, bk); shadowBox(-230, -95, 460, 190, 22, '#5DBB7A');
  box(-200, -68, 400, 136, 14, '#7FD39A', 4); text(tr(p.top || '$1'), 0, 4, 96, INK); ctx.restore();
  p.items.forEach((it, i) => {
    const x = x0 + i * gap, a = i ? c.at(it.on) : soon(c, it.on), k = seg(c.lt, a, a + 0.6), colr = COLS[it.color] || (i === n - 1 ? RED : BLUE), jw = Math.min(170, gap - 40);
    ctx.globalAlpha = 0.35 + 0.65 * clamp(k * 3); box(x - jw / 2, 860, jw, 230, 26, CREAM); ctx.globalAlpha = 1;
    if (k > 0) { rr(x - jw / 2 + 10, 1080 - 200 * eo(k), jw - 20, 200 * eo(k), 18); ctx.fillStyle = colr; ctx.fill(); }
    for (let j = 0; j < 3; j++) { const v = seg(c.lt, a + j * 0.12, a + j * 0.12 + 0.45); if (v > 0 && v < 1) { const [fx, fy] = fly(540, 470, x, 900, eio(v), 120); coin(fx, fy, 30, '', 1); } }
    text(tr(it.label), x, 1150, 38, isFinite(k) && k > 0 ? INK : '#6B7480', 'center', 900, gap - 16);
    if (it.text && k > 0.5) tag(tr(it.text), x, 815, 40, colr, seg(c.lt, a + 0.3, a + 0.6));
  });
};

// ─────────────────────────────── swipe ───────────────────────────────
function bank(x, y, s, k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(s * eob(clamp(k)), s * eob(clamp(k)));
  ctx.beginPath(); ctx.moveTo(-170, -110); ctx.lineTo(0, -200); ctx.lineTo(170, -110); ctx.closePath(); ctx.fillStyle = '#E9E4D8'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
  box(-170, -110, 340, 30, 6, '#E9E4D8'); for (let i = 0; i < 4; i++) box(-140 + i * 80, -70, 40, 180, 6, WHITE, 6); box(-190, 110, 380, 40, 8, '#E9E4D8'); text('$', 0, -145, 60, INK); ctx.restore();
}
SCENES.swipe = (p, c) => {
  tech(); kicker(p); const tap = soon(c, p.tapOn, 0.5), fee = p.feeOn ? c.at(p.feeOn) : tap + 0.6;
  shadowBox(230, 560, 300, 460, 36, '#2C3440'); box(260, 600, 240, 150, 16, '#7CF29A', 0); text('TAP', 380, 676, 52, INK);
  for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) box(282 + q * 70, 790 + r * 62, 56, 44, 10, '#56606E', 0);
  const cyc = c.lt > tap ? (c.lt - tap) % 1.6 : 0, cardIn = c.lt < tap ? eo(seg(c.lt, 0, tap)) : 1, bob = c.lt > tap ? Math.sin(cyc / 1.6 * TAU) * 0.5 + 0.5 : 0;
  ctx.save(); ctx.translate(lerp(-200, 420, cardIn) - bob * 120, lerp(1100, 560, cardIn) + bob * 60); ctx.rotate(-0.25);
  shadowBox(-160, -100, 320, 200, 22, BLUE); box(-120, -40, 70, 54, 10, C.yellow, 4); text('•••• 4021', 20, 60, 34, WHITE, 'center', 800); ctx.restore();
  if (c.lt > tap) for (let i = 0; i < 2; i++) { const v = seg(cyc, 0.05 + i * 0.12, 0.6 + i * 0.12); if (v > 0 && v < 1) { ctx.beginPath(); ctx.arc(380, 560, 60 + v * 140, -2.6, -0.5); ctx.strokeStyle = `rgba(26,26,30,${1 - v})`; ctx.lineWidth = 10; ctx.stroke(); } }
  bank(800, 560, 0.95, seg(c.lt, 0, 0.4)); tag(tr(p.bank || 'THE BANKS'), 800, 760, 36, INK);   // a pill: plain ink text vanished on dark backgrounds
  if (c.lt > fee) { for (let j = 0; j < 3; j++) { const v = ((c.lt - fee) * 0.9 + j / 3) % 1; const [fx, fy] = fly(420, 640, 800, 520, eio(v), 160); coin(fx, fy, 32, '¢', 1); }
    tag(tr((p.fee || '8¢') + (p.per ?? (p.fee ? '' : ' A GALLON'))), 760, 1120, 64, RED, seg(c.lt, fee, fee + 0.3)); }
};

// ─────────────────────────────── shrink ───────────────────────────────
SCENES.shrink = (p, c) => {
  tech(); kicker(p); const start = p.start, unit = p.unit || '¢', cuts = p.cuts || [], cw = 150, ch = 18, base = 1150, cx = 300;
  let gone = 0; const flying = [];
  cuts.forEach((ct, i) => { const a = c.at(ct.on), k = seg(c.lt, a, a + 0.5); if (k > 0) { flying.push({ ct, i, k, from: gone }); gone += ct.n * eo(k); } });
  const left = start - gone;
  for (let i = 0; i < Math.round(left); i++) { const y = base - i * ch; rr(cx - cw / 2, y - ch, cw, ch, 9); ctx.fillStyle = i % 2 ? GOLD : '#F0AA1E'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = GOLD2; ctx.stroke(); }
  const endK = p.endOn ? seg(c.lt, c.at(p.endOn), c.at(p.endOn) + 0.3) : 0;
  tag(endK > 0 ? `${p.end}${unit} LEFT` : gone > 0.01 ? 'WHAT\'S LEFT' : `${start}${unit}`, cx, base - Math.round(left) * ch - 60, endK > 0 ? 70 : 60, endK > 0 ? RED : INK, 1);
  flying.forEach(({ ct, i, k, from }) => {
    const ly = 380 + i * 150, top = base - (start - from) * ch;
    if (k < 1) for (let j = 0; j < 3; j++) { const v = clamp(k * 1.4 - j * 0.15); if (v > 0 && v < 1) { const [fx, fy] = fly(cx, top + j * ch, 700, ly, eio(v), 80); coin(fx, fy, 24, '', 1); } }
    shadowBox(560, ly - 55, 440, 110, 30, CREAM); text('−  ' + tr(ct.label), 590, ly + 2, 46, RED, 'left', 900, 390);
  });
};

// ─────────────────────────────── store ───────────────────────────────
function icon(kind, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = 6; ctx.strokeStyle = INK;
  if (kind === 'coffee') { ctx.beginPath(); ctx.moveTo(-50, -50); ctx.lineTo(50, -50); ctx.lineTo(38, 70); ctx.lineTo(-38, 70); ctx.closePath(); ctx.fillStyle = WHITE; ctx.fill(); ctx.stroke(); box(-58, -72, 116, 26, 8, '#6B4A2E', 6); box(-44, 0, 88, 34, 6, '#C7894E', 0);
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 22, -90); ctx.quadraticCurveTo(i * 22 + 14, -110, i * 22, -130); ctx.strokeStyle = 'rgba(26,26,30,0.4)'; ctx.stroke(); } }
  else if (kind === 'drink') { ctx.beginPath(); ctx.moveTo(-48, -60); ctx.lineTo(48, -60); ctx.lineTo(36, 74); ctx.lineTo(-36, 74); ctx.closePath(); ctx.fillStyle = RED; ctx.fill(); ctx.stroke(); box(-56, -78, 112, 22, 8, WHITE, 6);
    ctx.beginPath(); ctx.moveTo(10, -78); ctx.lineTo(30, -140); ctx.lineWidth = 10; ctx.stroke(); text('XL', 0, 10, 44, WHITE); }
  else if (kind === 'snacks') { ctx.beginPath(); ctx.moveTo(-56, -70); ctx.lineTo(56, -70); ctx.lineTo(48, 74); ctx.lineTo(-48, 74); ctx.closePath(); ctx.fillStyle = C.yellow; ctx.fill(); ctx.stroke();
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-56 + i * 22, -70); ctx.lineTo(-45 + i * 22, -84); ctx.lineTo(-34 + i * 22, -70); ctx.stroke(); } ell0(0, 4, 30, 22, '#E39B3B'); }
  else if (kind === 'pizza') { ctx.beginPath(); ctx.moveTo(-70, -60); ctx.quadraticCurveTo(0, -95, 70, -60); ctx.lineTo(0, 80); ctx.closePath(); ctx.fillStyle = '#F2C14E'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-70, -60); ctx.quadraticCurveTo(0, -95, 70, -60); ctx.lineWidth = 20; ctx.strokeStyle = '#C98A3E'; ctx.stroke(); [[-22, -30], [20, -36], [0, 10]].forEach(([a, b]) => circle(a, b, 14, RED)); }
  else if (kind === 'hotdog') hotdogIcon(0, 0, 0.55);
  else if (kind === 'plane') { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.ellipse(0, 0, 110, 26, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(-50, -90); ctx.lineTo(-20, -90); ctx.lineTo(40, -10); ctx.closePath(); ctx.fillStyle = BLUE; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, 10); ctx.lineTo(-50, 90); ctx.lineTo(-20, 90); ctx.lineTo(40, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-95, -8); ctx.lineTo(-120, -55); ctx.lineTo(-100, -55); ctx.lineTo(-75, -8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'chicken') { ctx.beginPath(); ctx.ellipse(0, 10, 90, 64, 0, 0, TAU); ctx.fillStyle = '#C98A3E'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(-20, -6, 50, 30, -0.3, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
    [[-70, 50], [70, 50]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a * 1.4, b + 40); ctx.lineWidth = 16; ctx.strokeStyle = '#C98A3E'; ctx.stroke(); circle(a * 1.45, b + 44, 14, WHITE); ctx.strokeStyle = INK; ctx.lineWidth = 6; }); }
  ctx.restore();
}
function ell0(x, y, rx, ry, fill) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
SCENES.store = (p, c) => {
  tech(); kicker(p);
  // forecourt: canopy over a pump on the left, the shop on the right
  shadowBox(120, 330, 380, 50, 14, RED); box(170, 380, 26, 230, 0, '#C9CDD4', 5); box(420, 380, 26, 230, 0, '#C9CDD4', 5); box(270, 460, 80, 150, 14, RED, 6);
  shadowBox(540, 360, 430, 250, 18, CREAM); box(540, 360, 430, 60, 14, GREEN, 7); text('STORE', 755, 392, 40, WHITE); box(580, 450, 170, 110, 10, '#CFE6F5', 6); box(800, 440, 120, 170, 8, '#8C5A33', 6);
  ctx.fillStyle = 'rgba(26,26,30,0.25)'; ctx.fillRect(100, 610, 900, 8);
  const park = eo(seg(c.lt, 0, 0.7)); ctx.save(); ctx.beginPath(); ctx.rect(80, 300, 940, 330); ctx.clip(); car(lerp(-180, 210, park), 590, 0.62, BLUE); ctx.restore();
  const w = seg(c.lt, 0.8, 2.0); if (w > 0 && w < 1) person(lerp(330, 860, w), 605, 0.5, '#E39B3B', c.lt * 12);
  const n = p.items.length, gap = 900 / n;
  p.items.forEach((it, i) => { const x = 90 + gap / 2 + i * gap, a = i ? c.at(it.on) : soon(c, it.on, 0.6), k = seg(c.lt, a, a + 0.35);
    ctx.globalAlpha = 0.3 + 0.7 * clamp(k * 2); shadowBox(x - gap / 2 + 14, 720, gap - 28, 400, 30, CREAM); icon(it.icon, x, 890, Math.min(1.1, (gap - 40) / 170)); ctx.globalAlpha = 1;
    text(tr(it.label), x, 1060, 36, INK, 'center', 900, gap - 50);
    if (k > 0) { for (let j = 0; j < 3; j++) { const v = seg(c.lt, a + j * 0.1, a + 0.7 + j * 0.1); if (v > 0 && v < 1) coin(x + (j - 1) * 46, 780 - 140 * eo(v), 22, '$', 1 - v * 0.3); }
      tag('+ PROFIT', x, 760, 30, GREEN, k); } });
};

// ─────────────────────────────── loop ───────────────────────────────
SCENES.loop = (p, c) => {
  tech(); kicker(p); const n = p.nodes.length, R = 300, cx = 540, cy = 740;
  const pos = (i) => { const a = -Math.PI / 2 + i * TAU / n; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; };
  const ks = p.nodes.map((nd, i) => seg(c.lt, i ? c.at(nd.on) : soon(c, nd.on), (i ? c.at(nd.on) : soon(c, nd.on)) + 0.35));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = Math.min(ks[i], ks[j]); if (k <= 0) continue;
    const a0 = -Math.PI / 2 + i * TAU / n + 0.42, a1 = a0 + (TAU / n - 0.84) * eo(k);
    ctx.beginPath(); ctx.arc(cx, cy, R, a0, a1); ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.stroke();
    if (k >= 1) { const hx = cx + Math.cos(a1) * R, hy = cy + Math.sin(a1) * R, d = a1 + Math.PI / 2; ctx.beginPath(); ctx.moveTo(hx + Math.cos(d) * 26, hy + Math.sin(d) * 26); ctx.lineTo(hx + Math.cos(d + 2.4) * 26, hy + Math.sin(d + 2.4) * 26); ctx.lineTo(hx + Math.cos(d - 2.4) * 26, hy + Math.sin(d - 2.4) * 26); ctx.closePath(); ctx.fillStyle = INK; ctx.fill(); } }
  if (ks.every((k) => k >= 1)) { const a = -Math.PI / 2 + (c.lt * 1.4) % TAU; coin(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 30, '$', 1); }
  if (p.centre) text(tr(p.centre), cx, cy, 52, INK, 'center', 900, 300);
  p.nodes.forEach((nd, i) => { const [x, y] = pos(i), k = ks[i]; if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(eob(k), eob(k));
    ctx.font = '900 44px Inter'; const w = Math.min(420, ctx.measureText(tr(nd.label)).width + 70); shadowBox(-w / 2, -54, w, 108, 54, [C.yellow, CREAM, '#BFE3C9', '#CFE0F7'][i % 4]); text(tr(nd.label), 0, 2, 44, INK, 'center', 900, w - 40); ctx.restore(); });
};

// ─────────────────────────────── gate ───────────────────────────────
SCENES.gate = (p, c) => {
  tech(); kicker(p);
  shadowBox(360, 330, 640, 330, 20, '#D4D9E0'); box(360, 330, 640, 70, 16, RED); text(tr(p.sign || 'MEMBERS ONLY'), 680, 366, 44, WHITE, 'center', 900, 600);
  box(600, 480, 160, 180, 8, '#2C3440'); box(390, 450, 160, 90, 8, '#CFE6F5', 5); box(810, 450, 160, 90, 8, '#CFE6F5', 5);
  ctx.fillStyle = 'rgba(26,26,30,0.25)'; ctx.fillRect(80, 660, 940, 8);
  for (let i = 0; i < 5; i++) { const u = (c.lt * 0.22 + i / 5) % 1, x = lerp(60, 680, u), at = u > 0.78;
    person(x, 655, 0.62, ['#3A7BD5', '#E39B3B', '#3FA45B', '#8C6BC9', '#D94F70'][i], c.lt * 10 + i);
    if (at) { box(x + 18, 520, 60, 40, 6, C.yellow, 4); circle(x + 48, 470, 22, GREEN); ctx.strokeStyle = WHITE; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 38, 470); ctx.lineTo(x + 46, 478); ctx.lineTo(x + 60, 462); ctx.stroke(); } }
  if (p.counter) { const k = eio(seg(c.lt, 0.3, Math.max(1.2, c.d - 0.4))), v = Math.round(lerp(p.counter.from || 0, p.counter.to, k));
    shadowBox(130, 760, 820, 220, 30, CREAM); text(tr(p.counter.label || 'MEMBERS'), 540, 815, 40, '#6B7480'); text(v.toLocaleString('en-US'), 540, 900, 96, INK, 'center', 900, 760); }
  if (p.fee) { tag(tr(p.fee), 540, 1080, 60, RED, seg(c.lt, 0.5, 0.9)); for (let j = 0; j < 4; j++) { const v = (c.lt * 0.8 + j / 4) % 1; coin(lerp(330, 750, j / 3), 1150 - 40 * Math.sin(v * Math.PI), 22, '$', 1); } }
};

// ─────────────────────────────── hotdog ───────────────────────────────
function hotdogIcon(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = 8; ctx.strokeStyle = INK;
  rr(-200, -40, 400, 110, 55); ctx.fillStyle = '#E8B26A'; ctx.fill(); ctx.stroke(); rr(-230, -60, 460, 70, 35); ctx.fillStyle = '#B5422E'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); for (let i = 0; i <= 12; i++) { const xx = -190 + i * 32, yy = -26 + (i % 2 ? -12 : 12); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.strokeStyle = C.yellow; ctx.lineWidth = 12; ctx.stroke(); ctx.restore();
}
SCENES.hotdog = (p, c) => {
  tech(); kicker(p); const k = eob(c.k(undefined, 0.4));
  if (p.icon) { ctx.save(); ctx.translate(540, 620); ctx.scale(k * 1.8, k * 1.8); icon(p.icon, 0, 0, 1); ctx.restore(); }   // any item, e.g. 'chicken'
  else { ctx.save(); ctx.translate(430, 640); ctx.scale(k, k); hotdogIcon(0, 0, 1); ctx.restore();
    ctx.save(); ctx.translate(800, 600); ctx.scale(k, k); icon('drink', 0, 0, 1.3); ctx.restore(); }
  const sw = Math.sin(c.lt * 3) * 0.08; ctx.save(); ctx.translate(540, 840); ctx.rotate(sw); tag(tr(p.price || '$1.50'), 0, 0, 110, RED, c.k(p.on, 0.3)); ctx.restore();
  const yk = eio(seg(c.lt, 0.4, Math.max(1, c.d - 0.3))), year = Math.round(lerp(p.from || 1985, p.to || 2026, yk));
  if ((p.from || 1985) === (p.to || 2026)) return;   // no year range: no calendar
  shadowBox(330, 960, 420, 230, 26, CREAM); box(330, 960, 420, 66, 20, RED); text('YEAR', 540, 994, 38, WHITE); text(String(year), 540, 1108, 104, INK);
};

// ─────────────────────────────── chart ───────────────────────────────
const oilAt = (x) => (x < 0.25 ? 0.25 : x < 0.35 ? lerp(0.25, 0.8, eio((x - 0.25) / 0.1)) : x < 0.55 ? 0.8 : x < 0.62 ? lerp(0.8, 0.25, eio((x - 0.55) / 0.07)) : 0.25);
function pumpAt(x) {   // follows a rise almost at once, but a fall only slowly (a sketch of the pattern, not data)
  const gap = 0.12; if (x < 0.55) return oilAt(Math.max(0, x - 0.02)) + gap;
  const top = 0.8 + gap, low = 0.25 + gap, u = (x - 0.55) / 0.45; return low + (top - low) * Math.exp(-u * 3.2);
}
SCENES.chart = (p, c) => {
  tech(); kicker(p); const X0 = 150, X1 = 960, Y0 = 1080, Y1 = 380, u = eio(seg(c.lt, 0.2, Math.max(1.5, c.d - 0.4)));
  shadowBox(100, 330, 900, 830, 36, CREAM, 0);
  ctx.strokeStyle = '#C9CDD4'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(X0, Y1); ctx.lineTo(X0, Y0); ctx.lineTo(X1, Y0); ctx.stroke();
  const px = (x) => lerp(X0, X1, x), py = (v) => lerp(Y0, Y1, v), N = 120;
  ctx.beginPath(); for (let i = 0; i <= N * u; i++) { const x = i / N; ctx.lineTo(px(x), py(pumpAt(x))); } for (let i = Math.floor(N * u); i >= 0; i--) { const x = i / N; ctx.lineTo(px(x), py(oilAt(x) + 0.12)); }
  ctx.closePath(); ctx.fillStyle = 'rgba(214,40,57,0.18)'; ctx.fill();
  [[oilAt, 0, GREY, 'OIL'], [pumpAt, 0, RED, 'PUMP PRICE']].forEach(([f, , colr, lab], j) => { ctx.beginPath(); for (let i = 0; i <= N * u; i++) { const x = i / N, v = j ? f(x) : f(x); i ? ctx.lineTo(px(x), py(v)) : ctx.moveTo(px(x), py(v)); } ctx.strokeStyle = colr; ctx.lineWidth = 12; ctx.stroke();
    const xe = Math.max(0.02, u); text(lab, px(xe) + 10, py(f(xe)) - 40 - j * 0, 34, colr, xe > 0.8 ? 'right' : 'left'); });
  if (u > 0.33) tag('🚀 FAST UP', px(0.3), py(0.95), 40, INK, seg(u, 0.33, 0.4));
  if (u > 0.7) tag('🪶 SLOW DOWN', px(0.78), py(0.75), 40, RED, seg(u, 0.7, 0.78));
  if (u > 0.85) text('the shaded gap = a wider margin', 550, 1125, 32, '#6B7480', 'center', 800);
};

// ─────────────────────────────── grid100 ───────────────────────────────
SCENES.grid100 = (p, c) => {
  tech(); kicker(p); const a = soon(c, p.on, 0.6), colr = COLS[p.color] || RED, s = 66, x0 = 540 - 4.5 * s * 1.18, y0 = 400;
  for (let i = 0; i < 100; i++) { const x = x0 + (i % 10) * s * 1.18, y = y0 + Math.floor(i / 10) * s * 1.06, lit = i < p.n, k = lit ? seg(c.lt, a + i * 0.02, a + i * 0.02 + 0.3) : 1;
    if (lit && k > 0) { ctx.save(); ctx.translate(x, y); ctx.scale(1 + 0.25 * Math.sin(Math.PI * k), 1 + 0.25 * Math.sin(Math.PI * k)); circle(0, 0, s * 0.42, colr); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
    else circle(x, y, s * 0.42, 'rgba(255,255,255,0.55)'); }
  if (p.label) tag(tr(p.label), 540, 1130, 52, INK, seg(c.lt, a + 0.4, a + 0.7));
};

// ─────────────────────────────── card ───────────────────────────────
SCENES.card3d = (p, c) => {
  tech(); kicker(p); const flip = eio(seg(c.lt, 0, 0.7)), sx = Math.abs(Math.cos((1 - flip) * Math.PI)), front = flip > 0.5;
  ctx.save(); ctx.translate(540, 600 + Math.sin(c.lt * 2) * 10); ctx.rotate(-0.06); ctx.scale(Math.max(0.02, sx), 1);
  shadowBox(-330, -200, 660, 400, 36, front ? '#1F4FA3' : '#2C3440', 0);
  if (front) { box(-270, -120, 110, 84, 14, C.yellow, 5); text(tr(p.title || 'MEMBER'), -270, 50, 70, WHITE, 'left'); text('•••• •••• 2026', -270, 140, 40, '#C9D6EA', 'left', 800);
    ctx.globalAlpha = 0.25; circle(220, -100, 120, WHITE); ctx.globalAlpha = 1; }
  ctx.restore();
  (p.chips || []).forEach((ch, i) => tag(tr(ch.text), 540, 950 + i * 130, 60, COLS[ch.color] || (i ? RED : INK), c.k(ch.on, 0.3)));
};

// ── more explainers (same file, same rules) ──
//   gap       two price columns (what it pays, what you pay) with the margin bracket between them { a, b, gap, on, kicker }
//   many      lots of small icons popping across the frame while a counter climbs { icon: pump | store | person | plane, counter: { to, label }, kicker }
//   cash      stacks of bills rising to their values, each with a counting label { items: [{ label, value, text, on }], kicker }
//   math      a sum written out line by line, the result stamped { rows: [{ text, on }], result: { text, on }, kicker }
//   tip       one piece of advice as a big illustrated icon { num, icon: cash | compare | hook | card | cart | club, title, sub, on }
//   scale     a balance tipping toward the side that matters { left: { label, icon }, right: { label, icon }, tilt: 'right' | 'left', on, kicker }
//   receipt   a receipt printing its rows, then a stamp { items: [[name, price]], total, stamp: { text, on }, kicker }
function pumpIcon(x, y, s, colr = RED) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); box(-30, -60, 60, 120, 10, colr, 5); box(-20, -46, 40, 26, 4, '#14161B', 0); ctx.restore(); }
function storeIcon(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); box(-50, -40, 100, 80, 8, CREAM, 5); box(-50, -40, 100, 22, 6, GREEN, 5); box(-12, 0, 24, 40, 3, '#8C5A33', 0); ctx.restore(); }
SCENES.gap = (p, c) => {
  tech(); kicker(p); const a = soon(c, p.on, 0.6), k1 = eo(seg(c.lt, 0, 0.5)), k2 = eo(seg(c.lt, 0.3, 0.8)), kg = seg(c.lt, a, a + 0.4), base = 1130;
  shadowBox(110, 330, 860, 870, 36, CREAM, 0);
  const col = (x, h, colr, lab, k) => { rr(x - 110, base - h * k, 220, h * k, 18); ctx.fillStyle = colr; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); text(tr(lab), x, base + 40, 38, INK, 'center', 900, 300); };
  col(330, 520, GREY, p.a || 'IT PAYS', k1); col(750, 660, RED, p.b || 'YOU PAY', k2);
  if (kg > 0) { const y0 = base - 660, y1 = base - 520; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.setLineDash([16, 12]); ctx.beginPath(); ctx.moveTo(250, y1); ctx.lineTo(880, y1); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(900, y0); ctx.lineTo(930, y0); ctx.lineTo(930, y1); ctx.lineTo(900, y1); ctx.stroke(); tag(tr(p.gap || 'MARGIN'), 540, (y0 + y1) / 2 - 70, 52, C.yellow, kg); }
};
SCENES.many = (p, c) => {
  tech(); kicker(p); const N = 90, u = eio(seg(c.lt, 0.1, Math.max(1, c.d - 0.6)));
  for (let i = 0; i < N * u; i++) { const x = 150 + (i % 10) * 87 + Math.sin(i * 1.7) * 12, y = 390 + Math.floor(i / 10) * 64 + Math.cos(i * 2.3) * 8, k = seg(N * u - i, 0, 4) ;
    ctx.save(); ctx.globalAlpha = clamp(k); (p.icon === 'plane' ? (xx, yy, ss) => icon('plane', xx, yy, ss * 0.45) : p.icon === 'store' ? storeIcon : p.icon === 'person' ? (xx, yy, ss) => person(xx, yy + 40, ss * 0.5, BLUE, 0) : pumpIcon)(x, y, 0.55 * eob(clamp(k))); ctx.restore(); }
  if (p.counter) { shadowBox(190, 1000, 700, 190, 30, CREAM); text(Math.round(p.counter.to * u).toLocaleString('en-US'), 540, 1070, 90, INK); text(tr(p.counter.label || ''), 540, 1150, 34, '#6B7480', 'center', 800, 640); }
};
SCENES.cash = (p, c) => {
  tech(); kicker(p); const n = p.items.length, max = Math.max(...p.items.map((i) => i.value)), gap = 900 / n, base = 1090;
  p.items.forEach((it, i) => { const x = 90 + gap / 2 + i * gap, a = i ? c.at(it.on) : soon(c, it.on), k = eo(seg(c.lt, a, a + 0.9)), hgt = Math.max(30, 600 * it.value / max) * k, bills = Math.max(1, Math.floor(hgt / 26));
    for (let b = 0; b < bills; b++) { const y = base - b * 26, w = Math.min(220, gap - 50); rr(x - w / 2 + (b % 2) * 6, y - 26, w, 26, 6); ctx.fillStyle = b % 2 ? '#5DBB7A' : '#7FD39A'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#2E7D4F'; ctx.stroke(); }
    if (k > 0) { tag(countUpText(tr(it.text || ''), k), x, base - hgt - 60, 46, INK, 1); text(tr(it.label), x, base + 50, 36, INK, 'center', 900, gap - 20); } });
};
export function countUpText(t, k) { const m = /^([^\d]*)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(t); if (!m || k >= 1) return t; const raw = m[2].replace(/,/g, ''), dec = (raw.split('.')[1] || '').length, v = parseFloat(raw) * k; return m[1] + (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + m[3]; }
SCENES.math = (p, c) => {
  tech(); kicker(p); shadowBox(130, 340, 820, 840, 36, CREAM); ctx.strokeStyle = 'rgba(58,123,213,0.25)'; ctx.lineWidth = 3; for (let y = 420; y < 1160; y += 70) { ctx.beginPath(); ctx.moveTo(160, y); ctx.lineTo(920, y); ctx.stroke(); }
  (p.rows || []).forEach((r, i) => { const a = i ? c.at(r.on) : soon(c, r.on), k = seg(c.lt, a, a + 0.5); if (k <= 0) return; const s = tr(r.text); text(s.slice(0, Math.ceil(s.length * k)), 540, 470 + i * 140, 72, INK, 'center', 900, 740); });
  if (p.result) { const a = c.at(p.result.on), k = seg(c.lt, a, a + 0.35); if (k > 0) { ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(240, 900); ctx.lineTo(840, 900); ctx.stroke(); tag(tr(p.result.text), 540, 1010, 96, RED, k, 780); } }
};
function tipIcon(kind, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = 8; ctx.strokeStyle = INK;
  if (kind === 'cash') { for (let i = 2; i >= 0; i--) { box(-160 + i * 16, -90 - i * 16, 320, 170, 16, i ? '#5DBB7A' : '#7FD39A', 7); } circle(0, -5, 50, '#5DBB7A'); text('$', 0, -2, 70, INK); }
  else if (kind === 'compare') { pumpIcon(-110, 0, 1.6, RED); pumpIcon(110, 0, 1.6, BLUE); tag('$', -110, -150, 40, INK, 1); tag('$$', 110, -150, 40, INK, 1); ctx.beginPath(); ctx.arc(30 + Math.sin(t * 2) * 60, 40, 60, 0, TAU); ctx.lineWidth = 14; ctx.stroke(); ctx.beginPath(); ctx.moveTo(72 + Math.sin(t * 2) * 60, 82); ctx.lineTo(130 + Math.sin(t * 2) * 60, 140); ctx.lineWidth = 22; ctx.stroke(); }
  else if (kind === 'hook') { ctx.beginPath(); ctx.moveTo(0, -200); ctx.lineTo(0, 40); ctx.arc(-60, 40, 60, 0, Math.PI * 0.95); ctx.lineWidth = 16; ctx.stroke(); pumpIcon(-60, 160 + Math.sin(t * 3) * 10, 1.4, RED); }
  else if (kind === 'card') { box(-180, -110, 360, 220, 24, BLUE); box(-130, -50, 80, 60, 10, C.yellow, 5); }
  else if (kind === 'cart') { ctx.beginPath(); ctx.moveTo(-200, -120); ctx.lineTo(-150, -120); ctx.lineTo(-110, 60); ctx.lineTo(150, 60); ctx.lineTo(180, -70); ctx.lineTo(-130, -70); ctx.lineWidth = 14; ctx.stroke(); circle(-80, 110, 26, INK); circle(120, 110, 26, INK); for (let i = 0; i < 3; i++) box(-90 + i * 80, -130 - (i % 2) * 30, 64, 64, 8, [RED, C.yellow, GREEN][i], 5); }
  else if (kind === 'club') { box(-130, -170, 260, 340, 16, '#8C5A33'); circle(80, 0, 14, C.yellow); ctx.beginPath(); ctx.moveTo(-260, 80); ctx.quadraticCurveTo(-200, 130, -140, 80); ctx.strokeStyle = RED; ctx.lineWidth = 14; ctx.stroke(); circle(-260, 80, 18, C.yellow); }
  ctx.restore();
}
SCENES.tip = (p, c) => {
  tech(); kicker(p); const k = eob(c.k(undefined, 0.4)), a = soon(c, p.on, 0.6);
  if (p.num) tag(String(p.num), 170, 330, 90, INK, k);
  ctx.save(); ctx.globalAlpha = clamp(k); tipIcon(p.icon, 540, 640, 1.2 * Math.max(0.01, k), c.lt); ctx.restore();
  ctx.save(); const kt = seg(c.lt, a, a + 0.35); ctx.globalAlpha = clamp(kt * 2); ctx.translate(0, (1 - eo(kt)) * 40); shadowBox(110, 900, 860, p.sub ? 260 : 170, 30, CREAM);
  text(tr(p.title), 540, 985, 64, INK, 'center', 900, 800); if (p.sub) text(tr(p.sub), 540, 1085, 40, '#5B6470', 'center', 800, 800); ctx.restore();
};
SCENES.scale = (p, c) => {
  tech(); kicker(p); const a = soon(c, p.on, 0.8), dir = p.tilt === 'left' ? -1 : 1, ang = dir * 0.22 * eob(seg(c.lt, a, a + 0.7)) + Math.sin(c.lt * 2) * 0.01;
  box(510, 560, 60, 520, 10, '#8C5A33'); box(380, 1060, 320, 50, 14, '#8C5A33');
  ctx.save(); ctx.translate(540, 560); ctx.rotate(ang); box(-290, -16, 580, 32, 12, '#C9CDD4'); ctx.restore();
  [[-1, p.left], [1, p.right]].forEach(([sd, it]) => { const x = 540 + sd * 270 * Math.cos(ang), y = 560 + sd * 270 * Math.sin(ang);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 120, y + 160); ctx.moveTo(x, y); ctx.lineTo(x + 120, y + 160); ctx.stroke();
    box(x - 130, y + 160, 260, 40, 20, '#C9CDD4'); if (it?.icon) icon(it.icon, x, y + 100, 0.8);
    if (it?.label) { ctx.font = '900 40px Inter'; const w = Math.min(420, ctx.measureText(tr(it.label)).width + 60), lx = clamp(x, 100 + w / 2, 980 - w / 2); shadowBox(lx - w / 2, y + 230, w, 90, 30, sd === dir ? C.yellow : CREAM); text(tr(it.label), lx, y + 276, 40, INK, 'center', 900, w - 30); } });   // margins keep the pill in frame when bold Shorts draw scenes 1.1x
};
SCENES.receipt = (p, c) => {
  tech(); kicker(p); const rows = p.items || [], u = seg(c.lt, 0.1, Math.max(0.8, c.d * 0.6)), shown = rows.length * u, hgt = 200 + 80 * Math.min(shown, rows.length) + (u >= 1 ? 120 : 0);
  ctx.save(); ctx.translate(540, 330); box(-300, 0, 600, hgt, 6, WHITE, 5);
  for (let i = 0; i < Math.floor(shown + 0.001) && i < rows.length; i++) { text(tr(rows[i][0]), -260, 110 + i * 80, 40, INK, 'left', 800, 360); text(tr(rows[i][1]), 260, 110 + i * 80, 40, INK, 'right', 800); }
  ctx.setLineDash([10, 10]); ctx.strokeStyle = GREY; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-260, 60); ctx.lineTo(260, 60); ctx.stroke(); ctx.setLineDash([]);
  if (u >= 1 && p.total) { text('TOTAL', -260, hgt - 70, 52, INK, 'left'); text(tr(p.total), 260, hgt - 70, 52, INK, 'right'); }
  ctx.restore();
  if (p.stamp) { const a = c.at(p.stamp.on), k = seg(c.lt, a, a + 0.3); if (k > 0) { ctx.save(); ctx.translate(560, 1120); ctx.rotate(-0.08); const s = lerp(1.8, 1, eo(k)); ctx.scale(s, s); ctx.globalAlpha = clamp(k * 2);
    rr(-300, -70, 600, 140, 16); ctx.strokeStyle = RED; ctx.lineWidth = 12; ctx.stroke(); text(tr(p.stamp.text), 0, 4, 64, RED, 'center', 900, 560); ctx.restore(); } }
};

SCENES.timeline = (p, c) => {
  tech(); kicker(p); const ev = p.events || [], n = ev.length, x0 = 150, x1 = 930, y = 720, u = eio(seg(c.lt, 0, 0.6));
  shadowBox(90, 420, 900, 640, 36, CREAM, 0); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, u), y); ctx.stroke();
  ev.forEach((e, i) => { const x = n > 1 ? lerp(x0 + 150, x1 - 150, i / (n - 1)) : 540, a = i ? c.at(e.on) : soon(c, e.on), k = seg(c.lt, a, a + 0.35); if (k <= 0) return;
    const up = i % 2 === 0; circle(x, y, 22 * eob(k), RED); ctx.beginPath(); ctx.arc(x, y, 22 * eob(k), 0, TAU); ctx.lineWidth = 6; ctx.stroke();
    ctx.save(); ctx.globalAlpha = clamp(k * 2); text(String(e.year), x, up ? y - 90 : y + 90, 80, INK, 'center', 900, 260); text(tr(e.label), x, up ? y - 185 : y + 185, 44, '#4A5260', 'center', 900, n > 3 ? 230 : 380); ctx.restore(); });
};

// ── real photos (2026-11-20, owner: "make it feel natural and real") ──
//   photo   a real stock photo (Pexels/Pixabay, free licence, fetched by scripts/photos.py into data/photos/) with a slow
//           documentary push-in and pan, a light grade and vignette, and optional overlays:
//           { query: "costco warehouse aisle", file: "<set by photos.py>", pan: "left"|"right"|"up"|"in", label, kicker, big: { text, on }, note }
//           Stock people and places are illustrations, never the subject of a claim; the small note says so by default.
async function preloadPhotos(script) {   // the frame can only be drawn once its photo is decoded, so load them all at boot
  const files = new Set(); (function walk(o, key) { if (o && typeof o === 'object') { if ((o.type === 'photo' || o.type === 'who' || key === 'backdrop') && o.file) files.add(o.file); Object.entries(o).forEach(([k, v]) => walk(v, k)); } })(script);
  await Promise.all([...files].map((f) => new Promise((res) => { const im = new Image(); im.onload = () => { PHOTOS[f] = im; res(); }; im.onerror = () => res(); im.src = `data/photos/${f}`; })));
}
window.__preload = preloadPhotos;
SCENES.photo = (p, c) => {
  const im = PHOTOS[p.file];
  if (!im) { tech(); text('PHOTO MISSING: run photos.py', 540, 720, 44, RED); return; }
  const u = eio(clamp(c.lt / Math.max(1, c.d))), z = p.pan === 'in' ? 1.04 + 0.14 * u : 1.12, sx = p.pan === 'left' ? 60 - 120 * u : p.pan === 'right' ? -60 + 120 * u : 0, sy = p.pan === 'up' ? 60 - 120 * u : 0;
  // cover what the frame shows: the portrait Short, or the whole 16:9 frame of a wide video (SCREEN, set by main.js)
  const tall = SCREEN.w === 1080, cx = SCREEN.x + SCREEN.w / 2, cy = tall ? 760 : SCREEN.y + SCREEN.h / 2;
  const s = Math.max(SCREEN.w / im.width, SCREEN.h / im.height) * z, w = im.width * s, h = im.height * s;
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.filter = 'contrast(1.08) saturate(1.12)'; ctx.drawImage(im, cx - w / 2 + sx, cy - h / 2 + sy, w, h); ctx.filter = 'none';
  const g = ctx.createRadialGradient(cx, 720, 300, cx, 720, Math.max(1100, SCREEN.w * 0.7)); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = g; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  const b = ctx.createLinearGradient(0, 900, 0, 1260); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = b; ctx.fillRect(VIEW.x, 900, VIEW.w, 600); ctx.restore();
  // kicker and big { text, on } are drawn by scripted.js overlays() for every scene; drawing them here too doubled them
  if (p.label) tag(tr(p.label), 540, 1130, 48, RED, c.k(undefined, 0.3));
  text(tr(p.note || 'stock photo, illustration'), 990, 1215, 26, 'rgba(255,255,255,0.75)', 'right', 800);   // 800: the weight the page loads (700 fell back to serif)
};
// ── who: the real face of the person or company being talked about (2026-11-21, owner: "whenever we mention someone,
//   their image should be there; people see more than they listen") ──
//   { type: "who", commons: "Jensen Huang", name: "JENSEN HUANG", role: "NVIDIA CO-FOUNDER AND CEO", kicker, on, file/note: set by photos.py }
//   A freely licensed Wikimedia Commons photo (photos.py keeps only CC0, public domain, CC BY and CC BY-SA, and writes the
//   photographer and licence into "note", shown under the picture and added to the description). Real people only for
//   what they actually did or said; never a stand-in face.
SCENES.who = (p, c) => {
  tech(); kicker(p);
  // the picture is there from the cut (an empty frame while waiting for the name read as a glitch); name and role pop on the word
  const im = PHOTOS[p.file], k = eob(c.k(undefined, 0.5)), u = eio(clamp(c.lt / Math.max(1, c.d)));
  const fw = 680, fh = 760, x = 540, y = 650;   // name, role and credit end above y 1240: clear of the wide layout's captions
  ctx.save(); ctx.translate(x, y + (1 - clamp(k)) * 60); ctx.rotate(-0.025); ctx.globalAlpha = clamp(k * 2);
  rr(-fw / 2 + 14, -fh / 2 + 22, fw, fh, 36); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
  rr(-fw / 2 - 18, -fh / 2 - 18, fw + 36, fh + 36, 44); ctx.fillStyle = WHITE; ctx.fill();
  rr(-fw / 2, -fh / 2, fw, fh, 30); ctx.save(); ctx.clip();
  if (im) {   // faces sit in the upper part of a portrait: anchor the crop a little above centre, push in slowly
    const s = Math.max(fw / im.width, fh / im.height) * (1.04 + 0.08 * u), w = im.width * s, h = im.height * s;
    ctx.drawImage(im, -w / 2, -fh / 2 - (h - fh) * 0.25, w, h);
  } else { ctx.fillStyle = '#2C3A52'; ctx.fillRect(-fw / 2, -fh / 2, fw, fh); text('PHOTO MISSING: run photos.py', 0, 0, 36, RED); }
  ctx.restore(); ctx.restore(); ctx.globalAlpha = 1;
  if (p.name) tag(tr(p.name), 540, 1090, 74, INK, c.k(p.on, 0.4));
  if (p.role) tag(tr(p.role), 540, 1170, 40, C.yellow, c.k(p.on, 0.6));
  if (p.note) text(tr(p.note), 540, 1222, 22, 'rgba(255,255,255,0.8)', 'center', 800, 900);
};
