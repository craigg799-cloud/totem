// Breathing: the counts, and nobody who shouldn't hold their breath is ever asked to.
import test from "node:test";
import assert from "node:assert/strict";
import { BRACE, BREATHING, SAFE } from "../js/data/breathing.js";
import { at, braceFor, cycle, roundsFor, sessionFor, sessionsFor } from "../js/engine/breath.js";
import { rulesFor } from "../js/engine/goal.js";

test("seven sessions and a lesson, all slow enough to be safe", () => {
  assert.equal(BREATHING.length, 7); assert.equal(new Set(BREATHING.map((b) => b.id)).size, 7);
  for (const b of BREATHING) { const c = cycle(b); assert.ok(c >= 10 && c <= 16, `${b.id}: ${c} seconds a breath`); assert.ok(b.rounds || b.minutes.every((m) => m <= 5), b.id); for (const [w, s, z] of b.steps) assert.ok(w && s >= 1 && z >= 0 && z <= 1, b.id); assert.equal(!!b.held, b.steps.some(([w]) => /hold|brace/i.test(w)), b.id); }
  assert.match(SAFE, /water/); assert.match(SAFE, /driving/); assert.match(SAFE, /dizzy/);
});
test("high blood pressure, a heart condition or pregnancy hides every held breath", () => {
  for (const flag of ["bloodPressure", "heart", "pregnant"]) assert.equal(rulesFor({ flags: [flag], age: 30 }).breathHolds, false, flag);
  const plain = sessionsFor(false); assert.deepEqual(plain.map((b) => b.id), ["slow", "sigh", "sleep", "between", "downshift"]); for (const b of plain) assert.ok(!b.steps.some(([w]) => /hold|brace/i.test(w)), b.id);
  assert.equal(sessionFor("box", false), null); assert.equal(sessionFor("sleep", false).dark, true); assert.ok(braceFor(true).steps.some((x) => /^Hold that/.test(x))); assert.ok(!braceFor(false).steps.some((x) => /^Hold/.test(x)) && braceFor(false).steps.some((x) => /Never hold it/.test(x))); assert.equal(BRACE.steps.length, BRACE.plain.length);
});
test("the circle is always at the right step", () => {
  const box = sessionFor("box", true), n = roundsFor(box, 2); assert.equal(n, 8); assert.deepEqual([0, 3.9, 4, 8.2, 12, 15.9, 16].map((t) => at(box, n, t).word), ["In", "In", "Hold", "Out", "Hold", "Hold", "In"]);
  assert.equal(at(box, n, 17).round, 2); assert.equal(at(box, n, 0).left, 128); assert.ok(at(box, n, 128).done); assert.ok(Math.abs(at(box, n, 5).stepLeft - 3) < 1e-9);
  const sigh = sessionFor("sigh", true); assert.deepEqual([0, 3, 4].map((t) => at(sigh, 1, t).word), ["In", "And a bit more", "All the way out"]); for (const b of BREATHING) for (const m of b.minutes || []) assert.ok(Math.abs(roundsFor(b, m) * cycle(b) - m * 60) <= cycle(b) / 2 + 1e-9, `${b.id} ${m}`);
});
