import test from "node:test";
import assert from "node:assert/strict";
import { attempt, bestOf, newBests } from "../js/engine/records.js";
import { loosen, ramp, rampsFor } from "../js/engine/ramp.js";
import { backOff, feelFrom, feels, nextFor, workSets } from "../js/engine/progress.js";
import { dose, minutesOf } from "../js/engine/programmes.js";
import { rulesFor } from "../js/engine/goal.js";
import { exercise } from "../js/data/exercises.js";

const p = { sex: "male", age: 30, height: 180, weight: 82, days: 4, minutes: 60, kit: "gym", goal: "strong", level: "Intermediate", flags: [], sore: [], daysOff: 0, units: "metric" }, ex = exercise;
const s = (id, kg, reps, o = {}) => ({ exerciseId: id, kind: "work", ...(kg == null ? {} : { kg }), reps, rir: 2, clean: true, fullRange: true, ...o }), day = (on, ...sets) => ({ id: on, on, programmeId: "top-set", sessionKey: "lower-a", sets });

test("a best without the clean tick isn't counted anywhere", () => {
  const before = [day("2027-01-04", s("barbell-squat", 100, 5))]; for (const clean of [false, undefined]) { const now = day("2027-01-08", s("barbell-squat", 120, 5, { clean, fullRange: clean })); assert.deepEqual(newBests(now, before), []); assert.equal(bestOf("barbell-squat", [...before, now]).kg, 100); }
  assert.deepEqual(newBests(day("2027-01-08", s("barbell-squat", 110, 5, { fullRange: false })), before), [], "nor one that was cut short"); assert.equal(newBests(day("2027-01-08", s("barbell-squat", 102.5, 5)), before)[0].now.kg, 102.5);
});
test("weights only count at ten reps or fewer, and the first go is a first number, not a best", () => {
  const before = [day("2027-01-04", s("barbell-squat", 60, 8))]; assert.deepEqual(newBests(day("2027-01-08", s("barbell-squat", 60, 20)), before), []); assert.deepEqual(newBests(day("2027-01-08", s("deadlift", 100, 5)), before), []); assert.equal(newBests(day("2027-01-08", s("barbell-squat", 60, 9)), before).length, 1); assert.deepEqual(newBests(day("2027-01-08", s("barbell-squat", 60, 8, { rir: 5 })), before), [], "having more left isn't a best, doing more is");
});
test("bodyweight moves count by added weight, then reps, and small lifts stay quiet", () => {
  const before = [day("2027-01-04", s("pull-up", 0, 8), s("push-up", null, 12), s("dumbbell-curl", 10, 8, { clean: undefined }))], b = newBests(day("2027-01-08", s("pull-up", 2.5, 4), s("push-up", null, 14), s("dumbbell-curl", 14, 10, { clean: undefined })), before); assert.deepEqual(b.map((x) => x.ex.id), ["pull-up", "push-up"]);
});

test("the ramp builds from the day's weight", () => {
  const r = (id, kg, reps, o) => ramp(ex(id), kg, reps, p, o).map((x) => `${x.kg}x${x.reps}`).join(" "); assert.equal(r("barbell-squat", 100, 5), "20x8 50x5 70x3 85x1"); assert.equal(r("barbell-squat", 100, 8), "20x8 50x5 70x3"); assert.equal(r("flat-barbell-bench", 30, 8), "20x8"); assert.equal(r("flat-barbell-bench", 20, 8), ""); assert.equal(r("goblet-squat", 24, 8), "9x8 12x5 16x3"); assert.equal(r("barbell-row", 60, 8, { full: false }), "35x5");
  for (const id of ["pull-up", "push-up", "dumbbell-curl"]) assert.equal(r(id, 20, 8), ""); for (const kg of [22.5, 40, 61, 87.5, 142.5]) { const l = ramp(ex("deadlift"), kg, 3, p); l.forEach((x, i) => { assert.ok(x.kg < kg && (!i || x.kg > l[i - 1].kg)); }); }
});
test("one full ramp for each half of the body, a feeler after that, and none on a first go", () => {
  const it = (id, kg, goes = 5) => ({ id, ex: ex(id), target: { kg, reps: 5, goes } }), list = [it("barbell-squat", 100), it("flat-barbell-bench", 80), it("romanian-deadlift", 80), it("barbell-row", 60), it("dumbbell-curl", 12)]; assert.deepEqual(rampsFor(list, p).map((x) => x.length), [4, 4, 1, 1, 0]); assert.deepEqual(rampsFor(list, p, true).map((x) => x.length), [1, 0, 0, 0, 0]); assert.deepEqual(rampsFor([it("barbell-squat", 40, 0)], p), [[]]);
  assert.equal(loosen(ex("barbell-squat"), p).length, 2); assert.ok(loosen(ex("flat-barbell-bench"), { ...p, sore: ["shoulder"] }).every((e) => !e.flags.includes("shoulder")));
});

test("lighter sets follow the top set and never decide the next weight", () => {
  const it = dose({ sets: 1, lo: 4, hi: 6, minRir: 1, back: { sets: 2, lo: 6, hi: 10, share: 0.88 } }, ex("barbell-squat"), p), b = backOff(it, 100, "metric"); assert.deepEqual([b.kg, b.reps], [87.5, 8]); const one = (on, kg, reps) => day(on, s("barbell-squat", kg, reps, { kind: "top" }), s("barbell-squat", kg * 0.875, 10, { kind: "backoff", rir: 5, feel: "light" }));
  assert.equal(workSets(one("2027-01-04", 100, 5), "barbell-squat").length, 1); const t = nextFor(it, p, [one("2027-01-04", 100, 5), one("2027-01-08", 100, 5), one("2027-01-11", 100, 6)]); assert.deepEqual([t.kg, t.reps], [102.5, 4]); assert.ok(minutesOf([it]) > minutesOf([{ ...it, back: undefined }]));
});

test("a shot at a best is small, earned and never a single", () => {
  const log = (n, kg = 100) => Array.from({ length: n }, (_, i) => day(`2027-01-${String(i + 1).padStart(2, "0")}`, s("barbell-squat", kg, 5))), t = attempt(ex("barbell-squat"), p, log(5), rulesFor(p)); assert.ok(t.reps >= 3 && t.kg > 100 && t.kg <= 107.5, `${t.kg} x ${t.reps}`); assert.equal(attempt(ex("barbell-squat"), p, log(3), rulesFor(p)), null);
  for (const o of [{ flags: ["bloodPressure"] }, { flags: ["pregnant"] }]) { const q = { ...p, ...o }; assert.equal(attempt(ex("barbell-squat"), q, log(8), rulesFor(q)), null); } const old = { ...p, age: 70 }; assert.equal(attempt(ex("barbell-squat"), old, log(8), rulesFor(old)).reps, 5); assert.equal(attempt(ex("rfess"), p, log(8), rulesFor(p)), null); assert.equal(attempt(ex("barbell-squat"), { ...p, level: "Beginner" }, log(8), rulesFor(p)), null);
  for (let kg = 20; kg < 220; kg += 7.5) { const a = attempt(ex("barbell-squat"), p, log(6, kg), rulesFor(p)); if (a) assert.ok(a.kg * (1 + a.reps / 30) <= kg * (1 + 5 / 30) * 1.1 + 1e-9); }
});
test("reps left, as a number, means the same as the three buttons", () => { assert.deepEqual([0, 1, 3, 4, 5].map((n) => feelFrom(n)), ["heavy", "spot", "spot", "light", "light"]); assert.deepEqual([1, 2, 3, 5, 6].map((n) => feelFrom(n, 3)), ["heavy", "heavy", "spot", "spot", "light"]); for (const m of [1, 2, 3, 4]) assert.equal(feelFrom(feels(m).spot.rir, m), "spot"); });
