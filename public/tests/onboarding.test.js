import test from "node:test";
import assert from "node:assert/strict";
import { phone } from "./helpers.js";
import { all, openLog } from "../js/log.js";
import { getGoal, getPlan, getProfile } from "../js/profile.js";
import { after, before, finish, isDone, latestBody, SAVE, setStep, stepNow, STEPS } from "../js/onboarding.js";
import { height, inToCm, lbToKg, typed, weight } from "../js/units.js";

const fresh = async () => { const m = phone(); await openLog(); return m; };
const thisYear = new Date().getFullYear();

test("skipping every question leaves a working profile", async () => {
  await fresh(); for (const s of STEPS) assert.ok(SAVE[s]({}).ok, s); finish();
  assert.ok(isDone()); assert.deepEqual([getProfile().training.days, getProfile().training.kit, getGoal().mode, getPlan().programmeId], [3, "gym", "noNumbers", "foundations"]); assert.equal(all("measurements").length, 0);
});

test("closing the app halfway picks up where it stopped, answers and all", async () => {
  await fresh(); assert.equal(stepNow(), "welcome");
  SAVE.goal({ goal: "lean" }); SAVE.about({ born: "1992-05", sex: "female", units: "metric" }); setStep("size");
  await openLog(); assert.equal(stepNow(), "size"); assert.equal(isDone(), false); assert.deepEqual([getGoal().goal, getProfile().sex], ["lean", "female"]);
  assert.deepEqual([before("goal"), after("goal"), after(STEPS[STEPS.length - 1])], ["welcome", "about", null]);
});

test("under 16 stops there and nothing about them is saved", async () => {
  await fresh(); const r = SAVE.about({ born: `${thisYear - 14}-01`, sex: "male" });
  assert.deepEqual([r.ok, r.tooYoung], [false, true]); assert.deepEqual([getProfile().born, getProfile().sex], [null, null]);
  assert.ok(SAVE.about({ born: `${thisYear - 18}-12`, sex: "male" }).ok);                  // 17 is fine
});

test("size and tape go in the log, and a weigh-in later keeps the waist", async () => {
  await fresh(); SAVE.about({ sex: "female" });
  assert.ok(SAVE.size({ heightCm: 165, weightKg: 78, hideNumbers: true }).ok); assert.ok(SAVE.tape({ waist: 88, neck: 34, hips: 108 }).ok);
  assert.equal(all("measurements").length, 1); assert.deepEqual(latestBody().tapeCm, { waist: 88, neck: 34, hips: 108 }); assert.equal(latestBody().weightKg, 78); assert.equal(getProfile().privacy.hideNumbers, true);
});

test("numbers that can't be right are sent back in plain words", async () => {
  await fresh(); SAVE.about({ sex: "female" });
  for (const [step, a, words] of [["size", { heightCm: 16.5 }, "Height should be 120 or more."], ["size", { weightKg: NaN }, "Weight should be a number."], ["tape", { waist: 34, neck: 88 }, /can't be bigger/], ["tape", { waist: 8 }, "Waist should be 40 or more."],
    ["training", { lifts: { squat: { kg: 100, reps: null } } }, /both the weight and the reps/], ["tape", { bodyFat: { pct: 90, method: "guess" } }, "Body-fat should be 65 or less."]]) {
    const r = SAVE[step](a); assert.equal(r.ok, false, JSON.stringify(a)); words instanceof RegExp ? assert.match(r.problems[0].message, words) : assert.equal(r.problems[0].message, words);
  }
  assert.equal(all("measurements").length, 0);
});

test("pounds, feet and inches are only a way of typing", () => {
  assert.equal(Math.round(lbToKg(172)), 78); assert.equal(Math.round(inToCm(65)), 165); assert.equal(height(165, "imperial"), "5 ft 5 in"); assert.equal(height(182.9, "imperial"), "6 ft 0 in");
  assert.equal(weight(82.5, "metric"), "82.5 kg"); assert.equal(weight(80, "metric"), "80 kg"); assert.equal(weight(20, "imperial"), "44 lb");
  assert.equal(typed("82,5"), 82.5); assert.equal(typed("  "), null); assert.ok(Number.isNaN(typed("about 80")));
});
