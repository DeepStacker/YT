// Builds the interior of "How to Draw Robots" as a KDP-ready PDF:
// 8.5 x 11 in, black & white, no bleed, mirrored margins, fonts embedded.
// Usage: node src/build.mjs            -> interior.pdf (+ build/interior.html)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROBOTS, SECTIONS } from './robots.mjs';
import { svgBox, rr, ci, el, pa, pg, ln, op, eye, eyes, smile, grin, antenna, heart, star, spring } from '../../toolkit/draw.mjs';
import { css, fig, D, pageNo, stepsPage, practicePage, contentsPage, traceRowsPage, ideasPage, copyrightPage } from '../../toolkit/stepbook.mjs';
import { documentHTML } from '../../toolkit/page.mjs';
import { printPDF } from '../../toolkit/chrome.mjs';
import { BOOK } from './book.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = join(ROOT, 'build');
mkdirSync(BUILD, { recursive: true });

const TRIM = { w: 8.5, h: 11 };
// KDP minimums for 24-150 pages: inside 0.375 in, outside/top/bottom 0.25 in.
// We use more so nothing sits near the trim or the binding.
const MARGINS = { top: 0.5, bottom: 0.45, outside: 0.5, inside: 0.7 };

const FRONT_PAGES = 7; // title, copyright, belongs-to, how-to, 2 warm-ups, contents
const firstPage = (i) => FRONT_PAGES + 1 + i * 2; // steps page (left), practice page is +1
const section = (i) => [...SECTIONS].reverse().find((s) => i >= s.from).title;
const practice = (r) => practicePage(r, { subtitle: `Draw ${r.name}, ${r.title.replace(/^The /, 'the ')}`, checklist: 'My robot checklist', rename: 'I gave it a new name:' });

function titlePage() {
  const beep = ROBOTS[0];
  return `<div class="center" style="padding-top:.6in">
<div class="f" style="font-size:30pt">How to Draw</div>
<div class="f" style="font-size:92pt;line-height:1">ROBOTS</div>
<div class="f" style="font-size:20pt;margin-top:.1in;font-weight:500">${BOOK.titleLine}</div>
<div class="f" style="font-size:16pt;margin-top:.08in;font-weight:500;color:#444">for kids ages ${BOOK.ages}</div></div>
<div style="position:absolute;left:1.2in;right:1.2in;top:3.9in;height:4.6in">${fig(beep, { mode: 'final' })}</div>
<div class="center f" style="position:absolute;bottom:.5in;left:0;right:0;font-size:18pt">${BOOK.imprint}</div>`;
}

function belongsPage() {
  return `<div class="center" style="padding-top:.5in"><div class="f" style="font-size:40pt">This book belongs to</div>
<div class="line" style="width:5.6in;height:1in;margin-top:.2in"></div></div>
<div style="position:absolute;left:1.4in;right:1.4in;top:3.4in;height:4.8in">${fig(ROBOTS[2], { mode: 'final' })}</div>
<div class="center f" style="position:absolute;bottom:.7in;left:0;right:0;font-size:18pt;font-weight:500">Hi! I'm Tiny. Let's draw some robots together!</div>${pageNo}`;
}

function howToPage() {
  const demo = ROBOTS[0];
  const item = (n, title, text, art) => `<div style="display:flex;gap:.25in;align-items:center;margin-bottom:.22in">
<div class="num" style="width:.6in;height:.6in;font-size:22pt">${n}</div>
<div style="flex:1"><div class="f" style="font-size:17pt">${title}</div><p style="margin:.04in 0 0;font-size:12.5pt;line-height:1.4">${text}</p></div>${art || ''}</div>`;
  const mini = (opts) => `<div class="cell" style="width:1.35in;height:1.35in;padding:0;flex:none">${fig(demo, opts)}</div>`;
  return `<h1 style="font-size:34pt;margin:.1in 0 .25in">How to use this book</h1>
<p style="font-size:13pt;margin:0 0 .3in">You need: a pencil, an eraser, and crayons or markers. That's it!</p>
${item(1, 'Follow the steps', '<b>Grey lines</b> are the ones you already drew. <b>Black lines</b> are the new ones to add in that step.',
  `<div style="display:flex;gap:.1in">${mini({ upto: 2, mode: 'step' })}${mini({ upto: 3, mode: 'step' })}</div>`)}
${item(2, 'Draw lightly first', 'Start with soft pencil lines. You can press harder or go over them with a marker when you are happy.')}
${item(3, 'Trace, then draw', 'On the "Your turn" page, trace the dotted robot first. Then draw it again by yourself in the big box.',
  `${mini({ mode: 'trace' })}`)}
${item(4, 'Make it yours', 'Color it, give it a new name, add a hat, a cape or rocket boots. There are no mistakes in robot design!')}
${item(5, 'Easy to tricky', 'The robots start easy and get trickier. Try them in order, or jump to your favorite.')}
<div style="position:absolute;right:.3in;bottom:.4in;width:2.6in;height:2.6in">${fig(ROBOTS[6], { mode: 'final' })}</div>
<div class="f" style="position:absolute;left:0;bottom:1.4in;width:4in;font-size:18pt;font-weight:500">Warm up on the next pages, then meet Beep on page 8!</div>
${pageNo}`;
}

const SHAPES = [
  ['Circle', D([ci(100, 100, 70)])], ['Square', D([rr(32, 32, 136, 136, 4)])], ['Rounded box', D([rr(24, 44, 152, 112, 30)])],
  ['Triangle', D([pg([[100, 26], [176, 166], [24, 166]])])], ['Oval', D([el(100, 100, 82, 54)])], ['Heart', D([heart(100, 100, 64)])],
  ['Star', D([star(100, 108, 84)])], ['Spring', D([spring(20, 100, 180, 100, 5, 22)])],
];
const shapesPage = () => traceRowsPage('Warm-up: robot shapes', 'Every robot in this book is made of these shapes. Trace the dotted ones!', SHAPES);

const FACES = [
  ['Happy', D([rr(20, 40, 160, 120, 30), eyes(100, 88, 32, 16), smile(100, 124, 40)])],
  ['Wow!', D([rr(20, 40, 160, 120, 30), eyes(100, 84, 32, 18), el(100, 130, 12, 14, { solid: true })])],
  ['Sleepy', D([rr(20, 40, 160, 120, 30), op('M52 92 Q68 104 84 92'), op('M116 92 Q132 104 148 92'), op('M88 128 Q100 134 112 128')])],
  ['Big grin', D([rr(20, 40, 160, 120, 30), eyes(100, 84, 32, 14), grin(100, 116, 56)])],
  ['Silly', D([rr(20, 40, 160, 120, 30), ...eye(68, 88, 18), op('M118 90 L148 90', { w: 7 }), smile(100, 122, 40), rr(104, 130, 18, 20, 9)])],
  ['Singing', D([rr(20, 40, 160, 120, 30), op('M52 92 Q68 78 84 92'), op('M116 92 Q132 78 148 92'), el(100, 126, 12, 11, { solid: true })])],
];
function facesPage() {
  const cell = ([name, d]) => `<div style="display:flex;flex-direction:column;align-items:center">
<div class="f" style="font-size:15pt;margin-bottom:.04in">${name}</div>
<div style="display:flex;gap:.14in"><div class="fig" style="width:1.5in;height:1.5in">${svgBox(d, { mode: 'final', sw: 7 })}</div>
<div class="fig" style="width:1.5in;height:1.5in">${svgBox(d, { mode: 'trace', sw: 7 })}</div></div></div>`;
  return `<h1 style="font-size:30pt;margin:.05in 0 .08in">Warm-up: robot faces</h1>
<p style="font-size:12.5pt;margin:0 0 .25in">A face makes a robot come alive. Copy each face, then trace the dotted one.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;row-gap:.35in">${FACES.map(cell).join('')}</div>${pageNo}`;
}

// ---- back matter
const PARTS = [
  ['Heads', [D([rr(30, 50, 140, 100, 22)]), D([ci(100, 100, 70)]), D([pa('M30 150 Q30 40 100 40 Q170 40 170 150 Z')]), D([rr(40, 30, 120, 140, 50)])]],
  ['Eyes', [D([eyes(100, 100, 40, 24)]), D([rr(30, 70, 140, 60, 30), eyes(100, 100, 36, 18)]), D([...eye(100, 100, 44)]), D([op('M40 110 Q64 80 88 110', { w: 9 }), op('M112 110 Q136 80 160 110', { w: 9 })])]],
  ['Bodies', [D([rr(40, 30, 120, 140, 16)]), D([ci(100, 100, 72)]), D([pg([[60, 30], [140, 30], [170, 170], [30, 170]])]), D([el(100, 100, 60, 80)])]],
  ['Arms', [D([rr(80, 20, 40, 120, 20), ci(100, 162, 22)]), D([spring(100, 20, 100, 150, 4, 22), ci(100, 168, 18)]), D([rr(20, 80, 120, 40, 20), op('M140 70 Q190 100 140 130', { w: 9 })]), D([rr(80, 20, 40, 110, 10), op('M70 140 L100 180 L130 140', { w: 9 })])]],
  ['Legs', [D([rr(40, 30, 40, 110, 12), rr(120, 30, 40, 110, 12), rr(20, 140, 70, 30, 15), rr(110, 140, 70, 30, 15)]), D([ln(100, 20, 100, 110, { w: 9 }), ci(100, 140, 40), ci(100, 140, 12)]),
    D([rr(20, 80, 160, 80, 40), ci(56, 120, 18), ci(100, 120, 18), ci(144, 120, 18)]), D([spring(100, 20, 100, 150, 4, 22), el(100, 166, 50, 18)])]],
  ['Extras', [D([...antenna(100, 180, 120, 22)]), D([heart(100, 100, 70)]), D([star(100, 104, 84)]), D([pa('M40 150 Q100 20 160 150 Z'), ln(30, 150, 170, 150, { w: 9 })])]],
];
function partsPage() {
  const row = ([name, ds]) => `<div style="display:flex;align-items:center;gap:.16in;height:1.38in">
<div class="f" style="width:1.1in;font-size:16pt">${name}</div>${ds.map((d) => `<div class="cell" style="width:1.32in;height:1.25in;padding:0">${fig(d, { mode: 'final', sw: 8 })}</div>`).join('')}</div>`;
  return `<h1 style="font-size:30pt;margin:0 0 .06in">Build-a-Bot parts</h1>
<p style="font-size:12.5pt;margin:0 0 .16in">Pick one part from each row and put them together to invent a brand-new robot. Mix and match!</p>
${PARTS.map(row).join('')}${pageNo}`;
}

function inventPage() {
  return `<h1 style="font-size:32pt;margin:0 0 .12in">Invent your own robot</h1>
<div class="n" style="font-size:14pt;line-height:2.3">My robot's name is <span class="line" style="width:4.2in"></span><br>
It can <span class="line" style="width:5.7in"></span></div>
<div class="box" style="position:absolute;top:1.85in;left:0;right:0;bottom:.3in"><div class="label">Draw it here!</div></div>${pageNo}`;
}

function cityPage() {
  const city = D([op('M0 150 L0 92 L30 92 L30 60 L62 60 L62 110 L84 110 L84 40 L120 40 L120 100 L140 100 L140 70 L170 70 L170 120 L200 120 L200 150', { w: 3 }),
    ln(0, 150, 200, 150, { w: 3 })]);
  return `<h1 style="font-size:32pt;margin:0 0 .08in">Robot City</h1>
<p style="font-size:12.5pt;margin:0 0 .16in">Fill the city with all your robot friends. Who lives here? Who is flying above?</p>
<div class="box" style="position:absolute;top:1.1in;left:0;right:0;bottom:.3in;overflow:hidden">
<svg viewBox="0 0 200 150" preserveAspectRatio="none" style="position:absolute;left:0;right:0;bottom:0;width:100%;height:28%">${svgBox(city, { mode: 'trace', sw: 3 }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></div>${pageNo}`;
}

function againPage() {
  return `<h1 style="font-size:32pt;margin:0 0 .08in">Look how much you learned!</h1>
<p style="font-size:12.5pt;margin:0 0 .16in">Draw your favorite robot from this book again, without looking. Then compare it with your first try!</p>
<div class="box" style="position:absolute;top:1.1in;left:0;right:0;bottom:.3in"><div class="label">My favorite robot</div></div>${pageNo}`;
}

function certificatePage() {
  const row = [ROBOTS[0], ROBOTS[1], ROBOTS[19], ROBOTS[8], ROBOTS[39]];
  return `<div style="position:absolute;inset:.15in .1in .45in;border:5pt double #111;border-radius:.3in;padding:.5in .4in" class="center">
<div class="fig" style="width:1.3in;height:1.3in;margin:0 auto">${svgBox({ steps: [[star(100, 104, 90, { f: 's' }), ci(100, 104, 34)]] }, { mode: 'final', sw: 6 })}</div>
<div class="f" style="font-size:20pt;margin-top:.1in">Certificate of</div>
<div class="f" style="font-size:44pt;line-height:1.05">Awesome Robot Drawing</div>
<p style="font-size:14pt;margin:.3in 0 .1in">This certificate is proudly given to</p>
<div class="line" style="width:5in;height:.6in"></div>
<p style="font-size:14pt;margin:.35in 0 .1in">for learning to draw 40 robots, step by step!</p>
<div style="display:flex;justify-content:space-around;margin-top:.4in;font:600 12pt 'Nunito'"><div><div class="line" style="width:2.2in;height:.4in"></div><br>Date</div><div><div class="line" style="width:2.2in;height:.4in"></div><br>Signed</div></div>
<div style="display:flex;justify-content:center;gap:.15in;margin-top:.35in">${row.map((r) => `<div class="fig" style="width:.95in;height:.95in">${svgBox(r, { mode: 'final', fit: true })}</div>`).join('')}</div></div>${pageNo}`;
}

function thanksPage() {
  return `<div class="center" style="padding-top:2.2in">
<div style="width:3in;height:3in;margin:0 auto">${fig(ROBOTS[4], { mode: 'final' })}</div>
<h1 style="font-size:34pt;margin-top:.3in">Thanks for drawing with us!</h1>
<p style="font-size:14pt;line-height:1.5;margin:.2in .5in">We hope you had fun bringing these robots to life.
Keep drawing every day: every great artist started with a circle and a square.</p>
<p style="font-size:12pt;line-height:1.5;margin:.2in .6in;color:#444">Grown-ups: if your young artist enjoyed this book,
an honest review on Amazon helps other families find it. Thank you!</p>
<div class="f" style="font-size:16pt;margin-top:.3in">${BOOK.imprint}</div></div>${pageNo}`;
}

// ------------------------------------------------------------------ assemble
export function interiorPages() {
  const pages = [titlePage(), copyrightPage(BOOK, '<p>All drawings in this book are original works created by Peel the Stack.</p>'), belongsPage(), howToPage(),
    shapesPage(), facesPage(), contentsPage('Meet the robots!', ROBOTS, firstPage)];
  if (pages.length !== FRONT_PAGES) throw new Error('front matter count changed: update FRONT_PAGES');
  ROBOTS.forEach((r, i) => pages.push(stepsPage(r, i, section(i)), practice(r)));
  pages.push(partsPage(), inventPage(),
    ideasPage('Robot ideas', 'Can you draw a robot for each idea?', ['A robot that bakes cookies', 'A robot pet just for you', 'A tiny robot that fits in a pocket', 'A robot from another planet']),
    cityPage(), againPage(), certificatePage(), thanksPage());
  if (pages.length % 2) throw new Error(`page count ${pages.length} must be even`);
  return pages;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pages = interiorPages();
  const html = documentHTML({ title: BOOK.title, trim: TRIM, margins: MARGINS, css, pages });
  const htmlFile = join(BUILD, 'interior.html');
  writeFileSync(htmlFile, html);
  printPDF(htmlFile, join(ROOT, 'interior.pdf'));
  console.log(`interior.pdf: ${pages.length} pages`);
}
