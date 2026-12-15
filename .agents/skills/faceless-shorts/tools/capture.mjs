// Frame-exact capture through headless Chrome. No npm packages (Node 22+). Run it FROM THE VIDEO'S FOLDER:
//   node SKILL/tools/capture.mjs <mode> ...        (SKILL = the faceless-shorts skill folder this file lives in)
// One shared engine: a video folder holds only its own files (script.json, src/shots.js, extra kit files in
// src/core/, data/). Every other file the page asks for (index.html, src/main.js, src/core/*, fonts, vendor) is
// served from its style's engine, SKILL/styles/<script.json "style">/example. A file of the same path in the video
// folder wins, so a video can override or add an engine file without copying the rest.
//   node SKILL/tools/capture.mjs check                         boot, list shots + captions, report errors
//   node SKILL/tools/capture.mjs cues                          write data/cues.json (the sound cues, for tools/mix.py)
//   node SKILL/tools/capture.mjs sheet review/all.jpg [step=0.5] [cols=9]   contact sheet, a frame every `step` s, time-stamped
//   node SKILL/tools/capture.mjs frames review/full "1.2,8.4"  full-size JPEGs of those times
//   node SKILL/tools/capture.mjs video renders/out.mp4 [start end] [--draft]   the film (30 fps) with data/mix.wav if it exists
//   node SKILL/tools/capture.mjs thumb renders/thumb.jpg 7.6 "WHY YOU *CAN'T SLEEP"   cover image: that frame + a big title
//                                                        on top (a "*" word is yellow; any language)
//   node SKILL/tools/capture.mjs thumbs [specs.json]          script.json "thumb" ({"t", "title"} or a layout) → renders/<name>.thumb.jpg and each
//                                                        "thumb_variants" entry → its "file" (default renders/<name>.thumb-<n>.jpg);
//                                                        or the specs listed in a JSON file (each with its "file"), e.g. trials
//   node SKILL/tools/capture.mjs probe                         frame-order probe alone: which shots draw differently after another frame (why a render falls back to 1 browser)
//   node SKILL/tools/capture.mjs preview                       serve the project and print a URL to watch it in a browser
// MASTER=1: sharper master file (frames at JPEG 0.98, x264 slow, CRF 14; bigger file, slower encode). Use it for 3D and 4K.
// GPU2D=1 draws the 2D canvas on the GPU too (off by default: it was not byte-identical run to run, docs/build-speed.md).
// CHROME=/path/to/chrome overrides the browser. JOBS=n sets how many browsers render a video at once (default 4).
// A browser whose WebGL context is lost (the 3D engine throws rather than draw an empty picture) redraws its block in a
// fresh browser, twice at most; then the render fails and its half-written file is deleted.
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'script.json'))) { console.error('run this from a video folder (no script.json here)'); process.exit(2); }
const STYLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'script.json'), 'utf8')).style;
const ENGINE = STYLE ? path.join(SKILL, 'styles', STYLE, 'example') : null;   // no "style": a self-contained (older) project
if (ENGINE && !fs.existsSync(ENGINE)) { console.error(`script.json "style": no engine at ${ENGINE}`); process.exit(2); }
const OWN = /^\/?(script\.json|data\/|src\/shots\.js)/;   // the video's own content: never taken from the engine's example
const MODELS = path.join(process.env.FACELESS_HOME || path.join(os.homedir(), '.faceless-shorts'), 'models');   // the 3D model library (scripts/models3d.py), served at /models/
const SHARED = path.join(SKILL, 'shared');   // files every style uses (fonts, three.js, src/core/lib.js + timing.js), kept once: the last fallback after the video and its style
const FPS = +(process.env.FPS || 30);
const JOBS = +(process.env.JOBS || 4);   // browsers rendering at once in `video` (measured: see docs/build-speed.md)
const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
  '/usr/bin/chromium-browser', '/snap/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((p) => p && fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const [mode, ...rest] = args.filter((a) => !a.startsWith('--'));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };
function serve(port = 0) {
  return new Promise((res) => {
    const srv = http.createServer((req, r) => {
      const u = decodeURIComponent(req.url.split('?')[0]), rel = u === '/' ? 'index.html' : u.replace(/^\/+/, '');
      const lib = rel.startsWith('models/'), r0 = lib ? rel.slice(7) : rel;
      const f = (lib ? [MODELS] : OWN.test(rel) || !ENGINE ? [ROOT] : [ROOT, ENGINE, SHARED]).map((b) => [b, path.join(b, r0)])
        .find(([b, p]) => p.startsWith(b) && fs.existsSync(p) && !fs.statSync(p).isDirectory())?.[1];
      if (!f) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(r);
    });
    srv.listen(port, '127.0.0.1', () => res(srv));
  });
}

// every headless Chrome this run starts, so they are closed when the run ends, fails or is stopped (stopped renders left
// 26 orphaned Chromes running, 2026-11-21). A hard kill (SIGKILL) cannot be caught: avoid it, stop with SIGTERM.
const CHROMES = new Map(), reap = () => {
  for (const [c, prof] of CHROMES) {
    try { c.kill('SIGKILL'); } catch {}
    try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
  }
  CHROMES.clear();
};
process.on('exit', reap);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { reap(); process.exit(130); });

async function openPage(port) {
  if (!CHROME) throw new Error('Chrome not found: install Google Chrome or set CHROME=/path/to/chrome');
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-chrome-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--window-size=1080,1920', ...(process.env.GPU2D ? [] : ['--disable-accelerated-2d-canvas']), '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.env.SOFTWARE_GL ? ['--use-angle=swiftshader'] : []), ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
  CHROMES.set(chrome, prof);
  chrome.on('exit', () => { CHROMES.delete(chrome); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} });
  let dbg;
  for (let i = 0; i < 200 && !dbg; i++) { try { dbg = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { await sleep(100); } }
  if (!dbg) throw new Error('Chrome did not start');
  const r = await fetch(`http://127.0.0.1:${dbg}/json/new?about:blank`, { method: 'PUT' });
  const target = await r.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map(), logs = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('ERROR ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const x = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text); return x.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  // Math.random is seeded before the page's own code runs: every browser builds the same "random" textures and
  // particle positions, so parallel browsers agree with each other and a render is reproducible run to run.
  await send('Page.addScriptToEvaluateOnNewDocument', { source: '(() => { let a = 0x9E3779B9; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()' });
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?capture=1${process.env.QS || ''}` });
  for (let i = 0; ; i++) {
    const st = await ev('window.OP ? (OP.bootError ? "ERR:" + OP.bootError : OP.ready) : false').catch(() => false);
    if (st === true) break;
    if (typeof st === 'string') throw new Error('boot failed: ' + st + '\n' + logs.join('\n'));
    if (i > 1200) { const stage = await ev('window.OP && OP.stage').catch(() => '?'); throw new Error(`boot timeout (page stuck at: ${stage || 'unknown'})\n` + logs.join('\n')); }   // pages set OP.stage as they boot
    await sleep(100);
  }
  const close = () => { try { ws.close(); } catch {} chrome.kill('SIGKILL'); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 300); };
  return { ev, logs, close };
}
const jpg = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
// OP.frame may return a promise (the Real Footage style loads a footage frame first), so the snippet awaits it
const FRAME = (t, q, label) => `(async () => { const d = await OP.frame(${t}, ${q}); ${label ? `const cv = document.getElementById('cv'), c = cv.getContext('2d'); c.setTransform(1,0,0,1,0,0); c.fillStyle = '#000'; c.fillRect(0, 0, 250, 86); c.fillStyle = '#fff'; c.font = '700 60px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('${(+t).toFixed(2)}', 14, 64); return cv.toDataURL('image/jpeg', ${q});` : 'return d;'} })()`;

// thumbnail title (9:16 or 16:9 canvas): up to 3 lines across the top third, auto-sized, white with one yellow "*word", heavy outline
const THUMB = `async (t, title, spec) => {
  await (OP.thumbFrame ? OP.thumbFrame(t, spec) : OP.draw(t, false)); const cv = document.getElementById('cv'), c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
  const CW = cv.width, CH = cv.height, maxW = CW - 120, top = CH > CW ? 150 : 50;   // OP.thumbFrame(t), if the page has one, draws the picture
  let size = CH > CW ? 170 : 160, lines;
  if (title) { const g = c.createLinearGradient(0, 0, 0, CH * 0.47); g.addColorStop(0, 'rgba(0,0,0,0.72)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, CW, CH * 0.47); }   // the dark band only backs a title
  const words = title.split(/\\s+/).filter(Boolean).map((w) => ({ txt: w.replace(/^\\*/, ''), hi: w.startsWith('*') }));
  for (; size > 70; size -= 6) {
    c.font = '900 ' + size + 'px Inter'; const sp = size * 0.25; lines = [[]]; let w = 0;
    for (const x of words) { const m = c.measureText(x.txt).width; if (w && w + sp + m > maxW) { lines.push([]); w = 0; } lines.at(-1).push(x); w += (w ? sp : 0) + m; }
    if (lines.length <= (CH > CW ? 3 : size > 110 ? 1 : 2)) break;   // wide: shrink to one line first, so the title stays clear of the host's head
  }
  c.textBaseline = 'middle'; c.lineJoin = 'round'; const sp = size * 0.25;
  lines.forEach((ln, i) => {
    const ws = ln.map((x) => c.measureText(x.txt).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (ln.length - 1); let x = CW / 2 - tw / 2; const y = top + size * 0.6 + i * size * 1.08;
    ln.forEach((w, k) => { c.lineWidth = size * 0.2; c.strokeStyle = '#0B0B0E'; c.strokeText(w.txt, x, y); c.fillStyle = w.hi ? '#FFD43B' : '#FFFFFF'; c.fillText(w.txt, x, y); x += ws[k] + sp; });
  });
  return cv.toDataURL('image/jpeg', 0.95);
}`;

// Parallel rendering is only correct when a frame does not depend on which frame was drawn before it. This probes
// that: one browser draws the middle of every shot in film order (each after its preceding frame, as a normal render
// would), a fresh browser draws the same frames in reverse order, and the images must match byte for byte.
async function orderProbe(P, port, dur) {
  let ts = (await P.ev('OP.shots()')).map((s) => (s.at + s.end) / 2).filter((t) => t < dur);
  if (ts.length > 60) { const k = Math.ceil(ts.length / 60); ts = ts.filter((_, i) => i % k === 0); }
  const B = await openPage(port), first = [], bad = [];
  for (const t of ts) { await P.ev(FRAME(Math.max(0, t - 1 / FPS), 0.5)); first.push(await P.ev(FRAME(t, 0.93))); }
  for (let i = ts.length - 1; i >= 0; i--) if (await B.ev(FRAME(ts[i], 0.93)) !== first[i]) bad.push(ts[i]);
  return { page: B, bad: bad.reverse() };
}

const srv = await serve(mode === 'preview' ? 8765 : 0), port = srv.address().port;
if (mode === 'preview') { console.log(`open http://127.0.0.1:${port}/  (Ctrl+C to stop)`); }
else {
  const P = await openPage(port);
  try {
    const dur = await P.ev('OP.duration()');
    if (mode === 'check') {
      console.log(`duration ${dur.toFixed(2)} s`);
      for (const s of await P.ev('OP.shots()')) console.log(`${s.id.padEnd(5)} ${s.at.toFixed(2).padStart(6)} → ${s.end.toFixed(2).padStart(6)}  (${(s.end - s.at).toFixed(2)} s)  ${s.note}`);
      console.log('captions:'); for (const c of await P.ev('OP.captions()')) console.log(`  ${c.s.toFixed(2).padStart(6)}–${c.e.toFixed(2).padEnd(6)} ${c.text}`);
      let bad = 0; for (let t = 0; t < dur; t += 0.25) { try { await P.ev(`OP.draw(${t})`); } catch (e) { bad++; console.log(`ERROR at ${t.toFixed(2)}: ${e.message.split('\n')[0]}`); } }
      if (P.logs.length) console.log(P.logs.join('\n'));
      // scripted 3D videos load only some library models: record which, so deliver.py credits those and not the whole library (2026-11-22)
      const used = await P.ev('window.__modelsUsed || null'); if (used) fs.writeFileSync('data/models-used.json', JSON.stringify(used) + '\n');
      console.log(bad || P.logs.length ? 'CHECK FAILED' : 'CHECK OK');
    } else if (mode === 'cues') {
      const cues = await P.ev('OP.cues()');
      fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
      fs.writeFileSync(path.join(ROOT, 'data/cues.json'), JSON.stringify({ duration: dur, cues }, null, 1));
      console.log(`data/cues.json: ${cues.length} cues, ${dur.toFixed(2)} s`);
    } else if (mode === 'frames') {
      const dir = path.resolve(ROOT, rest[0] || 'review/frames'); fs.mkdirSync(dir, { recursive: true });
      for (const t of (rest[1] || '0').split(',').map(Number)) { fs.writeFileSync(path.join(dir, `t${t.toFixed(2)}.jpg`), jpg(await P.ev(FRAME(t, 0.92)))); }
      console.log(dir);
    } else if (mode === 'sheet') {
      const out = path.resolve(ROOT, rest[0] || 'review/all.jpg'), step = +(rest[1] || 0.5), cols = +(rest[2] || 9);
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-sheet-')); let n = 0;
      for (let t = step / 2; t < dur; t += step) fs.writeFileSync(path.join(tmp, `f${String(n++).padStart(4, '0')}.jpg`), jpg(await P.ev(FRAME(t, 0.8, true))));
      const rows = Math.ceil(n / cols); fs.mkdirSync(path.dirname(out), { recursive: true });
      const [cw, ch] = await P.ev('[document.getElementById("cv").width, document.getElementById("cv").height]'), tile = cw > ch ? '384:216' : '216:384';   // 16:9 or 9:16 frames
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'f%04d.jpg'), '-vf', `scale=${tile},tile=${cols}x${rows}:padding=4:color=black`, '-frames:v', '1', '-q:v', '3', out]);
      fs.rmSync(tmp, { recursive: true, force: true });
      if (r.status) throw new Error('ffmpeg: ' + r.stderr); console.log(`${out} (${n} frames, every ${step} s)`);
    } else if (mode === 'video') {
      // JOBS browsers draw the frames at once, in blocks, when orderProbe shows frames don't depend on drawing order;
      // one encoder still receives every frame in order, so the file is byte-identical to a single-browser render.
      const out = path.resolve(ROOT, rest[0] || 'renders/video.mp4'); fs.mkdirSync(path.dirname(out), { recursive: true });
      const mix = path.join(ROOT, 'data/mix.wav'), hasMix = fs.existsSync(mix), a0 = rest[1] ? +rest[1] : 0, a1 = rest[2] ? Math.min(+rest[2], dur) : dur, n = Math.round((a1 - a0) * FPS);
      const draft = flags.has('--draft'), master = !!process.env.MASTER, q = draft ? 0.8 : master ? 0.98 : 0.93, BLOCK = 30, blocks = Math.ceil(n / BLOCK), pages = [P]; let jobs = Math.max(1, Math.min(JOBS, blocks));
      if (jobs > 1) {
        const probe = await orderProbe(P, port, dur);
        if (probe.bad.length) { probe.page.close(); jobs = 1; pages[0] = await openPage(port);   // a fresh browser: the probe left its drawing state in P
          console.log(`frames depend on drawing order (at ${probe.bad.slice(0, 5).map((t) => t.toFixed(2)).join(', ')} s${probe.bad.length > 5 ? ', …' : ''}): rendering with 1 browser`); }
        else pages.push(probe.page);
      }
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
        ...(hasMix ? ['-ss', String(a0), '-t', String(a1 - a0), '-i', mix] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']), '-map', '0:v', '-map', '1:a',
        '-c:v', 'libx264', '-preset', draft ? 'ultrafast' : master ? 'slow' : 'veryfast', '-crf', draft ? '28' : master ? '14' : '18', '-pix_fmt', 'yuv420p',
        // 256k: ffmpeg's native AAC encoder at 192k put a +5 dB click on one voice transient (true peak +2.3 dBTP from a -1 dBTP mix,
        // Black Friday Short, 2026-11-29); at 256k the same mix encodes at -1.0 dBTP. qa_render.py checks the true peak.
        '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
      const ready = new Map(), t0 = Date.now(); let next = 0, written = 0, done = 0, chain = Promise.resolve();
      const flush = () => (chain = chain.then(async () => {                      // write finished blocks to the encoder, in order
        for (; ready.has(written); written++) { for (const b of ready.get(written)) if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r)); ready.delete(written); }
      }));
      try {
        while (pages.length < jobs) pages.push(await openPage(port));
        await Promise.all(pages.map(async (pg, k) => {
          for (let b = next++; b < blocks; b = next++) {
            while (b - written > jobs * 3) await sleep(5);                       // don't run far ahead of the encoder (bounds memory)
            let frames;
            for (let tries = 0; ; tries++) {
              try { frames = []; for (let i = b * BLOCK; i < Math.min(n, (b + 1) * BLOCK); i++) frames.push(jpg(await pages[k].ev(FRAME(a0 + i / FPS, q)))); break; }
              catch (e) {   // a browser whose GPU context was lost (film3d.js throws rather than draw a blank picture): frames are pure functions of time, so a fresh browser redraws the block exactly
                if (!/context lost/i.test(e.message) || tries >= 2) throw e;
                console.log(`\nblock at ${(a0 + (b * BLOCK) / FPS).toFixed(2)} s: ${e.message.split('\n')[0]}; redrawing in a fresh browser`);
                if (pages[k] !== P) pages[k].close(); pages[k] = await openPage(port);
              }
            }
            ready.set(b, frames); await flush(); done += frames.length; process.stdout.write(`\r${done}/${n} frames`);
          }
        }));
        await flush();
      } catch (e) { ff.stdin.destroy(); ff.kill('SIGKILL'); fs.rmSync(out, { force: true }); throw e; }   // a failed render leaves no half-written film behind
      finally { pages.filter((pg) => pg !== P).forEach((pg) => pg.close()); }
      ff.stdin.end(); await new Promise((r) => ff.on('close', r));
      console.log(`\r${out} (${n} frames, ${jobs} browser${jobs > 1 ? 's' : ''}, ${hasMix ? 'with data/mix.wav' : 'SILENT: no data/mix.wav'}, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    } else if (mode === 'thumb') {
      const out = path.resolve(ROOT, rest[0] || 'renders/thumb.jpg'), t = +(rest[1] || 0), title = rest[2] || '';
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, jpg(await P.ev(`(${THUMB})(${t}, ${JSON.stringify(title)})`)));
      console.log(out);
    } else if (mode === 'thumbs') {   // the thumbnail and its variants: YouTube's Test & compare needs real alternatives (2026-11-23)
      const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'script.json'), 'utf8')), name = path.basename(ROOT);
      const list = rest[0] ? JSON.parse(fs.readFileSync(path.resolve(ROOT, rest[0]), 'utf8'))
        : [{ ...(S.thumb || {}), file: `renders/${name}.thumb.jpg` }, ...(S.thumb_variants || []).map((v, k) => ({ file: `renders/${name}.thumb-${k + 2}.jpg`, ...v }))];
      for (const spec of list) {
        if (!spec.file) throw new Error('thumbs: every spec in the file needs a "file"');
        const out = path.resolve(ROOT, spec.file); fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, jpg(await P.ev(`(${THUMB})(${+(spec.t ?? 2)}, ${JSON.stringify(spec.title || '')}, ${JSON.stringify(spec)})`)));   // a frame thumbnail keeps its "title" on rebuilds (2026-11-27) console.log(`${out}  (${spec.layout || 'frame'})`);
      }
      if (P.logs.length) throw new Error(P.logs.join('\n'));
    } else if (mode === 'probe') {   // the same test the video mode runs, reported per shot so the stateful code can be found
      const probe = await orderProbe(P, port, dur), shots = await P.ev('OP.shots()'); probe.page.close();
      for (const t of probe.bad) console.log(`order-dependent at ${t.toFixed(2)} s: shot ${shots.find((s) => t >= s.at && t < s.end)?.id}`);
      console.log(probe.bad.length ? `PROBE FAILED: ${probe.bad.length} frames depend on drawing order` : 'PROBE OK: frames do not depend on drawing order');
    } else console.log('modes: check · cues · sheet · frames · video · thumb · thumbs · probe · preview');
  } finally { P.close(); srv.close(); }
}
