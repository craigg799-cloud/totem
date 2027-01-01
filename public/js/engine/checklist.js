// The week's list. Free: the sessions and one habit. Plus: swaps, two or three habits, a bit of movement and a stretch goal.
// Ticks for sessions come from the log, so nobody has to tick twice. Anything left over just rolls off.
import { FIRST, habit, HABITS } from "../data/habits.js";
import { addDays, DAY_NAMES, mondayOf, weekday } from "../dates.js";
import { nextDays } from "./week.js";
import { inWeek } from "./today.js";

const MOVE = { sitting: ["Ten wall angels, three days", "You sit a lot, so this opens your chest and upper back."], feet: ["A minute hanging or on the floor with your legs up, three days", "You're on your feet all day. Take the weight off."], physical: ["Ten slow cat-cows, three days", "Your back works for a living. Keep it moving."] };
// How many days a habit got done in a week.
export const habitDays = (id, marks, monday) => marks.filter((m) => m.on >= monday && m.on <= addDays(monday, 6) && m.habits?.[id]).length;

// Which habits to work on: the ones picked, then for Plus the weakest of last week's.
export function pickHabits({ picked = [], mode, marks = [], monday, many = 1, skip = [] }) {
  const last = addDays(monday, -7), rest = HABITS.filter((h) => !picked.includes(h.id) && !skip.includes(h.id)).sort((a, b) => habitDays(a.id, marks, last) / a.days - habitDays(b.id, marks, last) / b.days);
  const first = picked.length ? picked : [FIRST[mode] || "walk"]; return [...new Set([...first, ...rest.map((h) => h.id)])].slice(0, many);
}

// "One big cook: Beef chilli. Sunday, 4 plates. Another dinner's done as well."
export const cookLine = (c, day) => ({ text: `One big cook: ${c.name}`, why: `${c.on === day ? "Tonight" : DAY_NAMES[weekday(c.on)]}, ${c.plates} plates. Another dinner's done as well.` });
export function buildChecklist(s, { plus = false, habits = [], food = "", stretch = null, readiness = null, easy = null, thin = false, cook = null } = {}) {
  const monday = mondayOf(s.day), done = inWeek(s.sessions, s.day).length, ahead = nextDays({ ...s, days: 7 }).filter((d) => d.kind === "train" && mondayOf(d.day) === monday), items = [];
  const names = [...inWeek(s.sessions, s.day).map((x) => x.title || "Session"), ...ahead.map((d) => d.name)].slice(0, Math.max(s.plan.perWeek, done));
  const swaps = plus && !easy ? [{ label: "20 minutes", sessionKey: "short" }, { label: "Bar and floor day", sessionKey: "bar" }, ...(readiness >= 70 ? [{ label: "One heavier top set", sessionKey: "top" }] : [])] : [];
  names.forEach((text, i) => items.push({ id: `session-${i + 1}`, kind: "session", text, done: i < done, ...(swaps.length && i >= done ? { swaps } : {}) }));
  if (plus && food) items.push({ id: "food", kind: "food", text: food, done: false });
  if (plus && cook) items.push({ id: "cook", kind: "food", ...cookLine(cook), done: false });
  for (const id of pickHabits({ picked: habits, mode: s.goal?.mode, marks: s.marks, monday, many: plus ? 3 : 1, skip: s.rules?.proteinTarget === false ? ["protein"] : [] })) { const h = habit(id); items.push({ id, kind: "habit", text: h.name, why: `${h.days} days this week. ${h.why}`, done: habitDays(id, s.marks, monday) >= h.days }); }
  if (plus) { const [text, why] = MOVE[s.person.job] || MOVE.sitting; items.push({ id: "move", kind: "move", text, why, done: false }); }
  if (plus && stretch && !easy && !thin && !(readiness != null && readiness < 50)) items.push({ id: "stretch", kind: "stretch", text: stretch.text, why: stretch.why, done: false });
  return { weekOf: monday, items };
}
