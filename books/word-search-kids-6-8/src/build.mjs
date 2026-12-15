// Builds the interior of "Word Search for Kids Ages 6-8" as a KDP-ready PDF:
// 8.5 x 11 in, black & white, no bleed, mirrored margins, fonts embedded.
// 100 pages: 4 front, 80 puzzles, 1 make-your-own, 14 answer key, 1 certificate.
// Usage: node src/build.mjs   -> interior.pdf (+ build/interior.html)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, LEVELS } from './puzzles.mjs';
import { BOOK } from './book.mjs';
import { buildAll } from './generate.mjs';
import { documentHTML } from '../../toolkit/page.mjs';
import { printPDF } from '../../toolkit/chrome.mjs';
import { copyrightPage } from '../../toolkit/stepbook.mjs';
import { gridHTML, wordList, puzzlePage, keyPage, stars, wsCss } from '../../toolkit/wordsearch.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = join(ROOT, 'build');
mkdirSync(BUILD, { recursive: true });

const TRIM = { w: 8.5, h: 11 };
// KDP minimums for 24-150 pages: inside 0.375 in, outside/top/bottom 0.25 in.
const MARGINS = { top: 0.5, bottom: 0.45, outside: 0.5, inside: 0.7 };
const MAX_PAGES = 110; // flat printing cost up to here

const { puzzles, problems } = buildAll();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

const FRONT = 4;
const pageOf = (num) => FRONT + num;
const pno = '<div class="pno">{{n}}</div>';
const arrow = (dx, dy) => { // small direction arrow, drawn (no font glyphs needed)
  const a = Math.atan2(dy, dx) * 180 / Math.PI;
  return `<svg width="34" height="34" viewBox="-17 -17 34 34"><g transform="rotate(${a})"><line x1="-12" y1="0" x2="8" y2="0" stroke="#111" stroke-width="4" stroke-linecap="round"/><polygon points="14,0 5,-8 5,8" fill="#111"/></g></svg>`;
};

function titlePage() {
  const rows = ['SKYWORDQ', 'UNDAYXPT', 'NFINDMEL', 'DTHEMRAB', 'AFUNKSTO', 'WOINSPUL', 'ITARBONG', 'BEAMQDOW'].map((r) => r.split(''));
  const hi = [{ cells: [[0, 3], [0, 4], [0, 5], [0, 6]] }, { cells: [[2, 1], [2, 2], [2, 3], [2, 4]] }, { cells: [[4, 1], [4, 2], [4, 3]] }];
  return `<div class="center" style="padding-top:.55in">
<div class="f" style="font-size:78pt;line-height:.98">Word<br>Search</div>
<div class="f" style="font-size:34pt;margin-top:.12in">for Kids</div>
<div style="display:inline-block;margin-top:.2in;border:3pt solid #111;border-radius:.3in;padding:.05in .4in .09in;font:600 30pt 'Fredoka'">Ages 6-8</div>
<div style="margin-top:.2in;display:flex;justify-content:center">${gridHTML(rows, 0.42, { hi, font: 0.62 })}</div>
<div class="f" style="font-size:21pt;margin-top:.3in;font-weight:500">80 themed puzzles with big letters,<br>fun facts and an answer key</div>
<div class="f" style="position:absolute;bottom:.55in;left:0;right:0;font-size:19pt">${BOOK.imprint}</div></div>`;
}

function howToPage() {
  const ex = [['C', 'A', 'T', 'P', 'M', 'S'], ['O', 'W', 'K', 'E', 'N', 'U'], ['W', 'D', 'B', 'N', 'O', 'N'], ['L', 'F', 'I', 'S', 'H', 'Z'], ['R', 'U', 'G', 'X', 'T', 'Q'], ['V', 'D', 'O', 'G', 'A', 'J']];
  const hi = [{ cells: [[0, 0], [0, 1], [0, 2]] }, { cells: [[0, 5], [1, 5], [2, 5]] }, { cells: [[3, 1], [3, 2], [3, 3], [3, 4]] }, { cells: [[5, 1], [5, 2], [5, 3]] }];
  const step = (n, t) => `<div style="display:flex;gap:.14in;align-items:center;margin:.1in 0;font:700 14.5pt/1.3 'Nunito'"><div style="width:.38in;height:.38in;border-radius:50%;background:#111;color:#fff;font:600 16pt 'Fredoka';display:flex;align-items:center;justify-content:center;flex:none">${n}</div><div>${t}</div></div>`;
  return `<div style="font:600 15pt 'Fredoka'">This book belongs to <span style="display:inline-block;border-bottom:1.6pt solid #111;width:3.6in"></span></div>
<h1 style="font-size:44pt;margin-top:.3in">How to Play</h1>
${step(1, 'Look at the word list at the bottom of the page.')}
${step(2, 'Hunt for each word in the letter grid.')}
${step(3, 'Circle the word when you find it, then tick its circle in the list.')}
${step(4, 'Stuck? Look for the first letter. Check the answer key at the back only after you have tried!')}
<div style="display:flex;gap:.4in;margin-top:.25in;align-items:center">
<div>${gridHTML(ex, 0.52, { hi, font: 0.62 })}</div>
<div style="font:700 13pt/1.35 'Nunito'">${wordList(['CAT', 'FISH', 'DOG', 'SUN'], 15, 1)}<div style="margin-top:.14in">Can you find CAT, SUN, FISH and DOG in this practice grid? They are shaded for you.</div></div></div>
<h2 style="font-size:22pt;margin:.28in 0 .08in">Five levels, getting trickier</h2>
<div style="font:700 12.5pt/1.5 'Nunito'">
<div style="display:flex;align-items:center;gap:.1in">${arrow(1, 0)}${arrow(0, 1)} <span><b>Levels 1 and 2:</b> small grids; words go across and down.</span></div>
<div style="display:flex;align-items:center;gap:.1in">${arrow(1, 1)}${arrow(1, -1)} <span><b>Levels 3 and 4:</b> bigger grids; words also go slanted.</span></div>
<div style="display:flex;align-items:center;gap:.1in">${arrow(-1, 0)}${arrow(-1, 1)} <span><b>Level 5:</b> words can go any way, even backwards!</span></div></div>
${pno}`;
}

function contentsPage() {
  let n = 0;
  const rows = THEMES.map((t, ti) => {
    const first = pageOf(n + 1); n += t.puzzles.length; const last = pageOf(n);
    return `<div style="display:flex;align-items:center;gap:.12in;border-bottom:1.2pt dotted #888;padding:.12in 0;font:600 14pt 'Fredoka'"><span style="flex:1">${t.name}</span><span style="white-space:nowrap">${stars(Math.floor(ti / 4) + 1, 5, 11)}</span><span style="width:.85in;text-align:right">${first}-${last}</span></div>`;
  });
  return `<h1 style="font-size:40pt">Puzzle Themes</h1>
<div class="n" style="font:700 12.5pt 'Nunito';margin:.08in 0 .2in;color:#333">Each theme has 4 puzzles. The stars show the level (1 to 5 stars).</div>
<div style="display:grid;grid-template-columns:1fr 1fr;column-gap:.4in">${rows.map((r) => r).join('')}</div>
<div class="n" style="margin-top:.35in;border:2pt dashed #888;border-radius:.2in;padding:.15in .25in;font:700 13pt/1.4 'Nunito'"><b>For grown-ups:</b> word searches build spelling, letter recognition, focus and patience. All words are common 3 to 8 letter words, and every puzzle has one fun fact or a drawing box. Page ${pageOf(81)} is a make-your-own page, and the answer key starts on page ${pageOf(82)}.</div>${pno}`;
}

function makeYourOwnPage() {
  const blank = Array.from({ length: 12 }, () => Array(12).fill('&nbsp;'));
  return `<h1 style="font-size:34pt">Make Your Own Word Search!</h1>
<div class="n" style="font:700 13pt/1.35 'Nunito';margin:.08in 0 .15in">1. Pick a theme and write 8 words below. &nbsp; 2. Hide the words in the grid, across or down. &nbsp; 3. Fill the empty boxes with any letters. &nbsp; 4. Ask a friend to find them!</div>
<div style="display:flex;justify-content:center">${gridHTML(blank, 0.5, { font: 0.6 })}</div>
<div style="margin-top:.25in;display:grid;grid-template-columns:repeat(4,1fr);gap:.18in .25in">${Array.from({ length: 8 }, () => '<div style="border-bottom:1.8pt solid #111;height:.32in"></div>').join('')}</div>${pno}`;
}

function certificatePage() {
  const star = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 20 20"><polygon fill="#111" points="10,1 12.6,7.2 19,7.6 14,11.8 15.6,18.2 10,14.7 4.4,18.2 6,11.8 1,7.6 7.4,7.2"/></svg>`;
  return `<div style="position:absolute;inset:.1in 0 .5in 0;border:5pt solid #111;border-radius:.3in;outline:2pt solid #111;outline-offset:-.14in" class="center">
<div style="margin-top:.7in;display:flex;justify-content:center;gap:.2in">${star(40)}${star(60)}${star(40)}</div>
<div class="f" style="font-size:54pt;line-height:1.02;margin-top:.25in">Word Search<br>Champion</div>
<p style="font-size:15pt;margin:.45in 0 .1in">This certificate is proudly given to</p>
<div class="line" style="width:5in;height:.5in"></div>
<p style="font-size:15pt;margin:.4in .6in .1in;line-height:1.4">for hunting down every word in 80 puzzles with a sharp eye and a lot of patience!</p>
<div style="display:flex;justify-content:center;gap:1in;margin-top:.9in;font:600 13pt 'Fredoka'"><div><div class="line" style="width:2.2in;height:.35in"></div><div>Date</div></div><div><div class="line" style="width:2.2in;height:.35in"></div><div>Signed</div></div></div>
<div class="f" style="font-size:19pt;margin-top:.9in">${BOOK.imprint}</div></div>${pno}`;
}

const puzzlePages = puzzles.map((p) => puzzlePage({ ...p, levelCount: 5, cell: Math.min(0.6, 5.8 / p.n) }));
const keyPages = [];
for (let i = 0; i < puzzles.length; i += 6) { const chunk = puzzles.slice(i, i + 6); keyPages.push(keyPage(chunk.map((p) => ({ ...p, title: p.title })), chunk[0].num, chunk.at(-1).num)); }

const pages = [titlePage(), copyrightPage(BOOK), howToPage(), contentsPage(), ...puzzlePages, makeYourOwnPage(), ...keyPages, certificatePage()];
if (pages.length > MAX_PAGES) throw new Error(`${pages.length} pages: over the flat-cost limit of ${MAX_PAGES}`);
if (pages.length % 2) throw new Error(`${pages.length} pages: must be even`);

const css = `${wsCss}
h1,h2,h3,.f{font-family:'Fredoka',sans-serif;font-weight:600;margin:0}
.line{border-bottom:1.6pt solid #111;display:inline-block}`;
const html = documentHTML({ title: BOOK.title, trim: TRIM, margins: MARGINS, css, pages });
writeFileSync(join(BUILD, 'interior.html'), html);
printPDF(join(BUILD, 'interior.html'), join(ROOT, 'interior.pdf'));
console.log(`interior.pdf: ${pages.length} pages, ${puzzles.length} puzzles, key pages ${keyPages.length}`);
