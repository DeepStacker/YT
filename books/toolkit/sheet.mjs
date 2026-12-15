// Proof sheet for any book's drawings: each drawing's step strip plus its
// finished, trace and cover-colour versions, to check the art by eye.
// Usage: node toolkit/sheet.mjs <drawings.mjs> <EXPORT_NAME> <out-dir> [first] [count]
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { svgBox } from './draw.mjs';
import { screenshot } from './chrome.mjs';

const [mod, name, out = '.', first = '0', count = '10'] = process.argv.slice(2);
if (!mod || !name) throw new Error('usage: node toolkit/sheet.mjs <drawings.mjs> <EXPORT_NAME> <out-dir> [first] [count]');
const all = (await import(pathToFileURL(resolve(mod)).href))[name];
mkdirSync(out, { recursive: true });
const list = all.slice(+first, +first + +count);
const cell = (svg, label) => `<div class="c">${svg}<b>${label}</b></div>`;
const rows = list.map((d, i) => {
  const steps = d.steps.map((_, k) => cell(svgBox(d, { upto: k + 1, mode: 'step', fit: true }), `step ${k + 1}`));
  return `<div class="r"><h2>${+first + i + 1}. ${d.name}</h2>${steps.join('')}${cell(svgBox(d, { mode: 'final', fit: true }), 'final')}` +
    `${cell(svgBox(d, { mode: 'trace', fit: true }), 'trace')}${cell(svgBox(d, { mode: 'color', fit: true, halo: true }, 16), 'color')}</div>`;
});
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#fff;font:12px sans-serif} .r{display:flex;align-items:center;border-bottom:1px solid #ccc;height:180px}
h2{width:110px;font-size:14px;margin:0 6px} .c{width:170px;height:176px;display:flex;flex-direction:column;align-items:center}
.c svg{width:160px;height:160px;border:1px dashed #ddd;background:#eef} b{font-weight:normal;color:#888}</style>${rows.join('')}`;
const file = join(out, `sheet-${name}-${first}.html`);
writeFileSync(file, html);
const maxSteps = Math.max(...list.map((d) => d.steps.length));
screenshot(file, join(out, `sheet-${name}-${first}.png`), Math.max(1560, 130 + 170 * (maxSteps + 3)), 180 * list.length);
console.log(join(out, `sheet-${name}-${first}.png`));
