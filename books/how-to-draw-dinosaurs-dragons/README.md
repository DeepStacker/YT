# How to Draw Dinosaurs, Dragons and Monsters for Kids Ages 4-8 (Doodle Stack Draw-Along, book 2)

A print-ready KDP paperback: 48 original creatures drawn in 5 steps each, for ages 4-8. 24 real dinosaurs and prehistoric animals (each with how to say its name and one checked fact), 14 invented dragons and 10 invented friendly monsters. Book 1 is `../first-how-to-draw/`; the niche choice is in `../research.md` sections 3-4.

| File | What it is |
|---|---|
| `interior.pdf` | 108 pages, 8.5 x 11 in, black & white, no bleed, fonts embedded |
| `cover.pdf` | Full wraparound cover, 17.4932 x 11.25 in (0.125 in bleed, 0.2432 in spine) |
| `cover-preview.png` | Front cover at the trim line, 1275 x 1650 px |
| `listing.md` | Title, subtitle, description, keywords, categories, price and royalty, AI disclosure |
| `src/` | Everything that builds the book |
| `build/` | Generated intermediates (HTML, full-cover PNG); safe to delete, not in git |

## Niche check (amazon.com, 2026-11-23)

Method as in `../research.md` section 5: search and product pages fetched with `curl` (US English, USD), metadata only. Daily sales are estimated from BSR with the table in research.md section 3 (an estimate, not Amazon data). Ratings are the counts shown on the search page.

| Book | BSR | ~sales/day | Ratings | Price | Pages | Ages | Steps (from the listing) |
|---|---|---|---|---|---|---|---|
| *How to Draw Dinosaurs, Dragons & Monsters* (Anna Robin, Feb 2026) | **2,632** | ~35 | 18 | $10.99 | 106 | 8-12 | "simple step-by-step lessons", 50+ creatures |
| *How to Draw for 6-8 Year Old Boys: Monsters, Dinosaurs...* (Aug 2025) | 4,568 | ~24 | 77 | $10.99 | 92 | 5-8 | 50+ projects |
| *Learn To Draw Dinosaurs!* (Peter Pauper, 2014) | 11,265 | ~8 | 3,716 | $5.99 | 48 | 5-8 | red lines show the new step, 22 dinosaurs |
| *How to Draw 101 Dinosaurs* (Two Windmills, 2022) | 24,893 | ~3 | 1,779 | $7.95 | 48 | 5+ | 6 steps each |
| *How to Draw Everything Cute: 300* (Jul 2026) | 27,880 | ~3 | 12 | $8.49 | 109 | - | omnibus |
| *How to Draw Dinosaurs for Kids 6-8* (2021) | 43,995 | ~1.7 | 55 | $10.99 | 86 | 6-8 | 40 dinosaurs |
| *How To Draw Dragon Book For Kids* (2020) | 55,442 | ~1.4 | 295 | $11.93 | 81 | - | - |
| *How To Draw Dinosaurs: 50 Dinosaurs* (Jun 2026) | 111,943 | ~0.7 | 4 | $10.99 | 104 | 8-17 | 4 steps each |
| *How to Draw Dinosaurs for Kids: 101 Cute Dinosaurs* (Jun 2026) | 190,754 | ~0.4 | 11 | $9.99 | 119 | 6-10 | 5 steps + dotted trace lines |
| *How to Draw Dinosaurs for Kids: 2-3 Step* (Sep 2026, 6x9) | 205,532 | ~0.3 | 28 | $14.99 | 89 | 3-5 | 2-3 steps, 16 dinosaurs |
| *How To Draw Dragons For Kids 4-8* (2022) | 632,141 | ~0.06 | 43 | $9.99 | 105 | 4-8 | 8 steps, 50 dragons |
| *How to Draw Dinosaurs and Dragons for Kids: 50 Cute & Easy* (Nikolai LORD, 5 Oct 2026) | none | 0 | 0 | $8.99 | 58 | 4-8 | grey done / black new, trace, practice box |
| *Draw Every Monster, Robot and Dragon* (Limpet Publishing, 26 Oct 2026) | none | 0 | 0 | $9.99 | 117 | 4-8 | 6 steps, grey/black |

Search counts: "how to draw dinosaurs and dragons for kids" 824 results (825 the day before), "how to draw dinosaurs for kids" 2,000+, "how to draw dragons for kids" 1,000+.

**What it means**
- The demand in this niche sits in **mixed creature books**: the two best sellers both combine dinosaurs with monsters (and dragons), sell at **$10.99**, run **92-106 pages** and have under 80 ratings. Single-subject dinosaur books with thousands of ratings sell less (BSR 11,000-25,000).
- The top seller is aimed at **ages 8-12**; nobody with sales holds **dinosaurs + dragons + monsters for ages 4-8**. The two 4-8 newcomers from October have no sales yet (one is a thin 58-page book with our exact working title, so we don't use that title).
- Hence: the title adds **Monsters** and **Ages 4-8**, the book has 48 drawings on **108 pages** (inside the sellers' range and the most pages at the flat $2.84 printing cost; at 110 pages KDP's per-page formula already gives $2.87), and the price is **$10.99**, the sellers' price.
- What we offer that the listings don't: real species named correctly, each with a pronunciation and a checked fact; a trace-and-draw practice page beside every lesson; steps that start from one big shape, with grey "done" and black "new" lines.

## Specs

- **Format:** trim 8.5 x 11 in, white paper, black ink, no bleed. Large trim, 108 pages, so printing is a flat $2.84 (`build.mjs` refuses to go over 108).
- **Margins:** top 0.5 in, bottom 0.45 in, outside 0.5 in, inside 0.7 in (KDP minimum for 24-150 pages: 0.375 in inside, 0.25 in elsewhere). Measured on the rendered pages: art and text sit at least 0.69 in from the binding edge, 0.49 in from the outside edge, 0.49 in from the top and 0.47 in from the bottom.
- **Spine:** 108 x 0.002252 in = 0.2432 in. Spine text is 8.8 pt (allowed from 79 pages), centred, well clear of the folds.
- **Cover:** 0.125 + 8.5 + 0.2432 + 8.5 + 0.125 = 17.4932 in wide, 11.25 in high. The lower-right 2 x 1.2 in of the back cover (0.25 in in from the trim) holds no text or art, only the background pattern; the nearest text box ends about 0.2 in above it.
- **Fonts:** Fredoka and Nunito, SIL Open Font License, static TrueType, embedded (`pdffonts`: all `emb yes`).
- **Art:** vector line art drawn from code. No raster images, no transparency, no image-generation model, no traced or copied art, no trademarked characters.

## Page plan

- **Pages 1-7:** title, copyright, "This book belongs to", how to use (with a grown-ups box), warm-up lines (zig-zag spikes, bumpy back, long neck, wavy water, curly tail, spiral shell, loops), warm-up shapes (circle, oval, egg, triangle horn, rounded box, half circle, heart), picture contents with page numbers.
- **Pages 8-103:** 48 lessons, each a facing pair. Left (even) page: 5 steps plus "Ta-da!", with a dino fact (footprint icon) or a drawing tip (bulb icon). Right page: trace-me copy, checklist and a big drawing box.
- **Lesson groups:** Dinosaurs 1-18, Prehistoric Pals 19-24 (ammonite, pterosaur, sea reptiles, Dimetrodon and mammoth, each fact saying they are not dinosaurs where that applies), Dragons 25-38, Friendly Monsters 39-48.
- **Pages 104-108:** Build-a-Dragon parts, Invent your own dragon, Welcome to Dino Land (trace the volcano and palm tree), Certificate of Roar-some Drawing, thank-you.

## Dinosaur facts and their sources (checked 2026-11-23)

Natural History Museum, London, Dino Directory (`nhm.ac.uk/discover/dino-directory/<name>.html`): Triceratops ("three-horned face", beak for tough plants), Stegosaurus (bony plates along the back, spiked tail), Tyrannosaurus ("tyrant lizard", rex "king", small arms), Brachiosaurus (front legs longer than back legs, fed on tall trees), Diplodocus (26 m long, about two 12 m school buses), Ankylosaurus (bony plates, tail club), Parasaurolophus (hollow crest, possibly for sounds), Velociraptor (7 kg, feather-like covering, half the movie size), Spinosaurus (sail, fish-eater with a narrow snout), Pachycephalosaurus ("thick-headed lizard", bony dome), Iguanodon (thumb spike), Styracosaurus (long nose horn, long frill spikes), Maiasaura ("good mother lizard"), Dilophosaurus ("two-crested lizard"), Carnotaurus ("carnivorous bull", two horns), Oviraptor ("egg thief").
Wikipedia, with its cited literature: Oviraptor (the type specimen was brooding its own eggs, not stealing them), Maiasaura (nests with young), Archaeopteryx (feathers and wings, teeth, long bony tail), Pteranodon ("toothless wing", a pterosaur, not a dinosaur), Plesiosaurus (marine reptile, four paddles), Mosasaurus (marine lizard, Late Cretaceous to 66 million years ago, like T. rex), Dimetrodon (extinct about 40 million years before the first dinosaurs, a synapsid closer to mammals), Ammonoidea (coiled shells, closer to octopuses and squid), woolly mammoth (Pleistocene ice ages, closest living relative the Asian elephant).

## Rebuild

You need Node 22+, Google Chrome, poppler (`pdfinfo`, `pdftoppm`) and Python 3 with Pillow.

```sh
cd books/how-to-draw-dinosaurs-dragons
node src/build.mjs                                                  # interior.pdf
node src/cover.mjs                                                  # cover.pdf + cover-preview.png (spine from interior page count)
node ../toolkit/sheet.mjs src/creatures.mjs CREATURES /tmp/sheets 0 8   # proof sheet of drawings 1-8
```

What each file does:
- `src/creatures.mjs`: the 48 drawings, 5 steps each, in a 200 x 200 box, with names, pronunciations, facts and tips.
- `src/book.mjs`: the book's metadata.
- `src/build.mjs`: the interior.
- `src/cover.mjs`: the cover.
- `../toolkit/`: shared with the rest of the series. This book added two backward-compatible options there: `stepsPage(..., { icon, note, nameSize })` (fact box and long names) and `contentsPage(..., { nameSize })`. Both other books' interiors were rebuilt after the change: same page counts (110 and 94) and byte-identical HTML.

## Checked

- Every drawing on proof sheets at every step, plus its trace and colour versions; fixed: Triceratops horns, Stegosaurus tail spikes, Spinosaurus and Pachycephalosaurus heads, Iguanodon thumb, Carnotaurus horns, Oviraptor tail, mammoth trunk and tusk, Frosty and Petal wings, Ribbon body, Swoop wing, Noodle body.
- All 108 pages in contact sheets: nothing clipped or overlapping, text fits (long names like Pachycephalosaurus get a smaller heading), lessons sit on even pages with the practice page facing.
- By script: every page shows its own page number; each lesson is on the page the contents give; margins measured as above.
- The cover at full size and at thumbnail size (title readable at 160 px wide), with trim, spine and barcode guides.
- **Not checked yet:** how the grey step lines and dotted trace lines print on paper; an author proof copy would show it (the owner decides on that spend).
- **Imperfect:** a few step-5 details are small at print size (T. rex teeth, Velociraptor tail feathers, the Ribbon dragon's whiskers); they are extras, and the drawing reads without them.
