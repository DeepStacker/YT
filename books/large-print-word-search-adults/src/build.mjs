// Builds the interior of "Large Print Word Search for Adults" as a KDP-ready PDF:
// 8.5 x 11 in, black & white, no bleed, mirrored margins, fonts embedded.
// 156 pages: 4 front, 100 puzzles, 1 notes page, 50 answer-key pages (2 large grids each), 1 certificate.
// Usage: node src/build.mjs   -> interior.pdf (+ build/interior.html)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES } from './puzzles.mjs';
import { BOOK } from './book.mjs';
import { buildAll } from './generate.mjs';
import { documentHTML } from '../../toolkit/page.mjs';
import { printPDF } from '../../toolkit/chrome.mjs';
import { gridHTML, wordList, largePrintPage, largeKeyPage, wsLargeCss } from '../../toolkit/wordsearch.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = join(ROOT, 'build');
mkdirSync(BUILD, { recursive: true });

const TRIM = { w: 8.5, h: 11 };
// KDP minimums for 24-150 pages: inside 0.375 in, outside/top/bottom 0.25 in.
const MARGINS = { top: 0.45, bottom: 0.62, outside: 0.5, inside: 0.7 };
const MAX_PAGES = 160; // printing cost $1.00 + $0.017 a page; the answer key is large print too

const { puzzles, problems } = buildAll();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

const FRONT = 4;
const pageOf = (num) => FRONT + num;
const pno = '<div class="pno">{{n}}</div>';

function titlePage() {
  const rows = ['RADIOQTEV', 'JUKEBOXLP', 'MILKSHAKE', 'DRIVEINTV', 'VINYLSOCK', 'DINERPOPS', 'CHROMEFIN', 'TWISTBOOM', 'ATOMICFUN'].map((r) => r.split(''));
  const hi = [{ cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] }, { cells: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6]] }, { cells: [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8]] }];
  return `<div class="center" style="padding-top:.5in">
<div class="f" style="font-size:36pt;letter-spacing:.06em">LARGE PRINT</div>
<div class="f" style="font-size:70pt;line-height:1;margin-top:.04in">Word Search</div>
<div class="f" style="font-size:36pt;margin-top:.04in">for Adults</div>
<div style="margin:.28in auto 0;display:inline-block;border:3.5pt solid #111;border-radius:.26in;padding:.07in .4in .11in;font:600 26pt 'Fredoka'">Remember When</div>
<div style="margin-top:.3in;display:flex;justify-content:center">${gridHTML(rows, 0.52, { hi, font: 0.64, border: '#777', outer: 3 })}</div>
<div class="f" style="font-size:21pt;margin-top:.22in;font-weight:500;line-height:1.3">100 nostalgic puzzles from the<br>1950s to the 1980s</div>
<div class="f" style="font-size:17pt;margin-top:.14in;font-weight:500">${BOOK.tagline}</div>
<div class="f" style="font-size:19pt;margin-top:.28in">${BOOK.imprint}</div></div>`;
}

function copyright() {
  return `<div class="n" style="position:absolute;bottom:.6in;left:0;right:.6in;font:600 16pt/1.3 'Nunito'">
<p><b>${BOOK.title}</b><br>${BOOK.subtitle}</p>
<p>Copyright &copy; 2026 Peel the Stack. All rights reserved.</p>
<p>Published by Peel the Stack under the ${BOOK.imprint} imprint. First edition, 2026.</p>
<p>No part of this book may be reproduced, stored or shared in any form without written permission from the
publisher, except that the buyer may copy pages for personal use.</p>
<p>All puzzles, word lists and facts are original. The letter grids were made by a computer program and checked by a second
program: every listed word appears exactly once. Words describe everyday things of the period in general terms and do not refer to any
brand, product or person.</p>
<p>Fonts: Fredoka and Nunito, used under the SIL Open Font License.</p></div>${pno}`;
}

function howToPage() {
  const ex = [['R', 'A', 'D', 'I', 'O', 'M'], ['K', 'V', 'S', 'N', 'W', 'U'], ['D', 'I', 'N', 'E', 'R', 'T'], ['L', 'N', 'F', 'P', 'Q', 'A'], ['C', 'Y', 'S', 'O', 'D', 'A'], ['B', 'L', 'J', 'G', 'H', 'K']];
  const hi = [{ cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] }, { cells: [[1, 1], [2, 1], [3, 1], [4, 1]] }, { cells: [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4]] }, { cells: [[4, 5], [4, 4], [4, 3], [4, 2]] }];
  const step = (n, t) => `<div style="display:flex;gap:.16in;align-items:center;margin:.12in 0;font:700 16.5pt/1.3 'Nunito'"><div style="width:.4in;height:.4in;border-radius:50%;background:#111;color:#fff;font:600 17pt 'Fredoka';display:flex;align-items:center;justify-content:center;flex:none">${n}</div><div>${t}</div></div>`;
  return `<div style="font:600 16pt 'Fredoka'">This book belongs to <span style="display:inline-block;border-bottom:1.6pt solid #111;width:3.6in"></span></div>
<h1 style="font-size:42pt;margin-top:.3in">How to Play</h1>
${step(1, 'Each page has a letter grid and a list of words to find. Every word is on the list for you.')}
${step(2, 'Look across, down and slanted. In the Challenging puzzles, words can also run <b>backwards</b>.')}
${step(3, 'Draw a loop round each word you find, then tick the circle beside it in the list.')}
${step(4, `Stuck? Hunt for the first letter of the word. The answer key starts on page ${pageOf(102)}.`)}
<div style="display:flex;gap:.4in;margin-top:.22in;align-items:center">
<div>${gridHTML(ex, 0.55, { hi, font: 0.64, border: '#777' })}</div>
<div style="font:700 16pt/1.35 'Nunito'">${wordList(['RADIO', 'DINER', 'SODA', 'VINYL'], 16, 1)}<div style="margin-top:.14in">Practice grid: RADIO, DINER, VINYL and SODA are shaded for you. SODA runs backwards.</div></div></div>
<h2 style="font-size:22pt;margin:.28in 0 .1in">Three levels</h2>
<div style="font:700 16pt/1.4 'Nunito'"><b>Relaxed:</b> a 12 x 12 grid, 15 or 16 words.<br><b>Moderate:</b> a 13 x 13 grid, 17 or 18 words.<br><b>Challenging:</b> a 15 x 15 grid, 19 or 20 words, any direction.<br>They are mixed through the book, so there is always a variety.</div>${pno}`;
}

function contentsPage() {
  let n = 0;
  const rows = THEMES.map((t) => {
    const first = pageOf(n + 1); n += t.puzzles.length; const last = pageOf(n);
    return `<div style="display:flex;align-items:center;gap:.12in;border-bottom:1.2pt dotted #777;padding:.1in 0;font:600 16pt 'Fredoka'"><span style="flex:1">${t.name}</span><span>${first}-${last}</span></div>`;
  });
  return `<h1 style="font-size:38pt">Contents</h1>
<div style="font:700 16pt/1.3 'Nunito';margin:.06in 0 .16in;color:#222">20 themes, 5 puzzles each. One puzzle in every theme comes with a "Did you know?" fact.</div>
<div style="display:grid;grid-template-columns:1fr 1fr;column-gap:.4in">${rows.join('')}</div>
<div style="margin-top:.3in;border:2pt dashed #777;border-radius:.2in;padding:.15in .25in;font:700 16pt/1.35 'Nunito'"><b>A note:</b> every puzzle sits on its own page with big, high-contrast letters. The answer key (page ${pageOf(102)}) shades every word. Take your time, and enjoy remembering.</div>${pno}`;
}

function certificatePage() {
  const star = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 20 20"><polygon fill="#111" points="10,1 12.6,7.2 19,7.6 14,11.8 15.6,18.2 10,14.7 4.4,18.2 6,11.8 1,7.6 7.4,7.2"/></svg>`;
  return `<div style="position:absolute;inset:.1in 0 .5in 0;border:5pt solid #111;border-radius:.3in;outline:2pt solid #111;outline-offset:-.14in" class="center">
<div style="margin-top:.7in;display:flex;justify-content:center;gap:.2in">${star(40)}${star(60)}${star(40)}</div>
<div class="f" style="font-size:52pt;line-height:1.04;margin-top:.25in">Word Search<br>Champion</div>
<p style="font-size:16pt;margin:.45in 0 .1in">This certificate is proudly given to</p>
<div class="line" style="width:5in;height:.5in"></div>
<p style="font-size:16pt;margin:.4in .6in .1in;line-height:1.4">for finding every word in 100 puzzles and remembering the good old days!</p>
<div style="display:flex;justify-content:center;gap:1in;margin-top:.9in;font:600 16pt 'Fredoka'"><div><div class="line" style="width:2.2in;height:.35in"></div><div>Date</div></div><div><div class="line" style="width:2.2in;height:.35in"></div><div>Signed</div></div></div>
<div class="f" style="font-size:19pt;margin-top:.9in">${BOOK.imprint}</div></div>${pno}`;
}

function notesPage() {
  const rule = '<div style="border-bottom:1.6pt solid #111;height:.52in"></div>';
  return `<h1 style="font-size:38pt">My Favorites and Notes</h1>
<div style="font:700 16pt/1.3 'Nunito';margin:.1in 0 .2in">Jot down the puzzles you loved, the words that stumped you, or the memories they brought back. The answer key starts on page ${pageOf(102)}.</div>
${Array.from({ length: 14 }, () => rule).join('')}${pno}`;
}

const puzzlePages = puzzles.map((p) => largePrintPage(p));
const keyPages = [];
for (let i = 0; i < puzzles.length; i += 2) keyPages.push(largeKeyPage(puzzles.slice(i, i + 2)));

const pages = [titlePage(), copyright(), howToPage(), contentsPage(), ...puzzlePages, notesPage(), ...keyPages, certificatePage()];
if (pages.length > MAX_PAGES) throw new Error(`${pages.length} pages: over the limit of ${MAX_PAGES}`);
if (pages.length % 2) throw new Error(`${pages.length} pages: must be even`);

const css = `${wsLargeCss}
h1,h2,h3,.f{font-family:'Fredoka',sans-serif;font-weight:600;margin:0}
.line{border-bottom:1.6pt solid #111;display:inline-block}`;
const html = documentHTML({ title: BOOK.title, trim: TRIM, margins: MARGINS, css, pages });
writeFileSync(join(BUILD, 'interior.html'), html);
printPDF(join(BUILD, 'interior.html'), join(ROOT, 'interior.pdf'));
console.log(`interior.pdf: ${pages.length} pages, ${puzzles.length} puzzles, key pages ${keyPages.length}`);
