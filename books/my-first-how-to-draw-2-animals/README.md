# My First How to Draw Book 2: Animals (ages 3-5), Doodle Stack Draw-Along #2

KDP paperback, 50 original animals in 3 steps each, same format as book 1 (`../first-how-to-draw/`) in a green cover. Built 2026-11-27, not submitted. Listing: `listing.md`.

| File | What it is |
|---|---|
| `interior.pdf` | 108 pages, 8.5 x 11 in, black & white, no bleed, fonts embedded |
| `cover.pdf` | Wraparound cover, 17.4932 x 11.25 in (0.125 in bleed, 0.2432 in spine) |
| `cover-preview.png` | Front cover at the trim line |
| `src/` | `animals.mjs` (the 50 drawings), `book.mjs`, `build.mjs`, `cover.mjs` |
| `build/` | Generated intermediates (not in git) |

## Specs and page plan

- Trim, margins (0.5/0.45/0.5/0.7 in), fonts (Fredoka, Nunito, static TrueType) and art rules are the same as book 1.
- 108 pages: 7 front (title, copyright, belongs-to, how-to, warm-up lines, warm-up shapes, contents), 50 lessons as facing pairs (steps left, trace-and-draw right), 1 certificate with a thank-you note. 108 is the flat $2.84 print tier; the front matter is odd so every lesson starts on a left page.
- Groups: Farm and Pets 1-9, Jungle and Safari 10-19, Forest Friends 20-26, Birds 27-32, Little Bugs 33-37, In the Ocean 38-45, Icy Lands 46-50.
- No animal from book 1 is repeated. Each animal has a true one-line fact (`title`), a drawing tip, and its sound.

## Rebuild

```sh
cd books/my-first-how-to-draw-2-animals
node src/build.mjs     # interior.pdf (deterministic: same HTML and pixels each run)
node src/cover.mjs     # cover.pdf + cover-preview.png, spine from the interior page count
node ../toolkit/sheet.mjs src/animals.mjs ANIMALS /tmp/sheets 0 10   # proof sheet
```

Toolkit additions for this book: `toolkit/draw.mjs` (scallop, spikes, bezier, pac, edgeStripes, shinyEyes, noseTri) and `toolkit/frontmatter.mjs` (belongs-to, how-to, warm-ups, certificate). Book 1 still has its own copies of these pages; moving it onto the toolkit is a follow-up that needs a rebuild of the live book's files, so it was left alone.

## Checked

- All 108 pages in contact sheets; step pages and the cover at full size. Minimum margin on any page measured at 0.47 in.
- Fonts embedded (`pdffonts`, all "yes"), page size letter, cover size from KDP's formula.
- **Not checked:** how grey and dotted lines print on paper (order a proof). Weakest drawings: Seahorse, Elephant (trunk), Horse, Squirrel, Rhino.
