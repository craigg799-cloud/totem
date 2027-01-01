import { readdirSync, readFileSync } from "node:fs";
import { INSPIRED } from "../js/data/inspired.js";
import test from "node:test";
import assert from "node:assert/strict";
import { PROGRAMMES, programme } from "../js/data/programmes.js";
import { exercise } from "../js/data/exercises.js";
import { kitOf } from "../js/data/equipment.js";
import { usable } from "../js/library.js";
import { problems } from "../js/schema.js";
import { choosePlan, fill, minutesOf, pickProgramme, restFor, short, allowed, runs } from "../js/engine/programmes.js";
import { firstLoad, roundDown, stepDown, stepUp, typedMaxes } from "../js/engine/loads.js";

const person = (o = {}) => ({ sex: "male", age: 30, height: 180, weight: 80, days: 3, minutes: 40, kit: "gym", goal: "health", level: "Beginner", flags: [], sore: [], daysOff: 0, sessions: 3, job: "sitting", ...o });
function* everyone() {
  for (const sex of ["male", "female", undefined]) for (const level of ["Beginner", "Intermediate", "Advanced", "Elite"]) for (const goal of ["big", "shape", "lean", "strong", "health"]) for (const kit of ["gym", "home", "bar", "none"]) for (const days of [2, 3, 4, 5, 6]) for (const minutes of [20, 40, 60, 90])
    for (const extra of [{}, { age: 16 }, { age: 70 }, { flags: ["heart"] }, { flags: ["bloodPressure"] }, { daysOff: 40 }, { sore: ["knee"] }, { sore: ["shoulder", "lower_back"] }]) yield person({ sex, weight: sex === "female" ? 62 : 80, level, goal, kit, days, sessions: days, minutes, ...extra });
}

test("there are sixteen, each passes its own check, and every exercise named exists", () => {
  assert.equal(PROGRAMMES.length, 16); assert.equal(PROGRAMMES.filter((p) => p.tier === "free").length, 7);
  for (const p of PROGRAMMES) { assert.deepEqual(problems("totem:programme", p), [], p.id); for (const s of p.sessions) for (const slot of s.slots) for (const id of [...slot.moves, ...(slot.then?.moves || [])]) assert.ok(exercise(id), `${p.id}: ${id}`); }
});

test("every mix of answers gets a programme that exists, and a free one when Plus is off", () => {
  const seen = new Set(); let n = 0;
  for (const p of everyone()) for (const mode of ["surplus", "deficit"]) { const a = choosePlan(p, mode, true), b = choosePlan(p, mode, false); seen.add(a.id); n++; assert.ok(programme(a.id)); assert.equal(programme(b.id).tier, "free"); }
  assert.ok(n > 70000, String(n)); assert.equal(seen.size, 16);
});

test("every session of every programme fills with things that person can do", () => {
  let sessions = 0; const short3 = [];
  for (const p of everyone()) {
    if (p.minutes === 90 && p.days % 2) continue;                       // a fair sample keeps this quick
    const have = kitOf(p), g = programme(choosePlan(p, "surplus", true).id);
    for (const s of g.sessions) for (const stage of [0, 1]) {
      const f = fill(s, p, { stage, week: 3, climb: g.climb }); sessions++;
      const who = `${g.id} ${s.key} ${p.level} ${p.kit} ${p.sore} ${p.age} ${p.minutes}`;
      if (f.items.length < 3) short3.push(who); assert.equal(new Set(f.items.map((i) => i.id)).size, f.items.length, who);
      for (const it of f.items) { assert.ok(usable(it.ex, p, have), `${who}: ${it.id}`); assert.ok(it.sets >= 1 && it.sets <= 6 && it.lo <= it.hi && it.rest >= 30, who); if ((p.age < 18 || p.age >= 65) && it.type === "load") assert.ok(it.lo >= 3 && (it.ex.start.bodyweight || it.lo >= 5), `${who}: ${it.lo}`); if (p.flags.includes("bloodPressure") && it.ex.restClass === "heavy") assert.ok(it.minRir >= 3, who); }
    }
  }
  assert.ok(sessions > 20000, String(sessions)); assert.deepEqual(short3.slice(0, 5), []);
});

test("sessions fit the time they were asked for, and short ones really are short", () => {
  for (const p of everyone()) {
    if (p.sore?.length || p.daysOff || p.flags.length || p.age !== 30) continue;
    const g = programme(choosePlan(p, "surplus", true).id);
    for (const s of g.sessions) { const f = fill(s, p); assert.ok(f.minutes <= p.minutes + 8, `${g.id} ${s.key} ${p.minutes}: ${f.minutes}`);
      for (const m of [10, 15, 20]) { const e = short(f, m); assert.ok(e.items.length >= 2 && minutesOf(e.items, 2) <= m + 1, `${g.id} ${s.key} ${m}: ${minutesOf(e.items, 2)}`); assert.equal(e.express, true); } }
  }
});

test("a beginner's first session looks like the one in the blueprint", () => {
  const a = fill(programme("foundations").sessions[0], person({ sex: "female", weight: 78, height: 165 }));
  assert.deepEqual(a.items.slice(0, 5).map((i) => i.id), ["goblet-squat", "counter-push-up", "one-arm-row", "db-rdl", "farmers-carry"]); assert.deepEqual([a.items[0].sets, a.items[0].lo, a.items[0].hi], [3, 8, 8]); assert.ok(a.minutes <= 44, String(a.minutes));
});

test("the bar waits until it isn't too heavy", () => {
  const upper = programme("upper-lower").sessions[0], small = person({ sex: "female", weight: 55, days: 4 });
  assert.equal(fill(upper, small).items[0].id, "db-bench"); assert.equal(fill(upper, { ...small, maxes: { push: 45 } }).items[0].id, "flat-barbell-bench"); assert.equal(fill(upper, person({ days: 4 })).items[0].id, "flat-barbell-bench");
});

test("first weights are light, and only weights that exist", () => {
  const nina = person({ sex: "female", weight: 78, age: 34 }), man = person();
  assert.equal(firstLoad(exercise("goblet-squat"), nina), 10); assert.equal(firstLoad(exercise("one-arm-row"), nina), 6); assert.equal(firstLoad(exercise("barbell-squat"), man), 25); assert.equal(firstLoad(exercise("split-squat"), man), 0);
  assert.equal(firstLoad(exercise("barbell-squat"), person({ level: "Advanced", maxes: typedMaxes({ squat: { kg: 140, reps: 5 } }) }), 6), 125);
  assert.equal(roundDown(exercise("dumbbell-curl"), 9.7), 9); assert.equal(roundDown(exercise("dumbbell-curl"), 13.7), 12); assert.deepEqual([stepUp(exercise("dumbbell-curl"), 9), stepUp(exercise("dumbbell-curl"), 10), stepUp(exercise("barbell-squat"), 60), stepUp(exercise("split-squat"), 0)], [10, 12, 62.5, 1]);
  assert.deepEqual([stepDown(exercise("dumbbell-curl"), 12), stepDown(exercise("dumbbell-curl"), 10), stepDown(exercise("barbell-squat"), 20), stepDown(exercise("split-squat"), 1)], [10, 9, 20, 0]);
  assert.equal(Math.round(stepUp(exercise("barbell-squat"), 20.41, "imperial") / 0.45359237), 50);
});

test("rest follows the table in the blueprint", () => {
  const squat = exercise("barbell-squat"), curl = exercise("dumbbell-curl"); assert.deepEqual([restFor(squat, 5, "big"), restFor(squat, 5, "strong"), restFor(squat, 10, "lean"), restFor(curl, 12, "big"), restFor(exercise("one-arm-row"), 10, "lean")], [180, 240, 120, 75, 90]);
});

test("the people who inspired a programme are named on its own page and nowhere else", () => {
  const root = new URL("../", import.meta.url), walk = (dir) => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${dir}${f.name}/`) : [dir + f.name])), names = /Schwarzenegger|Arnold|Reg Park|Columbu|Zane|Sergio|Oliva|Reeves|Poliquin/i;
  const files = [...walk("js/"), "index.html", "app.css", "manifest.webmanifest", "README.md", "sw.js"]; assert.deepEqual(files.filter((f) => names.test(readFileSync(new URL(f, root), "utf8"))), ["js/data/inspired.js"]);
  for (const [id, i] of Object.entries(INSPIRED)) { assert.ok(programme(id)); assert.ok(!names.test(programme(id).name + programme(id).about)); assert.ok(!/["“]/.test(i.idea + i.ours), "our words, no quotes"); }
});
test("health ticks and age decide what can be picked, and everyone has something free to run", () => {
  const base = { sex: "female", age: 30, height: 165, weight: 65, days: 3, minutes: 40, goal: "health", level: "Beginner", flags: [], sore: [], daysOff: 0, units: "metric" };
  assert.deepEqual(PROGRAMMES.filter((g) => allowed(g.id, { ...base, flags: ["pregnant"] })).map((g) => g.id), ["gentle"]); for (const age of [16, 70]) for (const id of ["power", "high-volume", "undulating", "proportion"]) assert.equal(allowed(id, { ...base, age }), false);
  for (const kit of ["gym", "home", "bar", "none"]) { const free = PROGRAMMES.filter((g) => g.tier === "free" && !["gentle", "return-ramp"].includes(g.id) && runs(g.id, { ...base, kit })); assert.ok(free.length >= 2, `${kit}: ${free.map((g) => g.id)}`); }
});
