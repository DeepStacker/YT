# Large Print Word Search for Adults (Doodle Stack)

Print-ready KDP paperback, book 2 of `../research.md` 6.6: 100 nostalgic word searches, one per page, big type. Built and checked, **not submitted**.

| File | What it is |
|---|---|
| `interior.pdf` | 156 pages, 8.5 x 11 in, black & white, no bleed, fonts embedded (Fredoka, Nunito; SIL OFL) |
| `cover.pdf` | Wraparound cover, 17.6013 x 11.25 in (0.125 in bleed, spine 0.3513 in) |
| `cover-preview.png` | Front cover at the trim line |
| `listing.md` | Title, subtitle, description, keywords, categories, price, AI disclosure |
| `src/` | `puzzles.mjs` (themes, words, facts), `generate.mjs`, `build.mjs`, `cover.mjs`, `verify.mjs`, `book.mjs` |
| `build/` | Generated intermediates; safe to delete |

## Theme and why

"Remember When": nostalgia from the 1950s to the 1980s, 20 themes (diner, drive-in, records and radio, TV, cars, candy store, kitchen, fashion, space race, school...) of 5 puzzles. Chosen over "Around the World" and "Nature & Gardens" because it has the clearest gift appeal (grandparents, "the good old days") and a distinct angle against the generic large-print incumbents (research.md 6.6 risk). Zero trademark risk: words are generic (JUKEBOX, MILKSHAKE, CASSETTE), no brands, bands, shows, films, songs or lyrics; brand-like terms were swapped out (e.g. WALKMAN to EARPHONES, THERMOS to FLASK). Planned buying window: New Year "brain health" and gifts, Dec 26 onward.

## Specs

- **Pages:** 156 = 4 front + 100 puzzles + 1 notes + 50 answer key (2 grids per page, key letters 16.5 pt) + 1 certificate. Printing $1.00 + 156 x $0.017 = about $3.65; royalty about $3.54 at $11.99.
- **Margins:** top 0.45, bottom 0.62, outside 0.5, inside 0.7 in (KDP minimum 0.375 inside). Closest ink to a page edge 0.28 in (page numbers).
- **Levels (by word count, mixed through the book):** Relaxed 12x12, 15-16 words, across/down/slanted-right; Moderate 13x13, 17-18 words, same directions; Challenging 15x15, 19-20 words, all 8 directions. Counts: 28 / 60 / 12 puzzles. All reader text, the answer key included, is 16 pt or larger; the one smaller font rule in the generated HTML is an unused `.label` style in the shared CSS (14 pt) and the superseded 11 pt `.pno` rule, overridden to 16 pt.
- **Large print:** grid cells 0.45-0.52 in with letters 21-25 pt (rule: at least 0.45 in and 20 pt), all reader text at least 16 pt (word lists, subtitles, facts, page numbers, front matter), black on white, 3 pt outer frame.
- **Facts:** one "Did you know?" line per theme, on the theme's smallest grid (a 15x15 page has no room); other pages have a Date/Time/All found line.

## Rebuild

Node 22+, Google Chrome, poppler and Python 3 with Pillow.

```sh
cd books/large-print-word-search-adults
node src/build.mjs    # interior.pdf
node src/cover.mjs    # cover.pdf + cover-preview.png
node src/verify.mjs   # VERIFY OK
```

Grids are seeded (`book.mjs` seed + puzzle number): identical on every rebuild. Shared code: `../toolkit/wordsearch.mjs`, extended here with `largePrintPage`, `largeKeyPage`, a per-book `allowed` set (reviewed words that contain a blocklisted string only inside an ordinary word, e.g. CLASSROOM) and an `attempts` option; the kids' book still builds to the same 100 pages and identical text (VERIFY OK).

## Checks done (2026-11-28)

- Independent solver: every word occurs exactly once in the 8 directions, at the key path.
- Blocklist (60 strings, shared with the kids' book) scanned along every row, column and diagonal, both directions; only hits inside the 36 reviewed ordinary words are allowed.
- PDF text lists each puzzle's words on its page; 156 pages (even), 612 x 792 pt; `pdffonts`: all fonts embedded TrueType; contact sheet of the pages and full cover viewed.
- Not checked: printing on paper, KDP's own validator.
