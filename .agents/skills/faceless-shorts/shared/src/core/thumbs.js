// Thumbnail layouts every engine can draw (2026-11-23). Owner: "you are creating that thumbnail every time in the same
// way, which feels repeated": the four layouts in inside-out's main.js (money, vs, xcheck, poster) all share one cartoon
// host, one typeface, flat colour blocks and a red arrow, so a row of our videos looked alike in the feed. These ten
// differ in picture (real Commons photos, 3D frames, scene drawings), type (condensed, serif, typewriter, outline),
// palette and composition, and none needs the host.
//
// A spec is script.json "thumb" (or one "thumb_variants" entry): { "layout", "palette", ...text, ...picture }.
//   picture: "photo": "<file in data/photos/>" (credited by deliver.py through data/photos.json) · "image": "<path>"
//            (our own picture, e.g. a 3D frame) · "scene": {...} (inside-out only: any scene spec, drawn finished);
//            "focus": [fx, fy] picks the crop, "zoom" enlarges it.
//   text:    "big": "NOT|*NVIDIA" ("|" breaks a line, "*word" is the highlighted word). 3-4 words: it must read at 168x94.
//   palette: one of PALETTES (the dominant colour). scripts/thumbs.py fails a video whose layout or palette repeats one of
//            the channel's last 3 long videos.
// Every layout keeps the bottom-right corner (x > 1600, y > 900) free: YouTube's duration badge covers it.
// Use: await prepareThumb(spec) (fonts and pictures), then drawThumb(spec, art), a pure function of the spec.
import { ctx, rr, rnd } from './lib.js';

const TW = 1920, TH = 1080;
// The dominant colours, named by colour family; scripts/thumbs.py FAMILIES holds the same names (a test keeps them equal).
// bg: the dominant colour · fg: text on bg · accent: a second colour that pops on bg and on dark photos · deep: a dark
// ground in the same hue · neutral: bg is not a colour (black, white), so marks use the accent instead
export const PALETTES = {
  red: { bg: '#E01E37', fg: '#FFFFFF', accent: '#FFD43B', deep: '#2A0710' },
  orange: { bg: '#FF6A13', fg: '#111111', accent: '#FFFFFF', deep: '#341203' },
  yellow: { bg: '#FFD21F', fg: '#111111', accent: '#E01E37', deep: '#2B2300' },
  green: { bg: '#11A85A', fg: '#FFFFFF', accent: '#FFE14D', deep: '#04281A' },
  teal: { bg: '#00A3A8', fg: '#FFFFFF', accent: '#FFD43B', deep: '#032B2E' },
  blue: { bg: '#1F4FE0', fg: '#FFFFFF', accent: '#FFD43B', deep: '#06163F' },
  purple: { bg: '#7B2FF7', fg: '#FFFFFF', accent: '#3DF5C2', deep: '#170638' },
  pink: { bg: '#FF2E88', fg: '#FFFFFF', accent: '#FFE600', deep: '#31061B' },
  black: { bg: '#0C0C10', fg: '#FFFFFF', accent: '#FF2A2A', deep: '#000000', neutral: true },
  white: { bg: '#F3EDE0', fg: '#111111', accent: '#D7192D', deep: '#E3D8C2', neutral: true },
};
const mark = (P) => (P.neutral ? P.accent : P.bg);   // the colour that marks the key detail (highlight, ring, stamp)

const FACES = { cond: ['ThumbCond', 'fonts/Anton-Regular.ttf', '400'], serif: ['ThumbSerif', 'fonts/Caladea-Bold.ttf', '700'], mono: ['ThumbMono', 'fonts/FreeMonoBold.ttf', '700'] };
const font = (face, size) => (face === 'sans' ? `900 ${size}px Inter` : `${FACES[face][2]} ${size}px ${FACES[face][0]}`);
const IMG = new Map(), READY = new Map();   // pictures by path: loading (promises), then loaded (images)
let fontsReady = null;
export function loadImage(src) {
  if (!IMG.has(src)) IMG.set(src, new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(`thumbnail picture not found: ${src}`)); im.src = src; }));
  return IMG.get(src);
}
const srcOf = (p) => (p.photo ? `data/photos/${p.photo}` : p.image || null);
const pictures = (S) => [S, S.inset, S.before, S.after].filter((p) => p && srcOf(p));
export async function prepareThumb(S) {
  fontsReady ??= Promise.all(Object.values(FACES).map(async ([fam, url, weight]) => { const f = new FontFace(fam, `url(${url})`, { weight }); await f.load(); document.fonts.add(f); }));
  await fontsReady;
  for (const p of pictures(S)) READY.set(srcOf(p), await loadImage(srcOf(p)));
}

// ── drawing helpers ──
function cover(im, x, y, w, h, [fx, fy] = [0.5, 0.5], zoom = 1) {   // an image filling the box, cropped around its focus point
  const k = Math.max(w / im.width, h / im.height) * zoom, iw = im.width * k, ih = im.height * k;
  ctx.drawImage(im, x - (iw - w) * fx, y - (ih - h) * fy, iw, ih);
}
function picture(p, x, y, w, h, art, filter = 'none') {   // a spec's picture (photo, image or scene) clipped to the box
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.filter = filter;
  const src = srcOf(p);
  if (src) { if (!READY.has(src)) throw new Error(`thumb: ${src} was not loaded (await prepareThumb(spec) first)`); cover(READY.get(src), x, y, w, h, p.focus, p.zoom); }
  else if (p.scene) { if (!art?.scene) throw new Error('thumb: a "scene" picture needs the inside-out engine; use "photo" or "image"'); art.scene(p.scene, x, y, w, h, { zoom: p.zoom, focus: p.focus }); }
  else throw new Error('thumb: this layout needs a picture: "photo", "image" or "scene"');
  ctx.restore(); ctx.filter = 'none'; ctx.globalAlpha = 1;
}
const lines = (t) => String(t || '').split('|').map((l) => l.trim()).filter(Boolean);
const plain = (l) => l.replace(/\*/g, '');
function fit(ls, face, max, maxW) {   // the largest size up to max at which every line fits maxW
  ctx.font = font(face, 100); const w = Math.max(...ls.map((l) => ctx.measureText(plain(l)).width), 1);
  return Math.min(max, (100 * maxW) / w);
}
// lines of type from (x, y) down; "*word" is drawn in o.hi, or on a block of o.box. Returns the y below the last line.
function type(ls, x, y, size, o = {}) {
  const { face = 'cond', color = '#FFFFFF', hi = color, box = null, boxText = '#FFFFFF', align = 'left', lead = 1.02, shadow = 0, outline = false } = o;
  ctx.save(); ctx.font = font(face, size); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  ls.forEach((l, k) => {
    const parts = l.split(/(\*[^\s*]+)/).filter(Boolean).map((p) => ({ t: plain(p), hi: p.startsWith('*') }));
    const tw = ctx.measureText(plain(l)).width, cy = y + size * lead * (k + 0.5);
    let cx = align === 'center' ? x - tw / 2 : align === 'right' ? x - tw : x;
    for (const p of parts) {
      const w = ctx.measureText(p.t).width, pad = size * 0.08;
      if (p.hi && box) { ctx.shadowColor = 'transparent'; rr(cx - pad, cy - size * 0.6, w + pad * 2, size * 1.0, size * 0.06); ctx.fillStyle = box; ctx.fill(); }
      if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = shadow; ctx.shadowOffsetY = shadow / 4; }
      ctx.shadowColor = 'transparent';
      if (outline) { ctx.lineWidth = size * 0.035; ctx.strokeStyle = p.hi ? hi : color; ctx.strokeText(p.t, cx, cy); }
      else { ctx.fillStyle = p.hi ? (box ? boxText : hi) : color; ctx.fillText(p.t, cx, cy); }
      cx += w;
    }
  });
  ctx.restore();
  return y + size * lead * ls.length;
}
function chip(text, x, y, size, bg, fg, face = 'sans', align = 'left') {   // a small label on a solid block
  ctx.save(); ctx.font = font(face, size); ctx.textBaseline = 'middle'; const w = ctx.measureText(text).width + size * 0.9, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  rr(x0, y - size * 0.75, w, size * 1.5, size * 0.18); ctx.fillStyle = bg; ctx.fill(); ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.fillText(text, x0 + size * 0.45, y + size * 0.04); ctx.restore();
}
function shade(x0, y0, x1, y1, stops) {   // a linear gradient wash: stops = [[at, rgba], ...]
  const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([a, c]) => g.addColorStop(a, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
}
function vignette(a = 0.7) { const g = ctx.createRadialGradient(TW / 2, TH / 2, TH * 0.35, TW / 2, TH / 2, TW * 0.68); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH); }
function ring(x, y, r, col, w) {   // a hand-drawn circle: two loose passes, like a marker on a print
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = col;
  [[0, 1.0, w], [0.35, 1.06, w * 0.6]].forEach(([rot, s, lw]) => { ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(x, y, r * 1.18 * s, r * s, -0.12 + rot * 0.2, 0.15 + rot, Math.PI * 2 + 0.05 + rot); ctx.stroke(); });
  ctx.restore();
}

// ── the layouts ──
// Each takes (S: the spec, P: its palette, art: engine painters) and draws the whole 1920x1080 thumbnail.
const LAYOUTS = {
  // photo: the named person or company's real photo, full bleed, with the claim low-left over a dark fade. Real faces and places
  // out-pull drawings, and a highlighted word on a colour block reads at feed size. Optional "inset": a second photo
  // (e.g. the person) in a ring, top right. { photo, big, sub, inset: { photo, focus } }
  photo(S, P, art) {
    picture(S, 0, 0, TW, TH, art, 'contrast(1.12) saturate(1.1)');
    shade(0, TH * 0.3, 0, TH, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0.85)']]);   // the claim sits low-left, the photo's subject stays clear above it
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, 26, TH);
    const ls = lines(S.big), size = fit(ls, 'cond', 300, 1240), y0 = (S.sub ? 900 : 1010) - size * 1.02 * ls.length;
    const y1 = type(ls, 90, y0, size, { box: P.bg, boxText: P.fg, shadow: 30 });
    if (S.sub) chip(S.sub, 90, y1 + 50, 56, '#FFFFFF', '#111111');
    if (S.inset) { const [x, y, r] = [1640, 290, 215]; ctx.save(); ctx.beginPath(); ctx.arc(x, y, r + 20, 0, Math.PI * 2); ctx.fillStyle = mark(P); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip(); picture(S.inset, x - r, y - r, r * 2, r * 2, art); ctx.restore(); }
  },
  // dossier: a "leaked document" on a blurred real scene: typewriter text, black redactions and one line marked in the
  // palette colour, with a rubber stamp. It promises a secret the video then shows (the document must be one the video
  // quotes). { photo|image|scene (backdrop, optional), title (small, decoration), line ("|" for two lines), stamp }
  dossier(S, P, art) {
    ctx.fillStyle = P.deep; ctx.fillRect(0, 0, TW, TH);
    if (srcOf(S) || S.scene) picture(S, 0, 0, TW, TH, art, 'blur(10px) brightness(0.5) saturate(0.7)');
    ctx.save(); ctx.translate(760, 560); ctx.rotate(-0.045);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20; ctx.fillStyle = '#F4F0E6'; ctx.fillRect(-640, -470, 1280, 960); ctx.shadowColor = 'transparent';
    ctx.font = font('mono', 52); ctx.fillStyle = '#26221C'; ctx.textBaseline = 'middle'; ctx.fillText(S.title || '', -570, -390, 1140);
    ctx.fillRect(-570, -345, 1140, 6);
    for (let i = 0; i < 3; i++) {   // body text, too small to read: grey rules with black redactions
      const y = -290 + i * 52;
      const w = 1140 * (0.62 + 0.38 * rnd(i + 3)); ctx.fillStyle = 'rgba(38,34,28,0.32)'; ctx.fillRect(-570, y, w, 16);
      if (rnd(i + 11) > 0.55) { ctx.fillStyle = '#121212'; ctx.fillRect(-570 + w * rnd(i + 5) * 0.6, y - 8, 180 + 140 * rnd(i), 32); }
    }
    const ls = lines(S.line), size = fit(ls, 'mono', 200, 1120), y0 = -150;   // the marked line(s), big enough to read in the feed
    ls.forEach((l, k) => { const y = y0 + size * 1.25 * (k + 0.5);
      ctx.font = font('mono', size); ctx.globalAlpha = 0.92; ctx.fillStyle = mark(P); ctx.fillRect(-590, y - size * 0.6, ctx.measureText(plain(l)).width + 40, size * 1.2); ctx.globalAlpha = 1;
      ctx.fillStyle = P.neutral ? '#FFFFFF' : P.fg; ctx.fillText(plain(l), -570, y + size * 0.04); });
    for (let i = 0, y = y0 + size * 1.25 * ls.length + 50; y < 440; i++, y += 52) { ctx.fillStyle = 'rgba(38,34,28,0.32)'; ctx.fillRect(-570, y, 1140 * (0.5 + 0.45 * rnd(i + 21)), 16); }
    ctx.restore();
    if (S.stamp) {   // the stamp: double border and worn ink (deterministic gaps), drawn on its own layer so the gaps show what is under it
      const s = fit([S.stamp], 'sans', 120, 760); ctx.font = font('sans', s);
      const w = ctx.measureText(S.stamp).width + 90, h = s * 1.55, L = new OffscreenCanvas(Math.ceil(w + 20), Math.ceil(h + 20)), c = L.getContext('2d'), col = mark(P);
      c.translate(10, 10); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 14; c.strokeRect(0, 0, w, h); c.lineWidth = 5; c.strokeRect(20, 20, w - 40, h - 40);
      c.font = font('sans', s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(S.stamp, w / 2, h / 2 + 6);
      c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 0.6; for (let i = 0; i < 160; i++) c.fillRect(rnd(i) * w, rnd(i + 400) * h, 3 + 7 * rnd(i + 900), 3 + 5 * rnd(i + 77));
      ctx.save(); ctx.translate(1240, 790); ctx.rotate(-0.16); ctx.globalAlpha = 0.95; ctx.drawImage(L, -w / 2 - 10, -h / 2 - 10); ctx.restore();
    }
  },
  // rocket: a chart line that runs flat, then leaves through the top of the frame: a jump the eye can measure before
  // reading a word. "points" are real values in order; the last one is drawn off the frame. { points, big, sub, start, end }
  rocket(S, P) {
    ctx.fillStyle = P.deep; ctx.fillRect(0, 0, TW, TH);
    const g = ctx.createRadialGradient(1300, 120, 50, 1300, 120, 1100); g.addColorStop(0, P.bg + '66'); g.addColorStop(1, P.bg + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 3; for (let x = 120; x < TW; x += 160) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, TH); ctx.stroke(); } for (let y = 60; y < TH; y += 160) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(TW, y); ctx.stroke(); }
    const v = S.points || [1, 1, 9], lo = Math.min(...v), hi = Math.max(...v), base = 900, top = -160;   // the highest value sits above the frame
    const pts = v.map((p, i) => [140 + (i / (v.length - 1)) * 1380, base + (top - base) * (p - lo) / (hi - lo || 1)]);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.shadowColor = P.neutral ? P.accent : P.bg; ctx.shadowBlur = 60; ctx.strokeStyle = mark(P); ctx.lineWidth = 46; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 12; ctx.stroke(); ctx.restore();
    const [sx, sy] = pts[0]; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    if (S.start) chip(S.start, sx - 10, sy - 100, 64, '#FFFFFF', '#111111');
    if (S.end) { const [ax, ay] = pts[pts.length - 2], k = (60 - ay) / (pts[pts.length - 1][1] - ay), ex = ax + (pts[pts.length - 1][0] - ax) * k; chip(S.end, ex - 60, 78, 70, mark(P), P.neutral ? '#FFFFFF' : P.fg, 'sans', 'right'); }
    const ls = lines(S.big), size = fit(ls, 'cond', 420, 760), y1 = type(ls, 110, 150, size, { color: '#FFFFFF', hi: P.accent, shadow: 40 });
    if (S.sub) chip(S.sub, 110, y1 + 40, 64, '#FFFFFF', '#111111');
  },
  // hotspot: a map (or aerial photo) gone dark, with one place glowing in the palette colour: "it's happening HERE".
  // { scene|photo|image, spot: [x, y], r, label, big }
  hotspot(S, P, art) {
    ctx.fillStyle = '#05070B'; ctx.fillRect(0, 0, TW, TH);
    picture(S, 0, 0, TW, TH, art, 'saturate(0.8) contrast(1.1)');
    const [x, y] = S.spot || [1200, 540], r = S.r || 60, col = mark(P);
    const dark = ctx.createRadialGradient(x, y, r * 2.2, x, y, r * 11); dark.addColorStop(0, 'rgba(0,0,0,0)'); dark.addColorStop(1, 'rgba(0,0,0,0.82)'); ctx.fillStyle = dark; ctx.fillRect(0, 0, TW, TH);   // a spotlight: the rest of the map falls away
    shade(0, 0, TW * 0.55, 0, [[0, 'rgba(0,0,0,0.7)'], [1, 'rgba(0,0,0,0)']]);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5); g.addColorStop(0, col + 'CC'); g.addColorStop(0.35, col + '55'); g.addColorStop(1, col + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
    [[2.6, 0.35, 6], [1.8, 0.7, 10], [1.15, 1, 14]].forEach(([k, a, w]) => { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.stroke(); });
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    if (S.label) chip(S.label, x, y - r * 2.6 - 70, 60, col, P.neutral ? '#FFFFFF' : P.fg, 'sans', 'center');
    const ls = lines(S.big), size = fit(ls, 'cond', 270, 760); type(ls, 90, 90, size, { color: '#FFFFFF', hi: P.accent, shadow: 36 });
  },
  // headline: a front page of our own design (masthead = our channel name, never a real outlet's): a giant serif headline
  // over a newsprint photo. "News" framing signals a real event. { photo|image|scene, big, masthead, dateline }
  headline(S, P, art) {
    ctx.fillStyle = '#F2ECDF'; ctx.fillRect(0, 0, TW, TH);
    ctx.font = font('serif', 70); ctx.fillStyle = '#16130F'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(S.masthead || 'PEEL THE STACK', TW / 2, 70);
    ctx.fillRect(60, 120, TW - 120, 6); ctx.fillRect(60, 132, TW - 120, 2);
    if (S.dateline) { ctx.font = font('sans', 30); ctx.fillText(S.dateline, TW / 2, 160); }
    const ls = lines(S.big), size = fit(ls, 'serif', 250, 1800); const y1 = type(ls, TW / 2, 185, size, { face: 'serif', color: '#111111', hi: mark(P), align: 'center', lead: 0.98 });
    const py = y1 + 20, ph = Math.max(220, 1040 - py);
    picture(S, 60, py, 1180, ph, art, 'grayscale(1) contrast(1.35) brightness(1.05) sepia(0.15)');
    ctx.strokeStyle = '#16130F'; ctx.lineWidth = 4; ctx.strokeRect(60, py, 1180, ph);
    for (let i = 0; py + i * 44 < Math.min(880, py + ph); i++) { ctx.fillStyle = 'rgba(22,19,15,0.28)'; ctx.fillRect(1290, py + 10 + i * 44, 280 + 220 * rnd(i + 5), 14); }   // column text; stops above the duration badge
  },
  // split: before | after, the same kind of photo in grey and in full colour, torn apart: a change you see, not read.
  // { before: { photo|image, text, label }, after: { photo|image, text, label } } (or one "photo" for both)
  split(S, P, art) {
    const A = { ...S, ...S.before }, B = { ...S, ...S.after }, tear = (x0) => { ctx.beginPath(); ctx.moveTo(x0 + 30, 0); for (let y = 0; y <= TH; y += 60) ctx.lineTo(x0 + (rnd(y) - 0.5) * 60, y); };
    picture(A, 0, 0, 1020, TH, art, 'grayscale(1) brightness(0.7) contrast(1.1)');   // under the tear too: the colour half covers the rest
    ctx.save(); tear(980); ctx.lineTo(TW, TH); ctx.lineTo(TW, 0); ctx.closePath(); ctx.clip(); picture(B, 940, 0, 980, TH, art, 'saturate(1.3) contrast(1.1)'); ctx.fillStyle = P.bg + '40'; ctx.fillRect(940, 0, 980, TH); ctx.restore();
    ctx.save(); tear(980); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 18; ctx.stroke(); ctx.restore();
    const side = (X, cx, col) => { if (X.label) chip(X.label, cx, 190, 58, '#0B0B0E', '#FFFFFF', 'sans', 'center');
      const s = fit([X.text || ''], 'cond', 300, 680); type([X.text || ''], cx, 520 - s * 0.51, s, { color: col, align: 'center', shadow: 40 }); };
    side(A, 470, '#E8E8E8'); side(B, 1450, P.neutral ? P.accent : '#FFFFFF');
    ctx.save(); ctx.translate(980, 520); ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.fillStyle = mark(P); ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(-40, -22); ctx.lineTo(8, -22); ctx.lineTo(8, -50); ctx.lineTo(54, 0); ctx.lineTo(8, 50); ctx.lineTo(8, 22); ctx.lineTo(-40, 22); ctx.closePath(); ctx.fill(); ctx.restore();
  },
  // closeup: one object so close it fills the frame, and one hollow giant word over it. A single strong object and a
  // single word is the simplest thumbnail that still reads at 168 px. { photo|image|scene, zoom, focus, big (one word) }
  closeup(S, P, art) {
    picture(S, 0, 0, TW, TH, art, 'contrast(1.2) saturate(1.15)'); vignette(0.85);
    const ls = lines(S.big), size = fit(ls, 'cond', 520, 1560);
    type(ls, TW / 2 + 14, 70 + 14, size, { color: mark(P), align: 'center' });   // a solid shadow copy, offset
    type(ls, TW / 2, 70, size, { color: '#FFFFFF', align: 'center', outline: true });
    if (S.sub) chip(S.sub, TW / 2, 70 + size * 1.02 * ls.length + 60, 60, '#FFFFFF', '#111111', 'sans', 'center');
  },
  // cutaway: the "inside the famous object" look (owner, 2026-12-01, after Jared Owen and Animagraffs): a clean, bright
  // 3D render of the object cut open fills the frame, and only its name sits small at the bottom left on a thin colour
  // bar. No big number, no hollow word: the picture is the promise. { image|photo|scene, zoom, focus, big ("|" for two lines), sub }
  cutaway(S, P, art) {
    picture(S, 0, 0, TW, TH, art, 'contrast(1.06) saturate(1.08)');
    shade(0, TH * 0.55, 0, TH, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]);
    const ls = lines(S.big), size = Math.min(170, fit(ls, 'cond', 170, 1100)), h = size * 1.02 * ls.length, y0 = TH - 70 - h - (S.sub ? 70 : 0);
    ctx.fillStyle = mark(P); ctx.fillRect(90, y0 - 34, 180, 14);
    type(ls, 90, y0, size, { color: '#FFFFFF', shadow: 28 });
    if (S.sub) chip(S.sub, 90, y0 + h + 40, 46, '#FFFFFF', '#111111');
  },
  // noir: a cinematic still (a 3D frame or photo) in letterbox with a teal-and-orange grade and a red marker circle on
  // the one detail that matters: the film-trailer look, for the darker stories. { image|photo|scene, circle: [x, y, r], big, sub }
  noir(S, P, art) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, TW, TH);
    picture(S, 0, 120, TW, TH - 240, art, 'contrast(1.2) saturate(0.9) brightness(1.05)');
    ctx.save(); ctx.globalCompositeOperation = 'soft-light'; shade(0, 120, 0, TH - 120, [[0, 'rgba(0,90,110,0.8)'], [1, 'rgba(255,120,40,0.55)']]); ctx.restore();
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, TW, 120); ctx.fillRect(0, TH - 120, TW, 120);
    if (S.circle) { const [x, y, r] = S.circle; ring(x, y, r, mark(P), 16); }
    const ls = lines(S.big), size = fit(ls, 'cond', 230, 980);
    ctx.save(); ctx.letterSpacing = `${Math.round(size * 0.04)}px`; type(ls, 90, 170, size, { color: '#FFFFFF', hi: mark(P), shadow: 40 }); ctx.restore();
    if (S.sub) { ctx.font = font('mono', 46); ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(S.sub, 90, TH - 60); }
  },
  // number: one giant number on one flat colour and a two-word label, like a Swiss poster: nothing else competes.
  // { big: "$29B", sub }
  number(S, P) {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, TW, TH);
    // with a label, the number's top must stay under it (y ~220): a short number ("2¢", "$19B") fitted to the width alone
    // grew to 900 px and covered the label (2026-11-24). Anton's glyphs reach about 0.6 of the size above a line's middle.
    const ls = lines(S.big), wide = fit(ls, 'cond', 900, 1660) / ls.length, size = S.sub ? Math.min(wide, 340 / (ls.length / 2 + 0.1)) : wide;
    if (S.sub) { ctx.font = font('sans', 72); ctx.fillStyle = P.fg; ctx.textBaseline = 'middle'; ctx.fillText(S.sub, 100, 110); ctx.fillRect(100, 160, 260, 10); }
    type(ls, 70, 560 - size * ls.length / 2, size, { color: P.fg, hi: P.accent, lead: 1.0 });
  },
  // question: the subject blurred behind a giant question mark, with the question in two or three words. Curiosity gap:
  // the viewer must click to see the answer, so the video has to give it early. { photo|image|scene, big }
  question(S, P, art) {
    picture(S, 0, 0, TW, TH, art, 'blur(16px) brightness(0.45) saturate(0.8)');
    shade(0, 0, TW, 0, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0.1)']]);
    ctx.save(); ctx.font = font('cond', 1050); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.shadowColor = mark(P); ctx.shadowBlur = 80;
    ctx.fillStyle = mark(P); ctx.fillText('?', 1330, 960); ctx.shadowColor = 'transparent'; ctx.lineWidth = 14; ctx.strokeStyle = '#FFFFFF'; ctx.strokeText('?', 1330, 960); ctx.restore();
    const ls = lines(S.big), size = fit(ls, 'cond', 280, 900), h = size * 1.02 * ls.length;
    type(ls, 90, 540 - h / 2, size, { box: mark(P), boxText: P.neutral ? '#FFFFFF' : P.fg, shadow: 36 });
  },
};
export const THUMB_LAYOUTS = Object.keys(LAYOUTS);
export const isThumbLayout = (name) => Object.hasOwn(LAYOUTS, name);

/** draw spec S (after prepareThumb) on the 16:9 canvas; art.scene(sceneSpec, x, y, w, h, { zoom, focus }) paints a scene */
export function drawThumb(S, art = {}) {
  const P = PALETTES[S.palette]; if (!P) throw new Error(`thumb "${S.layout}": "palette" must be one of ${Object.keys(PALETTES).join(', ')}`);
  const c = ctx.canvas; if (c.width < c.height) throw new Error('thumb layouts are 16:9: long videos only');
  ctx.reset(); ctx.setTransform(c.width / TW, 0, 0, c.height / TH, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  LAYOUTS[S.layout](S, P, art);
  ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.letterSpacing = '0px'; ctx.globalCompositeOperation = 'source-over';
}
