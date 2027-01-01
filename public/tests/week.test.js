import test from "node:test";
import assert from "node:assert/strict";
import { dayKind, nextDays } from "../js/engine/week.js";
import { backFrom, comeBack, factsFor, gapBefore, onShift } from "../js/engine/timeoff.js";
import { buildToday } from "../js/engine/today.js";
import { nextFor } from "../js/engine/progress.js";
import { dose } from "../js/engine/programmes.js";
import { exercise } from "../js/data/exercises.js";
import { PROGRAMMES, programme } from "../js/data/programmes.js";
import { addDays, mondayOf } from "../js/dates.js";
import { problems } from "../js/schema.js";

const p = { sex: "female", age: 34, height: 165, weight: 78, days: 3, minutes: 40, kit: "gym", goal: "lean", level: "Beginner", flags: [], sore: [], daysOff: 0, units: "metric" }, fit = { ...p, level: "Intermediate", days: 4, minutes: 60 };
const plan = { programmeId: "foundations", startedOn: "2027-01-04", perWeek: 3 }, four = { programmeId: "upper-lower", startedOn: "2027-01-04", perWeek: 4 }, regular = { week: { pattern: "regular" } }, mon = "2027-01-04";
const squat = [8, 8, 8].map((reps) => ({ exerciseId: "goblet-squat", kind: "work", kg: 20, reps, feel: "spot", rir: 2, clean: true, fullRange: true })), bench = squat.map((x) => ({ ...x, exerciseId: "db-bench" }));
const did = (on, sessionKey, o = {}) => ({ id: on + sessionKey, on, programmeId: "foundations", sessionKey, title: "Session", sets: squat, ...o }), mark = (on, o) => ({ id: on, version: 1, source: { kind: "user" }, on, ...o });
const week = (o = {}) => nextDays({ plan, goal: null, sessions: [], person: p, profile: regular, marks: [], day: mon, ...o }), say = (l) => l.map((d) => (d.kind === "train" ? d.name.slice(-1) + (d.short ? "20" : "") : d.kind === "done" ? "done" : d.kind === "away" ? d.why : "-")).join(" ");

test("a beginner's three days land with a rest between each", () => { assert.equal(say(week()), "A - B - A - -"); assert.equal(say(week({ plan: { ...plan, perWeek: 4 } })), "A - B - A - B"); });
test("four days of upper and lower never work the same muscle two days running", () => { assert.equal(say(week({ plan: four, person: fit })), "A A B - B - -"); });

test("miss a day and the same session is simply next, with nothing doubled up", () => {
  assert.equal(say(week({ sessions: [did(mon, "a")], day: "2027-01-05" })), "- B - A - - B"); const late = week({ sessions: [did(mon, "a")], day: "2027-01-08" }); assert.equal(late[0].name, "Foundations B"); for (const d of late) assert.ok(!Array.isArray(d.index));
});

test("changing a rota mid-week moves only the days ahead", () => {
  const nights = { week: { pattern: "shifts", nights: true, rota: { on: 4, off: 4, start: "2027-01-06" } } }, sessions = [did(mon, "a"), did("2027-01-06", "b")], was = week({ sessions, day: "2027-01-07" }), now = week({ sessions, day: "2027-01-07", profile: nights });
  assert.notEqual(say(was), say(now)); const all = nextDays({ plan, goal: null, sessions, person: p, profile: nights, marks: [], day: mon }); assert.deepEqual([all[0].kind, all[2].kind], ["done", "done"], "what's been done stays put");
  for (const o of [was, now]) { let row = 0; for (const d of o) { row = d.kind === "train" ? row + 1 : 0; assert.ok(row <= 1); } }
});

test("legs the day after a night shift become twenty minutes, and days off are full", () => {
  const nights = { week: { pattern: "shifts", nights: true, rota: { on: 3, off: 4, start: mon } } }, d = week({ profile: nights }); assert.deepEqual(d.slice(0, 7).map((x) => x.facts.working), [true, true, true, false, false, false, false]);
  assert.deepEqual([d[0].short, d[2].short, d[4].short], [undefined, "night", undefined]); assert.equal(d[2].minutes, 20); assert.equal(week({ marks: [mark("2027-01-05", { night: true })] })[2].short, "night", "one odd night counts too");
});

test("one day can be short, busy, ill or off-grid, and the queue waits", () => {
  const m = [mark(mon, { free: 20 }), mark("2027-01-06", { free: 0 }), mark("2027-01-08", { away: "ill" })]; for (const x of m) assert.deepEqual(problems("totem:dayLog", x), []); assert.equal(say(week({ marks: m })), "A20 - - B ill A -");
  assert.equal(dayKind({ plan, goal: null, sessions: [], person: p, profile: regular, marks: [mark(mon, { away: "holiday" })], day: mon }).why, "holiday");
});

test("never more than the week's sessions, never more than three in a row, whatever the programme", () => {
  for (const g of PROGRAMMES) for (const perWeek of g.days) for (const level of ["Beginner", "Intermediate", "Advanced", "Elite"]) for (const pattern of [regular, { week: { pattern: "shifts", nights: true, rota: { on: 5, off: 2, start: "2026-12-30" } } }]) {
    const d = nextDays({ plan: { programmeId: g.id, startedOn: mon, perWeek }, goal: null, sessions: [], person: { ...p, level, minutes: 60 }, profile: pattern, marks: [], day: "2027-01-07", days: 14 }), by = {}; let row = 0;
    for (const x of d) { const t = x.kind === "train"; row = t ? row + 1 : 0; if (t) by[mondayOf(x.day)] = (by[mondayOf(x.day)] || 0) + 1; assert.ok(row <= (g.id === "gentle" ? 7 : level === "Beginner" ? 1 : 3), `${g.id} ${level}`); } for (const n of Object.values(by)) assert.ok(n <= perWeek); assert.ok(d.some((x) => x.kind === "train"));
  }
});

test("rotas work forwards and backwards from the first working day", () => { const w = { pattern: "shifts", rota: { on: 14, off: 7, start: "2027-01-11" } }; assert.deepEqual(["2027-01-10", "2027-01-11", "2027-01-24", "2027-01-25", "2027-02-01", "2026-12-21"].map((d) => onShift(w, d)), [false, true, true, false, true, true]); assert.equal(onShift({ pattern: "regular" }, mon), null); assert.equal(factsFor(null, [], mon).free, null); });

// ---- coming back
test("how long away decides how to come back", () => { assert.deepEqual([6, 7, 13, 14, 27, 28].map((n) => { const c = comeBack(n); return c && (c.ramp ? "ramp" : [c.load, c.sessions].join()); }), [null, "0.95,1", "0.95,1", "0.9,2", "0.9,2", "ramp"]); });

test("ten days off means one lighter session, then straight back to it", () => {
  const s = [did("2027-01-04", "a"), did("2027-01-06", "b"), did("2027-01-08", "a")], on = "2027-01-18", t = buildToday({ plan, goal: null, sessions: s, person: p, day: on, index: 0 }); assert.equal(gapBefore(s, on).gap, 10); assert.ok(t.rough && t.back); assert.equal(t.items[0].sets, 2); assert.equal(t.items[0].target.kg, 20);
  assert.match(t.items[0].target.why, /time off/); const after = [...s, did(on, "b", { roughDay: true })]; assert.equal(backFrom(after, "2027-01-20", plan), null); assert.equal(buildToday({ plan, goal: null, sessions: after, person: p, day: "2027-01-20", index: 0 }).rough, false);
});

test("a month off brings two easy weeks, and the old plan picks up where it stopped", () => {
  const s = [did("2026-11-02", "a", { on: "2026-11-02" }), did("2026-11-04", "b"), did("2026-11-06", "a")].map((x) => ({ ...x, programmeId: "upper-lower", sessionKey: x.sessionKey === "a" ? "upper-a" : "lower-a", sets: [...squat, ...bench] })), old = { programmeId: "upper-lower", startedOn: "2026-11-01", perWeek: 4 }, day = "2026-12-14", b = backFrom(s, day, old);
  assert.deepEqual([b.ramp, b.plan.programmeId, b.plan.was, b.left], [true, "return-ramp", "upper-lower", 6]); const t = buildToday({ plan: b.plan, goal: null, sessions: s, person: p, day }); assert.equal(t.name, "Return Ramp A"); for (const it of t.items) assert.ok(it.minRir >= 4);
  const q = t.items.find((x) => x.id === "goblet-squat"); assert.ok(q.target.kg <= 17, `${q.target.kg}`); let all = s; for (let i = 0; i < 6; i++) { assert.ok(backFrom(all, addDays(day, i * 2), old)?.ramp, `session ${i + 1}`); all = [...all, { ...did(addDays(day, i * 2), i % 2 ? "b" : "a"), programmeId: "return-ramp", roughDay: true }]; }
  assert.equal(backFrom(all, addDays(day, 12), old), null); const next = buildToday({ plan: old, goal: null, sessions: all, person: p, day: addDays(day, 12) }); assert.equal(next.name, "Lower A", "the queue never lost its place");
});

test("a lift not done for a month starts lighter, and after twelve weeks it's found again", () => {
  const it = dose({ sets: 3, lo: 8, hi: 12, minRir: 2 }, exercise("goblet-squat"), p), s = [did("2026-10-01", "a"), did("2026-10-03", "a"), did("2026-10-05", "a")], at = (day) => nextFor(it, p, s, { programmeId: "foundations", key: "a", day });
  assert.deepEqual([at("2026-10-08").kg, at("2026-11-05").kg, at("2027-01-05").kg, at("2027-01-05").goes], [20, 18, 16, 0]); assert.equal(programme("return-ramp").tier, "free");
});
