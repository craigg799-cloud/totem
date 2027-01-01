import test from "node:test";
import assert from "node:assert/strict";
import { needed, weeksKept } from "../js/engine/streak.js";
import { dueDay, isDue, reviewWindow, weekLifts } from "../js/engine/review.js";
import { buildChecklist, habitDays, pickHabits } from "../js/engine/checklist.js";
import { HABITS, FIRST } from "../js/data/habits.js";
import { addDays, weekday } from "../js/dates.js";
import { problems } from "../js/schema.js";

const mon = "2027-01-04", plan = { programmeId: "foundations", startedOn: mon, perWeek: 3 }, did = (on, o = {}) => ({ id: on, on, programmeId: "foundations", sessionKey: "a", title: "Foundations A", sets: [], ...o });
// weeks("3 3 1 0h 3"): sessions in each week from 4 January. h after a number marks three days of it as holiday.
const weeks = (text) => { const sessions = [], marks = []; text.split(" ").forEach((w, i) => { const m = addDays(mon, 7 * i); for (let k = 0; k < parseInt(w); k++) sessions.push(did(addDays(m, k * 2))); if (/h/.test(w)) for (const k of [1, 3, 5]) marks.push({ on: addDays(m, k), away: "holiday" }); }); return { sessions, marks, plan, day: addDays(mon, 7 * text.split(" ").length - 1) }; }, run = (t, o) => { const k = weeksKept({ ...weeks(t), ...o }); return [k.kept, k.run]; };

test("a week is kept at two-thirds of its sessions", () => { assert.deepEqual([1, 2, 3, 4, 5, 6].map((n) => needed(n)), [1, 2, 2, 3, 4, 4]); assert.deepEqual(run("3 2 3"), [3, 3]); });
test("holidays, illness and off-grid weeks pause the run and never break it", () => { assert.deepEqual(run("3 3 0h 3"), [3, 3]); assert.deepEqual(run("3 3 0h 0h 0h 3"), [3, 3]); });
test("one thin week in five is let go, and the total never goes down", () => { assert.deepEqual(run("3 3 3 3 1 3"), [5, 5]); assert.deepEqual(run("3 3 3 3 1 1 3"), [5, 1]); assert.deepEqual(run("3 3 3 3 0 3 3 3 3 0 3"), [9, 9]); const k = weeksKept(weeks("3 3 3 3 0 0 0 3")); assert.deepEqual([k.kept, k.best], [5, 4]); });
test("this week is open until it's over, and a short session counts", () => {
  const w = weeks("3 3 1"); assert.equal(weeksKept({ ...w, day: addDays(mon, 15) }).now.state, "open"); assert.deepEqual([weeksKept({ ...w, day: addDays(mon, 15) }).run], [2]); assert.equal(weeksKept({ ...w, sessions: [...w.sessions, did(addDays(mon, 16), { express: true })], day: addDays(mon, 16) }).now.state, "kept");
  assert.equal(weeksKept({ sessions: [], plan, day: mon }).now.state, "open"); assert.equal(weeksKept({ sessions: [did(addDays(mon, 4))], plan, day: addDays(mon, 6) }).now.state, "kept", "a first week that starts on Friday only needs one");
});

test("the check-in lands on the day they picked, or the first day off after it on a rota", () => {
  const sun = { pattern: "regular", checkInDay: 0 }; assert.equal(dueDay(sun, "2027-01-13"), "2027-01-10"); assert.equal(dueDay(sun, "2027-01-10"), "2027-01-10"); const rota = { pattern: "shifts", checkInDay: 0, rota: { on: 4, off: 4, start: "2027-01-09" } };
  assert.equal(dueDay(rota, "2027-01-13"), "2027-01-13"); assert.equal(dueDay(rota, "2027-01-12"), "2027-01-05", "until then it's still last week's"); assert.equal(weekday(dueDay({ pattern: "shifts", checkInDay: 0, rota: { on: 14, off: 7, start: "2027-01-04" } }, "2027-01-12")), 0, "no day off that week, so the day they picked");
  assert.deepEqual(reviewWindow("2027-01-10"), { from: mon, to: "2027-01-10" }); assert.deepEqual(reviewWindow("2027-01-13"), { from: "2027-01-07", to: "2027-01-13" });
});
test("it waits for a real week, shows until it's done, and gives up quietly", () => {
  const o = { week: { pattern: "regular", checkInDay: 0 }, startedOn: mon, sessions: [did(mon)], checkIns: [] }; assert.equal(isDue({ ...o, day: "2027-01-09" }), null); assert.equal(isDue({ ...o, day: "2027-01-10" }), "2027-01-10"); assert.equal(isDue({ ...o, day: "2027-01-14" }), "2027-01-10"); assert.equal(isDue({ ...o, day: "2027-01-16" }), null);
  assert.equal(isDue({ ...o, day: "2027-01-12", checkIns: [{ weekOf: "2027-01-10" }] }), null); assert.equal(isDue({ ...o, startedOn: "2027-01-07", day: "2027-01-10" }), null, "three days in is too soon"); assert.equal(isDue({ ...o, sessions: [], day: "2027-01-10" }), null);
});

const set = (id, kg, reps, o = {}) => ({ exerciseId: id, kind: "work", kg, reps, rir: 2, clean: true, ...o });
test("the look back finds what went up, weight first, then reps", () => {
  const s = [did("2027-01-04", { sets: [set("goblet-squat", 14, 8), set("one-arm-row", 12, 8), set("push-up", undefined, 9), set("db-rdl", 20, 8)] }), did("2027-01-12", { sets: [set("goblet-squat", 16, 8), set("one-arm-row", 12, 10), set("push-up", undefined, 9), set("db-rdl", 18, 8), set("plank", undefined, undefined, { seconds: 40 })] })];
  assert.deepEqual(weekLifts(s, "2027-01-11", "2027-01-17").map((l) => [l.id, l.kind]), [["goblet-squat", "weight"], ["one-arm-row", "reps"], ["plank", "new"], ["push-up", "held"], ["db-rdl", "held"]]); assert.deepEqual(weekLifts(s, "2027-01-18", "2027-01-24"), []);
});

const person = { sex: "female", age: 34, height: 165, weight: 78, days: 3, minutes: 40, kit: "gym", goal: "lean", level: "Beginner", flags: [], sore: [], daysOff: 0, units: "metric", job: "sitting" }, state = (o = {}) => ({ day: mon, plan, goal: { mode: "deficit" }, person, sessions: [], marks: [], profile: { week: { pattern: "regular" } }, rules: { proteinTarget: true }, ...o });
test("the free list is the week's sessions and one habit", () => {
  const c = buildChecklist(state()); assert.deepEqual(c.items.map((i) => i.kind), ["session", "session", "session", "habit"]); assert.equal(c.items.at(-1).id, FIRST.deficit); assert.ok(c.items.every((i) => !i.swaps)); assert.deepEqual(problems("totem:checklist", { id: mon, version: 1, source: { kind: "engine" }, ...c }), []);
  const two = buildChecklist(state({ sessions: [did(mon)], day: addDays(mon, 2) })); assert.deepEqual(two.items.filter((i) => i.kind === "session").map((i) => i.done), [true, false, false]);
});
test("Plus adds swaps, three habits, movement and a stretch goal, but no stretch after a rough or thin week", () => {
  const full = (o) => buildChecklist(state(), { plus: true, food: "About 1,500 kcal", stretch: { text: "Beat it by one", why: "" }, readiness: 60, ...o }), kinds = (c) => c.items.map((i) => i.kind).join(" "); assert.equal(kinds(full()), "session session session food habit habit habit move stretch"); assert.equal(full().items[0].swaps.length, 2); assert.equal(full({ readiness: 75 }).items[0].swaps.length, 3);
  for (const o of [{ readiness: 45 }, { thin: true }, { easy: "planned" }]) assert.ok(!full(o).items.some((i) => i.kind === "stretch")); assert.deepEqual(problems("totem:checklist", { id: mon, version: 1, source: { kind: "engine" }, ...full({ readiness: 80 }) }), []);
});
test("habits are ticked by the day, and the weakest come round next", () => {
  const marks = [0, 1, 2, 3].map((i) => ({ on: addDays(mon, i), habits: { walk: true, water: i < 1 } })); assert.deepEqual([habitDays("walk", marks, mon), habitDays("water", marks, mon)], [4, 1]); assert.equal(buildChecklist(state({ marks })).items.at(-1).done, true);
  const next = pickHabits({ picked: ["walk"], marks, monday: addDays(mon, 7), many: 3 }); assert.equal(next[0], "walk"); assert.ok(!next.includes("water")); assert.ok(!pickHabits({ mode: "surplus", monday: mon, many: 6, skip: ["protein"] }).slice(1).includes("protein")); for (const h of HABITS) assert.ok(h.days < 7, "nothing asks for every single day");
});
test("Plus: one big cook goes on the list, when the week has one", () => {
  const cook = { on: addDays(mon, 6), name: "Chicken and lentil curry", plates: 4 }, c = buildChecklist(state(), { plus: true, cook }), i = c.items.find((x) => x.id === "cook"); assert.equal(i.text, "One big cook: Chicken and lentil curry"); assert.equal(i.why, "Sunday, 4 plates. Another dinner's done as well.");
  assert.ok(!buildChecklist(state(), { plus: true }).items.some((x) => x.id === "cook")); assert.ok(!buildChecklist(state(), { cook }).items.some((x) => x.id === "cook"), "not on the free list");
});
