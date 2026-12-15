// Dark File 06 (Railway stolen AI keys): a scripted Short in a dark bold look. Every shot comes from the "scene" specs in script.json
// (scene types and options: the engine's src/core/scripted.js).
import { buildScripted } from './core/scripted.js';
import './core/money.js';   // the illustrated money scenes (pump, split, swipe, shrink, store, loop, gate, hotdog, chart, grid100, card3d)

export const buildShots = (script) => buildScripted(script);
