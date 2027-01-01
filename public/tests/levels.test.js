import test from "node:test";
import assert from "node:assert/strict";
import { BLOCKS, higher, milestones, rate, standing, totem } from "../js/engine/levels.js";
import { LEVELS, lines } from "../js/engine/strength.js";
import { addDays } from "../js/dates.js";

const man = { sex: "male", age: 30, height: 180, weight: 80, level: "Beginner" }, woman = { sex: "female", age: 34, height: 165, weight: 78, level: "Beginner" }, mon = "2027-01-04";
const set = (id, kg, reps, clean = true) => ({ exerciseId: id, kind: "work", ...(kg == null ? {} : { kg }), reps, rir: 2, clean, fullRange: clean }), day = (i, ...sets) => ({ id: `s${i}`, on: addDays(mon, i), sets }), at = (p, ...s) => standing(s, p);
const big = (p, L, o = {}) => ({ squat: "barbell-squat", hinge: "deadlift", push: "flat-barbell-bench", overhead: "barbell-press", pull: "barbell-row", ...o }), lift = (p, pattern, L, clean) => set(big(p)[pattern], Math.ceil((lines(pattern, p)[L] * 30) / 35 * 2) / 2, 5, clean);

test("a level needs two clean sessions in three patterns, and nothing less", () => {
  for (const p of [man, woman]) for (const L of [0, 1, 2]) {
    const three = ["squat", "hinge", "push"].map((k) => lift(p, k, L)), name = LEVELS[L + 1]; assert.equal(at(p, day(0, ...three), day(3, ...three)).level, name); assert.equal(at(p, day(0, ...three)).level, LEVELS[0], "once isn't enough"); assert.equal(at(p, day(0, ...three), { ...day(0, ...three), id: "again" }).level, LEVELS[0], "nor twice on one day");
    const two = three.slice(0, 2); assert.equal(at(p, day(0, ...two), day(3, ...two)).level, LEVELS[0], "two patterns aren't enough"); const scruffy = ["squat", "hinge", "push"].map((k) => lift(p, k, L, false)); assert.equal(at(p, day(0, ...three), day(3, ...scruffy)).level, LEVELS[0], "and it has to be clean"); assert.equal(at(p, day(0, ...three), day(3, ...three.map((x) => ({ ...x, clean: undefined })))).level, LEVELS[0]);
  }
});
test("press-ups and pull-ups count, and so do close cousins of the big lifts, for a little less", () => {
  const body = [set("pull-up", 0, 5), set("push-up", null, 15), set("goblet-squat", 48, 8)]; const s = at(man, day(0, ...body), day(3, ...body)), by = Object.fromEntries(s.patterns.map((x) => [x.id, x])); assert.equal(by.pull.level, 1); assert.equal(by.push.level, 1); assert.equal(by.squat.level, 1); assert.equal(s.level, "Intermediate");
  const added = [set("pull-up", 20, 5)]; assert.ok(at(man, day(0, ...added), day(3, ...added)).patterns.find((x) => x.id === "pull").score > by.pull.score); const many = [set("barbell-squat", 60, 20)]; assert.equal(at(man, day(0, ...many), day(3, ...many)).patterns[0].score, 0, "weights over ten reps don't count");
});
test("a line that's been crossed stays crossed if their weight changes", () => { const three = ["squat", "hinge", "push"].map((k) => lift(man, k, 0)), s = [day(0, ...three), day(3, ...three)], heavier = { ...man, weight: 100 }; assert.equal(standing(s, heavier, { weightOn: () => 80 }).level, "Intermediate"); assert.equal(standing(s, heavier).level, "Beginner"); });
test("the score runs smoothly through all three lines", () => { const L = [50, 80, 110]; assert.deepEqual([17.5, 50, 65, 80, 95, 110, 200].map((v) => Math.round(rate(v, L))), [0, 100, 150, 200, 250, 300, 300]); let last = -1; for (let v = 0; v < 130; v += 0.5) { const r = rate(v, L); assert.ok(r >= last); last = r; } });
test("what they told us stands until the log shows more", () => { assert.equal(higher("Advanced", "Beginner"), "Advanced"); assert.equal(higher("Beginner", "Intermediate"), "Intermediate"); });

test("the Totem needs strength and weeks, a block at a time, and never loses one", () => {
  assert.equal(BLOCKS.length, 12); assert.deepEqual([totem(0, 0, false).n, totem(0, 0, true).n, totem(300, 0, true).n, totem(0, 99, true).n], [0, 1, 1, 1]); assert.equal(totem(40, 2, true).now.name, "Oak 2"); assert.equal(totem(100, 6, true).now.name, "Stone 1"); assert.equal(totem(368, 56, true).next, null); const elite = (n) => { const l = ["squat", "hinge", "push", "overhead", "pull"].slice(0, n).map((k) => lift(man, k, 2)); return totem(at(man, day(0, ...l), day(3, ...l)).score, 99, true).now.name; }; assert.deepEqual([3, 4, 5].map(elite), ["Gold 1", "Gold 2", "Gold 3"], "the last blocks are every pattern at Elite");
  const t = totem(40, 1, true); assert.deepEqual([t.next.name, t.needs.strength, t.needs.weeks], ["Oak 2", true, 1]); let last = 0; for (let w = 0; w <= 60; w++) { const n = totem(w * 6.5, w, true).n; assert.ok(n >= last && n <= 12); last = n; } assert.equal(last, 12); for (let i = 1; i < 12; i++) assert.ok(BLOCKS[i].score > BLOCKS[i - 1].score && BLOCKS[i].weeks > BLOCKS[i - 1].weeks);
});
test("milestones carry the day they happened, and the bodyweight ones can be left out", () => {
  const s = Array.from({ length: 26 }, (_, i) => day(i * 2, set("push-up", null, i < 3 ? 0 : 1), set("barbell-squat", i < 20 ? 60 : 80, 3))), m = milestones(s, man), on = (id) => m.find((x) => x.id === id)?.on; assert.deepEqual([on("one"), on("n10"), on("n25"), on("n50")], [s[0].on, s[9].on, s[24].on, undefined]); assert.equal(on("pushup"), s[3].on); assert.equal(on("squat1"), s[20].on); assert.ok(!milestones(s, man, { body: false }).some((x) => /bodyweight/.test(x.name)));
  const w = ["kept", "kept", "forgiven", "kept", "kept", "thin", "kept"].map((state, i) => ({ state, monday: addDays(mon, 7 * i) })); assert.equal(milestones(s, man, { weeks: w }).find((x) => x.id === "run4").on, addDays(mon, 28));
});
