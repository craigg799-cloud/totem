// Turns a week of meals into a shopping list: added up in raw weight, rounded to packs you can buy, and in the order of a walk round the shop.
import { amount, food, FOODS } from "./foods.js";
import { cook } from "./recipes.js";

// Fruit and veg first and frozen last, the way most UK supermarkets are laid out.
export const WALK = ["Fruit and veg", "Bread", "Meat and fish", "Fridge", "Tins, pasta and rice", "Sauces, oils and spices", "Breakfast and baking", "Snacks, nuts and drinks", "Frozen"];
const LASTS = ["Herbs and spices", "Oils and spreads", "Baking", "Sauces and pastes", "Cereals and flour", "Nuts and seeds"], ALSO = ["basmati", "white-rice", "brown-rice", "wild-rice", "pasta", "pasta-wholewheat", "couscous", "bulgur", "quinoa", "honey", "raisins", "apricots", "dates", "prunes", "cranberries", "popcorn", "soya-mince", "nutritional-yeast", "capers", "lentils-red", "lentils-green", "split-peas", "peanut-butter", "tahini", "chia", "linseed", "whey", "soya-protein", "peas", "spinach-frozen", "mixed-veg"];
const FRESH = ["Fruit and veg", "Meat and fish", "Fridge"], KEEPERS = ["potato", "new-potato", "sweet-potato", "onion", "red-onion", "shallot", "garlic", "ginger", "carrot", "parsnip", "swede", "butternut", "cabbage", "red-cabbage", "beetroot", "apple", "orange", "satsuma", "lemon", "lime", "egg", "butter", "ghee", "spread-light", "cheddar", "parmesan", "edam", "emmental", "halloumi", "feta", "tofu-sausage", "seitan", "tempeh"];          // these see out another week
// Things that outlast a week. Once bought they're taken as being in the cupboard, until someone says they've run out.
export const isStaple = (f) => LASTS.includes(f.group) || ALSO.includes(f.id);

// dishes: [{ recipe, version, scale, servings }]. Gives back grams of each food, as bought.
export function addUp(dishes) { const need = new Map(); for (const d of dishes) for (const { food: f, grams } of cook(d.recipe, d)) need.set(f.id, (need.get(f.id) || 0) + grams); return need; }

// The packs that cover it with little left over, without ending up with four small ones instead of a big one. A pack that's a hair short still does: nobody buys a second for 15 g.
export function packsFor(need, packs) {
  if (!packs.length) return null; let best = null; const list = [...packs].sort((a, b) => b.g - a.g), enough = need * 0.95;
  const walk = (i, got, n, chosen) => {
    if (got >= enough) { const waste = Math.max(0, got - need), cost = waste + 60 * (n - 1); if (!best || cost < best.cost) best = { waste, n, cost, chosen }; return; }
    if (i === list.length || n > 12) return; const most = Math.ceil((enough - got) / list[i].g);
    for (let k = most; k >= 0; k--) walk(i + 1, got + k * list[i].g, n + k, k ? [...chosen, { label: list[i].label, count: k, g: list[i].g, ...(list[i].pounds ? { pounds: list[i].pounds } : {}) }] : chosen);
  };
  walk(0, 0, 0, []); return best || { waste: 0, n: Math.ceil(need / list[0].g), chosen: [{ label: list[0].label, count: Math.ceil(need / list[0].g), g: list[0].g }] };
}
// "650 g", "2 × 400 g tins", "12 kiwis". What to put in the trolley.
const many = (w) => (/(ch|sh|s|x)$/.test(w) ? `${w}es` : w === "mango" ? "mangoes" : `${w}s`);
function times(label, n) {
  if (n === 1) return label; const m = label.match(/^(\d+) (?!g\b|kg\b|ml\b|cl\b)(.+)$/); if (m) return `${m[1] * n} ${m[1] === "1" ? many(m[2]) : m[2]}`;
  return `${n} × ${/[a-z]{3,}$/i.test(label) ? many(label) : label}`;
}
export function buy(f, need) {
  const p = packsFor(need, f.packs), one = f.unit?.one, loose = (n) => `${n} ${n > 1 ? f.unit.many : one}`;
  if (p) { const counts = p.chosen.map((x) => { const m = x.label.match(/^(\d+) (.+)$/); return m && [one, f.unit?.many].includes(m[2]) ? m[1] * x.count : 0; }), all = counts.every(Boolean);          // a pack of three and a loose one is four peppers
    return { words: all ? loose(counts.reduce((a, b) => a + b, 0)) : counts.some(Boolean) ? loose(Math.ceil(need / f.unit.g - 0.15)) : p.chosen.map((x) => times(x.label, x.count)).join(" and "), ...p }; }
  const u = one && f.unit.g >= 5 ? Math.max(1, Math.ceil(need / f.unit.g - 0.15)) : 0; return { words: u ? loose(u) : amount(f, need), waste: 0, chosen: [] };
}

// The saved list brought up to date with the plan. Ticks stay, typed things stay, and something ticked comes back only if the plan now needs a good bit more.
export function sync(items, need, cupboard = []) {
  const out = []; for (const i of items) { if (!i.foodId || i.typedByHand) { out.push(i); continue; } const want = need.get(i.foodId); if (!want) { if (i.ticked) out.push(i); continue; } out.push(line(i.foodId, want, i.ticked && want <= (i.needGrams || 0) * 1.2)); }
  const have = new Set(out.filter((i) => !i.typedByHand).map((i) => i.foodId)); for (const [id, g] of need) if (!have.has(id) && !(cupboard.includes(id) && isStaple(food(id)))) out.push(line(id, g, false));
  return out.filter((i) => i.ticked || i.typedByHand || !i.foodId || !(cupboard.includes(i.foodId) && isStaple(food(i.foodId))));
}
export function line(id, g, ticked = false) { const f = food(id), b = buy(f, g); return { foodId: id, label: f.name, aisle: f.aisle, needGrams: Math.round(g * 10) / 10, packs: b.chosen.map(({ label, count }) => ({ label, count })), ticked }; }
// What they should have in already, for the quiet list at the bottom.
export const fromCupboard = (need, cupboard = []) => [...need.keys()].filter((id) => cupboard.includes(id) && isStaple(food(id))).map(food);
const order = new Map(FOODS.map((f, i) => [f.id, i]));
export const byAisle = (items) => [...WALK, ""].map((a) => [a, items.filter((i) => (WALK.includes(i.aisle) ? i.aisle : "") === a).sort((x, y) => (order.get(x.foodId) ?? 0) - (order.get(y.foodId) ?? 0))]).filter(([, l]) => l.length);          // fruit with fruit, tins with tins

// Fresh things they'll have more than a third of a pack of, and a recipe each that would use it up.
export function useUp(need, pool, planned = []) {
  const out = []; for (const [id, g] of need) { const f = food(id); if (!FRESH.includes(f.aisle) || KEEPERS.includes(id) || isStaple(f) || !f.packs.length) continue; const p = packsFor(g, f.packs), pack = Math.min(...p.chosen.map((x) => x.g)); if (p.waste < 60 || p.waste <= pack / 3) continue;
    const r = pool.filter((x) => !planned.includes(x.id)).map((x) => [x, x.ingredients.find((i) => i.foodId === id)?.grams || 0]).filter(([, n]) => n >= 40).sort((a, b) => Math.abs(a[1] - p.waste) - Math.abs(b[1] - p.waste))[0]?.[0]; if (r) out.push({ food: f, grams: p.waste, recipe: r }); }
  return out.sort((a, b) => b.grams - a.grams).slice(0, 2);
}
// An estimate in pounds, only when nearly everything on the list has a price somebody has checked.
export function total(items) { let sum = 0, known = 0, all = 0; for (const i of items) { if (!i.foodId) continue; all++; const packs = food(i.foodId)?.packs || [], list = (i.packs || []).map((p) => (packs.find((x) => x.label === p.label)?.pounds || 0) * p.count); if (list.length && list.every((x) => x > 0)) { known++; sum += list.reduce((a, b) => a + b, 0); } } return all >= 5 && known >= all * 0.9 ? Math.round(sum * (all / known)) : null; }
