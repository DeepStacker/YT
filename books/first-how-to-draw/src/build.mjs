// Builds the interior of "My First How to Draw Book" as a KDP-ready PDF:
// 8.5 x 11 in, black & white, no bleed, mirrored margins, fonts embedded.
// 110 pages: the most an 8.5 x 11 black-ink book can have at the flat
// $2.84 printing cost.
// Usage: node src/build.mjs            -> interior.pdf (+ build/interior.html)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THINGS, SECTIONS } from './things.mjs';
import { BOOK } from './book.mjs';
import { ci, rr, el, pg, ln, op, heart, star } from '../../toolkit/draw.mjs';
import { css, fig, D, pageNo, stepsPage, practicePage, contentsPage, traceRowsPage, drawBoxPage, copyrightPage } from '../../toolkit/stepbook.mjs';
import { documentHTML } from '../../toolkit/page.mjs';
import { printPDF } from '../../toolkit/chrome.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = join(ROOT, 'build');
mkdirSync(BUILD, { recursive: true });

const TRIM = { w: 8.5, h: 11 };
// KDP minimums for 24-150 pages: inside 0.375 in, outside/top/bottom 0.25 in.
const MARGINS = { top: 0.5, bottom: 0.45, outside: 0.5, inside: 0.7 };
const MAX_PAGES = 110; // flat printing cost up to here

const FRONT_PAGES = 7; // title, copyright, belongs-to, how-to, 2 warm-ups, contents
const firstPage = (i) => FRONT_PAGES + 1 + i * 2;
const section = (i) => [...SECTIONS].reverse().find((s) => i >= s.from).title;
const thing = (name) => THINGS.find((t) => t.name === name);

function titlePage() {
  const ring = ['Cat', 'Sun', 'Car', 'Ice Cream', 'Whale', 'Rocket'];
  const pos = [[0.4, 3.5], [5.4, 3.5], [0.2, 5.6], [5.6, 5.6], [1.2, 7.5], [4.6, 7.5]];
  return `<div class="center" style="padding-top:.5in">
<div class="f" style="font-size:30pt">My First</div>
<div class="f" style="font-size:72pt;line-height:1">How to Draw</div>
<div class="f" style="font-size:20pt;margin-top:.12in;font-weight:500">50 super-easy things in 3 simple steps</div>
<div class="f" style="font-size:16pt;margin-top:.06in;font-weight:500;color:#444">for kids ages ${BOOK.ages}</div></div>
<div style="position:absolute;left:2.3in;top:4.2in;width:2.6in;height:2.6in">${fig(thing('Bear'), { mode: 'final' })}</div>
${ring.map((n, i) => `<div style="position:absolute;left:${pos[i][0]}in;top:${pos[i][1]}in;width:1.5in;height:1.5in">${fig(thing(n), { mode: 'final' })}</div>`).join('')}
<div class="center f" style="position:absolute;bottom:.3in;left:0;right:0;font-size:18pt">${BOOK.imprint}</div>`;
}

function belongsPage() {
  return `<div class="center" style="padding-top:.5in"><div class="f" style="font-size:40pt">This book belongs to</div>
<div class="line" style="width:5.6in;height:1in;margin-top:.2in"></div></div>
<div style="position:absolute;left:1.6in;right:1.6in;top:3.3in;height:4.4in">${fig(thing('Bunny'), { mode: 'final' })}</div>
<div class="center f" style="position:absolute;bottom:.9in;left:0;right:0;font-size:20pt;font-weight:500">Hi! Let's draw together!</div>${pageNo}`;
}

function howToPage() {
  const demo = thing('Cat');
  const mini = (opts) => `<div class="cell" style="width:1.3in;height:1.3in;padding:0;flex:none">${fig(demo, opts)}</div>`;
  const item = (n, title, text, art = '') => `<div style="display:flex;gap:.22in;align-items:center;margin-bottom:.2in">
<div class="num" style="width:.58in;height:.58in;font-size:21pt">${n}</div>
<div style="flex:1"><div class="f" style="font-size:17pt">${title}</div><p style="margin:.03in 0 0;font-size:12.5pt;line-height:1.4">${text}</p></div>${art}</div>`;
  return `<h1 style="font-size:34pt;margin:.1in 0 .2in">How to use this book</h1>
<p style="font-size:13pt;margin:0 0 .26in">You need: a chunky pencil or crayon, an eraser, and colors. That's it!</p>
${item(1, 'Look at the steps', 'Every picture takes just 3 steps. <b>Grey lines</b> are already drawn. <b>Black lines</b> are the new ones to add.',
  `<div style="display:flex;gap:.08in">${mini({ upto: 1, mode: 'step' })}${mini({ upto: 2, mode: 'step' })}</div>`)}
${item(2, 'Trace first', 'On the "Your turn" page, follow the dotted lines with your finger, then with a crayon.', mini({ mode: 'trace' }))}
${item(3, 'Now draw it yourself', 'Draw it again in the big box. Wobbly lines are perfect: that is how every artist starts!')}
${item(4, 'Color it in', 'Use any colors you like. A purple cat? Why not!')}
<div style="border:2pt dashed #888;border-radius:.2in;padding:.16in .24in;margin-top:.12in">
<div class="f" style="font-size:16pt">For grown-ups</div>
<p style="font-size:12pt;line-height:1.45;margin:.06in 0 0">Sit together for the first few pictures. Name the shapes out loud ("first a big circle, now two triangles")
and praise the effort, not the result. Short sessions of 5 to 10 minutes work best for this age. Tracing builds the pencil control
children need for writing letters later.</p></div>
<div style="position:absolute;right:.2in;bottom:.35in;width:2.3in;height:2.3in">${fig(thing('Sun'), { mode: 'final' })}</div>
<div class="f" style="position:absolute;left:0;bottom:1.2in;width:4.2in;font-size:18pt;font-weight:500">Warm up on the next two pages, then draw the cat on page 8!</div>${pageNo}`;
}

// Pre-writing strokes, the building blocks of drawing and handwriting.
const LINES = [
  ['Straight', D([ln(10, 100, 190, 100)])],
  ['Up and down', D([ln(100, 20, 100, 180)])],
  ['Wavy', D([op('M10 100 Q32 60 55 100 Q78 140 100 100 Q122 60 145 100 Q168 140 190 100')])],
  ['Zig-zag', D([op('M10 130 L40 70 L70 130 L100 70 L130 130 L160 70 L190 130')])],
  ['Bumps', D([op('M10 130 Q30 60 55 130 Q75 60 100 130 Q120 60 145 130 Q165 60 190 130')])],
  ['Loops', D([op('M10 120 Q40 120 50 90 Q55 60 40 66 Q26 76 52 120 Q70 140 95 110 Q105 60 88 66 Q74 76 100 120 Q120 140 145 110 Q155 60 138 66 Q124 76 150 120 Q170 140 190 110')])],
  ['Spiral', D([op('M100 100 Q112 92 114 104 Q114 122 96 122 Q76 120 76 100 Q78 72 104 70 Q136 72 138 100 Q138 140 98 144 Q56 142 54 100 Q56 46 104 44')])],
];
const SHAPES = [
  ['Circle', D([ci(100, 100, 70)])], ['Square', D([rr(32, 32, 136, 136, 4)])], ['Triangle', D([pg([[100, 26], [176, 166], [24, 166]])])],
  ['Oval', D([el(100, 100, 82, 54)])], ['Rectangle', D([rr(16, 50, 168, 100, 4)])], ['Heart', D([heart(100, 100, 64)])], ['Star', D([star(100, 108, 84)])],
];

function certificatePage() {
  const row = ['Cat', 'Sun', 'Car', 'Cupcake', 'Unicorn'];
  return `<div style="position:absolute;inset:.15in .1in .45in;border:5pt double #111;border-radius:.3in;padding:.5in .4in" class="center">
<div class="fig" style="width:1.3in;height:1.3in;margin:0 auto">${fig(thing('Star'), { mode: 'final' })}</div>
<div class="f" style="font-size:22pt;margin-top:.1in">Super Artist</div>
<div class="f" style="font-size:46pt;line-height:1.05">Certificate</div>
<p style="font-size:14pt;margin:.3in 0 .1in">This certificate is proudly given to</p>
<div class="line" style="width:5in;height:.6in"></div>
<p style="font-size:14pt;margin:.35in 0 .1in">for drawing 50 pictures, step by step!</p>
<div style="display:flex;justify-content:space-around;margin-top:.4in;font:600 12pt 'Nunito'"><div><div class="line" style="width:2.2in;height:.4in"></div><br>Date</div><div><div class="line" style="width:2.2in;height:.4in"></div><br>Signed</div></div>
<div style="display:flex;justify-content:center;gap:.15in;margin-top:.35in">${row.map((n) => `<div style="width:.95in;height:.95in">${fig(thing(n), { mode: 'final' })}</div>`).join('')}</div></div>${pageNo}`;
}

function thanksPage() {
  return `<div class="center" style="padding-top:2in">
<div style="width:3in;height:3in;margin:0 auto">${fig(thing('Heart'), { mode: 'final' })}</div>
<h1 style="font-size:34pt;margin-top:.3in">You did it!</h1>
<p style="font-size:14pt;line-height:1.5;margin:.2in .5in">Look at all the pictures you made! Keep drawing every day:
circles, squares and triangles can become anything you imagine.</p>
<p style="font-size:12pt;line-height:1.5;margin:.2in .6in;color:#444">Grown-ups: if your little artist enjoyed this book,
an honest review on Amazon helps other families find it. Thank you!</p>
<div class="f" style="font-size:16pt;margin-top:.3in">${BOOK.imprint}</div></div>${pageNo}`;
}

export function interiorPages() {
  const pages = [
    titlePage(), copyrightPage(BOOK, '<p>All drawings in this book are original works created by Peel the Stack.</p>'), belongsPage(), howToPage(),
    traceRowsPage('Warm-up: lines', 'Trace each line from left to right. These are the lines every picture is made of!', LINES, 9),
    traceRowsPage('Warm-up: shapes', 'Now trace the shapes. Can you say their names?', SHAPES, 9),
    contentsPage('What will you draw?', THINGS, firstPage, 7),
  ];
  if (pages.length !== FRONT_PAGES) throw new Error('front matter count changed: update FRONT_PAGES');
  THINGS.forEach((t, i) => pages.push(stepsPage(t, i, section(i)), practicePage(t, { subtitle: `Draw the ${t.name.toLowerCase()}. ${t.title}` })));
  pages.push(drawBoxPage('Draw anything you like!', 'Which picture was your favorite? Draw it again here, or make up something new.', 'My best drawing'),
    certificatePage(), thanksPage());
  if (pages.length % 2) throw new Error(`page count ${pages.length} must be even`);
  if (pages.length > MAX_PAGES) throw new Error(`page count ${pages.length} is over ${MAX_PAGES}`);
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
