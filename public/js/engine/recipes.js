// Recipes: read from plain text, added up from their ingredients, and checked against what someone can eat.
//
// How a recipe is written, in js/data/recipes/:
//   = id | name | styles | meals | minutes | serves | tags          tags: keeps N (days in the fridge), freezes, packs, cold, overnight, hob, oven, microwave, grill, blender
//   food grams role, food grams role, ...                           for the whole dish, weighed raw
//   One step on each line, and an empty line at the end.
// The role says what changes between portionings: s starch, v vegetables or fruit, o added fat or sugar. No role means it stays the same, like the protein.
// Nobody has cooked these yet. The public launch waits until somebody has, with the times and portions checked.
import starters from "../data/recipes/starters.js";
import british from "../data/recipes/british.js";
import mediterranean from "../data/recipes/mediterranean.js";
import asian from "../data/recipes/asian.js";
import indianMexican from "../data/recipes/indian-mexican.js";
import quick from "../data/recipes/quick.js";
import batch from "../data/recipes/batch.js";
import snacks from "../data/recipes/snacks.js";
import { allowed, food, macrosOf, mixOk, none, plus, allergensIn } from "./foods.js";

export const COOKED = { reviewer: "someone who has cooked every one", checkedBy: "" };
const TIMES = { healthy: {}, build: { s: 1.5, o: 1.3 }, lean: { s: 0.5, o: 0.5, v: 1.5 } };
export const VERSIONS = [["lean", "Lean"], ["healthy", "Healthy"], ["build", "Build"]];
export const STYLES = ["British", "Italian", "Indian", "Chinese", "Mexican", "Mediterranean", "Middle Eastern", "Thai", "Japanese"], KIT = ["hob", "oven", "microwave", "grill", "blender"];

const list = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
export function parse(text, tier) {
  return text.split(/\n\s*\n/).map((block) => block.trim().split("\n").map((l) => l.trim()).filter(Boolean)).filter((b) => b[0]?.startsWith("=")).map(([head, things, ...steps]) => {
    const [id, name, styles, meals, minutes, serves, tags = ""] = head.slice(1).split("|").map((x) => x.trim()), t = list(tags);
    return { id, name, styles: list(styles), meals: list(meals), minutes: +minutes, serves: +serves, tier, steps,
      ingredients: list(things).map((x) => { const [foodId, grams, role = ""] = x.split(" "); return { foodId, grams: +grams, role }; }),
      keeps: +(t.find((x) => x.startsWith("keeps")) || "").slice(6) || 0, freezes: t.includes("freezes"), packs: t.includes("packs"), cold: t.includes("cold"), overnight: t.includes("overnight"), kit: t.filter((x) => KIT.includes(x)) };
  });
}
export const RECIPES = [...parse(starters, "free"), ...[british, mediterranean, asian, indianMexican, quick, batch, snacks].flatMap((t) => parse(t, "plus"))];
const BY = new Map(RECIPES.map((r) => [r.id, r]));
export const recipe = (id) => BY.get(id);

// Things that come whole. Nobody cracks three tenths of an egg, so these are rounded before anything is added up.
const WHOLE = { egg: 1, slice: 0.5, wrap: 0.5, pitta: 0.5, bagel: 0.5, roll: 0.5, muffin: 0.5, naan: 0.5 };
function whole(f, g) { const step = WHOLE[f.unit?.one]; return step && g > 0 ? Math.max(step, Math.round(g / f.unit.g / step) * step) * f.unit.g : g; }

// What goes in the pan for this many servings of this version. scale makes each plate a bit bigger or smaller.
export function cook(r, { version = "healthy", servings = r.serves, scale = 1 } = {}) {
  return r.ingredients.map((i) => { const f = food(i.foodId); return { food: f, role: i.role, grams: whole(f, (i.grams * (TIMES[version][i.role] || 1) * servings * scale) / r.serves) }; });
}
const sums = new Map();
export function perServing(r, version = "healthy", scale = 1, servings = r.serves) {
  const key = `${r.id} ${version} ${scale} ${servings}`; if (sums.has(key)) return sums.get(key);
  const m = cook(r, { version, scale, servings }).reduce((sum, { food: f, grams }) => plus(sum, macrosOf(f, grams), 1 / servings), none());
  if (sums.size > 20000) sums.clear(); sums.set(key, m); return m;
}

const foods = (r) => r.ingredients.map((i) => food(i.foodId));
export const suits = (r, answers) => foods(r).every((f) => allowed(f, answers)) && mixOk(foods(r), answers.diets || []);
// The allergens on the recipe page: what's in it, then what it might hold.
export function allergens(r) { const inIt = [...new Set(foods(r).flatMap((f) => f.contains || []))], all = [...new Set(foods(r).flatMap(allergensIn))]; return { contains: inIt.sort(), may: all.filter((a) => !inIt.includes(a)).sort() }; }
// 1 cheap, 2 middle, 3 treat. Only what there's a real amount of counts.
export function cost(r) { const big = r.ingredients.filter((i) => i.grams / r.serves >= 40).map((i) => food(i.foodId).cost); return big.includes(3) ? 3 : big.filter((c) => c === 2).length ? 2 : 1; }
export const plants = (r, diet) => foods(r).every((f) => allowed(f, { diets: [diet] }));

// A steady shuffle, so the ideas change every day and stay put while someone is looking at them.
export function mix(text) { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// A big pot that keeps does two or three meals, so it counts as half the time.
export const effort = (r) => (r.serves >= 4 && r.keeps >= 2 ? r.minutes / 2 : r.minutes);
// How well a recipe fits someone's tastes, time and budget. Nothing here can let in something they can't eat.
export function liking(r, food = {}) {
  const styles = food.cuisines || [], short = food.cookMinutes || 30;
  return (r.styles.some((s) => styles.includes(s)) ? 2 : 0) + (effort(r) <= short ? 1 : effort(r) > short * 1.5 ? -2 : 0) + (food.budget === "tight" ? 2 - cost(r) : food.budget === "easy" ? 0 : cost(r) === 3 ? -0.5 : 0);
}
const proteinShare = (r) => { const m = perServing(r); return (4 * m.protein) / m.kcal; };          // 0.1 to 0.5: most people are short of protein, not of ideas
export const ideas = (pool, meal, food, day, n = 3) => pool.filter((r) => r.meals.includes(meal)).map((r) => [liking(r, food) + proteinShare(r) * 2 + mix(r.id + day) * 3, r]).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, r]) => r);
export const mealAt = (hour) => (hour >= 4 && hour < 11 ? "breakfast" : hour >= 11 && hour < 15 ? "lunch" : hour >= 15 && hour < 21 ? "dinner" : "snack");
