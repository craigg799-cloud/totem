// What to lift next time, from what was lifted before. The first two goes at a lift are calibration: big steps until the weight lands.
import { firstLoad, roundDown, stepDown, stepUp } from "./loads.js";

export const workSets = (session, id) => session.sets.filter((s) => s.exerciseId === id && s.kind !== "warmup");
export const past = (id, sessions) => sessions.map((s) => ({ on: s.on, session: s, sets: workSets(s, id) })).filter((x) => x.sets.length);      // oldest first
export const RIR = { light: 4, spot: 2, heavy: 0 };                         // what the three buttons mean, in reps left in hand
export const CALIBRATION = 2;                                                 // goes at a lift before its weight counts as found

// The weight for the next set in the same session, after a tap on one of the three buttons.
export function afterSet(ex, kg, feel, goes, units) {
  if (ex.type !== "load" && !ex.start) return kg;
  const steps = goes < CALIBRATION ? 2 : 1;
  if (feel === "light") return stepUp(ex, kg, units, steps);
  return feel === "heavy" ? stepDown(ex, kg, units, steps) : kg;
}

// The target for one lift: weight, reps or seconds, and the reason in plain words.
export function nextFor(item, p, sessions) {
  const ex = item.ex, before = past(item.id, sessions), goes = before.length, last = before[goes - 1], loaded = !!ex.start;
  if (!last) return { kg: loaded ? firstLoad(ex, p, item.hi || 8) : null, reps: item.lo, goes, why: loaded && !ex.start.bodyweight ? "First time, so this is a light guess." : "First time. See how it feels." };
  const end = last.sets[last.sets.length - 1], kg = loaded ? end.kg ?? 0 : null, done = last.sets.map((s) => (ex.type === "time" ? s.seconds : s.reps) || 0), worst = Math.min(...done);
  if (loaded && goes <= CALIBRATION && end.feel === "light") return { kg: stepUp(ex, kg, p.units, 2), reps: item.lo, goes, why: "That was too light, so up two steps." };
  if (loaded && goes <= CALIBRATION && end.feel === "heavy") return { kg: stepDown(ex, kg, p.units, 2), reps: item.lo, goes, why: "That was too heavy, so down two steps." };
  if (worst >= item.hi) return loaded ? { kg: stepUp(ex, kg, p.units), reps: item.lo, goes, why: "You hit the top of the range. Weight goes up." } : { kg, reps: item.hi, goes, why: "You've topped this one out. Try the harder version." };
  return { kg: loaded ? roundDown(ex, kg, p.units) : null, reps: Math.min(item.hi, Math.max(item.lo, worst + (ex.type === "time" ? 5 : 1))), goes, why: ex.type === "time" ? "A few seconds longer." : "Same again, one more rep." };
}
