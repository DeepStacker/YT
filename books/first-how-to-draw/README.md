# My First How to Draw Book (ages 3-5), Doodle Stack Draw-Along

A print-ready KDP paperback with 50 original pictures, each drawn in 3 steps, for ages 3-5. It was chosen as the first book by the demand-vs-competition ranking in `../research.md`.

| File | What it is |
|---|---|
| `interior.pdf` | 110 pages, 8.5 x 11 in, black & white, no bleed, fonts embedded |
| `cover.pdf` | Full wraparound cover, 17.4977 x 11.25 in (0.125 in bleed, 0.2477 in spine) |
| `cover-preview.png` | Front cover at the trim line, 1275 x 1650 px |
| `listing.md` | Title, description, keywords, categories, price, AI disclosure |
| `src/` | Everything that builds the book |
| `build/` | Generated intermediates (HTML, full-cover PNG); safe to delete, not in git |

## Specs

- **Format:** trim 8.5 x 11 in, white paper, black ink, no bleed.
- **Pages:** 110. That is the most a large-trim book can have at the flat $2.84 printing cost, and `build.mjs` refuses to go over it.
- **Margins:** top 0.5 in, bottom 0.45 in, outside 0.5 in, inside 0.7 in. On every page the art and text sit at least 0.47 in from each edge, measured from the rendered pages.
- **Spine:** 110 x 0.002252 in = 0.2477 in. The spine text is 8.9 pt in the cover colour, so a slightly off fold shows no colour band.
- **Cover:** 0.125 + 8.5 + 0.2477 + 8.5 + 0.125 = 17.4977 in wide, 11.25 in high. The lower-right 2 x 1.2 in of the back cover is clear for the barcode.
- **Fonts:** Fredoka and Nunito, SIL Open Font License, static TrueType, embedded.
- **Art:** vector line art drawn from code. No raster images, no transparency, no image-generation model.

## Page plan

- **Pages 1-7:**
  - 1: title page
  - 2: copyright
  - 3: "This book belongs to"
  - 4: how to use, with a section for grown-ups
  - 5: warm-up lines (straight, up and down, wavy, zig-zag, bumps, loops, spiral)
  - 6: warm-up shapes
  - 7: picture contents with page numbers
- **Pages 8-107:** 50 lessons, each a facing pair.
  - Left page: 3 steps plus "Ta-da!", with a tip.
  - Right page: trace-me drawing, checklist and a big drawing box.
- **Lesson groups:**
  - Animal Friends: 1-18
  - Things That Go: 19-26
  - Yummy Food: 27-34
  - Outside: 35-42
  - Magic and Fun: 43-50
- **Pages 108-110:** free-draw page, Super Artist certificate, thank-you.

## Rebuild

You need Node 22+, Google Chrome, poppler (`pdfinfo`, `pdftoppm`) and Python 3 with Pillow.

```sh
cd books/first-how-to-draw
node src/build.mjs                                            # interior.pdf
node src/cover.mjs                                            # cover.pdf + cover-preview.png (spine from interior page count)
node ../toolkit/sheet.mjs src/things.mjs THINGS /tmp/sheets 0 10   # proof sheet of drawings 1-10
```

What each file does:
- `src/things.mjs`: the 50 drawings, 3 steps each, in a 200 x 200 box.
- `src/book.mjs`: the book's metadata.
- `src/build.mjs`: the interior.
- `src/cover.mjs`: the cover.
- `../toolkit/`: shared with the rest of the series. It holds the drawing renderer, the lesson-spread pages (`stepbook.mjs`), the cover helpers (`cover.mjs`), page setup, fonts and the Chrome PDF printing.

## Checked

- All 110 pages were rendered and looked at in contact sheets. Nothing is clipped, the text fits, and the page numbers sit inside the margins.
- Each drawing was checked on proof sheets at every step, plus its trace and colour versions.
- The cover was checked at full size.
- **Not checked yet:** how the grey and dotted lines print on paper. Order a proof copy to check them.
