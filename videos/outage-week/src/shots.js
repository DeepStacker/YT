// Why Everything Went Down This Week: a scripted video. Every shot comes from the "scene" specs in script.json
// (scene types and options: the engine's src/core/scripted.js).
import { buildScripted } from './core/scripted.js';

export const buildShots = (script) => buildScripted(script);
