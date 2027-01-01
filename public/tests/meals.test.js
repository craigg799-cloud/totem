import test from "node:test";
import assert from "node:assert/strict";
import { allergyHit, careHit, dietOk, food, FOODS, neverHit } from "../js/engine/foods.js";
import { RECIPES, recipe, suits } from "../js/engine/recipes.js";
import { dayTotal, howClose, LIMITS, planWeek, resize, swaps } from "../js/engine/meals.js";

const week = (work = 5, away = []) => Array.from({ length: 7 }, (_, i) => ({ on: `2027-01-${String(i + 4).padStart(2, "0")}`, work: i < work, away: away.includes(i) }));
const T = { kcal: 2100, protein: 140 }, plan = (o = {}) => planWeek({ pool: RECIPES, food: {}, targets: T, version: "healthy", days: week(), seed: "a", ...o }), of = (d, slot) => d.meals.find((m) => m.slot === slot);

test("a week lands on the numbers, and comes out the same every time", () => {
  const a = plan(), b = plan(); assert.deepEqual(a, b); assert.notDeepEqual(plan({ seed: "b" }).days, a.days); assert.equal(a.days.length, 7); assert.equal(a.off, 0, "every day within 5% of calories and 10 g of protein"); assert.ok(Math.abs(a.week - 1) <= 0.03, `the week is ${a.week}`);
  for (const d of a.days) { assert.ok(["breakfast", "lunch", "dinner"].every((s) => of(d, s)), d.on); for (const m of d.meals) assert.ok(m.scale >= LIMITS.low && m.scale <= LIMITS.high && recipe(m.recipeId).meals.includes(m.slot) || m.leftover, `${d.on} ${m.recipeId}`); const sum = dayTotal(d.meals, recipe); assert.ok(Math.abs(sum.kcal - d.total.kcal) < 0.01); }
});

test("for a thousand random people, nothing they can't or won't eat ever turns up", () => {
  let n = 1; const roll = () => (n = (n * 16807) % 2147483647) / 2147483647, some = (list, p) => list.filter(() => roll() < p); let planned = 0;
  const ALLERGENS = ["celery", "gluten", "crustaceans", "eggs", "fish", "milk", "molluscs", "mustard", "peanuts", "sesame", "soya", "sulphites", "nuts"], DIETS = ["vegetarian", "vegan", "pescatarian", "halal", "kosher", "gluten_free", "dairy_free"], WORDS = ["fish", "mushrooms", "liver", "tuna", "eggs", "coriander", "pork", "tofu", "spicy", "cottage cheese", "olives", "peppers"];
  for (let i = 0; i < 1000; i++) {
    const me = { allergens: some(ALLERGENS, 0.06), diets: some(DIETS, 0.08), never: some(WORDS, 0.1), flags: some(["pregnant", "breastfeeding", "medicines", "kidney", "young"], 0.05), otherAllergy: roll() < 0.1 ? FOODS[Math.floor(roll() * FOODS.length)].name : "", cookMinutes: [10, 30, 90][Math.floor(roll() * 3)], budget: ["tight", "middle", "easy"][Math.floor(roll() * 3)] };
    const p = planWeek({ pool: RECIPES.filter((r) => suits(r, me)), food: me, targets: { kcal: 1400 + roll() * 2200, protein: 90 + roll() * 110 }, version: ["lean", "healthy", "build"][i % 3], days: week(5, roll() < 0.1 ? [2, 3] : []), seed: String(i), tries: 2 }); if (!p) continue; planned++;
    for (const d of p.days) for (const m of d.meals) for (const x of recipe(m.recipeId).ingredients) { const f = food(x.foodId); assert.ok(!allergyHit(f, me.allergens) && me.diets.every((k) => dietOk(f, [k])) && !neverHit(f, me.never) && !careHit(f, me.flags), `${i}: ${m.recipeId} has ${f.id} for ${JSON.stringify(me)}`); }
  }
  assert.ok(planned > 500, `${planned} had a full week`);
});

test("leftovers are real: cooked first, still good, and fit to carry to work", () => {
  let lunches = 0, dinners = 0; for (let i = 0; i < 12; i++) { const p = plan({ seed: `left ${i}` }); p.days.forEach((d, k) => { for (const m of d.meals.filter((x) => x.leftover)) { const back = m.slot === "dinner" ? 2 : 1, first = of(p.days[k - back], "dinner"), r = recipe(m.recipeId); assert.equal(first.recipeId, m.recipeId); assert.ok(!first.leftover && r.keeps >= back && r.serves >= (back > 1 ? 4 : 2), r.id); if (back > 1) dinners++; else { assert.ok(r.packs || k >= 5, r.id); lunches++; } } }); } assert.ok(lunches >= 12, `${lunches} leftover lunches in twelve weeks`);
});

test("variety, days away and meals they want to keep", () => {
  const p = plan({ days: week(5, [2, 3]) }); assert.deepEqual(p.days[2].meals, []); assert.ok(!of(p.days[4], "lunch").leftover, "nothing was cooked while they were away"); const dinners = plan().days.map((d) => of(d, "dinner").recipeId); assert.ok(new Set(dinners).size >= 5, dinners.join());
  const keep = { "2027-01-06 dinner": { slot: "dinner", recipeId: "pork-mash" } }, k = plan({ keep }); assert.equal(of(k.days[2], "dinner").recipeId, "pork-mash"); assert.ok(of(k.days[2], "dinner").locked); assert.ok(!plan({ recent: RECIPES.filter((r) => r.meals.includes("dinner")).slice(0, 4).map((r) => r.id) }).days.every((d) => RECIPES.filter((r) => r.meals.includes("dinner")).slice(0, 4).some((r) => r.id === of(d, "dinner").recipeId)));
  assert.equal(planWeek({ pool: [], days: week(), targets: T }), null, "nothing suits them, so there's no plan rather than a bad one");
});

test("a swap keeps the day on target", () => {
  const p = plan(), d = p.days[1]; for (let i = 0; i < d.meals.length; i++) { const list = swaps({ pool: RECIPES, food: {}, targets: T, version: "healthy", day: d, index: i, seed: "x" }); assert.ok(list.length >= (d.meals[i].slot === "snack" ? 2 : 3)); for (const x of list) { assert.notEqual(x.r.id, d.meals[i].recipeId); assert.ok(Math.abs(x.total.kcal - T.kcal) < T.kcal * 0.12, `${d.meals[i].slot} to ${x.r.id}: ${Math.round(x.total.kcal)}`); assert.equal(x.meals.length, d.meals.length); } }
  const again = resize(d.meals, "healthy", T, recipe); assert.ok(howClose([{ meals: again.meals, total: again.total }], T).off === 0);
});

test("no numbers means standard plates, and a shortfall is owned up to", () => {
  const p = plan({ targets: null }); assert.ok(p.days.every((d) => d.meals.every((m) => m.scale === 1) && d.meals.length === 4)); assert.equal(p.short, 0);
  const vegan = plan({ pool: RECIPES.filter((r) => suits(r, { diets: ["vegan"] })), targets: { kcal: 1500, protein: 170 }, version: "lean" }); assert.ok(vegan.short > 10, `${vegan.short}`);
});

test("salt and fibre stay sensible, and lower still for high blood pressure", () => {
  const weeks = (t, pool = RECIPES) => Array.from({ length: 8 }, (_, i) => planWeek({ pool, food: {}, targets: { ...T, ...t }, version: "healthy", days: week(), seed: `salt ${i}` })).flatMap((p) => p.days), mean = (d, k) => d.reduce((n, x) => n + x.total[k], 0) / d.length, usual = weeks({}), low = weeks({ salt: 5 });
  assert.ok(mean(usual, "salt") < 6, `${mean(usual, "salt")} g a day on average`); assert.ok(mean(low, "salt") < mean(usual, "salt"), `${mean(low, "salt")} g with high blood pressure`); assert.ok(mean(usual, "fibre") >= 30 && mean(usual, "fibre") < 62, `${mean(usual, "fibre")} g of fibre`);
});
