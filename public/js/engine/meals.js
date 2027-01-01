// A week of meals. It deals out food someone likes and can eat, then sizes the plates until each day lands on their numbers.
// The same week always comes out the same way, so nothing jumps about when the app is opened again.
import { food as foodBy, MACROS, none, plus } from "./foods.js";
import { effort, liking, mix, perServing } from "./recipes.js";
import { SAFETY } from "../safety.js";

export const SLOTS = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["dinner", "Dinner"], ["snack", "Snack"]];
export const LIMITS = { low: 0.8, high: 1.3, step: 0.05, kcal: 0.05, protein: 10 };
const SIZES = Array.from({ length: 11 }, (_, i) => Math.round((LIMITS.low + i * LIMITS.step) * 100) / 100);

function dice(seed) { let a = Math.floor(mix(seed) * 4294967296); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seen = new Map();                                                             // one plate of everything, worked out once
function plate(r, version, scale) { let m = seen.get(r); if (!m) seen.set(r, (m = {})); const k = version + scale; return (m[k] ||= perServing(r, version, scale, r.serves)); }
export const mealMacros = (m, find) => plate(find(m.recipeId), m.portioning, m.scale);
export const dayTotal = (meals, find) => meals.reduce((sum, m) => plus(sum, mealMacros(m, find)), none());

// How far a day is from the numbers: 0 is spot on. Short protein costs more than spare protein, and going over costs the same as going under. Fibre from 25 to 50 g and salt under 6 g are best.
function miss(sum, t) { const k = Math.abs(sum.kcal - t.kcal) / t.kcal, p = t.protein - sum.protein; return Math.max(0, k - 0.015) * 40 + (p > 0 ? p / 12 : Math.max(0, -p - 30) / 40) + Math.max(0, 25 - sum.fibre, sum.fibre - 50) / 25 + Math.max(0, sum.salt - (t.salt || SAFETY.salt.most)) * (t.salt ? 0.5 : 0.3); }

// Real food first. A shake is handy, but one a day is plenty.
const powder = (r) => r.ingredients.some((i) => ["whey", "soya-protein"].includes(i.foodId));

// Sizes the three meals together and picks snacks for the gap. snacks: what they could have. used: how often each has been had this week.
function sizeDay(meals, version, t, snacks, used, keep = []) {
  if (!t) return { scale: 1, snacks: keep.length ? keep : snacks.slice(0, 1), cost: 0 };                               // no numbers: standard plates and something small
  const at = new Map(SIZES.map((s) => [s, meals.reduce((sum, r) => plus(sum, plate(r, version, s)), none())])), one = at.get(1) || none(), most = t.kcal >= 3000 ? 4 : t.kcal >= 2300 ? 3 : 2; let best = null;
  const had = meals.filter(powder).length, shakes = (list) => { const n = list.filter(powder).length; return n * 0.35 + Math.max(0, n + had - 1) * 1.2; };
  const tryIt = (list) => {
    const extra = list.reduce((sum, r) => plus(sum, plate(r, version, 1)), none()), want = meals.length ? (t.kcal - extra.kcal) / one.kcal : 1, near = SIZES.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
    for (const scale of new Set([near, Math.min(1.3, Math.round((near + 0.05) * 100) / 100), Math.max(0.8, Math.round((near - 0.05) * 100) / 100)])) {
      const sum = plus(at.get(scale), extra), cost = miss(sum, t) + list.reduce((n, r) => n + (used[r.id] ? Math.max(0, used[r.id] - 3) * 0.2 : 0.3), 0) + list.length * 0.05 + Math.abs(scale - 1) * 0.5 + shakes(list); if (!best || cost < best.cost) best = { scale, snacks: list, cost };
    }
  };
  if (keep.length) { tryIt(keep); return best; }
  tryIt([]); for (let round = 0; round < most; round++) { const from = best.snacks; if (from.length < round) break; for (const r of snacks) if (from.filter((x) => x === r).length < (snacks.length < 4 ? 2 : 1)) tryIt([...from, r]); if (best.snacks.length <= round) break; }
  return best;
}

// Everything a slot can be, quickest answers first. Time gives way when there's too little to choose from. Allergies, diets and "never" have already been applied and never give way.
function choicesFor(pool, slot, food, limit) { const all = pool.filter((r) => r.meals.includes(slot)), quick = all.filter((r) => effort(r) <= limit); return quick.length >= 4 ? quick : all; }
function pickOne(list, weight, roll) { const w = list.map((r) => Math.exp(weight(r))), total = w.reduce((a, b) => a + b, 0); let x = roll() * total; for (let i = 0; i < list.length; i++) { x -= w[i]; if (x <= 0) return list[i]; } return list.at(-1); }

// The fresh things a dish needs. Dishes that share them make for a shorter shop and less in the bin.
const fresh = new Map(), freshIn = (r) => { if (!fresh.has(r.id)) fresh.set(r.id, r.ingredients.filter((i) => ["Fruit and veg", "Meat and fish", "Fridge"].includes(foodBy(i.foodId).aisle) && i.grams >= 20).map((i) => i.foodId)); return fresh.get(r.id); };

// What counts as oily fish, tuna, red meat and processed meat. How often each can turn up in a week is in js/safety.js. Past that, something else gets picked.
const OILY = ["salmon", "smoked-salmon", "tinned-salmon", "trout", "smoked-trout", "mackerel", "smoked-mackerel", "tinned-mackerel", "mackerel-tomato", "sardines", "tinned-sardines", "sardines-tomato", "kippers"], CURED = ["bacon-medallions", "streaky-bacon", "ham", "parma-ham", "pork-sausage", "turkey-slices"];
const { oily, tuna, red, cured } = SAFETY.weekMost; export const CAPS = { oily, tuna, red, cured };
const kinds = new Map(), kindsIn = (r) => { if (!kinds.has(r.id)) { const f = r.ingredients.map((i) => foodBy(i.foodId)), is = (fn) => f.some(fn); kinds.set(r.id, [is((x) => OILY.includes(x.id)) && "oily", is((x) => x.id.includes("tuna")) && "tuna", is((x) => /[blkg]/.test(x.kind) && !/stock/.test(x.id) && !CURED.includes(x.id)) && "red", is((x) => CURED.includes(x.id)) && "cured"].filter(Boolean)); } return kinds.get(r.id); };

// days: seven of { on, away, work }. keep: last plan's meals to leave alone, as { "2027-01-04 dinner": meal }. Gives back days ready to save, and how well they landed.
export function planWeek({ pool, food = {}, targets: t, version = "healthy", days, recent = [], keep = {}, seed = "", tries = 24 }) {
  const find = (id) => pool.find((r) => r.id === id), limit = food.cookMinutes || 30, all = Object.fromEntries(["breakfast", "lunch", "dinner"].map((s) => [s, choicesFor(pool, s, food, s === "dinner" ? limit : Math.min(limit, 25))])), snacks = pool.filter((r) => r.meals.includes("snack"));
  if (!all.breakfast.length || !all.lunch.length || !all.dinner.length) return null;
  const dense = (r) => { const m = plate(r, version, 1), need = t ? (4 * t.protein) / t.kcal : 0.25; return Math.min(0, (4 * m.protein) / m.kcal - need) * 9; };          // a dish with too little protein for this person gets picked less
  const base = (r) => liking(r, food) * 0.7 + dense(r) - (recent.includes(r.id) ? 2.2 : 0) - (powder(r) ? 1 : 0) - Math.max(0, plate(r, version, 1).salt - 2) * (t?.salt ? 2.5 : 0.8), kept = (d, slot) => { const m = keep[`${d.on} ${slot}`]; return m && find(m.recipeId) ? m : null; }; let best = null;
  for (let n = 0; n < tries; n++) {
    const roll = dice(`${seed} ${n}`), used = {}, eaten = {}, out = [], basket = new Set(), times = {}, pots = {}; let score = 0, last = null, spare = 0; const count = (r) => { used[r.id] = (used[r.id] || 0) + 1; for (const id of freshIn(r)) basket.add(id); for (const k of kindsIn(r)) times[k] = (times[k] || 0) + 1; }, full = (r) => (kindsIn(r).some((k) => (times[k] || 0) >= CAPS[k]) ? 6 : 0), shared = (r) => { const f = used[r.id] ? [] : freshIn(r); return f.length ? f.filter((id) => basket.has(id)).length / f.length : 0.5; };
    const mornings = [pickOne(all.breakfast, base, roll)]; mornings.push(pickOne(all.breakfast.filter((r) => r !== mornings[0]).concat(all.breakfast.length < 2 ? mornings : []), base, roll));
    days.forEach((d, i) => {
      if (d.away) { out.push({ on: d.on, meals: [], total: null }); last = null; return; }
      const pull = (r, again) => base(r) - (used[r.id] ? again + (used[r.id] - 1) * 2.5 : 0) + shared(r) * 6 - full(r), meals = [], put = (slot, r, more = {}) => { meals.push({ slot, r, ...more }); count(r); };
      const b = kept(d, "breakfast"), l = kept(d, "lunch"), e = kept(d, "dinner"); put("breakfast", b ? find(b.recipeId) : mornings[i % 2], b ? { locked: true } : {});
      const again = last && last.keeps >= 1 && (last.packs || !d.work) && last.serves >= 2 && used[last.id] < 3; if (l) put("lunch", find(l.recipeId), { locked: true }); else if (again && roll() < 0.8) put("lunch", last, { leftover: true }); else put("lunch", pickOne(all.lunch, (r) => pull(r, 0.3) + (d.work ? (r.packs ? 1.2 : -2.5) : 0), roll));
      const style = last?.styles[0], pot = pots[i]; if (e) put("dinner", find(e.recipeId), { locked: true }); else if (pot) put("dinner", pot, { leftover: true });
      else put("dinner", pickOne(all.dinner.filter((r) => r !== meals[1].r).concat(all.dinner.length < 2 ? all.dinner : []), (r) => pull(r, 2.2) - (style && r.styles.includes(style) ? 0.6 : 0) + (r.keeps && r.packs ? (r.serves >= 4 ? 1.6 : 0.7) : 0), roll));
      const cooked = meals[2]; last = cooked.leftover ? null : cooked.r; if (last && !e && last.serves >= 4 && last.keeps >= 2 && i < 5 && !days[i + 1].away && !days[i + 2].away && !kept(days[i + 2], "dinner") && !pots[i + 1] && roll() < (limit <= 10 ? 0.9 : 0.7)) pots[i + 2] = last;          // a big pot does tonight and the night after next
      const small = snacks.filter((r) => !kindsIn(r).some((k) => (times[k] || 0) >= CAPS[k])), s = sizeDay(meals.map((m) => m.r), version, t, small.length >= 3 ? small : snacks, eaten), list = [...meals.map((m) => ({ slot: m.slot, recipeId: m.r.id, portioning: version, scale: s.scale, ...(m.leftover ? { leftover: true } : {}), ...(m.locked ? { locked: true } : {}) })), ...s.snacks.map((r) => ({ slot: "snack", recipeId: r.id, portioning: version, scale: 1 }))];
      for (const r of s.snacks) { eaten[r.id] = (eaten[r.id] || 0) + 1; for (const id of freshIn(r)) basket.add(id); for (const k of kindsIn(r)) times[k] = (times[k] || 0) + 1; } score += meals.reduce((sum, m) => sum + liking(m.r, food), 0) * 0.25 - s.cost * 2.2; if (meals[1].leftover && ++spare <= 4) score += limit <= 10 ? 2 : 1.5; out.push({ on: d.on, meals: list, total: dayTotal(list, find) });
    });
    for (const [id, c] of Object.entries(used)) if (c > 3 && !mornings.some((m) => m.id === id)) score -= (c - 3) * 1.2; for (const k in CAPS) score -= Math.max(0, (times[k] || 0) - CAPS[k]) * 1.5;
    score -= basket.size * 0.5; if (!best || score > best.score) best = { score, days: out };
  }
  return { days: best.days, ...howClose(best.days, t) };
}
// Did it land? off: days outside the limits. short: about how much protein a day is missing on average.
export function howClose(days, t) {
  const real = days.filter((d) => d.meals.length); if (!t || !real.length) return { off: 0, short: 0 }; const sum = real.reduce((a, d) => plus(a, d.total), none());
  return { off: real.filter((d) => Math.abs(d.total.kcal - t.kcal) > t.kcal * LIMITS.kcal || t.protein - d.total.protein > LIMITS.protein).length, short: Math.max(0, Math.round(t.protein - sum.protein / real.length)), week: sum.kcal / real.length / t.kcal };
}

// Three other things for one meal, each with the whole day sized again around it. The rest of the day stays as it is.
export function swaps({ pool, food = {}, targets: t, version, day, index, seed = "", n = 3 }) {
  const find = (id) => pool.find((r) => r.id === id), old = day.meals[index], rest = day.meals.filter((_, i) => i !== index), snack = old.slot === "snack", have = new Set(day.meals.map((m) => m.recipeId));
  const list = pool.filter((r) => r.meals.includes(old.slot) && !have.has(r.id)).map((r) => { const d = resize([...rest.slice(0, index), { slot: old.slot, recipeId: r.id, portioning: version, scale: snack ? 1 : old.scale }, ...rest.slice(index)], version, t, find); return { r, meals: d.meals, total: d.total, cost: (t ? miss(d.total, t) * 1.6 : 0) - liking(r, food) * 0.5 - mix(seed + r.id) * 0.9 }; });
  return list.sort((a, b) => a.cost - b.cost).slice(0, n);
}
// Sizes a day's main meals again around whatever is in it now.
export function resize(meals, version, t, find) {
  const of = (snack) => meals.filter((m) => (m.slot === "snack") === snack).map((m) => find(m.recipeId)), { scale } = sizeDay(of(false), version, t, [], {}, of(true)), out = meals.map((m) => (m.slot === "snack" ? m : { ...m, portioning: version, scale }));
  return { meals: out, total: dayTotal(out, find) };
}
export const rounded = (m) => Object.fromEntries(MACROS.map((k) => [k, Math.round(m[k] * 10) / 10]));
