import test from "node:test";
import assert from "node:assert/strict";
import { addLifts } from "../js/lifts.js";
import { EXERCISES, exercise } from "../js/data/exercises.js";
import { EQUIPMENT, KITS, kitOf } from "../js/data/equipment.js";
import { MOVES } from "../js/data/mobility.js";
import { mirrored } from "../js/lifts/mirror.js";
import { problems } from "../js/schema.js";
import { canDo, find, hasKit, swapsFor, usable } from "../js/library.js";

const kit = (k, more) => kitOf({ kit: k, equipment: more }), person = (o = {}) => ({ kit: "gym", level: "Beginner", sore: [], ...o });

test("every exercise and every piece of kit passes its own check", () => {
  for (const e of EXERCISES) assert.deepEqual(problems("totem:exercise", e), [], e.id);
  for (const e of EQUIPMENT) assert.deepEqual(problems("totem:equipment", e), [], e.id);
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length); assert.equal(EQUIPMENT.length, 73);
});

test("every exercise can be done at home or has a swap that can", () => {
  const home = kit("home");
  for (const e of EXERCISES) { for (const id of [...e.swaps.home, ...e.swaps.easier, ...e.swaps.harder]) assert.ok(exercise(id), `${e.id} points at ${id}`); for (const q of e.equipment) assert.ok(EQUIPMENT.some((x) => x.id === q), `${e.id} needs ${q}`);
    assert.ok(hasKit(e, home) || e.swaps.home.some((id) => hasKit(exercise(id), home)), `${e.id} has nothing for home`); }
});

test("cues are short and never push anyone to failure", () => {
  for (const e of EXERCISES) { assert.equal(e.cues.length, 3, e.id); for (const c of [...e.cues, e.feel]) { assert.ok(c.length <= 90, `${e.id}: ${c.length} letters, ${c}`); assert.ok(!/failure|no pain, no gain|\bego\b|cheat|—/i.test(c), c); } }
});

test("every animation has an exercise, and every exercise an animation once the gym batch is merged", async () => {
  const mod = await import("../../js/figure3d.js"), before = Object.keys(mod.LIFTS), added = addLifts(mod);
  assert.deepEqual([...before, ...added].filter((id) => !exercise(id) && !MOVES[id]), []); assert.deepEqual(Object.keys(MOVES).filter((id) => !mod.LIFTS[id]), [], "every stretch moves too");
  const gymBatch = ["hack-squat", "seated-calf-raise", "flat-barbell-bench", "incline-barbell-bench", "cable-flye", "deadlift", "t-bar-row", "rear-delt-flye", "preacher-curl", "skull-crusher", "rope-pushdown"];   // these arrive with the owner's open gym request
  assert.deepEqual(EXERCISES.filter((e) => !e.still).map((e) => e.id).filter((id) => !mod.LIFTS[id] && !gymBatch.includes(id)), []); assert.deepEqual(EXERCISES.filter((e) => e.still && mod.LIFTS[e.id]).map((e) => e.id), [], "take still off once one moves");
});

test("the other side is a true mirror, and flipping twice gets you back", async () => {
  const { LIFTS } = await import("../../js/figure3d.js"); addLifts({ LIFTS, Kit: (await import("../../js/figure3d.js")).Kit }); const a = LIFTS["ankle-circles"], b = mirrored(a);
  assert.deepEqual(b.keys[0].legR.at, [-a.keys[0].legL.at[0], a.keys[0].legL.at[1], a.keys[0].legL.at[2]]); assert.equal(b.keys[0].legL.at[0], -a.keys[0].legR.at[0]); assert.equal(b.cam.turn, -a.cam.turn); assert.equal(b.keys[0].pelvis[2], -a.keys[0].pelvis[2]);
  for (const id of ["lunge-turn", "open-book", "one-arm-row", "pec-doorway-stretch"]) assert.deepEqual(JSON.parse(JSON.stringify(mirrored(mirrored(LIFTS[id])).keys)), JSON.parse(JSON.stringify(LIFTS[id].keys)), id);
});

test("kit, level and sore joints all narrow what a plan can use", () => {
  assert.ok(usable(exercise("barbell-squat"), person())); assert.ok(!usable(exercise("barbell-squat"), person({ kit: "home" }))); assert.ok(!usable(exercise("barbell-squat"), person({ sore: ["knee"] })));
  assert.ok(!usable(exercise("pull-up"), person())); assert.ok(usable(exercise("pull-up"), person({ level: "Intermediate" })));
  assert.ok(usable(exercise("one-arm-row"), person({ kit: "none" })), "a backpack will do"); assert.ok(!usable(exercise("lateral-raise"), person({ kit: "none" })));
  assert.ok(kit("none", ["rings"]).has("pull_up_bar")); assert.ok(kit("home", ["incline_bench"]).has("bench")); assert.ok(!kit("home").has("bench"));
});

test("a swap is always found for a gym lift at home, and it works the same muscle", () => {
  for (const e of EXERCISES.filter((x) => x.pattern !== "mobility")) { const s = swapsFor(e.id, person({ kit: "home", level: "Elite" }))[0]; assert.ok(s, e.id); const all = [...s.muscles.main, ...s.muscles.helpers]; assert.ok(e.muscles.main.some((m) => all.includes(m)), `${e.id} to ${s.id}`); }
  assert.equal(canDo("barbell-squat", person({ kit: "home" })).id, "goblet-squat"); assert.equal(canDo("lat-pulldown", person({ kit: "home" })).id, "one-arm-row");
});

test("the filters find what they say", () => {
  assert.ok(find({ muscle: "lats" }).length >= 6); assert.ok(find({ muscle: "lats" })[0].muscles.main.includes("lats")); assert.ok(find({ stars: 1 }).every((e) => e.stars === 1)); assert.ok(find({ range: "builds" }).every((e) => e.range === "builds"));
  assert.ok(find({ kit: KITS.none && kit("none") }).every((e) => hasKit(e, kit("none")))); assert.deepEqual(find({ text: "goblet" }).map((e) => e.id), ["goblet-squat"]);
  for (const m of ["chest", "front_delts", "side_delts", "rear_delts", "biceps", "triceps", "forearms", "abs", "obliques", "traps", "upper_back", "lats", "lower_back", "glutes", "quads", "hamstrings", "adductors", "hip_flexors", "calves", "shins"]) assert.ok(find({ muscle: m, stars: 2 }).length, m);
});
