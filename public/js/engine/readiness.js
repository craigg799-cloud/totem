// How someone is today, from four taps, and what that does to the session. House lines, for the coach to check.
import { addDays } from "../dates.js";
export const SHARE = { sleep: 0.3, energy: 0.3, soreness: 0.2, stress: 0.2 }, LINES = { go: 70, plan: 45, lighten: 25 }, ENOUGH = 7;
const mean = (l) => (l.length ? l.reduce((n, x) => n + x, 0) / l.length : null);

// Each tap runs from 1 (rough) to 5 (great). The score runs from 0 to 100.
export const score = (r) => Math.round((100 * Object.entries(SHARE).reduce((n, [k, w]) => n + w * (r[k] - 1), 0)) / 4);
// usual is their own average. Someone who always sleeps badly would be lightened every day otherwise, so a low score only counts if it's low for them.
export function band(points, usual = null) {
  const b = points >= LINES.go ? "go" : points >= LINES.plan ? "plan" : points >= LINES.lighten ? "lighten" : "swap";
  return b === "lighten" && usual != null && usual < 50 && points >= usual - 10 ? "plan" : b;
}
const between = (log, from, to) => log.filter((r) => r.on >= from && r.on <= to).map(score);
// Their average over the last four weeks, not counting today. It needs a week's worth of taps to mean anything.
export function usualOf(log, day) { const l = between(log, addDays(day, -28), addDays(day, -1)); return l.length >= ENOUGH ? Math.round(mean(l)) : null; }
export function weekAverage(log, day, least = 3) { const l = between(log, addDays(day, -6), day); return l.length >= least ? Math.round(mean(l)) : null; }

// What today's record means for today's session.
export function dayFrom(log, day) {
  const r = log.find((x) => x.on === day); if (!r) return null; const points = score(r), b = band(points, usualOf(log, day)), easy = ["lighten", "swap"].includes(b);
  return { record: r, score: points, band: b, ease: easy && !r.asPlanned, pain: r.pain || [], stop: !!r.chest };
}
// Joints that were sore in the last four weeks and aren't today, with the last day they were. Lifts that load them come back lighter.
export function healed(log, day, sore = []) { const out = {}; for (const r of log) if (r.on >= addDays(day, -28) && r.on < day) for (const j of r.pain || []) if (!sore.includes(j)) out[j] = r.on; return out; }
// A lighter day: one set fewer on each lift, 5% off the weight and three reps left in hand.
export const LIGHTER = { drop: 1, load: 0.95, minRir: 3, why: "Lighter today. Same lift, and it still counts." };
