// Eat: what to aim for, and why, with a food log and recipes to get there.
import { closeSheet, esc, on, part, sheet } from "../ui.js";
import { eater, now } from "../state.js";
import { makeGoal } from "../engine/goal.js";
import { whyThisNumber } from "../engine/why.js";
import { guideFor } from "../data/kitchen.js";
import { replan } from "../onboarding.js";
import { onSupps, suppsSection } from "./supps.js";
import { recipesSection } from "./recipes.js";
import { diarySection, onDiary } from "./diary.js";
import { onMeals, weekSection } from "./meals.js";
import { onTimes, timesSection } from "./times.js";

const n0 = (x) => x.toLocaleString("en-GB");
const MODE = { deficit: "Leaning down, slowly", surplus: "Building, with a little extra", recomp: "Building and leaning together", hold: "Holding steady", noNumbers: "Eating well" };
export function html() {
  const s = now(), a = makeGoal(s.person, s.goal?.mode), t = s.goal?.targets, show = t && a.show.kcal, plate = `<ul class="plate"><li><b>A palm of protein</b><span>Meat, fish, eggs, tofu or beans, at every meal.</span></li><li><b>Half a plate of veg or fruit</b><span>Any colour. Frozen counts.</span></li><li><b>A fist of carbs</b><span>Rice, potatoes, bread, oats or pasta. Two fists on a training day.</span></li><li><b>A thumb of fat</b><span>Oil, butter, nuts or cheese.</span></li></ul>`;
  return `<h1>Eat</h1>
    ${show ? `<section class="card"><p class="kicker">${MODE[s.goal.mode]}</p><p class="big">${n0(t.kcal)} <small>kcal a day</small></p><div class="macros">${[a.show.protein && ["Protein", t.protein], ["Carbs", t.carbs], ["Fat", t.fat]].filter(Boolean).map(([k, v]) => `<div><b>${v} g</b><span>${k}</span></div>`).join("")}</div><p class="quiet">Hit the protein and land near the calories. Close is good enough.</p><button class="text-btn left" data-act="eat-why">Why this number?</button></section>`
      : `<section class="card"><p class="kicker">${a.rules.hideNumbers ? "Numbers are hidden" : MODE[a.mode]}</p><p>${a.rules.hideNumbers ? "Your plate does the work instead. You can show numbers again in Settings." : s.person.weight ? "No calorie targets for now. Your plate does the work instead." : "Add your age, height and weight in Settings and we'll work out what to aim for. Until then, your plate does the work."}</p></section>`}
    ${part(weekSection, s)}
    ${part(diarySection, s)}
    ${part(timesSection, s)}
    ${part(recipesSection, s)}
    <section><h2>Every meal</h2>${plate}</section>
    ${a.rules.notes.map((n) => `<p class="note">${esc(n)}</p>`).join("")}
    ${s.goal && a.choices.length > 1 ? `<div class="pair"><button class="btn" data-act="eat-change">Eat a different way</button><button class="btn plain" data-act="eat-again">Work it out again</button></div>` : ""}
    ${part(suppsSection, s)}
    <section><h2>Kitchen guide</h2>${guideFor(cook(s)).map((k) => `<details class="more"><summary>${k.title}</summary><ul class="dotted">${k.lines.map((l) => `<li>${l}</li>`).join("")}</ul></details>`).join("")}</section>`;
}
const cook = (s) => { const e = eater(s); return { ...e, flags: [...e.flags, ...(s.profile.week.pattern === "shifts" ? ["shifts"] : [])] }; };
let refresh = () => {}; export const onRefresh = (fn) => { refresh = fn; onSupps(fn); onDiary(fn); onMeals(fn); onTimes(fn); };
function why() {
  const s = now(), w = whyThisNumber(s.person, s.goal); if (!w) return;
  sheet(`<h2>Why ${n0(w.kcal)}?</h2><ul class="things sum">${w.lines.map(([n, name, words], i) => `<li><span><b>${name}</b><small>${words}</small></span><b>${i ? (n < 0 ? "−" : "+") : ""}${n0(Math.abs(n))}</b></li>`).join("")}<li class="total"><span><b>Your day</b></span><b>${n0(w.kcal)}</b></li></ul>
    ${w.protein ? `<p>${w.protein.grams} g of protein is about ${w.protein.perKg} g for every kilo you weigh. ${s.goal.mode === "deficit" ? "It keeps your muscle while the fat comes off." : "That's plenty to build with."}</p>` : ""}<p class="quiet">These are good estimates, not facts. Your weekly average on the scales puts them right over time.</p><button class="btn gold wide" data-act="close-sheet">Makes sense</button>`, { label: "Why this number" });
}
function change() {
  const s = now(), a = makeGoal(s.person, s.goal?.mode), row = (c) => `<button class="pick-row${c.mode === a.mode ? " on" : ""}" data-act="eat-set" data-mode="${c.mode}"><b>${esc(c.label)}${c.ours ? " <em>Our pick</em>" : ""}</b><small>${esc(c.sub)}</small></button>`, more = a.choices.filter((c) => c.more);
  sheet(`<h2>How do you want to eat?</h2>${a.choices.filter((c) => !c.more).map(row).join("")}${more.length ? `<details class="more"><summary>More options</summary>${more.map(row).join("")}</details>` : ""}`, { label: "Ways to eat" });
}
on({ "eat-why": why, "eat-change": change, "eat-set": (d) => { closeSheet(); replan(d.mode); refresh(); }, "eat-again": () => { replan(now().goal?.mode); refresh(); } });
