// Full wraparound paperback cover (back + spine + front, with bleed) sized by
// KDP's formula, plus a PNG preview of the front.
// Usage: node src/cover.mjs   (run after build.mjs; reads the page count from interior.pdf)
//
// Series look (shared with the other Draw-Along books): Fredoka outlined
// title, colour stickers with a white outline, white pill banners, the Doodle
// Stack signature. This book's own look: a pink cover with a giant "300" and a
// crowd of small stickers, because the promise is the number of drawings.
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL } from './drawings/index.mjs';
import { BOOK } from './book.mjs';
import { svgBox } from '../../toolkit/draw.mjs';
import { coverGeometry, pattern, outlined, sticker as place, spine, writeCover } from '../../toolkit/cover.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const G = coverGeometry(ROOT);
const { TRIM, BLEED, BACK_X, FRONT_X, SAFE } = G;

const C = { bg: '#ff7eb3', bg2: '#ff98c3', title: '#ffd34d', ink: '#4a1236', badge: '#7b5cd6', white: '#ffffff' };
const find = (name) => {
  const d = ALL.find((t) => t.name === name);
  if (!d) throw new Error(`no drawing called ${name}`);
  return d;
};
const sticker = (name, x, y, size, rot = 0) => place(find(name), x, y, size, rot);

// [name, left, top, size, rotation] in inches from the front panel's top-left trim corner.
const FRONT_STICKERS = [
  ['Panda', 2.85, 5.05, 2.75, 0],
  ['Unicorn', 0.3, 5.0, 1.4, -4], ['Cupcake', 6.55, 4.95, 1.35, 8],
  ['Rocket', 0.6, 6.4, 1.2, -6], ['Octopus', 6.45, 6.15, 1.5, 6],
  ['Boba Tea', 1.85, 5.0, 1.05, 10], ['Sunflower', 5.55, 4.95, 1.1, -8],
  ['T. rex', 0.35, 7.55, 1.4, 4], ['Ice Cream Cone', 1.85, 6.75, 1.05, -10],
  ['Fire Truck', 5.4, 7.75, 1.3, -4], ['Rainbow', 5.55, 6.8, 1.0, 8],
  ['Cat', 6.75, 7.65, 1.3, 6], ['Strawberry', 1.95, 7.9, 1.0, 10], ['Saturn', 4.35, 8.0, 1.1, -6],
];

function front() {
  return `<div style="position:absolute;left:${FRONT_X}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in">
  <div style="position:absolute;top:${SAFE}in;left:${SAFE}in;background:#fff;border:3px solid ${C.ink};border-radius:.2in;padding:.02in .18in .05in;font:600 12.5pt 'Fredoka';color:${C.ink}">${BOOK.series}</div>
  <div style="position:absolute;top:${SAFE + 0.45}in;left:0;right:0">
    ${outlined('HOW TO DRAW', 52, C.white, C.ink, 10, 7.6, 0.85, 2)}
    ${outlined('300', 190, C.title, C.ink, 22, 7.6, 2.55, 4)}
    ${outlined('CUTE THINGS', 84, C.white, C.ink, 14, 7.9, 1.15, 1)}
  </div>
  <div style="position:absolute;right:${SAFE + 0.1}in;top:1.75in;width:1.25in;height:1.25in;border-radius:50%;background:${C.badge};border:4px solid ${C.ink};color:#fff;
    display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 14pt 'Fredoka';line-height:1;transform:rotate(10deg)">Ages<span style="font-size:26pt">6-12</span></div>
  ${FRONT_STICKERS.map(([n, x, y, s, r]) => sticker(n, x, y, s, r)).join('\n  ')}
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:1.0in;text-align:center">
    <div style="display:inline-block;background:#fff;border:4px solid ${C.ink};border-radius:.3in;padding:.07in .3in .1in;font:600 20pt 'Fredoka';color:${C.ink}">300 easy drawings, step by step</div></div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:${SAFE + 0.02}in;display:flex;justify-content:space-between;align-items:flex-end;color:#fff">
    <div style="font:600 13.5pt 'Fredoka';line-height:1.25">Animals, food, space, unicorns,<br>dinosaurs, vehicles and more!</div>
    <div style="font:600 17pt 'Fredoka'">${BOOK.imprint}</div></div>
</div>`;
}

function back() {
  const demo = find('Bunny');
  const k = demo.steps.length;
  const cells = demo.steps.map((_, i) => ({ label: String(i + 1), svg: svgBox(demo, i < k - 1 ? { upto: i + 1, mode: 'step', fit: true } : { mode: 'final', fit: true, weight: 1.45 }) }));
  const strip = cells.map((c, i) => `<div style="flex:1;height:1.3in;border:${i === k - 1 ? `3px solid ${C.ink}` : '2px solid #bbb'};border-radius:.1in;position:relative;background:#fff">
<div style="position:absolute;top:.03in;left:.06in;font:600 11pt 'Fredoka'">${c.label}</div><div class="art" style="position:absolute;inset:.22in .06in .06in">${c.svg}</div></div>`).join('');
  const row = ['Dragon', 'Avocado', 'Robot', 'Sloth', 'Hot Air Balloon', 'Ghost'].map((n) => `<div class="art" style="width:1.05in;height:1.05in">${svgBox(find(n), { mode: 'color', fit: true, halo: true }, 16)}</div>`).join('');
  const li = (t) => `<li style="margin:.05in 0">${t}</li>`;
  return `<div style="position:absolute;left:${BACK_X}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in;color:${C.ink}">
  <div style="position:absolute;left:${SAFE + 0.15}in;right:${SAFE + 0.15}in;top:${SAFE + 0.15}in">
    <div style="font:600 30pt 'Fredoka';color:${C.ink};line-height:1.1">300 cute things. One easy step at a time!</div>
    <p style="font:600 13.5pt 'Nunito';line-height:1.45;margin:.16in 0">A big drawing book for kids ages 6 to 12. Every picture is broken into four to six small steps,
    shown left to right, so young artists can draw a sloth, a boba tea or a unicorn all by themselves.</p>
    <div style="background:#fff;border-radius:.2in;padding:.16in .2in;color:${C.ink}">
      <div style="font:600 13pt 'Fredoka';margin-bottom:.08in">Grey lines are done, black lines are new. The last box is the finished picture!</div>
      <div style="display:flex;gap:.1in">${strip}</div></div>
    <ul style="font:600 13pt 'Nunito';line-height:1.35;padding-left:.25in;margin:.2in 0">
      ${li('<b>300 original drawings</b> in 16 themes: animals, sea creatures, bugs, dinosaurs, food, sweets, drinks, plants, weather, space, vehicles, school and home, toys, fantasy, party and buildings')}
      ${li('<b>4 to 6 simple steps</b> for each one, three drawings to a page')}
      ${li('<b>A practice strip</b> under every drawing, plus warm-up shapes and a cute-face guide')}
      ${li('Big 8.5 x 11 in pages and a picture contents list')}</ul>
    <div style="display:flex;justify-content:space-between;margin-top:.05in">${row}</div>
  </div>
  <div style="position:absolute;left:${SAFE + 0.15}in;bottom:${SAFE + 0.1}in;width:4.2in">
    <div style="border:3px dashed ${C.ink};border-radius:.2in;padding:.12in .2in;font:600 11.5pt 'Nunito';line-height:1.4;margin-bottom:.16in">
      <span style="font:600 13pt 'Fredoka';color:${C.badge}">For grown-ups:</span> screen-free fun for home, trips and the classroom.
      Copying shapes step by step builds pencil control, patience and confidence.</div>
    <div style="font:600 15pt 'Fredoka'">${BOOK.imprint}</div><div style="font:400 10pt 'Nunito';margin-top:.03in">${BOOK.series}. A Peel the Stack book</div></div>
</div>`;
}

const body = pattern(G, C.bg2, 11) + back() + spine(G, `HOW TO DRAW 300 CUTE THINGS &nbsp;&bull;&nbsp; AGES 6-12 &nbsp;&bull;&nbsp; ${BOOK.imprint.toUpperCase()}`, C.bg, C.ink) + front();
console.log(JSON.stringify(writeCover(ROOT, G, C.bg, body)));
