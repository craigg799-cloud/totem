import test from "node:test";
import assert from "node:assert/strict";
import { afterCheck, averages, energyCheck, weightState } from "../js/engine/weight.js";
import { FLAGS, fresh, redFlags } from "../js/engine/flags.js";
import { numbers, targets } from "../js/engine/numbers.js";
import { goalRecord, makeGoal } from "../js/engine/goal.js";
import { addDays } from "../js/dates.js";
import { problems } from "../js/schema.js";
import { PEOPLE } from "./people.js";

const start = "2027-01-04", kg = (list) => list.map((x) => ({ kg: x, n: 5 })), base = { mode: "deficit", level: "Beginner", weeks: 8, plan: 0.6, kcal: 1530, floor: 1490, lastFlag: null, cycle: false, liftsDown: false, waistUp: 0 };
const check = (o) => energyCheck({ ...base, ...o }), falling = (pct, from = 80) => kg(Array.from({ length: 14 }, (_, i) => from * (1 + (pct / 100) * i)));                // pct of bodyweight lost each week, newest first

// The blueprint's two people, week by week, through the real check.
function walk(p, { real, eat = [], water, weeks = 12, cycle = false }) {
  const g0 = makeGoal(p); let goal = goalRecord(g0, p.goal, start, p.weight), W = p.weight, flag = null; const avg = [{ kg: W, n: 5 }], out = [];
  for (let w = 1; w <= weeks; w++) {
    const burn = numbers({ ...p, weight: W }).burn * real; W += ((goal.targets.kcal * (eat[w - 1] ?? 1) - burn) * 7) / 7700; avg.unshift({ kg: W + (water[w - 1] || 0), n: 5 });
    const c = energyCheck({ mode: goal.mode, level: p.level, avg, weeks: w, plan: goal.expectPctPerWeek, kcal: goal.targets.kcal, floor: goal.floorKcal, lastFlag: flag, cycle, liftsDown: false, waistUp: 0 }); flag = c.flag;
    const next = afterCheck(goal, p, c.by, avg[0].kg); out.push({ w, kcal: goal.targets.kcal, next: next.goal.targets.kcal, flag, resum: next.resum, kg: +avg[0].kg.toFixed(1), by: c.by }); goal = { ...next.goal, id: "goal", version: 1, source: { kind: "engine" } }; assert.deepEqual(problems("totem:goal", goal), []);
  }
  return out;
}
const nina = { ...PEOPLE[0], sore: [], flags: PEOPLE[0].flags || [] }, marcus = { ...PEOPLE[1], sore: [], flags: PEOPLE[1].flags || [] };

test("Nina's twelve weeks: nothing changes until she's two kilos down, then 1,500, then 1,470", () => {
  const w = walk(nina, { real: 0.97, cycle: true, eat: [1, 1, 1, 1, 1, 1, 1.05, 1, 1.02, 1, 1.02, 1], water: [-0.5, -0.8, -0.7, -0.2, -0.8, -0.9, -0.6, -0.1, -0.9, -0.9, -0.8, -0.3] });
  assert.deepEqual(w.map((x) => x.kcal), [1530, 1530, 1530, 1530, 1530, 1500, 1500, 1500, 1500, 1500, 1500, 1470]); assert.ok(w.every((x) => !x.flag && !x.by), "with cycle tracking no week looks wrong"); assert.deepEqual(w.filter((x) => x.resum).map((x) => x.w), [5, 11]); assert.equal(w.at(-1).kg, 73.1);
});
test("without cycle tracking some weeks look odd, and still nothing is cut", () => {
  const w = walk(nina, { real: 0.97, eat: [1, 1, 1, 1, 1, 1, 1.05, 1, 1.02, 1, 1.02, 1], water: [-0.5, -0.8, -0.7, -0.2, -0.8, -0.9, -0.6, -0.1, -0.9, -0.9, -0.8, -0.3] }); assert.ok(w.filter((x) => x.flag).length >= 3); assert.ok(w.every((x) => x.by === 0));
});
test("Marcus's twelve weeks: one slow check is watched, the second adds 100", () => {
  const w = walk(marcus, { real: 1.025, water: [0.2, 0.2, 0.1, 0.2, 0.1, 0.2, 0.1, 0.2, 0.2, 0.1, 0.2, 0.2] }); assert.deepEqual(w.map((x) => x.kcal), [3140, 3140, 3140, 3140, 3140, 3140, 3240, 3240, 3240, 3240, 3240, 3240]); assert.deepEqual([w[4].flag, w[4].by, w[5].by], ["slow", 0, 100]);
});

test("only the seven-day average counts, and it needs three weigh-ins", () => {
  const m = [0, 1, 2, 7, 8, 14].map((i) => ({ on: addDays(start, 20 - i), weightKg: 80 - i * 0.1 })), a = averages(m, addDays(start, 20), 4); assert.deepEqual(a.map((x) => x.n), [3, 2, 1, 0]); assert.ok(Math.abs(a[0].kg - 79.9) < 1e-9); assert.equal(a[3].kg, null);
  assert.match(check({ avg: [{ kg: 79, n: 2 }, ...falling(0.6)] }).why, /Not enough/); assert.match(check({ weeks: 2, avg: falling(3) }).why, /water/);
});
test("one odd check changes nothing, two in a row change food by 100 to 200", () => {
  const slow = falling(0.1), one = check({ avg: slow, kcal: 1900 }); assert.deepEqual([one.by, one.flag], [0, "slow"]); const two = check({ avg: slow, kcal: 1900, lastFlag: "slow" }); assert.ok(two.by <= -100 && two.by >= -200 && two.ask, `${two.by}`); assert.equal(check({ avg: slow, kcal: 1900, lastFlag: "fast" }).by, 0);
  const fast = check({ avg: falling(1.3), lastFlag: "fast" }); assert.ok(fast.by >= 100 && fast.by <= 200); assert.deepEqual([check({ avg: falling(0.6) }).by, check({ avg: falling(0.6) }).why], [0, "On track."]);
});
test("at the floor it never cuts further", () => { const c = check({ avg: falling(0.1), kcal: 1490, lastFlag: "slow" }); assert.equal(c.by, 0); assert.ok(c.atFloor); assert.equal(check({ avg: falling(0.1), kcal: 1550, lastFlag: "slow" }).by, -60, "and it stops exactly there"); });
test("losing far too fast and lifts slipping both act straight away", () => { const c = check({ avg: falling(1.8) }); assert.deepEqual([c.by, c.red], [200, "fastLoss"]); assert.equal(check({ avg: falling(0.6), liftsDown: true }).by, 150); });
test("building: a growing waist or a fast gain brings food down, and drifting is caught when holding steady", () => {
  const up = { mode: "surplus", plan: 0.35, kcal: 2600, floor: 1500 }; assert.equal(check({ ...up, avg: falling(-0.35), waistUp: 2.5 }).by, -100); assert.ok(check({ ...up, avg: falling(-0.9), lastFlag: "fast" }).by < 0); assert.ok(check({ ...up, avg: falling(0), lastFlag: "slow" }).by > 0);
  assert.equal(check({ mode: "hold", plan: 0, kcal: 2100, avg: falling(-0.4), lastFlag: "up" }).by, -100); assert.equal(check({ mode: "recomp", plan: 0, avg: falling(0.1) }).by, 0);
});
test("what's been learned carries into the next sum, and never goes under the floor or cuts a teenager's food", () => {
  const n = numbers(nina), o = { mode: "deficit", rate: 0.7 }; assert.equal(targets(nina, n, "Lean out first", { ...o, learned: 100 }).kcal, 1630); const low = targets(nina, n, "Lean out first", { ...o, learned: -400 }); assert.equal(low.kcal, low.floor);
  const teen = { ...nina, age: 16 }, t = numbers(teen); assert.ok(targets(teen, t, "Grow and get strong", { mode: "hold", rate: 0, learned: -300 }).kcal >= t.burn);
});
test("the state for a check is read from the log", () => {
  const goal = { ...goalRecord(makeGoal(nina), "lean", start, 78) }, m = Array.from({ length: 28 }, (_, i) => ({ on: addDays(start, i), weightKg: 78 - i * 0.07, ...(i === 0 ? { tapeCm: { waist: 88 } } : i === 27 ? { tapeCm: { waist: 86 } } : {}) })), s = weightState({ goal, person: nina, measurements: m, checkIns: [{ weekOf: addDays(start, 20), energy: { flag: "slow" } }], day: addDays(start, 27) });
  assert.deepEqual([s.weeks, s.kcal, s.lastFlag, s.avg[0].n, s.waistUp], [4, 1530, "slow", 7, -2]); assert.ok(Math.abs(energyCheck(s).trend + 0.64) < 0.03);
});

// ---- red flags
const day = "2027-03-01", flags = (o) => redFlags({ person: nina, goal: { targets: { kcal: 1530 } }, day, ...o }), weigh = (from, to, days = 90) => Array.from({ length: days }, (_, i) => ({ on: addDays(day, -i), weightKg: to + ((from - to) * i) / days }));
test("a quiet log raises nothing", () => { assert.deepEqual(flags({}), []); assert.deepEqual(flags({ measurements: weigh(80, 76) }), []); });
test("over ten per cent in three months, or a very fast week, is flagged", () => { assert.deepEqual(flags({ measurements: weigh(80, 71) }), ["fastLoss"]); assert.deepEqual(flags({ check: { red: "fastLoss" } }), ["fastLoss"]); });
test("three finished days under resting burn in a week is flagged, and unfinished days never are", () => {
  const ate = (i, kcal, complete = true) => ({ on: addDays(day, -i), eaten: { kcal, protein: 60, fat: 30, carbs: 90 }, complete }); assert.deepEqual(flags({ dayLogs: [ate(0, 900), ate(2, 1000), ate(4, 800)] }), ["lowFood"]); assert.deepEqual(flags({ dayLogs: [ate(0, 900, false), ate(2, 1000, false), ate(4, 800, false)] }), []); assert.deepEqual(flags({ dayLogs: [ate(0, 900), ate(9, 1000), ate(10, 800)] }), []);
  assert.ok(flags({ dayLogs: [ate(2, 700), ate(1, 2600), ate(9, 700), ate(8, 2600)] }).includes("eating"), "very low then very high, twice");
});
test("ticks in the check-in are answered, and dizzy or pain needs to happen twice", () => {
  assert.deepEqual(flags({ off: ["period"] }), ["period"]); assert.deepEqual(flags({ off: ["eating"] }), ["eating"]); assert.deepEqual(flags({ off: ["dizzy"] }), []); const last = [{ weekOf: addDays(day, -7), off: ["dizzy", "pain"], redFlags: [] }]; assert.deepEqual(flags({ off: ["dizzy", "pain"], checkIns: last }), ["dizzy", "pain"]);
  const sore = [0, 5, 13].map((i) => ({ on: addDays(day, -i), pain: ["knee"] })); assert.deepEqual(flags({ readiness: sore }), ["pain"]); assert.deepEqual(flags({ readiness: sore.slice(0, 2) }), []); assert.deepEqual(flags({ readiness: [0, 5, 13].map((i, n) => ({ on: addDays(day, -i), pain: [["knee", "hip", "neck"][n]] })) }), []);
});
test("a flag shows once, and comes back only if it's been away", () => { assert.deepEqual(fresh(["fastLoss", "pain"], ["fastLoss"]), ["pain"]); assert.deepEqual(fresh(["fastLoss"], []), ["fastLoss"]); assert.deepEqual(fresh(["eating"], ["eating"], ["eating"]), ["eating"]); });
test("every message is kind: it names no illness, blames nobody and says what to do next", () => { for (const f of Object.values(FLAGS)) { assert.ok(!/anorexi|bulimi|disorder|should have|failed|fault|bad|cheat|guilt/i.test(f.say)); assert.match(f.say, /GP|physio|someone|alone/); } });
