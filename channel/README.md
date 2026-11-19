# Channel identity

Brand assets and text for the YouTube channel (English, US/UK viewers; tech, AI and money explainers).
Art is drawn by `src/main.js` with the video kit, from the `brand` block in `script.json`:

    node ../.agents/skills/faceless-shorts/tools/capture.mjs frames art "0,1"    # t0 = icon, t1 = banner (rename them)

| File | Use |
|---|---|
| `art/icon.png` | profile picture, 800x800 (YouTube crops it to a circle) |
| `art/banner.jpg` | banner, 2560x1440; only the centre 1546x423 shows on every device (`art/banner-safe-area-preview.jpg`) |

## Live channel (created 2026-11-16)

- **URL:** https://www.youtube.com/@PeeltheStack · **Channel ID:** UCIzIsWk8Q87xpJHTaD5DfZA
- A brand-account channel on the owner's Google account, next to their older channel "Stockify".
- Studio: https://studio.youtube.com/channel/UCIzIsWk8Q87xpJHTaD5DfZA
- Set so far: name, handle, banner, picture, description. Not set yet: keywords, country, links, video watermark, upload defaults, phone verification (needed for custom thumbnails and videos over 15 minutes).

## Text

- **Name:** Peel the Stack · **Handle:** @PeeltheStack
- **Tagline:** Tech, AI and money, one layer at a time.
- **Description:**
  Peel the Stack explains tech, AI and money in plain English, one layer at a time.
  Each video takes one thing you use or hear about every day, shows how it really works, where it breaks, and what
  careful teams do about it. Animated, fact-checked, with sources in every description.
  (Add a "New here? Start with …" line once the first video is public.)
- **Keywords:** AI explained, artificial intelligence, tech explained, how it works, prompt injection, RAG, AI agents,
  personal finance explained, money explained, animated explainer
- **Country:** set by the owner's account · **Audience:** not made for kids · **Language:** English

Runner-up handles that were free on 2026-11-16: @plainlayers, @underthelayers, @howaibreaks, @simplylayered, @explainedinlayers.

## Upload routine (worked on 2026-11-16 with `videos/nova-en`)

1. The owner drags the MP4 into YouTube Studio (Create → Upload videos) on the Peel the Stack channel; the browser tool
   cannot upload files over 10 MB. The custom thumbnail can go in at the same time.
2. Claude opens the draft (Content → Edit draft) and sets: title; description (summary, the mid-video question, next-video
   line, CHAPTERS and SOURCES from `renders/<name>.upload.txt`, hashtags); "No, it's not made for kids"; visibility **Private**; Save.
3. Subtitles: `studio.youtube.com/video/<id>/translations` → set the video language → Add language → English → Add →
   Upload file → With timing → send `renders/<name>.srt` to the dialog's file input (never click Continue: it opens a
   native file picker) → Publish. The Subtitles "Add" in the upload dialog is disabled until the upload finishes.
4. Add a row to `docs/video-metrics.csv`. Make the video Public only when the owner says so.

5. Shorts under 10 MB: Claude sends the MP4 to the Upload dialog's file input itself (`…/videos/upload?d=ud`), adds `#shorts` and a link to the full video. Linking a Short to its long video ("Related video") needs YouTube's one-time verification, which only the owner can do; until then the link goes in the description. `videos/short-ai-forgets` went up 2026-11-18; next, one a day from 2026-11-19, alternating dark and bright: `videos/dark-file-01`, `videos/short-one-update`, `videos/dark-file-02` (upload `renders/dark-file-02.small.mp4`), a bright Short, `videos/dark-file-03` (upload `renders/dark-file-03.small.mp4`), then the rest below. Order detail: `videos/dark-file-01` (one-video test of the dark look, see `docs/content-plan.md` §10; upload `renders/dark-file-01.small.mp4`), `videos/short-one-update` (upload `renders/short-one-update.small.mp4`), `videos/short-ai-dice` (long video https://youtu.be/Nf1P2onTbBI), `videos/short-empty-record` (the two outage Shorts link https://youtu.be/SRuIAOAHO3E). All end on a Subscribe ask with a specific reason. Studio deep links (`/videos/upload`, `/analytics/...`) can show "Oops, something went wrong"; open `studio.youtube.com` and use the left menu instead.

## First analytics read (2026-11-18, data to 2026-11-16)
136 views, 0.5 watch hours, 0 subscribers. Long videos: 736 thumbnail impressions, 0.5% click-through (per video 0-1.0%), 11 views. Shorts: 125 views, about 33% average viewed on the best one. Reading: YouTube is showing the long videos but almost nobody clicks, so titles and thumbnails are the first thing to fix; Shorts lose viewers in the opening seconds. Sample is small; re-read after each change.

## Packaging change (2026-11-18)
After the first read, all six long videos got new thumbnails (picture layout: one colour and one picture per video, no host; script.json `"thumb"`, old spec kept as `"thumb_host"`, old image as `renders/<name>.thumb-host.jpg`) and five got new titles that lead with the surprising fact. YouTube's thumbnail A/B test needs the owner's one-time verification, so this was a straight swap: compare click-through from 2026-11-18 on with the 0.5% before. Shorts now open on a `punch` scene (full-colour frame, huge words, no fade-in). New long videos wait until the click rate moves.

## Second read (2026-11-18, about 2 days in)
The first Short with the punch opening held 84.6% of its length on average in its first 13 hours (9 views), against 33% for the best old opening; old Shorts lost 56% of viewers to a swipe. Shorts are 124 of 135 views, and 94% of those come from the Shorts feed, so the feed is where subscribers will come from. Money and big-number topics lead ($80B loss, 5 drops). Zero subscribers at about 200 views is expected (Shorts typically convert well under 1%); the lever is more feed views, which follow from retention. So: punch opening on every Short, and full-colour `punch` frames for the big beats mid-video too, not only at the start (first used in `short-one-update` and `short-empty-record`).

## Dark Files playlist (2026-11-18)
Public playlist "Dark Files: True Stories of Tech Gone Wrong", sorted oldest first so the files play in order
(Studio: https://studio.youtube.com/playlist/PLQ1NWZ1mcDv8/videos). Every Dark File goes into it when published, in
number order: `videos/dark-file-01` (Bing "Sydney"), `videos/dark-file-02` (Arup deepfake call), `videos/dark-file-03` (Air Canada chatbot), `videos/dark-file-04` (Binance heist, Public 2026-11-18: https://youtube.com/shorts/8c-XM8xf7fs). Each one is voiced with the
emotion engine, loops (the last line runs into the first, no fade) and ends "Subscribe for File N+1". Status: a test of
the dark look (`docs/content-plan.md` §10).

## Hot-topic Short (2026-11-18)
`python3 channel/topics.py` (2026-11-18) showed outage news far ahead of anything else in our niche (CNN videos at
0.7-1.8 million views a day). `videos/short-outage-week` ("5 Giants Went Down in 6 Days. Was It an Attack?") covers the
Microsoft / air traffic control / JPMorgan / Apple / NSA outages of 12-17 Nov 2026, links our outage video, and went Public
on 2026-11-18 (https://youtube.com/shorts/plehfppqxIg). Facts move fast: re-check the FAA and NSA investigations
before any follow-up.

## Studio settings for a US/UK/Australia audience (2026-11-18)
Ad rates follow where each **viewer** is, not the channel's country, so the audience is reached through language,
topics and timing. Set in Studio → Settings → Upload defaults: visibility Public, category Science & Technology, video
language and title/description language English (United States), comments on. Default title and description stay
empty (they would mix into each upload's own text).
**Country of residence** (Settings → Channel → Basic info) must be the owner's real country: it drives tax, identity
and payments. The owner sets it. Until it is set, the Earn page shows nothing else.
**Posting time:** aim for US morning / UK evening, roughly 6:30–9:30 pm India time.
**At 1,000 subscribers** (plus 4,000 watch hours or 10M Shorts views): the owner applies in Earn, accepts the
Partner Program terms and links AdSense (legal terms, bank and tax details: owner only).

## Channel configuration status (2026-11-18)
Done: country of residence India (set by the owner); channel keywords (AI explained, how AI works, ChatGPT, artificial
intelligence, AI news, tech explained, cybersecurity, deepfake, tech stories, Dark Files, internet outage, AI bubble,
tech and money, Peel the Stack); upload defaults (above); channel not made for kids; interest-based ads ON (turning them
off cuts revenue); clips allowed; third-party AI training off. Intermediate features enabled (custom thumbnails,
videos over 15 min). Earn shows eligibility progress and YouTube notifies at eligibility.
Owner to do: **Advanced features** (Settings → Channel → Feature eligibility → Access features: video verification
or valid ID). It unlocks applying for monetization, the Short → long video "Related video" link, clickable
description links, title/thumbnail A/B tests and more daily Shorts. Then link every Short to its long video.
Google Ads linking (Settings → Channel → Advanced) is only for paid promotion with an existing Google Ads account;
not set.

## Advanced features: ID in review (2026-11-19 00:15 IST)
The owner submitted the Advanced-features verification; Studio says the ID review usually takes about 24 hours. When it
clears, set "Related video" on each Short (Studio → video → Details → Related video):
short-dollar-car jNnkWSj8GKg → bylMDLdZTPg (nova-part-2) · short-five-drops → zOnnGjTMiBM (ai-water-power) ·
short-eighty-billion tIprWXfi_tU → -fDkJTlkd8E (ai-bubble) · short-ai-forgets AgQdOCFjW8k → Nf1P2onTbBI (chatgpt-next-word) ·
short-outage-week plehfppqxIg → _e9X7QZwv3c (outage-week long) · short-gas-two-dollars → 94e0FmHHuAQ (gas-stations) · dark-file-01 z0O2JrwV098 → Nf1P2onTbBI ·
dark-file-02 AQY9atHY6IE → bylMDLdZTPg · dark-file-03 nW-Bjavx124 → g_zxnJ4AhcQ (nova-en) · dark-file-04 8c-XM8xf7fs → bylMDLdZTPg · dark-file-05 0h0IR-3g6gM → SRuIAOAHO3E.
Then start title/thumbnail A/B tests on the long videos. Next Short to post (20 Nov; the GTA 6 Dark File took 19 Nov): `videos/short-one-update`
(6:30–9:30 pm IST, US morning).

## Why no real viewers yet, and the plan (2026-11-19)
The 4 subscribers are the owner's own accounts, so the channel has no real audience yet. Data (to 17 Nov): 188 views,
66 unique viewers, 78% from suggestions, 7% from search, nothing external; each new Short gets a smaller test group
because earlier Shorts lost 56% of viewers to a swipe. Plan: (1) search-led long videos on hot topics (first:
`videos/outage-week`, the owner drags the 29 MB file into Studio; Claude then sets thumbnail, subtitles, chapters are in
the description); (2) one Short a day at 6:30-9:30 pm IST; (3) the owner shares each video outside YouTube using
`channel/share-posts.md`; (4) judge after 4-6 weeks of steady posting, not after 3 days.

## Weekly numbers routine (from 2026-11-20)
Every week (next: 2026-11-27): Claude opens Studio → Analytics → Advanced mode (28 days, by video: views, average
percentage viewed, stayed to watch, subscribers), saves the table as JSON with each video's ID, and runs
`python3 channel/metrics_import.py <table.json>`. That updates `docs/video-metrics.csv` and appends a dated row per video to
`docs/video-metrics-history.csv`. Then re-read `docs/content-plan.md` §12 and adjust the next week's topics and the
volume ramp (AGENTS.md, Publishing). Studio data lags about 2 days.
