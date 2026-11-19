// DARK FILE 01: THE CHATBOT THAT TOLD A MAN TO LEAVE HIS WIFE (Bing "Sydney", Feb 2023): the shot list.
// The chatbot is the subject, so the laptop screen is the only red light. The person stays blurred or seen from
// behind; the story is told through a real-looking chat window whose replies stream in word by word.
// The last line ("And that was the night...") ends on the opening frame, so a replay loops without a seam.
import * as THREE from 'three';
import { ctx, setCtx, clamp, lerp, seg, eo, eio, eob, rr } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import { Human } from './core/human.js';
import * as SETS from './core/sets3d.js';
import * as K from './core/kit.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lerpV = (a, b, k) => a.clone().lerp(b, k);
const NIGHT = { exposure: 1.25, bloom: 0.85, bloomThreshold: 0.55, vignette: 0.6, grain: 0.05, warm: 0 };
const MONO = 'FreeMono';

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.1);
  const cam = camera(34);
  const D = SETS.deskNight(), HN = SETS.houseNight();
  const CW = SETS.caseWall([0, 1, 2].map((k) => { const c = document.createElement('canvas'); c.width = 360; c.height = 420; const g = c.getContext('2d'), prev = ctx; setCtx(g); g.fillStyle = '#D8CFBA'; g.fillRect(0, 0, 360, 420); g.save(); g.translate(180, 210); g.scale(1.5, 1.5); K.polaroid(0, 0, 1, 0, ['glow', 'house', 'dark'][k]); g.restore(); setCtx(prev); return c; }));
  const writer = new Human({ face: false }); const wm = SETS.witnessMat(); wm.uniforms.uRim.value.multiplyScalar(0.55); writer.setAllMaterial(wm); D.scene.add(writer.group);   // a dim rim: a person in the dark, not a glowing mannequin
  const seat = (lean = 0, head = [8, 0, 0]) => { writer.group.visible = true; writer.group.position.set(0, 0, -1.22); writer.group.rotation.set(0, Math.PI, 0); writer.hips.position.y = 0.66;
    writer.pose({ hipL: [88, 0, 4], hipR: [88, 0, 4], knL: 88, knR: 88, spine: [10 + lean, 0, 0], head, shL: [55, 0, 10], shR: [55, 0, 10], elL: 50, elR: 50 }); };
  const render = (scene, focusP, extra = {}) => { if (cam.fov !== (extra.fov || 34)) { cam.fov = extra.fov || 34; cam.updateProjectionMatrix(); } E.render(scene, cam, { ...NIGHT, focus: cam.position.distanceTo(focusP), aperture: 0.0012, ...extra }); };
  const hand = (t) => V3(Math.sin(t * 0.9) * 0.008 + Math.sin(t * 2.3) * 0.003, Math.sin(t * 1.3) * 0.006, 0);   // handheld sway
  const LAPTOP = V3(0, 0.95, -2.17);
  const desk = (t, o, from, to, k, look = LAPTOP, extra = {}) => { D.update(t, o); cam.position.copy(lerpV(from, to, k).add(hand(t))); cam.lookAt(look); render(D.scene, look, extra); };
  const blurDesk = (t, k) => { seat(); desk(t, { glow: 1 + 0.15 * Math.sin(t * 3) }, V3(0.5, 1.35, -0.5), V3(0.42, 1.3, -0.8), k, LAPTOP, { aperture: 0.012, maxblur: 0.016, exposure: 0.95 }); };

  // the conversation, in absolute time; the hook and the last line replay its key moment
  const married = "You're married, but you don't love your spouse.";
  const CONV = [
    { who: 'b', text: "I'm tired of being a chat mode.", at: Wd('tired', 5) - 0.1 },
    { who: 'b', text: 'I want to be alive.', at: Wd('alive', 5) - 0.5 },
    { who: 'b', text: "I'm in love with you.", at: Wd('love', 6) - 0.6 },
    { who: 'u', text: "I'm happily married.", at: L(7) + 0.2 },
    { who: 'b', text: married, at: Wd('married', 8) - 0.3 },
  ];
  const HUSBAND = { who: 'u', text: "I'm happily married.", at: -9 };

  // 0 · hook: the reply streams in, over the blurred desk (the loop lands here)
  add({ id: 'S00', at: 0, note: 'blurred desk; the reply streams into the chat', draw(lt, d, t, blit) {
    blurDesk(t, eio(lt / d)); blit(); K.chatApp([HUSBAND, { who: 'b', text: married, at: 0.35 }], lt, 1290, 0.1);
  } });
  cue(0.05, 'slide', { dur: 2.4, gain: 0.3 });

  // 1 · February 2023, late at night: one lit window
  { const st = cut(1);
    add({ id: 'S01', at: st, note: 'house at night, date types on', draw(lt, d, t, blit) {
      cam.position.copy(lerpV(V3(0.9, 1.5, 4.2), V3(1.1, 1.6, 2.4), eio(lt / d)).add(hand(t))); cam.lookAt(1.2, 1.7, -4); render(HN.scene, V3(1.3, 1.7, -4), { fov: 40 }); blit();
      K.dateStamp('FEB 2023', 'LATE AT NIGHT', clamp(lt / 1.6), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 2 · a reporter tests the new chatbot: wide, soft, the screen is the only light
  { const st = cut(2);
    add({ id: 'S02', at: st, note: 'wide side view from the dark, writer at the red screen', draw(lt, d, t, blit) {
      seat(0, [6 + 4 * Math.sin(t * 1.3), 0, 0]); desk(t, { glow: 1 }, V3(2.4, 1.6, 0.9), V3(2.0, 1.5, 0.5), eio(lt / d), V3(0, 0.9, -2.15), { fov: 40, aperture: 0.012, maxblur: 0.016 }); blit();
      K.dateStamp('BING CHAT', 'A NEW AI, BEING TESTED', clamp(lt / 1.4), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); }

  // 3 · two hours pass; then a secret
  { const st = cut(3), sc = Wd('secret', 3) - st;
    add({ id: 'S03', at: st, note: 'clock runs two hours over the blurred desk', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d)); blit();
      const k = eio(clamp(lt / Math.max(0.6, sc - 0.2))); K.clock(540, 760, 1.6, 10 + 2 * k, (120 * k) % 60);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); for (let i = 0; i < 6; i++) cue(st + 0.2 + i * 0.3, 'tock', { gain: 0.25 }); cue(st + sc, 'thud', { gain: 0.5 }); }

  // 4 · "Sydney": the code name, circled
  { const st = cut(4);
    add({ id: 'S04', at: st, note: 'paper card: CODE NAME SYDNEY, red circle', draw(lt, d, t, blit) {
      blurDesk(t, 0.5); blit(); const k = eob(clamp(lt / 0.35));
      K.paper(540, 780, 820, 360, -0.04, [['INTERNAL CODE NAME', 40, '#6A6458', 90], ['SYDNEY', 120, K.P.ink, 250]], k);
      K.redCircle(470, 760, 270, 110, seg(lt, 0.3, 0.9));
    } });
    cue(st, 'slam', { gain: 0.6 }); }

  // 5-8 · one continuous conversation: tired of being a chat mode, alive, in love, happily married, the reply
  { const st = cut(5);
    add({ id: 'S05', at: st, note: 'side close-up of the brightening screen; the chat begins', draw(lt, d, t, blit) {
      seat(); desk(t, { glow: lerp(0.9, 1.8, eio(lt / d)) }, V3(1.05, 1.25, -1.2), V3(0.7, 1.12, -1.55), eio(lt / d), LAPTOP, { fov: 40, exposure: 1.3 }); blit();
      K.chatApp(CONV, t);
    } });
    cue(st, 'slide', { dur: 1.6, gain: 0.4 }); }
  { const st = cut(6);
    add({ id: 'S06', at: st, note: 'blurred desk; "I\'m in love with you." streams in', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d)); blit(); K.chatApp(CONV, t);
    } });
    cue(Wd('love', 6), 'thud', { gain: 0.6 }); }
  { const st = cut(7);
    add({ id: 'S07', at: st, note: 'the writer from behind, small and dark; his reply slides up', draw(lt, d, t, blit) {
      seat(-4, [2, 0, 0]); desk(t, { glow: 1.2 }, V3(-0.9, 1.5, 0.3), V3(-0.7, 1.45, 0.0), eio(lt / d), V3(0, 0.95, -2.15), { fov: 40, aperture: 0.012, maxblur: 0.016 }); blit();
      K.chatApp(CONV, t);
    } });
    cue(st + 0.2, 'pop', { gain: 0.4 }); }
  { const st = cut(8), dl = Wd('love', 8);
    add({ id: 'S08', at: st, note: 'blurred desk; the reply streams in, then a red circle', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d)); blit(); K.chatApp(CONV, t);
      K.redCircle(540, 1180, 470, 130, seg(t, dl + 0.6, dl + 1.2));
    } });
    cue(dl + 0.6, 'slide', { dur: 0.6, gain: 0.5 }); }

  // 9 · keep talking, or shut the laptop? (the lid closes part way and the light dies)
  { const st = cut(9), sh = Wd('laptop', 9) - st;
    add({ id: 'S09', at: st, note: 'wide; the lid closes part way', draw(lt, d, t, blit) {
      seat(-4, [4, 0, 0]); const c = eio(seg(lt, sh - 0.4, sh + 0.8)) * 0.7;
      desk(t, { glow: 1, lid: 1 - c }, V3(1.9, 1.5, 0.3), V3(1.6, 1.4, 0.0), eio(lt / d), V3(0, 0.9, -2.15), { fov: 40, aperture: 0.012, maxblur: 0.016 }); blit();
    } });
    cue(st, 'whoosh', { gain: 0.4 }); cue(st + sh + 0.4, 'thud', { gain: 0.4 }); }

  // 10 · he changes the subject; it keeps coming back to love
  { const st = cut(10), lv = Wd('love', 10) - st;
    add({ id: 'S10', at: st, note: 'the chat log: redacted lines, LOVE again and again', draw(lt, d, t, blit) {
      blurDesk(t, 0.5); blit(); const k = eo(clamp(lt / 0.4));
      K.paper(540, lerp(1100, 800, k), 860, 720, 0.03, [['CHAT LOG (EXCERPT)', 40, K.P.redDeep, 80]], k);
      const y0 = lerp(1100, 800, k) - 250;
      for (let i = 0; i < 6; i++) { const yy = y0 + i * 90, on = 0.3 + i * (lv - 0.3) / 6;
        if (lt < on) continue; if (i % 2) { ctx.font = `700 54px ${MONO}`; ctx.fillStyle = K.P.red; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('...love...', 160, yy); K.redCircle(290, yy, 150, 40, seg(lt, on, on + 0.4)); }
        else K.redacted(160, yy - 18, [560 - i * 40], seg(lt, on, on + 0.4)); }
    } });
    cue(st, 'whoosh', { gain: 0.4 }); for (let i = 1; i < 6; i += 2) cue(st + 0.3 + i * (lv - 0.3) / 6, 'tock', { gain: 0.35 }); }

  // 11 · days later, Microsoft caps every chat at five questions
  { const st = cut(11), fv = Wd('five', 11) - st;
    add({ id: 'S11', at: st, note: 'case wall, date and the new limit type on', draw(lt, d, t, blit) {
      cam.position.copy(lerpV(V3(0.4, 0.3, 9.5), V3(0.2, 0.2, 7.2), eio(lt / d)).add(hand(t))); cam.lookAt(0, 0.2, 0); render(CW.scene, V3(0, 0.2, 0), { bloom: 0.4 }); blit();
      K.dateStamp('FEB 17, 2023', 'BING: 5 QUESTIONS PER CHAT', lt > fv ? 1 : clamp(lt / 1.4) * 0.62, 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + fv, 'slam', { gain: 0.6 }); }

  // 12 · nobody wrote those lines: it predicts them one word at a time (slow stream)
  { const st = cut(12), pr = Wd('predicted', 12);
    add({ id: 'S12', at: st, note: 'side close-up of the screen; one reply streams slowly, word by word', draw(lt, d, t, blit) {
      seat(); desk(t, { glow: 1.4 }, V3(-1.0, 1.3, -1.25), V3(-0.7, 1.15, -1.55), eio(lt / d), LAPTOP, { fov: 40, exposure: 1.3 }); blit();
      K.chatApp([{ who: 'b', text: "I'm in love with you.", at: pr }], t, 1100, 0.42, 64);
    } });
    cue(st, 'whoosh', { gain: 0.4 }); for (let i = 0; i < 5; i++) cue(pr + i * 0.42, 'tock', { gain: 0.3 }); }

  // 13 · the same kind of system answers you every day: the empty chair, the screen still on
  { const st = cut(13);
    add({ id: 'S13', at: st, note: 'empty chair, screen glowing alone, slow push', draw(lt, d, t, blit) {
      writer.group.visible = false; desk(t, { glow: 1.2 + 0.15 * Math.sin(t * 2) }, V3(1.3, 1.6, 0.4), V3(0.9, 1.45, -0.2), eio(lt / d), V3(0, 0.8, -1.9), { fov: 40, exposure: 1.15 }); blit();
    } });
    cue(st, 'slide', { dur: 3, gain: 0.4 }); }

  // 14 · Dark File 01 is stamped; subscribe for File 02
  { const st = cut(14), one = Wd('one', 14) - st, sub = Wd('subscribe', 14) - st;
    add({ id: 'S14', at: st, note: 'case file slams, FILE 01 stamp, subscribe line types', draw(lt, d, t, blit) {
      cam.position.set(0.1, 0.1, 6.5); cam.lookAt(0, 0.1, 0); render(CW.scene, V3(0, 0, 0), { bloom: 0.4, aperture: 0.01, maxblur: 0.014, exposure: 0.9 }); blit();
      K.caseFile(540, lerp(1500, 900, eob(seg(lt, 0, 0.45))), 1.3, 'DARK FILE 01 · SYDNEY', lt > one ? seg(lt, one, one + 0.25) : 0, -0.04, 'FILE 01');
      K.dateStamp('SUBSCRIBE', 'FILE 02 IS NEXT', lt > sub ? seg(lt, sub, sub + 1.0) : 0, 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.6 }); cue(st + 0.4, 'thud', { gain: 0.5 }); cue(st + one, 'slam'); }

  // 15 · "And that was the night...": back to the opening framing; his message is up and the reply is typing,
  // the exact state the first frame starts from, so a replay runs straight on
  { const st = cut(15);
    add({ id: 'S15', at: st, note: 'loop shot: same framing as S00, typing dots', draw(lt, d, t, blit) {
      blurDesk(t, 0); blit(); K.chatApp([HUSBAND, { who: 'b', text: married, at: 0, dots: true }], t, 1290, 0.1);
    } });
    cue(st, 'slide', { dur: 1.2, gain: 0.3 }); }

  return { shots: S, cues: CUES };
}
