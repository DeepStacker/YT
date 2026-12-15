// Word lists for the two puzzle products. Written for the store packs and
// different from the KDP book (books/word-search-kids-6-8): other themes,
// other lists. Words are common, A-Z only; build.mjs checks every list against
// the toolkit's length limits and blocklist and refuses to build on a problem.
// `fact` is shown on the theme's first puzzle (every fact is a well-known true one);
// the other puzzles get a "Draw it!" box with `draw`.

// Same level scale as the KDP book (grid size, directions, word length, word count).
export const LEVELS = [
  { n: 10, dirs: 'hv', min: 3, max: 5, count: 8, hint: 'Words go across and down.' },
  { n: 11, dirs: 'hv', min: 3, max: 6, count: 9, hint: 'Words go across and down.' },
  { n: 12, dirs: 'hvd', min: 3, max: 7, count: 10, hint: 'Words go across, down and slanted.' },
];

const p = (title, words, draw) => ({ title, words: words.split(' '), draw });

// 10 themes x 4 puzzles = 40 puzzles. level = index into LEVELS.
export const WORD_SEARCH_40 = [
  { name: 'Bakery', level: 0, fact: 'Bread dough rises because tiny yeast cells make bubbles of gas.', puzzles: [
    p('Sweet Treats', 'CAKE PIE BUN TART ROLL DONUT ICING FUDGE', 'a cake with candles'),
    p('Baking Tools', 'BOWL LADLE WHISK OVEN PAN TRAY MIXER FLOUR', 'a whisk'),
    p('Ingredients', 'EGG MILK SUGAR YEAST SALT OATS NUTS HONEY', 'a jar of honey'),
    p('Bread Shop', 'LOAF BREAD TOAST BAGEL RYE SEEDS CRUST CRUMB', 'a loaf of bread')] },
  { name: 'Castle Days', level: 0, fact: 'Many castles had a moat, a deep ditch around the walls that was often filled with water.', puzzles: [
    p('Castle Parts', 'TOWER MOAT WALL GATE FLAG HALL STONE ARCH', 'a castle tower'),
    p('Brave Knights', 'SWORD HELM LANCE HORSE ARMOR CREST BRAVE QUEST', 'a knight on a horse'),
    p('Royal Court', 'KING QUEEN CROWN DUKE PAGE BELL FEAST HARP', 'a golden crown'),
    p('Fire and Gold', 'GOLD GEM RUBY FIRE CAVE WING SCALE CLAW', 'a friendly dragon')] },
  { name: 'Playground', level: 0, fact: 'A seesaw is a simple machine called a lever.', puzzles: [
    p('Swings and Slides', 'SWING SLIDE SAND HILL ROPE BENCH CLIMB BALL', 'a slide'),
    p('Playground Games', 'TAG HIDE SEEK JUMP SKIP RACE CHASE KICK', 'a jump rope'),
    p('Recess Fun', 'CHALK KITE BIKE YOYO DOLL CARDS TOYS SNACK', 'a kite in the sky'),
    p('Good Friends', 'SHARE SMILE HUG LAUGH KIND TEAM PLAY HELP', 'two friends')] },
  { name: 'Pirates', level: 1, fact: 'The pirate flag with a skull and crossbones is called the Jolly Roger.', puzzles: [
    p('Pirate Ship', 'SHIP SAIL MAST DECK ANCHOR FLAG PLANK CREW WHEEL', 'a pirate ship'),
    p('Treasure Hunt', 'MAP GOLD COINS CHEST GEMS PEARL ISLAND SAND SHOVEL', 'a treasure chest'),
    p('Pirate Talk', 'AHOY MATEY PARROT HOOK PATCH SWORD BOOTS HAT SEA', 'a pirate parrot'),
    p('Sea and Sky', 'WAVE TIDE REEF SHARK CRAB SQUID STORM ISLE WIND', 'a big wave')] },
  { name: 'Rainforest', level: 1, fact: 'Rainforests are home to a huge share of the world\'s animals and plants.', puzzles: [
    p('Jungle Animals', 'JAGUAR TOUCAN SLOTH MONKEY FROG PARROT TAPIR ANT BAT', 'a sleepy sloth'),
    p('Jungle Plants', 'VINE FERN PALM MOSS ORCHID BAMBOO LEAF ROOT FLOWER', 'a giant leaf'),
    p('Rain and River', 'RAIN RIVER MIST MUD CANOE FOG DROPS FALLS DAMP', 'a canoe on a river'),
    p('High in the Trees', 'TREE NEST BRANCH TRUNK SHADE LEAVES SEED FRUIT HIGH', 'a nest in a tree')] },
  { name: 'Birds', level: 1, fact: 'Hummingbirds are the only birds that can fly backwards.', puzzles: [
    p('Backyard Birds', 'ROBIN WREN FINCH DOVE CROW JAY LARK SWIFT OWL', 'a robin'),
    p('Water Birds', 'DUCK SWAN GOOSE HERON CRANE EGRET PUFFIN LOON TERN', 'a swan'),
    p('Bird Parts', 'BEAK WING TAIL CLAW EGG NEST FEET BILL CREST', 'a bird egg'),
    p('Big Birds', 'EAGLE FALCON HAWK KIWI EMU RHEA STORK ROOK RAVEN', 'a flying eagle')] },
  { name: 'Magic and Fairy Tales', level: 1, fact: 'The Brothers Grimm wrote down fairy tales in Germany about 200 years ago.', puzzles: [
    p('Magic Things', 'WAND SPELL POTION CHARM HAT CAPE RING BOOK STAR', 'a magic wand'),
    p('Fairy Tale Friends', 'ELF FAIRY GIANT TROLL WITCH PRINCE QUEEN DWARF OGRE', 'a fairy with wings'),
    p('Enchanted Forest', 'OAK ELM PINE FERN GLADE PATH CAVE POND MOSS', 'a path in the woods'),
    p('Make a Wish', 'WISH GLOW DREAM STAR MOON SPARK MAGIC WONDER HOPE', 'a wish on a star')] },
  { name: 'Robots and Inventions', level: 2, fact: 'The word robot comes from a Czech word, robota, which means hard work.', puzzles: [
    p('Robot Parts', 'GEARS MOTOR SENSOR WIRE BATTERY CIRCUIT SCREW BOLT ARM CHIP', 'a robot'),
    p('Great Inventions', 'WHEEL PHONE CLOCK LAMP RADIO CAMERA PENCIL BULB TRAIN ROCKET', 'your own invention'),
    p('Maker Workshop', 'HAMMER NAILS SAW DRILL GLUE TAPE RULER PLANS TOOLS WOOD', 'a toolbox'),
    p('Computer Land', 'SCREEN MOUSE KEYS CODE PIXEL ROBOT PRINTER FILE GAME LOGIN', 'a computer')] },
  { name: 'Mountains and Rivers', level: 2, fact: 'Mount Everest is the highest mountain above sea level, about 29,000 feet tall.', puzzles: [
    p('High Peaks', 'PEAK CLIFF SUMMIT SLOPE SNOW ROCKS RIDGE VALLEY CLIMB GLACIER', 'a snowy peak'),
    p('River Journey', 'RIVER STREAM BANK DELTA CURRENT FLOW BRIDGE CANYON SPRING MOUTH', 'a bridge over a river'),
    p('Hiking Day', 'TRAIL BOOTS MAP LANTERN TENT CAMP CREEK SNACKS PEBBLE STICK', 'a hiking boot'),
    p('Mountain Animals', 'GOAT EAGLE MARMOT YAK LLAMA LYNX BEAR CONDOR ELK PIKA', 'a mountain goat')] },
  { name: 'Desert', level: 2, fact: 'A camel\'s hump stores fat, not water.', puzzles: [
    p('Desert Animals', 'CAMEL SNAKE LIZARD GECKO HAWK FOX COYOTE BADGER MOUSE SPIDER', 'a camel'),
    p('Desert Plants', 'CACTUS AGAVE YUCCA SAGE PALM DATES ALOE BRUSH SPINES BLOOM', 'a cactus in flower'),
    p('Hot and Dry', 'SAND DUNE SUN HEAT DRY OASIS WIND DUST MIRAGE CLOUD', 'a sand dune'),
    p('Desert Camp', 'TENT FIRE STARS NIGHT SHADE LAMP BLANKET ROPE WATER GUIDE', 'a camp under the stars')] },
];

// Six winter puzzles for the Holiday Activity Pack.
export const HOLIDAY_PUZZLES = [
  { name: 'Holiday', level: 0, fact: 'Evergreen trees keep their green needles all winter long.', puzzles: [
    p('Holiday Morning', 'TREE STAR GIFT BELL SNOW CAROL ELF CANDY', 'a gift with a bow')] },
  { name: 'Winter Animals', level: 0, fact: null, puzzles: [
    p('Winter Animals', 'SEAL ORCA HARE FOX OWL DEER MOOSE WOLF', 'a snowy owl')] },
  { name: 'Cozy Days', level: 1, fact: null, puzzles: [
    p('Cozy Winter Days', 'SCARF MITTEN BOOTS COCOA SOCKS HAT COAT FIRE SLED', 'a warm mug of cocoa')] },
  { name: 'Snow Day', level: 1, fact: 'Snow crystals grow with six sides, because of the way water freezes.', puzzles: [
    p('Snow Day Fun', 'SLED SKATE SNOW ICE IGLOO FORT SKI HILL FLAKE', 'a snow fort')] },
  { name: 'Treats', level: 1, fact: null, puzzles: [
    p('Holiday Treats', 'COOKIE CANDY CAKE PIE ICING MILK NUTS FUDGE MINT', 'a plate of cookies')] },
  { name: 'Lights', level: 2, fact: null, puzzles: [
    p('Winter Lights', 'LIGHTS CANDLE STAR GLOW SPARKLE LANTERN LAMP SHINE MOON BRIGHT', 'a glowing lantern')] },
];
