// The daily line, and rest times that remember.
import test from "node:test";
import assert from "node:assert/strict";
import { LINES, lineFor } from "../js/data/lines.js";
import { addDays } from "../js/dates.js";
import { keepRest, restOf, skipped } from "../js/rest.js";
import { phone } from "./helpers.js";

test("sixty lines, short, kind and never about a day off", () => {
  assert.equal(LINES.length, 60); assert.equal(new Set(LINES).size, 60);
  for (const l of LINES) { assert.ok(l.length <= 70, l); assert.ok(!/miss|skip|fail|pain|guilt|excuse|lazy|quit|weak|cheat|burn|fat|skinny|ugly|\bman\b|\bmen\b|\bgirl|no days off|—/i.test(l), l); assert.ok(/[.]$/.test(l), l); }
});
test("one line a day, all sixty before any repeats", () => {
  const got = Array.from({ length: 60 }, (_, i) => lineFor(addDays("2027-01-01", i))); assert.equal(new Set(got).size, 60); assert.equal(lineFor("2027-01-01"), lineFor("2027-01-01")); assert.ok(LINES.includes(lineFor("2025-06-01")), "a phone with the wrong date still gets a line");
});
test("a changed rest is remembered for that exercise, and a short session stays short", () => {
  phone(); const it = { id: "barbell-squat", rest: 180 }; assert.equal(restOf(it), 180); assert.equal(keepRest(it, 15), 195); assert.equal(restOf({ id: "barbell-squat", rest: 180 }), 195); assert.equal(restOf({ id: "barbell-squat", rest: 60 }, true), 60); assert.equal(restOf({ id: "deadlift", rest: 180 }), 180);
  const low = { id: "plank", rest: 20 }; assert.equal(keepRest(low, -15), 15); assert.equal(keepRest({ ...low, rest: 15 }, -15), 15); assert.equal(keepRest({ id: "deadlift", rest: 595 }, 15), 600);
});
test("rest is part of the lift, said once after two heavy rests in a row are cut short", () => {
  let n = 0; const cut = (total, gone) => { const r = skipped(n, { total, left: total - gone }); n = r.run; return r.say; };
  assert.equal(cut(180, 20), false); assert.equal(cut(180, 30), true); assert.equal(cut(180, 30), false, "it doesn't go on about it"); n = 0; cut(180, 20); assert.equal(cut(180, 170), false, "a full rest starts the count again"); assert.equal(cut(180, 20), false); n = 0; cut(60, 5); assert.equal(cut(60, 5), false, "short rests can be skipped freely");
});
