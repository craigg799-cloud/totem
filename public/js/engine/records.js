// Personal bests. One only counts when it was clean and full range, and for weights when it was ten reps or fewer.
import { exercise } from "../data/exercises.js";
import { oneRepMax, loadFor, LEVELS } from "./strength.js";
import { roundDown, stepUp } from "./loads.js";
import { isCompound } from "./programmes.js";

const loaded = (ex) => !!ex?.start && !ex.start.bodyweight;
// A set's worth: an estimated max for weights, then added weight and reps for bodyweight moves, or seconds for a hold. null if it can't count.
function worth(s, ex) {
  if (s.kind === "warmup" || s.clean === false || s.fullRange === false || (isCompound(ex) && s.clean !== true)) return null;
  if (loaded(ex) && ex.type !== "time") return s.kg > 0 && s.reps > 0 && s.reps <= 10 ? oneRepMax(s.kg, s.reps) : null;      // what they did, not what they had left
  return (s.kg || 0) * 1000 + (s.reps ?? s.seconds ?? 0) || null;
}
export function bestOf(id, sessions) {
  const ex = exercise(id); let top = null; if (!ex) return null;
  for (const x of sessions) for (const s of x.sets) if (s.exerciseId === id) { const w = worth(s, ex); if (w != null && (!top || w > top.worth + 1e-9)) top = { id, worth: w, kg: s.kg, reps: s.reps, seconds: s.seconds, on: x.on }; }
  return top;
}
// The bests in one session, against everything before it. The first go at a lift is a first number, not a best. Small lifts aren't counted: they'd go off every week.
export function newBests(session, before) {
  const out = [];
  for (const id of new Set(session.sets.map((s) => s.exerciseId))) { const ex = exercise(id); if (!ex || (loaded(ex) && !isCompound(ex)) || ex.pattern === "mobility") continue; const now = bestOf(id, [session]), was = bestOf(id, before); if (now && was && now.worth > was.worth * 1.001) out.push({ ex, now, was }); }
  return out;
}

// On a good day, one shot at a best on the big lift, after the planned sets. Never on an easy week, never for anyone told to keep reps in hand, and no singles.
const TEST = { Beginner: 6, Intermediate: 4, Advanced: 3, Elite: 3 };
export function attempt(ex, p, sessions, rules) {
  if (!loaded(ex) || ex.type !== "load" || ex.pattern === "single_leg" || !isCompound(ex) || rules.minRir || rules.gentle || p.flags?.length || (p.level === "Beginner" && sessions.length < 12)) return null;
  const best = bestOf(ex.id, sessions), goes = sessions.filter((s) => s.sets.some((x) => x.exerciseId === ex.id)).length; if (!best || goes < 4) return null;
  const reps = Math.max(rules.minReps, TEST[p.level] ?? TEST[LEVELS[0]]); let kg = roundDown(ex, loadFor(best.worth, reps), p.units); while (oneRepMax(kg, reps) <= best.worth * 1.001) kg = stepUp(ex, kg, p.units);
  return oneRepMax(kg, reps) <= best.worth * 1.1 ? { kg, reps } : null;
}
