// Print an HTML file to PDF (or screenshot it) with the locally installed
// Google Chrome in headless mode. Page size comes from the page's CSS @page
// rule, so the PDF matches the exact trim/cover size the HTML declares.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const CANDIDATES = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].filter(Boolean);

export function chromePath() {
  const p = CANDIDATES.find((c) => existsSync(c));
  if (!p) throw new Error('Google Chrome not found; set CHROME=/path/to/chrome');
  return p;
}

const base = (extra) => [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=4000', ...extra,
];

export function printPDF(htmlFile, pdfFile) {
  const url = pathToFileURL(resolve(htmlFile)).href;
  execFileSync(chromePath(), base([`--print-to-pdf=${resolve(pdfFile)}`, '--no-pdf-header-footer', url]), { stdio: 'pipe' });
  if (!existsSync(pdfFile)) throw new Error(`Chrome did not write ${pdfFile}`);
}

export function screenshot(htmlFile, pngFile, width, height) {
  const url = pathToFileURL(resolve(htmlFile)).href;
  execFileSync(chromePath(), base([`--screenshot=${resolve(pngFile)}`, `--window-size=${width},${height}`, url]), { stdio: 'pipe' });
}
