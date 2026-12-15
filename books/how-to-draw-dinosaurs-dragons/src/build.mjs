// Builds the interior of "How to Draw Dinosaurs, Dragons and Monsters for
// Kids" as a KDP-ready PDF: 8.5 x 11 in, black & white, no bleed, mirrored
// margins, fonts embedded. 108 pages: KDP's flat printing cost covers 24-108
// pages (at 110 the per-page formula already gives $2.87).
// Usage: node src/build.mjs            -> interior.pdf (+ build/interior.html)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CREATURES, SECTIONS } from './creatures.mjs';
import { BOOK } from './book.mjs';
import { svgBox, rr, ci, el, pa, pg, ln, op, heart, star, tube } from '../../toolkit/draw.mjs';
import { css, fig, D, pageNo, stepsPage, practicePage, contentsPage, traceRowsPage, drawBoxPage, copyrightPage } from '../../toolkit/stepbook.mjs';
import { documentHTML } from '../../toolkit/page.mjs';
import { printPDF } from '../../toolkit/chrome.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = join(ROOT, 'build');

const TRIM = { w: 8.5, h: 11 };
// KDP minimums for 24-150 pages: inside 0.375 in, outside/top/bottom 0.25 in.
// We use more so nothing sits near the trim or the binding.
const MARGINS = { top: 0.5, bottom: 0.45, outside: 0.5, inside: 0.7 };
const MAX_PAGES = 108; // the most pages at the flat $2.84 printing cost

const FRONT_PAGES = 7; // title, copyright, belongs-to, how-to, 2 warm-ups, contents
const firstPage = (i) => FRONT_PAGES + 1 + i * 2; // steps page (left); practice page is +1
const sectionOf = (i) => [...SECTIONS].reverse().find((s) => i >= s.from).title;
const find = (name) => CREATURES.find((c) => c.name === name);

// A three-toed dinosaur footprint, the icon beside every fact.
const FOOT = D([el(100, 136, 42, 46), el(54, 66, 16, 28), el(100, 46, 16, 30), el(146, 66, 16, 28)]);

function lessonPages(c, i) {
  const opts = { nameSize: c.name.length > 14 ? 27 : c.name.length > 10 ? 33 : undefined };
  if (c.fact) {
    const label = sectionOf(i) === 'Prehistoric Pals' ? 'Fun fact' : 'Dino fact';
    Object.assign(opts, { icon: FOOT, note: `<b>${label}:</b> ${c.fact}` });
  }
  const subtitle = c.fact ? `Draw the ${c.name === 'Baby Dino' ? 'baby dino' : c.name}` : `Draw ${c.name}, ${c.title.replace(/^The /, 'the ')}`;
  return [stepsPage(c, i, sectionOf(i), opts), practicePage(c, { subtitle })];
}

function titlePage() {
  const ring = [['T. rex', 0.1, 4.2, 2.1], ['Puff', 5.2, 4.2, 2.0], ['Triceratops', 0.1, 6.9, 2.2], ['Chomp', 5.3, 7.0, 1.9]];
  return `<div class="center" style="padding-top:.45in">
<div class="f" style="font-size:28pt">How to Draw</div>
<div class="f" style="font-size:60pt;line-height:1.02">Dinosaurs,<br>Dragons &amp; Monsters</div>
<div class="f" style="font-size:19pt;margin-top:.12in;font-weight:500">${BOOK.titleLine}</div>
<div class="f" style="font-size:16pt;margin-top:.05in;font-weight:500;color:#444">for kids ages ${BOOK.ages}</div></div>
<div style="position:absolute;left:2.35in;top:5.1in;width:2.6in;height:2.9in">${fig(find('Stegosaurus'), { mode: 'final' })}</div>
${ring.map(([n, x, y, s]) => `<div style="position:absolute;left:${x}in;top:${y}in;width:${s}in;height:${s}in">${fig(find(n), { mode: 'final' })}</div>`).join('')}
<div class="center f" style="position:absolute;bottom:.3in;left:0;right:0;font-size:18pt">${BOOK.imprint}</div>`;
}

function belongsPage() {
  return `<div class="center" style="padding-top:.5in"><div class="f" style="font-size:40pt">This book belongs to</div>
<div class="line" style="width:5.6in;height:1in;margin-top:.2in"></div></div>
<div style="position:absolute;left:1.6in;right:1.6in;top:3.2in;height:4.5in">${fig(find('Baby Dino'), { mode: 'final' })}</div>
<div class="center f" style="position:absolute;bottom:.8in;left:0;right:0;font-size:19pt;font-weight:500">Hi! I just hatched. Let's draw some dinosaurs together!</div>${pageNo}`;
}

function howToPage() {
  const demo = find('Triceratops');
  const mini = (opts) => `<div class="cell" style="width:1.25in;height:1.25in;padding:0;flex:none">${fig(demo, opts)}</div>`;
  const item = (n, title, text, art = '') => `<div style="display:flex;gap:.22in;align-items:center;margin-bottom:.17in">
<div class="num" style="width:.58in;height:.58in;font-size:21pt">${n}</div>
<div style="flex:1"><div class="f" style="font-size:17pt">${title}</div><p style="margin:.03in 0 0;font-size:12.5pt;line-height:1.4">${text}</p></div>${art}</div>`;
  return `<h1 style="font-size:34pt;margin:.05in 0 .16in">How to use this book</h1>
<p style="font-size:13pt;margin:0 0 .2in">You need: a pencil, an eraser, and crayons or markers. That's it!</p>
${item(1, 'Follow the 5 steps', '<b>Grey lines</b> are the ones you already drew. <b>Black lines</b> are the new ones to add in that step.',
  `<div style="display:flex;gap:.08in">${mini({ upto: 2, mode: 'step' })}${mini({ upto: 3, mode: 'step' })}</div>`)}
${item(2, 'Draw lightly first', 'Start with soft pencil lines. Go over them with a marker when you are happy.')}
${item(3, 'Trace, then draw', 'On the "Your turn" page, trace the dotted picture first. Then draw it again by yourself in the big box.', mini({ mode: 'trace' }))}
${item(4, 'Read the dino fact', 'Every dinosaur comes with a true fact and a way to say its name. Dragons and monsters are made up, so you can invent their stories!')}
<div style="border:2pt dashed #888;border-radius:.2in;padding:.14in .24in;margin-top:.06in">
<div class="f" style="font-size:16pt">For grown-ups</div>
<p style="font-size:12pt;line-height:1.45;margin:.05in 0 0">The pictures get trickier through each group: Dinosaurs, Prehistoric Pals, Dragons and
Friendly Monsters. Younger artists can start with the round, simple ones (Baby Dino, Puff, Blob) and trace before drawing. Read the facts aloud
and try the names together: big words are half the fun at this age.</p></div>
<div style="position:absolute;right:.1in;bottom:.35in;width:2.2in;height:2.2in">${fig(find('Snoozy'), { mode: 'final' })}</div>
<div class="f" style="position:absolute;left:0;bottom:1.1in;width:4.3in;font-size:18pt;font-weight:500">Warm up on the next two pages, then meet Baby Dino on page ${firstPage(0)}!</div>${pageNo}`;
}

// Lines and shapes the drawings in this book are made of.
const LINES = [
  ['Zig-zag spikes', D([op('M10 130 L40 70 L70 130 L100 70 L130 130 L160 70 L190 130')])],
  ['Bumpy back', D([op('M10 130 Q30 60 55 130 Q75 60 100 130 Q120 60 145 130 Q165 60 190 130')])],
  ['Long neck', D([op('M20 180 Q40 60 120 40 Q170 30 186 60')])],
  ['Wavy water', D([op('M10 100 Q32 60 55 100 Q78 140 100 100 Q122 60 145 100 Q168 140 190 100')])],
  ['Curly tail', D([op('M10 150 Q100 160 150 110 Q180 70 140 60 Q110 60 120 92 Q132 110 150 96')])],
  ['Spiral shell', D([op('M100 100 Q112 92 114 104 Q114 122 96 122 Q76 120 76 100 Q78 72 104 70 Q136 72 138 100 Q138 140 98 144 Q56 142 54 100 Q56 46 104 44')])],
  ['Loop-de-loop', D([op('M10 120 Q40 120 50 90 Q55 60 40 66 Q26 76 52 120 Q70 140 95 110 Q105 60 88 66 Q74 76 100 120 Q120 140 145 110 Q155 60 138 66 Q124 76 150 120 Q170 140 190 110')])],
];
const SHAPES = [
  ['Circle', D([ci(100, 100, 70)])], ['Oval', D([el(100, 100, 82, 54)])], ['Egg', D([pa('M100 24 Q154 26 160 112 Q160 176 100 178 Q40 176 40 112 Q46 26 100 24 Z')])],
  ['Triangle horn', D([pg([[60, 170], [120, 22], [150, 170]])])], ['Rounded box', D([rr(24, 44, 152, 112, 30)])], ['Half circle', D([pa('M24 150 Q24 40 100 40 Q176 40 176 150 Z')])],
  ['Heart', D([heart(100, 100, 64)])],
];

// ---- back matter
const PARTS = [
  ['Heads', [D([rr(30, 50, 140, 100, 44)]), D([ci(100, 100, 70)]), D([rr(20, 56, 160, 84, 30)]), D([pa('M30 150 Q30 40 100 40 Q170 40 170 150 Z')])]],
  ['Horns', [D([pg([[40, 170], [30, 30], [90, 140]]), pg([[160, 170], [170, 30], [110, 140]])]), D([pa('M50 170 Q20 90 70 30 Q60 100 96 160 Z'), pa('M150 170 Q180 90 130 30 Q140 100 104 160 Z')]),
    D([pg([[80, 180], [100, 20], [120, 180]])]), D([op('M60 180 L60 40 M60 110 L30 70 M60 90 L90 50', { w: 9 }), op('M140 180 L140 40 M140 110 L170 70 M140 90 L110 50', { w: 9 })])]],
  ['Wings', [D([pa('M20 150 Q60 20 180 50 Q160 80 170 110 Q140 100 130 130 Q100 112 90 150 Q60 130 20 150 Z')]), D([pa('M30 160 Q40 40 170 30 L150 60 L180 80 L150 100 L176 124 Q100 140 30 160 Z')]),
    D([pa('M30 170 Q20 60 150 30 Q170 120 30 170 Z'), op('M40 160 Q90 110 140 50', { w: 6 })]), D([el(100, 100, 60, 44), op('M60 100 Q100 70 140 100', { w: 6 })])]],
  ['Tails', [D([...tube([20, 60], [100, 60], [130, 150], [170, 160], 40, 10), pg([[156, 140], [196, 160], [156, 180]])]), D([...tube([20, 100], [80, 100], [120, 100], [160, 100], 40, 14), el(170, 100, 26, 22)]),
    D([...tube([20, 160], [140, 170], [190, 80], [120, 60], 36, 10)]), D([...tube([20, 60], [80, 120], [130, 130], [168, 112], 36, 10), heart(176, 104, 20)])]],
  ['Breath', [D([pa('M30 120 Q60 60 80 90 Q100 40 120 80 Q150 40 160 90 Q190 110 160 140 Q100 170 30 120 Z')]),
    D([op('M100 30 L100 170 M40 65 L160 135 M160 65 L40 135', { w: 9 })]), D([ci(70, 120, 34), ci(130, 70, 24), ci(150, 150, 16)]), D([heart(70, 110, 40), heart(150, 70, 26)])]],
];
function partsPage() {
  const row = ([name, ds]) => `<div style="display:flex;align-items:center;gap:.16in;height:1.62in">
<div class="f" style="width:1.05in;font-size:16pt">${name}</div>${ds.map((d) => `<div class="cell" style="width:1.4in;height:1.48in;padding:0">${fig(d, { mode: 'final', sw: 8 })}</div>`).join('')}</div>`;
  return `<h1 style="font-size:30pt;margin:0 0 .06in">Build-a-Dragon parts</h1>
<p style="font-size:12.5pt;margin:0 0 .16in">Pick one part from each row and put them together to invent a brand-new dragon. Mix and match!</p>
${PARTS.map(row).join('')}${pageNo}`;
}

function inventPage() {
  return `<h1 style="font-size:32pt;margin:0 0 .12in">Invent your own dragon</h1>
<div class="n" style="font-size:14pt;line-height:2.3">My dragon's name is <span class="line" style="width:4.1in"></span><br>
It breathes <span class="line" style="width:2.2in"></span> and it loves <span class="line" style="width:2.4in"></span></div>
<div class="box" style="position:absolute;top:1.85in;left:0;right:0;bottom:.3in"><div class="label">Draw it here!</div></div>${pageNo}`;
}

function dinoLandPage() {
  const land = D([op('M0 146 L24 146 L64 56 L76 48 L90 56 L130 146 L200 146', { w: 2.5 }), op('M62 46 Q66 32 76 38 Q84 22 94 36 Q104 28 104 44', { w: 2.5 }),
    op('M166 146 Q164 120 168 94 M168 94 Q150 84 140 94 M168 94 Q186 82 196 92 M168 96 Q154 100 148 112 M168 96 Q182 100 188 112', { w: 2.5 })]);
  return `<h1 style="font-size:32pt;margin:0 0 .08in">Welcome to Dino Land!</h1>
<p style="font-size:12.5pt;margin:0 0 .16in">Trace the volcano and the palm tree, then fill the land with your favorite dinosaurs. Who is flying in the sky?</p>
<div class="box" style="position:absolute;top:1.1in;left:0;right:0;bottom:.3in;overflow:hidden">
<svg viewBox="0 0 200 150" style="position:absolute;left:0;bottom:0;width:100%;height:auto">${svgBox(land, { mode: 'trace', sw: 3 }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></div>${pageNo}`;
}

function certificatePage() {
  const row = ['T. rex', 'Triceratops', 'Puff', 'Blob', 'Stegosaurus'];
  return `<div style="position:absolute;inset:.15in .1in .45in;border:5pt double #111;border-radius:.3in;padding:.45in .4in" class="center">
<div class="fig" style="width:1.4in;height:1.4in;margin:0 auto">${svgBox(find('Baby Dino'), { mode: 'final', fit: true })}</div>
<div class="f" style="font-size:22pt;margin-top:.1in">Certificate of</div>
<div class="f" style="font-size:46pt;line-height:1.05">Roar-some Drawing</div>
<p style="font-size:14pt;margin:.3in 0 .1in">This certificate is proudly given to</p>
<div class="line" style="width:5in;height:.6in"></div>
<p style="font-size:14pt;margin:.35in 0 .1in">for drawing ${CREATURES.length} dinosaurs, dragons and monsters, step by step!</p>
<div style="display:flex;justify-content:space-around;margin-top:.4in;font:600 12pt 'Nunito'"><div><div class="line" style="width:2.2in;height:.4in"></div><br>Date</div><div><div class="line" style="width:2.2in;height:.4in"></div><br>Signed</div></div>
<div style="display:flex;justify-content:center;gap:.15in;margin-top:.35in">${row.map((n) => `<div class="fig" style="width:.95in;height:.95in">${svgBox(find(n), { mode: 'final', fit: true })}</div>`).join('')}</div></div>${pageNo}`;
}

function thanksPage() {
  return `<div class="center" style="padding-top:2in">
<div style="width:3in;height:3in;margin:0 auto">${fig(find('Puff'), { mode: 'final' })}</div>
<h1 style="font-size:34pt;margin-top:.3in">Thanks for drawing with us!</h1>
<p style="font-size:14pt;line-height:1.5;margin:.2in .5in">From a tiny Baby Dino to a two-headed dragon, you drew them all.
Keep drawing every day: every great artist started with a circle and an oval.</p>
<p style="font-size:12pt;line-height:1.5;margin:.2in .6in;color:#444">Grown-ups: if your young artist enjoyed this book,
an honest review on Amazon helps other families find it. Thank you!</p>
<div class="f" style="font-size:16pt;margin-top:.3in">${BOOK.imprint}</div></div>${pageNo}`;
}

// ------------------------------------------------------------------ assemble
export function interiorPages() {
  const pages = [titlePage(), copyrightPage(BOOK, '<p>All drawings in this book are original works created by Peel the Stack. The dinosaur facts were checked against the Natural History Museum (London) Dino Directory and other published references.</p>'),
    belongsPage(), howToPage(),
    traceRowsPage('Warm-up: lines', 'Trace each line from left to right. Spikes, bumps, necks and tails are all made of lines like these!', LINES, 9),
    traceRowsPage('Warm-up: shapes', 'Every creature in this book starts with one of these big shapes. Can you say their names?', SHAPES, 9),
    contentsPage('Who will you draw?', CREATURES, firstPage, 6, { nameSize: 9.5 })];
  if (pages.length !== FRONT_PAGES) throw new Error('front matter count changed: update FRONT_PAGES');
  CREATURES.forEach((c, i) => pages.push(...lessonPages(c, i)));
  pages.push(partsPage(), inventPage(), dinoLandPage(), certificatePage(), thanksPage());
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
