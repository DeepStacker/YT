// Traffic that drives like traffic: each lane is simulated with the Intelligent Driver Model (the standard car-following
// model in traffic research: every driver keeps a safe time gap to the car ahead, accelerates gently and brakes
// harder), so a slowdown makes a real queue that ripples backwards, nobody drives through anybody, and buses keep
// their length. The whole run is simulated once when the shot is built and looked up per frame, so frames stay pure
// functions of time and render in any order.
//
//   const sim = traffic(cars, { dur, ring: [-300, 300], limit: (car, u, t) => speed factor 0..1 })
//   const s = sim.at(i, t)   // { u (along the lane), v (m/s), brake (0..1), dist (m driven, for wheel spin) }
// A car is { lane (any key: cars sharing it follow each other), u0 (start position along its direction of travel),
// vmax (m/s), len (m) }. Positions wrap around the ring, so a lane is an endless loop (keep the wrap point off camera).

const A = 1.4, B = 2.6, GAP_T = 1.3, GAP_S = 2.2, DT = 1 / 30;   // comfortable acceleration and braking (m/s²), time gap (s), standstill gap (m)

export function traffic(cars, { dur, ring = [-300, 300], limit = () => 1, warm = 8 }) {
  const L = ring[1] - ring[0], wrap = (u) => ((((u - ring[0]) % L) + L) % L) + ring[0];
  const n = cars.length, steps = Math.ceil((dur + warm) / DT) + 2;
  const u = cars.map((c) => wrap(c.u0)), v = cars.map((c) => c.vmax * limit(c, c.u0, -warm)), dist = new Float64Array(n);
  const U = cars.map(() => new Float32Array(steps)), Vv = cars.map(() => new Float32Array(steps)), Br = cars.map(() => new Float32Array(steps)), D = cars.map(() => new Float32Array(steps));
  const lanes = {}; cars.forEach((c, i) => (lanes[c.lane] ??= []).push(i));
  for (let k = 0; k < steps; k++) {
    const t = k * DT - warm, acc = new Float64Array(n);
    for (const ids of Object.values(lanes)) {
      const order = [...ids].sort((a, b) => u[a] - u[b]);
      order.forEach((i, j) => {
        const lead = order[(j + 1) % order.length], v0 = Math.max(0.3, cars[i].vmax * limit(cars[i], u[i], t));
        let gap = Infinity, dv = 0;
        if (lead !== i) { gap = u[lead] - u[i]; if (gap <= 0) gap += L; gap -= (cars[lead].len + cars[i].len) / 2; dv = v[i] - v[lead]; }
        const want = GAP_S + Math.max(0, v[i] * GAP_T + (v[i] * dv) / (2 * Math.sqrt(A * B)));
        acc[i] = A * (1 - Math.pow(v[i] / v0, 4) - (gap === Infinity ? 0 : Math.pow(want / Math.max(gap, 0.1), 2)));
      });
    }
    for (let i = 0; i < n; i++) {
      U[i][k] = u[i]; Vv[i][k] = v[i]; D[i][k] = dist[i]; Br[i][k] = Math.min(1, Math.max(0, -acc[i] / 1.5));
      const nv = Math.max(0, v[i] + acc[i] * DT), step = (v[i] + nv) / 2 * DT; v[i] = nv; u[i] = wrap(u[i] + step); dist[i] += step;
    }
  }
  return {
    at(i, t) {
      const x = Math.min(steps - 1.001, Math.max(0, (t + warm) / DT)), k = Math.floor(x), f = x - k;
      let a = U[i][k], b = U[i][k + 1]; if (Math.abs(b - a) > L / 2) b += b < a ? L : -L;   // the step that wraps
      return { u: wrap(a + (b - a) * f), v: Vv[i][k] + (Vv[i][k + 1] - Vv[i][k]) * f, brake: Br[i][k] + (Br[i][k + 1] - Br[i][k]) * f, dist: D[i][k] + (D[i][k + 1] - D[i][k]) * f };
    },
  };
}
