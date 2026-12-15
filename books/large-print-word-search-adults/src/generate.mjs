// Builds all 100 puzzles deterministically (seeded by book seed + puzzle number)
// and runs the safety/uniqueness checks. Imported by build, cover and verify.
import { LEVELS, THEMES, ALLOWED, levelFor } from './puzzles.mjs';
import { BOOK } from './book.mjs';
import { generatePuzzle, checkPuzzle, validWord, hash } from '../../toolkit/wordsearch.mjs';

export function buildAll() {
  const out = [], problems = [];
  THEMES.forEach((theme, ti) => {
    // The fact goes on the theme's smallest grid (first on ties): a 15 x 15 page has no room for it.
    const sizes = theme.puzzles.map((pz) => levelFor(pz.words.length)?.n ?? 99);
    const factIndex = sizes.indexOf(Math.min(...sizes));
    theme.puzzles.forEach((pz, pi) => {
      const num = out.length + 1;
      const title = `#${num} ${pz.title}`;
      const level = levelFor(pz.words.length);
      if (!level) { problems.push(`${title}: ${pz.words.length} words, need 15-20`); return; }
      if (new Set(pz.words).size !== pz.words.length) problems.push(`${title}: duplicate word`);
      for (const w of pz.words) problems.push(...validWord(w, level, { allowed: ALLOWED }).map((m) => `${title}: ${m}`));
      let g;
      try { g = generatePuzzle(pz.words, level.n, level.dirs, hash(BOOK.seed + ':' + num), { allowed: ALLOWED, attempts: 5000 }); } catch (e) { problems.push(`${title}: ${e.message}`); return; }
      problems.push(...checkPuzzle(g, level, title, { allowed: ALLOWED }));
      out.push({ num, title: pz.title, theme: theme.name, themeIndex: ti, levelName: level.name, hint: level.hint, cell: level.cell,
        words: [...pz.words].sort(), fact: pi === factIndex ? theme.fact : null, n: level.n, grid: g.grid, placed: g.placed });
    });
  });
  return { puzzles: out, problems };
}
