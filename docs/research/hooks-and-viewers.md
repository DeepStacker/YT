# Hooks and viewers: what the "how things really work" audience wants (2026-11-30)

The owner's complaint, rightly: we chose topics and wrote hooks without first finding out what viewers want and which
openings stop the swipe. This study answers three questions with data: what this audience wants, which hook patterns win
in this niche, and which 30 topics to make next. It covers viewers and hooks only; picture and sound are in
`viral-shorts-teardown.md`.

## 0. Method and limits
- **Sample.** YouTube Data API, 30 Nov 2026: 30 `search.list` calls (Shorts under 4 min, published since 1 Sep, US region,
  English, ordered by views; 3,000 quota units) plus the last 100 uploads of 11 competitor channels (KVFN, Jufox 3D,
  FrameFoundry, Keyhole, Lazy Motion, Earth in Shell, Learn With Lee, Tuesdayat3, Cutting Plane, How Things Work,
  Shovel & Panic). That gave 1,592 Shorts of 3 min or less. Hand-filtered to the niche: **144 Shorts from 90 channels**
  (inside 43, survive 38, invented 35, nature mechanisms 22, disasters 6), **137 of them outliers** (1 M+ views or 10x+
  subscribers). Median length 69 s.
- **Hooks.** First spoken lines of 57 Shorts read from the transcript panel on the watch page in the owner's Chrome
  (50 outliers, plus 7 misses from the same channels as a control). Nothing downloaded, liked or commented.
- **First frame.** The frame at 0.5 s, drawn from the paused player (135x240) for 33 Shorts, plus 8 described in the 29 Nov
  teardown. All 40 table rows have one.
- **Viewer voice.** `commentThreads.list` (top 50 by relevance) for 34 outliers: 1,700 comments. The top 7 liked
  comments of each (238) were coded by hand; all 1,700 were keyword-coded. YouTube autocomplete was read for 15
  question stems; it answers from an Indian IP, so it leans to Indian searches.
- **Bias.** The search ordered by views, so the sample shows survivors. Medians per hook pattern describe the winners,
  not each pattern's odds of winning. The control (§1b) is what separates the pattern from the topic.
- **Not run:** the `last30days` skill. Its first-run setup asks the owner to choose options (the config has no
  `SETUP_COMPLETE`), and a subagent must not answer that for him. The comments and autocomplete stand in for it.

## 1. The viral sample: top 40 narrated outliers
Views, subscribers and lengths on 30 Nov 2026. Hindi transcripts are translated (Earth in Shell narrates in Hindi and
YouTube dubs it). "Teardown" marks a frame described in `viral-shorts-teardown.md`.

| # | Title (link) | Channel | Subs | Views | Views/subs | Length | Hook (first spoken line) | Frame at 0.5 s |
|---|---|---|---|---|---|---|---|---|
| 1 | [No Nails, No Glue: Leonardo’s 9-Stick Bridge That Gets Stron](https://youtube.com/shorts/8aKsnfc26fg) | Pian Chow | 23 K | 62.1 M | 2738x | 19 s | This ancient bridge was designed by Leonardo da Vinci over 500 years ago. Using just nine pieces of wood, no nails, screws, or supports are needed. | Live action: a man crouched in a stone stream channel holding sticks; caption "ANCIENT" |
| 2 | [How the First Combat Submarine Actually Worked](https://youtube.com/shorts/rXgv9bxT8gw) | Denis Shmalts | 1.3 M | 40.1 M | 32x | 34 s | During the American Civil War, eight Confederate sailors sank a Union warship with a submarine powered by their own hands. | 3D underwater: the submarine's bow sliding through blue water toward camera |
| 3 | [How to Invent a Dam](https://youtube.com/shorts/yE3L0H3tSmM) | ujustbuiltit | 37 K | 28.1 M | 762x | 61 s | If you put stones across a stream, the water should stop, but it just runs through the gaps. So, you fill the gaps with clay. | 3D top-down: one stone dropping into a shallow stream; caption "put" |
| 4 | [How To Build a Nuclear Bunker](https://youtube.com/shorts/JicZd-R0Nr0) | Tekto Explains | 36 K | 19.5 M | 535x | 64 s | If you dig a hole in your yard and hide inside, you have a bunker. But the blast wave from a nuclear bomb would cave the dirt walls in on you. | 3D side cutaway: house and yard above, man standing on a dirt cross-section; caption "Dig" |
| 5 | [How to Actually Survive a Nuclear Bomb!](https://youtube.com/shorts/-sbtuE8hcQk) | Earth in Shell | 18 K | 19.0 M | 1061x | 90 s | (Hindi original, translated) Dig a pit in the yard and jump in the moment the bomb falls. There's your nuclear bunker. But the blast wave will drop the walls straight on top of you. | 3D side cutaway: house, man in the yard, ground cut open below |
| 6 | [How Four Holes in Your Yard Become a Chicken Coop](https://youtube.com/shorts/MOYUGmYgzqU) | Mildly Elsewhere | 116 K | 17.1 M | 148x | 75 s | If you dig four holes in your yard, stand a post in each, and wrap them in chicken wire, you have a chicken coop. But within an hour, your hens have flapped right over the top. | 3D close: a post-hole auger biting into dirt; caption "If you dig four holes" |
| 7 | [How Does a Chicken Make an Egg? The Incredible Process](https://youtube.com/shorts/6Ij0mL5vmM8) | EcoplanturUSA | 54 K | 16.5 M | 305x | 41 s | The yolk detaches from the ovary and passes into the oviduct where the egg begins to develop. | 3D medical: inside a hen, the yolk in the oviduct, glossy organs |
| 8 | [How Does a Penguin Egg Survive -40°](https://youtube.com/shorts/dRWLCW-hDwA) | Jufox 3D | 14 K | 15.5 M | 1120x | 52 s | If you lay your egg on the ice at minus 40°, it freezes solid in minutes. So, you sit on it like a penguin, but the ice still touches the egg from below. | 3D: a penguin on bright white ice, low angle; caption "lay" |
| 9 | [How a Crate Becomes a Plane](https://youtube.com/shorts/yYmM5FvK0Hs) | You Made It | 140 K | 14.2 M | 102x | 71 s | If you're stuck on an island and you put a boat engine on a wooden crate, you have a plane, but it just races down the beach and never leaves the sand. | 3D: man on a beach beside a wooden crate with a boat engine; caption "If you're stuck on" |
| 10 | [Why He Built His Bridge Six Inches Too Short](https://youtube.com/shorts/NaNFrVI01EI) | You Change History | 10 K | 12.1 M | 1232x | 69 s | This engineer built his bridge 6 in too short on purpose. See, two companies are racing to bridge this canyon, and the new highway goes to whoever opens first. | 3D: an engineer standing on a bridge deck over a desert canyon; caption "this engineer" |
| 11 | [How the WATCHMAN Device Works](https://youtube.com/shorts/-lytYKi7xn4) | The Brain Maze | 446 K | 11.6 M | 26x | 72 s | This tiny device is placed inside the heart to help prevent blood clots from entering the bloodstream. It's called the Watchman. | 3D medical: the Watchman device inside a pink heart chamber; small caption |
| 12 | [How a Hole in a Hill Becomes a House](https://youtube.com/shorts/YRT6uKUp9Qc) | Mildly Elsewhere | 116 K | 11.2 M | 97x | 70 s | If you dig into a hill and put a door on it, you have a house. But after the first big rain, the dirt ceiling turns to mud and falls on your bed. | 3D: an excavator biting into a grassy hill, soil in cross-section; caption "If you dig into a hill" |
| 13 | [Prairie Dogs Have a Word for "Hawk"](https://youtube.com/shorts/dmh31GY3a5U) | Keyhole | 15 K | 10.8 M | 735x | 98 s | You dig a hole in the prairie, jump in, and you have a home. But the grass is tall, and a coyote sneaks right up to you. | 3D: a prairie dog diving into its burrow, the ground cut away to show the tunnel (teardown, 29 Nov) |
| 14 | [How Do Ships Burn Fuel That Looks Like Asphalt](https://youtube.com/shorts/NKWk-4swbIs) | Quirksea | 180 K | 10.8 M | 60x | 96 s | This is the heavy fuel oil that powers cargo ships. The thick sludge left over after crude oil has been refined. | Live action: a shovel lifting black tar-like fuel; caption "This is the" |
| 15 | [What's Inside an Etch A Sketch?](https://youtube.com/shorts/JjdGQitI3Gw) | World By Charlie | 142 K | 10.5 M | 74x | 89 s | What's inside an Etch A Sketch? Now watch closely. When I twist this knob, it moves a thin belt. | Live action: a screwdriver over a red Etch A Sketch on a blue backdrop |
| 16 | [The Cucumber That Aims Before It Fires](https://youtube.com/shorts/fdZILVzYusc) | FrameFoundry | 11 K | 9.9 M | 933x | 54 s | This cucumber just fired its seeds at 70 km an hour. And for days before it fired, it was taking aim. | 3D macro: the cucumber on its stem mid-burst; caption "This cucumber just fired" |
| 17 | [Infinite Food Source](https://youtube.com/shorts/QzJWuvg4PcE) | Lazy Motion | 27 K | 9.1 M | 340x | 152 s | If you dig a pond and fill it with carp, you already have a fish farm, but every morning you're hauling bags of feed and the bills keep piling up. | 3D toon: farmer with a shovel beside a fresh pit, soil in cross-section (teardown) |
| 18 | [How Do Bike Gears Work?](https://youtube.com/shorts/gEIz_NjKjwU) | Talos Shorts | 8 K | 8.8 M | 1130x | 65 s | If you want to reach the next village fast, you could sit on two wheels and kick along. But every kick scuffs your boots. | 3D: a man beside an early wooden two-wheeler, ground in section; caption "want" |
| 19 | [Polar Bears Aren't Actually White](https://youtube.com/shorts/vORpgwfvFMw) | Jufox 3D | 14 K | 8.7 M | 630x | 40 s | Polar bears are actually black. And black isn't even their weirdest color. | 3D: a polar bear on bright ice by the water, high-key |
| 20 | [How a School Bus Becomes a Zombie-Proof Bunker](https://youtube.com/shorts/ZXaBeFWvnog) | Shovel & Panic | 9 K | 8.5 M | 908x | 69 s | If you hide in an old school bus when the zombies come, you have a bunker. But a school bus has 24 windows. Zombies only need one. | 3D: zombies chasing a man to a yellow school bus, ground cut away beneath (teardown) |
| 21 | [Why Virginia built a highway that dives into the ocean and d](https://youtube.com/shorts/xnqMDl3ElKM) | MechDisk | 101 K | 8.2 M | 81x | 107 s | In Virginia, a highway runs straight into the ocean and disappears underwater. Then it comes back up. | Photo-real: a highway running straight into the sea at sunset; caption "In Virginia" |
| 22 | [How was sewing machine invented.](https://youtube.com/shorts/Ho9oFhbm9t4) | Learn With Lee | 13 K | 8.1 M | 644x | 66 s | The needle that sewed your shirt never went all the way through. So, what's holding the thread in? | 3D macro: a needle piercing woven fabric, orange thread, motion blur (teardown) |
| 23 | [What Happens After You Swallow a Pill? / 3D Medical Animatio](https://youtube.com/shorts/mG-F2ESd-Nk) | Hardi Surgical Instrument | 11 K | 8.0 M | 738x | 21 s | When you swallow a pill, your tongue pushes it back into your throat, while the epiglottis instantly seals your airway. | 3D medical: head cross-section, a blue pill on the tongue |
| 24 | [What if your home had a secret nuclear bunker underneath?](https://youtube.com/shorts/nJn0SM2OjLY) | Home in America | 63 K | 7.3 M | 116x | 85 s | What's special about your home? This home has a fully integrated nuclear bomb shelter. (real-estate tour clip) | Live action: a real house exterior, host in front, text overlay |
| 25 | [How To Escape Your Own Grave](https://youtube.com/shorts/TFyVnigBKlQ) | How Building Explained | 57 K | 7.2 M | 126x | 68 s | If you die and come back to life and found out you were buried 6 feet under, you literally have maybe 5 hours of air, but it's pitch black. | 3D: a man lying in a coffin underground, gravestone above, soil in section; caption "If you die" |
| 26 | [Nuclear flash? Don't stop to film it](https://youtube.com/shorts/zGBXybjLAY8) | Cutting Plane | 13 K | 7.2 M | 545x | 88 s | If you ever see this flash, you've got about 10 seconds. Don't stop to look at it or film it. | 3D: close-up of a young man looking down at a city crossing; white flash at 2 s (teardown) |
| 27 | [How You Accidentally Invented the Mechanical Typewriter](https://youtube.com/shorts/ZDhDxu5eNig) | Badream | 22 K | 7.1 M | 315x | 146 s | If you accidentally drop a metal letter stamp onto an inked cloth on paper, it prints a perfect letter. | 3D: one metal letter stamp falling through bright empty space |
| 28 | [How We Build 2-Nanometer Microchips with Light](https://youtube.com/shorts/iw0-qAx6Y00) | EngineerMind | 21 K | 6.4 M | 303x | 98 s | So, how can a human being draw 100 billion transistors on a chip the size of a fingernail when there isn't a single needle thin enough to carve at a 2 nm scale? | Macro: a chip balanced on a fingertip; caption "how can a human being" |
| 29 | [Could You Survive a T. Rex by Standing Still?](https://youtube.com/shorts/tI_UFQ6eOfU) | The Why Side | 78 K | 5.9 M | 76x | 36 s | A T-Rex steps out right in front of you. So you do what the movie taught you, freeze. It can't see you if you don't move, right? | 3D: a T-Rex stepping out of jungle in front of a man in an orange shirt; caption "A T-Rex" |
| 30 | [How to Escape a Home Fire](https://youtube.com/shorts/Dx6ItZHWJRw) | American Red Cross | 118 K | 5.9 M | 50x | 115 s | You have 2 minutes to get your family to safety. Your house is on fire. | Live action: two presenters to camera, white text "You have two minutes to get your family to safety." |
| 31 | [How to survive a black bear encounter](https://youtube.com/shorts/ekGLFleiHeY) | Decode Universe | 185 K | 5.9 M | 32x | 120 s | Polar bears have killed only 20 people in their entire history. While the sloth bear attacks more than 180 people every year. | A bear walking down a snowy street between parked cars |
| 32 | [How a Fan Becomes a Jet Engine](https://youtube.com/shorts/-u3uyR8zrjk) | Aviontra | 60 K | 5.7 M | 94x | 84 s | If you bolt a desk fan under the wing of an airliner, you have an engine. Air goes back, plane goes forward, but the air sprays out sideways. | 3D: a desk fan bolted under an airliner wing; caption "BOLT A" |
| 33 | [How Ancient People Built A Fish Tank That Cleans Itself](https://youtube.com/shorts/gJzi0PRmN4A) | ZC Explains | 32 K | 5.5 M | 172x | 136 s | Why is someone else's traditional fish tank clear and beautiful while yours always turns into cloudy green water with dead fish? | 3D: a clay pot of water plants in a stone yard |
| 34 | [How Does a Torpedo Sink a Ship Without Touching It?](https://youtube.com/shorts/mrpntIZgNeQ) | OddFrame | 210 K | 5.4 M | 26x | 84 s | This torpedo isn't meant to hit the ship. It explodes in the water underneath. | 3D underwater: a torpedo gliding through dark teal water; caption "isn't meant" |
| 35 | [What Happened to Learjet N722BD? Florida jet crash (Real ATC](https://youtube.com/shorts/NawDyMAtOuI) | Tuesdayat3 | 11 K | 5.0 M | 446x | 174 s | On Sunday, November 1st, at 9:37 in the morning, a Learjet 60, tail number N722BD, took off from Austin, Texas, bound for the Bahamas. | 3D: airport apron, passengers walking to a small jet; dateline "SUNDAY, 1 NOV 2026", caption "On Sunday," |
| 36 | [The Hyena Bit the Bark. That Was the Plan.](https://youtube.com/shorts/jarmkpqryV0) | How Things Work | 5 K | 4.8 M | 1030x | 83 s | You suddenly find yourself in the African savannah and a lone hyena steps out right in front of you. Running away won't work. | 3D: over the shoulder of "you" on a savanna path at dusk, log and bark in frame (teardown) |
| 37 | [How ATM machine actually works ?](https://youtube.com/shorts/xtimt_-pAeM) | Vicky Somra | 83 K | 4.5 M | 54x | 96 s | (Hindi, translated) When you withdraw money from an ATM, what exactly happens is: as soon as you insert your debit card, a card reader inside reads all its information. | Live action: a person at an ATM, red label "WORKING OF ATM?" |
| 38 | [Spain Train Crash: How Did Two Trains Collide?](https://youtube.com/shorts/InHG7mMZ8BE) | Tuesdayat3 | 11 K | 3.7 M | 330x | 156 s | A high-speed train is stopped on the track. Behind it, another is approaching at almost two hundred kilometres an hour. | 3D: a red train at speed through olive groves, low angle (teardown) |
| 39 | [How to Actually Survive a Tsunami !](https://youtube.com/shorts/6-qcl5Iwqyk) | Earth in Shell | 18 K | 3.4 M | 188x | 85 s | (Hindi original, translated) If a tsunami is coming and you climb inside an aluminium tank, you have a tsunami capsule. But water starts coming in through the lid. | 3D: a tsunami wall rising over a road, camera at road height (teardown) |
| 40 | [This Plant Hunts in About 9 Milliseconds](https://youtube.com/shorts/722Q-qeV3cw) | FrameFoundry | 11 K | 2.5 M | 240x | 77 s | This tiny swimming animal just got swallowed by an underwater plant. | 3D underwater: a green bladderwort trap and a tiny swimmer; caption "This tiny swimming" |
### 1b. The control: same channel, same formula, different topic
Each pair below comes from one channel using one hook formula (the "if you… but… so you…" chain or its own template).
The hook shape is the same; the subject is the only difference.

| Channel (median Short) | Hit | Views | Miss, same formula | Views |
|---|---|---|---|---|
| Earth in Shell (142 K) | Survive a nuclear bomb | 19.0 M | Survive a storm | 34 K |
| Shovel & Panic (29 K) | School bus becomes a zombie bunker | 8.5 M | Costco becomes a zombie bunker | 86 K |
| Keyhole (31 K) | Prairie dogs have a word for "hawk" | 10.8 M | 500 birds live in one haystack | 124 K |
| Learn With Lee (674 K) | How the sewing machine was invented | 8.1 M | How the vending machine evolved | 28 K |
| Lazy Motion (96 K) | Infinite food source (fish pond) | 9.1 M | Why are dams curved | 71 K |
| How Things Work (6 K) | You meet a hyena; bite the bark | 4.8 M | Car in a lake; the door won't open | 8 K |
| Cutting Plane (37 K) | Nuclear flash: don't stop to film it | 7.2 M | Rods from God (opens "This is a made-up strike") | 49 K |
| KVFN (1.9 M) | How a dam works | 2.8 M | How skyscrapers work | 20 K |

**What this shows.** The formula only gets the video tested. A hit needs a subject the viewer already pictures and has
feelings about: a nuclear bomb, a school bus, the needle in their own sewing machine, a hyena in front of them, free food.
The stakes are life and death, or a mystery inside something they own. Misses are things nobody wonders about
(skyscrapers, curved dams, a haystack), weaker threats (a storm), a re-skin of the last hit (Costco after the school bus),
or a hook that admits it is made up. The same subject can win with a better hook: "What if you dropped 10 kg of tungsten
from space?" ([OutwardAnimates](https://youtube.com/shorts/uj4plcsfc6k), 10.9 M) against Cutting Plane's 49 K.

**First frames, measured (40 rows).** 37 open on the hook's subject itself, usually already moving: the stamp falling,
the fan bolted under the wing, the T-Rex stepping out, the cucumber bursting. 9 show the ground or the object cut open in
that very first frame. Captions run 1-4 words (a few channels in the sample use full sentences). Only 3 open on people or
text, all live footage from big channels (Red Cross presenters, a real-estate tour, an ATM explainer). None opens on a title card, a logo or a host.

## 2. Hook taxonomy
Counts cover the 57 transcribed Shorts (the misses included). Medians are views among them; read them together with §0's
bias note.

| # | Pattern | Shape of line 0 | Real examples | n | Median views |
|---|---|---|---|---|---|
| P1 | **Build it wrong, then fix it** | "If you [simplest version], you have [X]. But [it fails]." | "If you hide in an old school bus when the zombies come, you have a bunker. But a school bus has 24 windows." / "If you dig four holes in your yard… you have a chicken coop." / "If you bolt a desk fan under the wing of an airliner, you have an engine." | 18 (3 misses) | 8.9 M |
| P2 | **You're in danger, now** | Present tense, "you", a threat, often a clock | "If you ever see this flash, you've got about 10 seconds." / "A T-Rex steps out right in front of you." / "You have 2 minutes to get your family to safety. Your house is on fire." | 6 (1 miss) | 5.9 M |
| P3 | **This thing is doing the impossible** | "This [object] just / isn't / is about to…", with the object on screen | "This cucumber just fired its seeds at 70 km an hour." / "This torpedo isn't meant to hit the ship." / "This potato is about to hit a grid of knives at nearly 40 mph." | 10 (1 miss) | 6.8 M |
| P4 | **Belief flip** | Contradicts what the viewer is sure of | "Polar bears are actually black." / "The needle that sewed your shirt never went all the way through." / "This engineer built his bridge 6 in too short on purpose." | 4 | 8.4 M |
| P5 | **Dated cold open** | A real event mid-action, in a time and place | "During the American Civil War, eight Confederate sailors sank a Union warship with a submarine powered by their own hands." / "A high-speed train is stopped on the track. Behind it, another is approaching." | 3 | 5.0 M |
| P6 | **Open question on a familiar object** | A question the viewer has had | "What's inside an Etch A Sketch?" / "How can a human draw 100 billion transistors on a chip the size of a fingernail?" | 5 (2 misses) | 5.5 M |
| P7 | **Plain process** | Describes the process from step one | "When you swallow a pill, your tongue pushes it back…" / "The yolk detaches from the ovary…" | 4 | 7.6 M |

Why each works (marketing-psychology framing), and where honesty limits it:
- **P1, build it wrong:** the IKEA effect and self-insertion. The viewer "builds" it, so each fix feels earned, and
  every "but" opens a new loop (Zeigarnik effect). The comments prove the self-insertion: the top replies play along
  ("ive done it again. please hold your applause", 31 K likes). Honest when each failure is the real reason the real
  part exists. It is the most repeatable pattern: 15 of the 50 outliers use it.
- **P2, danger now:** loss aversion and the availability heuristic. A threat to "you" outranks any gain. The clock
  ("10 seconds", "2 minutes") makes the cost of swiping feel like risk. Honest only when the threat and the timing are
  real and the advice is safe. Never invent urgency.
- **P3, the impossible:** violated expectation plus a visible proof. The object on screen does something the viewer
  thinks it can't. Honest when the claim is literally true of what is shown.
- **P4, belief flip:** it collides with confirmation bias. The viewer stays to check whether their belief survives. It
  wins big but invites "actually…" replies, so the flip must be exact (the polar bear's fur is clear and its skin is
  black). An over-claimed flip fails publicly in the comments.
- **P5, dated cold open:** narrative transport. It works only on real, recent or famous events: 2 of the 3 were news
  within weeks (Learjet, Spain train). Not for our evergreen lanes, except famous history.
- **P6, open question:** a curiosity gap, but the weakest. 2 of the 5 are same-channel misses ("Why would anyone curve a
  dam?"). It works only if the viewer already had the question; autocomplete tells us which questions they have.
- **P7, plain process:** works only where the subject is the viewer's own body or money (pill, egg, ATM). That topic is
  outside our lanes. Avoid it.

**Hook features, measured** (first sentence; outliers with 1 M+ views against our 56 English published hooks):

| | Outliers (43) | Ours (56) |
|---|---|---|
| Median words in the first sentence | 16 | 10 |
| Opens with "If you…" or "You…" doing something | 17 (40 %) | 3 (5 %) |
| Contains "you" | 23 (53 %) | 18 (32 %) |
| Contains a number | 12 (28 %) | 35 (63 %) |
| Opens with "This/These [object]" | 9 (21 %) | 1 (2 %) |

So brevity is not the rule: the winners spend about 16 concrete words to put the viewer into a scene. We spend 10 words
on a number the viewer has no reference for ("Sixteen hours, to send ninety-eight words").

## 3. What viewers want (1,700 comments on 34 outliers, plus autocomplete)
Approximate counts from the 238 top-liked comments, coded by hand. Quotes are verbatim and short.

1. **To play the "you" (about 25).** Viewers act out the role the hook gave them: "As a penguin father, my wife hasn't
   come back" (8.8 K likes); "As a prairie dog i never knew that"; "Never knew I wanted to be a Chinese carp farmer".
   The second-person build is what makes people comment.
2. **To check the logistics (about 20).** "How TF am I supposed to get a boat engine if I'm stuck on an island?";
   "Where will I get concrete, foods, ladder, beds"; "They bury you with a phone????". People test the plan, and that
   is engagement we can design for: leave one practical doubt open.
3. **To add the part you left out (about 25).** "Bro forgot the brakes"; "What about the rudder?"; "the house is the
   coop. What you built is called a run"; "Steel expands in heat". Experts arrive and correct. Each correction is a
   thread, and the creator can reply.
4. **To feel smart and credentialed (about 12).** "This video explained the functioning of aircraft better than my 4
   years of degree"; "Aviation Maintenance Technician here, this is probably the best explained"; "A sewing machine has
   more engineering than my entire career". The reward is "now I understand the thing I use".
5. **Awe at human ingenuity (about 12).** "It's crazy to think how people invent such complicated things"; "We can make
   sand think"; "Sounds like alien technology to me."
6. **Dread and empathy for real stakes (about 15).** "For most people, seeing the flash is already too late" (43 K);
   "felt suffocated watching him being trapped"; on the Learjet, "my heart just breaks for those kids". Survival content
   works because viewers feel the threat physically.
7. **Witnesses (about 12).** "I nearly died. I was in wagon 7"; "I've been in that tunnel and it's kind of scary";
   "When I was a kid, I kicked these cucumber-like plants". Real places and objects pull in people who have been there.
8. **Memes and pop culture (about 25).** "The missile knows where it is" (4 of the top 7 on that Short), "Plants vs
   Zombies IRL", "Is that a Hobbit Hole", "How Minecraft water works". A subject with a ready meme spreads.
9. **Requests for more (about 5)** ("Future Video Ideas?") and **AI accusations (10 of 1,700, under 1 %)**. Viewers
   barely mention AI; they never comment on style unless the voice or captions stand out ("wow i love how readable the
   subtitles are!", 15 K; "Bro sounds like a trusted adult", 78 K).

Across all 1,700 (keyword-coded): jokes and self-insertion 10 %, questions 9 %, "learned / wow" 7 %, personal
experience and expertise 3 %, corrections 3 %, requests 2 %.

**What they type** (YouTube autocomplete, 30 Nov): how do ships float / stop / refuel; how do submarines get oxygen /
withstand pressure; why don't planes fly over Antarctica / the Pacific; why do planes dump fuel; how to escape a car
trunk / a sinking car / a coffin; how to survive a tsunami / an avalanche / a tiger; how did they build the pyramids /
Venice on water / the ISS; what is inside a black hole / a battery / Area 51; how does an air fryer / AC / automatic
watch / 3D printer work.

**The audience, in one line:** people who want to feel they understand the things around them and could survive what
scares them, cast as the one who builds or escapes, with a fact they can repeat or argue with.

## 4. Why ours failed
Our numbers on 30 Nov (public counts): GTA $1.8 B 1,292; GTA $80 1,231; SSD prices 755; Google Maps 566; RAM $350 491;
Costco 267. The 3D "how things work" Shorts: microwave 11, sinking car 10, elevator 16. AI-debt and power-bill Shorts
0-18.

1. **YouTube still tests us, but not in the new lane.** SSD (26 Nov) and RAM (27 Nov) reached 755 and 491 views, so the
   brief's "every Short last week got 1-11" is not quite right. The 3D Shorts posted the same days got 10-16. Our 56
   uploads taught YouTube we are a consumer-price and AI-money channel. When it shows a 3D survival Short to that audience,
   they swipe. (Inference: the API does not show the size of the test audience.)
2. **Subjects the viewer has no picture of.** Undersea cables in 1858, Tonga's cable, the yakhchal, a river tunnel in
   1828. The hits in §1b are things viewers own or fear today. Our three wins that week (GTA, SSD, RAM) are things they
   buy.
3. **Saturated subjects, entered with a weaker version.** Sinking car: Nitish Rajput's version has 8.7 M, and How Things
   Work's version (strong hook) got only 8 K the same month. Falling lift: 3.3 M (Nitish Rajput). The microwave's
   accidental invention is among the most-told invention stories. The feed already had better copies.
4. **Number-first, fact-stating hooks.** 63 % of our hooks contain a number and most lead with it ("One point eight
   billion dollars.", "Sixteen hours, to send ninety-eight words."), against 28 % of the winners. Only 3 of our 56 put
   the viewer into action ("If you…/You…") against 40 % of the winners. Ours report; theirs cast the viewer.
5. **Beat two goes to history, a date or a hedge.** "In eighteen twenty-eight, that killed six men under the Temz." "In
   Texas, in twenty twenty-one…" "By one estimate…" This is the same 4-8 s drop measured in `engagement-research.md` §8.
   The winners' beat two is the first "But…" failure.
6. **Jargon and names in the first two lines.** "Temz", "the Red Sea's internet", "cell tower", "N-S-A", "the maker of
   ChatGPT". Viewers must decode them before they can care.
7. **Nothing to argue with.** Our end questions are polls ("Do you think this is a bubble?"): 3 comments in a month.
   Their comment sections run on role-play, logistics doubts and expert corrections (§3), all triggered by the "you"
   build and one exact, checkable claim.

## 5. The next 30 topics (English channel), ranked
Rules applied: an everyday object or a universal fear; a US stake where possible; proven demand (an outlier from §1, or
an autocomplete question); none of our published or held subjects (no cables, elevator, sinking car, microwave, igloo,
yakhchal, grid, river tunnel, AI or money); never a competitor's exact subject. **Facts were written from general
knowledge for this list: each must be sourced into `script.json` before scripting.** Length: P1 chains run 90-150 s;
P2-P4 single-mechanism Shorts stop near 55 s (teardown lesson 2).

**Make first: 1-5.**

| # | Lane | Topic | Proven demand | Hook (pattern) | First frame | Payoff (last 20 %) |
|---|---|---|---|---|---|---|
| **1** | inside | The Statue of Liberty's skin | [Inside the Statue of Liberty](https://youtube.com/shorts/wDOFGGL8r3s) 8.7 M; [Inside the White House](https://youtube.com/shorts/uo38-Um4Iog) 12.3 M | "The Statue of Liberty's copper skin is about as thick as two pennies." Then: "So why hasn't the wind folded her in half?" (P4) | Close on Liberty's face; the copper peels back to a coin-thin edge, two pennies beside it | Eiffel's iron tower inside, with flat-bar springs that let the skin move in the wind. She sways rather than tears. |
| **2** | invented | Why Hoover Dam isn't one block | [How to Invent a Dam](https://youtube.com/shorts/yE3L0H3tSmM) 28.1 M; [How a Dam Works](https://youtube.com/shorts/Y-yizeThMgU) 2.8 M | "If you pour Hoover Dam in one go, you get a dam that's still cooling today, and cracking the whole time." (P1) | Canyon cross-section; one giant pour glowing and steaming | Columns poured as blocks with about 582 miles of pipe carrying icy water (Bureau of Reclamation: one pour, about 125 years to cool) |
| **3** | survive | Trapped in a car trunk | Autocomplete "how to escape a car trunk"; [Escape your own grave](https://youtube.com/shorts/TFyVnigBKlQ) 7.2 M; [Locked-door escape tips](https://youtube.com/shorts/VODBEiDR3tU) 7.9 M | "You wake up in the dark, knees at your chest, and you hear an engine." Then: "You're in a trunk. And something in here is glowing." (P2) | Inside a dark trunk, a faint green glow in one corner | Every US car since model year 2002 must have a glow-in-the-dark release handle (federal rule after child deaths). In older cars: kick out the tail-light wires, wave through the hole. |
| **4** | survive | A house fire: close the door | [How to Escape a Home Fire](https://youtube.com/shorts/Dx6ItZHWJRw) 5.9 M | "Your house is on fire, and the thing most likely to save you is a closed door." (P4 + P2) | Cutaway of a hallway with two bedrooms, one door open and one shut, smoke rolling | UL fire tests: the open room passes 1,000°F while the closed room stays near 100°F. Modern furniture brings flashover in under about 5 minutes. |
| **5** | invented | The zipper | [Sewing machine invented](https://youtube.com/shorts/Ho9oFhbm9t4) 8.1 M; [You invented the typewriter](https://youtube.com/shorts/ZDhDxu5eNig) 7.1 M | "If you sew a row of hooks down your coat, you have a zipper. But it bursts open the second you sit down." (P1) | Macro of metal hooks on fabric; a hand tugs, the hooks pop | Judson's clasp locker (patented 1893, US 504,038, a hook fastener for boots and shoes) jammed and popped open under strain; Sundback's hookless fastener (Dec 1913; patent US 1,219,881, granted 1917) works: each tooth has a bump on one face and a hollow on the other, and a slider with Y-shaped channels and a dividing wedge joins and parts them. B.F. Goodrich named its rubber boots "Zippers" (1923), and the fastener took the name. (Sourced in `videos/short-invented-zipper/script.json`, 2026-11-30.) |
| 6 | inside | Why a steel ship floats | Autocomplete top "how do ships float"; [Ships burn asphalt fuel](https://youtube.com/shorts/NKWk-4swbIs) 10.8 M | "If you drop a steel block into the sea, it sinks. Hammer the same steel into a bowl, and it floats." (P1) | A steel cube dropping into water, cut away below the waterline | Displaced water weighs as much as the ship; the load line painted on the hull shows the limit |
| 7 | survive | Air on a submarine | Autocomplete "how do submarines get oxygen"; [First combat submarine](https://youtube.com/shorts/rXgv9bxT8gw) 40.1 M | "You're 300 meters under the ocean for three months, and nobody brings you air." (P2) | Cutaway submarine, crew in bunks, dark water around it | Machines split seawater to make oxygen; scrubbers pull out the carbon dioxide |
| 8 | inside | The black box | [How black boxes survive crashes](https://youtube.com/shorts/IGWdptXSUp0) 3.0 M | "This orange box just hit the ground at 300 miles an hour, and it's fine." (P3) | Orange box half-buried in a smoking crater | Crash-proof memory, tested at 3,400 g and an 1,100°C fire; an underwater pinger |
| 9 | survive | The safest seat on a plane | [How to survive a plane crash](https://youtube.com/shorts/Dckwdt0q6Go) 35.7 M | "The cheap seats at the back of the plane have the best survival record." (P4) | Cabin cutaway, the rear rows lit | TIME's 2015 crash analysis (17 FAA-database accidents, 1985-2000: rear third 32 % fatality rate vs 38 % front and 39 % middle; rear middle seats 28 %, middle-third aisle seats 44 %; the FAA says there is no safest seat); count the rows to your exit; the 90-second evacuation rule. (Sourced in `videos/short-survive-safest-seat/script.json`, 2026-11-30.) |
| 10 | survive | Quicksand | [How to survive quicksand](https://youtube.com/shorts/ZxRgModB88M) 2.9 M | "Quicksand can't pull you under. You float in it. That's the problem." (P4) | Cross-section of a person waist-deep, sand grains around the legs | It is denser than you, so you stop at the waist, but suction holds the legs; wiggle to let water in, lean back, float out |
| 11 | survive | Rip currents | [Survive a tsunami](https://youtube.com/shorts/6-qcl5Iwqyk) 3.4 M; autocomplete "how to survive" | "You're 50 feet out, swimming hard for the beach, and the beach keeps getting farther away." (P2) | Top-down beach, a dark channel cutting through the surf | Swim parallel to shore, out of the channel; rip currents cause most US beach rescues |
| 12 | survive | Falling through ice | [Penguin egg at -40°](https://youtube.com/shorts/dRWLCW-hDwA) 15.5 M; survival outliers | "You fall through the ice. The cold won't kill you first. Your breathing will." (P2) | From underwater, looking up at the hole in the ice | The 1-10-1 rule: 1 minute of gasping, 10 minutes of useful movement, about an hour to unconsciousness; kick flat and roll |
| 13 | survive | A car and lightning | [Lightning that looks alive](https://youtube.com/shorts/ZLmikC4kP1c) 17.9 M | "Your car's rubber tires do nothing against lightning. The metal roof does everything." (P4) | A car on a highway, a bolt mid-strike | A Faraday cage: current runs around the metal shell to the ground. Convertibles get no protection. |
| 14 | survive | Black bear or grizzly | [Survive a black bear](https://youtube.com/shorts/ekGLFleiHeY) 5.9 M | "Play dead with one bear and you live. Do it with the other and you're lunch." (P4) | Forest trail, a bear rising from the brush | National Park Service: grizzly defending itself, play dead; black bear, fight back |
| 15 | survive | The frog that freezes solid | [Penguin egg](https://youtube.com/shorts/dRWLCW-hDwA) 15.5 M | "This frog is frozen solid. No heartbeat, no breath. In spring, it hops away." (P3) | A wood frog in ice and leaves; an x-ray shows a still heart | Its liver floods the cells with sugar; ice forms only between the cells |
| 16 | inside | The bombardier beetle | [Cucumber that aims](https://youtube.com/shorts/fdZILVzYusc) 9.9 M; [Plant hunts in 9 ms](https://youtube.com/shorts/722Q-qeV3cw) 2.6 M | "This beetle is about to fire boiling chemicals out of its rear, at you." (P3) | Macro beetle, abdomen tip aimed at the lens | Two chemicals meet an enzyme in a chamber: about 100°C, fired in rapid pulses |
| 17 | inside | The woodpecker's head | [Jufox 3D](https://youtube.com/shorts/vORpgwfvFMw) 8.7 M (animal myth formula) | "This bird slams its face into a tree about 12,000 times a day." (P3) | Slow-motion strike, the skull in x-ray | Its skull is not a shock absorber (2022 study); a small, light brain is what survives the hits |
| 18 | inside | The camel's hump | [Camel hump myth](https://youtube.com/shorts/y1ytiMQ-20A) 1.2 M | "A camel's hump has no water in it. Not a drop." (P4) | X-ray camel, the hump glowing yellow with fat | Fat for fuel; oval blood cells survive drinking over 100 litres in minutes |
| 19 | inside | The air fryer | Autocomplete #2 "how does air fryer work"; [Inside an Etch A Sketch](https://youtube.com/shorts/JjdGQitI3Gw) 10.5 M | "Your air fryer has never fried anything." (P4) | Cutaway air fryer, fries in the basket | A small convection oven: a hot coil and a fast fan brown a dry surface |
| 20 | inside | The air conditioner | Autocomplete "how does ac work"; [Bike gears](https://youtube.com/shorts/gEIz_NjKjwU) 8.8 M | "Your AC doesn't make cold air. It grabs the heat in your room and throws it outside." (P4) | House cutaway, a red heat stream flowing out to the unit outside | The refrigerant boils at low pressure inside and gives up its heat when squeezed outside |
| 21 | inside | The automatic watch | ["So You Built a Mechanical Watch"](https://youtube.com/shorts/rkmVPydWp4Y) 2.1 M | "This watch has no battery, and nobody has wound it in ten years." (P3) | Macro of a wrist, the rotor spinning behind glass | The rotor winds the mainspring as the wrist moves; the balance wheel ticks 8 times a second |
| 22 | inside | The airbag | [Fan becomes a jet engine](https://youtube.com/shorts/-u3uyR8zrjk) 5.7 M | "This bag has to fill faster than you can blink, or it's useless." (P3) | Steering wheel close-up, a crash test dummy moving forward in slow motion | A crash sensor fires a gas generator; the bag is full in about 30 ms and vents straight away |
| 23 | inside | How the traffic light knows you're there | [Highway into the ocean](https://youtube.com/shorts/xnqMDl3ElKM) 8.2 M | "The traffic light knows you're waiting. It can feel your car." (P3) | Road cut open under a car, showing a rectangle of wire | An induction loop in the asphalt senses the metal (why bikes often go unseen) |
| 24 | inside | Why hydrants don't freeze | ["Why don't fire hydrants freeze"](https://youtube.com/shorts/cZre9i93Iuw) 412x subs | "The fire hydrant on your street in Minnesota is empty. The water waits six feet down." (P4) | Street corner, the ground cut away under the hydrant | Dry-barrel hydrant: its valve sits below the frost line and drains after use |
| 25 | survive | Putting out an oil-well fire with a bomb | [Torpedo sinks a ship without touching it](https://youtube.com/shorts/mrpntIZgNeQ) 5.4 M | "To put out this fire, they blow it up." (P3) | A column of fire from a wellhead in the desert | The blast blows the flame off the fuel and uses up the oxygen (Kuwait, 1991) |
| 26 | invented | Why plane windows are round | [Crate becomes a plane](https://youtube.com/shorts/yYmM5FvK0Hs) 14.2 M | "If you give a jet square windows, you have a plane. But the corners split the hull open." (P1) | A cabin wall with square windows, cracks spreading from one corner | Stress gathers at corners; round windows spread it (the 1954 Comet crashes) |
| 27 | invented | Moving pyramid blocks | Autocomplete top "how did they build the pyramids"; [Leonardo's bridge](https://youtube.com/shorts/8aKsnfc26fg) 62.1 M | "If you drag a two-ton block across the sand, it digs in and stops. So you pour water in front of it." (P1) | A stone on a wooden sled, sand piling up at the front | Wet sand halves the pulling force (2014 study; an Egyptian tomb painting shows a man pouring water) |
| 28 | invented | Venice standing on a forest | Autocomplete "how did they build venice on water" | "If you build a city on mud, it sinks. So Venice stands on a forest, upside down." (P1) | A canal palace, the ground cut away to thousands of wooden piles | Wood sealed from oxygen in wet clay doesn't rot; the piles have stood for centuries |
| 29 | inside | A tap-to-pay card with no battery | [2-nanometer chips](https://youtube.com/shorts/iw0-qAx6Y00) 6.4 M | "This card has no battery, and it just had a conversation with the checkout." (P3) | A card over a terminal; x-ray of the antenna loop | The terminal's field powers the chip, which signs a one-time code |
| 30 | inside | How a cargo ship stops | Autocomplete "how do ships stop"; [Ships burn asphalt fuel](https://youtube.com/shorts/NKWk-4swbIs) 10.8 M | "A loaded cargo ship has no brakes, and it needs more than a mile to stop." (P4) | Aerial: a giant ship bearing down on a small boat ahead | Reverse the propeller and wait; why ships turn early and why tugs exist |

Why these five first: each is something US viewers have seen or own (Liberty, Hoover Dam, a car, their house, a zipper).
Each has outlier demand. None is in our sample's saturated list. Each fits the 3D build or escape chain our engine does
best. Two are survival Shorts carrying real safety value, which earns shares ("send this to…").

## 6. Hook checklist (a script must pass all of these)
1. **Known subject.** Line 0 names a thing the viewer already has a picture of (an object they own or have seen, a
   famous place, a universal danger, an animal) in plain words. No company, acronym or date first.
2. **A proven pattern.** Line 0 is one of P1-P5: build-it-wrong ("If you… you have… But…"), danger-now ("you", present
   tense, a threat or clock), this-object-impossible ("This [object] just/isn't/is about to…"), belief flip (says the
   common belief is wrong), dated cold open (real events only).
3. **The viewer is in it.** Line 0 or line 1 contains "you" as the actor, except P3 and P5.
4. **Concrete before numeric.** Line 0 does not start with a number. A number may follow the object it measures.
5. **Length.** The first sentence is 6-25 words and is spoken by 5 s.
6. **Beat two raises the stake.** Line 1 (or the "But…" clause) adds a new problem or a bigger fact. No year or date,
   no hedge ("by one estimate", "reportedly"), no answer ("because…", "the answer is…") and no restatement.
7. **Frame 0 shows line 0's subject,** full screen, mid-action, with at most 3 caption words and no text card.
8. **Demand on file.** The script records the outlier that proves demand (link, views, date checked) and the
   autocomplete or comment question it answers.
9. **A claim worth arguing with.** One exact, checkable claim lands by line 2, and one practical doubt stays open for the
   comments. Every claim is sourced.

### Proposed engage.py gate (for 3D Shorts made from 2026-12-01; exact wording)
New `script.json` block: `"hook": {"pattern": "build-break|danger-now|impossible|belief-flip|cold-open|what-if", "subject":
"<the known thing, as named in line 0>", "demand": {"url": "<outlier>", "views": <int>, "checked": "<date>"},
"asks": "<the viewer question it answers>"}`.

- `HOOK-1 SUBJECT: line 0 must name "<hook.subject>" in its first 12 words (got: "<line 0>").`
- `HOOK-2 PATTERN: "<hook.pattern>" not recognised in line 0.` Checks: build-break = line 0 starts "If you" or
  "You" and a line among 0-2 contains "but"; danger-now = contains "you" and no past-tense verb in its first clause;
  impossible = starts "This" or "These"; belief-flip = contains a negation (not, never, no, n't, isn't, doesn't) or
  "actually"; cold-open = names a place, plus a time word or year; what-if (2026-12-26) = starts "What if" (Hindi "अगर") and
  its first sentence is a question, "you" may come in line 1 (the what-if chain had been forced into "What if you see...").
- `HOOK-3 NUMBER FIRST: line 0 starts with a number ("<word>"). Name the thing first, then the number.`
- `HOOK-4 LENGTH: line 0's first sentence has <n> words (allowed 6-25) / is spoken by <t> s (limit 5.0 s).`
- `HOOK-5 JARGON: line 0-1 contain "<token>" (acronym, or a proper noun other than hook.subject). Say it plainly or move
  it after line 2.`
- `HOOK-6 BEAT TWO: line 1 <dates the story | hedges | answers the hook | repeats line 0> ("<line 1>"). Beat two must add
  a new, bigger problem or fact.` Checks: a 4-digit year or a spoken year ("eighteen…", "nineteen…", "twenty
  twenty…"); a hedge list ("by one estimate", "reportedly", "some say", "about" before the number); "because", "the
  answer", "that's why"; over 60 % word overlap with line 0.
- `HOOK-7 FRAME 0: line 0's scene is a text card / doesn't name hook.subject in its "act". Open on the subject itself.`
- `HOOK-8 DEMAND: hook.demand missing, under 1,000,000 views (or under 10x the channel's subscribers), or older than 90
  days.`

`engage.py` prints `HOOK OK` when all eight pass; it fails the build otherwise, like the other ENGAGE checks.

## 7. What could not be verified
- First frames are single 135x240 stills at 0.5 s; motion inside the first second was not measured.
- The `last30days` run (first-run setup needs the owner's choices). Reddit and Hacker News questions are therefore
  missing; the comments and autocomplete stand in.
- How large a test audience YouTube gives each Short; §4.1 is inference from view counts.
- Comment categories are hand-coded and approximate (±a few per category).
- Autocomplete came from an Indian IP.
- The topic facts in §5 come from general knowledge and must be sourced before scripting.

## 5. What our analytics say (21 Dec, all three channels)
Public counts plus the Hindi channel's Analytics API (English and Mechanism sign-ins had expired), 21 Nov-21 Dec.
- **One-day ceiling.** Almost every Hindi Short gets 1,200-1,700 views on its first day and then ~0 (day totals: upload days
  1,230-1,870, other days 4-300). 95 % of views come from the Shorts feed, 4 % from search. YouTube tests each Short
  on a ~1.3 K pool and none has passed it yet. English: Ferrari 1,346 and fire door 1,106 hit the same ceiling; most others
  under 400. Mechanism: FASTag 521, the others 31-282.
- **Swipe-away.** Engaged views are 55-68 % of views on the Hindi Shorts (39 % on the two weakest). About 4 in 10 swipe
  away in the first seconds: the hook is the gate.
- **Longer Hindi stories hold better.** Sinking car (150 s): 82 s watched, 3 subs; tunnels (97 s): 67 % watched, 3 subs.
  The 55-60 s survival Shorts lose viewers at 17-35 s and gain 0-1 subs. Supports the 2-3 min Hindi test now scheduled.
- **Long videos get no distribution:** monsoon (10 min) 10 views; English long videos 13-140.
- **Subscribers:** about 1 per 1,000 views on all three channels (16 HI, 19 EN, 25 Mechanism).
- **Comments:** the only comment on nearly every video is our own pinned question; viewers have not commented yet.
- **Audience (Hindi):** 93-100 % India, 70 % aged 25-44, mobile 90 %.
- **Sign-ins:** the English and Mechanism tokens stop working about 7 days after `auth`, the pattern of a Google Cloud OAuth
  app left in "Testing" publishing status; publishing the consent screen ("In production") keeps them working.
- **English and Mechanism analytics (after the owner re-signed in, 21 Dec):** English engaged share is 43 % across Shorts
  (fire door 31 %, gas pump 15 %), worse than Hindi's 59 %; Mechanism 61 % (FASTag 68 %). English viewers by country:
  India 1,350, US 1,293, Philippines 381, UK 209: US/UK are under half, so the English hooks are not yet reaching the
  US/UK audience they are written for. 92 % of English views come from Shorts; search 6 %.
Measure the talk-voice Hindi Shorts (from 21 Dec) against this: engaged-view share above 68 % and first-day views above
1.7 K would mean the voice and hook changes worked.

### 23 Dec check (all videos, all three channels)
- Totals since launch: English 11,577 views, 70 watch hours, +26/-6 subs; Hindi 16,076 views, 99 watch hours, +17/-1;
  Mechanism 839 views. 89-96 % of views from the Shorts feed.
- **Still no breakout.** Every Short tops out at 1,200-1,730 views (best: Hindi lift 1,729; English Ferrari 1,354). The
  2-3 min Hindi Shorts so far: jet engine 163 s 1,205 in 2 days (most likes per view, 28); LPG 617 in its first 1.5 h
  (fastest start yet); Ferrari 510 in 3 h; but helmet 167 s only 242 after 25 h and A380 wing 142 s only 108 after 27 h,
  below the old first-day floor: YouTube's test audience swiped them away early. Judge length on engaged share and
  average view % when the analytics land (2-3 days late), not on these counts.
- Best engaged share: English Hoover Dam long video 83 %, Ferrari 69 %; Hindi sinking car 68 %, FASTag 67 %. Worst:
  English fire door 31 %, gas pump 16 %.
- English viewers by country: India 4,316, US 1,471, Philippines 526, UK 277: the English channel is watched mostly in India.
- Pace check for the YPP first tier (500 subs + 3 M Shorts views in 90 days): at ~1,300 views a Short and 3 Shorts a day
  we reach ~0.35 M in 90 days; the tier needs one or two breakout Shorts, so topic pull (decisions 2026-12-21) matters
  more than volume.

### 24 Dec check: does the new format help? (analytics to 21 Dec; counts to 24 Dec morning IST)
- **Watch time per viewer, yes.** Hindi jet engine, 163 s in the talking voice: 68 % engaged, 87 s watched per view, 2 subs.
  The 49-58 s Hindi Shorts of 18-21 Dec: 52-64 % engaged, 17-21 s watched. Hindi watch hours rose from 99 to 118 in a day.
- **Reach, not yet.** First-day counts still stop near the old ceiling: LPG 1,370, Hindi Ferrari 1,070, jet 1,205; helmet 357
  and A380 wing 109 fell below it. English: birds 1,328 and Ferrari 1,355 (both before the change); oil 202 and dig-earth 249
  a few hours in. The 12-min English jet video: 44 views.
- **Subscribers:** Hindi 18 → 20, English 20 → 21 in a day; still about 1 per 700 views.
- Read: the longer Shorts hold people 4x longer, but YouTube has not yet pushed any of them past the test audience. Topics
  decide that (helmet and wing, the "useful/plain" ones, did worst). Judge the what-if chain (dig, earth-stops, heart, moon)
  on 27-28 Dec when its analytics land.
