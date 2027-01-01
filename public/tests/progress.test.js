import test from "node:test";
import assert from "node:assert/strict";
import { afterSet, easeOff, estimate, feels, nextFor, topFor } from "../js/engine/progress.js";
import { buildToday, hardWeeks, liftsDown, weekKind } from "../js/engine/today.js";
import { shownMaxes, tooHard, tried } from "../js/engine/learn.js";
import { dose, fill } from "../js/engine/programmes.js";
import { stepUp } from "../js/engine/loads.js";
import { exercise } from "../js/data/exercises.js";
import { PROGRAMMES, programme } from "../js/data/programmes.js";
import { addDays, daysBetween } from "../js/dates.js";
import { problems } from "../js/schema.js";

const nina = { sex: "female", age: 34, height: 165, weight: 78, days: 3, minutes: 40, kit: "gym", goal: "lean", level: "Beginner", flags: [], sore: [], daysOff: 0, units: "metric" };
const marcus = { ...nina, sex: "male", age: 29, height: 181, weight: 84, days: 5, minutes: 60, goal: "big", level: "Advanced" };
const RIR = { light: 4, spot: 2, heavy: 0 };
// work("id", kg, [reps...], feel, clean): one lift in one session
const work = (id, kg, reps, feel = "spot", clean = true) => reps.map((n) => ({ exerciseId: id, kind: "work", ...(kg == null ? {} : { kg }), ...(exercise(id).type === "time" ? { seconds: n } : { reps: n }), feel, rir: RIR[feel], ...(clean == null ? {} : { clean, fullRange: clean }) }));
const on = (day, sets, o = {}) => ({ id: day, version: 1, source: { kind: "user" }, on: day, programmeId: "upper-lower", sessionKey: "upper-a", sets, ...o });
const item = (id, lo, hi, o = {}) => dose({ sets: 3, lo, hi, minRir: 2, ...o }, exercise(id), { ...nina, level: o.level || "Beginner" });
const before = (id, kg) => [on("2026-12-01", work(id, kg, [8, 8, 8])), on("2026-12-03", work(id, kg, [8, 8, 8]))];          // two goes, so calibration is over
const next = (it, sessions, p = nina, where) => { const { goes, ...t } = nextFor(it, p, sessions, where); return t; };

test("the worked examples: reps go up first, then the weight", () => {
  const it = item("flat-barbell-bench", 8, 12), then = (reps, feel, clean) => next(it, [...before(it.id, 40), on("2026-12-05", work(it.id, 40, reps, feel, clean))]);
  assert.deepEqual([then([8, 8, 8]).kg, then([8, 8, 8]).reps], [40, 9]);
  assert.deepEqual([then([12, 11, 10]).kg, then([12, 11, 10]).reps], [40, 11], "the weakest set decides");
  assert.deepEqual([then([12, 12, 12]).kg, then([12, 12, 12]).reps], [42.5, 8]); assert.match(then([12, 12, 12]).why, /goes up/);
});

test("a missed clean tick never adds weight", () => {
  const it = item("flat-barbell-bench", 8, 12), all = before(it.id, 40);
  for (const clean of [false, null]) for (const feel of ["spot", "light"]) assert.equal(next(it, [...all, on("2026-12-05", work(it.id, 40, [12, 12, 12], feel, clean))]).kg, 40, `${clean} ${feel}`);
  assert.match(next(it, [...all, on("2026-12-05", work(it.id, 40, [12, 12, 12], "spot", false))]).why, /Clean/); assert.match(next(it, [...all, on("2026-12-05", work(it.id, 40, [12, 12, 12], "spot", null))]).why, /Tick it clean/);
  const curl = item("dumbbell-curl", 10, 15); assert.ok(next(curl, [...before(curl.id, 10), on("2026-12-05", work(curl.id, 10, [18, 18, 18], "spot", null))]).kg > 10, "small lifts aren't asked, so they don't need it");
});

test("nothing left in hand means the weight stays, however many reps were done", () => {
  const it = item("flat-barbell-bench", 8, 12); assert.deepEqual([next(it, [...before(it.id, 40), on("2026-12-05", work(it.id, 40, [12, 12, 12], "heavy"))]).kg], [40]);
  const careful = { ...it, minRir: 3 }; assert.equal(next(careful, [...before(it.id, 40), on("2026-12-05", work(it.id, 40, [12, 12, 12], "spot"))]).kg, 40, "told to keep three in hand");
});

test("short once holds the weight, short twice takes ten per cent off", () => {
  const it = item("flat-barbell-bench", 8, 12), one = [...before(it.id, 60), on("2026-12-05", work(it.id, 60, [7, 6, 6], "heavy"))], two = [...one, on("2026-12-08", work(it.id, 60, [7, 7, 6], "heavy"))];
  assert.deepEqual([next(it, one).kg, next(it, one).reps], [60, 8]); assert.deepEqual([next(it, two).kg, next(it, two).reps], [52.5, 8]); assert.match(next(it, two).why, /10%/);
  const saved = [...one, on("2026-12-08", work(it.id, 60, [8, 8, 8])), on("2026-12-10", work(it.id, 60, [7, 7, 7], "heavy"))]; assert.equal(next(it, saved).kg, 60, "a good session in between clears the count");
});

test("a big jump to the next dumbbell waits for a few more reps", () => {
  const it = item("goblet-squat", 8, 12); assert.equal(topFor(it, 10, "metric"), 15); assert.equal(topFor(it, 30, "metric"), 12); assert.equal(topFor(item("flat-barbell-bench", 8, 12), 60, "metric"), 12);
  const then = (n) => next(it, [...before(it.id, 10), on("2026-12-05", work(it.id, 10, [n, n, n]))]); assert.deepEqual([then(12).kg, then(12).reps], [10, 13]); assert.match(then(12).why, /big jump/); assert.equal(then(15).kg, 12);
  assert.equal(topFor(item("goblet-squat", 8, 8), 14, "metric"), 11, "and a fixed range too");
});

test("the first two goes find the weight, and one good set at it isn't enough to move on", () => {
  const it = item("goblet-squat", 8, 8), a = [...work(it.id, 10, [8], "light"), ...work(it.id, 14, [8], "light"), ...work(it.id, 18, [8], "spot")];
  assert.deepEqual([next(it, [on("2026-12-01", a)]).kg, next(it, [on("2026-12-01", a)]).why], [18, "That's your weight. Every set there next time."]);
  assert.equal(next(it, [on("2026-12-01", work(it.id, 10, [8, 8, 8], "light"))]).kg, 14); assert.equal(next(it, [on("2026-12-01", work(it.id, 14, [8, 6], "heavy"))]).kg, 10); assert.equal(afterSet(it, { kg: 20, reps: 8 }, "light", 5, "metric").kg, 22);
});

test("each day keeps its own weights, and a new day starts from what's known", () => {
  const it = item("flat-barbell-bench", 8, 12), heavy = [on("2026-12-01", work(it.id, 80, [5, 5, 5])), on("2026-12-08", work(it.id, 82.5, [5, 5, 5])), on("2026-12-15", work(it.id, 85, [5, 5, 5]))], light = { programmeId: "upper-lower", key: "upper-b" };
  const t = next(it, heavy, nina, light); assert.equal(t.kg, 75); assert.match(t.why, /other days/); assert.equal(next({ ...it, lo: 5, hi: 5 }, heavy, nina, { programmeId: "upper-lower", key: "upper-a" }).kg, 87.5);
  const both = [...heavy, on("2026-12-17", work(it.id, 70, [12, 12, 12]), { sessionKey: "upper-b" }), on("2026-12-22", work(it.id, 87.5, [5, 5, 5]))]; assert.equal(next(it, both, nina, light).kg, 72.5);
});

test("trying the next weight and finding it heavy means a rep more first, not the same wall again", () => {
  const it = item("goblet-squat", 8, 8), s = [...before(it.id, 22), on("2026-12-05", [...work(it.id, 24, [7], "heavy"), ...work(it.id, 22, [8, 8])])], t = next(it, s); assert.deepEqual([t.kg, t.reps], [22, 9]); assert.equal(next(it, [...s, on("2026-12-08", work(it.id, 22, [9, 9, 9]))]).kg, 24);
});

test("sessions that were light on purpose don't pull the weights down", () => {
  const it = item("flat-barbell-bench", 8, 12), good = [...before(it.id, 60), on("2026-12-05", work(it.id, 60, [12, 12, 12]))];
  for (const flag of [{ deload: true }, { roughDay: true }]) assert.equal(next(it, [...good, on("2026-12-10", work(it.id, 52.5, [8, 8]), flag)]).kg, 62.5);
});

test("moves without a weight get longer, then harder", () => {
  const it = item("counter-push-up", 8, 12); assert.deepEqual([next(it, [on("2026-12-01", work(it.id, null, [10, 10, 10]))]).reps, next(it, [on("2026-12-01", work(it.id, null, [5, 5, 5], "heavy"))]).reps], [11, 6]);
  const p = { ...nina, kit: "none", goal: "strong" }, g = programme("bar-and-floor"), slot = (sessions) => { const q = { ...p, tried: tried(sessions), tooHard: tooHard(sessions, "2026-12-20") }; return fill(g.sessions[0], q, { aim: (x) => nextFor(x, q, sessions) }).items[0].id; };
  const first = slot([]), ex = exercise(first), top = ex.dose[1]; assert.equal(ex.start, undefined);
  const beaten = [on("2026-12-10", work(first, null, [top, top, top]))]; assert.ok(ex.swaps.harder.includes(slot(beaten)), `${first} gives way to ${slot(beaten)}`);
  const tooMuch = [...beaten, on("2026-12-15", work(slot(beaten), null, [1, 1, 1], "heavy"))]; assert.notEqual(slot(tooMuch), slot(beaten), "and comes back if the harder one was too much");
  assert.equal(slot([on("2026-12-10", work(first, null, [top, top, top], "spot", false))]), first, "not until it's clean");
  const gentle = fill(programme("gentle").sessions[0], { ...p, flags: ["pregnant"] }, { aim: (x) => nextFor(x, p, [on("2026-12-10", work("easy-walk", null, [5400]))]) }); assert.ok(gentle.items.some((x) => x.id === "easy-walk"), "a walk stays a walk");
});

test("outgrowing bodyweight adds a little weight", () => {
  const it = item("split-squat", 8, 12), t = next(it, [on("2026-12-01", work(it.id, 0, [12, 12, 12])), on("2026-12-03", work(it.id, 0, [12, 12, 12]))]); assert.ok(t.kg > 0); assert.match(t.why, /backpack/);
});

test("the buttons say what they mean for people who keep more in hand", () => {
  assert.equal(feels(2).spot.words, "1 to 3 left"); assert.equal(feels(3).spot.words, "3 to 5 left"); assert.ok(feels(3).spot.rir >= 3 && feels(4).spot.rir >= 4 && feels(3).heavy.rir < 3); for (const m of [0, 1, 2, 3, 4, 5]) for (const f of Object.values(feels(m))) assert.ok(f.rir >= 0 && f.rir <= 5);
});

// ---- easy weeks
const weeks = (n, per = 3, o = {}) => Array.from({ length: n }, (_, w) => Array.from({ length: per }, (_, i) => on(addDays("2026-08-03", w * 7 + i * 2), work("goblet-squat", 20, [8, 8, 8]), { id: `${w}-${i}`, programmeId: "foundations", sessionKey: i % 2 ? "b" : "a", ...o }))).flat();
const plan = { programmeId: "foundations", startedOn: "2026-08-03", perWeek: 3 };

test("every eighth week is easy for a beginner, sixth, fifth and fourth after that", () => {
  const due = (level) => { for (let n = 1; n < 12; n++) if (weekKind({ plan, sessions: weeks(n), person: { ...nina, level }, day: addDays("2026-08-03", n * 7) }).easy) return n + 1; }; assert.deepEqual(["Beginner", "Intermediate", "Advanced", "Elite"].map(due), [8, 6, 5, 4]);
});

test("a quiet week resets the count, and an easy week can't change halfway through", () => {
  const s = weeks(7), monday = addDays("2026-08-03", 49); assert.equal(weekKind({ plan, sessions: s, person: nina, day: monday }).easy, "planned");
  const during = [...s, on(monday, work("goblet-squat", 18, [8, 8]), { id: "x", deload: true })]; assert.equal(weekKind({ plan, sessions: during, person: nina, day: addDays(monday, 4) }).easy, "planned"); assert.equal(hardWeeks(plan, during, addDays(monday, 7)), 0, "and after it the count starts again");
  const gap = s.filter((x) => x.id[0] !== "5" || x.id === "5-0"); assert.equal(hardWeeks(plan, gap, monday), 1); assert.equal(weekKind({ plan, sessions: gap, person: nina, day: monday }).easy, null);
  assert.equal(weekKind({ plan: { ...plan, programmeId: "gentle" }, sessions: s, person: nina, day: monday }).easy, null);
});

test("an easy week is the same lifts, 60% of the sets, 90% of the weight and four reps in hand", () => {
  const t = buildToday({ plan, goal: null, sessions: weeks(7), person: nina, day: addDays("2026-08-03", 49) }), n = buildToday({ plan, goal: null, sessions: weeks(6), person: nina, day: addDays("2026-08-03", 42) }); assert.ok(t.deload && !n.deload);
  for (const it of t.items) { assert.equal(it.minRir, 4); assert.equal(it.sets, 2); assert.match(it.target.why, /Easy week/); } const squat = (x) => x.items.find((y) => y.ex.start?.line === "squat"); assert.ok(squat(t).target.kg < 22);
  const eased = easeOff({ ...item("flat-barbell-bench", 8, 12), target: { kg: 60, reps: 11 } }, nina); assert.deepEqual([eased.sets, eased.target.kg, eased.target.reps], [2, 52.5, 8]);
});

test("two big lifts slipping brings an easy week forward, one doesn't", () => {
  const s = (squat, bench) => [["2026-11-30", 100, 70], ["2026-12-07", squat, bench], ["2026-12-10", squat, bench]].map(([d, a, b]) => on(d, [...work("barbell-squat", a, [5, 5, 5]), ...work("flat-barbell-bench", b, [5, 5, 5])]));
  assert.equal(liftsDown(s(92.5, 65), "2026-12-14"), true); assert.equal(liftsDown(s(92.5, 70), "2026-12-14"), false); assert.equal(liftsDown(s(97.5, 67.5), "2026-12-14"), false, "a wobble under 5% is a wobble");
});

// ---- what the log teaches
test("first weights on new lifts come from the lifts already shown, trimmed", () => {
  const s = [on("2026-12-10", work("goblet-squat", 20, [8, 8, 8]))], m = shownMaxes(s, "2026-12-20"); assert.ok(Math.abs(m.squat - (20 * (1 + 10 / 30)) / 0.55 * 0.9) < 0.01); assert.deepEqual(shownMaxes(s, "2027-03-20"), {}, "and old news is dropped");
  assert.equal(nextFor(item("barbell-squat", 5, 5), { ...nina, maxes: m }, s).kg, 32.5); assert.equal(estimate({ sets: work("goblet-squat", 20, [14]) }, exercise("goblet-squat")), null, "sets over ten reps aren't trusted");
});

test("a simulated year: every weight is real, small steps, and never more than they can lift", () => {
  let grew = 0; for (const [who, p0] of [["nina", nina], ["marcus", marcus], ["home", { ...nina, kit: "home", days: 3 }]]) for (const g of PROGRAMMES) {
    if (["gentle", "return-ramp"].includes(g.id) || (who === "nina" && g.stars > 2) || (who === "home" && g.tier === "plus")) continue;
    const plan = { programmeId: g.id, startedOn: "2026-01-05", perWeek: Math.min(p0.days, g.days.at(-1)) }, truth = (ex, day) => (p0.sex === "male" ? { squat: 130, hinge: 160, push: 95, overhead: 60, pull: 85 } : { squat: 50, hinge: 62, push: 30, overhead: 20, pull: 32 })[ex.start.line] * ex.start.rel * (1 + 0.25 * daysBetween("2026-01-05", day) / 364);
    let sessions = []; const last = {};
    for (let w = 0; w < 52; w++) for (let i = 0; i < plan.perWeek; i++) {
      const day = addDays("2026-01-05", w * 7 + i), lately = sessions.slice(-60), p = { ...p0, maxes: shownMaxes(lately, day), tried: tried(lately), tooHard: tooHard(lately, day) }, t = buildToday({ plan, goal: { mode: "hold" }, sessions, person: p, day }), sets = [];
      assert.ok(t.items.length >= 3, `${who} ${g.id} ${day}`);
      for (const it of t.items) {
        const { kg, reps } = it.target; if (!it.ex.start) { for (let k = 0; k < it.sets; k++) sets.push(...work(it.id, null, [Math.min(reps, 25)])); continue; }
        assert.ok(Number.isFinite(kg) && kg >= 0, `${who} ${g.id} ${it.id} ${kg}`); const max = truth(it.ex, day), key = t.key + it.id;
        if (!it.ex.start.bodyweight && it.type === "load") { assert.ok(kg <= max * 1.02 + 2.6, `${who} ${g.id} ${it.id}: ${kg} kg against a max of ${max.toFixed(1)} on ${day}`); if (last[key]?.kg && !t.deload && !last[key].deload && last[key].goes > 2) assert.ok(kg <= stepUp(it.ex, last[key].kg, "metric", 1) + 0.01, `${who} ${g.id} ${it.id}: ${last[key].kg} to ${kg}`); last[key] = { goes: it.target.goes, deload: t.deload }; }
        let now = kg; for (let k = 0; k < it.sets; k++) { const can = it.ex.start.bodyweight || it.type === "time" ? reps + 2 : Math.max(0, Math.floor((max / Math.max(now, 0.5) - 1) * 30) - k * 0.5), did = it.type === "time" ? reps : Math.min(reps, Math.floor(can)), left = Math.floor(can) - did, feel = left >= 4 ? "light" : left >= 1 ? "spot" : "heavy"; sets.push(...work(it.id, now, [Math.max(0, did)], feel).map((s) => ({ ...s, rir: feels(it.minRir)[feel].rir }))); if (last[t.key + it.id]) last[t.key + it.id].kg = now; now = afterSet(it, { kg: now, reps }, feel, it.target.goes, "metric", t.deload).kg; }
      }
      const rec = on(day, sets, { programmeId: g.id, sessionKey: t.key, ...(t.deload ? { deload: true } : {}) }); if (w < 2) assert.deepEqual(problems("totem:session", rec), []); sessions.push(rec);
    }
    const lift = sessions.filter((s) => s.sets.some((x) => x.kg > 5)), early = lift.slice(0, 12), late = lift.slice(-12), mean = (l) => l.flatMap((s) => s.sets).filter((x) => x.kg > 5).reduce((n, x, _, a) => n + x.kg / a.length, 0); if (mean(late) > mean(early)) grew++;
  }
  assert.ok(grew >= 10, `${grew} of the runs ended heavier`);
});
