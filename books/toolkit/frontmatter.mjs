// Front and back matter shared by the Draw-Along step books: "belongs to",
// "how to use", warm-up rows and the certificate. The lessons themselves are
// in stepbook.mjs; each book still writes its own title page and contents.
import { ci, rr, el, pg, ln, op, heart, star } from './draw.mjs';
import { fig, D, pageNo } from './stepbook.mjs';

// Pre-writing strokes, the building blocks of drawing and handwriting.
export const WARMUP_LINES = [
  ['Straight', D([ln(10, 100, 190, 100)])],
  ['Up and down', D([ln(100, 20, 100, 180)])],
  ['Wavy', D([op('M10 100 Q32 60 55 100 Q78 140 100 100 Q122 60 145 100 Q168 140 190 100')])],
  ['Zig-zag', D([op('M10 130 L40 70 L70 130 L100 70 L130 130 L160 70 L190 130')])],
  ['Bumps', D([op('M10 130 Q30 60 55 130 Q75 60 100 130 Q120 60 145 130 Q165 60 190 130')])],
  ['Loops', D([op('M10 120 Q40 120 50 90 Q55 60 40 66 Q26 76 52 120 Q70 140 95 110 Q105 60 88 66 Q74 76 100 120 Q120 140 145 110 Q155 60 138 66 Q124 76 150 120 Q170 140 190 110')])],
  ['Spiral', D([op('M100 100 Q112 92 114 104 Q114 122 96 122 Q76 120 76 100 Q78 72 104 70 Q136 72 138 100 Q138 140 98 144 Q56 142 54 100 Q56 46 104 44')])],
];
export const WARMUP_SHAPES = [
  ['Circle', D([ci(100, 100, 70)])], ['Square', D([rr(32, 32, 136, 136, 4)])], ['Triangle', D([pg([[100, 26], [176, 166], [24, 166]])])],
  ['Oval', D([el(100, 100, 82, 54)])], ['Rectangle', D([rr(16, 50, 168, 100, 4)])], ['Heart', D([heart(100, 100, 64)])], ['Star', D([star(100, 108, 84)])],
];

// "This book belongs to" with a name line and a friendly picture.
export function belongsPage(drawing, greeting = "Hi! Let's draw together!") {
  return `<div class="center" style="padding-top:.5in"><div class="f" style="font-size:40pt">This book belongs to</div>
<div class="line" style="width:5.6in;height:1in;margin-top:.2in"></div></div>
<div style="position:absolute;left:1.6in;right:1.6in;top:3.3in;height:4.4in">${fig(drawing, { mode: 'final' })}</div>
<div class="center f" style="position:absolute;bottom:.9in;left:0;right:0;font-size:20pt;font-weight:500">${greeting}</div>${pageNo}`;
}

// How to use the book: look at the steps, trace, draw, colour; a note for grown-ups.
// demo: the drawing used for the little examples; steps: how many steps each lesson has;
// first: what to draw first ("Warm up on the next two pages, then draw the <first> on page N!").
export function howToPage(demo, { steps = 3, last, art, colorTip = 'Use any colors you like. A purple cat? Why not!' } = {}) {
  const mini = (opts) => `<div class="cell" style="width:1.3in;height:1.3in;padding:0;flex:none">${fig(demo, opts)}</div>`;
  const item = (n, title, text, extra = '') => `<div style="display:flex;gap:.22in;align-items:center;margin-bottom:.2in">
<div class="num" style="width:.58in;height:.58in;font-size:21pt">${n}</div>
<div style="flex:1"><div class="f" style="font-size:17pt">${title}</div><p style="margin:.03in 0 0;font-size:12.5pt;line-height:1.4">${text}</p></div>${extra}</div>`;
  return `<h1 style="font-size:34pt;margin:.1in 0 .2in">How to use this book</h1>
<p style="font-size:13pt;margin:0 0 .26in">You need: a chunky pencil or crayon, an eraser, and colors. That's it!</p>
${item(1, 'Look at the steps', `Every picture takes just ${steps} steps. <b>Grey lines</b> are already drawn. <b>Black lines</b> are the new ones to add.`,
  `<div style="display:flex;gap:.08in">${mini({ upto: 1, mode: 'step' })}${mini({ upto: 2, mode: 'step' })}</div>`)}
${item(2, 'Trace first', 'On the "Your turn" page, follow the dotted lines with your finger, then with a crayon.', mini({ mode: 'trace' }))}
${item(3, 'Now draw it yourself', 'Draw it again in the big box. Wobbly lines are perfect: that is how every artist starts!')}
${item(4, 'Color it in', colorTip)}
<div style="border:2pt dashed #888;border-radius:.2in;padding:.16in .24in;margin-top:.12in">
<div class="f" style="font-size:16pt">For grown-ups</div>
<p style="font-size:12pt;line-height:1.45;margin:.06in 0 0">Sit together for the first few pictures. Name the shapes out loud ("first a big circle, now two ears")
and praise the effort, not the result. Short sessions of 5 to 10 minutes work best for this age. Tracing builds the pencil control
children need for writing letters later.</p></div>
<div style="position:absolute;right:.2in;bottom:.35in;width:2.3in;height:2.3in">${fig(art, { mode: 'final' })}</div>
<div class="f" style="position:absolute;left:0;bottom:1.2in;width:4.2in;font-size:18pt;font-weight:500">${last}</div>${pageNo}`;
}

// Certificate with a thank-you note for grown-ups at the foot.
export function certificatePage({ count, star: starDrawing, row, imprint, thanks }) {
  return `<div style="position:absolute;inset:.1in .1in .5in;border:5pt double #111;border-radius:.3in;padding:.35in .4in" class="center">
<div class="fig" style="width:1.1in;height:1.1in;margin:0 auto">${fig(starDrawing, { mode: 'final' })}</div>
<div class="f" style="font-size:22pt;margin-top:.06in">Super Artist</div>
<div class="f" style="font-size:46pt;line-height:1.05">Certificate</div>
<p style="font-size:14pt;margin:.24in 0 .08in">This certificate is proudly given to</p>
<div class="line" style="width:5in;height:.55in"></div>
<p style="font-size:14pt;margin:.28in 0 .08in">for drawing ${count} pictures, step by step!</p>
<div style="display:flex;justify-content:space-around;margin-top:.3in;font:600 12pt 'Nunito'"><div><div class="line" style="width:2.2in;height:.4in"></div><br>Date</div><div><div class="line" style="width:2.2in;height:.4in"></div><br>Signed</div></div>
<div style="display:flex;justify-content:center;gap:.15in;margin-top:.3in">${row.map((d) => `<div style="width:.95in;height:.95in">${fig(d, { mode: 'final' })}</div>`).join('')}</div>
<p style="font-size:11.5pt;line-height:1.45;margin:.3in .3in 0;color:#444">${thanks}</p>
<div class="f" style="font-size:15pt;margin-top:.1in">${imprint}</div></div>${pageNo}`;
}

// How-to page for the step-strip books (stepbook.mjs stripsPage): reading the
// steps, drawing lightly, the bold last step, the practice strip, and a row of
// cute faces to mix and match. demo: the drawing shown in the little example
// cells; faces: [label, drawing] pairs; last: closing line (HTML).
export function howToStripsPage(demo, { faces = [], art, last = '' } = {}) {
  const mini = (opts, done) => `<div class="cell" style="width:1.05in;height:1.05in;padding:0;flex:none;${done ? 'border:2.4pt solid #111' : ''}">${fig(demo, opts)}</div>`;
  const item = (n, title, text, extra = '') => `<div style="display:flex;gap:.2in;align-items:center;margin-bottom:.16in">
<div class="num" style="width:.52in;height:.52in;font-size:19pt">${n}</div>
<div style="flex:1"><div class="f" style="font-size:16pt">${title}</div><p style="margin:.03in 0 0;font-size:12pt;line-height:1.38">${text}</p></div>${extra}</div>`;
  const faceRow = faces.map(([label, d]) => `<div style="text-align:center"><div style="width:.9in;height:.9in">${fig(d, { mode: 'final' })}</div><div class="f" style="font-size:11pt;font-weight:500">${label}</div></div>`).join('');
  return `<h1 style="font-size:32pt;margin:.05in 0 .12in">How to use this book</h1>
<p style="font-size:12.5pt;margin:0 0 .2in">You need: a pencil, an eraser, and colors. A black marker or felt-tip pen is great for the last step.</p>
${item(1, 'Follow the steps from left to right', `Each picture has four to six small steps. <b>Grey lines</b> are already drawn. <b>Black lines</b> are what you add next.`,
  `<div style="display:flex;gap:.06in">${mini({ upto: 1, mode: 'step' })}${mini({ upto: 2, mode: 'step' })}</div>`)}
${item(2, 'Draw lightly first', 'Sketch each step with soft, light pencil lines. Light lines are easy to fix if something looks wobbly.')}
${item(3, 'Go bold at the end', 'The last box shows the finished picture with <b>bold lines</b>. Go over your lines with a darker pencil or a marker, then erase any extra sketch lines.', mini({ mode: 'final', weight: 1.45 }, true))}
${item(4, 'Your turn!', 'Draw it again in the practice strip under each picture, or on your own paper. Then color it in any way you like.')}
<div class="f" style="font-size:16pt;margin:.06in 0 .06in">Make it cute: mix and match these faces</div>
<div style="display:flex;justify-content:space-between">${faceRow}</div>
<div style="border:2pt dashed #888;border-radius:.2in;padding:.14in .22in;margin-top:.18in;width:4.6in">
<div class="f" style="font-size:15pt">For grown-ups</div>
<p style="font-size:11.5pt;line-height:1.42;margin:.05in 0 0">Each drawing breaks a picture into simple shapes. Let children pick any page: there is no right order.
Praise the trying, not the result, and keep the eraser handy. Copying shapes step by step builds pencil control, patience and confidence.</p></div>
${art ? `<div style="position:absolute;right:.1in;bottom:.4in;width:2.2in;height:2.2in">${fig(art, { mode: 'final', weight: 1.3 })}</div>` : ''}
${last ? `<div class="f" style="position:absolute;left:0;bottom:.08in;font-size:14pt;font-weight:500">${last}</div>` : ''}${pageNo}`;
}
