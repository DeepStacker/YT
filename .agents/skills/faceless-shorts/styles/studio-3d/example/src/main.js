// Studio 3D (2026-11-21): professional product-render 3D for the channel, replacing the dark, abstract Night File look
// the owner rejected. Physically based materials lit by a studio environment, soft shadows, gentle bloom, a light lens
// blur, filmic tone curve, a light unsharp mask. This page is the engine: src/shots.js builds the shots (the default is
// the scripted builder: each script.json line's "scene3d" spec becomes a 3D shot, see src/core/scenes3d.js; a video
// folder can replace src/shots.js, as references/short-maps-traffic does). draw(t) is a pure function of film time, so frames
// render in parallel. 16:9, or 9:16 with script.json "format": "short"; ?out=2 renders a 4K file (YouTube streams 4K at a far higher bitrate), ?res supersamples.
import { makeEngine, RES } from './core/film3d.js';
import { mark, linkBadge, endCard } from './core/brand.js';
import { setCtx, C } from './core/lib.js';
import { T, loadTiming, tr } from './core/timing.js';
import { buildCaptions, drawCaption, captionList, CAP } from './core/captions.js';
import { buildShots } from './shots.js';
import { setFrame } from './core/stage.js';
import { isThumbLayout, prepareThumb, drawThumb, THUMB_LAYOUTS } from './core/thumbs.js';
import { loadAI, withAI, aiTag } from './core/aiclip.js';
import { drawDecoder, decoderFrame, DEC } from './core/decoder.js';
import { hostStyle, useHost, realHost, loadPresenter, HOST_MODELS } from './core/presenter3d.js';

const URLQ = new URLSearchParams(location.search), OUT = +(URLQ.get('out') || 1);
// look trials without editing a video: ?look=ao:0.8,tone:agx overrides every shot's look; ?env=hdri-city-day relights every shot
const LOOK = Object.fromEntries((URLQ.get('look') || '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split(':'); return [k, isNaN(+v) ? v : +v]; }));
let W = 1920, H = 1080; const cv = document.getElementById('cv'), GL = document.getElementById('gl'), ctx = cv.getContext('2d');
setCtx(ctx);   // the shared 2D helpers (captions, brand mark) draw on the frame canvas
const OP = (window.OP = { ready: false });
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
let SCRIPT = null, SHOTS = [], E = null, scripted = false, decoder = false, fadeIn = true, fadeOut = true;

function chrome(t) {   // long videos: the current chapter (yellow for a moment when it starts) and a progress bar
  const ch = SCRIPT.chapters || []; if (!ch.length || !scripted) return;
  let ln = T.lines.length - 1; while (ln > 0 && T.lines[ln].start - 0.08 > t) ln--;
  const cur = ch.reduce((a, c, k) => (c.line <= ln ? k : a), 0), since = t - (T.lines[ch[cur].line]?.start ?? 0);
  const label = `${cur + 1}/${ch.length}  ${tr(ch[cur].title).toUpperCase()}`, hi = since < 2.1;
  ctx.save(); ctx.translate(40, 40); ctx.font = '900 30px Inter'; ctx.textBaseline = 'middle';
  const w = Math.min(620, ctx.measureText(label).width + 48); ctx.beginPath(); ctx.roundRect(0, 0, w, 54, 27); ctx.fillStyle = hi ? C.yellow : 'rgba(8,10,14,0.7)'; ctx.fill();
  ctx.fillStyle = hi ? C.ink : '#FFFFFF'; ctx.fillText(label, 24, 29, w - 48); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(0, H - 8, W, 8); ctx.fillStyle = C.yellow; ctx.fillRect(0, H - 8, W * clamp(t / T.dur), 8);
}
function watermark() {   // the channel mark on every frame, as in the 2D videos
  ctx.save(); ctx.globalAlpha = 0.62; ctx.font = '900 26px Inter'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6; const w = ctx.measureText('PEEL THE STACK').width; mark(W - 40 - w - 30, 64, 17); ctx.fillText('PEEL THE STACK', W - 40, 66); ctx.restore();
}

function draw(t, captions = true) {
  t = clamp(t, 0, OP.duration() - 1e-4);
  let i = SHOTS.length - 1; while (i > 0 && SHOTS[i].at > t) i--;
  const sh = SHOTS[i], end = i < SHOTS.length - 1 ? SHOTS[i + 1].at : OP.duration(), lt = t - sh.at, d = end - sh.at;
  const look = Object.assign(sh.update(lt, t, d), LOOK);
  if (sh.dip !== false) look.exposure = (look.exposure ?? 1) * (0.55 + 0.45 * clamp(Math.min(lt, end - t) / 0.18));   // a short exposure dip at each cut; dip: false for a shot that continues the last one's camera (one-world Shorts)
  look.t = t; look.sharpen ??= 0.45; look.grain ??= 0.008;   // crisp edges; grain smears once YouTube compresses it
  E.render(sh.scene, sh.cam, look);
  if (decoder) {   // a 9:16 frame around a 16:9 window (core/decoder.js)
    ctx.reset(); ctx.scale(OUT, OUT);
    drawDecoder({ t, gl: GL, overlay: sh.overlay && ((c) => sh.overlay(c, lt, d, t)), ai: sh.ai, aiTag, captions: captions && scripted, drawCaption, linkBadge, script: SCRIPT });
  } else {
    ctx.reset(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(GL, 0, 0, W * OUT, H * OUT); ctx.scale(OUT, OUT);
    if (sh.overlay) { ctx.save(); sh.overlay(ctx, lt, d, t); ctx.restore(); ctx.letterSpacing = '0px'; ctx.globalAlpha = 1; }   // labels and numbers, 2D over the 3D picture
    if (sh.ai) aiTag(ctx, W - 40, 116, 'right', W > H ? 28 : 30);   // an AI clip, plate or still is always labelled, under the watermark (the Dark Files' tag position)
    if (captions) {
      chrome(t); watermark(); linkBadge(t, W > H ? 290 : W / 2, W > H ? H - 75 : 250); if (H > W) endCard(t, W / 2, 560);   // below the scenes' top labels, above the captions
      if (scripted) { ctx.save(); ctx.translate(W / 2 - 540, 0); drawCaption(t); ctx.restore(); }   // CAP coordinates are 1080 wide: centre them on the frame
    }
  }
  // a Short opens on its hook, not on black; a looping Short cuts straight back into line 0 (as inside-out, 2026-11-28)
  const fade = Math.min(fadeIn ? clamp(t / 0.3) : 1, fadeOut ? clamp((OP.duration() - t) / 0.4) : 1); if (fade < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - fade})`; ctx.fillRect(0, 0, W, H); }
}

(async () => {
  try {
    OP.stage = 'fonts'; await Promise.all([...document.fonts].map((f) => f.load()));
    SCRIPT = await (await fetch('script.json', { cache: 'no-store' })).json();
    scripted = Array.isArray(SCRIPT.lines) && SCRIPT.lines.length > 0; const short = SCRIPT.format === 'short'; decoder = SCRIPT.layout === 'decoder';
    fadeIn = !short; fadeOut = !(short && scripted && SCRIPT.lines.some((l) => l.loop));
    if (decoder && !short) throw new Error('"layout": "decoder" is a 9:16 Short layout: set "format": "short" too');
    if (short) { W = 1080; H = 1920; } cv.width = W * OUT; cv.height = H * OUT;
    const [sw, sh] = decoder ? decoderFrame(SCRIPT) : [W, H]; setFrame(sw, sh); GL.width = sw * OUT * RES; GL.height = sh * OUT * RES;   // the decoder's scenes render landscape (4:3 by default, or 16:9 like a long video)
    OP.stage = 'timing and captions'; if (scripted) { await loadTiming(); Object.assign(CAP, decoder ? { y: DEC.capY, size: 84, maxW: 640 } : short ? { y: 1430, size: 112, maxW: 940 } : { y: 975, size: 76, maxW: 1500, oneLine: true }); buildCaptions(SCRIPT); }   // wide: one line, low, clear of the picture's centre; Shorts: smaller than the 2D styles' 150 px, so the detailed picture shows
    OP.stage = 'renderer'; E = makeEngine(GL, { w: GL.width, h: GL.height });
    OP.stage = 'AI illustrations'; await loadAI(SCRIPT);   // scripts/aiclip.py: manifest checked, first frames decoded (before any scene is built)
    OP.stage = 'shots'; SHOTS = await buildShots(SCRIPT, E);
    useHost(hostStyle(SCRIPT));
    if (decoder && scripted && realHost() && SCRIPT.lines.some((l) => l.host !== 'none')) {   // the decoder's presenter (core/presenter3d.js): his own small WebGL canvas
      OP.stage = 'presenter'; await loadPresenter(); window.__modelsUsed = [...(window.__modelsUsed || []), ...HOST_MODELS];
    }
    SHOTS.sort((a, b) => a.at - b.at);
    if (URLQ.get('env')) { const env = await E.environment(URLQ.get('env')); for (const s of SHOTS) { s.scene.environment = env; if (URLQ.get('bg')) s.scene.background = env; } }   // &bg=1: the photographed sky as the background too
    OP.script = SCRIPT; OP.duration = () => (scripted ? T.dur : SCRIPT.duration || 10);
    OP.draw = draw;
    OP.frame = async (t, q = 0.92) => { await withAI(() => draw(t)); return cv.toDataURL('image/jpeg', q); };   // withAI: a frame showing an AI clip or plate waits for its exact frame
    // the thumbnail: a plain frame at t, or one of the shared layouts (core/thumbs.js) when the spec names one, with this
    // video's 3D frames saved as pictures ("image") and its Commons photos ("photo"). Before 2026-11-23 this engine ignored
    // "thumb", so 3D videos' thumbnails were drawn in a scratch 2D project.
    OP.thumbFrame = async (t, spec = SCRIPT.thumb) => {
      if (!spec?.layout) return withAI(() => draw(t, false));
      if (!isThumbLayout(spec.layout)) throw new Error(`thumb layout "${spec.layout}": studio-3d draws the shared layouts only (${THUMB_LAYOUTS.join(', ')})`);
      await prepareThumb(spec); drawThumb(spec);
    };
    OP.shots = () => SHOTS.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +(i < SHOTS.length - 1 ? SHOTS[i + 1].at : OP.duration()).toFixed(3), note: s.note || '' }));
    OP.captions = () => (scripted ? captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') })) : []);
    OP.cues = () => {   // a whoosh at every cut, plus each shot's own sounds (tools/mix.py); shot cue times are relative to the shot
      const c = SHOTS.slice(1).filter((s) => s.whoosh !== false).map((s) => ({ t: Math.max(0, s.at - 0.2), type: 'whoosh', gain: 0.7 }));   // whoosh: false where the sound design is the shot's own
      for (const s of SHOTS) for (const x of (s.cues || [])) c.push({ ...x, t: +(s.at + x.t).toFixed(3) });
      return c.filter((x) => x.t >= 0 && x.t < OP.duration()).sort((a, b) => a.t - b.t);
    };
    OP.ready = true;
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
