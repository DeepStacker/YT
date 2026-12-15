# YouTube demand vs competition research (collected 2026-11-23)

Purpose: choose topics by what people already watch, relative to how hard the results page is to enter, for the fastest route to the Partner Program (1,000 subscribers plus 4,000 watch hours, or 10M Shorts views in 90 days). Metadata only; no API key, no login, no downloads.

## Read this first (caveats)

- **Snapshot, one request per query, 2026-11-23.** YouTube ranks by relevance plus freshness and personalisation. The requests came from an Indian IP with `hl=en&gl=US`; the long-video results look US-leaning but the Shorts shelves contain a lot of Hindi content (e.g. credit-card, shrinkflation and spotify shelves). Treat Shorts numbers as "what the algorithm shows a browser on this machine", not US-only demand.
- The results page gave 6-20 long videos per query (average about 15), not a fixed 20. "Top 10" below is the first 10 returned; the outlier count uses all returned (up to 20) with a known subscriber count.
- Subscriber counts come from each channel page (rounded: "1.29K", "2.3M"). Channels hiding subscribers count as unknown. Some channels with tiny counts that rank first are probably clip or re-upload channels.
- Several queries returned mostly recent, low-view videos (e.g. "how does costco make money": median 180 views, top-5 age 1 month). That is the page being dominated by fresh uploads, not proof that nobody wants the topic: real Costco/Starbucks/Netflix explainers with millions of views exist deeper in the results. Rows whose "Top5 age" is 0-2 months and views are under 5K should be read as **unmeasured**, not **zero demand**.
- Shorts shelves carry title and views only (no channel, no age, no subscriber count), so Shorts have **no competition column**; the Shorts score is demand-only.
- Search results measure existing supply plus demand; they do not give search volume. Autocomplete (below) is the only direct demand signal and it is binary.

## How the numbers were collected

1. **Candidates (70 long-video queries + 20 Shorts queries).** Seeds were our five series plus adjacent consumer-money and tech topics. Autocomplete (`suggestqueries.google.com/complete/search?client=firefox&ds=yt`, 1 s apart) was run for about 40 seed phrases and for each candidate: 56 of 65 candidate phrasings returned themselves or a longer variant as a suggestion, i.e. people type them. Raw output: `autocomplete.json`, `ac_topics.json`. Autocomplete from this IP skews Indian (many Hindi/Tamil suffixes, "khan sir"), so generic seeds like "what happened to" were useless; entity-specific queries worked. Google Trends was **not** read (no free endpoint reachable without a browser session; skipped rather than guessed). News-timed topics come from the coordinator's vidIQ outlier feed (2026-11-23) and the search results' own freshness.
2. **Search pages.** `curl https://www.youtube.com/results?hl=en&gl=US&search_query=...` (consent cookie, desktop user agent), 3 s apart, `ytInitialData` parsed for `videoRenderer` (title, views, age, channel id, length) and `shortsLockupViewModel` (title and views from its accessibility text). About 10% of first requests returned a page with zero videos; those were re-fetched. No 429s were hit.
3. **Subscribers.** One fetch per unique channel (about 640 channels), `https://www.youtube.com/channel/<id>`, first "N subscribers" string; 4 parallel requests, about 0.8 s apart.
4. **Metrics per topic.**
   - Median views of top 10; **views per month** = views / max(age in months, 1), median of top 10 (this is "recent demand").
   - **Median subscribers** of top-10 channels; **>=1M** = how many of the top 10 are from 1M+ channels.
   - **Outliers** = videos (of all returned) with views >= 3x the channel's subscribers.
   - **Gap** = median age of the top 5 results is over 24 months.
   - **Score = views-per-month x (0.1 + outlier share) x 1.25 if gap / (log10(1 + median subs / 1000) + 1)**. The outlier share (outliers / videos with known subs) rewards topics where small channels win; the 0.1 floor keeps big-channel-only topics from scoring zero; the gap multiplier rewards stale results; dividing by the log of median subscribers makes competition matter without letting one giant channel zero a topic. It is a heuristic for ranking, not a forecast; read it with the columns beside it.
5. Helper scripts and raw JSON: `/private/tmp/claude-501/-Users-deepstacker-WorkSpace-dupcq-YT/6ac6cc3c-d8aa-4ecc-b41c-72f6e59c4cd8/scratchpad/demand/` (`run.py`, `extra.py`, `chan.py`, `analyze.py`, `raw/`, `channels.json`, `analysis.json`). Scratch only; not in the repo.

## Ranked table: long-video topics (all 70 queries)

Columns: median views of top 10 | median views per month | median subscribers of ranking channels | top-10 videos from 1M+ channels | outliers/videos with known subs | median age in months of top 5 | top-10 videos under 12 months old | gap (Y = results older than 2 years) | score.

| # | Topic query | Series | Med views top10 | Views/mo (med) | Med subs | >=1M ch (top10) | Outliers (>=3x subs) | Top5 age mo | Last-12mo in top10 | Gap | Score |
| 1 | ai data centers electricity | AI Unmasked | 654.6K | 312.4K | 150.5K | 1 | 4/9 | 1 | 10 | - | 53473 |
| 2 | ai bubble explained | AI Unmasked | 401.8K | 221.3K | 288.5K | 0 | 2/7 | 0 | 10 | - | 24659 |
| 3 | how do undersea internet cables work | Internet Breakdowns | 1.8M | 95.9K | 632.0K | 2 | 4/10 | 72 | 3 | Y | 15766 |
| 4 | how do ai agents work | AI Unmasked | 628.4K | 100.9K | 339.0K | 1 | 4/12 | 5 | 9 | - | 12386 |
| 5 | how do airlines make money | HIAMM | 867.6K | 49.0K | 155.0K | 2 | 7/13 | 24 | 3 | - | 9800 |
| 6 | what happened to theranos | Dark Files | 1.0M | 58.1K | 394.0K | 4 | 5/14 | 48 | 3 | Y | 9229 |
| 7 | how does youtube make money | HIAMM | 955.1K | 51.1K | 2.3M | 7 | 5/12 | 48 | 3 | Y | 7560 |
| 8 | gta 6 budget | Game Money | 304.9K | 304.9K | 1.3M | 2 | 0/3 | 0 | 7 | - | 7422 |
| 9 | what happened to wework | Dark Files | 869.8K | 29.9K | 351.4K | 4 | 4/10 | 36 | 3 | Y | 5265 |
| 10 | how does roblox make money | Game Money | 139.4K | 15.3K | 24.2K | 0 | 7/10 | 24 | 6 | - | 5099 |
| 11 | is ai a bubble | AI Unmasked | 166.7K | 166.7K | 410.5K | 0 | 0/3 | 0 | 10 | - | 4611 |
| 12 | how does tiktok make money | HIAMM | 147.2K | 17.3K | 12.5K | 1 | 2/5 | 11 | 7 | - | 4067 |
| 13 | how does openai make money | HIAMM | 62.8K | 7.0K | 84 | 0 | 3/6 | 8 | 9 | - | 4030 |
| 14 | how does chatgpt work | AI Unmasked | 354.9K | 27.0K | 969.0K | 2 | 4/10 | 24 | 4 | - | 3388 |
| 15 | jensen huang nvidia removed | AI Unmasked | 178.9K | 178.9K | 20.3M | 1 | 0/3 | 0 | 10 | - | 3370 |
| 16 | how do credit card rewards work | HIAMM | 599.7K | 38.4K | 3.9M | 5 | 3/14 | 36 | 4 | Y | 3286 |
| 17 | how do video games make money | Game Money | 264.5K | 26.2K | 434.5K | 1 | 2/8 | 36 | 4 | Y | 3153 |
| 18 | how does steam make money | Game Money | 200.5K | 10.4K | 172.0K | 0 | 4/6 | 36 | 6 | Y | 3065 |
| 19 | silk road story | Dark Files | 486.1K | 29.8K | 799.5K | 1 | 3/10 | 24 | 5 | - | 3050 |
| 20 | how does amazon make money | HIAMM | 295.5K | 14.8K | 26.3K | 2 | 3/10 | 48 | 5 | Y | 3043 |
| 21 | will ai take your job | AI Unmasked | 110.4K | 38.0K | 748.0K | 4 | 2/11 | 6 | 9 | - | 2763 |
| 22 | how does mcdonalds make money | HIAMM | 99.6K | 16.6K | 649.0K | 2 | 4/8 | 12 | 7 | - | 2616 |
| 23 | how does the internet work | Internet Breakdowns | 1.1M | 18.4K | 638.5K | 2 | 3/10 | 72 | 1 | Y | 2411 |
| 24 | how does a vpn work | Internet Breakdowns | 631.4K | 18.7K | 1.8M | 3 | 4/12 | 36 | 2 | Y | 2377 |
| 25 | how does wifi work | Internet Breakdowns | 901.5K | 14.5K | 856.5K | 3 | 5/12 | 72 | 2 | Y | 2375 |
| 26 | openai anthropic debt trillion ai bubble | AI Unmasked | 79.0K | 79.0K | 1.4M | 1 | 0/1 | 0 | 10 | - | 1909 |
| 27 | deepseek explained | AI Unmasked | 232.8K | 21.0K | 383.0K | 1 | 2/9 | 12 | 10 | - | 1889 |
| 28 | ftx collapse explained | Dark Files | 267.1K | 5.9K | 152.1K | 0 | 2/6 | 36 | 3 | Y | 1012 |
| 29 | how does telegram make money | HIAMM | 98.1K | 5.2K | 18.3K | 1 | 5/15 | 12 | 6 | - | 988 |
| 30 | what happened to humane ai pin | Dark Files | 95.9K | 10.2K | 548.0K | 3 | 2/9 | 24 | 3 | - | 876 |
| 31 | loot boxes explained | Game Money | 30.7K | 4.5K | 37.4K | 2 | 3/11 | 72 | 5 | Y | 812 |
| 32 | what happened to blockbuster | Dark Files | 95.9K | 7.2K | 997.0K | 3 | 2/10 | 72 | 5 | Y | 680 |
| 33 | what happened to myspace | Dark Files | 224.2K | 3.5K | 394.0K | 2 | 4/9 | 36 | 4 | Y | 656 |
| 34 | what is dns | Internet Breakdowns | 549.9K | 6.6K | 471.5K | 3 | 2/12 | 60 | 2 | Y | 597 |
| 35 | how does temu make money | HIAMM | 69.9K | 4.7K | 132.0K | 0 | 3/11 | 24 | 4 | - | 566 |
| 36 | how does shein make money | HIAMM | 8.0K | 2.7K | 496.0K | 0 | 1/2 | 9 | 9 | - | 435 |
| 37 | how does spotify make money | HIAMM | 6.2K | 840 | 2.2K | 0 | 5/11 | 24 | 5 | - | 309 |
| 38 | how does fortnite make money | Game Money | 25.9K | 995 | 3.0K | 0 | 3/8 | 24 | 5 | - | 295 |
| 39 | why do games cost 70 dollars | Game Money | 11.4K | 317 | 538 | 0 | 3/4 | 12 | 6 | - | 227 |
| 40 | cloudflare outage explained | Internet Breakdowns | 28.1K | 2.3K | 275.2K | 0 | 2/9 | 12 | 9 | - | 219 |
| 41 | how does nvidia make money | AI Unmasked | 24.4K | 2.0K | 333.5K | 2 | 2/8 | 2 | 8 | - | 202 |
| 42 | microsoft voluntary exit 25 percent workforce | AI Unmasked | 5.7K | 5.7K | - | 0 | 0/0 | 1 | 10 | - | 190 |
| 43 | how does netflix make money | HIAMM | 11.7K | 408 | 3.0K | 0 | 4/10 | 10 | 7 | - | 127 |
| 44 | solarwinds hack explained | Dark Files | 27.7K | 512 | 26.1K | 0 | 3/8 | 60 | 1 | Y | 125 |
| 45 | why is printer ink so expensive | HIAMM | 10.5K | 745 | 682.0K | 2 | 2/5 | 60 | 3 | Y | 121 |
| 46 | nintendo switch 2 price | Game Money | 39.3K | 3.9K | 197.7K | 1 | 0/4 | 12 | 9 | - | 117 |
| 47 | chatgpt claude grok outage | Internet Breakdowns | 3.7K | 3.4K | - | 0 | 0/0 | 2 | 10 | - | 115 |
| 48 | how does chick-fil-a make money | HIAMM | 718 | 294 | 1.4K | 0 | 3/7 | 2 | 6 | - | 113 |
| 49 | aws outage explained | Internet Breakdowns | 25.4K | 3.6K | 326.0K | 1 | 0/6 | 12 | 10 | - | 101 |
| 50 | why are gpus so expensive | Game Money | 1.1K | 414 | 2.4K | 0 | 2/8 | 1 | 9 | - | 94 |
| 51 | how does costco make money | HIAMM | 180 | 178 | 530 | 0 | 2/4 | 1 | 9 | - | 90 |
| 52 | why is ram so expensive | Internet/AI | 1.8K | 886 | 351.0K | 1 | 1/5 | 10 | 10 | - | 75 |
| 53 | how does buy now pay later make money | HIAMM | 233 | 170 | 1.6K | 0 | 6/12 | 1 | 9 | - | 73 |
| 54 | how does disney make money | HIAMM | 23.4K | 778 | 98.3K | 1 | 1/10 | 48 | 5 | Y | 65 |
| 55 | how does uber make money | HIAMM | 39.1K | 405 | 22.4K | 2 | 1/5 | 36 | 3 | Y | 64 |
| 56 | equifax data breach explained | Dark Files | 6.7K | 99 | 1.1K | 1 | 8/14 | 60 | 1 | Y | 63 |
| 57 | how does robinhood make money | HIAMM | 26.2K | 1.4K | - | 0 | 0/0 | 60 | 6 | Y | 60 |
| 58 | crowdstrike outage explained | Internet Breakdowns | 70.5K | 2.9K | 10.2M | 1 | 0/3 | 24 | 1 | - | 59 |
| 59 | how do banks make money | HIAMM | 83.6K | 2.3K | 9.1M | 2 | 0/3 | 48 | 4 | Y | 59 |
| 60 | 23andme bankruptcy data | Dark Files | 2.2K | 211 | 49.2K | 0 | 5/11 | 12 | 10 | - | 43 |
| 61 | shrinkflation explained | HIAMM | 8.0K | 208 | 1.3M | 2 | 2/4 | 12 | 3 | - | 30 |
| 62 | cambridge analytica explained | Dark Files | 16.1K | 547 | 1.3M | 2 | 1/14 | 96 | 2 | Y | 29 |
| 63 | why are streaming prices going up | HIAMM | 48 | 48 | 23 | 1 | 3/7 | 0 | 9 | - | 25 |
| 64 | how much does chatgpt cost to run | AI Unmasked | 121 | 62 | 2.1K | 0 | 2/4 | 2 | 6 | - | 25 |
| 65 | how does starbucks make money | HIAMM | 75 | 41 | 516 | 0 | 6/10 | 1 | 8 | - | 25 |
| 66 | black friday deals are fake | Seasonal | 575 | 193 | 4.4M | 2 | 1/4 | 0 | 6 | - | 15 |
| 67 | why are concert tickets so expensive | HIAMM | 1.2K | 297 | - | 0 | 0/0 | 0 | 8 | - | 10 |
| 68 | how does venmo make money | HIAMM | 286 | 15 | 935 | 0 | 4/11 | 72 | 6 | Y | 7 |
| 69 | why do websites crash on black friday | Internet Breakdowns | 76 | 23 | 306 | 0 | 1/5 | 5 | 4 | - | 6 |
| 70 | how does ticketmaster make money | HIAMM | 16 | 16 | 16 | 0 | 1/7 | 1 | 9 | - | 4 |

Reading it: the top of the table is **news-driven AI topics** (huge recent demand, almost all results under 2 months old: a window, not an evergreen), then **evergreen explainers with old results** (undersea cables, airlines, Theranos, WeWork, YouTube, Roblox, credit cards, Steam).

### Outlier videos (views far above the channel's subscribers, last 18 months, 100K+ views)

These show that small channels can win on the topic. Full list in `analysis.json`; the strongest:

- 235x: "How Fiber Optic Cables Are Made and Laid Across the Ocean" (597K views, 2.5K-sub channel, 5 mo) for undersea cables.
- 207x: "How Much Should Games Cost?" (221K, 1.1K subs) for game prices.
- 130x: "The Economy Behind Netflix | How Netflix Makes Money" (396K, 3.0K subs, 3 mo).
- 50x: Roblox developer income story (151K, 3K subs); 22x: "How I became a Roblox MILLIONAIRE at 16" (1.2M).
- 39x: "The 'Buy Now Pay Later' Trap, Explained" (6.1M, 156K subs); 7x: "The 'Disney Vacation' Trap, Explained" (1.2M).
- 36x: "How AI Agents Actually Work" (352K, 9.9K subs, 2 mo).
- 19x: "How Airports Actually Make Money?" (695K, 37K subs, 3 mo).
- 18x: "Why Tech Companies Are Quietly Cancelling AI Data Centers" (2.5M, 141K subs, 6 mo); 12x: "The Entire AI Data Center Explained" (648K).
- 10x: "How much Money my first Steam Game made" (198K, 20K subs).
- Pattern: **money stories told with a number or a "trap" frame** and **"how X actually works" pieces with strong visuals** beat their channels' size. Both fit our engine.

### Coordinator's vidIQ signals, measured the same way

| Topic query | Med views top10 | Views/mo | Med subs | Outliers | Note |
|---|---|---|---|---|---|
| is ai a bubble | 167K | 167K | 411K | 0/3 | Fresh results only (all under 12 months); strong demand, results too new to rank gap |
| ai bubble explained | 402K | 221K | 289K | 2/7 | Rank 2 overall; 0 results from 1M+ channels |
| openai anthropic debt trillion ai bubble | 79K | 79K | 1.4M | 0/1 | Only the long-tail query; the debt angle is new, few videos exist yet |
| jensen huang nvidia removed | 179K | 179K | 20.3M | 0/3 | Dominated by one 20M-sub channel; news burst, hard for us |
| microsoft voluntary exit 25 percent workforce | 5.7K | 5.7K | unknown | 0/0 | Small; vidIQ's 3x outlier is a single video, not a lane |
| chatgpt claude grok outage | 3.7K | 3.4K | unknown | 0/0 | Small; a Shorts/Internet Breakdowns news hook, not a long-video topic |

Verdict: AI bubble / AI debt is the one confirmed hot lane (query "ai bubble explained" has 221K views a month and no 1M+ channel in the top 10, outliers present). Nvidia leadership and Microsoft exits are one-off news bursts and not worth a long video; use them only as Shorts hooks inside the bubble story.

## Ranked Shorts demand (Shorts-specific queries, 20)

Shorts shelf per query (about 25 Shorts): median views, median of the top 10, max, count over 1M, share over 100K. Many shelves mix memes and Hindi content; where the top short is a joke or non-English the topic's *usable* demand is lower than shown.

| Shorts query | n | median views | top-10 median | max | >=1M | share >=100K | top short |
| costco rotisserie chicken shorts | 25 | 2.3M | 9.8M | 56.0M | 13 | 80% | COSTCO CHICKEN SHIRT ACTUALLY WORKS!!! #ojm #funny |
| tiktok ban shorts | 25 | 552.0K | 8.2M | 22.0M | 12 | 72% | Me and my friend after tiktok comeback 😎 most vira |
| nvidia gpu shorts | 32 | 201.0K | 4.0M | 12.0M | 10 | 56% | Nvidia RTX 3080 Mini! The Future of GPUs! #shorts  |
| credit card rewards shorts | 25 | 27.0K | 408.0K | 12.0M | 4 | 32% | 1,75,000 ka Cashback | Credit Card se Car kharidne |
| roblox money shorts | 25 | 12.0K | 28.5K | 1.1M | 1 | 12% | In This World, IQ is money...😭#roblox #rblx #stori |
| ram price shorts | 31 | 7.6K | 1.6M | 8.0M | 8 | 29% | Mobile & Laptops ARE 'CRYING' Now! RAM Prices Insa |
| chatgpt cost shorts | 23 | 3.4K | 1.4M | 47.0M | 5 | 39% | Can ChatGPT save you incase of War ? 💀🚀 | Kuldeep  |
| ai bubble shorts | 25 | 2.3K | 200.0K | 6.2M | 3 | 24% | Save your Money this Diwali 🙏🏼🚨 ( AI Bubble about  |
| why is tech so expensive shorts | 25 | 1.6K | 26.5K | 13.0M | 1 | 12% | Why PS5 is so Expensive🤑🔥#shorts #ps5 |
| shrinkflation shorts | 25 | 1.0K | 3.9M | 42.0M | 7 | 36% | क्या होता है SHRINKFLATION?🤔🤔 #shorts #shrinkflati |
| spotify money shorts | 22 | 452 | 162.0K | 583.0K | 0 | 27% | तरीका दूसरे का, कमाई Spotify की ! #shorts #spotify |
| netflix password sharing shorts | 25 | 409 | 36.0K | 1.5M | 1 | 12% | Sharing Netflix password be like | Manish Kharage  |
| how uber surge pricing works shorts | 25 | 384 | 2.6K | 11.0K | 0 | 0% | How Uber surge pricing works |
| aws outage shorts | 23 | 220 | 1.1K | 77.0K | 0 | 0% | POV: #aws Goes Down |
| theranos shorts | 24 | 94 | 572 | 16.0K | 0 | 0% | Why Theranos Went Bankrupt - The Story of Elizabet |
| black friday fake discounts shorts | 25 | 63 | 1.1K | 9.6K | 0 | 0% | Never Trust A Black Friday "Discount" #shorts |
| data breach shorts | 25 | 59 | 665.0K | 19.0M | 4 | 24% | Your Data is not safe 😭🤯 | ft.@rajshamani #ytshort |
| subscription traps shorts | 22 | 42 | 605 | 1.2K | 0 | 0% | Subscription Trap: Har Cheez Ke Liye Paise Kyun De |
| hidden fees shorts | 22 | 35 | 507 | 14.0K | 0 | 0% | Delta Violated Spirit Airlines’ Hidden Fees 💀😂 #sh |

### Shorts shelf for each long-video topic (top 30 of 70 by median views)

| Topic | Shorts shelf n | median | max | >=1M |
| how does youtube make money | 25 | 1.8M | 22.0M | 15 |
| how do ai agents work | 25 | 182.0K | 2.4M | 2 |
| how do video games make money | 25 | 158.0K | 5.6M | 4 |
| how does tiktok make money | 25 | 115.0K | 1.2M | 2 |
| ai bubble explained | 25 | 77.0K | 2.8M | 2 |
| how do undersea internet cables work | 25 | 76.0K | 11.0M | 6 |
| how does roblox make money | 25 | 66.0K | 25.0M | 8 |
| is ai a bubble | 25 | 63.0K | 633.0K | 0 |
| what is dns | 25 | 53.5K | 9.4M | 2 |
| how does chatgpt work | 25 | 50.5K | 18.0M | 10 |
| jensen huang nvidia removed | 25 | 46.0K | 502.0K | 0 |
| how does a vpn work | 25 | 40.0K | 6.7M | 2 |
| how does fortnite make money | 25 | 38.0K | 260.0K | 0 |
| how does temu make money | 25 | 22.0K | 13.0M | 2 |
| microsoft voluntary exit 25 percent workforce | 25 | 20.5K | 1.5M | 1 |
| silk road story | 25 | 16.0K | 744.0K | 0 |
| deepseek explained | 25 | 16.0K | 6.1M | 3 |
| what happened to theranos | 25 | 12.8K | 1.9M | 1 |
| ai data centers electricity | 25 | 12.0K | 13.0M | 3 |
| gta 6 budget | 25 | 12.0K | 57.0M | 5 |
| how do credit card rewards work | 25 | 9.7K | 10.0M | 1 |
| how does venmo make money | 25 | 7.7K | 16.0K | 0 |
| how does shein make money | 25 | 6.0K | 10.0M | 1 |
| will ai take your job | 25 | 5.9K | 13.0M | 4 |
| cambridge analytica explained | 25 | 4.0K | 28.0K | 0 |
| why is ram so expensive | 25 | 3.4K | 10.0M | 4 |
| how does steam make money | 25 | 2.8K | 2.3M | 2 |
| how does spotify make money | 25 | 2.8K | 5.7M | 1 |
| how does the internet work | 25 | 2.8K | 7.3M | 6 |
| how does openai make money | 25 | 1.7K | 4.2M | 1 |

Reading the Shorts numbers:
- **Median** shows how healthy the shelf is for an average Short; **top-10 median and >=1M count** show the ceiling. A shelf with a 2.3M median (Costco, YouTube money, TikTok ban) is a topic YouTube pushes hard; most of that is meme and personality content, so we should copy the topic, not the format.
- Strong ceilings with weak medians (shrinkflation top-10 median 3.9M, RAM prices 1.6M, data breaches 665K, ChatGPT cost 1.4M) mean a few viral Shorts and many dead ones: high variance, winnable with a good hook.
- Dead shelves (Uber surge pricing, AWS outage, Theranos, Black Friday "discounts", subscription traps, hidden fees: medians under 400 views) are underserved or unwanted; the lack of any big Short means we cannot tell which.

## Top 15 long-video topics

Chosen on score, outlier evidence, US/UK stakes (RPM), and fit with a code-animated explainer. Titles are at most 60 characters.

| # | Suggested title | Series | Why (numbers) |
|---|---|---|---|
| 1 | Why AI Data Centers Are Raising Your Power Bill | AI Unmasked | 312K views/mo, 4/9 outliers, median subs 150K; US bills angle; results all under 2 months old (act within weeks) |
| 2 | The AI Bubble: Who Owes What to Whom | AI Unmasked | 221K views/mo, 2/7 outliers, no 1M+ channel; vidIQ debt outliers (23x, 22x) |
| 3 | How Undersea Cables Carry the Internet (and How They Break) | Internet Breakdowns | 1.8M median views, 96K/mo, 4/10 outliers, results 6 years old; the 235x outlier is a small channel |
| 4 | How AI Agents Actually Work (With Animation) | AI Unmasked | 101K/mo, 4/12 outliers, median subs 339K; 36x outlier at 9.9K subs |
| 5 | How Airlines Really Make Money (It's Not Tickets) | How It Actually Makes Money | 49K/mo, 7/13 outliers, median subs 155K; 19x airport outlier |
| 6 | Theranos Is Back in the News: What Really Happened | Dark Files | 58K/mo, 5/14 outliers, results 4 years old; but 4 of top 10 are 1M+ channels |
| 7 | How YouTube Pays Creators: The Real Math | How It Actually Makes Money | 51K/mo, 1.8M median Shorts shelf; 7 big channels in the top 10, so lead with a specific number |
| 8 | GTA 6 Budget: How Rockstar Plans to Earn It Back | Game Money | 305K/mo, results all fresh; topic request already approved |
| 9 | WeWork: How a $47B Startup Sold Desks | Dark Files | 30K/mo, 4/10 outliers, results 3 years old |
| 10 | How Roblox Really Pays Its Creators | Game Money | 15K/mo but median subs 24K, 7/10 outliers (best small-channel signal), 8 Shorts over 1M |
| 11 | How OpenAI Burns Billions (and Who Pays) | How It Actually Makes Money | 7K/mo, median subs 84 (!), 3/6 outliers; low competition but low volume: pair with the bubble video |
| 12 | Buy Now Pay Later: Who Really Pays the Fee? | How It Actually Makes Money | 39x outlier at 6.1M views; own query measured thin (fresh results only); strong US consumer angle |
| 13 | Credit Card Rewards: Who Pays for Your Points? | How It Actually Makes Money | 38K/mo, gap, 5 big channels, but 4M-sub median hurts; angle needs a number |
| 14 | How Steam Makes Money Off Every Game You Buy | Game Money | 10K/mo, 4/6 outliers, results 3 years old, no 1M+ channel |
| 15 | Why Games Cost $70 and Who Gets the Money | Game Money | tiny query volume but 207x and 5x outliers; Shorts shelf small |

Not recommended as long videos: aws/cloudflare/crowdstrike outage explainers (2-4K/mo; crowdstrike top-10 median 10M-sub channels), Jensen Huang removal, Microsoft exits, "how does Uber/Netflix/Starbucks/Costco make money" (thin or unmeasured; big channels own these queries when measured), Equifax, Cambridge Analytica, SolarWinds (under 600/mo).

## Top 15 Shorts topics

Titles at most 60 characters; each a different part of a long video, per the channel rules.

| # | Suggested Short title | Series | Evidence |
|---|---|---|---|
| 1 | How YouTube Really Pays: $ Per 1,000 Views | How It Actually Makes Money | shelf median 1.8M, 15 of 25 over 1M |
| 2 | Why Your Power Bill Is Going Up: AI Data Centers | AI Unmasked | long-video 312K/mo; shelf median 12K, max 13M |
| 3 | The AI Bubble in 40 Seconds | AI Unmasked | shelf 77K median, max 2.8M; "ai bubble" Shorts query top-10 median 200K |
| 4 | How AI Agents Work: The 4 Parts | AI Unmasked | shelf median 182K, 2 over 1M |
| 5 | How Video Games Make Money | Game Money | shelf median 158K, 4 over 1M |
| 6 | Why TikTok Gets Banned and Brought Back | Dark Files | Shorts query median 552K, 12 over 1M (news-timed) |
| 7 | How TikTok Makes Money | How It Actually Makes Money | shelf 115K, max 1.2M |
| 8 | Undersea Cables: What Cuts the Internet | Internet Breakdowns | shelf 76K, 6 over 1M |
| 9 | How Roblox Pays Kids | Game Money | shelf 66K, max 25M |
| 10 | Why RAM Costs So Much Right Now | Internet Breakdowns | top-10 median 1.6M, 8 over 1M; shelf median 7.6K |
| 11 | Shrinkflation: Same Price, Smaller Box | How It Actually Makes Money | top-10 median 3.9M, max 42M; many Hindi results |
| 12 | What ChatGPT Costs Per Answer | AI Unmasked | top-10 median 1.4M, max 47M; shelf median 3.4K |
| 13 | How a GPU Is Priced: Nvidia Margins | AI Unmasked | Shorts query median 201K, 10 over 1M |
| 14 | What a Data Breach Does With Your Data | Dark Files | top-10 median 665K, max 19M |
| 15 | How DNS Works in 30 Seconds | Internet Breakdowns | shelf 53K, max 9.4M |

Shorts caution: the 10M-views-in-90-days route needs about 100 Shorts averaging 100K or a few viral hits; the table says only AI, "how X works", and YouTube/TikTok money shelves regularly show 100K+ medians. Costco-chicken and TikTok-ban shelves are meme-driven and not our format.

## Series verdict: demand vs competition

| Series | Verdict | Evidence |
|---|---|---|
| **AI Unmasked** | **Best.** Highest demand, moderate competition, strong small-channel outliers | AI data centers 312K/mo, AI bubble 221K/mo, AI agents 101K/mo; median subs 150-340K; outlier rates 29-44% |
| **Game Money** | Second. Low competition, outliers, ageing results | Roblox median subs 24K and 7/10 outliers, Steam 4/6, GTA 6 305K/mo; but small volumes beyond GTA 6 |
| **How It Actually Makes Money** | Mixed: choose subjects, not the template. Brand-name queries (Spotify, Netflix, Uber, Costco, Starbucks) measured thin or owned by big channels; airlines, BNPL, YouTube, OpenAI, Disney "trap" angles work | Airlines 49K/mo with 7/13 outliers; Spotify 840/mo, Uber 405/mo |
| **Internet Breakdowns** | Keep, but reposition from outage news to evergreen "how the internet physically works" | Undersea cables 96K/mo with a 235x outlier, wifi/DNS/VPN 6-19K/mo with old results; outage explainers (AWS, Cloudflare, CrowdStrike) 2-4K/mo |
| **Dark Files** | Demand exists only for the big classic cases (Theranos 58K/mo, WeWork 30K/mo), where 4 of 10 results are 1M+ channels; data-breach stories have almost no search demand | Equifax 99/mo, Cambridge Analytica 547/mo, SolarWinds 512/mo. Keep it for Shorts hooks and a few revisited cases, not for volume |

- **Drop:** nothing outright. De-prioritise Dark Files long videos and outage-news explainers.
- **Add (candidate, evidence moderate):** a consumer series such as **"Your Money, Explained"** (BNPL, credit-card rewards, shrinkflation, subscription and price traps). It has the best US/UK RPM, the Shrinkflation and BNPL Shorts/outliers are large, but our direct queries were thin, so test with two videos before committing. Overlaps with How It Actually Makes Money; may be better as a tag inside it.
- **Sub-lane inside AI Unmasked:** "Where the AI money goes" (bubble, debt, data centers, power bills, chips). It carries the three highest scores.

## Timely opportunities, next four weeks (late Nov to mid Dec 2026)

Calendar dates below are standard US calendar facts (Thanksgiving Thursday 26 Nov, Black Friday 27 Nov, Cyber Monday 30 Nov); the topic angles are inferences from the data above, and anything about product launches or earnings dates was **not verified**.

1. **Now (this week): AI bubble / AI debt / data-center power bills.** The only topics where nearly every top result is under 2 months old and the demand is 200K+/mo. Publish the long video first, then 3-4 Shorts (debt numbers, power bill, who is lending). It decays fast.
2. **Black Friday week (26-30 Nov): Shorts only.** "Black Friday discounts" Shorts shelf is nearly dead (median 63 views), so the demand is thin; use BNPL ("Who pays the fee?") and shrinkflation as the seasonal hooks, both with large Short ceilings. Ship before Thursday.
3. **Christmas shopping and gifts (1-20 Dec): GPU/RAM price Shorts.** RAM prices Shorts have 8 over 1M; "Why RAM costs so much" and "GPU priced like gold" fit build-a-PC-for-Christmas searches.
4. **Credit card rewards and holiday debt (Dec):** BNPL and rewards long videos are best published before the Christmas spending peak.
5. **Year-end (15-31 Dec): recap angles** for AI (bubble year in numbers), tech failures, outages (AWS October 2025 and Cloudflare November 2025 anniversaries are inferences from memory: check before using). Recaps compete with large channels; keep them as Shorts.
6. **GTA 6:** budget/earnings video is a standing request; the query has 305K/mo but all fresh results, so it rewards speed. Confirm the current release date before scripting; not verified here.
7. **Spotify Wrapped (early Dec):** seasonal hook for "How Spotify Makes Money"; that query measured only 840/mo, so it is an optional Short, not a long video.

## Next steps suggested to the coordinator

1. Build the AI bubble/debt long video and the data-center power-bill video first; cut Shorts from each.
2. Run an A/B of two small-channel-friendly evergreen videos: undersea cables and Roblox creator pay.
3. Re-run this research weekly with the same scripts (the snapshot changes); for Google Trends use the browser (Claude in Chrome) if desired, since no free endpoint was reachable.
