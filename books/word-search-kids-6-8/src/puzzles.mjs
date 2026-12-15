// The book's content: 5 levels, 20 themes, 80 puzzles. All word lists, titles,
// fun facts and drawing prompts are hand-written for this book. Words are
// common, 3-8 letters, no names or brands. The generator (toolkit/wordsearch.mjs)
// does the layout; build.mjs refuses any word outside its level's limits.

// grid size, directions, word-length limits, words per puzzle
export const LEVELS = [
  { n: 10, dirs: 'hv', min: 3, max: 5, count: 8, hint: 'Words go across and down.' },
  { n: 11, dirs: 'hv', min: 3, max: 6, count: 9, hint: 'Words go across and down.' },
  { n: 12, dirs: 'hvd', min: 3, max: 7, count: 10, hint: 'Words go across, down and slanted.' },
  { n: 12, dirs: 'hvd', min: 3, max: 8, count: 12, hint: 'Words go across, down and slanted.' },
  { n: 13, dirs: 'all', min: 3, max: 8, count: 12, hint: 'Words can go any way, even backwards!' },
];

const p = (title, words, draw) => ({ title, words: words.split(' '), draw });

// 4 themes per level; each theme has 4 puzzles and one fun fact (shown on its first puzzle).
export const THEMES = [
  // ---- Level 1: 10 x 10, across and down ----
  { name: 'Farm', fact: 'A group of sheep is called a flock, and a baby sheep is called a lamb.', puzzles: [
    p('Barnyard Friends', 'COW PIG HEN DUCK GOAT GEESE HORSE BARN', 'a cow'),
    p('Farm Food', 'CORN EGG MILK BEAN PEA OAT RICE HONEY', 'an ear of corn'),
    p('Farm Work', 'FARM FIELD SEED CROP FENCE MUD ROW PLOW', 'a big red barn'),
    p('Baby Animals', 'CALF LAMB CHICK FOAL PUP CUB JOEY FAWN', 'a baby chick')] },
  { name: 'Pets', fact: 'Cats sleep for about 12 to 16 hours every day.', puzzles: [
    p('Pet Pals', 'DOG CAT FISH BIRD MOUSE FROG PONY LEASH', 'your dream pet'),
    p('Pet Care', 'BOWL BED BRUSH TOY BALL TREAT WALK CAGE', 'a pet bowl'),
    p('Puppy Time', 'PUPPY BARK PAW TAIL FUR BONE FETCH SIT', 'a happy puppy'),
    p('Kitten Time', 'CAT PURR YARN MEOW NAP CLAW MILK TAIL', 'a cat with a ball of yarn')] },
  { name: 'Colors and Shapes', fact: 'A rainbow is really a full circle. From the ground you only see the top half.', puzzles: [
    p('Rainbow Colors', 'RED BLUE PINK GREEN GOLD GRAY WHITE TAN', 'a rainbow'),
    p('Shape Search', 'OVAL STAR HEART RING CONE CUBE LINE DOT', 'a big star'),
    p('Paint Box', 'PAINT BRUSH INK CHALK CLAY GLUE PAPER PEN', 'a paint brush'),
    p('Big and Small', 'BIG TINY TALL SHORT LONG WIDE THIN ROUND', 'a tall giraffe')] },
  { name: 'Yummy Food', fact: 'A strawberry wears about 200 tiny seeds on its outside.', puzzles: [
    p('Fruit Salad', 'APPLE LIME PEAR PLUM LEMON MANGO PEACH KIWI', 'an apple'),
    p('Veggie Patch', 'ONION BEET BEAN YAM CORN KALE LEEK PEA', 'an onion'),
    p('Snack Time', 'PIZZA TOAST CAKE PIE JAM NUTS SOUP RICE', 'a slice of pizza'),
    p('Breakfast', 'EGG TOAST MILK JUICE OATS HONEY BREAD JAM', 'your favorite breakfast')] },

  // ---- Level 2: 11 x 11, across and down ----
  { name: 'Ocean', fact: 'The blue whale is the biggest animal that has ever lived on Earth.', puzzles: [
    p('Sea Animals', 'WHALE CRAB SEAL OTTER SQUID TURTLE FISH CLAM EEL', 'a whale'),
    p('Beach Day', 'SAND WAVE SUN SURF TOWEL BUCKET SPADE BEACH TIDE', 'a sandcastle'),
    p('Under the Sea', 'CORAL REEF KELP PEARL ANCHOR BUBBLE DIVER SHIP FINS', 'a coral reef'),
    p('Ocean Life', 'SHRIMP WALRUS ORCA MANTA PUFFIN TUNA COD RAY SPONGE', 'a walrus with big tusks')] },
  { name: 'Space', fact: 'Space is totally silent, because there is no air for sound to travel through.', puzzles: [
    p('Out in Space', 'PLANET MOON SUN STAR COMET ORBIT GALAXY ROCKET SPACE', 'a planet with rings'),
    p('Astronaut Gear', 'SUIT HELMET FLOAT LAUNCH CREW ROVER MOON GLOVE VISOR', 'an astronaut'),
    p('Night Sky', 'STAR MOON COMET METEOR NIGHT CRATER GLOW SKY DUST', 'a shooting star'),
    p('Rocket Time', 'ROCKET FUEL BLAST FLAME ENGINE TOWER COUNT SMOKE FLY', 'a rocket blasting off')] },
  { name: 'Weather', fact: 'Lightning can be hotter than the surface of the Sun.', puzzles: [
    p('Sunny Day', 'SUN WARM HOT SHADE KITE BREEZE SKY HAT SHORTS', 'a sun with sunglasses'),
    p('Rainy Day', 'RAIN PUDDLE BOOTS DROP WET COAT CLOUD SPLASH STORM', 'an umbrella'),
    p('Snow and Ice', 'SNOW ICE FROST SLED SKI SCARF GLOVES COLD WINTER', 'a snowman'),
    p('Wind and Sky', 'WIND CLOUD FOG MIST HAIL SKY GUST STORM FLOAT', 'a windy day')] },
  { name: 'Garden', fact: 'Young sunflowers turn their faces to follow the Sun across the sky.', puzzles: [
    p('In the Garden', 'FLOWER SEED SOIL ROOT STEM LEAF PETAL BUD WORM', 'a flower'),
    p('Garden Helpers', 'BEE WORM RAIN SUN SPADE WATER HOSE SHED RAKE', 'a watering can'),
    p('Grow a Tree', 'TREE ACORN OAK BARK BRANCH TRUNK NEST LEAF FRUIT', 'a tree with a nest'),
    p('Flowers and Herbs', 'ROSE TULIP DAISY LILY CACTUS IVY MINT BASIL HERB', 'a tulip')] },

  // ---- Level 3: 12 x 12, with slanted words ----
  { name: 'Bugs', fact: 'A butterfly tastes with its feet.', puzzles: [
    p('Backyard Bugs', 'ANT BEE FLY MOTH BEETLE SPIDER LADYBUG CRICKET WORM SNAIL', 'a ladybug'),
    p('Flying Insects', 'BEE MOTH WASP HORNET GNAT FIREFLY WINGS HONEY HIVE BUZZ', 'a glowing firefly'),
    p('Bug Homes', 'NEST HIVE WEB ANTHILL BURROW LOG LEAF POND COMB MOUND', 'a bug house'),
    p('Butterfly Life', 'EGG LARVA COCOON WINGS NECTAR FLOWER GROW HATCH LEAF FLUTTER', 'a butterfly')] },
  { name: 'Dinosaurs', fact: 'Birds are living relatives of dinosaurs, and some dinosaurs had feathers.', puzzles: [
    p('Dino Days', 'FOSSIL BONES TAIL ROAR NEST EGG HORN CLAW TEETH SKULL', 'a dinosaur'),
    p('Dino Diet', 'FERN PLANT LEAVES TREE EAT BITE NECK TALL SWAMP MUNCH', 'a long-neck dinosaur'),
    p('Dino Look', 'SPIKE HORN PLATE SCALES CREST FRILL HUGE TAIL CLAWS BEAK', 'a dinosaur with spikes'),
    p('Digging Up Bones', 'DIG FOSSIL BRUSH ROCK SAND MUSEUM DUST BONES MAP SCIENCE', 'a fossil')] },
  { name: 'School', fact: 'The word school comes from an old Greek word that meant free time.', puzzles: [
    p('School Day', 'DESK BOOK BELL TEACHER PENCIL LUNCH RECESS CHALK BAG MATH', 'a school bag'),
    p('Art Class', 'PAINT BRUSH CRAYON GLUE PAPER CLAY SCISSOR COLOR MARKER STICKER', 'a box of crayons'),
    p('Math Fun', 'ADD PLUS COUNT NUMBER MINUS ZERO TEN SHAPE TOTAL EVEN', 'a big plus sign'),
    p('Story Time', 'STORY BOOK READ PAGE WORD LETTER AUTHOR POEM LIBRARY COVER', 'your favorite book')] },
  { name: 'Sports', fact: 'The first Olympic Games were held in ancient Greece, a very long time ago.', puzzles: [
    p('Ball Games', 'BALL SOCCER RUGBY GOLF HOCKEY NET GOAL TEAM BAT SCORE', 'a soccer ball'),
    p('Winter Sports', 'SKI SLED SKATE SNOW HELMET SLOPE BOARD COCOA SCARF TEAM', 'ice skates'),
    p('Water Sports', 'SWIM DIVE SURF ROW SAIL KAYAK FLOAT RACE SPLASH GOGGLES', 'a surfboard'),
    p('Run and Jump', 'RUN JUMP THROW RACE HURDLE RELAY MEDAL TRACK CHEER WINNER', 'a gold medal')] },

  // ---- Level 4: 12 x 12, 12 words, with slanted words ----
  { name: 'Jobs', fact: 'Astronauts can grow up to 2 inches taller in space, because nothing squashes their spine.', puzzles: [
    p('Helpers in Town', 'DOCTOR NURSE TEACHER BAKER FARMER DENTIST PILOT DRIVER BUILDER ARTIST CHEF VET', 'yourself in your dream job'),
    p('Community Jobs', 'POLICE RANGER CLERK BARBER TAILOR PLUMBER MECHANIC ENGINEER SINGER PAINTER MAYOR JUDGE', 'a tool box'),
    p('Tools of the Trade', 'HAMMER SAW DRILL WRENCH LADDER BRUSH APRON HELMET RULER SHOVEL TOOLBOX NAILS', 'a hammer'),
    p('Dream Jobs', 'PILOT DIVER INVENTOR DESIGNER WRITER ACTOR DANCER COACH EXPLORER CAPTAIN MUSICIAN FARMER', 'a robot you would invent')] },
  { name: 'Things That Go', fact: 'The first airplane flight, in 1903, lasted only 12 seconds.', puzzles: [
    p('Wheels and Wings', 'CAR BUS TRUCK TRAIN PLANE BIKE BOAT SHIP TAXI SCOOTER DIGGER WAGON', 'a train'),
    p('Road Trip', 'ROAD MAP TIRE WHEEL SIGN BRIDGE TUNNEL HIGHWAY GARAGE ENGINE SEATBELT LANE', 'a road sign'),
    p('Up in the Air', 'PLANE JET KITE BALLOON ROCKET GLIDER WINGS PILOT CLOUD AIRPORT RUNWAY CABIN', 'an airplane'),
    p('On the Water', 'BOAT SHIP SAIL ANCHOR CANOE KAYAK FERRY RAFT PADDLE HARBOR CAPTAIN WAVES', 'a sailboat')] },
  { name: 'My Body', fact: 'Your heart beats about 100,000 times every single day.', puzzles: [
    p('Head to Toe', 'HEAD EYES NOSE MOUTH EARS HAIR NECK ELBOW KNEE TOES FINGER SHOULDER', 'a smiling face'),
    p('Five Senses', 'SEE HEAR SMELL TASTE TOUCH SIGHT SOUND TONGUE SKIN LISTEN FEEL BRAIN', 'an eye and an ear'),
    p('Inside You', 'BRAIN HEART LUNGS BONES MUSCLE NERVES STOMACH SKULL RIBS SPINE LIVER KIDNEY', 'a heart'),
    p('Healthy Habits', 'SNORE WASH BRUSH TEETH WATER FRUIT EXERCISE REST SMILE HEALTHY STRETCH NAP', 'a toothbrush')] },
  { name: 'Music and Art', fact: 'A piano has 88 keys: 52 white ones and 36 black ones.', puzzles: [
    p('Instruments', 'DRUM PIANO GUITAR VIOLIN FLUTE TRUMPET HARP BELL CELLO BANJO TRIANGLE CYMBAL', 'a drum'),
    p('Make Music', 'SING SONG BEAT TUNE RHYTHM BAND CHOIR LOUD SOFT NOTE DANCE CLAP', 'music notes'),
    p('Paint and Draw', 'CANVAS PAINT BRUSH SKETCH PENCIL MARKER CRAYON PALETTE EASEL COLOR DRAW ERASER', 'an easel with a painting'),
    p('Show Time', 'STAGE DANCE SPIN JUMP TWIRL BALLET CURTAIN STAR LIGHTS COSTUME PUPPET CIRCUS', 'a puppet')] },

  // ---- Level 5: 13 x 13, words can go backwards ----
  { name: 'Zoo and Jungle', fact: 'A group of giraffes is called a tower.', puzzles: [
    p('Jungle Giants', 'ELEPHANT GIRAFFE MONKEY PARROT TIGER ZEBRA HIPPO LION PANDA GORILLA KOALA KANGAROO', 'an elephant'),
    p('Zoo Day', 'PENGUIN FLAMINGO OTTER CAMEL MEERKAT LEMUR TOUCAN OSTRICH TURTLE SEAL LEOPARD PARROT', 'a penguin'),
    p('Rain Forest', 'JUNGLE VINE FROG RIVER CANOPY JAGUAR SLOTH ORCHID BAMBOO LEAF MOSS RAIN', 'a sloth hanging in a tree'),
    p('Safari', 'SAVANNA RHINO BUFFALO GAZELLE ANTELOPE SAFARI DUST ACACIA HERD SUNSET TRAIL EAGLE', 'a safari jeep')] },
  { name: 'Camping and Nature', fact: 'An owl can turn its head about three quarters of the way around.', puzzles: [
    p('Camp Out', 'TENT CAMPFIRE LANTERN BACKPACK CAMERA HIKE TRAIL MAP BOOTS CANTEEN STARS BLANKET', 'a tent under the stars'),
    p('Forest Friends', 'SQUIRREL RABBIT DEER FOX OWL BEAR MOOSE BEAVER RACCOON HEDGEHOG BADGER ACORN', 'an owl'),
    p('Land and Water', 'MOUNTAIN VALLEY RIVER LAKE CLIFF CAVE PEAK STREAM ISLAND CANYON HILL FOREST', 'a mountain'),
    p('Rocks and Gems', 'ROCK CRYSTAL VOLCANO EARTH SAND CLAY STONE PEBBLE MINERAL FOSSIL DIAMOND GEM', 'a shiny gem')] },
  { name: 'Home Sweet Home', fact: 'Josephine Cochrane built the first dishwasher that really worked, in 1886, because she was tired of broken dishes.', puzzles: [
    p('In the Kitchen', 'LADLE FORK KNIFE PLATE CUP BOWL OVEN FRIDGE TOASTER KETTLE APRON SINK', 'a toaster'),
    p('Rooms and Parts', 'BEDROOM KITCHEN GARAGE ATTIC STAIRS WINDOW DOOR ROOF CHIMNEY GARDEN HALLWAY BATHROOM', 'a house'),
    p('Cozy Home', 'SOFA PILLOW BLANKET LAMP RUG CLOCK CANDLE CURTAIN MIRROR PICTURE SHELF TABLE', 'a lamp'),
    p('Chore Time', 'BROOM MOP SOAP SPONGE BUCKET TOWEL BASKET IRON SHIRT SOCKS HANGER LAUNDRY', 'a sock')] },
  { name: 'Seasons and Parties', fact: 'Earth has seasons because it is tilted as it travels around the Sun.', puzzles: [
    p('Four Seasons', 'SPRING SUMMER AUTUMN WINTER BLOSSOM HARVEST SUNSHINE PUMPKIN SNOWMAN PICNIC BREEZE SEASON', 'a tree in your favorite season'),
    p('Birthday Party', 'CAKE CANDLE BALLOON GIFT PARTY SMILE GAMES MUSIC CONFETTI CARD WISH BANNER', 'a birthday cake'),
    p('Fun Day Out', 'PARK SWING SLIDE PICNIC KITE CARNIVAL POPCORN LEMONADE FRISBEE BUBBLES SPLASH BIKE', 'a swing'),
    p('Cozy Night', 'PAJAMAS BEDTIME PILLOW TEDDY DREAM LULLABY COCOA MOON WARM STARS NIGHT COZY', 'a teddy bear')] },
];
