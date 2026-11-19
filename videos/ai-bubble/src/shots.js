// Is AI a Bubble? How AI Companies Make (and Lose) Money: a scripted video (scene specs live in script.json; the
// scene library is the engine's src/core/scripted.js). One scene type is new here:
//   loop   money going round between companies: { nodes: ['NVIDIA', …], arrows: [{ from, to, label, on }] }
import { ctx, C, lerp, eo, eob, rr, circle, line } from './core/lib.js';
import { tr } from './core/timing.js';
import { buildScripted, SCENES, tech } from './core/scripted.js';

const NODE = ['#3FA45B', '#3A7BD5', '#D62839', '#8C6BC9'];

SCENES.loop = (p, c) => {
  tech(); const n = p.nodes.length, R = 300, cx = 540, cy = 740, r = 112;
  const pos = (i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
  (p.arrows || []).forEach((a, i) => {
    const k = eo(c.k(a.on, 0.5)); if (k <= 0) return;
    const [x0, y0] = pos(a.from), [x1, y1] = pos(a.to), L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, gap = r + 16;
    const sx = x0 + ux * gap, sy = y0 + uy * gap, ex = lerp(sx, x1 - ux * (gap + 26), k), ey = lerp(sy, y1 - uy * (gap + 26), k);
    line([[sx, sy], [ex, ey]], C.ink, 12);
    ctx.save(); ctx.translate(ex + ux * 26, ey + uy * 26); ctx.rotate(Math.atan2(uy, ux)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-40, -24); ctx.lineTo(-40, 24); ctx.closePath(); ctx.fillStyle = C.ink; ctx.fill(); ctx.restore();
    if (k >= 1) { const u = (c.lt * 0.55 + i / 3) % 1; circle(lerp(sx, ex, u), lerp(sy, ey, u), 22, C.yellow); ctx.font = '900 28px Inter'; ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', lerp(sx, ex, u), lerp(sy, ey, u) + 2); }
    if (a.label && k > 0.6) {   // label just outside the ring, next to its arrow
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, ox = mx - cx, oy = my - cy, ol = Math.hypot(ox, oy) || 1, lx = mx + ox / ol * 86, ly = my + oy / ol * 62, t = tr(a.label);
      ctx.font = '900 32px Inter'; const w = ctx.measureText(t).width + 36, bx = Math.max(16, Math.min(1064 - w, lx - w / 2));
      rr(bx, ly - 28, w, 56, 16); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke();
      ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, bx + w / 2, ly + 2);
    }
  });
  p.nodes.forEach((name, i) => { const [x, y] = pos(i), k = eob(c.k(i * 0.12, 0.3)); if (k <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); circle(0, 0, r, NODE[i % NODE.length]);
    let size = 40; const t = tr(name); ctx.font = `900 ${size}px Inter`; const w = ctx.measureText(t).width; if (w > 180) size *= 180 / w;
    ctx.font = `900 ${size}px Inter`; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, 0, 2); ctx.restore(); });
};

export const buildShots = (script) => buildScripted(script);
