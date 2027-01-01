import test from "node:test";
import assert from "node:assert/strict";
import { buildToday, dayKind, nextUp } from "../js/engine/today.js";
import { afterSet, nextFor } from "../js/engine/progress.js";
import { exercise } from "../js/data/exercises.js";
import { dose } from "../js/engine/programmes.js";
import { personOf } from "../js/engine/person.js";
import { blankProfile } from "../js/profile.js";

const nina = { sex: "female", age: 34, height: 165, weight: 78, days: 3, minutes: 40, kit: "gym", goal: "lean", level: "Beginner", flags: [], sore: [], daysOff: 0, units: "metric" };
const plan = { programmeId: "foundations", startedOn: "2027-01-04", perWeek: 3 };
const did = (on, key, sets) => ({ id: on, on, programmeId: "foundations", sessionKey: key, sets });
const sets = (id, ...list) => list.map(([kg, reps, feel]) => ({ exerciseId: id, kind: "work", kg, reps, feel, rir: { light: 4, spot: 2, heavy: 0 }[feel] }));

test("skipping every question still gives a session that starts", () => {
  const p = { ...personOf(blankProfile(), null), units: "metric" }, t = buildToday({ plan, goal: null, sessions: [], person: p, day: "2027-01-04" });
  assert.equal(t.name, "Foundations A"); assert.ok(t.items.length >= 4); for (const it of t.items) { assert.ok(it.target.why); if (it.ex.start) assert.ok(it.target.kg >= 0, it.id); assert.ok(it.target.reps > 0); }
});

test("the queue keeps its place, whatever days were missed", () => {
  assert.equal(nextUp(plan, [], nina).index, 0); assert.equal(nextUp(plan, [did("2027-01-04", "a", [])], nina).index, 1);
  assert.equal(nextUp(plan, [did("2027-01-04", "a", []), did("2027-01-19", "b", [])], nina).index, 0);
  assert.equal(nextUp(plan, [did("2026-12-01", "a", [])], nina).index, 0, "sessions from before this plan don't count");
});

test("the day knows whether to train, rest or say well done, and short sessions count", () => {
  const k = (sessions, day, p = nina) => dayKind({ plan, sessions, person: p, day });
  assert.deepEqual([k([], "2027-01-04").kind, k([], "2027-01-04").first], ["train", true]); const mon = did("2027-01-04", "a", []);
  assert.equal(k([mon], "2027-01-04").kind, "done"); assert.deepEqual([k([mon], "2027-01-05").kind, k([mon], "2027-01-05").why], ["rest", "yesterday"]); assert.equal(k([mon], "2027-01-06").kind, "train"); assert.equal(k([mon], "2027-01-05", { ...nina, level: "Intermediate" }).kind, "train");
  const three = [mon, did("2027-01-06", "b", []), { ...did("2027-01-08", "a", []), express: true }]; assert.deepEqual([k(three, "2027-01-10").kind, k(three, "2027-01-10").why], ["rest", "week"]); assert.equal(k(three, "2027-01-11").kind, "train");
});

test("calibration moves in double steps until the weight lands", () => {
  const ex = exercise("goblet-squat"), item = dose({ sets: 3, lo: 8, hi: 8, minRir: 2 }, ex, nina);
  const after = (kg, feel, goes, reps = 8) => afterSet(item, { kg, reps }, feel, goes, "metric");
  assert.equal(nextFor(item, nina, []).kg, 10); assert.equal(after(10, "light", 0).kg, 14); assert.equal(after(10, "light", 1).kg, 12, "a quarter at most on the second go"); assert.equal(after(14, "spot", 0).kg, 14); assert.equal(after(14, "heavy", 0).kg, 10); assert.equal(after(22, "light", 5).kg, 24);
  assert.deepEqual([after(14, "light", 5).kg, after(14, "light", 5).reps], [14, 10], "once the weight is known, a big jump waits for reps"); assert.equal(afterSet(item, { kg: 22, reps: 8 }, "light", 5, "metric", true).kg, 22, "an easy week stays easy");
  assert.equal(nextFor(item, nina, [did("2027-01-04", "a", sets("goblet-squat", [10, 8, "light"], [14, 8, "light"], [18, 8, "light"]))]).kg, 22);
  assert.equal(nextFor(item, nina, [did("2027-01-04", "a", sets("goblet-squat", [14, 8, "spot"], [14, 6, "heavy"]))]).kg, 10);
});

test("a short session is the same session, cut down, with the same targets", () => {
  const full = buildToday({ plan, goal: null, sessions: [], person: nina, day: "2027-01-04" }), ten = buildToday({ plan, goal: null, sessions: [], person: nina, day: "2027-01-04", minutes: 10 });
  assert.equal(ten.key, full.key); assert.ok(ten.minutes <= 10 && ten.express); for (const it of ten.items) assert.deepEqual(it.target, full.items.find((x) => x.id === it.id).target);
});
