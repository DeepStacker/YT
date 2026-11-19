"""Engagement gate: checks a project's script + timing against the workspace's engagement rules (stdlib only).

  scripts/py scripts/engage.py <project>             prints each rule, then ENGAGE OK or ENGAGE FAILED (exit 1)
  scripts/py scripts/engage.py <project> --estimate  the same on estimated timing: run it BEFORE voice.py, so a script
                                                     that fails is fixed before any narration is made (instant)

The rules come from docs/engagement-research.md (hook, length, calls to action, emotional beats, direct address).
script.json carries the plan so it can be checked:
  "engage": { "series": { "part": 1, "of": 3 }, "long_ok": "why this one may run past 60 s" }
  "format": "wide" (a long 16:9 video) lifts the length cap and relaxes the hook to 6 s and the beat gap to 25 s.
  line flags: "hook": true (line 0) · "cta": "mid" | "end" · "beat": "surprise" | "tension" | "relief" | "humour" | "awe"
Strategy gate (owner's rule, 2026-11-19): every video plans for attention, subscribers and earnings BEFORE it is built.
  "strategy": { "audience": who exactly, "search": what they type, "hook_number": the one shocking fact,
                "why_views": evidence it can get views, "earning": why it pays (topic, viewer country, ad category),
                "shorts": [Shorts cut from it] (long videos), "next": the next video it leads to }
Visual gate (scripted videos, 2026-11-19): the picture explains, not just the voice. A new scene at least every 9 s
(wide) / 5 s (Short); at least 40 % of scenes are illustrated animations (anything but the text-only types below);
never more than 2 text-only scenes in a row.
Uniqueness gate (2026-11-20): the title and hook sentence must not be near copies (80 %+ word similarity) of another video
in the same folder made in the last 7 days (YouTube refuses mass-produced, repetitive content).
Story gate (long videos, 2026-11-20): "open_loop": true on a line in the first 20 % (a question the video promises to
answer), "payoff": true on the line that answers it in the last 30 %, and "rehook": true at least every 90 s.
With --estimate, timing comes from estimate.py (within 2 % of the real voice for Kokoro am_michael; pass --wps for other voices; rules that pass or
fail by a margin smaller than that are reported as CLOSE). Run it again without the flag after voice.py + words.py.
"""
import argparse, json, re, sys
from pathlib import Path

MAX_S, HOOK_END_S, BEAT_GAP_S = 62.0, 4.0, 16.0          # Shorts
LONG_HOOK_END_S, LONG_BEAT_GAP_S = 6.0, 25.0             # long widescreen videos ("format": "wide"): no length cap
LONG_MIN_S = 480.0                                       # long videos run 8+ min: YouTube allows mid-roll ads from 8:00 (owner's rule, 2026-11-20)
YOU = re.compile(r"\b(you|your|you're)\b|आप|तुम|तुम्ह|tú|usted|vous|você", re.I)       # second-person address
ASKS_COMMENT = re.compile(r'comment|कमेंट|comenta', re.I)
STRATEGY_KEYS = ('audience', 'search', 'hook_number', 'why_views', 'earning', 'next')
TEXT_SCENES = {'card', 'big', 'list', 'punch', 'cta', 'quote', 'versus', 'pills', 'note', 'doc', 'logo'}   # words on screen, no mechanism shown
SCENE_GAP_S, LONG_SCENE_GAP_S, MIN_ILLUSTRATED, MAX_TEXT_RUN = 5.0, 9.0, 0.40, 2
REPEAT_DAYS, REPEAT_SIM = 7, 0.8                          # no two videos in 7 days with near-identical titles or hooks (YouTube's repetitive-content rule, 2026-11-20)
REHOOK_GAP_S = 90.0                                      # long videos: a story beat / re-hook at least every 90 s (owner's rule, 2026-11-20)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--estimate', action='store_true'); ap.add_argument('--wps', type=float)   # default: Kokoro am_michael 3.1 (2026-11-16, within 2 %); emotion engine 4.2 (gas-stations, 2026-11-20); times script "speed"
    a = ap.parse_args(); P = Path(a.project); S = json.loads((P / 'script.json').read_text())
    if a.estimate:
        sys.path.insert(0, str(Path(__file__).resolve().parent))   # works under python -I too
        from estimate import estimate
        wps = a.wps or (4.2 if S.get('engine') == 'emotion' else 3.1) * float(S.get('speed', 1.0))
        el, _, ed = estimate(S, wps); L = {'lines': el, 'duration': ed}
    else: L = json.loads((P / 'data/lines.json').read_text())
    lines, dur, E = S['lines'], L['duration'], S.get('engage', {})
    at = lambda i: L['lines'][i]['start']
    fails, notes = [], []
    wide = S.get('format') == 'wide'; hook_end, beat_gap = (LONG_HOOK_END_S, LONG_BEAT_GAP_S) if wide else (HOOK_END_S, BEAT_GAP_S)
    rule = lambda ok, msg: (notes if ok else fails).append(('ok   ' if ok else 'FAIL ') + msg)

    rule(wide or dur <= MAX_S or bool(E.get('long_ok')), f'length {dur:.1f} s (max {MAX_S:.0f} s; longer stories become a series, or set engage.long_ok with the reason)')
    if wide: rule(dur >= LONG_MIN_S or bool(E.get('short_ok')), f'long video length {dur / 60:.1f} min (at least {LONG_MIN_S / 60:.0f} min for mid-roll ads; or set engage.short_ok with the reason)')
    rule(bool(lines[0].get('hook')) and L['lines'][0]['end'] <= hook_end,
         f'hook: line 0 is flagged "hook" and ends by {hook_end:.0f} s (ends at {L["lines"][0]["end"]:.1f} s): open on the most surprising moment')
    mids = [i for i, ln in enumerate(lines) if ln.get('cta') == 'mid']; ends = [i for i, ln in enumerate(lines) if ln.get('cta') == 'end']
    rule(any(0.30 <= at(i) / dur <= 0.75 for i in mids), 'call to action mid-video (a line with "cta": "mid" between 30 % and 75 % of the runtime)')
    rule(any(at(i) / dur >= 0.80 for i in ends), 'call to action at the end (a line with "cta": "end" in the last 20 %)')
    for i in mids + ends:   # a request for comments must be a real question, never "comment WORD" bait
        if ASKS_COMMENT.search(lines[i]['text']):
            near = lines[i]['text'] + (lines[i - 1]['text'] if i else '')
            rule('?' in near, f'line {i}: the comment ask is a real question viewers can answer (no "comment WORD" bait)')
    beats = [0.0] + [at(i) for i, ln in enumerate(lines) if ln.get('beat')] + [dur]
    gap = max(b - a for a, b in zip(beats, beats[1:]))
    rule(gap <= beat_gap, f'an emotional beat at least every {beat_gap:.0f} s (longest stretch without one: {gap:.1f} s)')
    you = sum(bool(YOU.search(ln['text'])) for ln in lines)
    rule(you >= 3, f'direct address: {you} lines speak to the viewer ("you" / "आप" / "तुम"); at least 3')
    st = S.get('strategy') or {}
    missing = [k for k in STRATEGY_KEYS if not str(st.get(k, '')).strip()] + (['shorts'] if wide and not st.get('shorts') else [])
    rule(not missing, 'strategy planned in script.json "strategy"' + (f' (missing: {", ".join(missing)})' if missing else ''))
    scenes = [(i, ln['scene']) for i, ln in enumerate(lines) if ln.get('scene')]
    if scenes:   # scripted video: check the picture is doing the explaining
        cuts = [at(i) if i else 0.0 for i, _ in scenes] + [dur]; sgap = max(b - a for a, b in zip(cuts, cuts[1:])); lim = LONG_SCENE_GAP_S if wide else SCENE_GAP_S
        rule(sgap <= lim, f'visuals: a new scene at least every {lim:.0f} s (longest: {sgap:.1f} s)')
        illus = sum(sc.get('type') not in TEXT_SCENES for _, sc in scenes) / len(scenes)
        rule(illus >= MIN_ILLUSTRATED, f'visuals: {illus:.0%} of scenes are illustrated animations (at least {MIN_ILLUSTRATED:.0%}; text-only types: {", ".join(sorted(TEXT_SCENES))})')
        run = best = 0
        for _, sc in scenes: run = run + 1 if sc.get('type') in TEXT_SCENES else 0; best = max(best, run)
        rule(best <= MAX_TEXT_RUN, f'visuals: at most {MAX_TEXT_RUN} text-only scenes in a row (longest run: {best})')
    if wide:   # storytelling: an open question early, answered late, and a re-hook ("rehook": true) at least every 90 s
        opens = [at(i) for i, ln in enumerate(lines) if ln.get('open_loop')]; pays = [at(i) for i, ln in enumerate(lines) if ln.get('payoff')]
        rule(any(t <= 0.2 * dur for t in opens) and any(t >= 0.7 * dur for t in pays), 'story: an "open_loop" line in the first 20 % and its "payoff" line in the last 30 %')
        hooks = [0.0] + sorted(at(i) for i, ln in enumerate(lines) if ln.get('rehook') or ln.get('open_loop')) + [dur]
        rg = max(b - a for a, b in zip(hooks, hooks[1:]))
        rule(rg <= REHOOK_GAP_S, f'story: a re-hook ("rehook": true: a story beat or new question) at least every {REHOOK_GAP_S:.0f} s (longest: {rg:.0f} s)')
    # monetisation safety: YouTube refuses mass-produced / repetitive content, so compare with the other videos made in the
    # last 7 days next to this one (same parent folder): title and hook sentence must not be near copies
    import difflib, time
    words = lambda t: re.sub(r'[^a-z0-9 ]', '', str(t).lower().replace('#shorts', '')).split()
    sim = lambda a, b: difflib.SequenceMatcher(None, words(a), words(b)).ratio()
    clash = []
    for o in P.resolve().parent.glob('*/script.json'):
        if o.parent == P.resolve() or time.time() - o.stat().st_mtime > REPEAT_DAYS * 86400: continue
        try: OS = json.loads(o.read_text())
        except ValueError: continue
        if not OS.get('lines'): continue
        for what, mine, theirs in (('title', S.get('title', ''), OS.get('title', '')), ('hook', lines[0]['text'], OS['lines'][0]['text'])):
            if mine and theirs and sim(mine, theirs) >= REPEAT_SIM: clash.append(f'{what} like {o.parent.name}')
    rule(not clash, 'unique: no near-copy of a title or hook from the last 7 days' + (f' ({"; ".join(clash)})' if clash else ''))
    if E.get('series'): rule(bool(ends) and E['series'].get('part', 0) >= 1, f'series part {E["series"].get("part")} of {E["series"].get("of")}: the end CTA points to the next part')

    print('\n'.join(notes + fails))
    if a.estimate: print(f'(estimated timing, {dur:.0f} s; beat gap {gap:.1f} s of {beat_gap:.0f} allowed' + (': CLOSE, recheck after voice.py)' if abs(gap - beat_gap) < 2.5 else ')'))
    print('ENGAGE OK' if not fails else 'ENGAGE FAILED'); sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
