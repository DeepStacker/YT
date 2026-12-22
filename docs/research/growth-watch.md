# Growth watch: the fastest-growing channels in our lanes (started 2026-12-18)

**Why:** the owner, 18 Dec: "find out the highly growing channel on US or high paying country... their content type, their
engagement... keep updated with that, every day so that we can grow our channel. For English, and do the same thing for
Hindi channel in India." Growth to monetisation comes first.

**How it stays current:** `channel/growth_watch.py` runs daily (routine `growth-watch`). It reads the watchlist
`channel/growth-watch.json` (16 English, 15 Hindi channels, plus ours) through the YouTube Data API, about 35 quota
units a day. It writes `channel/growth/<date>.md`: subscriber gains since the last run and over 7 days, and the 12 new
videos per language that are earning views fastest. When vidIQ credits allow (about 150 a month, 5 per search), one
breakout-channel scan a day (alternating English and Hindi, `vidiq_channel_search` with `breakoutChannel`, sorted by
30-day subscriber growth) adds new channels to the watchlist. This file keeps only the lessons; the numbers live in the
daily reports.

## What is growing (18 Dec 2026, vidIQ channel search + first growth report)

### English (channels based in the US, UK, Canada, Australia)
A wave of new **faceless 3D "how/why it works" Shorts channels** started between Sep and Nov 2026 and is growing fast:

| Channel | Started | Subs | Avg views | Format |
|---|---|---|---|---|
| OddFrame | Nov 2025 | 224 K | 1.8 M | Blender 3D, one "why" question about a machine, 60-85 s, about 4 a day, real human voice |
| The Why Side | Sep 2026 | 91 K | 1.5 M | 3D everyday-object "why", ~54 s, 2 a day |
| Fact Me? Fact You! | Sep 2026 | 54 K (+2,180 % in 30 days) | 820 K | quick animated science/history, ~40 s |
| Low Poly Films | Oct 2026 | 42 K | 520 K | low-poly 3D, how a road/building is built, daily |
| Marshal Iron | Feb 2026 | 26 K | 2.1 M | 3D cutaway stories (famous escapes), only 14 videos, ~20 h each |
| DSquare Lab | Oct 2026 | 13 K | 470 K | 3D survival stories "built one fix at a time" (our problem-fix chain) |
| Algo Picks | Nov 2026 | 8 K (+810 %) | 256 K | 3D how-it-works: military, aerospace, accidents, 36 in 30 days |

This week's best (views per hour): OddFrame "Why Pipe Fitters Fill Pipes With Sand" 6.5 M in 1.8 days (48 s); Ducktorate
"Let's build something that can hide under the sea" 3.1 M in 4 days; Built From Scraps / Mildly Informed "How a shopping
cart becomes a coaster", "How a flatbed becomes a car carrier" (1-1.5 M); DSquare Lab "What if a jumbo jet was made of
concrete?". Long form: Exploded Works "How AI Actually Works (3D)", 28 min, 600 K in 3 days.

### Hindi (India)
The same wave in Hindi, bigger:

| Channel | Started | Subs | Avg views | Format |
|---|---|---|---|---|
| FACT RADAR | Sep 2026 | 1.05 M (+191 % in 30 days) | 2.7 M | Hindi 3D mega-engineering, **~150 s**, 1 a day, paradox-question titles |
| Kam Ki Bat Studio | Apr 2026 | 392 K | 4.1 M | 3D/CGI how everyday things are made, ~2 min |
| 3D Eye | Nov 2025 | 252 K | 2.2 M | simple 3D Hindi explainers of tech and current topics |
| Karigar Ai Studio | Aug 2026 | 30 K (+371 %) | 295 K | Indian products, factory to finished, ~90 s |
| explore with Ali | Nov 2026 | 23 K (+1,356 %) | 1.3 M | science facts, ~2.5 min, 14 videos |
| (निर्माण) Nirmaan | Jun 2026 | 9 K (+217 %) | 267 K | 3D construction/engineering, 60-90 s, sourced facts |

This week's best: FACT RADAR "Helicopter में Pilot सीट लेकर ऊपर उड़े तो पंखे से कटता क्यों नहीं? 😱" 4.4 M in 4 days;
"गहरे समंदर के बीच बिना सीमेंट के सिर्फ़ रेत से पूरा शहर कैसे बनाते हैं?" 4.0 M; "६० टन का Tank कीचड़ में धँसता क्यों नहीं?"
1.2 M in 2 days; "Spaceship जलकर राख क्यों नहीं होता?"; SCI XRAY "Fighter Jet के पंख में ईंधन, फिर गोली लगने पर ब्लास्ट क्यों नहीं?".

## Lessons (what we change or test)
1. **Our lane is the growing lane.** Faceless 3D "how/why it works" is the fastest-growing format in both languages right
   now; we are making the right kind of video. The difference is volume and the question.
2. **Title = one paradox question about a big, famous or everyday thing**: "Why doesn't X happen?" / "Why do they do
   this strange thing?" (EN: "Why pipe fitters fill pipes with sand"; HI: "...क्यों नहीं? 😱"). The video answers it with
   the mechanism. Our titles are "How X Works": test the paradox form on the next Shorts in both languages.
3. **Volume:** the winners post 1-4 Shorts a day; we post about 2-3 English Shorts a week and 1-2 Hindi a day. Faster
   builds (Kokoro for English, the 3D kit from the jet and wing Shorts) let us raise the English rate.
4. **Hindi Shorts run long:** FACT RADAR's hits are 140-155 s; Kam Ki Bat ~2 min; Karigar ~90 s. Our rule caps Shorts at
   60 s (90 s with a reason) because *our* viewers watched only 16-23 s (decisions 2026-12-12). This conflicts with what
   the fastest Hindi channel does: **owner's decision needed** before testing a 2-2.5 min Hindi Short.
5. **Build-up / transformation Shorts** ("How a flatbed becomes a car carrier", "Let's build something that...") are a
   second English format that is breaking out; it fits our 3D kit; 20 Dec it broke out in India too (3D Eye "How to Build a
   Nuclear Bunker", 6.2 M in 1.2 days, +13 K subs): worth one Hindi build-up Short.
6. **Real stories in 3D** (Marshal Iron: escapes; DSquare: survival, one fix at a time) reach 2 M per video with few
   uploads: the same thriller spine the owner asked for in long videos.
7. Engagement on these Shorts is 1-4 % (likes + comments / views); the Hindi ones run higher (3-6 %).
8. **"What if" on a machine, in 2 min** (22 Dec): "What If a Jumbo Jet Were 10× Bigger?" 6.1 M in under two days on a
   4 K-sub channel started this month; "What if two bullets collide head-on inside the barrel" 8.8 M. Fantasy question,
   real mechanism: our lane and our aviation 3D kit. Next English and Hindi Shorts test it.

## Daily routine (routine `growth-watch`)
1. `.agents/skills/faceless-shorts/scripts/py channel/growth_watch.py`
2. Read the report. Note in the production routine's topic choice any new video earning well above its channel's usual
   (a topic, a title pattern, a length) and test the pattern on our next Short, never copying the video.
3. If vidIQ has credits: one breakout scan (alternate English/Hindi), add any new fast channel in our lanes to
   `channel/growth-watch.json` with its "why".
4. Report to the owner in one or two lines only when something changes our plan.
