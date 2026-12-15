// The channel host (2026-11-24: moved here from the Inside Out kit so every engine draws the same presenter; the Studio 3D
// "decoder" Shorts put him beside the 3D window). man() draws him, presenter.js animates him from the word timings.
// Also the two props his x-ray body shows (the gum, the stomach). The Inside Out kit re-exports all of it unchanged.
// All functions draw immediately with the shared ctx, in 1080x1920 canvas pixels unless a scale is given.
import { ctx, C, TAU, lerp, clamp, rr, circle, ell, line } from './lib.js';

// ═════════════════════════ PROPS IN THE BODY ═════════════════════════
/** a piece of gum (pill shape). s = scale (1 = 80x52 px) */
export function gum(x, y, s, rot = 0, sx = 1, sy = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * sx, s * sy);
  rr(-40, -26, 80, 52, 24); ctx.fillStyle = C.gum; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.gumEdge; ctx.stroke();
  ell(-14, -11, 14, 6, C.white, -0.3);
  circle(14, 8, 4, '#E2DCD0'); circle(24, -4, 3, '#E2DCD0'); circle(-4, 10, 3, '#E2DCD0');
  ctx.restore();
}

/** the J-shaped stomach (flat, pink, highlight). s = scale; pulse 0..1 swells it */
function stomachPath() {
  ctx.beginPath(); ctx.moveTo(-30, -110);
  ctx.bezierCurveTo(-30, -40, -120, -20, -100, 50);
  ctx.bezierCurveTo(-80, 120, 40, 120, 90, 60);
  ctx.bezierCurveTo(120, 25, 110, -10, 95, -20);
}
export function stomach(x, y, s, pulse = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  stomachPath(); ctx.strokeStyle = C.pinkDark; ctx.lineWidth = 92 + pulse * 14; ctx.stroke();
  stomachPath(); ctx.strokeStyle = C.pink; ctx.lineWidth = 80 + pulse * 14; ctx.stroke();
  ctx.save(); ctx.translate(-8, -8); stomachPath(); ctx.strokeStyle = C.pinkLight; ctx.globalAlpha = 0.7; ctx.lineWidth = 22; ctx.stroke(); ctx.restore();
  ctx.restore();
}
/** the stomach's top opening in local units (where the esophagus joins), for a stomach drawn at (x, y, s) */
export const stomachTop = (x, y, s) => [x - 30 * s, y - 110 * s];

// ═════════════════════════ CHARACTER ═════════════════════════
// One hero: flat man, blue tee, navy pants. Origin = chest centre; at s = 1 he is ~950 px tall (head top -480, feet +620).
// Arm poses are elbow/hand points for the RIGHT arm (the left mirrors). Blend them with armPose(a, b, t).
export const ARM = {
  down: { e: [172, 0], h: [176, 138] },
  mouth: { e: [220, -50], h: [58, -262] },     // hand at the mouth (eating, gasp)
  point: { e: [240, -90], h: [205, -300] },    // index finger up (pass finger: angle)
  wave: { e: [250, -120], h: [300, -330] },
  hip: { e: [250, 20], h: [150, 110] },
};
export const armPose = (a, b, t) => ({ e: [lerp(a.e[0], b.e[0], t), lerp(a.e[1], b.e[1], t)], h: [lerp(a.h[0], b.h[0], t), lerp(a.h[1], b.h[1], t)] });
/** mouth position in the man's local coords (for things going in / out of the mouth) */
export const MOUTH = [0, -272];
/** points along the food path in local coords: mouth -> throat -> stomach top -> inside stomach */
export const FOOD_PATH = [[0, -262], [0, -200], [-4, -80], [-12, 58]];

function arm(side, pose, finger, xr, tee = C.shirt, detail = false, hand = 'relaxed') {
  const sx = side, sh = [140 * sx, -170], e = [pose.e[0] * sx, pose.e[1]], h = [pose.h[0] * sx, pose.h[1]];
  const ang = Math.atan2(h[1] - e[1], h[0] - e[0]);
  if (xr) {
    line([sh, e], C.cyan, 58); line([e, h], C.cyan, 52);
    ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(ang); ell(6, 0, 38, 32, C.cyan); ctx.restore();
    if (finger != null) { ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(finger); rr(-15, -90, 30, 88, 15); ctx.fillStyle = C.cyan; ctx.fill(); rr(-10, -85, 20, 78, 10); ctx.fillStyle = C.xnavy; ctx.fill(); line([[0, -76], [0, -10]], C.cyan, 6); ctx.restore(); }
    line([sh, e], C.xnavy, 48); line([e, h], C.xnavy, 42);
    ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(ang); ell(6, 0, 33, 27, C.xnavy); for (const k of [-12, 0, 12]) line([[-10, k * 0.8], [28, k]], C.cyan, 6); ctx.restore();
    line([sh, e], C.cyan, 13); circle(e[0], e[1], 11, C.cyan);
    const nx = -(h[1] - e[1]), ny = h[0] - e[0], nl = Math.hypot(nx, ny) || 1, ox = nx / nl * 7, oy = ny / nl * 7;
    line([[e[0] + ox, e[1] + oy], [h[0] + ox, h[1] + oy]], C.cyan, 7); line([[e[0] - ox, e[1] - oy], [h[0] - ox, h[1] - oy]], C.cyan, 7);
    return;
  }
  if (detail) {   // long jacket sleeve, a fold line at the elbow, a shirt cuff showing at the wrist
    const w = [lerp(e[0], h[0], 0.8), lerp(e[1], h[1], 0.8)];
    line([sh, e], tee, 68); line([e, w], tee, 60); line([sh, e], 'rgba(0,0,0,0.12)', 22);
    circle(e[0], e[1], 30, tee); line([[e[0] - 14, e[1] - 6], [e[0] + 10, e[1] + 8]], 'rgba(0,0,0,0.18)', 5);
    line([w, [lerp(w[0], h[0], 0.45), lerp(w[1], h[1], 0.45)]], '#EAF1FB', 52);
  } else {
    line([sh, e], C.skin, 50); line([e, h], C.skin, 44);
    line([sh, [lerp(sh[0], e[0], 0.55), lerp(sh[1], e[1], 0.55)]], tee, 72);       // short sleeve
  }
  if (finger != null) { ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(finger); rr(-11, -86, 22, 80, 11); ctx.fillStyle = C.skin; ctx.fill(); ctx.restore(); }
  if (detail) return handDetailed(h, ang, sx, hand, finger);
  ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(ang); ell(6, 0, 34, 28, C.skin); ell(-2, -sx * 22, 15, 10, C.skin, -0.5 * sx);
  ctx.restore();
}
/** a hand with a palm, four fingers and a thumb, in the forearm's direction. kind: relaxed · open · flat · point · count */
function handDetailed(h, ang, sx, kind, finger) {
  ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(ang + (kind === 'point' && finger != null ? finger * 0.6 : 0));
  const dig = (x0, y0, len, a, w = 12) => { const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
    line([[x0, y0], [x1, y1]], C.skinShade, w + 4); line([[x0, y0], [x1, y1]], C.skin, w); circle(x1 - Math.cos(a) * 3, y1 - Math.sin(a) * 3, w * 0.28, '#F2C9B0'); };
  const curl = (y) => { dig(26, y, 12, 0.9 * sx, 12); };   // a curled finger: short, bent toward the palm
  const ys = [-15, -5, 5, 15].map((y) => y * sx);
  // thumb first (behind the palm when curled)
  const thumbOut = kind === 'open' || kind === 'count';
  dig(6, -sx * 18, thumbOut ? 30 : 22, thumbOut ? -1.0 * sx : -0.35 * sx, 13);
  ell(8, 0, 26, 24, C.skinShade); ell(8, 0, 24, 22, C.skin); ell(12, sx * 6, 14, 10, 'rgba(160,90,60,0.15)');   // palm
  if (kind === 'open') ys.forEach((y, i) => dig(26, y, 30 - Math.abs(i - 1.5) * 3, (i - 1.5) * 0.22 * sx));
  else if (kind === 'flat') ys.forEach((y, i) => dig(26, y * 0.8, 32 - Math.abs(i - 1.5) * 3, 0));
  else if (kind === 'point') { dig(26, ys[0], 44, 0); ys.slice(1).forEach(curl); }
  else if (kind === 'count') { dig(26, ys[0], 40, -0.12 * sx); dig(26, ys[1], 42, 0.05 * sx); ys.slice(2).forEach(curl); }
  else ys.forEach((y, i) => dig(24, y * 0.9, 18 - i, 0.55 * sx, 12));   // relaxed: loosely bent
  ctx.restore();
}
function torsoPath() {
  ctx.beginPath(); ctx.moveTo(-50, -214);
  ctx.bezierCurveTo(-130, -214, -162, -196, -164, -120); ctx.lineTo(-140, 192); ctx.quadraticCurveTo(-138, 210, -120, 210);
  ctx.lineTo(120, 210); ctx.quadraticCurveTo(138, 210, 140, 192); ctx.lineTo(164, -120); ctx.bezierCurveTo(162, -196, 130, -214, 50, -214); ctx.closePath();
}
function skeletonTorso(pulse) {
  ctx.save(); torsoPath(); ctx.clip();
  ctx.fillStyle = C.xnavy; ctx.fillRect(-170, -220, 340, 440);
  for (let y = -192; y < 200; y += 32) { rr(-14, y, 28, 24, 7); ctx.fillStyle = C.cyan; ctx.globalAlpha = 0.9; ctx.fill(); }
  ctx.globalAlpha = 1; ctx.strokeStyle = C.cyan; ctx.lineCap = 'round';
  for (const sd of [-1, 1]) {
    ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(sd * 22, -186); ctx.quadraticCurveTo(sd * 80, -202, sd * 146, -180); ctx.stroke();
    for (let i = 0; i < 6; i++) { const y = -150 + i * 37; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(sd * 18, y); ctx.quadraticCurveTo(sd * 152, y - 26, sd * 116, y + 56); ctx.stroke(); }
    ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(sd * 72, 232, 74, 46, 0, Math.PI, TAU); ctx.stroke();
  }
  line([[0, -205], [-4, -80]], C.pink, 22);
  stomach(20, 10, 0.8, pulse);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.8; torsoPath(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 7; ctx.stroke(); ctx.restore();
}
// Detailed presenter face (2026-11-21, owner: "the person we are using looks fake, no details"): shaded skin, layered
// hair, real eyes (white, coloured iris, pupil, catch-light, eyelids that blink), a shaped nose, lips and teeth.
const SKIN_HI = '#F3CDB2', SKIN_LO = '#C98C6E', HAIR_HI2 = '#6E4F3A', IRIS = '#5A3B26', LIP = '#B5605A', LIP_HI = '#C9776F';
/** eyelid closure 0..1 at film time t: a short blink every 3.7 s (a pure function of t, so frames render in any order) */
export const blinkAt = (t, seed = 0) => { const ph = (((t + seed) % 3.7) + 3.7) % 3.7; return ph < 0.16 ? Math.sin(Math.PI * ph / 0.16) : 0; };
function headDetailed(o) {
  ctx.save(); ctx.translate(0, -350);
  ell(0, -30, 120, 100, C.hair);                                           // hair behind the head
  for (const sd of [-1, 1]) {                                              // ears with an inner fold
    ell(sd * 104, 18, 23, 31, C.skin); ell(sd * 107, 18, 12, 18, C.skinShade);
    ctx.beginPath(); ctx.arc(sd * 104, 18, 15, sd > 0 ? -1.2 : 1.9, sd > 0 ? 1.2 : 4.3); ctx.strokeStyle = SKIN_LO; ctx.lineWidth = 3; ctx.stroke();
  }
  const g = ctx.createRadialGradient(-30, -10, 20, 0, 20, 140); g.addColorStop(0, SKIN_HI); g.addColorStop(0.55, C.skin); g.addColorStop(1, SKIN_LO);
  ctx.beginPath(); ctx.ellipse(0, 12, 102, 112, 0, 0, TAU); ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 12, 102, 112, 0, 0, TAU); ctx.clip();       // side and jaw shadow
  ctx.globalAlpha = 0.22; ell(92, 30, 50, 120, SKIN_LO); ell(0, 128, 90, 30, SKIN_LO); ctx.globalAlpha = 1; ctx.restore();
  // hair: fringe with a side part, then strands and a soft shine
  ctx.beginPath(); ctx.moveTo(-106, 0); ctx.quadraticCurveTo(-122, -116, -14, -128); ctx.quadraticCurveTo(100, -136, 114, -22);
  ctx.quadraticCurveTo(96, -72, 42, -78); ctx.quadraticCurveTo(-18, -80, -58, -52); ctx.quadraticCurveTo(-88, -36, -106, 0); ctx.closePath();
  ctx.fillStyle = C.hair; ctx.fill(); rr(-108, -40, 18, 50, 8); ctx.fill(); rr(90, -40, 18, 50, 8); ctx.fill();
  ctx.lineCap = 'round';
  for (const [x0, y0, x1, y1, cx, cy] of [[-90, -40, -20, -116, -78, -100], [-60, -56, 20, -122, -30, -112], [-20, -76, 70, -114, 30, -112], [30, -78, 104, -40, 86, -90]]) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.strokeStyle = HAIR_HI2; ctx.lineWidth = 5; ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-50, -104); ctx.quadraticCurveTo(0, -122, 58, -100); ctx.strokeStyle = C.hairHi; ctx.lineWidth = 10; ctx.globalAlpha = 0.7; ctx.stroke(); ctx.globalAlpha = 1;
  // brows: thick at the inner end, tapering out
  const br = (o.brow || 0) * 16, tl = o.smirk ? 1 : 0, fr = o.frown ? 1 : 0;
  const brow = (sd, yIn, yMid, yOut) => { for (const [w, c] of [[14, C.hair], [6, HAIR_HI2]]) { ctx.beginPath(); ctx.moveTo(sd * 20, yIn); ctx.quadraticCurveTo(sd * 44, yMid, sd * 68, yOut); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); } };
  brow(-1, -32 - br + tl * 6 + fr * 12, -42 - br - tl * 4, -26 - br - fr * 6); brow(1, -32 - br - tl * 8 + fr * 12, -44 - br - tl * 10, -28 - br - tl * 6 - fr * 6);
  // eyes
  const blink = clamp(o.blink || 0), look = (o.look || 0) * 6;
  for (const sd of [-1, 1]) {
    const ex = sd * 40, ey = 6;
    if (o.eyes === 'closed' || blink > 0.85) { ctx.beginPath(); ctx.arc(ex, ey - 4, 15, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke(); continue; }
    const rx = o.eyes === 'wide' ? 26 : 22, ry = (o.eyes === 'wide' ? 21 : 14) * (1 - blink);
    ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, TAU); ctx.fillStyle = '#FBFAF7'; ctx.fill(); ctx.clip();
    circle(ex + look, ey + 1, 11, IRIS); circle(ex + look, ey + 1, 11 * 0.55, '#1B120C');
    ctx.beginPath(); ctx.arc(ex + look, ey + 1, 11, 0, TAU); ctx.strokeStyle = '#2E1E14'; ctx.lineWidth = 2; ctx.stroke();
    circle(ex + look + 4, ey - 3, 3.5, C.white); ctx.globalAlpha = 0.25; ell(ex, ey - ry * 0.7, rx, ry * 0.5, SKIN_LO); ctx.globalAlpha = 1; ctx.restore();
    ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke();   // upper lid and lashes
    ctx.beginPath(); ctx.ellipse(ex, ey + 2, rx * 0.9, ry, 0, Math.PI * 0.2, Math.PI * 0.8); ctx.strokeStyle = SKIN_LO; ctx.lineWidth = 2.5; ctx.stroke();
  }
  // nose: bridge shade, nostrils, a lit tip
  ctx.beginPath(); ctx.moveTo(8, -2); ctx.quadraticCurveTo(14, 24, 12, 38); ctx.strokeStyle = 'rgba(160,100,75,0.35)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-16, 44); ctx.quadraticCurveTo(0, 54, 16, 44); ctx.strokeStyle = SKIN_LO; ctx.lineWidth = 4; ctx.stroke();
  ell(-9, 45, 5, 3, '#A86A52'); ell(9, 45, 5, 3, '#A86A52'); ell(-2, 34, 8, 6, SKIN_HI);
  ctx.globalAlpha = 0.28; for (const sd of [-1, 1]) ell(sd * 62, 50, 22, 13, C.pink); ctx.globalAlpha = 1;
  // mouth with lips: 'smile' | 'smirk' | 'chew' | 'o' | 'flat' | 'grin'
  const m = o.mouth || 'smile'; ctx.lineCap = 'round';
  const openMouth = (w, h, y) => { ell(0, y, w, h, '#5A1F22'); ctx.save(); ctx.beginPath(); ctx.ellipse(0, y, w, h, 0, 0, TAU); ctx.clip();
    rr(-w, y - h, w * 2, h * 0.55, 4); ctx.fillStyle = '#F7F3EC'; ctx.fill(); ell(0, y + h * 0.8, w * 0.7, h * 0.5, '#C2575C'); ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, y, w + 2, h + 2, 0, 0, TAU); ctx.strokeStyle = LIP; ctx.lineWidth = 5; ctx.stroke(); };
  if (m === 'smile' || m === 'smirk' || m === 'flat') {
    const lift = m === 'smile' ? 10 : 0, sk = m === 'smirk' ? 10 : 0;
    ctx.beginPath(); ctx.moveTo(-28, 72 - sk * 0.2); ctx.quadraticCurveTo(0, 72 + lift + 4, 30, 70 - sk); ctx.strokeStyle = '#7A3434'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, 76); ctx.quadraticCurveTo(0, 90 + lift * 0.4, 22, 75 - sk * 0.5); ctx.strokeStyle = LIP_HI; ctx.lineWidth = 7; ctx.stroke();
  }
  if (m === 'chew') openMouth(20, 5 + 10 * (o.chew || 0), 76);
  if (m === 'talk') {   // lip-sync (presenter.js): open 0..1 per syllable, shaped by the vowel
    const op = clamp(o.open || 0), v = o.vowel || 'wide';
    if (op < 0.08) { ctx.beginPath(); ctx.moveTo(-24, 74); ctx.quadraticCurveTo(0, 80, 24, 74); ctx.strokeStyle = '#7A3434'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-17, 78); ctx.quadraticCurveTo(0, 88, 18, 78); ctx.strokeStyle = LIP_HI; ctx.lineWidth = 6; ctx.stroke(); }
    else openMouth(v === 'round' ? 13 + 3 * op : v === 'open' ? 21 : 24, 3 + op * (v === 'round' ? 20 : v === 'open' ? 22 : 12), 76 + op * 4);
  }
  if (m === 'o') openMouth(19, 25, 82);
  if (m === 'grin') { ctx.beginPath(); ctx.moveTo(-36, 64); ctx.quadraticCurveTo(0, 114, 36, 64); ctx.closePath(); ctx.fillStyle = '#5A1F22'; ctx.fill();
    ctx.save(); ctx.clip(); rr(-36, 62, 72, 16, 5); ctx.fillStyle = '#F7F3EC'; ctx.fill(); ctx.restore(); ctx.strokeStyle = LIP; ctx.lineWidth = 5; ctx.stroke(); }
  ctx.restore();
}
function head(o) {
  if (o.detail) return headDetailed(o);
  ctx.save(); ctx.translate(0, -350);
  ell(0, -34, 116, 94, C.hair);
  for (const sd of [-1, 1]) { ell(sd * 104, 14, 22, 28, C.skin); ell(sd * 106, 14, 10, 15, C.skinShade); }
  ell(0, 12, 102, 112, C.skin);
  // fringe with side part
  ctx.beginPath(); ctx.moveTo(-104, -6); ctx.quadraticCurveTo(-118, -112, -14, -124); ctx.quadraticCurveTo(96, -132, 112, -26);
  ctx.quadraticCurveTo(92, -70, 40, -74); ctx.quadraticCurveTo(-20, -76, -58, -50); ctx.quadraticCurveTo(-86, -34, -104, -6); ctx.closePath();
  ctx.fillStyle = C.hair; ctx.fill(); rr(-106, -40, 18, 46, 8); ctx.fill(); rr(88, -40, 18, 46, 8); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-60, -98); ctx.quadraticCurveTo(0, -118, 62, -96); ctx.strokeStyle = C.hairHi; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
  // brows: brow 0..1 raises them; smirk tilts
  const br = (o.brow || 0) * 16, tl = o.smirk ? 1 : 0, fr = o.frown ? 1 : 0;
  ctx.strokeStyle = C.hair; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(-66, -26 - br - fr * 6); ctx.quadraticCurveTo(-44, -40 - br - tl * 4, -20, -32 - br + tl * 6 + fr * 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, -32 - br - tl * 8 + fr * 12); ctx.quadraticCurveTo(44, -42 - br - tl * 10, 66, -28 - br - tl * 6 - fr * 6); ctx.stroke();
  // eyes: 'n' | 'wide' | 'closed'
  if (o.eyes === 'wide') {
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 40, 6, 24, 27, 0, 0, TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke(); circle(sd * 40, 8, 12, C.ink); circle(sd * 40 + 4, 3, 4, C.white); }
  } else if (o.eyes === 'closed') {
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * 40, 2, 13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = C.ink; ctx.lineWidth = 7; ctx.stroke(); }
  } else {
    const look = o.look || 0;
    for (const sd of [-1, 1]) { ell(sd * 40 + look * 6, 6, 11, 14, C.ink); circle(sd * 40 + 4 + look * 6, 1, 4, C.white); }
  }
  ctx.beginPath(); ctx.moveTo(4, 26); ctx.quadraticCurveTo(16, 44, 0, 48); ctx.strokeStyle = C.skinShade; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
  ctx.globalAlpha = 0.3; for (const sd of [-1, 1]) ell(sd * 62, 46, 20, 12, C.pink); ctx.globalAlpha = 1;
  // mouth: 'smile' | 'smirk' | 'chew' | 'o' | 'flat' | 'grin'
  const m = o.mouth || 'smile'; ctx.lineCap = 'round'; ctx.strokeStyle = C.mouth; ctx.lineWidth = 8;
  if (m === 'smile') { ctx.beginPath(); ctx.moveTo(-24, 70); ctx.quadraticCurveTo(0, 90, 24, 70); ctx.stroke(); }
  if (m === 'smirk') { ctx.beginPath(); ctx.moveTo(-22, 74); ctx.quadraticCurveTo(8, 88, 32, 64); ctx.stroke(); }
  if (m === 'flat') { ctx.beginPath(); ctx.moveTo(-20, 76); ctx.lineTo(20, 76); ctx.stroke(); }
  if (m === 'chew') ell(0, 76, 18, 4 + 8 * (o.chew || 0), C.mouth);
  if (m === 'o') { ell(0, 80, 20, 27, C.mouth); ell(0, 96, 13, 8, C.pink); }
  if (m === 'grin') { ctx.beginPath(); ctx.moveTo(-34, 66); ctx.quadraticCurveTo(0, 112, 34, 66); ctx.closePath(); ctx.fillStyle = C.mouth; ctx.fill(); rr(-26, 66, 52, 12, 4); ctx.fillStyle = C.white; ctx.fill(); }
  ctx.restore();
}
/** detailed body: the shirt colour becomes a jacket with lapels and buttons, over a light open-collar shirt */
function jacket(col, shade) {
  torsoPath(); ctx.fillStyle = col; ctx.fill();
  ctx.save(); torsoPath(); ctx.clip(); ctx.beginPath(); ctx.moveTo(95, -220); ctx.quadraticCurveTo(70, 0, 100, 220); ctx.lineTo(200, 220); ctx.lineTo(200, -220); ctx.closePath(); ctx.fillStyle = shade; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-54, -214); ctx.lineTo(0, -30); ctx.lineTo(54, -214); ctx.closePath(); ctx.fillStyle = '#EAF1FB'; ctx.fill();      // shirt
  ctx.beginPath(); ctx.moveTo(-6, -120); ctx.lineTo(0, -30); ctx.lineTo(6, -120); ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 4; ctx.stroke();
  for (const sd of [-1, 1]) {   // lapels and collar points
    ctx.beginPath(); ctx.moveTo(sd * 54, -214); ctx.lineTo(sd * 86, -150); ctx.lineTo(sd * 52, -120); ctx.lineTo(sd * 8, -10); ctx.lineTo(sd * 30, -214); ctx.closePath();
    ctx.fillStyle = shade; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sd * 8, -214); ctx.lineTo(sd * 46, -214); ctx.lineTo(sd * 24, -160); ctx.closePath(); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#C9D3E3'; ctx.lineWidth = 3; ctx.stroke();
  }
  for (const y of [30, 110]) circle(0, y, 9, 'rgba(0,0,0,0.35)');
  line([[-120, -40], [-60, -40]], 'rgba(255,255,255,0.35)', 5);   // breast pocket
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, -214, 46, 26, 0, 0, Math.PI); ctx.fillStyle = C.skin; ctx.fill();
}
/**
 * The hero. o = { x, y, s, detail (bool: the shaded presenter look, 2026-11-21), shirt, shirtShade (colour another character), arm (pose), finger (rad or null), eyes, mouth, chew, brow, smirk, frown, look (-1..1),
 *   xray (bool: whole body becomes x-ray, head stays normal), pulse (stomach swell 0..1),
 *   holding: [drawFn(x, y)] drawn at the right hand, inside: [x, y, rot] a gum drawn inside the body (local coords) }
 */
export function man(o) {
  const s = o.s || 1, XR = !!o.xray;
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s, s);
  if (XR) {
    for (const x of [-128, 6]) {
      rr(x, 180, 122, 440, 40); ctx.fillStyle = C.xnavy; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = C.cyan; ctx.stroke();
      const cx = x + 61; line([[cx, 200], [cx, 380]], C.cyan, 16); circle(cx, 400, 20, C.cyan); line([[cx - 9, 420], [cx - 9, 600]], C.cyan, 8); line([[cx + 9, 420], [cx + 9, 600]], C.cyan, 8);
    }
    rr(-36, -250, 72, 60, 20); ctx.fillStyle = C.xnavy; ctx.fill();
    for (let y = -246; y < -200; y += 22) { rr(-13, y, 26, 16, 6); ctx.fillStyle = C.cyan; ctx.fill(); }
  } else {
    rr(-128, 180, 122, 440, 40); ctx.fillStyle = C.pants; ctx.fill(); rr(6, 180, 122, 440, 40); ctx.fill();
    rr(6, 180, 40, 440, [0, 0, 0, 30]); ctx.fillStyle = C.pantsShade; ctx.fill();
    rr(-36, -250, 72, 60, 20); ctx.fillStyle = C.skin; ctx.fill();
    if (o.detail) { ctx.globalAlpha = 0.3; ell(0, -232, 38, 14, C.skinShade); ctx.globalAlpha = 1; }   // shadow under the chin
  }
  const D = !!o.detail && !XR;   // detailed host: a navy jacket unless a colour is given (shirt colour tells characters apart)
  const tee = o.shirt || (D ? '#2D3E5E' : C.shirt), teeShade = o.shirtShade || (D ? '#22304A' : C.shirtShade);
  arm(-1, o.armL || ARM.down, null, XR, tee, D, o.handL);
  if (XR) skeletonTorso(o.pulse || 0);
  else if (D) jacket(tee, teeShade);
  else {
    torsoPath(); ctx.fillStyle = tee; ctx.fill();
    ctx.save(); torsoPath(); ctx.clip(); ctx.beginPath(); ctx.moveTo(95, -220); ctx.quadraticCurveTo(70, 0, 100, 220); ctx.lineTo(200, 220); ctx.lineTo(200, -220); ctx.closePath(); ctx.fillStyle = teeShade; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, -214, 46, 26, 0, 0, Math.PI); ctx.fillStyle = C.skin; ctx.fill(); ctx.strokeStyle = teeShade; ctx.lineWidth = 12; ctx.stroke();
  }
  ctx.save(); ctx.translate(0, -230); ctx.rotate(o.headTilt || 0); ctx.translate(0, 230 + (o.headDY || 0)); head(o); ctx.restore();   // tilt and nod pivot at the neck
  const ra = o.arm || ARM.down;
  arm(1, ra, o.finger ?? null, XR, tee, D, o.handR || (o.arm === ARM.point ? 'point' : 'relaxed'));
  if (o.holding) o.holding(ra.h[0] - 34, ra.h[1] - 14);
  if (o.inside) gum(o.inside[0], o.inside[1], 0.5, o.inside[2] || 0);
  ctx.restore();
}
/** follow FOOD_PATH: u 0..1 → [x, y] in the man's local coords */
export function foodAt(u) {
  const P = FOOD_PATH, n = P.length - 1, k = clamp(u) * n, i = Math.min(n - 1, Math.floor(k)), f = k - i;
  return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)];
}
