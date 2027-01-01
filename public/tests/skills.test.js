import test from "node:test";
import assert from "node:assert/strict";
import { TREES, tree } from "../js/data/skills.js";
import { exercise } from "../js/data/exercises.js";
import { allTrees, daysMet, practise, skillDay, skillLevels, stepFor, target, treeState } from "../js/engine/skills.js";
import { buildToday } from "../js/engine/today.js";
import { nextFor } from "../js/engine/progress.js";
import { standing } from "../js/engine/levels.js";
import { addDays } from "../js/dates.js";
import { problems } from "../js/schema.js";

const man = { sex: "male", age: 30, height: 180, weight: 78, days: 3, minutes: 40, kit: "bar", goal: "strong", level: "Beginner", flags: [], sore: [], daysOff: 0, units: "metric" }, woman = { ...man, sex: "female", weight: 62 }, mon = "2027-01-04";
const did = (i, id, n, o = {}) => ({ id: `${i}${id}`, on: addDays(mon, i), programmeId: "skills", sessionKey: "push", sets: Array.from({ length: o.sets ?? 3 }, () => ({ exerciseId: id, kind: "work", ...(exercise(id).type === "time" ? { seconds: n } : { reps: n }), rir: 2, clean: o.clean ?? true, fullRange: o.clean ?? true })) });

test("five trees, 44 steps, each a real exercise with a standard, getting harder as they go", () => {
  assert.deepEqual(TREES.map((t) => t.steps.length), [9, 10, 9, 9, 7]); for (const t of TREES) t.steps.forEach((s, i) => { assert.deepEqual(problems("totem:skill", s), [], s.id); assert.ok(exercise(s.exerciseId), s.exerciseId); assert.equal(!!s.standard.seconds, exercise(s.exerciseId).type === "time", s.id); if (i) assert.ok(s.stars >= t.steps[i - 1].stars, s.id); assert.equal(s.tier, s.stars <= 2 ? "free" : "plus"); });
});
test("passing takes two separate clean days at the standard", () => {
  const s = tree("push").steps[1], at = (list, p = man) => treeState(tree("push"), list, p).steps[1].passed; assert.equal(at([did(0, "push-up", 12)]), false); assert.equal(at([did(0, "push-up", 12), did(3, "push-up", 12)]), true); assert.equal(at([did(0, "push-up", 12), { ...did(0, "push-up", 12), id: "b" }]), false, "twice in a day is one day");
  assert.equal(at([did(0, "push-up", 12), did(3, "push-up", 12, { clean: false })]), false); assert.equal(at([did(0, "push-up", 12), did(3, "push-up", 11)]), false); assert.equal(at([did(0, "push-up", 12), did(3, "push-up", 12, { sets: 2 })]), false); assert.equal(daysMet(s, [did(0, "push-up", 20)], man).length, 1);
});
test("women's reps apply on push and pull, and holds, legs and core are the same for everyone", () => {
  const eight = [did(0, "push-up", 8), did(3, "push-up", 8)]; assert.equal(treeState(tree("push"), eight, woman).steps[1].passed, true); assert.equal(treeState(tree("push"), eight, man).steps[1].passed, false); assert.equal(target(tree("push").steps[1], { ...man, sex: undefined }), 10);
  for (const id of ["legs", "core", "mobility"]) for (const s of tree(id).steps) assert.equal(target(s, man), target(s, woman), s.id); assert.equal(target(tree("pull").steps[4], woman), 5);
});
test("passing a hard step passes the ones below it, and free stops at two stars", () => {
  const s = [did(0, "pull-up", 5), did(3, "pull-up", 5)], t = treeState(tree("pull"), s, man, true); assert.equal(t.passed, 4); assert.equal(t.now.step, 5); assert.equal(treeState(tree("pull"), s, man, false).now, null);
  const fresh = treeState(tree("pull"), [], man, false); assert.equal(fresh.now.step, 1); assert.deepEqual(fresh.steps.map((x) => x.locked), [false, false, false, true, true, true, true, true, true, true]); assert.deepEqual(fresh.steps.map((x) => x.can).slice(0, 4), [true, true, true, false], "no jumping far ahead");
});
test("skill steps earn levels too: three stars is Intermediate, four Advanced, five Elite", () => {
  const two = (id, n) => [did(0, id, n), did(3, id, n)], s = [...two("pull-up", 5), ...two("wall-handstand", 45), ...two("low-box-pistol", 6)].map((x, i) => ({ ...x, id: String(i) })); assert.deepEqual(skillLevels(s, man), { pull: 1, overhead: 1, squat: 1 }); assert.equal(standing(s, man, { skills: skillLevels(s, man) }).level, "Intermediate"); assert.equal(skillLevels([...two("full-nordic", 5)], man).hinge, 3); assert.deepEqual(skillLevels(two("push-up", 12), man), {});
});
test("a practice is the step they picked, done first, and two that leave it alone", () => {
  const aim = (it) => nextFor(it, man, []); for (const t of TREES) for (const kit of ["gym", "home", "bar", "none"]) { const d = skillDay(t.id, [], { ...man, kit }, false, aim); assert.ok(d.items.length >= 2, `${t.id} ${kit}`); assert.ok(d.minutes <= 32); for (const it of d.items) { assert.ok(it.skill && it.lo >= 1 && it.lo <= it.hi && it.target.reps >= it.lo); } }
  const push = skillDay("push", [], man, false, aim); assert.equal(push.items[0].id, "counter-push-up"); assert.equal(stepFor("pull", [], { ...man, sore: ["shoulder"] }, false), null, "nothing on a sore shoulder"); const it = practise(tree("pull").steps[0], man); assert.deepEqual([it.lo, it.hi], [15, 30]);
});
test("Bar and Floor follows the trees, and moves on when a step is passed", () => {
  const plan = { programmeId: "bar-and-floor", startedOn: mon, perWeek: 3 }, go = (sessions, skills) => buildToday({ plan, goal: null, sessions, person: man, day: addDays(mon, 7), index: 0, skills }).items.map((x) => x.id); assert.deepEqual(go([]).slice(0, 2), ["counter-push-up", "dead-hang"]); assert.equal(go([did(0, "counter-push-up", 12), did(3, "counter-push-up", 12)])[0], "push-up");
  const all = ["counter-push-up", "push-up", "diamond-push-up"].flatMap((id) => [did(0, id, 12), did(3, id, 12)]).map((x, i) => ({ ...x, id: String(i) })); assert.equal(go(all, true)[0], "pike-push-up"); assert.notEqual(go(all, false)[0], "pike-push-up", "free carries on with moves they can do"); assert.equal(allTrees(all, man, false)[0].now, null);
});
