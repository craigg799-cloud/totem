// What they asked for, what suits them, and the few things that stop it. Steers, never shoves, except where it's about safety.
import { SAFETY } from "../safety.js";
import { category, isYoung, NAMES, numbers, targets } from "./numbers.js";

const [FUEL, READY, BOTH, LEAN, HEALTH] = NAMES, GROW = "Grow and get strong", LATER = "Start now, measure later";
export const GAIN = { Beginner: 0.35, Intermediate: 0.20, Advanced: 0.10, Elite: 0.05 };   // % of bodyweight a week when building
const wantsSize = (p) => ["big", "shape"].includes(p.goal);

// What suits the category, before any safety stop.
export function suggest(p, cat) {
  if (cat === GROW) return wantsSize(p) || p.goal === "strong" ? { mode: "surplus", rate: 0.20 } : { mode: "hold", rate: 0 };
  if (cat === FUEL) return { mode: "surplus", rate: Math.max(0.20, GAIN[p.level]) };
  if (cat === READY) return wantsSize(p) ? { mode: "surplus", rate: GAIN[p.level] } : p.goal === "lean" ? { mode: "deficit", rate: 0.5 } : { mode: "hold", rate: 0 };
  if (cat === BOTH) return p.goal === "lean" ? { mode: "deficit", rate: 0.5 } : { mode: "recomp", rate: 0 };
  if (cat === LATER) return { mode: "noNumbers", rate: 0 };
  return { mode: "deficit", rate: wantsSize(p) || p.goal === "lean" ? 0.7 : 0.5 };            // Lean out first, Just get healthy
}

// The only hard stops, and all of them are on eating less. null means nothing stands in the way.
export function blocked(p, n, cat) {
  const has = (...f) => f.some((x) => p.flags.includes(x));
  if (isYoung(p)) return "under18";
  if (has("pregnant", "breastfeeding")) return "pregnancy";
  if (has("foodHistory")) return "foodHistory";
  if (has("heart", "diabetes") && !p.cleared) return "askFirst";        // lifts when they tick "my care team says it's fine"
  if (n.bmi < SAFETY.lowBmi.value || cat === FUEL) return "tooLean";
  return null;
}
export function recommend(p, n, cat) {
  const stop = blocked(p, n, cat), pick = suggest(p, cat);
  if (stop === "pregnancy") return { mode: "noNumbers", rate: 0 };
  return stop && pick.mode === "deficit" ? { mode: "hold", rate: 0 } : pick;
}

// The health ticks, turned into rules the rest of the app obeys. Everything here is free and always on.
export function rulesFor(p) {
  const has = (f) => p.flags.includes(f), young = isYoung(p), older = p.age >= SAFETY.youngOld.from, heart = has("heart"), bp = has("bloodPressure"), f = SAFETY.failure;
  const notes = [];
  if (heart && !p.cleared) notes.push("You ticked a heart condition, chest pain or fainting. Please talk to your GP before you train hard. Until they say yes, it's walking, mobility and breathing. Tick \"My care team says it's fine\" in Settings when you're ready.");
  if (bp) notes.push("You ticked high blood pressure. Check with your GP before you start, and breathe out as you lift.");
  if (has("diabetes")) notes.push("Eat some carbs before you train, and keep something sweet nearby. Training can bring blood sugar down." + (p.cleared ? "" : " Talk to your care team before you eat less."));
  if (has("kidney")) notes.push("There's no protein target for you here. Ask your kidney team what's right for you.");
  if (has("pregnant")) notes.push("This isn't the time for a calorie gap. Talk to your midwife or GP about exercise. Your plan stays gentle until you're ready.");
  if (has("breastfeeding")) notes.push("This isn't the time for a calorie gap. Eat well, and talk to your health visitor about exercise.");
  if (has("medicines")) notes.push("You take medicine for your heart, blood pressure, cholesterol or blood clots. Check with your GP or pharmacist before you take any supplement.");
  return {
    gentle: (heart && !p.cleared) || has("pregnant"),
    breatheOut: bp || heart,
    breathHolds: !(bp || heart || has("pregnant")),
    stimulants: !(young || bp || heart || has("medicines") || has("pregnant") || has("breastfeeding")),
    minRir: heart || bp ? f.cautiousMinRir : 0,                          // reps always left in hand on heavy lifts
    minReps: young || older ? SAFETY.youngOld.minReps : 1,
    restDays: older ? 2 : 1, balance: older,
    proteinTarget: !has("kidney"),
    powders: !has("kidney"),
    bodyRatings: !(young || has("foodHistory") || has("pregnant") || has("breastfeeding")),      // body-fat, ratios, build rating and the "potential" figure
    hideNumbers: !!p.hideNumbers || has("foodHistory"),
    scanner: !(has("pregnant") || has("foodHistory")),                     // a camera on your body isn't kind to everyone. The movement tests cover the same ground
    askAboutSupplements: has("medicines"),
    notes,
  };
}

// The line under the category on the result screen.
export const REASON = {
  [FUEL]: "You're lighter or leaner than your body wants to be. More food and steady lifting come first.",
  [READY]: "You're lean enough to eat a little more and turn it into muscle.",
  [BOTH]: "You can do both right now. Lift hard, eat close to maintenance, and let your waist come down while your lifts go up.",
  [LEAN]: "A leaner start makes the next build better. You'll still get stronger from week one.",
  [HEALTH]: "Your waist is past the point where health risk climbs. Walking, lifting and a small calorie gap will do more for you than anything else.",
  [GROW]: "You're still growing. Plenty of food, good sleep and clean lifting. No diets.",
  [LATER]: "Let's train. Add your numbers when you're ready and we'll set your food.",
};
export function reason(p, n, cat) {
  if (cat === LEAN && p.level !== "Beginner" && n.whtr < SAFETY.highWaist.raised && n.ffmi != null) return "You already carry a lot of muscle. Building and leaning at once is slow at your level, so do a short lean phase first.";
  if (cat === HEALTH && !(n.whtr >= SAFETY.highWaist.high)) return "Your numbers are past the point where health risk climbs. Walking, lifting and a small calorie gap will do more for you than anything else.";
  return REASON[cat];
}

// Extra words when what they picked and what suits them don't match. blocked is true only where it's a stop, not a nudge.
export function steer(p, n, cat) {
  const stop = blocked(p, n, cat), say = (text, isStop = false) => ({ say: text, blocked: isStop });
  if (stop === "under18") return p.goal === "lean" ? say("No diets before 18. Your body needs the fuel to grow. Want visible muscle? Train three days a week and eat plenty. That works.", true) : null;
  if (stop === "pregnancy") return say("This isn't the time for a calorie gap. Talk to your midwife or health visitor about food and exercise. We'll stay gentle until you're ready.", true);
  if (stop === "foodHistory") return say("We've left calories, weight and fat loss out of your plan. You'll see portions, strength and habits instead.", true);
  if (stop === "tooLean" && p.goal === "lean") return say("We won't set a fat-loss plan for you. Your numbers say you're already very lean or light, and going lower costs muscle, sleep and hormones. Let's feed you up and build." + (n.bmi < SAFETY.lowBmi.gp ? " Please have a chat with your GP before you start." : " If your weight has dropped without trying, see your GP."), true);
  if (stop === "askFirst" && (p.goal === "lean" || [LEAN, HEALTH].includes(cat))) return say("Talk to your care team before you eat less. Until they say it's fine, we'll hold your weight steady and get you moving.", true);
  if (wantsSize(p) && cat === BOTH) return say("You can do both at once right now. Same training, food close to maintenance. We'll add more food when your waist is down a touch.");
  if (wantsSize(p) && cat === LEAN) return say("You'll build better from a leaner start. Give it 8 to 12 weeks, lifting just as hard. Then we'll feed the growth.");
  if (wantsSize(p) && cat === HEALTH) return say("Let's bring your waist down first. You'll still lift heavy and still get stronger. It's worth booking an NHS health check too.");
  if (p.goal === "lean" && cat === READY) return say(`You're already lean. We can go a little further, slowly, and we'll stop at ${p.sex === "female" ? "20" : "10"}%.`);
  if (["strong", "health"].includes(p.goal) && [LEAN, HEALTH].includes(cat)) return say("Strength first, with a small calorie gap in the background. Half a percent of bodyweight a week, no faster.");
  return null;
}

// The name at the top of the result. The category is for the sums: nobody who shouldn't be dieting is ever told to "lean out".
export function headline(p, n, cat) {
  const stop = blocked(p, n, cat);
  if (stop === "pregnancy") return p.flags.includes("pregnant") ? "Start gently" : "Build back gently";
  if (stop === "foodHistory") return "Strong and steady";
  if (stop === "askFirst" && cat !== FUEL) return p.flags.includes("heart") ? "Start gently" : "Steady for now";
  return cat;
}

// Every way of eating they can pick instead. Nothing blocked is ever in this list. more: tucked under "More options".
export function choices(p, n, cat) {
  const stop = blocked(p, n, cat), pick = recommend(p, n, cat), out = [];
  if (pick.mode === "noNumbers") return [{ ...pick, label: "No calorie targets", sub: "Train, sleep well and eat good food" }];
  if (!stop) out.push({ mode: "deficit", rate: pick.mode === "deficit" ? pick.rate : 0.5, label: "Lean down slowly", sub: "A small calorie gap. Lifts stay heavy" });
  if (!isYoung(p) && cat !== FUEL) out.push({ mode: "recomp", rate: 0, label: "Build and lean together", sub: "Food close to maintenance" });
  out.push({ mode: "hold", rate: 0, label: "Hold steady", sub: "Same weight, stronger body" });
  const gain = pick.mode === "surplus" ? pick.rate : [LEAN, HEALTH].includes(cat) ? 0.05 : GAIN[p.level];
  out.push({ mode: "surplus", rate: gain, label: "Build with a little extra", sub: cat === HEALTH ? "The smallest surplus. Have an NHS health check first" : "A small calorie surplus", more: cat === HEALTH });
  return out.map((c) => ({ ...c, ours: c.mode === pick.mode }));
}

// The whole answer in one go: category, mode, targets and the words that go with them. pick is set when someone chose their own way.
export function makeGoal(p, pick, learned = 0) {
  const n = numbers(p), cat = category(p, n), ours = recommend(p, n, cat), list = choices(p, n, cat);
  const wanted = (pick && list.find((c) => c.mode === pick)) || ours, t = targets(p, n, cat, { ...wanted, learned }), rules = rulesFor(p);
  return { numbers: n, category: cat, mode: t.mode, rate: wanted.rate, suggested: ours.mode, targets: t, rules, title: headline(p, n, cat), reason: reason(p, n, cat), steer: steer(p, n, cat), choices: list,
    show: { kcal: t.kcal != null && !t.hidden && !rules.hideNumbers, protein: t.kcal != null && !t.hidden && !rules.hideNumbers && rules.proteinTarget, bodyFat: n.fat != null && rules.bodyRatings && !rules.hideNumbers } };
}
// The same thing as the record that gets saved.
export const goalRecord = (g, goal, day, kg) => ({ goal, category: g.category, mode: g.mode, suggested: g.suggested, ratePctPerWeek: g.rate, startedOn: day, learnedKcal: 0, ...(g.targets.expect != null ? { expectPctPerWeek: g.targets.expect } : {}), ...(kg ? { summedAtKg: kg } : {}),
  ...(g.targets.kcal != null ? { floorKcal: g.targets.floor, targets: { kcal: g.targets.kcal, protein: g.targets.protein, fat: g.targets.fat, carbs: g.targets.carbs } } : {}) });
