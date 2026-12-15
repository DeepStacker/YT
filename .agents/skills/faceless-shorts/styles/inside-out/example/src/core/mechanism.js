// Mechanism kit (2026-12-03): the "system world" look of Mechanism (@MechanismIndia, script.json "channel": "mirror"),
// built for the first Short (UPI, videos/mech-upi) and meant for every video of the channel: how one of India's systems
// works, shown as ONE isometric world of buildings joined by rails, a message (the hero, in brass) travelling between
// them, and a camera on a rail that dives into each building and pulls back to the whole network.
// Look rules (also in styles/inside-out/STYLE.md §10): dark ground #101318 with a faint steel grid; buildings in flat
// steel tones (top light, left mid, right dark; no gradients); one hero colour per video, brass #F2A900 (the message or
// the money); teal #1FC8B0 for replies, success and data coming back; red only for a failure; labels are pills with a
// leader line, one at a time; every element is a pure function of the time it is given (frames render in any order).
//
// Coordinates: the ground is a plane in "plane px" (X right, Y down the screen when the camera is at zoom 1); heights Z go
// up the screen. A camera { x, y, z } puts plane point (x, y) at the frame's centre (540, CY) at zoom z.
//   view(cam, fn)          draws fn() in the camera's space (plane px); P(cam, X, Y, Z) → frame px for 2D overlays
//   camRail(keys, t)       a camera on a rail: keys [[t, { x, y, z, move, dx, dy, push }], ...] (absolute film time); it
//                          eases into each key over `move` s (default 0.9; 0 = hard cut), then drifts (dx, dy px/s) and
//                          pushes (push, zoom per s, default 0.03) so a held shot never freezes
//   ground(cam, t)         the dark floor with its grid (fills the frame whatever the camera)
//   box(X, Y, w, d, h, tones)  an isometric block; face(o, u, v, fn) maps the unit square onto a face for details
//   bank / server / hub / vault / stall / phoneStand / tower   the buildings (options at each function)
//   rail(pts, o)           a ground rail with moving dashes; along(pts, u) a point and heading on it
//   packet(X, Y, o)        the message: a hovering capsule with a glyph, shadow and trail
//   field(cam, t, o)       the whole country's traffic: a lattice of small nodes with hundreds of messages moving
//   phoneUI(x, y, s, o)    our own phone screen design (never a real app's): scan, amount, pin, wait, done, got, fail
//   pill / tag / readout / lookup / ledger / tally / clockRing / photoCard   2D overlays in frame px (Devanagari works
//                          through the Inter family)
//   flowStrip(steps, pos, t, a)   the channel's signature: the whole chain as a strip of chips across the top of the frame,
//                          filling step by step as the message travels (pos 2.4 = step 3 reached, 40 % on to step 4); it
//                          recurs in every Mechanism video so the viewer always knows where in the system we are
import { ctx, clamp, lerp, seg, eo, eio, eob, rr, TAU, rnd } from './lib.js';
import { gear } from './brand.js';

export const M = {
  bg: '#101318', bg2: '#1E2530', panel: '#161B23', line: '#2A323E', steel: '#DCE3EA', mute: '#9AA6B4', dim: '#5B6675',
  brass: '#F2A900', brassHi: '#FFD35C', brassLo: '#B07A00', teal: '#1FC8B0', tealLo: '#11806F', red: '#FF5A4E', ink: '#0B0E12', white: '#FFFFFF',
};
export const CY = 820;   // the frame's visual centre: above the caption band (y 1250-1550)
const IX = 0.866, IY = 0.5;

// ── camera ──
export function camRail(keys, t) {
  let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
  const [t1, K] = keys[i], prev = i ? keys[i - 1][1] : K, prevAt = i ? camHold(keys, i - 1, t1) : K;
  const mv = K.move ?? 0.9, k = mv <= 0 ? 1 : eio(clamp((t - t1) / mv));
  const held = Math.max(0, t - t1 - mv), push = K.push ?? 0.03;
  void prev;
  return {
    x: lerp(prevAt.x, K.x, k) + (K.dx || 0) * held,
    y: lerp(prevAt.y, K.y, k) + (K.dy || 0) * held,
    z: lerp(prevAt.z, K.z, k) * (1 + push * held),
  };
}
function camHold(keys, i, t) {   // where key i's camera had drifted to by time t (the start of the next move)
  const [t1, K] = keys[i], mv = K.move ?? 0.9, held = Math.max(0, t - t1 - mv);
  return { x: K.x + (K.dx || 0) * held, y: K.y + (K.dy || 0) * held, z: K.z * (1 + (K.push ?? 0.03) * held) };
}
export const P = (cam, X, Y, Z = 0) => [540 + (X - cam.x) * cam.z, CY + (Y - Z - cam.y) * cam.z];
export function view(cam, fn) { ctx.save(); ctx.translate(540, CY); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y); fn(); ctx.restore(); }

// ── ground ──
export function ground(cam, t, { grid = 1 } = {}) {
  ctx.fillStyle = M.bg; ctx.fillRect(-400, -400, 1880, 2720);
  if (grid <= 0) return;
  // iso grid lines (two families) across the visible area, in plane px
  const half = [760 / cam.z, 1500 / cam.z], step = 120;
  ctx.save(); ctx.globalAlpha = 0.5 * grid; ctx.strokeStyle = M.line; ctx.lineWidth = 2 / cam.z;
  view(cam, () => {
    const x0 = cam.x - half[0], x1 = cam.x + half[0], y0 = cam.y - half[1], y1 = cam.y + half[1];
    for (const s of [1, -1]) {   // lines along the two iso axes: y = ±x·(IY/IX) + c
      const m = s * IY / IX, cs = [y0 - m * x1, y0 - m * x0, y1 - m * x1, y1 - m * x0], c0 = Math.min(...cs), c1 = Math.max(...cs);
      ctx.beginPath();
      for (let c = Math.floor(c0 / step) * step; c <= c1; c += step) { ctx.moveTo(x0, m * x0 + c); ctx.lineTo(x1, m * x1 + c); }
      ctx.stroke();
    }
  });
  ctx.restore();
  // a soft vignette keeps the eye in the middle (flat, one dark band at the edges)
  const g = ctx.createRadialGradient(540, CY, 300, 540, CY, 1250); g.addColorStop(0, 'rgba(16,19,24,0)'); g.addColorStop(1, 'rgba(8,10,13,0.75)');
  ctx.fillStyle = g; ctx.fillRect(-400, -400, 1880, 2720);
}

// ── isometric blocks ──
const pt = (x, y) => [x, y];
/** corners of a w × d footprint centred on (X, Y), lifted by z: [back, right, front, left] */
export function foot(X, Y, w, d, z = 0) {
  const ex = [IX * w / 2, IY * w / 2], ey = [-IX * d / 2, IY * d / 2];
  return [pt(X - ex[0] - ey[0], Y - ex[1] - ey[1] - z), pt(X + ex[0] - ey[0], Y + ex[1] - ey[1] - z), pt(X + ex[0] + ey[0], Y + ex[1] + ey[1] - z), pt(X - ex[0] + ey[0], Y - ex[1] + ey[1] - z)];
}
export function poly(pts, fill, stroke, lw = 2) {
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}
export const TONES = { steel: ['#C9D2DC', '#8D99A8', '#6A7583'], dark: ['#3A4452', '#262E39', '#1C232C'], brass: ['#FFCF4D', '#D99800', '#A87500'],
  teal: ['#5FE3CF', '#1FB09B', '#14806F'], slate: ['#7F8C9C', '#566170', '#434C58'], red: ['#FF8A80', '#E0483D', '#B33228'] };
/** an isometric box on the ground: tones [top, left, right]; returns its faces for details */
export function box(X, Y, w, d, h, tones = TONES.steel, z = 0) {
  const b = foot(X, Y, w, d, z), t = foot(X, Y, w, d, z + h);
  const left = [b[3], b[2], t[2], t[3]], right = [b[2], b[1], t[1], t[2]];
  poly(left, tones[1]); poly(right, tones[2]); poly(t, tones[0]);
  ctx.strokeStyle = 'rgba(16,19,24,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...t[2]); ctx.lineTo(...b[2]); ctx.stroke();
  return { top: t, left: { o: b[3], u: [b[2][0] - b[3][0], b[2][1] - b[3][1]], v: [0, -h] }, right: { o: b[2], u: [b[1][0] - b[2][0], b[1][1] - b[2][1]], v: [0, -h] } };
}
/** draw fn(…) in a face's own unit square (u along the face, v up it; 0..1 each) */
export function face(f, fn) { ctx.save(); ctx.transform(f.u[0], f.u[1], f.v[0], f.v[1], f.o[0], f.o[1]); fn(); ctx.restore(); }
export function shadow(X, Y, r, a = 0.35) { ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.ellipse(X, Y, r, r * IY, 0, 0, TAU); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore(); }
/** a building rising out of the ground: k 0..1 scales its height with a small overshoot */
export const rise = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : eob(k));

/** a bank: a plinth, a hall with columns on both faces, a pediment roof, an accent band (its own colour, never a logo) */
export function bank(X, Y, s, { k = 1, accent = M.brass, glow = 0 } = {}) {
  const h = 150 * s * rise(k); if (h <= 0) return;
  if (glow > 0) ring(X, Y, 160 * s, accent, glow);
  shadow(X + 20 * s, Y + 10 * s, 170 * s, 0.3);
  box(X, Y, 260 * s, 210 * s, 18 * s * rise(k), TONES.slate);
  const hall = box(X, Y, 230 * s, 180 * s, h, TONES.steel, 18 * s * rise(k));
  for (const f of [hall.left, hall.right]) face(f, () => {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(16,19,24,0.22)'; ctx.fillRect(0.08 + i * 0.19, 0.1, 0.07, 0.72); }
    ctx.fillStyle = accent; ctx.fillRect(0, 0.86, 1, 0.08);
  });
  const roofZ = 18 * s * rise(k) + h;
  box(X, Y, 250 * s, 200 * s, 14 * s, TONES.slate, roofZ);
  const t = foot(X, Y, 250 * s, 200 * s, roofZ + 14 * s), apex = [(t[0][0] + t[1][0]) / 2, (t[0][1] + t[1][1]) / 2 - 55 * s], apex2 = [(t[3][0] + t[2][0]) / 2, (t[3][1] + t[2][1]) / 2 - 55 * s];
  poly([t[3], t[2], apex2], TONES.steel[1]); poly([t[2], t[1], apex, apex2], TONES.steel[0]);
  // the rupee sign on the pediment, small: a bank, not any particular bank
  ctx.save(); ctx.fillStyle = M.ink; ctx.font = `900 ${34 * s}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('₹', (t[3][0] + t[2][0] + apex2[0]) / 3, (t[3][1] + t[2][1] + apex2[1]) / 3 + 4 * s); ctx.restore();
}
/** a server tower: a dark block whose two faces carry rows of blinking lights (seeded, so frames never depend on order) */
export function server(X, Y, s, t, { k = 1, color = M.teal, busy = 1 } = {}) {
  const h = 260 * s * rise(k); if (h <= 0) return;
  shadow(X + 16 * s, Y + 8 * s, 110 * s, 0.3);
  const b = box(X, Y, 130 * s, 130 * s, h, TONES.dark);
  for (const [f, sd] of [[b.left, 1], [b.right, 2]]) face(f, () => {
    for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++) {
      const on = rnd(r * 7 + c * 13 + sd * 101 + Math.floor(t * (5 + rnd(r + c) * 7))) < 0.35 + 0.45 * busy;
      ctx.fillStyle = on ? color : '#2E3845'; ctx.fillRect(0.12 + c * 0.2, 0.1 + r * 0.088, 0.12, 0.035);
    }
  });
}
/** the switch: a round hall with a big gear turning on its roof (the channel's mark, alive) and ports around its base */
export function hub(X, Y, s, t, { k = 1, spin = 1, glow = 0, label } = {}) {
  const r = 190 * s, h = 120 * s * rise(k); if (h <= 0) return;
  if (glow > 0) ring(X, Y, r * 1.25, M.teal, glow);
  shadow(X + 20 * s, Y + 10 * s, r * 1.1, 0.35);
  // the drum: side band and top ellipse
  ctx.beginPath(); ctx.ellipse(X, Y, r, r * IY, 0, 0, Math.PI); ctx.lineTo(X - r, Y - h); ctx.ellipse(X, Y - h, r, r * IY, 0, Math.PI, 0, true); ctx.closePath();
  ctx.fillStyle = TONES.steel[1]; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = TONES.steel[2]; ctx.fillRect(X, Y - h - r, r * 1.2, h + r * 1.2); ctx.restore();   // the shaded half
  for (let i = 0; i < 12; i++) {   // ports: dark doors round the drum, the front ones visible
    const a = (i / 12) * TAU + 0.13; if (Math.sin(a) < 0.15) continue;
    const px = X + Math.cos(a) * r, py = Y + Math.sin(a) * r * IY;
    ctx.fillStyle = 'rgba(16,19,24,0.55)'; rr(px - 13 * s, py - h * 0.62, 26 * s, h * 0.5, 6 * s); ctx.fill();
    ctx.fillStyle = rnd(i + Math.floor(t * 6)) < 0.4 * spin ? M.teal : '#2E3845'; ctx.fillRect(px - 8 * s, py - h * 0.75, 16 * s, 5 * s);
  }
  ctx.beginPath(); ctx.ellipse(X, Y - h, r, r * IY, 0, 0, TAU); ctx.fillStyle = TONES.steel[0]; ctx.fill();
  // the gear lies flat on the roof (squashed to the iso plane) and turns
  ctx.save(); ctx.translate(X, Y - h - 6 * s); ctx.scale(1, IY);
  gear(0, 0, r * 0.82, 14, '#AEB9C6', 0, t * 0.6 * spin); gear(0, -10 * s / IY, r * 0.82, 14, M.steel, 0.44, t * 0.6 * spin, TONES.steel[1]);
  ctx.beginPath(); ctx.arc(0, -10 * s / IY, r * 0.2, 0, TAU); ctx.fillStyle = M.teal; ctx.fill();
  ctx.restore();
  void label;
}
/** the central bank's vault: a heavy wide block with a round vault door on its right face; open 0..1 swings the door */
export function vault(X, Y, s, t, { k = 1, open = 0, glow = 0 } = {}) {
  const h = 170 * s * rise(k); if (h <= 0) return;
  if (glow > 0) ring(X, Y, 260 * s, M.brass, glow);
  shadow(X + 24 * s, Y + 12 * s, 260 * s, 0.35);
  box(X, Y, 420 * s, 300 * s, 24 * s * rise(k), TONES.slate);
  const b = box(X, Y, 380 * s, 260 * s, h, TONES.steel, 24 * s * rise(k));
  face(b.left, () => { for (let i = 0; i < 7; i++) { ctx.fillStyle = 'rgba(16,19,24,0.2)'; ctx.fillRect(0.06 + i * 0.135, 0.12, 0.06, 0.72); } });
  face(b.right, () => {
    ctx.save(); ctx.translate(0.5, 0.48); ctx.scale(1, 1.25);
    ctx.beginPath(); ctx.arc(0, 0, 0.3, 0, TAU); ctx.fillStyle = M.ink; ctx.fill();   // the opening
    ctx.rotate(-open * 1.2); ctx.translate(-open * 0.18, 0);
    ctx.beginPath(); ctx.arc(0, 0, 0.29, 0, TAU); ctx.fillStyle = '#B9C3CE'; ctx.fill();
    ctx.lineWidth = 0.025; ctx.strokeStyle = '#7C8796'; ctx.stroke();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 0.4 * open; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 0.2, Math.sin(a) * 0.2); ctx.stroke(); }
    ctx.restore();
  });
  box(X, Y, 400 * s, 280 * s, 18 * s, TONES.slate, 24 * s * rise(k) + h);
}
/** a small shop: a counter under a striped awning */
export function stall(X, Y, s, { k = 1, accent = M.teal } = {}) {
  const h = 110 * s * rise(k); if (h <= 0) return;
  shadow(X + 14 * s, Y + 8 * s, 140 * s, 0.3);
  const b = box(X, Y, 200 * s, 150 * s, h, TONES.slate);
  face(b.left, () => { ctx.fillStyle = 'rgba(16,19,24,0.45)'; ctx.fillRect(0.1, 0.35, 0.8, 0.55); });
  const aw = foot(X, Y, 230 * s, 180 * s, h + 10 * s);
  poly([aw[3], aw[2], [aw[2][0], aw[2][1] + 34 * s], [aw[3][0], aw[3][1] + 34 * s]], accent);
  for (let i = 0; i < 6; i += 2) { const a = i / 6, b2 = (i + 1) / 6, L = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
    poly([L(aw[3], aw[2], a), L(aw[3], aw[2], b2), [L(aw[3], aw[2], b2)[0], L(aw[3], aw[2], b2)[1] + 34 * s], [L(aw[3], aw[2], a)[0], L(aw[3], aw[2], a)[1] + 34 * s]], M.steel); }
  poly(aw, TONES.teal[0]);
}
/** a phone standing on the ground like a billboard, its screen drawn by phoneUI (readable when the camera comes close) */
export function phoneStand(X, Y, s, ui, { k = 1, glow = 0, color = M.brass } = {}) {
  const sc = s * rise(k); if (sc <= 0) return;
  if (glow > 0) ring(X, Y, 120 * s, color, glow);
  shadow(X + 14 * s, Y + 6 * s, 90 * s, 0.4);
  ctx.save(); ctx.translate(X, Y); ctx.scale(sc, sc);
  ctx.fillStyle = '#05070A'; rr(-70 + 10, -300 + 8, 140, 292, 22); ctx.fill();   // the edge (thickness), offset right
  phoneUI(0, -154, 0.5, ui);
  ctx.restore();
}
/** a tower block (for the field and the skyline): a plain tall box with window rows */
export function tower(X, Y, w, h, tones = TONES.dark, lit = 0.3, seed = 0) {
  const b = box(X, Y, w, w, h, tones);
  face(b.left, () => { for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) { ctx.fillStyle = rnd(seed + r * 3 + c) < lit ? M.brassHi : 'rgba(255,255,255,0.08)'; ctx.fillRect(0.15 + c * 0.25, 0.12 + r * 0.13, 0.15, 0.06); } });
}
/** a glowing ring on the ground round a building that is "working" (a = 0..1) */
export function ring(X, Y, r, color, a) {
  ctx.save(); ctx.globalAlpha = 0.55 * a; ctx.strokeStyle = color; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(X, Y, r, r * IY, 0, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 0.14 * a; ctx.fillStyle = color; ctx.fill(); ctx.restore();
}

// ── rails and the message ──
const lens = (pts) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; };
/** the point at fraction u (0..1) along a polyline, with its heading */
export function along(pts, u) {
  const L = lens(pts), d = clamp(u) * L[L.length - 1]; let i = 1; while (i < pts.length - 1 && L[i] < d) i++;
  const k = (d - L[i - 1]) / ((L[i] - L[i - 1]) || 1), a = pts[i - 1], b = pts[i];
  return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
function partial(pts, u) { const L = lens(pts), d = clamp(u) * L[L.length - 1], out = [pts[0]]; for (let i = 1; i < pts.length; i++) { if (L[i] <= d) out.push(pts[i]); else { const k = (d - L[i - 1]) / (L[i] - L[i - 1]); out.push([lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]); break; } } return out; }
const stroke = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
/** a rail on the ground between buildings: build 0..1 lays it from the start; flow > 0 runs dashes along it (colour) */
export function rail(pts, t, { build = 1, flow = 0, color = M.brass, dir = 1, w = 22, active = 0 } = {}) {
  if (build <= 0) return;
  const p = partial(pts, build);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0A0C10'; ctx.lineWidth = w + 10; stroke(p);
  ctx.strokeStyle = '#252D38'; ctx.lineWidth = w; stroke(p);
  if (active > 0) { ctx.globalAlpha = active; ctx.strokeStyle = color; ctx.lineWidth = w * 0.4; stroke(p); ctx.globalAlpha = 1; }
  if (flow > 0) {
    ctx.globalAlpha = flow; ctx.strokeStyle = color; ctx.lineWidth = w * 0.32; ctx.setLineDash([w * 0.9, w * 1.6]); ctx.lineDashOffset = -dir * t * 160; stroke(p); ctx.setLineDash([]);
  }
  ctx.restore();
}
/** the message: a capsule hovering over the rail, with a glyph (₹, ✓, ?, ✕), its shadow and a short trail */
export function packet(X, Y, { s = 1, color = M.brass, glyph = '₹', t = 0, trail = null, a = 1, size = 1 } = {}) {
  if (a <= 0) return;
  const hov = 46 * s + Math.sin(t * 7) * 5 * s, k = s * size;
  ctx.save(); ctx.globalAlpha = a;
  if (trail) { ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = a * (0.32 - i * 0.09); ctx.strokeStyle = color; ctx.lineWidth = (26 - i * 6) * k; stroke(trail); } ctx.globalAlpha = a; }
  shadow(X, Y, 34 * k, 0.45 * a);
  ctx.translate(X, Y - hov);
  ctx.shadowColor = color; ctx.shadowBlur = 30 * k;
  rr(-46 * k, -32 * k, 92 * k, 64 * k, 18 * k); ctx.fillStyle = color; ctx.fill(); ctx.shadowBlur = 0;
  ctx.lineWidth = 5 * k; ctx.strokeStyle = M.ink; ctx.stroke();
  ctx.fillStyle = M.ink; ctx.font = `900 ${42 * k}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(glyph, 0, 3 * k);
  ctx.restore();
}
/** the trail behind a packet at fraction u of a path: the last `len` of the path */
export const trailOf = (pts, u, len = 0.12) => { const a = clamp(u - len), out = []; for (let i = 0; i <= 8; i++) { const q = along(pts, lerp(a, u, i / 8)); out.push([q.x, q.y]); } return out; };

/** the whole country's traffic: a lattice of small phones and banks across the plane, messages moving between them.
 *  Drawn in plane px around (cx, cy) out to `span`; density 0..1 thins it (pure function of t) */
export function field(t, { cx = 0, cy = 0, span = 2600, step = 260, density = 1, a = 1, zoom = 1 } = {}) {
  if (a <= 0) return;
  const g = Math.max(1, 0.4 / zoom);   // marks keep a readable size on screen however far out the camera is
  ctx.save(); ctx.globalAlpha = a;
  const n = Math.ceil(span / step), node = (i, j) => [cx + (i - j) * step * IX + (rnd(i * 31 + j) - 0.5) * 60, cy + (i + j) * step * IY + (rnd(j * 17 + i) - 0.5) * 40];
  ctx.strokeStyle = '#26303C'; ctx.lineWidth = 6 * g; ctx.beginPath();
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const p = node(i, j), q = node(i + 1, j), r = node(i, j + 1); ctx.moveTo(...p); ctx.lineTo(...q); ctx.moveTo(...p); ctx.lineTo(...r); }
  ctx.stroke();
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const [x, y] = node(i, j), kind = rnd(i * 13 + j * 7);
    ctx.save(); ctx.translate(x, y); ctx.scale(g, g);
    if (kind < 0.18) { ctx.fillStyle = '#8D99A8'; ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(34, -20); ctx.lineTo(0, 0); ctx.lineTo(-34, -20); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#566170'; ctx.fillRect(-34, -20, 34, 34); ctx.fillStyle = '#434C58'; ctx.fillRect(0, -20, 34, 34); }
    else { ctx.fillStyle = '#3A4452'; rr(-9, -26, 18, 30, 4); ctx.fill(); ctx.fillStyle = rnd(i * 5 + j * 3 + Math.floor(t * 3)) < 0.4 ? M.brassHi : '#5B6675'; ctx.fillRect(-6, -22, 12, 16); }
    ctx.restore();
  }
  for (let m = 0; m < 420 * density; m++) {   // messages: each runs along one lattice edge, looping at its own rate
    const i = Math.floor(rnd(m * 3.1) * 2 * n) - n, j = Math.floor(rnd(m * 7.7) * 2 * n) - n, horiz = rnd(m * 1.3) < 0.5;
    const p = node(i, j), q = horiz ? node(i + 1, j) : node(i, j + 1), u = (t * (0.6 + rnd(m) * 1.4) + rnd(m * 9.1)) % 1, rev = rnd(m * 4.4) < 0.5;
    const x = lerp(p[0], q[0], rev ? 1 - u : u), y = lerp(p[1], q[1], rev ? 1 - u : u), col = rnd(m * 2.2) < 0.78 ? M.brass : M.teal;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - 10 * g, 9 * g, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ── the phone screen (our own design) ──
// phoneUI(x, y, s, { screen, k, press, digits, lock, amount, payee, id, t }) draws a 280 x 584 phone centred at (x, y),
// scaled by s. Screens: 'scan' (a QR viewfinder; k = scan line), 'amount' (payee, amount, the PAY button; press 0..1),
// 'pin' (UPI PIN dots fill with digits 0..4, lock 0..1 closes a padlock over them), 'wait' (a ring turning), 'done' (teal
// tick, amount, "Payment Successful"), 'got' (the shop's phone: amount received, a speaker sounding), 'fail' (red cross).
export function phoneUI(x, y, s, o = {}) {
  const { screen = 'amount', k = 1, press = 0, digits = 0, lock = 0, amount = '₹250', payee = 'रामू जनरल स्टोर', id = 'ramu@bank', t = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#0A0C10'; rr(-140, -292, 280, 584, 40); ctx.fill();
  ctx.fillStyle = '#2B3340'; rr(-140, -292, 280, 584, 40); ctx.lineWidth = 6; ctx.strokeStyle = '#3A4452'; ctx.stroke();
  ctx.save(); rr(-126, -278, 252, 556, 30); ctx.clip();
  ctx.fillStyle = '#141922'; ctx.fillRect(-126, -278, 252, 556);
  ctx.fillStyle = '#05070A'; rr(-34, -270, 68, 16, 8); ctx.fill();   // the camera notch
  const T = (txt, yy, size, col = M.steel, w = 900) => { ctx.font = `${w} ${size}px Inter`; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, yy, 230); };
  if (screen === 'scan') {
    ctx.fillStyle = '#0B0E13'; ctx.fillRect(-126, -278, 252, 556);
    for (let r = 0; r < 13; r++) for (let c = 0; c < 13; c++) {   // a QR-like pattern (seeded; not a real code)
      const finder = (r < 3 && c < 3) || (r < 3 && c > 9) || (r > 9 && c < 3);
      if (finder || rnd(r * 13 + c + 5) < 0.45) { ctx.fillStyle = M.steel; ctx.fillRect(-91 + c * 14, -91 + r * 14, 13, 13); }
    }
    ctx.strokeStyle = M.brass; ctx.lineWidth = 7;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(sx * 110, sy * 80); ctx.lineTo(sx * 110, sy * 110); ctx.lineTo(sx * 80, sy * 110); ctx.stroke(); }
    ctx.fillStyle = M.brass; ctx.globalAlpha = 0.9; ctx.fillRect(-105, lerp(-100, 100, (k * 1.6) % 1), 210, 5); ctx.globalAlpha = 1;
    T('QR', 175, 30, M.mute);
  } else if (screen === 'amount' || screen === 'pin' || screen === 'wait') {
    ctx.fillStyle = M.bg2; ctx.beginPath(); ctx.arc(0, -190, 34, 0, TAU); ctx.fill(); T('र', -188, 34, M.brass);
    T(payee, -132, 22); T(id, -104, 18, M.mute, 800);
    if (screen === 'amount') {
      T(amount.slice(0, Math.max(1, Math.round(amount.length * clamp(k * 1.3)))), -10, 72, M.white);
      const bp = 1 - 0.08 * Math.sin(Math.PI * clamp(press)), by = 190;
      ctx.save(); ctx.translate(0, by); ctx.scale(bp, bp); ctx.fillStyle = M.brass; rr(-100, -36, 200, 72, 36); ctx.fill(); ctx.restore();
      T('PAY', by + 2, 34, M.ink);
      if (press > 0) { ctx.save(); ctx.globalAlpha = 1 - clamp(press); ctx.strokeStyle = M.brassHi; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, by, 40 + 90 * clamp(press), 0, TAU); ctx.stroke(); ctx.restore(); }
    } else if (screen === 'pin') {
      T('UPI PIN', -62, 30, M.steel);
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-72 + i * 48, 20, 14, 0, TAU); if (i < digits) { ctx.fillStyle = M.brass; ctx.fill(); } else { ctx.lineWidth = 4; ctx.strokeStyle = M.dim; ctx.stroke(); } }
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { ctx.fillStyle = '#1F2632'; rr(-96 + c * 66, 80 + r * 56, 60, 48, 12); ctx.fill(); T(String(r * 3 + c + 1), 104 + r * 56, 24, M.mute, 800); }
      if (lock > 0) padlock(0, 64, 1.15 * eob(clamp(lock)), clamp(lock * 2), M.teal);   // below the title, over the dots
    } else { ctx.save(); ctx.translate(0, 20); ctx.rotate(t * 5); ctx.lineWidth = 12; ctx.strokeStyle = M.brass; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 56, 0, 4.2); ctx.stroke(); ctx.restore(); }
  } else if (screen === 'done' || screen === 'got' || screen === 'fail') {
    const col = screen === 'fail' ? M.red : M.teal, kk = eob(clamp(k));
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -90, 78 * kk, 0, TAU); ctx.fill();
    ctx.strokeStyle = M.ink; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath();
    if (screen === 'fail') { ctx.moveTo(-30 * kk, -120); ctx.lineTo(30 * kk, -60); ctx.moveTo(30 * kk, -120); ctx.lineTo(-30 * kk, -60); }
    else { ctx.moveTo(-34 * kk, -92); ctx.lineTo(-8 * kk, -66); ctx.lineTo(38 * kk, -118); }
    ctx.stroke();
    T(amount, 40, 64, M.white);
    T(screen === 'done' ? 'Payment Successful' : screen === 'got' ? 'प्राप्त हुए' : 'गलत PIN', 104, screen === 'done' ? 26 : 30, col);
    if (screen === 'got') for (let i = 0; i < 3; i++) {   // the speaker sounding: arcs that ripple out
      const u = (t * 1.4 + i / 3) % 1; ctx.save(); ctx.globalAlpha = (1 - u) * clamp(k * 2); ctx.strokeStyle = M.teal; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 190, 30 + u * 70, -2.4, -0.74); ctx.stroke(); ctx.restore();
    }
  }
  ctx.restore(); ctx.restore();
}
/** a padlock closing (shackle comes down with k) */
export function padlock(x, y, s, k = 1, color = M.teal) {
  if (s <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineWidth = 16; ctx.strokeStyle = M.steel; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -40 + 26 * (1 - k), 38, Math.PI, 0); ctx.lineTo(38, -10 + 26 * (1 - k)); ctx.stroke();
  ctx.fillStyle = color; rr(-62, -24, 124, 92, 18); ctx.fill(); ctx.fillStyle = M.ink; ctx.beginPath(); ctx.arc(0, 14, 13, 0, TAU); ctx.fill(); ctx.fillRect(-5, 14, 10, 28);
  ctx.restore();
}

// ── 2D overlays (frame px) ──
const fit = (txt, size, maxW, w = 900) => { ctx.font = `${w} ${size}px Inter`; const m = ctx.measureText(txt).width; return m > maxW ? size * maxW / m : size; };
/** a label pill pinned to a point (ax, ay) with a leader line; k 0..1 pops it in. side: the pill's offset [dx, dy] */
export function tag(ax, ay, text, k, { color = M.steel, fg = M.ink, off = [0, -150], size = 58 } = {}) {
  if (k <= 0) return;
  const e = eob(clamp(k)), px = clamp(ax + off[0], 170, 910), py = Math.min(ay + off[1], 1180);
  ctx.save(); ctx.globalAlpha = clamp(k * 3);
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, px, e), lerp(ay, py, e)); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(ax, ay, 9, 0, TAU); ctx.fill();
  pill(text, lerp(ax, px, e), lerp(ay, py, e), size, color, fg, e);
  ctx.restore();
}
export function pill(text, x, y, size = 58, bg = M.steel, fg = M.ink, sc = 1) {
  const fs = fit(text, size, 860); ctx.font = `900 ${fs}px Inter`; const w = ctx.measureText(text).width + fs * 1.1, h = fs * 1.6;
  ctx.save(); ctx.translate(clamp(x, 60 + w / 2, 1020 - w / 2), y); ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
  rr(-w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = bg; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, fs * 0.06);
  ctx.restore();
}
/** one big readout: a number (or short text) with a small line under it, on a dark panel */
export function readout(x, y, big, sub, k, { color = M.brass, size = 120 } = {}) {
  if (k <= 0) return;
  const e = eob(clamp(k)), fs = fit(big, size, 820), ss = fit(sub || '', 40, 820, 800);
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.globalAlpha = clamp(k * 3);
  ctx.font = `900 ${fs}px Inter`; const w = Math.max(ctx.measureText(big).width, (ctx.font = `800 ${ss}px Inter`, ctx.measureText(sub || '').width)) + 90, h = fs * 1.05 + (sub ? ss * 1.6 : 0) + 50;
  ctx.fillStyle = 'rgba(14,17,22,0.92)'; rr(-w / 2, -h / 2, w, h, 28); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = color; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 ${fs}px Inter`; ctx.fillStyle = color; ctx.fillText(big, 0, -h / 2 + 25 + fs * 0.55);
  if (sub) { ctx.font = `800 ${ss}px Inter`; ctx.fillStyle = M.steel; ctx.fillText(sub, 0, h / 2 - 25 - ss * 0.7); }
  ctx.restore();
}
/** a panel of rows that tick in one by one: rows [{ a: 'left text', b: 'right text', ok: true|false|null, col }], k 0..rows */
export function ledger(x, y, title, rows, k, { w = 820, color = M.steel } = {}) {
  if (k <= 0) return;
  const rh = 112, h = 130 + rows.length * rh, e = eob(clamp(k));
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  ctx.fillStyle = 'rgba(14,17,22,0.94)'; rr(-w / 2, -h / 2, w, h, 30); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = color; ctx.stroke();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `900 ${fit(title, 54, w - 80)}px Inter`; ctx.fillStyle = color; ctx.fillText(title, -w / 2 + 40, -h / 2 + 66);
  rows.forEach((r, i) => {
    const kk = clamp(k - 0.3 - i * 0.7); if (kk <= 0) return;
    const yy = -h / 2 + 130 + i * rh + rh / 2; ctx.globalAlpha = clamp(kk * 3);
    ctx.fillStyle = '#1D232D'; rr(-w / 2 + 24, yy - rh / 2 + 8, w - 48, rh - 16, 18); ctx.fill();
    ctx.textAlign = 'left'; ctx.font = `800 ${fit(r.a, 50, w * 0.5, 800)}px Inter`; ctx.fillStyle = M.steel; ctx.fillText(r.a, -w / 2 + 50, yy + 2);
    ctx.textAlign = 'right'; ctx.font = `900 ${fit(r.b || '', 54, w * 0.32)}px Inter`; ctx.fillStyle = r.col || M.steel; ctx.fillText(r.b || '', w / 2 - (r.ok == null ? 50 : 120), yy + 2);
    if (r.ok != null) { const c = r.ok ? M.teal : M.red, s = eob(clamp(kk * 2)); ctx.save(); ctx.translate(w / 2 - 75, yy); ctx.scale(s * 1.25, s * 1.25); ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.fillStyle = c; ctx.fill();
      ctx.strokeStyle = M.ink; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); if (r.ok) { ctx.moveTo(-11, 1); ctx.lineTo(-3, 9); ctx.lineTo(12, -9); } else { ctx.moveTo(-9, -9); ctx.lineTo(9, 9); ctx.moveTo(9, -9); ctx.lineTo(-9, 9); } ctx.stroke(); ctx.restore(); }
    ctx.globalAlpha = 1;
  });
  ctx.restore();
}
/** the address lookup: an ID chip turns into the account it points to (k 0..1: the chip, the arrow, the answer) */
export function lookup(x, y, id, lines, k) {
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(k * 4);
  pill(id, x, y - 120, 54, M.brass, M.ink, eob(clamp(k * 2.5)));
  const a = clamp((k - 0.35) * 3); if (a > 0) { ctx.strokeStyle = M.teal; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y - 70); ctx.lineTo(x, y - 70 + 80 * a); ctx.stroke();
    if (a >= 1) { ctx.fillStyle = M.teal; ctx.beginPath(); ctx.moveTo(x - 18, y + 4); ctx.lineTo(x + 18, y + 4); ctx.lineTo(x, y + 26); ctx.closePath(); ctx.fill(); } }
  const b = clamp((k - 0.6) * 3); if (b > 0) {
    ctx.save(); ctx.translate(x, y + 150); ctx.scale(eob(b), eob(b)); const w = 860, h = 80 + lines.length * 76;
    ctx.fillStyle = 'rgba(14,17,22,0.94)'; rr(-w / 2, -h / 2, w, h, 26); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = M.teal; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; lines.forEach((l, i) => { ctx.font = `900 ${fit(l, 54, w - 60)}px Inter`; ctx.fillStyle = i ? M.steel : M.teal; ctx.fillText(l, 0, -h / 2 + 78 + i * 76); });
    ctx.restore();
  }
  ctx.restore();
}
/** the day's tally: banks as rows, each with + and − marks piling up, then one net figure each (net 0..1) */
export function tally(x, y, rows, t, k, net) {
  if (k <= 0) return;
  const w = 960, rh = 128, h = 60 + rows.length * rh, e = eob(clamp(k));
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  ctx.fillStyle = 'rgba(14,17,22,0.94)'; rr(-w / 2, -h / 2, w, h, 30); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = M.steel; ctx.stroke();
  rows.forEach((r, i) => {
    const yy = -h / 2 + 30 + i * rh + rh / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `900 ${fit(r.name, 50, 300)}px Inter`; ctx.fillStyle = M.steel; ctx.fillText(r.name, -w / 2 + 36, yy);
    const marks = Math.floor(clamp(k * 1.4 - 0.2) * 11);   // + and − marks pile up as the day runs
    for (let m = 0; m < marks; m++) { const plus = rnd(i * 50 + m) < r.share; ctx.fillStyle = plus ? M.teal : M.red; ctx.globalAlpha = 1 - 0.75 * clamp(net); ctx.font = '900 56px Inter'; ctx.textAlign = 'center'; ctx.fillText(plus ? '+' : '−', -w / 2 + 370 + m * 32, yy + 2); }
    ctx.globalAlpha = 1;
    if (net > 0) { const s = eob(clamp(net * 1.5 - i * 0.15)); ctx.save(); ctx.translate(w / 2 - 130, yy); ctx.scale(s, s); ctx.fillStyle = r.net.startsWith('−') ? M.red : M.teal; rr(-110, -44, 220, 88, 44); ctx.fill(); ctx.fillStyle = M.ink; ctx.font = `900 ${fit(r.net, 50, 190)}px Inter`; ctx.textAlign = 'center'; ctx.fillText(r.net, 0, 3); ctx.restore(); }
  });
  void t; ctx.restore();
}
/** a real photo in a card with its credit (the free licence asks for it), sliding in with k and slowly pushing */
export function photoCard(im, x, y, w, h, k, lt, credit) {
  if (k <= 0 || !im) return;
  const e = eo(clamp(k)), z = 1.04 + 0.05 * clamp(lt / 4), kk = Math.max(w / im.width, h / im.height) * z;
  ctx.save(); ctx.translate(x, y + (1 - e) * 120); ctx.globalAlpha = clamp(k * 3);
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30; ctx.fillStyle = M.steel; rr(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24, 24); ctx.fill(); ctx.shadowBlur = 0;
  rr(-w / 2, -h / 2, w, h, 16); ctx.save(); ctx.clip(); ctx.drawImage(im, -im.width * kk / 2, -im.height * kk / 2, im.width * kk, im.height * kk); ctx.restore();
  if (credit) { ctx.font = '700 24px Inter'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 6; ctx.fillText(credit, w / 2 - 14, h / 2 - 10, w - 28); }
  ctx.restore();
}
export function loadImage(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(`image ${src} failed to load`)); im.src = src; }); }

// ── the flow strip (Mechanism's signature) ──
export const STRIP = { y: 268, h: 70, maxW: 1010 };
export function flowStrip(steps, pos, t, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(a); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const fs = 33, gap = 22; ctx.font = `900 ${fs}px Inter`;
  const ws = steps.map((s) => ctx.measureText(s).width + 30), total = ws.reduce((x, y) => x + y, 0) + gap * (steps.length - 1), sc = Math.min(1, STRIP.maxW / total);
  ctx.translate(540, STRIP.y); ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(10,12,16,0.82)'; rr(-total / 2 - 18, -STRIP.h / 2 - 12, total + 36, STRIP.h + 24, 26); ctx.fill();
  let x = -total / 2; const cur = Math.floor(pos);
  steps.forEach((s, i) => {
    const w = ws[i], cx = x + w / 2, done = i < cur, now = i === cur && pos >= 0, fill = done ? M.steel : now ? M.brass : '#232A35';
    if (now) { ctx.save(); ctx.shadowColor = M.brass; ctx.shadowBlur = 18 + 8 * Math.sin(t * 6); rr(x, -STRIP.h / 2, w, STRIP.h, 18); ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
    rr(x, -STRIP.h / 2, w, STRIP.h, 18); ctx.fillStyle = fill; ctx.fill();
    ctx.fillStyle = done || now ? M.ink : M.dim; ctx.fillText(s, cx, 2);
    if (i < steps.length - 1) {   // the connector, and the message running along it toward the next step
      const x0 = x + w + 4, x1 = x + w + gap - 4; ctx.strokeStyle = done ? M.steel : '#39424F'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x1, 0); ctx.stroke();
      if (now && pos % 1 > 0) { ctx.fillStyle = M.brass; ctx.beginPath(); ctx.arc(lerp(x0, x1, pos % 1), 0, 7, 0, TAU); ctx.fill(); }
    }
    x += w + gap;
  });
  ctx.restore();
}
/** a ring of n segments filling one by one (k 0..1): "ten times a day" */
export function clockRing(x, y, r, n, k, { color = M.brass, label } = {}) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = clamp(k * 6);
  ctx.fillStyle = 'rgba(14,17,22,0.92)'; ctx.beginPath(); ctx.arc(0, 0, r + 26, 0, TAU); ctx.fill();
  for (let i = 0; i < n; i++) {
    const a0 = -Math.PI / 2 + (i / n) * TAU + 0.05, a1 = -Math.PI / 2 + ((i + 1) / n) * TAU - 0.05, on = k * n > i + 0.5;
    ctx.strokeStyle = on ? color : '#2E3845'; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(0, 0, r, a0, a1); ctx.stroke();
  }
  if (label) { ctx.fillStyle = M.steel; ctx.font = `900 ${fit(label, r * 0.7, r * 1.4)}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 4); }
  ctx.restore();
}
/** a glass of tea (the shop's counter): a tapered glass, tea, a wisp of steam */
export function chai(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-34, -80); ctx.lineTo(34, -80); ctx.lineTo(26, 0); ctx.lineTo(-26, 0); ctx.closePath(); ctx.fillStyle = 'rgba(220,227,234,0.25)'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-31, -58); ctx.lineTo(31, -58); ctx.lineTo(26, 0); ctx.lineTo(-26, 0); ctx.closePath(); ctx.fillStyle = '#C98A3E'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = M.steel; ctx.beginPath(); ctx.moveTo(-34, -80); ctx.lineTo(-26, 0); ctx.lineTo(26, 0); ctx.lineTo(34, -80); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,227,234,0.5)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) { ctx.beginPath(); for (let k = 0; k <= 10; k++) { const yy = -95 - k * 9, xx = (i ? 12 : -10) + Math.sin(t * 3 + k * 0.7 + i * 2) * 8; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
  ctx.restore();
}
/** a rupee coin struck through in red ("holds no money") */
export function noMoney(x, y, s, k) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * eob(clamp(k * 2)), s * eob(clamp(k * 2)));
  ctx.beginPath(); ctx.arc(0, 0, 60, 0, TAU); ctx.fillStyle = M.brass; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = M.brassLo; ctx.stroke();
  ctx.fillStyle = M.ink; ctx.font = '900 70px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('₹', 0, 4);
  const sl = clamp(k * 2 - 0.6); if (sl > 0) { ctx.strokeStyle = M.red; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-60, -60); ctx.lineTo(lerp(-60, 60, sl), lerp(-60, 60, sl)); ctx.stroke(); }
  ctx.restore();
}

/** a thumb pressing a button at (x, y): k 0..1 (1 = pressed down, 0 = lifted away to the lower right) */
export function thumb(x, y, s, k) {
  if (k <= 0) return;
  const off = (1 - k) * 260;
  ctx.save(); ctx.translate(x + 40 + off, y + 30 + off * 0.8); ctx.rotate(-0.62); ctx.scale(s, s);
  ctx.fillStyle = '#C98E6B'; rr(-58, -40, 116, 420, 58); ctx.fill();   // the thumb, flat, one shade darker on its side
  ctx.fillStyle = '#B57A58'; rr(18, -20, 40, 380, 30); ctx.fill();
  ctx.fillStyle = '#E8C2A8'; rr(-40, -26, 72, 92, 30); ctx.fill();    // the nail
  ctx.restore();
}
