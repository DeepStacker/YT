# How to Draw Robots for Kids (Doodle Stack Draw-Along, later volume)

Print-ready KDP paperback: 40 original robots drawn step by step for ages 4-8. Robots has low competition but also low demand (`../research.md` section 3), so this is a later series title; book 1 is `../first-how-to-draw/`.

| File | What it is |
|---|---|
| `interior.pdf` | 94 pages, 8.5 x 11 in, black & white, no bleed, fonts embedded |
| `cover.pdf` | Full wraparound cover, 17.4617 x 11.25 in (0.125 in bleed, 0.2117 in spine) |
| `cover-preview.png` | Front cover at the trim line, 1275 x 1650 px |
| `listing.md` | Title, description, keywords, categories, price, AI disclosure |
| `src/` | Everything that builds the book (see below) |
| `build/` | Generated intermediates (HTML, full-cover PNG); safe to delete, not in git |

## Specs

- Trim 8.5 x 11 in, white paper, black ink, no bleed. Large trim, 94 pages, so KDP printing costs a flat $2.84.
- Margins: top 0.5 in, bottom 0.45 in, outside 0.5 in, inside 0.7 in (KDP minimum for 24-150 pages: 0.375 in inside, 0.25 in elsewhere).
- Spine = 94 x 0.002252 in = 0.2117 in. Spine text (7.6 pt) is allowed from 79 pages; it keeps more than 1/16 in clear of each fold.
- Cover = 0.125 + 8.5 + 0.2117 + 8.5 + 0.125 = 17.4617 in wide, 11 + 0.25 = 11.25 in high. The lower-right 2 x 1.2 in of the back cover is left clear for KDP's barcode.
- Fonts: Fredoka and Nunito (SIL Open Font License), static TrueType from Google Fonts, embedded as subsets (`pdffonts` lists them all as `emb yes`).
- Art: vector line art only. There are no raster images, no transparency and no AI image generation.

## Page plan

1. Title page
2. Copyright
3. "This book belongs to"
4. How to use this book
5. Warm-up: shapes
6. Warm-up: faces
7. Meet the robots (contents with page numbers)

Pages 8-87 are 40 lessons as facing pairs: the steps on the left page (5 steps plus "Ta-da!" and a
tip), and the practice page on the right (trace, checklist, big drawing box). Lessons are in 5
groups: Easy Bots 1-8, Robo Pets 9-19, Space Bots 20-24, Helper Bots 25-32, Mighty Bots 33-40.

Pages 88-94: Build-a-Bot parts, Invent your own robot, Robot ideas, Robot City, Look how much you
learned, Certificate, Thank you.

## Rebuild

Needs Node 22+, Google Chrome, poppler (`pdfinfo`, `pdftoppm`) and Python 3 with Pillow (for the
preview crop).

```sh
cd books/how-to-draw-robots
node src/build.mjs                  # interior.pdf (+ build/interior.html)
node src/cover.mjs                  # cover.pdf + cover-preview.png (reads page count from interior.pdf)
node ../toolkit/sheet.mjs src/robots.mjs ROBOTS /tmp/sheets 0 8   # proof sheet of robots 1-8
```

How it works:
- `src/robots.mjs`: the 40 drawings, each a list of steps made of shapes in a 200 x 200 box.
- `src/book.mjs`: the metadata.
- `src/build.mjs`: the interior pages.
- `src/cover.mjs`: the cover.
- `../toolkit/`: shared by every book in the series.
  - `draw.mjs`: shapes, step, trace, colour and sticker rendering, auto-framing.
  - `page.mjs`: page size, mirrored margins, fonts.
  - `stepbook.mjs`: the lesson spread, contents, warm-up and copyright pages shared by the series.
  - `sheet.mjs`: proof sheets of any book's drawings.
  - `chrome.mjs`: headless Chrome print to PDF.

**Changing the page count changes the spine.** Always run `cover.mjs` after `build.mjs`. The
interior must stay even and at 110 pages or fewer to keep the $2.84 printing cost.

## Checked

- Every page was rendered with `pdftoppm` and looked at in contact sheets; several pages were also
  checked at full size. Nothing is clipped, the line weights are consistent (stroke width scales
  with the auto-framing), the text fits and the page numbers sit inside the margins.
- The cover was checked full-size and at Amazon thumbnail size (100-160 px wide); the title stays
  readable.
- Not yet checked on paper: how the grey "already drawn" lines (#a3a3a3) and the dotted trace lines
  print. Order a proof copy before going live.
