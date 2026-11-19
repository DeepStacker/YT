// Real Footage: the shot list comes from script.json, because the pictures are clips (footage.py) rather than code.
// One shot per line, starting just before it (cut(i)). A line can add on-screen facts that pop in on a word:
//   "show": [{ "pill": "BLUE LIGHT", "on": "blue", "color": "#6FB2FF" }, { "label": "MELATONIN", "on": "melatonin", "x": 300, "y": 560 }]
// Pills sit at the top (y 330, stacking downwards); labels are smaller tags anywhere off faces. Sounds follow the cuts.
import { seg, eob } from './core/lib.js';
import { L, Wd, tr } from './core/timing.js';
import { pill, label } from './core/look2d.js';

export function buildShots(script) {
  const S = [], CUES = [], cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  script.lines.forEach((ln, i) => {
    const at = cut(i), show = (ln.show || []).map((s) => ({ ...s, t: (s.on ? Wd(s.on, i) : L(i) + 0.2) - at }));
    S.push({ id: `S${String(i + 1).padStart(2, '0')}`, at, note: ln.clip || ln.clip_file || '', draw(lt) {
      let row = 0;
      for (const s of show) {
        const k = eob(seg(lt, s.t, s.t + 0.25));
        if (s.pill) pill(tr(s.pill), s.x ?? 540, s.y ?? 330 + 140 * row++, k, s.color || '#FFD43B');
        else if (s.label) label(tr(s.label), s.x ?? 540, s.y ?? 560, s.tx ?? s.x ?? 540, s.ty ?? (s.y ?? 560) + 160, k);
      }
    } });
    if (i) cue(at, 'whoosh', { gain: 0.5 });
    show.forEach((s) => cue(at + s.t, 'pop', { gain: 0.55 }));
  });
  return { shots: S, cues: CUES };
}
