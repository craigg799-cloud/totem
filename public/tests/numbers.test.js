import test from "node:test";
import assert from "node:assert/strict";
import { PEOPLE } from "./people.js";
import { category, navyBodyFat, near, numbers, targets } from "../js/engine/numbers.js";
import { levelAt, lines, loadFor, oneRepMax, repLines, startLevel } from "../js/engine/strength.js";
import { personOf } from "../js/engine/person.js";
import { blankProfile, merge } from "../js/profile.js";
import { SAFETY } from "../js/safety.js";

const round = (x, n) => (x == null ? null : +x.toFixed(n));
test("the 14 test people get exactly the numbers in the blueprint", () => {
  for (const p of PEOPLE) {
    const n = numbers(p), w = p.want, cat = category(p, n), t = targets(p, n, cat, { mode: w.mode, rate: w.rate });
    assert.deepEqual([round(n.bmi, 1), round(n.whtr, 3), round(n.fat, 1), round(n.ffmi, 1)], [w.bmi, w.whtr, w.fat, w.ffmi], p.who);
    assert.equal(cat, w.category, p.who);
    assert.deepEqual([t.kcal, t.protein ?? null, t.fat ?? null, t.carbs ?? null, t.hidden], [w.kcal, w.protein, w.fatG, w.carbs, w.hidden], p.who);
  }
});

test("worked example 1, step by step", () => {
  const p = PEOPLE[0], n = numbers(p), t = targets(p, n, "Lean out first", { mode: "deficit", rate: 0.7 });
  assert.equal(round(navyBodyFat(p), 1), 38.9); assert.equal(round(n.lean, 1), 47.6); assert.equal(near(n.bmr, 10), 1480); assert.equal(near(n.burn, 5), 2035);
  assert.equal(t.floor, 1490); assert.equal(round(-t.weekly, 2), 0.59); assert.ok(t.kcal >= t.floor);
});

test("nobody is ever set below their floor, or given more than a quarter off", () => {
  for (const sex of ["male", "female"]) for (let age = 18; age <= 80; age += 7) for (let height = 145; height <= 200; height += 11) for (let bmi = 18.5; bmi <= 50; bmi += 4.5) for (const job of ["sitting", "feet", "physical"]) for (const days of [2, 4, 6]) {
    const weight = bmi * (height / 100) ** 2, p = { sex, age, height, weight, job, sessions: days, level: "Beginner", goal: "lean", flags: [] }, n = numbers(p), t = targets(p, n, category(p, n), { mode: "deficit", rate: 0.7 });
    assert.ok(t.kcal >= Math.max(SAFETY.floorKcal[sex], n.bmr) - 0.5, `${sex} ${age} ${height} ${bmi}`); assert.ok(n.burn - t.kcal <= 0.25 * n.burn + 5, `${sex} ${age} ${height} ${bmi}`);          // 5 is the rounding to the nearest 10
    assert.ok(t.protein > 0 && t.fat > 0 && t.carbs >= 90, `${sex} ${age} ${height} ${bmi.toFixed(1)}: ${t.protein}/${t.fat}/${t.carbs}`);
  }
});

test("skipped answers give no number, not a guess or a crash", () => {
  const blank = personOf(blankProfile(), null);
  assert.equal(category(blank, numbers(blank)), "Start now, measure later"); assert.equal(blank.level, "Beginner");
  for (const p of [blank, { ...blank, height: 170, weight: 70 }, { ...blank, age: 30, height: 170, weight: 70 }, { ...blank, age: 30, sex: "male" }, { ...blank, age: 17, sex: "male" }])
    for (const mode of ["deficit", "surplus", "hold", "recomp"]) { const n = numbers(p), t = targets(p, n, category(p, n), { mode, rate: 0.5 }); assert.deepEqual([t.kcal, t.hidden], [null, true]); }
  assert.equal(category({ ...blank, height: 170, weight: 70 }, numbers({ ...blank, height: 170, weight: 70 })), "Build while leaning");          // rough, from BMI alone
});

test("under 18s never get a body-fat estimate or a number below their daily burn", () => {
  const p = { sex: "male", age: 16, height: 175, weight: 62, waist: 70, neck: 34, job: "sitting", sessions: 3, level: "Beginner", goal: "lean", flags: [] }, n = numbers(p);
  assert.deepEqual([n.fat, n.ffmi], [null, null]); for (const mode of ["deficit", "recomp", "hold"]) assert.ok(targets(p, n, category(p, n), { mode, rate: 1 }).kcal >= n.burn - 0.5);
});

test("strength lines match the table in the blueprint", () => {
  const show = (pattern, sex, weight) => lines(pattern, { sex, weight, age: 30 }).map((x) => near(x, 2.5));
  assert.deepEqual(show("squat", "male", 80), [80, 120, 160]); assert.deepEqual(show("squat", "male", 100), [92.5, 140, 185]); assert.deepEqual(show("push", "female", 65), [30, 45, 65]);
  assert.deepEqual(show("hinge", "female", 50), [52.5, 80, 110]); assert.deepEqual(show("push", "male", 60), [50, 72.5, 100]);
  assert.ok(lines("squat", { sex: "male", weight: 80, age: 60 })[0] === 80 * 0.8); assert.deepEqual(lines("squat", {}).map((x) => Math.round(x)), [64, 97, 132]);
  assert.deepEqual(repLines("pullUps", { sex: "female" }), [1, 5, 10]); assert.equal(round(oneRepMax(40, 8), 1), 50.7); assert.equal(round(loadFor(oneRepMax(40, 8), 8), 1), 40); assert.equal(levelAt(125, [80, 120, 160]), 2);
});

test("typed-in lifts have to back up three years of lifting", () => {
  const p = { sex: "male", weight: 84, age: 29 }, big = { squat: { kg: 140, reps: 5 }, bench: { kg: 100, reps: 5 }, deadlift: { kg: 165, reps: 5 } };
  assert.equal(startLevel("3plus", big, p), "Advanced"); assert.equal(startLevel("3plus", {}, p), "Intermediate"); assert.equal(startLevel("3plus", { squat: big.squat }, p), "Intermediate");
  assert.equal(startLevel("1to3", big, p), "Intermediate"); assert.equal(startLevel("under1", big, p), "Beginner"); assert.equal(startLevel("3plus", big, { ...p, age: 17 }), "Intermediate");
});

test("the person is put together from what's saved", () => {
  const profile = merge(blankProfile(), { sex: "female", born: "1992-05", heightCm: 165, training: { days: 4 }, health: { flags: ["bloodPressure"] }, privacy: { hideNumbers: true } });
  const p = personOf(profile, "lean", { weightKg: 78, tapeCm: { waist: 88, neck: 34, hips: 108 } }, { day: "2027-01-04" });
  assert.deepEqual([p.age, p.weight, p.waist, p.sessions, p.goal, p.flags, p.hideNumbers], [34, 78, 88, 4, "lean", ["bloodPressure"], true]);
});
