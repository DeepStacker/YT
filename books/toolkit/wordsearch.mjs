// Word-search toolkit for KDP puzzle books: a seeded generator (identical
// output on every rebuild), the safety and uniqueness checks, and the HTML
// for puzzle pages, answer-key pages and small example grids.
//
// A puzzle is { title, words:[...], draw }. generatePuzzle() places every word,
// fills the rest with letters, then repairs or rejects the grid until
//   - each listed word occurs exactly once in any of the 8 directions, and
//   - no blocklisted string reads along any row, column or diagonal, in either
//     direction, except inside a placed word that is in the reviewed `allowed` set.

export const DIRS = {
  hv: [[0, 1], [1, 0]],                                            // across, down
  hvd: [[0, 1], [1, 0], [1, 1], [-1, 1]],                          // + diagonals going right
  all: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]], // + backwards
};
const EIGHT = DIRS.all;

// Strings that must never read in a grid (rude, scary, unkind or unsuitable
// for 6-8 year olds). Matched against every line, both directions.
export const BLOCKLIST = ['ASS', 'SEX', 'TIT', 'TITS', 'FART', 'POO', 'PEE', 'PISS', 'SHIT', 'CRAP', 'DAMN', 'HELL',
  'FUCK', 'CUNT', 'DICK', 'COCK', 'BUTT', 'BUM', 'SLUT', 'WHORE', 'BITCH', 'RAPE', 'NAZI', 'KILL', 'DIE', 'DEAD',
  'GUN', 'HATE', 'STUPID', 'DUMB', 'IDIOT', 'FAT', 'GAY', 'BOOB', 'NUDE', 'PORN', 'DRUG', 'BEER', 'DRUNK', 'BLOOD',
  'GORE', 'DEATH', 'DEVIL', 'SATAN', 'BOMB', 'SUCK', 'SCUM', 'JERK', 'LOSER', 'UGLY', 'ARSE',
  'WANK', 'TURD', 'PEEN', 'SPERM', 'NAKED', 'SLAVE', 'HURT', 'SICK', 'PUKE', 'BARF', 'SNOT', 'SCARY'];
// Blocklist hits allowed when they sit entirely inside one placed word that a
// person reviewed (the hit is part of an innocent word, e.g. "SHELL"). A book
// passes its reviewed words as `allowed` (a Set); the default allows none.
const NO_WORDS = new Set();

const FILLER = 'AAAAEEEEIIIOOOUUBBCCDDFFGGHHJKLLMMNNPPRRSSTTVWYZ';

function rng(seed) { // mulberry32: small, fast, deterministic
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const key = (r, c) => r * 100 + c;

function* lines(n) { // every straight line of cells, each in both directions
  for (const [dr, dc] of EIGHT) {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const pr = r - dr, pc = c - dc;
      if (pr >= 0 && pr < n && pc >= 0 && pc < n) continue; // only line starts
      const cells = [];
      for (let rr = r, cc = c; rr >= 0 && rr < n && cc >= 0 && cc < n; rr += dr, cc += dc) cells.push([rr, cc]);
      yield cells;
    }
  }
}

// All occurrences of `terms` in the grid as sets of cells. Palindromic words
// read the same both ways, so occurrences are de-duplicated by cell set.
function occurrences(grid, n, terms) {
  const found = new Map();
  for (const cells of lines(n)) {
    const s = cells.map(([r, c]) => grid[r][c]).join('');
    for (const t of terms) {
      for (let i = s.indexOf(t); i !== -1; i = s.indexOf(t, i + 1)) {
        const part = cells.slice(i, i + t.length);
        const id = t + ':' + part.map(([r, c]) => key(r, c)).sort((a, b) => a - b).join(',');
        found.set(id, { term: t, cells: part });
      }
    }
  }
  return [...found.values()];
}

let lastWhy = '';
function tryGenerate(words, n, dirs, rand, allowed) {
  const grid = Array.from({ length: n }, () => Array(n).fill(''));
  const placed = [];
  for (const word of [...words].sort((a, b) => b.length - a.length)) {
    const options = [];
    for (const [dr, dc] of dirs) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const er = r + dr * (word.length - 1), ec = c + dc * (word.length - 1);
      if (er < 0 || er >= n || ec < 0 || ec >= n) continue;
      let ok = true, overlap = 0;
      for (let i = 0; i < word.length && ok; i++) {
        const g = grid[r + dr * i][c + dc * i];
        if (g === word[i]) overlap++; else if (g !== '') ok = false;
      }
      if (ok) options.push({ r, c, dr, dc, overlap });
    }
    if (!options.length) return null;
    // Mostly random, with a small preference for crossings so grids are not sparse.
    const pick = options[Math.floor(rand() * options.length)];
    const cross = options.filter((o) => o.overlap > 0);
    const o = cross.length && rand() < 0.3 ? cross[Math.floor(rand() * cross.length)] : pick;
    const cells = [];
    for (let i = 0; i < word.length; i++) { const r = o.r + o.dr * i, c = o.c + o.dc * i; grid[r][c] = word[i]; cells.push([r, c]); }
    placed.push({ word, cells, dir: [o.dr, o.dc] });
  }
  const wordCells = new Set(placed.flatMap((p) => p.cells.map(([r, c]) => key(r, c))));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!grid[r][c]) grid[r][c] = FILLER[Math.floor(rand() * FILLER.length)];

  // Repair: re-roll one filler cell of every extra word or blocklisted string.
  const terms = [...new Set(words)];
  const badTerms = BLOCKLIST;
  for (let pass = 0; pass < 200; pass++) {
    const problems = [];
    for (const occ of occurrences(grid, n, terms)) {
      const own = placed.some((p) => p.word === occ.term && sameCells(p.cells, occ.cells));
      if (!own) problems.push(occ.cells);
    }
    for (const occ of occurrences(grid, n, badTerms)) {
      if (!isInsideAllowed(occ, placed, allowed)) problems.push(occ.cells);
    }
    if (!problems.length) return { grid, placed };
    for (const cells of problems) {
      const free = cells.filter(([r, c]) => !wordCells.has(key(r, c)));
      if (!free.length) { lastWhy = cells.map(([r, c]) => grid[r][c]).join(''); return null; } // the problem lies wholly in listed words: reject this layout
      const [r, c] = free[Math.floor(rand() * free.length)];
      grid[r][c] = FILLER[Math.floor(rand() * FILLER.length)];
    }
  }
  return null;
}

// A blocklist hit that lies wholly inside one reviewed (allowed) placed word.
export const isInsideAllowed = (occ, placed, allowed) => placed.some((p) => allowed.has(p.word) && occ.cells.every(([r, c]) => p.cells.some(([pr, pc]) => pr === r && pc === c)));
const sameCells = (a, b) => a.length === b.length && a.every(([r, c]) => b.some(([r2, c2]) => r === r2 && c === c2));

export function hash(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }

export function generatePuzzle(words, n, dirKind, seed, { allowed = NO_WORDS, attempts = 500 } = {}) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const out = tryGenerate(words, n, DIRS[dirKind], rng(seed + attempt * 7919), allowed);
    if (out) return { ...out, n, attempt };
  }
  throw new Error(`could not build a clean ${n}x${n} grid for ${words.join(' ')} (last clash: ${lastWhy})`);
}

// Independent checks used by the build (and by verify.mjs): returns a list of problems.
export function checkPuzzle(p, level, title, { allowed = NO_WORDS } = {}) {
  const bad = [];
  const { grid, placed, n } = p;
  for (const pl of placed) {
    const spelled = pl.cells.map(([r, c]) => grid[r][c]).join('');
    if (spelled !== pl.word) bad.push(`${title}: key path for ${pl.word} spells ${spelled}`);
    if (!DIRS[level.dirs].some(([dr, dc]) => dr === pl.dir[0] && dc === pl.dir[1])) bad.push(`${title}: ${pl.word} uses a direction not allowed at this level`);
  }
  for (const occ of occurrences(grid, n, placed.map((x) => x.word))) {
    const own = placed.find((q) => q.word === occ.term && sameCells(q.cells, occ.cells));
    if (!own) bad.push(`${title}: extra occurrence of ${occ.term}`);
  }
  for (const w of placed.map((x) => x.word)) {
    if (occurrences(grid, n, [w]).length !== 1) bad.push(`${title}: ${w} does not occur exactly once`);
  }
  for (const occ of occurrences(grid, n, BLOCKLIST)) {
    if (isInsideAllowed(occ, placed, allowed)) continue;
    bad.push(`${title}: blocklisted "${occ.term}" reads in the grid`);
  }
  return bad;
}

export function validWord(w, level, { allowed = NO_WORDS } = {}) {
  const bad = [];
  if (!/^[A-Z]+$/.test(w)) bad.push(`${w}: letters A-Z only`);
  if (w.length < level.min || w.length > level.max) bad.push(`${w}: ${w.length} letters, level allows ${level.min}-${level.max}`);
  for (const t of BLOCKLIST) if (w.includes(t) && !allowed.has(w)) bad.push(`${w}: contains blocklisted ${t}`);
  return bad;
}

// ---- HTML ------------------------------------------------------------------

const star = (s = 14, fill = '#111') => `<svg width="${s}" height="${s}" viewBox="0 0 20 20" style="display:inline-block;vertical-align:-1px"><polygon fill="${fill}" points="10,1 12.6,7.2 19,7.6 14,11.8 15.6,18.2 10,14.7 4.4,18.2 6,11.8 1,7.6 7.4,7.2"/></svg>`;
export const stars = (n, of = 5, s = 14) => Array.from({ length: of }, (_, i) => star(s, i < n ? '#111' : '#fff').replace('<polygon', `<polygon stroke="#111" stroke-width="1.4"`)).join('');

// A letter grid. cell: inches. hi: optional array of placed words to shade.
export function gridHTML(grid, cell, { hi = [], font = 0.62, border = '#9a9a9a', outer = 2.4 } = {}) {
  const n = grid.length, size = n * cell;
  const capsules = hi.map((p) => {
    const [r1, c1] = p.cells[0], [r2, c2] = p.cells[p.cells.length - 1];
    const x = (c) => ((c + 0.5) * cell).toFixed(4), y = (r) => ((r + 0.5) * cell).toFixed(4);
    return `<line x1="${x(c1)}in" y1="${y(r1)}in" x2="${x(c2)}in" y2="${y(r2)}in" stroke="#c9c9c9" stroke-width="${(cell * 0.82).toFixed(4)}in" stroke-linecap="round"/>`;
  }).join('');
  const cells = grid.map((row) => row.map((ch) => `<div>${ch}</div>`).join('')).join('');
  return `<div class="ws" style="position:relative;width:${size}in;height:${size}in;border:${outer}pt solid #111;box-sizing:content-box">
${hi.length ? `<svg style="position:absolute;inset:0;width:${size}in;height:${size}in;overflow:hidden">${capsules}</svg>` : ''}
<div style="position:absolute;inset:0;display:grid;grid-template-columns:repeat(${n},${cell}in);grid-template-rows:repeat(${n},${cell}in);font:800 ${(cell * font * 72).toFixed(1)}pt/${cell}in 'Nunito';text-align:center;color:#111">${cells.replace(/<div>/g, `<div style="border:.6pt solid ${border};box-sizing:border-box">`)}</div></div>`;
}

export const wordList = (words, size = 15, cols = 4, gap = '.07in .12in') => `<div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:${gap};font:800 ${size}pt 'Nunito'">
${words.map((w) => `<div style="display:flex;align-items:center;gap:.09in"><i style="width:.17in;height:.17in;border:1.8pt solid #111;border-radius:50%;flex:none"></i>${w}</div>`).join('')}</div>`;

export const wsCss = `
.ws div{font-feature-settings:'lnum'}
.pno{position:absolute;bottom:0;font:600 11pt 'Fredoka';color:#555}
.recto .pno{right:0} .verso .pno{left:0}
h1,h2,h3,.f{font-family:'Fredoka',sans-serif;font-weight:600;margin:0;letter-spacing:.01em}
p,li,.n{font-family:'Nunito',sans-serif}
.center{text-align:center}
.box{border:2.2pt solid #111;border-radius:.22in;position:relative}
.fl{display:inline-block;border-bottom:1.6pt solid #111;vertical-align:-2px}
.label{position:absolute;top:-.14in;left:.2in;font:600 14pt 'Fredoka';background:#fff;padding:0 .08in}
`;

// One puzzle page. info: { num, title, theme, level, words, draw, fact, cell, n, grid }
export function puzzlePage(info) {
  const { num, title, theme, level, words, draw, fact, cell, grid, levelCount, hint } = info;
  return `<div style="position:absolute;top:0;left:0;right:0;height:.95in;display:flex;align-items:center;gap:.18in">
<div style="width:.78in;height:.78in;border-radius:50%;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;font:600 28pt 'Fredoka';flex:none">${num}</div>
<div style="flex:1"><h1 style="font-size:29pt;line-height:1.05">${title}</h1>
<div class="n" style="font:700 12pt 'Nunito';color:#333;margin-top:.04in">${theme} &nbsp;&bull;&nbsp; Level ${level} &nbsp;${stars(level, levelCount, 13)}</div></div></div>
<div class="n" style="position:absolute;top:.98in;left:0;right:0;text-align:center;font:700 12.5pt 'Nunito';color:#222">${hint}</div>
<div style="position:absolute;top:1.3in;left:0;right:0;display:flex;justify-content:center">${gridHTML(grid, cell)}</div>
<div style="position:absolute;left:0;right:0;bottom:1.72in;">${wordList(words, words.length > 9 ? 14.5 : 16)}</div>
${fact ? `<div class="n" style="position:absolute;left:0;right:0;bottom:.62in;height:.95in;border:2.2pt solid #111;border-radius:.2in;padding:.14in .22in;font:700 13pt/1.3 'Nunito'"><span class="f" style="font-size:14pt">Fun fact: </span>${fact}</div>`
    : `<div style="position:absolute;left:0;right:0;bottom:.62in;height:.95in" class="box"><div class="label">Draw it!</div><div class="n" style="position:absolute;left:.3in;top:.2in;font:700 13pt 'Nunito';color:#333">Draw ${draw}.</div></div>`}
<div class="pno">{{n}}</div>`;
}

// Answer-key page: up to 6 small solved grids, 2 columns x 3 rows.
export function keyPage(items, firstNum, lastNum) {
  const col = (it) => `<div style="width:3.5in"><div class="f" style="font-size:12.5pt;margin:0 0 .05in"><span style="display:inline-block;background:#111;color:#fff;border-radius:50%;width:.3in;height:.3in;text-align:center;line-height:.31in;font-size:11pt;margin-right:.08in">${it.num}</span>${it.title}</div>
${gridHTML(it.grid, +(2.6 / it.n).toFixed(4), { hi: it.placed, font: 0.66, border: '#bbb', outer: 1.6 })}</div>`;
  return `<div class="f" style="position:absolute;top:0;left:0;right:0;font-size:20pt">Answer Key <span style="font:600 13pt 'Nunito';color:#444">&nbsp;puzzles ${firstNum}-${lastNum}</span></div>
<div style="position:absolute;top:.52in;left:0;right:0;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:3.15in;justify-items:start">${items.map(col).join('')}</div><div class="pno">{{n}}</div>`;
}

// ---- Large print (adult books) ------------------------------------------------
// Every reader-facing text on these pages is at least 16 pt (large-print
// standard); only the answer-key grid letters are smaller (see largeKeyPage).
// One puzzle per page, flowing top to bottom so nothing can overlap.
// info: { num, title, theme, levelName, hint, words, grid, cell, fact }
export const wsLargeCss = `${wsCss}
.page .pno{font-size:16pt;bottom:-.4in;left:0;right:0;text-align:center}
.fl{display:inline-block;border-bottom:1.6pt solid #111;vertical-align:-2px}`;

export function largePrintPage(info) {
  const { num, title, theme, levelName, hint, words, grid, cell, fact } = info;
  const factBox = fact
    ? `<div style="margin-top:.1in;border:2pt solid #111;border-radius:.14in;padding:.06in .16in;font:700 16pt/1.25 'Nunito'"><span class="f" style="font-size:16pt">Did you know? </span>${fact}</div>`
    : `<div style="margin-top:.12in;display:flex;justify-content:space-between;font:700 16pt 'Nunito'"><span>Date: <i class="fl" style="width:1.7in"></i></span><span>Time: <i class="fl" style="width:1.2in"></i></span><span>All found? <i style="display:inline-block;width:.24in;height:.24in;border:1.8pt solid #111;vertical-align:-4px"></i></span></div>`;
  return `<div style="display:flex;align-items:center;gap:.16in;height:.72in">
<div style="width:.7in;height:.7in;border-radius:50%;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;font:600 ${num > 99 ? 22 : 27}pt 'Fredoka';flex:none">${num}</div>
<div style="flex:1"><h1 style="font-size:27pt;line-height:1.02">${title}</h1>
<div style="font:700 16pt 'Nunito';color:#222;margin-top:.02in">${theme} &middot; ${levelName} &middot; ${hint}</div></div></div>
<div style="display:flex;justify-content:center;margin-top:.08in">${gridHTML(grid, cell, { font: 0.66, border: '#777', outer: 3 })}</div>
<div style="margin-top:.1in">${wordList(words, 16, 4, '.04in .12in')}</div>
${factBox}<div class="pno">{{n}}</div>`;
}

// Answer-key page for large print: 2 solved grids per page, letters 16.5 pt
// (cell = min(0.32 in, 4.4 in / n), so a 15 x 15 grid fills 4.4 in).
export function largeKeyPage(items) {
  const block = (it) => {
    const cell = +Math.min(0.32, 4.4 / it.n).toFixed(4);
    return `<div><div class="f" style="display:flex;justify-content:space-between;align-items:center;font-size:16pt;margin:0 0 .06in;line-height:1.1"><span><span style="display:inline-block;background:#111;color:#fff;border-radius:50%;min-width:.42in;height:.42in;text-align:center;line-height:.43in;font-size:16pt;margin-right:.1in;padding:0 .04in">${it.num}</span>${it.title}</span><span style="font:600 16pt 'Nunito';color:#444">Answer Key</span></div>
${gridHTML(it.grid, cell, { hi: it.placed, font: +(16.5 / (cell * 72)).toFixed(3), border: '#999', outer: 2 })}</div>`;
  };
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:.22in">${items.map(block).join('')}</div><div class="pno">{{n}}</div>`;
}
