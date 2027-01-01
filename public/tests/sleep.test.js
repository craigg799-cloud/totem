// Bedtimes worked back from the morning, and help around night shifts.
import test from "node:test";
import assert from "node:assert/strict";
import { bedtimes, isTime, keepUp, kindOf, NIGHTS, nightsFor, tipsFor, upFor } from "../js/engine/sleep.js";

const regular = { week: { pattern: "regular", nights: false, rota: null } }, shifts = { week: { pattern: "shifts", nights: false, rota: { on: 4, off: 4, start: "2027-01-04" } } }, changes = { week: { pattern: "changes", nights: false, rota: null } };
test("bedtime, screens and the last coffee all follow the time they're up", () => {
  assert.deepEqual(bedtimes("06:30", { age: 34 }), { up: "06:30", lights: "22:15", down: "21:15", coffee: "13:15", hours: 8 }); assert.equal(bedtimes("04:30", { age: 34 }).lights, "20:15"); assert.equal(bedtimes("10:00", { age: 34 }).lights, "01:45", "past midnight is fine");
  assert.equal(bedtimes("07:00", { age: 16 }).lights, "21:45", "teenagers need more"); assert.equal(bedtimes("07:00", { age: 70 }).lights, "23:15"); assert.equal(bedtimes("07:00", { coffee: false }).coffee, undefined); assert.equal(bedtimes("07:00").hours, 8);
  for (const [t, ok] of [["06:30", true], ["24:00", false], ["6:30", false], ["", false], [undefined, false]]) assert.equal(isTime(t), ok, t);
});
test("a working day and a day off each keep their own time, and one odd morning doesn't change the rest of the week by surprise", () => {
  assert.deepEqual(["2027-01-04", "2027-01-09"].map((d) => kindOf(regular, [], d)), ["work", "off"]); assert.deepEqual(["2027-01-09", "2027-01-12"].map((d) => kindOf(shifts, [], d)), ["off", "work"]); assert.equal(kindOf(changes, [], "2027-01-09"), "work"); assert.equal(kindOf(changes, [{ on: "2027-01-09", away: "holiday" }], "2027-01-09"), "off");
  let k = keepUp({}, "06:30", regular, [], "2027-01-04"); assert.equal(upFor(k, regular, [], "2027-01-05"), "06:30"); assert.equal(upFor(k, regular, [], "2027-01-09"), null); k = keepUp(k, "08:30", regular, [], "2027-01-09"); assert.equal(upFor(k, regular, [], "2027-01-10"), "08:30"); assert.equal(upFor(k, regular, [], "2027-01-11"), "06:30");
  k = keepUp(k, "05:15", regular, [], "2027-01-12"); assert.deepEqual(k.recent, ["05:15", "08:30", "06:30"]); assert.deepEqual(Object.keys(k.on), ["2027-01-12"], "old days are cleared out");
});
test("nights: the first, the next and the day after each get their own help", () => {
  const night = [{ on: "2027-01-05", night: true }, { on: "2027-01-06", night: true }], at = (d) => nightsFor(regular, night, d); assert.deepEqual(["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08"].map(at), [null, "first", "again", "after", null]);
  assert.equal(nightsFor(regular, [{ on: "2027-01-05", night: true }, { on: "2027-01-06", away: "ill" }], "2027-01-06"), null); for (const k of Object.keys(NIGHTS)) { assert.ok(tipsFor(k).length <= 5); assert.ok(!tipsFor(k, false).some((t) => /coffee/i.test(t)), "no coffee for anyone who shouldn't have it"); assert.ok(tipsFor(k).every((t) => typeof t === "string" && t.length < 90)); }
  assert.ok(tipsFor("first").some((t) => /Too tired to drive/.test(t)));
});
