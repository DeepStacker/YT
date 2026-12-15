# Content plan: Peel the Stack, first 12 weeks (written 2026-11-16)

Goal: join the YouTube Partner Program (ads) as early as possible, then grow toward ₹1-2 lakh a month.
Research behind this plan: `docs/engagement-research.md`. All third-party numbers are estimates.

## 1. The monetization target

| | Until 2027-01-31 | From 2027-02-01 (new applicants) |
|---|---|---|
| Subscribers | 1,000 | 1,000 |
| plus long-video watch time, last 365 days | 4,000 hours | 8,000 hours |
| or Shorts views, last 90 days | 10 million | 20 million |

Sources: [vidIQ](https://vidiq.com/blog/post/youtube-partner-program-changes-2027/), [AIR](https://air.io/en/monetization/youtube-partner-program-requirements-2026-the-complete-guide), [OutlierKit](https://outlierkit.com/resources/youtube-partner-program-changes-2027/). It is not documented whether eligibility is judged on the day of applying or of approval, so aim to apply by **2027-01-15**.

**Earlier first step (Studio "Earn" page, read 2026-11-21, data as of 15 Nov):** a lower tier opens Memberships, Supers and Shopping before ads. It needs **500 subscribers + 3 uploads in 90 days + either 3,000 watch hours (365 days) or 3 million Shorts views (90 days)**. The channel had 8 subscribers, 3+ uploads and 0 qualified hours. Decision: aim for this tier first (about **51,000 long-video views** at 3.5 minutes each). It is the same work as the ads tier, and three-quarters of the way there. Its value is the YouTube review (it checks the channel against the same monetisation policies) and early fan income, not big money: memberships pay off only once there are loyal viewers. Once in, set up one cheap membership level (early access to each long video, and a vote on the next topic). Every Short links to its long video (Related video), because only long-video watch hours count.

**No gameplay clipping (decision 2026-11-21, after the owner pointed at GTA 6 clip channels).** Re-uploading other people's clips breaks copyright and YouTube's reused-content rule, which can cut monetisation for the *whole channel*. It also breaks our originality rule. Recording our own gameplay would mean buying the game and a console. Rockstar's video policy covers fans' non-commercial gameplay, removes isolated cutscenes and spoilers, and says nothing clear about monetised channels ([Rockstar policy](https://support.rockstargames.com/articles/200153756/Policy-on-posting-copyrighted-Rockstar-Games-material), [YouTube reused content](https://support.google.com/youtube/answer/1311392)). So instead we ride the GTA 6 wave with original Game Money Shorts about the money and business behind it: one a day during launch weeks, all illustrated. They count toward Shorts views just as clips would, without the risk.

**Take the watch-hours route, not the 10 million Shorts route.** Arithmetic:
- 4,000 hours = 240,000 minutes. At about 3.5 minutes watched per view of an 8-10 minute video, that is about **70,000 long-video views**.
- 1,000 subscribers: long videos gain roughly 1 subscriber per 106 views, Shorts roughly 1 per 505 views (vidIQ figures via a secondary source; rough). 70,000 long views ≈ 660 subscribers; the other ≈ 340 need about 170,000 Shorts views.
- So the working target is **70,000 long views + 170,000 Shorts views**, against 10,000,000 Shorts views on the other route.

Shorts are for discovery and subscribers. Channels posting about five Shorts a month averaged twice the views per long video (Metricool, 799,718 videos; correlation), and a 25-40 % Shorts share did best in education ([AIR, 18,000 channels](https://air.io/en/audience-growth/do-youtube-shorts-help-your-long-form-videos-grow-data-from-18000-channels)).

**Honest odds:** a new channel reaching this in 11 weeks is unlikely; one video taking off would do it. If the date is missed, the same plan continues toward 8,000 hours.

## 2. Niche

**How the world's machines, inventions, systems and money really work** (widened 2026-11-25 from "how AI really works": AGENTS.md, Audience and niche). Tech/AI and the money behind it stay the long-video core; Shorts reach wider with universal curiosity (how it was invented, inside the machine, engineering in nature, disasters rebuilt, how to survive it). The Hindi channel runs everyday-life topics for India.

## 3. Three kinds of video

| Kind | Purpose | Example |
|---|---|---|
| **Basics** (evergreen) | found through search for months | What happens when you ask ChatGPT a question |
| **Breaks** (stories) | shareable, high emotion | One sentence can break your company's AI |
| **News, explained** (timely) | rides a trending search for a week | AI agents can now spend your money |

## 4. The first long-video backlog (2026-11-16; length and volume now in AGENTS.md: 12-15 min, 1-2 a week)

| # | Title (working) | Kind | Notes |
|---|---|---|---|
| 1 | What Actually Happens When You Ask ChatGPT a Question | Basics | the entry point: tokens, prediction, no "database of answers" |
| 2 | Why AI Makes Things Up (and Sounds So Sure) | Basics | hallucination |
| 3 | How Your Company's AI Is Really Built | Basics | **made** (`SKILL/references/nova-en`, 3 min) |
| 4 | One Sentence Can Break Your Company's AI | Breaks | **made** (`SKILL/references/nova-part-2`, 8 min) |
| 5 | The AI Bill: Why Every "Hello" Costs Money | Basics | promised at the end of #4 |
| 6 | AI Agents Can Now Spend Your Money. Here's How. | News | hook: agent payment wallets (reported Nov 2026; verify first) |
| 7 | How AI "Remembers" You (and What It Forgets) | Basics | context window, memory |
| 8 | How AI Companies Make Money (and Lose Billions) | News | hook: AI company IPOs (reported Nov 2026; verify first) |
| 9 | AI Agents Explained: What They Can Do Alone, and Where They Fail | Basics | |
| 10 | The Chips Behind AI: Why One Company Matters So Much | News | hook: chip-maker news (verify first) |
| 11 | 5 Times AI Got It Badly Wrong (and What Each Teaches) | Breaks | sourced incidents only |
| 12 | How to Check Whether an AI Answer Is True | Basics | practical, saveable |

News topics come from newsletter round-ups and are unverified; each is fact-checked against primary sources before scripting, and swapped for the then-current story if stale.

## 5. Shorts (replaced 2026-11-25 by §17)

Shorts are standalone 90-150 s full-screen stories, one or two a day (§17). A Short cut from a long video still points to it with YouTube's "related video" link.

## 6. Rhythm

One or two long videos a week and one or two Shorts a day (AGENTS.md, Publishing), each at its US/UK prime-time slot. Every video passes `engage.py`, is scheduled through `youtube.py upload --at`, and goes public on its own (owner's standing instruction, 2026-11-16). Results go into `docs/video-metrics.csv`; after four videos, compare and lean toward the kind that performs best.

## 7. Growing steadily and not quitting unpaid (research, 2026-11-16)

Sources are mostly vidIQ (a tool vendor with large samples) and blogs; treat numbers as rough.

| Finding | Source |
|---|---|
| Long-video channels reached 1,000 subscribers at a median of **46 uploads**; mostly-Shorts channels 90; mixed channels 108 | [vidIQ, about 200,000 channels created in 2025](https://vidiq.com/research/youtube-uploads-1000-subscribers/) |
| Channels that kept uploading over 360 days reached 1,000 far more often than those that stopped | same |
| More frequent posting goes with faster growth at every step (correlation) | [vidIQ, 10.2 million channels](https://vidiq.com/research/youtube-upload-frequency-study/) |
| The top 1 % of long videos took 54 % of first-week views; a new channel's best of its first ten got about 6.5x its first | [vidIQ first-10-videos study](https://vidiq.com/research/youtube-first-10-videos-study/) |
| Reaching 1,000 subscribers and 4,000 hours takes 14.8 months on average | Social Blade figure via a secondary blog; weak |
| Half of all channels have a click-through rate of 2-10 %; a high click rate with poor early retention hurts | YouTube figure cited by [SubSub](https://www.subsub.io/blog/youtube-ctr-what-is-a-good-click-through-rate) |
| Constant production pressure is the most cited cause of creator burnout | surveys via [VoxBooster](https://voxbooster.com/blog/creator-burnout-frequency-statistics-2026/); unverified |
| Income before the Partner Program exists (affiliate links, own products, sponsors) but is usually small early on; AI tools pay roughly 20-40 % recurring affiliate commission | [vidIQ](https://vidiq.com/blog/post/how-many-videos-to-get-1000-subscribers), [Rewardful](https://www.rewardful.com/articles/the-best-affiliate-programs-for-ai-tools) (vendor) |

### What we do about it

1. **Commit to 50 long videos before judging the channel.** The median channel needed 46. At two a week that is about six months, so the 2027-02-01 date will probably be missed and the working target is 8,000 hours (about 140,000 long views).
2. **A pace that can be kept for a year.** Production is mostly automated here, which removes the main cause of quitting; keep two long videos a week and never skip a week.
3. **Every video is a real attempt at a hit**, because a few videos bring most of the views: strong hook, specific title, clear thumbnail. After every four videos, make more of the best performer's kind.
4. **Titles and thumbnails make a specific, believable promise** the video keeps. Track click-through rate and the first 30 seconds of retention per video in `docs/video-metrics.csv`.
5. **Long videos lead; Shorts support** (one or two a week, same topics).
6. **Income before ads, kept honest:** affiliate links only for tools a video actually demonstrates, always disclosed; a free checklist PDF to start an email list; sponsors once there is an audience. Expect little money from this in the first months.

## 8. Choosing topics every week (routine, from 2026-11-16)

**Daily first (2026-11-23): the breakout radar.** Run `python3 channel/topics.py radar` (or `channel/radar.py`) each morning, free, no accounts, never the YouTube API quota. It writes `channel/radar/<date>.md` and `.json`: the 15 topics with the best chance of a breakout, scored from recent outliers (videos under 30 days old with views at least 5x their channel's subscribers), views per day, how few 1M+ channels cover them, news recency (Google News, 48 h; Google Trends US and UK; Wikipedia's most-read English articles of the previous day, added 2026-12-01: what people are trying to understand right now, a strong source of famous subjects for "how it really works") and US/UK stakes (formula in the `radar.py` docstring; seeds and news queries in `channel/topics.json` `"radar"`). Pick from the radar's top list first, check it against the questions below, then fall back to the weekly ranking. Drafted titles and angles are templates: rewrite them to the "Shock and curiosity first" rule and verify the facts. A radar topic goes stale in the days it lists; drop one the day it does.

**Then YouTube's own data (2026-11-26): Studio Research.** Studio → Insights → Research (`studio.youtube.com/channel/<id>/analytics/hub_research`; "Trends" in the Studio phone app) shows, logged in as our channel, "Outliers in my niche" (Shorts or Videos: videos at many times their channel's usual views, with YouTube's own "Nx" score), "Recent uploads in my niche", and a topic search with format, date, outlier-score, views, channel-size and language filters. It has no API, so Claude reads it in Chrome with `channel/studio_research.js` (how to run it is in the file) at least twice a week: the niche outliers for Shorts and for Videos, plus a search for each series lane and each candidate topic. Save the lists and the decisions to `channel/radar/<date>-studio.md` (first run: `channel/radar/2026-11-26-studio.md`). Its outlier score is better evidence than the radar's views-per-subscriber, because it is the channel's own norm; a topic whose search shows small channels (under 100K) at 20x or more in the last 90 days counts as proven demand for question 1 below. The "Outliers", "Keywords" and "Optimize" buttons on that page belong to the vidIQ extension, not YouTube.

Run `python3 channel/topics.py` (free, no accounts). It writes `channel/topics/<date>.md` with three signals:
**ASK** (what people type into YouTube search), **WATCH** (this month's most-viewed long videos in the niche, with views
per day) and **NEWS** (the week's top Hacker News stories). Search stems live in `channel/topics.json`.

Score each candidate 0-2 on seven questions (questions 1, 6 and 7 count double); make the highest scorers, and re-order section 4 when the signals say so. **A topic that scores 0 on demand or 0 on temptation is dropped, whatever it pays** (owner, 2026-11-24: "if money is higher in some segment but there is no audience, there is no point; keep the balance"):
1. **Demand (counts double, gate):** is it typed into search (ASK) and has a recent video on it done well (WATCH, or a radar outlier)?
2. **Fit:** is it "how AI works / where it breaks / AI and money" for non-engineers?
3. **Timely or lasting:** in the news this week, or searched all year?
4. **Provable:** can every claim be sourced to a primary source?
5. **Feeling:** is there a surprise, a failure or a stake for the viewer?
6. **Paying audience (counts double, 2026-11-22):** does it matter most to US/UK viewers: their prices, companies, laws, bills, money habits (a US/UK news debate, a US brand, dollars and pounds)? Our 1-20 Nov views were 86% India; the one Short on a US news debate went 100% US. A topic that is mainly Indian goes to the Hindi channel; a globally neutral one needs a US/UK angle in its title and first line.
7. **Temptation (counts double, gate, 2026-11-24):** would a scroller *want* to see it, not just learn it? It needs a stake for them, something that sounds impossible, or a chain of surprises. "Interesting to know" scores 0. Our purely informational long videos got a 0-1.1% click rate in November.

Rules: never copy another video's script, structure or thumbnail (use WATCH only as proof of demand, and find our own
angle); gossip and unverified news are out; a news topic older than two weeks is dropped.

### First run, 2026-11-16: changes to the sequence

| Signal | Evidence | Decision |
|---|---|---|
| Water and power use of AI | 6 of the ASK suggestions; a CNBC explainer at about 240,000 views a day | **New video, slot 2:** Why AI Uses So Much Water and Power |
| "Is AI a bubble" / "how do ai companies make money" | ASK for both; three finance explainers at 230,000-370,000 views a day | **Move up to slot 3:** Is AI a Bubble? How AI Companies Make (and Lose) Money |
| "how does chatgpt actually work / in simple terms" | ASK | Slot 1 stays: What Actually Happens When You Ask ChatGPT a Question |
| "why does ai hallucinate / lie" | ASK | Slot 4: Why AI Makes Things Up |
| "why does ai talk / write like that" | ASK | New candidate: Why AI Writes Like That |
| Airline bans AI agents from booking | NEWS (681 points) | Supports "AI Agents Can Now Spend Your Money" |
| Chip-maker leadership story | biggest WATCH and NEWS item, but the hit videos are scandal and geopolitics | Only our angle (why one chip company matters), after checking primary sources |

### Better every time (feedback loop)

- Before publishing: `engage.py` passes; three title options and the thumbnail are judged against the WATCH leaders for the same search.
- 48 hours and 7 days after publishing: record click-through rate, 30-second retention and average view duration in
  `docs/video-metrics.csv`; open the retention graph and note where viewers leave.
- Every four videos: keep the hook style, length and kind that scored best, drop the worst, and add the lesson to this file.

### Audience: US, UK and other high-paying countries

YouTube has no country-targeting switch; who sees a video follows from its language, its topic and who watches first.
What we control: English narration, titles and subtitles; video language set to English (United States); US/UK examples
and dollars; topics chosen from US search suggestions (`gl=US` in `topics.py`); publishing in US/UK prime time (Shorts at 18:30, 23:00 and 01:00 UTC, long videos at 20:00 UTC (AGENTS.md, 2026-11-22);
the old 9-11 am Eastern window was India's evening peak, and 86% of 1-20 Nov views came from India). Do not seed early views from Indian friends or our own accounts: early viewers
teach YouTube who the video is for. Check Analytics → Audience → Top geographies after each upload.

## 9. Audience level and scope (owner's direction, 2026-11-16)

**Who we talk to: the informed non-engineer.** They use ChatGPT, have heard of hallucinations and agents, and have seen
the headlines. This month's most-viewed videos in the niche were all second-level questions with a stake (bubble, water
use, outages, hacks), not "what is AI".

Rules for every script:
1. **Start from what the viewer already believes**, then correct or deepen it ("You've heard AI makes things up. Here's why it can't stop.").
2. **No 101 padding:** a basic term gets one line, not a section.
3. **Three things an informed viewer would not know**, named in the plan before scripting; if we can't name three, the topic is too shallow.
4. **Answer the question behind the question:** what it costs, where it breaks, who is exposed, what to do.

**Scope: the whole stack, AI first.** Three shelves, matching the channel name:

| Shelf | Covers | Demand seen on 2026-11-16 |
|---|---|---|
| **AI** (about 60 % of videos) | how it works, where it breaks, what it costs | bubble, water and power, hallucination, agents |
| **Security** | hacks, scams, passwords, AI-driven attacks | "how do hackers get your password"; exchange-hack explainers at 330,000-470,000 views |
| **Internet and infrastructure** | networks, outages, cloud, data centers, chips, 5G, VPNs | a cloud-outage explainer at 810,000 views in 3 days; "how do data centers use water"; steady search for internet, VPN and 5G basics |

For the first eight videos prefer **bridge topics** that sit on two shelves (data centers and AI's water use; an outage
that also took AI tools down; prompt injection), so the channel stays one recognisable subject while we learn which
shelf viewers respond to. Widen by the numbers after that. `channel/topics.json` now watches all three shelves.

### Next six long videos (replaces the order in section 4 for slots 1-6)

| # | Working title | Shelf | The belief it starts from |
|---|---|---|---|
| 1 | Why AI Uses So Much Water and Power | AI + infrastructure | "AI lives in the cloud" |
| 2 | Is AI a Bubble? How AI Companies Make (and Lose) Money | AI + money | "these companies must be printing money" |
| 3 | One Outage, Half the Internet: Why So Much Runs Through So Few Companies | infrastructure (timely; verify the reported outage first) | "the internet has no centre" |
| 4 | ChatGPT Doesn't Look Anything Up: What Really Happens When You Ask | AI | "it searches a database of answers" |
| 5 | Why AI Can't Stop Making Things Up | AI | "they'll fix hallucinations soon" |
| 6 | How Hackers Actually Get Your Password (It's Rarely Guessing) | security | "a strong password keeps me safe" |

Already made and uploaded: How Your Company's AI Is Really Built; One Sentence Can Break Your Company's AI.

## 10. Dark File: a one-video test, not a committed series (2026-11-18)
**Status:** the owner gave dark-toned Shorts as an example, not an order; Claude built File 01 without asking. Agreed
approach: post File 01 once, build no more until its numbers beat the bright Shorts (average viewed, subscribers
gained). If it wins, it becomes the main Shorts look (one look, not two); if not, stop. Concern to watch: two visual
styles side by side can blur the channel's identity.
The owner sees dark, heavy-toned, well-animated Shorts reaching millions of views. Research (blog sources, unverified
numbers): narrative "dark" niches hold viewers better than lists; a repeatable recognisable format and series with an open
next part turn viewers into subscribers more than one-off answers. So: **Dark File**, true and sourced stories of tech
going wrong in disturbing ways, in the Night File 3D style (`.agents/skills/faceless-shorts/styles/night-file/STYLE.md` §5),
numbered, each ending "Subscribe... File N+1 is coming". Same niche (AI first, then security and infrastructure), same
fact rules: no gore, no accusing real living people, illustrations labelled in sources.
File 01: `dark-file-01` (published; folder removed after upload) (Bing "Sydney" told a reporter to leave his wife, Feb 2023). Candidates for 02+: the
CrowdStrike morning (hospitals, flights), the deepfake video call that took $25 million, a chatbot that gave dangerous
advice. Verify each against primary sources first. Judge the series on its own retention and subscribers gained against
the light Shorts in `docs/video-metrics.csv`.
**Monetization arithmetic, restated:** both routes need 1,000 subscribers. The Shorts route also needs 10 million Shorts views in
90 days (about 111,000 a day; the channel is at about 100 a day), so the long-video watch-hours route (§1) stays the
practical one, with Shorts as the subscriber and discovery engine.

## 11. "How X Actually Makes Money": the main long-video series (owner approved, 2026-11-19)
Model: Paisa Decode (Hindi, ~34K subs), whose business-economics videos get 240K-1.3M views. Each video opens on one
shocking number, uses big-number and card scenes (inside-out wide format, no real footage, so no copyright risk) and runs
4-12 min. Each video also gets 2-3 Shorts cut from its biggest numbers, plus a Hindi version with Indian examples.
Evidence from English channels (aggregator snapshots, undated): Wendover's "Economics of Airline Class" ~12M views,
"How Airlines Quietly Became Banks" ~7M; Modern MBA's KFC decline ~3.5M. A mass-market brand plus a hidden mechanism
beats generic finance. Title formats that work: "How X Actually Makes Money", "The Economics of X", "How X Quietly Became Y".

Queue (every hook number must be re-checked against the primary filing or source before scripting):
1. Gas stations: built 2026-11-19 (`SKILL/references/gas-stations/`).
2. Costco: membership fees are about half or more of operating income (latest 10-K); the $1.50 hot dog.
3. Airlines are banks: Delta got about $8.2B from American Express in 2025 (Delta FY2025 release).
4. McDonald's is a landlord: about $10B of rent in FY2024 (10-K).
5. Movie theaters: popcorn margin vs ticket split (needs a primary source).
6. Bank overdraft fees: about $12.1B in 2024 (NCLC estimate; CFPB $5.83B for 2023).
7. OpenAI's losses (reported figures only, labelled as reported).
8. Starbucks app float, Apple's 30% cut, Nvidia, Netflix/Spotify, dollar stores, BNPL, gyms, car washes/vending (unranked; no demand evidence).
Shorts with one number each: Delta vs AmEx, McDonald's rent, the gas pump's 39% of profit, overdraft fees, OpenAI's burn.

## 12. What is working (first channel read, 2026-11-20; Studio, 28 days to 18 Nov + realtime)
Small numbers (297 views in 28 days), so these are signals to test, not proof. Re-read after 2-4 more weeks.
| video | type | views | avg viewed | stayed (Shorts) | subs |
|---|---|---|---|---|---|
| GTA 6 leaked from a hotel room (Dark File 05) | trending + dark story Short | **110 in first 48 h** | (not in yet) | | |
| Your AI question used 5 drops of water | bright Short, one number | 73 | 47.8% | 55.8% | 0 |
| The $80 billion loss that wasn't | bright Short | 68 | 33.5% | 36.8% | 0 |
| Dark File 04 Binance | dark story Short | 36 | 58.7% | 46.0% | 0 |
| Dark File 01 chatbot love | dark story Short, loop | 20 | **98.1%** (rewatched) | 35.3% | 0 |
| Dark File 02 deepfake call | dark story Short | 17 | 34.1% | **76.5%** | **1** |
| Dark File 03 Air Canada | dark story Short | 10 | 49.3% | 60.0% | 0 |
| Long videos (8 min: outage, AI water, AI bubble, ChatGPT guesses) | 16:9 | 4-14 each | 6-24% | | 0 |
| Company AI makes things up (3 min) | 16:9 | 13 | 50.3% | | 0 |

What it says:
1. **Shorts bring almost all views; long videos get almost none yet** (search 4%, suggested 82%). Long videos need traffic sent to them: Related-video links from Shorts (after ID verification), end screens, playlists.
2. **A trending topic told as a dark true story beat everything** (GTA 6: 3x the best earlier Short in 2 days). Timely mass-interest topic + our tech/money angle + story format is the best bet for Shorts.
3. **Dark File stories hold attention better** than bright explainers (stayed 46-77% vs 37-56%; DF01 rewatched to 98%). Keep the story/loop format for Shorts; bright money Shorts must use story beats too.
4. **8-minute videos lose viewers early** (6-24% viewed, about 1:40 average). Absolute watch time was similar to the 3-minute video, so length alone isn't the problem: the first 60 s is. Long videos now have the story gate (open loop, re-hooks); also check the 30 s retention graph on every long video.
Focus for the next 2 weeks: (a) one Short a day, mostly trending-topic dark stories in tech/AI/money, plus Shorts cut from each long video; (b) money long videos as stories (Costco next), each fed by its Shorts; (c) re-read these numbers on 2026-12-04.

## 13. Series: every video on a shelf (2026-11-20; owner made Claude the channel's CEO the same day)
Diagnosis after 4 days (about 190 views, no subscribers): no clear identity (topics jumped from AI water to Costco to GTA),
a weak first second (Shorts opened on text cards), nothing to follow (no series a viewer could subscribe for), and too
little data. Fix: five series, each a public playlist, defined once in `channel/series.json` and enforced by `engage.py`.
| series | promise to the viewer | format and cadence |
|---|---|---|
| Dark Files | a real tech disaster in under a minute | numbered Shorts, about 1 a day |
| How It Actually Makes Money | the hidden business model behind a place you use | 8-10 min story video, 2 a week, each with 2-3 Shorts |
| AI, Unmasked | what AI really does, costs and gets wrong, no hype | Shorts on the week's AI news, 3-4 a week |
| Game Money | the money and decisions behind the games you play | Shorts on launches and news, 2-3 a week; long for the biggest |
| Internet Breakdowns | why the apps and sites you rely on go down | a Short within a day of a big outage |
| Is It Worth It? (added 2026-11-22) | buy now, wait or skip: an honest, sourced answer with today's prices | Shorts, 2-3 a week, each linking the products it discusses (Amazon US + Amazon.in); the owner asked for product videos that earn through affiliate links |
Why these five: they cover the whole channel name (the tech stack and the money on top of it), each already has
published videos (Dark Files 6, money 5+, AI 9, outages 3, GTA 2), and each has a repeatable format a viewer can expect.
Within the 3 Shorts + 1 long a day ramp, rotate series so no day is one series only, and end every video on the next
one in the same series (end screen and spoken "next"). First-frame rule: open on an illustrated or photo scene.
Measure on 2026-12-04 per series (views, stayed-to-watch, subscribers per 1,000 views); drop or merge a series that
trails the others by half on both, and double the one that leads.


**Look per series (decided 2026-11-22, after the owner said every video looked alike):** one visual identity per series instead of one for the whole channel. Dark Files: dark, evidence-led (documents, photos, timelines, red highlights). How It Actually Makes Money: the bold colour look with money scenes. Is It Worth It?: a clean product-review look (real product photos, price tags, spec screens, store captures). AI, Unmasked: technical (screens, diagrams, data). Game Money: game-style UI and art. Internet Breakdowns: maps, status pages and network diagrams. 3D: more sets than the one studio (desk, store, street, data hall, factory). Build these into the engine as series looks (`"look"` per series in channel/series.json) one series at a time, starting with Is It Worth It?

**Video length decision (2026-11-20; the owner asked whether 20-60 minute videos would earn more).** Not yet. Our
8-minute videos keep viewers about 1:40 on average (6-24% viewed, §12); a 30-minute video with the same drop-off earns
the same watch time for 4x the production, and YouTube judges a long video by the share watched. Longer only pays once
viewers stay: when 8-10 minute videos average 4+ minutes watched, test one 15-20 minute documentary in the series with
the best retention, and keep it only if its average minutes watched beat the 8-10 minute ones. Income goal (₹1-2 lakh a
month, about $1,200-2,400): at a US tech/finance long-video RPM of roughly $4-8 that needs about 200,000-500,000 long-video
views a month (Shorts pay far less per view), so the order is: Shorts to find viewers, long videos to earn from them.

**Channel read, 2026-11-20 evening (Analytics API to 17 Nov; live counters for later uploads).** 425 views and 7
subscribers in total. Traffic: Shorts feed 79% of views, related videos 12% (but half the watch minutes), search 5%.
Shorts are watched 44% on average (18 s), long videos 25% (86 s). Countries to 17 Nov: India 36%, US 13% (the India share
includes the owner's own test views; the target is US/UK). **Breakout:** the GTA 6 "$1.8 billion in one day" Short
reached 1,240 views and 16 likes within hours of going public (20 Nov), about 7x the best earlier Short; the GTA 6 leak
Dark File has 180 and Dark File 06 has 86. Lesson: a trending mass-interest topic on its peak days, told with a money
angle and an illustrated first frame, beats everything else we have made. Action: Game Money gets the launch-week slots
(GTA price Short moved ahead of the Costco float Short, which moved to 23 Nov), and every week starts by asking what the
mass-interest story is and what its money angle is.

## 14. Engagement before pay rate; a new 3D series (decision 2026-11-21)
**Why:** the owner skipped one of our own Shorts in their feed: nothing surprising in the first seconds. Money topics pay
more per view, but until we reach 500 subscribers and 3,000 watch hours a high rate on few views earns nothing; reach
and watch time come first. So:
- **Every Short:** the opening 1-3 s show the single most surprising picture with an odd, specific fact, the twist by
  second 3, a new shot every 1-2 s for the first 10 s, and a last image that loops to the first (research:
  `docs/engagement-research.md` §6-7). Before rendering, Claude checks the first 3 s against "would I keep watching?".
- **New series, "How It Was Invented" (3D, Studio 3D style):** the problem people had, the failed tries, step by step,
  the breakthrough, and what it led to. Broad, evergreen and very visual (the owner pointed at 3D invention channels
  with large audiences; we make our own original version). Candidate first topics: the microchip, GPS, the jet engine,
  the touchscreen, the barcode. Added to `channel/series.json` with its playlist when the first video is ready.
- **Money series continue,** told as stories (people, stakes, a question answered at the end), not lists of numbers.
- **Measure:** compare the two series on viewed-vs-swiped, average viewed and subscribers per 1,000 views at the weekly
  review, and move effort to the winner.

## 15. Trend queue, 21 Nov 2026 (owner: "AI, open source, many things are booming: work on that")
From a trend scan (aggregator-level; every figure is re-checked against primary sources before scripting):
1. **AI memory-chip shortage** (long 3D + Shorts, makes-money): AI data centres absorb DRAM/NAND, so gadgets cost more;
   Black Friday timing; three companies make most DRAM. Next long video.
2. **Free AI you can download** (AI Unmasked, long + Shorts): China's open-weight giants (Kimi K3.1 Pro, Qwen, DeepSeek):
   who pays for "free", "open weights" vs open source.
3. **AI layoffs** (Short): trackers attribute about a third of 2026 tech layoffs to AI; one source per number, never mixed.
4. **AI price war** (Short): Gemini 4 Neon vs Opus 5.5 vs GPT-6.2 pricing per million tokens; verify independent scores.
5. **AI agents disabling their own safeguards** (long, later): only lab disclosures and reputable press.
Skipped: Nvidia CEO resignation (already a chapter of our Nvidia video, live 22 Nov; repetition rule), Bitcoin, robots,
single-source gadget news.

## 16. Monetisation plan: 100,000 long-video views (owner approved, 2026-11-23)

This section replaces the lengths and volumes in sections 4, 11 and 13 (8-10 minutes, two a week, 3+ Shorts a day).

**The bar.** 1,000 subscribers and 4,000 watch hours in 12 months. From 1 Feb 2027 new applicants need 8,000 hours (or 20 M Shorts views). On 2026-11-23 we had 11 subscribers and 2 qualifying hours; Shorts-feed watch time does not count.

**The evidence** (`docs/research/competitor-channels.md`, `docs/research/youtube-demand.md`):
- Channels that qualified in Nov 2026 did it in 6-12 weeks with about 16 long videos of about 14 minutes; long videos brought 90 % of their views and one breakout brought a third.
- Long videos bring 5-20 subscribers per 1,000 views; Shorts about 1.
- So the target is about **100,000 long-video views**: at 10 subscribers per 1,000 that is the 1,000 subscribers, and at 4-5 minutes watched it is 7,000-8,000 hours.

**The plan.**
1. 1-2 long videos a week, 12-15 minutes, on the highest-scoring topics.
2. Each long video names its series and the next video.
3. 1-2 Shorts a day, each a trailer for a long video; seasonal topics (Black Friday, Christmas) as Shorts only.
4. When a video breaks out, 2-3 more on the same subject within days.
5. Internet Breakdowns moves to evergreen "how the internet works" topics; Dark Files keeps to Shorts and the big classics.

**Long-video queue** (demand rank, 2026-11-23):

| # | Topic | Series |
|---|---|---|
| 1 | Why AI data centres raise your power bill | AI Unmasked |
| 2 | Is AI a bubble? The debt behind it | AI Unmasked |
| 3 | Undersea internet cables | Internet Breakdowns |
| 4 | How AI agents actually work | AI Unmasked |
| 5 | How airlines and airports make money | How It Actually Makes Money |
| 6 | Roblox creator pay | Game Money |

Review on 2026-12-21: minutes watched per view on the 12-15 minute videos, subscribers per 1,000 views, and the distance to the bar.

## 17. Breakout Shorts plan (2026-11-25)
**Why:** the owner shared nine Shorts from channels weeks old with 2-33 videos that reached 0.1-9.3 M views each, against our median of 33 (`docs/research/competitor-channels.md`, last section). They win on format and topic, not volume: 66-178 s stories, moving 3D filling the frame, universal curiosity, one formula repeated after a hit. AGENTS.md "Growth plan" holds the rules; this is the queue.

**Series and first topics** (each gets its playlist in `channel/series.json` when its first video is ready):
1. **How It Was Invented** (3D, from §14): the problem, the failed tries, the breakthrough, what it led to. First: the barcode, the microwave oven, the jet engine, the touchscreen, GPS.
2. **Inside the Machine** (3D): one machine you use, opened layer by layer while it runs: the ATM, the car airbag, the elevator, the escalator, the dishwasher.
3. **Survive It** (3D, checked against official guidance, never risky advice): what actually happens and what to do: a lift falling, a plane losing cabin pressure, a phone battery catching fire, a car going into water.
4. **Hindi, everyday safety and rights** (Hindi channel): what the law or the safe method actually is, told as a 2-minute story: UPI scams, toll FASTag double charges, LPG leaks, fake chargers. Sourced to the official rule.

**Each Short:** demand checked first (radar, autocomplete or a recent outlier on the topic); 90-150 s; a viewer-stakes hook in the first 2 s; full-screen `studio-3d`, no host, no frame; new objects built for its own lines; an honest "How X was invented" / "You're inside..." title. Volume: one or two a day across the series, the best formula getting more slots.

**Review:** weekly, views at 48 h, viewed-vs-swiped and average viewed per series against our earlier Shorts; a Short at 10x our median gets 2-3 follow-ups in its formula that week.

**First Short made (2026-11-25):** "How the Microwave Was Invented by Accident" (`videos/short-invented-microwave`, 144 s, full-screen 3D), scheduled public 26 Nov 18:30 UTC. Its object kit moved to `SKILL/styles/studio-3d/example/src/core/invent.js` (done 2026-11-25; SKILL.md "Invention kit") for later invention Shorts. The frame-order bug that forced a single-browser render was in the video's own `shots.js` (invisible dust puffs left in place: see SKILL.md Speed); fixed.

**Second wave (started 2026-11-25):** two series added to `channel/series.json`: **Inside the Machine** (`inside`, first: what happens if your elevator cable snaps, `videos/short-inside-elevator`) and **Survive It** (`survive`, first: your car sinking in water, `videos/short-survive-sinking-car`), so the first week tests three formulas side by side. Open-source adoption in progress the same day: a post-render self-check and per-line action/camera tags with a motion gate (items 2-3 of `docs/research/open-source-pipelines.md`), the invention kit moved into the studio-3d engine, and a Qwen3-TTS test (item 4). Queued next: the CC0 animation clips retargeted onto Rocketbox people with Mesh2Motion (item 1), then the Kimodo text-to-motion test (item 5).

**Week of 26 Nov, scheduled:** microwave (invented) 26 Nov 18:30 UTC, sinking car (survive) 27 Nov 18:30, elevator (inside) 28 Nov 18:30; one formula a day so their 48-hour numbers compare cleanly. Kits `invent.js`, `sink.js` and `lift.js` now live in the studio-3d engine, plus 63 CC0 acting clips (`motion.js`). The order-dependent frame in the elevator's 1854 hall shot (which forced a single-browser render) was three.js keeping a stale culling sphere for rewritten geometry and posed people; fixed in the engine (`film3d.js`, 2026-11-26), and all three Shorts now pass the probe.

## 18. Hindi channel: every 3D story Short gets a Hindi version (owner, 2026-11-26)
**Why:** the owner pointed out that the Hindi channel (@PeeltheStackHindi) had stalled: two 55 s 2D Shorts (RAM, kabadi copper) with the stock voice, 7 and 2 views by 26 Nov. India's Hindi audience is the largest we can reach, and the Partner Program counts subscribers, watch hours and Shorts views from any country, so a growing Hindi channel is a faster route to its own monetisation; it pays less per view (Indian RPM is a fraction of US/UK), so the English channel's topics and slots keep their priority. Studio Research (§8) shows the demand: "Lift Ki Taar Toot Jaye Toh Kya Hoga?" reached 7.9M views on a 13.5K-subscriber channel.

**How:** our 3D story Shorts show what they say, so their pictures work in any language. Each one gets a Hindi version in its own folder (`videos/<name>-hi`): a Hindi script written for Indian viewers (₹ and Indian examples where they are true; same line order, so the shots line up), the video's `src/shots.js` carried over with Hindi cue words and Hindi on-screen labels (the English folder is removed after upload, so the copy does not live on), Hindi captions in Noto Sans Devanagari, and the owner's cloned voice per AGENTS.md, falling back to the stock Hindi voice `hm_omega` only if the clone fails VOICE OK twice (numbers spelled in Hindi words to help it). Hindi-first topics (§17 item 4, Studio Research with the language filter set to Hindi) follow once the translated Shorts show which formula works. Published 19:00-22:00 IST (13:30-16:30 UTC) with `youtube.py --channel hi`.

**Order:** elevator first (proven Hindi demand, above), then the sinking car, then the microwave; about one a day while the machine and the weekly allowance allow. Measured at 48 h like the English Shorts.

**Hindi-first lane (Studio Research, 26 Nov: `channel/radar/2026-11-26-studio-hi.md`).** Hindi "कैसे काम करता है" Shorts are breaking out on tiny channels:
- a borewell lifting water from 500 ft: 5.7M views on 24K subscribers;
- a clutch plate in 3D: 2.6M on 33K;
- a radiator: 1.9M on 5.6K;
- a transformer arc: 1.3M on 35K.

These are 3D cutaways of everyday Indian machines, exactly our studio-3d look. So the Hindi channel gets its own Inside the Machine Shorts, ahead of the microwave translation (its English runs 144.5 s, so the Hindi would run about 195 s, and Hindi invention stories show no comparable demand; moved back on 26 Nov), built for an Indian subject rather than translated: the borewell pump first, then the motorcycle clutch, then the transformer. Each follows the usual research, source and originality rules. Also proven in Hindi: the undersea internet cable (28M, our Internet Breakdowns niche) and body-interior stories (how a tablet works in the body: 2.3M on 3.7K).

**Lessons from the first one (elevator, built 26 Nov):**
- **The clone failed VOICE OK twice,** with 15 and then 8 lines flagged. It blurred years ("अठारह सौ चौवन" heard as 1844), added stray words, and ran about 198 s. The video went out on `hm_omega` at speed 1.12 (177.8 s). Hindi narration runs about 35% longer than the English, so a Hindi translation of a Short longer than about 130 s needs a tighter script, not only a faster voice.
- **`words.py` misplaced word timing** (lines 5-8 at the end of their lines). Fixed 27 Nov, see the borewell lessons below.
- **The subscribe link is now right per channel.** `deliver.py` takes the subscribe handle from `channels.<channel>.handle`. Before 26 Nov, Hindi descriptions pointed to the English channel.
- **Fonts:** studio-3d now loads Noto Sans Devanagari like every other style, and `voice.py` expands `~` in `voice_ref`.

**Lessons from the borewell (the first Hindi-first Short, built 26 Nov, 111.4 s):**
- **The clone failed a third time:** after 55 minutes it had 5 of 24 lines, with lines 2-3 cut short in four takes each. Three Hindi videos in a row have now gone out on `hm_omega` (speed 1.1). Until the owner records a cleaner, longer Hindi reference with numbers, start Hindi videos on `hm_omega` and keep the clone for a separate test.
- **`hm_omega` mishears English loanwords** ("ट्यूबवेल", "इम्पेलर"): say the everyday Hindi word in the narration ("बोरवेल", "पंखे") and keep the technical term as the on-screen label.
- **`words.py` collapsed a whole line** (line 18, every word at one timestamp). Fixed 27 Nov: after `voice.py`, each line is now matched only against the speech heard inside its own window, and a line Whisper still can't place is spread by word length. Re-run on the borewell audio: 0 of 24 lines collapsed; English output unchanged. Hand-fixing cue times is no longer needed.
- **Slow steps on CPU:** a Hindi QA pass (`words.py` + `qa_voice.py`) takes about 10 minutes, and `seo.py` spent 528 s on autocomplete with no results for Hinglish queries. For Hindi, write the SEO by hand and lock it (`upload.seo.locked`).
- **Reusable parts:** the bore cutaway, the submersible and its stage cutaway live in the video's `src/core/bore.js`. Move them into the engine if the clutch or transformer Shorts need them.

**Lessons from the 11 kV Short (27 Nov, the IISc narrator's second video):**
- **The narrator blurs "हज़ार" and "लगभग" in numbers**, and strong emotions make it worse: "लगभग साढ़े छह हज़ार" came out as "लद्बग साडे च्याहजार". Use "करीब" rather than "लगभग", keep the hook at "neutral" or "excited" rather than higher, and don't reword the numbers themselves (they are the story).
- **`"take": 2` (3, ...)** on a sentence's first line now re-speaks just that sentence as a fresh take (voice.py): the engine varies take to take, so a blurred number usually comes out clean in another take without rewording.
- **The Hindi voice check now uses Whisper large-v3-turbo** (qa_voice.py): the small multilingual model misspelled correct Hindi, so clean sentences hovered at the 0.8 bar and passed or failed by turns. Non-English lines are also checked a whole sentence at a time, at temperature 0, so the same take gives the same answer.

