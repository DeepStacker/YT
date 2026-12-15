// All 300 drawings, grouped into themes in book order. Each theme's size is a
// multiple of 3 so a lesson page never mixes themes.
import { ANIMALS } from './animals.mjs';
import { SEA } from './sea.mjs';
import { BUGS } from './bugs.mjs';
import { DINOS } from './dinos.mjs';
import { FOOD } from './food.mjs';
import { SWEETS } from './sweets.mjs';
import { DRINKS } from './drinks.mjs';
import { PLANTS } from './plants.mjs';
import { WEATHER } from './weather.mjs';
import { SPACE } from './space.mjs';
import { VEHICLES } from './vehicles.mjs';
import { HOME } from './home.mjs';
import { TOYS } from './toys.mjs';
import { FANTASY } from './fantasy.mjs';
import { PARTY, BUILDINGS } from './party.mjs';

export const THEMES = [
  { title: 'Cute Animals', list: ANIMALS },
  { title: 'Under the Sea', list: SEA },
  { title: 'Little Bugs', list: BUGS },
  { title: 'Dinosaurs', list: DINOS },
  { title: 'Yummy Food', list: FOOD },
  { title: 'Sweet Treats', list: SWEETS },
  { title: 'Drinks', list: DRINKS },
  { title: 'Plants and Flowers', list: PLANTS },
  { title: 'Weather and Nature', list: WEATHER },
  { title: 'Outer Space', list: SPACE },
  { title: 'Things That Go', list: VEHICLES },
  { title: 'School and Home', list: HOME },
  { title: 'Toys and Games', list: TOYS },
  { title: 'Magic and Fantasy', list: FANTASY },
  { title: 'Gifts and Party', list: PARTY },
  { title: 'Buildings', list: BUILDINGS },
];

export const ALL = THEMES.flatMap((t) => t.list);
