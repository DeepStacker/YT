// Small helpers shared by this book's drawing files. Drawings live in a
// 200 x 200 box (see ../../../toolkit/draw.mjs); each has 4-6 steps, and the
// book shows the last step as the finished picture in bold.
// pal: cover colours only (m main, s second, a accent, g light, d dark).
export const T = (name, pal, ...steps) => ({ name, pal, steps });
export const W = (o = {}) => ({ w: 3.5, ...o }); // thinner detail line
export const mx = (x) => 200 - x;                  // mirror an x across the centre
export const mp = (pts) => pts.map(([x, y]) => [200 - x, y]);
