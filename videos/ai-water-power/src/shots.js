// Why AI Uses So Much Water and Power: a scripted video. Every shot comes from the "scene" specs in script.json
// (scene types and options: the engine's src/core/scripted.js; site, racks, drops and bars were first made here).
import { buildScripted } from './core/scripted.js';

export const buildShots = (script) => buildScripted(script);
