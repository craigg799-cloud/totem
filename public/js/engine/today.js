// Which session is next, and what kind of day and week it is. The plan is a queue, not a calendar: miss a day and the same session is simply next.
import { programme } from "../data/programmes.js";
import { exercise } from "../data/exercises.js";
import { addDays, daysBetween, mondayOf } from "../dates.js";
import { fill, isCompound, short } from "./programmes.js";
import { LIGHTER } from "./readiness.js";
import { eased, easeOff, estimate, EVERY, nextFor, past } from "./progress.js";

export const inWeek = (sessions, day) => { const from = mondayOf(day), to = addDays(from, 6); return sessions.filter((s) => s.on >= from && s.on <= to); };

// Works out the next session in the queue from what's been logged, so nothing about the queue has to be saved.
export function nextUp(plan, sessions, p) {
  const g = programme(plan.programmeId), mine = sessions.filter((s) => s.programmeId === g.id && s.on >= plan.startedOn), keys = g.sessions.map((s) => s.key);
  const last = mine.length ? keys.indexOf(mine[mine.length - 1].sessionKey) : -1, index = (last + 1) % keys.length;
  const stage = g.stageAfter && (mine.length >= g.stageAfter || p.level !== "Beginner") ? 1 : 0;
  return { programme: g, index, stage, done: mine.length };
}

// Hard weeks in a row, up to last Sunday. A week with under half its sessions was a rest already, so the count starts again after it.
export function hardWeeks(plan, sessions, day) {
  let n = 0; for (let from = addDays(mondayOf(day), -7); ; from = addDays(from, -7)) { const w = inWeek(sessions, from); if (w.length * 2 < plan.perWeek || !w.length || w.some((s) => s.deload)) return n; n++; }
}
// Two or more big lifts down 5% on their best of the last four weeks, two sessions running.
export function liftsDown(sessions, day) {
  const from = addDays(day, -28), lately = sessions.filter((s) => s.on >= from && s.on < day && !eased(s)), ids = new Set(lately.flatMap((s) => s.sets.map((x) => x.exerciseId))); let down = 0;
  for (const id of ids) { const ex = exercise(id); if (!ex?.start || ex.start.bodyweight || !isCompound(ex)) continue; const e = past(id, lately).map((x) => estimate(x, ex)).filter(Boolean); if (e.length >= 3 && e.slice(-2).every((v) => v <= Math.max(...e) * 0.95)) down++; }
  return down >= 2;
}
// Whether this is an easy week, and why. It's settled on Monday from the weeks before, so it can't change halfway through.
const NO_EASY = ["gentle", "return-ramp"];
export function weekKind({ plan, sessions, person: p, day, readiness7 = null }) {
  const monday = mondayOf(day), before = sessions.filter((s) => s.on < monday), hard = hardWeeks(plan, before, day), every = EVERY[p.level];
  const easy = NO_EASY.includes(plan.programmeId) ? null : hard >= every - 1 ? "planned" : hard >= 1 && liftsDown(before, monday) ? "lifts" : hard >= 2 && readiness7 != null && readiness7 < 40 ? "tired" : null;
  return { easy, hard, block: hard + 1, until: Math.max(0, every - 1 - hard) };
}

// Today's session, filled in and with a target for every lift. minutes: 10, 15 or 20 for a short one.
// ease: today's taps came out rough, so it's a lighter version of the same thing.
export function buildToday({ plan, goal, sessions, person: p, day, index, minutes, readiness7, ease }) {
  const up = nextUp(plan, sessions, p), week = weekKind({ plan, sessions, person: p, day, readiness7 }), i = index ?? up.index, where = { programmeId: up.programme.id, key: up.programme.sessions[i].key };
  const aim = (it) => nextFor(it, p, sessions, where), full = fill(up.programme.sessions[i], p, { stage: up.stage, week: week.easy ? 1 : week.block, climb: up.programme.climb, mode: goal?.mode, aim }), s = minutes ? short(full, minutes) : full;
  const items = s.items.map((it) => ({ ...it, target: aim(it) })), rough = !!ease && !week.easy, lighter = week.easy ? items.map((it) => easeOff(it, p)) : rough ? items.map((it) => easeOff(it, p, LIGHTER)) : items;
  return { ...s, index: i, programmeId: up.programme.id, programme: up.programme, week, deload: !!week.easy, rough, items: lighter, ...((week.easy || rough) && !minutes ? { minutes: Math.round(s.minutes * (rough ? 0.8 : 0.7)) } : {}) };
}

// What kind of day it is. Nobody is ever stopped from training, but rest is part of the plan and says so.
export function dayKind({ plan, sessions, person: p, day }) {
  const week = inWeek(sessions, day), doneToday = sessions.filter((s) => s.on === day), last = sessions.filter((s) => s.on < day).at(-1);
  if (doneToday.length) return { kind: "done", week: week.length, sessions: doneToday };
  if (week.length >= plan.perWeek) return { kind: "rest", why: "week", week: week.length };
  if (last && p.level === "Beginner" && daysBetween(last.on, day) === 1 && plan.programmeId !== "gentle") return { kind: "rest", why: "yesterday", week: week.length };
  return { kind: "train", week: week.length, first: !sessions.length };
}
