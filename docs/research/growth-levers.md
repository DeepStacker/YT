# Growth levers for a new faceless channel: what YouTube says and what the data shows (2026-11-26)

Scope: only new material. Hooks, retention, packaging, competitor channels and topic demand are in
`docs/engagement-research.md`, `docs/research/competitor-channels.md` and `docs/research/youtube-demand.md`.

Method and limits: web search only, no sign-in, no browser. Each finding carries a source and a grade:
**Official** (YouTube or Google's own page or staff), **Data-backed** (a published study with numbers),
**Anecdotal** (creator or vendor claims). Several searches returned only vendor blogs; where YouTube's own
page was not reachable, the finding says so. YouTube publishes no ranking weights, test-batch sizes or
view thresholds, so anything about those is inference. Read the "Not found" list at the end before relying on a gap.

## 1. How the recommendation system treats a new channel

| Finding | Source, date | Grade |
|---|---|---|
| Each Short is shown to a small group of likely viewers; their watch-or-swipe response decides whether it widens or stops. A new channel with no history is matched on topic and content, and if nobody responds, impressions stop. Batch sizes and cut-offs are not public. | Fliki, vidIQ, Buffer summaries (2026): https://vidiq.com/blog/post/youtube-algorithm/ | Anecdotal (consistent across sources, not YouTube text) |
| Todd Beaupre has said YouTube tracks how many new creators succeed and wants "a path for new creators"; recommendations follow audience-topic fit and watch history more than channel size. A Sept 1, 2026 Beaupre explainer is listed by AIR as "no rule changed". I could not retrieve its text. | TubeBuddy quoting a 2025 Beaupre video; AIR timeline: https://air.io/en/trending/youtube-algorithm-in-2026-month-by-month-changes-that-affect-your-views | Official (quote, secondhand) |
| **Since 1 Oct 2026 the Shorts feed favours original content** and cuts reach for channels that mainly re-upload others' videos "without significant changes". Own commentary, unique edit or story counts as original; minor technical edits and template-based changes do not. YouTube gave no threshold and sends no warning, and did not address Shorts cut from your own long video. | TeamYouTube post "Prioritizing original content on Shorts" (support.google.com/youtube/blog/470890423), via https://outlierkit.com/resources/youtube-shorts-original-content-update/ | Official |
| Since 24 Aug 2026 public view counts include every play across Shorts, long videos and live. Earnings, YPP eligibility, CTR and retention still use "engaged views". Shorts have counted every play since 31 Mar 2025. Read raw view counts as inflated: watch **engaged views** (Analytics, Advanced mode) and "viewed vs swiped away". | YouTube Help https://support.google.com/youtubecreatorstudio/answer/2991785 ; https://www.businesstoday.in/amp/technology/news/story/youtube-changes-how-video-views-are-counted-heres-whats-changed-549761-2026-08-18 | Official |
| Freshness theory: from mid-Sept 2025 some very large channels saw impressions fall on Shorts older than about 28-30 days. YouTube did not confirm; the source calls it "a working theory"; data is from channels with 100M-1B monthly views. | Search Engine Journal, 5 Dec 2025: https://www.searchenginejournal.com/youtube-shorts-algorithm-may-now-favor-fresh-over-evergreen/562661/ | Anecdotal |
| Metricool, 799,718 videos from 71,177 accounts (Feb 2025 vs Feb 2026): Shorts views +127% but time per Short fell to about a third; long-form views +76% with engagement -45%; only 11% of accounts under 10,000 subscribers moved up a tier; 83% of interactions came in the first 10 days. | https://metricool.com/press-release-youtube-study-2026/ | Data-backed |
| Shorts and long videos: YouTube says Shorts are a way to reach people who then become regular long-form viewers, and that channels posting both grow faster (a channel-level correlation, not proof). Since Aug 2022 recommendations consider recent long videos from channels a viewer watches in Shorts. vidIQ (2026): conversion happens only when the Short and the long video share a topic. | https://blog.youtube/inside-youtube/5-ways-youtube-shorts-can-help-superpower-your-channel/ ; https://vidiq.com/tr/blog/post/youtube-recommends-long-form-videos-shorts-viewers | Official (first), Anecdotal (vidIQ) |
| **Related video link** (clickable link from a Short to any long video, livestream or other Short on your channel). YouTube: "always match the viewer's intent"; the move should be "completely frictionless". YouTube's own guide advises the first 5-10 s of the long video to address the question the Short raised. | https://blog.youtube/creator-and-artist-stories/youtube-related-videos-traffic-guide/ (14 Jul 2026) | Official |
| Posting frequency: no official number. TubeBuddy claims 1-2 uploads a week keeps a channel "in rotation" during testing; unattributed. Metricool gives no frequency effect. | https://www.tubebuddy.com/blog/how-to-get-discovered-on-youtube-why-new-creators-are-being-pushed-in-2026/ | Anecdotal |
| Deleting or re-uploading a flop: **nothing found** from YouTube. Do not plan around it. Re-uploading your own video unchanged is also a reuse risk after 1 Oct 2026. | (not found) | none |
| Viewer feedback now shapes the feed: Shorts lost the dislike button on 25 Jun 2026; "Not interested" and "Don't recommend this channel" feed the system. Satisfaction is therefore an explicit input; a Short that gets swiped or "not interested" costs the channel. | AIR timeline (above) | Official (per AIR's "Confirmed") |

What this means: the first test audience is the gate. The formula is the same one our rules already encode (hook, retention,
a Short that stands alone). The new pieces are (a) report on engaged views, not the inflated view count, and
(b) Shorts cut from a long video must be re-told, not trimmed, to count as original.

## 2. Features we may not be using

| Feature | What is known | Fit for us now | Source, grade |
|---|---|---|---|
| **Hype** | Viewers give a weekly allowance of Hypes (3 per week, per third-party sites) to long videos; videos land on a per-country weekly leaderboard for channels with 500-500,000 subscribers. Help page says eligibility is for Partner Program channels, and country lists differ between pages. TeamYouTube: Hypes are **not** a signal for search or discovery; they only place a video on the leaderboard. Shorts not eligible (third-party). | **Not available** (needs YPP and 500+ subscribers). Revisit after 500 subs. | https://support.google.com/youtube/answer/15509925 ; AIR timeline. Official |
| **Collabs** (tag up to 5 co-creators on one post) | Dates from 2025. A Go Live Together co-host feature is planned for early 2027. No small-channel subscriber data found. | Needs another channel to agree: a human outreach task (owner's yes). Low priority. | AIR timeline. Official (existence), nothing on effect |
| **Shorts series** (seasons and episodes, sequential playback, custom thumbnails) | Announced at Made on YouTube, 23 Sep 2026, rolling out to **Partner Program** creators. Our "numbered series with an open question" Shorts fit it. | After YPP. | https://techcrunch.com/2026/09/23/youtubes-new-short-series-feature-brings-episodic-viewing-to-shorts/ . Official |
| **Custom thumbnails for Shorts** | From 24 Jul 2026, Partner Program creators first. | After YPP. | AIR timeline. Official |
| **Shorts Remix, Reimagine** (AI remix tool, 18 Mar 2026; Gemini Omni in Remix, 19 May) | Remixing others' clips contradicts the original-content shift unless transformed; no small-channel growth data found. | Skip. Not our format. | AIR timeline. Official (existence) |
| **Test & Compare, A/B testing** | Video A/B testing was announced again on 23 Sep 2026. Already in our packaging rules (3 thumbnails, 3 titles). | In pipeline. | Official |
| **Multi-language audio and auto-dubbing** | Official: creators who add dubbed audio tracks saw over 25% of watch time come from non-primary-language viewers on average (earlier test: over 15%); Jamie Oliver "3x" views. Auto-dubbing reported opened to all creators in 27 languages (5 Feb 2026, press only). **No official figure for auto-dubbed views**; ElevenLabs' "2.6M vs 1.1M" is a vendor case study on one creator. A live auto-dubbing pilot is announced for early 2027. Viewers can switch audio language, so a Spanish track on the English video needs no second channel; Analytics splits by audio language. | Not in our pipeline (we use a separate Hindi channel with the owner's cloned voice). Test one track on one video (see actions). Note: it does not help the US/UK-first rule; it adds Spanish-speaking US viewers and rich-language viewers. | https://blog.youtube/news-and-events/multi-language-audio/ ; https://support.google.com/youtube/answer/13338784 . Official (25%), Anecdotal (the rest) |
| **Google Search and AI answers** | YouTube is Google's biggest organic domain (Semrush, via Search Engine Land). Vendor studies: about 94% of YouTube citations in AI answers go to long videos; 10-20 minute videos get the largest share (32.1%); niche creators outrank brands; 41% of cited videos have under 1,000 views (small sample, DEV Community). Google added a Search profile for creators on 4 Jun 2026 and "Ask YouTube" conversational search (US, desktop 7 Jul, all devices 12 Oct). | Long videos at 12-15 min with chaptered, question-shaped sections and transcripts (we ship chapters, SRT and an FAQ via seo.py) are well placed. No action beyond what we do, plus claiming the Search profile. | https://searchengineland.com/youtube-citations-google-ai-overviews-surge-2025-451852 ; https://vidiq.com/blog/post/youtube-ai-search-visibility/ . Data-backed (vendor), Anecdotal |
| **Community Posts, pinned comment, Live/Premieres, podcasts tab, Inspiration tab** | Nothing reliable found on subscriber effect for small channels. Rene Ritchie reportedly suggested the Posts tab as the outlet for unchanged re-shared clips. | Pinned comment and one Post per upload cost minutes; effect unproven. Skip Live and Premiere (no face, no audience yet). | none. Anecdotal |
| **Playlists and series** | YouTube's related-video guide does not mention playlists; no subscriber data found. Series structure still helps session time through autoplay. | In pipeline (series playlists). | n/a |

## 3. Subscriber conversion

- No published 2026 benchmark of subscribers per view by channel size was found (Metricool's study did not report one). Our own
  earlier note stands: Shorts bring about 1 subscriber per 1,000 views against 5-20 for long videos
  (AGENTS.md, from `competitor-channels.md`). Anecdotal, unsourced here.
- Practitioner consensus (vidIQ, Buffer; Anecdotal): people subscribe for **the next video they expect**, so the promise must
  be concrete ("every week: one machine that failed, rebuilt from the record"), not "subscribe for more". A channel trailer for
  non-subscribers of 30-90 s, with the promise in the first 3 s, is the standard tool: https://vidiq.com/blog/post/youtube-channel-trailer/ .
  YouTube's own smart subscribe prompt can appear in the trailer.
- Placement: ask once, after the payoff of the first open question, tied to the next video's title; a spoken ask in the last line
  of a Short that must loop (our rule: nothing after the payoff) is the wrong place. A pinned comment and the Related-video link
  carry the ask for Shorts instead.
- Conversion is topic-bound: a Short converts to the long-video audience only if it covers the same subject (vidIQ 2026; Anecdotal).
  This supports building each Short as a trailer for a specific long video.
- The channel home page (featured section, series playlists as shelves, channel trailer for non-subscribers, banner stating the
  promise) is what a viewer sees when they tap the name. No data, but it costs one sitting. Official YouTube docs describe the
  layout options; effect size not published.

## 4. External traffic

- YouTube does not penalise outside promotion; viewers who arrive and keep watching are a positive signal, and Studio's traffic-source report
  shows watch time per outside source (vidIQ; Anecdotal, no official text found).
- **Allowed and low risk:** answering real questions in relevant communities (Reddit, Quora) with a useful answer and a link only where
  rules permit; a Pinterest pin to a long video; posting the Short on Facebook or X with a hook (our reposts and blog already do this).
  Reddit moderators remove bare links; the "9:1" ratio is a heuristic with no official basis; very small subreddits send little traffic.
  Anecdotal. Posting under the owner's name or account needs the owner's yes.
- **Hurts or is banned:** sub4sub, bought views, bots, rewards for engagement. YouTube's spam and fake-engagement policies list "sub4sub"
  explicitly; artificial traffic is not counted and can lead to strikes or termination.
  https://support.google.com/youtube/answer/3399767 and https://support.google.com/youtube/answer/2801973 . Official.
  Third-party view-boosting is a termination risk to the whole channel.
- **Audience-signal risk:** the first viewers teach the system whom to show the video to. Our existing rule (no Indian-network seeding of
  English uploads) stands; no 2026 source contradicts it. Anecdotal; consistent with Beaupre's audience-topic-fit statement.

## 5. Policy changes for faceless and AI channels

| Date | Change | Source, grade |
|---|---|---|
| 15 Jul 2025 | "Repetitious content" renamed **inauthentic content**: mass-produced or repetitive content is ineligible for monetisation; reviewers judge the whole channel; AI use alone does not affect eligibility. | https://support.google.com/youtube/answer/1311392 . Official |
| 16 Jul 2026 | Matt Halprin (Trust and Safety) in Creator Insider defined three non-monetisable types: (1) generic, repetitive, template-based content easy to produce with AI, CGI or templates, with little variation between videos; (2) off-putting or distressing content designed to be emotionally manipulative; (3) AI personas of real people on finance, legal or health topics. A channel with too much of any type cannot monetise. Halprin: AI "can actually allow people to make a lot of videos" and some are great. | https://techcrunch.com/2026/07/20/youtube-clarifies-policies-around-ai-slop-and-upsetting-videos/ ; https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/ . Official (reported) |
| Sep 2026 | AIR reports suspensions hit compilations built on one interchangeable template. | AIR timeline. Anecdotal |
| 27 May 2026 | Creators disclose realistic AI in the upload survey; YouTube may add the label itself if skipped; a label alone does not change recommendations or earnings. | AIR timeline. Official (per AIR) |
| 1 Oct 2026 | Shorts feed favours original content (section 1). | Official |
| 10 Aug 2026 | New applicants from 1 Feb 2027: 8,000 watch hours in 365 days or 20M Shorts views in 90 days; AIR's partner team says applications filed by 31 Jan 2027 are judged at 4,000 hours (not in YouTube's post). | AIR timeline. Official, plus Anecdotal for the 4,000-hour claim |
| Oct 2026 | Some channels facing spam termination get 30 days to clean up (test); a $20 payout threshold is tested in the US, India and Indonesia. | AIR timeline. Test |

How compliant faceless channels still grow (pattern, not a rule): every video has its own research, story and scenes; the
narration adds explanation or analysis that a template could not; no emotionally manipulative shock for its own sake; no AI
persona of a real person on money, legal or health topics. Our 3D scenes, sources and anti-look-alike gate already match this.
**Check:** our "Money explainer" videos use a synthetic narrator on finance. The policy targets *AI representations of real
people*; our narrator is a stock voice, not a person, so it is outside type 3, but the line is close. Keep finance scripts sourced,
never "advice", and keep the voice unnamed.

## Not found (do not treat as known)

- Any YouTube statement on deleting or re-uploading a video.
- An official number for posting frequency, test-audience size, or swipe-rate thresholds.
- Official data on Hype, Collabs or Posts moving subscribers for small channels.
- Subscribers-per-view benchmarks by channel size, or a measured effect of a channel trailer.
- An official watch-time figure for auto-dubbed (as opposed to uploaded) audio tracks; the text of Beaupre's 1 Sep 2026 explainer.
- Reddit, Quora, X or Pinterest conversion data for a YouTube channel.

## What we should do next

Ranked by expected subscribers per hour of work. "In pipeline" means AGENTS.md already requires it.

1. **Make every Short a trailer for one named long video, with a Related video link and a first-10-seconds match.** (Sections 1, 3: YouTube's
   related-video guide, 14 Jul 2026; vidIQ topic-match finding.) The link and the Short-to-long mapping are **in the pipeline**;
   new: write the long video's opening 10 s to answer the exact question the Short ends on, and add this as a check in `cut_short.py` / the producer brief.
2. **Pin a comment on every Short and long video** naming the next video and the series promise in one line. (Section 3.) Not in the pipeline.
   Minutes per upload; effect unproven, so treat as a cheap test and compare subscribers per 1,000 views for a week.
3. **Set the channel home and trailer once:** a 30-60 s channel trailer for non-subscribers that states the concrete weekly promise
   in the first 3 s, a banner with the same sentence, series playlists as shelves. (Section 3.) Series playlists and shelves are
   **in the pipeline**; the trailer and the promise sentence are new. One sitting.
4. **Report on engaged views and "viewed vs swiped away", not the public view count.** (Section 1: 24 Aug 2026 change.) New: add the engaged-views
   column to `docs/video-metrics.csv` and to `youtube.py stats`. Without it, the weekly review compares a mixed count.
5. **Re-tell, never trim, every Short cut from a long video; keep a note of what is new in each.** (Section 1: 1 Oct 2026 original-content change; Section 5.)
   Largely **in the pipeline** ("none may reuse narration line for line without new framing"); new: cite this as the policy
   reason in the brief and watch the Shorts-feed share in Reach weekly because YouTube sends no warning.
6. **One long video that is shaped for search and AI answers:** question-style chapters, a short direct answer in the first 60 s,
   10-20 min, claim the Google Search creator profile. (Section 2.) Chapters, FAQ and SEO step are **in the pipeline**; the 10-20 min
   fit is already met by 12-15 min. Only the profile claim is new (owner's account, owner's yes).
7. **Answer questions in two or three relevant communities** (Reddit and Quora threads on the exact topic, no bare links, one useful
   answer per video, a link only if rules allow). (Section 4.) Partly **in the pipeline** (blog, reposts); communities are new. Needs the owner's
   accounts and yes; moderate time; low, uncertain return; never from Indian-network accounts.
8. **Pilot one dubbed audio track (Spanish) on one long video** and compare watch time by audio language after 30 days. (Section 2:
   official ">25% of watch time from non-primary-language viewers" for uploaded tracks; auto-dub effect unproven.) Not in the pipeline
   (we use a separate Hindi channel). Cost: a translated script and a track upload per test; cap at one video until Analytics shows a gain.
9. **Hold Hype, Shorts series, Shorts custom thumbnails** until Partner Program eligibility; plan the "numbered series with open question" Shorts so
   they convert directly into a Shorts series the day it unlocks. (Section 2.) Series Shorts are **in the pipeline**; the feature is not available yet.
10. **Do not spend time on** deleting and re-uploading, Collabs without a ready partner, Live or Premieres, Remix, and anything that buys or swaps
    subscribers or views. (Sections 1, 2, 4: no evidence for the first four; sub4sub and bought engagement are banned.)
