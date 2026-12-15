// Builds the three Gumroad products (printable PDFs in A4 and US Letter, cover
// and preview images) from the KDP book toolkit in ../../../books/toolkit.
// Usage: node build.mjs [kids-drawing-pack|word-search-fun-pack|holiday-activity-pack]
// Intermediates go to $STORE_BUILD (default: a folder under the OS temp dir).
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { ANIMALS, SECTIONS } from '../../../books/my-first-how-to-draw-2-animals/src/animals.mjs';
import { THINGS } from '../../../books/first-how-to-draw/src/things.mjs';
import { svgBox, star } from '../../../books/toolkit/draw.mjs';
import { css as stepCss, stripCss, stripsPage, stripBlock, fig, D } from '../../../books/toolkit/stepbook.mjs';
import { gridHTML, wordList, puzzlePage, keyPage, generatePuzzle, checkPuzzle, validWord, hash, wsCss, stars } from '../../../books/toolkit/wordsearch.mjs';
import { documentHTML, fontFaces } from '../../../books/toolkit/page.mjs';
import { printPDF, screenshot } from '../../../books/toolkit/chrome.mjs';
import { LEVELS, WORD_SEARCH_40, HOLIDAY_PUZZLES } from './puzzles.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..');
const BUILD = process.env.STORE_BUILD || join(tmpdir(), 'store-build');
mkdirSync(BUILD, { recursive: true });

const SIZES = { a4: { w: 8.27, h: 11.69, label: 'A4' }, letter: { w: 8.5, h: 11, label: 'US Letter' } };
// Equal side margins (a printable pack is not bound); top/bottom as in the KDP books so the
// toolkit's page layouts keep the room they were designed for.
const MARGINS = { top: 0.5, bottom: 0.45, outside: 0.6, inside: 0.6 };
const BRAND = 'Peel the Stack';
const LICENSE = 'For personal and classroom use. Please print as many copies as you need for your own family or class, but do not resell, share or upload the file. Drawings, puzzles and layouts were made with AI assistance by Peel the Stack and checked by hand.';

const byName = (list, name) => { const d = list.find((x) => x.name === name); if (!d) throw new Error(`no drawing called ${name}`); return d; };
const animal = (n) => byName(ANIMALS, n);
const thing = (n) => byName(THINGS, n);
const pno = '<div class="pno">{{n}}</div>';
const css = `${stepCss}${stripCss}${wsCss}
.cap{font:700 12.5pt/1.4 'Nunito'}
.pill{display:inline-block;background:#111;color:#fff;border-radius:.3in;padding:.04in .3in .08in}
.lic{position:absolute;left:0;right:0;bottom:.5in;font:600 10pt/1.45 'Nunito';color:#444;border-top:1pt solid #bbb;padding-top:.1in}`;

// ---- shared page builders ------------------------------------------------------

const snowflake = (s = 40) => `<svg width="${s}" height="${s}" viewBox="-20 -20 40 40" style="vertical-align:middle"><g stroke="#111" stroke-width="2.4" stroke-linecap="round" fill="none">${[0, 60, 120].map((a) => `<g transform="rotate(${a})"><line x1="-17" y1="0" x2="17" y2="0"/><path d="M-11 -5 L-8 0 L-11 5 M11 -5 L8 0 L11 5"/></g>`).join('')}</g></svg>`;

function certificate({ title, line, row }) {
  const s = star(100, 108, 84);
  return `<div style="position:absolute;inset:.1in 0 .45in;border:5pt double #111;border-radius:.3in;padding:.45in .4in" class="center">
<div class="fig" style="width:1.1in;height:1.1in;margin:0 auto">${fig(D([s]), { mode: 'final' })}</div>
<div class="f" style="font-size:46pt;line-height:1.05;margin-top:.15in">${title}</div>
<p style="font-size:14pt;margin:.3in 0 .08in">This certificate is proudly given to</p>
<div class="line" style="width:5in;height:.55in"></div>
<p style="font-size:14pt;margin:.3in .3in .08in">${line}</p>
<div style="display:flex;justify-content:space-around;margin-top:.4in;font:600 12pt 'Nunito'"><div><div class="line" style="width:2.2in;height:.4in"></div><br>Date</div><div><div class="line" style="width:2.2in;height:.4in"></div><br>Signed</div></div>
<div style="display:flex;justify-content:center;gap:.15in;margin-top:.45in">${row.map((d) => `<div style="width:.95in;height:.95in">${fig(d, { mode: 'final' })}</div>`).join('')}</div>
<div class="f" style="font-size:15pt;margin-top:.4in">${BRAND}</div></div>${pno}`;
}

function howToPage({ title, intro, steps, demo, license }) {
  const step = (n, t) => `<div style="display:flex;gap:.14in;align-items:center;margin:.1in 0;font:700 14pt/1.3 'Nunito'"><div style="width:.38in;height:.38in;border-radius:50%;background:#111;color:#fff;font:600 16pt 'Fredoka';display:flex;align-items:center;justify-content:center;flex:none">${n}</div><div>${t}</div></div>`;
  return `<h1 style="font-size:40pt">${title}</h1><p class="cap" style="margin:.1in 0 .2in">${intro}</p>
${steps.map((t, i) => step(i + 1, t)).join('')}
${demo ? `<div style="margin-top:.2in;width:100%;height:2.5in;position:relative;display:flex">${stripBlock(demo, 'Ex', { width: 7, maxCell: 1.5, practice: 'Your turn!' }).replace('class="sblock"', 'class="sblock" style="width:100%"')}</div>` : ''}
<div class="lic">${license || LICENSE}</div>${pno}`;
}

// ---- PDF assembly -------------------------------------------------------------

function buildPDFs(slug, title, pagesFor) {
  const dir = join(OUT, slug);
  mkdirSync(dir, { recursive: true });
  const made = {};
  for (const [key, size] of Object.entries(SIZES)) {
    const pages = pagesFor(size);
    const html = documentHTML({ title: `${title} (${size.label})`, trim: size, margins: MARGINS, css, pages });
    const htmlFile = join(BUILD, `${slug}-${key}.html`);
    writeFileSync(htmlFile, html);
    const pdf = join(dir, `${slug}-${key}.pdf`);
    printPDF(htmlFile, pdf);
    made[key] = { pdf, pages: pages.length };
  }
  return made;
}

// ---- covers and previews ---------------------------------------------------------

const palCover = (d, extra = '') => `<div class="cv" ${extra}>${svgBox(d, { mode: 'color', fit: true, halo: true })}</div>`;
const coverCss = `${fontFaces}
*{box-sizing:border-box;margin:0}
body{width:1600px;height:1200px;overflow:hidden;font-family:'Fredoka',sans-serif;font-weight:600;position:relative}
.cv{position:absolute}.cv svg{width:100%;height:100%}
.t{position:absolute;text-align:center;left:0;right:0}
.chip{position:absolute;background:#111;color:#fff;border-radius:60px;padding:10px 40px 16px;font-size:46px}
.brand{position:absolute;bottom:34px;left:0;right:0;text-align:center;font-size:34px;letter-spacing:.04em}`;

function coverHTML({ bg, ink = '#111', lines, chip, art, foot }) {
  return `<!doctype html><meta charset=utf-8><style>${coverCss}body{background:${bg};color:${ink}}</style><body>
${art}${lines}<div class="chip" style="${chip.style}">${chip.text}</div><div class="brand">${foot}</div>`;
}

function shoot(html, file, w, h) {
  const f = join(BUILD, `${Math.random().toString(36).slice(2)}.html`);
  writeFileSync(f, html);
  screenshot(f, file, w, h);
}

// Preview: two PDF pages (rendered by pdftoppm) on a tinted backdrop, 1600x1200.
function preview(slug, pdf, pageNos, outFile, bg) {
  const imgs = pageNos.map((n) => {
    const base = join(BUILD, `${slug}-p${n}`);
    execFileSync('pdftoppm', ['-r', '110', '-f', String(n), '-l', String(n), '-png', '-singlefile', pdf, base]);
    return pathToFileURL(`${base}.png`).href;
  });
  const w = 744, gap = 50;
  const html = `<!doctype html><meta charset=utf-8><style>*{margin:0}body{width:1600px;height:1200px;background:${bg};overflow:hidden;position:relative}
img{position:absolute;top:120px;height:960px;border-radius:6px;box-shadow:0 14px 40px rgba(0,0,0,.35);background:#fff}</style><body>
${imgs.map((u, i) => `<img src="${u}" style="left:${(1600 - (imgs.length * w + (imgs.length - 1) * gap)) / 2 + i * (w + gap)}px;">`).join('')}`;
  shoot(html, outFile, 1600, 1200);
}

// ---- product 1: Kids Drawing Pack, 50 step-by-step animals -------------------------

function drawingPack() {
  const slug = 'kids-drawing-pack';
  const title = 'Kids Drawing Pack: 50 Step-by-Step Animals';
  const pagesFor = () => {
    const pages = [
      `<div class="center" style="padding-top:.5in"><div class="f" style="font-size:30pt">Kids Drawing Pack</div>
<div class="f" style="font-size:78pt;line-height:1">50 Animals</div>
<div class="pill f" style="font-size:28pt;margin-top:.14in">Step by Step</div>
<div class="f" style="font-size:17pt;margin:.14in 0 0;font-weight:500">Every animal in 3 easy steps, with a practice box<br>Printable on A4 or US Letter &middot; ages 4-8</div></div>
<div style="position:absolute;left:0;right:0;top:4in;display:grid;grid-template-columns:repeat(4,1fr);gap:.2in">${['Cow', 'Tiger', 'Panda', 'Octopus', 'Giraffe', 'Fox', 'Dolphin', 'Elephant'].map((n) => `<div style="height:1.5in">${fig(animal(n), { mode: 'final' })}</div>`).join('')}</div>
<div class="center f" style="position:absolute;bottom:.4in;left:0;right:0;font-size:18pt">${BRAND}</div>`,
      howToPage({ title: 'How to Use This Pack', intro: 'Pick any animal. Each strip shows the picture growing from step 1 to step 3.',
        steps: ['Look at step 1. Draw only that shape, lightly, with a pencil.', 'Add what step 2 shows. The grey lines are the ones you already drew.', 'Finish with step 3. Now trace over it with a marker.', 'Draw the animal again in the practice box. Add colors and give it a name!'], demo: animal('Cow') }),
    ];
    const sectionOf = (i) => [...SECTIONS].reverse().find((s) => i >= s.from).title;
    for (let i = 0; i < ANIMALS.length; i += 3) { // three per page, straight through, so no page is mostly empty
      const heads = [...new Set(ANIMALS.slice(i, i + 3).map((_, k) => sectionOf(i + k)))];
      pages.push(stripsPage(ANIMALS.slice(i, i + 3), { heading: heads.join(' + '), first: i, width: 6.9, maxCell: 1.75 }));
    }
    const done = ANIMALS.map((a, i) => `<div style="display:flex;align-items:center;gap:.1in;font:700 11pt 'Nunito';padding:.03in 0"><i style="width:.2in;height:.2in;border:1.8pt solid #111;border-radius:.05in;flex:none"></i><span>${i + 1}. ${a.name}</span></div>`).join('');
    pages.push(`<h1 style="font-size:34pt">My Animal Checklist</h1><p class="cap" style="margin:.06in 0 .2in">Tick each animal when you have drawn it.</p><div style="display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(17,auto);grid-auto-flow:column;column-gap:.3in">${done}</div>${pno}`);
    pages.push(certificate({ title: 'Super Artist', line: 'for drawing 50 animals, step by step!', row: ['Cow', 'Elephant', 'Tiger', 'Panda', 'Dolphin'].map(animal) }));
    return pages;
  };
  const made = buildPDFs(slug, title, pagesFor);
  const art = ['Cow', 'Tiger', 'Panda', 'Giraffe', 'Octopus', 'Fox', 'Elephant', 'Polar Bear', 'Dolphin'].map((n, i) => {
    const x = [60, 270, 480, 60, 270, 480, 60, 270, 480][i] + 0, y = [330, 330, 330, 600, 600, 600, 870, 870, 870][i];
    return palCover(animal(n), `style="left:${x + 770}px;top:${y - 300}px;width:250px;height:250px"`);
  }).join('');
  shoot(coverHTML({ bg: '#bde8d0', art,
    lines: `<div class="t" style="left:0;right:auto;width:780px;top:150px;font-size:70px;line-height:1">Kids Drawing Pack</div>
<div class="t" style="left:0;right:auto;width:780px;top:240px;font-size:200px;line-height:1">50</div>
<div class="t" style="left:0;right:auto;width:780px;top:470px;font-size:96px;line-height:1">Animals</div>
<div class="t" style="left:0;right:auto;width:780px;top:610px;font-size:50px">Step-by-step drawing lessons</div>
<div class="t" style="left:0;right:auto;width:780px;top:690px;font-size:34px;font-weight:500">3 easy steps each &middot; practice boxes &middot; checklist<br>Printable A4 + US Letter</div>`,
    chip: { text: 'Ages 4-8', style: 'left:250px;top:850px' }, foot: BRAND }), join(OUT, slug, 'cover.png'), 1600, 1200);
  preview(slug, made.letter.pdf, [3], join(OUT, slug, 'preview-1.png'), '#bde8d0');
  preview(slug, made.letter.pdf, [2, 8], join(OUT, slug, 'preview-2.png'), '#cfe9ff');
  preview(slug, made.letter.pdf, [made.letter.pages - 1, made.letter.pages], join(OUT, slug, 'preview-3.png'), '#ffe9a8');
  return made;
}

// ---- puzzles -----------------------------------------------------------------------

function makePuzzles(themes, seed) {
  const out = [], problems = [];
  themes.forEach((theme, ti) => theme.puzzles.forEach((pz, pi) => {
    const level = LEVELS[theme.level], num = out.length + 1, tag = `#${num} ${pz.title}`;
    if (pz.words.length !== level.count) problems.push(`${tag}: ${pz.words.length} words, level needs ${level.count}`);
    if (new Set(pz.words).size !== pz.words.length) problems.push(`${tag}: duplicate word`);
    for (const w of pz.words) problems.push(...validWord(w, level).map((m) => `${tag}: ${m}`));
    let g;
    try { g = generatePuzzle(pz.words, level.n, level.dirs, hash(`${seed}:${num}`)); } catch (e) { problems.push(`${tag}: ${e.message}`); return; }
    problems.push(...checkPuzzle(g, level, tag));
    out.push({ num, title: pz.title, theme: theme.name, level: theme.level + 1, words: [...pz.words].sort(), draw: pz.draw,
      fact: pz.fact ?? (pi === 0 ? theme.fact : null), n: level.n, grid: g.grid, placed: g.placed, hint: level.hint });
  }));
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  return out;
}

const puzzlePages = (ps) => ps.map((p) => puzzlePage({ ...p, levelCount: 3, cell: Math.min(0.6, 5.8 / p.n) }));
const keyPages = (ps) => { const o = []; for (let i = 0; i < ps.length; i += 6) { const c = ps.slice(i, i + 6); o.push(keyPage(c, c[0].num, c.at(-1).num)); } return o; };

const EX = [['C', 'A', 'T', 'P', 'M', 'S'], ['O', 'W', 'K', 'E', 'N', 'U'], ['W', 'D', 'B', 'N', 'O', 'N'], ['L', 'F', 'I', 'S', 'H', 'Z'], ['R', 'U', 'G', 'X', 'T', 'Q'], ['V', 'D', 'O', 'G', 'A', 'J']];
const EX_HI = [{ cells: [[0, 0], [0, 1], [0, 2]] }, { cells: [[0, 5], [1, 5], [2, 5]] }, { cells: [[3, 1], [3, 2], [3, 3], [3, 4]] }, { cells: [[5, 1], [5, 2], [5, 3]] }];

function howToPlay(extra = '') {
  const step = (n, t) => `<div style="display:flex;gap:.14in;align-items:center;margin:.1in 0;font:700 14.5pt/1.3 'Nunito'"><div style="width:.38in;height:.38in;border-radius:50%;background:#111;color:#fff;font:600 16pt 'Fredoka';display:flex;align-items:center;justify-content:center;flex:none">${n}</div><div>${t}</div></div>`;
  return `<h1 style="font-size:44pt">How to Play</h1>
${step(1, 'Look at the word list under the grid.')}${step(2, 'Hunt for each word in the letter grid.')}${step(3, 'Circle the word when you find it, then tick its circle in the list.')}${step(4, 'Stuck? Look for the first letter. Peek at the answer key only after you have tried!')}
<div style="display:flex;gap:.4in;margin-top:.25in;align-items:center"><div>${gridHTML(EX, 0.52, { hi: EX_HI })}</div>
<div style="font:700 13pt/1.35 'Nunito'">${wordList(['CAT', 'FISH', 'DOG', 'SUN'], 15, 1)}<div style="margin-top:.14in">Can you find CAT, SUN, FISH and DOG in this practice grid? They are shaded for you.</div></div></div>
${extra}<div class="lic">${LICENSE}</div>${pno}`;
}

const wsCover = (kind) => {
  const rows = ['SKYWORDQ', 'UNDAYXPT', 'NFINDMEL', 'DTHEMRAB', 'AFUNKSTO', 'WOINSPUL', 'ITARBONG', 'BEAMQDOW'].map((r) => r.split(''));
  const hi = [{ cells: [[0, 3], [0, 4], [0, 5], [0, 6]] }, { cells: [[2, 1], [2, 2], [2, 3], [2, 4]] }, { cells: [[4, 1], [4, 2], [4, 3]] }];
  return `<div class="center" style="padding-top:.5in">${kind}<div style="margin-top:.2in;display:flex;justify-content:center">${gridHTML(rows, 0.42, { hi })}</div></div>`;
};

function wordSearchPack() {
  const slug = 'word-search-fun-pack';
  const title = 'Word Search Fun Pack: 40 Themed Puzzles for Ages 6-8';
  const ps = makePuzzles(WORD_SEARCH_40, 'store-word-search-fun-pack-v1');
  const levelNote = `<h2 style="font-size:22pt;margin:.3in 0 .08in">Three levels</h2><div class="cap">${stars(1, 3, 13)} Level 1: small grids, words across and down.<br>${stars(2, 3, 13)} Level 2: a little bigger, still across and down.<br>${stars(3, 3, 13)} Level 3: bigger grids, words also go slanted.</div>`;
  const pagesFor = () => [
    wsCover(`<div class="f" style="font-size:72pt;line-height:.98">Word<br>Search</div><div class="f" style="font-size:30pt;margin-top:.1in">Fun Pack</div>
<div class="pill f" style="font-size:26pt;margin-top:.16in">40 Puzzles &middot; Ages 6-8</div>`) + `<div class="f center" style="position:absolute;bottom:.4in;left:0;right:0;font-size:18pt">${BRAND}</div>`,
    howToPlay(levelNote), ...puzzlePages(ps), ...keyPages(ps),
    certificate({ title: 'Word Search Champion', line: 'for hunting down every word in 40 puzzles!', row: ['Fox', 'Panda', 'Cow'].map(animal) }),
  ];
  const made = buildPDFs(slug, title, pagesFor);
  const rows = ['PIRATEQS', 'ZKLMAHOY', 'CASTLEWD', 'BAKERYNJ', 'ROBOTFUX', 'DESERTGH', 'QWNPLIMV', 'HJKSTARZ'].map((r) => r.split(''));
  const hi = [{ cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]] }, { cells: [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5]] }, { cells: [[3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5]] }, { cells: [[4, 0], [4, 1], [4, 2], [4, 3], [4, 4]] }, { cells: [[5, 0], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5]] }];
  const grid = `<div style="position:absolute;left:870px;top:250px;background:#fff;padding:30px;border-radius:30px;transform:rotate(3deg);box-shadow:0 12px 34px rgba(0,0,0,.25)">${gridHTML(rows, 0.78, { hi, font: 0.64 })}</div>`;
  shoot(coverHTML({ bg: '#ffd98a', art: grid,
    lines: `<div class="t" style="left:0;right:auto;width:800px;top:150px;font-size:150px;line-height:.95">Word<br>Search</div>
<div class="t" style="left:0;right:auto;width:800px;top:470px;font-size:84px">Fun Pack</div>
<div class="t" style="left:0;right:auto;width:800px;top:600px;font-size:50px">40 themed puzzles</div>
<div class="t" style="left:0;right:auto;width:800px;top:680px;font-size:34px;font-weight:500">Big letters &middot; fun facts &middot; answer key<br>Printable A4 + US Letter</div>`,
    chip: { text: 'Ages 6-8', style: 'left:280px;top:850px' }, foot: BRAND }), join(OUT, slug, 'cover.png'), 1600, 1200);
  preview(slug, made.letter.pdf, [3], join(OUT, slug, 'preview-1.png'), '#ffd98a');
  preview(slug, made.letter.pdf, [2, 20], join(OUT, slug, 'preview-2.png'), '#cfe9ff');
  preview(slug, made.letter.pdf, [made.letter.pages - 3, made.letter.pages], join(OUT, slug, 'preview-3.png'), '#bde8d0');
  return made;
}

// ---- product 3: Holiday Activity Pack -------------------------------------------------

function holidayPack() {
  const slug = 'holiday-activity-pack';
  const title = 'Holiday Activity Pack: Christmas and Winter Fun';
  const ps = makePuzzles(HOLIDAY_PUZZLES, 'store-holiday-pack-v1');
  const draws = [thing('Snowman'), thing('Gift'), thing('Star'), thing('Penguin'), thing('Owl'), thing('Bear'), animal('Polar Bear'), animal('Narwhal'), animal('Seal')];
  const colorPages = ['Snowman', 'Gift', 'Penguin', 'Polar Bear', 'Owl', 'Narwhal'].map((n) => {
    const d = [...draws].find((x) => x.name === n);
    return `<div class="center"><h1 style="font-size:40pt">Color the ${n}!</h1><p class="cap" style="margin-top:.04in">Use your favorite colors. Add snow, stars and a background.</p></div>
<div style="position:absolute;top:1.3in;left:0;right:0;bottom:.5in;border:3pt solid #111;border-radius:.3in"><div style="position:absolute;top:.15in;left:.2in">${snowflake(46)}</div><div style="position:absolute;top:.15in;right:.2in">${snowflake(46)}</div><div style="position:absolute;bottom:.15in;left:.2in">${snowflake(46)}</div><div style="position:absolute;bottom:.15in;right:.2in">${snowflake(46)}</div>
<div class="fig" style="position:absolute;inset:.6in .5in">${svgBox(d, { fit: true, mode: 'final', weight: 1.5 })}</div></div>${pno}`;
  });
  const pagesFor = () => {
    const pages = [
      `<div class="center" style="padding-top:.45in"><div class="f" style="font-size:30pt">Holiday</div><div class="f" style="font-size:66pt;line-height:1">Activity Pack</div>
<div class="pill f" style="font-size:24pt;margin-top:.14in">Christmas &amp; Winter Fun</div>
<div class="f" style="font-size:16pt;margin-top:.14in;font-weight:500">Drawing &middot; coloring &middot; word search<br>Printable on A4 or US Letter &middot; ages 4-8</div></div>
<div style="position:absolute;left:0;right:0;top:3.9in;display:grid;grid-template-columns:repeat(3,1fr);gap:.2in">${['Snowman', 'Gift', 'Penguin', 'Owl', 'Star', 'Bear'].map((n) => `<div style="height:1.9in">${fig(draws.find((x) => x.name === n), { mode: 'final' })}</div>`).join('')}</div>
<div class="center f" style="position:absolute;bottom:.4in;left:0;right:0;font-size:18pt">${BRAND}</div>`,
      howToPlay(`<p class="cap" style="margin-top:.3in"><b>Inside:</b> 9 step-by-step drawings, 6 coloring pages, 6 winter word searches with an answer key, a snow-scene page and a certificate. The theme is winter fun and the Christmas season; nothing here is religious.</p>`),
    ];
    for (let i = 0; i < draws.length; i += 3) pages.push(stripsPage(draws.slice(i, i + 3), { heading: 'Draw it', first: i, width: 6.9, maxCell: 1.75 }));
    pages.push(...colorPages, ...puzzlePages(ps));
    pages.push(`<h1 style="font-size:34pt">My Winter Scene</h1><p class="cap" style="margin:.06in 0 .16in">Draw a snowy day: a snowman, a house, a sled, a sky full of snowflakes.</p>
<div class="box" style="position:absolute;top:1.1in;left:0;right:0;height:5.6in"><div class="label">Draw here</div></div>
<div style="position:absolute;left:0;right:0;top:7in"><div class="f" style="font-size:20pt;margin-bottom:.1in">My winter wish list</div>${Array.from({ length: 4 }, () => '<div style="border-bottom:1.6pt solid #111;height:.42in"></div>').join('')}</div>${pno}`);
    pages.push(...keyPages(ps));
    pages.push(certificate({ title: 'Winter Fun Champion', line: 'for drawing, coloring and puzzling all through the holidays!', row: ['Snowman', 'Gift', 'Penguin', 'Owl', 'Star'].map((n) => draws.find((x) => x.name === n)) }));
    return pages;
  };
  const made = buildPDFs(slug, title, pagesFor);
  const art = ['Snowman', 'Gift', 'Penguin', 'Owl', 'Star', 'Polar Bear'].map((n, i) => palCover(draws.find((x) => x.name === n), `style="left:${[860, 1130, 860, 1130, 1120, 880][i]}px;top:${[90, 90, 400, 400, 720, 720][i]}px;width:${i < 4 ? 250 : 260}px;height:${i < 4 ? 250 : 260}px"`)).join('');
  shoot(coverHTML({ bg: '#c9e6ff', art,
    lines: `<div class="t" style="left:0;right:auto;width:800px;top:130px;font-size:70px">Holiday</div>
<div class="t" style="left:0;right:auto;width:800px;top:210px;font-size:140px;line-height:1">Activity<br>Pack</div>
<div class="t" style="left:0;right:auto;width:800px;top:520px;font-size:54px">Christmas &amp; Winter Fun</div>
<div class="t" style="left:0;right:auto;width:800px;top:610px;font-size:34px;font-weight:500">Drawing &middot; coloring &middot; word search<br>Printable A4 + US Letter</div>`,
    chip: { text: 'Ages 4-8', style: 'left:280px;top:850px' }, foot: BRAND }), join(OUT, slug, 'cover.png'), 1600, 1200);
  preview(slug, made.letter.pdf, [3], join(OUT, slug, 'preview-1.png'), '#c9e6ff');
  preview(slug, made.letter.pdf, [6, 12], join(OUT, slug, 'preview-2.png'), '#ffe1e1');
  preview(slug, made.letter.pdf, [14, made.letter.pages - 2], join(OUT, slug, 'preview-3.png'), '#d6f0d0');
  return made;
}

const ALL = { 'kids-drawing-pack': drawingPack, 'word-search-fun-pack': wordSearchPack, 'holiday-activity-pack': holidayPack };
for (const name of process.argv[2] ? [process.argv[2]] : Object.keys(ALL)) {
  const made = ALL[name]();
  console.log(name, Object.fromEntries(Object.entries(made).map(([k, v]) => [k, v.pages])));
}
