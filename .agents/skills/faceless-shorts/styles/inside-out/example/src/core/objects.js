// Objects library (2026-11-22, owner: "2D videos feel repeated: same objects, same way of explanation... create many other
// objects too, so we have variety"). Scene types that SHOW a device, a place or a mechanism, each in its own visual
// language, so every story gets pictures built for it instead of the same cards and bars. A video opts in with
// `import './core/objects.js'` in its src/shots.js (after scripted.js and money.js), then uses the types in script.json.
// Rules (same as money.js): drawn in the portrait stage, content between y 230 and 1220 (the wide layout shows y 170..1250
// and a wider stage, so full-bleed ground, sea and sky use VIEW); every scene is a pure function of time (c.lt), so frames
// render in any order; every label goes through tr() (Hindi "labels" work); text is measured and shrunk to fit; flat
// fills with one darker shade, no brand logos. "on" = the spoken word that starts a moment (scripted.js); a scene's
// first element never waits long for its word (soon()). Every scene also takes scripted.js's overlays (kicker, pill, big,
// x, warn, ok), drawn on top by overlays().
// Contact sheet of every scene: styles/inside-out/objects-gallery.jpg. The 29 scenes, by section (each section header
// below lists its options):
//   devices and parts   phone · laptop · part · chip · router · battery · cooling
//   money and business  notify · stock · statement · renewals · checkout · auction
//   goods moving        supply · ship · route
//   internet and apps   browser · appstore · search · thread
//   systems, security   outage · gauge · robot · countdown · breach
//   people and places   queue · world · skyline · factory
// Exported drawing pieces for a video's own scenes: gadget(kind, x, y, s) small devices, place(kind, x, y, s, t) buildings
// and vehicles.
//
// ── devices and parts ──
//   phone     a phone, front view, with a screen; `explode` takes it apart into labelled layers
//             { screen: 'apps' | 'text' | 'price' | 'video' | 'off', ai: '<AI plate id>' (plays on the screen), title, sub, badge: { text, on },
//               explode: { on, labels: [5 top→bottom], hi, hiOn }, tag: { text, on, color } }
//   laptop    a laptop whose screen is a spec sheet; a bar (storage, battery, RAM) shrinks or grows on its word
//             { rows: [{ label, ok }], bar: { label, from: 1, to: 0.42, on, color }, on, tag: 'TEXT' | { text, on, color } }
//   part      an SSD or RAM stick, big and tilted, with a swinging price tag; `old` shows the earlier price struck out
//             { kind: 'ssd' | 'ram', cap: '1TB', label, sub, price, on, old, ribbon }
//   chip      a CPU/GPU package; on zoomOn the lid fades and the camera dives into the die's grid of cores
//             { label: 'AI CHIP', sub, cores: 64, zoomOn, hi: { n, on, color, label }, tag: { text, on, color } }
//   router    a Wi-Fi router sending waves and data to devices; `weak` makes the signal drop
//             { devices: [{ icon: phone | laptop | tv | console | cam | watch | speaker | pc, label, on }], weak: { on, label }, label }
//   battery   a big battery charging or draining with a counting percentage; `health` greys out the capacity it lost
//             { from: 100, to: 15, on, label, health: { to: 80, on, label }, sub, cycles: { to, label } }
//   cooling   a server rack being cooled: 'air' (cold in, hot out, thermometer) or 'liquid' (pipes to a cooling tower)
//             { mode: 'air' | 'liquid', hot: { on }, water: { on, label }, label }
import { ctx, C, VIEW, clamp, lerp, seg, eo, eio, eob, rr, circle, line, TAU, rnd } from './lib.js';
import { SCENES, tech, soon, isBold } from './scripted.js';
import { tr } from './timing.js';
import * as X from './tech.js';
import { aiDraw } from './aiclip.js';
import { INK, GOLD, GREEN, BLUE, RED, WHITE, GREY, CREAM, COLS, text, box, shadowBox, coin, fly, tag, person, countUpText } from './money.js';

const DARK = '#2C3440', SCR = '#14161B', ORANGE = '#E39B3B', PURPLE = '#8C6BC9', PINK = '#D94F70', MUTE = '#6B7480', LIGHT = '#E3E7EE',
  GLASS = '#CFE6F5', PCB = '#2E8B57', STEEL = '#C9CDD4', NIGHT = '#141C2B';
const pop = (k) => (k <= 0 ? 0 : eob(clamp(k)));
const colr = (name, dflt) => COLS[name] || dflt;
/** a pill label kept inside x 110..970: bold Shorts draw scenes 10% larger, and the camera pushes in, so money.js's
 *  1010 edge could still be cut off */
function lab(s, x, y, size, bg, k = 1, maxW = 820) {
  if (k <= 0) return; ctx.font = `900 ${size}px Inter`; let w = ctx.measureText(s).width + size * 1.3; if (w > maxW) { size *= maxW / w; w = maxW; }
  tag(s, clamp(x, 110 + w / 2, 970 - w / 2), y, size, bg, k, maxW);
}
/** the moment of element i: the first one never waits for a late word */
const first = (c, on, i, max = 0.4) => (i ? c.at(on) : soon(c, on, max));
/** ink on yellow and light fills, white elsewhere */
const fg = (bg) => ([C.yellow, CREAM, WHITE, GLASS, LIGHT, STEEL].includes(bg) ? INK : WHITE);
/** a tag given as 'TEXT' or { text, on, color } */
const tagOf = (t) => (typeof t === 'string' ? { text: t } : t);
/** wrapped, centred text that shrinks until it fits in maxLines */
function wrap(s, x, y, size, color, maxW, maxLines = 3, weight = 900, lh = 1.12) {
  let rows;
  for (; size > 18; size *= 0.92) {
    ctx.font = `${weight} ${size}px Inter`; rows = []; let cur = '';
    for (const w of String(s).split(' ')) { const t2 = cur ? cur + ' ' + w : w; if (ctx.measureText(t2).width > maxW && cur) { rows.push(cur); cur = w; } else cur = t2; }
    rows.push(cur); if (rows.length <= maxLines && rows.every((r) => ctx.measureText(r).width <= maxW)) break;
  }
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  rows.forEach((r, i) => ctx.fillText(r, x, y + (i - (rows.length - 1) / 2) * size * lh));
}
function arrowHead(x, y, ang, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.7, -s * 0.8); ctx.lineTo(-s * 0.7, s * 0.8); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.restore();
}
/** a moving dashed line (flow of air, water, goods, data): the dashes travel with time */
function flow(pts, col, w, t, speed = 120, dash = [36, 26]) {
  ctx.save(); ctx.setLineDash(dash); ctx.lineDashOffset = -t * speed; line(pts, col, w); ctx.restore();
}
function tick(x, y, r, col = GREEN) {
  circle(x, y, r, col); ctx.strokeStyle = WHITE; ctx.lineWidth = r * 0.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - r * 0.45, y); ctx.lineTo(x - r * 0.1, y + r * 0.38); ctx.lineTo(x + r * 0.5, y - r * 0.38); ctx.stroke();
}
function bang(x, y, r, k = 1) {   // a red "!" badge: something failed here
  const s = pop(k); if (!s) return; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); circle(0, 0, r, RED); ctx.lineWidth = r * 0.14; ctx.strokeStyle = WHITE; ctx.stroke();
  text('!', 0, 2, r * 1.3, WHITE); ctx.restore();
}
function fan(x, y, r, ang, col = '#56606E') {   // a round fan with three blades, angle = time × speed
  circle(x, y, r, '#1B2230'); ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = col;
  for (let i = 0; i < 3; i++) { ctx.rotate(TAU / 3); ctx.beginPath(); ctx.ellipse(r * 0.45, 0, r * 0.45, r * 0.2, 0.4, 0, TAU); ctx.fill(); }
  ctx.restore(); circle(x, y, r * 0.18, '#9AA0AA');
}

/** small flat gadgets, ~120 px across at s = 1: phone · laptop · tv · console · cam · watch · speaker · pc */
export function gadget(kind, x, y, s = 1, col = BLUE) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
  if (kind === 'phone') { box(-36, -64, 72, 128, 14, DARK); box(-28, -54, 56, 100, 6, col, 0); circle(0, 54, 4, '#9AA0AA'); }
  else if (kind === 'laptop') { box(-60, -50, 120, 80, 8, DARK); box(-50, -41, 100, 62, 4, col, 0); ctx.beginPath(); ctx.moveTo(-74, 32); ctx.lineTo(74, 32); ctx.lineTo(82, 46); ctx.lineTo(-82, 46); ctx.closePath(); ctx.fillStyle = STEEL; ctx.fill(); ctx.stroke(); }
  else if (kind === 'tv') { box(-72, -52, 144, 92, 8, DARK); box(-62, -43, 124, 74, 4, col, 0); line([[-24, 58], [24, 58]], INK, 10); line([[0, 40], [0, 56]], INK, 8); }
  else if (kind === 'console') { rr(-70, -34, 140, 68, 34); ctx.fillStyle = DARK; ctx.fill(); ctx.stroke(); line([[-44, 0], [-20, 0]], WHITE, 8); line([[-32, -12], [-32, 12]], WHITE, 8); circle(30, -8, 8, RED); circle(46, 8, 8, col); }
  else if (kind === 'cam') { box(-40, -60, 80, 120, 30, WHITE); circle(0, -18, 24, DARK); circle(0, -18, 10, col); circle(0, 34, 9, RED); }
  else if (kind === 'watch') { box(-22, -76, 44, 152, 12, DARK, 0); box(-46, -50, 92, 100, 24, DARK); box(-36, -40, 72, 80, 14, col, 0); }
  else if (kind === 'speaker') { box(-44, -66, 88, 132, 40, DARK); circle(0, 16, 26, '#56606E'); circle(0, -36, 10, col); }
  else { box(-60, -66, 76, 132, 8, DARK); for (let i = 0; i < 3; i++) box(-48, -50 + i * 26, 52, 14, 4, '#56606E', 0); circle(-22, 40, 10, col); box(28, -40, 52, 64, 6, DARK); box(34, -34, 40, 46, 2, col, 0); }   // pc
  ctx.restore();
}

// ─────────────────────────────── phone ───────────────────────────────
const PW = 440, PH = 880;
function phoneScreen(p, c, w, h) {   // screen-local coords: (0,0) top-left, w × h
  if (p.ai) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); aiDraw(ctx, p.ai, c.lt, 0, 0, w, h, { mode: 'loop' }); return; }   // an AI plate playing on the screen (scripts/aiclip.py)
  const scr = p.screen || 'apps';
  if (scr === 'off') { ctx.fillStyle = '#0B0D11'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.moveTo(w * 0.55, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h * 0.3); ctx.closePath(); ctx.fill(); return; }
  if (scr === 'apps') {
    ctx.fillStyle = '#DCE7F7'; ctx.fillRect(0, 0, w, h); text('9:41', 60, 50, 30, INK, 'center', 900);
    const cols = [RED, BLUE, GREEN, ORANGE, PURPLE, GOLD, PINK, DARK, '#0E9AA7'];
    for (let i = 0; i < 20; i++) { const x = 58 + (i % 4) * 93, y = 140 + Math.floor(i / 4) * 120, k = pop(seg(c.lt, 0.04 * i, 0.04 * i + 0.3)); if (!k) continue;
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); rr(-36, -36, 72, 72, 20); ctx.fillStyle = cols[(i * 5) % cols.length]; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; const g = i % 4;   // simple glyphs, no real app logos
      if (g === 0) { ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill(); } else if (g === 1) { rr(-16, -16, 32, 32, 6); ctx.fill(); } else if (g === 2) { ctx.beginPath(); ctx.moveTo(-14, -16); ctx.lineTo(18, 0); ctx.lineTo(-14, 16); ctx.closePath(); ctx.fill(); } else { rr(-18, -6, 36, 12, 6); ctx.fill(); }
      ctx.restore(); }
    rr(20, h - 130, w - 40, 104, 34); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
    for (let i = 0; i < 4; i++) { rr(46 + i * 88, h - 112, 66, 66, 18); ctx.fillStyle = cols[i + 1]; ctx.fill(); }
    if (p.badge) { const k = c.k(p.badge.on, 0.3); if (k > 0) { const s = pop(k), bt = tr(p.badge.text || '1'); ctx.save(); ctx.translate(58 + 93 + 30, 140 - 30); ctx.scale(s, s); ctx.font = '900 30px Inter'; const bw = Math.max(48, ctx.measureText(bt).width + 26); rr(-bw / 2, -24, bw, 48, 24); ctx.fillStyle = RED; ctx.fill(); text(bt, 0, 2, 30, WHITE); ctx.restore(); } }
    return;
  }
  if (scr === 'video') {
    ctx.fillStyle = SCR; ctx.fillRect(0, 0, w, h); rr(20, 120, w - 40, 240, 16); ctx.fillStyle = '#2F4A73'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(w / 2 - 34, 200); ctx.lineTo(w / 2 + 44, 240); ctx.lineTo(w / 2 - 34, 280); ctx.closePath(); ctx.fillStyle = WHITE; ctx.fill();
    const u = (c.lt * 0.12) % 1; rr(20, 380, w - 40, 10, 5); ctx.fillStyle = '#3A4252'; ctx.fill(); rr(20, 380, (w - 40) * u, 10, 5); ctx.fillStyle = RED; ctx.fill();
    for (let i = 0; i < 4; i++) { rr(20, 430 + i * 100, 150, 80, 10); ctx.fillStyle = '#26304A'; ctx.fill(); rr(186, 440 + i * 100, w - 210, 18, 9); ctx.fillStyle = '#3A4252'; ctx.fill(); rr(186, 474 + i * 100, (w - 210) * 0.6, 14, 7); ctx.fill(); }
    if (p.title) { rr(20, h - 150, w - 40, 110, 20); ctx.fillStyle = RED; ctx.fill(); wrap(tr(p.title), w / 2, h - 95, 44, WHITE, w - 80, 2); }
    return;
  }
  const dark = scr === 'price'; ctx.fillStyle = dark ? SCR : WHITE; ctx.fillRect(0, 0, w, h); text('9:41', 60, 50, 30, dark ? WHITE : INK, 'center', 900);
  const a = soon(c, p.on, 0.4), k = seg(c.lt, a, a + 0.8);
  if (dark) { const s = countUpText(tr(p.title || '$0'), isBold() ? eo(k) : 1); text(s, w / 2, h * 0.42, 120, C.yellow, 'center', 900, w - 50); }
  else wrap(tr(p.title || ''), w / 2, h * 0.42, 64, INK, w - 60, 4);
  if (p.sub) wrap(tr(p.sub), w / 2, h * 0.62, 36, dark ? '#AEB6C2' : MUTE, w - 60, 3, 800);
}
function phoneFront(p, c, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(-PW / 2 + 14, -PH / 2 + 20, PW, PH, 72); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
  rr(-PW / 2, -PH / 2, PW, PH, 72); ctx.fillStyle = '#1E222A'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  ctx.save(); rr(-PW / 2 + 22, -PH / 2 + 22, PW - 44, PH - 44, 52); ctx.clip(); ctx.translate(-PW / 2 + 22, -PH / 2 + 22); phoneScreen(p, c, PW - 44, PH - 44); ctx.restore();
  rr(-62, -PH / 2 + 38, 124, 32, 16); ctx.fillStyle = '#0B0D11'; ctx.fill();
  ctx.restore();
}
const LAYERS = ['GLASS', 'SCREEN', 'BATTERY', 'MAIN BOARD', 'BACK'];
function phoneLayer(i, hot) {   // one flat layer in its own coords (centre 0,0; PW × PH)
  ctx.lineWidth = 8; ctx.strokeStyle = hot ? RED : INK;
  if (i === 0) { rr(-PW / 2, -PH / 2, PW, PH, 72); ctx.fillStyle = 'rgba(207,230,245,0.8)'; ctx.fill(); ctx.stroke(); ctx.save(); rr(-PW / 2, -PH / 2, PW, PH, 72); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.moveTo(-PW / 2, 60); ctx.lineTo(PW / 2, -260); ctx.lineTo(PW / 2, -160); ctx.lineTo(-PW / 2, 160); ctx.closePath(); ctx.fill(); ctx.restore(); }
  else if (i === 1) { rr(-PW / 2, -PH / 2, PW, PH, 72); ctx.fillStyle = SCR; ctx.fill(); ctx.stroke(); rr(-PW / 2 + 26, -PH / 2 + 26, PW - 52, PH - 52, 48); ctx.fillStyle = '#2F6FE0'; ctx.fill(); }
  else if (i === 2) { rr(-PW / 2, -PH / 2, PW, PH, 72); ctx.fillStyle = STEEL; ctx.fill(); ctx.stroke(); rr(-150, -250, 300, 470, 26); ctx.fillStyle = DARK; ctx.fill(); ctx.stroke(); rr(-150, -60, 300, 60, 0); ctx.fillStyle = C.yellow; ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -230); ctx.lineTo(-40, -110); ctx.lineTo(0, -110); ctx.lineTo(-20, -80); ctx.lineTo(50, -150); ctx.lineTo(10, -150); ctx.closePath(); ctx.fillStyle = C.yellow; ctx.fill(); }
  else if (i === 3) { rr(-PW / 2, -PH / 2, PW, PH, 72); ctx.fillStyle = PCB; ctx.fill(); ctx.stroke();
    [[-150, -360, 140, 110], [10, -360, 150, 160], [-150, -220, 120, 120], [-30, -170, 200, 90], [-150, 200, 300, 120]].forEach(([a, b, w2, h2]) => { rr(a, b, w2, h2, 10); ctx.fillStyle = '#1C2027'; ctx.fill(); });
    for (let j = 0; j < 18; j++) circle(-180 + (j % 6) * 72, 40 + Math.floor(j / 6) * 50, 9, GOLD); }
  else { rr(-PW / 2, -PH / 2, PW, PH, 72); ctx.fillStyle = '#3B4252'; ctx.fill(); ctx.stroke(); rr(-190, -400, 180, 180, 46); ctx.fillStyle = '#2A2F3A'; ctx.fill(); ctx.stroke();
    circle(-140, -350, 34, '#0B0D11'); circle(-60, -350, 34, '#0B0D11'); circle(-140, -270, 34, '#0B0D11'); circle(-60, -270, 18, C.yellow); }
}
SCENES.phone = (p, c) => {
  tech(); const ex = p.explode, k = ex ? eio(c.k(ex.on, 0.9)) : 0;
  if (k < 0.34) { ctx.save(); ctx.globalAlpha = 1 - clamp(k * 3); const up = pop(seg(c.lt, 0, 0.35)); phoneFront(p, c, 540, 730, 0.95 * Math.max(0.01, up) * (1 - k * 0.4)); ctx.restore(); }
  if (k > 0) {
    const labels = (ex.labels || LAYERS).slice(0, 5), gap = 150 * k, hiK = ex.hi != null ? (ex.hiOn ? c.k(ex.hiOn, 0.3) : 1) : 0, S = 0.62;
    ctx.save(); ctx.globalAlpha = clamp(k * 3);
    for (let i = 4; i >= 0; i--) { const ly = 760 + (i - 2) * gap; ctx.save(); ctx.transform(0.9 * S, 0.28 * S, -0.62 * S, 0.42 * S, 370, ly); phoneLayer(i, hiK > 0 && ex.hi === i); ctx.restore(); }
    ctx.restore();
    labels.forEach((l, i) => { const ly = 760 + (i - 2) * 150, kl = seg(k, 0.6 + i * 0.07, 0.75 + i * 0.07); if (kl <= 0) return; const hot = hiK > 0 && ex.hi === i;
      ctx.save(); ctx.globalAlpha = clamp(kl); line([[662, ly - 77], [700, ly - 77]], hot ? RED : INK, 5); ctx.restore(); lab(tr(l), 840, ly - 77, 38, hot ? RED : INK, kl, 260); });
  }
  if (p.tag) { const tg = tagOf(p.tag); lab(tr(tg.text), 540, 1190, 52, colr(tg.color, RED), c.k(tg.on, 0.3)); }
};

// ─────────────────────────────── laptop ───────────────────────────────
// First made in videos/short-ssd-worth-it (TrendForce, 30 Sep 2026: PC brands cut SSD capacity in mainstream models).
SCENES.laptop = (p, c) => {
  tech();
  const bar = { label: 'SSD STORAGE', from: 1, to: 0.42, ...(p.bar || {}) }, a = c.at(bar.on ?? p.on), k = eio(seg(c.lt, a, a + 0.8)), up = pop(seg(c.lt, 0, 0.35));
  const grow = bar.to > bar.from, done = grow ? GREEN : RED, barCol = k > 0.5 ? colr(bar.color, done) : BLUE;
  ctx.save(); ctx.translate(540, 760); ctx.scale(up, up); ctx.translate(-540, -700);
  rr(178, 396, 724, 470, 32); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fill();
  rr(170, 380, 740, 480, 32); ctx.fillStyle = '#2A2F3A'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  rr(200, 410, 680, 420, 16); ctx.fillStyle = '#F4F7FB'; ctx.fill(); circle(540, 395, 6, '#56606E');
  ctx.beginPath(); ctx.moveTo(140, 860); ctx.lineTo(940, 860); ctx.lineTo(980, 912); ctx.lineTo(100, 912); ctx.closePath(); ctx.fillStyle = STEEL; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  rr(470, 862, 140, 16, 8); ctx.fillStyle = GREY; ctx.fill();
  text(tr(p.title || 'SPECS'), 240, 458, 40, MUTE, 'left', 900, 600);
  const rows = (p.rows || [{ label: 'PROCESSOR' }, { label: 'MEMORY' }]).slice(0, 3);
  rows.forEach((r, i) => { const y = 518 + i * 66; text(tr(r.label), 240, y, 44, INK, 'left', 900, 540); if (r.ok === false) bang(830, y, 22); else tick(830, y, 22); });
  const by = 518 + rows.length * 66 + 10, bw = 600, w = bw * lerp(clamp(bar.from), clamp(bar.to), k);
  text(tr(bar.label), 240, by + 6, 44, k > 0.5 ? barCol : INK, 'left', 900, 600);
  rr(240, by + 44, bw, 84, 18); ctx.fillStyle = LIGHT; ctx.fill();
  rr(240, by + 44, Math.max(20, w), 84, 18); ctx.fillStyle = barCol; ctx.fill();
  rr(240, by + 44, bw, 84, 18); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  if (k > 0.02 && k < 0.98) { ctx.save(); ctx.strokeStyle = barCol; ctx.lineWidth = 8; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.moveTo(240 + w + 6, by + 34); ctx.lineTo(240 + w + 6, by + 138); ctx.stroke(); ctx.restore(); }
  ctx.restore();
  if (p.tag) { const tg = tagOf(p.tag), kt = tg.on ? c.k(tg.on, 0.3) : seg(c.lt, a + 0.5, a + 0.8); lab(tr(tg.text), 540, 1110, 52, colr(tg.color, done), kt); }
};

// ─────────────────────────────── part ───────────────────────────────
// SSD first made in videos/short-ssd-worth-it. Generic labels only: no brand on the drive.
function priceTag(x, y, s, txt, k, sw, struck = 0) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(0.18 + sw + (1 - eob(clamp(k))) * 0.6); ctx.scale(s * eob(clamp(k)), s * eob(clamp(k)));
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-170, 250); ctx.quadraticCurveTo(-120, 120, -40, 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-60, -90); ctx.lineTo(230, -90); ctx.lineTo(230, 90); ctx.lineTo(-60, 90); ctx.lineTo(-120, 0); ctx.closePath();
  ctx.fillStyle = struck > 0 ? '#F2E6B0' : C.yellow; ctx.fill(); ctx.lineWidth = 8; ctx.stroke(); circle(-70, 0, 14, INK);
  text(txt, 90, 6, 100, struck > 0 ? MUTE : INK, 'center', 900, 270);
  if (struck > 0) { ctx.strokeStyle = RED; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-40, 50); ctx.lineTo(lerp(-40, 220, eo(struck)), lerp(50, -40, eo(struck))); ctx.stroke(); }
  ctx.restore();
}
SCENES.part = (p, c) => {
  tech(); const ram = p.kind === 'ram', bob = Math.sin(c.lt * 2.2) * 8;
  ctx.save(); ctx.translate(540, 780 + bob); ctx.rotate(-0.1); ctx.scale(0.9, 0.9);
  if (ram) {
    rr(-412, -116, 840, 260, 18); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
    rr(-420, -130, 840, 260, 18); ctx.fillStyle = PCB; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
    for (let i = 0; i < 34; i++) { const x = -396 + i * 23.6; if (i === 15) continue; rr(x, 92, 15, 32, 3); ctx.fillStyle = '#E0B040'; ctx.fill(); }   // gold edge contacts with the key notch
    rr(-404, -116, 808, 196, 12); ctx.fillStyle = '#2B3039'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#4A505C'; ctx.stroke();   // heat spreader
    ctx.fillStyle = '#3A404C'; ctx.beginPath(); ctx.moveTo(120, -116); ctx.lineTo(240, -116); ctx.lineTo(160, 80); ctx.lineTo(40, 80); ctx.closePath(); ctx.fill();
    text(tr(p.label || 'DDR5 RAM'), -370, -64, 46, WHITE, 'left', 900, 460); text(tr(p.cap || '32GB'), -370, 12, 92, C.yellow, 'left', 900, 420);
    text(tr(p.sub || '2 × 16GB  ·  6000 MHz'), 380, 50, 32, '#AEB6C2', 'right', 900, 380);
  } else {
    rr(-412, -96, 840, 220, 22); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
    rr(-420, -110, 840, 220, 22); ctx.fillStyle = '#1C2027'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(-420, 0, 30, -Math.PI / 2, Math.PI / 2); ctx.fillStyle = '#E8C25A'; ctx.fill();
    for (let i = 0; i < 12; i++) { rr(372, -92 + i * 15.5, 40, 10, 3); ctx.fillStyle = i === 5 ? '#1C2027' : '#E0B040'; ctx.fill(); }
    [[250, -60], [250, 30]].forEach(([x, y]) => { rr(x, y, 96, 70, 8); ctx.fillStyle = '#2E333D'; ctx.fill(); });
    rr(-360, -84, 580, 168, 14); ctx.fillStyle = '#2B3039'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#4A505C'; ctx.stroke();
    text(tr(p.label || 'NVMe SSD'), -330, -40, 46, WHITE, 'left', 900, 520); text(tr(p.cap || '1TB'), -330, 35, 92, C.yellow, 'left', 900, 250);
    text(tr(p.sub || 'PCIe 4.0  ·  M.2'), -60, 40, 34, '#AEB6C2', 'left', 900, 260);
  }
  ctx.restore();
  if (p.ribbon) lab(tr(p.ribbon), 540, 1090, 56, INK, 1);
  const sw = Math.sin(c.lt * 3) * 0.04 * (1 - clamp(c.lt / 6)), k = c.k(p.on, 0.5);
  if (p.old) { priceTag(300, 470, 0.72, tr(p.old), 1, sw * 0.5, k); if (p.price) priceTag(740, 450, 0.9, tr(p.price), k, sw); }
  else if (p.price) priceTag(690, 450, 1, tr(p.price), k, sw);
};

// ─────────────────────────────── chip ───────────────────────────────
SCENES.chip = (p, c) => {
  tech();
  const z = p.zoomOn ? eio(c.k(p.zoomOn, 0.9)) : 0, up = pop(seg(c.lt, 0, 0.35)), s = lerp(1.12, 1.4, z) * up, cy = 700;
  const n = clamp(Math.round(Math.sqrt(p.cores || 64)), 2, 12), cell = 320 / n, hi = p.hi, hk = hi ? c.k(hi.on, 0.8) : 0, hc = colr(hi?.color, C.yellow);
  ctx.save(); ctx.translate(540, cy); ctx.scale(Math.max(0.01, s), Math.max(0.01, s));
  for (let side = 0; side < 4; side++) { ctx.save(); ctx.rotate(side * Math.PI / 2); for (let i = 0; i < 10; i++) { rr(-225 + i * 48, 258, 22, 34, 4); ctx.fillStyle = '#E0B040'; ctx.fill(); } ctx.restore(); }   // pins
  rr(-256, -248, 520, 520, 34); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
  rr(-264, -264, 528, 528, 34); ctx.fillStyle = PCB; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i < 4; i++) circle(i % 2 ? 225 : -225, i < 2 ? -225 : 225, 12, GOLD);
  rr(-178, -178, 356, 356, 10); ctx.fillStyle = '#1E2633'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i < n * n; i++) {   // the die: a grid of cores, lit in a slow wave; the `hi` ones turn the highlight colour
    const x = -160 + (i % n) * cell, y = -160 + Math.floor(i / n) * cell, lit = 0.5 + 0.5 * Math.sin(c.lt * 3 - (i % n) * 0.6 - Math.floor(i / n) * 0.4);
    rr(x + 3, y + 3, cell - 6, cell - 6, 4); ctx.fillStyle = '#2A3A55'; ctx.fill(); ctx.globalAlpha = 0.25 + 0.6 * lit * z; ctx.fillStyle = BLUE; ctx.fill(); ctx.globalAlpha = 1;
    if (hi && rnd(i + 7) < (hi.n || n * n / 4) / (n * n) && hk > seg(rnd(i), 0, 1) * 0.6) { ctx.fillStyle = hc; ctx.fill(); }
  }
  if (z < 1) { ctx.globalAlpha = 1 - z; rr(-190, -190, 380, 380, 26); ctx.fillStyle = STEEL; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    rr(-170, -170, 340, 340, 18); ctx.fillStyle = '#D9DCE2'; ctx.fill(); text(tr(p.label || 'AI CHIP'), 0, -20, 64, INK, 'center', 900, 300); if (p.sub) text(tr(p.sub), 0, 50, 34, MUTE, 'center', 900, 300); ctx.globalAlpha = 1; }
  ctx.restore();
  if (hi?.label) lab(tr(hi.label), 540, 1175, 52, hc, hk * 3);
  else if (p.tag) { const tg = tagOf(p.tag); lab(tr(tg.text), 540, 1175, 52, colr(tg.color, INK), c.k(tg.on, 0.3)); }
};

// ─────────────────────────────── router ───────────────────────────────
SCENES.router = (p, c) => {
  tech(); const devs = (p.devices || []).slice(0, 5), n = devs.length, wk = p.weak ? eo(c.k(p.weak.on, 0.5)) : 0, rx = 540, ry = 560, wave = isBold() ? WHITE : BLUE;
  for (let j = 0; j < 3; j++) { const u = (c.lt * 0.6 + j / 3) % 1, r = 110 + u * lerp(440, 200, wk); ctx.globalAlpha = (1 - u) * 0.9; ctx.beginPath(); ctx.arc(rx, ry, r, 0, TAU); ctx.strokeStyle = wk > 0.5 ? RED : wave; ctx.lineWidth = 12; ctx.stroke(); }
  ctx.globalAlpha = 1;
  const pos = devs.map((d, i) => { const a = n > 1 ? lerp(0.84, 0.16, i / (n - 1)) * Math.PI : Math.PI / 2; return [rx + Math.cos(a) * 390, ry + 60 + Math.sin(a) * 380]; });
  devs.forEach((d, i) => { const k = c.k(first(c, d.on, i), 0.3); if (k <= 0) return; const [x, y] = pos[i];
    ctx.save(); ctx.globalAlpha = clamp(k * 2); if (wk > 0.5) { ctx.setLineDash([14, 14]); line([[rx, ry + 60], [x, y - 70]], RED, 7); } else flow([[rx, ry + 60], [x, y - 70]], INK, 7, c.lt, 90, [18, 16]); ctx.restore();
    if (wk < 0.5 && k >= 1) { const u = (c.lt * 0.9 + i * 0.3) % 1; circle(lerp(rx, x, u), lerp(ry + 60, y - 70, u), 12, C.yellow); }
  });
  for (const [ax, ang] of [[-130, -0.25], [0, 0], [130, 0.25]]) { ctx.save(); ctx.translate(rx + ax, ry - 40); ctx.rotate(ang); rr(-11, -190, 22, 190, 11); ctx.fillStyle = DARK; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
  shadowBox(rx - 210, ry - 60, 420, 130, 40, DARK);
  for (let i = 0; i < 5; i++) circle(rx - 120 + i * 60, ry + 5, 12, wk > 0.5 && i > 1 ? '#5A2026' : Math.sin(c.lt * 7 + i * 2) > -0.3 ? '#5BE38A' : '#2F6B4B');
  if (p.label) lab(tr(p.label), rx, ry - 280, 44, INK, 1);
  devs.forEach((d, i) => { const k = c.k(first(c, d.on, i), 0.3); if (k <= 0) return; const [x, y] = pos[i], s = pop(k);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); shadowBox(-90, -80, 180, 160, 40, CREAM, 6); gadget(d.icon || 'phone', 0, 0, 0.95); ctx.restore();
    if (d.label) lab(tr(d.label), x, y + 120, 34, INK, k, 230);
    if (wk > 0) bang(x + 80, y - 70, 30, wk); });
  if (p.weak?.label) lab(tr(p.weak.label), 540, 1200, 50, RED, wk);
};

// ─────────────────────────────── battery ───────────────────────────────
SCENES.battery = (p, c) => {
  tech(); const a = soon(c, p.on, 0.4), u = eio(seg(c.lt, a, Math.max(a + 0.9, c.d - 0.5))), from = p.from ?? 100, to = p.to ?? 15, v = lerp(from, to, u) / 100;
  const charging = to > from, hk = p.health ? eio(c.k(p.health.on, 0.9)) : 0, cap = p.health ? lerp(1, (p.health.to ?? 80) / 100, hk) : 1;
  const x0 = 210, y0 = 560, w = 620, h = 300, fill = Math.min(v, cap), col = fill > 0.5 ? GREEN : fill > 0.2 ? GOLD : RED;
  if (p.label) lab(tr(p.label), 540, 440, 46, INK, 1);
  shadowBox(x0 - 30, y0 - 30, w + 60, h + 60, 56, WHITE, 10); box(x0 + w + 30, y0 + h / 2 - 66, 44, 132, 16, DARK, 8);
  rr(x0, y0, w, h, 34); ctx.fillStyle = LIGHT; ctx.fill();
  ctx.save(); rr(x0, y0, w, h, 34); ctx.clip();
  ctx.fillStyle = col; ctx.fillRect(x0, y0, w * fill, h);
  if (charging && u < 1 && u > 0) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; const off = (c.lt * 160) % 80; for (let x = x0 - 80 + off; x < x0 + w * fill; x += 80) { ctx.beginPath(); ctx.moveTo(x, y0 + h); ctx.lineTo(x + 40, y0 + h); ctx.lineTo(x + 140, y0); ctx.lineTo(x + 100, y0); ctx.closePath(); ctx.fill(); } }
  if (cap < 1) { const lx = x0 + w * cap; ctx.fillStyle = '#B9BEC7'; ctx.fillRect(lx, y0, w - w * cap, h); ctx.strokeStyle = '#9AA0AA'; ctx.lineWidth = 10; for (let x = lx - h; x < x0 + w; x += 34) { ctx.beginPath(); ctx.moveTo(x, y0 + h); ctx.lineTo(x + h, y0); ctx.stroke(); }
    }
  ctx.restore();
  ctx.save(); rr(x0, y0, w, h, 34); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
  if (cap < 1) { const lx = x0 + w * cap; line([[lx, y0 - 10], [lx, y0 + h + 10]], RED, 8); }
  const pct = Math.round(v * 100); text(pct + '%', x0 + w * 0.4, y0 + h / 2 + 4, 120, w * fill > w * 0.4 + 150 ? WHITE : INK, 'center', 900, 320);
  if (charging && c.lt > a) { const b = 0.9 + 0.1 * Math.sin(c.lt * 8); ctx.save(); ctx.translate(x0 + w - 110, y0 + h / 2); ctx.scale(b, b); ctx.beginPath(); ctx.moveTo(10, -90); ctx.lineTo(-44, 12); ctx.lineTo(-2, 12); ctx.lineTo(-14, 90); ctx.lineTo(46, -16); ctx.lineTo(4, -16); ctx.closePath(); ctx.fillStyle = C.yellow; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
  if (!charging && u > 0 && u < 1) for (let i = 0; i < 4; i++) { const q = (c.lt * 0.8 + i / 4) % 1; ctx.globalAlpha = 1 - q; bolt(x0 + w + 120 + q * 60, y0 + 40 + i * 70 - q * 80, 0.35); ctx.globalAlpha = 1; }
  if (p.health) lab(tr(p.health.label || `${p.health.to ?? 80}% CAPACITY LEFT`), 540, 970, 50, RED, hk * 2);
  if (p.sub) lab(tr(p.sub), 540, p.health ? 1060 : 980, 44, INK, 1);
  if (p.cycles) { const cu = eio(seg(c.lt, 0.2, Math.max(1, c.d - 0.4))); shadowBox(250, 1070, 580, 140, 30, CREAM); text(Math.round((p.cycles.to || 500) * cu).toLocaleString('en-US'), 540, 1122, 64, INK); text(tr(p.cycles.label || 'CHARGE CYCLES'), 540, 1180, 30, MUTE, 'center', 900, 520); }
};
function bolt(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(10, -90); ctx.lineTo(-44, 12); ctx.lineTo(-2, 12); ctx.lineTo(-14, 90); ctx.lineTo(46, -16); ctx.lineTo(4, -16); ctx.closePath(); ctx.fillStyle = C.yellow; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }

// ─────────────────────────────── cooling ───────────────────────────────
SCENES.cooling = (p, c) => {
  tech(); const liquid = p.mode === 'liquid', hot = p.hot ? eo(c.k(p.hot.on, 0.6)) : 0, rx = liquid ? 330 : 400, top = 380, bot = 1120;
  const COLD = '#2F80ED';
  if (!liquid) {   // cold air in at the front (left), hot air out of the back (right) and up
    for (let i = 0; i < 4; i++) { const y = 520 + i * 160; flow([[80, y], [rx - 170, y]], COLD, 16, c.lt, 140); arrowHead(rx - 150, y, 0, 22, COLD); }
    for (let i = 0; i < 4; i++) { const y = 520 + i * 160, col = hot > 0.5 ? RED : ORANGE; flow([[rx + 175, y], [700, y], [760, y - 100]], col, 16 + hot * 6, c.lt, 140 + hot * 120); arrowHead(764, y - 108, -1.1, 22, col); }
    lab(tr('COLD AIR'), 190, 1190, 38, COLD, 1, 300); lab(tr('HOT AIR'), 790, 330, 38, hot > 0.5 ? RED : ORANGE, 1, 300);
    const tx = 920, ty0 = 520, ty1 = 1040, lvl = lerp(0.35, 0.92, hot);   // thermometer
    box(tx - 34, ty0 - 30, 68, ty1 - ty0 + 30, 34, WHITE, 7); circle(tx, ty1 + 30, 56, hot > 0.5 ? RED : ORANGE); ctx.beginPath(); ctx.arc(tx, ty1 + 30, 56, 0, TAU); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    rr(tx - 16, lerp(ty1, ty0, lvl), 32, ty1 + 30 - lerp(ty1, ty0, lvl), 16); ctx.fillStyle = hot > 0.5 ? RED : ORANGE; ctx.fill();
  } else {   // cold water in, hot water back to a cooling tower that loses some of it as vapour
    const wx = 850, wy = 720, wk = p.water ? eo(c.k(p.water.on, 0.6)) : 0;
    flow([[wx - 90, 980], [rx + 220, 980], [rx + 220, 900], [rx + 175, 900]], COLD, 26, c.lt, 120);
    flow([[rx + 175, 520], [rx + 220, 520], [rx + 220, 600], [wx - 90, 600]], RED, 26, c.lt, 120);
    lab(tr('COLD WATER'), 640, 1060, 32, COLD, 1, 260); lab(tr('HOT WATER'), 610, 450, 32, RED, 1, 250);
    shadowBox(wx - 110, wy - 240, 220, 480, 30, '#D4D9E0'); for (let i = 0; i < 6; i++) box(wx - 80, wy - 180 + i * 60, 160, 30, 8, '#AEB6C2', 0);
    fan(wx, wy - 270, 60, c.lt * 8); text(tr('TOWER'), wx, wy + 200, 34, INK, 'center', 900, 200);
    if (wk > 0) { for (let i = 0; i < 5; i++) { const u = (c.lt * 0.35 + i / 5) % 1; ctx.globalAlpha = wk * (1 - u) * 0.95; circle(wx + Math.sin(i * 2.1 + c.lt) * 30 * u, wy - 330 - u * 150, 26 + u * 36, WHITE); } ctx.globalAlpha = 1;
      if (p.water.label) lab(tr(p.water.label), 540, 1190, 46, COLD, wk); }
  }
  shadowBox(rx - 175, top, 350, bot - top, 24, DARK);
  for (let j = 0; j < 7; j++) { const y = top + 30 + j * 100; rr(rx - 150, y, 300, 80, 10); ctx.fillStyle = hot > 0.5 ? '#B8443C' : '#3B4D6C'; ctx.fill();
    fan(rx - 95, y + 40, 30, c.lt * (8 + hot * 10) + j); fan(rx - 25, y + 40, 30, c.lt * (8 + hot * 10) + j * 2);
    for (let q = 0; q < 3; q++) circle(rx + 60 + q * 26, y + 40, 7, Math.sin(c.lt * 5 + j * 1.7 + q) > 0 ? '#5BE38A' : '#2F6B4B'); }
  if (hot > 0) { ctx.save(); ctx.globalAlpha = hot * (0.22 + 0.1 * Math.sin(c.lt * 6)); rr(rx - 175, top, 350, bot - top, 24); ctx.fillStyle = RED; ctx.fill(); ctx.restore(); }
  if (p.label) lab(tr(p.label), rx, top - 50, 40, INK, 1, 380);
};

// ═════════════════════════ money and business ═════════════════════════
//   notify     a phone's lock screen; bank/app notifications drop in and stack (newest on top), a total pops
//              { items (up to 4): [{ app, title, amount, on, color, icon: '$' | '!' | '+' | letter }], date, total: { text, on, color } }
//   stock      a price line drawn over time with annotated events on their words, the latest value counting at its head
//              { points: [numbers], events: [{ i, label, on, color }], unit: '$', title, from, to (axis labels), color }
//   statement  a card statement printing its rows; the hidden fee gets a highlighter stroke, a red circle and a note
//              { title, card: '•••• 4021', rows: [[name, amount]], fee: { row, on, note }, total, due }
//   renewals   a month calendar; each subscription renews on its day and its money flies into a running total
//              { month, subs: [{ name, day, price, on, color }], total: { label, on } }
//   checkout   a checkout page: items, then fees added one by one in red while the total climbs; a cursor goes to pay
//              { title, items: [[name, price]], fees: [{ label, price, on }], button: 'PAY NOW', currency: '$' }
//   auction    an ad slot on a page and bidders racing up in a split-second auction; the winner's ad fills the slot
//              { slot: 'AD SLOT', bidders: [{ name, bid, color }], winOn, sold: 'SOLD FOR $2.10', currency: '$' }
const num = (s) => parseFloat(String(s).replace(/[^\d.\-]/g, '')) || 0;
const curOf = (s) => (/^[^\d\-]*/.exec(String(s))[0] || '').trim();
const decOf = (s) => ((/\.(\d+)/.exec(String(s)) || [, ''])[1]).length;
const money = (v, cur = '$', dec = 2) => cur + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
function appIcon(x, y, s, col, glyph) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); rr(-40, -40, 80, 80, 22); ctx.fillStyle = col; ctx.fill(); text(glyph || '$', 0, 3, 46, WHITE); ctx.restore();
}

// ─────────────────────────────── notify ───────────────────────────────
SCENES.notify = (p, c) => {
  tech(); const items = (p.items || []).slice(0, 4), up = pop(seg(c.lt, 0, 0.35));
  ctx.save(); ctx.translate(540, 760); ctx.scale(up, up);   // the phone, lock screen
  rr(-PW / 2 + 14, -PH / 2 + 20, PW, PH, 72); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
  rr(-PW / 2, -PH / 2, PW, PH, 72); ctx.fillStyle = '#1E222A'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  rr(-PW / 2 + 22, -PH / 2 + 22, PW - 44, PH - 44, 52); ctx.fillStyle = '#2F4A73'; ctx.fill();
  ctx.save(); rr(-PW / 2 + 22, -PH / 2 + 22, PW - 44, PH - 44, 52); ctx.clip(); circle(160, 300, 260, '#3A5A8A'); circle(-180, -260, 200, '#35527F'); ctx.restore();
  rr(-62, -PH / 2 + 38, 124, 32, 16); ctx.fillStyle = '#0B0D11'; ctx.fill();
  text('9:41', 0, -PH / 2 + 120, 100, WHITE); text(tr(p.date || 'FRIDAY'), 0, -PH / 2 + 182, 32, '#C9D6EA', 'center', 900, 360);
  ctx.restore();
  const ks = items.map((it, i) => eo(c.k(first(c, it.on, i), 0.45)));
  items.forEach((it, i) => {
    const k = ks[i]; if (k <= 0) return; let off = 0; for (let j = i + 1; j < items.length; j++) off += ks[j] * 152;   // newer cards push older ones down
    const y = lerp(360, 590, k) + off, col = colr(it.color, it.amount && String(it.amount).trim().startsWith('+') ? GREEN : RED);
    ctx.save(); ctx.globalAlpha = clamp(k * 2.5); ctx.translate(540, y);
    rr(-382, -58, 780, 140, 34); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill(); rr(-390, -70, 780, 140, 34); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    appIcon(-310, 0, 1, colr(it.iconColor, col), it.icon || '$');
    text(tr(it.app || 'BANK'), -250, -32, 28, MUTE, 'left', 900, 330); text(tr(it.time || 'now'), 360, -32, 26, MUTE, 'right', 900, 160);
    const am = it.amount ? tr(it.amount) : ''; ctx.font = '900 46px Inter'; const aw = am ? Math.min(240, ctx.measureText(am).width) : 0;
    text(tr(it.title || ''), -250, 20, 40, INK, 'left', 900, 600 - aw - (am ? 30 : 0)); if (am) text(am, 360, 20, 46, col, 'right', 900, 240);
    ctx.restore();
  });
  if (p.total) lab(tr(p.total.text), 540, 1190, 58, colr(p.total.color, RED), c.k(p.total.on, 0.3));
};

// ─────────────────────────────── stock ───────────────────────────────
SCENES.stock = (p, c) => {
  tech(); const pts = p.points?.length > 1 ? p.points : [40, 42, 41, 45, 52, 50, 58, 70, 66, 90], n = pts.length;
  const lo = Math.min(...pts), hi = Math.max(...pts), pad = (hi - lo) * 0.15 || 1, X0 = 170, X1 = 900, Y0 = 1060, Y1 = 470;
  const px = (i) => lerp(X0, X1, i / (n - 1)), py = (v) => lerp(Y0, Y1, (v - lo + pad) / (hi - lo + 2 * pad));
  const u = eio(seg(c.lt, 0.15, Math.max(1.4, c.d - 0.5))), head = u * (n - 1), up = pts[n - 1] >= pts[0], col = colr(p.color, up ? GREEN : RED);
  shadowBox(100, 330, 880, 860, 36, CREAM, 0);
  if (p.title) text(tr(p.title), 150, 395, 44, INK, 'left', 900, 560);
  ctx.strokeStyle = '#DDD8CC'; ctx.lineWidth = 4; for (let g = 0; g < 4; g++) { const y = lerp(Y0, Y1, g / 3); ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke(); }
  if (p.from) text(tr(p.from), X0, Y0 + 50, 32, MUTE, 'left', 900, 300); if (p.to) text(tr(p.to), X1, Y0 + 50, 32, MUTE, 'right', 900, 300);
  const at = (h) => { const i = Math.min(n - 2, Math.floor(h)), f = h - i; return [lerp(px(i), px(i + 1), f), lerp(py(pts[i]), py(pts[i + 1]), f)]; };
  const path = []; for (let i = 0; i <= Math.floor(head); i++) path.push([px(i), py(pts[i])]); path.push(at(head));
  ctx.beginPath(); ctx.moveTo(path[0][0], Y0); path.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(path.at(-1)[0], Y0); ctx.closePath(); ctx.globalAlpha = 0.18; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1;
  line(path, col, 12);
  (p.events || []).forEach((e, j) => { const i = clamp(Math.round(e.i ?? 0), 0, n - 1), a = e.on ? c.at(e.on) : 0, k = head >= i - 0.01 ? seg(c.lt, a, a + 0.3) : 0; if (k <= 0) return;
    const x = px(i), y = py(pts[i]), ec = colr(e.color, INK), above = y > (Y0 + Y1) / 2 || j % 2 === 0, ly = above ? Math.max(500, y - 170) : Math.min(1010, y + 150);
    ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.setLineDash([10, 10]); line([[x, y], [x, ly]], ec, 5); ctx.restore();
    circle(x, y, 20 * pop(k), ec); circle(x, y, 9 * pop(k), WHITE); lab(tr(e.label), x, ly, 34, ec, k, 340); });
  const [hx, hy] = at(head); circle(hx, hy, 18, col); ctx.beginPath(); ctx.arc(hx, hy, 18, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  const v = lerp(pts[Math.floor(head)], pts[Math.min(n - 1, Math.floor(head) + 1)], head - Math.floor(head)), unit = p.unit ?? '$', dec = Math.abs(hi) < 20 ? 2 : 0;
  if (u > 0.02) lab(unit + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (p.suffix || ''), Math.min(hx, 860), Math.max(430, hy - 70), 40, col, 1, 300);
};

// ─────────────────────────────── statement ───────────────────────────────
SCENES.statement = (p, c) => {
  tech(); const rows = (p.rows || []).slice(0, 7), fee = p.fee, fk = fee ? c.k(fee.on, 0.6) : 0, x0 = 150, w = 780, top = 340;
  const u = seg(c.lt, 0.1, Math.max(0.8, fee ? Math.min(c.at(fee.on) - 0.1, c.d * 0.6) : c.d * 0.6)), shown = rows.length * u, rh = 78;
  const h = 210 + rows.length * rh + 140;
  shadowBox(x0, top, w, h, 20, WHITE); ctx.save(); rr(x0, top, w, 120, [20, 20, 0, 0]); ctx.fillStyle = '#1F4FA3'; ctx.fill(); ctx.restore();
  text(tr(p.title || 'CARD STATEMENT'), x0 + 40, top + 48, 44, WHITE, 'left', 900, 480); text(p.card || '•••• 4021', x0 + w - 40, top + 48, 34, '#C9D6EA', 'right', 900, 220);
  text(tr(p.period || 'THIS MONTH'), x0 + 40, top + 92, 26, '#C9D6EA', 'left', 900, 400);
  text(tr('DESCRIPTION'), x0 + 40, top + 160, 26, MUTE, 'left'); text(tr('AMOUNT'), x0 + w - 40, top + 160, 26, MUTE, 'right');
  rows.forEach((r, i) => { const k = clamp(shown - i); if (k <= 0) return; const y = top + 230 + i * rh, isFee = fee && fee.row === i;
    if (isFee && fk > 0) { rr(x0 + 24, y - 34, (w - 48) * eo(clamp(fk * 1.6)), 68, 10); ctx.fillStyle = 'rgba(255,212,59,0.85)'; ctx.fill(); }
    ctx.save(); ctx.globalAlpha = k; text(tr(r[0]), x0 + 40, y, 38, INK, 'left', 900, 480); text(tr(r[1]), x0 + w - 40, y, 38, isFee && fk > 0 ? RED : INK, 'right', 900, 200); ctx.restore();
    if (i < rows.length - 1) { ctx.fillStyle = '#ECE8DE'; ctx.fillRect(x0 + 30, y + rh / 2, w - 60, 3); }
    if (isFee && fk > 0.3) { const q = eo(seg(fk, 0.3, 1)); ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(x0 + w - 120, y, 120, 52, -0.06, -Math.PI / 2, -Math.PI / 2 + TAU * q); ctx.stroke(); ctx.restore(); } });
  if (u >= 1 && p.total) { const y = top + 230 + rows.length * rh + 30; ctx.fillStyle = INK; ctx.fillRect(x0 + 30, y - 40, w - 60, 5); text(tr('TOTAL'), x0 + 40, y + 10, 44, INK, 'left'); text(tr(p.total), x0 + w - 40, y + 10, 44, INK, 'right', 900, 300); }
  if (fee?.note) lab(tr(fee.note), 540, Math.min(1190, top + h + 70), 50, RED, seg(fk, 0.5, 1) * 2);
};

// ─────────────────────────────── renewals ───────────────────────────────
SCENES.renewals = (p, c) => {
  tech(); const subs = (p.subs || []).slice(0, 8), x0 = 120, y0 = 400, cw = 120, ch = 104, cur = curOf(subs[0]?.price || '$') || '$';
  shadowBox(x0 - 20, y0 - 80, 880, 680, 30, WHITE); rr(x0 - 20, y0 - 80, 880, 80, [30, 30, 0, 0]); ctx.fillStyle = RED; ctx.fill();
  text(tr(p.month || 'THIS MONTH'), 540, y0 - 40, 44, WHITE, 'center', 900, 700);
  ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => text(d, x0 + cw * i + cw / 2, y0 + 26, 26, MUTE));
  const first0 = p.startDay ?? 2, days = p.days ?? 30, cell = (d) => { const j = d - 1 + first0; return [x0 + (j % 7) * cw, y0 + 52 + Math.floor(j / 7) * ch]; };
  for (let d = 1; d <= days; d++) { const [x, y] = cell(d); if (y > y0 + 52 + 4 * ch) continue; text(String(d), x + 22, y + 22, 24, '#9AA0AA', 'left'); }
  let total = 0;
  subs.forEach((s, i) => { const a = first(c, s.on, i), k = seg(c.lt, a, a + 0.4); if (k <= 0) return; const [x, y] = cell(clamp(s.day || 1, 1, days)), col = colr(s.color, [BLUE, PURPLE, GREEN, ORANGE, PINK][i % 5]);
    total += num(s.price) * eo(seg(c.lt, a + 0.3, a + 0.9));
    ctx.save(); ctx.translate(x + cw / 2, y + ch / 2 + 16); ctx.scale(pop(k), pop(k)); rr(-54, -32, 108, 64, 14); ctx.fillStyle = col; ctx.fill(); text(tr(s.name || ''), 0, -11, 21, WHITE, 'center', 900, 96); text(tr(s.price || ''), 0, 14, 23, WHITE, 'center', 900, 96);
    ctx.restore();
    const ring = seg(c.lt, a, a + 0.8); if (ring > 0 && ring < 1) { ctx.save(); ctx.globalAlpha = 1 - ring; ctx.beginPath(); ctx.arc(x + cw / 2, y + ch / 2 + 16, 60 + ring * 50, 0, TAU); ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.stroke(); ctx.restore(); }
    const fl = seg(c.lt, a + 0.3, a + 0.9); if (fl > 0 && fl < 1) { const [fx, fy] = fly(x + cw / 2, y + ch / 2, 540, 1130, eio(fl), 60); coin(fx, fy, 22, '$', 1); } });
  shadowBox(240, 1070, 600, 130, 30, CREAM); text(money(total, cur, 2), 540, 1118, 60, RED, 'center', 900, 520); text(tr(p.total?.label || 'PER MONTH'), 540, 1174, 28, MUTE, 'center', 900, 520);
};

// ─────────────────────────────── checkout ───────────────────────────────
SCENES.checkout = (p, c) => {
  tech(); const items = (p.items || []).slice(0, 3), fees = (p.fees || []).slice(0, 4), cur = p.currency ?? (curOf(items[0]?.[1] || '$') || '$');
  const x0 = 130, w = 820, rh = 92, up = pop(seg(c.lt, 0, 0.3)), h = 170 + items.length * rh + fees.length * 76 + 300, top = Math.max(330, 760 - h / 2);
  ctx.save(); ctx.translate(540, 760); ctx.scale(up, up); ctx.translate(-540, -760);
  shadowBox(x0, top, w, h, 30, WHITE); text(tr(p.title || 'CHECKOUT'), x0 + 40, top + 60, 48, INK, 'left', 900, 500);
  [0, 1, 2].forEach((i) => circle(x0 + w - 60 - i * 40, top + 60, 12, i === 0 ? GREEN : '#D4D9E0'));
  let total = 0; ctx.fillStyle = '#ECE8DE'; ctx.fillRect(x0 + 30, top + 110, w - 60, 3);
  items.forEach(([name, price], i) => { const y = top + 170 + i * rh; total += num(price); rr(x0 + 40, y - 34, 68, 68, 14); ctx.fillStyle = [BLUE, ORANGE, PURPLE][i % 3]; ctx.fill();
    text(tr(name), x0 + 130, y, 38, INK, 'left', 900, 460); text(tr(price), x0 + w - 40, y, 38, INK, 'right', 900, 200); });
  let y = top + 170 + items.length * rh;
  fees.forEach((f, i) => { const k = c.k(f.on, 0.4); if (k <= 0) return; total += num(f.price) * eo(k); const yy = y + i * 76;
    ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.translate((1 - eo(k)) * 120, 0); text('+ ' + tr(f.label), x0 + 40, yy, 36, RED, 'left', 900, 520); text(tr(f.price), x0 + w - 40, yy, 36, RED, 'right', 900, 200); ctx.restore(); });
  const ty = top + h - 210; ctx.fillStyle = INK; ctx.fillRect(x0 + 30, ty - 50, w - 60, 5);
  text(tr('TOTAL'), x0 + 40, ty, 50, INK, 'left'); text(money(total, cur, 2), x0 + w - 40, ty, 56, fees.some((f) => c.after(f.on)) ? RED : INK, 'right', 900, 360);
  const pulse = 1 + 0.03 * Math.sin(c.lt * 6); ctx.save(); ctx.translate(540, ty + 115); ctx.scale(pulse, pulse); shadowBox(-300, -56, 600, 112, 56, GREEN, 0); text(tr(p.button || 'PAY NOW'), 0, 2, 50, WHITE, 'center', 900, 520); ctx.restore();
  const cu = eio(seg(c.lt, c.d - 1.4, c.d - 0.5)); if (cu > 0) { const cx = lerp(900, 600, cu), cy = lerp(1300, ty + 135, cu); ctx.save(); ctx.translate(cx, cy); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 64); ctx.lineTo(16, 50); ctx.lineTo(28, 76); ctx.lineTo(40, 70); ctx.lineTo(28, 46); ctx.lineTo(48, 44); ctx.closePath(); ctx.fillStyle = WHITE; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
  ctx.restore();
};

// ─────────────────────────────── auction ───────────────────────────────
SCENES.auction = (p, c) => {
  tech(); const bs = (p.bidders || [{ name: 'SHOES', bid: 2.4 }, { name: 'BANK', bid: 3.1 }, { name: 'GAME', bid: 1.8 }]).slice(0, 4), n = bs.length;
  const win = p.winOn ? c.at(p.winOn) : c.d * 0.7, u = eio(seg(c.lt, 0.2, win)), wk = seg(c.lt, win, win + 0.4), max = Math.max(...bs.map((b) => b.bid)), wi = bs.findIndex((b) => b.bid === max), cur = p.currency ?? '$';
  // the page with its empty ad slot
  shadowBox(150, 330, 780, 330, 26, WHITE); rr(150, 330, 780, 56, [26, 26, 0, 0]); ctx.fillStyle = '#D4D9E0'; ctx.fill(); [0, 1, 2].forEach((i) => circle(190 + i * 34, 358, 10, [RED, GOLD, GREEN][i]));
  for (let i = 0; i < 3; i++) { rr(190, 420 + i * 60, 260, 26, 13); ctx.fillStyle = '#E3E7EE'; ctx.fill(); }
  const sc = colr(bs[wi]?.color, [BLUE, ORANGE, PURPLE, GREEN][wi % 4]);
  if (wk > 0) { rr(500, 410, 390, 220, 18); ctx.fillStyle = sc; ctx.globalAlpha = clamp(wk * 2); ctx.fill(); ctx.globalAlpha = 1; text(tr(bs[wi].name), 695, 500, 54, WHITE, 'center', 900, 340); text(tr('AD'), 695, 570, 30, 'rgba(255,255,255,0.8)'); }
  else { ctx.save(); ctx.setLineDash([16, 12]); rr(500, 410, 390, 220, 18); ctx.strokeStyle = MUTE; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); text(tr(p.slot || 'AD SLOT'), 695, 520, 44, MUTE, 'center', 900, 340); }
  // the bidders racing up
  const gap = 760 / n, base = 1060;
  bs.forEach((b, i) => { const x = 160 + gap / 2 + i * gap, col = colr(b.color, [BLUE, ORANGE, PURPLE, GREEN][i % 4]), lose = wk > 0 && i !== wi;
    const jitter = u < 1 ? Math.max(0, Math.sin(c.lt * 9 + i * 2)) * 0.06 : 0, v = b.bid * Math.min(1, u * (1 + jitter)), hgt = 300 * v / max, bw = Math.min(150, gap - 40);
    ctx.save(); ctx.globalAlpha = lose ? 0.45 : 1; rr(x - bw / 2, base - hgt, bw, hgt, 16); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    circle(x, base + 50, 34, col); ctx.beginPath(); ctx.arc(x, base + 50, 34, 0, TAU); ctx.stroke(); text(tr(b.name).slice(0, 1), x, base + 52, 34, WHITE);
    ctx.restore();
    lab(money(v, cur, 2), x, base - hgt - 46, 34, lose ? GREY : INK, 1, gap - 10);
    if (!lose) text(tr(b.name), x, base + 110, 30, isBold() ? WHITE : INK, 'center', 900, gap - 20);
    if (wk > 0 && i === wi) { tick(x + bw / 2, base - hgt, 30); } });
  if (p.sold) lab(tr(p.sold), 540, 645, 46, RED, wk * 2);
  const ms = Math.min(99, Math.round(u * 100)); if (wk <= 0) text(`${ms} ms`, 900, 358, 30, INK, 'right', 900, 200);
};

// ═════════════════════════ goods moving ═════════════════════════
//   supply     stops joined by roads with boxes moving between them; `jam` stops the flow at one stop and goods pile up
//              { stops: [{ icon: factory | ship | port | warehouse | store | truck | plane | house | dc, label, on }], jam: { at, on, label } }
//   ship       a container ship at sea, containers dropping onto the deck, its voyage on a strip above with a day counter
//              { containers: 24, from: 'CHINA', to: 'USA', days: { to: 30, label: 'DAYS AT SEA' }, arriveOn, label }
//   route      a delivery truck driving a street map, reaching each stop on its word (pin turns to a tick)
//              { stops: [{ label, on }], depot: 'WAREHOUSE', label }
const CARD = '#C8915A';
function crate(x, y, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); rr(-24, -20, 48, 40, 5); ctx.fillStyle = CARD; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#E8C9A0'; ctx.fillRect(-5, -20, 10, 40); ctx.restore(); }
/** places and vehicles, ~180 px wide at s = 1: factory · ship · port · warehouse · store · truck · plane · house · dc */
export function place(kind, x, y, s = 1, t = 0, col = BLUE) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
  if (kind === 'factory') {
    for (let i = 0; i < 4; i++) { const u = (t * 0.4 + i / 4) % 1; ctx.globalAlpha = (1 - u) * 0.8; circle(55 + u * 20, -110 - u * 70, 14 + u * 16, '#D4D9E0'); } ctx.globalAlpha = 1;
    box(40, -110, 30, 90, 4, '#8D97A6'); ctx.beginPath(); ctx.moveTo(-90, 60); ctx.lineTo(-90, -30); for (let i = 0; i < 3; i++) { ctx.lineTo(-90 + i * 60, -70); ctx.lineTo(-30 + i * 60, -30); } ctx.lineTo(90, 60); ctx.closePath(); ctx.fillStyle = '#D4D9E0'; ctx.fill(); ctx.stroke();
    for (let i = 0; i < 3; i++) box(-72 + i * 54, 0, 36, 30, 4, '#CFE6F5', 4);
  } else if (kind === 'ship' || kind === 'port') {
    if (kind === 'port') { line([[-60, 60], [-60, -90], [60, -90]], '#E39B3B', 12); line([[40, -90], [40, -40]], INK, 4); box(28, -40, 24, 18, 3, RED, 3); }
    ctx.beginPath(); ctx.moveTo(-90, 10); ctx.lineTo(90, 10); ctx.lineTo(70, 50); ctx.lineTo(-76, 50); ctx.closePath(); ctx.fillStyle = '#B5202E'; ctx.fill(); ctx.stroke();
    [RED, BLUE, GREEN, ORANGE, '#0E9AA7', PURPLE].forEach((cc, i) => box(-70 + (i % 3) * 44, -30 - Math.floor(i / 3) * 34 + 6, 40, 30, 3, cc, 3));
    box(62, -40, 22, 50, 3, WHITE, 4);
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-100 + (i + 1) * 70, 64); ctx.quadraticCurveTo(-65 + (i + 1) * 70, 50 + Math.sin(t * 3 + i) * 6, -30 + (i + 1) * 70, 64); ctx.strokeStyle = '#3A7BD5'; ctx.lineWidth = 7; ctx.stroke(); }
  } else if (kind === 'warehouse') {
    ctx.beginPath(); ctx.moveTo(-95, 60); ctx.lineTo(-95, -30); ctx.lineTo(0, -80); ctx.lineTo(95, -30); ctx.lineTo(95, 60); ctx.closePath(); ctx.fillStyle = '#E9E4D8'; ctx.fill(); ctx.stroke();
    box(-50, -10, 100, 70, 4, '#8D97A6', 5); for (let i = 0; i < 4; i++) ctx.fillRect(-46, 4 + i * 15, 92, 4); crate(-75, 40, 0.6); crate(78, 40, 0.6);
  } else if (kind === 'store') {
    box(-85, -40, 170, 100, 6, CREAM); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-90 + i * 30, -66); ctx.lineTo(-60 + i * 30, -66); ctx.lineTo(-60 + i * 30, -36); ctx.arc(-75 + i * 30, -36, 15, 0, Math.PI); ctx.closePath(); ctx.fillStyle = i % 2 ? WHITE : RED; ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); }
    box(-70, -10, 70, 50, 4, '#CFE6F5', 4); box(18, -10, 50, 70, 4, '#8C5A33', 4);
  } else if (kind === 'truck') {
    box(-95, -60, 120, 90, 8, WHITE); ctx.beginPath(); ctx.moveTo(30, -40); ctx.lineTo(70, -40); ctx.lineTo(95, -5); ctx.lineTo(95, 30); ctx.lineTo(30, 30); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
    box(46, -32, 28, 24, 4, '#CFE6F5', 4); [-60, 60].forEach((wx) => { circle(wx, 34, 22, INK); circle(wx, 34, 9, '#C9CDD4'); });
  } else if (kind === 'plane') {
    ctx.fillStyle = WHITE; ctx.beginPath(); ctx.ellipse(0, 0, 100, 22, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-40, 70); ctx.lineTo(-14, 70); ctx.lineTo(36, 6); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-82, -6); ctx.lineTo(-100, -54); ctx.lineTo(-80, -54); ctx.lineTo(-60, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); for (let i = 0; i < 5; i++) circle(10 + i * 16, -4, 4, '#3A4252');
  } else if (kind === 'house') {
    box(-60, -20, 120, 80, 4, WHITE); ctx.beginPath(); ctx.moveTo(-76, -16); ctx.lineTo(0, -80); ctx.lineTo(76, -16); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.stroke(); box(-14, 14, 28, 46, 3, '#8C5A33', 4); box(24, 0, 24, 22, 3, '#CFE6F5', 4);
  } else {   // dc: a data centre
    box(-90, -60, 180, 120, 8, '#D4D9E0'); for (let i = 0; i < 4; i++) { box(-74 + i * 40, -40, 30, 84, 4, '#2C3440', 0); for (let j = 0; j < 4; j++) circle(-59 + i * 40, -28 + j * 20, 4, Math.sin(t * 5 + i + j * 2) > 0 ? '#5BE38A' : '#2F6B4B'); }
  }
  ctx.restore();
}

// ─────────────────────────────── supply ───────────────────────────────
SCENES.supply = (p, c) => {
  tech();
  const st = (p.stops || [{ icon: 'factory', label: 'FACTORY' }, { icon: 'ship', label: 'SHIP' }, { icon: 'warehouse', label: 'WAREHOUSE' }, { icon: 'store', label: 'STORE' }]).slice(0, 5), n = st.length;
  const pos = st.map((s, i) => [n === 2 ? (i ? 780 : 300) : i % 2 ? 780 : 300, n === 2 ? 740 : lerp(470, 1010, i / (n - 1))]);
  const ks = st.map((s, i) => c.k(first(c, s.on, i), 0.35)), jam = p.jam, ja = jam ? clamp(jam.at ?? 1, 1, n - 1) : n, jk = jam ? eo(c.k(jam.on, 0.4)) : 0;
  for (let i = 0; i < n - 1; i++) { if (ks[i] <= 0 || ks[i + 1] <= 0) continue; const [a, b] = [pos[i], pos[i + 1]], k = eo(Math.min(ks[i], ks[i + 1])), e = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
    line([a, e], '#5B6470', 40); flow([a, e], '#E9E4D8', 6, c.lt, jk > 0 && i >= ja ? 0 : 90, [22, 20]);
    const stopped = jk > 0.5 && i >= ja - 1;
    if (k >= 1) for (let j = 0; j < 3; j++) { const u = stopped ? (i >= ja ? -1 : 0.62 + j * 0.1) : (c.lt * 0.4 + j / 3) % 1; if (u < 0) continue; const q = lerp(0.2, 0.8, u); crate(lerp(a[0], b[0], q), lerp(a[1], b[1], q) - 26, 0.9); } }
  st.forEach((s, i) => { const k = ks[i]; if (k <= 0) return; const [x, y] = pos[i], sc = pop(k), bad = jk > 0 && i === ja;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc * 1.2, sc * 1.2); shadowBox(-120, -100, 240, 200, 40, bad ? '#F8D9DC' : CREAM, 6); place(s.icon || 'warehouse', 0, 6, 0.95, c.lt); ctx.restore();
    lab(tr(bad && jam.label ? jam.label : s.label || ''), x, y + 152, 38, bad ? RED : INK, k, 360);
    if (bad) { bang(x + 134, y - 110, 36, jk); const m = Math.min(9, Math.floor(2 + jk * 3 + Math.max(0, c.lt - c.at(jam.on)) * 2.5)), [px, py] = pos[i - 1], L = Math.hypot(x - px, y - py), ux = (x - px) / L, uy = (y - py) / L;
      for (let q = 0; q < m; q++) { const col = Math.floor(q / 3), row = q % 3, d = 190 + col * 54; crate(x - ux * d + (row === 2 ? 27 * ux : 0), y - uy * d - 26 - (row === 1 ? 0 : 0) - (row === 2 ? 38 : 0) + (row === 1 ? 0 : 0), 1); if (row === 1) crate(x - ux * (d + 27), y - uy * (d + 27) - 26, 1); } } });
};

// ─────────────────────────────── ship ───────────────────────────────
SCENES.ship = (p, c) => {
  tech(); const arrive = p.arriveOn ? c.at(p.arriveOn) : c.d - 0.4, u = eio(seg(c.lt, 0.3, Math.max(0.9, arrive))), bob = Math.sin(c.lt * 2) * 6, roll = Math.sin(c.lt * 1.6) * 0.012;
  shadowBox(130, 330, 820, 190, 30, CREAM);
  ctx.save(); ctx.setLineDash([18, 14]); line([[230, 430], [850, 430]], '#9AA0AA', 8); ctx.restore(); line([[230, 430], [lerp(230, 850, u), 430]], INK, 8);
  [[230, p.from || 'CHINA'], [850, p.to || 'USA']].forEach(([x, l], i) => { circle(x, 430, 22, i ? (u >= 1 ? GREEN : '#9AA0AA') : RED); ctx.beginPath(); ctx.arc(x, 430, 22, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); text(tr(l), i ? 920 : 160, 482, 30, INK, i ? 'right' : 'left', 900, 230); });
  ctx.save(); ctx.translate(lerp(230, 850, u), 398); ctx.scale(0.36, 0.36); place('ship', 0, 0, 1, c.lt); ctx.restore();
  if (p.days) text(`${Math.round((p.days.to ?? 30) * u)} ${tr(p.days.label || 'DAYS AT SEA')}`, 540, 482, 32, RED, 'center', 900, 300);
  const SEA = '#1F4FA3', sea = (y0, amp, ph, col) => { ctx.beginPath(); ctx.moveTo(VIEW.x, VIEW.y + VIEW.h); for (let x = VIEW.x; x <= VIEW.x + VIEW.w; x += 30) ctx.lineTo(x, y0 + Math.sin(x / 80 + c.lt * 2 + ph) * amp); ctx.lineTo(VIEW.x + VIEW.w, VIEW.y + VIEW.h); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
  sea(1000, 10, 0, '#2F6FE0');
  ctx.save(); ctx.translate(540, 940 + bob); ctx.rotate(roll);
  const N = clamp(p.containers ?? 24, 1, 27), CC = [RED, BLUE, GREEN, ORANGE, '#0E9AA7', PURPLE, GOLD];
  for (let i = 0; i < N; i++) { const col = i % 9, row = Math.floor(i / 9), k = seg(c.lt, 0.05 + i * 0.05, 0.3 + i * 0.05); if (k <= 0) continue;
    const x = -230 + col * 66, y = -52 - row * 54 - (1 - eo(k)) * 300; ctx.globalAlpha = clamp(k * 3); box(x, y, 62, 50, 4, CC[(i * 4) % CC.length], 5); ctx.fillStyle = 'rgba(0,0,0,0.15)'; for (let q = 1; q < 4; q++) ctx.fillRect(x + q * 15, y + 6, 4, 38); ctx.globalAlpha = 1; }
  box(-390, -210, 120, 210, 8, WHITE, 7); for (let r = 0; r < 3; r++) box(-372, -186 + r * 56, 84, 26, 4, '#2C3440', 0); box(-350, -250, 40, 40, 4, RED, 6);
  ctx.beginPath(); ctx.moveTo(-420, 0); ctx.lineTo(440, 0); ctx.lineTo(380, 130); ctx.lineTo(-390, 130); ctx.closePath(); ctx.fillStyle = '#B5202E'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#7A141F'; ctx.fillRect(-396, 80, 790, 46);
  ctx.restore();
  for (let i = 0; i < 6; i++) { const q = (c.lt * 0.5 + i / 6) % 1; ctx.globalAlpha = 1 - q; ell(140 - q * 260, 1022 + i % 2 * 12, 40 + q * 30, 9, WHITE); } ctx.globalAlpha = 1;   // foam
  sea(1040, 12, 1.5, SEA);
  if (p.label) lab(tr(p.label), 540, 1180, 48, INK, 1);
};
function ell(x, y, rx, ry, fill) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }

// ─────────────────────────────── route ───────────────────────────────
const RX = [200, 420, 640, 860], RY = [450, 650, 850, 1050], ROUTE_STOPS = [[640, 450], [860, 650], [420, 850], [860, 1050], [200, 1050], [640, 850]];
function pin(x, y, s, col, done) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-40, -50, -40, -96, 0, -96); ctx.bezierCurveTo(40, -96, 40, -50, 0, 0); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  if (done) { ctx.strokeStyle = WHITE; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-14, -64); ctx.lineTo(-3, -52); ctx.lineTo(16, -76); ctx.stroke(); } else circle(0, -64, 13, WHITE);
  ctx.restore();
}
SCENES.route = (p, c) => {
  tech(); const st = (p.stops || [{ label: 'STOP 1' }, { label: 'STOP 2' }, { label: 'STOP 3' }]).slice(0, ROUTE_STOPS.length), n = st.length, depot = [200, 450];
  shadowBox(100, 350, 880, 800, 36, '#E3EED6', 0);
  ctx.save(); rr(100, 350, 880, 800, 36); ctx.clip();
  for (let bx = 0; bx < 5; bx++) for (let by = 0; by < 5; by++) { const x = 100 + bx * 220 - 110 + 30, y = 350 + by * 200 - 100 + 30, r = rnd(bx * 7 + by * 3); if (x < 60 || y < 300) continue;
    if (r < 0.2) { circle(x + 80, y + 70, 50, '#B9D8A0'); continue; } for (let q = 0; q < 2; q++) box(x + 18 + q * 76, y + 30, 60, 80, 8, ['#F4E3C8', '#E9D2D6', '#D7E3F2', '#EADFF5'][Math.floor(r * 4 + q) % 4], 0); }
  RX.forEach((x) => { line([[x, 300], [x, 1200]], '#FFFFFF', 46); }); RY.forEach((y) => { line([[60, y], [1020, y]], '#FFFFFF', 46); });
  ctx.restore();
  const T = st.map((s, i) => (s.on ? c.at(s.on) : lerp(1, c.d - 0.5, (i + 1) / n))), pts = [depot, ...ROUTE_STOPS.slice(0, n)];
  const legs = []; for (let i = 0; i < n; i++) { const [a, b] = [pts[i], pts[i + 1]]; legs.push([a, [b[0], a[1]], b]); }   // along the street, then across
  const posOn = (leg, q) => { const [a, m, b] = leg, l1 = Math.abs(m[0] - a[0]), l2 = Math.abs(b[1] - m[1]), d = q * (l1 + l2);
    return d <= l1 ? [lerp(a[0], m[0], l1 ? d / l1 : 1), a[1], m[0] >= a[0] ? 0 : Math.PI] : [m[0], lerp(m[1], b[1], l2 ? (d - l1) / l2 : 1), b[1] >= m[1] ? Math.PI / 2 : -Math.PI / 2]; };
  let truck = [depot[0], depot[1], 0];
  for (let i = 0; i < n; i++) { const t0 = i ? T[i - 1] + 0.25 : 0.2, q = eio(seg(c.lt, t0, Math.max(t0 + 0.3, T[i]))); if (q <= 0) break;
    const trail = [legs[i][0]]; for (let j = 0; j <= 20; j++) { const r = posOn(legs[i], q * j / 20); trail.push([r[0], r[1]]); } ctx.save(); ctx.setLineDash([16, 12]); line(trail, RED, 8); ctx.restore(); truck = posOn(legs[i], q); }
  ctx.save(); ctx.translate(depot[0], depot[1]); place('warehouse', 0, 0, 0.6); ctx.restore(); lab(tr(p.depot || 'WAREHOUSE'), depot[0] + 40, depot[1] - 90, 30, INK, 1, 280);
  st.forEach((s, i) => { const [x, y] = ROUTE_STOPS[i], done = c.lt >= T[i], k = done ? seg(c.lt, T[i], T[i] + 0.3) : 0;
    pin(x, y - 6, done ? 1 + 0.25 * Math.sin(Math.PI * clamp(k)) : 0.85, done ? GREEN : '#9AA0AA', done);
    if (s.label) lab(tr(s.label), x, y - 128, 30, done ? GREEN : INK, 1, 280); });
  ctx.save(); ctx.translate(truck[0], truck[1]); ctx.rotate(truck[2]); rr(-52, -28, 104, 56, 10); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fill();
  box(-56, -32, 80, 64, 8, WHITE, 6); box(26, -28, 34, 56, 8, ORANGE, 6); box(40, -22, 14, 44, 3, '#CFE6F5', 0); ctx.restore();
  if (p.label) lab(tr(p.label), 540, 1190, 44, INK, 1);
};

// ═════════════════════════ internet and apps ═════════════════════════
//   browser    a browser window loading a page; on its word it shows the status: an error code with the broken plug, or the page
//              { url: 'shop.example.com', status: 503, on, msg, title }
//   appstore   an app's store page: icon, rating stars, ratings count, rank; `on` downloads it; `drop` review-bombs the rating
//              { name, maker, rating: 4.7, ratings: '2.1M RATINGS', rank: '#1 IN FINANCE', color, glyph, on, drop: { to: 1.9, on, label } }
//   search     a search page: the query types in, links listed; the AI answer box grows on its word and pushes the links down
//              { query, links: [{ title, site }], ai: { on, text, label } }
//   thread     a phone message thread: bubbles arrive on their words (older ones scroll up), typing dots, "Read"
//              { name, msgs: [{ from: 'me' | 'them', text, on, typing }], read: { on } }
const STATUS = { 200: 'OK', 301: 'MOVED', 403: 'FORBIDDEN', 404: 'PAGE NOT FOUND', 429: 'TOO MANY REQUESTS', 500: 'SERVER ERROR', 502: 'BAD GATEWAY', 503: 'SERVICE UNAVAILABLE', 504: 'GATEWAY TIMEOUT' };
function windowFrame(x, y, w, h, url, typed = 1) {
  shadowBox(x, y, w, h, 28, WHITE); ctx.save(); rr(x, y, w, 120, [28, 28, 0, 0]); ctx.fillStyle = '#E3E7EE'; ctx.fill(); ctx.restore();
  [RED, GOLD, GREEN].forEach((cc, i) => circle(x + 40 + i * 34, y + 34, 11, cc));
  rr(x + 30, y + 60, w - 60, 46, 23); ctx.fillStyle = WHITE; ctx.fill();
  ctx.save(); ctx.translate(x + 58, y + 83); box(-9, -4, 18, 14, 3, GREEN, 0); ctx.beginPath(); ctx.arc(0, -4, 6, Math.PI, 0); ctx.strokeStyle = GREEN; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  const u = String(url); text(u.slice(0, Math.ceil(u.length * clamp(typed))), x + 80, y + 84, 28, MUTE, 'left', 900, w - 130);
  ctx.fillStyle = INK; ctx.fillRect(x, y + 118, w, 5);
}
// ─────────────────────────────── browser ───────────────────────────────
SCENES.browser = (p, c) => {
  tech(); const x = 110, y = 350, w = 860, h = 820, a = p.on ? c.at(p.on) : 1.4, k = seg(c.lt, a, a + 0.35);
  const code = +(p.status ?? 503), ok = code < 400, col = ok ? GREEN : RED;
  windowFrame(x, y, w, h, p.url || 'shop.example.com', seg(c.lt, 0, 0.6));
  const prog = k > 0 ? 1 : 0.8 * eo(seg(c.lt, 0.2, a)); rr(x, y + 123, (w) * prog, 8, 0); ctx.fillStyle = k > 0 ? col : BLUE; ctx.fill();
  if (k <= 0) {   // loading: skeleton rows shimmering and a spinner
    for (let i = 0; i < 5; i++) { rr(x + 50, y + 190 + i * 70, (w - 100) * (i ? 0.9 - (i % 3) * 0.15 : 0.5), 36, 18); ctx.fillStyle = '#ECEEF2'; ctx.fill(); }
    ctx.save(); const sh = ((c.lt * 0.8) % 1.4) - 0.2; ctx.globalAlpha = 0.6; ctx.fillStyle = WHITE; ctx.fillRect(x + w * sh, y + 170, 80, 380); ctx.restore();
    ctx.beginPath(); ctx.arc(540, y + 650, 56, c.lt * 6, c.lt * 6 + 4.4); ctx.strokeStyle = BLUE; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.stroke(); return;
  }
  const q = pop(k);
  if (ok) { ctx.save(); ctx.globalAlpha = clamp(k * 2); rr(x + 40, y + 160, w - 80, 260, 20); ctx.fillStyle = BLUE; ctx.fill(); text(tr(p.title || 'WELCOME'), 540, y + 290, 64, WHITE, 'center', 900, w - 160);
    for (let i = 0; i < 3; i++) { rr(x + 40 + i * 270, y + 450, 240, 230, 18); ctx.fillStyle = ['#FDE7C8', '#DFF2E3', '#E6E0F6'][i]; ctx.fill(); } ctx.restore(); }
  else { ctx.save(); ctx.translate(540, y + 330); ctx.scale(q, q); text(String(code), 0, 0, 220, RED); ctx.restore();
    ctx.save(); ctx.translate(540, y + 600); const gapx = 40 + 16 * Math.sin(c.lt * 3);   // an unplugged cable
    line([[-380, 0], [-gapx - 70, 0]], INK, 14); box(-gapx - 80, -36, 80, 72, 12, '#56606E', 6); line([[-gapx, -18], [-gapx + 26, -18]], INK, 10); line([[-gapx, 18], [-gapx + 26, 18]], INK, 10);
    line([[gapx + 70, 0], [380, 0]], INK, 14); box(gapx, -36, 80, 72, 12, '#56606E', 6);
    for (let i = 0; i < 3; i++) { const an = -1.2 + i * 1.2; line([[Math.cos(an) * 30, Math.sin(an) * 30 - 70], [Math.cos(an) * 56, Math.sin(an) * 56 - 70]], GOLD, 8); } ctx.restore(); }
  lab(`${code} ${tr(p.msg || STATUS[code] || '')}`, 540, y + 750, 44, col, k * 2, 760);
};

// ─────────────────────────────── appstore ───────────────────────────────
function star(x, y, r, frac, col = GOLD) {
  const path = () => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr2 = i % 2 ? r * 0.45 : r, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(x + Math.cos(an) * rr2, y + Math.sin(an) * rr2); } ctx.closePath(); };
  path(); ctx.fillStyle = '#E3E7EE'; ctx.fill(); if (frac > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - r, y - r, 2 * r * clamp(frac), 2 * r); ctx.clip(); path(); ctx.fillStyle = col; ctx.fill(); ctx.restore(); }
  path(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
}
SCENES.appstore = (p, c) => {
  tech(); const col = colr(p.color, BLUE), x = 110, y = 340, w = 860, dk = p.drop ? eio(c.k(p.drop.on, 1.2)) : 0, rating = lerp(p.rating ?? 4.7, p.drop?.to ?? p.rating ?? 4.7, dk);
  shadowBox(x, y, w, 860, 36, WHITE);
  ctx.save(); ctx.translate(x + 150, y + 150); rr(-100, -100, 200, 200, 48); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); text(tr(p.glyph || (p.name || 'A').slice(0, 1)), 0, 6, 110, WHITE); ctx.restore();
  text(tr(p.name || 'APP NAME'), x + 290, y + 90, 56, INK, 'left', 900, 520); text(tr(p.maker || 'MAKER INC.'), x + 290, y + 145, 30, MUTE, 'left', 900, 520);
  const dl = p.on ? seg(c.lt, c.at(p.on), c.at(p.on) + 1.4) : 0;
  if (dl <= 0) { shadowBox(x + 290, y + 185, 180, 70, 35, col, 0); text(tr(p.price || 'GET'), x + 380, y + 221, 36, WHITE, 'center', 900, 150); }
  else if (dl < 1) { ctx.beginPath(); ctx.arc(x + 330, y + 220, 32, 0, TAU); ctx.strokeStyle = '#E3E7EE'; ctx.lineWidth = 10; ctx.stroke(); ctx.beginPath(); ctx.arc(x + 330, y + 220, 32, -Math.PI / 2, -Math.PI / 2 + TAU * dl); ctx.strokeStyle = col; ctx.stroke(); box(x + 320, y + 210, 20, 20, 3, col, 0); }
  else { shadowBox(x + 290, y + 185, 180, 70, 35, '#E3E7EE', 0); text(tr('OPEN'), x + 380, y + 221, 36, col, 'center', 900, 150); }
  ctx.fillStyle = '#ECE8DE'; ctx.fillRect(x + 40, y + 300, w - 80, 4);
  text(rating.toFixed(1), x + 70, y + 390, 96, dk > 0.5 ? RED : INK, 'left', 900, 200);
  for (let i = 0; i < 5; i++) star(x + 290 + i * 62, y + 370, 26, rating - i, dk > 0.5 ? RED : GOLD);
  text(tr(p.ratings || '2.1M RATINGS'), x + 290, y + 425, 28, MUTE, 'left', 900, 330);
  if (p.rank) lab(tr(p.rank), x + w - 160, y + 390, 32, INK, 1, 300);
  for (let i = 0; i < 3; i++) { const sx = x + 60 + i * 260; box(sx, y + 500, 220, 320, 26, ['#EEF3FB', '#FDF1DC', '#E6F4EA'][i], 6); rr(sx + 24, y + 530, 172, 120, 14); ctx.fillStyle = col; ctx.globalAlpha = 0.35 + i * 0.2; ctx.fill(); ctx.globalAlpha = 1; for (let j = 0; j < 3; j++) { rr(sx + 24, y + 680 + j * 40, 172 - j * 36, 20, 10); ctx.fillStyle = '#D4D9E0'; ctx.fill(); } }
  if (p.drop) { for (let i = 0; i < 3; i++) { const kk = seg(dk, 0.1 + i * 0.2, 0.4 + i * 0.2); if (kk <= 0) continue; const ry = y + 540 + i * 100, rx = lerp(1200, x + 130 + i * 30, eo(kk));
      ctx.save(); ctx.translate(rx, ry); ctx.rotate(-0.03 + i * 0.03); shadowBox(0, 0, 560, 86, 20, '#FFF0F1', 5); star(40, 43, 20, 1, RED); for (let s = 1; s < 5; s++) star(40 + s * 46, 43, 20, 0); rr(270, 32, 250, 22, 11); ctx.fillStyle = '#E8B4BA'; ctx.fill(); ctx.restore(); }
    if (p.drop.label) lab(tr(p.drop.label), 540, 1180, 48, RED, seg(dk, 0.5, 0.8) * 2); }
};

// ─────────────────────────────── search ───────────────────────────────
SCENES.search = (p, c) => {
  tech(); const x = 110, y = 340, w = 860, h = 790, q = tr(p.query || 'how does it work'), ty = seg(c.lt, 0, Math.min(1.2, 0.08 * q.length)), ak = p.ai ? eio(c.k(p.ai.on, 0.8)) : 0, AH = 420 * ak;
  shadowBox(x, y, w, h, 30, WHITE);
  ctx.save(); rr(x, y, w, h, 30); ctx.clip();
  rr(x + 40, y + 40, w - 80, 90, 45); ctx.fillStyle = WHITE; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#D4D9E0'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 92, y + 80, 18, 0, TAU); ctx.strokeStyle = MUTE; ctx.lineWidth = 7; ctx.stroke(); line([[x + 105, y + 94], [x + 120, y + 109]], MUTE, 7);
  text(q.slice(0, Math.ceil(q.length * ty)) + (ty < 1 && Math.floor(c.lt * 3) % 2 ? '|' : ''), x + 140, y + 86, 38, INK, 'left', 900, w - 220);
  let yy = y + 170;
  if (ak > 0) { rr(x + 40, yy, w - 80, AH - 20, 24); ctx.fillStyle = '#EEE9FB'; ctx.fill(); ctx.save(); rr(x + 40, yy, w - 80, AH - 20, 24); ctx.clip();
    ctx.save(); ctx.translate(x + 90, yy + 52); ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 8 : 24, an = i * Math.PI / 4 - Math.PI / 2; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.fillStyle = PURPLE; ctx.fill(); ctx.restore();
    text(tr('AI OVERVIEW'), x + 130, yy + 54, 32, PURPLE, 'left', 900, 400);
    if (p.ai.text) { ctx.save(); ctx.translate(0, 0); const t2 = tr(p.ai.text); wrapLeft(t2.slice(0, Math.ceil(t2.length * seg(c.lt, c.at(p.ai.on) + 0.3, c.at(p.ai.on) + 1.6))), x + 80, yy + 120, 36, INK, w - 160, 5); ctx.restore(); }
    else for (let i = 0; i < 5; i++) { rr(x + 80, yy + 110 + i * 52, (w - 160) * (i === 4 ? 0.5 : 0.95 - (i % 2) * 0.1), 24, 12); ctx.fillStyle = '#CFC4F2'; ctx.fill(); }
    ctx.restore(); yy += AH; }
  (p.links || [{ title: 'The full guide', site: 'site-one.com' }, { title: 'Expert review', site: 'site-two.com' }, { title: 'What buyers say', site: 'forum.example' }, { title: 'Best picks 2026', site: 'site-four.com' }]).slice(0, 5).forEach((l, i) => {
    const ly = yy + i * 165; if (ly > y + h) return;
    circle(x + 62, ly + 18, 14, ['#E39B3B', '#3FA45B', '#8C6BC9', '#0E9AA7', RED][i % 5]); text(tr(l.site || ''), x + 88, ly + 18, 26, MUTE, 'left', 900, 600);
    text(tr(l.title || ''), x + 48, ly + 66, 40, '#1F4FA3', 'left', 900, w - 100);
    for (let j = 0; j < 2; j++) { rr(x + 48, ly + 102 + j * 32, (w - 100) * (j ? 0.6 : 0.92), 18, 9); ctx.fillStyle = '#E3E7EE'; ctx.fill(); } });
  ctx.restore();
  if (ak > 0.6 && p.ai?.label) { lab(tr(p.ai.label), 540, 1190, 46, RED, seg(ak, 0.6, 1) * 2); }
};
function wrapLeft(s, x, y, size, color, maxW, maxLines = 4, weight = 900, lh = 1.25) {
  ctx.font = `${weight} ${size}px Inter`; const rows = []; let cur = '';
  for (const w of String(s).split(' ')) { const t2 = cur ? cur + ' ' + w : w; if (ctx.measureText(t2).width > maxW && cur) { rows.push(cur); cur = w; } else cur = t2; }
  rows.push(cur); ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; rows.slice(0, maxLines).forEach((r, i) => ctx.fillText(r, x, y + i * size * lh));
}

// ─────────────────────────────── thread ───────────────────────────────
function bubbleRows(s, maxW, size) { ctx.font = `900 ${size}px Inter`; const rows = []; let cur = ''; for (const w of String(s).split(' ')) { const t2 = cur ? cur + ' ' + w : w; if (ctx.measureText(t2).width > maxW && cur) { rows.push(cur); cur = w; } else cur = t2; } rows.push(cur); return rows; }
SCENES.thread = (p, c) => {
  tech(); const x = 130, y = 330, w = 820, h = 880, size = 40, msgs = p.msgs || [];
  shadowBox(x, y, w, h, 44, WHITE);
  ctx.save(); rr(x, y, w, 130, [44, 44, 0, 0]); ctx.fillStyle = '#F2F4F7'; ctx.fill(); ctx.restore(); ctx.fillStyle = '#E3E7EE'; ctx.fillRect(x, y + 128, w, 3);
  const nm = tr(p.name || 'ALEX'); circle(x + 80, y + 66, 40, colr(p.color, PURPLE)); text(nm.slice(0, 1), x + 80, y + 69, 40, WHITE); text(nm, x + 140, y + 50, 40, INK, 'left', 900, 520); text(tr(p.status || 'online'), x + 140, y + 92, 26, GREEN, 'left', 900, 300);
  rr(x + 30, y + h - 96, w - 60, 66, 33); ctx.fillStyle = '#F2F4F7'; ctx.fill(); text(tr('Message'), x + 70, y + h - 62, 28, '#9AA0AA', 'left', 900, 400); circle(x + w - 66, y + h - 63, 26, BLUE);
  // visible messages: a typing bubble only until the next message lands
  const ks = msgs.map((m, i) => c.k(first(c, m.on, i, 0.3), 0.35)), items = [];
  msgs.forEach((m, i) => { if (ks[i] <= 0) return; if (m.typing && msgs.slice(i + 1).some((n, j) => ks[i + 1 + j] > 0)) return;
    const rows = m.typing ? [''] : bubbleRows(tr(m.text || ''), 520, size), bw = m.typing ? 150 : Math.max(...rows.map((r) => (ctx.font = `900 ${size}px Inter`, ctx.measureText(r).width))) + 56, bh = m.typing ? 84 : rows.length * size * 1.2 + 40;
    items.push({ m, rows, bw: Math.min(600, bw), bh, k: ks[i] }); });
  ctx.save(); ctx.beginPath(); ctx.rect(x, y + 132, w, h - 240); ctx.clip();
  let by = y + h - 130; const readK = p.read ? c.k(p.read.on, 0.3) : 0;
  for (let j = items.length - 1; j >= 0; j--) { const it = items[j], me = it.m.from === 'me', e = eo(it.k), bx = me ? x + w - 40 - it.bw : x + 40;
    if (me && j === items.length - 1 && readK > 0) { text(tr('Read'), x + w - 44, by - 14, 24, MUTE, 'right', 900, 200); by -= 34; }
    const top = by - it.bh * e; ctx.save(); ctx.globalAlpha = clamp(it.k * 2); ctx.translate(bx + (me ? it.bw : 0), by); ctx.scale(lerp(0.7, 1, e), lerp(0.7, 1, e)); ctx.translate(-(bx + (me ? it.bw : 0)), -by);
    rr(bx, by - it.bh, it.bw, it.bh, 34); ctx.fillStyle = me ? BLUE : '#E9ECF1'; ctx.fill();
    ctx.beginPath(); if (me) { ctx.moveTo(bx + it.bw - 30, by - 20); ctx.quadraticCurveTo(bx + it.bw + 4, by + 4, bx + it.bw + 12, by); ctx.lineTo(bx + it.bw - 4, by - 30); } else { ctx.moveTo(bx + 30, by - 20); ctx.quadraticCurveTo(bx - 4, by + 4, bx - 12, by); ctx.lineTo(bx + 4, by - 30); } ctx.fill();
    if (it.m.typing) for (let d = 0; d < 3; d++) circle(bx + 45 + d * 30, by - it.bh / 2 - Math.max(0, Math.sin(c.lt * 8 - d)) * 8, 10, '#9AA0AA');
    else it.rows.forEach((r, q) => text(r, bx + 28, by - it.bh + 20 + size * 0.6 + q * size * 1.2, size, me ? WHITE : INK, 'left', 900, 540));
    ctx.restore(); by = top - 24; }
  ctx.restore();
};

// ═════════════════════════ systems, security, time ═════════════════════════
//   outage     a network of servers with traffic flowing; on its word one node fails and the failure spreads hop by hop
//              { origin: 0 (0 = the hub, 1-5 inner ring, 6-11 outer), on, labels: ['DNS', ...] (nodes 0..), speed: 0.5 s a hop,
//                hops (how far it spreads), counter: { to, label } }
//   gauge      a big dial: the needle swings to the value on its word and a display counts it
//              { kind: 'power' | 'water' | 'heat' | 'speed', value: { from, to, on }, max, unit: 'MW', label, equiv: { text, on } }
//   robot      'arm': a robot arm picks boxes off a conveyor and stacks them, a counter running; 'fleet': warehouse robots
//              carrying shelves round the aisles (top view)   { mode: 'arm' | 'fleet', count: { label, per }, label }
//   countdown  a clock spinning (time-lapse) while the remaining time drains and a display counts down; red alarm at the end
//              { from: 30, to: 0, unit: 'DAYS', label, on, spin: 1 }
//   breach     a login card whose password gets cracked character by character, the lock bursts open, leaked rows stream out
//              { email, password, crackOn, count: { to, label, on }, site }
const NODE_POS = (() => { const P = [[540, 760]]; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; P.push([540 + Math.cos(a) * 230, 760 + Math.sin(a) * 210]); }
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 3 + i * TAU / 6 + 0.25; P.push([540 + Math.cos(a) * 410, 760 + Math.sin(a) * 345]); } return P; })();
const NODE_EDGES = (() => { const E = []; for (let i = 1; i <= 5; i++) { E.push([0, i]); E.push([i, i % 5 + 1]); }
  for (let j = 6; j < 12; j++) { const near = [1, 2, 3, 4, 5].sort((a, b) => Math.hypot(NODE_POS[a][0] - NODE_POS[j][0], NODE_POS[a][1] - NODE_POS[j][1]) - Math.hypot(NODE_POS[b][0] - NODE_POS[j][0], NODE_POS[b][1] - NODE_POS[j][1])); E.push([j, near[0]], [j, near[1]]); } return E; })();
// ─────────────────────────────── outage ───────────────────────────────
SCENES.outage = (p, c) => {
  tech(); const o = clamp(p.origin ?? 0, 0, 11), a = p.on ? c.at(p.on) : 1, sp = p.speed ?? 0.5, maxH = p.hops ?? 9;
  const hop = Array(12).fill(99); hop[o] = 0; for (let r = 0; r < 12; r++) for (const [u, v] of NODE_EDGES) { hop[v] = Math.min(hop[v], hop[u] + 1); hop[u] = Math.min(hop[u], hop[v] + 1); }
  const dead = hop.map((h) => (h <= maxH ? seg(c.lt, a + h * sp, a + h * sp + 0.3) : 0)), up = pop(seg(c.lt, 0, 0.4));
  shadowBox(110, 360, 860, 800, 40, NIGHT, 0);
  NODE_EDGES.forEach(([u, v], i) => { const [x0, y0] = NODE_POS[u], [x1, y1] = NODE_POS[v], bad = dead[u] > 0.5 || dead[v] > 0.5;
    if (bad) { ctx.save(); ctx.setLineDash([12, 12]); line([[x0, y0], [x1, y1]], '#8A2A33', 6); ctx.restore(); return; }
    line([[x0, y0], [x1, y1]], '#3B4D6C', 8); const q = (c.lt * 0.7 + i * 0.37) % 1, dir = i % 2; circle(lerp(x0, x1, dir ? q : 1 - q), lerp(y0, y1, dir ? q : 1 - q), 9, '#5BE38A'); });
  NODE_POS.forEach(([x, y], i) => { const d = dead[i], s = (i ? 1 : 1.5) * up, hit = d > 0 && d < 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); rr(-42, -42, 84, 84, 18); ctx.fillStyle = d > 0.5 ? RED : '#2C3A52'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = d > 0.5 ? '#FF8A8A' : '#5B6F94'; ctx.stroke();
    for (let q = 0; q < 3; q++) { rr(-28, -26 + q * 20, 56, 12, 4); ctx.fillStyle = d > 0.5 ? '#8A1D28' : '#3E5172'; ctx.fill(); circle(20, -20 + q * 20, 4, d > 0.5 ? '#FFD0D0' : Math.sin(c.lt * 6 + i + q) > 0 ? '#5BE38A' : '#2F6B4B'); }
    ctx.restore();
    if (hit) { ctx.save(); ctx.globalAlpha = 1 - d; ctx.beginPath(); ctx.arc(x, y, 50 + d * 90, 0, TAU); ctx.strokeStyle = RED; ctx.lineWidth = 10; ctx.stroke(); ctx.restore(); }
    const l = (p.labels || [])[i]; if (l) lab(tr(l), x, y + (i ? 78 : 100), 28, d > 0.5 ? RED : INK, up, 240); });
  if (dead[o] > 0) bang(NODE_POS[o][0] + 50, NODE_POS[o][1] - 54, 28, dead[o]);
  if (p.counter) { const frac = dead.reduce((s2, d) => s2 + d, 0) / 12; lab(`${Math.round((p.counter.to ?? 100) * frac).toLocaleString('en-US')} ${tr(p.counter.label || 'SITES DOWN')}`, 540, 1195, 46, RED, clamp(dead[o] * 3)); }
};

// ─────────────────────────────── gauge ───────────────────────────────
function glyph(kind, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = 6; ctx.strokeStyle = INK;
  if (kind === 'water') { ctx.beginPath(); ctx.moveTo(0, -60); ctx.bezierCurveTo(44, 0, 40, 46, 0, 46); ctx.bezierCurveTo(-40, 46, -44, 0, 0, -60); ctx.fillStyle = '#2F80ED'; ctx.fill(); ctx.stroke(); }
  else if (kind === 'heat') { ctx.beginPath(); ctx.moveTo(0, -64); ctx.bezierCurveTo(50, -10, 40, 46, 0, 46); ctx.bezierCurveTo(-40, 46, -50, 0, -14, -30); ctx.quadraticCurveTo(-6, -6, 0, -64); ctx.fillStyle = ORANGE; ctx.fill(); ctx.stroke(); }
  else if (kind === 'speed') { ctx.beginPath(); ctx.moveTo(-40, -50); ctx.lineTo(40, 0); ctx.lineTo(-40, 50); ctx.closePath(); ctx.fillStyle = BLUE; ctx.fill(); ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(10, -64); ctx.lineTo(-30, 8); ctx.lineTo(0, 8); ctx.lineTo(-10, 64); ctx.lineTo(34, -12); ctx.lineTo(4, -12); ctx.closePath(); ctx.fillStyle = C.yellow; ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
SCENES.gauge = (p, c) => {
  tech(); const vv = p.value || { from: 0, to: 80 }, max = p.max ?? Math.max(100, (vv.to ?? 80) * 1.25), a = soon(c, vv.on, 0.6), u = eio(seg(c.lt, a, a + 1.2));
  const v = lerp(vv.from ?? 0, vv.to ?? 80, u), f = clamp(v / max) + (u < 1 && u > 0 ? Math.sin(c.lt * 30) * 0.004 : Math.sin(c.lt * 2) * 0.003), cx = 540, cy = 800, R = 330;
  if (p.label) lab(tr(p.label), 540, 340, 46, INK, 1);
  ctx.beginPath(); ctx.arc(cx, cy, R + 50, Math.PI, 0); ctx.lineTo(cx + R + 50, cy + 40); ctx.lineTo(cx - R - 50, cy + 40); ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.save(); ctx.translate(8, 12); ctx.fill(); ctx.restore(); ctx.fillStyle = WHITE; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  [[0, 0.6, GREEN], [0.6, 0.85, GOLD], [0.85, 1, RED]].forEach(([a0, a1, col]) => { ctx.beginPath(); ctx.arc(cx, cy, R - 20, Math.PI + a0 * Math.PI, Math.PI + a1 * Math.PI); ctx.strokeStyle = col; ctx.lineWidth = 56; ctx.lineCap = 'butt'; ctx.stroke(); });
  for (let i = 0; i <= 10; i++) { const an = Math.PI + i * Math.PI / 10; line([[cx + Math.cos(an) * (R - 70), cy + Math.sin(an) * (R - 70)], [cx + Math.cos(an) * (R - 100), cy + Math.sin(an) * (R - 100)]], INK, 6); }
  glyph(p.kind || 'power', cx, cy - 150, 0.9);
  const an = Math.PI + f * Math.PI; ctx.save(); ctx.translate(cx, cy); ctx.rotate(an); ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(R - 40, 0); ctx.lineTo(0, 16); ctx.closePath(); ctx.fillStyle = RED; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
  circle(cx, cy, 34, INK); circle(cx, cy, 14, '#9AA0AA');
  box(300, 880, 480, 150, 24, SCR, 8); const dec = (vv.to ?? 80) < 10 ? 1 : 0;
  text(v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (p.unit ? ' ' + tr(p.unit) : ''), 540, 958, 80, '#7CF29A', 'center', 900, 430);
  if (p.equiv) lab(tr(p.equiv.text), 540, 1130, 48, INK, c.k(p.equiv.on, 0.3));
};

// ─────────────────────────────── robot ───────────────────────────────
function arm2(sx, sy, tx, ty, L1, L2) {   // two-link inverse kinematics, elbow up: returns the elbow and the hand
  const d = clamp(Math.hypot(tx - sx, ty - sy), Math.abs(L1 - L2) + 1, L1 + L2 - 1), b = Math.atan2(ty - sy, tx - sx), k = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const e1 = [sx + Math.cos(b - k) * L1, sy + Math.sin(b - k) * L1], e2 = [sx + Math.cos(b + k) * L1, sy + Math.sin(b + k) * L1], e = e1[1] < e2[1] ? e1 : e2;
  return { e, h: [e[0] + (tx - e[0]) * L2 / Math.max(1, Math.hypot(tx - e[0], ty - e[1])), e[1] + (ty - e[1]) * L2 / Math.max(1, Math.hypot(tx - e[0], ty - e[1]))] };
}
function link(a, b) { line([a, b], INK, 64); line([a, b], ORANGE, 48); }
SCENES.robot = (p, c) => {
  tech();
  if (p.mode === 'fleet') {   // top view: shelves in a grid, robots carrying them round the aisles
    shadowBox(110, 360, 860, 800, 36, '#D9DCE2', 0);
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) { const x = 190 + q * 260, y = 450 + r * 240; box(x, y, 180, 140, 12, '#8C5A33', 6); for (let i = 0; i < 6; i++) box(x + 16 + (i % 3) * 54, y + 16 + Math.floor(i / 3) * 60, 40, 46, 4, [CARD, '#E8C9A0', '#B5824F'][(i + r + q) % 3], 0); }
    for (let i = 0; i < 6; i++) { const sp = 0.09 + 0.02 * (i % 2), u = (c.lt * sp + i * 0.31) % 1, fwd = i % 2 === 0, vert = i >= 4;   // 4 cross aisles, 2 long aisles
      const x = vert ? [410, 670][i - 4] : fwd ? lerp(150, 930, u) : lerp(930, 150, u), y = vert ? (fwd ? lerp(400, 1120, u) : lerp(1120, 400, u)) : [405, 630, 870, 1110][i], ang = vert ? (fwd ? Math.PI / 2 : -Math.PI / 2) : fwd ? 0 : Math.PI;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); circle(0, 0, 44, ORANGE); ctx.beginPath(); ctx.arc(0, 0, 44, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      if (i % 3 !== 1) { box(-30, -30, 60, 60, 8, '#8C5A33', 5); } else { ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(8, -14); ctx.lineTo(8, 14); ctx.closePath(); ctx.fillStyle = INK; ctx.fill(); } ctx.restore(); }
    if (p.label) lab(tr(p.label), 540, 1190, 44, INK, 1); return;
  }
  const T = p.period ?? 2.4, n = Math.floor(c.lt / T), ph = (c.lt / T) % 1, S = [600, 720], P = [440, 900], H = [600, 520], stackN = (m) => m % 6;
  const placed = n + (ph > 0.84 ? 1 : 0), Q = (m) => [830, 970 - stackN(m) * 46];
  const lerp2 = (A, B, q) => [lerp(A[0], B[0], eio(q)), lerp(A[1], B[1], eio(q))];
  const q = Q(n), tgt = ph < 0.25 ? lerp2(H, P, ph / 0.25) : ph < 0.35 ? P : ph < 0.6 ? lerp2(P, H, (ph - 0.35) / 0.25) : ph < 0.8 ? lerp2(H, q, (ph - 0.6) / 0.2) : ph < 0.88 ? q : lerp2(q, H, (ph - 0.88) / 0.12);
  // conveyor
  ctx.fillStyle = '#3B4252'; ctx.fillRect(VIEW.x, 950, 500 - VIEW.x, 40); for (let x = VIEW.x + ((c.lt * 120) % 60); x < 500; x += 60) circle(x, 970, 12, '#9AA0AA'); line([[VIEW.x, 950], [500, 950]], INK, 6);
  box(430, 990, 40, 200, 6, '#56606E'); box(80, 990, 40, 200, 6, '#56606E');
  for (let m = n; m <= n + 4; m++) { const A = m * T + 0.3 * T, x = P[0] - (A - c.lt) * 120; if (c.lt < A && x > VIEW.x - 60) crate(x, 924, 1.1); }
  // pallet and stack
  box(740, 1010, 180, 30, 6, '#B5824F'); for (let m = n - stackN(n); m < placed; m++) { const [qx, qy] = Q(m); crate(qx, qy + 16, 1.1); }
  // the arm
  box(540, 1040, 120, 150, 14, DARK); box(560, 720, 80, 330, 10, '#56606E');
  const { e, h } = arm2(S[0], S[1], tgt[0], tgt[1] - 64, 240, 230); link(S, e); link(e, h); circle(S[0], S[1], 30, INK); circle(e[0], e[1], 26, INK); circle(e[0], e[1], 12, '#9AA0AA'); circle(S[0], S[1], 12, '#9AA0AA');
  const grip = ph > 0.25 && ph < 0.86 ? 0 : 1; box(h[0] - 40, h[1] - 6, 80, 22, 6, DARK, 5); box(h[0] - 40 - grip * 8, h[1] + 12, 16, 36, 4, DARK, 4); box(h[0] + 24 + grip * 8, h[1] + 12, 16, 36, 4, DARK, 4);
  if (ph > 0.3 && ph < 0.84) crate(h[0], h[1] + 50, 1.1);
  const cnt = p.count || {}; lab(`${(placed * (cnt.per ?? 1)).toLocaleString('en-US')} ${tr(cnt.label || 'BOXES PACKED')}`, 540, 380, 46, INK, 1);
  if (p.label) lab(tr(p.label), 540, 1195, 44, INK, 1);
};

// ─────────────────────────────── countdown ───────────────────────────────
SCENES.countdown = (p, c) => {
  tech(); const a = soon(c, p.on, 0.4), end = Math.max(a + 1, c.d - 0.6), u = seg(c.lt, a, end), from = p.from ?? 30, to = p.to ?? 0, v = Math.ceil(lerp(from, to, u) - 1e-6) || 0, done = u >= 1;
  const cx = 540, cy = 730, R = 240, shake = done ? Math.sin(c.lt * 40) * 6 * Math.max(0, 1 - (c.lt - end) * 1.5) : 0;
  if (p.label) lab(tr(p.label), 540, 330, 46, INK, 1);
  ctx.save(); ctx.translate(shake, 0);
  circle(cx + 10, cy + 14, R + 24, 'rgba(0,0,0,0.2)'); circle(cx, cy, R + 24, done ? RED : INK); circle(cx, cy, R, WHITE);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R - 20, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - u)); ctx.closePath(); ctx.fillStyle = 'rgba(214,40,57,0.22)'; ctx.fill();
  for (let i = 0; i < 12; i++) { const an = i * TAU / 12; line([[cx + Math.cos(an) * (R - 20), cy + Math.sin(an) * (R - 20)], [cx + Math.cos(an) * (R - (i % 3 ? 44 : 64)), cy + Math.sin(an) * (R - (i % 3 ? 44 : 64))]], INK, i % 3 ? 6 : 12); }
  const spin = (p.spin ?? 1) * TAU * Math.min(c.lt, end), mA = -Math.PI / 2 + spin, hA = -Math.PI / 2 + spin / 12 + 1.2;
  line([[cx, cy], [cx + Math.cos(hA) * 130, cy + Math.sin(hA) * 130]], INK, 22); line([[cx, cy], [cx + Math.cos(mA) * 200, cy + Math.sin(mA) * 200]], done ? RED : INK, 14); circle(cx, cy, 18, RED);
  [[-0.6, -1], [0.6, 1]].forEach(([dx]) => { circle(cx + dx * 300, cy - 230, 50, done ? RED : INK); }); circle(cx, cy - R - 40, 24, INK);
  ctx.restore();
  box(260, 1040, 560, 150, 28, SCR, 8); text(`${v.toLocaleString('en-US')} ${tr(p.unit || 'DAYS')}`, 540, 1117, 92, done ? '#FF6B5E' : '#7CF29A', 'center', 900, 500);
  if (done && p.end) lab(tr(p.end), 540, cy + 120, 50, RED, seg(c.lt, end, end + 0.3));
};

// ─────────────────────────────── breach ───────────────────────────────
const CHARS = 'abcdefghijkmnopqrstuvwxyz0123456789#$%&@';
SCENES.breach = (p, c) => {
  tech(); const pw = String(p.password || 'sunshine1'), a = p.crackOn ? c.at(p.crackOn) : 1, done = a + 0.12 * pw.length + 0.3, ok = c.lt >= done;
  X.lock(540, 430, 1.1, ok ? eo(seg(c.lt, done, done + 0.3)) : 0, 1, ok ? RED : BLUE);
  shadowBox(140, 570, 800, 330, 34, WHITE);
  text(tr(p.site || 'SIGN IN'), 190, 622, 34, MUTE, 'left', 900, 600);
  box(190, 655, 700, 80, 18, '#F2F4F7', 5); text(p.email || 'you@mail.com', 220, 696, 36, INK, 'left', 900, 640);
  box(190, 765, 700, 80, 18, ok ? '#FFF0F1' : '#F2F4F7', 5);
  let shown = ''; for (let i = 0; i < pw.length; i++) shown += c.lt < a ? '•' : c.lt < a + 0.12 * i + 0.2 ? CHARS[Math.floor(rnd(Math.floor(c.lt * 18) * 31 + i) * CHARS.length)] : pw[i];
  text(shown, 220, 807, 44, ok ? RED : INK, 'left', 900, 640);
  if (c.lt >= a && !ok) text(tr('CRACKING…'), 870, 807, 28, RED, 'right', 900, 220);
  if (ok) { const cnt = p.count || {}, kc = cnt.on ? c.k(cnt.on, 0.3) : seg(c.lt, done, done + 0.3);
    box(140, 990, 800, 205, 24, SCR, 8); ctx.save(); rr(140, 990, 800, 205, 24); ctx.clip();
    for (let i = 0; i < 8; i++) { const y = 1010 + i * 44 - ((c.lt - done) * 90) % 44; text(`user${Math.floor(rnd(i + Math.floor((c.lt - done) * 2)) * 9000 + 1000)}@mail.com  :  ${'•'.repeat(4)}${CHARS[Math.floor(rnd(i * 7) * 36)]}${CHARS[Math.floor(rnd(i * 3) * 36)]}`, 180, y + 10, 28, '#FF8A8A', 'left', 900, 720); }
    ctx.restore();
    if (cnt.to) lab(`${Math.round(cnt.to * eio(seg(c.lt, done, done + 1.4))).toLocaleString('en-US')} ${tr(cnt.label || 'PASSWORDS LEAKED')}`, 540, 945, 44, RED, kc); }
};

// ═════════════════════════ people and places ═════════════════════════
//   queue      people walking into a roped, snaking queue toward a door while a counter climbs
//              { sign: 'NOW OPEN', counter: { from, to, label }, start: 6, max: 30 }
//   world      a flat world map, zoomed to fit the regions used; regions light up on their words, flows arc between them
//              { highlight: [{ region, on, color, label }], flows: [{ from, to, on, color, label }], view: { lon, lat, zoom }, label }
//              regions: us canada mexico brazil argentina uk eu germany france netherlands russia china india japan korea
//              taiwan vietnam singapore indonesia australia africa nigeria egypt southafrica mideast saudi uae,
//              and whole continents: north-america south-america europe asia oceania africa
//   skyline    a city skyline (night or day) with traffic; one tower lights up floor by floor on its word
//              { night: true, lit: { on, label, color }, label }
//   factory    a production line: items ride a conveyor under machines that stamp them, changing at each step
//              { steps: [{ label, on }], item: 'chip' | 'phone' | 'box', counter: { to, label } }
// ─────────────────────────────── queue ───────────────────────────────
const QROWS = [580, 790, 1000], QL = 170, QR = 890;
function qPoint(d) {   // distance along the snake from the entrance (bottom left) → [x, y, facing]
  const segs = [[[-60, 1000], [QR, 1000]], [[QR, 1000], [QR, 790]], [[QR, 790], [QL, 790]], [[QL, 790], [QL, 580]], [[QL, 580], [QR - 40, 580]]];
  for (const [a, b] of segs) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= L) return [lerp(a[0], b[0], d / L), lerp(a[1], b[1], d / L), Math.sign(b[0] - a[0])]; d -= L; }
  return [QR - 40, 580, 1];
}
const QLEN = (QR + 60) + 210 + (QR - QL) + 210 + (QR - 40 - QL);
SCENES.queue = (p, c) => {
  tech(); const cnt = p.counter, u = eio(seg(c.lt, 0.2, Math.max(1, c.d - 0.5))), start = p.start ?? 6, max = Math.min(36, p.max ?? 30), gap = 64, dt = (c.d - 0.8) / Math.max(1, max - start), v = 700;
  shadowBox(820, 330, 180, 200, 18, CREAM); box(860, 400, 100, 130, 8, '#8C5A33'); circle(940, 470, 8, C.yellow); lab(tr(p.sign || 'NOW OPEN'), 840, 300, 34, RED, 1, 300);
  for (const y of [685, 895]) { ctx.strokeStyle = RED; ctx.lineWidth = 8; ctx.beginPath(); for (let x = 240; x <= 820; x += 116) { if (x === 240) ctx.moveTo(x, y - 40); else ctx.quadraticCurveTo(x - 58, y - 14, x, y - 40); } ctx.stroke(); for (let x = 240; x <= 820; x += 116) { box(x - 6, y - 50, 12, 70, 4, '#C9A227', 0); ell(x, y + 22, 22, 8, '#8D97A6'); } }
  for (let j = max - 1; j >= 0; j--) { const t0 = j < start ? -99 : (j - start) * dt, slot = QLEN - j * gap; if (slot < 0 || c.lt < t0) continue;
    const d = Math.min(slot, (c.lt - t0) * v + (j < start ? slot : 0)), [x, y, f] = qPoint(d), walking = d < slot;
    ctx.save(); ctx.translate(x, y); ctx.scale(f || 1, 1); person(0, 0, 0.42, [BLUE, ORANGE, GREEN, PURPLE, PINK, '#0E9AA7'][j % 6], walking ? c.lt * 12 + j : 0); ctx.restore(); }
  if (cnt) { shadowBox(250, 1080, 580, 120, 30, CREAM); text(Math.round(lerp(cnt.from ?? 0, cnt.to ?? 1000, u)).toLocaleString('en-US'), 400, 1140, 60, INK, 'center', 900, 260); text(tr(cnt.label || 'IN LINE'), 690, 1140, 34, MUTE, 'center', 900, 250); }
};

// ─────────────────────────────── world ───────────────────────────────
const LAND = [
  [[-168, 66], [-140, 70], [-95, 72], [-80, 63], [-62, 58], [-55, 50], [-66, 44], [-76, 36], [-81, 26], [-90, 30], [-97, 26], [-97, 19], [-88, 16], [-80, 8], [-90, 13], [-105, 20], [-117, 32], [-124, 40], [-125, 49], [-135, 58], [-152, 60], [-165, 60]],
  [[-55, 60], [-43, 60], [-20, 70], [-22, 80], [-60, 82], [-72, 77]],
  [[-80, 8], [-62, 11], [-50, 0], [-35, -6], [-40, -22], [-48, -28], [-58, -38], [-66, -55], [-73, -50], [-75, -40], [-71, -18], [-81, -5]],
  [[-10, 36], [-9, 43], [-2, 44], [-4, 48], [3, 51], [8, 54], [9, 57], [5, 61], [15, 69], [28, 71], [40, 67], [45, 60], [40, 46], [28, 41], [26, 38], [20, 40], [13, 45], [16, 39], [9, 44], [3, 42], [-6, 36]],
  [[-6, 50], [1, 51], [2, 53], [-1, 55], [-3, 59], [-6, 58], [-5, 54]], [[-10, 52], [-6, 52], [-6, 55], [-9, 55]],
  [[-17, 21], [-10, 30], [-5, 36], [10, 37], [22, 33], [32, 31], [35, 28], [43, 12], [51, 12], [41, -2], [40, -15], [35, -25], [28, -34], [18, -35], [13, -20], [9, -1], [-8, 4], [-17, 14]],
  [[40, 46], [45, 60], [40, 67], [60, 70], [80, 73], [105, 78], [140, 72], [180, 68], [170, 60], [155, 58], [140, 50], [130, 42], [122, 40], [121, 30], [110, 20], [108, 11], [100, 14], [98, 8], [100, 3], [93, 20], [88, 22], [80, 15], [77, 8], [72, 20], [66, 25], [57, 25], [52, 28], [48, 30], [56, 24], [58, 18], [52, 16], [44, 12], [35, 28], [36, 36], [28, 41]],
  [[130, 31], [140, 35], [142, 40], [141, 45], [145, 44], [140, 38], [136, 34]], [[119, 22], [122, 25], [121.5, 22]],
  [[95, 5], [105, -6], [115, -8], [120, -3], [118, 4], [110, 2], [100, 0]], [[131, -2], [141, -3], [150, -10], [140, -8]],
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -19], [153, -27], [150, -37], [141, -38], [131, -31], [115, -34]],
  [[166, -46], [174, -41], [178, -38], [172, -35], [170, -44]],
];
const CONT = { 'north-america': [0, 1], 'south-america': [2], europe: [3, 4, 5], africa: [6], asia: [7, 8, 9, 10, 11], oceania: [12, 13] };
const REG = { us: [-98, 39, 14], canada: [-100, 58, 16], mexico: [-102, 23, 7], brazil: [-52, -10, 13], argentina: [-64, -34, 8], uk: [-2, 54, 4], eu: [10, 49, 10], germany: [10, 51, 4], france: [2, 47, 4], netherlands: [5, 52, 2.5],
  russia: [90, 62, 24], china: [104, 35, 14], india: [79, 22, 9], japan: [138, 37, 5], korea: [127.5, 36.5, 3], taiwan: [121, 23.7, 2.5], vietnam: [106, 16, 4], singapore: [104, 1.3, 2.5], indonesia: [115, -2, 10],
  australia: [134, -25, 16], africa: [20, 5, 24], nigeria: [8, 9, 5], egypt: [30, 27, 5], southafrica: [25, -29, 6], mideast: [45, 27, 10], saudi: [45, 24, 7], uae: [54, 24, 3] };
const MAPV = { lon: 12, lat: 15, k: 2.55 };   // the current frame's map view, set at the top of SCENES.world
const MX = (lon) => 540 + (lon - MAPV.lon) * MAPV.k, MY = (lat) => 770 - (lat - MAPV.lat) * MAPV.k;
/** fit the view to the regions a scene uses (whole world width at least), or p.view = { lon, lat, zoom } */
function mapView(p) {
  if (p.view) return Object.assign(MAPV, { lon: p.view.lon ?? 12, lat: p.view.lat ?? 15, k: 2.55 * (p.view.zoom ?? 1) });
  const pts = []; for (const h of p.highlight || []) { if (REG[h.region]) pts.push(REG[h.region]); else if (CONT[h.region]) CONT[h.region].forEach((i) => LAND[i].forEach((q) => pts.push(q))); }
  for (const f of p.flows || []) for (const r of [f.from, f.to]) if (REG[r]) pts.push(REG[r]);
  if (!pts.length) return Object.assign(MAPV, { lon: 12, lat: 15, k: 2.55 });
  const lons = pts.map((q) => q[0]), lats = pts.map((q) => q[1]), w = Math.max(...lons) - Math.min(...lons) + 50, h = Math.max(...lats) - Math.min(...lats) + 44;
  const k = clamp(Math.min(900 / w, 740 / h), 2.55, 9), half = 370 / k;
  return Object.assign(MAPV, { k, lon: (Math.max(...lons) + Math.min(...lons)) / 2, lat: half * 2 >= 142 ? 13 : clamp((Math.max(...lats) + Math.min(...lats)) / 2, -58 + half, 84 - half) });
}
function landPath() { ctx.beginPath(); for (const poly of LAND) { poly.forEach(([lo, la], i) => (i ? ctx.lineTo(MX(lo), MY(la)) : ctx.moveTo(MX(lo), MY(la)))); ctx.closePath(); } }
const regXY = (r) => { const g = REG[r] || REG.us; return [MX(g[0]), MY(g[1])]; };
SCENES.world = (p, c) => {
  tech(); mapView(p); const w = 900, h = Math.min(740, 142 * MAPV.k), x0 = 90, y0 = 770 - h / 2;   // no empty ocean bands above and below
  shadowBox(x0, y0, w, h, 36, '#9CCDEB', 0);
  ctx.save(); rr(x0, y0, w, h, 36); ctx.clip(); landPath(); ctx.fillStyle = '#FFFDF8'; ctx.fill('evenodd');
  (p.highlight || []).forEach((hl, i) => { const k = eo(c.k(first(c, hl.on, i), 0.5)); if (k <= 0) return; const col = colr(hl.color, [RED, BLUE, GREEN, ORANGE, PURPLE][i % 5]);
    ctx.save(); landPath(); ctx.clip();
    if (CONT[hl.region]) { ctx.beginPath(); CONT[hl.region].forEach((pi) => LAND[pi].forEach(([lo, la], j) => (j ? ctx.lineTo(MX(lo), MY(la)) : ctx.moveTo(MX(lo), MY(la))))); ctx.globalAlpha = k; ctx.fillStyle = col; ctx.fill(); }
    else { const g = REG[hl.region] || REG.us; circle(MX(g[0]), MY(g[1]), Math.max(g[2] * MAPV.k, 26) * k, col); }
    ctx.restore(); });
  landPath(); ctx.lineWidth = 4; ctx.strokeStyle = '#5B7A99'; ctx.stroke();
  ctx.restore();
  (p.flows || []).forEach((fl, i) => { const k = c.k(fl.on, 0.8); if (k <= 0) return; const [ax, ay] = regXY(fl.from), [bx, by] = regXY(fl.to), mx = (ax + bx) / 2, my = Math.min(ay, by) - 40 - Math.abs(bx - ax) * 0.18, col = colr(fl.color, RED);
    const P = (q) => [lerp(lerp(ax, mx, q), lerp(mx, bx, q), q), lerp(lerp(ay, my, q), lerp(my, by, q), q)], pts = []; for (let q = 0; q <= 30 * eo(k); q++) pts.push(P(q / 30)); if (pts.length > 1) line(pts, col, 8);
    if (k >= 1) { for (let j = 0; j < 3; j++) { const [dx, dy] = P((c.lt * 0.5 + j / 3) % 1); circle(dx, dy, 11, col); ctx.beginPath(); ctx.arc(dx, dy, 11, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = WHITE; ctx.stroke(); }
      const [ex, ey] = P(0.98), [fx, fy] = P(1); arrowHead(fx, fy, Math.atan2(fy - ey, fx - ex), 20, col); }
    if (fl.label) lab(tr(fl.label), clamp(mx, 200, 880), Math.max(y0 + 40, my - 34), 30, col, k * 2, 320); });
  (p.highlight || []).forEach((hl, i) => { if (!hl.label) return; const k = c.k(first(c, hl.on, i), 0.5); const g = CONT[hl.region] ? null : REG[hl.region]; const [x, y] = g ? [MX(g[0]), MY(g[1])] : (() => { const pts = CONT[hl.region].flatMap((pi) => LAND[pi]); return [MX(pts.reduce((s2, q) => s2 + q[0], 0) / pts.length), MY(pts.reduce((s2, q) => s2 + q[1], 0) / pts.length)]; })();
    const below = y < y0 + 70 || (y < y0 + h - 80 && i % 2 === 1); lab(tr(hl.label), x, below ? y + 60 : y - 60, 30, colr(hl.color, [RED, BLUE, GREEN, ORANGE, PURPLE][i % 5]), k, 300); });
  if (p.label) lab(tr(p.label), 540, 1190, 46, INK, 1);
};

// ─────────────────────────────── skyline ───────────────────────────────
SCENES.skyline = (p, c) => {
  const night = p.night !== false, G = 1150, lit = p.lit, lk = lit ? c.k(lit.on, 1.2) : 0, hc = colr(lit?.color, C.yellow);
  ctx.fillStyle = night ? NIGHT : '#BFE3F2'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  if (night) { for (let i = 0; i < 60; i++) { const x = VIEW.x + rnd(i) * VIEW.w, y = VIEW.y + 80 + rnd(i + 99) * 700; ctx.globalAlpha = 0.4 + 0.4 * Math.sin(c.lt * 2 + i); circle(x, y, 3, WHITE); } ctx.globalAlpha = 1; circle(830, 330, 60, '#F4F1EA'); circle(855, 315, 54, NIGHT); }
  else { circle(820, 340, 70, C.yellow); [[200, 420], [620, 360]].forEach(([x, y]) => { circle(x, y, 40, WHITE); circle(x + 44, y + 6, 32, WHITE); circle(x - 40, y + 10, 28, WHITE); }); }
  const B = []; for (let x = VIEW.x, i = 0; x < VIEW.x + VIEW.w; i++) { const w = 90 + Math.floor(rnd(i * 3 + 1) * 80); B.push([x, w, 260 + rnd(i * 5 + 2) * 380, i]); x += w + 10; }
  const back = night ? '#24324A' : '#9FB6CC', front = night ? '#2E3E5C' : '#7F98B3';
  B.forEach(([x, w, h, i]) => { if (Math.abs(x + w / 2 - 540) < 150) return; box(x, G - h * 0.75 - 120, w, h * 0.75 + 120, 4, back, 0); });
  B.forEach(([x, w, h, i]) => { if (Math.abs(x + w / 2 - 540) < 150) return; const y = G - h + 60; box(x + 20, y, w - 10, h - 60, 6, front, 0);
    for (let r = 0; r < Math.floor((h - 100) / 52); r++) for (let q = 0; q < Math.floor((w - 40) / 34); q++) { const on = night ? rnd(i * 97 + r * 13 + q + Math.floor(c.lt * 0.4 + rnd(i + r) * 5)) < 0.42 : false; rr(x + 38 + q * 34, y + 26 + r * 52, 20, 30, 3); ctx.fillStyle = on ? '#FFE28A' : night ? '#1C2638' : '#CFE6F5'; ctx.fill(); } });
  // the hero tower
  const hx = 440, hw = 200, hy = 360; box(hx, hy, hw, G - hy, 8, night ? '#3B4D6C' : '#6E88A6', 6); line([[hx + hw / 2, hy], [hx + hw / 2, hy - 90]], INK, 8);
  circle(hx + hw / 2, hy - 96, 12, lk > 0 && Math.sin(c.lt * 8) > 0 ? RED : '#8A2A33');
  const rows = 14; for (let r = 0; r < rows; r++) for (let q = 0; q < 4; q++) { const f = (rows - 1 - r) / rows, on = lk > f * 0.9 + 0.05; rr(hx + 22 + q * 44, hy + 34 + r * 54, 30, 34, 4); ctx.fillStyle = on ? hc : night ? '#1C2638' : '#CFE6F5'; ctx.fill(); }
  ctx.fillStyle = night ? '#1B2230' : '#56606E'; ctx.fillRect(VIEW.x, G, VIEW.w, VIEW.y + VIEW.h - G); ctx.save(); ctx.setLineDash([40, 30]); ctx.lineDashOffset = -c.lt * 200; line([[VIEW.x, G + 60], [VIEW.x + VIEW.w, G + 60]], '#9AA0AA', 6); ctx.restore();
  for (let i = 0; i < 4; i++) { const x = VIEW.x + ((c.lt * (160 + i * 40) + i * 400) % (VIEW.w + 200)) - 100, y = G + (i % 2 ? 34 : 86); box(x, y - 16, 90, 32, 10, [RED, BLUE, C.yellow, WHITE][i], 0); if (night) circle(x + 92, y, 7, '#FFE28A'); }
  if (lit?.label) lab(tr(lit.label), 540, 290, 48, lit.color ? hc : INK, seg(lk, 0.2, 0.6) * 2);
  if (p.label) lab(tr(p.label), 540, 1210, 44, INK, 1);
 
};

// ─────────────────────────────── factory ───────────────────────────────
function product(kind, stage, x, y, last) {
  if (stage >= last) return crate(x, y - 6, 1.4);
  ctx.save(); ctx.translate(x, y); ctx.lineWidth = 5; ctx.strokeStyle = INK;
  if (stage === 0) { ctx.beginPath(); ctx.ellipse(0, 0, 44, 30, 0, 0, TAU); ctx.fillStyle = '#B9BEC7'; ctx.fill(); ctx.stroke(); }
  else if (kind === 'chip') { box(-40, -40, 80, 80, 8, stage > 1 ? PCB : '#C9CDD4', 5); if (stage > 1) box(-24, -24, 48, 48, 4, '#2B3039', 0); for (let i = 0; i < 4; i++) { rr(-30 + i * 18, -50, 8, 10, 2); rr(-30 + i * 18, 40, 8, 10, 2); } ctx.fillStyle = GOLD; for (let i = 0; i < 4; i++) { ctx.fillRect(-30 + i * 18, -50, 8, 10); ctx.fillRect(-30 + i * 18, 40, 8, 10); } }
  else if (kind === 'phone') { box(-30, -54, 60, 108, 12, '#2B3039', 5); if (stage > 1) box(-22, -44, 44, 84, 6, BLUE, 0); }
  else { box(-40, -34, 80, 68, 8, stage > 1 ? ORANGE : '#C9CDD4', 5); }
  ctx.restore();
}
SCENES.factory = (p, c) => {
  tech(); const st = (p.steps || [{ label: 'SHAPE' }, { label: 'ASSEMBLE' }, { label: 'PACK' }]).slice(0, 4), n = st.length, belt = 960, v = 150, gap = 210;
  const mx = st.map((s, i) => lerp(260, 820, n > 1 ? i / (n - 1) : 0.5));
  ctx.fillStyle = '#3B4252'; ctx.fillRect(VIEW.x, belt, VIEW.w, 46); for (let x = VIEW.x + ((c.lt * v) % 60); x < VIEW.x + VIEW.w; x += 60) circle(x, belt + 23, 13, '#9AA0AA'); line([[VIEW.x, belt], [VIEW.x + VIEW.w, belt]], INK, 6);
  for (const lx of [120, 540, 960]) box(lx - 20, belt + 46, 40, 170, 6, '#56606E');
  const items = []; for (let i = -2; i < 12; i++) { const x = VIEW.x - 100 + ((c.lt * v + i * gap) % (12 * gap)); items.push(x); }
  mx.forEach((x, i) => { const near = Math.min(...items.map((ix) => Math.abs(ix - x))), press = clamp(1 - near / 50), k = c.k(first(c, st[i].on, i, 0.5), 0.35);
    box(x - 30, 560, 60, 180 + press * 120, 8, '#8D97A6', 6); box(x - 70, 720 + press * 120, 140, 40, 10, DARK, 6);
    ctx.save(); ctx.globalAlpha = 0.35 + 0.65 * clamp(k * 2); shadowBox(x - 100, 460, 200, 130, 26, [BLUE, ORANGE, GREEN, PURPLE][i % 4], 6); text(String(i + 1), x, 525, 70, WHITE); ctx.restore();
    lab(tr(st[i].label || ''), x, 410, 36, INK, k, 280); });
  items.forEach((x) => { const stage = mx.filter((m) => x > m + 10).length; product(p.item || 'chip', stage, x, belt - 44, n); });
  if (p.counter) { const made = Math.floor((c.lt * v) / gap); shadowBox(250, 1080, 580, 120, 30, CREAM); text(Math.round(made * (p.counter.per ?? 1)).toLocaleString('en-US'), 400, 1140, 60, INK, 'center', 900, 260); text(tr(p.counter.label || 'MADE'), 690, 1140, 34, MUTE, 'center', 900, 250); }
};
