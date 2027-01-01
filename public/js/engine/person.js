// Puts the profile, the goal and the latest measurements together into the one "person" the engine works on.
import { ageFrom, today } from "../dates.js";
import { startLevel } from "./strength.js";

export function personOf(profile, goal, body = {}, { day = today(), level, daysOff = 0 } = {}) {
  const t = profile.training, p = {
    sex: profile.sex || undefined, age: ageFrom(profile.born, day) ?? undefined, height: profile.heightCm || undefined, weight: body.averageKg || body.weightKg || undefined,
    waist: body.tapeCm?.waist, neck: body.tapeCm?.neck, hips: body.tapeCm?.hips, bodyFat: profile.bodyFat || undefined,
    job: profile.week.job, sessions: t.days, days: t.days, minutes: t.minutes, kit: t.kit, goal: goal || "health",
    flags: profile.health.flags, sore: profile.health.sore, cleared: !!profile.health.cleared, gpNote: !!profile.health.gpNote, hideNumbers: !!profile.privacy.hideNumbers, cycle: !!profile.privacy.cycle, daysOff,
  };
  p.level = level || startLevel(t.experience, t.lifts, p);
  return p;
}
