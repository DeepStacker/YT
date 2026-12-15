// Full wraparound paperback cover (back + spine + front, with bleed) sized by
// KDP's formula, plus a PNG preview of the front. Everything is drawn in code.
// Usage: node src/cover.mjs   (run after build.mjs; reads the page count from interior.pdf)
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coverGeometry, pattern, outlined, spine, writeCover } from '../../toolkit/cover.mjs';
import { BOOK } from './book.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const G = coverGeometry(ROOT);
const { TRIM, BLEED, BACK_X, FRONT_X, SAFE } = G;
const C = { bg: '#ffb02e', bg2: '#ffc552', ink: '#2a1a6e', red: '#ff4f5e', teal: '#12b3a0', pink: '#ff8fb8', white: '#fff', sky: '#5cc8ff' };

// A coloured word-search card: rows of letters with capsules behind the hidden words.
const ROWS = ['ROCKETAM', 'BLUEPNQS', 'ZEBRADTU', 'FISHLKWN', 'MOONBCGY', 'PLANETVJ', 'DASTARHX', 'KQMBZPCL'];
const FOUND = [[0, 0, 0, 5, C.sky], [2, 0, 2, 4, C.pink], [3, 0, 3, 3, '#b6e36b'], [4, 0, 4, 3, C.sky], [5, 0, 5, 5, C.pink], [6, 2, 6, 5, '#b6e36b']];
function card(cell, fontPt, radius = 0.12) {
  const n = ROWS.length, size = n * cell;
  const caps = FOUND.map(([r1, c1, r2, c2, col]) => `<line x1="${(c1 + 0.5) * cell}in" y1="${(r1 + 0.5) * cell}in" x2="${(c2 + 0.5) * cell}in" y2="${(r2 + 0.5) * cell}in" stroke="${col}" stroke-width="${cell * 0.8}in" stroke-linecap="round"/>`).join('');
  const letters = ROWS.map((row) => [...row].map((ch) => `<div>${ch}</div>`).join('')).join('');
  return `<div style="position:relative;width:${size}in;height:${size}in;background:#fff;border:5pt solid ${C.ink};border-radius:${radius}in;box-shadow:.08in .08in 0 ${C.ink}">
<svg style="position:absolute;inset:0;width:${size}in;height:${size}in;overflow:visible">${caps}</svg>
<div style="position:absolute;inset:0;display:grid;grid-template-columns:repeat(${n},${cell}in);grid-template-rows:repeat(${n},${cell}in);font:800 ${fontPt}pt/${cell}in 'Nunito';text-align:center;color:${C.ink}">${letters}</div></div>`;
}

const magnifier = (x, y, s, rot) => `<svg style="position:absolute;left:${x}in;top:${y}in;width:${s}in;height:${s}in;transform:rotate(${rot}deg)" viewBox="0 0 100 100">
<line x1="62" y1="62" x2="92" y2="92" stroke="${C.ink}" stroke-width="13" stroke-linecap="round"/>
<circle cx="40" cy="40" r="30" fill="rgba(255,255,255,.35)" stroke="${C.ink}" stroke-width="9"/>
<circle cx="40" cy="40" r="30" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="18 200" stroke-dashoffset="-6" transform="rotate(-30 40 40)"/></svg>`;
const starSvg = (x, y, s, col, rot = 0) => `<svg style="position:absolute;left:${x}in;top:${y}in;width:${s}in;height:${s}in;transform:rotate(${rot}deg)" viewBox="0 0 20 20"><polygon fill="${col}" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round" points="10,1 12.6,7.2 19,7.6 14,11.8 15.6,18.2 10,14.7 4.4,18.2 6,11.8 1,7.6 7.4,7.2"/></svg>`;

function front() {
  return `<div style="position:absolute;left:${FRONT_X}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in">
  <div style="position:absolute;top:${SAFE + 0.02}in;left:0;right:0">
    ${outlined('Word Search', 96, C.white, C.ink, 14, 7.9, 1.5, 1)}
    ${outlined('for Kids', 70, '#fff35c', C.ink, 12, 7.6, 1.15, 1)}
  </div>
  <div style="position:absolute;left:${(TRIM.w - 4.8) / 2}in;top:3.3in;transform:rotate(-3deg)">${card(0.6, 28)}</div>
  ${magnifier(5.35, 6.85, 2.5, 0)}
  ${starSvg(0.45, 3.2, 0.9, '#fff35c', -12)}${starSvg(7.1, 3.0, 0.75, C.pink, 14)}${starSvg(0.7, 7.1, 0.65, C.white, 10)}
  <div style="position:absolute;right:${SAFE}in;top:3.95in;width:1.45in;height:1.45in;border-radius:50%;background:${C.red};border:4px solid ${C.ink};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 16pt 'Fredoka';line-height:1;transform:rotate(10deg)">Ages<span style="font-size:32pt">6-8</span></div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:1.45in;text-align:center">
    <div style="display:inline-block;background:#fff;border:4px solid ${C.ink};border-radius:.3in;padding:.07in .32in .1in;font:600 24pt 'Fredoka';color:${C.ink}">80 themed puzzles</div></div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:${SAFE + 0.02}in;display:flex;justify-content:space-between;align-items:flex-end;color:${C.ink}">
    <div style="font:600 14pt/1.25 'Fredoka'">Big letters &bull; Fun facts<br>Answer key inside!</div>
    <div style="font:600 18pt 'Fredoka'">${BOOK.imprint}</div></div>
</div>`;
}

function back() {
  const li = (t) => `<li style="margin:.06in 0">${t}</li>`;
  return `<div style="position:absolute;left:${BACK_X}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in;color:${C.ink}">
  <div style="position:absolute;left:${SAFE + 0.15}in;right:${SAFE + 0.15}in;top:${SAFE + 0.15}in">
    <div style="font:600 31pt/1.1 'Fredoka';color:#fff;-webkit-text-stroke:0;text-shadow:2px 2px 0 ${C.ink}">Find it. Circle it. Cheer!</div>
    <p style="font:700 13.5pt/1.45 'Nunito';margin:.18in 0">Big, clear letters and friendly themes make word search easy to love. Kids ages 6 to 8 hunt for animals, planets, food, sports and more, and every puzzle ends with a fun fact or a space to draw.</p>
    <div style="background:#fff;border-radius:.2in;padding:.16in .25in">
      <ul style="font:700 13pt/1.3 'Nunito';padding-left:.25in;margin:0">
      ${li('<b>80 original puzzles</b> in 20 themes, 4 puzzles each')}
      ${li('<b>5 levels</b>: from small across-and-down grids to slanted and backwards words')}
      ${li('<b>Large print</b> letters and word lists, easy on little eyes')}
      ${li('<b>Fun facts</b> and "Draw it!" boxes for a break')}
      ${li('<b>Answer key</b>, a make-your-own page and a champion certificate')}</ul></div>
    <div style="margin-top:.28in;display:flex;gap:.3in;align-items:center">
      <div style="flex:none">${card(0.3, 14, 0.08)}</div>
      <div style="font:700 12.5pt/1.45 'Nunito';border:3px dashed #fff;border-radius:.2in;padding:.14in .2in;color:${C.ink}"><span style="font:600 14pt 'Fredoka'">For grown-ups:</span> hunting for letters builds spelling, focus and patience. A calm, screen-free activity for home, car trips and quiet time.</div></div>
  </div>
  <div style="position:absolute;left:${SAFE + 0.15}in;bottom:${SAFE + 0.1}in;font:600 15pt 'Fredoka'">${BOOK.imprint}<div style="font:700 10pt 'Nunito';margin-top:.03in">A Peel the Stack book</div></div>
</div>`;
}

const body = pattern(G, C.bg2) + back() + spine(G, `WORD SEARCH FOR KIDS &nbsp;&bull;&nbsp; AGES 6-8 &nbsp;&bull;&nbsp; ${BOOK.imprint.toUpperCase()}`, C.ink, '#fff35c') + front();
console.log(JSON.stringify(writeCover(ROOT, G, C.bg, body)));
