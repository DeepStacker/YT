// DARK FILE 04: A JOB INTERVIEW COST BINANCE $6 BILLION (29 Oct 2026, per Binance's report and Bloomberg): the shot list.
// The fake recruiters are the subject (red); the engineer stays a dim silhouette. Chat and call are labelled reconstructions.
// The last line ("...one friendly message.") ends on the opening frame, so a replay loops without a seam.
import * as THREE from 'three';
import { ctx, setCtx, clamp, lerp, seg, eo, eio, eob, rr } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import { Human } from './core/human.js';
import * as SETS from './core/sets3d.js';
import * as K from './core/kit.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lerpV = (a, b, k) => a.clone().lerp(b, k);
const NIGHT = { exposure: 1.25, bloom: 0.85, bloomThreshold: 0.55, vignette: 0.6, grain: 0.05, warm: 0 };
const GREY = '#6A6458', MONO = 'FreeMono', SANS = 'Inter';
const HEAD = { title: 'Job site · messages', sub: 'reconstruction, not the real messages' };
const TILES = [{ name: 'Project director', fake: true }, { name: 'Chief executive', fake: true }, { name: 'Engineer', fake: false }];

/** a download card: file name, progress bar, then a red MALWARE verdict (p 0..1 download, bad 0..1 verdict) */
function download(p, bad) {
  const k = eo(clamp(p * 4)); if (k <= 0) return;
  ctx.save(); ctx.translate(540, lerp(1000, 780, k)); ctx.globalAlpha = k;
  rr(-430, -200, 860, 400, 26); ctx.fillStyle = '#EDEAE4'; ctx.fill();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `800 30px ${SANS}`; ctx.fillStyle = '#6B6F78'; ctx.fillText('DOWNLOAD · CODING TEST', -380, -140);
  ctx.font = `700 54px ${MONO}`; ctx.fillStyle = '#14161B'; ctx.fillText('coding_test.zip', -380, -60);
  rr(-380, 20, 760, 34, 17); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fill();
  rr(-380, 20, 760 * clamp(p), 34, 17); ctx.fillStyle = bad > 0 ? P_RED : '#2E8B57'; ctx.fill();
  if (bad > 0) { ctx.save(); ctx.translate(120, 120); ctx.rotate(-0.12); const s = lerp(1.6, 1, eo(clamp(bad))); ctx.scale(s, s); ctx.globalAlpha = k * clamp(bad * 2);
    rr(-190, -45, 380, 90, 10); ctx.strokeStyle = P_RED; ctx.lineWidth = 9; ctx.stroke(); ctx.font = `700 66px ${MONO}`; ctx.fillStyle = P_RED; ctx.textAlign = 'center'; ctx.fillText('MALWARE', 0, 4); ctx.restore(); }
  ctx.restore();
}
const P_RED = '#E4322B';
/** the money leaving: a running dollar total under a clock */
function drain(k, hh, mm) {
  K.clock(540, 560, 1.15, hh, mm);
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 20;
  ctx.font = `800 108px ${SANS}`; ctx.fillStyle = P_RED; ctx.fillText('$' + Math.round(6.3e9 * k).toLocaleString('en-US'), 540, 900);
  ctx.font = `700 44px ${MONO}`; ctx.fillStyle = K.P.cream; ctx.fillText('OCT 29, 2026 · LEAVING BINANCE', 540, 1010); ctx.restore();
}

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.1);
  const cam = camera(34);
  const D = SETS.deskNight();
  const CW = SETS.caseWall([0, 1, 2].map((k) => { const c = document.createElement('canvas'); c.width = 360; c.height = 420; const g = c.getContext('2d'), prev = ctx; setCtx(g); g.fillStyle = '#D8CFBA'; g.fillRect(0, 0, 360, 420); g.save(); g.translate(180, 210); g.scale(1.5, 1.5); K.polaroid(0, 0, 1, 0, ['glow', 'glow', 'dark'][k]); g.restore(); setCtx(prev); return c; }));
  const eng = new Human({ face: false }); const wm = SETS.witnessMat(); wm.uniforms.uRim.value.multiplyScalar(0.55); eng.setAllMaterial(wm); D.scene.add(eng.group);   // a dim rim: a person in the dark, not a glowing mannequin
  const seat = (lean = 0, head = [8, 0, 0]) => { eng.group.visible = true; eng.group.position.set(0, 0, -1.22); eng.group.rotation.set(0, Math.PI, 0); eng.hips.position.y = 0.66;
    eng.pose({ hipL: [88, 0, 4], hipR: [88, 0, 4], knL: 88, knR: 88, spine: [10 + lean, 0, 0], head, shL: [55, 0, 10], shR: [55, 0, 10], elL: 50, elR: 50 }); };
  const render = (scene, focusP, extra = {}) => { if (cam.fov !== (extra.fov || 34)) { cam.fov = extra.fov || 34; cam.updateProjectionMatrix(); } E.render(scene, cam, { ...NIGHT, focus: cam.position.distanceTo(focusP), aperture: 0.0012, ...extra }); };
  const hand = (t) => V3(Math.sin(t * 0.9) * 0.008 + Math.sin(t * 2.3) * 0.003, Math.sin(t * 1.3) * 0.006, 0);
  const LAPTOP = V3(0, 0.95, -2.17);
  const desk = (t, o, from, to, k, look = LAPTOP, extra = {}) => { D.update(t, o); cam.position.copy(lerpV(from, to, k).add(hand(t))); cam.lookAt(look); render(D.scene, look, extra); };
  const blurDesk = (t, k) => { seat(); desk(t, { glow: 1 + 0.15 * Math.sin(t * 3) }, V3(0.5, 1.35, -0.5), V3(0.42, 1.3, -0.8), k, LAPTOP, { aperture: 0.012, maxblur: 0.016, exposure: 0.95 }); };
  const wide = (t, k) => { seat(0, [6 + 4 * Math.sin(t * 1.3), 0, 0]); desk(t, { glow: 1 }, V3(2.4, 1.6, 0.9), V3(2.0, 1.5, 0.5), k, V3(0, 0.9, -2.15), { fov: 40, aperture: 0.012, maxblur: 0.016 }); };
  const caseWallShot = (lt, d, t) => { cam.position.copy(lerpV(V3(0.4, 0.3, 9.5), V3(0.2, 0.2, 7.2), eio(lt / d)).add(hand(t))); cam.lookAt(0, 0.2, 0); render(CW.scene, V3(0, 0.2, 0), { bloom: 0.4 }); };

  const HELLO = "Hi! We're building something big. Would you be open to a project role with us?";
  const CHAT = [
    { who: 'b', text: HELLO, at: Wd('message', 1) },
    { who: 'u', text: 'Sounds interesting. Tell me more!', at: L(2) + 0.3 },
    { who: 'b', text: 'Great. Our CEO would like to meet you on a call.', at: Wd('hire', 2) + 0.2 },
  ];

  // 0 · hook: the first friendly message streams in (the loop lands here)
  add({ id: 'S00', at: 0, note: 'blurred desk; the recruiter message streams in', draw(lt, d, t, blit) {
    blurDesk(t, eio(lt / d)); blit(); K.chatApp([{ who: 'b', text: HELLO, at: 0.3 }], lt, 1290, 0.09, 50, HEAD);
  } });
  cue(0.05, 'slide', { dur: 2.4, gain: 0.3 });

  // 1 · October 2026: an engineer gets a message (wide, soft)
  { const st = cut(1);
    add({ id: 'S01', at: st, note: 'wide desk; date types on', draw(lt, d, t, blit) {
      wide(t, eio(lt / d)); blit(); K.dateStamp('OCT 2026', 'A BINANCE ENGINEER', clamp(lt / 1.4), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 2 · the "project director" wants to hire them (the chat continues)
  { const st = cut(2);
    add({ id: 'S02', at: st, note: 'side close-up; the chat continues', draw(lt, d, t, blit) {
      seat(); desk(t, { glow: 1.2 }, V3(1.05, 1.25, -1.2), V3(0.7, 1.12, -1.55), eio(lt / d), LAPTOP, { fov: 40, exposure: 1.3 }); blit();
      K.chatApp(CHAT, t, 1290, 0.09, 46, HEAD);
    } });
    cue(st + 0.3, 'pop', { gain: 0.4 }); }

  // 3-4 · the interview call; then: none of them were real
  { const st = cut(3);
    add({ id: 'S03', at: st, note: 'the interview call fills in', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d)); blit(); const k = eo(seg(lt, 0.1, 0.5)); ctx.save(); ctx.globalAlpha = k; K.videoCall({ t, tiles: TILES }); ctx.restore();
    } });
    cue(st + 0.1, 'pop', { gain: 0.5 }); }
  { const st = cut(4), rl = Wd('who', 4) - st;
    add({ id: 'S04', at: st, note: 'the call glitches; FAKE stamps', draw(lt, d, t, blit) {
      blurDesk(t, 0.6); blit(); K.videoCall({ t, tiles: TILES, glitch: seg(lt, 0, rl) * (1 - seg(lt, d - 0.4, d)), tag: seg(lt, rl, rl + 0.35) });
    } });
    cue(st + rl, 'slam', { gain: 0.6 }); }

  // 5 · the coding test: a download that carries malware
  { const st = cut(5), mw = Wd('malware', 5) - st;
    add({ id: 'S05', at: st, note: 'download card fills, then MALWARE', draw(lt, d, t, blit) {
      blurDesk(t, 0.5); blit(); download(seg(lt, 0.1, mw - 0.1), seg(lt, mw - 0.1, mw + 0.3));
    } });
    cue(st + 0.1, 'slide', { dur: mw - 0.2, gain: 0.4 }); cue(st + mw, 'slam', { gain: 0.6 }); }

  // 6 · would you have opened that file? (wide)
  { const st = cut(6);
    add({ id: 'S06', at: st, note: 'wide desk, soft focus', draw(lt, d, t, blit) { wide(t, eio(lt / d)); blit(); } });
    cue(st, 'whoosh', { gain: 0.4 }); }

  // 7 · Oct 29: under four hours, about $6 billion out
  { const st = cut(7);
    add({ id: 'S07', at: st, note: 'clock runs 8:05 to 11:56 PM UTC; the total climbs', draw(lt, d, t, blit) {
      caseWallShot(lt, d, t); blit(); const k = eio(seg(lt, 0.2, d - 0.3)); const mins = 20 * 60 + 5 + k * 231; drain(k, Math.floor(mins / 60), mins % 60);
    } });
    for (let i = 0; i < 8; i++) cue(st + 0.2 + i * 0.4, 'tock', { gain: 0.25 }); }

  // 8 · one single move: about $2.5 billion, for about $15
  { const st = cut(8), fc = Wd('fifteen', 8) - st;
    add({ id: 'S08', at: st, note: 'paper card: ONE MOVE / $2.5 BILLION / cost ~$15', draw(lt, d, t, blit) {
      blurDesk(t, 0.4); blit();
      const rows = [['ONE SINGLE MOVE', 40, GREY, 90], ['~$2.5 BILLION', 92, K.P.redDeep, 220]]; if (lt > fc - 0.2) rows.push(['cost to them: ~$15', 50, K.P.ink, 320]);
      K.paper(540, 780, 880, 400, -0.02, rows, eob(clamp(lt / 0.35)));
    } });
    cue(st, 'pop', { gain: 0.4 }); cue(st + fc - 0.2, 'thud', { gain: 0.5 }); }

  // 9 · Binance blamed North Korea; North Korea denies it
  { const st = cut(9);
    add({ id: 'S09', at: st, note: 'case wall; the claim and the denial type on', draw(lt, d, t, blit) {
      caseWallShot(lt, d, t); blit(); K.dateStamp('BINANCE BLAMES', 'NORTH KOREA. IT DENIES IT.', clamp(lt / 1.6), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 10 · customers won't pay, Binance says
  { const st = cut(10);
    add({ id: 'S10', at: st, note: 'paper card: customers will not pay', draw(lt, d, t, blit) {
      blurDesk(t, 0.5); blit(); K.paper(540, 780, 860, 340, 0.02, [['BINANCE SAYS', 40, GREY, 90], ["customers won't pay", 62, K.P.ink, 190], ['for the loss', 62, K.P.ink, 270]], eob(clamp(lt / 0.35)));
    } });
    cue(st, 'pop', { gain: 0.4 }); }

  // 11 · a dream job finds you? careful what you download (the empty chair, the screen still on)
  { const st = cut(11);
    add({ id: 'S11', at: st, note: 'empty chair, screen glowing alone, slow push', draw(lt, d, t, blit) {
      eng.group.visible = false; desk(t, { glow: 1.2 + 0.15 * Math.sin(t * 2) }, V3(1.3, 1.6, 0.4), V3(0.9, 1.45, -0.2), eio(lt / d), V3(0, 0.8, -1.9), { fov: 40, exposure: 1.15 }); blit();
    } });
    cue(st, 'slide', { dur: 3, gain: 0.4 }); }

  // 12 · Dark File 04 is stamped; subscribe for File 05
  { const st = cut(12), four = Wd('four', 12) - st, sub = Wd('subscribe', 12) - st;
    add({ id: 'S12', at: st, note: 'case file slams, FILE 04 stamp, subscribe line types', draw(lt, d, t, blit) {
      cam.position.set(0.1, 0.1, 6.5); cam.lookAt(0, 0.1, 0); render(CW.scene, V3(0, 0, 0), { bloom: 0.4, aperture: 0.01, maxblur: 0.014, exposure: 0.9 }); blit();
      K.caseFile(540, lerp(1500, 900, eob(seg(lt, 0, 0.45))), 1.3, 'DARK FILE 04 · BINANCE', lt > four ? seg(lt, four, four + 0.25) : 0, -0.04, 'FILE 04');
      K.dateStamp('SUBSCRIBE', 'FILE 05 IS NEXT', lt > sub ? seg(lt, sub, sub + 1.0) : 0, 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.6 }); cue(st + 0.4, 'thud', { gain: 0.5 }); cue(st + four, 'slam'); }

  // 13 · "And it all began with one friendly message.": the opening framing, the message about to arrive
  { const st = cut(13);
    add({ id: 'S13', at: st, note: 'loop shot: same framing as S00, typing dots', draw(lt, d, t, blit) {
      blurDesk(t, 0); blit(); K.chatApp([{ who: 'b', text: HELLO, at: 0, dots: true }], t, 1290, 0.09, 50, HEAD);
    } });
    cue(st, 'slide', { dur: 1.2, gain: 0.3 }); }

  return { shots: S, cues: CUES };
}
