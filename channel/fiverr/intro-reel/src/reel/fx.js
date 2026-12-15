// Drawing helpers for the reel: palette, easing, clip frames (JPG sequences), panels, backdrops, type, captions and the
// "peel" transition. Every function draws from its arguments only, so a frame is a pure function of time (capture.mjs
// renders with several browsers at once and checks that frames don't depend on drawing order).
export const W = 1920, H = 1080, FPS = 30;
export const C = { yellow: '#FFD23F', gold: '#E0A91C', green: '#3FA45B', blue: '#3A7BD5', white: '#FFFFFF', mist: '#A9B8DD', ink: '#0B1020', navy: '#0E1730', cream: '#FFF4CF' };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, at, dur) => clamp((t - at) / dur);
export const E = {
  out3: (k) => 1 - (1 - k) ** 3,
  out5: (k) => 1 - (1 - k) ** 5,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  in2: (k) => k * k,
  back: (k) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; },
};

// ---------- clip frames: data/clips/<id>/0001.jpg... (prep.py). Drawing is synchronous; OP.frame runs the draw through
// settle(), which loads every frame the draw asked for and draws again (as the engine's AI clips do).
const CACHE = new Map(), NEED = new Set(); let INDEX = {};
export async function loadClipIndex() {
  const r = await fetch('data/clips/index.json', { cache: 'no-store' }); if (!r.ok) throw new Error('missing data/clips: run prep.py clips');
  INDEX = await r.json();
}
export function clip(id, lt, rate = 1) {
  const c = INDEX[id]; if (!c) throw new Error(`no clip "${id}" in data/clips/index.json`);
  const k = clamp(Math.floor(lt * FPS * rate + 1e-6), 0, c.frames - 1), url = `data/clips/${id}/${String(k + 1).padStart(4, '0')}.jpg`;
  const im = CACHE.get(url); if (im) { CACHE.delete(url); CACHE.set(url, im); return im; }
  NEED.add(url); return null;
}
async function load(url) {
  const im = new Image(); im.src = url; await im.decode(); CACHE.set(url, im);
  while (CACHE.size > 60) CACHE.delete(CACHE.keys().next().value);   // decoded frames are big (a 1920x1080 frame is 8 MB)
}
export async function settle(draw) {
  for (let i = 0; i < 4; i++) { NEED.clear(); draw(); if (!NEED.size) return; await Promise.all([...NEED].map(load)); }
  throw new Error('clip frames did not settle');
}

// ---------- pictures
export function cover(c, im, x, y, w, h, { zoom = 1, ax = 0.5, ay = 0.5 } = {}) {
  if (!im) { c.fillStyle = C.navy; c.fillRect(x, y, w, h); return; }   // a frame still loading (check mode only)
  const s = Math.max(w / im.width, h / im.height) * zoom, dw = im.width * s, dh = im.height * s;
  c.drawImage(im, x + (w - dw) * ax, y + (h - dh) * ay, dw, dh);
}
export const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
// a framed picture: soft drop shadow, rounded corners, a faint glass sheen and a hairline edge
export function panel(c, im, x, y, w, h, { r = 26, zoom = 1, ax, ay, alpha = 1, edge = 'rgba(255,255,255,0.16)' } = {}) {
  if (alpha <= 0) return;
  c.save(); c.globalAlpha = alpha;
  c.save(); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 48; c.shadowOffsetY = 22; rr(c, x, y, w, h, r); c.fillStyle = C.ink; c.fill(); c.restore();
  c.save(); rr(c, x, y, w, h, r); c.clip(); cover(c, im, x, y, w, h, { zoom, ax, ay });
  const g = c.createLinearGradient(x, y, x + w * 0.7, y + h * 0.5); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.45, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(x, y, w, h); c.restore();
  rr(c, x + 1, y + 1, w - 2, h - 2, r - 1); c.lineWidth = 2; c.strokeStyle = edge; c.stroke();
  c.restore();
}
// a 9:16 picture filling the 16:9 frame behind its panel: itself, blurred, darkened and tinted (never black pillarboxes)
const SMALL = document.createElement('canvas'); SMALL.width = 480; SMALL.height = 270; const sc = SMALL.getContext('2d');
export function blurFill(c, im, { dark = 0.5, zoom = 1.25 } = {}) {
  sc.filter = 'blur(12px)'; sc.fillStyle = C.navy; sc.fillRect(0, 0, 480, 270); cover(sc, im, -40, -40, 560, 350, { zoom }); sc.filter = 'none';
  c.imageSmoothingQuality = 'high'; c.drawImage(SMALL, 0, 0, W, H);
  c.fillStyle = `rgba(5,9,22,${dark})`; c.fillRect(0, 0, W, H);
  vignette(c, 0.55);
}
export function full(c, im, { zoom = 1, ax = 0.5, ay = 0.5 } = {}) { cover(c, im, 0, 0, W, H, { zoom, ax, ay }); }

// ---------- backgrounds
export function vignette(c, k = 0.5) {
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
const bloom = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); };
// the studio backdrop: deep navy, two slow light blooms and a faint drifting grid
export function backdrop(c, t, { gx = 0.72, gy = 0.28 } = {}) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0C1530'); g.addColorStop(1, '#05080F'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  bloom(c, W * gx + 70 * Math.sin(t * 0.35), H * gy, 950, 'rgba(58,123,213,0.24)');
  bloom(c, W * (1 - gx) - 50 * Math.sin(t * 0.3), H * 0.95, 820, 'rgba(255,210,63,0.08)');
  c.save(); c.strokeStyle = 'rgba(150,175,255,0.07)'; c.lineWidth = 1; c.beginPath();
  const off = (t * 14) % 90;
  for (let x = -90 + off; x < W; x += 90) { c.moveTo(x, 0); c.lineTo(x, H); }
  for (let y = -90 + off; y < H; y += 90) { c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke(); c.restore();
  vignette(c, 0.6);
}
// darken one side of a full-frame picture so type on it reads
export function scrim(c, k = 0.75) {   // a soft dark pool in the bottom-left corner, where the headlines sit
  const g = c.createRadialGradient(0, H, 0, 0, H, 1150); g.addColorStop(0, `rgba(4,7,16,${k})`); g.addColorStop(0.55, `rgba(4,7,16,${k * 0.6})`); g.addColorStop(1, 'rgba(4,7,16,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
export function flash(c, t, at, k = 0.28) { const f = prog(t, at, 0.12); if (f > 0 && f < 1) { c.fillStyle = `rgba(255,255,255,${k * (1 - f)})`; c.fillRect(0, 0, W, H); } }

// ---------- type
const FONT = { anton: (s) => `${s}px Anton`, inter: (s) => `900 ${s}px Inter`, mono: (s) => `${s}px FreeMono` };
export function text(c, s, x, y, { font = 'inter', size = 40, color = C.white, align = 'left', ls = 0, alpha = 1, shadow = 0.5, base = 'alphabetic' } = {}) {
  if (alpha <= 0) return;
  c.save(); c.globalAlpha = alpha; c.font = FONT[font](size); c.letterSpacing = `${ls}px`; c.textAlign = align; c.textBaseline = base; c.fillStyle = color;
  if (shadow) { c.shadowColor = `rgba(0,0,0,${shadow})`; c.shadowBlur = size * 0.25; c.shadowOffsetY = size * 0.05; }
  c.fillText(s, x, y); c.restore();
}
export function measure(c, s, font, size, ls = 0) { c.save(); c.font = FONT[font](size); c.letterSpacing = `${ls}px`; const w = c.measureText(s).width; c.restore(); return w; }
// a kinetic headline: each word rises out of its own line mask, a "*" word is yellow; it leaves upward after `out`
export function headline(c, t, at, lines, { x, y, size = 120, lh = 1.0, align = 'left', stagger = 0.07, out = Infinity, ls = 1, font = 'anton', color = C.white } = {}) {
  if (t < at) return;
  const ko = E.inOut(prog(t, out, 0.35)); if (ko >= 1) return;
  c.save(); c.font = FONT[font](size); c.letterSpacing = `${ls}px`; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  const sp = size * 0.24; let n = 0;
  lines.forEach((ln, li) => {
    const words = ln.split(' ').map((w) => ({ s: w.replace(/^\*/, ''), hi: w.startsWith('*') }));
    const ws = words.map((w) => c.measureText(w.s).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
    let wx = align === 'center' ? x - tw / 2 : align === 'right' ? x - tw : x; const by = y + li * size * lh;
    words.forEach((w, i) => {
      const k = E.out5(prog(t, at + (n++) * stagger, 0.55)), dy = (1 - k) * size * 0.95 - ko * size * 0.95;
      c.save(); c.beginPath(); c.rect(wx - 20, by - size * 1.02, ws[i] + 40, size * 1.24); c.clip();
      c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = size * 0.18; c.shadowOffsetY = size * 0.04;
      c.globalAlpha = clamp(k * 1.4) * (1 - ko); c.fillStyle = w.hi ? C.yellow : color; c.fillText(w.s, wx, by + dy); c.restore();
      wx += ws[i] + sp;
    });
  });
  c.restore();
}
// a small rounded label ("chip"), optionally filled
export function chip(c, s, x, y, { size = 24, fill = 'rgba(11,16,32,0.78)', color = C.white, edge = 'rgba(255,255,255,0.22)', alpha = 1, align = 'left', ls = 3, dot = null } = {}) {
  if (alpha <= 0) return 0;
  const tw = measure(c, s, 'inter', size, ls), pad = size * 0.8, dw = dot ? size * 0.9 : 0, w = tw + pad * 2 + dw, h = size * 1.9, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  c.save(); c.globalAlpha = alpha; rr(c, x0, y - h / 2, w, h, h / 2); c.fillStyle = fill; c.fill(); if (edge) { c.lineWidth = 2; c.strokeStyle = edge; c.stroke(); }
  if (dot) { c.beginPath(); c.arc(x0 + pad + size * 0.25, y, size * 0.25, 0, 7); c.fillStyle = dot; c.fill(); }
  c.font = FONT.inter(size); c.letterSpacing = `${ls}px`; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x0 + pad + dw, y + 1); c.restore();
  return w;
}
export function check(c, x, y, r, { fill = C.green, k = 1 } = {}) {   // a round green tick badge, drawn in as k goes 0 -> 1
  if (k <= 0) return;
  c.save(); c.translate(x, y); c.scale(E.back(clamp(k * 1.6)), E.back(clamp(k * 1.6)));
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = fill; c.fill();
  const p = clamp(k * 1.6 - 0.4); c.beginPath(); c.moveTo(-r * 0.42, 0); c.lineTo(-r * 0.12, r * 0.3); c.lineTo(r * 0.45, -r * 0.32);
  c.lineWidth = r * 0.22; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.setLineDash([r * 2, r * 2]); c.lineDashOffset = r * 2 * (1 - p); c.stroke(); c.restore();
}

// ---------- captions: the current phrase in a dark pill, the spoken word in yellow (burned in for viewers on mute)
const SHOW = { thirty: '30', sixty: '60' };
export function buildCaptionChunks(words, skipLines) {
  const byLine = new Map(); for (const w of words) if (!skipLines.has(w.line)) (byLine.get(w.line) || byLine.set(w.line, []).get(w.line)).push(w);
  const groups = [];
  for (const ws of byLine.values()) {   // phrases end at commas and colons; a phrase over 7 words splits in two halves
    let cur = [];
    const flush = () => { if (!cur.length) return; if (cur.length > 7) { const h = Math.ceil(cur.length / 2); groups.push(cur.slice(0, h), cur.slice(h)); } else groups.push(cur); cur = []; };
    ws.forEach((w, i) => { cur.push(w); if (/[,:]$/.test(w.w) && i < ws.length - 1) flush(); });
    flush();
  }
  const show = (w) => { const k = w.toLowerCase().replace(/[^a-z]/g, ''); return SHOW[k] ? w.replace(/[A-Za-z]+/, SHOW[k]) : w; };
  return groups.map((ws, i) => ({ s: ws[0].s - 0.08, e: Math.min(ws.at(-1).e + 0.35, groups[i + 1] ? groups[i + 1][0].s - 0.1 : Infinity), words: ws.map((w) => ({ ...w, txt: show(w.w) })) }));
}
export function drawCaption(c, t, chunks, y = 1004) {
  const ch = chunks.find((k) => t >= k.s && t < k.e); if (!ch) return;
  const size = 44, sp = 13, ws = ch.words.map((w) => measure(c, w.txt, 'inter', size, 0.5)), tw = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  const a = Math.min(prog(t, ch.s, 0.12), 1 - prog(t, ch.e - 0.1, 0.1)), w = tw + 64, h = 76;
  c.save(); c.globalAlpha = a; rr(c, W / 2 - w / 2, y - h / 2, w, h, 20); c.fillStyle = 'rgba(5,9,20,0.74)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,0.10)'; c.stroke();
  c.font = FONT.inter(size); c.letterSpacing = '0.5px'; c.textBaseline = 'middle'; c.textAlign = 'left';
  let x = W / 2 - tw / 2;
  ch.words.forEach((wd, i) => { const on = t >= wd.s - 0.03 && (i === ch.words.length - 1 || t < ch.words[i + 1].s - 0.03); c.fillStyle = on ? C.yellow : t >= wd.s ? C.white : 'rgba(255,255,255,0.55)'; c.fillText(wd.txt, x, y + 2); x += ws[i] + sp; });
  c.restore();
}

// ---------- the peel: the outgoing frame folds back from its top-right corner like the logo's top sheet, showing the
// pale underside, and reveals the next frame underneath. A and B are full-frame canvases, p runs 0 -> 1.
const D = (() => { const x = 1, y = -0.6, l = Math.hypot(x, y); return [x / l, y / l]; })();
const proj = ([x, y]) => x * D[0] + y * D[1], ROLL = 230;
function clipHalf(poly, keep) {   // Sutherland-Hodgman against one half-plane keep(p) >= 0
  const out = [];
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = keep(p), b = keep(q); if (a >= 0) out.push(p); if ((a >= 0) !== (b >= 0)) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } });
  return out;
}
const path = (c, poly) => { c.beginPath(); poly.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
export function peel(c, A, B, p) {
  const rect = [[0, 0], [W, 0], [W, H], [0, H]], smax = proj([W, 0]), smin = proj([0, H]), s = lerp(smax + 2, smin - 2, E.inOut(clamp(p)));
  c.drawImage(B, 0, 0);
  const keep = clipHalf(rect, (q) => s - proj(q)), gone = clipHalf(rect, (q) => proj(q) - s);
  if (keep.length > 2) { c.save(); path(c, keep); c.clip(); c.drawImage(A, 0, 0); c.restore(); }
  if (gone.length < 3) return;
  // the sheet rolls rather than lying flat: only a band ROLL wide next to the crease shows its underside
  const band = clipHalf(gone, (q) => s + ROLL - proj(q)); if (band.length < 3) return;
  const flap = band.map(([x, y]) => { const k = proj([x, y]) - s; return [x - 2 * k * D[0], y - 2 * k * D[1]]; });
  const depth = Math.max(...band.map((q) => proj(q) - s)), P = [D[0] * s, D[1] * s];   // P lies on the fold line
  const g = c.createLinearGradient(P[0], P[1], P[0] - D[0] * depth, P[1] - D[1] * depth);
  g.addColorStop(0, '#C98E12'); g.addColorStop(0.18, '#FFE07A'); g.addColorStop(1, '#FFF8E1');
  c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 44; c.shadowOffsetX = -18; c.shadowOffsetY = 16; path(c, flap); c.fillStyle = g; c.fill(); c.restore();
}
