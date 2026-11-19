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

**Take the watch-hours route, not the 10 million Shorts route.** Arithmetic:
- 4,000 hours = 240,000 minutes. At about 3.5 minutes watched per view of an 8-10 minute video, that is about **70,000 long-video views**.
- 1,000 subscribers: long videos gain roughly 1 subscriber per 106 views, Shorts roughly 1 per 505 views (vidIQ figures via a secondary source; rough). 70,000 long views ≈ 660 subscribers; the other ≈ 340 need about 170,000 Shorts views.
- So the working target is **70,000 long views + 170,000 Shorts views**, against 10,000,000 Shorts views on the other route.

Shorts are for discovery and subscribers. Channels posting about five Shorts a month averaged twice the views per long video (Metricool, 799,718 videos; correlation), and a 25-40 % Shorts share did best in education ([AIR, 18,000 channels](https://air.io/en/audience-growth/do-youtube-shorts-help-your-long-form-videos-grow-data-from-18000-channels)).

**Honest odds:** a new channel reaching this in 11 weeks is unlikely; one video taking off would do it. If the date is missed, the same plan continues toward 8,000 hours.

## 2. Niche

**How AI really works, and where it breaks: for people who use AI at work but don't build it.** One topic family, so YouTube learns who the channel is for. Money enters as "AI and your money" (costs, agent payments, AI companies), not as general personal finance yet.

## 3. Three kinds of video

| Kind | Purpose | Example |
|---|---|---|
| **Basics** (evergreen) | found through search for months | What happens when you ask ChatGPT a question |
| **Breaks** (stories) | shareable, high emotion | One sentence can break your company's AI |
| **News, explained** (timely) | rides a trending search for a week | AI agents can now spend your money |

## 4. Sequence (long videos, 8-10 minutes, two a week)

| # | Title (working) | Kind | Notes |
|---|---|---|---|
| 1 | What Actually Happens When You Ask ChatGPT a Question | Basics | the entry point: tokens, prediction, no "database of answers" |
| 2 | Why AI Makes Things Up (and Sounds So Sure) | Basics | hallucination |
| 3 | How Your Company's AI Is Really Built | Basics | **made** (`videos/nova-en`, 3 min) |
| 4 | One Sentence Can Break Your Company's AI | Breaks | **made** (`videos/nova-part-2`, 8 min) |
| 5 | The AI Bill: Why Every "Hello" Costs Money | Basics | promised at the end of #4 |
| 6 | AI Agents Can Now Spend Your Money. Here's How. | News | hook: agent payment wallets (reported Nov 2026; verify first) |
| 7 | How AI "Remembers" You (and What It Forgets) | Basics | context window, memory |
| 8 | How AI Companies Make Money (and Lose Billions) | News | hook: AI company IPOs (reported Nov 2026; verify first) |
| 9 | AI Agents Explained: What They Can Do Alone, and Where They Fail | Basics | |
| 10 | The Chips Behind AI: Why One Company Matters So Much | News | hook: chip-maker news (verify first) |
| 11 | 5 Times AI Got It Badly Wrong (and What Each Teaches) | Breaks | sourced incidents only |
| 12 | How to Check Whether an AI Answer Is True | Basics | practical, saveable |

News topics come from newsletter round-ups and are unverified; each is fact-checked against primary sources before scripting, and swapped for the then-current story if stale.

## 5. Shorts (one or two a week, 30-45 seconds, vertical)

Each Short is one self-contained surprising moment from the long video, with its own hook, ending on a pointer to the full video (YouTube's "related video" link). Examples from #4: the $1 car, the leaked rulebook "Sydney", the white-text resume.

## 6. Rhythm

Two long videos and one or two Shorts a week, published on fixed days (Shorts stay near the 25-40 % share of uploads that did best; an earlier draft said six a week, which the evidence in section 7 does not support). Every video passes `engage.py`, is uploaded Private, and goes public on the owner's word. Results go into `docs/video-metrics.csv`; after four videos, compare and lean toward the kind that performs best.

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

Run `python3 channel/topics.py` (free, no accounts). It writes `channel/topics/<date>.md` with three signals:
**ASK** (what people type into YouTube search), **WATCH** (this month's most-viewed long videos in the niche, with views
per day) and **NEWS** (the week's top Hacker News stories). Search stems live in `channel/topics.json`.

Score each candidate 0-2 on five questions; make the highest scorers, and re-order section 4 when the signals say so:
1. **Demand:** is it typed into search (ASK) and has a recent video on it done well (WATCH)?
2. **Fit:** is it "how AI works / where it breaks / AI and money" for non-engineers?
3. **Timely or lasting:** in the news this week, or searched all year?
4. **Provable:** can every claim be sourced to a primary source?
5. **Feeling:** is there a surprise, a failure or a stake for the viewer?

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
and dollars; topics chosen from US search suggestions (`gl=US` in `topics.py`); publishing around 9-11 am US Eastern
(evening in India, afternoon in the UK). Do not seed early views from Indian friends or our own accounts: early viewers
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
File 01: `videos/dark-file-01` (Bing "Sydney" told a reporter to leave his wife, Feb 2023). Candidates for 02+: the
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
1. Gas stations: built 2026-11-19 (`videos/gas-stations/`).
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
