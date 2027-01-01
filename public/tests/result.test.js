import test from "node:test";
import assert from "node:assert/strict";
import { PEOPLE } from "./people.js";
import { phone } from "./helpers.js";
import { openLog, put } from "../js/log.js";
import { getGoal, getPlan, getProfile, saveProfile } from "../js/profile.js";
import { finish, isDone, perWeek, SAVE, STEPS, workOut } from "../js/onboarding.js";
import { resultWords } from "../js/result.js";
import { programme } from "../js/data/programmes.js";

// Answers the questions as each test person would, then reads the result screen.
const XP = { Beginner: "new", Intermediate: "1to3", Advanced: "3plus" }, BIG = { squat: { kg: 140, reps: 5 }, bench: { kg: 100, reps: 5 }, deadlift: { kg: 165, reps: 5 } };
async function answer(p) {
  phone(); await openLog(); const year = new Date().getFullYear() - p.age - 1;
  for (const r of [SAVE.goal({ goal: p.goal }), SAVE.about({ born: `${year}-12`, sex: p.sex, units: "metric" }), SAVE.size({ heightCm: p.height, weightKg: p.weight }), SAVE.tape({ waist: p.waist, neck: p.neck, hips: p.hips, bodyFat: p.bodyFat }),
    SAVE.training({ experience: XP[p.level], days: p.sessions, minutes: 60, kit: "gym", ...(p.level === "Advanced" ? { lifts: BIG } : {}) }), SAVE.week({ pattern: "regular", job: p.job, checkInDay: 0 }), SAVE.food({ diets: [], allergens: [] }), SAVE.health({ flags: p.flags, sore: [] })]) assert.ok(r.ok, p.who + " " + JSON.stringify(r.problems));
  const all = workOut(); return { all, words: resultWords(all, perWeek(all.person)) };
}

test("all 14 test people see the right result screen", async () => {
  for (const p of PEOPLE) {
    const { all, words } = await answer(p), w = p.want; assert.equal(all.person.age, p.age, p.who); assert.equal(words.title, w.blocked === "pregnancy" ? "Build back gently" : w.category, p.who); assert.equal(all.answer.mode, w.mode, p.who);
    if (w.kcal == null || w.hidden) assert.ok(!/\d kcal|\d g /.test(words.food), p.who + ": " + words.food); else { assert.ok(words.food.includes(w.kcal.toLocaleString("en-GB") + " kcal"), `${p.who}: ${words.food}`); assert.ok(words.food.includes(`${w.protein} g`), p.who); }
    for (const l of [...words.lines, words.plan, words.food, words.focus]) assert.ok(l && !/undefined|NaN|null|—/.test(l), p.who + ": " + l);
  }
});

test("the words for the two people in the blueprint", async () => {
  const nina = (await answer(PEOPLE[0])).words; assert.match(nina.lines[0], /^Your waist is a little over half your height, and your body-fat is around 39% \(likely 35 to 43\)\.$/); assert.equal(nina.plan, "Foundations, 3 days a week, 60 minutes");
  const marcus = (await answer(PEOPLE[1])).words; assert.match(marcus.lines[0], /14% by calipers/); assert.equal(marcus.plan, "Upper/Lower Starter, 5 days a week, 60 minutes");       // his best fit is a Plus programme, and Plus is off
});

test("a teenager and a breastfeeding mum see no body numbers at all", async () => {
  for (const i of [4, 11]) { const { words } = await answer(PEOPLE[i]); assert.ok(!words.lines.some((l) => /body-fat|%/.test(l)), words.lines.join(" ")); }
});

test("finishing saves a goal and a plan that exist, and so does skipping everything", async () => {
  await answer(PEOPLE[0]); finish(); assert.deepEqual([getGoal().category, getGoal().targets.kcal, getPlan().programmeId, getPlan().perWeek], ["Lean out first", 1530, "foundations", 3]);
  finish("hold"); assert.equal(getGoal().mode, "hold"); assert.equal(getGoal().suggested, "deficit");
  phone(); await openLog(); for (const s of STEPS) assert.ok(SAVE[s]({}).ok, s); finish(); assert.ok(isDone()); assert.deepEqual([getGoal().goal, getGoal().mode, getPlan().programmeId], ["health", "noNumbers", "foundations"]); assert.ok(programme(getPlan().programmeId));
});

test("shifts, food and health answers are kept as they were given", async () => {
  phone(); await openLog();
  SAVE.week({ pattern: "shifts", nights: true, job: "feet", checkInDay: 3, rota: { on: 4, off: 4, start: "2027-01-06" } }); SAVE.food({ diets: ["vegan"], allergens: ["nuts"], never: " Liver, olives,,LIVER ", cuisines: ["indian"], cookMinutes: 10, budget: "tight", shop: "Lidl" }); SAVE.health({ flags: ["heart"], sore: ["knee"], cleared: true });
  const p = getProfile(); assert.deepEqual([p.week.rota.on, p.week.nights, p.food.never, p.food.shop, p.health.flags, p.health.cleared], [4, true, ["liver", "olives"], "Lidl", ["heart"], true]);
  SAVE.week({ pattern: "regular", nights: true }); assert.deepEqual([getProfile().week.rota, getProfile().week.nights], [null, false]);
  assert.equal(SAVE.week({ pattern: "shifts", rota: { on: NaN, off: 4, start: "2027-01-06" } }).ok, false); assert.equal(SAVE.week({ pattern: "shifts", rota: { on: 40, off: 4, start: "2027-01-06" } }).ok, false);
});

test("nobody who shouldn't diet is told to lean out, whatever they picked", async () => {
  for (const base of PEOPLE) for (const flags of [["foodHistory"], ["pregnant"], ["breastfeeding"], ["heart"], ["diabetes"]]) for (const goal of ["big", "lean", "health"]) {
    const { words } = await answer({ ...base, flags, goal }); assert.ok(!/lean|fat|waist is past/i.test(words.title) || words.title === "Lean and ready to build", `${base.who} ${flags}: ${words.title}`);
    if (flags[0] === "foodHistory" && base.age >= 18) assert.ok(!words.lines.some((l) => /leaner|waist|body-fat|kcal/i.test(l)), words.lines.join(" | "));
  }
});
