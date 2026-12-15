// Real Footage shot list (2026-11-29: shared by every Real Footage video; a video's src/shots.js is one line,
// `export { buildShots } from './core/reel.js';`). footage.py build already placed every picture on the narration's clock
// (data/broll.json "shots": line, n, t0, t1, kind) and cut the clips into frames; this file draws everything else:
//  - stills ("image" / "commons" pictures: screen captures and photos), drawn sharp at any zoom with a quick punch-in from
//    "from" to "to" ([cx, cy, zoom]: the image point at the frame's focus, 0..1; zoom 1 = image as wide as the frame, or
//    covering it with "fit": "cover"), then a slow drift, over a blurred, darkened copy of themselves where they don't fill;
//  - plain "color" grounds for full-frame motion graphics;
//  - overlays ("over", core/graphics.js) on any picture, each appearing on its "on" word (else with the picture);
//  - the source credit of a still ("credit"), small, top centre; the line's "show" pills (the original format).
// Sound: a soft whoosh on each line's cut, a lighter one on cuts inside a line, a pop on each overlay.
import { W, H, ctx, clamp, lerp, seg, eo, eob } from './lib.js';
import { T, Wd, tr } from './timing.js';
import { pill, label } from './look2d.js';
import { overlay, pillLabel } from './graphics.js';

const IMG = new Map();
/** load a still once, with a small blurred copy for its background */
export function loadImage(src) {
  if (!IMG.has(src)) IMG.set(src, new Promise((res, rej) => {
    const im = new Image(); im.onload = () => {
      const b = document.createElement('canvas'); b.width = 108; b.height = 192; const c = b.getContext('2d');
      const s = Math.max(b.width / im.width, b.height / im.height); c.filter = 'blur(6px) brightness(0.32) saturate(1.3)';
      c.drawImage(im, (b.width - im.width * s) / 2, (b.height - im.height * s) / 2, im.width * s, im.height * s);
      res({ im, blur: b });
    }; im.onerror = () => rej(new Error(`missing picture ${src}`)); im.src = src;
  }));
  return IMG.get(src);
}

function stillState(sp, lt) {   // [cx, cy, z] at time lt: a quick ease-out punch from "from" to "to", then a slow drift
  const to = sp.to ?? [0.5, 0.5, 1], from = sp.from ?? [to[0], to[1], to[2] / 1.12];
  const k = eo(seg(lt, 0, sp.punch ?? 0.45)), drift = 1 + (sp.drift ?? 0.03) * lt;
  return [lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k) * drift];
}

export function buildShots(script, BR) {
  const S = [], CUES = [], cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const recs = BR.shots || script.lines.map((ln, i) => ({ line: i, n: 0, t0: i ? T.lines[i].start - 0.08 : 0, kind: 'clip' }));   // broll.json from before 2026-11-29
  recs.forEach((r, k) => {
    const ln = script.lines[r.line], sp = (ln.shots || [ln])[r.n] || {}, at = r.t0;
    const show = r.n === 0 ? (ln.show || []).map((s) => ({ ...s, t: (s.on ? Wd(s.on, r.line) : T.lines[r.line].start + 0.2) - at })) : [];
    const over = (sp.over || []).map((o) => ({ ...o, t: (o.on ? Wd(o.on, r.line) : at) - at - (o.pre ?? (r.kind === 'color' && !o.on ? 0.15 : 0)) }));   // "pre": already that far into its entrance (a hook's first frame shows it whole)
    const src = r.kind === 'image' ? (r.file || sp.file || sp.image) : null;
    S.push({
      id: `S${String(r.line + 1).padStart(2, '0')}${r.n ? String.fromCharCode(96 + r.n) : ''}`, at, kind: r.kind, f0: r.f0, src, note: sp.clip || sp.image || sp.commons || sp.color || (sp.id ? `pixabay ${sp.id}` : ''),
      async prepare() { if (src) await loadImage(src); },
      draw(lt, d, t, still) {   // still = the loaded image ({ im, blur }) for image shots
        let map = null, scale = 1;
        if (r.kind === 'color') { ctx.fillStyle = sp.color; ctx.fillRect(0, 0, W, H); if (sp.glow !== false) { const g = ctx.createRadialGradient(540, 760, 50, 540, 760, 1100); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } }
        else if (still) {
          const { im, blur } = still, base = sp.fit === 'cover' ? Math.max(W / im.width, H / im.height) : sp.fit === 'height' ? H / im.height : W / im.width;
          const [cx, cy, z] = stillState(sp, lt), s = base * z, fy = sp.y ?? (sp.fit === 'cover' ? 960 : 820);   // the focus point sits at (540, y): above the captions (a covering photo stays centred, so it fills the frame)
          const x0 = 540 - cx * im.width * s, y0 = fy - cy * im.height * s, w = im.width * s, h = im.height * s;
          if (x0 > 0 || y0 > 0 || x0 + w < W || y0 + h < H) { ctx.drawImage(blur, 0, 0, W, H); ctx.fillStyle = sp.ground ?? 'rgba(8,12,22,0.62)'; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 16; ctx.fillStyle = '#fff'; ctx.fillRect(x0, y0, w, h); ctx.restore(); }
          ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x0, y0, w, h);
          map = (ix, iy) => [x0 + ix * w, y0 + iy * h]; scale = w;
          if (sp.dim) { ctx.fillStyle = `rgba(0,0,0,${sp.dim})`; ctx.fillRect(0, 0, W, H); }
        }
        if (r.kind !== 'clip' || sp.shade) { const g = ctx.createLinearGradient(0, 1250, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${sp.shade ?? 0.45})`); ctx.fillStyle = g; ctx.fillRect(0, 1250, W, H - 1250); }   // the captions read on white pages too
        for (const o of over) overlay(o, lt - o.t, map, scale);
        let row = 0;
        for (const s of show) {
          const k = eob(seg(lt, s.t, s.t + 0.25));
          if (s.pill) pill(tr(s.pill), s.x ?? 540, s.y ?? 330 + 140 * row++, k, s.color || '#FFD43B');
          else if (s.label) label(tr(s.label), s.x ?? 540, s.y ?? 560, s.tx ?? s.x ?? 540, s.ty ?? (s.y ?? 560) + 160, k);
        }
        if (sp.credit || r.credit) { ctx.save(); ctx.globalAlpha = 0.9; pillLabel(sp.credit ? `SOURCE: ${sp.credit}`.toUpperCase() : `PHOTO: ${r.credit}`, 540, sp.creditY ?? 236, 1, '#FFFFFF', 'rgba(11,12,16,0.72)', 24); ctx.restore(); }
      },
    });
    if (k) cue(at, 'whoosh', { gain: r.n ? 0.16 : 0.32, dur: r.n ? 0.22 : 0.32 });
    over.forEach((o) => cue(at + Math.max(0, o.t), o.g === 'stamp' ? 'thud' : 'pop', { gain: 0.4 }));
    show.forEach((s) => cue(at + s.t, 'pop', { gain: 0.55 }));
  });
  return { shots: S, cues: CUES };
}
