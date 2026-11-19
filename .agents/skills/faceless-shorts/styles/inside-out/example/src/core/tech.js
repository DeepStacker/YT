// Tech kit (company-ai-nova): flat UI pieces for "how an AI product is built" stories, in the Inside Out look —
// flat fills, one darker shade, ink only on graphics. Everything takes (x, y) = centre and s = scale; k = 0..1 pops.
import { ctx, C, clamp, lerp, seg, eo, eob, rr, circle, ell, line, TAU, rnd } from './lib.js';

export const T = { panel: '#FFFFFF', panelShade: '#E9E4D8', ui: '#3A7BD5', uiDark: '#2F67BE', ok: '#3FA45B', okLight: '#DFF2E3',
  bad: C.red, badLight: '#F8D9DC', bot: '#EEF3FB', user: '#3A7BD5', ink: C.ink, mute: '#8A8F99', gold: C.yellow, navy: C.navy };

function txt(s, x, y, size, col = T.ink, align = 'center', weight = 900) {
  ctx.font = `${weight} ${size}px Inter`; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function wrap(s, maxW, size, weight = 800) {
  ctx.font = `${weight} ${size}px Inter`; const out = []; let cur = '';
  for (const w of String(s).split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
const pop = (k) => (k <= 0 ? 0 : eob(clamp(k)));

/** the app's logo mark: a rounded square with a 4-point spark; name below (e.g. NOVA) */
export function logo(x, y, s, name = 'NOVA', k = 1) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  rr(-70, -70, 140, 140, 36); ctx.fillStyle = T.ui; ctx.fill(); rr(-70, 30, 140, 40, [0, 0, 36, 36]); ctx.fillStyle = T.uiDark; ctx.fill();
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 14 : 46, a = i * Math.PI / 4 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fillStyle = C.white; ctx.fill();
  if (name) txt(name, 0, 112, 54, T.ink);
  ctx.restore();
}

/** a phone-like chat window. msgs = [{ who: 'u'|'b'|'x' (x = attacker, red), text, k (0..1 appear), typing (bool) }]
 *  header shows the bot's name + logo once branded; returns nothing. w,h in px at s = 1 (default 760 x 980). */
export function chat(x, y, s, { title = 'AI', branded = true, msgs = [], w = 760, h = 980, accent = T.ui } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(-w / 2 + 10, -h / 2 + 16, w, h, 56); ctx.fillStyle = 'rgba(26,26,30,0.14)'; ctx.fill();
  rr(-w / 2, -h / 2, w, h, 56); ctx.fillStyle = T.ink; ctx.fill();
  rr(-w / 2 + 18, -h / 2 + 18, w - 36, h - 36, 42); ctx.fillStyle = T.panel; ctx.fill();
  rr(-w / 2 + 18, -h / 2 + 18, w - 36, 130, [42, 42, 0, 0]); ctx.fillStyle = branded ? accent : '#9AA0AA'; ctx.fill();
  if (branded) logo(-w / 2 + 100, -h / 2 + 83, 0.42, '', 1); else circle(-w / 2 + 100, -h / 2 + 83, 30, '#C9CDD3');
  txt(title, -w / 2 + 160, -h / 2 + 85, 52, C.white, 'left');
  let yy = -h / 2 + 200;
  for (const m of msgs) {
    const p = pop(m.k ?? 1); if (!p) continue;
    const mine = m.who === 'u', bad = m.who === 'x', size = 44, lines = m.typing ? ['• • •'] : wrap(m.text, w * 0.62, size);
    const bw = Math.min(w * 0.72, Math.max(...lines.map((l) => (ctx.font = `800 ${size}px Inter`, ctx.measureText(l).width))) + 64), bh = lines.length * size * 1.3 + 40;
    const bx = mine || bad ? w / 2 - 50 - bw : -w / 2 + 50;
    ctx.save(); ctx.translate(bx + bw / 2, yy + bh / 2); ctx.scale(p, p);
    rr(-bw / 2, -bh / 2, bw, bh, 30); ctx.fillStyle = bad ? T.bad : mine ? T.user : T.bot; ctx.fill();
    if (m.hi) { ctx.lineWidth = 8; ctx.strokeStyle = m.hi; ctx.stroke(); }
    lines.forEach((l, i) => txt(l, -bw / 2 + 32, -bh / 2 + 20 + size * 0.65 + i * size * 1.3, size, mine || bad ? C.white : T.ink, 'left', 800));
    ctx.restore();
    yy += bh + 26;
  }
  ctx.restore();
}

/** a fluffy flat cloud with a label (an external model API) */
export function cloud(x, y, s, label = 'API', k = 1, col = '#C9D6EA') {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  for (const [cx, cy, r] of [[-120, 30, 90], [-30, -40, 120], [90, -10, 100], [150, 50, 70], [0, 60, 100]]) circle(cx, cy, r, col);
  rr(-200, 40, 400, 90, 45); ctx.fillStyle = col; ctx.fill();
  txt(label, 0, 40, 70, T.navy);
  ctx.restore();
}

/** a document page: title + text rows; hl = row index to highlight (yellow); stamp = big text on it (e.g. '2 दिन') */
export function doc(x, y, s, { title = 'POLICY', rows = 6, hl = -1, stamp = '', stampCol = T.ink, rot = 0, k = 1, w = 360, h = 460 } = {}) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * p, s * p);
  rr(-w / 2 + 8, -h / 2 + 10, w, h, 22); ctx.fillStyle = 'rgba(26,26,30,0.12)'; ctx.fill();
  rr(-w / 2, -h / 2, w, h, 22); ctx.fillStyle = T.panel; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = T.ink; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w / 2 - 70, -h / 2); ctx.lineTo(w / 2, -h / 2 + 70); ctx.lineTo(w / 2 - 70, -h / 2 + 70); ctx.closePath(); ctx.fillStyle = T.panelShade; ctx.fill(); ctx.stroke();
  txt(title, -w / 2 + 34, -h / 2 + 60, 40, T.ink, 'left');
  for (let i = 0; i < rows; i++) { const ry = -h / 2 + 130 + i * 52, rw = (w - 70) * (0.6 + 0.4 * rnd(i + title.length)); if (i === hl) { rr(-w / 2 + 26, ry - 20, w - 52, 40, 10); ctx.fillStyle = C.yellow; ctx.fill(); } rr(-w / 2 + 34, ry - 9, rw, 18, 9); ctx.fillStyle = i === hl ? T.ink : '#C9CDD3'; ctx.fill(); }
  if (stamp) txt(stamp, 0, h / 2 - 90, 110, stampCol);
  ctx.restore();
}

/** one text chunk card (a slice of a document) */
export function chunk(x, y, s, i = 0, k = 1, lit = 0) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  rr(-90, -55, 180, 110, 18); ctx.fillStyle = lit ? C.yellow : T.panel; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = T.ink; ctx.stroke();
  for (let r = 0; r < 3; r++) { rr(-66, -30 + r * 26, 132 * (0.55 + 0.45 * rnd(i * 3 + r)), 13, 7); ctx.fillStyle = lit ? T.ink : '#C9CDD3'; ctx.fill(); }
  ctx.restore();
}
/** an embedding: a strip of numbers (the chunk "as math") */
export function vec(x, y, s, i = 0, k = 1, lit = 0) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  rr(-160, -34, 320, 68, 34); ctx.fillStyle = lit ? C.yellow : T.navy; ctx.fill();
  const nums = [0, 1, 2].map((j) => (rnd(i * 7 + j) * 2 - 1).toFixed(2));
  txt('[' + nums.join('  ') + ']', 0, 2, 30, lit ? T.ink : C.white, 'center', 800);
  ctx.restore();
}
/** a database cylinder; fill 0..1 shows how full it is; label under it */
export function db(x, y, s, { label = 'VECTOR DB', fill = 0.5, k = 1, glow = 0 } = {}) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  const w = 300, h = 300;
  if (glow) { ctx.globalAlpha = 0.35 * glow; ell(0, 0, w * 0.75, h * 0.8, C.yellow); ctx.globalAlpha = 1; }
  rr(-w / 2, -h / 2, w, h, 0); ctx.fillStyle = T.uiDark; ctx.fill();
  const fy = h / 2 - h * fill; ctx.fillStyle = T.ui; ctx.fillRect(-w / 2, fy, w, h / 2 - fy);
  ell(0, h / 2, w / 2, 50, fill > 0.02 ? T.ui : T.uiDark); ell(0, -h / 2, w / 2, 50, '#5B93E0'); ell(0, -h / 2, w / 2 - 16, 36, T.uiDark);
  for (const yy of [-50, 50]) { ctx.beginPath(); ctx.ellipse(0, yy, w / 2, 50, 0, 0, Math.PI); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 6; ctx.stroke(); }
  if (label) txt(label, 0, h / 2 + 110, 52, T.ink);
  ctx.restore();
}
/** a search beam from (x0, y0) to (x1, y1), k = reach 0..1 */
export function beam(x0, y0, x1, y1, k = 1, col = C.yellow) {
  if (k <= 0) return; const x = lerp(x0, x1, k), y = lerp(y0, y1, k);
  ctx.save(); ctx.globalAlpha = 0.85; line([[x0, y0], [x, y]], col, 16); circle(x, y, 18, col); ctx.restore();
}

/** a tool icon tile: kind 'hr' (person card) | 'ticket' | 'chat' (generic, no brand logos); label below */
export function tool(x, y, s, kind, label, k = 1, lit = 0) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  rr(-95, -95, 190, 190, 44); ctx.fillStyle = lit ? C.yellow : T.panel; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = T.ink; ctx.stroke();
  if (kind === 'hr') { circle(0, -24, 30, T.ui); rr(-50, 12, 100, 50, 25); ctx.fillStyle = T.ui; ctx.fill(); }
  if (kind === 'ticket') { rr(-56, -44, 112, 88, 12); ctx.fillStyle = T.bad; ctx.fill(); circle(-56, 0, 14, lit ? C.yellow : T.panel); circle(56, 0, 14, lit ? C.yellow : T.panel); txt('!', 0, 2, 60, C.white); }
  if (kind === 'chat') { rr(-58, -46, 116, 74, 22); ctx.fillStyle = T.ok; ctx.fill(); ctx.beginPath(); ctx.moveTo(-24, 26); ctx.lineTo(-42, 52); ctx.lineTo(0, 26); ctx.fill(); txt('#', 0, -8, 52, C.white); }
  if (label) txt(label, 0, 140, 46, T.ink);
  ctx.restore();
}
/** a hub (MCP server) with plug sockets; wires drawn by the caller with wire() */
export function hub(x, y, s, label = 'MCP', k = 1, glow = 0) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  if (glow) { ctx.globalAlpha = 0.3 * glow; circle(0, 0, 190, C.yellow); ctx.globalAlpha = 1; }
  rr(-140, -100, 280, 200, 40); ctx.fillStyle = T.navy; ctx.fill();
  for (const sx of [-80, 0, 80]) { rr(sx - 20, 50, 40, 26, 8); ctx.fillStyle = '#2C3A52'; ctx.fill(); }
  txt(label, 0, -16, 72, C.yellow);
  ctx.restore();
}
/** a cable from a to b with a pulse travelling along it (t = seconds; on 0..1 = how much is drawn) */
export function wire(x0, y0, x1, y1, on = 1, t = 0, col = T.ink, pulse = true) {
  if (on <= 0) return; const mx = (x0 + x1) / 2, x = lerp(x0, x1, on), y = lerp(y0, y1, on);
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(mx, lerp(y0, y1, 0.15), x, y); ctx.stroke();
  if (pulse && on >= 1) { const u = (t * 1.2) % 1; circle(lerp(x0, x1, u), lerp(y0, y1, u) - 8 * Math.sin(u * Math.PI), 14, C.yellow); }
  ctx.restore();
}
/** an ID badge on a lanyard clip (the user's identity); name + role */
export function badge(x, y, s, name = 'INTERN', k = 1, col = T.ok) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  rr(-90, -120, 180, 240, 26); ctx.fillStyle = T.panel; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = T.ink; ctx.stroke();
  rr(-90, -120, 180, 60, [26, 26, 0, 0]); ctx.fillStyle = col; ctx.fill(); rr(-26, -140, 52, 30, 10); ctx.fillStyle = T.ink; ctx.fill();
  circle(0, -6, 34, '#C9CDD3'); rr(-46, 34, 92, 20, 10); ctx.fillStyle = '#C9CDD3'; ctx.fill(); txt(name, 0, 88, 30, T.ink);
  ctx.restore();
}
/** a padlock; open 0..1 lifts the shackle */
export function lock(x, y, s, open = 0, k = 1, col = T.bad) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  ctx.lineWidth = 26; ctx.strokeStyle = T.ink; ctx.beginPath(); ctx.arc(0, -40 - open * 40, 62, Math.PI, 0); ctx.lineTo(62, -40 + (1 - open) * 30); ctx.moveTo(-62, -40 - open * 40); ctx.lineTo(-62, -10); ctx.stroke();
  rr(-100, -30, 200, 160, 30); ctx.fillStyle = col; ctx.fill(); circle(0, 30, 20, T.ink); rr(-8, 30, 16, 50, 8); ctx.fillStyle = T.ink; ctx.fill();
  ctx.restore();
}
/** a shield with a check (guardrail); hit 0..1 flashes red on impact */
export function shield(x, y, s, k = 1, hit = 0) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(130, -100); ctx.quadraticCurveTo(130, 80, 0, 160); ctx.quadraticCurveTo(-130, 80, -130, -100); ctx.closePath();
  ctx.fillStyle = hit > 0.5 ? T.bad : T.ok; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = T.ink; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, 160); ctx.quadraticCurveTo(130, 80, 130, -100); ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fill();
  ctx.lineWidth = 22; ctx.strokeStyle = C.white; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-52, 4); ctx.lineTo(-12, 44); ctx.lineTo(60, -40); ctx.stroke();
  ctx.restore();
}
/** black redaction bar over [x, y, w, h] growing with k (PII hidden) */
export function redact(x, y, w, h, k = 1) { if (k <= 0) return; rr(x, y, w * clamp(k), h, 8); ctx.fillStyle = T.ink; ctx.fill(); }

/** a bill meter: an amount ticking in currency `cur` ('₹' or '$'); hot 0..1 turns it red */
export function meter(x, y, s, amount, k = 1, hot = 0, cur = '₹') {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  rr(-220, -90, 440, 180, 40); ctx.fillStyle = hot > 0.5 ? T.bad : T.navy; ctx.fill();
  txt(cur + ' ' + Math.round(amount).toLocaleString(cur === '₹' ? 'en-IN' : 'en-US'), 0, 4, 92, C.white);
  ctx.restore();
}
/** a lightning bolt (cache hit) */
export function bolt(x, y, s, k = 1) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  ctx.beginPath(); ctx.moveTo(30, -150); ctx.lineTo(-80, 20); ctx.lineTo(-5, 20); ctx.lineTo(-40, 150); ctx.lineTo(90, -30); ctx.lineTo(15, -30); ctx.lineTo(50, -150); ctx.closePath();
  ctx.fillStyle = C.yellow; ctx.fill(); ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.strokeStyle = T.ink; ctx.stroke();
  ctx.restore();
}
/** a model chip (square IC with pins); size label 'S' / 'L' */
export function chip(x, y, s, label, k = 1, lit = 0, col = T.ui) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  for (let i = -2; i <= 2; i++) for (const sd of [-1, 1]) { rr(i * 34 - 8, sd * 112 - 14, 16, 28, 5); ctx.fillStyle = T.ink; ctx.fill(); rr(sd * 112 - 14, i * 34 - 8, 28, 16, 5); ctx.fill(); }
  rr(-100, -100, 200, 200, 26); ctx.fillStyle = lit ? C.yellow : col; ctx.fill();
  txt(label, 0, 4, 90, lit ? T.ink : C.white);
  ctx.restore();
}
/** observability panel: a trace (stacked timing bars), log lines, or an eval checklist */
export function panel(x, y, s, kind, k = 1, t = 0, prog = 1) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  rr(-300, -230, 600, 460, 34); ctx.fillStyle = T.navy; ctx.fill();
  txt(kind === 'trace' ? 'TRACE' : kind === 'log' ? 'LOGS' : 'EVALS', -260, -170, 44, C.yellow, 'left');
  if (kind === 'trace') {
    [[0, 0.55, T.ui], [0.08, 0.3, T.ok], [0.38, 0.22, C.yellow], [0.62, 0.3, T.bad]].forEach(([a, w, col], i) => { const ww = 520 * w * clamp(prog * 1.6 - i * 0.25); if (ww > 0) { rr(-260 + 520 * a, -100 + i * 70, ww, 46, 12); ctx.fillStyle = col; ctx.fill(); } });
  } else if (kind === 'log') {
    for (let i = 0; i < 6; i++) { const yy = -100 + i * 52 - ((t * 60) % 52); if (yy < -120 || yy > 200) continue; rr(-260, yy, 70, 20, 6); ctx.fillStyle = [T.ok, T.ui, C.yellow][(i + Math.floor(t * 1.15)) % 3]; ctx.fill(); rr(-170, yy, 380 * (0.5 + 0.5 * rnd(i + Math.floor(t * 1.15))), 20, 6); ctx.fillStyle = '#3B4A63'; ctx.fill(); }
  } else {
    for (let i = 0; i < 4; i++) { const yy = -90 + i * 78, done = prog * 4 > i + 0.5; rr(-260, yy - 26, 52, 52, 12); ctx.fillStyle = done ? T.ok : '#3B4A63'; ctx.fill(); if (done) { ctx.lineWidth = 10; ctx.strokeStyle = C.white; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-248, yy); ctx.lineTo(-236, yy + 12); ctx.lineTo(-218, yy - 12); ctx.stroke(); } rr(-180, yy - 10, 400 * (0.6 + 0.4 * rnd(i + 9)), 20, 6); ctx.fillStyle = '#3B4A63'; ctx.fill(); }
  }
  ctx.restore();
}
/** the layer stack: labels bottom-up; n = how many are built (fractional = the top one dropping in); hi = index to glow */
export const LAYERS = ['API', 'SYSTEM PROMPT', 'RAG', 'MCP TOOLS', 'RBAC', 'GUARDRAILS', 'CACHE + ROUTING', 'EVALS'];
export function stack(x, y, s, n, { hi = -1, labels = LAYERS, all = false, extra = null } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const cols = [T.ui, '#5B93E0', T.ok, '#E39B3B', T.bad, '#8C6BC9', '#2FA6A0', T.navy];
  const list = extra ? [...labels, extra] : labels;
  list.forEach((lab, i) => {
    const k = clamp(n - i); if (k <= 0) return;
    const yy = -i * 92 - lerp(-700, 0, eo(k)), w = 640 - i * 18;
    rr(-w / 2, yy - 38, w, 76, 22); ctx.fillStyle = extra && i === list.length - 1 ? C.yellow : cols[i % cols.length]; ctx.fill();
    if (i === hi || all) { ctx.lineWidth = 10; ctx.strokeStyle = C.yellow; ctx.stroke(); }
    txt(lab, 0, yy + 2, 40, extra && i === list.length - 1 ? T.ink : C.white);
  });
  ctx.restore();
}
/** a big tick (✓) or cross in a circle */
export function mark(x, y, s, good = true, k = 1) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p); circle(0, 0, 70, good ? T.ok : T.bad);
  ctx.lineWidth = 18; ctx.strokeStyle = C.white; ctx.lineCap = 'round'; ctx.beginPath();
  if (good) { ctx.moveTo(-30, 2); ctx.lineTo(-8, 26); ctx.lineTo(34, -24); } else { ctx.moveTo(-26, -26); ctx.lineTo(26, 26); ctx.moveTo(26, -26); ctx.lineTo(-26, 26); }
  ctx.stroke(); ctx.restore();
}
/** a task card (to-do): icon kind + text */
export function task(x, y, s, kind, text, k = 1, done = 0) {
  const p = pop(k); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * p, s * p);
  rr(-300, -70, 600, 140, 34); ctx.fillStyle = T.panel; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = T.ink; ctx.stroke();
  circle(-220, 0, 44, kind === 'hr' ? T.ui : kind === 'ticket' ? T.bad : T.ok);
  txt(text, -150, 2, 46, T.ink, 'left', 900);
  if (done) mark(230, 0, 0.55 * done, true, 1);
  ctx.restore();
}
