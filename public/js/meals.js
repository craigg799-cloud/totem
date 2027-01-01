// This week's meals: planned, swapped, kept and ticked off. The planning itself is in engine/meals.js.
import { all, get, put } from "./log.js";
import { readJSON, writeJSON } from "./keys.js";
import { addDays, mondayOf, weekday } from "./dates.js";
import { factsFor } from "./engine/timeoff.js";
import { dayTotal, planWeek, resize, rounded, swaps } from "./engine/meals.js";
import { RECIPES, recipe, suits } from "./engine/recipes.js";
import { hasPlus } from "./plus.js";
import { eater } from "./state.js";
import { SAFETY } from "./safety.js";

export const cookingFor = () => Math.min(8, Math.max(1, readJSON("meals")?.people || 1));
export const setCookingFor = (n) => writeJSON("meals", { ...readJSON("meals"), people: Math.min(8, Math.max(1, n)) });
const pool = (s) => RECIPES.filter((r) => suits(r, eater(s)) && (r.tier === "free" || hasPlus("recipes")));
const fine = (s, m) => { const r = recipe(m.recipeId); return !!r && suits(r, eater(s)); };
// The plan sizes plates for everyone with a target, whether or not they see the number. No target means standard plates.
export const aimOf = (s) => (s.goal?.targets && s.goal.mode !== "noNumbers" ? { kcal: s.goal.targets.kcal, protein: s.goal.targets.protein, ...(s.profile.health.flags.includes("bloodPressure") ? { salt: SAFETY.salt.highBloodPressure } : {}) } : null);
export const versionOf = (s) => ({ deficit: "lean", surplus: "build" })[s.goal?.mode] || "healthy";

export const planFor = (monday) => get("mealPlans", monday);
export const dayIn = (plan, day) => plan?.days.find((d) => d.on === day) || null;
export const mealsOn = (day) => dayIn(planFor(mondayOf(day)), day)?.meals || [];
const working = (s, day, f) => f.working ?? (s.profile.week.pattern !== "shifts" && weekday(day) > 0 && weekday(day) < 6);
const weekDays = (s, monday) => Array.from({ length: 7 }, (_, i) => { const on = addDays(monday, i), f = factsFor(s.profile, s.marks, on); return { on, work: working(s, on, f), away: on < s.day || ["holiday", "offgrid"].includes(f.away) }; });
function save(s, monday, days, short) { const aim = aimOf(s); return put("mealPlans", { id: monday, version: 1, source: { kind: "engine" }, weekOf: monday, ...(aim ? { for: { kcal: aim.kcal, protein: aim.protein } } : {}), short: short || 0, days: days.map((d) => ({ on: d.on, meals: d.meals, ...(d.total ? { total: rounded(d.total) } : {}) })) }); }
const recent = (s, monday) => [...new Set(all("mealPlans").filter((p) => p.weekOf < monday && p.weekOf >= addDays(monday, -7)).flatMap((p) => p.days.flatMap((d) => d.meals.filter((m) => m.slot !== "snack").map((m) => m.recipeId))))];

// Plans a week, or what's left of it. keep: which meals to leave alone. Without it, only the ones they locked.
export function plan(s, monday, { keep = (m) => m.locked, again = 0 } = {}) {
  const old = planFor(monday), held = {}; for (const d of old?.days || []) if (d.on >= s.day) for (const m of d.meals) if (m.slot !== "snack" && !m.leftover && keep(m) && fine(s, m)) held[`${d.on} ${m.slot}`] = m;
  const r = planWeek({ pool: pool(s), food: s.profile.food, targets: aimOf(s), version: versionOf(s), days: weekDays(s, monday), recent: recent(s, monday), keep: held, seed: `${monday} ${again}` }); if (!r) return false;
  const locked = new Set((old?.days || []).flatMap((d) => d.meals.filter((m) => m.locked).map((m) => `${d.on} ${m.slot}`))), past = (d) => dayIn(old, d.on);          // what's been and gone stays as it was
  return save(s, monday, r.days.map((d) => (d.on < s.day && past(d) ? past(d) : { ...d, meals: d.meals.map(({ locked: was, ...m }) => (was && locked.has(`${d.on} ${m.slot}`) ? { ...m, locked: true } : m)) })), r.short).ok;
}
// A new allergy, or something they've gone off, changes the plan there and then. Nothing unsafe is ever shown while it waits.
export function checked(s, monday) {
  const p = planFor(monday); if (!p) return null; const bad = p.days.some((d) => d.on >= s.day && d.meals.some((m) => !fine(s, m))); if (!bad) return { plan: p, changed: false };
  if (!plan(s, monday, { keep: () => true })) { save(s, monday, p.days.map((d) => (d.on < s.day ? d : { on: d.on, meals: d.meals.filter((m) => fine(s, m)) }))); } return { plan: planFor(monday), changed: true };
}
// Lots of fibre is good for them, but it takes some getting used to, so the first two weeks say so.
export const fibreNews = (p) => { const d = p.days.filter((x) => x.total); return all("mealPlans").length <= 2 && d.length > 0 && d.reduce((n, x) => n + x.total.fibre, 0) / d.length > 45; };
export const stale = (s, p) => { const a = aimOf(s), f = p?.for; return !!p && (!!a !== !!f || (!!a && (Math.abs(a.kcal - f.kcal) > 60 || Math.abs(a.protein - f.protein) > 10))); };

export const optionsFor = (s, day, index, round = 0) => swaps({ pool: pool(s), food: s.profile.food, targets: aimOf(s), version: versionOf(s), day: dayIn(planFor(mondayOf(day)), day), index, seed: `${day} ${index}`, n: (round + 1) * 3 }).slice(round * 3);
export function swap(s, day, index, recipeId) {
  const monday = mondayOf(day), p = structuredClone(planFor(monday)), d = dayIn(p, day), was = d.meals[index], size = (x) => Object.assign(x, resize(x.meals, versionOf(s), aimOf(s), recipe)); d.meals[index] = { slot: was.slot, recipeId, portioning: versionOf(s), scale: was.scale }; size(d);
  // Anything that was going to come out of the same pan changes with it, if the new dish keeps that long. If not, it gets a dish of its own.
  if (was.slot === "dinner" && !was.leftover) for (const [after, slot] of [[1, "lunch"], [2, "dinner"]]) {
    const then = dayIn(p, addDays(day, after)), l = then ? then.meals.findIndex((m) => m.slot === slot && m.leftover && m.recipeId === was.recipeId) : -1; if (l < 0) continue; const r = recipe(recipeId), goes = r.keeps >= after && r.serves >= (after > 1 ? 4 : 2) && (slot === "dinner" || r.packs || !working(s, then.on, factsFor(s.profile, s.marks, then.on)));
    if (goes) then.meals[l].recipeId = recipeId; else { const other = swaps({ pool: pool(s), food: s.profile.food, targets: aimOf(s), version: versionOf(s), day: then, index: l, seed: then.on, n: 1 })[0]; if (other) then.meals[l] = { slot, recipeId: other.r.id, portioning: versionOf(s), scale: then.meals[l].scale }; } size(then);
  }
  return save(s, monday, p.days, p.short).ok;
}
export function lock(s, day, index) { const monday = mondayOf(day), p = structuredClone(planFor(monday)), m = dayIn(p, day).meals[index]; m.locked = !m.locked; return put("mealPlans", p).ok; }
// Same again next week, as long as it all still suits them and the numbers haven't moved.
export function repeat(s, from, to) { const p = planFor(from), away = weekDays(s, to); if (!p) return false; return save(s, to, p.days.map((d, i) => { const on = addDays(to, i), meals = away[i].away ? [] : d.meals.filter((m) => fine(s, m)).map(({ locked, ...m }) => m); return { on, meals, total: meals.length ? dayTotal(meals, recipe) : null }; }), p.short).ok; }
// How many plates to cook now: everyone at the table, and again for tomorrow's lunch and the night after next when they come out of the same pan.
export function plates(day, index) {
  const m = mealsOn(day)[index], later = (after, slot) => m?.slot === "dinner" && !m.leftover && mealsOn(addDays(day, after)).some((x) => x.slot === slot && x.leftover && x.recipeId === m.recipeId), lunch = later(1, "lunch"), dinner = later(2, "dinner");
  return { n: cookingFor() * (1 + lunch + dinner), lunch, dinner };
}
// After a check-in, for people who use the plan: next week's meals, on next week's numbers. A plan that still fits is left alone.
export function planAhead(s, monday) { const used = all("mealPlans").some((p) => p.weekOf >= addDays(monday, -14)), p = planFor(monday); if (used && hasPlus("recipes") && (!p || stale(s, p))) plan(s, monday); }
// The week's first big pot: one cook that does another dinner as well.
export function bigCook(monday) { for (const d of planFor(monday)?.days || []) { const i = d.meals.findIndex((m) => m.slot === "dinner" && !m.leftover), p = i < 0 ? null : plates(d.on, i); if (p?.dinner) return { on: d.on, name: recipe(d.meals[i].recipeId).name, plates: p.n }; } return null; }
