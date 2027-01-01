import test from "node:test";
import assert from "node:assert/strict";
import { nameOrBlank } from "./helpers.js";
import { bedtimes, keepUp, mins, upFor } from "../js/engine/sleep.js";
import { TRAIN } from "../js/engine/supplements.js";
import { dayTimes, GAPS, SOURCE } from "../js/engine/times.js";

const lay = (up, o = {}) => dayTimes({ up, ...bedtimes(o.next || up, { age: o.age || 34, coffee: o.coffee !== false }), up, train: o.train || null, minutes: o.minutes || 45 }), say = (l) => l.map((x) => `${x.at} ${x.title}`);
test("an ordinary day off and an ordinary training day", () => {
  assert.deepEqual(say(lay("06:30")), ["07:15 Breakfast", "13:00 Lunch", "13:15 Last tea or coffee", "16:00 Snack, if you're hungry", "19:00 Dinner", "21:15 Phone down", "22:15 Lights out"]);
  const t = lay("06:30", { train: "17:00" }); assert.ok(t.some((x) => x.id === "before" && x.at === "15:45")); assert.ok(t.find((x) => x.id === "dinner").n >= mins("17:45") + GAPS.after);
});

test("on any shift: in order, nothing heavy just before training, and a clear hour and a half before bed", () => {
  assert.ok(nameOrBlank(SOURCE)); let n = 0;
  for (let u = 180; u <= 840; u += 30) for (const train of [null, ...Object.values(TRAIN).map(([, t]) => t)]) for (const minutes of [20, 45, 90]) for (const age of [16, 34, 70]) for (const shift of [0, -120, 120]) {
    const clock = (m) => `${String(Math.floor(((m + 1440) % 1440) / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, up = clock(u), l = lay(up, { train, minutes, age, next: clock(u + shift) }), at = (id) => l.find((x) => x.id === id)?.n, why = `${up} ${train} ${minutes} ${age} ${shift}: ${say(l).join(", ")}`; n++;
    assert.ok(l.every((x, i) => !i || x.n >= l[i - 1].n), why); assert.ok(l.every((x) => x.n >= u && x.n <= at("lights")), why); assert.ok(at("lights") - at("dinner") >= GAPS.bed, why); assert.ok(at("lunch") - at("breakfast") >= GAPS.apart && at("dinner") - at("lunch") >= GAPS.apart, why); if (at("coffee")) assert.ok(at("lights") - at("coffee") >= 540, why);
    if (train) { const T = at("train"); for (const m of ["breakfast", "lunch", "dinner", "snack"]) if (at(m) != null) assert.ok(at(m) <= T - GAPS.before || at(m) >= T + minutes + GAPS.after, why); assert.ok(at("lights") - T - minutes >= 90 - 15, why); } else assert.equal(at("train"), undefined);
  } assert.ok(n > 1000);
});

test("nobody under 18 is told about coffee, and today and tomorrow can differ", () => {
  assert.ok(!lay("07:00", { coffee: false }).some((x) => /coffee/i.test(x.title))); const off = { week: { pattern: "regular", nights: false, rota: null } }, k = keepUp(keepUp({}, "08:30", off, [], "2027-01-05"), "05:15", off, [], "2027-01-06"); assert.equal(upFor(k, off, [], "2027-01-05"), "08:30"); assert.equal(upFor(k, off, [], "2027-01-06"), "05:15");
});

test("any pair of mornings, however odd, gives a day in order or nothing at all", () => {
  const clock = (m) => `${String(Math.floor((m % 1440) / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; let none = 0, all = 0;
  for (let u = 0; u < 1440; u += 45) for (let n = 0; n < 1440; n += 45) for (const train of [null, "07:00", "12:30", "17:00", "19:30"]) for (const minutes of [20, 90]) {
    const l = lay(clock(u), { next: clock(n), train, minutes }), why = `${clock(u)} then ${clock(n)}, ${train} ${minutes}`; all++; if (!l) { none++; const on = (mins(bedtimes(clock(n), { age: 34 }).lights) - u + 1440) % 1440; assert.ok(on < 480, `${why}: nothing for a day ${on / 60} hours long`); continue; }
    assert.ok(l.every((x, i) => !i || x.n >= l[i - 1].n) && l.every((x) => x.n >= u && x.n <= l.find((y) => y.id === "lights").n), `${why}: ${say(l)}`); assert.ok(l.filter((x) => ["breakfast", "lunch", "dinner"].includes(x.id)).length === 3, why);
  } assert.ok(all > 9000 && none < all / 3, `${none} of ${all}`);
});
