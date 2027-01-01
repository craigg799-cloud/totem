import test from "node:test";
import assert from "node:assert/strict";
import { called, food, FOODS, macrosOf } from "../js/engine/foods.js";
import { perServing, recipe, RECIPES } from "../js/engine/recipes.js";
import { cookedShare, fits, HANDS, left, startAt, stepOf, tidy, total, word } from "../js/engine/diary.js";
import { redFlags } from "../js/engine/flags.js";
import { isGood } from "../js/schema.js";

const T = { kcal: 2000, protein: 150 }, show = { kcal: true, protein: true };
test("a day adds up, and what's left never goes below nothing", () => {
  const day = [perServing(recipe("overnight-oats")), perServing(recipe("spag-bol"))].map(tidy), sum = total(day); assert.equal(Math.round(sum.kcal), day[0].kcal + day[1].kcal); assert.deepEqual(total([]), total(undefined));
  assert.deepEqual(left(T, { kcal: 2400, protein: 90 }), { kcal: 0, protein: 60 });
});

test("the words never tell anyone off", () => {
  for (const kcal of [0, 300, 1500, 1990, 2600, 4000]) for (const protein of [0, 40, 110, 148, 220]) { const w = word(T, { kcal, protein }, show); assert.doesNotMatch(w, /over|too much|bad|fail|limit|exceed|careful/i, w); }
  assert.match(word(T, { kcal: 1400, protein: 90 }, show), /^60 g of protein to go/); assert.match(word(T, { kcal: 1990, protein: 151 }, show), /day done/); assert.equal(word(T, { kcal: 0, protein: 0 }, show), "");
});

test("recipes that fit what's left close the protein and stay inside the calories", () => {
  const need = { kcal: 600, protein: 45 }, list = fits(RECIPES, need, "healthy"); assert.equal(list.length, 3); for (const r of list) { const m = perServing(r, "healthy"); assert.ok(m.kcal <= 660 && m.protein >= 30, `${r.id} ${m.kcal} ${m.protein}`); }
  const small = fits(RECIPES, { kcal: 180, protein: 20 }, "lean"); assert.ok(small.length && small.every((r) => perServing(r, "lean").kcal <= 240)); assert.ok(fits(RECIPES, { kcal: 20, protein: 5 }, "lean").every((r) => perServing(r, "lean").kcal <= 80), "a nearly finished day gets nothing big");
});

test("cooked weights go back to raw ones", () => {
  const rice = macrosOf(food("basmati"), 180 / cookedShare(food("basmati"))), meat = macrosOf(food("chicken-breast"), 120 / cookedShare(food("chicken-breast"))); assert.ok(rice.kcal > 190 && rice.kcal < 235, `a fist of cooked rice, ${rice.kcal}`); assert.ok(meat.protein > 33 && meat.protein < 40, `${meat.protein}`);
  for (const id of ["tinned-tuna", "cooked-chicken", "ham", "smoked-salmon", "egg", "banana", "cheddar"]) assert.equal(cookedShare(food(id)), null, `${id} has no raw and cooked weight`);
});

test("picking a food starts somewhere sensible", () => {
  for (const f of FOODS) { const g = startAt(f), st = stepOf(f); assert.ok(g > 0 && g <= 1000 && st > 0, `${f.id} ${g} ${st}`); const k = macrosOf(f, g).kcal; assert.ok(k < 1800, `${f.id} starts at ${k} kcal`); }
  assert.equal(startAt(food("egg")), 100); assert.equal(startAt(food("banana")), 110); assert.equal(called(food("egg"), "2 eggs"), "2 eggs"); assert.equal(called(food("chicken-breast"), "1 breast"), "Chicken breast, no skin, 1 breast"); assert.equal(called(food("cheddar"), "30 g"), "Cheddar, 30 g");
  for (const h of HANDS) assert.ok(h.kcal > 40 && h.kcal < 220, h.name);
});

test("the record holds, and a log that's very low three times gets a kind word, not a cheer", () => {
  const food1 = { name: "Skyr", ...tidy(macrosOf(food("skyr"), 150)) }, rec = (on, kcal, complete) => ({ id: on, version: 1, source: { kind: "user" }, on, food: [{ ...food1, kcal }], eaten: { ...food1, kcal }, complete }); assert.ok(isGood("totem:dayLog", rec("2027-01-04", 700, true))); assert.ok(!isGood("totem:dayLog", { ...rec("2027-01-04", 1), food: [{ kcal: 5 }] }));
  const p = { sex: "female", age: 30, weight: 70, height: 168, flags: [], level: "Beginner" }, logs = (n, done) => Array.from({ length: n }, (_, i) => rec(`2027-01-0${i + 2}`, 700, done)); assert.ok(redFlags({ person: p, day: "2027-01-05", dayLogs: logs(3, true) }).includes("lowFood")); assert.ok(!redFlags({ person: p, day: "2027-01-05", dayLogs: logs(3, false) }).includes("lowFood"), "an unfinished day proves nothing");
});
