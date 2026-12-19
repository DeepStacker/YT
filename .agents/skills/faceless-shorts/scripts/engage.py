"""Engagement gate: checks a project's script + timing against the workspace's engagement rules (stdlib only).

  scripts/py scripts/engage.py <project>             prints each rule, then ENGAGE OK or ENGAGE FAILED (exit 1)
  scripts/py scripts/engage.py <project> --estimate  the same on estimated timing: run it BEFORE voice.py, so a script
                                                     that fails is fixed before any narration is made (instant)

The rules come from docs/engagement-research.md (hook, length, calls to action, emotional beats, direct address).
script.json carries the plan so it can be checked:
  "engage": { "series": { "part": 1, "of": 3 }, "long_ok": "why this one may run past 60 s (to 90 s)" }
  "format": "wide" (a long 16:9 video) lifts the length cap and relaxes the hook to 6 s and the beat gap to 25 s.
  "hook": {pattern, subject, frame0, demand{url,views,checked}, asks}: HOOK-1..8 for vertical scripts made from 2026-11-30 (docs/research/hooks-and-viewers.md §6); prints HOOK OK
  line flags: "hook": true (line 0) · "cta": "mid" | "end" (scripts made from 2026-11-28 also need "upload.pin": the question the channel posts and pins as its first comment) · "beat": "surprise" | "tension" | "relief" | "humour" | "awe"
Strategy gate (owner's rule, 2026-11-19): every video plans for attention, subscribers and earnings BEFORE it is built.
  "strategy": { "audience": who exactly, "search": what they type, "hook_number": the one shocking fact,
                "why_views": evidence it can get views, "earning": why it pays (topic, viewer country, ad category),
                "shorts": [Shorts cut from it] (long videos), "next": the next video it leads to }
Visual gate (scripted videos, 2026-11-19): the picture explains, not just the voice. A new scene at least every 9 s
(wide) / 5 s (Short); at least 40 % of scenes are illustrated animations (anything but the text-only types below);
never more than 2 text-only scenes in a row.
Uniqueness gate (2026-11-20): the title and hook sentence must not be near copies (80 %+ word similarity) of another video
in the same folder made in the last 7 days (YouTube refuses mass-produced, repetitive content).
Series gate (2026-11-20): when the workspace has channel/series.json, script.json "series" must name one of its series
(each is a playlist; youtube.py upload adds the video to it). First-frame gate: a scripted video's line 0 opens on an
illustrated or photo scene, never a text-only card.
Story gate (long videos, 2026-11-20; Shorts too since 2026-11-21): "open_loop": true on a line in the first 20 % (Shorts:
25 %), a question the video promises to answer; "payoff": true on the line that answers it in the last 30 % (Shorts: the second half);
long videos also need "rehook": true at least every 90 s.
Variety gate (2026-11-21): the same shot kind never twice in a row; no kind above 20 % of a long video's scenes (25 % of a Short's).
Real-photo gate (2026-11-21): scripted videos show the real people, companies and places they name ("who" scenes with
"commons", or "photo"): at least one in a Short, 10 % of scenes in a long video (or engage.photos_ok with the reason).
One-timeline Studio 3D videos (their own shots.js, no per-line scenes) list the photos they show in script.json
"photos": [{ "commons": "SK hynix" }] (photos.py fetches them): at least one.
AI gate (2026-11-24, AGENTS.md Core Principle 1): scenes that show an AI clip, plate or still (aiclip.py: "aiclip" scenes,
"plates", "ai" backdrops and screens) are at most 20 % of a long video's scenes (25 % of a Short's); every asset they use
is defined; every prompt is generic (no name from the video's who/photo scenes, products or a list of brands; written
in lower case so a capital reads as a proper name).
Ending rules (owner, 2026-11-25, same date gate, any vertical style): the last "payoff" line starts in the last 20 % of a Short; a "rehook" (or
"open_loop") at least every 22 s; the last line has "loop": true, is no goodbye/subscribe outro, directly follows the payoff, and is a complete sentence (the loop comes from the picture; 2026-12-01).
End card (owner, 2026-12-03, scripts made from that date or with "end_card"): after the payoff come 1-2 "cta": "end" lines
(at most 8 s) with a real question and a subscribe ask, one marked "end_card": true (brand.js draws SUBSCRIBE and COMMENT
to the last frame; "outro" >= 1.5 s), and a "link" line pointing to the full video when "upload.related" names one. No "loop".
Action-and-camera plan (2026-11-25, docs/research/open-source-pipelines.md item 2; Studio 3D Shorts): every line carries "act" (what moves
on screen: a verb and the thing, e.g. "the candy bar sags and drips") and "cam" (the camera move: push, pull, orbit, track, crane, tilt, pan,
handheld or static; "push+tilt" combines moves, the first is the main one). Never "static" on two lines in a row, never the same main
camera move on three lines in a row: that is the "animated slideshow" the breakout Shorts avoid. Applies to scripts whose "made" date
(new_video.sh stamps it) is 2026-11-25 or later, or that already use act/cam; older videos and scripts without "made" are exempt.
With --estimate, timing comes from estimate.py (within 2 % of the real voice for Kokoro am_michael; pass --wps for other voices; rules that pass or
fail by a margin smaller than that are reported as CLOSE). Run it again without the flag after voice.py + words.py.
"""
import argparse, collections, json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))   # works under python -I too
import aiclip   # the AI-asset rules (stdlib part only)
from deliver import written   # spoken spelling → the spelling viewers read ("यूपीआई" → UPI)

MAX_S, HOOK_END_S, BEAT_GAP_S = 60.0, 4.0, 16.0          # Shorts (2026-12-12, docs/decisions.md): our viewers watch 16-23 s of any Short, so
LONG_OK_S = 90.0                                         # a 90-150 s Short shows ~20 % and stalls in YouTube's first test; engage.long_ok can't pass 90 s
HI_TEST_S = 180.0                                        # Hindi length test (decisions 2026-12-18): FACT RADAR's hits run 140-155 s; engage.long_test lets a Hindi Short reach 180 s
LONG_HOOK_END_S, LONG_BEAT_GAP_S = 6.0, 25.0             # long widescreen videos ("format": "wide"): no length cap
LONG_MIN_S = 480.0                                       # long videos run 8+ min: YouTube allows mid-roll ads from 8:00 (owner's rule, 2026-11-20)
YOU = re.compile(r"\b(you|your|you're)\b|आप|तुम|तुम्ह|tú|usted|vous|você", re.I)       # second-person address
ASKS_COMMENT = re.compile(r'comment|कमेंट|comenta', re.I)
STRATEGY_KEYS = ('audience', 'search', 'hook_number', 'why_views', 'earning', 'next')
TEXT_SCENES = {'card', 'big', 'list', 'punch', 'cta', 'quote', 'versus', 'pills', 'note', 'doc', 'logo', 'title'}   # words on screen, no mechanism shown
SCENE_GAP_S, LONG_SCENE_GAP_S, MIN_ILLUSTRATED, MAX_TEXT_RUN = 5.0, 9.0, 0.40, 2
REPEAT_DAYS, REPEAT_SIM = 7, 0.8                          # no two videos in 7 days with near-identical titles or hooks (YouTube's repetitive-content rule, 2026-11-20)
REHOOK_GAP_S = 90.0                                      # long videos: a story beat / re-hook at least every 90 s (owner's rule, 2026-11-20)
REAL_SCENES, MIN_REAL_LONG = {'who', 'photo'}, 0.10
MAX_AI_LONG, MAX_AI_SHORT = 0.20, 0.25                    # AI illustrations: a minority of scenes (owner, 2026-11-24)
MAX_KIND_LONG, MAX_KIND_SHORT = 0.20, 0.25                # variety: the most-used shot kind's share of scenes (owner's rule, 2026-11-21)      # real photos: every Short has one, long videos 10 % of scenes (owner's rule, 2026-11-21)


ENGAGE_FROM = '2026-11-28'                                # pinned-question rule: scripts "made" on or after this date need "upload.pin"
PLAN_FROM = '2026-11-25'                                  # action-and-camera plan: scripts "made" on or after this date need it (older folders keep passing)
CAMS = ('push', 'pull', 'orbit', 'track', 'crane', 'tilt', 'pan', 'handheld', 'static')   # documented in SKILL.md "Action and camera plan"
MAX_CAM_RUN = 2
LATE_PAYOFF, SHORT_REHOOK_S = 0.80, 22.0                  # Shorts made from PLAN_FROM: payoff in the last 20 %, a story turn at least every 22 s
OUTRO = re.compile(r"\b(subscribe|follow|goodbye|bye|thanks for watching|thank you for watching|see you)\b", re.I)   # an outro after the payoff lets viewers leave early
END_FROM, END_MAX_S, END_HOLD_S = '2026-12-03', 8.0, 1.5    # end-card ending (owner, 2026-12-03): Shorts "just end unexpectedly"
SUB_ASK = re.compile(r"\b(subscribe|follow)\b|सब्सक्राइब", re.I)


HOOK_FROM = '2026-11-30'                                  # hook gate (docs/research/hooks-and-viewers.md §6): vertical scripts "made" on or after this date
HOOK_PATTERNS = ('build-break', 'danger-now', 'impossible', 'belief-flip', 'cold-open')
HOOK_WORDS, HOOK_SECONDS, HOOK_MIN_VIEWS, HOOK_DEMAND_DAYS = (6, 25), 5.0, 1_000_000, 90
NUM_WORD = r'(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|trillion)'
NUMBER_FIRST = re.compile(r'^\W*(\d|[$£€]|' + NUM_WORD + r'\b)', re.I)
YEAR = re.compile(r'\b(1[0-9]|20)\d\d\b|\b(eighteen|nineteen|twenty)[ -](oh|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b', re.I)
HEDGE = re.compile(r"\b(by one estimate|reportedly|some say|allegedly|supposedly|about|around|roughly|nearly)\b|\bsome (say|believe|estimate)\b", re.I)
ANSWER = re.compile(r"\b(because|the answer|that's why|that is why)\b", re.I)
PAST = re.compile(r"\b(?!(?:need|speed|bed|red|feed|seed|shed|embed|indeed)\b)\w{2,}ed\b|\b(was|were|had|did|went|took|made|got|saw|ate|fell|came|knew|found|left|lost|told|ran|began|broke|built|bought|sold|paid|said)\b", re.I)
NEGATION = re.compile(r"\b(not|never|no|actually)\b|n't\b", re.I)
# Hindi scripts (the Hindi channel, Mechanism): Devanagari has no \b at its vowel signs, so these match on spaces and
# punctuation instead (2026-12-03, the first Mechanism Short: a Hindi belief-flip hook failed HOOK-2 on the English list)
HI_EDGE_L, HI_EDGE_R = r'(?:^|(?<=[\s,"“‘(]))', r'(?=$|[\s,.?!।"”’)])'
HI_NEGATION = re.compile(HI_EDGE_L + r'(नहीं|न|ना|मत|असल में)' + HI_EDGE_R)
HI_HEDGE = re.compile(HI_EDGE_L + r'(शायद|लगभग|करीब|क़रीब|कहते हैं|बताया जाता है)' + HI_EDGE_R)
HI_ANSWER = re.compile(HI_EDGE_L + r'(क्योंकि|जवाब|इसलिए)' + HI_EDGE_R)
# Spoken Hindi (owner, 2026-12-15: "Even the word is not perfectly like how we people speak in Hindi"): textbook and
# Sanskritised words a narrator never says to a friend, each with the everyday word to use instead
SPOKEN_FROM = '2026-12-18'
BOOKISH_HI = {'उपयोग': 'इस्तेमाल', 'प्रयोग': 'इस्तेमाल', 'अत्यधिक': 'बहुत ज़्यादा', 'अत्यंत': 'बहुत', 'किंतु': 'लेकिन', 'किन्तु': 'लेकिन',
              'परंतु': 'पर', 'परन्तु': 'पर', 'तथा': 'और', 'एवं': 'और', 'यदि': 'अगर', 'अतः': 'इसलिए', 'पश्चात': 'बाद में',
              'प्रारंभ': 'शुरू', 'प्रारम्भ': 'शुरू', 'समाप्त': 'ख़त्म', 'आवश्यक': 'ज़रूरी', 'आवश्यकता': 'ज़रूरत', 'केवल': 'सिर्फ़',
              'सहायता': 'मदद', 'प्रतीक्षा': 'इंतज़ार', 'स्थान': 'जगह', 'वायु': 'हवा', 'कार्य': 'काम', 'द्वारा': 'से',
              'संपूर्ण': 'पूरा', 'सम्पूर्ण': 'पूरा', 'शीघ्र': 'जल्दी', 'विद्युत': 'बिजली', 'प्रकाश': 'रोशनी', 'ध्वनि': 'आवाज़',
              'प्रत्येक': 'हर', 'अवश्य': 'ज़रूर', 'अधिक': 'ज़्यादा', 'उपलब्ध': 'मिलता'}
BOOKISH = re.compile(HI_EDGE_L + '(' + '|'.join(sorted(BOOKISH_HI, key=len, reverse=True)) + ')' + HI_EDGE_R)
# Flowing Hindi (owner, 2026-12-19: "the sentence formation... the pace, that don't suits"): IndicF5 pauses at every comma,
# so a line chopped into 3-5 word pieces plays as a stop-start voice. FACT RADAR's hits average 8.5-9.4 words per
# comma-or-stop phrase, our chopped scripts 3-6 (docs/craft/film-grammar.md "Hindi Shorts: a thriller told to a friend").
FLOW_FROM, FLOW_MIN_WORDS = '2026-12-19', 7.0
PHRASE_END = re.compile(r'[,،।?!:;.]+')
TIME_WORD = re.compile(r"\b(\d{4}|\d{1,2}\s?(am|pm)|morning|night|midnight|noon|tonight|today|minutes?|hours?|seconds?)\b", re.I)


def hook_gate(S, lines, L, rule, wide):
    """HOOK-1..8 (docs/research/hooks-and-viewers.md §6): line 0 names a known subject in a proven pattern, no number or
    jargon first, line 1 raises the stake, frame 0 shows the subject, and an outlier proves demand. Prints HOOK OK when all pass."""
    if wide or not (str(S.get('made', '')) >= HOOK_FROM or isinstance(S.get('hook'), dict)): return
    import time
    H = S.get('hook') if isinstance(S.get('hook'), dict) else {}
    words = lambda t: re.findall(r"[\w'\u0900-\u0963\u0966-\u097F]+", str(t).lower())   # Devanagari vowel signs are not \w
    l0, l1 = lines[0]['text'], lines[1]['text'] if len(lines) > 1 else ''
    first = re.split(r'(?<=[.!?])\s', l0.strip())[0]
    pat, subj = str(H.get('pattern', '')).strip(), str(H.get('subject', '')).strip().lower()
    n0 = len(words(l0))
    results = []
    check = lambda ok, msg: (results.append(ok), rule(ok, msg))
    check(bool(subj) and subj in ' '.join(words(l0)[:12]),
          f'HOOK-1 SUBJECT: line 0 must name "{subj or "<hook.subject>"}" in its first 12 words (got: "{l0}").')
    ok = pat in HOOK_PATTERNS
    if ok:
        c = re.split(r'[,;:.!?]', l0)[0]
        ok = {'build-break': lambda: re.match(r'(if you|you)\b', l0.strip(), re.I) and any(re.search(r'\bbut\b', x['text'], re.I) for x in lines[:3]),
              'danger-now': lambda: YOU.search(l0) and not PAST.search(c),
              'impossible': lambda: re.match(r'(this|these)\b', l0.strip(), re.I),
              'belief-flip': lambda: NEGATION.search(l0) or HI_NEGATION.search(l0),
              'cold-open': lambda: re.search(r'(?<![.!?]\s)(?<!^)\b[A-Z][a-z]+', l0) and TIME_WORD.search(l0)}[pat]()
    check(bool(ok), f'HOOK-2 PATTERN: "{pat or "<hook.pattern>"}" not recognised in line 0 (use one of {", ".join(HOOK_PATTERNS)}).')
    check(pat in ('impossible', 'cold-open') or bool(YOU.search(l0 + ' ' + l1)),
          'HOOK-2 YOU: line 0 or 1 must speak to "you" (only impossible and cold-open may skip it).')
    check(not NUMBER_FIRST.search(l0), f'HOOK-3 NUMBER FIRST: line 0 starts with a number ("{words(l0)[0] if words(l0) else ""}"). Name the thing first, then the number.')
    spoken = L[0]['end']
    nw = len(words(first))
    check(HOOK_WORDS[0] <= nw <= HOOK_WORDS[1] and spoken <= HOOK_SECONDS,
          f'HOOK-4 LENGTH: line 0\'s first sentence has {nw} words (allowed {HOOK_WORDS[0]}-{HOOK_WORDS[1]}) / is spoken by {spoken:.1f} s (limit {HOOK_SECONDS:.1f} s).')
    skip = set(words(subj)) | {'i'}
    odd = []
    for text in (l0, l1):
        for sent in re.split(r'(?<=[.!?])\s+', text.strip()):
            toks = re.findall(r"[A-Za-z][A-Za-z'$]*", sent)
            odd += [w for k, w in enumerate(toks) if (re.fullmatch(r'[A-Z]{2,}', w) or (k and w[0].isupper() and w.lower() not in skip)) and w.lower() not in skip]
    check(not odd, f'HOOK-5 JARGON: line 0-1 contain "{odd[0] if odd else ""}" (acronym, or a proper noun other than hook.subject). Say it plainly or move it after line 2.')
    why = [name for name, bad in (('dates the story', YEAR.search(l1)), ('hedges', HEDGE.search(l1) or HI_HEDGE.search(l1)), ('answers the hook', ANSWER.search(l1) or HI_ANSWER.search(l1)),
           ('repeats line 0', words(l1) and len(set(words(l1)) & set(words(l0))) / len(set(words(l1))) > 0.6)) if bad]
    check(len(lines) > 1 and not why, f'HOOK-6 BEAT TWO: line 1 {" | ".join(why) or "is missing"} ("{l1}"). Beat two must add a new, bigger problem or fact.')
    sc = lines[0].get('scene') or lines[0].get('scene3d') or {}
    f0 = str(H.get('frame0', '')).strip().lower()
    check(bool(f0) and any(w in f0 for w in words(subj) if len(w) > 2) and sc.get('type') not in TEXT_SCENES,
          'HOOK-7 FRAME 0: declare hook.frame0 (the subject mid-action, full screen, at most 3 caption words) naming hook.subject, on a scene that is not a text card. Checked visually on review/all.jpg.')
    D = H.get('demand') if isinstance(H.get('demand'), dict) else {}
    try: age = (time.time() - time.mktime(time.strptime(str(D.get('checked', '')), '%Y-%m-%d'))) / 86400
    except ValueError: age = 1e9
    views, subs = D.get('views'), D.get('subs')
    big = isinstance(views, int) and (views >= HOOK_MIN_VIEWS or (isinstance(subs, int) and subs > 0 and views >= 10 * subs))
    check(bool(D.get('url')) and big and age <= HOOK_DEMAND_DAYS and bool(str(H.get('asks', '')).strip()),
          f'HOOK-8 DEMAND: hook.demand needs url, views >= {HOOK_MIN_VIEWS:,} (or 10x subs), checked within {HOOK_DEMAND_DAYS} days, plus hook.asks (the viewer question it answers).')
    if all(results): rule(True, 'HOOK OK')


LOOKALIKE_DAYS, LOOKALIKE_MAX = 14, 0.5
RECURRING = {'cta', 'photo', 'who'}   # meant to appear in every video: the host's asks and real photos of different things


def scene_kinds(S):
    """the kinds of scene a scripted video uses (2D "scene" or 3D "scene3d"), minus the ones every video is meant to have"""
    return [sc.get('type') for ln in S.get('lines', []) for sc in [ln.get('scene') or ln.get('scene3d')] if sc and sc.get('type') not in RECURRING]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--estimate', action='store_true'); ap.add_argument('--wps', type=float)   # default: Kokoro am_michael 3.1 (2026-11-16, within 2 %); emotion engine 4.2 (gas-stations, 2026-11-20); at speed 1.0 (estimate() applies script "speed")
    a = ap.parse_args(); P = Path(a.project); S = json.loads((P / 'script.json').read_text())
    if a.estimate:
        from estimate import estimate
        # Hindi on the emotion engine speaks ~2.8 words/s (gasleak2-hi and brakefail-hi, 2026-12-07); English emotion 4.2
        wps = a.wps or ((2.8 if S.get('lang') == 'hi' else 4.2) if S.get('engine') == 'emotion' else (3.4 if S.get('max_pause') else 2.7) if S.get('engine') == 'indic' else 3.1)   # indic (owner's Hindi voice): ~2.7 words/s at speed 1.0-1.08 with comma pauses (18 Dec Shorts); ~3.4 at 1.1 with max_pause 0.15 and flowing lines (voice test 19 Dec)
        el, _, ed = estimate(S, wps); L = {'lines': el, 'duration': ed}
    else: L = json.loads((P / 'data/lines.json').read_text())
    lines, dur, E = S['lines'], L['duration'], S.get('engage', {})
    at = lambda i: L['lines'][i]['start']
    fails, notes = [], []
    wide = S.get('format') == 'wide'; hook_end, beat_gap = (LONG_HOOK_END_S, LONG_BEAT_GAP_S) if wide else (HOOK_END_S, BEAT_GAP_S)
    rule = lambda ok, msg: (notes if ok else fails).append(('ok   ' if ok else 'FAIL ') + msg)

    hi_test = bool(E.get('long_test')) and str(S.get('lang', 'en'))[:2] == 'hi' and dur <= HI_TEST_S
    rule(wide or dur <= MAX_S or (bool(E.get('long_ok')) and dur <= LONG_OK_S) or hi_test, f'length {dur:.1f} s (max {MAX_S:.0f} s, or up to {LONG_OK_S:.0f} s with engage.long_ok and the reason, or a Hindi test up to {HI_TEST_S:.0f} s with engage.long_test; longer stories become a series)')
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
    # engagement (owner, 2026-11-28: "increase people to put their opinion, comment, like, subscribe and share"; 3 comments and
    # 0 shares in our first month): every video opens its comments with the channel's own question, answerable in one word or
    # number, which youtube.py posts when the video goes public and the post-publish check pins
    if str(S.get('made', '')) >= ENGAGE_FROM or (S.get('upload') or {}).get('pin'):
        pin = str((S.get('upload') or {}).get('pin', '')).strip()
        rule(bool(pin) and '?' in pin and len(pin) <= 220,
             'pinned question: "upload.pin" is one question viewers can answer in a word or number (a state, a price, yes/no), at most 220 characters')
    beats = [0.0] + [at(i) for i, ln in enumerate(lines) if ln.get('beat')] + [dur]
    gap = max(b - a for a, b in zip(beats, beats[1:]))
    rule(gap <= beat_gap, f'an emotional beat at least every {beat_gap:.0f} s (longest stretch without one: {gap:.1f} s)')
    you = sum(bool(YOU.search(ln['text'])) for ln in lines)
    rule(you >= 3, f'direct address: {you} lines speak to the viewer ("you" / "आप" / "तुम"); at least 3')
    st = S.get('strategy') or {}
    missing = [k for k in STRATEGY_KEYS if not str(st.get(k, '')).strip()] + (['shorts'] if wide and not st.get('shorts') else [])
    rule(not missing, 'strategy planned in script.json "strategy"' + (f' (missing: {", ".join(missing)})' if missing else ''))
    # owner's rule, 2026-11-23: every video uses the income links (Amazon US/IN, Cuelinks) or says why none fits
    up = S.get('upload') or {}
    rule(bool(up.get('products')) or bool(str(up.get('no_products', '')).strip()),
         'income links planned in script.json "upload.products" (Amazon US/India or a Cuelinks "url"), or "upload.no_products" with the reason none fits')
    # a long video's description links are clickable: the video must point at them (the on-screen badge of a "link" line)
    rule(not (wide and up.get('products')) or any(ln.get('link') for ln in lines),
         'link shown in the video: a long video with products needs a line with "link": true that tells the viewer the link is in the description')
    shelf = next((d / 'channel/series.json' for d in P.resolve().parents if (d / 'channel/series.json').exists()), None)
    if shelf:   # the workspace defines series: every video sits on one (a playlist), never posted at random
        ids = sorted(json.loads(shelf.read_text())['series'])
        rule(S.get('series') in ids, f'series: script.json "series" is one of {", ".join(ids)} (channel/series.json)' + (f'; got {S.get("series")!r}' if S.get('series') not in ids else ''))
        # one brand per channel (owner, 2026-11-29): a new video may only join a series active on its channel; script.json
        # "channel" names it (Mechanism, a Hindi channel of its own since 2026-12-03), else the language picks en or hi
        active = (json.loads(shelf.read_text()).get('active') or {}).get(S.get('channel') or ('hi' if S.get('lang', 'en')[:2] == 'hi' else 'en'))
        if active is not None and S.get('series') in ids:
            rule(S['series'] in active, f'brand: series "{S["series"]}" is retired for this channel; active: {", ".join(active)} (channel/series.json "active", AGENTS.md "One brand per channel")')
    if str(S.get('lang', 'en'))[:2] == 'hi' and str(S.get('made', '')) >= SPOKEN_FROM:
        found = sorted({m for ln in lines for m in BOOKISH.findall(ln.get('text', ''))})
        rule(not found, 'spoken Hindi: everyday words, not textbook ones' + (' (' + ', '.join(f'{w} → {BOOKISH_HI[w]}' for w in found) + ')' if found else ''))
    if str(S.get('lang', 'en'))[:2] == 'hi' and str(S.get('made', '')) >= FLOW_FROM:
        said = ' '.join(ln.get('text', '') for ln in lines)
        phrases = [p for p in PHRASE_END.split(said) if p.strip()]
        per = len(said.split()) / max(len(phrases), 1)
        rule(per >= FLOW_MIN_WORDS, f'flowing Hindi: whole thoughts, a comma only where a friend breathes ({per:.1f} words per phrase, need {FLOW_MIN_WORDS:g})')
    scenes = [(i, ln.get('scene') or ln['scene3d']) for i, ln in enumerate(lines) if ln.get('scene') or ln.get('scene3d')]   # 2D "scene" or Studio 3D "scene3d"
    if scenes and scenes[0][0] == 0:   # first second: a moving picture stops the swipe, a text card does not (2026-11-20)
        rule(scenes[0][1].get('type') not in TEXT_SCENES, f'first frame: line 0 opens on an illustrated or photo scene, not a text card ({scenes[0][1].get("type")})')
    if scenes:   # cue words: every "on" word must be spoken in its own shot (a word in the next shot only failed after the
        # voice was made, tsmc 2026-11-21); checked on the text, so it runs before any voice
        norm = lambda w: re.sub(r"[^a-z0-9']", '', str(w).lower())
        def ons(o):
            if isinstance(o, dict):
                for k, v in o.items(): yield from ([v] if k == 'on' and isinstance(v, str) else ons(v))
            elif isinstance(o, list):
                for x in o: yield from ons(x)
        missing = []
        for n, (i0, sc) in enumerate(scenes):
            i1 = scenes[n + 1][0] if n + 1 < len(scenes) else len(lines)
            spoken = [norm(w) for j in range(i0, i1) for w in lines[j]['text'].split()]
            missing += [f'line {i0} "{on}"' for on in ons(sc) if not any(w.startswith(norm(on)) for w in spoken)]
        rule(not missing, 'cues: every "on" word is spoken during its shot' + (f' (not spoken: {", ".join(missing[:5])})' if missing else ''))
    if scenes:   # scripted video: check the picture is doing the explaining
        # the end card's hold after the last word is itself a change on screen (brand.js endCard), not a scene left too long
        hold = float(S.get('outro', 0.9)) if any(ln.get('end_card') for ln in lines) else 0.0
        cuts = [at(i) if i else 0.0 for i, _ in scenes] + [dur - hold]; sgap = max(b - a for a, b in zip(cuts, cuts[1:])); lim = LONG_SCENE_GAP_S if wide else SCENE_GAP_S
        rule(sgap <= lim, f'visuals: a new scene at least every {lim:.0f} s (longest: {sgap:.1f} s)')
        illus = sum(sc.get('type') not in TEXT_SCENES for _, sc in scenes) / len(scenes)
        rule(illus >= MIN_ILLUSTRATED, f'visuals: {illus:.0%} of scenes are illustrated animations (at least {MIN_ILLUSTRATED:.0%}; text-only types: {", ".join(sorted(TEXT_SCENES))})')
        run = best = 0
        for _, sc in scenes: run = run + 1 if sc.get('type') in TEXT_SCENES else 0; best = max(best, run)
        rule(best <= MAX_TEXT_RUN, f'visuals: at most {MAX_TEXT_RUN} text-only scenes in a row (longest run: {best})')
        # variety (owner's rule, 2026-11-21: "don't reuse the same thing again and again; visuals relevant to each line"):
        # no shot kind (type, plus the hero model or the photo) twice in a row, and none filling more than a fifth of a long
        # video (a quarter of a Short). Relevance itself is judged by eye on the preview frames before the voice is made.
        kind = lambda sc: (sc.get('type') + ('-amber' if sc.get('amber') else ''), str(sc.get('model') or sc.get('commons') or sc.get('query') or sc.get('ai') or sc.get('prompt') or '') + (f"#{sc['pick']}" if sc.get('pick') else ''))
        same = [i for (i, a), (_, b) in zip(scenes, scenes[1:]) if kind(a) == kind(b)]
        rule(not same, 'variety: the same shot never twice in a row' + (f' (repeated before line(s) {", ".join(str(scenes[[j for j, _ in scenes].index(i) + 1][0]) for i in same[:5])})' if same else ''))
        counts = collections.Counter(kind(sc)[0] + (f'/{kind(sc)[1]}' if kind(sc)[1] and kind(sc)[0] == 'hero' else '') for _, sc in scenes)
        top, top_n = counts.most_common(1)[0]; share = MAX_KIND_LONG if wide else MAX_KIND_SHORT
        rule(len(scenes) < 8 or top_n <= share * len(scenes), f'variety: no single shot kind fills more than {share:.0%} of the scenes (most used: {top}, {top_n} of {len(scenes)})')
        # real pictures (owner's rule, 2026-11-21: "people see more than they listen"): the real people, companies and
        # places we talk about, as photos ("who" with "commons", or "photo"), not only drawings
        real = sum(sc.get('type') in REAL_SCENES for _, sc in scenes); need = max(1, round(MIN_REAL_LONG * len(scenes))) if wide else 1
        rule(real >= need or bool(E.get('photos_ok')), f'visuals: {real} real-photo scenes ("who" / "photo"; at least {need}{" = " + format(MIN_REAL_LONG, ".0%") + " of scenes" if wide else ""}; or engage.photos_ok with the reason)')
        if wide and S.get('chapters') and any(ln.get('scene') for ln in lines):   # 2D videos: a real photo behind every chapter's drawings, so the frame never looks empty
            bare = [c.get('title', '?') for c in S['chapters'] if not isinstance(c.get('backdrop'), dict)]
            rule(not bare or bool(E.get('photos_ok')), 'visuals: every chapter has a "backdrop" photo' + (f' (missing: {", ".join(bare[:4])}{"..." if len(bare) > 4 else ""})' if bare else ''))
    elif S.get('style') == 'studio-3d':   # one-timeline 3D videos (own shots.js) list the real photos they show in script.json "photos"
        real = len(S.get('photos', []))
        rule(real >= 1 or bool(E.get('photos_ok')), f'visuals: {real} real photos in script.json "photos" (the people, companies and places named; at least 1; or engage.photos_ok with the reason)')
    if scenes and (aiclip.ai_scenes(S) or S.get('ai_assets')):   # AI illustrations: a labelled minority of generic scenes
        n_ai, cap = len(aiclip.ai_scenes(S)), MAX_AI_LONG if wide else MAX_AI_SHORT
        rule(n_ai <= cap * len(scenes), f'AI: {n_ai} of {len(scenes)} scenes show an AI clip, plate or still (at most {cap:.0%})')
        undef = aiclip.undefined(S)
        rule(not undef, 'AI: every asset a scene uses is defined' + (f' (undefined: {", ".join(undef)}; add them to "ai_assets")' if undef else ''))
        bad = aiclip.named_in_prompts(S)
        rule(not bad, 'AI: prompts are generic, never a named real person, company, product or place' + (f' ({"; ".join(bad[:4])})' if bad else ''))
    if S.get('style') == 'studio-3d' and not wide and (str(S.get('made', '')) >= PLAN_FROM or any('act' in ln or 'cam' in ln for ln in lines)):
        # a Short is a story told by things that move and a camera that travels: plan both per line before building shots
        moves = [[m for m in re.split(r'[\s,+/]+', str(ln.get('cam', '')).lower()) if m] for ln in lines]
        no_act = [i for i, ln in enumerate(lines) if len(str(ln.get('act', '')).split()) < 2]
        no_cam = [i for i, m in enumerate(moves) if not m or any(x not in CAMS for x in m)]
        shown = lambda v: ', '.join(map(str, v[:8])) + ('...' if len(v) > 8 else '')
        rule(not no_act, 'plan: every line has "act", what moves on screen (a verb and the thing, two words or more)' + (f' (missing on line(s) {shown(no_act)})' if no_act else ''))
        rule(not no_cam, f'plan: every line has "cam", one or more of {", ".join(CAMS)}' + (f' (missing or unknown on line(s) {shown(no_cam)})' if no_cam else ''))
        main_cam = [m[0] if m else None for m in moves]
        stat = [i for i in range(1, len(lines)) if main_cam[i] == main_cam[i - 1] == 'static']
        rule(not stat, 'plan: never "static" on two lines in a row' + (f' (lines {shown([i - 1 for i in stat])} and the next)' if stat else ''))
        runs = [i for i in range(MAX_CAM_RUN, len(lines)) if main_cam[i] and len(set(main_cam[i - MAX_CAM_RUN:i + 1])) == 1]
        rule(not runs, f'plan: the same camera move on at most {MAX_CAM_RUN} lines in a row' + (f' (a third in a row at line(s) {shown(runs)}: {main_cam[runs[0]]})' if runs else ''))
    if not wide and (str(S.get('made', '')) >= PLAN_FROM or any('loop' in ln for ln in lines)):
        # watch-to-the-end rules (owner, 2026-11-25): viewers leave once the question is answered, so the answer comes last, the story turns
        # often, and the last line flows back into line 0 (a replay reads naturally, and replays count as views)
        pays_at = [i for i, ln in enumerate(lines) if ln.get('payoff')]
        rule(bool(pays_at) and at(pays_at[-1]) >= LATE_PAYOFF * dur, f'ending: the main "payoff" line starts in the last {1 - LATE_PAYOFF:.0%} of the Short' + (f' (it starts at {at(pays_at[-1]) / dur:.0%})' if pays_at else ' (no payoff line)'))
        turns = [0.0] + sorted(at(i) for i, ln in enumerate(lines) if ln.get('rehook') or ln.get('open_loop')) + [dur]
        rg = max(b - a for a, b in zip(turns, turns[1:]))
        rule(rg <= SHORT_REHOOK_S, f'ending: a "rehook" (a "but / so" turn or a new question) at least every {SHORT_REHOOK_S:.0f} s (longest stretch: {rg:.0f} s)')
        last = lines[-1]
        if str(S.get('made', '')) >= END_FROM or any(ln.get('end_card') for ln in lines):
            # owner, 2026-12-03: Shorts that stop on the payoff "just end unexpectedly", never pointing to the long video or
            # asking to subscribe, comment or share. After the payoff: 1-2 "cta": "end" lines (at most 8 s) that ask a real
            # question, ask for the subscribe, point to the full video when there is one ("link" badge), and show the end
            # card ("end_card": true); the picture holds 1.5 s after the last word ("outro") so the card is seen.
            tail = lines[pays_at[-1] + 1:] if pays_at else []; said = ' '.join(ln['text'] for ln in tail)
            rel = (S.get('upload') or {}).get('related') or {}
            rule(1 <= len(tail) <= 2 and all(ln.get('cta') == 'end' for ln in tail) and dur - at(pays_at[-1] + 1) <= END_MAX_S,
                 f'ending: 1-2 "cta": "end" lines after the payoff, at most {END_MAX_S:.0f} s' + (f' (now {len(tail)} line(s))' if len(tail) > 2 or not tail else ''))
            rule('?' in said and bool(SUB_ASK.search(said)), 'ending: the end lines ask a real question for the comments and ask viewers to subscribe')
            rule(any(ln.get('end_card') for ln in tail) and float(S.get('outro', 0.9)) >= END_HOLD_S,
                 f'ending: an end line has "end_card": true and "outro" is at least {END_HOLD_S} s (the card stays on screen)')
            if rel.get('title'):
                rule(any(ln.get('link') for ln in tail), 'ending: the full video is pointed to on an end line with "link" (e.g. "FULL VIDEO: LINK BELOW")')
        else:
            rule(bool(last.get('loop')) and not OUTRO.search(last['text']) and (not pays_at or pays_at[-1] >= len(lines) - 2),
                 'ending: the last line has "loop": true, is no goodbye or "subscribe" outro, and follows the payoff directly (any end question woven into it)')
        # owner, 2026-12-01: endings that stopped mid-sentence ("..., because") to run into line 0 felt cut off;
        # the last line is a complete sentence, and the loop comes from the picture (last frame matching frame 0)
        rule(last['text'].rstrip().rstrip('"\u201d\'').endswith(('.', '?', '!', '।')),   # । is the Devanagari full stop
             f'ending: the last line is a complete sentence ending in . ? or ! (no cliff-hanger fragment): "{last["text"][-60:]}"')
    # captions must show what is spoken (2026-12-01: a re-written ending kept its old caption words on screen); spoken
    # spellings ("Temz" for Thames) mark the line "caps_ok": true; script.json "written" spellings (UPI for the spoken
    # "यूपीआई") count as spoken. Shorts only: long videos paraphrase captions on purpose.
    if not wide:
        sw = lambda t: re.findall(r"[a-z']+", t.lower().replace('\u2019', "'"))
        stray = [(i, [x for x in sw(ln['caps'].replace('*', ' ').replace('|', ' ')) if len(x) > 2 and x not in ' '.join(sw(written(ln['text'], S)))])
                 for i, ln in enumerate(lines) if ln.get('caps') and not ln.get('caps_ok')]
        stray = [(i, m) for i, m in stray if m]
        rule(not stray, 'captions: every caption word is spoken in its line' + (f' (line {stray[0][0]} shows {", ".join(stray[0][1])}; {len(stray)} line(s) in all; mark a spoken spelling "caps_ok": true)' if stray else ''))
    # storytelling: an open question early, answered late (Shorts too since 2026-11-21: suspense keeps people to the end)
    opens = [at(i) for i, ln in enumerate(lines) if ln.get('open_loop')]; pays = [at(i) for i, ln in enumerate(lines) if ln.get('payoff')]
    o_by, p_from = (0.2, 0.7) if wide else (0.25, 0.5)
    rule(any(t <= o_by * dur for t in opens) and any(t >= p_from * dur for t in pays),
         f'story: an "open_loop" line (a question the video promises to answer) in the first {o_by:.0%} and its "payoff" line in the last {1 - p_from:.0%}')
    if wide:   # a re-hook ("rehook": true) at least every 90 s
        hooks = [0.0] + sorted(at(i) for i, ln in enumerate(lines) if ln.get('rehook') or ln.get('open_loop')) + [dur]
        rg = max(b - a for a, b in zip(hooks, hooks[1:]))
        rule(rg <= REHOOK_GAP_S, f'story: a re-hook ("rehook": true: a story beat or new question) at least every {REHOOK_GAP_S:.0f} s (longest: {rg:.0f} s)')
    # monetisation safety: YouTube refuses mass-produced / repetitive content, so compare with the other videos made in the
    # last 7 days next to this one (same parent folder): title and hook sentence must not be near copies
    import difflib, time
    # keep letters of every script: the old [^a-z0-9 ] filter emptied Hindi lines, and two empty lists compared as identical
    # (every Hindi video "copied" every other, 2026-11-24); Devanagari vowel signs are kept explicitly (\w drops them)
    words = lambda t: re.sub(r'[^\w\sऀ-ॿ]', '', str(t).lower().replace('#shorts', '')).split()
    sim = lambda a, b: difflib.SequenceMatcher(None, words(a), words(b)).ratio()
    clash = []; ask = lambda X: next((l['text'] for l in X['lines'] if l.get('cta') == 'mid'), '')
    for o in P.resolve().parent.glob('*/script.json'):
        if o.parent == P.resolve() or time.time() - o.stat().st_mtime > REPEAT_DAYS * 86400: continue
        try: OS = json.loads(o.read_text())
        except ValueError: continue
        if not OS.get('lines'): continue
        for what, mine, theirs in (('title', S.get('title', ''), OS.get('title', '')), ('hook', lines[0]['text'], OS['lines'][0]['text']),
                                   ('comment question', ask(S), ask(OS))):
            if mine and theirs and sim(mine, theirs) >= REPEAT_SIM: clash.append(f'{what} like {o.parent.name}')
    # videos whose folders were removed after upload (clean.py --remove) live on as fingerprints in channel/published.json
    reg = P.resolve().parent.parent / 'channel/published.json'
    for d in (json.loads(reg.read_text()) if reg.exists() else []):
        try: age = (time.time() - time.mktime(time.strptime(d['date'], '%Y-%m-%d'))) / 86400
        except (KeyError, ValueError): continue
        if age > REPEAT_DAYS or d['name'] == P.resolve().name: continue
        for what, mine, theirs in (('title', S.get('title', ''), d.get('title', '')), ('hook', lines[0]['text'], d.get('hook', '')), ('comment question', ask(S), d.get('ask', ''))):
            if mine and theirs and sim(mine, theirs) >= REPEAT_SIM: clash.append(f"{what} like {d['name']} (published)")
    rule(not clash, 'unique: no near-copy of a title, hook or comment question from the last 7 days' + (f' ({"; ".join(clash)})' if clash else ''))
    # look-alike gate (owner, 2026-11-22: "2D and 3D videos feel repeated: same objects, same way of explanation"): the
    # variety gate above only looked inside one video, so two Shorts built from the same scene menu passed. Compare the
    # mix of scene kinds with every recent video of the same format; the host's CTA and real photos are meant to recur.
    mine = scene_kinds(S)
    if mine:
        same = []
        others = [(o.parent.name, json.loads(o.read_text())) for o in P.resolve().parent.glob('*/script.json')
                  if o.parent != P.resolve() and time.time() - o.stat().st_mtime <= LOOKALIKE_DAYS * 86400]
        others += [(f"{d['name']} (published)", d) for d in (json.loads(reg.read_text()) if reg.exists() else []) if d.get('scenes') and d['name'] != P.resolve().name]
        for name, X in others:
            if (X.get('format') == 'wide') != wide: continue
            if str(X.get('lang', 'en'))[:2] != str(S.get('lang', 'en'))[:2]: continue   # a translation for the other channel keeps its original's scenes on purpose
            theirs = collections.Counter(scene_kinds(X) if X.get('lines') else X.get('scenes', []))
            share = sum(min(n, theirs[k]) for k, n in collections.Counter(mine).items()) / len(mine)
            if share > LOOKALIKE_MAX: same.append(f'{share:.0%} like {name}')
        rule(not same, f'fresh look: at most {LOOKALIKE_MAX:.0%} of the scene kinds shared with any recent video of this format'
                       + (f' ({"; ".join(same)}: build scenes for this story instead of reusing the same menu)' if same else ''))
    hook_gate(S, lines, L['lines'], rule, wide)
    if E.get('series'): rule(bool(ends) and E['series'].get('part', 0) >= 1, f'series part {E["series"].get("part")} of {E["series"].get("of")}: the end CTA points to the next part')

    print('\n'.join(notes + fails))
    if a.estimate: print(f'(estimated timing, {dur:.0f} s; beat gap {gap:.1f} s of {beat_gap:.0f} allowed' + (': CLOSE, recheck after voice.py)' if abs(gap - beat_gap) < 2.5 else ')'))
    print('ENGAGE OK' if not fails else 'ENGAGE FAILED'); sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
