// The sums: body-fat, muscle for your height, daily burn, starting category and food targets. No screens in here.
// Each function takes a person (see person.js) and gives back numbers. Section 2 of the blueprint explains every line.
import { SAFETY } from "../safety.js";

export const isYoung = (p) => p.age != null && p.age < SAFETY.adultAge.value;      // no age given counts as an adult, with no calorie number
export const near = (x, step) => Math.round(x / step) * step;

export const PCT = 11;                       // kcal a day, per kg of bodyweight, for each 1% a week (7,700 / 100 / 7)
export const JOB = { sitting: 1.30, feet: 1.45, physical: 1.60 };
export const KNOWN = ["dexa", "bodpod", "calipers"];   // anything else, smart scales included, counts as an estimate

export function navyBodyFat(p) {             // all in cm
  if (isYoung(p) || !p.sex || !p.height || !p.waist || !p.neck || (p.sex === "female" && !p.hips)) return null;
  const log = Math.log10;
  const density = p.sex === "male"
    ? 1.0324 - 0.19077 * log(p.waist - p.neck) + 0.15456 * log(p.height)
    : 1.29579 - 0.35004 * log(p.waist + p.hips - p.neck) + 0.22100 * log(p.height);
  return 495 / density - 450;
}

export function numbers(p) {
  const m = p.height / 100;
  const known = !!p.bodyFat && KNOWN.includes(p.bodyFat.method);
  const fat = known ? p.bodyFat.pct : navyBodyFat(p);
  const lean = fat == null ? null : p.weight * (1 - fat / 100);
  const mifflin = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === "male" ? 5 : -161);
  const henry = p.sex === "male" ? 15.6 * p.weight + 266 * m + 299 : 9.4 * p.weight + 249 * m + 462;
  const bmr = isYoung(p) ? Math.max(mifflin, henry) : known ? 370 + 21.6 * lean : mifflin;
  return {
    bmi: p.weight / m ** 2,
    whtr: p.waist ? p.waist / p.height : null,
    fat, known, lean, bmr,
    ffmi: lean == null ? null : lean / m ** 2 + (p.sex === "male" ? 6.1 * (1.8 - m) : 0),
    burn: bmr * (JOB[p.job] + 0.025 * p.sessions),
  };
}

export const BANDS = {                       // body-fat % lines for ages 18-39, 40-59 and 60+
  male:   { veryLow: 8,  lean: [17, 19, 21], healthy: [20, 22, 25], high: [30, 33, 35], muscular: 22 },
  female: { veryLow: 16, lean: [28, 29, 31], healthy: [33, 34, 36], high: [44, 45, 47], muscular: 18.5 },
};
export const ageBand = (age) => age >= 60 ? 2 : age >= 40 ? 1 : 0;
export const NAMES = ["Fuel up and build", "Lean and ready to build", "Build while leaning", "Lean out first", "Just get healthy"];

export function category(p, n) {
  const { raised, high } = SAFETY.highWaist;
  if (isYoung(p)) return "Grow and get strong";
  if (!p.weight || !p.height) return "Start now, measure later";
  if (n.bmi < SAFETY.lowBmi.value) return NAMES[0];
  if (n.fat == null || !p.sex) return n.whtr >= high || n.bmi >= 35 ? NAMES[4] : n.whtr >= raised || n.bmi >= 30 ? NAMES[3] : NAMES[2];
  const b = BANDS[p.sex], a = ageBand(p.age);
  let z = n.fat < b.veryLow ? 0 : n.fat < b.lean[a] ? 1 : n.fat < b.healthy[a] ? 2 : n.fat < b.high[a] ? 3 : 4;
  if (z > 0 && n.whtr >= high) z = 4;                      // waist over 0.6 of height always wins
  else if (z > 0 && z < 3 && n.whtr >= raised) z += 1;     // waist over half of height moves you one step
  if (n.bmi >= 35 && !(n.known && z <= 2)) z = 4;          // past BMI 35 the waist line stops being reliable
  if (z === 2 && p.level !== "Beginner" && n.ffmi >= b.muscular) z = 3;   // already muscular: short lean phase beats recomp
  return NAMES[z];
}

// learned: what the weekly checks have added or taken off since this way of eating began.
export function targets(p, n, cat, { mode, rate, learned = 0 }) {
  if (mode === "noNumbers" || !p.age || !p.sex || !p.weight || !p.height) return { mode: "noNumbers", kcal: null, hidden: true };   // a skipped answer means no number, not a guess
  const least = SAFETY.floorKcal[p.sex], floor = p.gpNote ? least : Math.max(least, n.bmr);
  const change = PCT * rate * p.weight;
  let kcal = n.burn;
  if (mode === "surplus") kcal += Math.min(Math.max(100, change), 0.15 * n.burn);
  if (mode === "recomp") kcal *= 0.95;
  if (mode === "deficit") kcal -= Math.min(change, (cat === NAMES[1] ? SAFETY.biggestGap.leanShare : SAFETY.biggestGap.share) * n.burn);
  if (isYoung(p)) kcal = Math.max(kcal, n.burn);
  kcal = kcal < floor || isYoung(p) ? Math.ceil(Math.max(kcal, floor) / 10) * 10 : near(kcal, 10);
  const expect = Math.abs(kcal - n.burn) / (PCT * p.weight); if (learned) kcal = Math.ceil(Math.max(near(kcal + learned, 10), floor, isYoung(p) ? n.burn : 0) / 10) * 10;

  const ref = n.lean == null || isYoung(p) ? Math.min(p.weight, 27 * (p.height / 100) ** 2)
    : Math.min(p.weight, n.lean / (1 - BANDS[p.sex].healthy[ageBand(p.age)] / 100));   // weight without the extra fat
  let gkg = { surplus: 1.8, recomp: 2.0, deficit: cat === NAMES[1] ? 2.2 : 2.0, hold: 1.6 }[mode];
  const fat = near(Math.max(0.6 * ref, 0.25 * kcal / 9), 5);
  let protein, carbs;
  for (;;) {
    protein = near(gkg * ref, 5);
    carbs = (kcal - 4 * protein - 9 * fat) / 4;
    if (carbs >= 100 || gkg <= 1.6) break;
    gkg = Math.max(1.6, gkg - 0.2);                         // keep at least 100 g of carbs to train on
  }
  const hidden = !!p.hideNumbers || p.flags.includes("foodHistory") || (n.bmi < SAFETY.lowBmi.value && p.goal === "lean");
  return { mode, hidden, kcal, protein, fat, carbs: near(carbs, 5), floor: Math.ceil(floor / 10) * 10, ref, gkg, expect: Math.round(expect * 100) / 100,
    weekly: (kcal - n.burn) / (PCT * p.weight) };           // expected % of bodyweight a week
}
