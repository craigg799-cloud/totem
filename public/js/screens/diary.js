// The food log on Eat and Today: two bars, a short list and a quick way to add something. Only for people who see numbers.
import { $, closeSheet, esc, icon, on, onChange, sheet, toast } from "../ui.js";
import { allowed, amount, called, FOODS, food, macrosOf, wordsOf } from "../engine/foods.js";
import { perServing, recipe } from "../engine/recipes.js";
import { cookedShare, fits, HANDS, left, startAt, stepOf, word } from "../engine/diary.js";
import { addFood, dropFood, eatenOn, finished, foodOn, logsFood, setFinished, usual } from "../diary.js";
import { eats, facts, isLocked, suitable } from "./recipes.js";
import { showFlags } from "./support.js";
import { checkCare } from "../care.js";
import { now } from "../state.js";

let refresh = () => {}; export const onDiary = (fn) => { refresh = fn; };
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const say = (m, show) => [show.protein && `${n0(m.protein)} g protein`, show.kcal && `${n0(Math.round(m.kcal / 5) * 5)} kcal`].filter(Boolean).join(", ");
const bar = (name, is, goal, unit) => `<div class="eatbar"><span>${name}</span><b>${n0(is)} <small>of ${n0(goal)}${unit}</small></b><i role="img" aria-label="${n0(is)} of ${n0(goal)}${unit}"><i style="width:${Math.min(100, (100 * is) / goal)}%"></i></i></div>`;
const bars = (t, eaten, show) => `${show.protein ? bar("Protein", eaten.protein, t.protein, " g") : ""}${show.kcal ? bar("Calories", eaten.kcal, t.kcal, "") : ""}`;

export function diarySection(s) {
  const e = eats(s), t = s.goal?.targets; if (!e.show.protein && !e.show.kcal) return "";
  const list = foodOn(s.day), eaten = eatenOn(s.day), need = left(t, eaten), pool = suitable(s).filter((r) => !isLocked(r)), close = list.length && !finished(s.day) && e.show.kcal && need.protein > 8 && need.kcal > 90 ? fits(pool, need, e.version) : [];
  return `<section><div class="between"><h2>Today's food</h2>${list.length ? `<button class="text-btn" data-act="food-add">Add food</button>` : ""}</div>
    ${list.length ? `${bars(t, eaten, e.show)}<p class="quiet">${word(t, eaten, e.show)}</p><ul class="eaten">${list.map((x, i) => `<li><span><b>${esc(x.name)}</b><small>${say(x, e.show)}</small></span><button class="icon-btn" data-act="food-drop" data-n="${i}" aria-label="Take ${esc(x.name)} off">${icon("x", 20)}</button></li>`).join("")}</ul>
      ${close.length ? `<h3>These fit what's left</h3><div>${close.map((r) => `<button class="line-row" data-act="rec-open" data-id="${r.id}"><span><b>${esc(r.name)}</b><small>${facts(r, e)}</small></span>${icon("next", 20)}</button>`).join("")}</div>` : ""}
      <label class="switch"><span><b>That's everything for today</b><small>It makes your weekly check-in sharper</small></span><input type="checkbox" role="switch" data-on="food-done"${finished(s.day) ? " checked" : ""}></label>`
      : `<p class="quiet">Logging is up to you. A few days now and then is enough to learn what your plate adds up to.</p><button class="btn" data-act="food-add">Add what you've eaten</button>`}</section>`;
}
// On Today only once someone has started logging. Nobody gets asked to.
export function diaryToday(s) { const e = eats(s), t = s.goal?.targets; if (!logsFood(s.day) || (!e.show.protein && !e.show.kcal)) return ""; return `<section class="card"><div class="between"><h3>Today's food</h3><button class="text-btn" data-act="food-add">Add food</button></div>${bars(t, eatenOn(s.day), e.show)}</section>`; }

let find = "";
function hits() {
  const s = now(), e = eats(s), want = wordsOf(find), rec = suitable(s).filter((r) => !isLocked(r)), row = (act, id, name, sub) => `<button class="line-row" data-act="${act}" data-id="${esc(id)}"><span><b>${esc(name)}</b><small>${sub}</small></span>${icon("next", 20)}</button>`;
  if (!want.length) { const u = usual(s.day); return `${u.length ? `<h3>Your usuals</h3>${u.map((x, i) => row("food-usual", i, x.name, say(x, e.show))).join("")}` : ""}<h3>No scales? Use your hand</h3>${HANDS.map((x, i) => row("food-hand", i, x.name, `${x.sub}. ${say(x, e.show)}`)).join("")}`; }
  const match = (words) => want.every((w) => words.some((x) => x.startsWith(w))), fs = FOODS.filter((f) => match([...f.words])).sort((a, b) => lead(b) - lead(a)).slice(0, 25), rs = rec.filter((r) => match(wordsOf(r.name))).slice(0, 8);
  function lead(f) { return wordsOf(f.name)[0].startsWith(want[0]) ? 1 : 0; }
  return `${fs.length || rs.length ? "" : `<p class="quiet">Nothing called that. Try a simpler word, or use your hand.</p>`}${rs.map((r) => row("food-plate", r.id, r.name, `One plate. ${say(perServing(r, e.version), e.show)}`)).join("")}${fs.map((f) => row("food-pick", f.id, f.name, `${allowed(f, { allergens: s.profile.food.allergens, otherAllergy: s.profile.food.otherAllergy }) ? "" : "You told us you can't have this. "}Per 100 g: ${say(f.per100, e.show)}`)).join("")}`;
}
function add() { find = ""; sheet(`<h2>Add food</h2><label class="sr" for="food-find">Find a food or a recipe</label><input id="food-find" class="line" type="search" placeholder="Chicken, oats, curry" data-on="food-find" autocomplete="off"><div id="food-hits">${hits()}</div>`, { label: "Add food", kind: "tall" }); }

let pick = null;
const rawOf = (p) => (p.cooked ? p.grams / cookedShare(p.food) : p.grams);
function amountSheet() {
  const f = pick.food, share = cookedShare(f); sheet(`<h2>${esc(f.name)}</h2><div class="stepper"><span class="field-name" id="g-l">How much, in grams</span><div class="step-in"><button data-act="food-by" data-by="-1" aria-label="Less">−</button><input id="grams" inputmode="numeric" autocomplete="off" aria-labelledby="g-l" value="${Math.round(pick.grams)}" data-on="food-grams"><button data-act="food-by" data-by="1" aria-label="More">+</button></div></div>
    <p class="lead center-text" id="food-sum"></p>${share ? `<label class="switch"><span><b>I weighed it cooked</b><small>${share < 1 ? "It weighs less once it's cooked" : "It soaks up water"}</small></span><input type="checkbox" role="switch" data-on="food-cooked"${pick.cooked ? " checked" : ""}></label>` : ""}<button class="btn gold wide" data-act="food-save">Add it</button><button class="btn plain wide" data-act="food-add">Pick something else</button>`, { label: f.name }); sum();
}
function sum() { const g = rawOf(pick), e = eats(now()), words = pick.cooked ? "" : amount(pick.food, g); $("#food-sum").textContent = [/ g$|kg$/.test(words) ? "" : words, say(macrosOf(pick.food, g), e.show)].filter(Boolean).join(": "); }
const done = (r, words) => { if (!r.ok) return toast(r.problems[0].message); closeSheet(); refresh(); toast(words); };
export const ate = (id, version, scale = 1, slot) => { const r = recipe(id); done(addFood({ name: r.name, recipeId: id, ...(slot ? { slot } : {}), ...perServing(r, version, scale) }), "Added to today"); };
on({
  "food-add": add, "food-drop": (d) => { dropFood(+d.n); refresh(); }, "food-hand": (d) => { const { sub, ...x } = HANDS[+d.id]; done(addFood(x), "Added to today"); }, "food-usual": (d) => done(addFood(usual(now().day)[+d.id]), "Added to today"), "food-plate": (d) => ate(d.id, d.version || eats(now()).version),
  "food-pick": (d) => { const f = food(d.id); pick = { food: f, grams: startAt(f), cooked: false }; amountSheet(); }, "food-by": (d) => { const st = Math.max(1, stepOf(pick.food)); pick.grams = Math.max(1, Math.min(3000, pick.grams + st * +d.by)); $("#grams").value = Math.round(pick.grams); sum(); },
  "food-save": () => { const g = rawOf(pick), f = pick.food; done(addFood({ name: called(f, pick.cooked ? `${Math.round(pick.grams)} g cooked` : amount(f, g)), foodId: f.id, grams: Math.round(g * 10) / 10, ...macrosOf(f, g) }), "Added to today"); },
});
onChange({ "food-find": (f, kind) => { if (kind !== "input") return; find = f.value; $("#food-hits").innerHTML = hits(); }, "food-grams": (f) => { const g = parseFloat(f.value.replace(",", ".")); if (g > 0 && g <= 3000) { pick.grams = g; sum(); } }, "food-cooked": (f, kind) => { if (kind === "change") { pick.cooked = f.checked; sum(); } }, 
  "food-done": (f, kind) => { if (kind !== "change") return; setFinished(f.checked); const care = f.checked ? checkCare() : null; refresh(); if (care?.show.length) showFlags(care.show, refresh); } });          // a finished day is the only kind the safety check looks at
