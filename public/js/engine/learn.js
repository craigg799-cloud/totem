// What the log has taught us about someone: how strong they've shown they are, and which moves they've tried.
import { exercise } from "../data/exercises.js";
import { addDays } from "../dates.js";
import { isCompound } from "./programmes.js";
import { eased, estimate, past } from "./progress.js";

const ids = (sessions) => new Set(sessions.flatMap((s) => s.sets.map((x) => x.exerciseId)));
export const tried = ids;

// The best on each kind of lift over the last eight weeks, as a max on the main lift of that kind. It sets the first weight on lifts nobody has tried yet,
// so it's trimmed by a tenth: being good at goblet squats doesn't carry over to the bar in full.
export function shownMaxes(sessions, day) {
  const lately = sessions.filter((s) => s.on >= addDays(day, -56) && !eased(s)), out = {};
  for (const id of ids(lately)) {
    const ex = exercise(id); if (!ex?.start || ex.start.bodyweight || ex.start.rel < 0.15 || !isCompound(ex)) continue;
    const best = Math.max(0, ...past(id, lately).map((x) => estimate(x, ex) || 0)); if (best) out[ex.start.line] = Math.max(out[ex.start.line] || 0, (best / ex.start.rel) * 0.9);
  }
  return out;
}

// Moves without a weight that were out of reach last time. They come back after three weeks.
export function tooHard(sessions, day) {
  const out = new Set();
  for (const id of ids(sessions)) { const ex = exercise(id); if (!ex || ex.start) continue; const last = past(id, sessions).at(-1); if (last && last.on > addDays(day, -21) && last.sets.every((s) => s.feel === "heavy") && Math.max(...last.sets.map((s) => s.reps || s.seconds || 0)) < (ex.dose?.[0] || 5)) out.add(id); }
  return out;
}
