import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { FOODS, AISLES, allergensIn, allergyHit, allowed, amount, beside, careHit, dietOk, food, macrosOf, mixOk, neverHit, otherHit, unknownTerms } from "../js/engine/foods.js";
import { TABLE, SOURCE } from "../js/data/foods.js";

const ids = (fn) => FOODS.filter(fn).map((f) => f.id), near = (x, lo, hi, what) => assert.ok(x >= lo && x <= hi, `${what}: ${x} isn't between ${lo} and ${hi}`);

test("every food has numbers, a source, and allergens that somebody thought about", () => {
  assert.equal(new Set(FOODS.map((f) => f.id)).size, FOODS.length); assert.equal(SOURCE.checkedBy, "", "put a real name here only once the labels have been read");
  for (const f of FOODS) {
    assert.match(f.code, /^(us:\d+|[A-Z][A-Z0-9_]+)(-salt)?$/, f.id); assert.ok(AISLES.includes(f.aisle) && f.group, f.id); assert.ok([1, 2, 3].includes(f.cost), f.id);
    for (const k of ["kcal", "protein", "carbs", "fat", "fibre", "salt"]) assert.ok(Number.isFinite(f.per100[k]) && f.per100[k] >= 0, `${f.id} ${k}`);
    const { kcal, protein, carbs, fat, fibre } = f.per100; assert.ok(protein + carbs + fat + fibre <= 103, `${f.id} adds up to more than 100 g`);
    const sum = 4 * protein + 4 * carbs + 9 * fat + 2 * fibre, slack = kcal * 0.06;          // fruit and vinegar get a few more from their acids, and wine from its alcohol
    if (!f.kind.includes("a")) assert.ok(kcal >= sum - Math.max(6, slack) && kcal <= sum + Math.max(30, slack), `${f.id}: ${kcal} kcal doesn't match its own protein, carbs and fat (${Math.round(sum)})`);
    if (f.kind.includes("d") || f.kind.includes("r")) assert.ok(f.contains.includes("milk"), `${f.id} is dairy with no milk`);
    if (/^e/.test(f.kind)) assert.ok(f.contains.includes("eggs"), `${f.id} is egg with no egg`); if (f.kind.includes("f")) assert.ok(f.contains.includes("fish"), `${f.id} is fish with no fish`);
  }
});

test("everyday foods look like their UK labels", () => {          // kcal and protein per 100 g, wide enough for brands and tight enough to catch the wrong row
  for (const [id, k1, k2, p1, p2] of [["chicken-breast", 100, 120, 21, 25], ["salmon", 170, 225, 19, 22], ["tinned-tuna", 90, 120, 21, 27], ["egg", 125, 145, 12, 14], ["milk-semi", 42, 52, 3.2, 3.8], ["cheddar", 380, 420, 23, 26], ["tofu", 90, 150, 11, 18],
    ["basmati", 340, 365, 7.5, 9.5], ["pasta", 340, 365, 11, 14], ["oats", 340, 380, 10.5, 14], ["potato", 70, 92, 1.6, 2.6], ["banana", 76, 95, 0.9, 1.5], ["broccoli", 30, 44, 2.8, 4.6], ["bread-wholemeal", 210, 255, 8, 11],
    ["olive-oil", 880, 900, 0, 0], ["peanut-butter", 590, 640, 24, 31], ["chickpeas", 105, 140, 6.5, 8.5], ["kidney-beans", 100, 130, 7, 9], ["lentils-red", 320, 350, 22, 27], ["baked-beans", 75, 105, 4.2, 5.2]])
    if (food(id)) { near(food(id).per100.kcal, k1, k2, `${id} kcal`); near(food(id).per100.protein, p1, p2, `${id} protein`); }
});

test("allergies: a yes, a may and a don't-know all count as a yes", () => {
  assert.ok(allergyHit(food("cheddar"), ["milk"]) && allergyHit(food("milk-lactose-free"), ["milk"]), "lactose-free milk is still milk"); assert.ok(allergyHit(food("whey"), ["nuts"]), "may contain counts"); assert.ok(!allergyHit(food("chicken-breast"), ["milk", "eggs", "nuts", "gluten"]));
  const unchecked = { ...food("cheddar"), may: null }; assert.equal(allergensIn(unchecked).length, 14); assert.ok(allergyHit(unchecked, ["peanuts"]));
  for (const f of FOODS) for (const a of allergensIn(f)) assert.ok(!allowed(f, { allergens: [a] }), `${f.id} got past ${a}`);
});

test("diets go by what it's made from", () => {
  const ok = (id, d) => dietOk(food(id), [d]);
  assert.ok(!ok("bacon-medallions", "vegetarian") && !ok("bacon-medallions", "halal") && !ok("bacon-medallions", "kosher")); assert.ok(!ok("parmesan", "vegetarian"), "parmesan is made with rennet from calves"); assert.ok(ok("cheddar", "vegetarian") && !ok("cheddar", "vegan") && !ok("cheddar", "dairy_free"));
  assert.ok(!ok("prawns", "kosher") && ok("prawns", "pescatarian") && !ok("prawns", "vegetarian")); assert.ok(!ok("basa", "kosher"), "no scales"); assert.ok(ok("chicken-breast", "halal") && !ok("chicken-breast", "pescatarian")); assert.ok(!ok("seitan", "gluten_free"));
  for (const f of FOODS) if (dietOk(f, ["vegan"])) assert.ok(dietOk(f, ["vegetarian", "pescatarian"]) && !f.contains.includes("milk") && !f.contains.includes("eggs"), f.id);
  assert.ok(!mixOk([food("beef-mince"), food("cheddar")], ["kosher"]) && mixOk([food("beef-mince"), food("cheddar")], []) && mixOk([food("salmon"), food("cheddar")], ["kosher"]));
});

test("'never serve me' understands people", () => {
  const out = (t) => ids((f) => neverHit(f, t));
  assert.deepEqual(out("liver").sort(), ["chicken-liver", "lamb-liver"]); assert.ok(out("eggs").includes("egg") && !out("eggs").includes("yoghurt")); assert.deepEqual(out(["goat cheese"]), ["goats-cheese"]);
  assert.ok(out("pork").includes("bacon-medallions") && out("pork").includes("ham") && !out("pork").includes("turkey-mince")); assert.ok(out("fish").includes("tinned-tuna") && !out("fish").includes("prawns")); assert.ok(out("yogurt").includes("skyr") && out("Yoghurts").includes("skyr")); assert.deepEqual(out(""), []);
  assert.deepEqual(unknownTerms("latex, liver and Salmon"), ["latex"]); assert.ok(otherHit(food("salmon"), "salmon"));
});

test("amounts read the way a cook would say them", () => {
  const say = (id, g) => amount(food(id), g);
  assert.equal(say("egg", 100), "2 eggs"); assert.equal(say("egg", 50), "1 egg"); assert.equal(say("milk-semi", 206), "200 ml"); assert.equal(say("chicken-breast", 320), "2 breasts"); assert.equal(beside(food("chicken-breast"), 320), "320 g"); assert.equal(beside(food("egg"), 100), "");
  assert.equal(say("chicken-breast", 200), "200 g"); assert.equal(say("tinned-tuna", 102), "1 × 145 g tin"); assert.equal(say("tinned-tuna", 204), "2 × 145 g tins"); assert.equal(say("yoghurt", 200), "200 g"); assert.equal(say("yoghurt", 40), "2 tbsp"); assert.equal(say("butter", 5), "1 tsp"); assert.equal(say("butter", 10), "2 tsp"); assert.equal(say("beef-mince-lean", 251), "250 g");
  assert.equal(Math.round(macrosOf(food("egg"), 100).kcal), food("egg").per100.kcal);
});

test("the list in tools/ and the shipped file match", { skip: !existsSync(new URL("../../tools/foods.txt", import.meta.url)) && "not in the repo" }, () => {
  const typed = readFileSync(new URL("../../tools/foods.txt", import.meta.url), "utf8").split("\n").filter((l) => /^[a-z0-9-]+\|/.test(l)).map((l) => l.split("|").slice(0, 2).join("|"));
  assert.deepEqual(TABLE.split("\n").filter((l) => /^[a-z0-9-]+\|/.test(l)).map((l) => l.split("|").slice(0, 2).join("|")), typed, "run tools/make_foods.py");
});

test("the cupboard basics are in, and gluten is where people expect it", () => {
  for (const g of ["Rice, pasta and grains", "Bread and wraps", "Potatoes", "Vegetables", "Fruit"]) assert.ok(FOODS.filter((f) => f.group === g).length >= 3, g);
  for (const id of ["pasta", "couscous", "oats", "bread-white", "pearl-barley", "gnocchi"]) assert.ok(!dietOk(food(id), ["gluten_free"]), id);
  for (const id of ["basmati", "potato", "rice-noodles", "banana", "broccoli"]) assert.ok(dietOk(food(id), ["gluten_free", "vegan", "halal", "kosher"]) && !allergyHit(food(id), ["gluten", "celery", "nuts", "milk"]), id);
  assert.ok(allergyHit(food("celery"), ["celery"]) && allergyHit(food("celeriac"), ["celery"])); assert.ok(!neverHit(food("butternut"), ["nuts", "butter"]));
  assert.equal(amount(food("onion"), 75), "½ onion"); assert.equal(amount(food("potato"), 350), "2 potatoes"); assert.equal(amount(food("garlic"), 8), "2 cloves"); assert.equal(amount(food("tinned-tomatoes"), 200), "½ × 400 g tin"); assert.equal(amount(food("peas"), 90), "6 tbsp");
});

test("over three hundred foods, and words that don't catch the wrong ones", () => {
  assert.ok(FOODS.length >= 300, `${FOODS.length}`);
  const out = (t) => ids((f) => neverHit(f, t));
  assert.ok(out("olives").includes("olives") && !out("olives").includes("olive-oil"), "no olives still leaves olive oil"); assert.ok(out("olive oil").includes("olive-oil"));
  for (const id of ["nutmeg", "butternut", "coconut-milk", "pumpkin-seeds"]) assert.ok(!out("nuts").includes(id), id); assert.ok(out("nuts").includes("almonds") && out("nuts").includes("peanut-butter"));
  assert.ok(out("spicy").includes("chilli") && out("spicy").includes("hot-sauce")); assert.ok(!dietOk(food("honey"), ["vegan"]) && dietOk(food("honey"), ["vegetarian"])); assert.ok(!dietOk(food("red-wine"), ["halal"]) && !dietOk(food("gelatine"), ["vegetarian"]) && !dietOk(food("worcestershire"), ["vegetarian"]));
  assert.ok(dietOk(food("tamari"), ["gluten_free"]) && !dietOk(food("soy-sauce"), ["gluten_free"])); assert.ok(allergyHit(food("ketchup"), ["celery"]) && allergyHit(food("vinegar-wine"), ["sulphites"]));
  assert.equal(amount(food("olive-oil"), 13.5), "1 tbsp"); assert.equal(amount(food("paprika"), 2.3), "1 tsp"); assert.equal(amount(food("salt"), 1), "a pinch"); assert.equal(amount(food("chickpeas"), 240), "1 × 400 g tin");
});

test("health ticks rule foods out", () => {
  const out = (flag) => ids((f) => careHit(f, [flag])); for (const id of ["lamb-liver", "chicken-liver", "brie", "blue-cheese", "goats-cheese", "smoked-salmon", "parma-ham", "red-wine"]) assert.ok(!allowed(food(id), { flags: ["pregnant"] }), `${id} while pregnant`); for (const id of ["cheddar", "egg", "salmon", "tinned-tuna"]) assert.ok(allowed(food(id), { flags: ["pregnant"] }), id);
  assert.deepEqual(out("medicines"), ["grapefruit"]); assert.deepEqual(out("kidney").sort(), ["soya-protein", "whey"]); assert.ok(!allowed(food("whey"), { flags: ["young"] }) && !allowed(food("beer"), { flags: ["young"] })); assert.deepEqual(out("heart"), []);
});
