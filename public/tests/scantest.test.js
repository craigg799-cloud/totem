// The scanner's test on real people: when it passes, when it doesn't, and carrying numbers from phone to phone.
import test from "node:test";
import assert from "node:assert/strict";
import { leanCheck, limitOf, merge, NEED, pack, unpack, verdict, WHO } from "../js/engine/scantest.js";
import { MEASURES } from "../js/engine/scan.js";

const steady = { shoulderTiltDeg: 2, hipTiltDeg: 1, headForwardDeg: 12, shouldersForwardPct: 4, kneeGapRatio: 1 }, each = (n, wobble = () => 0, phones = 5) => Array.from({ length: n }, (_, p) => [1, 2, 3].map((k) => ({ phone: `ph0${p % phones}`, model: "Phone", who: WHO[p % 10], n: k, on: "2027-01-05", fps: 11, values: Object.fromEntries(Object.entries(steady).map(([id, v]) => [id, v + wobble(id, p, k)])) }))).flat(), line = (rows, id) => verdict(rows).lines.find((l) => l.id === id);
test("it waits for ten people on five phones before it says anything", () => {
  assert.deepEqual(verdict([]), { people: 0, phones: 0, enough: false, more: { people: 10, phones: 5 }, lines: verdict([]).lines }); const four = verdict(each(4)); assert.deepEqual([four.people, four.phones, four.more.people, four.more.phones], [4, 4, 6, 1]); assert.ok(four.lines.every((l) => l.state === "waiting" && l.people === 4)); assert.equal(verdict(each(10, undefined, 3)).enough, false, "ten people on three phones isn't enough"); assert.equal(verdict(each(10).filter((r) => r.n < 3)).people, 0, "two scans aren't three");
});
test("a line passes when nine in ten people read the same three times, inside the scanner's own limits", () => {
  const good = verdict(each(10, (id, p, k) => (k === 2 ? 0.8 * limitOf(id) : 0))); assert.ok(good.enough && good.lines.every((l) => l.state === "steady" && l.within === 10), JSON.stringify(good.lines)); assert.ok(Math.abs(good.lines[0].typical - 2.4) < 0.01);
  const off = (n) => each(10, (id, p, k) => (id === "hipTiltDeg" && p < n && k === 3 ? 4.5 : 0)); assert.equal(line(off(1), "hipTiltDeg").state, "steady", "one odd person in ten"); assert.equal(line(off(2), "hipTiltDeg").state, "unsteady"); assert.equal(line(off(2), "shoulderTiltDeg").state, "steady", "and it's each line on its own"); assert.equal(line(off(2), "hipTiltDeg").worst, 4.5);
});
test("a line that often gives no reading at all doesn't pass either", () => { const rows = each(10).map((r, i) => (i < 12 && r.n === 1 ? { ...r, values: { ...r.values, headForwardDeg: undefined } } : r)); const l = line(rows, "headForwardDeg"); assert.equal(l.people, 6); assert.equal(l.state, "unsteady"); });
test("numbers travel from phone to phone as text, and nothing odd gets in", () => {
  const rows = each(3), text = pack(rows); assert.match(text, /no pictures and no names/); assert.deepEqual(unpack(text), rows); assert.deepEqual(unpack(`Here you go:\n${text}\nThanks!`), rows); assert.equal(merge(rows, unpack(text)).length, 9, "pasting twice doesn't count twice"); assert.equal(merge(each(2), each(4)).length, 12);
  for (const bad of ["", "hello", "{}", '{"v":2,"rows":[]}', text.replace('"A"', '"Alice"'), text.replace('"ph00"', '"<img src=x>"'), text.replace('"shoulderTiltDeg":2', '"shoulderTiltDeg":"2"'), text.replace("shoulderTiltDeg", "weightKg")]) assert.equal(unpack(bad), null, bad.slice(0, 40));
});
test("the lean check", () => { const at = (lean, v) => ({ lean, values: { shoulderTiltDeg: v, hipTiltDeg: v / 2 } }); assert.equal(leanCheck(null, at(5, 1)), null); assert.equal(leanCheck(at(0, 1), at(1.5, 1)), "more"); assert.equal(leanCheck(at(0.4, 1.2), at(5.4, 1.9)), "good"); assert.equal(leanCheck(at(0.4, 1.2), at(5.4, -8.8)), "bad", "what a phone that leans the wrong way would show"); assert.equal(NEED.scans, 3); assert.equal(Object.keys(MEASURES).length, 5); });
