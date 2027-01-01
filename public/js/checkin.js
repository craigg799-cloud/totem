// The weekly check-in, without its screens: whether it's due, everything it looks at, and what saving it changes.
import { all, put } from "./log.js";
import { readJSON } from "./keys.js";
import { saveGoal } from "./profile.js";
import { addDays, daysBetween, mondayOf } from "./dates.js";
import { isDue, reviewWindow, weekLifts } from "./engine/review.js";
import { weeksKept } from "./engine/streak.js";
import { liftsDown } from "./engine/today.js";
import { afterCheck, averages, BREAK_AFTER, energyCheck, weightState } from "./engine/weight.js";
import { buildChecklist, pickHabits } from "./engine/checklist.js";
import { makeGoal } from "./engine/goal.js";
import { score } from "./engine/readiness.js";
import { checkCare } from "./care.js";
import { hasPlus } from "./plus.js";
import { bigCook, planAhead } from "./meals.js";
import { programme } from "./data/programmes.js";
import { now } from "./state.js";
import { workOut } from "./onboarding.js";

export const due = (s = now()) => isDue({ week: s.profile.week, startedOn: readJSON("start")?.on || s.plan.startedOn, sessions: s.sessions, checkIns: all("checkIns"), day: s.day });
export const streak = (s = now()) => weeksKept({ sessions: s.sessions, marks: s.marks, checkIns: all("checkIns"), plan: s.plan, day: s.day });
// The habits they're working on, from the newest list up to this week.
export function habitsNow(s = now()) {
  const list = all("checklists").filter((c) => c.weekOf <= mondayOf(s.day)).at(-1), picked = (list?.items || []).filter((i) => i.kind === "habit").map((i) => i.id);
  return pickHabits({ picked, mode: s.goal?.mode, marks: s.marks, monday: mondayOf(s.day), many: hasPlus("checklist") ? 3 : 1, skip: s.rules.proteinTarget ? [] : ["protein"] });
}

// Everything the cards need, worked out once when the check-in opens.
export function gather(on, s = now()) {
  const w = reviewWindow(on), inside = (x) => x.on >= w.from && x.on <= w.to, done = s.sessions.filter(inside).length, planned = s.plan.perWeek, away = s.marks.filter((m) => inside(m) && m.away).length, measurements = all("measurements"), checkIns = all("checkIns"), taps = all("readiness").filter(inside).map(score), down = liftsDown(s.sessions, addDays(on, 1));
  const goal = s.goal, counts = goal?.targets && !s.rules.hideNumbers, state = counts && goal.mode !== "noNumbers" ? weightState({ goal, person: s.person, measurements, checkIns, day: on, liftsDown: down }) : null, check = state ? energyCheck(state) : null, tape = measurements.filter((m) => m.tapeCm?.waist).at(-1), fresh = goal ? makeGoal(s.person) : null;
  return { on, ...w, done, planned, away, lifts: weekLifts(s.sessions, w.from, w.to), liftsDown: down, readiness: taps.length >= 2 ? Math.round(taps.reduce((a, b) => a + b, 0) / taps.length) : null, state, check, avg: averages(measurements, on, 6), streak: weeksKept({ sessions: s.sessions, marks: s.marks, checkIns, plan: s.plan, day: on }),
    thin: done * 2 < planned && away < 3, tapeDue: s.rules.bodyRatings && !s.rules.hideNumbers && !!s.person.sex && (!tape || daysBetween(tape.on, on) >= 28),
    outgrown: !s.back?.ramp && !s.plan.picked && goal ? outgrown(s) : null,
    blockDone: !s.back?.ramp && s.plan.programmeId !== "gentle" && daysBetween(s.plan.startedOn, on) + 1 >= programme(s.plan.programmeId).weeks * 7 && programme(s.plan.programmeId),
    pause: goal?.mode === "deficit" && state?.weeks >= BREAK_AFTER, resume: !!goal?.pause && daysBetween(goal.pause.on, on) >= 13, moved: !!(fresh && goal?.suggested && fresh.suggested !== goal.suggested && goal.mode === goal.suggested && (state?.weeks || 0) >= 4) };
}

// Saves it, moves calories if they should move, and writes next week's list. Gives back any red flags to show.
export function finish(g, { off = [], odd = false, habits = [] } = {}) {
  const s = now(), plus = hasPlus("weeklyPlan"), c = g.check && odd && g.check.ask ? { ...g.check, by: 0, why: "An odd week, so nothing changes." } : g.check, before = s.goal?.targets?.kcal ?? null, care = checkCare({ off, check: c }), by = care.show.includes("fastLoss") && !c?.red ? Math.max(0, c?.by || 0) : c?.by || 0;
  const after = now().goal; if (c && (plus || c.red) && after?.mode === s.goal.mode && after.targets) saveGoal(afterCheck(after, s.person, by, g.avg[0].kg).goal);       // free plans keep their number until they ask, unless weight is falling too fast
  const t = now(), record = { id: g.on, version: 1, source: { kind: "user" }, weekOf: g.on, averageKg: g.avg[0].n ? +g.avg[0].kg.toFixed(2) : null, trendPctPerWeek: c?.trend == null ? null : +c.trend.toFixed(2), sessions: { done: g.done, planned: g.planned }, readinessAverage: g.readiness, liftsDown: g.liftsDown, off,
    energy: { before, after: t.goal?.targets?.kcal ?? null, why: c?.why || "No weight check this week.", flag: c?.flag ?? null }, redFlags: care.list };
  const saved = put("checkIns", record), nextDay = addDays(g.on, 1), monday = mondayOf(nextDay); if (plus) planAhead(t, monday > t.day ? monday : mondayOf(t.day));
  const list = buildChecklist({ ...t, day: monday > t.day ? monday : t.day }, { plus: hasPlus("checklist"), habits, readiness: g.readiness, thin: g.thin, food: foodLine(t), stretch: stretchGoal(g), cook: hasPlus("recipes") ? bigCook(monday) : null });
  put("checklists", { id: monday, version: 1, source: { kind: "engine" }, ...list, weekOf: monday }); return { ok: saved.ok, flags: care.show, problems: saved.problems };
}
// The programme that suits them now, if it isn't the one they're on.
const outgrown = (s) => { const { plan } = workOut(), to = plan.id !== s.plan.programmeId && plan.id !== "gentle" ? programme(plan.id) : null; return to && to.stars > programme(s.plan.programmeId).stars ? to : null; };
export const foodLine = (s) => { const k = s.goal?.targets; return k && !s.rules.hideNumbers ? `About ${k.kcal.toLocaleString("en-GB")} kcal${s.rules.proteinTarget ? ` and ${k.protein} g of protein` : ""} a day` : ""; };
// One step up from something they've already done.
function stretchGoal(g) { const l = g.lifts.find((x) => x.kind === "reps") || g.lifts.find((x) => x.kind === "held"); return l ? { text: `Beat it by one: ${l.ex.name.toLowerCase()}`, why: "One more clean rep than your best. Only if it's there." } : null; }
