// Screen capture of a real public web page (Real Footage inserts: price-history charts, store pages, headlines). No npm
// packages (Node 22+). Chrome opens in a WINDOW with a fresh, throwaway profile (no cookies, no logins): several sites
// (camelcamelcamel, news sites behind Cloudflare) refuse headless Chrome, and a logged-in page must never be shown.
//   node SKILL/tools/webshot.mjs <out.png> <url> [--width 1000] [--height 1700] [--scale 2] [--wait 6] [--selector "css"]
//                                [--scroll 400] [--hide "css, css"] [--headless]
// --selector  captures that element only (scrolled into view, with 24 px margin), else the viewport
// --scroll    scrolls the page down that many CSS px before capturing the viewport
// --hide      removes elements (cookie banners, sticky ads) before the capture; never hide anything that changes what a
//             page says (a "sponsored" note, a correction)
// --headless  for sites that allow it (faster, no window)
// The PNG is width x scale pixels wide (2000 px by default), sharp enough to punch in 1.5x in a 1080 px frame. Credit the
// site in the shot ("credit": "camelcamelcamel.com"): footage.py collects it into data/footage.json for the description.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const argv = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) { const k = argv[i].slice(2); opt[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; } else pos.push(argv[i]); }
const [out, url] = pos;
if (!out || !/^https?:\/\//.test(url || '')) { console.error('usage: node webshot.mjs <out.png> <https://url> [--width 1000] [--height 1700] [--scale 2] [--wait 6] [--selector css] [--scroll px] [--hide css] [--headless]'); process.exit(2); }
const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && fs.existsSync(p));
if (!CHROME) { console.error('Chrome not found (set CHROME=/path/to/chrome)'); process.exit(2); }
const W = +(opt.width || 1000), H = +(opt.height || 1700), SCALE = +(opt.scale || 2), WAIT = +(opt.wait || 6);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webshot-'));
const chrome = spawn(CHROME, [...(opt.headless ? ['--headless=new'] : []), '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run',
  '--no-default-browser-check', '--hide-scrollbars', `--window-size=${W},${H}`, '--window-position=40,40', 'about:blank'], { stdio: 'ignore' });
const done = (code) => { try { chrome.kill('SIGTERM'); } catch {} setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(code); }, 500); };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => done(130));

try {
  let dbg;
  for (let i = 0; i < 200 && !dbg; i++) { try { dbg = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { await sleep(100); } }
  if (!dbg) throw new Error('Chrome did not start');
  const target = await (await fetch(`http://127.0.0.1:${dbg}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.value;
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SCALE, mobile: false });
  await send('Page.navigate', { url });
  await sleep(WAIT * 1000);
  const title = await ev('document.title'), body = await ev('document.body ? document.body.innerText.slice(0, 4000) : ""');
  // a bot check is never solved or clicked through (workspace safety rule): the capture fails and the page is skipped
  if (/just a moment|attention required|access denied|blocked/i.test(title || '') || /verify you are human|anti-bot check|are you a robot|captcha/i.test(body || ''))
    throw new Error(`the site refused the capture or showed a bot check ("${title}"): pick another page; never solve a bot check`);
  if (opt.hide) await ev(`document.querySelectorAll(${JSON.stringify(opt.hide)}).forEach((e) => e.remove())`);
  let clip;
  if (opt.selector) {
    const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(opt.selector)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; })()`);
    if (!r) throw new Error(`selector not found: ${opt.selector}`);
    await sleep(800); clip = { x: Math.max(0, r.x - 24), y: Math.max(0, r.y - 24), width: r.w + 48, height: r.h + 48, scale: 1 };
  } else if (opt.scroll) { await ev(`scrollTo(0, ${+opt.scroll})`); await sleep(800); }
  const shot = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip, captureBeyondViewport: true } : {}) });
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(`${out}: "${title}" (${url})`);
  ws.close(); done(0);
} catch (e) { console.error('webshot failed: ' + e.message); done(1); }
