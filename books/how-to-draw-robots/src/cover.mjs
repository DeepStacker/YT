// Full wraparound paperback cover (back + spine + front, with bleed) sized by
// KDP's formula, plus a PNG preview of the front.
// Usage: node src/cover.mjs   (run after build.mjs; reads the page count from interior.pdf)
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROBOTS } from './robots.mjs';
import { BOOK } from './book.mjs';
import { svgBox } from '../../toolkit/draw.mjs';
import { coverGeometry, pattern, outlined, sticker as place, spine, writeCover } from '../../toolkit/cover.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const G = coverGeometry(ROOT);
const { TRIM, BLEED, BACK_X, FRONT_X, SAFE } = G;

const C = { bg: '#1d3461', bg2: '#27467d', title: '#ffd34d', ink: '#0d1b33', red: '#ff5a4e', white: '#ffffff' };
const robot = (name) => ROBOTS.find((r) => r.name === name);
const sticker = (name, x, y, size, rot = 0) => place(robot(name), x, y, size, rot);

function front() {
  const x0 = FRONT_X;
  return `<div style="position:absolute;left:${x0}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in">
  <div style="position:absolute;top:${SAFE + 0.05}in;left:0;right:0">
    ${outlined('HOW TO DRAW', 54, C.white, C.ink, 10, 7.5, 0.95, 2)}
    ${outlined('ROBOTS', 136, C.title, C.ink, 17, 7.4, 1.9, 3)}
    <div style="margin:.02in auto 0;width:4.3in;background:${C.red};color:#fff;border:4px solid ${C.ink};border-radius:.35in;text-align:center;font:600 28pt 'Fredoka';padding:.02in 0 .06in">for Kids</div>
  </div>
  ${sticker('Zoom', 6.35, 4.85, 1.7, 12)}
  ${sticker('Bubbles', 0.35, 4.05, 1.85, -10)}
  ${sticker('Beep', 2.05, 4.15, 4.4)}
  ${sticker('Bolt', 0.3, 6.45, 2.15, -4)}
  ${sticker('Inky', 6.15, 6.6, 1.95, 6)}
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:1.12in;text-align:center">
    <div style="display:inline-block;background:#fff;border:4px solid ${C.ink};border-radius:.3in;padding:.07in .32in .1in;font:600 22pt 'Fredoka';color:${C.ink}">40 cute robots, step by step</div></div>
  <div style="position:absolute;right:${SAFE + 0.05}in;top:3.3in;width:1.35in;height:1.35in;border-radius:50%;background:${C.red};border:4px solid ${C.ink};color:#fff;
    display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 15pt 'Fredoka';line-height:1;transform:rotate(10deg)">Ages<span style="font-size:30pt">4-8</span></div>
  <div style="position:absolute;left:${SAFE}in;right:${SAFE}in;bottom:${SAFE + 0.02}in;display:flex;justify-content:space-between;align-items:flex-end;color:#fff">
    <div style="font:600 13.5pt 'Fredoka';line-height:1.25">Trace-and-draw<br>practice pages inside!</div>
    <div style="font:600 17pt 'Fredoka'">${BOOK.imprint}</div></div>
</div>`;
}

function back() {
  const beep = robot('Beep');
  const strip = beep.steps.map((_, k) => `<div class="art" style="flex:1;height:1.05in;border:2px solid #bbb;border-radius:.1in;position:relative;background:#fff">
<div style="position:absolute;top:.03in;left:.05in;font:600 10pt 'Fredoka'">${k + 1}</div>${svgBox(beep, { upto: k + 1, mode: 'step', fit: true })}</div>`).join('');
  const row = ['Whiskers', 'Comet', 'Rexy', 'Hoot', 'Sprout', 'Titan'].map((n) => `<div class="art" style="width:1.15in;height:1.15in">${svgBox(robot(n), { mode: 'color', fit: true, halo: true }, 16)}</div>`).join('');
  const li = (t) => `<li style="margin:.05in 0">${t}</li>`;
  return `<div style="position:absolute;left:${BACK_X}in;top:${BLEED}in;width:${TRIM.w}in;height:${TRIM.h}in;color:#fff">
  <div style="position:absolute;left:${SAFE + 0.15}in;right:${SAFE + 0.15}in;top:${SAFE + 0.15}in">
    <div style="font:600 30pt 'Fredoka';color:${C.title};line-height:1.1">Beep, boop... let's draw!</div>
    <p style="font:600 13.5pt 'Nunito';line-height:1.45;margin:.16in 0">Meet 40 friendly robots, from Beep the Boxy Bot to Rexy the Robo-Dino.
    Every robot is built from simple shapes, one easy step at a time, so young artists can draw it all by themselves.</p>
    <div style="background:#fff;border-radius:.2in;padding:.16in .2in;color:${C.ink}">
      <div style="font:600 13pt 'Fredoka';margin-bottom:.08in">See how it works: grey lines are done, black lines are new!</div>
      <div style="display:flex;gap:.08in">${strip}</div></div>
    <ul style="font:600 13pt 'Nunito';line-height:1.35;padding-left:.25in;margin:.2in 0">
      ${li('<b>40 robots</b> in 5 groups: Easy Bots, Robo Pets, Space Bots, Helper Bots and Mighty Bots')}
      ${li('<b>5 simple steps</b> for every robot, plus a finished picture')}
      ${li('<b>Trace-and-draw practice page</b> next to every lesson')}
      ${li('Warm-ups, a Build-a-Bot parts page, drawing ideas and a certificate')}
      ${li('Big 8.5 x 11 in pages, perfect for ages 4 to 8')}</ul>
    <div style="display:flex;justify-content:space-between;margin-top:.1in">${row}</div>
    <div style="margin-top:.25in;border:3px dashed ${C.title};border-radius:.2in;padding:.14in .22in;font:600 12.5pt 'Nunito';line-height:1.45">
      <span style="font:600 14pt 'Fredoka';color:${C.title}">For grown-ups:</span> drawing with shapes builds fine-motor control, shape
      recognition, focus and confidence. It is screen-free fun for home, travel and the classroom.</div>
  </div>
  <div style="position:absolute;left:${SAFE + 0.15}in;bottom:${SAFE + 0.1}in;font:600 15pt 'Fredoka'">${BOOK.imprint}<div style="font:400 10pt 'Nunito';margin-top:.03in">A Peel the Stack book</div></div>
</div>`;
}

const body = pattern(G, C.bg2) + back() + spine(G, `HOW TO DRAW ROBOTS FOR KIDS &nbsp;&bull;&nbsp; ${BOOK.imprint.toUpperCase()}`, C.bg) + front();
console.log(JSON.stringify(writeCover(ROOT, G, C.bg, body)));
