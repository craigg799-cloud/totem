// The next seven days. The plan is a queue: sessions are dealt out in order to the days someone can train, and nothing is ever doubled up.
// Nothing here is saved. Miss a day, change a rota or go on holiday, and the days ahead are simply dealt again.
import { addDays, mondayOf } from "../dates.js";
import { exercise } from "../data/exercises.js";
import { fill, isCompound } from "./programmes.js";
import { inWeek, nextUp } from "./today.js";
import { factsFor } from "./timeoff.js";

const bigMuscles = (list) => new Set(list.filter((ex) => ex && isCompound(ex)).map((ex) => ex.muscles.main[0]));
const heavyLegs = (list) => list.some((ex) => isCompound(ex) && ["squat", "hinge"].includes(ex.pattern));

// One entry for each day: done, train, rest or away, with the session and the reason.
export function nextDays({ plan, goal, sessions, person: p, profile, marks = [], day, days = 7 }) {
  const up = nextUp(plan, sessions, p), all = up.programme.sessions, gentle = plan.programmeId === "gentle", most = gentle ? 7 : p.level === "Beginner" ? 1 : 3, shapes = {}, count = {}, out = [];
  const shape = (i) => (shapes[i] ||= (() => { const s = fill(all[i], p, { stage: up.stage, mode: goal?.mode }), list = s.items.map((x) => x.ex); return { name: s.name, minutes: s.minutes, big: bigMuscles(list), legs: heavyLegs(list) }; })());
  const on = (d) => sessions.filter((s) => s.on === d), muscles = (done) => bigMuscles([...new Set(done.flatMap((s) => s.sets.map((x) => x.exerciseId)))].map(exercise));
  let next = up.index, row = 0, last = null; for (let d = addDays(day, -1); on(d).length && row < 7; d = addDays(d, -1)) row++; if (row) last = muscles(on(addDays(day, -1)));
  for (let i = 0; i < days; i++) {
    const d = addDays(day, i), week = mondayOf(d), f = factsFor(profile, marks, d), done = on(d); count[week] ??= inWeek(sessions, d).length;
    if (done.length) { row++; last = muscles(done); out.push({ day: d, kind: "done", sessions: done, facts: f, week: count[week] }); continue; }
    const s = shape(next % all.length), clash = !gentle && last && [...last].some((m) => s.big.has(m));
    const why = f.away || (f.free === 0 ? "busy" : count[week] >= plan.perWeek ? "week" : row >= most || clash ? "yesterday" : null);
    if (why) { row = 0; last = null; out.push({ day: d, kind: f.away ? "away" : "rest", why, next: s.name, facts: f, week: count[week] }); continue; }
    const short = s.minutes > 20 && (f.free != null && f.free < s.minutes ? "time" : f.afterNight && s.legs ? "night" : null);      // short of time, or legs after a night shift: twenty minutes still counts
    out.push({ day: d, kind: "train", index: next % all.length, name: s.name, minutes: short ? 20 : s.minutes, ...(short ? { short } : {}), facts: f, week: count[week], first: !sessions.length }); next++; count[week]++; row++; last = s.big;
  }
  return out;
}
// Today on its own. Nobody is ever stopped from training, but rest is part of the plan and says so.
export const dayKind = (s) => nextDays({ ...s, days: 1 })[0];
