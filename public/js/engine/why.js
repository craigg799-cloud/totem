// "Why this number?": the calorie target taken apart into lines that add up, in plain words. Nothing here is saved.
import { makeGoal } from "./goal.js";
import { near } from "./numbers.js";

const ten = (x) => near(x, 10), DAYS = { sitting: "Mostly sitting", feet: "On your feet", physical: "Physical work" };

// goal: the saved one. Gives back the lines, the number they come to and a few words on protein, or null when there's no number to explain.
export function whyThisNumber(person, goal) {
  const kcal = goal?.targets?.kcal; if (!kcal) return null;
  const p = { ...person, weight: goal.summedAtKg || person.weight }, g = makeGoal(p, goal.mode), t = g.targets; if (!g.show.kcal || goal.mode !== g.mode) return null;
  const rest = ten(g.numbers.bmr), even = goal.mode === "hold", burn = even ? t.kcal : ten(g.numbers.burn), change = t.kcal - burn, since = kcal - t.kcal, lines = [];
  lines.push([rest, "Your body at rest", g.numbers.known ? "Worked out from your lean weight" : "From your age, height, weight and sex"], [burn - rest, "Your days", `${DAYS[p.job] || DAYS.sitting}, with ${p.sessions} session${p.sessions === 1 ? "" : "s"} of training a week`]);
  if (goal.mode === "deficit") lines.push([change, "A small gap", t.kcal <= t.floor ? "Smaller than usual, because we never go below what your body needs at rest" : `Enough to lose about ${+t.expect.toFixed(1)}% of your weight a week and keep your muscle`]);
  if (goal.mode === "surplus") lines.push([change, "A little extra", "Something to build with, and not much more"]);
  if (goal.mode === "recomp") lines.push([change, "Just under what you use", "So you build and lean at the same time"]);
  if (since) lines.push([since, since > 0 ? "Added since you started" : "Taken off since you started", "Going by your weekly averages"]);
  return { lines, kcal, protein: g.show.protein ? { grams: goal.targets.protein, perKg: Math.round((goal.targets.protein / p.weight) * 10) / 10 } : null };
}
