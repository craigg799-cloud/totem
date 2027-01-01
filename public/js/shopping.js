// The week's shopping list: what they typed, what a recipe added, and for Plus everything the plan needs. The sums are in engine/shopping.js.
import { get, put } from "./log.js";
import { addDays, mondayOf, today } from "./dates.js";
import { getProfile, saveProfile } from "./profile.js";
import { addUp, isStaple, line, sync } from "./engine/shopping.js";
import { cook, recipe } from "./engine/recipes.js";
import { food } from "./engine/foods.js";
import { planFor, plates } from "./meals.js";
import { hasPlus } from "./plus.js";

const thisWeek = () => mondayOf(today());
// A new week starts with whatever they typed last week and didn't get.
function start(monday) { const old = monday === thisWeek() ? get("shoppingLists", addDays(monday, -7)) : null; return { id: monday, version: 1, source: { kind: "user" }, weekOf: monday, items: (old?.items || []).filter((i) => !i.ticked && (i.typedByHand || !i.foodId)) }; }
export const listOn = (monday = thisWeek()) => get("shoppingLists", monday) || start(monday);
export const save = (list) => put("shoppingLists", list);
export function edit(fn, monday = thisWeek()) { const l = structuredClone(listOn(monday)); fn(l); return save(l); }

// Everything still to be cooked that week, for everyone at the table.
function dishes(monday) { const p = planFor(monday), day = today(); return (p?.days || []).filter((d) => d.on >= day).flatMap((d) => d.meals.map((m, i) => (m.leftover || !recipe(m.recipeId) ? null : { recipe: recipe(m.recipeId), version: m.portioning, scale: m.scale, servings: plates(d.on, i).n }))).filter(Boolean); }
export const planned = (monday) => [...new Set((planFor(monday)?.days || []).flatMap((d) => d.meals.map((m) => m.recipeId)))];
// Brings the list up to date with the plan, and gives back what the plan needs. Nothing is saved unless something changed.
export function fill(monday = thisWeek()) {
  if (!hasPlus("autoShop")) return null; const need = addUp(dishes(monday)), now = listOn(monday), items = sync(now.items, need, getProfile().food.cupboard);
  if (JSON.stringify(items) !== JSON.stringify(now.items)) save({ ...now, items }); return need;
}
const cupboard = (fn) => saveProfile({ food: { cupboard: [...new Set(fn(getProfile().food.cupboard))] } });
export function tick(n, yes, monday) { let id; const r = edit((l) => { l.items[n].ticked = yes; id = l.items[n].foodId; }, monday); if (id && isStaple(food(id))) cupboard((c) => (yes ? [...c, id] : c.filter((x) => x !== id))); return r; }
export const ranOut = (id) => cupboard((c) => c.filter((x) => x !== id));
// One recipe's ingredients, for anyone. The same food twice becomes one line, and salt and water stay off it.
export function addRecipe(id, o) {
  return edit((l) => { for (const { food: f, grams } of cook(recipe(id), o)) { if (f.id === "salt") continue; const old = l.items.find((i) => i.foodId === f.id && i.typedByHand && !i.ticked); const fresh = { ...line(f.id, grams + (old?.needGrams || 0)), typedByHand: true }; if (old) Object.assign(old, fresh); else l.items.push(fresh); } });
}
