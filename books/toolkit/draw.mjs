// Line-art toolkit for step-by-step drawing books.
//
// A drawing is a list of steps; each step is a list of shape elements in a
// 200 x 200 box. Shapes are filled white so that a shape added later can sit
// "behind" an earlier one (lower z) and have its hidden lines covered, just
// as a child would leave those lines out. Everything renders to SVG, so the
// PDF stays vector and prints crisp at any size.

export const INK = '#000';
export const OLD = '#a3a3a3';   // strokes already drawn in earlier steps
export const TRACE = '#9a9a9a'; // dotted trace-over lines
export const SW = 5;            // default stroke width (in 200-unit space)

const shape = (k, a, o = {}) => ({ k, a, z: 0, ...o });

// Closed shapes (white fill, black outline).
export const rr = (x, y, w, h, r = 8, o) => shape('rect', { x, y, width: w, height: h, rx: Math.min(r, w / 2, h / 2) }, o);
export const ci = (cx, cy, r, o) => shape('circle', { cx, cy, r }, o);
export const el = (cx, cy, rx, ry, o) => shape('ellipse', { cx, cy, rx, ry }, o);
export const pa = (d, o) => shape('path', { d }, o);
export const pg = (pts, o) => shape('path', { d: 'M' + pts.map((p) => p.join(' ')).join(' L') + ' Z' }, o);
// Open strokes (no fill).
export const ln = (x1, y1, x2, y2, o) => shape('path', { d: `M${x1} ${y1} L${x2} ${y2}` }, { open: true, ...o });
export const op = (d, o) => shape('path', { d }, { open: true, ...o });
// Solid ink (pupils, nose dots) and white highlights.
export const dot = (cx, cy, r, o) => shape('circle', { cx, cy, r }, { solid: true, ...o });
export const sd = (d, o) => shape('path', { d }, { solid: true, ...o });
export const hl = (cx, cy, r, o) => shape('circle', { cx, cy, r }, { light: true, ...o });

// ---- reusable parts -------------------------------------------------------
export const eye = (cx, cy, r, o = {}) => [
  ci(cx, cy, r, { f: 'w', ...o }),
  dot(cx + (o.look || 0) * r * 0.25, cy + r * 0.08, r * 0.55, o),
  hl(cx + (o.look || 0) * r * 0.25 - r * 0.18, cy - r * 0.14, r * 0.18, o),
];
export const eyes = (cx, cy, gap, r, o) => [...eye(cx - gap, cy, r, o), ...eye(cx + gap, cy, r, o)];
export const smile = (cx, cy, w, o) => op(`M${cx - w / 2} ${cy} Q${cx} ${cy + w * 0.55} ${cx + w / 2} ${cy}`, o);
export const grin = (cx, cy, w, o) => pa(`M${cx - w / 2} ${cy} Q${cx} ${cy + w * 0.75} ${cx + w / 2} ${cy} Z`, { f: 'd', ...o });
export const antenna = (x, y, len, r = 6, o) => [ln(x, y, x, y - len, o), ci(x, y - len - r + 1, r, { f: 'a', ...o })];
export const heart = (cx, cy, s, o) => pa(
  `M${cx} ${cy + s * 0.9} C${cx - s * 1.5} ${cy - s * 0.1} ${cx - s * 0.6} ${cy - s * 1.2} ${cx} ${cy - s * 0.35} ` +
  `C${cx + s * 0.6} ${cy - s * 1.2} ${cx + s * 1.5} ${cy - s * 0.1} ${cx} ${cy + s * 0.9} Z`, { f: 'a', ...o });
export const star = (cx, cy, r, o, n = 5, inner = 0.45) => {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n, rad = i % 2 ? r * inner : r;
    pts.push([+(cx + Math.cos(a) * rad).toFixed(2), +(cy + Math.sin(a) * rad).toFixed(2)]);
  }
  return pg(pts, { f: 'a', ...o });
};
export const bolt = (cx, cy, o) => dot(cx, cy, 2.6, o);
export const bolts = (pts, o) => pts.map(([x, y]) => bolt(x, y, o));
// A zig-zag spring (arms, necks) from (x1,y1) to (x2,y2).
export const spring = (x1, y1, x2, y2, n = 4, amp = 6, o) => {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  let d = `M${x1} ${y1}`;
  for (let i = 1; i <= n * 2; i++) {
    const t = i / (n * 2 + 1), s = i % 2 ? amp : -amp;
    d += ` L${(x1 + dx * t - uy * s).toFixed(1)} ${(y1 + dy * t + ux * s).toFixed(1)}`;
  }
  return op(d + ` L${x2} ${y2}`, o);
};
// A tapering tube along a cubic curve (tentacles, tails, trunks), with a round
// tip and optional ring lines across it. The start end is flat: tuck it behind
// another shape.
export const tube = (p0, c1, c2, p3, w0, w1, o = {}, rings = []) => {
  const at = (t) => {
    const u = 1 - t;
    return [0, 1].map((i) => u * u * u * p0[i] + 3 * u * u * t * c1[i] + 3 * u * t * t * c2[i] + t * t * t * p3[i]);
  };
  const N = 24, left = [], right = [], frame = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, [x, y] = at(t), [x2, y2] = at(Math.min(1, t + 0.01)), [x1, y1] = at(Math.max(0, t - 0.01));
    const len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / len, ny = (x2 - x1) / len, h = (w0 + (w1 - w0) * t) / 2;
    left.push([x + nx * h, y + ny * h]); right.push([x - nx * h, y - ny * h]); frame.push({ x, y, nx, ny, h });
  }
  const f = (p) => p.map((v) => v.toFixed(1)).join(' ');
  const d = `M${f(left[0])} ` + left.slice(1).map((p) => `L${f(p)}`).join(' ') +
    ` A${(w1 / 2).toFixed(1)} ${(w1 / 2).toFixed(1)} 0 0 1 ${f(right[N])} ` + right.slice(0, N).reverse().map((p) => `L${f(p)}`).join(' ') + ' Z';
  const ringLines = rings.map((t) => {
    const r = frame[Math.round(t * N)];
    return ln(+(r.x + r.nx * r.h).toFixed(1), +(r.y + r.ny * r.h).toFixed(1), +(r.x - r.nx * r.h).toFixed(1), +(r.y - r.ny * r.h).toFixed(1), { w: 3.5, z: o.z || 0 });
  });
  return [shape('path', { d }, o), ...ringLines];
};
export const flatten = (a) => a.flat(Infinity);

// ---- rendering -------------------------------------------------------------
const PALETTE_DEFAULT = { m: '#5ec8f2', s: '#ffd34d', a: '#ff6f61', d: '#3a3a5a', w: '#ffffff', g: '#a7f3d0', k: '#000' };

function attrs(a) {
  return Object.entries(a).map(([k, v]) => `${k}="${typeof v === 'number' ? +v.toFixed(2) : v}"`).join(' ');
}

// mode: 'step' (earlier steps grey, the newest step black), 'final' (all black),
//       'trace' (dotted grey to trace over), 'color' (cover art with fills),
//       'halo' (thick white outline, used under 'color' for a sticker look).
// weight multiplies every stroke (1.4 draws a bolder finished picture).
export function renderSVG(drawing, { upto = drawing.steps.length, mode = 'final', sw = SW, pal, scale = 1, weight = 1 } = {}) {
  const colors = { ...PALETTE_DEFAULT, ...(drawing.pal || {}), ...(pal || {}) };
  const items = [];
  let seq = 0;
  drawing.steps.slice(0, upto).forEach((step, si) => {
    flatten(step).forEach((e) => items.push({ e, si, seq: seq++ }));
  });
  items.sort((p, q) => p.e.z - q.e.z || p.seq - q.seq);
  const out = items.map(({ e, si }) => {
    const isNew = si === upto - 1;
    let ink = INK;
    if (mode === 'step' && !isNew) ink = OLD;
    if (mode === 'trace') ink = TRACE;
    const w = (e.w || sw) * scale * weight * (mode === 'trace' ? 0.8 : 1);
    const dash = mode === 'trace' ? ` stroke-dasharray="0.01 ${(w * 1.9).toFixed(2)}"` : '';
    if (mode === 'halo') { // white "sticker" outline drawn under a colour render
      if (e.light) return '';
      return `<${e.k} ${attrs(e.a)} fill="${e.open ? 'none' : '#fff'}" stroke="#fff" stroke-width="${(w * 3.2).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    if (e.light) return `<${e.k} ${attrs(e.a)} fill="#fff"/>`;
    if (e.solid) {
      const fill = mode === 'color' ? colors[e.f || 'k'] : ink;
      if (mode === 'trace') return `<${e.k} ${attrs(e.a)} fill="none" stroke="${ink}" stroke-width="${w}"${dash} stroke-linecap="round"/>`;
      return `<${e.k} ${attrs(e.a)} fill="${fill}"/>`;
    }
    const fill = e.open ? 'none' : mode === 'color' ? colors[e.f || 'm'] : '#fff';
    return `<${e.k} ${attrs(e.a)} fill="${fill}" stroke="${ink}" stroke-width="${w}"${dash} stroke-linecap="round" stroke-linejoin="round"/>`;
  });
  return out.join('');
}

// Points that bound a path's outline (control points included, so the box is
// a safe over-estimate). Arc commands contribute only their end points.
function pathPoints(d) {
  const pts = [], toks = d.match(/[A-Za-z]|-?\d*\.?\d+/g);
  let cmd = 'M', nums = [];
  const flush = () => {
    if (cmd.toUpperCase() === 'A') for (let i = 0; i + 6 < nums.length; i += 7) pts.push([nums[i + 5], nums[i + 6]]);
    else for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
    nums = [];
  };
  for (const t of toks) { if (/[A-Za-z]/.test(t)) { flush(); cmd = t; } else nums.push(+t); }
  flush();
  return pts;
}

// Bounding box [x0, y0, x1, y1] of the finished drawing, stroke included.
export function bounds(drawing, sw = SW) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y, r = 0) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
  for (const e of flatten(drawing.steps)) {
    const a = e.a, h = (e.w || sw) / 2;
    if (e.k === 'rect') { add(a.x, a.y, h); add(a.x + a.width, a.y + a.height, h); }
    else if (e.k === 'circle') { add(a.cx, a.cy, a.r + h); }
    else if (e.k === 'ellipse') { add(a.cx - a.rx, a.cy - a.ry, h); add(a.cx + a.rx, a.cy + a.ry, h); }
    else pathPoints(a.d).forEach(([x, y]) => add(x, y, h));
  }
  return [x0, y0, x1, y1];
}

// An <svg> sized to its container. fit=true crops the view to the finished
// drawing (so every step of one robot shares the same framing); otherwise the
// whole 200 x 200 box is shown. Padding keeps outlines from clipping.
export function svgBox(drawing, opts = {}, pad = 6) {
  let [x, y, w, h] = [-pad, -pad, 200 + 2 * pad, 200 + 2 * pad];
  if (opts.fit) {
    const [x0, y0, x1, y1] = bounds(drawing, opts.sw);
    const side = Math.max(x1 - x0, y1 - y0, opts.minSide || 120) + 2 * pad;
    [x, y, w, h] = [(x0 + x1 - side) / 2, (y0 + y1 - side) / 2, side, side];
    // Keep printed line weight the same whatever the zoom.
    opts = { ...opts, scale: side / (200 + 2 * pad) };
  }
  return `<svg viewBox="${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">${opts.halo ? renderSVG(drawing, { ...opts, mode: 'halo' }) : ''}${renderSVG(drawing, opts)}</svg>`;
}

// ---- more parts (added for the animal books) ---------------------------------
// A ring of n bumps (lion mane, wool, flower edge, cloud) of size b around radius r.
export const scallop = (cx, cy, r, n, b, o) => {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
    else {
      const m = a - Math.PI / n;
      d += ` Q${(cx + Math.cos(m) * (r + b * 2)).toFixed(1)} ${(cy + Math.sin(m) * (r + b * 2)).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  return pa(d + ' Z', o);
};
// A spiky arc (hedgehog back, sun crown): zig-zag between radius r0 and r1 from angle a0 to a1 (degrees, 0 = right, -90 = up), closed through the centre side at r0.
export const spikes = (cx, cy, r0, r1, n, a0, a1, o) => {
  const pts = [];
  for (let i = 0; i <= n * 2; i++) {
    const a = ((a0 + ((a1 - a0) * i) / (n * 2)) * Math.PI) / 180, r = i % 2 ? r1 : r0;
    pts.push([+(cx + Math.cos(a) * r).toFixed(1), +(cy + Math.sin(a) * r).toFixed(1)]);
  }
  return pg(pts, o);
};
// A point on a cubic curve, for placing spots and stripes along a tube.
export const bezier = (p0, c1, c2, p3, t) => {
  const u = 1 - t;
  return [0, 1].map((i) => u * u * u * p0[i] + 3 * u * u * t * c1[i] + 3 * u * t * t * c2[i] + t * t * t * p3[i]);
};
// A "pac-man" shape (crab claw, open beak): circle of radius r at (cx,cy) with a wedge cut out, opening toward `dir` degrees (0 = right, -90 = up).
export const pac = (cx, cy, r, dir, open = 50, o) => {
  const p = (a) => [(cx + Math.cos((a * Math.PI) / 180) * r).toFixed(1), (cy + Math.sin((a * Math.PI) / 180) * r).toFixed(1)];
  const [x1, y1] = p(dir - open / 2), [x2, y2] = p(dir + open / 2);
  return pa(`M${cx} ${cy} L${x1} ${y1} A${r} ${r} 0 1 0 ${x2} ${y2} Z`, o);
};
// Short strokes running inward from an ellipse's edge (zebra and tiger stripes). angles in degrees.
export const edgeStripes = (cx, cy, rx, ry, angles, len, o) => angles.map((deg) => {
  const a = (deg * Math.PI) / 180, k = 1 - len / Math.max(rx, ry);
  return ln(+(cx + Math.cos(a) * rx * 1.02).toFixed(1), +(cy + Math.sin(a) * ry * 1.02).toFixed(1), +(cx + Math.cos(a) * rx * k).toFixed(1), +(cy + Math.sin(a) * ry * k).toFixed(1), { w: 7, ...o });
});
// Toddler-friendly eyes: shiny dots (as in book 1) and a nose triangle.
export const shinyEye = (cx, cy, r = 6.5, o) => [dot(cx, cy, r, o), hl(cx - r * 0.3, cy - r * 0.35, r * 0.32, o)];
export const shinyEyes = (cx, cy, gap, r = 6.5, o) => [...shinyEye(cx - gap, cy, r, o), ...shinyEye(cx + gap, cy, r, o)];
export const noseTri = (cx, cy, w = 7, o) => sd(`M${cx - w} ${cy} L${cx + w} ${cy} L${cx} ${cy + w * 0.75} Z`, o);

// ---- cute ("kawaii") parts, added for How to Draw 300 Cute Things ------------
// An ellipse turned by deg degrees (clockwise), as a path.
export const rel = (cx, cy, rx, ry, deg = 0, o) => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), k = 0.5523;
  const P = (x, y) => `${(cx + x * c - y * s).toFixed(1)} ${(cy + x * s + y * c).toFixed(1)}`;
  return pa(`M${P(rx, 0)} C${P(rx, k * ry)} ${P(k * rx, ry)} ${P(0, ry)} C${P(-k * rx, ry)} ${P(-rx, k * ry)} ${P(-rx, 0)} ` +
    `C${P(-rx, -k * ry)} ${P(-k * rx, -ry)} ${P(0, -ry)} C${P(k * rx, -ry)} ${P(rx, -k * ry)} ${P(rx, 0)} Z`, o);
};
// A cute face centred on the eye line at (cx, cy); s scales it (1 = eyes 24 apart).
// mood: 'dot' (shiny eyes, small smile), 'joy' (closed ^ ^ eyes, open smile),
// 'calm' (closed eyes, small smile), 'wow' (shiny eyes, round mouth),
// 'cat' (shiny eyes, w mouth), 'wink'. cheeks / mouth: false leaves them out.
export const cute = (cx, cy, s = 1, { mood = 'dot', cheeks = true, mouth = true, gap = 12, ...o } = {}) => {
  const g = gap * s, r = 4.6 * s, my = cy + 7 * s, mw = 8 * s, t = { w: Math.max(2.4, 3.4 * s), ...o };
  const shiny = (x) => [dot(x, cy, r, o), hl(x - r * 0.32, cy - r * 0.36, r * 0.36, o)];
  const shut = (x) => op(`M${x - r} ${cy + r * 0.3} Q${x} ${cy - r * 1.1} ${x + r} ${cy + r * 0.3}`, t);
  const out = [];
  if (mood === 'joy' || mood === 'calm') out.push(shut(cx - g), shut(cx + g));
  else if (mood === 'wink') out.push(...shiny(cx - g), shut(cx + g));
  else out.push(...shiny(cx - g), ...shiny(cx + g));
  const mouths = {
    joy: () => pa(`M${cx - mw / 2} ${my - 1 * s} Q${cx} ${my + mw * 0.9} ${cx + mw / 2} ${my - 1 * s} Z`, { ...t, f: 'a' }),
    wow: () => el(cx, my + 1.5 * s, 3.2 * s, 3.8 * s, { ...t, f: 'a' }),
    cat: () => op(`M${cx - mw / 2} ${my - 1 * s} Q${cx - mw / 4} ${my + 4 * s} ${cx} ${my - 1 * s} Q${cx + mw / 4} ${my + 4 * s} ${cx + mw / 2} ${my - 1 * s}`, t),
    smile: () => op(`M${cx - mw / 2} ${my - 1 * s} Q${cx} ${my + mw * 0.55} ${cx + mw / 2} ${my - 1 * s}`, t),
  };
  if (mouth) out.push((mouths[mood] || mouths.smile)());
  if (cheeks) out.push(el(cx - g - 6.5 * s, cy + 6 * s, 4 * s, 2.5 * s, { ...t, f: 'a' }), el(cx + g + 6.5 * s, cy + 6 * s, 4 * s, 2.5 * s, { ...t, f: 'a' }));
  return out;
};
// A pointed leaf from its stalk end (x, y), len long, pointing deg degrees
// (0 = right, -90 = up), with an optional middle vein.
export const leaf = (x, y, len, deg, wid = 0.42, o = {}, vein = true) => {
  const a = (deg * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, h = len * wid;
  const P = (t, n) => `${(x + ux * len * t + nx * n).toFixed(1)} ${(y + uy * len * t + ny * n).toFixed(1)}`;
  const shapeEl = pa(`M${P(0, 0)} Q${P(0.45, h * 1.1)} ${P(1, 0)} Q${P(0.45, -h * 1.1)} ${P(0, 0)} Z`, { f: 'g', ...o });
  return vein ? [shapeEl, op(`M${P(0.08, 0)} L${P(0.72, 0)}`, { w: 3, z: o.z || 0 })] : [shapeEl];
};
// A drop (rain, water, juice) with its round bottom at (cx, cy + r) and point at the top.
export const drop = (cx, cy, r, o) => pa(`M${cx} ${cy - r * 1.7} Q${cx + r * 0.3} ${cy - r * 0.9} ${cx + r} ${cy} A${r} ${r} 0 1 1 ${cx - r} ${cy} Q${cx - r * 0.3} ${cy - r * 0.9} ${cx} ${cy - r * 1.7} Z`, o);
// A wheel: tyre plus hub.
export const wheel = (cx, cy, r, o = {}) => [ci(cx, cy, r, { f: 'd', ...o }), ci(cx, cy, r * 0.42, { f: 'w', ...o })];
// n petals (rotated ellipses) around (cx, cy), each len long, starting at angle a0 (degrees).
export const petals = (cx, cy, n, r, len, wid, o = {}, a0 = -90) => Array.from({ length: n }, (_, i) => {
  const a = a0 + (360 / n) * i, rad = (a * Math.PI) / 180, d = r + len / 2;
  return rel(+(cx + Math.cos(rad) * d).toFixed(1), +(cy + Math.sin(rad) * d).toFixed(1), len / 2, wid / 2, a, { f: 's', ...o });
});
// A four-point sparkle.
export const sparkle = (cx, cy, r, o) => pa(`M${cx} ${cy - r} Q${cx + r * 0.16} ${cy - r * 0.16} ${cx + r} ${cy} Q${cx + r * 0.16} ${cy + r * 0.16} ${cx} ${cy + r} ` +
  `Q${cx - r * 0.16} ${cy + r * 0.16} ${cx - r} ${cy} Q${cx - r * 0.16} ${cy - r * 0.16} ${cx} ${cy - r} Z`, { f: 's', w: 3, ...o });
// A round-cornered polygon through pts (corner radius r), for soft triangles and blocks.
export const rpg = (pts, r, o) => {
  const n = pts.length, f = (v) => v.toFixed(1);
  let d = '';
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(r, la / 2, lb / 2);
    const p1 = [p[0] + ((a[0] - p[0]) * k) / la, p[1] + ((a[1] - p[1]) * k) / la], p2 = [p[0] + ((b[0] - p[0]) * k) / lb, p[1] + ((b[1] - p[1]) * k) / lb];
    d += `${i ? 'L' : 'M'}${f(p1[0])} ${f(p1[1])} Q${p[0]} ${p[1]} ${f(p2[0])} ${f(p2[1])} `;
  }
  return pa(d + 'Z', o);
};
