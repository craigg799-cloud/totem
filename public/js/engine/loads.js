// Weights: what to start with, and the weights that really exist on a rack. Everything is in kilos inside, whatever the screen shows.
import { LEVELS, lines, loadFor, oneRepMax } from "./strength.js";
import { lbToKg, kgToLb } from "../units.js";

const has = (ex, ...kit) => ex.equipment.some((e) => kit.includes(e));
// The lightest and the step for each kind of kit, in kilos or pounds.
function grid(ex, units) {
  const lb = units === "imperial";
  if (has(ex, "barbell")) return lb ? { min: 45, step: 5 } : { min: 20, step: 2.5 };
  if (has(ex, "ez_bar")) return lb ? { min: 20, step: 5 } : { min: 10, step: 2.5 };
  if (has(ex, "dumbbells") || !ex.equipment.length) return lb ? { min: 2.5, step: 5, small: 2.5, until: 20 } : { min: 1, step: 2, small: 1, until: 10 };       // pairs go up by 1 kg, then by 2
  return lb ? { min: 5, step: ex.stepKg >= 5 ? 10 : 5 } : { min: ex.stepKg || 2.5, step: ex.stepKg || 2.5 };
}
const inUnits = (kg, units) => (units === "imperial" ? kgToLb(kg) : kg), toKg = (x, units) => +(units === "imperial" ? lbToKg(x) : x).toFixed(2);
const snap = (x, g, up, near = 1e-6) => { const f = (v, s) => (up ? Math.ceil(v / s - 1e-6) : Math.floor(v / s + near)) * s; return Math.max(g.min, g.small && x <= g.until ? f(x, g.small) : g.small ? g.until + f(x - g.until, g.step) : f(x, g.step)); };
export const lightest = (ex, units) => toKg(grid(ex, units).min, units);
// The nearest real weight at or under this one. A move that starts at bodyweight can carry nothing at all.
export function roundDown(ex, kg, units) { if (ex.start?.bodyweight && inUnits(kg, units) < grid(ex, units).min) return 0; return toKg(snap(inUnits(kg, units), grid(ex, units), false, 0.05), units); }      // 9.97 counts as 10
export function stepUp(ex, kg, units, steps = 1) { const g = grid(ex, units); let x = inUnits(kg, units); for (let i = 0; i < steps; i++) x = x < g.min - 0.05 ? g.min : snap(x + 0.05, g, true); return toKg(x, units); }
export function stepDown(ex, kg, units, steps = 1) { const g = grid(ex, units); let x = inUnits(kg, units); for (let i = 0; i < steps; i++) { if (x <= g.min + 0.05) { x = ex.start?.bodyweight ? 0 : g.min; break; } x = snap(x - 0.05, g, false); } return toKg(x, units); }

// The best guess at someone's one-rep max on the main lift of a kind: what they've shown, or a careful share of the line for their level.
export function maxGuess(line, p) {
  if (p.maxes?.[line]) return p.maxes[line];
  const L = lines(line, p); return p.level === "Beginner" ? L[0] * 0.45 : L[LEVELS.indexOf(p.level) - 1] * 0.85;
}
// Lifts they typed in, as maxes. Only sets of ten or fewer are trusted.
export const typedMaxes = (lifts = {}) => Object.fromEntries(Object.entries({ squat: "squat", bench: "push", deadlift: "hinge" }).filter(([k]) => lifts[k]?.kg && lifts[k].reps <= 10).map(([k, line]) => [line, oneRepMax(lifts[k].kg, lifts[k].reps)]));

// The first weight on a lift nobody has tried yet. Three reps left in hand, and rounded down. For a beginner that's about a third of the Intermediate line.
export function firstLoad(ex, p, reps = 8) { if (!ex.start) return null; if (ex.start.bodyweight && !p.maxes?.[ex.start.line]) return 0; return roundDown(ex, loadFor(maxGuess(ex.start.line, p) * ex.start.rel, reps, 3), p.units); }
// An empty bar can be too heavy to start with. If so, the plan uses dumbbells until it isn't.
export const barIsFine = (ex, p, reps = 8) => !has(ex, "barbell", "ez_bar") || loadFor(maxGuess(ex.start.line, p) * ex.start.rel, Math.min(reps, 8), 2) >= lightest(ex, p.units) * 0.98;
