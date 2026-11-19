// One Sentence Can Break Your Company's AI: a scripted video. Every shot comes from the "scene" specs in script.json
// (scene types and options: the engine's src/core/scripted.js). A picture the library lacks goes here as
// SCENES.name = (p, c) => { ... } and moves into the library once a second video needs it.
import { buildScripted } from './core/scripted.js';

export const buildShots = (script) => buildScripted(script);
