// A day laid out round when someone's up, when they train and when they sleep: three meals, something small before training, the last coffee and lights out.
// No screens in here. House lines, for the dietitian to check.
import { clockOf, mins } from "./sleep.js";
export const SOURCE = { kind: "content", ref: "TOTEM house lines: regular meals, 90 minutes between the last one and bed", checkedOn: "2027-01-01", reviewer: "dietitian", checkedBy: "" };

// Minutes. apart: between meals. before, after: how clear a session is kept of a big meal. bed: the last meal to lights out, at the least.
export const GAPS = { apart: 150, before: 75, after: 15, bed: 90, hungry: 210 };
const STEP = 15, snap = (n, how = Math.round) => how(n / STEP) * STEP;

// up, lights: "06:30". train: when they'd like to start, or null on a day off. minutes: how long it takes. Gives back a list in order, each { id, at, title }, or null for a day too short to lay out.
export function dayTimes({ up, lights, down, coffee = null, train = null, minutes = 45 }) {
  const U = mins(up), after = (t) => { const n = mins(t); return n < U ? n + 1440 : n; }, L = after(lights); let T = null, end = null;
  if (train) { T = Math.max(snap(U + 30, Math.ceil), Math.min(mins(train), snap(L - 90 - minutes, Math.floor))); end = T + minutes; }
  const clear = (m) => T == null || m <= T - GAPS.before || m >= end + GAPS.after, first = snap(U + 45), last = snap(L - 195);
  const cost = (b, l, d) => { const next = [b, l, d].find((m) => m >= end); return Math.abs(b - first) + Math.abs(d - last) * 0.6 + Math.abs(l - (b + d) / 2) * 0.5 + (T == null ? 0 : next ? Math.max(0, next - end - 90) * 0.5 : 60); };
  const fit = (apart) => {                                                          // every quarter of an hour the three meals could go, and the best of them
    let best = null; for (let b = snap(U + 30, Math.ceil); b <= U + 240; b += STEP) { if (!clear(b)) continue;
      for (let d = snap(L - GAPS.bed, Math.floor); d >= L - 330 && d - b >= 2 * apart; d -= STEP) { if (!clear(d)) continue;
        for (let l = b + apart; l <= d - apart; l += STEP) { if (!clear(l)) continue; const c = cost(b, l, d); if (!best || c < best.c) best = { c, b, l, d }; } } }
    return best;
  };
  const best = fit(GAPS.apart) || fit(120) || fit(90) || fit(60); if (!best) return null;                        // a short day, before a very early start, squeezes the meals together
  const { b, l, d } = best, out = [[b, "breakfast", "Breakfast"], [l, "lunch", "Lunch"], [d, "dinner", "Dinner"], [L, "lights", "Lights out"]], ate = T == null ? null : [b, l, d].filter((m) => m < T).at(-1);
  if (T != null) { out.push([T, "train", "Training"]); if (ate && T - ate > GAPS.hungry) out.push([T - GAPS.before, "before", "Something small"]); }
  const gap = snap((l + d) / 2); if (d - l > 300 && clear(gap) && !out.some((x) => x[1] === "before" && x[0] > l && x[0] < d)) out.push([gap, "snack", "Snack, if you're hungry"]);
  if (coffee && after(coffee) < L) out.push([after(coffee), "coffee", "Last tea or coffee"]); if (down) out.push([after(down), "down", "Phone down"]);
  return out.sort((x, y) => x[0] - y[0]).map(([n, id, title]) => ({ id, at: clockOf(n), n, title }));
}
