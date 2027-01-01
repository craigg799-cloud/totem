// The shopping list. Anyone can type it or add a recipe to it. With Plus, the week's meals fill it in, rounded to packs and in the order of the shop.
import { $, esc, icon, on, plural, toast } from "../ui.js";
import { addDays, mondayOf } from "../dates.js";
import { food, terms } from "../engine/foods.js";
import { PRICED } from "../data/foods.js";
import { buy, byAisle, fromCupboard, total, useUp } from "../engine/shopping.js";
import { addRecipe, edit, fill, listOn, planned, ranOut, tick } from "../shopping.js";
import { planFor } from "../meals.js";
import { hasPlus } from "../plus.js";
import { isLocked, suitable } from "./recipes.js";
import { canSee, tag } from "./plus.js";
import { now } from "../state.js";

let week = null;
const mondayFor = (s) => { const a = mondayOf(s.day), b = addDays(a, 7); if (week !== null) return week ? b : a; return !hasPlus("autoShop") || planFor(a)?.days.some((d) => d.on >= s.day && d.meals.length) || !planFor(b) ? a : b; };
const words = (i) => (i.foodId && food(i.foodId) ? buy(food(i.foodId), i.needGrams).words : "");
const li = (i, n) => `<li><label><input type="checkbox" data-act="list-tick" data-n="${n}"${i.ticked ? " checked" : ""}><span>${esc(i.label)}${words(i) ? ` <small>${esc(words(i))}</small>` : ""}</span></label>${i.typedByHand || !i.foodId ? `<button class="icon-btn" data-act="list-drop" data-n="${n}" aria-label="Take ${esc(i.label)} off the list">${icon("x", 20)}</button>` : ""}</li>`;
export function html() {
  const s = now(), auto = hasPlus("autoShop"), monday = mondayFor(s), need = fill(monday), l = listOn(monday), left = l.items.filter((i) => !i.ticked).length, at = new Map(l.items.map((i, n) => [i, n])), have = need ? fromCupboard(need, s.profile.food.cupboard) : [], cost = auto ? total(l.items) : null, plan = planFor(monday);
  const rows = (list) => `<ul class="ticks">${[...list].sort((a, b) => a.ticked - b.ticked).map((i) => li(i, at.get(i))).join("")}</ul>`, spare = need && left ? useUp(need, suitable(s).filter((r) => !isLocked(r)), planned(monday)) : [], careful = s.profile.food.allergens.length || terms(s.profile.food.otherAllergy).length;
  return `<h1>Shop list</h1>${auto ? `<div class="chips" role="group" aria-label="Which week">${["This week", "Next week"].map((x, i) => { const yes = monday === addDays(mondayOf(s.day), i * 7); return `<button class="mini${yes ? " on" : ""}" aria-pressed="${yes}" data-act="list-week" data-n="${i}">${x}</button>`; }).join("")}</div>` : ""}
    <form id="add-item" class="adder"><label class="sr" for="new-item">Add something</label><input id="new-item" class="line" maxlength="60" placeholder="Chicken, rice, peppers" autocomplete="off"><button class="btn gold">Add</button></form>
    ${l.items.length ? `<p class="quiet" role="status">${left ? `${plural(left, "thing")} to get.` : "That's everything."}${need?.size && left ? " Tick what's already in the cupboard." : ""}</p>${auto ? byAisle(l.items).map(([a, list]) => `<section class="aisle"><h2>${a || "Added by you"}</h2>${rows(list)}</section>`).join("") : rows(l.items)}
      ${cost && PRICED ? `<p class="lead">About £${cost}</p><p class="quiet small">Prices are typical UK ones, last checked in ${new Date(`${PRICED}-15`).toLocaleString("en-GB", { month: "long", year: "numeric" })}.</p>` : ""}${l.items.some((i) => i.ticked && (i.typedByHand || !i.foodId)) ? `<button class="btn plain" data-act="list-clear">Clear the ticked ones you added</button>` : ""}`
      : `<p class="quiet">${auto && !plan?.days.some((d) => d.on >= s.day && d.meals.length) ? "Plan your meals on Eat, and this fills itself. Or type what you need." : "Nothing on it yet. Add what you need, one at a time or with commas in between, or open a recipe and add its ingredients."}</p>`}
    ${have.length ? `<details class="more"><summary>You should have ${plural(have.length, "thing")} in</summary><ul class="ticks">${have.map((f) => `<li><label class="still">${esc(f.name)}</label><button class="btn small" data-act="list-out" data-id="${f.id}">Run out</button></li>`).join("")}</ul></details>` : ""}
    ${spare.length ? `<section><h2>Use it up</h2>${spare.map((x) => `<button class="line-row" data-act="rec-open" data-id="${x.recipe.id}"><span><b>${esc(x.recipe.name)}</b><small>You'll have about ${Math.round(x.grams / 10) * 10} g of ${esc(x.food.name.toLowerCase())} over</small></span>${icon("next", 20)}</button>`).join("")}</section>` : ""}
    ${careful && l.items.some((i) => i.foodId) ? `<p class="note">Always check the label. Recipes and factories change.</p>` : ""}${!auto && canSee() ? `<section><button class="line-row off" data-act="plus-open"><span><b>A list that fills itself</b><small>Your whole week, in packs, by aisle</small></span>${tag}</button></section>` : ""}`;
}
let refresh = () => {}; export const onRefresh = (fn) => { refresh = fn; };
const mine = () => mondayFor(now()), say = (r) => { if (!r.ok) toast(r.problems[0].message); refresh(); };
export function draw() { $("#add-item").onsubmit = (e) => { e.preventDefault(); const typed = $("#new-item").value.split(",").map((x) => x.trim()).filter(Boolean); if (!typed.length) return; say(edit((l) => l.items.push(...typed.map((label) => ({ label: label.slice(0, 60), aisle: "", ticked: false, typedByHand: true }))), mine())); $("#new-item").focus(); }; }
on({
  "list-tick": (d, el) => say(tick(+d.n, el.checked, mine())), "list-drop": (d) => say(edit((l) => l.items.splice(+d.n, 1), mine())), "list-clear": () => say(edit((l) => { l.items = l.items.filter((i) => !i.ticked || (i.foodId && !i.typedByHand)); }, mine())),
  "list-week": (d) => { week = +d.n; refresh(); }, "list-out": (d) => { ranOut(d.id); refresh(); },
  "list-recipe": (d, b) => { const r = addRecipe(d.id, { version: d.version, servings: +d.plates, scale: +d.scale || 1 }); if (!r.ok) return toast(r.problems[0].message); b.textContent = "On your shop list"; b.disabled = true; },
});
