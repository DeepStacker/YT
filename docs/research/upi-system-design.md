# UPI system design: break -> build timeline, demand check, pilot skeleton (Mechanism series)

Researched 2026-12-03 by web search only (search-result summaries; NPCI circular PDFs were NOT opened and read in full).
Grades: **S** = seen in a search result from a primary or named outlet; **S2** = secondary or blog; **UNVERIFIED** = not
found or conflicting. Before any number goes into a script, open the cited circular or article and record it in
`script.json` "sources". Where NPCI's internals are not public this file says so; do not invent architecture on screen.

## 0. Caveats that matter

- NPCI has published no architecture document for the UPI switch. What exists: talk write-ups, a CTO profile, blogs.
  Draw the switch as a **role** (route, validate, throttle, settle) and label any box beyond that "illustration".
- Several search results carried inconsistent date stamps (page headers show dates unrelated to the article). Dates below
  come from article content or URL slugs, not headers.
- Hard rule for the outage entries: NPCI usually blamed bank-side faults. Say "NPCI said", not "the cause was".

## 1. Timeline: problem -> fix (2016 -> 2026)

| # | Date | Problem (what users saw, numbers) | Technical cause | Fix | Source / grade |
|---|------|-----------------------------------|-----------------|-----|----------------|
| 1 | Apr 2016 (pilot, 21 banks); public 25 Aug 2016 | Needed one interoperable instant rail; the older IMPS/wallet world was per-bank or per-wallet | Design goal: a central switch routing payer-PSP to payee-bank by Virtual Payment Address, banks keep the money | UPI pilot, 21 banks | PIB factsheet 150962 pib.gov.in/FactsheetDetails.aspx?Id=150962; NPCI whitepaper npci.org.in/PDF/npci/knowledge-center/partner-whitepapers/ ... (S) |
| 2 | 2016 to 2020 | Failed payments: NPCI's CEO later said technical declines fell to 0.7-0.8% from 8-10% in 2016 | Bank CBS slow or unreachable, counted as a Technical Decline (TD) at the bank | Per-bank TD/BD monitoring and published thresholds; banks pushed to upgrade | Nov 2024 NPCI CEO statement, via press summary (S2; find the primary speech) |
| 3 | Aug 2018 | Single-use limits: no overdraft, no recurring payments | v1 was push/pull to a savings account only | UPI 2.0: overdraft accounts, pre-authorised mandates, invoice-in-the-inbox | Wikipedia/Drishti summaries (S2); NPCI circular number UNVERIFIED |
| 4 | Sep and Dec 2020 | Top banks' TD spiked: SBI 5.3% (Sep 2020), 8.96% (Dec 2020); Union Bank 10.75% (Dec 2020); top-30 average 1.43% in H1 2021; SBI 1.20% and ICICI 0.87% in Feb 2021 | Volume outgrew some banks' CBS capacity; a decline is charged to the bank | NPCI target: TD below 1% and BD (business decline) below 5%; RBI told NPCI to push literacy campaigns where BD above 10% | Entrackr / Bloomberg Quint / Business Standard (S2 via search); NPCI addendum OC149-A (2022) npci.org.in/PDF/npci/upi/circular/2022/OC149-A-Addendum-to-OC-149-Reduction-of-business-declines-in-UPI.pdf (S) |
| 5 | Nov 2020 (deadline postponed several times, now 31 Dec 2026) | PhonePe plus Google Pay about 86% of volume (48.3% / 37.6%, 2024 data): a concentration risk | Two PSP apps = two giant traffic sources on one rail | 30% cap per third-party app, repeatedly extended | Business Today 31 Dec 2024; TechCrunch; Mint Dec 2025 (S). Whether it is extended again after 31 Dec 2026: UNVERIFIED |
| 6 | 8 Mar 2022 | 40 crore feature-phone users cut off | UPI needed a smartphone app | 123PAY: IVR, missed call, app-based, sound-based | Press / government factsheet (S2); launch by RBI Governor |
| 7 | Mar 2022 circular, live Sep 2022 | Tiny payments (tea, bus) clog bank CBS: each Rs 20 pays a full debit-credit round trip | Every payment hits payer bank CBS and payee bank CBS | UPI Lite: on-device wallet funded online; payments inside it do not touch the bank CBS. NPCI lists "reduction of load on the core banking system" as a benefit. Launch limits: Rs 200 per payment, Rs 2,000 balance, Rs 4,000 per day; later changed (Rs 500 per payment reported 2024; balance up to Rs 5,000 per Razorpay) | NPCI OC-138 npci.org.in/PDF/npci/upi/circular/2022/UPI-OC-138-Introduction-of-On-Device-wallet-UPI-Lite-for-Small-Value-Transactions.pdf (S); NPCI Product Booklet (S); limits are time-dependent |
| 8 | 3 Apr 2023 | SBI digital services down for hours (also UPI) | Bank "technical glitch" | RBI had penalised HDFC Bank for repeated outages (digital launches paused: UNVERIFIED here, check) | The Week 4 Apr 2023 (S) |
| 9 | 6 Feb 2024 | UPI failures at HDFC, Kotak, Bank of Baroda, Google Pay | NPCI: "few banks having internal technical issues"; HDFC: "multi-bank system issues" | none public | Business Today 6 Feb 2024 (S) |
| 10 | 26 Mar 2025 | Nationwide failures at banks and apps, about an hour | NPCI: bank-end problems, financial-year-end rush | none public that day | India TV 26 Mar 2025; Business Standard 1 Apr 2025 "year-end transaction rush at banks" (S) |
| 11 | 2 Apr 2025 | Second hit in a week (third in a few weeks per BS headline); fluctuating success rates at some banks; NPCI "flags latency" | One report says an SD-WAN (software-defined WAN) glitch; NPCI said intermittent declines | none public that day | Business Standard 2 Apr 2025; Inc42; Wire says "no clarity" (S; SD-WAN claim is single-source S2) |
| 12 | 12 Apr 2025 | About 5 hours of partial failure (from around noon); the worst of the three | NPCI root-cause: PSPs sent excessive, rapid **Check Transaction Status** calls at high TPS, saturating the network | Circular 26 Apr 2025 (below) | Outlook Money, Inc42, Business Standard 15 Apr 2025 (NPCI met banks and apps) (S) |
| 13 | 26 Apr 2025 circular | Same as above | A retry storm: every unconfirmed payment triggers status polls that load the switch more | Status check not before 90 s after the original transaction; at most 3 checks, preferably within 2 hours; reports say some members started checking at 45-60 s. Response-time targets cut (see 15). One outlet says NPCI set no official rate, others call the 3-check cap firm: check the circular | Inc42 26 Apr 2025; Hans India; Free Press Journal (S2, circular text UNVERIFIED) |
| 14 | 21 May 2025 circular | Same retry-and-poll pattern on other APIs | Non-financial calls (balance, list-accounts, autopay) share the same switch and bank capacity | Guidance widened to 10 UPI APIs; peak-hour windows noted (10:00-13:00, 17:00-21:30); breach can bring API restriction, penalties, new-customer onboarding suspension. Balance-enquiry and similar daily caps and autopay-mandate windows announced to start 1 Aug 2025 (one search said 31 Jul): the exact caps (e.g. 50 balance checks per day per app) are UNVERIFIED here | Business Standard 22 May 2025; Legal500; Taxscan; Business Standard 16 Jun 2025 (S2) |
| 15 | 16 Jun 2025 | Payments felt slow, long "pending" | Slow waits tie up switch threads and money-in-flight | Request Pay / Response Pay 30 s -> 15 s; Check Status 30 -> 10 s; Transaction Reversal 30 -> 10 s; Validate Address 15 -> 10 s. The circular said TD thresholds must not worsen. Deccan Chronicle reports a flat 15 s: it conflicts, trust the table | Business Today 17 Jun 2025; Inc42; Angel One; Digit (S2) |
| 16 | Oct 2025 | Festive peak: record single day 754.37 million transactions, 18 Oct 2025; monthly 20.7 bn (Oct 2025) | Demand | none needed; no outage reported in these results | Business Today 1 Nov 2025 (S, news of NPCI data) |
| 17 | Feb 2026 and 1 Apr 2026 | Evening nationwide outage 10-11 Feb 2026 (cause not found in results); 1 Apr 2026 early checks pointed at major banks' own servers, not NPCI's core | UNVERIFIED | UNVERIFIED | Business Standard / Free Press Journal snippets (S2; open before use) |
| 18 | Sep 2026 | Average day passed 800 million for the first time (about 802 M); 24.07 bn in Sep 2026; Oct 2026 25.47 bn, about 822 M per day, Rs 31.53 lakh crore | Growth | none needed | Business Today 1 Oct 2026; StartupTalky; Entrepreneur India; NewsBytes (S2). A single-day record above 754 M may exist: UNVERIFIED |

**Switch architecture facts (all secondary; NPCI has no public document).**
- A write-up of an NPCI engineering talk (superuser.openinfra.org, S2) says about 240,000 requests per second, 100 ms P99
  latency target, active-active so a failed transaction can be retried on the other side, Kafka data pipeline, Ceph/MinIO
  storage. Date, exact meaning of "240,000" (peak vs design) and whether it is UPI only: UNVERIFIED.
- A CTO profile (Analytics India Magazine, S2) says the core is Java with in-memory processing (Kafka, Redis) and "no
  dependency on traditional databases". Treat as a claim to attribute, not a fact.
- Switch role (dev.to blog, S2): validate schema and signature, throttle, look up payee bank in the routing table, send
  debit then credit; no personal data stored; money and fraud rules sit with banks. Settlement is net, through RBI, a few
  times a day (from DevMonk's description in `competitor-channels.md`; check with an NPCI/RBI document).
- Data-centre cities and whether the switch is "in-house vs cloud-native": NOT FOUND. Oracle's blog is vendor marketing
  about banks, not NPCI. Skip names of cities on screen.
- TD/BD per bank live at npci.org.in/statistics/bd-td-and-uptime (monthly, per bank): exists, contents not read.
  **Use it** for the "which banks fail" beat; it is the best primary number source.

## 2. Demand check

**Tool status:** vidIQ search returned "not enough credits" (1 left), so no subscriber/length/date table could be pulled.
Web search cannot return view counts. Below: what I could confirm, plus the earlier study.

| Video / channel | Format | Views (source) |
|---|---|---|
| DevMonk "UPI Design" Short | Short ~2 min | 8.5 lakh (`docs/research/competitor-channels.md`, read 2026-12-03) |
| DevMonk "How IRCTC RAC Works" | Short | 19 lakh (same) |
| Process Decoder UPI explainer | long, 10 min | 11.7 k (same) |
| Gate Smashers IRCTC Tatkal design | long | 12.6 k (same) |
| Professor Of How "How FASTag Works" | long, 7 min | 26 lakh (same) |
| "How UPI Really Works NPCI, IMPS & Google Pay" youtube.com/shorts/s_-6GXm-M40 | Short | views not shown |
| "How UPI Really Works" youtube.com/watch?v=HhN8NYkwvkU | long | not shown |
| "UPI at Backend" youtube.com/watch?v=uvBhhh9SCrg | long, about 3 years old | not shown |
| "Master the System Design of Payment Gateway" youtube.com/watch?v=VgwDKXSvlBU | long | not shown |
| "The Man Who Built UPI" (Varun Mayya, NPCI interview) youtube.com/watch?v=f5zXTB4lErU | long interview | not shown |
| Outage news (e.g. watch?v=bnQjj4bGOmE, d9x9GpFQWQU "What's behind the recent UPI outages?") | news, long | not shown; all April 2025 news cycle, none explains the mechanism |

Only 5 rows have numbers (all from the earlier study), so this is **not** the requested top 10 with channel, subscribers,
upload date and length. Run the vidIQ search again after credits are bought, or read search pages in Chrome.

**Verdict (evidence-limited): Short wins for reach; long wins only for a famous-object 3D walk-through.** In the earlier
study, a 2-minute UPI Short got about 8.5 lakh views while a 10-minute UPI explainer got 11.7 k; the big channel's long
system-design video got 12.6 k. Exception: a 7-minute 3D FASTag video reached 26 lakh. So: Shorts for the break->build
chain (one beat each), a long video only when every beat has its own 3D scene. Gaps: "UPI outage explained" is covered
by news clips only; nobody found explains the check-status retry storm. That is the open slot. Saturation: UPI is crowded
(see competitor study), so the angle must be the outage chain and sourced numbers, not "how UPI works in 2 seconds".

## 3. Pilot episode skeleton: "UPI: break -> build"

Each beat tied to the timeline number above.

1. **Break:** a failed Rs 20 payment, "pending" for seconds (setup for #2, #7). **Build:** a central switch that routes by
   VPA between 21 banks in 2016 (#1).
2. **Break:** 8-10% of payments fail in the early days (#2). **Build:** per-bank TD scoreboard and the "below 1%" target (#4).
3. **Break:** one bank's TD hits 8.96% in Dec 2020 (#4). **Build:** the decline is charged to that bank, with public rankings.
4. **Break:** two apps carry 86% of the traffic (#5). **Build:** the 30% cap, delayed again and again (#5).
5. **Break:** tea-stall payments each hit the bank's core system (#7). **Build:** UPI Lite, a wallet on the phone that skips the bank.
6. **Break:** 26 Mar, 2 Apr and 12 Apr 2025: three outages, the last one about 5 hours (#10-#12). **Build:** NPCI's finding:
   apps flooded the switch with "did it work?" calls (#12). Show as a retry storm.
7. **Build:** 90-second wait, three checks, then wider limits on ten APIs (#13, #14).
8. **Build:** timeouts cut from 30 s to 10-15 s, so a slow bank cannot hold the line (#15).
9. **Break (open end):** 754 million payments in one day in Oct 2025, then more than 800 million a day average by Sep 2026
   (#16, #18); question to viewers: which wait would you cut next? (An end question, no "comment WORD".)

Rule: do not state a per-second capacity or data-centre layout on screen unless the primary source is found.

## 4. Five follow-up systems (same format)

| System | Known failure | Fix | Source / grade |
|---|---|---|---|
| IRCTC Tatkal | Booking opens at 10:00; Aadhaar-verified user rules and bot blocking added to stop agent software (the Express Cafe piece shows agents book in under a minute) | Captcha and Aadhaar OTP rules; details UNVERIFIED | Express Cafe, Mastermind Junaid in `competitor-channels.md`; IRCTC circulars not read |
| FASTag | Toll queues even with tags; "Professor Of How" 26 lakh views shows demand | NETC / RFID reader change and KYV rules; details UNVERIFIED | `competitor-channels.md` only |
| Power grid 2012 blackout | 30-31 Jul 2012, about 60 crore people lost power for a day (figure from the earlier study; check the Enquiry Committee report) | Grid code changes, frequency bands, load-despatch reforms; UNVERIFIED | PowerTrain, Curious Cobra; official report not read |
| Kavach | Train collisions (Odisha 2023 spiked demand) | Automatic train protection, tag on track plus onboard unit; rollout detail UNVERIFIED | Drishti IAS, NDTV India (demand only) |
| Aadhaar authentication | Fingerprint reads fail for manual workers and the elderly | Face and iris authentication, offline QR, e-KYC changes; UNVERIFIED | Needs UIDAI docs; demand from Shorts in the earlier study |

All five "fixes" above are placeholders for the next research pass: none was sourced to a primary document today.

## 5. Biggest uncertainties

1. NPCI never published the switch's design; "240,000 per second", "active-active", "Java/Kafka/Redis" are talk or profile
   claims.
2. Exact limits after May 2025 (daily balance-check caps, autopay windows, whether the 3-check cap is firm): the circulars
   must be read in full.
3. No Hindi/English YouTube top-10 table: vidIQ credits are out, and web search shows no view counts.
4. 2026 outages (Feb, Apr): no cause found. Do not script them without a primary statement.
