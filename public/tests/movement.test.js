// The movement tests: the lines, both sides, and what the results change.
import test from "node:test";
import assert from "node:assert/strict";
import { testById, TESTS } from "../js/data/tests.js";
import { exercise } from "../js/data/exercises.js";
import { MOVES } from "../js/data/mobility.js";
import { canTest, drillsFor, drillSession, dueOn, latest, record, scoreOf, waiting, weaker } from "../js/engine/movement.js";
import { build } from "../js/engine/mobility.js";
import { usable } from "../js/library.js";
import { problems } from "../js/schema.js";
const on = "2027-01-04", p = (o = {}) => ({ age: 34, level: "Beginner", kit: "gym", equipment: [], sore: [], flags: [], ...o }), rec = (id, got, o = {}) => record(id, got, { on, age: 34, ...o }), now = (...list) => latest(list);

test("six tests, four answers or a measurement each, and every drill is real", () => {
  assert.deepEqual(TESTS.map((t) => t.id).sort(), ["balance", "knee_to_wall", "overhead_squat", "rotation", "toe_touch", "wall_angel"]);
  for (const t of TESTS) { assert.equal(t.how.length, 3); assert.ok(t.ask === "pick" ? t.answers.length === 4 : t.lines.length === 3); for (const d of t.drills) for (const id of d.split("|")) assert.ok(MOVES[id] || exercise(id), id); }
});
test("the lines are the ones in the blueprint, and both sides count", () => {
  const a = testById("knee_to_wall"), b = testById("balance"); assert.deepEqual([5.9, 6, 8.9, 9, 11.9, 12].map((v) => scoreOf(a, v, 34)), [0, 1, 1, 2, 2, 3]); assert.deepEqual([9, 10, 29, 30, 44, 45].map((v) => scoreOf(b, v, 34)), [0, 1, 1, 2, 2, 3]); assert.deepEqual([4, 5, 15, 22.5].map((v) => scoreOf(b, v, 62)), [0, 1, 2, 3], "halved from sixty");
  const r = rec("knee_to_wall", { left: 7, right: 12.5 }); assert.deepEqual([r.left, r.right, r.score, r.unit], [7, 12.5, 1, "cm"]); assert.deepEqual(problems("totem:postureTest", r), []); assert.equal(weaker(r, 34), "left"); assert.equal(weaker(rec("knee_to_wall", { left: 11.8, right: 9.5 }), 34), "right", "over two centimetres, same score"); assert.equal(weaker(rec("knee_to_wall", { left: 10, right: 11 }), 34), null); assert.equal(weaker(rec("toe_touch", { value: 1 }), 34), null);
});
test("the newest result counts, with the one before beside it, and it comes round every four weeks", () => {
  const old = record("toe_touch", { value: 0 }, { on: "2026-12-01", age: 34 }), l = now(rec("toe_touch", { value: 2 }), old); assert.deepEqual([l.toe_touch.score, l.toe_touch.was], [2, 0]); assert.equal(dueOn(l), "2027-02-01"); assert.equal(dueOn({}), null);
});
test("the lowest scores get two or three drills, and a weaker side goes twice", () => {
  const l = now(rec("knee_to_wall", { left: 5, right: 9 }), rec("toe_touch", { value: 1 }), rec("wall_angel", { value: 3 }), rec("balance", { left: 50, right: 50 })), d = drillsFor(l, p()); assert.deepEqual(d.map((x) => x.for), ["knee_to_wall", "toe_touch", "knee_to_wall"]); assert.equal(d[0].extra, "left");
  const b = build(drillSession(l, p()), p()); assert.ok(b.minutes >= 3 && b.minutes <= 6, `${b.minutes} minutes`); assert.deepEqual(b.line.filter((x) => x.i === 0).map((x) => x.side), [1, 2, 1]); assert.deepEqual(drillsFor(now(rec("toe_touch", { value: 2 })), p()), []); assert.equal(drillSession({}, p()), null);
  const sore = build(drillSession(l, p({ sore: ["ankle"] })), p({ sore: ["ankle"] })); assert.ok(!sore.moves.some((m) => m.id === "ankle-rock"));
});
test("a lift that needs more range waits, but never for someone who already does it", () => {
  const l = now(rec("overhead_squat", { value: 1 })), w = waiting(l); assert.deepEqual(w.flatMap((x) => x.ids), ["barbell-squat"]); const me = p({ wait: new Set(["barbell-squat"]) }); assert.ok(!usable(exercise("barbell-squat"), me)); assert.ok(usable(exercise("goblet-squat"), me));
  assert.deepEqual(waiting(l, new Set(["barbell-squat"])), []); assert.deepEqual(waiting(now(rec("overhead_squat", { value: 2 }))), []); assert.ok(waiting(now(rec("wall_angel", { value: 0 }))).flatMap((x) => x.ids).includes("barbell-press")); assert.deepEqual(waiting(now(rec("wall_angel", { value: 1 }))), []);
  assert.ok(!canTest(testById("toe_touch"), p({ sore: ["lower_back"] }))); assert.ok(canTest(testById("rotation"), p({ sore: ["knee"] })));
});
