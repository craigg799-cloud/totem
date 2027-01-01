import test from "node:test";
import assert from "node:assert/strict";
import { AISLES, food, FOODS } from "../js/engine/foods.js";
import { RECIPES, recipe } from "../js/engine/recipes.js";
import { addUp, buy, byAisle, fromCupboard, isStaple, line, packsFor, sync, total, useUp, WALK } from "../js/engine/shopping.js";

const P = [300, 650, 1000].map((g) => ({ g, label: `${g} g` })), say = (need, packs = P) => packsFor(need, packs).chosen.map((x) => `${x.count}x${x.label}`).join("+");
test("packs: the least left over, without a trolley full of little ones", () => {
  assert.equal(say(640), "1x650 g", "640 g of chicken is one 650 g pack"); assert.equal(say(300), "1x300 g"); assert.equal(say(312), "1x300 g", "nobody buys a second pack for 12 g"); assert.equal(say(1150), "1x1000 g+1x300 g"); assert.equal(say(1900), "2x1000 g"); assert.equal(say(90), "1x300 g");
  for (const f of FOODS.filter((x) => x.packs.length)) for (const need of [5, 60, 240, 410, 1333]) { const p = packsFor(need, f.packs), got = p.chosen.reduce((a, x) => a + x.g * x.count, 0); assert.ok(got >= need * 0.949, `${f.id} ${need}: ${got}`); }
});

test("it reads like a shopping list", () => {
  assert.equal(buy(food("chicken-breast"), 640).words, "650 g"); assert.equal(buy(food("egg"), 450).words, "10 eggs"); assert.equal(buy(food("chickpeas"), 480).words, "2 × 400 g tins"); assert.equal(buy(food("kiwi"), 700).words, "12 kiwis"); assert.equal(buy(food("cucumber"), 600).words, "2 cucumbers"); assert.equal(buy(food("spring-onion"), 210).words, "2 bunches"); assert.equal(buy(food("soya-milk"), 1500).words, "2 litres"); for (const [id, g, words] of [["onion", 380, "3 onions"], ["onion", 950, "1 kg"], ["onion", 1200, "8 onions"], ["pepper", 600, "4 peppers"], ["sweet-potato", 400, "2 sweet potatoes"]]) assert.equal(buy(food(id), g).words, words); assert.equal(buy(food("potato"), 1700).words, "2 kg"); assert.equal(buy(food("milk-semi"), 1000).words, "2 pints");
  assert.equal(new Set(WALK).size, AISLES.length); for (const a of AISLES) assert.ok(WALK.includes(a), a);
});

test("a week adds up in raw weight, for everyone at the table", () => {
  const one = addUp([{ recipe: recipe("spag-bol"), version: "healthy", servings: 4 }]); assert.equal(one.get("beef-mince-lean"), 500); assert.equal(one.get("pasta"), 320); const two = addUp([{ recipe: recipe("spag-bol"), version: "healthy", servings: 4 }, { recipe: recipe("shakshuka"), version: "healthy", servings: 2 }]); assert.equal(two.get("onion"), 300); assert.equal(two.get("garlic"), 20);
  assert.equal(addUp([{ recipe: recipe("spag-bol"), version: "build", servings: 2, scale: 1.2 }]).get("pasta"), 320 * 1.5 * 0.5 * 1.2);
});

test("ticks survive a change of plan, and the cupboard keeps quiet", () => {
  const need = new Map([["chicken-breast", 640], ["olive-oil", 40], ["onion", 300]]), a = sync([], need); assert.deepEqual(a.map((i) => i.foodId), ["chicken-breast", "olive-oil", "onion"]); assert.ok(a.every((i) => !i.ticked && i.aisle));
  const typed = { label: "Bin bags", aisle: "", ticked: false, typedByHand: true }, got = a.map((i) => ({ ...i, ticked: i.foodId === "chicken-breast" })); const b = sync([typed, ...got], new Map([["chicken-breast", 700], ["salmon", 240]])); assert.deepEqual(b.map((i) => i.label), ["Bin bags", "Chicken breast, no skin", "Salmon fillets"]); assert.ok(b[1].ticked, "a little more chicken doesn't undo the shop");
  assert.ok(!sync(got, new Map([["chicken-breast", 1300]]))[0].ticked, "a lot more does"); const c = sync([], need, ["olive-oil", "onion"]); assert.deepEqual(c.map((i) => i.foodId), ["chicken-breast", "onion"], "oil lasts, onions don't"); assert.deepEqual(fromCupboard(need, ["olive-oil", "cumin"]).map((f) => f.id), ["olive-oil"]);
  for (const id of ["paprika", "soy-sauce", "basmati", "oats"]) assert.ok(isStaple(food(id)), id); for (const id of ["milk-semi", "egg", "spinach", "chicken-breast"]) assert.ok(!isStaple(food(id)), id);
  assert.deepEqual(byAisle([...a, typed]).map(([n]) => n), ["Fruit and veg", "Meat and fish", "Sauces, oils and spices", ""]);
});

test("half a bag of spinach gets a suggestion", () => {
  const list = useUp(new Map([["spinach", 60], ["chicken-breast", 295], ["cumin", 3]]), RECIPES); assert.equal(list.length, 1); assert.equal(list[0].food.id, "spinach"); assert.ok(list[0].recipe.ingredients.some((i) => i.foodId === "spinach")); assert.deepEqual(useUp(new Map([["spinach", 60]]), RECIPES.filter((r) => r.ingredients.some((i) => i.foodId === "spinach")), RECIPES.map((r) => r.id)), [], "not something they're cooking already");
});

test("no total until the prices are real", () => {
  const items = ["chicken-breast", "potato", "milk-semi", "egg", "spinach", "carrot"].map((id) => line(id, 300)); assert.equal(total(items), null);
  const old = new Map(); for (const i of items) { const f = food(i.foodId); old.set(f, f.packs); f.packs = f.packs.map((p) => ({ ...p, pounds: 2 })); } assert.equal(total(items), 12); for (const [f, p] of old) f.packs = p; assert.equal(total(items), null);
});
