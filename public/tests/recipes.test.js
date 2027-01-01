import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { allergensIn, allergyHit, dietOk, food, macrosOf } from "../js/engine/foods.js";
import { SAFETY } from "../js/safety.js";
import { allergens, cook, cost, ideas, KIT, mealAt, perServing, recipe, RECIPES, STYLES, suits } from "../js/engine/recipes.js";

const DIETS = ["vegetarian", "vegan", "pescatarian", "halal", "kosher", "gluten_free", "dairy_free"], ALLERGENS = ["celery", "gluten", "crustaceans", "eggs", "fish", "lupin", "milk", "molluscs", "mustard", "peanuts", "sesame", "soya", "sulphites", "nuts"];
const all = (r) => r.ingredients.map((i) => food(i.foodId)), free = RECIPES.filter((r) => r.tier === "free");

test("every recipe can be cooked from what's written", () => {
  assert.equal(new Set(RECIPES.map((r) => r.id)).size, RECIPES.length); assert.equal(free.length, 25);
  for (const r of RECIPES) {
    assert.match(r.id, /^[a-z0-9-]+$/); assert.ok(r.name && r.minutes > 0 && r.serves >= 1 && r.steps.length >= 1, r.id); for (const s of r.styles) assert.ok(STYLES.some((x) => x.toLowerCase() === s), `${r.id}: ${s}`);
    assert.ok(r.meals.length && r.meals.every((m) => ["breakfast", "lunch", "dinner", "snack", "dessert"].includes(m)), r.id); assert.ok(r.cold || r.kit.length, `${r.id} doesn't say how it's cooked`); assert.ok(r.kit.every((k) => KIT.includes(k)));
    assert.equal(new Set(r.ingredients.map((i) => i.foodId)).size, r.ingredients.length, `${r.id} lists something twice`);
    for (const i of r.ingredients) { assert.ok(food(i.foodId), `${r.id}: no food called ${i.foodId}`); assert.ok(i.grams > 0 && ["", "s", "v", "o"].includes(i.role), `${r.id}: ${i.foodId} ${i.grams} ${i.role}`); }
    for (const s of r.steps) assert.match(s, /^[A-Z].*[.)]$/, `${r.id}: "${s.slice(0, 40)}"`);
  }
});

test("nobody typed a calorie", () => {
  const dir = new URL("../js/data/recipes/", import.meta.url);
  for (const f of readdirSync(dir)) { const text = readFileSync(new URL(f, dir), "utf8").replace(/^\/\/.*$/gm, ""); assert.doesNotMatch(text, /\d+ ?(kcal|calories)|(?<![-\w])(kcal|calories|protein|carbs)\b ?[:=]? ?\d|\d+ ?g (of )?(protein|carbs|fat)\b/i, f); }
  const r = recipe("spag-bol"), byHand = r.ingredients.reduce((sum, i) => sum + macrosOf(food(i.foodId), i.grams).kcal, 0) / r.serves; assert.ok(Math.abs(perServing(r).kcal - byHand) < 0.01);
});

test("one dish, three plates: the protein stays and the rest moves", () => {
  for (const r of RECIPES) {
    const [lean, plain, build] = ["lean", "healthy", "build"].map((v) => perServing(r, v)), moves = r.ingredients.some((i) => i.role === "s"), small = r.meals.some((m) => m === "snack" || m === "dessert");
    if (!small) assert.ok(lean.protein >= plain.protein * 0.72 && build.protein >= plain.protein, `${r.id} loses its protein`); if (moves) assert.ok(lean.kcal < plain.kcal && plain.kcal < build.kcal, `${r.id}: ${lean.kcal} ${plain.kcal} ${build.kcal}`);
    assert.ok(plain.salt <= 4, `${r.id} has ${plain.salt.toFixed(1)} g of salt`); if (!small) { assert.ok(plain.kcal >= 300 && plain.kcal <= 800, `${r.id}: ${plain.kcal}`); assert.ok(plain.protein >= 14, `${r.id}: ${plain.protein} g protein`); }
  }
  const eggs = cook(recipe("shakshuka"), { servings: 3, scale: 1.15 }).find((x) => x.food.id === "egg"); assert.equal(eggs.grams % 50, 0, "nobody cracks a third of an egg");
});

test("allergies and diets hold for every recipe", () => {
  for (const r of RECIPES) {
    for (const a of ALLERGENS) assert.equal(suits(r, { allergens: [a] }), !all(r).some((f) => allergyHit(f, [a])), `${r.id} ${a}`);
    for (const d of DIETS) if (suits(r, { diets: [d] })) assert.ok(all(r).every((f) => dietOk(f, [d])), `${r.id} ${d}`);
    const a = allergens(r); for (const x of all(r).flatMap(allergensIn)) assert.ok(a.contains.includes(x) || a.may.includes(x), `${r.id} hides ${x}`);
  }
  assert.ok(!suits(recipe("chicken-salad-wrap"), { diets: ["kosher"] }), "chicken and yoghurt in one dish"); assert.ok(!suits(recipe("salmon-noodles"), { never: ["fish"] })); assert.ok(!suits(recipe("sticky-tofu"), { otherAllergy: "maple syrup" }));
});

test("the free ones leave everyone something to eat", () => {
  for (const d of ["", ...DIETS]) { const ok = free.filter((r) => suits(r, { diets: d ? [d] : [] })), n = (m) => ok.filter((r) => r.meals.includes(m)).length; assert.ok(n("breakfast") >= 2 && n("dinner") >= 3 && n("snack") >= 1, `${d || "everything"}: ${n("breakfast")} breakfasts, ${n("dinner")} dinners, ${n("snack")} snacks`); }
  assert.ok(free.every((r) => r.minutes <= 40)); assert.equal(new Set(free.flatMap((r) => r.styles)).size, STYLES.length, "every style is in there");
});

test("food safety is in the steps", () => {
  const says = (r, re) => re.test(r.steps.join(" "));
  for (const r of RECIPES) {
    const ids = r.ingredients.map((i) => i.foodId); assert.ok(r.keeps <= SAFETY.leftovers.days, `${r.id}: leftovers are good for two days`);
    if (ids.some((i) => /^(basmati|white-rice|brown-rice|wild-rice)$/.test(i)) && r.keeps) assert.ok(says(r, /fresh rice|rice fresh/) || (r.keeps <= SAFETY.leftovers.riceDays && says(r, /within an hour/)), `${r.id}: cooked rice goes off fast`);
    if (ids.some((i) => /^(chicken-(breast|thigh|thigh-skin|drumstick|whole|wings|liver)|turkey-(breast|mince|mince-lean)|duck|pork-|lamb-mince|beef-mince|pork-sausage)/.test(i))) assert.ok(says(r, /no pink|juices|[Bb]rown|falls apart|steaming hot/), `${r.id}: how do you know the meat's done?`);
  }
});

test("ideas suit the hour, change by the day and sit still while you look", () => {
  assert.deepEqual([7, 12, 18, 23].map(mealAt), ["breakfast", "lunch", "dinner", "snack"]); const pick = (day, f = {}) => ideas(free, "dinner", f, day).map((r) => r.id);
  assert.deepEqual(pick("2027-01-04"), pick("2027-01-04")); assert.ok(new Set(Array.from({ length: 14 }, (_, i) => pick(`2027-01-${i + 10}`).join()).values()).size > 6); assert.ok(pick("2027-01-04").length === 3);
  let thai = 0; for (let i = 10; i < 30; i++) thai += pick(`2027-01-${i}`, { cuisines: ["thai"] }).includes("thai-turkey-rice"); assert.ok(thai >= 14, `${thai} of 20 days`);
  assert.ok(RECIPES.every((r) => [1, 2, 3].includes(cost(r)))); assert.equal(cost(recipe("salmon-noodles")), 3); assert.equal(cost(recipe("lentil-soup")), 1);
});

test("two hundred recipes, and nobody runs out whatever they can't eat", () => {
  assert.equal(RECIPES.length, 200); assert.equal(RECIPES.filter((r) => r.tier === "plus").length, 175); assert.ok(RECIPES.filter((r) => r.minutes <= 10).length >= 50, "plenty for a rushed day");
  const left = (me) => { const ok = RECIPES.filter((r) => suits(r, me)), n = (...m) => ok.filter((r) => m.some((x) => r.meals.includes(x))).length; return [n("breakfast"), n("lunch", "dinner"), n("snack")]; }, enough = (me, [b, m, s]) => { const got = left(me); assert.ok(got[0] >= b && got[1] >= m && got[2] >= s, `${JSON.stringify(me)}: ${got.join(" / ")}`); };
  for (const d of ["", ...DIETS]) for (const a of ["", ...ALLERGENS]) enough({ diets: d ? [d] : [], allergens: a ? [a] : [] }, [4, 8, 4]); enough({ diets: ["vegetarian"] }, [20, 40, 15]); enough({ diets: ["vegan"] }, [8, 25, 8]); for (const f of ["pregnant", "breastfeeding", "medicines", "kidney", "young"]) enough({ flags: [f] }, [30, 120, 20]);
});
