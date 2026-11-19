# Engagement research for short videos (2026-11-16)

What published studies and platform statements say about attention, retention, engagement, calls to action and
niche choice, and what that means for this workspace. Evidence quality is marked on every finding, because much of
what circulates as "algorithm facts" is creator folklore.

**Evidence grades:** A = peer-reviewed study or experiment · B = large vendor dataset or platform statement (secondary
report) · C = single-channel test, creator heuristic or vendor blog.

## 1. Findings

| # | Finding | Grade | Source |
|---|---|---|---|
| 1 | The first 1-3 seconds decide whether a Short is watched or swiped. YouTube shows this as "viewed vs swiped away" in Studio but publishes **no** official benchmark; creator targets of 60-80 % viewed are heuristics. Compare against your own channel. | C | [Bytecap synthesis](https://www.bytecap.io/research/youtube-shorts-retention-benchmarks), [vidIQ](https://vidiq.com/blog/post/youtube-shorts-algorithm/) |
| 2 | YouTube ranks on viewer satisfaction (surveys and feedback), not only on watch time; Shorts are tested on a small audience first. Exact weights and thresholds are not public. | B | [Search Engine Journal on Todd Beaupré](https://searchenginejournal.com/youtube-explains-how-shorts-algorithm-works/494953), [Buffer](https://buffer.com/resources/youtube-shorts-algorithm/) |
| 3 | High-arousal emotions (awe, anger, anxiety) make content more shared; low-arousal ones (sadness) less. Holds after controlling for how useful or surprising the content is. | A | [Berger & Milkman 2012, J. Marketing Research](https://faculty.wharton.upenn.edu/wp-content/uploads/2011/11/Virality.pdf) |
| 4 | On TikTok, joy and affection drew more likes than curiosity; early-video features predict shares, late-video features predict comments (5,645 videos). | A/B | [Emotion study](https://rhetoric.bg/wp-content/uploads/2025/12/Roland-Impuscatu-issue-64-July-2025-NEW_DOI.pdf), [U. Chicago record](https://knowledge.uchicago.edu/records/rs03s-c0f50) |
| 5 | Faster cutting is not always better: in one experiment faster jump-cut pacing lowered sustained watching. | B (preprint) | [Marketing Trends Congress paper](https://archives.marketing-trends-congress.com/2026/pages/PDF/paper_professor_DOST_HUANG.pdf) |
| 6 | Curiosity comes from a gap between what a viewer knows and wants to know, and peaks when they know *something* (not nothing). Lab research; its use for video hooks is an extrapolation. | A (theory) | [Golman & Loewenstein](https://www.cmu.edu/dietrich/sds/docs/golman/golman_loewenstein_curiosity.pdf) |
| 7 | Captions: 80 % of viewers say they are more likely to finish a video with captions; 69 % watch with sound off in public. 2019 survey, self-reported. | B | [3Play on Verizon/Publicis](https://www.3playmedia.com/blog/verizon-media-and-publicis-media-find-viewers-want-captions/) |
| 8 | Calls to action placed mid-video convert better (about 17-21 %) than at the end (about 11-12 %), mainly because viewers leave before the end; 96 % of videos put the CTA at the end. Marketing videos, not Shorts. | B | [MediaPost on Wistia](https://www.mediapost.com/publications/article/383025/middle-most-message-where-to-put-ctas-in-videos.html) |
| 9 | A spoken, specific subscribe ask beat no ask by roughly 13x (1 subscriber per 115 viewers vs 1 per 1,500). One channel. | C | [Cast from Clay test](https://castfromclay.co.uk/how-to/increase-youtube-subscription-rates-by-200x) |
| 10 | Speaking directly to the viewer raises the feeling of a personal relationship and makes viewers more likely to follow recommendations (experiment, n = 401). | A | [Nyrhinen et al.](https://press.um.si/index.php/ump/en/catalog/book/947/chapter/624) |
| 11 | "Comment X to get Y" is engagement bait: Meta demotes it and reduces a page's reach for repeating it. No equivalent YouTube rule was found. | B | [Meta newsroom 2017](https://techcrunch.com/2017/12/18/facebook-is-clamping-down-on-posts-that-shamelessly-beg-for-your-engagement/) |
| 12 | Voice: quality matters more than human vs AI for retention (n = 768), but human voices scored 23-24 % higher on trust and attraction in an ad study, and telling people a voice is AI lowers trust. | B | [TechSmith](https://techsmith.com/blog/ai-voices-avatars-in-training-videos), [Studio Resonate](https://www.contentgrip.com/studio-resonate-ai-voice-study/) |
| 13 | Length: no consensus. Datasets point to 11-20 s, 16-30 s and 50-60 s as the best band; none is a controlled test. 15-60 s is the defensible range. | B/C | [Bytecap](https://www.bytecap.io/research/best-youtube-shorts-length), [OverseerOS](https://www.overseeros.com/blog/best-youtube-shorts-length) |
| 14 | YouTube's "inauthentic content" rule (renamed July 2025): mass-produced, templated videos with a generic AI voice are not monetizable. Faceless channels and AI tools are allowed when there is real human input, voice and creative direction. | B | [The Week](https://www.theweek.in/news/sci-tech/2025/07/10/youtube-rolls-out-new-rules-to-curb-ai-content-who-is-affected-and-who-is-safe.html), [Plagiarism Today](https://www.plagiarismtoday.com/2025/07/08/youtube-targets-inauthentic-content/) |
| 15 | Niche money: Shorts ad revenue in India is very low (about $0.01-0.03 per 1,000 views). Finance pays most, then tech, education and documentary; comedy least. Vendor figures, internally inconsistent. | C | [AIR Media-Tech](https://air.io/en/monetization/what-rpm-can-you-expect-from-shorts-in-2026), [StoryK](https://storyk.in/blog/high-rpm-shorts-niches-indian-creators-2026) |

## 2. What was not found

- No reliable data on retention or engagement **by niche**, and nothing specific to Hindi Shorts. A "best niche for
  engagement" cannot be read off published studies.
- No controlled study of "follow for part 2" endings, or of subscribe asks inside Shorts.
- No official YouTube numbers for any ranking threshold.

## 3. What this means for our videos

Measured against the findings, `videos/company-ai-nova` has these gaps:

1. **Weak first 3 seconds** (finding 1, 6): it opens on an abstract stack of blocks. The strongest moment, the AI
   confidently giving a wrong answer, arrives at 30 s.
2. **Too long** (13): 2:52 against a studied range of 15-60 s.
3. **One call to action, at the very end, as comment bait** (8, 9, 11): "comment NOVA" reaches only viewers who
   stayed 170 s, and is the pattern Meta demotes.
4. **No direct human presence** (10, 12, 14): a standard AI narrator, no "I" or "you and me" moments, nobody
   speaking to the viewer.
5. **Low emotional arousal** (3, 4): informative, but little surprise, tension or delight until the twist.

## 4. Rules to build into the system (proposed)

1. **Hook in 2 seconds:** open on the most surprising concrete moment (the failure, the twist, the result), with
   the question on screen, then rewind.
2. **30-60 s per Short; longer stories become a numbered series (long 16:9 videos: 8-10 min, see AGENTS.md).** A series gives an honest reason to follow
   ("part 2 tomorrow").
3. **Two calls to action:** a light one mid-video where interest peaks, and a specific one at the end. Ask a real
   question viewers can answer from experience, never "comment WORD".
4. **Human feel:** direct address ("you"), a recurring on-screen host character who reacts and speaks to camera,
   and the owner's own voice or a cloned/emotion voice instead of the generic narrator.
5. **One high-arousal beat every 10-15 s** (surprise, tension, relief, humour), marked in the plan.
6. **Measure:** after upload, record viewed-vs-swiped, average percentage viewed and subscribers per 1,000 views
   per video, and compare against our own earlier videos, since no outside benchmark is trustworthy.

## 5. Revenue research: niche, country and the path to ₹1-2 lakh a month (2026-11-16)

All earnings figures are third-party estimates (grade C): YouTube publishes none, and sources differ several-fold.
₹1 lakh ≈ $1,180 and ₹2 lakh ≈ $2,360 at about ₹85 per dollar.

### What pays

| Format and audience | Estimated earnings per 1,000 views | Source |
|---|---|---|
| Shorts, India | $0.01-0.03 | [AIR Media-Tech](https://air.io/en/monetization/what-rpm-can-you-expect-from-shorts-in-2026), [Ytbearnings](https://ytbearnings.com/youtube-rpm-by-country) |
| Shorts, US | $0.10-0.33 (UK, Australia, Germany about half the US figure) | [AIR Media-Tech](https://air.io/en/monetization/what-rpm-can-you-expect-from-shorts-in-2026), [FluxNote](https://fluxnote.io/guides/youtube-shorts-rpm-by-country) |
| Long videos, India | $0.20-2 | [Mubert](https://mubert.com/blog/youtube-rpm-by-niche-and-country) |
| Long videos, US | about $2-10 for tech and education (medians: all niches $2.30, tech $2.33, education and science $10.22); blogs claim $15-30 for US finance | [OverseerOS, 300 channels](https://www.overseeros.com/blog/youtube-rpm-by-niche), [AIR, 274 channels](https://air.io/en/air-data-findings/youtube-shorts-rpm-vs-long-form-how-much-do-shorts-earn-in-2026) |

### Views needed each month (arithmetic from the table)

| Route | For ₹1 lakh | For ₹2 lakh |
|---|---|---|
| Shorts, Indian viewers | 40-120 million | 80-240 million |
| Shorts, US viewers | 3.6-12 million | 7-24 million |
| Long videos, Indian viewers | 0.6-6 million | 1.2-12 million |
| Long videos, US viewers | 120,000-510,000 | 240,000-1 million |

### Rules that affect the plan

- **Joining the Partner Program:** 1,000 subscribers plus either 10 million Shorts views in 90 days or 4,000 watch
  hours on long videos in 12 months. Shorts views do not count toward watch hours. Creators keep 45 % of Shorts
  revenue and 55 % of long-video revenue. ([AIR guide](https://air.io/en/monetization/youtube-partner-program-requirements-2026-the-complete-guide))
- **The bar rises on 2027-02-01** for new applicants: 8,000 hours or 20 million Shorts views (still 1,000
  subscribers); existing members keep their status. See `docs/content-plan.md`. ([Tubefilter](https://www.tubefilter.com/2026/08/10/youtube-partner-program-ad-eligibility-requirements-shorts/))
- **US tax:** with a W-8BEN form claiming the India treaty, 15 % is withheld on earnings from US viewers only; with
  no form, 24 % of all earnings. ([AIR tax guide](https://air.io/en/monetization/youtube-tax-info-w-8ben))
- **Sponsors** pay small channels a flat fee (about $75-350 per Short at 1,000-10,000 subscribers; no reliable
  per-view rate was found). ([FluxNote](https://fluxnote.io/guides/youtube-shorts-sponsorship-rates-small-channels))
- One reported faceless Shorts channel earned about $900 a month in ads from 15 million monthly views.
  ([FluxNote](https://fluxnote.io/blog/how-much-faceless-youtube-channel-earns-2026))

### Conclusion

Shorts ads alone will not reach the target: not with Indian viewers at any realistic volume, and only with tens of
millions of US views. The route that fits the numbers is **English videos for US/UK/Australian viewers in tech/AI or
finance, with long videos (5-10 minutes, 16:9) earning the money and Shorts bringing viewers to them**. A Hindi
version of each video costs little with this system (same shots, translated script) and can run as a second channel.
The system does not make 16:9 long videos yet.
