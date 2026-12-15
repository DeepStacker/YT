// Shared pieces for full wraparound KDP paperback covers: geometry from
// KDP's formula, background pattern, outlined title text, colour stickers,
// spine text, and the print-to-PDF + front preview step.
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { svgBox, renderSVG, star } from './draw.mjs';
import { fontFaces } from './page.mjs';
import { printPDF } from './chrome.mjs';

const PER_PAGE_WHITE = 0.002252; // spine inches per page: black ink on white paper (KDP)

// All measurements in inches. Page count comes from the built interior PDF,
// so the spine always matches the interior.
export function coverGeometry(root, trim = { w: 8.5, h: 11 }) {
  const pages = +execFileSync('pdfinfo', [join(root, 'interior.pdf')]).toString().match(/Pages:\s+(\d+)/)[1];
  const BLEED = 0.125, SPINE = pages * PER_PAGE_WHITE;
  const W = BLEED + trim.w + SPINE + trim.w + BLEED, H = BLEED + trim.h + BLEED;
  return { pages, BLEED, TRIM: trim, SPINE, W, H, BACK_X: BLEED, SPINE_X: BLEED + trim.w, FRONT_X: BLEED + trim.w + SPINE, SAFE: 0.375 };
}

// A quiet scatter of dots and stars in one solid colour (no transparency).
export function pattern(g, color, seed = 7) {
  const items = [];
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 140; i++) {
    const x = rnd() * g.W * 20, y = rnd() * g.H * 20, s = 3 + rnd() * 5;
    items.push(i % 3 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s * 0.5).toFixed(1)}" fill="${color}"/>`
      : renderSVG({ steps: [[star(x, y, s * 1.6)]] }, { mode: 'color', pal: { a: color } }).replace(/stroke="#000"/, `stroke="${color}"`));
  }
  return `<svg style="position:absolute;inset:0;width:${g.W}in;height:${g.H}in" viewBox="0 0 ${(g.W * 20).toFixed(1)} ${(g.H * 20).toFixed(1)}">${items.join('')}</svg>`;
}

// Outlined title text (SVG so the outline is a real stroke).
export const outlined = (text, size, fill, stroke, sw, width, height, ls = 0) => `<svg width="${width}in" height="${height}in" viewBox="0 0 ${width * 72} ${height * 72}" style="display:block;margin:0 auto">
<text x="50%" y="${height * 72 * 0.8}" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="${size}" letter-spacing="${ls}"
 fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke">${text}</text></svg>`;

// A colour drawing with a white sticker outline, placed in inches.
export const sticker = (drawing, x, y, size, rot = 0) => `<div class="art" style="position:absolute;left:${x}in;top:${y}in;width:${size}in;height:${size}in;transform:rotate(${rot}deg)">${svgBox(drawing, { mode: 'color', fit: true, halo: true }, 16)}</div>`;

// Spine band with centred text (KDP allows spine text from 79 pages; the font
// size keeps well over 1/16 in clear of each fold).
export function spine(g, text, bg, color = '#fff') {
  const t = g.pages >= 79 ? `<div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(90deg);white-space:nowrap;color:${color};font:600 ${Math.min(9, g.SPINE * 72 * 0.5).toFixed(1)}pt 'Fredoka';letter-spacing:.04em">${text}</div>` : '';
  return `<div style="position:absolute;left:${g.SPINE_X}in;top:0;width:${g.SPINE}in;height:${g.H}in;background:${bg}">${t}</div>`;
}

// Writes build/cover.html, cover.pdf and cover-preview.png (front at the trim line).
export function writeCover(root, g, bg, body) {
  const build = join(root, 'build');
  mkdirSync(build, { recursive: true });
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Cover</title><style>
${fontFaces}
@page{size:${g.W.toFixed(4)}in ${g.H}in;margin:0}
html,body{margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.art>svg{width:100%;height:100%;display:block}
.sheet{position:relative;width:${g.W.toFixed(4)}in;height:${g.H}in;overflow:hidden;background:${bg}}
</style></head><body><div class="sheet">${body}</div></body></html>`;
  const htmlFile = join(build, 'cover.html');
  writeFileSync(htmlFile, html);
  printPDF(htmlFile, join(root, 'cover.pdf'));
  const dpi = 150;
  execFileSync('pdftoppm', ['-r', String(dpi), '-png', '-singlefile', join(root, 'cover.pdf'), join(build, 'cover-full')]);
  const x = Math.round(g.FRONT_X * dpi), y = Math.round(g.BLEED * dpi), w = Math.round(g.TRIM.w * dpi), h = Math.round(g.TRIM.h * dpi);
  execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(join(build, 'cover-full.png'))}).crop((${x},${y},${x + w},${y + h})).save(${JSON.stringify(join(root, 'cover-preview.png'))})`]);
  return { pages: g.pages, spine: +g.SPINE.toFixed(4), coverWidth: +g.W.toFixed(4), coverHeight: g.H };
}
