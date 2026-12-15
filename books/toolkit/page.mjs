// Shared print-page scaffolding for KDP books: exact page size, mirrored
// margins (gutter on the binding side), embedded OFL fonts, page numbers.
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const FONTS = join(dirname(fileURLToPath(import.meta.url)), 'fonts');
const font = (f) => pathToFileURL(join(FONTS, f)).href;

// Static weights (not the variable fonts): Chrome embeds static TrueType as
// real outline fonts, while variable fonts end up as Type 3 bitmaps-of-paths.
const face = (family, w) => `@font-face{font-family:'${family}';src:url('${font(`${family}-${w}.ttf`)}') format('truetype');font-weight:${w}}`;
export const fontFaces = [face('Fredoka', 400), face('Fredoka', 500), face('Fredoka', 600),
  face('Nunito', 400), face('Nunito', 600), face('Nunito', 700), face('Nunito', 800)].join('\n');

// trim: {w,h} inches. margins: {top,bottom,outside,inside} inches (no bleed).
export function documentHTML({ title, trim, margins, css = '', pages }) {
  const body = pages.map((html, i) => {
    const n = i + 1, recto = n % 2 === 1; // page 1 is a right-hand page
    const l = recto ? margins.inside : margins.outside, r = recto ? margins.outside : margins.inside;
    return `<section class="page ${recto ? 'recto' : 'verso'}"><div class="inner" style="left:${l}in;right:${r}in">${html.replace(/\{\{n\}\}/g, n)}</div></section>`;
  }).join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>
${fontFaces}
@page{size:${trim.w}in ${trim.h}in;margin:0}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:${trim.w}in;height:${trim.h}in;position:relative;overflow:hidden;page-break-after:always;break-after:page}
.inner{position:absolute;top:${margins.top}in;bottom:${margins.bottom}in}
${css}
</style></head><body>
${body}
</body></html>`;
}
