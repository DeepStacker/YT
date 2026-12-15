// Builds the interior of "My First How to Draw Book 2: Animals" as a KDP-ready
// PDF: 8.5 x 11 in, black & white, no bleed, mirrored margins, fonts embedded.
// 108 pages: KDP's flat printing cost covers 24-108 pages here (at 110 the
// per-page formula already gives $2.87), and a lesson spread must start on a
// left-hand page, so the front matter is an odd 7 pages.
// Usage: node src/build.mjs            -> interior.pdf (+ build/interior.html)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANIMALS, SECTIONS } from './animals.mjs';
import { BOOK } from './book.mjs';
import { el, ci, star } from '../../toolkit/draw.mjs';
import { css, fig, D, stepsPage, practicePage, contentsPage, traceRowsPage, copyrightPage } from '../../toolkit/stepbook.mjs';
import { WARMUP_LINES, WARMUP_SHAPES, belongsPage, howToPage, certificatePage } from '../../toolkit/frontmatter.mjs';
import { documentHTML } from '../../toolkit/page.mjs';
import { printPDF } from '../../toolkit/chrome.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = join(ROOT, 'build');

const TRIM = { w: 8.5, h: 11 };
// KDP minimums for 24-150 pages: inside 0.375 in, outside/top/bottom 0.25 in.
const MARGINS = { top: 0.5, bottom: 0.45, outside: 0.5, inside: 0.7 };
const MAX_PAGES = 108; // flat printing cost up to here

const FRONT_PAGES = 7; // title, copyright, belongs-to, how-to, 2 warm-ups, contents
const firstPage = (i) => FRONT_PAGES + 1 + i * 2; // steps page (left); practice page is +1
const section = (i) => [...SECTIONS].reverse().find((s) => i >= s.from).title;
const animal = (name) => {
  const a = ANIMALS.find((x) => x.name === name);
  if (!a) throw new Error(`no animal called ${name}`);
  return a;
};

// A pawprint, the icon beside every fact on the lesson pages.
const PAW = D([el(100, 138, 44, 38), ci(46, 90, 15), ci(80, 56, 16), ci(120, 56, 16), ci(154, 90, 15)]);

function lessonPages(a, i) {
  const opts = { icon: PAW, note: `<b>Tip:</b> ${a.tip}`, nameSize: a.name.length > 10 ? 33 : undefined };
  return [stepsPage(a, i, section(i), opts), practicePage(a, { subtitle: `Draw the ${a.name.toLowerCase()}. ${a.sound}` })];
}

function titlePage() {
  const ring = [['Cow', 0.3, 3.45], ['Tiger', 5.5, 3.45], ['Octopus', 0.1, 5.75], ['Panda', 5.7, 5.75], ['Giraffe', 1.1, 7.6], ['Fox', 4.8, 7.6]];
  return `<div class="center" style="padding-top:.5in">
<div class="f" style="font-size:30pt">My First</div>
<div class="f" style="font-size:72pt;line-height:1">How to Draw</div>
<div style="display:inline-block;margin-top:.14in;background:#111;color:#fff;border-radius:.3in;padding:.04in .34in .08in" class="f"><span style="font-size:30pt">Book 2: Animals</span></div>
<div class="f" style="font-size:19pt;margin-top:.14in;font-weight:500">50 super-easy animals in 3 simple steps</div>
<div class="f" style="font-size:16pt;margin-top:.06in;font-weight:500;color:#444">for kids ages ${BOOK.ages}</div></div>
<div style="position:absolute;left:2.3in;top:4.2in;width:2.6in;height:2.6in">${fig(animal('Elephant'), { mode: 'final' })}</div>
${ring.map(([n, x, y]) => `<div style="position:absolute;left:${x}in;top:${y}in;width:1.5in;height:1.5in">${fig(animal(n), { mode: 'final' })}</div>`).join('')}
<div class="center f" style="position:absolute;bottom:.3in;left:0;right:0;font-size:18pt">${BOOK.imprint}</div>`;
}

function copyright() {
  return copyrightPage(BOOK, `<p>${BOOK.series}, book ${BOOK.volume}. All drawings in this book are original works created by Peel the Stack.</p>`);
}

export function interiorPages() {
  const pages = [
    titlePage(), copyright(), belongsPage(animal('Panda')),
    howToPage(animal('Tiger'), { art: animal('Elephant'), last: 'Warm up on the next two pages, then draw the cow on page 8!', colorTip: 'Use any colors you like. A purple tiger? Why not!' }),
    traceRowsPage('Warm-up: lines', 'Trace each line from left to right. These are the lines every picture is made of!', WARMUP_LINES, 9),
    traceRowsPage('Warm-up: shapes', 'Now trace the shapes. Can you say their names?', WARMUP_SHAPES, 9),
    contentsPage('Which animal will you draw?', ANIMALS, firstPage, 7, { nameSize: 9.5 }),
  ];
  if (pages.length !== FRONT_PAGES) throw new Error('front matter count changed: update FRONT_PAGES');
  ANIMALS.forEach((a, i) => pages.push(...lessonPages(a, i)));
  pages.push(certificatePage({
    count: ANIMALS.length, star: D([star(100, 108, 84)]), row: ['Cow', 'Elephant', 'Tiger', 'Panda', 'Dolphin'].map(animal), imprint: BOOK.imprint,
    thanks: 'Grown-ups: if your little artist enjoyed this book, an honest review on Amazon helps other families find it. Thank you!',
  }));
  if (pages.length % 2) throw new Error(`page count ${pages.length} must be even`);
  if (pages.length > MAX_PAGES) throw new Error(`page count ${pages.length} is over ${MAX_PAGES}`);
  return pages;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(BUILD, { recursive: true });
  const pages = interiorPages();
  const html = documentHTML({ title: BOOK.title, trim: TRIM, margins: MARGINS, css, pages });
  const htmlFile = join(BUILD, 'interior.html');
  writeFileSync(htmlFile, html);
  printPDF(htmlFile, join(ROOT, 'interior.pdf'));
  console.log(`interior.pdf: ${pages.length} pages`);
}
