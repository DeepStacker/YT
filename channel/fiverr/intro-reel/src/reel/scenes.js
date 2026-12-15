// The reel's scenes, in order. Each scene draws one full frame on the canvas it is given: draw(c, t) with t the film
// time. Cuts sit on the music's 0.5 s beat grid (music.py, 120 BPM); type and process steps land on spoken words (Wd).
// Every picture is our own: clean plates of our Studio 3D videos (clips.json), the 3D logo, and 2D graphics drawn here.
import { W, H, C, clamp, lerp, prog, E, clip, cover, panel, blurFill, full, backdrop, scrim, flash, text, measure, headline, chip, check, rr, vignette } from './fx.js';
import { LAYERS } from './logo3d.js';

const FRAMES = {};   // clip id -> frame count, filled by setClipFrames (data/clips/index.json)
export const setClipFrames = (index) => { for (const [k, v] of Object.entries(index)) FRAMES[k] = v.frames; };
// a clip played across a shot of length d: real speed when it is long enough, else slowed (never under half speed)
const play = (id, lt, d) => clip(id, lt, clamp(FRAMES[id] / 30 / d, 0.5, 1));

// ---------- the logo build (and the end card's turntable)
const LAND = [0.5, 1.0, 1.5], FALL = 0.36, HOVER = [0.9, 1.75, 2.6];
export function logoState(t) {
  const lift = [], squash = [];
  LAYERS.forEach((_, i) => {
    const t0 = LAND[i] - FALL; let y;
    if (t < t0) y = HOVER[i] + 0.06 * Math.sin(t * 2.2 + i);
    else if (t < LAND[i]) { const k = (t - t0) / FALL; y = (HOVER[i] + 0.06 * Math.sin(t0 * 2.2 + i)) * (1 - k * k); }
    else { const s = t - LAND[i]; y = 0.07 * Math.exp(-s * 9) * Math.abs(Math.sin(s * 16)); }
    const s = t - LAND[i]; lift.push(y); squash.push(s >= 0 ? 1 - 0.09 * Math.exp(-s * 14) * Math.cos(s * 22) : 1);
  });
  const settle = E.inOut(prog(t, 0.75, 1.2));   // the camera follows the stack down once the middle layer has landed
  return { lift, squash, peel: 0.85 * E.back(prog(t, 1.65, 0.75)), yaw: lerp(-0.55, 0, E.out3(prog(t, 0, 2.3))), pitch: 0.56, dist: lerp(15.5, 11.2, settle), target: lerp(1.75, 0.63, settle) };
}

function wordmark(c, t, cx, y, { size = 132, sub = 44, resolve = [0, 1.9], align = 'center' } = {}) {
  const k = E.out3(prog(t, resolve[0], resolve[1]));   // crisp from frame 0 (Fiverr's thumbnail), the tracking tightens as the stack lands
  text(c, 'PEEL THE STACK', cx, y, { font: 'anton', size, align, ls: lerp(16, 4, k), alpha: lerp(0.9, 1, k), shadow: 0.5 });
  const sk = E.out3(prog(t, resolve[0] + 1.6, 0.6)), sx = align === 'center' ? cx : cx;
  const sw = 255; text(c, 'STUDIO', align === 'center' ? cx : sx, y + sub * 1.75, { font: 'inter', size: sub, align, ls: lerp(40, 22, sk), color: C.yellow, alpha: lerp(0.85, 1, sk), shadow: 0.4 });
  if (align === 'center') {   // hairlines either side of STUDIO, drawn out as it resolves
    c.save(); c.strokeStyle = 'rgba(255,210,63,0.7)'; c.lineWidth = 3; const ly = y + sub * 1.75 - sub * 0.36, L = 150 * sk;
    c.beginPath(); c.moveTo(cx - sw / 2 - 30, ly); c.lineTo(cx - sw / 2 - 30 - L, ly); c.moveTo(cx + sw / 2 + 30, ly); c.lineTo(cx + sw / 2 + 30 + L, ly); c.stroke(); c.restore();
  }
  // a light sweep across the name as it resolves
  const sw2 = prog(t, resolve[0] + 1.75, 0.7);
  if (sw2 > 0 && sw2 < 1) { c.save(); c.globalCompositeOperation = 'lighter'; const x = lerp(cx - 700, cx + 700, sw2), g = c.createLinearGradient(x - 120, 0, x + 120, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(cx - 720, y - size, 1440, size * 1.3); c.restore(); }
}

// ---------- 2D graphics drawn live for the "motion graphics" and "charts" tiles
function motionTile(c, t, x, y, w, h) {
  c.save(); rr(c, x, y, w, h, 24); c.clip();
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#13204A'); g.addColorStop(1, '#0A1230'); c.fillStyle = g; c.fillRect(x, y, w, h);
  const cx = x + w * 0.27, cy = y + h * 0.53;
  [[C.blue, 120, 0.9], [C.green, 92, -1.3], [C.yellow, 64, 2.0]].forEach(([col, r, sp], i) => {   // three arcs spinning at their own speeds
    c.beginPath(); c.arc(cx, cy, r, t * sp + i, t * sp + i + Math.PI * (1.1 + 0.4 * Math.sin(t * 1.7 + i))); c.lineWidth = 16; c.lineCap = 'round'; c.strokeStyle = col; c.stroke();
  });
  [[C.yellow, 0], [C.green, 0.22], [C.blue, 0.44]].forEach(([col, ph], i) => {   // pills stretching in a loop
    const k = 0.5 + 0.5 * Math.sin((t - ph) * 3.1), bx = x + w * 0.5, by = y + h * (0.3 + i * 0.2), bw = lerp(110, w * 0.42, E.inOut(k));
    rr(c, bx, by, bw, 34, 17); c.fillStyle = col; c.fill();
    c.beginPath(); c.arc(bx + bw + 40, by + 17, 12 + 4 * Math.sin(t * 5 + i), 0, 7); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fill();
  });
  c.restore();
}
const BARS = [0.42, 0.58, 0.5, 0.74, 0.66, 0.9];
function chartTile(c, t, at, x, y, w, h) {
  c.save(); rr(c, x, y, w, h, 24); c.clip(); c.fillStyle = '#F4F6FB'; c.fillRect(x, y, w, h);
  const px = x + 70, py = y + h - 60, pw = w - 130, ph = h - 130;
  c.strokeStyle = 'rgba(11,16,32,0.12)'; c.lineWidth = 2; for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(px, py - (ph * k) / 4); c.lineTo(px + pw, py - (ph * k) / 4); c.stroke(); }
  const bw = pw / BARS.length;
  BARS.forEach((v, i) => {
    const k = E.out3(prog(t, at + 0.1 + i * 0.07, 0.55)), bh = ph * v * k;
    rr(c, px + i * bw + bw * 0.2, py - bh, bw * 0.6, bh, [10, 10, 0, 0]); c.fillStyle = i === BARS.length - 1 ? C.yellow : C.blue; c.fill();
  });
  const lk = E.inOut(prog(t, at + 0.35, 1.0)), pts = BARS.map((v, i) => [px + i * bw + bw / 2, py - ph * (v * 0.75 + 0.12)]);   // a trend line drawing across
  c.beginPath(); pts.forEach(([X, Y], i) => (i ? c.lineTo(X, Y) : c.moveTo(X, Y))); c.lineWidth = 6; c.strokeStyle = C.green; c.lineJoin = 'round';
  c.setLineDash([2000, 2000]); c.lineDashOffset = 2000 - 2000 * lk * 0.62; c.stroke(); c.setLineDash([]);
  c.restore();
}

// ---------- process steps (how it works)
const STEPS = ['SCRIPT', 'VOICE', 'ANIMATION', 'CAPTIONS', 'DELIVERY'];
function rail(c, t, at, active, times) {
  const x0 = 760, x1 = 1790, y = 150, step = (x1 - x0) / 4;
  c.save(); c.lineWidth = 4; c.strokeStyle = 'rgba(169,184,221,0.25)'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
  const fillTo = active < 0 ? 0 : Math.max(0, active - 1 + E.inOut(prog(t, times[active], 0.4)));   // the rail fills up to the active step
  c.strokeStyle = C.yellow; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + step * fillTo, y); c.stroke(); c.restore();
  STEPS.forEach((s, i) => {
    const k = E.back(prog(t, at + i * 0.12, 0.4)); if (k <= 0) return;
    const x = x0 + step * i, on = i === active, done = i < active, r = on ? 34 : 28;
    c.save(); c.translate(x, y); c.scale(k, k);
    if (on) { c.shadowColor = 'rgba(255,210,63,0.6)'; c.shadowBlur = 30; }
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = on ? C.yellow : done ? C.green : '#16234A'; c.fill(); c.shadowBlur = 0;
    if (!on && !done) { c.lineWidth = 3; c.strokeStyle = 'rgba(169,184,221,0.45)'; c.stroke(); }
    c.restore();
    if (done) check(c, x, y, 28, { k: prog(t, times[i + 1], 0.35) });
    else text(c, String(i + 1), x, y + 2, { font: 'inter', size: 28, align: 'center', base: 'middle', color: on ? C.ink : C.white, shadow: 0, alpha: k });
    text(c, s, x, y + 66, { font: 'inter', size: 20, align: 'center', ls: 3, color: on ? C.yellow : done ? C.white : C.mist, alpha: k * (on || done ? 1 : 0.7), shadow: 0 });
  });
}
function sideColumn(c, t, at, n, title, bullets) {   // the right-hand column: step number, title and its points
  const x = 1330, k = E.out3(prog(t, at, 0.45));
  text(c, `STEP ${n}`, x, 380, { font: 'inter', size: 24, ls: 6, color: C.yellow, alpha: k, shadow: 0 });
  headline(c, t, at + 0.05, [title], { x, y: 470, size: 92, ls: 1 });
  bullets.forEach((b, i) => {
    const kb = E.out3(prog(t, at + 0.35 + i * 0.22, 0.4)); if (kb <= 0) return;
    check(c, x + 20, 560 + i * 74, 18, { k: kb }); text(c, b, x + 56, 570 + i * 74, { font: 'inter', size: 30, ls: 1, alpha: kb, shadow: 0.3 });
  });
}
function stepEnvelope(t, a, b) {   // slide in from the right at a, out to the left at b
  const ki = E.out3(prog(t, a, 0.45)), ko = E.in2(prog(t, b - 0.3, 0.3));
  return { alpha: ki * (1 - ko), dx: (1 - ki) * 120 - ko * 120 };
}
const SCRIPT_LINES = ['HOOK  the most surprising true moment, first', 'BEAT 2  a bigger surprise, question still open', 'HOW IT WORKS  shown step by step, on screen', 'PAYOFF  the answer, then one last question'];
function scriptStep(c, t, a, factAt) {
  const x = 150, y = 300, w = 1080, h = 560;
  c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 50; c.shadowOffsetY = 20; rr(c, x, y, w, h, 22); c.fillStyle = '#F7F8FC'; c.fill(); c.restore();
  rr(c, x, y, w, 64, [22, 22, 0, 0]); c.fillStyle = '#E6EAF4'; c.fill();
  ['#FF6B5E', '#FFC23F', '#3FA45B'].forEach((col, i) => { c.beginPath(); c.arc(x + 36 + i * 30, y + 32, 9, 0, 7); c.fillStyle = col; c.fill(); });
  text(c, 'script.json', x + 140, y + 42, { font: 'inter', size: 24, color: '#5A6684', shadow: 0, ls: 1 });
  SCRIPT_LINES.forEach((ln, i) => {   // typed in, one line after another
    const k = prog(t, a + 0.15 + i * 0.32, 0.45), n = Math.round(ln.length * k), [tag, ...rest] = ln.split('  '), ly = y + 140 + i * 82;
    if (n <= 0) return;
    const shown = ln.slice(0, n), tagShown = shown.slice(0, tag.length), restShown = shown.slice(tag.length + 2), rx = x + 96 + measure(c, tag, 'inter', 28, 2) + 26;
    text(c, `${i + 1}`, x + 50, ly, { font: 'inter', size: 26, color: '#9AA5C0', shadow: 0 });
    text(c, tagShown, x + 96, ly, { font: 'inter', size: 28, color: C.blue, shadow: 0, ls: 2 });
    text(c, restShown, rx, ly, { font: 'inter', size: 28, color: C.ink, shadow: 0 });
    if (k < 1) { c.fillStyle = C.ink; c.fillRect((restShown ? rx + measure(c, restShown, 'inter', 28) : x + 96 + measure(c, tagShown, 'inter', 28, 2)) + 6, ly - 26, 4, 32); }
  });
  text(c, 'SOURCES', x + 96, y + 500, { font: 'inter', size: 22, ls: 4, color: '#5A6684', shadow: 0, alpha: prog(t, a + 1.4, 0.3) });
  [0, 1].forEach((i) => { const k = E.out3(prog(t, factAt + i * 0.12, 0.35)); rr(c, x + 300 + i * 230, y + 482, 170 * k, 24, 12); c.fillStyle = '#D5DBEA'; c.fill(); check(c, x + 280 + i * 230, y + 494, 14, { k: prog(t, factAt + 0.2 + i * 0.12, 0.3) }); });
  const s = prog(t, factAt, 0.35); if (s > 0) {   // the stamp lands on "fact-check", in the card's empty corner
    c.save(); c.translate(x + w - 215, y + 470); c.rotate(-0.16); const sc = lerp(1.8, 1, E.out5(s)); c.scale(sc, sc); c.globalAlpha = clamp(s * 2);
    rr(c, -190, -50, 380, 100, 14); c.lineWidth = 7; c.strokeStyle = C.green; c.stroke(); text(c, 'FACT-CHECKED', 0, 14, { font: 'anton', size: 54, align: 'center', color: C.green, shadow: 0, ls: 2 }); c.restore();
  }
}
function voiceStep(c, t, a, env, words) {
  const x0 = 150, x1 = 1230, cy = 560, n = 88, gap = (x1 - x0) / n, span = 3.2;   // the real loudness of this narration, scrolling past a playhead
  chip(c, 'AI VOICEOVER', x0, 340, { size: 24, fill: C.yellow, color: C.ink, edge: null, dot: C.ink });
  const kHear = prog(t, words.like, 0.35); text(c, 'you are hearing it now', x0 + 290, 349, { font: 'inter', size: 26, color: C.mist, alpha: kHear, shadow: 0, ls: 1 });
  for (let i = 0; i < n; i++) {
    const tt = t + (i - n / 2) * (span / n), v = env.v[Math.round(tt * env.rate)] ?? 0, past = tt <= t;
    const hgt = 10 + Math.pow(v, 0.7) * 230 * clamp(prog(t, a, 0.4) * 1.5);
    rr(c, x0 + i * gap, cy - hgt / 2, gap * 0.55, hgt, gap * 0.27); c.fillStyle = past ? C.yellow : 'rgba(169,184,221,0.45)'; c.fill();
  }
  c.fillStyle = C.white; c.fillRect((x0 + x1) / 2 - 1, cy - 160, 3, 320);
  [['ENGLISH', words.english], ['HINDI  हिन्दी', words.hindi]].forEach(([s, at], i) => {
    const on = t >= at - 0.05;
    chip(c, s, x0 + i * 300, 790, { size: 30, fill: on ? C.green : 'rgba(22,35,74,0.9)', edge: on ? null : 'rgba(169,184,221,0.4)', color: on ? C.white : C.mist });
  });
}
function animStep(c, t, a) {
  const x = 150, y = 290, w = 880, h = 495;
  panel(c, play('cab-repeater', t - a, 2.4), x, y, w, h, { r: 16 });
  text(c, '● PREVIEW', x + 24, y + 44, { font: 'inter', size: 20, ls: 3, color: C.white, shadow: 0.6 });
  const tx = x, ty = y + h + 26, tw = w + 200, lanes = [['3D', C.blue], ['TYPE', C.yellow], ['SOUND', C.green]];
  lanes.forEach(([n, col], i) => {
    const ly = ty + i * 34; text(c, n, tx, ly + 22, { font: 'inter', size: 18, ls: 2, color: C.mist, shadow: 0 });
    [[0.0, 0.34], [0.38, 0.62], [0.66, 1.0]].forEach(([u0, u1], j) => { const k = E.out3(prog(t, a + 0.1 + (i * 3 + j) * 0.05, 0.3)); rr(c, tx + 100 + u0 * (tw - 100), ly + 4, (u1 - u0) * (tw - 100) * k - 6, 24, 6); c.fillStyle = col; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1; });
  });
  const ph = tx + 100 + (tw - 100) * clamp((t - a) / 2.2); c.fillStyle = C.white; c.fillRect(ph, ty - 8, 3, 118);
  for (let k = 0; k < 6; k++) { const kx = tx + 100 + (tw - 100) * (0.08 + k * 0.17); if (kx < ph) { c.save(); c.translate(kx, ty - 16); c.rotate(Math.PI / 4); c.fillStyle = C.yellow; c.fillRect(-7, -7, 14, 14); c.restore(); } }
}
const CAP_DEMO = ['EVERY', 'WORD', 'ON', 'TIME'];
function captionStep(c, t, a) {
  const pw = 340, ph = 604, px = 220, py = 290;
  panel(c, play('tun-cars', t - a, 1.9), px, py, pw, ph, { r: 30 });
  const i = clamp(Math.floor((t - a - 0.15) / 0.38), 0, 3), w2 = CAP_DEMO[i], k = E.back(prog(t, a + 0.15 + i * 0.38, 0.18));
  if (t > a + 0.15) { c.save(); c.translate(px + pw / 2, py + ph * 0.7); c.scale(k, k); c.font = '900 64px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#0B0B0E'; c.strokeText(w2, 0, 0); c.fillStyle = i === 1 ? C.yellow : C.white; c.fillText(w2, 0, 0); c.restore(); }
  const fx = 640, fy = 330, fw = 560, fh = 420;   // the .srt file that comes with it
  c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 40; c.shadowOffsetY = 16; rr(c, fx, fy, fw, fh, 18); c.fillStyle = '#0B1228'; c.fill(); c.restore();
  rr(c, fx, fy, fw, fh, 18); c.lineWidth = 2; c.strokeStyle = 'rgba(169,184,221,0.3)'; c.stroke();
  text(c, 'captions.srt', fx + 30, fy + 50, { font: 'inter', size: 24, color: C.mist, shadow: 0, ls: 1 });
  const cues = [['1', '00:00:01,600 --> 00:00:02,970', 'Peel the Stack Studio.'], ['2', '00:00:03,580 --> 00:00:06,360', 'We make videos that show...']];
  cues.forEach(([n, tc, s], j) => { const k = prog(t, a + 0.25 + j * 0.35, 0.3); const yy = fy + 110 + j * 140;
    text(c, n, fx + 30, yy, { font: 'mono', size: 26, color: C.yellow, alpha: k, shadow: 0 }); text(c, tc, fx + 30, yy + 38, { font: 'mono', size: 22, color: C.mist, alpha: k, shadow: 0 }); text(c, s, fx + 30, yy + 76, { font: 'inter', size: 26, color: C.white, alpha: k, shadow: 0 }); });
}
const SHEET_IDS = ['lib-face', 'tun-cutter', 'cab-section', 'lib-tower', 'tun-river', 'cab-three', 'lib-rivets', 'tun-burst', 'cab-seabed', 'lib-worker', 'tun-cars', 'cab-armour', 'lib-statue', 'tun-swim', 'cab-globe', 'lib-arms', 'tun-screw', 'cab-fibers'];
function deliveryStep(c, t, a) {
  const x = 150, y = 300, cols = 6, tw = 168, th = 95, g = 14;
  SHEET_IDS.forEach((id, i) => {
    const cx = x + (i % cols) * (tw + g), cy = y + Math.floor(i / cols) * (th + g), k = E.out3(prog(t, a + i * 0.02, 0.3));
    c.save(); c.globalAlpha = k; rr(c, cx, cy, tw, th, 8); c.save(); c.clip(); cover(c, clip(id, 0.5), cx, cy, tw, th); c.restore(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.15)'; c.stroke(); c.restore();
    check(c, cx + tw - 18, cy + 18, 14, { k: prog(t, a + 0.25 + i * 0.055, 0.25) });
  });
  const sk = prog(t, a + 1.35, 0.35);   // then the files that are delivered
  if (sk > 0) {
    const fx = x, fy = 650, k = E.out3(sk);
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 40);
    [['MP4', 'the finished video', C.blue], ['SRT', 'caption file', C.green]].forEach(([ext, s, col], i) => {
      const bx = fx + i * 540; c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 36; c.shadowOffsetY = 14; rr(c, bx, fy, 510, 150, 18); c.fillStyle = '#F7F8FC'; c.fill(); c.restore();
      rr(c, bx + 24, fy + 25, 100, 100, 14); c.fillStyle = col; c.fill(); text(c, ext, bx + 74, fy + 88, { font: 'anton', size: 40, align: 'center', shadow: 0 });
      text(c, s, bx + 150, fy + 88, { font: 'inter', size: 30, color: C.ink, shadow: 0 });
    });
    c.restore();
  }
}

// ---------- the scene list
export function makeScenes({ logo, Wd, env }) {
  const w = (word, line) => Wd(word, line);
  const drawLogo = (c, st, cx, cy, size) => { const im = logo.render(st); c.drawImage(im, cx - size / 2, cy - size / 2, size, size); };
  const P = { how: w('how', 1) - 0.12, process: 21.45 };
  const steps = [w('write', 8) - 0.1, w('clear', 9) - 0.15, w('animate', 10) - 0.15, w('add', 11) - 0.1, w('check', 12) - 0.15, 36.5];
  const words = { like: w('like', 9), english: w('English', 9), hindi: w('Hindi', 9), ready: w('ready', 13), full: w('full', 13), rights: w('rights', 13) };
  const tiles = [w('3D', 6) - 0.05, w('motion', 6) - 0.05, w('charts', 6) - 0.05, w('maps', 6) - 0.05];
  const hdrHow = (c, t) => { scrim(c, 0.8); headline(c, t, P.how, ['HOW THINGS', '*REALLY WORK'], { x: 130, y: 770, size: 122, out: 6.75 }); };

  const S = [
    { id: 'logo', at: 0, note: 'the 3D logo builds: three layers drop and stack, the corner peels, the name resolves', draw(c, t) {
      backdrop(c, t, { gx: 0.5, gy: 0.35 });
      drawLogo(c, logoState(t), W / 2, 385, 760);
      wordmark(c, t, W / 2, 800);
    } },
    { id: 'globe', at: 3.45, note: 'cables globe (undersea-cables), revealed by the peel', draw(c, t) {
      const lt = t - 3.45; full(c, play('cab-globe', lt, 2.05), { zoom: lerp(1.04, 1.14, lt / 2.05) }); vignette(c, 0.5); hdrHow(c, t);
    } },
    { id: 'face', at: 5.5, note: 'Statue of Liberty face (liberty Short), 9:16 panel on its own blurred fill', draw(c, t) {
      const lt = t - 5.5, im = play('lib-face', lt, 1.5); blurFill(c, im, { dark: 0.45 });
      panel(c, im, 1250, 70 + (1 - E.out3(prog(lt, 0, 0.4))) * 60, 484, 860, { zoom: lerp(1.0, 1.06, lt / 1.5) }); hdrHow(c, t); flash(c, t, 5.5);
    } },
    { id: 'shorts', at: 7.0, note: 'FACELESS SHORTS: two 9:16 phones (liberty skin and statue, tunnel flood and swim)', draw(c, t) {
      const lt = t - 7.0, swap = lt >= 1.0, a = swap ? play('lib-statue', lt - 1, 1) : play('lib-rivets', lt, 1), b = swap ? play('tun-swim', lt - 1, 1) : play('tun-dig', lt, 1);
      blurFill(c, a, { dark: 0.62 });
      const k1 = E.out5(prog(lt, 0, 0.5)), k2 = E.out5(prog(lt, 0.12, 0.5));
      c.save(); c.translate(1010 + 200, 120 + 355 + (1 - k1) * 700); c.rotate(-0.035); panel(c, a, -200, -355, 400, 711, { r: 34 }); c.restore();
      c.save(); c.translate(1440 + 200, 160 + 355 + (1 - k2) * 700); c.rotate(0.035); panel(c, b, -200, -355, 400, 711, { r: 34 }); c.restore();
      headline(c, t, 6.95, ['FACELESS', '*SHORTS'], { x: 130, y: 430, size: 190, lh: 0.98 });
      text(c, 'FOR YOUR CHANNEL  ·  9:16', 136, 690, { font: 'inter', size: 32, ls: 7, color: C.mist, alpha: E.out3(prog(t, 7.45, 0.4)) });
      flash(c, t, 8.0, 0.18);
    } },
    { id: 'explain', at: 9.0, note: '30-60 SEC EXPLAINERS: three 9:16 panels (tunnel, liberty, tunnel)', draw(c, t) {
      const lt = t - 9.0, ids = ['tun-river', 'lib-tower', 'tun-cars'];
      blurFill(c, play('lib-tower', lt, 2.5), { dark: 0.66 });
      ids.forEach((id, i) => { const k = E.out5(prog(lt, i * 0.09, 0.5)); panel(c, play(id, lt, 2.5), 291 + i * 458, 190 + (1 - k) * 760, 422, 730, { r: 28 }); });
      headline(c, t, 9.0, ['30–60 SEC *EXPLAINERS'], { x: W / 2, y: 140, size: 100, align: 'center' });
      flash(c, t, 9.0);
    } },
    { id: 'product', at: 11.5, note: 'PRODUCT VIDEOS: cable cross-section (undersea-cables)', draw(c, t) {
      const lt = t - 11.5; full(c, play('cab-section', lt, 1.5), { zoom: lerp(1.0, 1.07, lt / 1.5) }); vignette(c, 0.45); scrim(c, 0.85);
      headline(c, t, 11.5, ['*PRODUCT VIDEOS'], { x: 130, y: 880, size: 150 }); flash(c, t, 11.5);
    } },
    { id: 'engine', at: 13.0, note: 'OUR OWN ENGINE: tunnel cutter head, then the statue iron arms, as panels; viewfinder marks', draw(c, t) {
      const lt = t - 13.0;
      const first = lt < 1.5, im = first ? play('tun-cutter', lt, 1.5) : play('lib-arms', lt - 1.5, 1.5);   // the tunnel machine's cutter head, then the statue's iron frame
      blurFill(c, im, { dark: 0.5 }); panel(c, im, 1250, 70, 484, 860, { zoom: lerp(1.0, 1.05, (lt - (first ? 0 : 1.5)) / 1.5) });
      scrim(c, 0.85);
      c.save(); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 4; const m = 60, L = 60;   // viewfinder corners
      [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, sx, sy]) => { c.beginPath(); c.moveTo(x, y + sy * L); c.lineTo(x, y); c.lineTo(x + sx * L, y); c.stroke(); }); c.restore();
      const f = Math.floor(t * 30), tc = `00:00:${String(Math.floor(t)).padStart(2, '0')}:${String(f % 30).padStart(2, '0')}`;
      text(c, `● ${tc}   30 FPS   1920×1080`, 100, 112, { font: 'mono', size: 28, color: C.white, shadow: 0.7 });
      headline(c, t, w('Everything', 5) - 0.1, ['BUILT IN OUR', '*OWN ENGINE'], { x: 130, y: 770, size: 122 });
      flash(c, t, 13.0); flash(c, t, 14.5);
    } },
    { id: 'grid', at: 16.0, note: '3D SCENES / MOTION GRAPHICS / CHARTS / MAPS tiles, each on its word', draw(c, t) {
      backdrop(c, t);
      const x0 = 110, tw = 840, th = 405, g = 20, y0 = 75;
      const cell = (i) => [x0 + (i % 2) * (tw + g), y0 + Math.floor(i / 2) * (th + g)];
      const labels = ['3D SCENES', 'MOTION GRAPHICS', 'CHARTS', 'MAPS'];
      [0, 1, 2, 3].forEach((i) => {   // the empty slots wait as faint outlines, so the frame reads as a layout filling up
        const [x, y] = cell(i), k = E.out3(prog(t, 16.0 + i * 0.06, 0.4)) * (1 - prog(t, tiles[i], 0.3));
        if (k > 0) { c.save(); c.globalAlpha = k; rr(c, x, y, tw, th, 24); c.setLineDash([14, 12]); c.lineWidth = 2; c.strokeStyle = 'rgba(169,184,221,0.35)'; c.stroke(); c.restore(); }
      });
      tiles.forEach((at, i) => {
        const k = E.out5(prog(t, at, 0.45)); if (k <= 0) return; const [x, y] = cell(i);
        c.save(); c.globalAlpha = clamp(k * 1.5); c.translate(x + tw / 2, y + th / 2); const s = lerp(0.86, 1, k); c.scale(s, s); c.translate(-tw / 2, -th / 2);
        if (i === 0) panel(c, play('cab-three', t - at, 3.8), 0, 0, tw, th, { r: 24 });
        else if (i === 1) motionTile(c, t, 0, 0, tw, th);
        else if (i === 2) chartTile(c, t, at, 0, 0, tw, th);
        else panel(c, play('cab-globe', t - at + 1.2, 1.8), 0, 0, tw, th, { r: 24, zoom: 1.25, ay: 0.4 });
        chip(c, labels[i], 24, 44, { size: 22, fill: i === 2 ? C.ink : 'rgba(11,16,32,0.8)' });
        c.restore();
      });
    } },
    { id: 'burst', at: 20.0, note: 'three fast cuts on the beat: liberty skin rips, tunnel floods, glowing fibres', draw(c, t) {
      const lt = t - 20.0, i = Math.min(2, Math.floor(lt / 0.5)), st = lt - i * 0.5, punch = lerp(1.1, 1.0, E.out3(clamp(st / 0.5)));
      if (i < 2) { const im = play(i === 0 ? 'lib-rip' : 'tun-burst', st, 0.5); blurFill(c, im, { dark: 0.45 }); c.save(); c.translate(W / 2, H / 2); c.scale(punch, punch); panel(c, im, -270, -480, 540, 960, { r: 30 }); c.restore(); }
      else { full(c, play('cab-fibers', st, 0.9), { zoom: punch * 1.05 }); vignette(c, 0.5); }
      flash(c, t, 20.0 + i * 0.5, 0.3);
    } },
    { id: 'process', at: P.process, note: 'how it works: script, voice, animation, captions, delivery, each on its words', draw(c, t) {
      backdrop(c, t, { gx: 0.3, gy: 0.4 });
      headline(c, t, w('Here', 7) - 0.1, ['HOW IT *WORKS'], { x: 130, y: 182, size: 96 });
      const active = steps.findLastIndex((s, i) => i < 5 && t >= s);
      rail(c, t, P.process + 0.2, active, steps);
      headline(c, t, P.process + 0.45, ['FROM YOUR IDEA', 'TO A *FINISHED VIDEO'], { x: W / 2, y: 560, size: 112, align: 'center', out: steps[0] - 0.4 });
      if (active < 0) return;
      const { alpha, dx } = stepEnvelope(t, steps[active], steps[active + 1]);
      c.save(); c.globalAlpha = alpha; c.translate(dx, 0);
      [() => scriptStep(c, t, steps[0], w('fact', 8)), () => voiceStep(c, t, steps[1], env, words), () => animStep(c, t, steps[2]), () => captionStep(c, t, steps[3]), () => deliveryStep(c, t, steps[4])][active]();
      c.restore();
      const cols = [['WRITTEN FOR YOU', 'FACT-CHECKED', 'YOU APPROVE IT'], ['CLEAR AI VOICEOVER', 'ENGLISH OR HINDI'], ['3D SCENES', '2D MOTION GRAPHICS', 'OUR OWN ENGINE'], ['WORD-TIMED', 'BURNED IN + .SRT FILE'], ['EVERY FRAME CHECKED', 'MP4 + SRT, READY TO POST']][active];
      c.save(); c.globalAlpha = alpha; sideColumn(c, t, steps[active], active + 1, STEPS[active], cols); c.restore();
    } },
    { id: 'finale', at: 36.5, note: 'deliverables wall: a wide video between two Shorts; READY TO POST, FULL USAGE RIGHTS', draw(c, t) {
      const lt = t - 36.5, sw = lt >= 2.5, s = lerp(1, 1.035, lt / 5);
      const mid = sw ? play('cab-seabed', lt - 2.5, 2.5) : play('cab-three', lt, 2.5), L = sw ? play('lib-worker', lt - 2.5, 2.5) : play('lib-torch', lt, 2.5), R = play('tun-screw', lt, 4.85);
      backdrop(c, t, { gx: 0.5, gy: 0.3 });
      c.save(); c.translate(W / 2, 420); c.scale(s, s); c.translate(-W / 2, -420);
      const k = (d) => E.out5(prog(lt, d, 0.55));
      panel(c, L, 150 - (1 - k(0.1)) * 500, 130, 304, 540, { r: 26 });
      panel(c, R, 1466 + (1 - k(0.1)) * 500, 130, 304, 540, { r: 26 });
      panel(c, mid, 486, 130 + (1 - k(0)) * 700, 948, 533, { r: 22 });
      c.restore();
      headline(c, t, 36.55, ['THE FINISHED *VIDEO'], { x: W / 2, y: 800, size: 104, align: 'center', out: words.ready - 0.2 });
      headline(c, t, words.ready - 0.1, ['READY TO *POST'], { x: W / 2, y: 800, size: 104, align: 'center' });
      const bk = E.back(prog(t, words.full - 0.05, 0.4)); if (bk > 0) { c.save(); c.translate(W / 2, 880); c.scale(bk, bk); chip(c, 'FULL USAGE RIGHTS', 0, 0, { size: 30, fill: C.green, edge: null, align: 'center', dot: '#FFFFFF' }); c.restore(); }
      flash(c, t, 39.0, 0.15);
    } },
    { id: 'end', at: 41.35, note: 'end card: 3D logo turntable, name, services, English & Hindi', draw(c, t) {
      backdrop(c, t, { gx: 0.32, gy: 0.45 });
      const lt = t - 41.35, st = logoState(3.0); st.yaw = 0.22 * Math.sin(lt * 0.55) - 0.1; st.lift = st.lift.map((v, i) => v + 0.025 * Math.sin(lt * 1.6 + i)); st.target = 0.63; st.dist = 11.2;
      drawLogo(c, st, 610, 500, 720);
      const k = (d) => E.out3(prog(t, 41.75 + d, 0.5)), x = 1010;
      headline(c, t, 41.75, ['PEEL THE STACK'], { x, y: 430, size: 128, ls: 3 });
      text(c, 'STUDIO', x + 4, 510, { font: 'inter', size: 46, ls: 24, color: C.yellow, alpha: k(0.35) });
      c.save(); c.strokeStyle = 'rgba(169,184,221,0.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 565); c.lineTo(x + 720 * k(0.55), 565); c.stroke(); c.restore();
      text(c, 'Shorts · Explainers · 3D product videos', x, 640, { font: 'inter', size: 40, color: C.white, alpha: k(0.7), shadow: 0.3 });
      chip(c, 'ENGLISH & HINDI', x, 725, { size: 26, fill: 'rgba(255,210,63,0.12)', edge: 'rgba(255,210,63,0.75)', color: C.yellow, alpha: k(0.9), ls: 4 });
    } },
  ];
  // transitions: the logo-style peel at the three section changes
  const PEELS = { globe: 0.55, process: 0.55, end: 0.6 };   // scene id -> peel length: the scene before it folds away from its start
  return { scenes: S, peels: PEELS, steps, tiles, words };
}
