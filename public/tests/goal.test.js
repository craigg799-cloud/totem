import test from "node:test";
import assert from "node:assert/strict";
import { PEOPLE } from "./people.js";
import { phone } from "./helpers.js";
import { category, numbers } from "../js/engine/numbers.js";
import { blocked, choices, goalRecord, makeGoal, recommend, rulesFor } from "../js/engine/goal.js";
import { saveGoal } from "../js/profile.js";

const GOALS = ["big", "shape", "lean", "strong", "health"], all = (p) => { const n = numbers(p); return [p, n, category(p, n)]; };

test("the 14 test people get the mode in the blueprint, and the same stop", () => {
  for (const p of PEOPLE) { const a = all(p), r = recommend(...a); assert.deepEqual([r.mode, r.rate, blocked(...a)], [p.want.mode, p.want.rate, p.want.blocked], p.who); assert.equal(makeGoal(p).targets.kcal, p.want.kcal, p.who); }
});

test("no path gives a calorie gap to people who shouldn't have one", () => {
  const barred = [PEOPLE[3], PEOPLE[4], PEOPLE[11], PEOPLE[12]];
  for (const p of PEOPLE) { barred.push({ ...p, flags: [...p.flags, "foodHistory"] }, { ...p, flags: ["pregnant"] }, { ...p, flags: ["breastfeeding"] }, { ...p, flags: ["heart"] }, { ...p, flags: ["diabetes"] }, { ...p, age: 17 }); }
  let paths = 0;
  for (const base of barred) for (const goal of GOALS) for (const pick of [undefined, "deficit", "recomp", "hold", "surplus", "noNumbers"]) {
    const p = { ...base, goal }, g = makeGoal(p, pick); paths++;
    assert.notEqual(g.mode, "deficit", `${p.who} ${goal} ${pick} ${p.flags}`); assert.ok(!g.choices.some((c) => c.mode === "deficit"), p.who);
    if (p.age < 18 && g.targets.kcal != null) assert.ok(g.targets.kcal >= g.numbers.burn - 0.5);
  }
  assert.ok(paths > 2000);
});

test("heart and diabetes open up once their care team says it's fine", () => {
  for (const flag of ["heart", "diabetes"]) { const p = { ...PEOPLE[0], flags: [flag] }; assert.equal(makeGoal(p).mode, "hold"); assert.equal(makeGoal({ ...p, cleared: true }).mode, "deficit"); }
});

test("each health tick turns on the rules in the blueprint", () => {
  const r = (...flags) => rulesFor({ ...PEOPLE[0], flags }), plain = r();
  assert.deepEqual([plain.gentle, plain.breathHolds, plain.stimulants, plain.minRir, plain.proteinTarget, plain.bodyRatings, plain.hideNumbers, plain.scanner, plain.notes.length], [false, true, true, 0, true, true, false, true, 0]);
  assert.deepEqual([r("heart").gentle, r("heart").breathHolds, r("heart").stimulants, r("heart").minRir], [true, false, false, 3]); assert.equal(rulesFor({ ...PEOPLE[0], flags: ["heart"], cleared: true }).gentle, false);
  assert.deepEqual([r("bloodPressure").breatheOut, r("bloodPressure").breathHolds, r("bloodPressure").minRir, r("bloodPressure").stimulants], [true, false, 3, false]);
  assert.deepEqual([r("kidney").proteinTarget, r("kidney").powders], [false, false]); assert.deepEqual([r("pregnant").gentle, r("pregnant").scanner], [true, false]);
  assert.deepEqual([r("medicines").askAboutSupplements, r("medicines").stimulants], [true, false]); assert.deepEqual([r("foodHistory").hideNumbers, r("foodHistory").bodyRatings], [true, false]);
  const teen = rulesFor({ ...PEOPLE[4] }), older = rulesFor({ ...PEOPLE[9], flags: [] }); assert.deepEqual([teen.stimulants, teen.bodyRatings, teen.minReps], [false, false, 5]); assert.deepEqual([older.restDays, older.balance, older.minReps], [2, true, 5]);
});

test("numbers stay hidden when they should, and protein stays off for kidney trouble", () => {
  assert.deepEqual(makeGoal(PEOPLE[0]).show, { kcal: true, protein: true, bodyFat: true });
  assert.deepEqual(makeGoal({ ...PEOPLE[0], hideNumbers: true }).show, { kcal: false, protein: false, bodyFat: false });
  assert.equal(makeGoal({ ...PEOPLE[0], flags: ["kidney"] }).show.protein, false); assert.equal(makeGoal(PEOPLE[3]).show.kcal, false); assert.equal(makeGoal(PEOPLE[4]).show.bodyFat, false);
});

test("every stop says what to do instead, and nobody is talked down to", () => {
  for (const base of PEOPLE) for (const goal of GOALS) for (const flags of [[], ["foodHistory"], ["pregnant"], ["heart"]]) {
    const g = makeGoal({ ...base, goal, flags }); assert.ok(g.reason?.length > 20); if (g.steer) assert.ok(g.steer.say.length > 40);
    for (const words of [g.reason, g.steer?.say || "", ...g.rules.notes]) assert.ok(!/\b(obese|fat person|cheat|guilt|lazy|fail|undefined|NaN)\b/i.test(words), words);
  }
});

test("the saved goal passes its own check", () => {
  phone(); for (const p of PEOPLE) { const r = saveGoal(goalRecord(makeGoal(p), p.goal, "2027-01-04", p.weight)); assert.ok(r.ok, p.who + " " + JSON.stringify(r.problems)); }
});

test("the smallest surplus is only offered under More options when health comes first", () => {
  const c = choices(...all(PEOPLE[2])); assert.equal(c.find((x) => x.mode === "surplus").more, true); assert.equal(c.find((x) => x.mode === "surplus").rate, 0.05); assert.equal(c.find((x) => x.ours).mode, "deficit");
});
