// Builds all 80 puzzles deterministically (seeded by book seed + puzzle number)
// and runs the safety/uniqueness checks. Imported by build, cover and verify.
import { LEVELS, THEMES } from './puzzles.mjs';
import { BOOK } from './book.mjs';
import { generatePuzzle, checkPuzzle, validWord, hash } from '../../toolkit/wordsearch.mjs';

export function buildAll() {
  const out = [], problems = [];
  THEMES.forEach((theme, ti) => {
    const li = Math.floor(ti / 4), level = LEVELS[li];
    theme.puzzles.forEach((pz, pi) => {
      const num = out.length + 1;
      const title = `#${num} ${pz.title}`;
      if (pz.words.length !== level.count) problems.push(`${title}: ${pz.words.length} words, level ${li + 1} needs ${level.count}`);
      if (new Set(pz.words).size !== pz.words.length) problems.push(`${title}: duplicate word`);
      for (const w of pz.words) problems.push(...validWord(w, level).map((m) => `${title}: ${m}`));
      let g;
      try { g = generatePuzzle(pz.words, level.n, level.dirs, hash(BOOK.seed + ':' + num)); } catch (e) { problems.push(`${title}: ${e.message}`); return; }
      problems.push(...checkPuzzle(g, level, title));
      out.push({ num, title: pz.title, theme: theme.name, themeIndex: ti, level: li + 1, levelDef: level, words: [...pz.words].sort(),
        draw: pz.draw, fact: pi === 0 ? theme.fact : null, n: level.n, grid: g.grid, placed: g.placed, hint: level.hint });
    });
  });
  return { puzzles: out, problems };
}
