import test from "node:test";
import assert from "node:assert/strict";
import { phone } from "./helpers.js";
import { SCHEMAS } from "../js/schemas.js";
import { KNOWN, problems } from "../js/schema.js";
import { blankProfile, getGoal, getProfile, saveGoal, saveProfile } from "../js/profile.js";
import { ageFrom, addDays, daysBetween, mondayOf, weekday, isDay } from "../js/dates.js";
import { hasPlus, setTester, SWITCHES } from "../js/plus.js";

test("every schema uses only keywords the checker understands, and every link leads somewhere", () => {
  const visit = (s, where, names = false) => {
    if (Array.isArray(s)) return s.forEach((x) => visit(x, where));
    if (!s || typeof s !== "object") return;
    for (const [k, v] of Object.entries(s)) {
      if (!names) assert.ok(KNOWN.includes(k), `${where} uses ${k}`);
      if (k === "$ref" && !names) { const [id, path] = v.split("#"); const root = id ? SCHEMAS[id] : SCHEMAS[where]; assert.ok((path || "").split("/").filter(Boolean).reduce((o, p) => o?.[p], root), `${where}: ${v}`); }
      if (!names && ["enum", "const", "required", "description"].includes(k)) continue;
      visit(v, where, !names && ["properties", "$defs"].includes(k));
    }
  };
  for (const [id, s] of Object.entries(SCHEMAS)) visit(s, id);
});

test("a phone with nothing saved gets a whole, valid profile", () => {
  phone();
  const p = getProfile();
  assert.deepEqual(problems("totem:profile", p), []);
  assert.deepEqual([p.training.days, p.training.minutes, p.training.kit, p.born, p.sex], [3, 40, "gym", null, null]);
  assert.equal(getGoal(), null);
});

test("no storage at all doesn't crash anything", () => {
  delete globalThis.localStorage;
  assert.equal(getProfile().training.days, 3);
  const r = saveProfile({ heightCm: 170 });
  assert.equal(r.ok, false); assert.match(r.problems[0].message, /wouldn't save/);
});

test("good answers are kept, and a second save keeps the first", () => {
  phone();
  assert.ok(saveProfile({ heightCm: 165, sex: "female", born: "1992-05" }).ok);
  assert.ok(saveProfile({ training: { days: 4 }, food: { allergens: ["nuts"] } }).ok);
  const p = getProfile();
  assert.deepEqual([p.heightCm, p.sex, p.training.days, p.training.minutes, p.food.allergens], [165, "female", 4, 40, ["nuts"]]);
});

test("bad answers are refused with a reason, and nothing changes", () => {
  phone(); saveProfile({ heightCm: 165 });
  const cases = [[{ heightCm: 16.5 }, "Height should be 120 or more."], [{ heightCm: "tall" }, "Height should be a number or empty."], [{ born: "1992" }, "Birth month isn't written the way it should be."],
    [{ training: { days: 9 } }, "Days a week should be 6 or less."], [{ training: { minutes: 25 } }, 'Time each day can\'t be "25".'], [{ food: { allergens: ["nuts", "nuts"] } }, null], [{ food: { allergens: ["moon dust"] } }, null],
    [{ bodyFat: { pct: 80, method: "guess" } }, "Body-fat should be 65 or less."], [{ heightCm: NaN }, "Height should be a number or empty."]];
  for (const [change, words] of cases) { const r = saveProfile(change); if (words) { assert.equal(r.ok, false, JSON.stringify(change)); assert.equal(r.problems[0].message, words); } }
  assert.equal(saveProfile({ food: { allergens: ["moon dust"] } }).ok, false);
  assert.equal(getProfile().heightCm, 165); assert.equal(getProfile().training.days, 3);
});

test("a damaged profile loses only the damaged part, and the damaged copy is kept", () => {
  const m = phone(); saveProfile({ heightCm: 181, sex: "male", training: { days: 5 } });
  const raw = JSON.parse(m.get("tp.profile")); raw.heightCm = "181cm"; raw.week = "every day"; m.set("tp.profile", JSON.stringify(raw));
  const p = getProfile();
  assert.deepEqual([p.heightCm, p.sex, p.training.days, p.week.pattern], [null, "male", 5, "regular"]);
  assert.ok(m.has("tp.profile.damaged"));
  m.set("tp.profile", "{not json"); assert.deepEqual(getProfile(), blankProfile());
});

test("a goal has to be whole before it's saved", () => {
  phone();
  assert.equal(saveGoal({ goal: "lean" }).ok, false);
  assert.ok(saveGoal({ goal: "lean", category: "Lean out first", mode: "deficit", startedOn: "2027-01-04" }).ok);
  assert.equal(getGoal().goal, "lean");
});

test("ages turn over after the birth month, never before", () => {
  assert.equal(ageFrom("2009-01", "2027-01-31"), 17); assert.equal(ageFrom("2009-01", "2027-02-01"), 18);
  assert.equal(ageFrom("1992-05", "2027-01-04"), 34); assert.equal(ageFrom(null), null);
});

test("days add up across months, years and clock changes", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01"); assert.equal(addDays("2027-03-27", 2), "2027-03-29"); assert.equal(daysBetween("2027-03-01", "2027-04-01"), 31);
  assert.equal(weekday("2027-01-04"), 1); assert.equal(mondayOf("2027-01-10"), "2027-01-04"); assert.ok(isDay("2028-02-29")); assert.ok(!isDay("2027-02-29"));
});

test("every Plus switch ships off, and a tester can turn one on for their own phone", () => {
  phone(); assert.equal(SWITCHES.length, 8); for (const s of SWITCHES) assert.equal(hasPlus(s), false);
  setTester("skills", true); assert.equal(hasPlus("skills"), true); assert.equal(hasPlus("recipes"), false); assert.throws(() => hasPlus("everything"));
});
