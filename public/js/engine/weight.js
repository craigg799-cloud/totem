// The weekly weight check. Daily weight is noisy, so only the seven-day average counts, and one odd week changes nothing. House lines, for the dietitian to check.
import { addDays, daysBetween } from "../dates.js";
import { SAFETY } from "../safety.js";
import { near, numbers, PCT, targets } from "./numbers.js";

export const TOP_GAIN = { Beginner: 0.5, Intermediate: 0.3, Advanced: 0.2, Elite: 0.15 }, WEIGH_INS = 3, RESUM_KG = 2, BREAK_AFTER = 12;     // % a week, weigh-ins for a fair average, kg before the sums are redone, weeks in a deficit before a break is offered
// Seven-day averages, newest first: [0] is the week ending on this day, [1] the week before, and so on.
export function averages(measurements, day, weeks = 14) {
  return Array.from({ length: weeks }, (_, w) => { const to = addDays(day, -7 * w), from = addDays(to, -6), l = measurements.filter((m) => m.weightKg && m.on >= from && m.on <= to).map((m) => m.weightKg); return { kg: l.length ? l.reduce((a, b) => a + b, 0) / l.length : null, n: l.length, to }; });
}
const waistAt = (measurements, from, to) => measurements.filter((m) => m.tapeCm?.waist && m.on >= from && m.on <= to).at(-1)?.tapeCm.waist ?? null;

// One week's decision. by: what to change a day, in kcal. flag: what was out of line, so the same thing next week counts as twice.
export function energyCheck(s) {
  const gain = s.mode === "surplus", back = s.cycle || (gain && s.level !== "Beginner") ? 4 : 2, now = s.avg[0], then = s.avg[back]; let trend = null;      // weeks between the two averages being compared
  const keep = (why, flag = null, o = {}) => ({ by: 0, trend, why, flag, ...o }), move = (by, why, o = {}) => { const to = Math.max(s.floor, s.kcal + by); return { by: to - s.kcal, trend, why, flag: null, ...o }; };
  const twice = (flag, by, why) => (s.lastFlag === flag ? move(by, why, { ask: by < 0 }) : keep("One check out of line. Watching, not changing.", flag)), step = (gap) => Math.min(200, Math.max(100, near(PCT * now.kg * gap, 50)));
  if (s.weeks <= 2) return keep("The first two weeks are mostly water.");
  if (s.weeks <= back || !then || now.n < WEIGH_INS || then.n < WEIGH_INS) return keep("Not enough weigh-ins to compare yet.", s.lastFlag || null);
  trend = ((now.kg - then.kg) / then.kg * 100) / back;
  if (s.mode === "deficit") {
    const loss = -trend; if (loss > SAFETY.fastLoss.pctPerWeek) return move(200, "You're losing much faster than planned, so food goes back up.", { red: "fastLoss" }); if (s.liftsDown) return move(150, "Your lifts are slipping, so the cut slows down.");
    if (loss > Math.max(1, s.plan + 0.3)) return twice("fast", step(loss - s.plan), "You're losing faster than is good for muscle, so there's a bit more food.");
    if (loss < s.plan / 2) return s.kcal <= s.floor ? keep("Slower than planned, and we don't go lower than this. A bit more walking will do more.", null, { atFloor: true }) : twice("slow", -step(s.plan - loss), "Slower than planned, two checks running.");
  }
  if (gain) {
    if (s.waistUp > 2) return move(-100, "Your waist is growing faster than it should, so food comes down a touch.");
    if (trend > TOP_GAIN[s.level]) return twice("fast", -step(trend - s.plan), "You're gaining faster than muscle can grow."); if (trend < s.plan / 2) return twice("slow", step(s.plan - trend), "Slower than planned, two checks running, so there's more food.");
  }
  if (["hold", "recomp"].includes(s.mode) && Math.abs(trend) > 0.25) return twice(trend > 0 ? "up" : "down", trend > 0 ? -100 : 100, "Your weight is drifting.");
  return keep("On track.");
}

// Everything the check needs, from what's been logged.
export function weightState({ goal, person: p, measurements, checkIns = [], day, liftsDown = false }) {
  const avg = averages(measurements, day), last = checkIns.filter((c) => c.weekOf < day).at(-1), waist = [waistAt(measurements, addDays(day, -13), day), waistAt(measurements, addDays(day, -41), addDays(day, -21))];
  return { mode: goal.mode, level: p.level, avg, weeks: Math.floor((daysBetween(goal.startedOn, day) + 1) / 7), plan: goal.expectPctPerWeek ?? goal.ratePctPerWeek ?? 0, kcal: goal.targets?.kcal ?? null, floor: goal.floorKcal || 0,
    lastFlag: last?.energy?.flag || null, cycle: p.cycle, liftsDown, waistUp: waist[0] && waist[1] ? waist[0] - waist[1] : 0 };
}

// The goal with a change learned, and the sums redone from a new weight once it has moved two kilos. The way of eating stays the same.
export function afterCheck(goal, p, by, kg) {
  const resum = kg && goal.summedAtKg && Math.abs(kg - goal.summedAtKg) >= RESUM_KG, weight = resum ? Math.round(kg * 10) / 10 : goal.summedAtKg || p.weight, learned = (goal.learnedKcal || 0) + by, q = { ...p, weight }, t = targets(q, numbers(q), goal.category, { mode: goal.mode, rate: goal.ratePctPerWeek || 0, learned });
  if (t.kcal == null) return { goal, resum: false }; return { resum: !!resum, goal: { ...goal, learnedKcal: learned, summedAtKg: weight, floorKcal: t.floor, expectPctPerWeek: t.expect, targets: { kcal: t.kcal, protein: t.protein, fat: t.fat, carbs: t.carbs } } };
}
