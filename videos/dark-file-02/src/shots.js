// DARK FILE 02: EVERY FACE ON THIS VIDEO CALL WAS FAKE (Arup, Hong Kong, Jan 2024): the shot list.
// The deepfakes are the subject, so they glow red inside an unbranded video-call grid; the worker stays blurred or
// seen from behind. The last line ("Remember...") ends on the opening frame, so a replay loops without a seam.
import * as THREE from 'three';
import { ctx, setCtx, clamp, lerp, seg, eo, eio, eob, rr } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import { Human } from './core/human.js';
import * as SETS from './core/sets3d.js';
import * as K from './core/kit.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lerpV = (a, b, k) => a.clone().lerp(b, k);
const NIGHT = { exposure: 1.25, bloom: 0.85, bloomThreshold: 0.55, vignette: 0.6, grain: 0.05, warm: 0 };
const MONO = 'FreeMono', SANS = 'Inter';

/** an email card, typed on */
function email(p) {
  if (p <= 0) return; const k = eo(clamp(p * 3)); ctx.save(); ctx.translate(540, lerp(1000, 760, k)); ctx.globalAlpha = k;
  rr(-460, -240, 920, 480, 26); ctx.fillStyle = '#EDEAE4'; ctx.fill();
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = `800 30px ${SANS}`; ctx.fillStyle = '#6B6F78'; ctx.fillText('FROM', -410, -190); ctx.fillText('SUBJECT', -410, -80);
  ctx.font = `800 40px ${SANS}`; ctx.fillStyle = '#14161B'; ctx.fillText('Finance chief, London', -410, -150);
  const subj = 'Secret transaction', n = Math.floor(subj.length * clamp((p - 0.2) * 2)); ctx.fillStyle = K.P.redDeep; ctx.fillText(subj.slice(0, n), -410, -40);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 3; i++) ctx.fillRect(-410, 60 + i * 50, 780 - i * 160, 22);
  ctx.restore();
}
/** the transfer list: n of 15 rows sent, with a running total in Hong Kong dollars */
function transfers(n, total) {
  ctx.save(); rr(80, 300, 920, 1000, 30); ctx.fillStyle = 'rgba(236,233,227,0.97)'; ctx.fill();
  ctx.font = `800 34px ${SANS}`; ctx.fillStyle = '#6B6F78'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('OUTGOING TRANSFERS', 130, 360);
  ctx.font = `800 84px ${SANS}`; ctx.fillStyle = K.P.redDeep; ctx.fillText('HK$ ' + Math.round(total).toLocaleString('en-US'), 130, 450);
  for (let i = 0; i < Math.min(15, n); i++) { const y = 540 + i * 48; ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(130, y - 18, 820, 36);
    ctx.font = `700 30px ${MONO}`; ctx.fillStyle = '#1A1C22'; ctx.fillText(`#${String(i + 1).padStart(2, '0')}  to account ${'ABCDE'[i % 5]}`, 150, y); ctx.fillStyle = '#2E8B57'; ctx.textAlign = 'right'; ctx.fillText('SENT', 930, y); ctx.textAlign = 'left'; }
  ctx.restore();
}

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.1);
  const cam = camera(34);
  const D = SETS.deskNight();
  const CW = SETS.caseWall([0, 1, 2].map((k) => { const c = document.createElement('canvas'); c.width = 360; c.height = 420; const g = c.getContext('2d'), prev = ctx; setCtx(g); g.fillStyle = '#D8CFBA'; g.fillRect(0, 0, 360, 420); g.save(); g.translate(180, 210); g.scale(1.5, 1.5); K.polaroid(0, 0, 1, 0, ['glow', 'glow', 'dark'][k]); g.restore(); setCtx(prev); return c; }));
  const worker = new Human({ face: false }); const wm = SETS.witnessMat(); wm.uniforms.uRim.value.multiplyScalar(0.55); worker.setAllMaterial(wm); D.scene.add(worker.group);   // a dim rim: a person in the dark, not a glowing mannequin
  const seat = (lean = 0, head = [8, 0, 0]) => { worker.group.visible = true; worker.group.position.set(0, 0, -1.22); worker.group.rotation.set(0, Math.PI, 0); worker.hips.position.y = 0.66;
    worker.pose({ hipL: [88, 0, 4], hipR: [88, 0, 4], knL: 88, knR: 88, spine: [10 + lean, 0, 0], head, shL: [55, 0, 10], shR: [55, 0, 10], elL: 50, elR: 50 }); };
  const render = (scene, focusP, extra = {}) => { if (cam.fov !== (extra.fov || 34)) { cam.fov = extra.fov || 34; cam.updateProjectionMatrix(); } E.render(scene, cam, { ...NIGHT, focus: cam.position.distanceTo(focusP), aperture: 0.0012, ...extra }); };
  const hand = (t) => V3(Math.sin(t * 0.9) * 0.008 + Math.sin(t * 2.3) * 0.003, Math.sin(t * 1.3) * 0.006, 0);
  const LAPTOP = V3(0, 0.95, -2.17);
  const desk = (t, o, from, to, k, look = LAPTOP, extra = {}) => { D.update(t, o); cam.position.copy(lerpV(from, to, k).add(hand(t))); cam.lookAt(look); render(D.scene, look, extra); };
  const blurDesk = (t, k) => { seat(); desk(t, { glow: 1 + 0.15 * Math.sin(t * 3) }, V3(0.5, 1.35, -0.5), V3(0.42, 1.3, -0.8), k, LAPTOP, { aperture: 0.012, maxblur: 0.016, exposure: 0.95 }); };
  const caseWallShot = (lt, d, t) => { cam.position.copy(lerpV(V3(0.4, 0.3, 9.5), V3(0.2, 0.2, 7.2), eio(lt / d)).add(hand(t))); cam.lookAt(0, 0.2, 0); render(CW.scene, V3(0, 0.2, 0), { bloom: 0.4 }); };

  // 0 · hook: the call; on "fake" the fakes glitch and get stamped (the loop lands on this frame)
  { const fk = Wd('fake', 0);
    add({ id: 'S00', at: 0, note: 'video call over the blurred desk; FAKE stamps on "fake"', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d)); blit(); K.videoCall({ t, glitch: seg(lt, fk - 0.3, fk) * (1 - seg(lt, fk + 0.6, fk + 1)), tag: seg(lt, fk, fk + 0.35) });
    } });
    cue(fk, 'slam', { gain: 0.6 }); }

  // 1 · he sent them $25 million: the total slams in
  { const st = cut(1), m = Wd('million', 1) - st;
    add({ id: 'S01', at: st, note: 'transfer list, total jumps to HK$200M', draw(lt, d, t, blit) {
      blurDesk(t, 0.5); blit(); const k = eo(seg(lt, 0.1, m)); transfers(Math.ceil(15 * k), 200e6 * k);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + m, 'thud', { gain: 0.6 }); }

  // 2 · January 2024, Hong Kong: wide, the worker alone at the red screen
  { const st = cut(2);
    add({ id: 'S02', at: st, note: 'wide side view from the dark; date types on', draw(lt, d, t, blit) {
      seat(0, [6 + 4 * Math.sin(t * 1.3), 0, 0]); desk(t, { glow: 1 }, V3(2.4, 1.6, 0.9), V3(2.0, 1.5, 0.5), eio(lt / d), V3(0, 0.9, -2.15), { fov: 40, aperture: 0.012, maxblur: 0.016 }); blit();
      K.dateStamp('JAN 2024', 'HONG KONG', clamp(lt / 1.4), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 3-4 · the message from "the finance chief": a secret transaction; he smells a scam
  { const st = cut(3), sc = Wd('scam', 4);
    add({ id: 'S03', at: st, note: 'email card types on; red circle on the subject at "scam"', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d)); blit(); email(seg(lt, 0, 1.4));
      K.redCircle(395, 742, 290, 60, seg(t, sc - 0.1, sc + 0.5));
    } });
    cue(st, 'pop', { gain: 0.4 }); cue(sc, 'slide', { dur: 0.6, gain: 0.5 }); }

  // 5-6 · so they invite him to a video call; the boss and colleagues look right, sound right
  { const st = cut(5);
    add({ id: 'S05', at: st, note: 'side close-up of the screen, then the call grid fills in', draw(lt, d, t, blit) {
      seat(); desk(t, { glow: 1.3 }, V3(1.05, 1.25, -1.2), V3(0.7, 1.12, -1.55), eio(lt / d), LAPTOP, { fov: 40, exposure: 1.3 }); blit();
      const k = eo(seg(lt, 0.4, 0.9)); if (k > 0) { ctx.save(); ctx.globalAlpha = k; K.videoCall({ t }); ctx.restore(); }
    } });
    cue(Wd('call', 5) - 0.1, 'pop', { gain: 0.5 }); }
  { const st = cut(6);
    add({ id: 'S06', at: st, note: 'the call, slowly pushing in; nothing looks wrong', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d)); blit(); ctx.save(); const s = lerp(1, 1.06, eio(lt / d)); ctx.translate(540, 900); ctx.scale(s, s); ctx.translate(-540, -900); K.videoCall({ t }); ctx.restore();
    } });
    cue(st, 'slide', { dur: 2.5, gain: 0.3 }); }

  // 7 · fifteen transfers, two hundred million Hong Kong dollars
  { const st = cut(7), f = Wd('fifteen', 7) - st, m = Wd('million', 7) - st;
    add({ id: 'S07', at: st, note: 'the transfers tick in one by one, total climbs', draw(lt, d, t, blit) {
      blurDesk(t, 0.6); blit(); const k = seg(lt, f - 0.3, m + 0.2); transfers(Math.ceil(15 * k), 200e6 * eio(k));
    } });
    for (let i = 0; i < 15; i++) cue(st + f - 0.3 + i * (m + 0.5 - f) / 15, 'tock', { gain: 0.25 }); cue(st + m + 0.2, 'thud', { gain: 0.6 }); }

  // 8 · would you have trusted that call?
  { const st = cut(8);
    add({ id: 'S08', at: st, note: 'the worker from behind, small, the call on his screen', draw(lt, d, t, blit) {
      seat(-4, [2, 0, 0]); desk(t, { glow: 1.2 }, V3(-0.9, 1.5, 0.3), V3(-0.7, 1.45, 0.0), eio(lt / d), V3(0, 0.95, -2.15), { fov: 40, aperture: 0.012, maxblur: 0.016 }); blit();
    } });
    cue(st, 'whoosh', { gain: 0.4 }); }

  // 9 · later, he checks with head office
  { const st = cut(9);
    add({ id: 'S09', at: st, note: 'case wall; LATER types on', draw(lt, d, t, blit) {
      caseWallShot(lt, d, t); blit(); K.dateStamp('LATER', 'HE CALLS HEAD OFFICE', clamp(lt / 1.2), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 10 · nobody there had asked for anything: the fakes leave the call, one by one
  { const st = cut(10);
    add({ id: 'S10', at: st, note: 'the call: the three fakes drop out one by one', draw(lt, d, t, blit) {
      blurDesk(t, 0.4); blit(); K.videoCall({ t, off: seg(lt, 0.2, d - 0.2) });
    } });
    const dd = cut(11) - st; for (let i = 1; i <= 3; i++) cue(st + 0.2 + i / 4 * (dd - 0.4), 'thud', { gain: 0.4 }); }   // one per tile leaving

  // 11 · police: every other person was a deepfake, made from videos online
  { const st = cut(11), df = Wd('deepfake', 11) - st;
    add({ id: 'S11', at: st, note: 'the call returns glitching; FAKE stamps on "deepfake"', draw(lt, d, t, blit) {
      blurDesk(t, 0.7); blit(); K.videoCall({ t, glitch: 0.4 + 0.6 * seg(lt, df - 0.3, df), tag: seg(lt, df, df + 0.35) });
    } });
    cue(st, 'slide', { dur: 1, gain: 0.4 }); cue(st + df, 'slam', { gain: 0.6 }); }

  // 12 · the company: Arup, behind the Sydney Opera House
  { const st = cut(12);
    add({ id: 'S12', at: st, note: 'case wall; ARUP types on', draw(lt, d, t, blit) {
      caseWallShot(lt, d, t); blit(); K.dateStamp('ARUP', 'BUILT SYDNEY OPERA HOUSE', clamp(lt / 1.4), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 13 · if a finance team can't trust a video call, can you? (the empty chair)
  { const st = cut(13);
    add({ id: 'S13', at: st, note: 'empty chair, screen glowing alone, slow push', draw(lt, d, t, blit) {
      worker.group.visible = false; desk(t, { glow: 1.2 + 0.15 * Math.sin(t * 2) }, V3(1.3, 1.6, 0.4), V3(0.9, 1.45, -0.2), eio(lt / d), V3(0, 0.8, -1.9), { fov: 40, exposure: 1.15 }); blit();
    } });
    cue(st, 'slide', { dur: 3, gain: 0.4 }); }

  // 14 · Dark File 02 is stamped; subscribe for File 03
  { const st = cut(14), two = Wd('two', 14) - st, sub = Wd('subscribe', 14) - st;
    add({ id: 'S14', at: st, note: 'case file slams, FILE 02 stamp, subscribe line types', draw(lt, d, t, blit) {
      cam.position.set(0.1, 0.1, 6.5); cam.lookAt(0, 0.1, 0); render(CW.scene, V3(0, 0, 0), { bloom: 0.4, aperture: 0.01, maxblur: 0.014, exposure: 0.9 }); blit();
      K.caseFile(540, lerp(1500, 900, eob(seg(lt, 0, 0.45))), 1.3, 'DARK FILE 02 · ARUP', lt > two ? seg(lt, two, two + 0.25) : 0, -0.04, 'FILE 02');
      K.dateStamp('SUBSCRIBE', 'FILE 03 IS NEXT', lt > sub ? seg(lt, sub, sub + 1.0) : 0, 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.6 }); cue(st + 0.4, 'thud', { gain: 0.5 }); cue(st + two, 'slam'); }

  // 15 · "Remember...": back to the opening framing, the call looks normal again (the first frame's state)
  { const st = cut(15);
    add({ id: 'S15', at: st, note: 'loop shot: same framing as S00, clean call', draw(lt, d, t, blit) {
      blurDesk(t, 0); blit(); K.videoCall({ t });
    } });
    cue(st, 'slide', { dur: 1.2, gain: 0.3 }); }

  return { shots: S, cues: CUES };
}
