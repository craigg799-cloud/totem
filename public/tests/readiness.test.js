import test from "node:test";
import assert from "node:assert/strict";
import { band, dayFrom, score, usualOf, weekAverage } from "../js/engine/readiness.js";
import { buildToday } from "../js/engine/today.js";
import { nextFor } from "../js/engine/progress.js";
import { rulesFor } from "../js/engine/goal.js";
import { addDays } from "../js/dates.js";
import { problems } from "../js/schema.js";

const tap = (sleep, energy, soreness, stress) => ({ sleep, energy, soreness, stress }), day = "2027-01-20";
const log = (n, t, o = {}) => Array.from({ length: n }, (_, i) => ({ id: addDays(day, -1 - i), on: addDays(day, -1 - i), ...t, ...o }));
const p = { sex: "female", age: 34, height: 165, weight: 78, days: 3, minutes: 40, kit: "gym", goal: "lean", level: "Beginner", flags: [], sore: [], daysOff: 0, units: "metric" }, plan = { programmeId: "foundations", startedOn: "2027-01-18", perWeek: 3 };

test("the worked example: sleep 2, energy 2, soreness 3, stress 3 scores 35 and lightens the day", () => { assert.equal(score(tap(2, 2, 3, 3)), 35); assert.equal(band(35), "lighten"); assert.equal(score(tap(1, 1, 1, 1)), 0); assert.equal(score(tap(5, 5, 5, 5)), 100); });
test("the four bands start where they should", () => { assert.deepEqual([100, 70, 69, 45, 44, 25, 24, 0].map((n) => band(n)), ["go", "go", "plan", "plan", "lighten", "lighten", "swap", "swap"]); });
test("someone whose usual is 42 isn't lightened at 35, but is at 30", () => { assert.equal(band(35, 42), "plan"); assert.equal(band(31, 42), "lighten"); assert.equal(band(35, 60), "lighten"); assert.equal(band(20, 30), "swap", "a very rough day is a rough day for anyone"); });

test("their usual needs a week of taps, and looks back four weeks without today", () => {
  assert.equal(usualOf(log(6, tap(3, 2, 3, 3)), day), null); assert.equal(usualOf(log(7, tap(3, 2, 3, 3)), day), 42); assert.equal(usualOf([...log(7, tap(3, 3, 3, 3)), { on: day, ...tap(1, 1, 1, 1) }], day), 50);
  assert.equal(weekAverage(log(2, tap(3, 3, 3, 3)), day), null); assert.equal(weekAverage(log(20, tap(3, 3, 3, 3)), day), 50);
});

test("today's taps decide today, and asking for the full one is always allowed", () => {
  const r = { id: day, version: 1, source: { kind: "user" }, on: day, ...tap(2, 2, 3, 3), pain: ["knee"] }; assert.deepEqual(problems("totem:readiness", r), []); const d = dayFrom([r], day); assert.deepEqual([d.score, d.band, d.ease, d.pain, d.stop], [35, "lighten", true, ["knee"], false]);
  assert.equal(dayFrom([{ ...r, asPlanned: true }], day).ease, false); assert.equal(dayFrom([{ ...r, chest: true }], day).stop, true); assert.equal(dayFrom([], day), null); assert.equal(dayFrom([r], addDays(day, 1)), null);
});

test("a lighter day is the same lifts: one set fewer, 5% off and three reps in hand", () => {
  const sets = (kg) => [8, 8, 8].map((reps) => ({ exerciseId: "goblet-squat", kind: "work", kg, reps, feel: "spot", rir: 2, clean: true, fullRange: true })), sessions = ["2027-01-04", "2027-01-08", "2027-01-12"].map((on) => ({ id: on, on, programmeId: "foundations", sessionKey: "a", sets: sets(24) }));
  const go = (o) => buildToday({ plan: { ...plan, startedOn: "2027-01-04" }, goal: null, sessions, person: p, day, index: 0, ...o }), full = go(), light = go({ ease: true }); assert.deepEqual(light.items.map((x) => x.id), full.items.map((x) => x.id)); assert.ok(light.rough && !full.rough && light.minutes < full.minutes);
  light.items.forEach((it, i) => { assert.equal(it.sets, Math.max(1, full.items[i].sets - 1)); assert.ok(it.minRir >= 3); }); const squat = (t) => t.items[0].target.kg; assert.ok(squat(light) < squat(full) && squat(light) >= squat(full) * 0.85);
  const after = [...sessions, { id: day, on: day, programmeId: "foundations", sessionKey: "a", roughDay: true, sets: sets(22) }]; assert.equal(nextFor(full.items[0], p, after).kg, nextFor(full.items[0], p, sessions).kg, "and it doesn't drag the next one down");
});

test("a sore knee today takes every lift that loads it out of today", () => {
  for (const joint of ["knee", "lower_back", "shoulder", "elbow", "wrist", "hip", "ankle", "neck"]) for (const kit of ["gym", "home", "bar", "none"]) { const q = { ...p, kit, sore: [joint] }; for (const index of [0, 1]) for (const it of buildToday({ plan, goal: null, sessions: [], person: q, day, index }).items) assert.ok(!it.ex.flags.includes(joint), `${it.id} with a sore ${joint}`); }
  assert.ok(rulesFor(p));
});
