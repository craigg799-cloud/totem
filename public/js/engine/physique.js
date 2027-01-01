// "Your body, your potential": what someone's numbers say about their shape now, and where steady, drug-free training could take it.
// An illustration, not a prediction. House lines, for the coach and the dietitian to check. Nobody is ever compared with anyone but themselves.
import { ageBand, BANDS, navyBodyFat, numbers } from "./numbers.js";
import { GAIN, rulesFor } from "./goal.js";
import { averages } from "./weight.js";
import { addDays, daysBetween } from "../dates.js";
import { SAFETY } from "../safety.js";

export const STOPS = [{ id: "now", weeks: 0, name: "Now" }, { id: "w12", weeks: 12, name: "12 weeks" }, { id: "m6", weeks: 26, name: "6 months" }, { id: "y1", weeks: 52, name: "1 year" }, { id: "top", weeks: null, name: "Ceiling" }], FREE_STOPS = 2;
export const LIMIT = { male: 25, female: 21.5 };                               // muscle for height (FFMI) near the top of what natural lifters reach
export const FLOOR = { male: 10, female: 20 }, LEAN = { male: 14, female: 24 };        // body-fat: nobody is drawn on the way to less than the first, and leaning stops at the second
const full = (p) => BANDS[p.sex].lean[ageBand(p.age)] + 1;                     // where building pauses for a lean spell, as the plan itself would
const YEAR = { male: { Beginner: 7, Intermediate: 3.5, Advanced: 2, Elite: 1 }, female: { Beginner: 3.5, Intermediate: 2, Advanced: 1, Elite: 0.55 } };      // kilos of muscle in a good year, the middle of the ranges in the blueprint
export const SLOWLY = 0.7;                                                     // for people who find muscle hard to build: the low end of those ranges
const SPEED = { surplus: 1, recomp: 0.7, hold: 0.6, deficit: 0.45 }, KEPT = 0.85;         // how much of that each way of eating allows, and a life that isn't perfect
const pace = (w) => Math.max(0.5, 0.9 - 0.008 * w);                              // everyone's weight loss slows as the months go by

// Who it's for: 18 and over, and nobody who shouldn't or doesn't want to see body ratings. Then it needs four numbers.
export const canShow = (p) => { const r = rulesFor(p); return r.bodyRatings && !r.hideNumbers && !(p.age < SAFETY.adultAge.value); };
export const missing = (p) => (!p.sex || !p.age ? "about" : !p.height || !p.weight ? "size" : "");

const squat = (p) => (p.sex === "male" ? 6.1 * (1.8 - p.height / 100) : 0), ffmiOf = (lean, p) => lean / (p.height / 100) ** 2 + squat(p), leanAt = (ffmi, p) => (ffmi - squat(p)) * (p.height / 100) ** 2;
const make = (kg, lean, p) => ({ kg, lean, fatPct: (100 * (kg - lean)) / kg, ffmi: ffmiOf(lean, p) }), least = { male: 6, female: 13 };
// Without a tape, body-fat is a rough guess from height, weight and age. It's only ever used to draw the shape, and the screen says so.
const guess = (p) => 1.2 * (p.weight / (p.height / 100) ** 2) + 0.23 * p.age - (p.sex === "male" ? 16.2 : 5.4);
export function bodyNow(p) { const n = numbers(p), fat = Math.max(least[p.sex], Math.min(55, n.fat ?? guess(p))); return { ...make(p.weight, p.weight * (1 - fat / 100), p), guessed: n.fat == null }; }

// A week at a time: lean down to a healthy line, build, and turn round when it's time. Muscle comes slower the closer they are to their limit.
function week(b, s, p, w) {
  const size = ["big", "shape"].includes(p.goal), top = Math.max(LIMIT[p.sex], s.from + 0.4), room = Math.max(0, Math.min(1, (top - b.ffmi) / Math.max(0.5, top - s.from)));
  if (s.mode === "deficit" && b.fatPct <= LEAN[p.sex]) s.mode = size ? "surplus" : "hold"; if (s.mode === "surplus" && b.fatPct >= full(p)) s.mode = "deficit"; if (["recomp", "hold"].includes(s.mode) && size && b.fatPct <= LEAN[p.sex]) s.mode = "surplus";
  const age = p.age > 40 ? Math.max(0.6, 1 - 0.01 * (p.age - 40)) : 1, lean = b.lean + (YEAR[p.sex][p.level] / 52) * SPEED[s.mode] * KEPT * room * age * (s.slow ? SLOWLY : 1), lightest = lean / (1 - Math.max(FLOOR[p.sex], Math.min(LEAN[p.sex], s.leanest)) / 100);
  return make(Math.max(s.mode === "deficit" ? b.kg * (1 - (s.loss / 100) * pace(w)) : s.mode === "surplus" ? b.kg * (1 + (s.gain / 100) * KEPT) : b.kg, lightest), lean, p);        // never leaner than a healthy line, or than they already are
}
// Where each stop on the slider stands. mode and rate come from their own plan: % of bodyweight a week.
export function path(p, { mode = "hold", rate = 0, slow = false } = {}) {
  const now = bodyNow(p), s = { mode: mode === "noNumbers" ? "hold" : mode, loss: mode === "deficit" ? rate : 0.5, gain: mode === "surplus" ? rate : GAIN[p.level], from: now.ffmi, leanest: now.fatPct, slow }, out = []; let b = now, w = 0;
  for (const stop of STOPS) { if (stop.weeks == null) break; for (; w < stop.weeks; w++) b = week(b, s, p, w); out.push({ ...stop, ...b }); }
  const lean = Math.max(b.lean, leanAt(LIMIT[p.sex], p) * (p.age > 50 ? 0.97 : 1)), fat = Math.max(FLOOR[p.sex], Math.min(LEAN[p.sex], now.fatPct)); out.push({ ...STOPS.at(-1), ...make(lean / (1 - fat / 100), lean, p) }); return out;
}
// The tape that goes with a later body, two ways, and the middle of the two: the sum that reads body-fat off the tape, run backwards, and about a centimetre for each kilo of fat.
// Hips and neck follow the waist, more slowly.
export function tapeThen(p, now, then) {
  const read = navyBodyFat(p); if (read == null) return {}; const male = p.sex === "male", log = Math.log10(p.height), density = 495 / (450 + Math.max(4, then.fatPct + read - now.fatPct)), muscle = then.lean - now.lean;
  const sum = 10 ** (male ? (1.0324 + 0.15456 * log - density) / 0.19077 : (1.29579 + 0.221 * log - density) / 0.35004), one = male ? (p.waist - p.neck - sum) / 0.88 : (p.waist + p.hips - p.neck - sum) / 1.63, two = now.kg - now.lean - (then.kg - then.lean) - 0.35 * muscle, less = (one + two) / 2;
  return { waist: p.waist - less, neck: p.neck - 0.12 * less, ...(p.hips ? { hips: p.hips - 0.75 * less + 0.25 * muscle } : {}) };
}

// Where they started: the first day with as much measured as there is now. null until two weeks have passed and something has changed.
export function startOf(p, list, day) {
  const need = navyBodyFat(p) == null ? [] : ["waist", "neck", ...(p.sex === "female" ? ["hips"] : [])], tape = {}; let kg = 0;
  for (const m of list) {
    if (m.weightKg) kg = m.weightKg; Object.assign(tape, m.tapeCm); if (!kg || need.some((k) => !tape[k])) continue; if (daysBetween(m.on, day) < 14) return null;
    const near = averages(list, addDays(m.on, 6), 1)[0], was = { ...p, weight: near.n ? near.kg : kg, waist: tape.waist, neck: tape.neck, hips: tape.hips, bodyFat: undefined }, now = bodyNow(p), read = (q) => (need.length ? navyBodyFat(q) : guess(q)), fat = Math.max(least[p.sex], Math.min(55, now.fatPct + read(was) - read({ ...p, bodyFat: undefined })));
    if (Math.abs(was.weight - p.weight) < 0.5 && !(Math.abs((was.waist || 0) - (p.waist || 0)) >= 1)) return null; return { on: m.on, ...make(was.weight, was.weight * (1 - fat / 100), p), tape: { ...tape } };
  }
  return null;
}
