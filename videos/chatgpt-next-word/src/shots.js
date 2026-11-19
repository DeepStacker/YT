// ChatGPT Doesn't Look Anything Up: a scripted video (scene specs live in script.json; the scene library is the
// engine's src/core/scripted.js). One scene type is new here:
//   tokens   text cut into token chips: { pieces: [{ text, on }], grow, num: { on } }
//            grow = pieces arrive one after another across the shot, the newest in yellow (the model's latest guess);
//            num  = at that word every chip flips to a number (what the model actually receives)
import { ctx, C, clamp, seg, eob, rr, rnd } from './core/lib.js';
import { tr } from './core/timing.js';
import { buildScripted, SCENES, tech, soon } from './core/scripted.js';

const CHIP = ['#CFE3FF', '#D6F2D0', '#FFD3D9', '#E3D7F7', '#FFE2C2'], SIZE = 64, CH = 112, GAP = 16, MAXW = 900;

SCENES.tokens = (p, c) => {
  tech(); const n = p.pieces.length, texts = p.pieces.map((q) => tr(q.text));
  const flip = p.num ? seg(c.lt, c.at(p.num.on), c.at(p.num.on) + 0.5) : 0, asNum = flip > 0.5;
  const shown = texts.map((t, i) => (asNum ? String(1000 + Math.floor(rnd(i * 7 + t.length) * 89000)) : t));
  ctx.font = `900 ${SIZE}px Inter`; const ws = shown.map((t) => Math.max(90, ctx.measureText(t).width + 56));
  const rows = [[]]; let x = 0;   // lay out every chip first, so a chip never moves when a later one arrives
  ws.forEach((w, i) => { if (x + w > MAXW && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(i); x += w + GAP; });
  const step = p.grow ? Math.max(0.12, (c.d * 0.85 - 0.2) / n) : 0, y0 = 720 - (rows.length - 1) * (CH + GAP) / 2;
  const born = (i) => (p.grow ? 0.2 + i * step : i ? c.at(p.pieces[i].on) : soon(c, p.pieces[i].on));
  rows.forEach((row, r) => {
    let cx = 540 - (row.reduce((s, i) => s + ws[i], 0) + GAP * (row.length - 1)) / 2;
    row.forEach((i) => {
      const k = eob(clamp(seg(c.lt, born(i), born(i) + 0.22))), w = ws[i], newest = p.grow && c.lt < born(i) + step;
      if (k > 0) {
        ctx.save(); ctx.translate(cx + w / 2, y0 + r * (CH + GAP)); ctx.scale(k, k * Math.abs(1 - 2 * flip));
        rr(-w / 2, -CH / 2, w, CH, 22); ctx.fillStyle = newest ? C.yellow : asNum ? '#FFFFFF' : CHIP[i % CHIP.length]; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.ink; ctx.stroke();
        ctx.font = `900 ${asNum ? SIZE * 0.8 : SIZE}px Inter`; ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(shown[i], 0, 3); ctx.restore();
      }
      cx += w + GAP;
    });
  });
};

export const buildShots = (script) => buildScripted(script);
