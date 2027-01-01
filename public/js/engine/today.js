// Which session is next, and what kind of day it is. The plan is a queue, not a calendar: miss a day and the same session is simply next.
import { programme } from "../data/programmes.js";
import { addDays, daysBetween, mondayOf } from "../dates.js";
import { fill, short } from "./programmes.js";
import { nextFor } from "./progress.js";

export const inWeek = (sessions, day) => { const from = mondayOf(day), to = addDays(from, 6); return sessions.filter((s) => s.on >= from && s.on <= to); };

// Works out the next session in the queue from what's been logged, so nothing about the queue has to be saved.
export function nextUp(plan, sessions, p) {
  const g = programme(plan.programmeId), mine = sessions.filter((s) => s.programmeId === g.id && s.on >= plan.startedOn), keys = g.sessions.map((s) => s.key);
  const last = mine.length ? keys.indexOf(mine[mine.length - 1].sessionKey) : -1, index = (last + 1) % keys.length;
  const stage = g.stageAfter && (mine.length >= g.stageAfter || p.level !== "Beginner") ? 1 : 0;
  return { programme: g, index, stage, done: mine.length };
}

// Today's session, filled in and with a target for every lift. minutes: 10, 15 or 20 for a short one.
export function buildToday({ plan, goal, sessions, person: p, day, index, minutes }) {
  const up = nextUp(plan, sessions, p), week = Math.floor(Math.max(0, daysBetween(plan.startedOn, day)) / 7) % up.programme.weeks + 1, i = index ?? up.index;
  const full = fill(up.programme.sessions[i], p, { stage: up.stage, week, climb: up.programme.climb, mode: goal?.mode }), s = minutes ? short(full, minutes) : full;
  return { ...s, index: i, programmeId: up.programme.id, programme: up.programme, week, items: s.items.map((it) => ({ ...it, target: nextFor(it, p, sessions) })) };
}

// What kind of day it is. Nobody is ever stopped from training, but rest is part of the plan and says so.
export function dayKind({ plan, sessions, person: p, day }) {
  const week = inWeek(sessions, day), doneToday = sessions.filter((s) => s.on === day), last = sessions.filter((s) => s.on < day).at(-1);
  if (doneToday.length) return { kind: "done", week: week.length, sessions: doneToday };
  if (week.length >= plan.perWeek) return { kind: "rest", why: "week", week: week.length };
  if (last && p.level === "Beginner" && daysBetween(last.on, day) === 1 && plan.programmeId !== "gentle") return { kind: "rest", why: "yesterday", week: week.length };
  return { kind: "train", week: week.length, first: !sessions.length };
}
