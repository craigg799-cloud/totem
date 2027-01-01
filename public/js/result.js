// The words on the result screen, from the engine's answer. No screens in here, so every test person can be checked.
import { programme } from "./data/programmes.js";
import { SAFETY } from "./safety.js";

const n0 = (x) => x.toLocaleString("en-GB");
const METHOD = { dexa: "a DEXA scan", bodpod: "a Bod Pod", calipers: "calipers" };
const waist = (r) => r < SAFETY.highWaist.raised ? "under half your height" : r < 0.535 ? "a little over half your height" : r < SAFETY.highWaist.high ? "over half your height" : "more than 0.6 of your height";

// What the tape and scales say, in a sentence. Nothing at all for anyone who shouldn't or doesn't want to see it.
export function numbersLine(p, a) {
  if (!a.rules.bodyRatings || a.rules.hideNumbers) return "";
  const n = a.numbers, fat = n.fat == null ? "" : n.known ? `your body-fat is ${+n.fat.toFixed(1)}% by ${METHOD[p.bodyFat.method]}` : `your body-fat is around ${Math.round(n.fat)}% (likely ${Math.round(n.fat - 3.6)} to ${Math.round(n.fat + 3.6)})`;
  const w = n.whtr ? `your waist is ${waist(n.whtr)}` : "", both = [w, fat].filter(Boolean).join(", and "); return both ? both[0].toUpperCase() + both.slice(1) + "." : "";
}
export function foodLine(a) {
  const t = a.targets; if (a.show.kcal) return `About ${n0(t.kcal)} kcal${a.show.protein ? ` and ${t.protein} g of protein` : ""} a day`;
  return a.rules.proteinTarget ? "A palm of protein and plenty of veg at every meal" : "Regular meals, plenty of veg, and your kidney team's advice on protein";
}
const FOCUS = { deficit: "Sleep and steps", surplus: "Protein at every meal, and sleep", recomp: "Protein at every meal, and steps", hold: "Sleep and steps", noNumbers: "Sleep and a daily walk" };
export const focusLine = (a) => (a.rules.gentle ? "A daily walk and good sleep" : FOCUS[a.mode]);
export function planLine(plan, p, days) { const g = programme(plan.id); return `${g.name}, ${days} days a week, ${plan.id === "shift-saver" ? 20 : p.minutes} minutes`; }

export function resultWords({ person: p, answer: a, plan }, days) {
  const held = a.title !== a.category || (a.steer?.blocked && a.category !== "Fuel up and build");
  return { title: a.title, lines: [numbersLine(p, a), held ? "" : a.reason, a.steer?.say || ""].filter(Boolean), plan: planLine(plan, p, days), food: foodLine(a), focus: focusLine(a), notes: a.rules.notes };
}
