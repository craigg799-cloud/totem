// The app's working picture of one person, read from the stores. Screens ask for now() and get everything they need.
import { all } from "./log.js";
import { getGoal, getPlan, getProfile } from "./profile.js";
import { latestBody, finish, isDone, shownLevel } from "./onboarding.js";
import { personOf } from "./engine/person.js";
import { typedMaxes } from "./engine/loads.js";
import { dayFrom, healed, weekAverage } from "./engine/readiness.js";
import { shownMaxes, tooHard, tried } from "./engine/learn.js";
import { rulesFor } from "./engine/goal.js";
import { latest, waiting } from "./engine/movement.js";
import { backFrom } from "./engine/timeoff.js";
import { addDays, daysBetween, mondayOf, today } from "./dates.js";

export function now() {
  const day = today(), profile = getProfile(), sessions = all("sessions");
  if (isDone() && !getPlan()) finish();                                         // a restored or damaged plan is worked out again from the answers
  const goal = getGoal(), last = sessions.at(-1), body = latestBody(), p = personOf(profile, goal?.goal, body, { day, daysOff: last ? daysBetween(last.on, day) : 0 });
  shownLevel(p); p.units = profile.units; p.equipment = profile.training.equipment; p.maxes = { ...typedMaxes(profile.training.lifts), ...shownMaxes(sessions, day) }; p.tried = tried(sessions); p.tooHard = tooHard(sessions, day);
  const taps = all("readiness"), ready = dayFrom(taps, day); if (ready?.pain.length) p.sore = [...new Set([...p.sore, ...ready.pain])];      // sore today only, so it isn't saved to the profile
  p.healed = healed(taps, day, p.sore);
  const moves = latest(all("postureTests")); p.wait = new Set(waiting(moves, p.tried).flatMap((w) => w.ids));
  const plan = getPlan(), back = backFrom(sessions, day, plan);                 // after four weeks away the Return Ramp stands in, and the saved plan waits
  return { day, profile, goal, moves, plan: back?.plan || plan, back, marks: all("dayLogs"), person: p, body, sessions, ready, readiness7: weekAverage(taps, addDays(mondayOf(day), -1)), rules: rulesFor(p) };
}
// What they can and can't eat, for the recipes: their food answers, plus the health ticks that rule foods out.
export const eater = (s) => ({ ...s.profile.food, flags: [...s.profile.health.flags, ...(s.person.age && s.person.age < 18 ? ["young"] : [])] });
// Which bronze figure to show. People who skipped the question get the man or the woman by turns, by day.
export const buildOf = (p, day = today()) => (p.sex === "female" || (!p.sex && +day.slice(8) % 2) ? "woman" : "");
