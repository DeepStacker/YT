# Word Search for Kids Ages 6-8 (Doodle Stack)

A print-ready KDP paperback: 80 original themed word searches for ages 6-8, chosen as the first puzzle title by `../research.md` (6.2, 6.6). Built, checked, **not submitted**.

| File | What it is |
|---|---|
| `interior.pdf` | 100 pages, 8.5 x 11 in, black & white, no bleed, fonts embedded |
| `cover.pdf` | Full wraparound cover, 17.4752 x 11.25 in (0.125 in bleed, 0.2252 in spine) |
| `cover-preview.png` | Front cover at the trim line |
| `listing.md` | Title, description, keywords, categories, price, AI disclosure, low-content note |
| `src/` | Everything that builds the book |
| `build/` | Generated intermediates; safe to delete, not in git |

## Specs

- **Pages:** 100 (even; under the 110-page flat $2.84 printing cost; `build.mjs` refuses more than 110 or an odd count).
- **Margins:** top 0.5, bottom 0.45, outside 0.5, inside 0.7 in (KDP minimum inside for 24-150 pages is 0.375). The closest ink to any page edge is 0.48 in.
- **Spine:** 100 x 0.002252 = 0.2252 in (white paper). Spine text is allowed from 79 pages; it is 8.1 pt, centred.
- **Fonts:** Fredoka and Nunito (SIL OFL), embedded TrueType. **Art:** code-drawn vector, no raster images.

## Page plan

- 1 title, 2 copyright, 3 how to play (with a practice grid), 4 theme contents.
- 5-84: 80 puzzles, one per page. Each has a title, theme, level stars, the grid, a word list with tick circles, and either a fun fact (the first puzzle of each theme) or a "Draw it!" box.
- 85: make-your-own word search. 86-99: answer key, 6 solved grids per page (shaded). 100: certificate.
- **Levels (4 themes of 4 puzzles each):** 1 = 10x10, 3-5 letters, 8 words, across/down; 2 = 11x11, up to 6 letters, 9 words, across/down; 3 = 12x12, up to 7 letters, 10 words, plus slanted (right-going) diagonals; 4 = 12x12, up to 8 letters, 12 words, slanted; 5 = 13x13, up to 8 letters, 12 words, all 8 directions (backwards only here).

## Rebuild

Node 22+, Google Chrome, poppler (`pdfinfo`, `pdftoppm`, `pdftotext`, `pdffonts`) and Python 3 with Pillow.

```sh
cd books/word-search-kids-6-8
node src/build.mjs    # interior.pdf (stops if any word or grid fails a check)
node src/cover.mjs    # cover.pdf + cover-preview.png (spine from interior page count)
node src/verify.mjs   # independent solver, blocklist scan, PDF text, margins -> VERIFY OK
```

- `src/puzzles.mjs`: levels, 20 themes, 80 puzzles (titles, words, fun facts, drawing prompts), hand-written.
- `src/generate.mjs`: builds every grid, seeded by `book.mjs` seed + puzzle number, so rebuilds are identical.
- `../toolkit/wordsearch.mjs`: placement, filling and repair, blocklist, uniqueness checks, page HTML (shared with later puzzle books).
- Changing a word list changes only that puzzle's grid; changing the seed changes all of them.

## Checks done (2026-11-27)

- Each grid is re-solved from its letters alone: every word occurs exactly once in any of 8 directions, at exactly the path the answer key shades (`verify.mjs`).
- A blocklist of 60 rude, scary or unkind strings was scanned along every row, column and diagonal, both directions; no listed word may contain one either (several words were swapped for this: SHEEP, SHELL, POOL, SPOON, COMPASS, PEACOCK, GRAPE and others contain or reverse into one).
- Directions per level are enforced (no backwards words before level 5).
- All pages were viewed in contact sheets; the cover was viewed at full size.
- **Not checked:** printing on paper (shading and thin grid lines), KDP's own upload validator.
