// Your week of meals, on Eat and Today: a day at a time, each one a tap to cook, swap, keep or tick off.
import { closeSheet, esc, icon, on, plural, sheet, toast } from "../ui.js";
import { addDays, DAY_NAMES, mondayOf, shortDay, weekday } from "../dates.js";
import { mealMacros, SLOTS } from "../engine/meals.js";
import { recipe } from "../engine/recipes.js";
import { addFood, dropFood, foodOn } from "../diary.js";
import { checked, cookingFor, dayIn, fibreNews, lock, mealsOn, optionsFor, plan, planFor, plates, repeat, setCookingFor, stale, swap } from "../meals.js";
import { hasPlus } from "../plus.js";
import { canSee, tag } from "./plus.js";
import { eats, showRecipe } from "./recipes.js";
import { now } from "../state.js";

let refresh = () => {}; export const onMeals = (fn) => { refresh = fn; };
const lower = (x) => x.replace(/^./, (c) => c.toLowerCase()), NAME = Object.fromEntries(SLOTS), n0 = (x) => Math.round(x).toLocaleString("en-GB"); let week = 0, picked = null;
const ateAt = (day, m) => foodOn(day).findIndex((x) => x.recipeId === m.recipeId && x.slot === m.slot);
const facts = (m, e) => { const r = recipe(m.recipeId), x = mealMacros(m, recipe); return [m.leftover ? (m.slot === "dinner" ? "Cooked two nights ago" : "Cooked last night") : r.overnight ? "Make ahead" : `${r.minutes} min`, e.show.protein && `${n0(x.protein)} g protein`, e.show.kcal && `${n0(Math.round(x.kcal / 10) * 10)} kcal`].filter(Boolean).join(", "); };
const row = (s, day, m, i, e) => { const done = ateAt(day, m) >= 0, can = day <= s.day; return `<div class="meal${done ? " done" : ""}">${can ? `<button class="tick-row" aria-pressed="${done}" data-act="meal-ate" data-day="${day}" data-i="${i}" aria-label="I ate it: ${esc(recipe(m.recipeId).name)}"><i>${icon("tick", 20)}</i></button>` : ""}<button class="line-row" data-act="meal-open" data-day="${day}" data-i="${i}"><span><small>${NAME[m.slot]}${m.locked ? ", kept" : ""}</small><b>${esc(recipe(m.recipeId).name)}</b><small>${facts(m, e)}</small></span>${icon("next", 20)}</button></div>`; };

export function weekSection(s) {
  if (!hasPlus("recipes")) return canSee() ? `<section><button class="line-row off" data-act="plus-open"><span><b>Your week, planned for you</b><small>Meals you like, sized to your numbers</small></span>${tag}</button></section>` : "";
  if (!s.rules.proteinTarget) return `<section><h2>Your week</h2><p class="quiet">Your kidney team should set what you eat, so we don't plan your meals. The recipes are all still here.</p></section>`;
  const monday = addDays(mondayOf(s.day), week * 7), c = checked(s, monday), p = c?.plan, e = eats(s), people = `<div class="between"><span><b>Cooking for</b></span><div class="step-in slim"><button data-act="meal-people" data-by="-1" aria-label="Fewer people"${cookingFor() < 2 ? " disabled" : ""}>−</button><b>${cookingFor()}</b><button data-act="meal-people" data-by="1" aria-label="More people"${cookingFor() > 7 ? " disabled" : ""}>+</button></div></div>`;
  const tabs = `<div class="chips" role="group" aria-label="Which week">${["This week", "Next week"].map((n, i) => `<button class="mini${week === i ? " on" : ""}" aria-pressed="${week === i}" data-act="meal-week" data-n="${i}">${n}</button>`).join("")}</div>`;
  if (!p) return `<section><h2>Your week</h2>${tabs}<p class="quiet">${week ? "Next week is empty." : "Meals you like, sized to what you need, with leftovers put to work."}</p>${people}<button class="btn gold wide" data-act="meal-plan">Plan ${week ? "next" : "my"} week</button>${week && planFor(mondayOf(s.day)) ? `<button class="btn wide" data-act="meal-same">Same as this week</button>` : ""}</section>`;
  const days = p.days.map((d) => d.on), day = days.includes(picked) ? picked : days.includes(s.day) ? s.day : days[0], d = dayIn(p, day), i = days.indexOf(day);
  return `<section><h2>Your week</h2>${tabs}${c.changed ? `<p class="note">You've changed what you can eat, so we've changed the meals to match.</p>` : ""}${stale(s, p) ? `<div class="note"><p>Your numbers have moved since this was planned.</p><button class="text-btn left" data-act="meal-plan">Plan it again</button></div>` : ""}
    <div class="strip" role="group" aria-label="Day">${days.map((x) => `<button class="${x === day ? "on" : ""}" aria-pressed="${x === day}" data-act="meal-day" data-day="${x}"><span aria-hidden="true">${DAY_NAMES[weekday(x)][0]}</span><b><span class="sr">${DAY_NAMES[weekday(x)]} </span>${+x.slice(8)}</b></button>`).join("")}</div>
    ${d.meals.length ? `<div>${d.meals.map((m, k) => row(s, day, m, k, e)).join("")}</div>${e.show.kcal ? `<p class="quiet">${shortDay(day)} comes to ${n0(d.total.protein)} g of protein and ${n0(Math.round(d.total.kcal / 10) * 10)} kcal.</p>` : ""}` : `<p class="quiet">${day < s.day ? "Nothing was planned for this day." : "You're away, so there's nothing planned."}</p>`}
    ${p.short >= 10 && e.show.protein ? `<p class="note">The recipes that suit you leave you about ${Math.round(p.short / 5) * 5} g of protein short most days. ${s.profile.food.diets.includes("vegan") || s.profile.food.allergens.includes("milk") ? "A scoop of soya or pea protein" : "A yoghurt or a scoop of whey"} would cover it.</p>` : ""}${fibreNews(p) ? `<p class="note">There's plenty of fibre here, from beans, oats and veg. If that's new to you, start with smaller helpings and drink plenty of water.</p>` : ""}${people}<button class="btn plain" data-act="meal-plan" data-again="1">Plan it again</button></section>`;
}
// The next thing to eat, for Today. It moves on as they tick, and a breakfast nobody ticked stops being next at noon.
export function nextMeal(s) {
  if (!hasPlus("recipes") || !s.rules.proteinTarget || !checked(s, mondayOf(s.day))) return "";
  const hour = new Date().getHours(), until = { breakfast: 12, lunch: 17, dinner: 24 }, left = mealsOn(s.day).map((m, i) => ({ m, i })).filter(({ m }) => ateAt(s.day, m) < 0), next = left.find(({ m }) => hour < (until[m.slot] || 0)) || left.find(({ m }) => m.slot === "snack");
  return next ? `<section><h3>Next to eat</h3>${row(s, s.day, next.m, next.i, eats(s))}</section>` : "";
}
export function packLine(s, day) { const m = mealsOn(day).find((x) => x.slot === "lunch"), b = mealsOn(day).find((x) => recipe(x.recipeId)?.overnight); return [m && recipe(m.recipeId).packs && `For lunch: ${lower(recipe(m.recipeId).name)}${m.leftover ? ", from tonight's pan" : ""}.`, b && `Make the ${lower(recipe(b.recipeId).name)} tonight.`].filter(Boolean).join(" "); }

function open(day, i) {
  const m = mealsOn(day)[i]; if (!m) return; const { n, lunch, dinner } = plates(day, i), r = recipe(m.recipeId), done = ateAt(day, m) >= 0, s = now();
  const say = m.leftover ? `<p class="note">You cooked this on ${DAY_NAMES[weekday(addDays(day, m.slot === "dinner" ? -2 : -1))]}. ${r.cold ? "It's ready to eat." : "Heat it until it's steaming all the way through, and only heat it once."}</p>` : lunch || dinner ? `<p class="note">Cook ${plural(n, "plate")}: tonight${lunch && dinner ? `, tomorrow's lunch and dinner on ${DAY_NAMES[weekday(addDays(day, 2))]}` : lunch ? " and tomorrow's lunch" : ` and dinner on ${DAY_NAMES[weekday(addDays(day, 2))]}`}. Cool what's left within an hour and keep it in the fridge.</p>` : r.overnight ? `<p class="note">Make this the night before.</p>` : "";
  showRecipe(r.id, { version: m.portioning, scale: m.scale, servings: m.leftover ? cookingFor() : n, planned: true, top: `<p class="quiet">${NAME[m.slot]}, ${shortDay(day)}</p>${say}`, foot: `${day <= s.day ? `<button class="btn gold wide" data-act="meal-ate" data-day="${day}" data-i="${i}" data-close="1">${done ? "I didn't eat this" : "I ate this"}</button>` : ""}${day >= s.day ? `<div class="pair"><button class="btn" data-act="meal-swap" data-day="${day}" data-i="${i}">Swap it</button><button class="btn" aria-pressed="${!!m.locked}" data-act="meal-lock" data-day="${day}" data-i="${i}">${m.locked ? "Stop keeping it" : "Keep this one"}</button></div><p class="quiet small">A meal you keep stays put when you plan the week again.</p>` : ""}` });
}
function swapSheet(day, i, round = 0) {
  const s = now(), e = eats(s), list = optionsFor(s, day, i, round), m = mealsOn(day)[i];
  sheet(`<h2>Instead of ${esc(lower(recipe(m.recipeId).name))}</h2>${list.length ? `<p class="quiet">${e.show.kcal ? "Each of these keeps the day on your numbers." : "Each of these fits the day."}</p><div>${list.map((x) => `<button class="line-row" data-act="meal-take" data-day="${day}" data-i="${i}" data-id="${x.r.id}"><span><b>${esc(x.r.name)}</b><small>${facts({ ...x.meals[i] }, e)}</small></span>${icon("next", 20)}</button>`).join("")}</div><button class="btn plain wide" data-act="meal-swap" data-day="${day}" data-i="${i}" data-round="${round + 1}">Show me others</button>` : `<p>That's everything that suits you for now.</p>${round ? `<button class="btn plain wide" data-act="meal-swap" data-day="${day}" data-i="${i}">Back to the first ones</button>` : ""}`}`, { label: "Swap a meal" });
}
on({
  "meal-plan": (d, b) => { const s = now(), monday = addDays(mondayOf(s.day), week * 7); b.disabled = true; if (!plan(s, monday, { again: d.again ? Date.now() % 1e6 : 0 })) toast("There aren't enough recipes that suit you yet to fill a week."); refresh(); }, "meal-same": () => { const s = now(), a = mondayOf(s.day); repeat(s, a, addDays(a, 7)); refresh(); },
  "meal-week": (d) => { week = +d.n; picked = null; refresh(); }, "meal-day": (d) => { picked = d.day; refresh(); }, "meal-people": (d) => { setCookingFor(cookingFor() + +d.by); refresh(); }, "meal-open": (d) => open(d.day, +d.i), "meal-swap": (d) => swapSheet(d.day, +d.i, +d.round || 0),
  "meal-take": (d) => { const ok = swap(now(), d.day, +d.i, d.id); closeSheet(); refresh(); toast(ok ? "Swapped" : "That didn't save."); }, "meal-lock": (d) => { lock(now(), d.day, +d.i); refresh(); open(d.day, +d.i); },
  "meal-ate": (d) => { const m = mealsOn(d.day)[+d.i], at = ateAt(d.day, m); if (at >= 0) dropFood(at, d.day); else addFood({ name: recipe(m.recipeId).name, recipeId: m.recipeId, slot: m.slot, ...mealMacros(m, recipe) }, d.day); if (d.close) closeSheet(); refresh(); },
});
