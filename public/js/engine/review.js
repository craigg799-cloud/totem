// The weekly look back: what went up, how the week went, and what that means for the next one. No screens in here.
import { exercise } from "../data/exercises.js";
import { addDays, daysBetween, mondayOf, weekday } from "../dates.js";
import { isCompound } from "./programmes.js";
import { estimate, past } from "./progress.js";
import { onShift } from "./timeoff.js";

// The day this week's check-in lands on: the day they picked, or on a rota the first day off after it. Before that day comes, it's still last week's.
export function dueDay(week, day) {
  const back = (weekday(day) - week.checkInDay + 7) % 7;
  for (let k = 0; k < 3; k++) { const picked = addDays(day, -back - 7 * k), off = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(picked, i)).find((d) => !onShift(week, d)), d = off || picked; if (d <= day) return d; }
  return null;
}
// Waits until there's a week to talk about, and something in the log. Once done, it's gone until next week.
export function isDue({ week, startedOn, sessions, checkIns, day }) {
  const due = dueDay(week, day); if (!due || !sessions.length || daysBetween(startedOn, due) < 5 || daysBetween(due, day) > 5) return null;
  return checkIns.some((c) => c.weekOf >= due) ? null : due;
}

// Each lift this week against the best before it. Weights that went up first, then reps.
export function weekLifts(sessions, from, to) {
  const week = sessions.filter((s) => s.on >= from && s.on <= to), before = sessions.filter((s) => s.on < from), out = [];
  for (const id of new Set(week.flatMap((s) => s.sets.filter((x) => x.kind !== "warmup").map((x) => x.exerciseId)))) {
    const ex = exercise(id), top = (list) => { const sets = past(id, list).flatMap((x) => x.sets); if (!sets.length) return null; const kg = Math.max(...sets.map((s) => s.kg || 0)), at = sets.filter((s) => (s.kg || 0) === kg); return { kg, n: Math.max(...at.map((s) => s.reps ?? s.seconds ?? 0)), max: Math.max(0, ...past(id, list).map((x) => estimate(x, ex) || 0)) }; }; if (!ex) continue;
    const now = top(week), was = top(before); if (!was) { out.push({ id, ex, now, kind: "new" }); continue; }
    out.push({ id, ex, now, was, kind: now.kg > was.kg + 0.1 ? "weight" : now.kg >= was.kg - 0.1 && now.n > was.n ? "reps" : "held" });
  }
  const rank = { weight: 0, reps: 1, new: 2, held: 3 }; return out.sort((a, b) => rank[a.kind] - rank[b.kind] || isCompound(b.ex) - isCompound(a.ex));
}
export const reviewWindow = (due) => (weekday(due) === 0 ? { from: mondayOf(due), to: due } : { from: addDays(due, -6), to: due });
