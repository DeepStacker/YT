# Channel identity

Brand assets and text for the YouTube channels (English, US/UK viewers, and Hindi): "How things really work".
Art is drawn by `src/main.js` with the video kit, from the `brand` block in `script.json`:

    node ../.agents/skills/faceless-shorts/tools/capture.mjs frames art "0,1"    # t0 = icon, t1 = banner (rename them)

| File | Use |
|---|---|
| `art/icon.png` | profile picture, 800x800 (YouTube crops it to a circle) |
| `art/banner.jpg` | banner, 2560x1440; only the centre 1546x423 shows on every device (`art/banner-safe-area-preview.jpg`) |
| `art/banner-hi.jpg` | the Hindi channel's banner, from `brand_hi` |
| `art/facebook-cover.jpg` | Facebook Page cover, 1640x624: the banner's centre, `ffmpeg -i art/banner.jpg -vf crop=1900:723:330:391,scale=1640:624` (uploaded by hand: Page → Edit cover photo) |

Brand mark (2026-11-20, replaced the cartoon-face icon the owner found unfit): three isometric layers (blue, green,
yellow) on navy, the top layer's corner peeling back: the channel name as a picture, readable as a 48 px circle. The
banner repeats it with the name, tagline and topic chips (`brand.topics`: the active series, inside / invented / survive, since 2026-12-05; the old tech/money/dark-files chips were retired with those niches). Apply after a redesign: the banner with
`scripts/py .agents/skills/faceless-shorts/scripts/youtube.py banner`; the picture has no API, so upload `art/icon.png`
in Studio → Customization → Profile → Picture → Change, then Publish. The mark's drawing code lives once, in
`.agents/skills/faceless-shorts/shared/src/core/brand.js`: the channel art and the watermark burned into every video
both use it (2026-11-21); `youtube.py watermark` sets `art/icon.png` as YouTube's clickable channel watermark.

## Live channel (created 2026-11-16)

- **URL:** https://www.youtube.com/@PeeltheStack · **Channel ID:** UCIzIsWk8Q87xpJHTaD5DfZA
- **Hindi channel (created 2026-11-22):** Peel the Stack Hindi, https://www.youtube.com/@PeeltheStackHindi · **Channel ID:** UCKRcTYLekStd6G0171NQVNg (Brand Account under the same Google account; switch channels in Chrome via youtube.com/channel_switcher)
  - Customised 2026-11-23: Hindi banner (`art/banner-hi.jpg`, from `script.json` "brand_hi": `QS='&brand=hi' node ../.agents/skills/faceless-shorts/tools/capture.mjs frames art-hi "1"`), the same profile picture and video watermark as the English channel, a Hindi description and keywords, country India, links (English channel, blog), and home-page shelves (recent uploads; the "क्या अभी खरीदें?" playlist). The description and keywords go through `channels.update` with `defaultLanguage` left as is: changing it in the same call made YouTube silently drop the whole update. The channel also carries an `hi_IN` localization whose description is what viewers see: update `localizations` too, or the new text never shows (found 2026-12-05). Upload defaults: category Science & Technology, video and title language Hindi. Phone-verified by the owner 2026-11-23 (custom thumbnails now work). Watermark shows for the entire video.
- A brand-account channel on the owner's Google account, next to their older channel "Stockify".
- Studio: https://studio.youtube.com/channel/UCIzIsWk8Q87xpJHTaD5DfZA
- Banner text fitted to the 1546x423 safe area on 2026-11-23 (before, phones cut "STACK" and the tagline). Set so far: name, handle, banner, picture, description. Not set yet: keywords, country, links, video watermark, upload defaults, phone verification (needed for custom thumbnails and videos over 15 minutes).
- Advanced features (phone verification) enabled by the owner on 2026-11-21: higher daily upload limit, custom thumbnails, long uploads, external links.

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

## Upload routine (worked on 2026-11-16 with `SKILL/references/nova-en`)

1. The owner drags the MP4 into YouTube Studio (Create → Upload videos) on the Peel the Stack channel; the browser tool
   cannot upload files over 10 MB. The custom thumbnail can go in at the same time.
2. Claude opens the draft (Content → Edit draft) and sets: title; description (summary, the mid-video question, next-video
   line, CHAPTERS and SOURCES from `renders/<name>.upload.txt`, hashtags); "No, it's not made for kids"; visibility **Private**; Save. (Historical manual route: uploads now go through `youtube.py upload --at <slot>`, scheduled Public per AGENTS.md.)
3. Subtitles: `studio.youtube.com/video/<id>/translations` → set the video language → Add language → English → Add →
   Upload file → With timing → send `renders/<name>.srt` to the dialog's file input (never click Continue: it opens a
   native file picker) → Publish. The Subtitles "Add" in the upload dialog is disabled until the upload finishes.
4. Add a row to `docs/video-metrics.csv`. Superseded 2026-11-20: finished, checked videos go Public on schedule (AGENTS.md, Publishing).

5. Shorts under 10 MB: Claude sends the MP4 to the Upload dialog's file input itself (`…/videos/upload?d=ud`), adds `#shorts` and a link to the full video. Linking a Short to its long video ("Related video") needs YouTube's one-time verification, which only the owner can do; until then the link goes in the description. `short-ai-forgets` (published; folder removed after upload) went up 2026-11-18; next, one a day from 2026-11-19, alternating dark and bright: `dark-file-01` (published; folder removed after upload), `short-one-update` (published; folder removed after upload), `dark-file-02` (published; folder removed after upload) (upload `renders/dark-file-02.small.mp4`), a bright Short, `dark-file-03` (published; folder removed after upload) (upload `renders/dark-file-03.small.mp4`), then the rest below. Order detail: `dark-file-01` (published; folder removed after upload) (one-video test of the dark look, see `docs/content-plan.md` §10; upload `renders/dark-file-01.small.mp4`), `short-one-update` (published; folder removed after upload) (upload `renders/short-one-update.small.mp4`), `short-ai-dice` (published; folder removed after upload) (long video https://youtu.be/Nf1P2onTbBI), `short-empty-record` (published; folder removed after upload) (the two outage Shorts link https://youtu.be/SRuIAOAHO3E). All end on a Subscribe ask with a specific reason. Studio deep links (`/videos/upload`, `/analytics/...`) can show "Oops, something went wrong"; open `studio.youtube.com` and use the left menu instead.

## First analytics read (2026-11-18, data to 2026-11-16)
136 views, 0.5 watch hours, 0 subscribers. Long videos: 736 thumbnail impressions, 0.5% click-through (per video 0-1.0%), 11 views. Shorts: 125 views, about 33% average viewed on the best one. Reading: YouTube is showing the long videos but almost nobody clicks, so titles and thumbnails are the first thing to fix; Shorts lose viewers in the opening seconds. Sample is small; re-read after each change.

## Packaging change (2026-11-18)
After the first read, all six long videos got new thumbnails (picture layout: one colour and one picture per video, no host; script.json `"thumb"`, old spec kept as `"thumb_host"`, old image as `renders/<name>.thumb-host.jpg`) and five got new titles that lead with the surprising fact. YouTube's thumbnail A/B test needs the owner's one-time verification, so this was a straight swap: compare click-through from 2026-11-18 on with the 0.5% before. Shorts now open on a `punch` scene (full-colour frame, huge words, no fade-in). New long videos wait until the click rate moves.

## Second read (2026-11-18, about 2 days in)
The first Short with the punch opening held 84.6% of its length on average in its first 13 hours (9 views), against 33% for the best old opening; old Shorts lost 56% of viewers to a swipe. Shorts are 124 of 135 views, and 94% of those come from the Shorts feed, so the feed is where subscribers will come from. Money and big-number topics lead ($80B loss, 5 drops). Zero subscribers at about 200 views is expected (Shorts typically convert well under 1%); the lever is more feed views, which follow from retention. So: punch opening on every Short, and full-colour `punch` frames for the big beats mid-video too, not only at the start (first used in `short-one-update` and `short-empty-record`).

## Dark Files playlist (2026-11-18)
Public playlist "Dark Files: True Stories of Tech Gone Wrong", sorted oldest first so the files play in order
(Studio: https://studio.youtube.com/playlist/PLQ1NWZ1mcDv8/videos). Every Dark File goes into it when published, in
number order: `dark-file-01` (published; folder removed after upload) (Bing "Sydney"), `dark-file-02` (published; folder removed after upload) (Arup deepfake call), `dark-file-03` (published; folder removed after upload) (Air Canada chatbot), `dark-file-04` (published; folder removed after upload) (Binance heist, Public 2026-11-18: https://youtube.com/shorts/8c-XM8xf7fs). Each one is voiced with the
emotion engine, loops (the last line runs into the first, no fade) and ends "Subscribe for File N+1". Status: a test of
the dark look (`docs/content-plan.md` §10).

## Hot-topic Short (2026-11-18)
`python3 channel/topics.py` (2026-11-18) showed outage news far ahead of anything else in our niche (CNN videos at
0.7-1.8 million views a day). `short-outage-week` (published; folder removed after upload) ("5 Giants Went Down in 6 Days. Was It an Attack?") covers the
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
**Posting time:** Shorts at 18:30, 23:00 and 01:00 UTC, long videos at 20:00 UTC (AGENTS.md, 2026-11-22); the Hindi channel 19:00-22:00 IST.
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
Then start title/thumbnail A/B tests on the long videos. Next Short to post (20 Nov; the GTA 6 Dark File took 19 Nov): `short-one-update` (published; folder removed after upload)
(historical; the slots are now Shorts at 18:30, 23:00 and 01:00 UTC, long videos at 20:00 UTC (AGENTS.md, 2026-11-22)).

## Why no real viewers yet, and the plan (2026-11-19)
The 4 subscribers are the owner's own accounts, so the channel has no real audience yet. Data (to 17 Nov): 188 views,
66 unique viewers, 78% from suggestions, 7% from search, nothing external; each new Short gets a smaller test group
because earlier Shorts lost 56% of viewers to a swipe. Plan: (1) search-led long videos on hot topics (first:
`outage-week` (published; folder removed after upload), the owner drags the 29 MB file into Studio; Claude then sets thumbnail, subtitles, chapters are in
the description); (2) one Short a day (then; now 3 a day in US/UK slots); (3) the owner shares each video outside YouTube using
`channel/share-posts.md`; (4) judge after 4-6 weeks of steady posting, not after 3 days.

## Weekly numbers routine (from 2026-11-20)
Every week (next: 2026-11-27): Claude opens Studio → Analytics → Advanced mode (28 days, by video: views, average
percentage viewed, stayed to watch, subscribers), saves the table as JSON with each video's ID, and runs
`python3 channel/metrics_import.py <table.json>`. That updates `docs/video-metrics.csv` and appends a dated row per video to
`docs/video-metrics-history.csv`. Then re-read `docs/content-plan.md` §12 and adjust the next week's topics and the
volume ramp (AGENTS.md, Publishing). Also run `youtube.py shelve --dry-run` (then without `--dry-run` if it lists any): every published video must sit in its series playlist. Studio data lags about 2 days; `youtube.py stats` (API) lags 2-3 days and covers fewer recent videos, so use it for older weeks and the Studio table for the latest.

## Community posts (from 2026-11-21, owner: "focus on our community")
YouTube has no API for posts: Claude posts in the owner's signed-in Chrome at youtube.com/@PeeltheStack/posts.
Routine, one post a day, rotating:
- **Poll** that picks a future video ("Which company should I decode next?"), then make the winner and say so.
- **Quiz** teasing the next video with a real, sourced number, answered in the explanation.
- **Image post** with a frame from a new video and one surprising line, on the day it goes live (links in posts need
  the advanced features, enabled 2026-11-21).
- **Question** that invites stories ("What's the most you've paid for an in-game item?"), replied to by Claude.
Every number in a post is sourced like a video's; no bait. Log each post here.
Posted: 2026-11-21 poll "Which company should I decode next?" (Amazon, Apple, Tesla, Netflix); 2026-11-21 quiz
"What does ONE machine that prints AI chips cost?" (answer: ~$200M EUV, ~$400M High-NA, reported).

## Operations dashboard

`python3 channel/dashboard/server.py` opens a local page (127.0.0.1) with the numbers, the video board (Building / Ready / Scheduled / Published / Held), the owner's to-dos, income status, and the owner's Upload button. See `channel/dashboard/README.md`.
