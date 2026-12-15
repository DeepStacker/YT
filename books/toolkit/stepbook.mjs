// Page builders shared by the step-by-step "Draw-Along" books: the lesson
// spread (steps page + practice page), contents grid, warm-up rows, and the
// common CSS. Each book supplies its own drawings, front and back matter.
import { svgBox, ci, rr, ln, op } from './draw.mjs';

export const pageNo = `<div class="pno">{{n}}</div>`;
export const fig = (drawing, opts = {}, cls = '') => `<div class="fig ${cls}">${svgBox(drawing, { fit: true, ...opts })}</div>`;
export const D = (...steps) => ({ steps });

export const css = `
h1,h2,h3,.f{font-family:'Fredoka',sans-serif;font-weight:600;margin:0;letter-spacing:.01em}
p,li,.n{font-family:'Nunito',sans-serif}
.pno{position:absolute;bottom:0;font:600 11pt 'Fredoka';color:#555}
.recto .pno{right:0} .verso .pno{left:0}
.fig{display:flex;align-items:center;justify-content:center}
.fig svg{width:100%;height:100%}
.head{display:flex;align-items:center;gap:.18in;height:1.05in}
.num{width:.82in;height:.82in;border-radius:50%;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;font:600 30pt 'Fredoka';flex:none}
.head h1{font-size:40pt;line-height:1} .head h2{font-size:17pt;font-weight:500;color:#444;margin-top:.04in}
.sect{margin-left:auto;align-self:flex-start;font:500 12pt 'Fredoka';border:1.5pt solid #111;border-radius:.2in;padding:.04in .16in}
.grid{position:absolute;top:1.2in;left:0;right:0;bottom:1.05in;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr 1fr;gap:.14in}
.grid.g4{grid-template-rows:1fr 1fr}
.cell{border:1.6pt solid #bbb;border-radius:.2in;position:relative;padding:.18in .25in .12in}
.cell .fig{position:absolute;inset:.18in .2in .14in .2in}
.badge{position:absolute;top:.1in;left:.1in;width:.42in;height:.42in;border-radius:50%;background:#111;color:#fff;font:600 17pt 'Fredoka';display:flex;align-items:center;justify-content:center;z-index:2}
.cell.done{border:2.4pt solid #111}
.tada{position:absolute;top:.08in;left:.14in;font:600 16pt 'Fredoka';z-index:2}
.tip{position:absolute;left:0;right:0;bottom:.3in;height:.62in;border:1.6pt dashed #888;border-radius:.16in;display:flex;align-items:center;gap:.14in;padding:0 .2in;font:600 13.5pt 'Nunito'}
.tip .fig{width:.42in;height:.42in;flex:none}
.box{border:2.2pt solid #111;border-radius:.22in;position:relative}
.label{position:absolute;top:.1in;left:.16in;font:600 15pt 'Fredoka';background:#fff;padding:0 .05in;z-index:2}
.check{font:600 14pt 'Nunito';display:flex;align-items:center;gap:.12in;margin:.12in 0}
.check i{width:.3in;height:.3in;border:2pt solid #111;border-radius:.07in;display:inline-block;flex:none}
.center{text-align:center}
.line{border-bottom:1.6pt solid #111;display:inline-block}
`;

export const BULB = D([ci(100, 80, 52), rr(78, 128, 44, 30, 8), ln(80, 170, 120, 170, { w: 8 }), ln(84, 186, 116, 186, { w: 8 }),
  op('M84 92 Q100 64 116 92', { w: 6 }), ln(100, 10, 100, 0, { w: 6 }), ln(30, 40, 22, 34, { w: 6 }), ln(170, 40, 178, 34, { w: 6 })]);

// Left page of a lesson: numbered steps (old lines grey, new lines black),
// the finished picture and a tip. 3 steps -> 2x2 grid, 5 steps -> 2x3 grid.
// Options: icon (drawing beside the note, default a light bulb), note (HTML
// for the bottom box, default the drawing's tip) and nameSize (pt, for long names).
export function stepsPage(d, i, section, { icon = BULB, note = d.tip, nameSize } = {}) {
  const cells = d.steps.map((_, k) => `<div class="cell"><div class="badge">${k + 1}</div>${fig(d, { upto: k + 1, mode: 'step' })}</div>`);
  cells.push(`<div class="cell done"><div class="tada">Ta-da!</div>${fig(d, { mode: 'final' })}</div>`);
  if (cells.length !== 4 && cells.length !== 6) throw new Error(`${d.name}: needs 3 or 5 steps, has ${d.steps.length}`);
  const sect = section ? `<div class="sect">${section}</div>` : '';
  return `<div class="head"><div class="num">${i + 1}</div><div><h1${nameSize ? ` style="font-size:${nameSize}pt"` : ''}>${d.name}</h1><h2>${d.title}</h2></div>${sect}</div>
<div class="grid ${cells.length === 4 ? 'g4' : ''}">${cells.join('')}</div>
<div class="tip">${fig(icon)}<span>${note}</span></div>${pageNo}`;
}

// Right page of a lesson: trace-over copy, checklist, big drawing box.
export function practicePage(d, { subtitle = `Draw ${d.name}`, checklist = 'My checklist', rename = 'I gave it a name:' } = {}) {
  return `<div class="head"><div><h1 style="font-size:34pt">Your turn!</h1><h2>${subtitle}</h2></div></div>
<div class="box" style="position:absolute;top:1.2in;left:0;width:3.55in;height:3.25in"><div class="label">Trace me</div>
  <div class="fig" style="position:absolute;inset:.42in .2in .12in .2in">${svgBox(d, { mode: 'trace', fit: true })}</div></div>
<div style="position:absolute;top:1.3in;left:3.85in;right:0">
  <div class="f" style="font-size:16pt;margin-bottom:.06in">${checklist}</div>
  <div class="check"><i></i>I traced it</div><div class="check"><i></i>I drew it by myself</div>
  <div class="check"><i></i>I colored it in</div><div class="check"><i></i>${rename}</div>
  <div class="line" style="width:100%;height:.42in"></div></div>
<div class="box" style="position:absolute;top:4.65in;left:0;right:0;bottom:.3in"><div class="label">Now draw it yourself!</div></div>${pageNo}`;
}

// Picture contents page: thumbnails with names and lesson page numbers.
// nameSize (pt) shrinks and centres the names, for books with long names.
// start: index of list[0] in the whole book (for contents spread over several
// pages); thumb: thumbnail size in inches.
export function contentsPage(title, list, firstPage, cols = 5, { nameSize, start = 0, thumb = 0.74 } = {}) {
  const nameStyle = nameSize ? `font-size:${nameSize}pt;text-align:center` : 'font-size:10.5pt';
  const t = String(thumb).replace(/^0\./, '.'); // ".74in", as before the option existed
  const items = list.map((d, j) => { const i = start + j; return `<div style="display:flex;flex-direction:column;align-items:center">
<div class="fig" style="width:${t}in;height:${t}in">${svgBox(d, { mode: 'final', fit: true })}</div>
<div class="f" style="${nameStyle};line-height:1.1;margin-top:.02in">${i + 1}. ${d.name}</div><div class="n" style="font-size:${nameSize ? Math.min(9, nameSize) : 9}pt;color:#555">page ${firstPage(i)}</div></div>`; });
  return `<h1 style="font-size:28pt;margin:0 0 .08in" class="center">${title}</h1>
<div style="display:grid;grid-template-columns:repeat(${cols},1fr);row-gap:.05in">${items.join('')}</div>${pageNo}`;
}

// Warm-up page: each row shows a model and four dotted copies to trace.
export function traceRowsPage(title, intro, rows, sw = 10) {
  const row = ([name, d]) => `<div style="display:flex;align-items:center;gap:.12in;height:1.08in">
<div class="f" style="width:1.35in;font-size:15pt">${name}</div>
<div class="fig" style="width:1in;height:1in">${svgBox(d, { mode: 'final', sw })}</div>
${[0, 1, 2, 3].map(() => `<div class="fig" style="width:1in;height:1in">${svgBox(d, { mode: 'trace', sw })}</div>`).join('')}</div>`;
  return `<h1 style="font-size:30pt;margin:.05in 0 .08in">${title}</h1>
<p style="font-size:12.5pt;margin:0 0 .18in">${intro}</p>
${rows.map(row).join('')}${pageNo}`;
}

// A big empty drawing box with a heading and prompt.
export function drawBoxPage(title, prompt, label, extra = '') {
  return `<h1 style="font-size:32pt;margin:0 0 .08in">${title}</h1>
<p style="font-size:12.5pt;margin:0 0 .16in">${prompt}</p>
<div class="box" style="position:absolute;top:1.1in;left:0;right:0;bottom:.3in;overflow:hidden">${label ? `<div class="label">${label}</div>` : ''}${extra}</div>${pageNo}`;
}

// Four prompt boxes on one page.
export function ideasPage(title, prompt, ideas) {
  return `<h1 style="font-size:32pt;margin:0 0 .08in">${title}</h1>
<p style="font-size:12.5pt;margin:0 0 .16in">${prompt}</p>
<div style="position:absolute;top:1.1in;left:0;right:0;bottom:.3in;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:.16in">
${ideas.map((t) => `<div class="box"><div class="label" style="font-size:13pt">${t}</div></div>`).join('')}</div>${pageNo}`;
}

export function copyrightPage(book, extra = '') {
  return `<div class="n" style="position:absolute;bottom:.6in;left:0;right:.6in;font-size:10.5pt;line-height:1.55">
<p><b>${book.title}</b><br>${book.subtitle}</p>
<p>Copyright &copy; 2026 Peel the Stack. All rights reserved.</p>
<p>Published by Peel the Stack under the ${book.imprint} imprint. First edition, 2026.</p>
<p>No part of this book may be reproduced, stored or shared in any form without written permission from the
publisher, except that the buyer may copy the practice pages for use by their own family or a single classroom.</p>
${extra}
<p>Safety note for grown-ups: use child-safe pencils, crayons and markers, and help younger children
with any cutting or sharp tools.</p>
<p>Fonts: Fredoka and Nunito, used under the SIL Open Font License.</p></div>${pageNo}`;
}

// ---- step-strip pages: the "big book" format, several drawings per page ------
// Each drawing is one strip: its number and name, every step left to right
// (old lines grey, new lines black; the last step is the finished picture in
// bold) and a practice strip below. Pages hold `perPage` strips.
export const stripCss = `
.stop{display:flex;align-items:center;justify-content:space-between;height:.42in}
.stheme{font:600 15pt 'Fredoka';background:#111;color:#fff;border-radius:.2in;padding:.02in .2in .04in}
.srange{font:500 11pt 'Fredoka';color:#555}
.sblocks{position:absolute;top:.5in;left:0;right:0;bottom:.3in;display:flex;flex-direction:column;gap:.14in}
.sblock{flex:1;display:flex;flex-direction:column;min-height:0}
.shead{display:flex;align-items:center;gap:.1in;height:.36in;flex:none}
.snum{min-width:.32in;height:.32in;border-radius:.16in;background:#111;color:#fff;font:600 12.5pt 'Fredoka';display:flex;align-items:center;justify-content:center;padding:0 .05in}
.sname{font:600 17pt 'Fredoka'}
.ssteps{font:500 10.5pt 'Nunito';color:#666;margin-left:auto}
.sstrip{display:flex;align-items:center;justify-content:center;flex:none}
.scell{border:1.3pt solid #bbb;border-radius:.12in;position:relative;flex:none}
.scell .fig{position:absolute;inset:.1in .07in .06in .07in}
.scell.sdone{border:2.4pt solid #111}
.sbadge{position:absolute;top:.04in;left:.04in;width:.22in;height:.22in;border-radius:50%;background:#fff;border:1.2pt solid #888;color:#333;font:600 9.5pt 'Fredoka';display:flex;align-items:center;justify-content:center;z-index:2}
.sdone .sbadge{background:#111;border-color:#111;color:#fff}
.sarrow{flex:none;display:flex;align-items:center;justify-content:center}
.spractice{flex:1;margin-top:.07in;border:1.4pt dashed #999;border-radius:.14in;position:relative}
.spractice span{position:absolute;top:.05in;left:.12in;font:500 10.5pt 'Fredoka';color:#777}
`;

const ARROW = `<svg viewBox="0 0 10 12" style="width:.09in;height:.11in"><path d="M1 1 L9 6 L1 11 Z" fill="#999"/></svg>`;

// width: the strip's width in inches; maxCell caps the cell size; weight makes
// the finished picture's lines bolder.
export function stripBlock(d, n, { width = 7.3, gap = 0.17, maxCell = 1.3, weight = 1.45, practice = 'Your turn!' } = {}) {
  const k = d.steps.length;
  const c = Math.min(maxCell, (width - gap * (k - 1)) / k).toFixed(3);
  const cells = d.steps.map((_, i) => {
    const last = i === k - 1;
    const art = last ? fig(d, { mode: 'final', weight }) : fig(d, { upto: i + 1, mode: 'step' });
    return `<div class="scell${last ? ' sdone' : ''}" style="width:${c}in;height:${c}in"><div class="sbadge">${i + 1}</div>${art}</div>`;
  });
  const strip = cells.join(`<div class="sarrow" style="width:${gap}in">${ARROW}</div>`);
  return `<div class="sblock"><div class="shead"><div class="snum">${n}</div><div class="sname">${d.name}</div><div class="ssteps">${k} steps</div></div>
<div class="sstrip" style="height:${maxCell}in">${strip}</div><div class="spractice"><span>${practice}</span></div></div>`;
}

// A page of strips. first: the book-wide index of items[0] (for numbering);
// heading: the theme label at the top left.
export function stripsPage(items, { heading = '', first = 0, ...opts } = {}) {
  const blocks = items.map((d, j) => stripBlock(d, first + j + 1, opts));
  const range = items.length > 1 ? `${first + 1}-${first + items.length}` : `${first + 1}`;
  return `<div class="stop"><div class="stheme">${heading}</div><div class="srange">Drawings ${range}</div></div>
<div class="sblocks">${blocks.join('')}</div>${pageNo}`;
}
