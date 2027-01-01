// The mobility sessions: real moves, honest times, and nothing that loads a sore joint.
import test from "node:test";
import assert from "node:assert/strict";
import { MOBILITY, MOVES } from "../js/data/mobility.js";
import { exercise } from "../js/data/exercises.js";
import { MUSCLES } from "../../js/muscles.js";
import { at, build, restDayPick, skipTo, warmupFor } from "../js/engine/mobility.js";
const p = (o = {}) => ({ level: "Beginner", kit: "none", equipment: [], sore: [], flags: [], ...o }), JOINTS = ["knee", "lower_back", "shoulder", "elbow", "wrist", "hip", "ankle", "neck"];

test("fourteen sessions, every move real, and the time on the label is the time it takes", () => {
  assert.equal(MOBILITY.length, 14); const ids = new Set(MUSCLES.map((m) => m.id));
  for (const s of MOBILITY) for (const [names] of [...s.moves, ...(s.finish ? [s.finish] : [])]) for (const id of names.split("|")) assert.ok(MOVES[id] || exercise(id), `${s.id}: ${id}`);
  for (const [id, m] of Object.entries(MOVES)) { assert.ok(!exercise(id), `${id} is in both`); assert.equal(m.cues.length, 2, id); for (const c of m.cues) assert.ok(c.length <= 100, c); assert.ok(m.lit.every((x) => ids.has(x)), `${id}: ${m.lit}`); assert.ok(m.flags.every((f) => JOINTS.includes(f)), id); }
  for (const s of MOBILITY) for (const kit of ["none", "gym"]) { const b = build(s.id, p({ kit })); assert.ok(Math.abs(b.total / 60 - s.minutes) <= s.minutes * 0.13, `${s.id} at ${kit}: ${(b.total / 60).toFixed(1)} minutes, says ${s.minutes}`); assert.equal(b.left.length, 0, `${s.id}: ${b.left}`); }
});
test("a sore joint is never loaded, and there's still a session left", () => {
  for (const j of JOINTS) for (const s of MOBILITY) { const b = build(s.id, p({ sore: [j] })); assert.ok(b.moves.length >= Math.ceil(s.moves.length * 0.5), `${s.id} with a sore ${j}: ${b.moves.length} moves`); for (const m of b.moves) { const f = MOVES[m.id]?.flags || exercise(m.id).flags; assert.ok(!f.includes(j), `${s.id}: ${m.id} loads a sore ${j}`); } }
  { const b = build("hips", p({ sore: ["knee"] })); assert.deepEqual(b.left, ["Kneeling hip stretch"]); assert.ok(b.moves.some((m) => m.id === "glute-bridge")); }
  for (const s of MOBILITY) assert.ok(!build(s.id, p({ flags: ["pregnant"] })).moves.some((m) => MOVES[m.id]?.floor), `${s.id} has nobody pregnant lying on their back`);
});
test("the timeline gives time to get ready and to swap sides", () => {
  const b = build("squat", p()), s = (t) => at(b, t); assert.deepEqual([s(0).ready, s(0).move.id, s(5).ready, s(49.9).move.id, s(50).ready, s(50).move.id], [true, "march", false, "march", true, "leg-swing"]); assert.deepEqual([s(56).side, s(81).swap, s(85).side, s(85).ready], [1, true, 2, false]); assert.ok(s(b.total).done);
  let sec = 0, seen = []; while (!at(b, sec).done) { seen.push(at(b, sec).move.id); sec = skipTo(b, sec, 1); } assert.deepEqual(seen, b.moves.map((m) => m.id)); assert.equal(at(b, skipTo(b, 60, -1)).move.id, "march", "straight back to the one before"); assert.equal(at(b, skipTo(b, 75, -1)).move.id, "leg-swing", "or to the start of this one");
});
test("the right warm-up for the lift, and a different loosen-up each rest day", () => {
  assert.deepEqual(["barbell-squat", "deadlift", "flat-barbell-bench", "overhead-press", "barbell-row", "plank"].map((id) => warmupFor(exercise(id))), ["squat", "hinge", "press", "press", "pull", "full"]); assert.equal(warmupFor(undefined), "full");
  assert.equal(new Set(["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07"].map(restDayPick)).size, 4);
});
