// The channel's brand mark (Peel the Stack): three isometric layers, the top one peeling back. One copy, used by the
// channel art (channel/src/main.js) and as the watermark in every video (inside-out main.js, 2026-11-21).
import { ctx } from './lib.js';
import { T, tr } from './timing.js';

const YELLOW = '#FFD23F', LAYERS = [['#3A7BD5', '#2A5FA8', '#1F4A85'], ['#3FA45B', '#2E7E45', '#236236'], [YELLOW, '#E0A91C', '#B98612']];
const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
const mix = ([ax, ay], [bx, by], k) => [ax + (bx - ax) * k, ay + (by - ay) * k];
const down = ([x, y], t) => [x, y + t];

// One isometric slab: top face + two side faces. `peel` folds the right corner of the top face back over itself.
function slab(cx, cy, a, t, [top, left, right], peel) {
  const T = [cx, cy - a / 2], R = [cx + a, cy], B = [cx, cy + a / 2], L = [cx - a, cy];
  poly([L, B, down(B, t), down(L, t)], left);
  if (!peel) { poly([B, R, down(R, t), down(B, t)], right); poly([T, R, B, L], top); return; }
  const P1 = mix(T, R, 0.4), P2 = mix(B, R, 0.62);   // an angled fold line reads as a peel; a symmetric one as a notch
  poly([B, P2, down(P2, t), down(B, t)], right);
  poly([T, P1, P2, B, L], top);
  // the corner folds back over the top face along P1-P2 (R mirrored across that line), drawn as a curl: curved edges,
  // a tip that stops short, and a gradient from the crease to the pale underside
  const [dx, dy] = [P2[0] - P1[0], P2[1] - P1[1]], k = ((R[0] - P1[0]) * dx + (R[1] - P1[1]) * dy) / (dx * dx + dy * dy);
  const F = [P1[0] + k * dx, P1[1] + k * dy], tip = mix(F, [2 * F[0] - R[0], 2 * F[1] - R[1]], 0.88);
  const bulge = (p, q, s) => { const m = mix(p, q, 0.5); return [m[0] - (q[1] - p[1]) * s, m[1] + (q[0] - p[0]) * s]; };   // control point pushed sideways off the edge
  const g = ctx.createLinearGradient(F[0], F[1], tip[0], tip[1]); g.addColorStop(0, '#C98E12'); g.addColorStop(0.35, '#FFE07A'); g.addColorStop(1, '#FFF8E1');
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = a * 0.12; ctx.shadowOffsetX = -a * 0.06; ctx.shadowOffsetY = a * 0.06;
  ctx.beginPath(); ctx.moveTo(...P1); ctx.quadraticCurveTo(...bulge(P1, tip, 0.18), ...tip); ctx.quadraticCurveTo(...bulge(tip, P2, 0.18), ...P2); ctx.closePath();
  ctx.fillStyle = g; ctx.fill(); ctx.restore();
}
export function mark(cx, cy, a) {   // the stack, bottom layer first; a = half-width of a slab
  const t = a * 0.2, gap = a * 0.36;
  LAYERS.forEach((cols, i) => slab(cx, cy + (1 - i) * gap, a, t, cols, i === 2));
}

// Mechanism (@MechanismIndia, script.json "channel": "mirror", 2026-12-03): two meshing gears, a big steel one with a
// teal hub and a small brass one, the same mark as channel/art/mirror/art.html. a = the big gear's radius.
export function gear(cx, cy, r, teeth, fill, hole = 0.46, rot = 0, holeFill = '#101318') {
  ctx.beginPath();
  for (let i = 0, n = teeth * 4; i < n; i++) {   // square-ish teeth: out, out, in, in
    const a = rot + (i / n) * Math.PI * 2, rr = i % 4 < 2 ? r : r * 0.84;
    i ? ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (hole) { ctx.beginPath(); ctx.arc(cx, cy, r * hole, 0, Math.PI * 2); ctx.fillStyle = holeFill; ctx.fill(); }
}
export function gearMark(cx, cy, a, rot = 0) {
  const k = a / 150;   // art.html draws the big gear at r 150 in a 400 box; the small one sits up-right of it
  gear(cx, cy, a, 12, '#DCE3EA', 0.46, rot);
  ctx.beginPath(); ctx.arc(cx, cy, 34 * k, 0, Math.PI * 2); ctx.fillStyle = '#1FC8B0'; ctx.fill();
  gear(cx + 153 * k, cy - 123 * k, 78 * k, 8, '#F2A900', 0.38, -rot * 150 / 78 + 0.2);
}
// The watermark's name and mark per channel (script.json "channel"); anything else is Peel the Stack.
export const BRANDS = {
  default: { name: 'PEEL THE STACK', mark: (x, y, a) => mark(x, y, a) },
  mirror: { name: 'MECHANISM', mark: (x, y, a) => gearMark(x, y, a * 0.72) },
};
export const brandFor = (channel) => BRANDS[channel] || BRANDS.default;

// "Link in the description" badge (owner, 2026-11-23: viewers don't know the product links are in the description unless
// the video shows them). A script line with "link": true (or "link": "ENERGY MONITOR LINK BELOW") shows a yellow pill,
// centred on (cx, cy), from the moment the line is spoken until 2.5 s after it. The narration should say it too.
export function linkBadge(t, cx, cy) {
  // the badge stays 2.5 s after its line, or the line's "link_hold" (0.2 when the next line starts a new scene it must not cover)
  const hold = (n) => T.linkHold?.[n] ?? 2.5;
  const i = T.links.findIndex((k, n) => k && T.lines[n] && t >= T.lines[n].start && t < T.lines[n].end + hold(n)); if (i < 0) return;
  const s = T.lines[i].start, e = T.lines[i].end + hold(i), k = Math.min(1, (t - s) / 0.3, (e - t) / 0.3), ease = 1 - (1 - k) ** 3;
  const label = tr(typeof T.links[i] === 'string' ? T.links[i] : 'LINK IN THE DESCRIPTION');
  ctx.save(); ctx.globalAlpha = ease; ctx.translate(cx, cy - (1 - ease) * 80); ctx.font = '900 30px Inter'; ctx.letterSpacing = '1px'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const tw = ctx.measureText(label).width, w = tw + 104, h = 58;
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = YELLOW; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.fillStyle = '#1A1A1E'; ctx.fillText(label, -w / 2 + 30, 2);
  const ax = w / 2 - 40, ay = Math.sin(t * 6) * 3;   // a down arrow that nudges toward the description
  ctx.beginPath(); ctx.moveTo(ax - 12, ay - 8); ctx.lineTo(ax + 12, ay - 8); ctx.lineTo(ax, ay + 10); ctx.closePath(); ctx.fill();
  ctx.restore(); ctx.letterSpacing = '0px';
}

// End card for Shorts (owner, 2026-12-03: our Shorts "just end unexpectedly", never asking to subscribe, comment or watch
// the full video). From the first script line with "end_card": true to the last frame: a red SUBSCRIBE button with a bell
// and a COMMENT pill, centred on (cx, cy). The narration says the asks itself; the "link" badge points to the full video.
// Words stay English on every channel: viewers know them from YouTube's own buttons (Hinglish rule, SKILL.md Languages).
export function endCard(t, cx, cy) {
  if (T.endAt == null || t < T.endAt) return;
  const k = Math.min(1, (t - T.endAt) / 0.35), ease = 1 - (1 - k) ** 3, pulse = 1 + 0.04 * Math.sin((t - T.endAt) * 5) * ease;
  ctx.save(); ctx.globalAlpha = ease; ctx.translate(cx, cy + (1 - ease) * 60); ctx.font = '900 40px Inter'; ctx.letterSpacing = '1px';
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const h = 84, sw = ctx.measureText('SUBSCRIBE').width + 130, cw = ctx.measureText('COMMENT').width + 120, gap = 28, x0 = -(sw + gap + cw) / 2;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.save(); ctx.translate(x0 + sw / 2, 0); ctx.scale(pulse, pulse);   // the subscribe button breathes
  ctx.beginPath(); ctx.roundRect(-sw / 2, -h / 2, sw, h, h / 2); ctx.fillStyle = '#E62117'; ctx.fill(); ctx.shadowColor = 'transparent';
  const bx = -sw / 2 + 48, ring = Math.sin((t - T.endAt) * 9) * 0.25 * Math.max(0, 1 - (t - T.endAt) / 2.5);   // a bell that rings, then rests
  ctx.save(); ctx.translate(bx, -2); ctx.rotate(ring); ctx.fillStyle = '#FFF'; ctx.beginPath();
  ctx.moveTo(-14, 12); ctx.quadraticCurveTo(-13, -16, 0, -17); ctx.quadraticCurveTo(13, -16, 14, 12); ctx.closePath(); ctx.fill();
  ctx.fillRect(-18, 10, 36, 5); ctx.beginPath(); ctx.arc(0, 19, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#FFF'; ctx.fillText('SUBSCRIBE', -sw / 2 + 82, 3); ctx.restore();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  const cx0 = x0 + sw + gap; ctx.beginPath(); ctx.roundRect(cx0, -h / 2, cw, h, h / 2); ctx.fillStyle = 'rgba(20,22,28,0.82)'; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.lineWidth = 4; ctx.strokeStyle = '#FFF'; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(cx0 + 30, -17, 40, 30, 8); ctx.moveTo(cx0 + 40, 13); ctx.lineTo(cx0 + 36, 24); ctx.lineTo(cx0 + 52, 13);   // a speech bubble
  ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#FFF'; ctx.fillText('COMMENT', cx0 + 86, 3);
  ctx.restore(); ctx.letterSpacing = '0px';
}
