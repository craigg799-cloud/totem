import test from "node:test";
import assert from "node:assert/strict";
import { blockOn, canJoin, CHOICES, extraFor, focusSets, phaseNow, PHASES, weakest } from "../js/engine/track.js";
import { fill } from "../js/engine/programmes.js";
import { programme } from "../js/data/programmes.js";
import { problems } from "../js/schema.js";
import { addDays } from "../js/dates.js";
import { POSES } from "../js/poses.js";

const p = { sex: "male", age: 30, height: 181, weight: 88, days: 5, minutes: 90, kit: "gym", goal: "big", level: "Elite", flags: [], sore: [], daysOff: 0, units: "metric" }, mon = "2027-01-04";
// hard sets a week for a muscle as the main one, doing every session of a programme once
const weekly = (id, focus) => { const out = {}; for (const s of programme(id).sessions) for (const it of fill(s, p, { focus: extraFor(programme(id), focus) }).items) { const m = it.ex.muscles.main[0]; out[m] = (out[m] || 0) + it.sets + (it.back?.sets || 0); } return out; };

test("the track opens at Elite and never under 18", () => { assert.equal(canJoin(p, "Elite"), true); for (const level of ["Beginner", "Intermediate", "Advanced"]) assert.equal(canJoin(p, level), false); assert.equal(canJoin({ ...p, age: 17 }, "Elite"), false); for (const f of ["pregnant", "foodHistory", "heart"]) assert.equal(canJoin({ ...p, flags: [f] }, "Elite"), false, f); });
test("weak points get the extra sets, and everything else drops to a holding dose", () => {
  for (const focus of [["side_delts", "hamstrings"], ["chest", "calves"], ["lats", "quads"]]) { const was = weekly("high-volume"), now = weekly("high-volume", focus); for (const m of focus) assert.ok(now[m] >= was[m] + 2 && now[m] <= 22, `${m}: ${was[m]} to ${now[m]}`); const rest = Object.keys(was).filter((m) => !focus.includes(m)); assert.ok(rest.every((m) => (now[m] || 0) <= was[m])); assert.ok(rest.reduce((n, m) => n + was[m] - (now[m] || 0), 0) >= 6); }
  assert.equal(focusSets(5, { muscles: { main: ["chest"] } }, { chest: 1 }), 5); assert.equal(focusSets(2, { muscles: { main: ["abs"] } }, { chest: 1 }), 2);
});
test("the two furthest behind are suggested, and a block lasts six weeks", () => {
  const w = weakest([["squat", 340], ["hinge", 310], ["push", 300], ["overhead", 180], ["pull", 250]].map(([id, score]) => ({ id, score }))); assert.deepEqual(w, ["side_delts", "lats"]); assert.ok(w.every((m) => CHOICES.includes(m)));
  const plan = { id: "plan", version: 1, source: { kind: "engine" }, programmeId: "high-volume", startedOn: mon, perWeek: 5, focus: w, focusOn: mon, phase: { n: 0, on: mon } }; assert.deepEqual(problems("totem:plan", plan), []); assert.equal(blockOn(plan, addDays(mon, 41)).week, 6); assert.equal(blockOn(plan, addDays(mon, 42)), null);
  const ph = (d) => phaseNow(plan, addDays(mon, d)); assert.deepEqual([ph(0).name, ph(0).week, ph(80).done, ph(84).done, ph(84).next.mode], ["Build", 1, false, true, "hold"]); assert.deepEqual(PHASES.map((x) => x.mode), ["surplus", "hold", "deficit", "hold"]);
});
test("six poses, each with three short lines", () => { assert.equal(POSES.length, 6); for (const o of POSES) { assert.equal(o.say.length, 3); for (const l of o.say) assert.ok(l.length <= 60, l); } });
