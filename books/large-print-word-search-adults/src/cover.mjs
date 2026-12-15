// Full wraparound paperback cover (back + spine + front, with bleed) sized by
// KDP's formula, plus a PNG preview of the front. Everything is drawn in code.
// High contrast for older eyes: navy and white title band, black-on-white card.
// Usage: node src/cover.mjs   (run after build.mjs; reads the page count from interior.pdf)
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coverGeometry, spine, writeCover } from '../../toolkit/cover.mjs';
import { BOOK } from './book.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const G = coverGeometry(ROOT);
const { TRIM, BLEED, BACK_X, FRONT_X, SAFE } = G;
const C = { bg: '#fff0b8', navy: '#10244a', red: '#c8102e', yellow: '#ffd23f', white: '#fff', ink: '#111' };

// Word-search card: big letters, capsules behind the hidden words.
const ROWS = ['RADIOQTE', 'JUKEBOXL', 'MALTEDAY', 'DRIVEINP', 'VINYLSOD', 'DINERFUN', 'CHROMEAV', 'TWISTBOP'];
const FOUND = [[0, 0, 0, 4, '#ffd23f'], [1, 0, 1, 6, '#9bd6ff'], [2, 0, 2, 5, '#ffb3c1'], [3, 0, 3, 5, '#b8e986'], [4, 0, 4, 4, '#ffd23f'], [5, 0, 5, 4, '#9bd6ff']];
function card(cell, fontPt) {
  const n = ROWS.length, size = n * cell;
  const caps = FOUND.map(([r1, c1, r2, c2, col]) => `<line x1="${(c1 + 0.5) * cell}in" y1="${(r1 + 0.5) * cell}in" x2="${(c2 + 0.5) * cell}in" y2="${(r2 + 0.5) * cell}in" stroke="${col}" stroke-width="${cell * 0.82}in" stroke-linecap="round"/>`).join('');
  const letters = ROWS.map((row) => [...row].map((ch) => `<div>${ch}</div>`).join('')).join('');
  return `<div style="position:relative;width:${size}in;height:${size}in;background:#fff;border:6pt solid ${C.ink};box-shadow:.1in .1in 0 ${C.ink}">
<svg style="position:absolute;inset:0;width:${size}in;height:${size}in;overflow:visible">${caps}</svg>
<div style="position:absolute;inset:0;display:grid;grid-template-columns:repeat(${n},${cell}in);grid-template-rows:repeat(${n},${cell}in);font:800 ${fontPt}pt/${cell}in 'Nunito';text-align:center;color:${C.ink}">${letters}</div></div>`;
}

// A vinyl record (drawn) and a retro radio for the nostalgic mood.
const record = (x, y, s) => `<svg style="position:absolute;left:${x}in;top:${y}in;width:${s}in;height:${s}in" viewBox="0 0 100 100">
<circle cx="50" cy="50" r="48" fill="${C.ink}"/><circle cx="50" cy="50" r="38" fill="none" stroke="#555" stroke-width="1.2"/><circle cx="50" cy="50" r="30" fill="none" stroke="#555" stroke-width="1.2"/>
<circle cx="50" cy="50" r="16" fill="${C.red}"/><circle cx="50" cy="50" r="3" fill="${C.bg}"/><path d="M20 24 A38 38 0 0 1 44 12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/></svg>`;
const radio = (x, y, w) => `<svg style="position:absolute;left:${x}in;top:${y}in;width:${w}in;height:${w * 0.72}in" viewBox="0 0 100 72">
<rect x="3" y="8" width="94" height="60" rx="9" fill="${C.red}" stroke="${C.ink}" stroke-width="3"/><rect x="10" y="16" width="50" height="44" rx="4" fill="#fff" stroke="${C.ink}" stroke-width="2.5"/>
${[0, 1, 2, 3, 4, 5].map((i) => `<line x1="14" y1="${22 + i * 6.5}" x2="56" y2="${22 + i * 6.5}" stroke="${C.ink}" stroke-width="2"/>`).join('')}
<circle cx="78" cy="30" r="9" fill="${C.yellow}" stroke="${C.ink}" stroke-width="2.5"/><circle cx="78" cy="52" r="6" fill="${C.yellow}" stroke="${C.ink}" stroke-width="2.5"/>
<line x1="20" y1="8" x2="38" y2="0" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/></svg>`;

function front() {
  return `<div style="position:absolute;left:${FRONT_X}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in;color:${C.ink}">
  <div style="position:absolute;left:0;right:-${BLEED}in;top:-${BLEED}in;height:${4.05 + BLEED}in;background:${C.navy}"></div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;top:${SAFE}in;text-align:center;font-family:'Fredoka';font-weight:600">
    <div style="font-size:38pt;letter-spacing:.07em;color:${C.yellow};line-height:1">LARGE PRINT</div>
    <div style="font-size:84pt;line-height:.95;color:#fff;margin-top:.04in">WORD<br>SEARCH</div>
    <div style="font-size:44pt;color:${C.yellow};line-height:1;margin-top:.04in">FOR ADULTS</div></div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;top:4.2in;text-align:center;font:600 33pt/1.05 'Fredoka';color:${C.red}">Remember When</div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;top:4.8in;text-align:center;font:700 17pt/1.2 'Nunito'">Nostalgic puzzles from the 1950s to the 1980s</div>
  <div style="position:absolute;left:${(TRIM.w - 3.84) / 2 - 0.1}in;top:5.45in">${card(0.5, 24)}</div>
  ${radio(0.42, 5.6, 1.3)}${record(0.5, 7.2, 1.2)}
  <div style="position:absolute;right:${SAFE - 0.05}in;top:7.1in;width:1.55in;height:1.55in;border-radius:50%;background:${C.red};border:5px solid ${C.ink};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 16pt/1.05 'Fredoka';text-align:center;transform:rotate(8deg)">BIG<br>LETTERS<span style="font-size:11pt;margin-top:.04in">easy on the eyes</span></div>
  <div style="position:absolute;left:0;right:0;bottom:.65in;text-align:center"><div style="display:inline-block;background:${C.navy};color:#fff;border-radius:.3in;padding:.08in .4in .12in;font:600 30pt 'Fredoka'">100 Puzzles &middot; <span style="color:${C.yellow}">Easy-to-Read</span></div></div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:${SAFE - 0.05}in;text-align:center;font:600 16pt 'Fredoka'">${BOOK.imprint}</div>
</div>`;
}

function back() {
  const li = (t) => `<li style="margin:.07in 0">${t}</li>`;
  return `<div style="position:absolute;left:${BACK_X}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in;color:${C.ink}">
  <div style="position:absolute;left:-${BLEED}in;right:0;top:-${BLEED}in;height:${2.1 + BLEED}in;background:${C.navy}"></div>
  <div style="position:absolute;left:${SAFE + 0.2}in;right:${SAFE + 0.2}in;top:${SAFE + 0.1}in;font:600 34pt/1.1 'Fredoka';color:#fff">Remember when? Find it, loop it, smile.</div>
  <div style="position:absolute;left:${SAFE + 0.2}in;right:${SAFE + 0.2}in;top:2.4in">
    <p style="font:700 15pt/1.4 'Nunito';margin:0 0 .2in">Jukeboxes, drive-ins, milkshakes and the first trip to the moon: 100 puzzles that bring back the 1950s, 60s, 70s and 80s. Every grid is printed in big, bold, high-contrast letters, one puzzle to a page.</p>
    <div style="background:#fff;border:3px solid ${C.ink};border-radius:.2in;padding:.14in .3in">
      <ul style="font:700 15pt/1.3 'Nunito';padding-left:.25in;margin:0">
      ${li('<b>100 puzzles</b> in 20 nostalgic themes')}
      ${li('<b>Large print throughout:</b> puzzles, word lists and answer key')}
      ${li('<b>3 levels</b> mixed through the book, 12 x 12 up to 15 x 15')}
      ${li('<b>"Did you know?"</b> facts to share')}
      ${li('<b>Full large-print answer key</b> and a champion certificate')}</ul></div>
    <p style="font:700 14pt/1.4 'Nunito';margin:.22in 0 0">A thoughtful gift for grandparents, parents and anyone who loves a quiet, screen-free puzzle. 8.5 x 11 in, 156 pages.</p></div>
  <div style="position:absolute;left:${SAFE + 0.2}in;bottom:${SAFE + 0.1}in;font:600 16pt 'Fredoka'">${BOOK.imprint}<div style="font:700 10pt 'Nunito';margin-top:.03in">A Peel the Stack book</div></div>
</div>`;
}

const body = back() + spine(G, `LARGE PRINT WORD SEARCH FOR ADULTS &nbsp;&bull;&nbsp; REMEMBER WHEN &nbsp;&bull;&nbsp; ${BOOK.imprint.toUpperCase()}`, C.navy, C.yellow) + front();
console.log(JSON.stringify(writeCover(ROOT, G, C.bg, body)));
