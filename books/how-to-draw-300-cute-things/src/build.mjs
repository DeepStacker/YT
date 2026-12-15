// Builds the interior of "How to Draw 300 Cute Things" as a KDP-ready PDF:
// 8.5 x 11 in, black & white, no bleed, mirrored margins, fonts embedded.
// 108 pages: 7 front pages, 100 lesson pages of 3 step strips each, and a
// certificate. KDP's flat large-trim printing cost covers 24-110 pages (it
// charged book 1 the per-page rate at exactly 110), so the build refuses more
// than 108 and fails unless there are exactly 300 drawings with 4-6 steps.
// Usage: node src/build.mjs            -> interior.pdf (+ build/interior.html)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL, THEMES } from './drawings/index.mjs';
import { BOOK } from './book.mjs';
import { ci, el, rr, heart, star, scallop, rpg, cute } from '../../toolkit/draw.mjs';
import { css, stripCss, fig, D, stripsPage, contentsPage, traceRowsPage, copyrightPage } from '../../toolkit/stepbook.mjs';
import { howToStripsPage, certificatePage } from '../../toolkit/frontmatter.mjs';
import { documentHTML } from '../../toolkit/page.mjs';
import { printPDF } from '../../toolkit/chrome.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = join(ROOT, 'build');

const TRIM = { w: 8.5, h: 11 };
// KDP minimums for 24-150 pages: inside 0.375 in, outside/top/bottom 0.25 in.
const MARGINS = { top: 0.5, bottom: 0.5, outside: 0.5, inside: 0.7 };
const MAX_PAGES = 108;
const DRAWINGS = 300, PER_PAGE = 3;
const FRONT_PAGES = 7; // title, copyright, how-to, warm-up, 3 contents pages
const CONTENTS_PER_PAGE = 100;
const pageOf = (i) => FRONT_PAGES + 1 + Math.floor(i / PER_PAGE);
const find = (name) => {
  const d = ALL.find((x) => x.name === name);
  if (!d) throw new Error(`no drawing called ${name}`);
  return d;
};

export function checkDrawings(list = ALL) {
  const names = new Set();
  for (const d of list) {
    if (d.steps.length < 4 || d.steps.length > 6) throw new Error(`${d.name}: needs 4-6 steps, has ${d.steps.length}`);
    if (d.steps.some((s) => !s.flat(Infinity).length)) throw new Error(`${d.name}: has an empty step`);
    if (names.has(d.name)) throw new Error(`two drawings called ${d.name}`);
    names.add(d.name);
  }
  for (const t of THEMES) if (t.list.length % PER_PAGE) throw new Error(`${t.title}: ${t.list.length} drawings is not a multiple of ${PER_PAGE}`);
}

function titlePage() {
  // [name, left, top, size] in inches inside the margins; the title block ends near 3.8 in.
  const ring = [['Unicorn', 0.05, 4.0, 1.45], ['Rocket', 0.1, 5.55, 1.35], ['Boba Tea', 0.15, 7.05, 1.3],
    ['Cupcake', 5.8, 4.0, 1.4], ['Octopus', 5.75, 5.5, 1.45], ['T. rex', 5.8, 7.05, 1.35], ['Cat', 2.0, 7.15, 1.2], ['Sunflower', 4.1, 7.15, 1.2]];
  return `<div class="center" style="padding-top:.3in">
<div class="f" style="font-size:40pt">How to Draw</div>
<div class="f" style="font-size:120pt;line-height:.95">300</div>
<div class="f" style="font-size:48pt;line-height:1.05">Cute Things</div>
<div class="f" style="font-size:17pt;margin-top:.1in;font-weight:500">Easy step-by-step drawing for kids ages ${BOOK.ages}</div></div>
<div style="position:absolute;left:2.25in;top:4.15in;width:2.8in;height:2.8in">${fig(find('Panda'), { mode: 'final', weight: 1.3 })}</div>
${ring.map(([n, x, y, s]) => `<div style="position:absolute;left:${x}in;top:${y}in;width:${s}in;height:${s}in">${fig(find(n), { mode: 'final' })}</div>`).join('')}
<div class="center" style="position:absolute;bottom:.2in;left:0;right:0"><div class="n" style="font-size:13pt">This book belongs to</div>
<div class="line" style="width:4.2in;height:.42in"></div>
<div class="f" style="font-size:15pt;margin-top:.14in">${BOOK.imprint}</div></div>`;
}

function warmUpPage() {
  const face = D([ci(100, 100, 74)], [...cute(100, 96, 2.4)]);
  const rows = [
    ['Circle', D([ci(100, 100, 70)])], ['Oval', D([el(100, 100, 82, 54)])], ['Soft square', D([rr(30, 30, 140, 140, 34)])],
    ['Soft triangle', D([rpg([[100, 24], [178, 168], [22, 168]], 22)])], ['Heart', D([heart(100, 100, 64)])],
    ['Cloud', D([scallop(100, 106, 48, 8, 12)])], ['Cute face', face],
  ];
  return traceRowsPage('Warm-up: shapes', 'Almost every cute thing in this book starts with one of these shapes. Trace each one, then try the cute face!', rows, 8);
}

function contents(k) {
  const start = k * CONTENTS_PER_PAGE;
  return contentsPage(k ? 'Picture contents (continued)' : 'Picture contents', ALL.slice(start, start + CONTENTS_PER_PAGE), pageOf, 10, { nameSize: 7.2, start, thumb: 0.5 });
}

export function interiorPages(list = ALL) {
  const faces = [['Happy', 'dot'], ['Giggle', 'joy'], ['Sleepy', 'calm'], ['Wow!', 'wow'], ['Kitty', 'cat'], ['Wink', 'wink']]
    .map(([label, mood]) => [label, D([ci(100, 100, 60)], [...cute(100, 96, 2, { mood })])]);
  const pages = [
    titlePage(),
    copyrightPage(BOOK, `<p>${BOOK.series}. All 300 drawings in this book are original works created for Doodle Stack.</p>`),
    howToStripsPage(find('Cat'), { faces, art: find('Bunny'), last: `Start anywhere! Drawing 1 is on page ${pageOf(0)}.` }),
    warmUpPage(),
    contents(0), contents(1), contents(2),
  ];
  if (pages.length !== FRONT_PAGES) throw new Error('front matter count changed: update FRONT_PAGES');
  let i = 0;
  for (const t of THEMES) {
    for (let j = 0; j < t.list.length; j += PER_PAGE, i += PER_PAGE) pages.push(stripsPage(t.list.slice(j, j + PER_PAGE), { heading: t.title, first: i }));
  }
  pages.push(certificatePage({
    count: list.length, star: D([rpg([[100, 18], [124, 76], [186, 80], [138, 120], [154, 182], [100, 148], [46, 182], [62, 120], [14, 80], [76, 76]], 6)]),
    row: ['Cat', 'Cupcake', 'Rocket', 'Unicorn', 'Octopus'].filter((n) => list.some((d) => d.name === n)).map(find), imprint: BOOK.imprint,
    thanks: 'Grown-ups: if your young artist enjoyed this book, an honest review on Amazon helps other families find it. Thank you!',
  }));
  return pages;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  checkDrawings();
  if (ALL.length !== DRAWINGS) throw new Error(`the book needs exactly ${DRAWINGS} drawings, found ${ALL.length}`);
  mkdirSync(BUILD, { recursive: true });
  const pages = interiorPages();
  if (pages.length > MAX_PAGES) throw new Error(`page count ${pages.length} is over ${MAX_PAGES}`);
  if (pages.length !== FRONT_PAGES + DRAWINGS / PER_PAGE + 1) throw new Error(`unexpected page count ${pages.length}`);
  const html = documentHTML({ title: BOOK.title, trim: TRIM, margins: MARGINS, css: css + stripCss, pages });
  const htmlFile = join(BUILD, 'interior.html');
  writeFileSync(htmlFile, html);
  printPDF(htmlFile, join(ROOT, 'interior.pdf'));
  console.log(`interior.pdf: ${pages.length} pages, ${ALL.length} drawings`);
}
