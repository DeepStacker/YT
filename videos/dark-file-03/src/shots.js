// DARK FILE 03: THE AIRLINE BLAMED ITS OWN CHATBOT (Moffatt v. Air Canada, 2024 BCCRT 149): the shot list.
// The chatbot is the subject (red screen); the man stays a dim silhouette. The chat is a labelled reconstruction.
// The last line ("...how this one started.") ends on the opening frame, so a replay loops without a seam.
import * as THREE from 'three';
import { ctx, setCtx, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import { Human } from './core/human.js';
import * as SETS from './core/sets3d.js';
import * as K from './core/kit.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lerpV = (a, b, k) => a.clone().lerp(b, k);
const NIGHT = { exposure: 1.25, bloom: 0.85, bloomThreshold: 0.55, vignette: 0.6, grain: 0.05, warm: 0 };
const GREY = '#6A6458', HEAD = { title: 'Airline chat', sub: 'reconstruction, not the real transcript' };

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.1);
  const cam = camera(34);
  const D = SETS.deskNight(), HN = SETS.houseNight();
  const CW = SETS.caseWall([0, 1, 2].map((k) => { const c = document.createElement('canvas'); c.width = 360; c.height = 420; const g = c.getContext('2d'), prev = ctx; setCtx(g); g.fillStyle = '#D8CFBA'; g.fillRect(0, 0, 360, 420); g.save(); g.translate(180, 210); g.scale(1.5, 1.5); K.polaroid(0, 0, 1, 0, ['glow', 'house', 'dark'][k]); g.restore(); setCtx(prev); return c; }));
  const man = new Human({ face: false }); const wm = SETS.witnessMat(); wm.uniforms.uRim.value.multiplyScalar(0.55); man.setAllMaterial(wm); D.scene.add(man.group);   // a dim rim: a person in the dark, not a glowing mannequin
  const seat = (lean = 0, head = [8, 0, 0]) => { man.group.visible = true; man.group.position.set(0, 0, -1.22); man.group.rotation.set(0, Math.PI, 0); man.hips.position.y = 0.66;
    man.pose({ hipL: [88, 0, 4], hipR: [88, 0, 4], knL: 88, knR: 88, spine: [10 + lean, 0, 0], head, shL: [55, 0, 10], shR: [55, 0, 10], elL: 50, elR: 50 }); };
  const render = (scene, focusP, extra = {}) => { if (cam.fov !== (extra.fov || 34)) { cam.fov = extra.fov || 34; cam.updateProjectionMatrix(); } E.render(scene, cam, { ...NIGHT, focus: cam.position.distanceTo(focusP), aperture: 0.0012, ...extra }); };
  const hand = (t) => V3(Math.sin(t * 0.9) * 0.008 + Math.sin(t * 2.3) * 0.003, Math.sin(t * 1.3) * 0.006, 0);
  const LAPTOP = V3(0, 0.95, -2.17);
  const desk = (t, o, from, to, k, look = LAPTOP, extra = {}) => { D.update(t, o); cam.position.copy(lerpV(from, to, k).add(hand(t))); cam.lookAt(look); render(D.scene, look, extra); };
  const blurDesk = (t, k) => { seat(); desk(t, { glow: 1 + 0.15 * Math.sin(t * 3) }, V3(0.5, 1.35, -0.5), V3(0.42, 1.3, -0.8), k, LAPTOP, { aperture: 0.012, maxblur: 0.016, exposure: 0.95 }); };
  const caseWallShot = (lt, d, t) => { cam.position.copy(lerpV(V3(0.4, 0.3, 9.5), V3(0.2, 0.2, 7.2), eio(lt / d)).add(hand(t))); cam.lookAt(0, 0.2, 0); render(CW.scene, V3(0, 0.2, 0), { bloom: 0.4 }); };
  const ARGUED = [['THE AIRLINE ARGUED', 40, GREY, 90], ["it wasn't liable for", 66, K.P.ink, 190], ['its own chatbot', 66, K.P.ink, 280]];

  const CHAT = [
    { who: 'u', text: 'My grandmother died. Is there a discount for the funeral flight?', at: Wd('asked', 2) },
    { who: 'b', text: 'Yes. Book at full price now, and claim the reduced fare back within 90 days.', at: L(3) + 0.2 },
  ];

  // 0 · hook: the airline's argument, on a card; the chatbot gets circled (the loop lands here)
  { const cb = Wd('chatbot', 0);
    add({ id: 'S00', at: 0, note: 'blurred desk; argument card, red circle on "chatbot"', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d)); blit(); K.paper(540, 760, 880, 340, -0.03, ARGUED, 1);
      K.redCircle(600, 848, 175, 55, seg(lt, cb - 0.1, cb + 0.5));
    } });
    cue(cb - 0.1, 'slide', { dur: 0.6, gain: 0.5 }); }

  // 1 · 2022: a grandmother dies (one lit window)
  { const st = cut(1);
    add({ id: 'S01', at: st, note: 'house at night, date types on', draw(lt, d, t, blit) {
      cam.position.copy(lerpV(V3(0.9, 1.5, 4.2), V3(1.1, 1.6, 2.4), eio(lt / d)).add(hand(t))); cam.lookAt(1.2, 1.7, -4); render(HN.scene, V3(1.3, 1.7, -4), { fov: 40 }); blit();
      K.dateStamp('2022', 'A FAMILY LOSS', clamp(lt / 1.4), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 2-3 · he asks the airline's chatbot; it gets the rule wrong
  { const st = cut(2);
    add({ id: 'S02', at: st, note: 'side close-up of the screen; his question slides up', draw(lt, d, t, blit) {
      seat(); desk(t, { glow: 1.2 }, V3(1.05, 1.25, -1.2), V3(0.7, 1.12, -1.55), eio(lt / d), LAPTOP, { fov: 40, exposure: 1.3 }); blit();
      K.chatApp(CHAT, t, 1290, 0.11, 50, HEAD);
    } });
    cue(CHAT[0].at, 'pop', { gain: 0.4 }); }
  { const st = cut(3);
    add({ id: 'S03', at: st, note: 'blurred desk; the wrong answer streams in, "90 days" circled', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d)); blit(); K.chatApp(CHAT, t, 1290, 0.11, 50, HEAD);
      K.redCircle(320, 1206, 235, 42, seg(t, CHAT[1].at + 1.8, CHAT[1].at + 2.4));
    } });
    cue(CHAT[1].at + 1.8, 'slide', { dur: 0.6, gain: 0.5 }); }

  // 4 · paid in full; refund denied
  { const st = cut(4), no = Wd('no', 4) - st;
    add({ id: 'S04', at: st, note: 'receipt: PAID FULL FARE; then the refund file is stamped DENIED', draw(lt, d, t, blit) {
      blurDesk(t, 0.5); blit();
      if (lt < no - 0.3) K.paper(540, 760, 820, 380, 0.03, [['BOOKING RECEIPT', 40, GREY, 90], ['PAID: FULL FARE', 72, K.P.ink, 200], ['2 flights', 44, GREY, 290]], eob(clamp(lt / 0.35)));
      else K.caseFile(540, lerp(1400, 860, eob(seg(lt, no - 0.3, no))), 1.3, 'DISCOUNT CLAIM', seg(lt, no, no + 0.25), -0.04, 'DENIED');
    } });
    cue(st, 'pop', { gain: 0.4 }); cue(st + no - 0.3, 'whoosh', { gain: 0.5 }); cue(st + no, 'slam'); }

  // 5 · the real policy: not after you travel
  { const st = cut(5), tr = Wd('travel', 5) - st;
    add({ id: 'S05', at: st, note: 'policy card (summary), red circle on "after travel"', draw(lt, d, t, blit) {
      blurDesk(t, 0.6); blit();
      K.paper(540, 780, 860, 360, -0.02, [['THE REAL POLICY (SUMMARY)', 38, GREY, 90], ['No discount claims', 66, K.P.ink, 190], ['after travel', 66, K.P.redDeep, 280]], eob(clamp(lt / 0.35)));
      K.redCircle(385, 868, 215, 44, seg(lt, tr - 0.2, tr + 0.4));
    } });
    cue(st, 'pop', { gain: 0.4 }); cue(st + tr - 0.2, 'slide', { dur: 0.6, gain: 0.5 }); }

  // 6 · has a company ever refused you like this? (wide, soft)
  { const st = cut(6);
    add({ id: 'S06', at: st, note: 'wide side view, the man at the red screen, soft focus', draw(lt, d, t, blit) {
      seat(-4, [4, 0, 0]); desk(t, { glow: 1 }, V3(2.4, 1.6, 0.9), V3(2.0, 1.5, 0.5), eio(lt / d), V3(0, 0.9, -2.15), { fov: 40, aperture: 0.012, maxblur: 0.016 }); blit();
    } });
    cue(st, 'whoosh', { gain: 0.4 }); }

  // 7 · he takes the airline to a tribunal
  { const st = cut(7);
    add({ id: 'S07', at: st, note: 'case wall; TRIBUNAL types on', draw(lt, d, t, blit) {
      caseWallShot(lt, d, t); blit(); K.dateStamp('TRIBUNAL', 'BRITISH COLUMBIA, CANADA', clamp(lt / 1.2), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 8 · the airline argues it isn't liable for its chatbot
  { const st = cut(8), cb = Wd('chatbot', 8) - st;
    add({ id: 'S08', at: st, note: 'argument card again, circle on "chatbot"', draw(lt, d, t, blit) {
      blurDesk(t, 0.4); blit(); K.paper(540, 760, 880, 340, -0.03, ARGUED, eob(clamp(lt / 0.35)));
      K.redCircle(600, 848, 175, 55, seg(lt, cb - 0.1, cb + 0.5));
    } });
    cue(st, 'pop', { gain: 0.4 }); cue(st + cb, 'slide', { dur: 0.6, gain: 0.5 }); }

  // 9 · "a remarkable submission"
  { const st = cut(9), rm = Wd('remarkable', 9) - st;
    add({ id: 'S09', at: st, note: 'quote card from the tribunal decision', draw(lt, d, t, blit) {
      caseWallShot(lt, d, t); blit();
      K.paper(540, 820, 880, 360, 0.02, [['THE TRIBUNAL MEMBER', 38, GREY, 90], ['"This is a', 70, K.P.ink, 190], ['remarkable submission."', 62, K.P.redDeep, 280]], eob(seg(lt, rm - 0.5, rm - 0.15)));
    } });
    cue(st + rm - 0.5, 'whoosh', { gain: 0.5 }); cue(st + rm, 'thud', { gain: 0.5 }); }

  // 10 · February 2024: ordered to pay
  { const st = cut(10), py = Wd('pay', 10) - st;
    add({ id: 'S10', at: st, note: 'case wall; date and the amount type on', draw(lt, d, t, blit) {
      caseWallShot(lt, d, t); blit(); K.dateStamp('FEB 14, 2024', 'AIRLINE MUST PAY C$812.02', lt > py ? 1 : clamp(lt / 1.4) * 0.6, 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + py, 'slam', { gain: 0.6 }); }

  // 11 · its website, its chatbot, its responsibility
  { const st = cut(11), ws = [Wd('website', 11), Wd('chatbot', 11), Wd('responsibility', 11)].map((w) => w - st);
    add({ id: 'S11', at: st, note: 'three lines land one by one on a card', draw(lt, d, t, blit) {
      seat(); desk(t, { glow: 1.3 }, V3(-1.0, 1.3, -1.25), V3(-0.7, 1.15, -1.55), eio(lt / d), LAPTOP, { fov: 40, exposure: 1.2 }); blit();
      const rows = [['ITS WEBSITE.', 76, K.P.ink, 120], ['ITS CHATBOT.', 76, K.P.ink, 230], ['ITS RESPONSIBILITY.', 64, K.P.redDeep, 340]].filter((_, i) => lt > ws[i] - 0.15);
      if (rows.length) K.paper(540, 780, 860, 440, -0.02, rows, 1);
    } });
    [0, 1, 2].forEach((i) => cue(st + Wd(['website', 'chatbot', 'responsibility'][i], 11) - st - 0.15, 'tock', { gain: 0.4 })); }

  // 12 · take a screenshot: the chat flashes white and shrinks to a corner thumbnail
  { const st = cut(12), sc = Wd('screenshot', 12) - st;
    add({ id: 'S12', at: st, note: 'chat on screen; screenshot flash, window shrinks to the corner', draw(lt, d, t, blit) {
      blurDesk(t, 0.3); blit(); const k = eio(seg(lt, sc + 0.1, sc + 0.6));
      ctx.save(); ctx.translate(lerp(0, 600, k), lerp(0, 1050, k)); ctx.scale(lerp(1, 0.4, k), lerp(1, 0.4, k)); K.chatApp(CHAT, 99, 1290, 0.11, 50, HEAD); ctx.restore();
      const f = clamp(1 - Math.abs(lt - sc - 0.05) / 0.12); if (f > 0) { ctx.fillStyle = `rgba(255,255,255,${f * 0.9})`; ctx.fillRect(0, 0, 1080, 1920); }
    } });
    cue(st + sc, 'pop', { gain: 0.6 }); }

  // 13 · Dark File 03 is stamped; subscribe for File 04
  { const st = cut(13), three = Wd('three', 13) - st, sub = Wd('subscribe', 13) - st;
    add({ id: 'S13', at: st, note: 'case file slams, FILE 03 stamp, subscribe line types', draw(lt, d, t, blit) {
      cam.position.set(0.1, 0.1, 6.5); cam.lookAt(0, 0.1, 0); render(CW.scene, V3(0, 0, 0), { bloom: 0.4, aperture: 0.01, maxblur: 0.014, exposure: 0.9 }); blit();
      K.caseFile(540, lerp(1500, 900, eob(seg(lt, 0, 0.45))), 1.3, 'DARK FILE 03 · AIR CANADA', lt > three ? seg(lt, three, three + 0.25) : 0, -0.04, 'FILE 03');
      K.dateStamp('SUBSCRIBE', 'FILE 04 IS NEXT', lt > sub ? seg(lt, sub, sub + 1.0) : 0, 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.6 }); cue(st + 0.4, 'thud', { gain: 0.5 }); cue(st + three, 'slam'); }

  // 14 · "And never forget how this one started.": the opening framing, the card without its circle
  { const st = cut(14);
    add({ id: 'S14', at: st, note: 'loop shot: same framing as S00', draw(lt, d, t, blit) {
      blurDesk(t, 0); blit(); K.paper(540, 760, 880, 340, -0.03, ARGUED, 1);
    } });
    cue(st, 'slide', { dur: 1.2, gain: 0.3 }); }

  return { shots: S, cues: CUES };
}
