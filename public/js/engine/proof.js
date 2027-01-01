// What someone's already done, for the days they doubt it. Only good news, only from their own log, and only when it's true. No screens in here.
import { exercise } from "../data/exercises.js";

const clean = (sets) => sets.filter((s) => s.kind !== "warmup" && s.clean !== false);
// The lift that's come on most since its first day: heavier, or more reps at the same weight. Under a tenth doesn't count, because that can be one good day.
export function grown(sessions) {
  const first = {}, best = {}; for (const s of sessions) for (const x of clean(s.sets)) { const ex = exercise(x.exerciseId); if (!ex || x.seconds != null) continue; const kg = x.kg || 0, v = { kg, reps: x.reps || 0, on: s.on }, b = best[ex.id]; if (!first[ex.id] || (first[ex.id].on === s.on && kg > first[ex.id].kg)) first[ex.id] = v; if (!b || kg > b.kg || (kg === b.kg && v.reps > b.reps)) best[ex.id] = v; }
  return Object.keys(first).map((id) => { const a = first[id], b = best[id]; if (b.on === a.on) return null; const byWeight = a.kg > 0 && b.kg > a.kg, up = byWeight ? b.kg / a.kg : b.kg === a.kg && a.reps ? b.reps / a.reps : 0; return up >= 1.1 ? { ex: exercise(id), by: byWeight ? "kg" : "reps", from: byWeight ? a.kg : a.reps, to: byWeight ? b.kg : b.reps, up } : null; }).filter(Boolean).sort((a, b) => b.up - a.up)[0] || null;
}
// kept: weeks kept in all. start: the first tape and weight, from physique.js. Waist only counts as news for someone who isn't trying to gain.
export function proof({ sessions, kept = 0, start = null, waist = null, mode }) {
  const out = []; if (!sessions.length) return out; out.push({ id: "sessions", n: sessions.length }); const g = grown(sessions); if (g) out.push({ id: "lift", ...g }); if (kept >= 2) out.push({ id: "weeks", n: kept });
  if (mode !== "surplus" && start?.tape?.waist && waist && start.tape.waist - waist >= 1) out.push({ id: "waist", cm: start.tape.waist - waist }); return out;
}
