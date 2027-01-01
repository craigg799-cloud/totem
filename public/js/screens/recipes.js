// Recipes: a few ideas for the next meal, the whole list, and a page for each with amounts that follow how someone eats.
import { $, esc, icon, on, onChange, plural, sheet } from "../ui.js";
import { amount, beside, terms, unknownTerms } from "../engine/foods.js";
import { allergens, cook, ideas, mealAt, perServing, RECIPES, recipe, suits, VERSIONS } from "../engine/recipes.js";
import { makeGoal } from "../engine/goal.js";
import { hasPlus } from "../plus.js";
import { join } from "./words.js";
import { canSee, tag } from "./plus.js";
import { eater, now } from "../state.js";

const MEALS = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["dinner", "Dinner"], ["snack", "Snack"]], KEEPS = ["", "Keeps for a day in the fridge.", "Keeps for two days in the fridge.", "Keeps for three days in the fridge."];
const SAYS = { lean: "Less starch and oil, more veg, and the same protein.", healthy: "The standard plate.", build: "Half as much starch again, a bit more oil, and the same protein." };
export const isLocked = (r) => r.tier === "plus" && !hasPlus("recipes");
// Which version is theirs, and which numbers they see. Someone who keeps numbers off gets the standard plate and no labels about leanness.
export function eats(s) { const a = makeGoal(s.person, s.goal?.mode), show = s.goal?.targets ? a.show : { kcal: false, protein: false }; return { show, version: !show.kcal ? "healthy" : { deficit: "lean", surplus: "build" }[s.goal.mode] || "healthy" }; }
export const suitable = (s) => RECIPES.filter((r) => suits(r, eater(s)));
const open = (s) => suitable(s).filter((r) => !isLocked(r));
export const facts = (r, e, scale = 1) => { const m = perServing(r, e.version, scale); return [`${r.minutes} min`, e.show.protein && `${Math.round(m.protein)} g protein`, e.show.kcal && `${Math.round(m.kcal / 10) * 10} kcal`].filter(Boolean).join(", "); };
const row = (r, e) => (isLocked(r) ? `<button class="line-row off" data-act="plus-open"><span><b>${esc(r.name)}</b><small>${r.minutes} min</small></span>${tag}</button>` : `<button class="line-row" data-act="rec-open" data-id="${r.id}"><span><b>${esc(r.name)}</b><small>${facts(r, e)}</small></span>${icon("next", 20)}</button>`);

// Something they told us that the food list has never heard of. The app can't look out for it, so it says so.
export function unknownAllergy(s) { const lost = unknownTerms(s.profile.food.otherAllergy); return lost.length ? `<p class="note">You told us about ${esc(join(lost))}. We don't have that in our food list, so we can't look out for it. Check every recipe yourself.</p>` : ""; }
export function recipesSection(s) {
  const e = eats(s), pool = open(s), meal = mealAt(new Date().getHours()), list = ideas(pool, meal, s.profile.food, s.day);
  return `<section><div class="between"><h2>Recipes</h2><button class="text-btn" data-act="rec-list">See them all</button></div>${unknownAllergy(s)}${list.length ? `<p class="quiet">${{ breakfast: "Breakfast ideas for today.", lunch: "Lunch ideas for today.", dinner: "Dinner ideas for today.", snack: "Something small." }[meal]}</p><div>${list.map((r) => row(r, e)).join("")}</div>` : `<p class="quiet">${pool.length ? "Nothing for this meal fits everything you've told us. Have a look at the rest." : "None of these fit everything you've told us yet."}</p>`}</section>`;
}

let view = { meal: "", quick: false, find: "" };
function rows() {
  const s = now(), e = eats(s), all = suitable(s), want = view.find.toLowerCase().trim(), hidden = RECIPES.length - all.length, by = (a, b) => a.name.localeCompare(b.name);
  const list = all.filter((r) => (!view.meal || r.meals.includes(view.meal)) && (!view.quick || r.minutes <= 15) && (!want || `${r.name} ${r.styles.join(" ")}`.toLowerCase().includes(want))).sort(by), mine = list.filter((r) => !isLocked(r)), more = canSee() ? list.filter(isLocked) : [];
  return `<p class="quiet small" role="status">${mine.length ? plural(mine.length, "recipe") : more.length ? "Nothing in the free ones." : "Nothing matches."}${hidden ? ` ${hidden} ${hidden === 1 ? "is" : "are"} hidden, because of what you can't or won't eat.` : ""}</p>${mine.map((r) => row(r, e)).join("")}${more.length ? `<details class="more"><summary>${more.length} more with Plus</summary>${more.map((r) => row(r, e)).join("")}</details>` : ""}`;
}
const chip = (act, v, name, yes) => `<button class="mini${yes ? " on" : ""}" aria-pressed="${yes}" data-act="${act}" data-v="${v}">${name}</button>`;
function list() {
  const s = now();
  sheet(`<h2>Recipes</h2><label class="sr" for="rec-find">Find a recipe</label><input id="rec-find" class="line" type="search" placeholder="Find a recipe" value="${esc(view.find)}" data-on="rec-find" autocomplete="off">
    <div class="chips" role="group" aria-label="Show">${MEALS.map(([v, n]) => chip("rec-meal", v, n, view.meal === v)).join("")}${chip("rec-quick", "", "15 min or less", view.quick)}</div>${unknownAllergy(s)}<div id="rec-rows">${rows()}</div>`, { label: "Recipes", kind: "tall" });
}

let page = null;
// more: version, servings and scale to open with. From a planned meal there's also top and foot, the words and buttons that go round it, and the plate stays the size it was planned.
export function showRecipe(id, more) { page = null; show(id, more); }
function show(id, more = {}) {
  const s = now(), e = eats(s), r = recipe(id), again = page?.id === id; page = page?.id === id ? { ...page, ...more } : { id, version: e.version, servings: r.serves, scale: 1, ...more };
  const m = perServing(r, page.version, page.scale, page.servings), a = allergens(r), mine = s.profile.food.allergens.length || terms(s.profile.food.otherAllergy).length, tall = $(".sheet")?.scrollTop || 0;
  const d = sheet(`<p class="kicker">${esc([...r.styles.map((x) => x.replace(/^./, (c) => c.toUpperCase())), r.overnight ? "the night before" : `${r.minutes} min`].join(", "))}</p><h2>${esc(r.name)}</h2>${page.top || ""}
    ${e.show.kcal ? `<div class="macros">${[["Calories", Math.round(m.kcal / 10) * 10, ""], ["Protein", Math.round(m.protein), " g"], ["Carbs", Math.round(m.carbs), " g"], ["Fat", Math.round(m.fat), " g"]].map(([k, v, u]) => `<div><b>${v}${u}</b><span>${k}</span></div>`).join("")}</div><p class="quiet small">For one plate. Fibre ${Math.round(m.fibre)} g, salt ${m.salt.toFixed(1)} g.</p>
      ${page.planned ? "" : `<div><div class="chips" role="group" aria-label="Which plate">${VERSIONS.map(([v, n]) => chip("rec-version", v, n, page.version === v)).join("")}</div><p class="quiet small">${SAYS[page.version]}</p></div>`}` : e.show.protein ? `<p class="lead">${Math.round(m.protein)} g of protein a plate.</p>` : ""}
    <div class="between"><h3>For ${page.servings === 1 ? "one" : plural(page.servings, "plate")}</h3><div class="step-in slim"><button data-act="rec-plates" data-by="-1" aria-label="Fewer plates"${page.servings < 2 ? " disabled" : ""}>−</button><b>${page.servings}</b><button data-act="rec-plates" data-by="1" aria-label="More plates"${page.servings > 11 ? " disabled" : ""}>+</button></div></div>
    <ul class="things">${cook(r, { version: page.version, servings: page.servings, scale: page.scale }).map(({ food: f, grams }) => `<li><span>${esc(f.name)}</span><b>${amount(f, grams)}${beside(f, grams) ? ` <small>${beside(f, grams)}</small>` : ""}</b></li>`).join("")}</ul>
    <h3>How to make it</h3><ol class="steps">${r.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
    <p class="quiet">${[KEEPS[r.keeps], r.freezes && "Freezes well.", r.packs && "Good in a lunchbox."].filter(Boolean).join(" ")}</p>${s.profile.health.flags.includes("pregnant") ? `<p class="note">If you're pregnant: cook meat until there's no pink, use eggs with the British Lion stamp, and wash salad and veg well.</p>` : ""}
    <p class="${mine ? "note" : "quiet small"}">${a.contains.length ? `Contains ${join(a.contains)}.` : "None of the 14 main allergens are in the ingredients."}${a.may.length ? ` May contain ${join(a.may)}.` : ""}${mine ? " Always check the label. Recipes and factories change." : ""}</p>
    ${page.planned ? page.foot : e.show.protein || e.show.kcal ? `<button class="btn gold wide" data-act="food-plate" data-id="${r.id}" data-version="${page.version}">I ate this</button>` : ""}${page.planned && hasPlus("autoShop") ? "" : `<button class="btn wide" data-act="list-recipe" data-id="${r.id}" data-version="${page.version}" data-plates="${page.servings}" data-scale="${page.scale}">Add it all to my shop list</button>`}${page.planned ? "" : '<button class="btn plain wide" data-act="rec-list">All recipes</button>'}`, { label: r.name, kind: "tall" });
  if (again) d.scrollTop = tall;
}
on({
  "rec-list": list, "rec-open": (d) => { page = null; show(d.id); }, "rec-version": (d) => show(page.id, { version: d.v }), "rec-plates": (d) => show(page.id, { servings: page.servings + +d.by }),
  "rec-meal": (d) => { view.meal = view.meal === d.v ? "" : d.v; list(); }, "rec-quick": () => { view.quick = !view.quick; list(); },
});
onChange({ "rec-find": (f, kind) => { if (kind !== "input") return; view.find = f.value; $("#rec-rows").innerHTML = rows(); } });          // not on change: that fires as they tap a recipe, and would swap the button out from under the tap
