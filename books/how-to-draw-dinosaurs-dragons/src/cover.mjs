// Full wraparound paperback cover (back + spine + front, with bleed) sized by
// KDP's formula, plus a PNG preview of the front.
// Usage: node src/cover.mjs   (run after build.mjs; reads the page count from interior.pdf)
//
// Series look (shared with book 1): Fredoka outlined title, colour stickers
// with a white outline, white pill banners, the Doodle Stack signature.
// This book's own layout: a Dino Land scene (sky, volcano, hill) with the
// creatures standing on the hill, and the title over the sky.
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CREATURES } from './creatures.mjs';
import { BOOK } from './book.mjs';
import { svgBox } from '../../toolkit/draw.mjs';
import { coverGeometry, pattern, outlined, sticker as place, spine, writeCover } from '../../toolkit/cover.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const G = coverGeometry(ROOT);
const { TRIM, BLEED, BACK_X, FRONT_X, SAFE } = G;

const C = { sky: '#2fa36b', sky2: '#3db479', hill: '#1d6b45', volcano: '#8a5a3c', lava: '#ff9f43', title: '#ffd34d', title2: '#ff8a5c', ink: '#123024', red: '#ff5a4e', white: '#ffffff' };
const find = (name) => CREATURES.find((c) => c.name === name);
const sticker = (name, x, y, size, rot = 0) => place(find(name), x, y, size, rot);

// The volcano and the hill, as one SVG over the lower part of a panel.
const scene = (x, w) => `<svg style="position:absolute;left:${x}in;top:${BLEED + 5.2}in;width:${w}in;height:${G.H - BLEED - 5.2}in" viewBox="0 0 850 610" preserveAspectRatio="none">
<path d="M330 330 L470 70 Q500 40 530 70 L680 330 Z" fill="${C.volcano}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>
<path d="M470 70 Q480 110 500 92 Q515 120 530 70 Q500 40 470 70 Z" fill="${C.lava}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>
<path d="M-20 360 Q200 260 430 320 Q650 380 870 290 L870 640 L-20 640 Z" fill="${C.hill}" stroke="${C.ink}" stroke-width="7"/></svg>`;

function front() {
  return `<div style="position:absolute;left:${FRONT_X}in;top:0;width:${TRIM.w + BLEED}in;height:${G.H}in;overflow:hidden">
  ${scene(0, TRIM.w + BLEED)}
  <div style="position:absolute;left:0;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in">
  <div style="position:absolute;top:${SAFE}in;left:${SAFE}in;display:inline-block;background:#fff;border:3px solid ${C.ink};border-radius:.2in;padding:.02in .18in .05in;font:600 12.5pt 'Fredoka';color:${C.ink}">${BOOK.series}</div>
  <div style="position:absolute;top:${SAFE + 0.42}in;left:0;right:0">
    ${outlined('HOW TO DRAW', 46, C.white, C.ink, 9, 7.6, 0.8, 2)}
    ${outlined('DINOSAURS', 100, C.title, C.ink, 15, 7.9, 1.42, 1)}
    ${outlined('DRAGONS', 100, C.title2, C.ink, 15, 7.9, 1.42, 1)}
    ${outlined('&amp; MONSTERS', 60, C.white, C.ink, 11, 7.8, 0.92, 1)}
  </div>
  <div style="position:absolute;right:${SAFE}in;top:${SAFE + 0.02}in;width:1.15in;height:1.42in;border-radius:50% 50% 50% 50% / 58% 58% 42% 42%;background:${C.red};border:4px solid ${C.ink};color:#fff;
    display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 14pt 'Fredoka';line-height:1;transform:rotate(8deg)">Ages<span style="font-size:27pt">4-8</span></div>
  <div style="position:absolute;left:${SAFE}in;top:5.4in;background:${C.red};color:#fff;border:4px solid ${C.ink};border-radius:.3in;padding:.01in .22in .05in;font:600 20pt 'Fredoka';transform:rotate(-6deg)">for Kids</div>
  ${sticker('T. rex', 0.25, 5.65, 3.3, -3)}
  ${sticker('Puff', 4.95, 5.55, 3.15, 4)}
  ${sticker('Triceratops', 3.0, 7.0, 2.3, 0)}
  ${sticker('Chomp', 6.75, 5.0, 1.3, 10)}
  ${sticker('Pteranodon', 2.7, 4.85, 1.75, -6)}
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:1.0in;text-align:center">
    <div style="display:inline-block;background:#fff;border:4px solid ${C.ink};border-radius:.3in;padding:.07in .3in .1in;font:600 21pt 'Fredoka';color:${C.ink}">48 easy drawings in 5 steps</div></div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:${SAFE + 0.02}in;display:flex;justify-content:space-between;align-items:flex-end;color:#fff">
    <div style="font:600 13.5pt 'Fredoka';line-height:1.25">Dino facts and trace-and-draw<br>practice pages inside!</div>
    <div style="font:600 17pt 'Fredoka'">${BOOK.imprint}</div></div>
  </div>
</div>`;
}

function back() {
  const rex = find('T. rex');
  const cells = rex.steps.map((_, k) => ({ label: String(k + 1), svg: svgBox(rex, { upto: k + 1, mode: 'step', fit: true }) }));
  cells.push({ label: 'Ta-da!', svg: svgBox(rex, { mode: 'final', fit: true }) });
  const strip = cells.map((c) => `<div style="flex:1;height:1.18in;border:2px solid #bbb;border-radius:.1in;position:relative;background:#fff">
<div style="position:absolute;top:.03in;left:.06in;font:600 10pt 'Fredoka'">${c.label}</div><div class="art" style="position:absolute;inset:.2in .05in .05in">${c.svg}</div></div>`).join('');
  const row = ['Stegosaurus', 'Brachiosaurus', 'Snoozy', 'Ribbon', 'Blob', 'Wiggles'].map((n) => `<div class="art" style="width:1in;height:1in">${svgBox(find(n), { mode: 'color', fit: true, halo: true }, 16)}</div>`).join('');
  const li = (t) => `<li style="margin:.04in 0">${t}</li>`;
  return `<div style="position:absolute;left:${BACK_X}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in;color:#fff">
  <div style="position:absolute;left:${SAFE + 0.15}in;right:${SAFE + 0.15}in;top:${SAFE + 0.1}in">
    <div style="font:600 30pt 'Fredoka';color:${C.title};line-height:1.1">Stomp, roar... let's draw!</div>
    <p style="font:600 13.5pt 'Nunito';line-height:1.45;margin:.14in 0">From a T. rex and a Triceratops to a sleepy baby dragon and a one-eyed monster:
    48 friendly creatures, each built from big, simple shapes in 5 easy steps, so kids ages 4 to 8 can draw them all by themselves.</p>
    <div style="background:#fff;border-radius:.2in;padding:.14in .2in;color:${C.ink}">
      <div style="font:600 13pt 'Fredoka';margin-bottom:.08in">Grey lines are done, black lines are new!</div>
      <div style="display:flex;gap:.08in">${strip}</div></div>
    <ul style="font:600 13pt 'Nunito';line-height:1.32;padding-left:.25in;margin:.16in 0">
      ${li('<b>24 real dinosaurs and prehistoric animals</b>, each with how to say its name and a true dino fact')}
      ${li('<b>14 cute dragons and 10 friendly monsters</b> to bring to life')}
      ${li('<b>A trace-and-draw practice page</b> beside every lesson')}
      ${li('Warm-ups, a Build-a-Dragon page, Dino Land and a certificate')}
      ${li('Big 8.5 x 11 in pages')}</ul>
    <div style="display:flex;justify-content:space-between">${row}</div>
    <div style="margin-top:.16in;background:#fff;border-radius:.2in;padding:.1in .2in;color:${C.ink};display:flex;align-items:center;gap:.2in">
      <div class="art" style="width:1in;height:1in;flex:none">${svgBox(find('Triceratops'), { mode: 'color', fit: true, halo: true }, 16)}</div>
      <div style="font:600 13pt 'Nunito';line-height:1.4"><span style="font:600 14pt 'Fredoka'">Dino fact:</span> Triceratops means "three-horned face".
      Every dinosaur in this book comes with a true fact like this one, checked against museum sources.</div></div>
    <div style="margin-top:.18in;border:3px dashed ${C.title};border-radius:.2in;padding:.12in .22in;font:600 12.5pt 'Nunito';line-height:1.42">
      <span style="font:600 14pt 'Fredoka';color:${C.title}">For grown-ups:</span> drawing step by step builds fine-motor control, shape
      recognition, focus and confidence, and the dino facts turn it into a little science lesson. Screen-free fun for home, travel and the classroom.</div>
  </div>
  <div style="position:absolute;left:${SAFE + 0.15}in;bottom:${SAFE + 0.1}in;font:600 15pt 'Fredoka'">${BOOK.imprint}<div style="font:400 10pt 'Nunito';margin-top:.03in">A Peel the Stack book</div></div>
</div>`;
}

const body = pattern(G, C.sky2) + back() + spine(G, `HOW TO DRAW DINOSAURS, DRAGONS &amp; MONSTERS &nbsp;&bull;&nbsp; ${BOOK.imprint.toUpperCase()}`, C.hill) + front();
console.log(JSON.stringify(writeCover(ROOT, G, C.sky, body)));
