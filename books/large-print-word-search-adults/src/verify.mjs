// Independent checks on the built book (run after build.mjs and cover.mjs):
//  1. every grid is re-solved from the letters alone: each word is found exactly once
//     (8 directions) and at exactly the path the answer key shades;
//  2. no blocklisted string reads in any row, column or diagonal, either way;
//  3. the PDF text of every puzzle page lists that puzzle's words;
//  4. page size, page count parity, ink stays 0.25 in inside every page edge.
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAll } from './generate.mjs';
import { DIRS, BLOCKLIST, isInsideAllowed } from '../../toolkit/wordsearch.mjs';
import { ALLOWED } from './puzzles.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { puzzles, problems } = buildAll();
const bad = [...problems];
const at = (g, r, c) => (g[r] && g[r][c]) || '';
for (const p of puzzles) {
  const { grid, n } = p;
  for (const w of p.words) {
    const hits = [];
    for (const [dr, dc] of DIRS.all) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      let s = ''; for (let i = 0; i < w.length; i++) s += at(grid, r + dr * i, c + dc * i);
      if (s === w) hits.push([...Array(w.length)].map((_, i) => `${r + dr * i},${c + dc * i}`).sort().join(' '));
    }
    const uniq = [...new Set(hits)];
    const key = p.placed.find((x) => x.word === w).cells.map(([r, c]) => `${r},${c}`).sort().join(' ');
    if (uniq.length !== 1 || uniq[0] !== key) bad.push(`#${p.num} ${w}: found ${uniq.length} times or key mismatch`);
  }
  for (const [dr, dc] of DIRS.all) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    for (const t of BLOCKLIST) { let s = ''; for (let i = 0; i < t.length; i++) s += at(grid, r + dr * i, c + dc * i); if (s === t) { const cells = [...Array(t.length)].map((_, i) => [r + dr * i, c + dc * i]); if (!isInsideAllowed({ cells }, p.placed, ALLOWED)) bad.push(`#${p.num}: blocklisted ${t} at ${r},${c}`); } }
  }
}
const pdf = join(ROOT, 'interior.pdf');
const info = execFileSync('pdfinfo', [pdf]).toString();
const pages = +info.match(/Pages:\s+(\d+)/)[1];
if (!/612 x 792 pts/.test(info)) bad.push('page size is not 8.5 x 11 in');
if (pages % 2) bad.push('odd page count');
if (pages < 110 || pages > 160) bad.push(`page count ${pages} outside 110-160`);
if (puzzles.length !== 100) bad.push(`${puzzles.length} puzzles, expected 100`);
const fonts = execFileSync('pdffonts', [pdf]).toString().split('\n').slice(2).filter(Boolean);
for (const f of fonts) { if (!/\s(yes)\s+(yes|no)\s+(yes|no)\s+\d+\s+\d+\s*$/.test(f) || /Type 3/.test(f)) bad.push(`font not embedded as outlines: ${f}`); }
const cellIn = { 12: 0.52, 13: 0.5, 15: 0.45 };
for (const p of puzzles) { if (p.cell < 0.45 || p.cell * 0.66 * 72 < 20) bad.push(`#${p.num}: cell/font too small`); if (p.n > 15) bad.push(`#${p.num}: grid over 15`); if (p.words.length < 15 || p.words.length > 20) bad.push(`#${p.num}: word count`); }
for (const p of puzzles) {
  const txt = execFileSync('pdftotext', ['-f', String(4 + p.num), '-l', String(4 + p.num), pdf, '-']).toString();
  for (const w of p.words) if (!txt.includes(w)) bad.push(`#${p.num}: ${w} missing from its PDF page`);
}
const margins = JSON.parse(execFileSync('python3', ['-c', `
import subprocess,json,glob,os,tempfile
from PIL import Image, ImageChops
d=tempfile.mkdtemp(); subprocess.run(['pdftoppm','-r','50','-png','${pdf}',d+'/p'],check=True)
worst=9
for f in sorted(glob.glob(d+'/p-*.png')):
    im=Image.open(f).convert('L'); bb=ImageChops.invert(im).point(lambda v:255 if v>40 else 0).getbbox()
    w,h=im.size; m=min(bb[0],bb[1],w-bb[2],h-bb[3])/50
    worst=min(worst,m)
print(json.dumps(worst))`]).toString());
if (margins < 0.25) bad.push(`ink comes within ${margins.toFixed(2)} in of a page edge`);
console.log(`${puzzles.length} puzzles, ${pages} pages, closest ink to an edge ${margins.toFixed(2)} in`);
console.log(bad.length ? 'PROBLEMS:\n' + bad.join('\n') : 'VERIFY OK');
process.exit(bad.length ? 1 : 0);
