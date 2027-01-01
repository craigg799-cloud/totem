// What's been eaten today, what's left, and what would fit. No screens in here, and nothing that tells anyone off.
import { MACROS, none, plus } from "./foods.js";
import { perServing } from "./recipes.js";

export const total = (food = []) => food.reduce((sum, x) => plus(sum, x), none());
export const tidy = (m) => Object.fromEntries(MACROS.map((k) => [k, k === "kcal" ? Math.round(m[k] || 0) : Math.round((m[k] || 0) * 10) / 10]));
export const left = (targets, eaten) => ({ kcal: Math.max(0, targets.kcal - eaten.kcal), protein: Math.max(0, targets.protein - eaten.protein) });

// For a meal out, or a day with no scales. A hand grows with the person it belongs to, so these are fair for most people.
const hand = (name, sub, m) => ({ name, sub, ...tidy({ ...none(), ...m, kcal: 4 * (m.protein || 0) + 4 * (m.carbs || 0) + 9 * (m.fat || 0) + 2 * (m.fibre || 0) }) });
export const HANDS = [hand("A palm of protein", "Meat, fish, eggs or tofu", { protein: 25, fat: 6 }), hand("A fist of carbs", "Rice, pasta, potatoes or bread", { carbs: 40, protein: 4, fat: 1, fibre: 2 }), hand("A thumb of fat", "Oil, butter, nuts or cheese", { fat: 11, protein: 1 }), hand("Two fists of veg", "Any colour", { carbs: 9, protein: 3, fibre: 5, fat: 0.5 })];

// Cooked weight for every gram of raw or dry weight, worked out from the same food tables. Meat loses water, and rice takes it on.
const COOKED = { basmati: 3, "white-rice": 3, "brown-rice": 2.8, "wild-rice": 2.8, pasta: 2.4, "pasta-wholewheat": 2.7, "egg-noodles": 2.6, "fresh-egg-pasta": 1.7, couscous: 2.2, bulgur: 2.3, quinoa: 3.5, "pearl-barley": 2.7, buckwheat: 2.9, "lentils-red": 3, "lentils-green": 2.7 };
const READY = ["cooked-chicken", "turkey-slices", "ham", "parma-ham", "smoked-salmon", "smoked-trout", "smoked-mackerel", "cooked-prawns", "crab-sticks", "crab", "anchovies"];
export const cookedShare = (f) => (READY.includes(f.id) || /^(Tinned|Smoked)/.test(f.name) ? null : COOKED[f.id] || { "Meat and poultry": 0.75, "Fish and seafood": 0.8 }[f.group] || null);
// Where the amount starts when someone picks a food.
const START = { "Meat and poultry": 130, "Fish and seafood": 130, "Rice, pasta and grains": 75, "Cereals and flour": 40, Vegetables: 80, Fruit: 80, "Beans and pulses": 120, "Nuts and seeds": 30, "Eggs and dairy": 30, "Plant protein": 120, Potatoes: 200, "Crackers and crisps": 30 };
export function startAt(f) { const u = f.unit; if (u?.spoon === "ml") return Math.round(200 * u.g); if (u?.spoon) return u.g * (f.group === "Eggs and dairy" && u.g >= 20 ? 7 : 1); return u ? (f.id === "egg" ? 2 : u.g < 10 ? Math.max(1, Math.round(25 / u.g)) : 1) * u.g : START[f.group] || 50; }
export const stepOf = (f) => { const u = f.unit; return u?.spoon === "ml" ? 50 * u.g : u?.spoon ? (u.g >= 20 ? 20 : u.g) : u ? (u.g >= 100 ? u.g / 2 : u.g < 10 ? u.g * 5 : u.g) : 10; };

// Recipes that finish the day well: enough protein, and not past the calories. Used once something has been logged.
export function fits(pool, need, version, n = 3) {
  const room = need.kcal + 60; return pool.map((r) => { const m = perServing(r, version); return { r, m, miss: m.kcal > room ? 9 : Math.max(0, need.protein - m.protein) / 25 + Math.max(0, need.kcal - m.kcal) / 500 }; }).filter((x) => x.miss < 9).sort((a, b) => a.miss - b.miss).slice(0, n).map((x) => x.r);
}
// The line under the bars. It says what's left, or that it's done. Going over gets no comment at all.
export function word(targets, eaten, say) {
  const l = left(targets, eaten), p = Math.round(l.protein / 5) * 5; if (!eaten.kcal) return "";
  if (p <= 5) return l.kcal > 250 ? "Protein's done for today." : "That's your day done. Nice work."; return say.kcal && l.kcal < 60 ? `${p} g of protein left. A yoghurt or a shake would do it, or leave it for tomorrow.` : `${p} g of protein to go.`;
}
