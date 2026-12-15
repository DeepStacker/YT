// Full wraparound paperback cover (back + spine + front, with bleed) sized by
// KDP's formula, plus a PNG preview of the front. Same layout as book 1 of the
// series, in green.
// Usage: node src/cover.mjs   (run after build.mjs; reads the page count from interior.pdf)
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANIMALS } from './animals.mjs';
import { BOOK } from './book.mjs';
import { svgBox } from '../../toolkit/draw.mjs';
import { coverGeometry, pattern, outlined, sticker as place, spine, writeCover } from '../../toolkit/cover.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const G = coverGeometry(ROOT);
const { TRIM, BLEED, BACK_X, FRONT_X, SAFE } = G;

const C = { bg: '#3dbb6e', bg2: '#57c985', title: '#ffd34d', ink: '#0f3d2a', red: '#ff7a3d', white: '#ffffff' };
const animal = (name) => ANIMALS.find((t) => t.name === name);
const sticker = (name, x, y, size, rot = 0) => place(animal(name), x, y, size, rot);

function front() {
  return `<div style="position:absolute;left:${FRONT_X}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in">
  <div style="position:absolute;top:${SAFE + 0.02}in;left:0;right:0">
    ${outlined('My First', 58, C.white, C.ink, 10, 7.5, 0.95, 1)}
    ${outlined('How to Draw', 86, C.title, C.ink, 14, 7.6, 1.4, 1)}
    <div style="margin:.04in auto 0;width:4.6in;background:${C.red};color:#fff;border:4px solid ${C.ink};border-radius:.35in;text-align:center;font:600 27pt 'Fredoka';padding:.02in 0 .06in">Book 2: Animals</div>
  </div>
  ${sticker('Elephant', 2.3, 4.05, 3.9)}
  ${sticker('Tiger', 0.4, 3.85, 1.7, -8)}
  ${sticker('Giraffe', 6.3, 5.1, 1.7, 8)}
  ${sticker('Panda', 0.3, 5.75, 1.8, -4)}
  ${sticker('Octopus', 0.7, 7.45, 1.5, -6)}
  ${sticker('Dolphin', 6.0, 7.1, 1.9, 4)}
  ${sticker('Fox', 4.9, 8.0, 1.3, 0)}
  ${sticker('Cow', 2.1, 8.0, 1.3, 6)}
  <div style="position:absolute;right:${SAFE + 0.05}in;top:3.55in;width:1.4in;height:1.4in;border-radius:50%;background:${C.red};border:4px solid ${C.ink};color:#fff;
    display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 15pt 'Fredoka';line-height:1;transform:rotate(10deg)">Ages<span style="font-size:30pt">3-5</span></div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:1.05in;text-align:center">
    <div style="display:inline-block;background:#fff;border:4px solid ${C.ink};border-radius:.3in;padding:.07in .3in .1in;font:600 21pt 'Fredoka';color:${C.ink}">50 super-easy animals in 3 steps</div></div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:${SAFE + 0.02}in;display:flex;justify-content:space-between;align-items:flex-end;color:#fff">
    <div style="font:600 13.5pt 'Fredoka';line-height:1.25">Trace-and-draw<br>practice pages inside!</div>
    <div style="font:600 17pt 'Fredoka'">${BOOK.imprint}</div></div>
</div>`;
}

function back() {
  const demo = animal('Panda');
  const cells = demo.steps.map((_, k) => ({ label: String(k + 1), svg: svgBox(demo, { upto: k + 1, mode: 'step', fit: true }) }));
  cells.push({ label: 'Ta-da!', svg: svgBox(demo, { mode: 'final', fit: true }) });
  const strip = cells.map((c) => `<div style="flex:1;height:1.5in;border:2px solid #bbb;border-radius:.1in;position:relative;background:#fff">
<div style="position:absolute;top:.03in;left:.06in;font:600 11pt 'Fredoka'">${c.label}</div><div class="art" style="position:absolute;inset:.24in .06in .06in">${c.svg}</div></div>`).join('');
  const row = ['Cow', 'Monkey', 'Hedgehog', 'Parrot', 'Crab', 'Walrus'].map((n) => `<div class="art" style="width:1.1in;height:1.1in">${svgBox(animal(n), { mode: 'color', fit: true, halo: true }, 16)}</div>`).join('');
  const li = (t) => `<li style="margin:.05in 0">${t}</li>`;
  return `<div style="position:absolute;left:${BACK_X}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in;color:#fff">
  <div style="position:absolute;left:${SAFE + 0.15}in;right:${SAFE + 0.15}in;top:${SAFE + 0.15}in">
    <div style="font:600 30pt 'Fredoka';color:${C.title};line-height:1.1">Big shapes. Three steps. Hello, animals!</div>
    <p style="font:600 13.5pt 'Nunito';line-height:1.45;margin:.16in 0">Book 2 of the Draw-Along series. Every animal starts with a big, easy shape and is finished
    in just three steps, so children ages 3 to 5 can draw a cow, a tiger or a panda all by themselves.</p>
    <div style="background:#fff;border-radius:.2in;padding:.16in .2in;color:${C.ink}">
      <div style="font:600 13pt 'Fredoka';margin-bottom:.08in">Grey lines are done, black lines are new!</div>
      <div style="display:flex;gap:.1in">${strip}</div></div>
    <ul style="font:600 13pt 'Nunito';line-height:1.35;padding-left:.25in;margin:.2in 0">
      ${li('<b>50 cute animals</b>: farm, pets, jungle, forest, birds, bugs, ocean and icy lands')}
      ${li('<b>Just 3 steps</b> each, with big shapes and thick, clear lines')}
      ${li('<b>Trace-and-draw practice page</b> beside every lesson')}
      ${li('Warm-ups for lines and shapes, and a certificate')}
      ${li('Big 8.5 x 11 in pages, perfect for ages 3 to 5')}</ul>
    <div style="display:flex;justify-content:space-between;margin-top:.05in">${row}</div>
    <div style="margin-top:.2in;border:3px dashed ${C.title};border-radius:.2in;padding:.14in .22in;font:600 12.5pt 'Nunito';line-height:1.45">
      <span style="font:600 14pt 'Fredoka';color:${C.title}">For grown-ups:</span> tracing and copying shapes builds the pencil control
      children need for writing, plus shape names, focus and confidence. Screen-free fun at home, in the car or at preschool.</div>
  </div>
  <div style="position:absolute;left:${SAFE + 0.15}in;bottom:${SAFE + 0.1}in;font:600 15pt 'Fredoka'">${BOOK.imprint}<div style="font:400 10pt 'Nunito';margin-top:.03in">${BOOK.series}, book ${BOOK.volume}. A Peel the Stack book</div></div>
</div>`;
}

const body = pattern(G, C.bg2) + back() + spine(G, `MY FIRST HOW TO DRAW BOOK 2: ANIMALS &nbsp;&bull;&nbsp; AGES 3-5 &nbsp;&bull;&nbsp; ${BOOK.imprint.toUpperCase()}`, C.bg, C.ink) + front();
console.log(JSON.stringify(writeCover(ROOT, G, C.bg, body)));
