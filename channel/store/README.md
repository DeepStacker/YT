# Gumroad store: printable packs (draft, 2026-11-30)

Nothing is published. The owner creates the Gumroad account (Stripe KYC, bank, tax); the coordinator then uploads each product from its folder using `listing.md`.

| Folder | Product | Suggested price | PWYW minimum | Pages |
|---|---|---|---|---|
| `kids-drawing-pack/` | Kids Drawing Pack: 50 Step-by-Step Animals | $5.99 | $2.99 | 21 |
| `word-search-fun-pack/` | Word Search Fun Pack: 40 Themed Puzzles for Ages 6-8 | $4.99 | $2.99 | 50 |
| `holiday-activity-pack/` | Holiday Activity Pack: Christmas and Winter Fun | $3.99 | $2.99 | 20 |

Each folder holds the A4 and US Letter PDFs, `cover.png` (1600x1200), `preview-1..3.png` and `listing.md` (description, tags, price).

## Rebuild

```sh
node channel/store/src/build.mjs [kids-drawing-pack|word-search-fun-pack|holiday-activity-pack]
```

Uses the KDP toolkit (`books/toolkit`), the drawings of `books/my-first-how-to-draw-2-animals` and `books/first-how-to-draw`, and the Chrome in `books/toolkit/chrome.mjs`. Word lists are in `src/puzzles.mjs`; the build refuses a word that breaks the toolkit's length or blocklist rules, and checks that every word appears once in its grid. Output is deterministic (seeded). Intermediates go to the OS temp directory (`STORE_BUILD` overrides).

## Rules

- Honest listing: the drawings and puzzles were made with AI assistance (stated in every description and in the pack's licence line).
- Personal and classroom use licence; resale and sharing the file are not allowed.
- Never reuse a KDP book's full interior: these are smaller packs, with new puzzles and a different layout.
- Gumroad's fee (10% + $0.50 per sale) is large on a $2.99 sale; the payout minimum ($100 reported, unconfirmed) delays the first payout. Our own traffic (blog, videos, KDP books) is the only source of buyers.
