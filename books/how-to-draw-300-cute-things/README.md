# How to Draw 300 Cute Things (ages 6-12), Doodle Stack Draw-Along

A print-ready KDP paperback: 300 original cute ("kawaii") drawings, each in 4-6 steps shown left to right, three to a page, for ages 6-12. Built 2026-11-28, **not submitted**. Listing: `listing.md`.

Why this book: `../research.md` section 8. A self-published "300 drawings of cute things" book (110 pages, Nov 2023) held #18 of all Amazon books on 28 Nov 2026; its promise is volume, several small drawings per page. This book makes the same kind of promise with our own drawings, layout, title and cover.

| File | What it is |
|---|---|
| `interior.pdf` | 108 pages, 8.5 x 11 in, black & white, no bleed, fonts embedded |
| `cover.pdf` | Wraparound cover, 17.4932 x 11.25 in (0.125 in bleed, 0.2432 in spine) |
| `cover-preview.png` | Front cover at the trim line, 1275 x 1650 px |
| `listing.md` | Title, description, keywords, categories, price, AI disclosure |
| `src/` | Everything that builds the book (below) |
| `build/` | Generated intermediates: HTML, full-cover PNG, `contact/` page contact sheets (not in git) |

## Specs

- **Format:** trim 8.5 x 11 in, white paper, black ink, no bleed.
- **Pages:** 108. KDP's flat large-trim print cost ($2.84) covers 24-110 pages, but KDP charged book 1 the per-page rate at exactly 110, so `build.mjs` refuses more than 108. It also fails unless there are exactly 300 drawings, each with 4-6 non-empty steps (all drawings use 4 or 5, so every step cell is full size), unique names, and every theme a multiple of 3 (a page never mixes themes).
- **Margins:** top 0.5 in, bottom 0.5 in, outside 0.5 in, inside 0.7 in (KDP minimum for 24-150 pages: 0.375 in inside, 0.25 in elsewhere). Measured on the rendered pages: the closest ink to any edge is 0.49 in.
- **Spine:** 108 x 0.002252 in = 0.2432 in, spine text in the cover's dark plum. **Cover:** 0.125 + 8.5 + 0.2432 + 8.5 + 0.125 = 17.4932 in wide, 11.25 in high; the lower-right 2 x 1.2 in of the back cover (plus 0.25 in) is clear for the barcode.
- **Fonts:** Fredoka and Nunito (SIL Open Font License), static TrueType, embedded (`pdffonts`: all "emb yes"; the stroked cover titles embed as Type 3, as on the other Draw-Along covers).
- **Art:** vector line art from code. No raster images, no image-generation model. Drawings are new for this book: a check against the shape data of the four other Draw-Along books found only single coincidental shapes (one plain circle or line in 5 drawings), no shared drawing.

## Page plan

- 1: title page (with "This book belongs to")
- 2: copyright
- 3: how to use (reading the steps, drawing lightly, going bold, the practice strip, a six-face "make it cute" guide, a note for grown-ups)
- 4: warm-up shapes (circle, oval, soft square, soft triangle, heart, cloud, cute face)
- 5-7: picture contents, 100 thumbnails per page with page numbers
- 8-107: 100 lesson pages, 3 drawings each. Each drawing is a strip: number and name, its steps left to right (earlier lines grey, new lines black, the last step is the finished picture in bold in a heavy frame), and a "Your turn!" practice strip.
- 108: Super Artist certificate with a review request for grown-ups

### The 300 drawings by theme

- **Cute Animals** (30, drawings 1-30, pages 8-17): Cat, Puppy, Bunny, Bear, Panda, Fox, Raccoon, Koala, Piglet, Cow, Sheep, Chick, Parrot, Owl, Penguin, Frog, Mouse, Hamster, Hedgehog, Lion, Tiger, Elephant, Giraffe, Monkey, Sloth, Deer, Squirrel, Llama, Snake, Capybara
- **Under the Sea** (21, drawings 31-51, pages 18-24): Fish, Whale, Dolphin, Octopus, Jellyfish, Crab, Starfish, Seahorse, Shark, Sea Turtle, Pufferfish, Narwhal, Seal, Otter, Seashell, Squid, Stingray, Walrus, Clownfish, Shrimp, Axolotl
- **Little Bugs** (18, drawings 52-69, pages 25-30): Ladybug, Bee, Butterfly, Snail, Caterpillar, Ant, Spider, Dragonfly, Firefly, Worm, Beetle, Grasshopper, Moth, Rhino Beetle, Roly-Poly, Bug Jar, Cocoon, Beehive
- **Dinosaurs** (18, drawings 70-87, pages 31-36): T. rex, Triceratops, Stegosaurus, Brachiosaurus, Pterodactyl, Ankylosaurus, Raptor, Spinosaurus, Parasaurolophus, Hatching Egg, Plesiosaur, Pachycephalosaurus, Dimetrodon, Woolly Mammoth, Saber-Tooth Cat, Ammonite, Baby Dino, Dino Fossil
- **Yummy Food** (21, drawings 88-108, pages 37-43): Pizza Slice, Burger, Fries, Hot Dog, Taco, Sushi, Rice Ball, Fried Egg, Toast, Cheese, Croissant, Corn, Avocado, Banana, Apple, Strawberry, Watermelon, Pineapple, Carrot, Broccoli, Ramen Bowl
- **Sweet Treats** (21, drawings 109-129, pages 44-50): Cupcake, Ice Cream Cone, Donut, Lollipop, Wrapped Candy, Cake Slice, Cookie, Macaron, Ice Pop, Chocolate Bar, Gummy Bear, Cotton Candy, Pudding, Pancakes, Waffle, Muffin, Apple Pie, Sundae, Cake Pop, Mochi, Jelly
- **Drinks** (18, drawings 130-147, pages 51-56): Boba Tea, Milk Carton, Juice Box, Soda Can, Lemonade, Hot Cocoa, Smoothie, Coffee Cup, Teapot, Teacup, Water Bottle, Milkshake, Coconut Drink, Orange Juice, Soda Bottle, Thermos, Pitcher, Baby Bottle
- **Plants and Flowers** (18, drawings 148-165, pages 57-62): Sunflower, Tulip, Rose, Daisy, Cactus, Succulent, Potted Plant, Sprout, Tree, Palm Tree, Pine Tree, Mushroom, Clover, Leaf, Acorn, Water Lily, Cherry Blossom, Bouquet
- **Weather and Nature** (18, drawings 166-183, pages 63-68): Sun, Cloud, Rain Cloud, Raindrop, Rainbow, Lightning Bolt, Snowflake, Snowman, Umbrella, Rain Boots, Tornado, Volcano, Mountain, Island, Wave, Campfire, Ice Cube, Thermometer
- **Outer Space** (18, drawings 184-201, pages 69-74): Rocket, Saturn, Earth, Jupiter, Crescent Moon, Full Moon, Star, Shooting Star, Comet, Asteroid, Constellation, Astronaut, Black Hole, Alien, UFO, Satellite, Telescope, Space Rover
- **Things That Go** (21, drawings 202-222, pages 75-81): Car, Bus, Fire Truck, Police Car, Ambulance, Dump Truck, Tractor, Race Car, Ice Cream Truck, Train, Airplane, Helicopter, Hot Air Balloon, Sailboat, Tugboat, Submarine, Bicycle, Scooter, Motorcycle, Camper Van, Monster Truck
- **School and Home** (21, drawings 223-243, pages 82-88): Pencil, Crayon, Eraser, Ruler, Scissors, Glue Bottle, Notebook, Book, Backpack, Paint Palette, Lunch Box, Alarm Clock, Lamp, Toothbrush, Sneaker, Sock, T-Shirt, Glasses, Laptop, Camera, Headphones
- **Toys and Games** (18, drawings 244-261, pages 89-94): Teddy Bear, Robot, Beach Ball, Soccer Ball, Kite, Yo-Yo, Spinning Top, Toy Blocks, Rubber Duck, Rocking Horse, Dice, Game Controller, Puzzle Piece, Jack-in-the-Box, Drum, Skateboard, Paper Plane, Pinwheel
- **Magic and Fantasy** (18, drawings 262-279, pages 95-100): Unicorn, Dragon, Castle, Magic Wand, Crown, Wizard Hat, Potion, Crystal Ball, Treasure Chest, Gem, Magic Lamp, Mushroom House, Ghost, Little Monster, Mermaid Tail, Spell Book, Knight Helmet, Yeti
- **Gifts and Party** (12, drawings 280-291, pages 101-104): Gift Box, Balloon, Party Hat, Birthday Cake, Party Popper, Ribbon Bow, Gift Bag, Love Letter, Heart, Trophy, Medal, Bunting
- **Buildings** (9, drawings 292-300, pages 105-107): House, Lighthouse, Windmill, Barn, Igloo, Tent, Treehouse, Cafe, Skyscraper

## Rebuild

You need Node 22+, Google Chrome, poppler (`pdfinfo`, `pdftoppm`) and Python 3 with Pillow.

```sh
cd books/how-to-draw-300-cute-things
node src/build.mjs     # interior.pdf (+ build/interior.html); fails on a wrong count or > 108 pages
node src/cover.mjs     # cover.pdf + cover-preview.png, spine from the interior page count
node ../toolkit/sheet.mjs src/drawings/animals.mjs ANIMALS /tmp/sheets 0 15   # proof sheet: steps, final, trace, colour
```

What each file does:
- `src/drawings/<theme>.mjs`: the drawings of one or two themes (`animals`, `sea`, `bugs`, `dinos`, `food`, `sweets`, `drinks`, `plants`, `weather`, `space`, `vehicles`, `home`, `toys`, `fantasy`, `party` = gifts and buildings), each in a 200 x 200 box with 4-6 steps. `kit.mjs` holds the small shared helpers; `index.mjs` lists the themes in book order.
- `src/book.mjs`: metadata. `src/build.mjs`: interior and its checks. `src/cover.mjs`: cover.

Toolkit additions made for this book (all backwards compatible; the four other Draw-Along books regenerate byte-identical interior HTML):
- `toolkit/draw.mjs`: `weight` option on `renderSVG` (bold finished picture) and cute parts: `rel` (turned ellipse), `cute` (kawaii face with six moods), `leaf`, `drop`, `wheel`, `petals`, `sparkle`, `rpg` (round-cornered polygon).
- `toolkit/stepbook.mjs`: the step-strip layout (`stripCss`, `stripBlock`, `stripsPage`) and `start`/`thumb` options on `contentsPage` for contents spread over several pages.
- `toolkit/frontmatter.mjs`: `howToStripsPage` for strip books. `toolkit/sheet.mjs`: wider sheets for 6-step drawings.

## Checked

- Every drawing was looked at on proof sheets (every step, final, trace and colour versions), then every page of the built PDF on 6-page contact sheets (`build/contact/`). About 40 drawings were redrawn or fixed after review (for example seahorse, dolphin, otter, T. rex, triceratops, pachycephalosaurus, croissant, hamster and cocoon); four weak subjects were replaced (pretzel, centipede, praying mantis, dinosaur footprint).
- 300 drawings counted by the build; 108 pages; page size letter; fonts embedded; nothing closer than 0.49 in to any page edge; cover size from KDP's formula.
- **Coordinator review (2026-11-28):** the ten 6-step drawings were cut to 5 steps (6-step rows made the art too small), and Unicorn (also on the cover), Seahorse, Shrimp, Pinwheel, Pachycephalosaurus, Grasshopper and Mermaid Tail were redrawn.
- **Weakest drawings** (recognisable, but the first to redraw if the owner disagrees): Croissant (p. 40), Motorcycle (p. 81) and Clownfish (p. 24, many stripe lines).
- **Not checked:** how the grey step lines in the 1.3 in step cells print on paper. Order a proof copy.
