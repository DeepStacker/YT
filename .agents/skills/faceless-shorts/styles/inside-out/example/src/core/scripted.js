// Scripted videos: shots come from script.json instead of hand-written code.
// A line with "scene": { "type": "...", ... } starts a shot that runs until the next line with a scene.
// Inside a spec, "on": "word" means "when that word is spoken" (searched in the shot's lines; a number = seconds
// into the shot; missing = at the start). Every "on" also gets a pop sound, and every cut a whoosh.
// Any scene can add overlays: kicker (small tag at the top), pill, big, x (red X), warn, ok (green tick), and
// "mood" for the wide layout's host (shock · happy · worry · think · point).
// A new kind of picture = one new entry in SCENES (here when reusable, or in the video's own src/shots.js):
//   SCENES.name = (p, c) => { ...draw with K / X... }   c = { lt, d, t, at(on), k(on, dur), after(on) }
import { ctx, C, W, H, VIEW, SCREEN, clamp, lerp, seg, eo, eio, eob, bigText, fillAll, rr, circle, line } from './lib.js';
import { L, Wd, tr } from './timing.js';
import * as K from './kit.js';
import * as X from './tech.js';
import { perform } from './presenter.js';
import { realHost, drawPresenter } from './presenter3d.js';
import { aiDraw, sceneIds } from './aiclip.js';

export const SCENES = {};
export const LOOKS = { host: {}, hire: { shirt: '#E39B3B', shirtShade: '#C8832C' }, intern: { shirt: '#3FA45B', shirtShade: '#338A4B' },
  sneak: { shirt: '#8C6BC9', shirtShade: '#7558AE' }, pink: { shirt: '#D94F70', shirtShade: '#B93E5C' } };
const COL = { red: C.red, ok: '#3FA45B', yellow: C.yellow, ink: C.ink, blue: '#3A7BD5', grey: '#9AA0AA', purple: '#8C6BC9' };
const col = (name, dflt = C.yellow) => COL[name] || dflt, onDark = (bg) => (bg === C.yellow ? C.ink : C.white);

// script.json "look": "bold" (money explainers, 2026-11-19): each chapter gets a full colour with slowly moving diagonal
// stripes, text that would sit on the background moves onto white shadowed panels, big numbers count up in white, bars
// count their values, and shots slide in (main.js). Without "look" every video renders exactly as before.
export const BOLD_BG = ['#F47B20', '#2F6FE0', '#1F9D63', '#7B4FD6', '#E4473B', '#0E9AA7', '#D9A21B'];
const LOOKSTATE = { bold: false, bg: BOLD_BG[0], t: 0, backdrop: null };
// Decoded photos by file name (data/photos/), loaded at boot by money.js; scenes and backdrops draw from here.
export const PHOTOS = {};
export const isBold = () => LOOKSTATE.bold;
export function tech() {   // classic: flat paper with a faint dot grid · bold: the chapter colour with drifting stripes
  if (LOOKSTATE.bold) {
    fillAll(LOOKSTATE.bg);
    const bd = LOOKSTATE.backdrop, ai = bd?.startsWith('ai:') ? bd.slice(3) : null, im = bd && !ai && PHOTOS[bd], zoom = 1.06 + 0.03 * Math.sin(LOOKSTATE.t * 0.2);
    if (im || ai) {   // a real photo of the chapter's subject behind the drawing, softened and tinted in the chapter colour (2026-11-21); or an AI still or plate ("backdrop": { "ai": id }, looping in film time)
      ctx.save(); ctx.filter = 'blur(5px) saturate(0.9)';
      if (ai) aiDraw(ctx, ai, LOOKSTATE.t, SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, { zoom, mode: 'loop' });
      else { const s = Math.max(SCREEN.w / im.width, SCREEN.h / im.height) * zoom, w = im.width * s, h = im.height * s; ctx.drawImage(im, SCREEN.x + SCREEN.w / 2 - w / 2, SCREEN.y + SCREEN.h / 2 - h / 2, w, h); }
      ctx.filter = 'none'; ctx.globalAlpha = 0.72; fillAll(LOOKSTATE.bg); ctx.restore();
    }
    ctx.save(); ctx.fillStyle = im ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.09)'; const off = (LOOKSTATE.t * 40) % 160, { x: vx, y: vy, w: vw, h: vh } = VIEW;
    for (let x = vx - vh + off; x < vx + vw; x += 160) { ctx.beginPath(); ctx.moveTo(x, vy); ctx.lineTo(x + 70, vy); ctx.lineTo(x + 70 + vh, vy + vh); ctx.lineTo(x + vh, vy + vh); ctx.closePath(); ctx.fill(); }
    const g = ctx.createRadialGradient(540, 760, 100, 540, 760, Math.max(1100, vw * 0.6)); g.addColorStop(0, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0.22)'); ctx.fillStyle = g; ctx.fillRect(vx, vy, vw, vh); ctx.restore();
    return;
  }
  fillAll(C.bg); ctx.fillStyle = 'rgba(26,26,30,0.07)';
  for (let y = -200; y < H + 200; y += 60) for (let x = -200; x < W + 200; x += 60) { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }
}
/** bold look: a white card with a soft shadow, rising in with k (0..1), behind text that would otherwise sit on colour */
function panel(x, y, w, h, k = 1) {
  if (!LOOKSTATE.bold || k <= 0) return; const q = eo(clamp(k));
  ctx.save(); ctx.globalAlpha = clamp(k * 3); ctx.translate(0, (1 - q) * 40);
  rr(x + 10, y + 18, w, h, 40); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill(); rr(x, y, w, h, 40); ctx.fillStyle = '#FFFDF8'; ctx.fill(); ctx.restore();
}
/** bold look: a number inside text counts up from zero as k goes 0..1 ("$297B", "92%", "35–40¢" keep their format) */
function countUp(text, k) {
  if (!LOOKSTATE.bold || k >= 1) return text;
  const m = /^([^\d]*)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(text); if (!m) return text;
  const raw = m[2].replace(/,/g, ''), dec = (raw.split('.')[1] || '').length, v = parseFloat(raw) * eo(clamp(k));
  const s = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
  return m[1] + (m[2].includes(',') || dec ? s : s.replace(/,/g, '')) + m[3];
}
/** centred, wrapped text; returns nothing. Shrinks nothing: pick maxW and size to suit */
function para(text, x, y, size, color, maxW = 900, weight = 900, lh = 1.15) {
  ctx.font = `${weight} ${size}px Inter`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const rows = []; let cur = '';
  for (const w of String(text).split(' ')) { const t2 = cur ? cur + ' ' + w : w; if (ctx.measureText(t2).width > maxW && cur) { rows.push(cur); cur = w; } else cur = t2; }
  rows.push(cur); rows.forEach((r, i) => ctx.fillText(r, x, y + (i - (rows.length - 1) / 2) * size * lh));
}
/** a pill that shrinks its text to stay inside the frame */
function pill(text, x, y, size, bg, sc = 1, maxW = 980) {
  ctx.font = `900 ${size}px Inter`; const w = ctx.measureText(text).width + size * 1.3; if (w > maxW) size *= maxW / w;
  K.pill(text, x, y, size, bg, onDark(bg), sc);
}
/** one row of a list: a wide card with a coloured dot, auto-fitted text and an optional tick */
function item(y, text, k, dot, done = 0, s = 1) {
  const p = k <= 0 ? 0 : eob(clamp(k)); if (!p) return;
  ctx.save(); ctx.translate(540 - (LOOKSTATE.bold ? (1 - eo(clamp(k))) * 360 : 0), y); ctx.scale(s * p, s * p);   // bold: rows also slide in from the left
  if (LOOKSTATE.bold) { rr(-432, -58, 880, 140, 34); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fill(); }
  rr(-440, -70, 880, 140, 34); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.stroke(); circle(-360, 0, 40, dot);
  let size = 56; ctx.font = `900 ${size}px Inter`; const w = ctx.measureText(text).width; if (w > 600) size *= 600 / w;
  ctx.font = `900 ${size}px Inter`; ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, -290, 3);
  if (done > 0) X.mark(370, 0, 0.55 * done, true, 1);
  ctx.restore();
}
const DOTS = ['#3A7BD5', '#3FA45B', C.red, '#E39B3B', '#8C6BC9'];
/** a scene's first element never waits long for its word: an empty frame after a cut reads as a glitch */
export const soon = (c, on, max = 0.4) => Math.min(c.at(on), max);

// ═════════════════════════ scenes ═════════════════════════
/** chat window. msgs: [{ who: 'u' | 'b' | 'x' (attacker), text, on, typing, hi: 'red' | 'ok' }], title, branded, who (a typist's look → room layout) */
SCENES.chat = (p, c) => {
  const msgs = (p.msgs || []).map((m) => ({ who: m.who || 'b', text: tr(m.text || ''), typing: !!m.typing, k: c.k(m.on), hi: m.hi && c.after(m.on) ? col(m.hi) : null }));
  const o = { title: tr(p.title ?? 'NOVA'), branded: p.branded !== false, msgs };
  if (p.who) { K.room(); K.man({ x: 230, y: 1260, s: 0.55, detail: true, blink: K.blinkAt(c.t, 1), ...LOOKS[p.who], arm: K.ARM.point, finger: -0.3 }); X.chat(640, 700, 0.8, o); } else { tech(); X.chat(540, p.y ?? 740, p.s ?? 1, o); }
};
/** statement card: kick (yellow tag), title (big, wrapped), sub */
SCENES.card = (p, c) => {
  tech(); const a = Math.min(c.at(p.on), 0.4), k = eob(seg(c.lt, a, a + 0.3));   // never leave the card blank waiting for a late word
  if (p.kick) pill(tr(p.kick), 540, 440, 50, C.yellow, eob(c.k(undefined)));
  panel(80, p.sub ? 530 : 560, 920, p.sub ? 650 : 400, k);
  ctx.save(); ctx.translate(540, 760); ctx.scale(lerp(0.85, 1, k), lerp(0.85, 1, k)); ctx.globalAlpha = clamp(k); para(tr(p.title), 0, 0, p.size ?? 104, C.ink, 900); ctx.restore();
  if (p.sub) para(tr(p.sub), 540, 1090, 52, '#5B6470', 860, 800);
};
/** pills stacked in the middle: items [{ text, on, color }] */
SCENES.pills = (p, c) => {
  tech(); const n = p.items.length, step = n <= 3 ? 200 : n === 4 ? 170 : 150, size = n <= 3 ? 76 : 60, y0 = 760 - (n - 1) * step / 2;
  p.items.forEach((it, i) => pill(tr(it.text), 540, y0 + i * step, size, col(it.color, C.ink), eob(c.k(i ? it.on : soon(c, it.on)))));
};
/** checklist: items [{ text, on, done }] */
SCENES.list = (p, c) => {
  tech(); const n = p.items.length, step = n <= 3 ? 260 : 200, s = n <= 3 ? 1.05 : 0.92, y0 = 740 - (n - 1) * step / 2;
  p.items.forEach((it, i) => { const a = i ? c.at(it.on) : soon(c, it.on); item(y0 + i * step, tr(it.text), c.k(a), DOTS[i % DOTS.length], it.done ? seg(c.lt, a + 0.3, a + 0.5) : 0, s); });
};
/** layer stack: labels (default: the 8 product layers), n | grow, hi | hiOn [{ i, on }] | cycle, all, title */
SCENES.stack = (p, c) => {
  tech(); const labels = (p.labels || X.LAYERS).map(tr), n = p.grow ? lerp(0, labels.length, eio(seg(c.lt, 0.2, c.d * 0.9))) : p.n ?? labels.length;
  let hi = p.hi ?? -1; (p.hiOn || []).forEach((h) => { if (c.after(h.on)) hi = h.i; }); if (p.cycle) hi = Math.floor(c.lt * 2.5) % labels.length;
  X.stack(540, p.y ?? (labels.length > 6 ? 1180 : 1080), p.s ?? (labels.length > 6 ? 0.95 : 1.15), n, { hi, labels, all: !!p.all });
  if (p.title) pill(tr(p.title), 540, 330, 80, C.yellow, eob(c.k(undefined)));
};
/** document: title, rows, hl, stamp { text, on, color }, hidden { text, on } (invisible text that gets exposed) */
SCENES.doc = (p, c) => {
  tech(); X.doc(540, 720, 1.5, { title: tr(p.title || 'DOCUMENT'), rows: p.rows ?? 6, hl: p.hl ?? -1, stamp: p.stamp && c.after(p.stamp.on) ? tr(p.stamp.text) : '', stampCol: col(p.stamp?.color, C.ink) });
  if (p.hidden) { const a = c.k(p.hidden.on, 0.35), y = 882, txt = tr(p.hidden.text);
    let size = 34; ctx.font = `900 ${size}px Inter`; const w = ctx.measureText(txt).width; if (w > 430) size *= 430 / w;
    if (a > 0) { rr(540 - 235, y - 34, 470 * eo(a), 68, 12); ctx.fillStyle = C.red; ctx.fill(); }
    ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = a > 0.5 ? '#FFFFFF' : '#F4F2EC'; ctx.fillText(txt, 540, y + 2); }
};
/** a sticky note with a message: text, on */
SCENES.note = (p, c) => {
  tech(); const a = Math.min(c.at(p.on), 0.5), k = eob(seg(c.lt, a, a + 0.3)); if (k <= 0) return;
  ctx.save(); ctx.translate(540, 740); ctx.rotate(-0.04); ctx.scale(k, k);
  rr(-322, -282, 660, 600, 24); ctx.fillStyle = 'rgba(26,26,30,0.14)'; ctx.fill(); rr(-330, -300, 660, 600, 24); ctx.fillStyle = '#FFE28A'; ctx.fill();
  rr(-90, -330, 180, 60, 10); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill(); para(tr(p.text), 0, 10, p.size ?? 66, C.ink, 560); ctx.restore();
};
function icon(kind, x, y, k) {
  if (kind === 'ai') return X.chip(x, y, 0.55, 'AI', k);
  if (kind === 'doc') return X.doc(x, y, 0.3, { title: '', rows: 3, k });
  if (kind === 'db') return X.db(x, y, 0.4, { label: '', k });
  if (kind === 'user') return X.badge(x, y, 0.55, tr('YOU'), k);
  if (kind === 'attacker') return X.badge(x, y, 0.55, tr('ATTACKER'), k, COL.purple);
  if (kind === 'tool') return X.tool(x, y, 0.7, 'hr', '', k);
  const p = k <= 0 ? 0 : eob(clamp(k)); if (!p) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(p, p); rr(-75, -75, 150, 150, 34); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.stroke();
  if (kind === 'mail') { rr(-48, -32, 96, 64, 8); ctx.fillStyle = COL.blue; ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-44, -26); ctx.lineTo(0, 8); ctx.lineTo(44, -26); ctx.stroke(); }
  if (kind === 'hidden') { ctx.setLineDash([12, 9]); rr(-46, -34, 92, 68, 8); ctx.strokeStyle = C.red; ctx.lineWidth = 7; ctx.stroke(); ctx.setLineDash([]); for (const dx of [-22, 0, 22]) circle(dx, 0, 7, C.red); }
  if (kind === 'out') { ctx.strokeStyle = C.red; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-34, 34); ctx.lineTo(34, -34); ctx.moveTo(-4, -34); ctx.lineTo(34, -34); ctx.lineTo(34, 4); ctx.stroke(); }
  ctx.restore();
}
/** steps down the screen with arrows: nodes [{ icon: ai | doc | db | user | attacker | tool | mail | hidden | out, label, on, danger }] */
SCENES.flow = (p, c) => {
  tech(); const n = p.nodes.length, step = Math.min(230, 900 / n), y0 = 750 - (n - 1) * step / 2;
  panel(90, y0 - 140, 900, (n - 1) * step + 280, c.k(undefined, 0.3));
  p.nodes.forEach((nd, i) => {
    const y = y0 + i * step, k = c.k(nd.on), bad = !!nd.danger;
    if (i && k > 0) { ctx.save(); ctx.globalAlpha = clamp(k); const cl = bad ? C.red : C.ink, y1 = y - 96; line([[250, y - step + 84], [250, y1 - 14]], cl, 10); ctx.beginPath(); ctx.moveTo(228, y1 - 22); ctx.lineTo(272, y1 - 22); ctx.lineTo(250, y1 + 6); ctx.closePath(); ctx.fillStyle = cl; ctx.fill(); ctx.restore(); }
    icon(nd.icon, 250, y, k);
    if (k > 0) { let size = 54; const t2 = tr(nd.label); ctx.font = `900 ${size}px Inter`; const w = ctx.measureText(t2).width; if (w > 620) size *= 620 / w;
      ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.font = `900 ${size}px Inter`; ctx.fillStyle = bad ? C.red : C.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t2, 370, y + 2); ctx.restore(); }
  });
};
/** "sql": commands and data in separate pipes into a database · "llm": one mixed stream into the model */
SCENES.channels = (p, c) => {
  tech(); const dots = (y, cols, x1) => { line([[120, y], [x1, y]], '#D9D5CA', 60); for (let i = 0; i < 6; i++) { const u = (c.lt * 0.35 + i / 6) % 1; circle(lerp(130, x1 - 10, u), y, 17, cols[i % cols.length]); } };
  if (p.mode === 'sql') { dots(560, [COL.blue], 720); dots(860, [COL.grey], 720); pill(tr('COMMANDS'), 300, 470, 44, COL.blue); pill(tr('DATA'), 250, 770, 44, COL.grey); X.db(860, 700, 0.75, { label: '', fill: 0.6 }); }
  else { dots(720, [COL.blue, C.red, COL.blue, C.red, C.red, COL.blue], 700); pill(tr('RULES + STRANGER\'S TEXT'), 420, 620, 44, C.ink); X.chip(860, 720, 0.9, 'AI'); }
};
/** one page of text: your rules (blue) and the user's message (red); merge { on } turns both the same grey; lock { on } */
SCENES.page = (p, c) => {
  tech(); const m = p.merged ? 1 : p.merge ? eo(seg(c.lt, c.at(p.merge.on), c.at(p.merge.on) + 0.6)) : 0;
  rr(168, 312, 760, 880, 26); ctx.fillStyle = 'rgba(26,26,30,0.12)'; ctx.fill(); rr(160, 300, 760, 880, 26); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.stroke();
  const rows = (y0, n, colr) => { for (let i = 0; i < n; i++) { const w = 560 + ((i * 97) % 110), y = y0 + i * 62; rr(220, y, w, 26, 13); ctx.fillStyle = colr; ctx.fill(); if (m > 0) { ctx.globalAlpha = m; rr(220, y, w, 26, 13); ctx.fillStyle = '#9AA0AA'; ctx.fill(); ctx.globalAlpha = 1; } } };
  rows(430, 5, COL.blue); rows(830, 4, C.red);
  ctx.save(); ctx.globalAlpha = 1 - m; pill(tr('YOUR RULES'), 400, 370, 44, COL.blue); pill(tr('USER MESSAGE'), 430, 770, 44, C.red); ctx.restore();
  if (p.lock) { X.lock(540, 760, 0.9, 1, c.k(p.lock.on)); }
};
/** a person in the room: look (host | hire | intern | sneak | pink), pose (wave | point | hips | down), mouth, eyes, brow */
SCENES.person = (p, c) => {
  K.room(); const A = K.ARM, pose = { wave: K.armPose(A.down, A.wave, eio(seg(c.lt, 0, 0.4))), point: A.point, hips: A.hip, down: A.down }[p.pose || 'down'];
  K.man({ x: 540, y: 1180, s: 0.95, detail: true, blink: K.blinkAt(c.t, 2), ...LOOKS[p.look || 'hire'], arm: pose, armL: p.pose === 'hips' ? A.hip : A.down, finger: p.pose === 'point' ? Math.sin(c.lt * 6) * 0.2 - 0.1 : null,
    mouth: p.mouth || 'smile', eyes: p.eyes || 'n', brow: p.brow ?? 0.3, smirk: p.mouth === 'smirk', frown: !!p.frown });
};
/** a quotation: text, by, on */
SCENES.quote = (p, c) => {
  tech(); panel(80, 420, 920, 820, c.k(undefined, 0.3)); bigText('“', 210, 470, 320, C.yellow, 0, 1); const k = clamp(c.k(soon(c, p.on, 0.5), 0.4));   // never an empty card waiting for a late word
  ctx.save(); ctx.globalAlpha = k; para(tr(p.text), 540, 760, p.size ?? 80, C.ink, 860); if (p.by) para(tr(p.by), 540, 1130, 38, '#5B6470', 860, 800); ctx.restore();
};
/** two cards, top and bottom: a { title, sub }, b { title, sub, on, danger } */
SCENES.versus = (p, c) => {
  tech(); [[p.a, 520, 1], [p.b, 960, c.k(p.b.on)]].forEach(([s, y, k]) => {
    const q = k <= 0 ? 0 : eob(clamp(k)); if (!q) return; const bg = s.danger ? C.red : '#FFFFFF', fg = s.danger ? '#FFFFFF' : C.ink;
    ctx.save(); ctx.translate(540, y); ctx.scale(q, q); rr(-430, -170, 860, 340, 40); ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.font = '900 92px Inter'; const tw = ctx.measureText(tr(s.title)).width;   // a long title shrinks to stay on one line, clear of the sub
    para(tr(s.title), 0, s.sub ? -50 : 0, tw > 780 ? Math.max(60, 92 * 780 / tw) : 92, fg, 780); if (s.sub) para(tr(s.sub), 0, 70, 50, fg, 780, 800); ctx.restore(); });
};
/** one huge word or number: text, sub, color, size, on */
SCENES.big = (p, c) => {
  tech(); const a = soon(c, p.on, 0.6), bold = LOOKSTATE.bold, txt = countUp(tr(p.text), seg(c.lt, a, a + 0.8));
  // fit 800 wide like punch (a phrase at 320 px ran off both sides, nvidia 2026-11-20); too small on one line: two lines.
  // The full-screen wide frame (SCREEN wider than the stage) lets the words grow to fill it instead of sitting small in the middle.
  const maxW = SCREEN.w > W ? Math.min(1700, SCREEN.w - 500) : 800, cap = SCREEN.w > W ? 420 : 320;
  ctx.font = '900 300px Inter'; const fit = (s) => Math.min(p.size ?? cap, 300 * maxW / ctx.measureText(s).width), w = txt.split(' ');
  let lines = [txt];
  if (fit(txt) < 170 && w.length > 1) { let best = 1; for (let i = 1; i < w.length; i++) if (Math.max(ctx.measureText(w.slice(0, i).join(' ')).width, ctx.measureText(w.slice(i).join(' ')).width) < Math.max(ctx.measureText(w.slice(0, best).join(' ')).width, ctx.measureText(w.slice(best).join(' ')).width)) best = i; lines = [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }
  const size = Math.min(...lines.map(fit)), step = size * 1.05;
  lines.forEach((l, i) => bigText(l, 540, 620 + (i - (lines.length - 1) / 2) * step, size, bold ? (p.color === 'red' ? C.yellow : C.white) : col(p.color), 0, eob(c.k(a))));
  if (p.sub) para(tr(p.sub), 540, 980, 72, bold ? C.white : C.ink, 880);
};
/** the product's logo: name, sub */
/** opening punch: a full-colour frame of huge stacked words, complete on the very first frame (a Short's hook, where an
 *  empty or pale first second gets swiped). lines: ['IT', 'FORGETS', 'YOU'], bg: red | ink | blue | purple | yellow, hi: index of the yellow line */
SCENES.punch = (p, c) => {
  const bg = col(p.bg, C.red), lines = p.lines.map((l) => tr(l));   // 800 wide: the camera's punch-in on a cut must not crop the words
  fillAll(bg); ctx.font = '900 300px Inter';
  const size = Math.min(340, ...lines.map((l) => 300 * 800 / ctx.measureText(l).width)), step = size * 1.08, y0 = 680 - (lines.length - 1) * step / 2;
  lines.forEach((l, i) => bigText(l, 540, y0 + i * step, size, i === p.hi ? (bg === C.yellow ? C.red : C.yellow) : C.white, (i % 2 ? 1 : -1) * 0.02));
};
SCENES.logo = (p, c) => { tech(); X.logo(540, 600, 1.7 + 0.05 * Math.sin(c.lt * 5), p.name || 'NOVA'); if (p.sub) pill(tr(p.sub), 540, 1040, 56, C.ink, eob(c.k(p.on))); };
/** a locked file: doc, badge, on (the moment access is refused) */
SCENES.locked = (p, c) => { tech(); X.doc(540, 660, 1.2, { title: tr(p.doc || 'FILE'), rows: 5 }); X.lock(540, 720, 1.1, 0, 1); X.badge(840, 1090, 0.7, tr(p.badge || 'USER'), 1, COL.ok); X.mark(240, 1090, 0.9, false, c.k(p.on)); };
/** an attack message hits the guardrail shield and bounces: text, on */
SCENES.shield = (p, c) => {
  tech(); const j = c.at(p.on), u = eio(seg(c.lt, Math.max(0, j - 1), j)), hit = c.lt > j && c.lt < j + 0.4; X.shield(700, 720, 1.1, 1, hit ? 1 : 0);
  const bx = c.lt < j ? lerp(-140, 450, u) : lerp(450, 110, eo(seg(c.lt, j, j + 0.5))), by = c.lt < j ? 720 : lerp(720, 1120, eio(seg(c.lt, j, j + 0.5)));
  ctx.save(); ctx.translate(bx, by); rr(-220, -62, 440, 124, 30); ctx.fillStyle = C.red; ctx.fill(); let size = 40; const t2 = tr(p.text); ctx.font = `800 ${size}px Inter`; const w = ctx.measureText(t2).width; if (w > 390) size *= 390 / w;
  ctx.font = `800 ${size}px Inter`; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t2, 0, 2); ctx.restore();
};
/** observability panel: kind trace | log | eval */
SCENES.panel = (p, c) => { tech(); X.panel(540, 740, 1.4, p.kind || 'eval', c.k(undefined, 0.3), c.lt, seg(c.lt, 0.3, c.d)); };
/** the host asks for something: kind "comment" (text = the sample comment, on) | "subscribe" (next = teaser, on) */
SCENES.cta = (p, c) => {
  K.room();
  if (realHost()) drawPresenter(ctx, { x: 300, y: 1400, h: 690, cut: 'knees', fade: true, t: c.t, lt: c.lt, mood: p.kind === 'subscribe' ? 'happy' : undefined, side: 'right' });   // the realistic presenter (core/presenter3d.js)
  else { const P = perform(c.t, 'point'); K.man({ x: 300 + P.dx, y: 1180 + P.dy, s: 0.9, detail: true, blink: K.blinkAt(c.t), ...P.o }); }   // the cartoon host (presenter.js)
  if (p.kind === 'subscribe') { pill(tr(p.next || 'NEXT VIDEO'), 540, 330, 46, C.ink, eob(c.k(undefined))); K.pill(tr('SUBSCRIBE'), 700, 760, 70, C.red, C.white, eob(c.k(p.on)) * (1 + 0.04 * Math.sin(c.lt * 8))); }
  else { X.chat(740, 620, 0.62, { title: tr('COMMENTS'), branded: false, h: 640, msgs: [{ who: 'u', text: tr(p.text || '…'), k: c.k(p.on) }, { who: 'b', typing: true, text: '', k: c.k(p.on) > 0.9 ? 1 : 0 }] });
    bigText('?', 760, 1120, 200, C.yellow, 0.1 * Math.sin(c.lt * 3), eob(c.k(undefined))); }
};

// ═════════════════════════ places, charts (first made for videos/ai-water-power) ═════════════════════════
//   site   a data center or power plant outside: { kind: 'dc' | 'plant', label, river, dry, pipe, steam, power, hot, town }
//          (pipe / steam / power / hot / town are { on } cues: water drawn in, evaporation, grid lines, heat, neighbours)
//   racks  inside the data center: rows of servers; { heat: { on } } turns them hot
//   drops  n water drops popping in: { n, on }
//   bars   horizontal bar chart: { items: [{ label, value, text, on, color }], note }
const SKY = '#DCEBF5', GRASS = '#B9D8A0', SAND = '#E8D6A6', WATER = '#3A7BD5', WALL = '#D4D9E0', ROOF = '#AEB6C2';
const BAR = { yellow: C.yellow, red: C.red, blue: WATER, grey: '#9AA0AA', ok: '#3FA45B' };
const text = (s, x, y, size, color = C.ink, align = 'center', weight = 900) => { ctx.font = `${weight} ${size}px Inter`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); };
function steam(x, y, lt, a) {   // puffs rising and thinning: evaporated water leaving for good
  for (let i = 0; i < 6; i++) { const u = (lt * 0.3 + i / 6) % 1; ctx.globalAlpha = a * (1 - u) * 0.9; circle(x + Math.sin(i * 2.1 + lt) * 26 * u, y - u * 320, 30 + u * 55, '#FFFFFF'); }
  ctx.globalAlpha = 1;
}

SCENES.site = (p, c) => {
  const plant = p.kind === 'plant', bx = 260, by = 640, bw = 520, bh = 360, k = (o, d = 0.6) => (o ? eo(c.k(o.on, d)) : 0);
  fillAll(SKY); ctx.fillStyle = p.dry ? SAND : GRASS; ctx.fillRect(VIEW.x, 1000, VIEW.w, 1200);
  ctx.save(); ctx.translate(540, 1000); ctx.scale(1.18, 1.18); ctx.translate(-540, -1000);   // fill the frame: the building is the subject
  if (p.river !== false) { ctx.fillStyle = WATER; ctx.beginPath(); ctx.moveTo(-300, 1130); for (let x = -300; x <= W + 300; x += 60) ctx.lineTo(x, 1130 + Math.sin(x / 90 + c.lt * 1.5) * 9); ctx.lineTo(W + 300, 1500); ctx.lineTo(-300, 1500); ctx.fill(); }
  const pw = k(p.power);
  if (p.power) { for (const px of [110, 230]) { line([[px, 1000], [px, 560]], C.ink, 10); line([[px - 44, 600], [px + 44, 600]], C.ink, 10); }
    if (pw > 0) { const ex = lerp(110, bx + 30, pw), ey = lerp(600, by + 24, pw); line([[110, 600], [ex, ey]], C.ink, 6); if (pw >= 1) { const u = (c.lt * 0.9) % 1; circle(lerp(110, ex, u), lerp(600, ey, u), 13, C.yellow); } } }
  if (plant) for (const tx of [300, 560]) { ctx.beginPath(); ctx.moveTo(tx, by + 40); ctx.quadraticCurveTo(tx + 44, by - 110, tx + 22, by - 250); ctx.lineTo(tx + 160, by - 250); ctx.quadraticCurveTo(tx + 138, by - 110, tx + 182, by + 40); ctx.closePath(); ctx.fillStyle = ROOF; ctx.fill(); }
  else { rr(bx + bw - 170, by - 76, 120, 80, 8); ctx.fillStyle = ROOF; ctx.fill(); }                    // cooling tower on the roof
  rr(bx, by, bw, bh, 14); ctx.fillStyle = plant ? '#8D97A6' : WALL; ctx.fill(); ctx.fillStyle = ROOF; ctx.fillRect(bx, by, bw, 44);
  for (let i = 0; i < 5; i++) { rr(bx + 38 + i * 94, by + 236, 62, 88, 6); ctx.fillStyle = plant ? '#7A8493' : '#B8C0CC'; ctx.fill(); }   // vents, no windows
  text(tr(p.label || (plant ? 'POWER PLANT' : 'DATA CENTER')), bx + bw / 2, by + 132, 52, plant ? '#FFFFFF' : C.ink);
  const hot = k(p.hot, 0.5);
  if (hot > 0) { ctx.globalAlpha = hot * (0.28 + 0.12 * Math.sin(c.lt * 6)); rr(bx, by, bw, bh, 14); ctx.fillStyle = C.red; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = C.red; ctx.lineWidth = 9; ctx.lineCap = 'round'; for (let i = 0; i < 4; i++) { const x = bx + 70 + i * 120, u = (c.lt * 0.6 + i * 0.25) % 1; ctx.globalAlpha = hot * (1 - u); ctx.beginPath(); for (let j = 0; j <= 6; j++) ctx.lineTo(x + Math.sin(j * 1.4 + c.lt * 3) * 14, by - 20 - u * 150 - j * 14); ctx.stroke(); } ctx.globalAlpha = 1; }
  const pipe = k(p.pipe);
  if (pipe > 0) { const pts = [[130, 1140], [130, 900], [bx, 900]], cut = pipe * 2;                    // river → building
    line([pts[0], [130, lerp(1140, 900, clamp(cut))]], WATER, 26); if (cut > 1) line([pts[1], [lerp(130, bx, cut - 1), 900]], WATER, 26);
    if (pipe >= 1) for (let i = 0; i < 3; i++) { const u = (c.lt * 0.7 + i / 3) % 1, d = u * 370; circle(d < 240 ? 130 : 130 + (d - 240), d < 240 ? 1140 - d : 900, 8, '#FFFFFF'); } }
  const st = k(p.steam, 0.8); if (st > 0) (plant ? [391, 651] : [bx + bw - 110]).forEach((x) => steam(x, plant ? by - 250 : by - 76, c.lt, st));
  const tw = p.town ? eob(c.k(p.town.on, 0.3)) : 0;
  if (tw > 0) [[815, '#E39B3B'], [895, '#D94F70'], [970, '#8C6BC9']].forEach(([x, col], i) => { ctx.save(); ctx.translate(x, 1000); ctx.scale(tw, tw);
    rr(-34, -56, 68, 56, 4); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.beginPath(); ctx.moveTo(-44, -54); ctx.lineTo(0, -98); ctx.lineTo(44, -54); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); rr(-10, -30, 20, 30, 3); ctx.fillStyle = C.ink; ctx.fill(); ctx.restore(); });
  ctx.restore();
};

SCENES.racks = (p, c) => {
  fillAll('#141C2B'); ctx.fillStyle = '#1C2638'; ctx.fillRect(VIEW.x, 1060, VIEW.w, 900);
  const heat = p.heat ? eo(c.k(p.heat.on, 0.6)) : 0;
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const x = 115 + i * 178, y = 370 + r * 350;
    rr(x, y, 136, 300, 12); ctx.fillStyle = '#2B3850'; ctx.fill();
    for (let j = 0; j < 6; j++) { rr(x + 14, y + 16 + j * 46, 108, 34, 5); ctx.fillStyle = heat > 0.5 ? '#B8443C' : '#3B4D6C'; ctx.fill();
      circle(x + 108, y + 33 + j * 46, 6, Math.sin(c.lt * 5 + i * 3 + j * 1.7 + r) > 0 ? '#5BE38A' : '#2F6B4B'); } }
  if (heat > 0) { ctx.strokeStyle = '#FF6B5E'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const x = 183 + i * 178, u = (c.lt * 0.5 + i * 0.2) % 1; ctx.globalAlpha = heat * (1 - u); ctx.beginPath(); for (let j = 0; j <= 6; j++) ctx.lineTo(x + Math.sin(j * 1.4 + c.lt * 3 + i) * 16, 350 - u * 110 - j * 12); ctx.stroke(); } ctx.globalAlpha = 1; }
};

SCENES.drops = (p, c) => {
  tech(); const n = p.n || 5, a = soon(c, p.on, 0.3);
  for (let i = 0; i < n; i++) { const k = eob(seg(c.lt, a + i * 0.12, a + i * 0.12 + 0.25)); if (k <= 0) continue;
    ctx.save(); ctx.translate(540 + (i - (n - 1) / 2) * 160, 740); ctx.scale(k, k);
    ctx.beginPath(); ctx.moveTo(0, -100); ctx.bezierCurveTo(74, 0, 62, 74, 0, 74); ctx.bezierCurveTo(-62, 74, -74, 0, 0, -100); ctx.fillStyle = WATER; ctx.fill(); circle(-20, 22, 12, 'rgba(255,255,255,0.65)'); ctx.restore(); }
};

SCENES.bars = (p, c) => {
  tech(); const n = p.items.length, max = Math.max(...p.items.map((i) => i.value)), step = Math.min(250, 760 / n), y0 = 740 - (n - 1) * step / 2;
  panel(90, y0 - 150, 900, (n - 1) * step + 280 + (p.note ? 70 : 0), c.k(undefined, 0.3));
  p.items.forEach((it, i) => { const k = eo(c.k(i ? it.on : soon(c, it.on), 0.6)), y = y0 + i * step; if (k <= 0) return;
    const col = BAR[it.color] || C.yellow, w = Math.max(26, 780 * it.value / max) * k, inside = w > 330;
    text(tr(it.label), 150, y - 60, 42, C.ink, 'left'); rr(150, y - 26, w, 78, 20); ctx.fillStyle = col; ctx.fill();
    if (it.text && (LOOKSTATE.bold ? k > 0.05 : k > 0.9)) text(countUp(tr(it.text), k), inside ? 150 + w - 26 : 150 + w + 22, y + 15, 44, inside && col !== C.yellow ? '#FFFFFF' : C.ink, inside ? 'right' : 'left'); });
  if (p.note) text(tr(p.note), 540, LOOKSTATE.bold ? y0 - 150 + (n - 1) * step + 280 + 20 : 1185, 30, '#6B7480', 'center', 800);   // bold: inside the panel
};

function overlays(p, c) {
  if (p.kicker) pill(tr(p.kicker), 540, 262, 42, C.ink, 1);
  if (p.pill) pill(tr(p.pill.text), p.pill.x ?? 540, p.pill.y ?? 1180, p.pill.size ?? 60, col(p.pill.color), eob(c.k(p.pill.on)));
  if (p.big) bigText(tr(p.big.text), p.big.x ?? 540, p.big.y ?? 420, p.big.size ?? 220, col(p.big.color), 0, eob(c.k(p.big.on)));
  if (p.x) { const a = c.at(p.x.on); K.redX(p.x.x ?? 780, p.x.y ?? 1060, lerp(1.8, p.x.s ?? 1, eo(seg(c.lt, a, a + 0.2))), c.lt > a ? 1 : 0); }
  if (p.warn) K.warning(p.warn.x ?? 880, p.warn.y ?? 340, eob(c.k(p.warn.on)) * 0.8);
  if (p.ok) X.mark(p.ok.x ?? 880, p.ok.y ?? 1150, 1, true, c.k(p.ok.on));
}

/** One finished scene with no timeline: every element shown. Thumbnails draw their picture from a spec this way (script.json "thumb.scene"). */
export function still(p) {
  const fn = SCENES[p.type]; if (!fn) throw new Error(`thumb scene: unknown scene type "${p.type}" (known: ${Object.keys(SCENES).join(', ')})`);
  const c = { lt: 99, d: 100, t: 0, at: () => 0, k: () => 1, after: () => true }; LOOKSTATE.backdrop = p.backdrop?.file || null; fn(p, c); overlays(p, c);
}

const backdropOf = (b) => (b?.ai ? `ai:${b.ai}` : b?.file || null);   // a photo file, or "ai:<id>" for an AI still or plate

// ── AI illustration (2026-11-24): a generic clip from the local LTX-Video model (scripts/aiclip.py), full frame, with the
//   shot's slow drift (main.js) and a shade under the captions. { ai: "<id from ai_assets>" } or inline { prompt, seed };
//   speed (default: slowed to fill the shot, at least half speed), loop: true for a looping plate. Never a named real
//   person, company, product or place (engage.py); main.js labels the shot "AI ILLUSTRATION".
SCENES.aiclip = (p, c) => {
  fillAll('#000'); aiDraw(ctx, p.ai, c.lt, SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, { d: c.d, speed: p.speed, mode: p.loop ? 'loop' : 'once' });
  const cx = SCREEN.x + SCREEN.w / 2, g = ctx.createRadialGradient(cx, 720, 300, cx, 720, Math.max(1100, SCREEN.w * 0.7)); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = g; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  const b = ctx.createLinearGradient(0, 900, 0, 1260); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = b; ctx.fillRect(VIEW.x, 900, VIEW.w, VIEW.h);
};

export function buildScripted(script) {
  const S = [], CUES = [], cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  LOOKSTATE.bold = script.look === 'bold';
  const chapterOf = (line) => (script.chapters || []).reduce((a, ch, k) => (ch.line <= line ? k : a), 0);
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08), starts = script.lines.map((l, i) => (l.scene ? i : -1)).filter((i) => i >= 0);
  if (starts[0] !== 0) throw new Error('scripted video: line 0 needs a "scene"');
  starts.forEach((i0, n) => {
    const p0 = script.lines[i0].scene, p = p0.type === 'aiclip' && !p0.ai ? { ...p0, ai: `line${i0}` } : p0;   // an inline AI prompt's asset is "line<i>" (scripts/aiclip.py)
    const i1 = starts[n + 1] ?? script.lines.length, st = cut(i0), fn = SCENES[p.type];
    // backdrop: the scene's own photo or AI picture, else its chapter's; "backdrop": false turns it off for one scene
    const bd = p.backdrop === false ? null : backdropOf(p.backdrop) || backdropOf((script.chapters || [])[chapterOf(i0)]?.backdrop);
    if (!fn) throw new Error(`line ${i0}: unknown scene type "${p.type}" (known: ${Object.keys(SCENES).join(', ')})`);
    const at = (on) => {
      if (on == null) return 0; if (typeof on === 'number') return on;
      for (let j = i0; j < i1; j++) { try { return Wd(on, j) - st; } catch { /* not in this line: try the shot's next line */ } }
      throw new Error(`line ${i0} (${p.type}): cue word "${on}" is not spoken in lines ${i0}-${i1 - 1}`);
    };
    const ons = []; (function walk(o) { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'on') ons.push(at(v)); else walk(v); } })(p);   // also checks every cue word at boot
    S.push({ id: `S${String(n + 1).padStart(3, '0')}`, at: st, cam: p.cam || [540, 760], zoom: p.zoom ?? 0.06, note: `${p.type}: ${script.lines[i0].text.slice(0, 48)}`, mood: p.mood, hostInScene: p.type === 'cta',
      bg: p.bg || BOLD_BG[((script.chapters || []).length ? chapterOf(i0) : n) % BOLD_BG.length],   // long videos: a colour per chapter; Shorts: per scene
      backdrop: bd, ai: sceneIds(p, i0).length > 0 || !!bd?.startsWith('ai:'),   // ai: main.js labels the shot "AI ILLUSTRATION"
      draw(lt, d, t) { LOOKSTATE.bg = this.bg; LOOKSTATE.backdrop = this.backdrop; LOOKSTATE.t = t; const c = { lt, d, t, at, k: (on, dur = 0.25) => { const a = at(on); return seg(lt, a, a + dur); }, after: (on) => lt >= at(on) }; fn(p, c); overlays(p, c); } });
    if (n) cue(st, 'whoosh', { gain: 0.7 });
    ons.forEach((a) => cue(st + a, 'pop', { gain: 0.5 })); if (p.x) cue(st + at(p.x.on) + 0.05, 'slam', { gain: 0.6 });
  });
  return { shots: S, cues: CUES };
}
