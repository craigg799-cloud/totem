// Warming up to a heavy lift: a few light sets, built from the day's weight. House lines, for the coach to check.
import { exercise } from "../data/exercises.js";
import { usable } from "../library.js";
import { lightest, roundDown } from "./loads.js";
import { isCompound } from "./programmes.js";

const LEGS = ["squat", "hinge", "single_leg"], bar = (ex) => ex.equipment.some((e) => ["barbell", "ez_bar"].includes(e));
// Eight easy with the bar or something light, five at half, three at 70%, and a single at 85% before sets of five or fewer.
export function ramp(ex, kg, reps, p, { full = true } = {}) {
  if (!kg || !ex.start || ex.start.bodyweight || !isCompound(ex) || (!bar(ex) && kg < 8)) return [];
  const steps = full ? [[bar(ex) ? 0 : 0.4, 8], [0.5, 5], [0.7, 3], ...(reps <= 5 ? [[0.85, 1]] : [])] : [[0.6, 5]], out = [];
  for (const [share, n] of steps) { const w = share ? roundDown(ex, kg * share, p.units) : lightest(ex, p.units); if (w <= kg * 0.9 && w > (out.at(-1)?.kg || 0) && w >= lightest(ex, p.units)) out.push({ kg: w, reps: n }); }
  return out;
}
// The first lift of each half of the body gets the whole ramp. After that one feeler set is enough. Short sessions get one feeler, once.
// A first go needs none, because the first weight is a light guess anyway.
export function rampsFor(items, p, short) {
  const seen = new Set(); let any = false;
  return items.map((it) => { const half = LEGS.includes(it.ex.pattern) ? "legs" : "top", full = !seen.has(half) && !short, r = (short && any) || !it.target.goes ? [] : ramp(it.ex, it.target.kg, it.target.reps, p, { full }); if (r.length) { seen.add(half); any = true; } return r; });
}
// Two easy moves to start with, by what comes first and what isn't sore.
export function loosen(first, p) { const list = LEGS.includes(first?.pattern) ? ["leg-swing", "cat-cow", "bodyweight-squat"] : ["wall-angels", "cat-cow", "shoulder-dislocate"]; return list.map(exercise).filter((e) => e && e.id !== first?.id && usable(e, p)).slice(0, 2); }
