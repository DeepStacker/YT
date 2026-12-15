// Agar ek saal monsoon na aaye: a scripted long video (16:9, Hindi). Most shots come from the engine's scene library via the
// "scene" specs in script.json; the scenes below were built for this video (owner's rule: at least two scenes made for
// each video) and stay here until a second video needs one (then they move into the engine's scripted.js / objects.js).
//   rainmap  the real India map (NASA Blue Marble + India's official outline, data/map/ from scripts/mapdata.py):
//            mode dry | drain | green | onset | deficit | dams | pins | route | cities; meter { value, on, label }, pins [{ name, lon, lat, on }],
//            route { from: [lon, lat], to, a, b, on }, drain (dams fade), label, on
//   wind     sea and land in section: the land heats, moist sea air carries clouds inland ({ dry: true }: air without clouds)
//   tap      a kitchen tap that gives nothing (dry), a street queue for the tanker (tanker), a dry borewell (borewell), a village handpump (handpump)
//   field    a kharif field: sow (rice rows grow in rain) | split (rainfed vs irrigated share) | dry (cracked, seed sack unopened) | idle (no work)
//   dam      a reservoir in section, level from -> to (%) on its word; outlets (city, canal, turbine), turbine (+ stop)
//   well     the ground in section: recharge | moisture (wheat on soil moisture) | pump | drop (water table falls) | harvest (roof rain to a recharge pit)
//   ladder   the driest monsoons on record as water columns (% of normal), ending on the imagined zero year; hi: a year to ring
//   people   a 10x10 grid of icons (person | sack | drop), the first `lit` lit one by one from the word
//   godown   a grain warehouse: teaser | drop (one stack in ten disappears) | full (stacks fill, counter) | years (two years of rations)
//   tanks    named reservoirs as tanks draining to about 1 % on the word
//   train    a water train of tank wagons crossing the frame, its route and litres per trip
//   thali    a steel thali: full (dishes arrive) | prices (vegetables and fruit get rising price tags)
//   footage  a free stock clip (Pixabay, found with footage.py search), full frame: { clip: "<name>", query, from, speed,
//            push, focus, label, note, num: { text, on, sub, color, y }, sound: { type, gain } }. The clip is cut into
//            data/broll/<clip>/f00001.jpg + clip.json (not in git; credits in data/footage.json) and drawn frame-exactly
//            through aiclip.js addFootage (never labelled AI). Stock people only illustrate a line, never prove a claim.
// Every scene is a pure function of time (c.lt), draws inside portrait y 170..1250 (the wide frame shows x -576..1656),
// and fills the whole view for its background.
import { ctx, C, VIEW, SCREEN, clamp, lerp, seg, eo, eio, eob, rr, circle, ell, line, rnd, TAU, bigText } from './core/lib.js';
import { buildScripted, SCENES } from './core/scripted.js';
import { tr } from './core/timing.js';
import { text, box, shadowBox, tag, person, countUpText, INK, BLUE, GREEN, RED, WHITE, GREY, CREAM } from './core/money.js';
import { addFootage, aiDraw } from './core/aiclip.js';
import './core/objects.js';

/** the scripted shots, plus a quiet ambience bed under each stock clip (its "sound"), so real pictures are not silent */
export function buildShots(script) {
  const r = buildScripted(script), lines = script.lines.map((l, i) => [i, l.scene]).filter(([, s]) => s);
  r.shots.forEach((sh, n) => { const sc = lines[n]?.[1]; if (sc?.type !== 'footage' || !sc.sound) return;
    const end = n + 1 < r.shots.length ? r.shots[n + 1].at : sh.at + 6;
    r.cues.push({ t: +(sh.at + 0.15).toFixed(3), type: sc.sound.type, dur: +Math.max(1, end - sh.at - 0.3).toFixed(2), gain: sc.sound.gain ?? 0.3 }); });
  return r;
}

// ─────────────────────────────── the map (loaded once, before the first frame) ───────────────────────────────
const MAP = { ready: false };
const PX = 31, PXLON = PX * Math.cos(21.5 * Math.PI / 180), LON0 = 81, LAT0 = 21.5, CX = 540, CY = 700;
const proj = (lon, lat) => [CX + (lon - LON0) * PXLON, CY - (lat - LAT0) * PX];
function offscreen(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')); return cv; }
async function loadMap() {
  const [im, data] = await Promise.all([
    new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('data/map/sat.jpg missing: run scripts/mapdata.py build')); i.src = 'data/map/sat.jpg'; }),
    fetch('data/map/countries.json', { cache: 'no-store' }).then((r) => r.json())]);
  const [lon0, lon1, lat0, lat1] = data.box, [x0, y0] = proj(lon0, lat1), [x1, y1] = proj(lon1, lat0);
  Object.assign(MAP, { im, x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  const W2 = 1400, H2 = Math.round(1400 * im.height / im.width), tint = (filter, over) => offscreen(W2, H2, (g) => { g.filter = filter; g.drawImage(im, 0, 0, W2, H2); g.filter = 'none'; if (over) { g.globalCompositeOperation = 'multiply'; g.fillStyle = over; g.fillRect(0, 0, W2, H2); } });
  MAP.dry = tint('saturate(0.25) sepia(0.7) brightness(1.08) contrast(1.05)', '#E0B27A');
  MAP.lush = tint('saturate(1.6) brightness(1.04) hue-rotate(-8deg)');
  MAP.back = offscreen(360, Math.round(360 * im.height / im.width), (g) => { g.filter = 'blur(6px) brightness(0.45)'; g.drawImage(im, 0, 0, 360, Math.round(360 * im.height / im.width)); });
  MAP.india = new Path2D(); MAP.others = [];
  for (const [code, ct] of Object.entries(data.countries)) {
    const path = code === 'IND' ? MAP.india : new Path2D();
    for (const ring of ct.rings) ring.forEach(([lo, la], i) => { const [x, y] = proj(lo, la); i ? path.lineTo(x, y) : path.moveTo(x, y); });
    if (code !== 'IND') MAP.others.push(path);
  }
  MAP.ready = true;
}
/** every stock clip the script shows, registered as a frame sequence before the first frame */
async function loadFootage(script) {
  const clips = [...new Set(script.lines.filter((l) => l.scene?.type === 'footage').map((l) => l.scene.clip))];
  await Promise.all(clips.map(async (id) => {
    const meta = await fetch(`data/broll/${id}/clip.json`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
    if (!meta) throw new Error(`stock clip "${id}" is not cut yet (data/broll/${id}/clip.json)`);
    await addFootage(`stock:${id}`, { dir: `data/broll/${id}`, frames: meta.frames, fps: meta.fps });
  }));
}
const basePreload = window.__preload;
window.__preload = async (script) => { if (basePreload) await basePreload(script); await Promise.all([loadMap(), loadFootage(script)]); };

const CITIES = [[77.21, 28.61], [72.88, 19.08], [88.36, 22.57], [80.27, 13.08], [77.59, 12.97], [78.49, 17.39], [72.57, 23.02], [73.86, 18.52], [75.79, 26.91],
  [80.95, 26.85], [80.33, 26.45], [79.09, 21.15], [75.86, 22.72], [77.41, 23.26], [85.14, 25.59], [73.18, 22.31], [75.86, 30.9], [78.01, 27.18], [73.79, 20.0],
  [82.97, 25.32], [72.83, 21.17], [83.22, 17.69], [76.96, 11.02], [78.12, 9.93], [81.63, 21.25], [85.31, 23.34], [91.74, 26.14], [85.82, 20.3], [76.78, 30.73],
  [74.87, 31.63], [73.02, 26.24], [76.27, 9.93], [76.94, 8.52], [78.03, 30.32], [74.8, 34.08], [76.56, 18.4], [75.91, 17.66], [75.34, 19.88], [70.8, 22.3], [78.18, 26.22]];
// example large dams, approximate positions (the CWC monitors 178 reservoirs; these dots illustrate, they are not the list)
const DAMS = [[76.43, 31.41], [78.48, 30.38], [73.75, 21.83], [76.47, 22.28], [79.31, 16.57], [78.9, 16.09], [83.87, 21.52], [77.8, 11.8], [73.75, 17.4],
  [73.59, 21.25], [75.55, 24.7], [83.01, 24.2], [75.88, 16.33], [76.33, 15.27], [76.97, 9.84], [76.08, 31.97], [75.37, 19.49], [75.46, 25.92], [80.6, 23.9], [81.3, 18.6]];
const topY = (p, y = 290) => (p.kicker ? y + 80 : y);   // a scene label sits below the kicker (overlays draw it at y 262)
const DRY = '#C98A4B', SEA = '#0B2438', SKYD = '#F2D3A2', SKYW = '#BFD9EE', SOIL = '#8C5A33', SOIL2 = '#6E4426', MUD = '#B98A5A';

/** rain streaks inside the current clip: n deterministic drops falling with time */
function rain(t, x0, y0, w, h, n = 160, a = 0.55, col = 'rgba(200,225,255,') {
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const u = (rnd(i) + t * (0.9 + rnd(i + 7) * 0.5)) % 1, x = x0 + rnd(i + 3) * w - u * 40, y = y0 + u * h;
    ctx.strokeStyle = col + (a * (0.5 + rnd(i + 11) * 0.5)).toFixed(2) + ')'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 34); ctx.stroke(); }
}
function mapBase(z = 1, fx = CX, fy = CY) {
  ctx.fillStyle = SEA; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  if (!MAP.ready) { text('MAP LOADING', 540, 700, 60, WHITE); return false; }
  ctx.drawImage(MAP.back, VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy);
  ctx.drawImage(MAP.im, MAP.x, MAP.y, MAP.w, MAP.h);
  return true;
}
function overIndia(img, a) { if (a <= 0) return; ctx.save(); ctx.clip(MAP.india); ctx.globalAlpha = a; ctx.drawImage(img, MAP.x, MAP.y, MAP.w, MAP.h); ctx.restore(); }
function outline(col = 'rgba(255,255,255,0.9)', w = 3.5) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; MAP.others.forEach((p) => ctx.stroke(p)); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(MAP.india); ctx.restore(); }
function pin(x, y, label, k, col = RED, s = 1) {
  if (k <= 0) return; const q = eob(clamp(k)); ctx.save(); ctx.translate(x, y); ctx.scale(q * s, q * s);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-26, -30, -26, -62, 0, -62); ctx.bezierCurveTo(26, -62, 26, -30, 0, 0); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = WHITE; ctx.stroke(); circle(0, -42, 9, WHITE); ctx.restore();
  if (label) { ctx.save(); ctx.globalAlpha = clamp(k * 2); text(label, x + 34 * s, y - 40 * s, 40 * s, WHITE, 'left', 900); ctx.restore(); }
}
/** a meter bar: how much of the normal rain fell */
function meter(m, c) {
  const k = eo(c.k(m.on, 0.9)), v = lerp(100, m.value, k), x = 860, y = 380, w = 420;
  ctx.save(); rr(x - 20, y - 70, w + 40, 190, 26); ctx.fillStyle = 'rgba(10,20,30,0.78)'; ctx.fill();
  text(tr(m.label || ''), x, y - 30, 34, WHITE, 'left', 800, w); rr(x, y + 10, w, 50, 25); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill();
  rr(x, y + 10, Math.max(50, w * v / 100), 50, 25); ctx.fillStyle = v < 90 ? '#F08A3C' : '#5BB8F0'; ctx.fill();
  text(`${Math.round(v)}%`, x + w, y + 92, 46, WHITE, 'right', 900); ctx.restore();
}
const DATES = (d) => (d < 30 ? `${d + 1} जून` : `${d - 29} जुलाई`);
SCENES.rainmap = (p, c) => {
  const lt = c.lt, focus = p.mode === 'pins' ? (p.pins?.[0] ? proj(p.pins[0].lon, p.pins[0].lat) : [CX, CY]) : p.mode === 'route' ? proj((p.route.from[0] + p.route.to[0]) / 2, (p.route.from[1] + p.route.to[1]) / 2) : [CX, CY];
  const z = p.mode === 'pins' ? lerp(1, 2.1, eio(seg(lt, 0, 2.2))) : p.mode === 'route' ? lerp(1, 2.3, eio(seg(lt, 0, 1.8))) : 1 + 0.03 * eio(clamp(lt / Math.max(1, c.d)));
  ctx.save(); if (!mapBase(z, focus[0], focus[1])) { ctx.restore(); return; }
  const mode = p.mode || 'dry';
  if (mode === 'dry' || mode === 'drain') {   // the green of the rains drains out of India, in the hook and when the monsoon is "taken away"
    const k = mode === 'dry' ? eio(seg(lt, 0.3, Math.min(3.6, c.d * 0.8))) : eio(seg(lt, c.at(p.on) - 0.2, c.at(p.on) + 2.2));
    overIndia(MAP.lush, 0.55 * (1 - k)); overIndia(MAP.dry, k);
    ctx.save(); ctx.clip(MAP.india); rain(lt, MAP.x, MAP.y, MAP.w, MAP.h, 200, 0.6 * (1 - k)); ctx.restore();
  } else if (mode === 'green') {
    overIndia(MAP.lush, 0.6); ctx.save(); ctx.clip(MAP.india); rain(lt, MAP.x, MAP.y, MAP.w, MAP.h, 180, 0.5); ctx.restore();
    const a = c.at(p.on), q = seg(lt, a, a + 0.5); if (q > 0) { const [kx, ky] = proj(76.3, 10); text('?', kx + 120, ky - 120, 220, C.yellow, 'center', 900); }
  } else if (mode === 'onset') {   // the normal advance: a rain front from Kerala (1 June) over the whole country (8 July)
    const u = eio(seg(lt, 0.2, Math.max(1.5, c.d - 0.6))), front = lerp(7.5, 37.5, u);
    overIndia(MAP.dry, 0.35);
    ctx.save(); ctx.clip(MAP.india); ctx.beginPath(); const [ax, ay] = proj(60, front - 2.5), [bx, by] = proj(100, front + 2.5); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(bx, 2000); ctx.lineTo(ax, 2000); ctx.closePath(); ctx.clip();
    ctx.drawImage(MAP.lush, MAP.x, MAP.y, MAP.w, MAP.h); ctx.fillStyle = 'rgba(60,120,200,0.25)'; ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h); rain(lt, MAP.x, MAP.y, MAP.w, MAP.h, 220, 0.75); ctx.restore();
    ctx.save(); ctx.setLineDash([18, 14]); line([[ax, ay], [bx, by]], 'rgba(255,255,255,0.85)', 5); ctx.restore();
    const [kx, ky] = proj(76.3, 10); pin(kx, ky, 'केरल', seg(lt, 0, 0.4), '#2F6FE0');
    tag(DATES(Math.round(lerp(0, 37, u))), 1080, 420, 64, C.ink, 1, 420);
  } else if (mode === 'deficit') {   // 2026 by region (IMD): NW 94 %, Central 97 %, South Peninsula 76 %, East & Northeast 74 % (regions drawn roughly)
    const k = eio(seg(lt, 0.2, 1.4)), R = [[60, 84, 23.5, 40, 94, 76, 28], [60, 84, 16, 23.5, 97, 78, 20], [60, 100, 0, 16, 76, 77.5, 12.5], [84, 100, 16, 40, 74, 89, 24.5]];
    R.forEach(([l0, l1, a0, a1, pct]) => { ctx.save(); ctx.clip(MAP.india); const [x0, y0] = proj(l0, a1), [x1, y1] = proj(l1, a0); ctx.globalAlpha = 0.55 * k; ctx.fillStyle = pct < 90 ? '#E0622E' : '#3FA45B'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore(); });
    R.forEach(([, , , , pct, lo, la], i) => { const [x, y] = proj(lo, la); tag(`${pct}%`, x, y, 50, pct < 90 ? RED : GREEN, seg(lt, 0.4 + i * 0.25, 0.7 + i * 0.25), 260); });
    text('क्षेत्र मोटे तौर पर · मौसम विभाग, 2026', 540, 1225, 26, 'rgba(255,255,255,0.8)', 'center', 800);
  } else if (mode === 'dams') {
    const a = c.at(p.on), dr = p.drain ? eio(seg(lt, 0.8, Math.min(c.d, 4))) : 0;
    if (p.drain) overIndia(MAP.dry, 0.7 * dr);
    DAMS.forEach(([lo, la], i) => { const [x, y] = proj(lo, la), k = eob(seg(lt, a * 0.3 + i * 0.07, a * 0.3 + i * 0.07 + 0.3)); if (k <= 0) return;
      const r = (16 + 4 * Math.sin(lt * 3 + i)) * k * (1 - 0.6 * dr); circle(x, y, r + 6, 'rgba(255,255,255,0.85)'); circle(x, y, r, dr > 0.5 ? '#E0622E' : '#2F8FE0'); });
  } else if (mode === 'pins') {
    overIndia(MAP.dry, 0.5); (p.pins || []).forEach((q) => { const [x, y] = proj(q.lon, q.lat); pin(x, y, tr(q.name), seg(lt, Math.min(c.at(q.on), 0.5), Math.min(c.at(q.on), 0.5) + 0.35), RED, 1 / z); });
  } else if (mode === 'route') {
    overIndia(MAP.dry, 0.5); const r = p.route, [x0, y0] = proj(...r.from), [x1, y1] = proj(...r.to), a = Math.min(c.at(r.on), 1), u = eio(seg(lt, a, a + 2.2));
    ctx.save(); ctx.setLineDash([14 / z, 10 / z]); line([[x0, y0], [lerp(x0, x1, u), lerp(y0, y1, u)]], WHITE, 6 / z); ctx.restore();
    pin(x0, y0, tr(r.a), seg(lt, 0, 0.4), '#2F6FE0', 1 / z); pin(x1, y1, tr(r.b), seg(lt, a + 1.8, a + 2.2), RED, 1 / z);
    if (u > 0 && u < 1) { const x = lerp(x0, x1, u), y = lerp(y0, y1, u); rr(x - 22 / z, y - 12 / z, 44 / z, 24 / z, 6 / z); ctx.fillStyle = '#2F6FE0'; ctx.fill(); }
  } else if (mode === 'cities') {   // our estimate: the shortage in hundreds of cities at once
    overIndia(MAP.dry, 0.85); const a = c.at(p.on);
    CITIES.forEach(([lo, la], i) => { const [x, y] = proj(lo, la), k = seg(lt, 0.2 + i * 0.04, 0.5 + i * 0.04), red = seg(lt, a + i * 0.03, a + i * 0.03 + 0.3); if (k <= 0) return;
      circle(x, y, 13 * eob(k) + 4 * red * Math.sin(lt * 6 + i), WHITE); circle(x, y, 9 * eob(k), red > 0.5 ? RED : '#2F8FE0'); });
  }
  outline(); ctx.restore();
  if (p.meter) meter(p.meter, c);
  if (p.label) tag(tr(p.label), 540, topY(p, 300), 46, C.ink, seg(c.lt, 0.2, 0.5), 900);
};

// ─────────────────────────────── wind: why the monsoon blows ───────────────────────────────
SCENES.wind = (p, c) => {
  const lt = c.lt, heat = p.dry ? 1 : eo(c.k(p.on, 1.2)), dry = !!p.dry;
  const sky = ctx.createLinearGradient(0, 150, 0, 900); sky.addColorStop(0, dry ? '#F3C98B' : '#9CC8EA'); sky.addColorStop(1, dry ? '#FBE6C4' : '#E4F1FA'); ctx.fillStyle = sky; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.fillStyle = '#2F78B8'; ctx.fillRect(VIEW.x, 860, 540 - VIEW.x, 900); ctx.fillStyle = '#1F5C93'; for (let i = 0; i < 8; i++) { const y = 900 + i * 45; ctx.fillRect(VIEW.x + ((lt * 60 + i * 90) % 200) - 200, y, 2600, 6); }
  ctx.fillStyle = dry ? DRY : '#7FA650'; ctx.beginPath(); ctx.moveTo(500, 900); ctx.quadraticCurveTo(560, 850, 700, 840); ctx.lineTo(VIEW.x + VIEW.w, 830); ctx.lineTo(VIEW.x + VIEW.w, 1500); ctx.lineTo(500, 1500); ctx.closePath(); ctx.fill();
  ctx.fillStyle = SOIL; ctx.fillRect(500, 960, VIEW.x + VIEW.w - 500, 600);
  circle(1250, 300, 70, '#FFD43B'); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + lt * 0.2; line([[1250 + Math.cos(a) * 95, 300 + Math.sin(a) * 95], [1250 + Math.cos(a) * 125, 300 + Math.sin(a) * 125]], '#FFD43B', 8); }
  if (heat > 0) { ctx.strokeStyle = `rgba(214,40,57,${0.7 * heat})`; ctx.lineWidth = 7; for (let i = 0; i < 6; i++) { const x = 760 + i * 130, u = (lt * 0.5 + i * 0.17) % 1; ctx.globalAlpha = heat * (1 - u); ctx.beginPath(); for (let j = 0; j <= 8; j++) ctx.lineTo(x + Math.sin(j * 1.3 + lt * 4 + i) * 12, 820 - u * 260 - j * 14); ctx.stroke(); } ctx.globalAlpha = 1;
    tag('ज़मीन: ज़्यादा गरम', 1050, 1050, 44, RED, heat, 520); }
  tag('समंदर: ठंडा', 120, 1050, 44, '#1F5C93', 1, 420);
  for (let i = 0; i < 4; i++) { const u = (lt * 0.22 + i / 4) % 1, x = lerp(-300, 1300, u), y = 640 - Math.sin(u * Math.PI) * 120 + i * 18;   // air moving from the sea to the land
    ctx.globalAlpha = Math.min(1, heat * 1.5) * Math.sin(u * Math.PI); line([[x - 120, y], [x + 40, y]], WHITE, 12); ctx.beginPath(); ctx.moveTo(x + 70, y); ctx.lineTo(x + 30, y - 24); ctx.lineTo(x + 30, y + 24); ctx.closePath(); ctx.fillStyle = WHITE; ctx.fill();
    if (!dry) { const cx = x - 40, cy = y - 110; [[0, 0, 60], [55, 10, 48], [-55, 12, 46], [20, -30, 46]].forEach(([dx, dy, r]) => circle(cx + dx, cy + dy, r, '#F4F7FB')); if (u > 0.55) { ctx.save(); ctx.beginPath(); ctx.rect(cx - 90, cy + 30, 180, 260); ctx.clip(); rain(lt, cx - 90, cy + 30, 180, 260, 18, 0.8, 'rgba(70,130,210,'); ctx.restore(); } }
    ctx.globalAlpha = 1; }
  tag(dry ? 'हवा: बिना बादल' : 'नम हवा → बादल → बारिश', 540, 340, 50, dry ? RED : BLUE, seg(lt, 0.3, 0.6), 760);
};

// ─────────────────────────────── tap: what reaches your home ───────────────────────────────
function steelTap(x, y, s, open) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  box(-300, -40, 220, 60, 14, '#C9CDD4', 6); box(-90, -70, 120, 120, 26, '#DDE1E7', 6);
  ctx.save(); ctx.translate(-30, -90); ctx.rotate(-open * 1.2); box(-80, -16, 160, 32, 14, '#B8BDC6', 6); ctx.restore();
  ctx.beginPath(); ctx.moveTo(20, -10); ctx.quadraticCurveTo(150, -10, 150, 90); ctx.lineTo(110, 90); ctx.quadraticCurveTo(110, 30, 20, 30); ctx.closePath(); ctx.fillStyle = '#DDE1E7'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
}
function pot(x, y, s, col = '#C46A2E') { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.ellipse(0, 0, 60, 66, 0, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); rr(-28, -92, 56, 30, 10); ctx.fill(); ctx.stroke(); ctx.restore(); }
SCENES.tap = (p, c) => {
  const lt = c.lt, mode = p.mode || 'dry', a = c.at(p.on);
  if (mode === 'dry') {
    ctx.fillStyle = '#E9E2D4'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 4; for (let x = VIEW.x; x < VIEW.x + VIEW.w; x += 140) line([[x, VIEW.y], [x, 1000]], 'rgba(0,0,0,0.07)', 4); for (let y = 160; y < 1000; y += 140) line([[VIEW.x, y], [VIEW.x + VIEW.w, y]], 'rgba(0,0,0,0.07)', 4);
    ctx.fillStyle = '#8D97A6'; ctx.fillRect(VIEW.x, 1000, VIEW.w, 600);
    const open = eio(seg(lt, 0.2, 0.9)); steelTap(500, 520, 1.6, open);
    const bx = 700, by = 1000; ctx.beginPath(); ctx.moveTo(bx - 170, by - 260); ctx.lineTo(bx + 170, by - 260); ctx.lineTo(bx + 130, by); ctx.lineTo(bx - 130, by); ctx.closePath(); ctx.fillStyle = '#3A7BD5'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    ell(bx, by - 260, 170, 30, '#2B5FA8'); ctx.beginPath(); ctx.ellipse(bx, by - 260, 170, 30, 0, 0, TAU); ctx.stroke();
    const d = (lt - Math.max(a, 1.0)); if (d > 0 && d < 1.2) { const y = 670 + eio(clamp(d / 0.9)) * 90; ctx.globalAlpha = 1 - seg(d, 0.9, 1.2); ell(700, y, 13, 18, '#4FA3F0'); ctx.globalAlpha = 1; }
    if (lt > Math.max(a, 1.0) + 1.3) tag('पानी नहीं', 1000, 400, 56, RED, seg(lt, Math.max(a, 1) + 1.3, Math.max(a, 1) + 1.6), 500);
  } else if (mode === 'tanker') {   // a street: pots in a line, the tanker arriving
    ctx.fillStyle = '#F2D9AE'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h); ctx.fillStyle = '#A9A196'; ctx.fillRect(VIEW.x, 980, VIEW.w, 600);
    for (let i = 0; i < 9; i++) { const k = seg(lt, i * 0.12, i * 0.12 + 0.3); if (k > 0) pot(-260 + i * 150, 960, 0.9 * eob(k), ['#C46A2E', '#2F6FE0', '#D9A21B', '#1F9D63'][i % 4]); }
    for (let i = 0; i < 4; i++) person(-200 + i * 300, 960, 0.75, ['#7B4FD6', '#E4473B', '#0E9AA7', '#F47B20'][i], 0);
    const u = eio(seg(lt, a, a + 2.2)), tx = lerp(1900, 1130, u);
    ctx.save(); ctx.translate(tx, 900); box(-40, -150, 420, 170, 70, '#2F6FE0', 7); box(-200, -120, 170, 140, 18, '#F5B82E', 7); circle(-120, 30, 40, INK); circle(260, 30, 40, INK); text('पानी', 170, -65, 60, WHITE); ctx.restore();
    tag('टैंकर का इंतज़ार', 540, topY(p, 330), 56, RED, seg(lt, 0.3, 0.6), 700);
  } else if (mode === 'borewell' || mode === 'handpump') {
    const wet = mode === 'handpump';
    ctx.fillStyle = wet ? SKYW : SKYD; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h); ctx.fillStyle = wet ? '#9DBB6A' : DRY; ctx.fillRect(VIEW.x, 820, VIEW.w, 60);
    ctx.fillStyle = SOIL; ctx.fillRect(VIEW.x, 880, VIEW.w, 700); ctx.fillStyle = SOIL2; for (let i = 0; i < 40; i++) circle(-500 + rnd(i) * 2100, 920 + rnd(i + 3) * 320, 6 + rnd(i + 5) * 8, SOIL2);
    const table = wet ? 1060 : lerp(1060, 1240, eio(seg(lt, a - 0.3, a + 1.2))); ctx.fillStyle = 'rgba(58,123,213,0.75)'; ctx.fillRect(VIEW.x, table, VIEW.w, 1500 - table);
    box(520, 860, 40, 400, 6, '#9AA0AA', 5);
    if (wet) { box(470, 640, 140, 220, 20, '#2F6FE0', 6); line([[600, 680], [760, 610]], INK, 18); line([[480, 740], [380, 760]], '#2F6FE0', 26); for (let i = 0; i < 6; i++) { const u = (lt * 1.5 + i / 6) % 1; circle(380 - u * 20, 770 + u * 160, 10, '#4FA3F0'); } pot(380, 960, 0.8); }
    else { box(470, 700, 140, 160, 18, '#7A8493', 6); const k = seg(lt, a + 0.8, a + 1.2); if (k > 0) { K_X(540, 600, k); tag('बोरवेल सूखा', 900, 520, 56, RED, k, 600); } }
    tag(tr(p.label || (wet ? 'हैंडपंप' : 'ज़मीन के नीचे का पानी')), 540, 1150, 44, C.ink, seg(lt, 0.2, 0.5), 760);
  }
};
function K_X(x, y, k) { const s = lerp(1.6, 1, eo(k)); ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = clamp(k * 2); line([[-70, -70], [70, 70]], RED, 26); line([[70, -70], [-70, 70]], RED, 26); ctx.restore(); }

// ─────────────────────────────── field ───────────────────────────────
function sack(x, y, s, col = '#E8D6A6', label = '') { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(-60, -80); ctx.quadraticCurveTo(-80, 40, -60, 70); ctx.lineTo(60, 70); ctx.quadraticCurveTo(80, 40, 60, -80); ctx.quadraticCurveTo(0, -60, -60, -80); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); line([[-30, -78], [30, -78]], '#8C5A33', 8); if (label) text(label, 0, 10, 30, INK); ctx.restore(); }
function cracks(x0, y0, w, h, k, seed = 1) { ctx.save(); ctx.strokeStyle = SOIL2; ctx.lineWidth = 5; ctx.globalAlpha = k; for (let i = 0; i < 26; i++) { let x = x0 + rnd(i * 3 + seed) * w, y = y0 + rnd(i * 5 + seed) * h; ctx.beginPath(); ctx.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (rnd(i * 7 + j) - 0.5) * 130; y += (rnd(i * 11 + j) - 0.5) * 60; ctx.lineTo(x, y); } ctx.stroke(); } ctx.restore(); }
function rice(x, y, h, col = '#4E9A3A') { ctx.strokeStyle = col; ctx.lineWidth = 5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + i * 6, y - h * 0.6, x + i * 16, y - h); ctx.stroke(); } }
SCENES.field = (p, c) => {
  const lt = c.lt, mode = p.mode || 'sow', a = c.at(p.on), wet = mode === 'sow';
  ctx.fillStyle = wet ? '#8FB3CF' : SKYD; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  if (wet) { for (let i = 0; i < 6; i++) { const x = -400 + i * 380 + ((lt * 20) % 380); [[0, 0, 90], [80, 20, 70], [-80, 25, 70]].forEach(([dx, dy, r]) => circle(x + dx, 260 + dy, r, '#E8EEF4')); } rain(lt, VIEW.x, 280, VIEW.w, 560, 160, 0.6, 'rgba(70,110,170,'); }
  else circle(1200, 300, 80, '#FFB52E');
  ctx.fillStyle = wet ? '#6B8F4E' : '#C99A62'; ctx.fillRect(VIEW.x, 760, VIEW.w, 800);
  if (wet) { const g = eio(seg(lt, a - 0.2, a + 2.5)); for (let r = 0; r < 6; r++) for (let i = 0; i < 18; i++) { const x = -420 + i * 120 + r * 30, y = 820 + r * 75; rice(x, y, (20 + 50 * g) * (0.6 + r * 0.12)); } tag(tr(p.label || ''), 540, topY(p, 330), 52, GREEN, seg(lt, 0.3, 0.6), 700); return; }
  if (mode === 'split') {
    const k = eo(c.k(p.on, 0.9)), xs = lerp(1656, -576 + 2232 * (p.rainfed || 60) / 100, k);
    ctx.fillStyle = '#C99A62'; ctx.fillRect(VIEW.x, 760, xs - VIEW.x, 800); cracks(VIEW.x, 800, xs - VIEW.x, 400, 0.6);
    ctx.fillStyle = '#6B9E4A'; ctx.fillRect(xs, 760, VIEW.x + VIEW.w - xs, 800); line([[xs + 60, 760], [xs + 60, 1300]], '#3A7BD5', 22);
    [[0, 0, 70], [60, 15, 55], [-60, 18, 55]].forEach(([dx, dy, r]) => circle((VIEW.x + xs) / 2 + dx, 420 + dy, r, '#F4F7FB'));
    tag(tr(p.label || 'बारिश के भरोसे') + ` ${p.rainfed || 60}%`, (Math.max(-500, VIEW.x) + xs) / 2, 600, 50, '#B5651D', k, 900);
    tag(`नहर / बोरवेल ${100 - (p.rainfed || 60)}%`, (xs + 1600) / 2, 600, 44, BLUE, k, 600);
    return;
  }
  cracks(VIEW.x, 800, VIEW.w, 480, eio(seg(lt, 0, 1.2)));
  if (mode === 'dry') { sack(540, 880, 1.3, '#E8D6A6', 'बीज'); const k = seg(lt, a, a + 0.3); if (k > 0) K_X(540, 870, k); }
  if (mode === 'idle') { person(300, 1000, 1.2, '#7B4FD6', 0); person(760, 1010, 1.1, '#0E9AA7', 0); const k = seg(lt, a - 0.1, a + 0.3); if (k > 0) { shadowBox(860, 420, 420, 190, 26, CREAM); text('मज़दूरी', 1070, 470, 44, INK); text('₹0', 1070, 550, 80, RED); } }
  tag(tr(p.label || ''), 540, topY(p, 330), 52, RED, seg(lt, 0.3, 0.6), 700);
};

// ─────────────────────────────── dam: a reservoir in section ───────────────────────────────
SCENES.dam = (p, c) => {
  const lt = c.lt, a = c.at(p.on), k = eio(seg(lt, Math.max(0, a - 0.3), a + (p.to < p.from ? 2.6 : 2.0))), lvl = lerp(p.from, p.to, k) / 100;
  ctx.fillStyle = lvl < 0.3 ? SKYD : SKYW; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  const bed = 1180, top = 420, wx = 760;   // reservoir floor and full level; the wall stands at wx
  ctx.fillStyle = MUD; ctx.beginPath(); ctx.moveTo(VIEW.x, 380); ctx.lineTo(-200, 380); ctx.quadraticCurveTo(200, bed + 40, wx, bed); ctx.lineTo(VIEW.x + VIEW.w, bed); ctx.lineTo(VIEW.x + VIEW.w, 1600); ctx.lineTo(VIEW.x, 1600); ctx.closePath(); ctx.fill();
  const wy = lerp(bed, top, lvl);
  ctx.save(); ctx.beginPath(); ctx.moveTo(VIEW.x, 380); ctx.lineTo(-200, 380); ctx.quadraticCurveTo(200, bed + 40, wx, bed); ctx.lineTo(wx, 300); ctx.lineTo(VIEW.x, 300); ctx.closePath(); ctx.clip();
  ctx.fillStyle = '#2F78B8'; ctx.fillRect(VIEW.x, wy, wx - VIEW.x, 1600); ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 10; i++) ctx.fillRect(VIEW.x + ((lt * 40 + i * 230) % 1400), wy + 4, 90, 6);
  if (lvl < 0.25) cracks(-300, wy - 120, 900, 100, 1 - lvl * 4, 5);
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(wx, 360); ctx.lineTo(wx + 90, 360); ctx.lineTo(wx + 330, bed); ctx.lineTo(wx, bed); ctx.closePath(); ctx.fillStyle = '#B8BDC6'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 1; i < 10; i++) { const y = lerp(bed, top, i / 10); line([[wx - 30, y], [wx, y]], INK, 4); if (i % 5 === 0) text(`${i * 10}%`, wx - 40, y, 28, INK, 'right', 800); }
  if (p.turbine || p.outlets) {   // water through the turbine: it slows with the level, and stops when the dam is nearly empty
    const sp = p.stop ? Math.max(0, lvl - 0.05) * 6 : lvl * 6, ang = p.stop ? 6 * (lt - lt * lt / (2 * Math.max(c.d, 1))) * Math.max(lvl, 0.05) : lt * sp;
    ctx.save(); ctx.translate(wx + 420, bed - 60); ctx.rotate(ang); for (let i = 0; i < 6; i++) { ctx.rotate(TAU / 6); box(-12, -90, 24, 80, 8, '#F5B82E', 4); } circle(0, 0, 26, INK); ctx.restore();
    if (lvl > 0.08) for (let i = 0; i < 4; i++) { const u = (lt * (0.4 + lvl) + i / 4) % 1; circle(wx + 330 + u * 260, bed - 20 + Math.sin(u * 6) * 6, 8, '#4FA3F0'); }
    if (p.turbine) tag('टरबाइन', wx + 420, bed - 200, 40, C.ink, 1, 300);
  }
  if (p.outlets) [['पीना', 150], ['सिंचाई', 360], ['कारख़ाने', 570]].forEach(([s, x], i) => { tag(s, x, topY(p, 300) + 100, 40, [BLUE, GREEN, GREY][i], seg(lt, 0.3 + i * 0.2, 0.6 + i * 0.2), 320); });
  shadowBox(-420, 300, 380, 170, 26, CREAM); text(`${Math.round(lvl * 100)}%`, -230, 385, 96, lvl < 0.3 ? RED : BLUE);
  tag(tr(p.label || ''), 540, topY(p, 300), 50, C.ink, seg(lt, 0.2, 0.5), 760);
};

// ─────────────────────────────── well: the water under your feet ───────────────────────────────
SCENES.well = (p, c) => {
  const lt = c.lt, mode = p.mode || 'recharge', a = c.at(p.on), ground = 640, wet = mode === 'recharge' || mode === 'harvest' || mode === 'moisture';
  ctx.fillStyle = wet ? SKYW : SKYD; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.fillStyle = mode === 'moisture' ? '#7FA650' : wet ? '#8DB25A' : DRY; ctx.fillRect(VIEW.x, ground - 30, VIEW.w, 40);
  ctx.fillStyle = SOIL; ctx.fillRect(VIEW.x, ground + 10, VIEW.w, 300); ctx.fillStyle = '#A0703F'; ctx.fillRect(VIEW.x, ground + 310, VIEW.w, 200); ctx.fillStyle = '#7C7C86'; ctx.fillRect(VIEW.x, 1150, VIEW.w, 500);
  let table = 900;
  if (mode === 'recharge' || mode === 'harvest') table = lerp(1010, 880, eio(seg(lt, a, a + 2.5)));
  if (mode === 'pump') table = lerp(880, 940, eio(clamp(lt / Math.max(1, c.d))));
  if (mode === 'drop') table = lerp(900, 1120, eio(seg(lt, a - 0.2, a + 2)));
  ctx.fillStyle = 'rgba(58,123,213,0.8)'; ctx.fillRect(VIEW.x, table, VIEW.w, 1150 - table); ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 60; i++) circle(-560 + rnd(i) * 2200, table + 10 + rnd(i + 9) * Math.max(0, 1140 - table - 20), 5, 'rgba(255,255,255,0.35)');
  ctx.save(); ctx.setLineDash([16, 12]); line([[VIEW.x, table], [VIEW.x + VIEW.w, table]], WHITE, 4); ctx.restore(); text('जलस्तर', 1560, table - 26, 32, WHITE, 'right', 900);
  if (mode === 'recharge') { ctx.save(); ctx.beginPath(); ctx.rect(VIEW.x, 150, VIEW.w, ground - 160); ctx.clip(); rain(lt, VIEW.x, 150, VIEW.w, ground - 150, 140, 0.8, 'rgba(70,120,200,'); ctx.restore();
    for (let i = 0; i < 7; i++) { const x = -360 + i * 280, u = (lt * 0.5 + i * 0.13) % 1; ctx.globalAlpha = Math.sin(u * Math.PI); line([[x, ground + 30 + u * 200], [x, ground + 90 + u * 200]], '#4FA3F0', 12); ctx.globalAlpha = 1; } }
  if (mode === 'moisture') { const g = eio(seg(lt, a - 0.5, a + 2)); ctx.fillStyle = 'rgba(40,70,120,0.35)'; ctx.fillRect(VIEW.x, ground + 10, VIEW.w, 110); for (let i = 0; i < 24; i++) { const x = -520 + i * 90; ctx.strokeStyle = '#C9A227'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, ground - 20); ctx.lineTo(x, ground - 20 - 70 * g); ctx.stroke(); if (g > 0.6) ell(x, ground - 20 - 70 * g, 8, 20, '#D9B23A'); } }
  if (mode === 'pump' || mode === 'drop') {   // a borewell: the pipe reaches down to the water; the pump runs
    box(520, ground - 10, 34, 480, 6, '#9AA0AA', 5); box(470, ground - 150, 140, 140, 18, '#2F6FE0', 6); const on = mode === 'pump' || table < 1060;
    if (on) for (let i = 0; i < 5; i++) { const u = (lt * 1.6 + i / 5) % 1; circle(537, ground + 460 - u * 600, 8, '#4FA3F0'); }
    else { const k = seg(lt, a + 1.5, a + 1.9); if (k > 0) K_X(537, ground - 240, k); }
    ctx.save(); ctx.translate(610, ground - 140); ctx.rotate(lt * 8); line([[-20, 0], [20, 0]], WHITE, 6); ctx.restore();
  }
  if (mode === 'harvest') {   // the roof's rain goes down a pipe into a recharge pit
    box(-300, ground - 260, 360, 230, 10, '#E9E2D4', 6); ctx.beginPath(); ctx.moveTo(-330, ground - 260); ctx.lineTo(-120, ground - 380); ctx.lineTo(90, ground - 260); ctx.closePath(); ctx.fillStyle = '#B5523B'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.rect(VIEW.x, 150, VIEW.w, ground - 410); ctx.clip(); rain(lt, VIEW.x, 150, VIEW.w, 320, 120, 0.8, 'rgba(70,120,200,'); ctx.restore();
    line([[90, ground - 260], [140, ground - 260], [140, ground + 120]], '#3A7BD5', 18); box(100, ground + 120, 80, 200, 8, '#5C4A3A', 5);
    for (let i = 0; i < 4; i++) { const u = (lt * 0.9 + i / 4) % 1; circle(140, ground - 250 + u * 560, 9, '#4FA3F0'); }
  }
  tag(tr(p.label || ''), 540, topY(p, 290), 48, C.ink, seg(lt, 0.2, 0.5), 860);
};

// ─────────────────────────────── ladder: the driest years on record ───────────────────────────────
const YEARS = [['सामान्य', 100], ['2026', 87], ['2009', 83], ['1918', 77], ['2002', 76], ['1877', 71], ['कल्पना', 0]];
SCENES.ladder = (p, c) => {
  const lt = c.lt; ctx.fillStyle = '#10202E'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  const n = YEARS.length, x0 = -440, step = 270, base = 1060, hmax = 680, a = c.at(p.on);
  ctx.save(); ctx.setLineDash([14, 10]); line([[x0 - 120, base - hmax], [x0 + step * (n - 1) + 120, base - hmax]], 'rgba(255,255,255,0.5)', 4); ctx.restore();
  YEARS.forEach(([y, v], i) => {
    const x = x0 + i * step, k = eio(seg(lt, 0.15 + i * 0.22, 0.75 + i * 0.22)), h = hmax * v / 100 * k, hi = p.hi === y || (i === n - 1 && lt > a);
    rr(x - 70, base - hmax - 10, 140, hmax + 10, 24); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill(); ctx.lineWidth = hi ? 8 : 4; ctx.strokeStyle = hi ? C.yellow : 'rgba(255,255,255,0.5)'; ctx.stroke();
    if (h > 2) { rr(x - 62, base - h, 124, h, 18); ctx.fillStyle = v >= 90 ? '#4FA3F0' : v > 0 ? '#F08A3C' : RED; ctx.fill(); }
    text(y, x, base + 50, 44, WHITE, 'center', 900); if (k > 0.5) text(v ? `${v}%` : '0?', x, base - Math.max(h, 0) - 40, 46, v ? WHITE : RED, 'center', 900);
  });
  text('मानसून की बारिश, सामान्य का % · 1871–2016: आईआईटीएम श्रृंखला; 2026: मौसम विभाग', 400, 1175, 26, 'rgba(255,255,255,0.75)', 'center', 800);
};

// ─────────────────────────────── people: a grid of 100 ───────────────────────────────
function icon(kind, x, y, s, col) {
  if (kind === 'sack') return sack(x, y, s * 0.45, col);
  if (kind === 'drop') { ctx.save(); ctx.translate(x, y); ctx.scale(s * 0.5, s * 0.5); ctx.beginPath(); ctx.moveTo(0, -60); ctx.bezierCurveTo(44, 0, 38, 44, 0, 44); ctx.bezierCurveTo(-38, 44, -44, 0, 0, -60); ctx.fillStyle = col; ctx.fill(); ctx.restore(); return; }
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); circle(0, -22, 12, col); rr(-15, -6, 30, 34, 12); ctx.fillStyle = col; ctx.fill(); ctx.restore();
}
SCENES.people = (p, c) => {
  const lt = c.lt, n = p.n || 100, lit = p.lit || 0, a = Math.min(c.at(p.on), 1.2), col = p.icon === 'drop' ? '#4FA3F0' : p.icon === 'sack' ? '#F5D58A' : C.yellow;
  ctx.fillStyle = '#16283A'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  const cols = 20, rows = Math.ceil(n / cols), sx = 86, sy = 120, x0 = 540 - (cols - 1) * sx / 2, y0 = 760 - (rows - 1) * sy / 2;
  for (let i = 0; i < n; i++) { const x = x0 + (i % cols) * sx, y = y0 + Math.floor(i / cols) * sy, on = i < lit && lt > a + i * (1.6 / Math.max(lit, 1)), k = seg(lt, i * 0.006, i * 0.006 + 0.25);
    if (k > 0) icon(p.icon || 'person', x, y, 1.6 * eob(k), on ? col : 'rgba(255,255,255,0.22)'); }
  tag(tr(p.label || ''), 540, 330, 48, C.ink, seg(lt, 0.2, 0.5), 1100);
  const cnt = Math.min(lit, Math.floor(clamp((lt - a) / 1.6) * lit)); text(`${cnt} / ${n}`, 540, 1190, 56, WHITE, 'center', 900);
};

// ─────────────────────────────── godown: the grain warehouse ───────────────────────────────
function stack(x, y, levels, k = 1, col = '#E8D6A6') { for (let r = 0; r < levels; r++) for (let i = 0; i < 4 - (r % 2); i++) { const kk = seg(k * levels, r, r + 1); if (kk <= 0) continue; sack(x + (i - (3 - (r % 2)) / 2) * 72, y - r * 70, 0.52 * eob(kk), col); } }
SCENES.godown = (p, c) => {
  const lt = c.lt, mode = p.mode || 'teaser', a = c.at(p.on);
  ctx.fillStyle = '#3B3F48'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h); ctx.fillStyle = '#5A5F6B'; ctx.fillRect(VIEW.x, 1060, VIEW.w, 600);
  for (let i = 0; i < 7; i++) { ctx.fillStyle = 'rgba(255,240,200,0.07)'; ctx.beginPath(); ctx.moveTo(-500 + i * 330, 150); ctx.lineTo(-420 + i * 330, 150); ctx.lineTo(-300 + i * 330, 1060); ctx.lineTo(-460 + i * 330, 1060); ctx.closePath(); ctx.fill(); }
  const N = 10, xs = (i) => -420 + i * 230;
  if (mode === 'years') {
    const g = seg(lt, a, a + 0.6);
    for (let i = 0; i < N; i++) stack(xs(i), 1030, 6, seg(lt, 0.05 * i, 0.05 * i + 0.8), i < N / 2 ? '#E8D6A6' : '#F2C77A');
    if (g > 0) { tag('साल 1', xs(2), 420, 56, BLUE, g, 400); tag('साल 2', xs(7), 420, 56, '#D9A21B', seg(lt, a + 0.4, a + 0.8), 400); line([[540, 470], [540, 1060]], WHITE, 6 * g); }
  } else if (mode === 'drop') {
    for (let i = 0; i < N; i++) { const gone = i === N - 1 ? eio(seg(lt, a, a + 0.8)) : 0; ctx.save(); ctx.globalAlpha = 1 - gone; ctx.translate(0, gone * 120); stack(xs(i), 1030, 6, seg(lt, 0.04 * i, 0.04 * i + 0.6)); ctx.restore(); if (gone > 0.4) K_X(xs(i), 820, seg(lt, a + 0.3, a + 0.6)); }
  } else {
    const fill = mode === 'full' ? eio(seg(lt, 0.1, Math.max(1.2, Math.min(c.d - 0.5, 3.5)))) : 1;
    for (let i = 0; i < N; i++) stack(xs(i), 1030, 6, clamp(fill * N - i));
    if (mode === 'full' && p.stock) { shadowBox(-470, 280, 520, 180, 26, CREAM); text(`${Math.round(p.stock * fill)} लाख टन`, -210, 370, 64, GREEN, 'center', 900, 480); }
    if (mode === 'teaser') { const q = eob(seg(lt, a, a + 0.4)); if (q > 0) { ctx.save(); ctx.translate(540, 640); ctx.scale(q, q); text('?', 0, 0, 300, C.yellow); ctx.restore(); } }
  }
  tag(tr(p.label || ''), 540, mode === 'years' ? 300 : 290, 50, C.ink, seg(lt, 0.2, 0.5), 900);
};

// ─────────────────────────────── tanks: a city's reservoirs ───────────────────────────────
SCENES.tanks = (p, c) => {
  const lt = c.lt, names = p.names || [], a = c.at(p.on), k = eio(seg(lt, Math.max(0, a - 0.6), a + 1.8));
  ctx.fillStyle = SKYD; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h); ctx.fillStyle = DRY; ctx.fillRect(VIEW.x, 1100, VIEW.w, 500);
  names.forEach((nm, i) => { const x = -330 + i * 390, y = 560, w = 280, h = 520, lvl = lerp(0.45 - i * 0.05, 0.01, k);
    rr(x - w / 2, y, w, h, 30); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill(); ctx.save(); rr(x - w / 2, y, w, h, 30); ctx.clip(); ctx.fillStyle = '#2F78B8'; ctx.fillRect(x - w / 2, y + h * (1 - lvl), w, h * lvl + 4); ctx.restore();
    rr(x - w / 2, y, w, h, 30); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); text(tr(nm), x, y + h + 50, 44, INK, 'center', 900, 360); if (k > 0.95) text('<1%', x, y - 50, 56, RED); });   // only the end state is a reported figure
  tag(tr(p.label || ''), 540, topY(p, 300), 48, RED, seg(lt, 0.2, 0.5), 1000);
};

// ─────────────────────────────── train: water by rail ───────────────────────────────
SCENES.train = (p, c) => {
  const lt = c.lt, n = p.wagons || 50, a = c.at(p.on);
  ctx.fillStyle = '#F2D9AE'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h); ctx.fillStyle = '#B9A889'; ctx.fillRect(VIEW.x, 940, VIEW.w, 600);
  line([[VIEW.x, 960], [VIEW.x + VIEW.w, 960]], '#6B5B45', 10); for (let x = VIEW.x; x < VIEW.x + VIEW.w; x += 60) line([[x, 958], [x + 30, 990]], '#6B5B45', 8);
  const speed = 260, off = 1800 - lt * speed, len = 210;
  for (let i = 0; i <= n; i++) { const x = off + i * len; if (x < VIEW.x - 300 || x > VIEW.x + VIEW.w + 300) continue;
    if (i === 0) { box(x - 100, 780, 200, 160, 18, '#D9472B', 6); box(x - 60, 730, 90, 60, 10, '#D9472B', 6); }
    else { rr(x - 95, 800, 190, 120, 50); ctx.fillStyle = '#2F6FE0'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); text('पानी', x, 860, 34, WHITE); }
    circle(x - 55, 945, 22, INK); circle(x + 55, 945, 22, INK); }
  tag(tr(p.label || ''), 540, 300, 52, C.ink, seg(lt, 0.2, 0.5), 900);
  const kk = seg(lt, a, a + 0.4); if (kk > 0) tag(tr(p.litres || ''), 540, 460, 60, BLUE, kk, 900);
  text(`${n} डिब्बे`, 1560, 1180, 44, INK, 'right', 900);
};

// ─────────────────────────────── thali ───────────────────────────────
SCENES.thali = (p, c) => {
  const lt = c.lt, mode = p.mode || 'full', a = c.at(p.on);
  ctx.fillStyle = '#7A4B2A'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h); for (let i = 0; i < 16; i++) line([[VIEW.x, 150 + i * 90], [VIEW.x + VIEW.w, 170 + i * 90]], 'rgba(0,0,0,0.08)', 10);
  const cx = 540, cy = 720, R = 470; circle(cx + 14, cy + 20, R, 'rgba(0,0,0,0.3)'); circle(cx, cy, R, '#D7DCE2'); circle(cx, cy, R - 40, '#E8EBEF');
  const dish = [['दाल', -230, -190, '#E8B33A', 0], ['सब्ज़ी', 60, -250, '#5E9B3A', 2], ['दही', 290, -60, '#F7F3EA', 0], ['फल', 250, 230, '#E4473B', 2], ['चावल', -40, 150, '#FBFBF6', 1], ['रोटी', -300, 160, '#D9A25B', 1]];
  dish.forEach(([nm, dx, dy, col, kind], i) => { const k = eob(seg(lt, 0.1 + i * 0.12, 0.4 + i * 0.12)); if (k <= 0) return; const x = cx + dx, y = cy + dy;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); if (nm === 'रोटी') { circle(0, 0, 120, col); circle(-30, -20, 14, '#B57E3A'); circle(40, 30, 10, '#B57E3A'); } else if (nm === 'चावल') { ell(0, 0, 150, 110, col); } else { circle(0, 0, 112, '#BFC5CC'); circle(0, 0, 96, col); }
    ctx.restore(); text(nm, x, y + (nm === 'चावल' ? 0 : 0), 40, INK, 'center', 900);
    if (mode === 'prices' && kind === 2) { const q = seg(lt, a + (nm === 'फल' ? 0.4 : 0), a + 0.4 + (nm === 'फल' ? 0.4 : 0)); if (q > 0) { tag('दाम ↑', x + 140, y - 110, 46, RED, q, 300); } }
    if (mode === 'prices' && kind === 1) tag('भंडार ✓', x, y + 120, 34, GREEN, seg(lt, 0.8, 1.1), 260);
  });
};

// ─────────────────────────────── footage: a real stock clip, full frame ───────────────────────────────
SCENES.footage = (p, c) => {
  ctx.fillStyle = '#000'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  const u = eio(clamp(c.lt / Math.max(1, c.d)));
  aiDraw(ctx, `stock:${p.clip}`, c.lt, SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, { zoom: 1.02 + (p.push ?? 0.06) * u, fx: p.focus ?? 0.5, fy: 0.5, d: c.d, speed: p.speed });
  const cx = SCREEN.x + SCREEN.w / 2, g = ctx.createRadialGradient(cx, 720, 300, cx, 720, Math.max(1100, SCREEN.w * 0.7));
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = g; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  const b = ctx.createLinearGradient(0, 900, 0, 1260); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = b; ctx.fillRect(VIEW.x, 900, VIEW.w, 600);
  if (p.num) {   // the line's sourced number, on the picture instead of on a bare card
    const a = Math.min(c.at(p.num.on), 0.5), k = seg(c.lt, a, a + 0.35), y = p.num.y ?? 600; if (k > 0) {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40;
      bigText(countUpText(tr(p.num.text), seg(c.lt, a, a + 0.8)), 540, y, p.num.size ?? 250, p.num.color === 'red' ? '#FF5A47' : C.yellow, 0, eob(k)); ctx.restore();
      if (p.num.sub) tag(tr(p.num.sub), 540, y + (p.num.size ?? 250) * 0.5 + 80, 50, INK, seg(c.lt, a + 0.2, a + 0.5));
    }
  }
  if (p.label) tag(tr(p.label), 540, 1130, 48, RED, c.k(undefined, 0.3));
  // the source note sits under the channel watermark (top right), clear of the captions at the bottom
  const k = SCREEN.w / 1920; text(tr(p.note || 'stock video (Pixabay), illustration'), SCREEN.x + SCREEN.w - 110 * k, SCREEN.y + 122 * k, 24, 'rgba(255,255,255,0.8)', 'right', 800);
};
