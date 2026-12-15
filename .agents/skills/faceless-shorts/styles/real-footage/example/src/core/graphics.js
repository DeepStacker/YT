// Motion graphics for the fast Real Footage format (2026-11-29): clean animated numbers, prices, ratios, callouts and
// marker circles drawn over clips, photos and screen captures. Every function is a pure function of the time since the
// overlay appeared (lt, seconds) so frames render in parallel. Overlays are listed per picture in script.json:
//   "over": [{ "g": "count", "on": "175", "value": "175", "label": "DEALS TRACKED" }, ...]
// Positions are frame pixels (1080x1920; keep them in y 200-1300, above the captions at y 1480) or, for "tag" and "mark",
// points on the picture's image ("at": [0.82, 0.35] = 82 % across, 35 % down the image), so they move with a punch-in.
//   count  { value: "$39.99" | "29.1%" | "175", from: 0, label, sub, x, y, size, color, bg }   number counts up, label above
//   strike { old: "$79.99", now: "$39.99", badge: "-50%", x, y }                              old price struck, new one pops
//   ratio  { n: 3, hi: 1, label: "1 IN 3", x, y }                                              n price tags, `hi` turn red
//   tag    { text, at: [ix, iy] | xy: [x, y], side: "up" | "down" | "left" | "right", color, size }   callout with a pointer
//   mark   { circle: [ix, iy, r] | box: [ix0, iy0, ix1, iy1], color }                          a marker ring drawn on
//   hl     { boxes: [[ix0, iy0, ix1, iy1], ...], color, dur }                                   a highlighter pen over a quoted
//                                                                                              sentence, line by line (pages)
//   timer  { secs: 10, label, x, y, countdown }                                                 ring sweeps (the number counts down only with countdown: true)
//   line   { values: [..], labels: [{ i, text }], x, y, w, h, color, prefix }                  a line chart drawing itself
//   kicker { text, x, y, color, bg }                                                            a small source / topic label
//   stamp  { text, x, y, color, rot, size }                                                     a word stamped on (the twist)
import { ctx, clamp, lerp, seg, eo, eob } from './lib.js';

export const INK = '#0B0C10', YEL = '#FFD43B', RED = '#FF3B30', GRN = '#2BD576', WHITE = '#FFFFFF';
const ANTON = (s) => `${s}px Anton, Inter, sans-serif`, BLACK = (s) => `900 ${s}px Inter, sans-serif`;

function slab(x, y, w, h, r, fill, shadow = true) {
  ctx.save(); if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; }
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.restore();
}
function text(s, x, y, font, fill, align = 'center', stroke = 0) {
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = stroke; ctx.strokeStyle = INK; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
/** a label pill: dark ground, bold caps (sources, topics) */
export function pillLabel(s, x, y, k = 1, color = WHITE, bg = 'rgba(11,12,16,0.86)', size = 40) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.font = BLACK(size); ctx.letterSpacing = '1px';
  const w = ctx.measureText(s).width + size * 1.1; slab(-w / 2, -size * 0.8, w, size * 1.6, size * 0.8, bg, false);
  text(s, 0, size * 0.05, BLACK(size), color); ctx.letterSpacing = '0px'; ctx.restore();
}
/** "$39.99" counting from `from`: keeps the prefix, suffix and decimals of the target */
export function countText(value, k, from = 0) {
  const m = String(value).match(/^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/); if (!m) return String(value);
  const target = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, v = lerp(from, target, k);
  let s = v.toFixed(dec); if (m[2].includes(',')) s = Number(s).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return m[1] + s + m[3];
}

const G = {
  count(o, lt) {
    const k = eo(seg(lt, 0, o.dur ?? 0.7)), pop = eob(seg(lt, 0, 0.25)), x = o.x ?? 540, y = o.y ?? 760, size = o.size ?? 230;
    ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop);
    const s = countText(o.value, k, o.from ?? 0); ctx.font = ANTON(size); const w = Math.max(ctx.measureText(countText(o.value, 1)).width, 200) + size * 0.5;
    if (o.bg) slab(-w / 2, -size * 0.66, w, size * 1.32, 28, o.bg);
    text(s, 0, size * 0.04, ANTON(size), o.color ?? (o.bg ? INK : WHITE), 'center', o.bg ? 0 : size * 0.12);
    ctx.restore();
    if (o.label) pillLabel(o.label, x, y - size * 0.66 - 56, eob(seg(lt, 0.1, 0.35)), o.labelColor ?? YEL);
    if (o.sub) pillLabel(o.sub, x, y + size * 0.66 + 56, eob(seg(lt, 0.35, 0.6)), WHITE);
  },
  strike(o, lt) {
    const x = o.x ?? 540, y = o.y ?? 700, s = o.size ?? 170;
    ctx.save(); ctx.translate(x, y - s * 0.7); ctx.globalAlpha = clamp(lt / 0.15);
    text(o.old, 0, 0, ANTON(s * 0.8), '#D9DDE3', 'center', s * 0.1);
    ctx.font = ANTON(s * 0.8); const w = ctx.measureText(o.old).width + 40, k = eo(seg(lt, 0.2, 0.5));
    ctx.strokeStyle = RED; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2, 12); ctx.lineTo(-w / 2 + w * k, -12); if (k > 0) ctx.stroke();
    ctx.restore();
    const p = eob(seg(lt, 0.5, 0.8)); if (p <= 0) return;
    ctx.save(); ctx.translate(x, y + s * 0.55); ctx.scale(p, p); ctx.font = ANTON(s * 1.3); const nw = ctx.measureText(o.now).width + 90;
    slab(-nw / 2, -s * 0.78, nw, s * 1.56, 30, YEL); text(o.now, 0, s * 0.04, ANTON(s * 1.3), INK); ctx.restore();
    if (o.badge) { const b = eob(seg(lt, 0.75, 1.0)); if (b > 0) { ctx.save(); ctx.translate(x + 330, y - s * 0.2); ctx.rotate(-0.18); ctx.scale(b, b);
      ctx.beginPath(); ctx.arc(0, 0, 105, 0, 7); ctx.fillStyle = RED; ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 24; ctx.fill(); ctx.shadowBlur = 0;
      text(o.badge, 0, 4, ANTON(78), WHITE); ctx.restore(); } }
  },
  ratio(o, lt) {
    const n = o.n ?? 3, hi = o.hi ?? 1, x = o.x ?? 540, y = o.y ?? 760, gap = o.gap ?? 300, x0 = x - gap * (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      const k = eob(seg(lt, 0.08 * i, 0.08 * i + 0.3)), red = i < hi && lt > 0.45 + 0.1 * i; if (k <= 0) continue;
      ctx.save(); ctx.translate(x0 + gap * i, y); ctx.scale(k, k); ctx.rotate(-0.12);
      ctx.beginPath(); ctx.moveTo(-95, -70); ctx.lineTo(55, -70); ctx.lineTo(115, 0); ctx.lineTo(55, 70); ctx.lineTo(-95, 70); ctx.closePath();   // a price tag
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24; ctx.fillStyle = red ? RED : WHITE; ctx.fill(); ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(62, 0, 13, 0, 7); ctx.fillStyle = INK; ctx.fill();
      text(red ? (o.hiText ?? '=') : (o.loText ?? '$'), -25, 4, ANTON(80), red ? WHITE : INK); ctx.restore();
    }
    if (o.label) { const k = eob(seg(lt, 0.5, 0.8)); if (k > 0) { ctx.save(); ctx.translate(x, y + 210); ctx.scale(k, k); text(o.label, 0, 0, ANTON(o.size ?? 150), WHITE, 'center', 18); ctx.restore(); } }
  },
  tag(o, lt, map) {
    const [px, py] = o.at && map ? map(o.at[0], o.at[1]) : (o.xy ?? [540, 700]), side = o.side ?? 'up', len = o.len ?? 170, size = o.size ?? 56;
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[side], k = eo(seg(lt, 0, 0.25)), p = eob(seg(lt, 0.12, 0.4));
    const col = o.color ?? YEL, tx = px + d[0] * len * k, ty = py + d[1] * len * k;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke(); ctx.beginPath(); ctx.arc(px, py, 17, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.restore();
    if (p <= 0) return;
    ctx.save(); ctx.font = BLACK(size); const lines = String(o.text).split('\n'), w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + size * 1.0, h = size * (1.25 * lines.length + 0.5);
    const cx = clamp(tx + d[0] * w / 2, w / 2 + 24, 1056 - w / 2), cy = ty + d[1] * h / 2; ctx.translate(cx, cy); ctx.scale(p, p);   // the label stays inside the frame; its pointer still reaches the point
    slab(-w / 2, -h / 2, w, h, 20, col); lines.forEach((l, i) => text(l, 0, -h / 2 + size * (0.85 + 1.25 * i), BLACK(size), o.ink ?? INK)); ctx.restore();
  },
  mark(o, lt, map, scale = 1) {
    const k = eo(seg(lt, 0, 0.45)); if (k <= 0) return;
    ctx.save(); ctx.strokeStyle = o.color ?? RED; ctx.lineWidth = o.width ?? 14; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 10;
    if (o.circle) {
      const [cx, cy] = map ? map(o.circle[0], o.circle[1]) : o.circle, r = (o.circle[2] ?? 0.05) * scale, a0 = -2.2;
      ctx.beginPath(); for (let a = 0; a <= k * 6.9; a += 0.05) { const rr = r * (1 + 0.06 * Math.sin(a * 1.7)), px = cx + Math.cos(a0 + a) * rr * 1.15, py = cy + Math.sin(a0 + a) * rr * 0.85; a ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
    } else if (o.box) {
      const [x0, y0] = map ? map(o.box[0], o.box[1]) : o.box, [x1, y1] = map ? map(o.box[2], o.box[3]) : o.box.slice(2), per = 2 * (x1 - x0 + y1 - y0);
      ctx.setLineDash([per * k, per]); ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 12); ctx.stroke();
    }
    ctx.restore();
  },
  hl(o, lt, map) {   // a yellow highlighter swept across each line of a quote in turn, under the text (multiply keeps the ink black)
    const B = o.boxes || [], per = (o.dur ?? 0.8) / Math.max(1, B.length);
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = o.color ?? 'rgba(255,214,0,0.75)';
    B.forEach((b, i) => {
      const k = eo(seg(lt, per * i, per * (i + 1))); if (k <= 0) return;
      const [x0, y0] = map ? map(b[0], b[1]) : b, [x1, y1] = map ? map(b[2], b[3]) : b.slice(2), pad = (y1 - y0) * 0.12;
      ctx.beginPath(); ctx.roundRect(x0 - pad, y0 - pad, (x1 - x0 + 2 * pad) * k, y1 - y0 + 2 * pad, 6); ctx.fill();
    });
    ctx.restore();
  },
  timer(o, lt) {
    const x = o.x ?? 540, y = o.y ?? 760, r = o.r ?? 190, secs = o.secs ?? 10, k = clamp(lt / (o.dur ?? 1.6)), p = eob(seg(lt, 0, 0.3));
    ctx.save(); ctx.translate(x, y); ctx.scale(p, p);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = 'rgba(11,12,16,0.82)'; ctx.fill();
    ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); ctx.strokeStyle = YEL; ctx.lineCap = 'round'; ctx.stroke();
    text(String(o.countdown ? Math.max(0, Math.ceil(secs * (1 - k))) : secs), 0, -10, ANTON(r * 1.05), WHITE); text(o.unit ?? 'SECONDS', 0, r * 0.62, BLACK(36), YEL); ctx.restore();
    if (o.label) pillLabel(o.label, x, y - r - 70, eob(seg(lt, 0.15, 0.4)), YEL);
  },
  line(o, lt) {
    const v = o.values, x = o.x ?? 110, y = o.y ?? 420, w = o.w ?? 860, h = o.h ?? 700, lo = o.min ?? Math.min(...v), hi = o.max ?? Math.max(...v);
    const P = v.map((val, i) => [x + w * i / (v.length - 1), y + h - h * (val - lo) / ((hi - lo) || 1)]), k = eo(seg(lt, 0, o.dur ?? 1.2)) * (v.length - 1);
    ctx.save(); if (o.panel !== false) slab(x - 50, y - 70, w + 100, h + 140, 30, 'rgba(11,12,16,0.78)', false);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; for (let g = 0; g <= 4; g++) { const gy = y + h * g / 4; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke(); }
    const n = Math.floor(k), f = k - n, end = n < P.length - 1 ? [lerp(P[n][0], P[n + 1][0], f), lerp(P[n][1], P[n + 1][1], f)] : P[P.length - 1];
    ctx.beginPath(); P.slice(0, n + 1).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.lineTo(...end);
    ctx.strokeStyle = o.color ?? GRN; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 18; ctx.stroke(); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(...end, 16, 0, 7); ctx.fillStyle = WHITE; ctx.fill();
    for (const l of o.labels || []) { const t = l.i / (v.length - 1) * (o.dur ?? 1.2); const q = eob(seg(lt, t, t + 0.25)); if (q > 0) { const [px, py] = P[l.i]; pillLabel(l.text, clamp(px, x + 120, x + w - 120), py + (l.below ? 80 : -80), q, l.color ?? YEL); } }
    ctx.restore();
  },
  kicker(o, lt) { pillLabel(o.text, o.x ?? 540, o.y ?? 300, eob(seg(lt, 0, 0.3)), o.color ?? YEL, o.bg ?? 'rgba(11,12,16,0.86)', o.size ?? 40); },
  stamp(o, lt) {
    const k = seg(lt, 0, 0.22), sc = lerp(1.9, 1, eo(k)); if (k <= 0) return;
    ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 760); ctx.rotate(o.rot ?? -0.1); ctx.scale(sc, sc); ctx.globalAlpha = clamp(k * 2);
    ctx.font = ANTON(o.size ?? 200); const w = ctx.measureText(o.text).width + 90, h = (o.size ?? 200) * 1.25;
    ctx.lineWidth = 16; ctx.strokeStyle = o.color ?? RED; ctx.strokeRect(-w / 2, -h / 2, w, h); text(o.text, 0, 6, ANTON(o.size ?? 200), o.color ?? RED);
    ctx.restore();
  },
};

/** draw one overlay `o` that appeared `lt` seconds ago; `map(ix, iy)` maps image fractions to the frame (stills only) */
export function overlay(o, lt, map, scale) {
  if (lt < 0) return; const f = G[o.g]; if (!f) throw new Error(`unknown overlay "${o.g}" (graphics.js: ${Object.keys(G).join(', ')})`);
  ctx.save(); f(o, lt, map, scale); ctx.restore();
}
export const OVERLAYS = Object.keys(G);
