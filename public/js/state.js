// The app's working picture of one person, read from the stores. Screens ask for now() and get everything they need.
import { all } from "./log.js";
import { getGoal, getPlan, getProfile } from "./profile.js";
import { latestBody, finish, isDone } from "./onboarding.js";
import { personOf } from "./engine/person.js";
import { typedMaxes } from "./engine/loads.js";
import { shownMaxes, tooHard, tried } from "./engine/learn.js";
import { rulesFor } from "./engine/goal.js";
import { daysBetween, today } from "./dates.js";

export function now() {
  const day = today(), profile = getProfile(), sessions = all("sessions");
  if (isDone() && !getPlan()) finish();                                         // a restored or damaged plan is worked out again from the answers
  const goal = getGoal(), last = sessions.at(-1), p = personOf(profile, goal?.goal, latestBody(), { day, daysOff: last ? daysBetween(last.on, day) : 0 });
  p.units = profile.units; p.equipment = profile.training.equipment; p.maxes = { ...typedMaxes(profile.training.lifts), ...shownMaxes(sessions, day) }; p.tried = tried(sessions); p.tooHard = tooHard(sessions, day);
  return { day, profile, goal, plan: getPlan(), person: p, sessions, rules: rulesFor(p) };
}
// Which bronze figure to show. People who skipped the question get the man or the woman by turns, by day.
export const buildOf = (p, day = today()) => (p.sex === "female" || (!p.sex && +day.slice(8) % 2) ? "woman" : "");
