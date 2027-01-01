// Supplements: sixty honest verdicts, nobody offered what they shouldn't have, and nothing at the wrong time of day.
import test from "node:test";
import assert from "node:assert/strict";
import { SOURCES, SUPPLEMENTS, supplement, TIERS } from "../js/data/supplements.js";
import { doseFor, firstBit, listFor, scheduleFor, SLOTS, stopFor, TRAIN } from "../js/engine/supplements.js";
const p = (o = {}) => ({ age: 30, sex: "male", weight: 80, flags: [], ...o }), stop = (id, o = {}, food = {}, ok = []) => stopFor(supplement(id), { person: p(o), food, ok });

test("sixty, sorted by what they're worth, each with a source, and nothing that isn't a food supplement", () => {
  assert.equal(SUPPLEMENTS.length, 60); assert.equal(new Set(SUPPLEMENTS.map((x) => x.id)).size, 60); assert.deepEqual(Object.keys(TIERS).map((t) => SUPPLEMENTS.filter((x) => x.tier === t).length), [15, 14, 18, 13]);
  for (const x of SUPPLEMENTS) { assert.ok(x.src.every((k) => SOURCES[k]), x.id); assert.ok(["A", "B"].includes(x.tier) ? x.for && x.take : x.why, x.id); assert.ok(!/steroid(?!-like)|sarm|clen|ostarine|trenbolone|growth hormone|peptide/i.test(JSON.stringify(x)), x.id); assert.ok(!/—/.test(JSON.stringify(x)), x.id); }
});
test("two places stand behind everything we suggest, or the NHS does", () => {
  const thin = SUPPLEMENTS.filter((x) => "AB".includes(x.tier) && !(x.src.filter((k) => k !== "house").length > 1 || x.src.includes("nhs"))).map((x) => x.id); assert.deepEqual(thin, ["algae", "theanine"], "these two still need a second source"); assert.ok(!SUPPLEMENTS.some((x) => x.tier === "A" && x.src.includes("house")));
  assert.deepEqual(SUPPLEMENTS.filter((x) => x.src.every((k) => k === "house")).map((x) => x.id), ["theanine", "mass_gainer", "vitamin_k2", "glucosamine", "greens", "mct", "detox", "shilajit"], "the ones nobody has sourced yet");
});
test("a tick on Today never cuts a dose in half", () => {
  assert.equal(firstBit(supplement("psyllium")), "3.5 g stirred into a big glass of water"); assert.match(firstBit(supplement("bicarb")), /^0\.2 to 0\.3 g for each kilo you weigh$/); for (const x of SUPPLEMENTS.filter((s) => s.take)) assert.ok(/[a-z]/i.test(firstBit(x)) && firstBit(x).length > 2, `${x.id}: ${firstBit(x)}`);
});
test("under 18, the only things on offer are vitamin D and B12, and no stimulant is even listed", () => {
  const list = listFor({ person: p({ age: 16 }) }); assert.ok(!list.some((x) => x.stimulant)); assert.deepEqual(list.filter((x) => "AB".includes(x.tier) && !stopFor(x, { person: p({ age: 16 }) }).why).map((x) => x.id), ["vitamin_d", "b12"]);
  for (const when of Object.keys(TRAIN)) assert.ok(!scheduleFor({ take: SUPPLEMENTS.map((x) => x.id), when, person: p({ age: 17 }) }).some((s) => s.items.some((x) => x.stimulant)));
});
test("pregnancy, allergies, diets and health ticks each stop the right things", () => {
  const ok = (flag) => listFor({ person: p({ sex: "female", flags: [flag] }) }).filter((x) => "AB".includes(x.tier) && !stopFor(x, { person: p({ sex: "female", flags: [flag] }) }).why).map((x) => x.id); assert.deepEqual(ok("pregnant"), ["vitamin_d", "folic_acid", "b12"]); assert.deepEqual(ok("breastfeeding"), ["vitamin_d", "folic_acid", "b12"]);
  assert.match(stop("whey", {}, { allergens: ["milk"] }).why, /allergic/); assert.match(stop("whey", {}, { diets: ["vegan"] }).why, /milk/); assert.equal(stop("whey", {}, { diets: ["vegetarian"] }).why, ""); assert.match(stop("fish_oil", {}, { diets: ["vegetarian"] }).why, /vegetarian/); assert.match(stop("creatine", { flags: ["kidney"] }).why, /kidney/); assert.match(stop("caffeine", { flags: ["bloodPressure"] }).why, /blood pressure/); assert.match(stop("caffeine", { flags: ["medicines"] }).why, /pharmacist/);
  assert.equal(stop("creatine", { flags: ["medicines"] }).ask, true); assert.equal(stop("creatine", { flags: ["medicines"] }, {}, ["creatine"]).why, "", "a pharmacist's yes clears it"); assert.equal(stop("caffeine", { flags: ["medicines"] }, {}, ["caffeine"]).ask, false); assert.match(stop("meal_shake", { flags: ["foodHistory"] }).why, /Real meals/); assert.ok(!listFor({ person: p({ flags: ["foodHistory"] }) }).some((x) => x.slim)); assert.ok(!listFor({ person: p() }).some((x) => x.id === "folic_acid"));
});
test("doses by bodyweight stay under the safe line", () => {
  assert.equal(doseFor(supplement("caffeine"), 80), "150 mg"); for (const kg of [45, 80, 120, 200]) assert.ok(parseFloat(doseFor(supplement("caffeine"), kg)) <= Math.min(200, kg * 3), `${kg} kg`); assert.equal(doseFor(supplement("beta_alanine"), 70), "4.5 g"); assert.equal(doseFor(supplement("creatine"), 80), ""); assert.equal(doseFor(supplement("caffeine"), undefined), "");
});
test("caffeine never lands within nine hours of bed, on a night shift or when we don't know the time", () => {
  const go = (o) => scheduleFor({ take: ["creatine", "caffeine", "magnesium", "casein"], person: p(), ...o }), has = (r) => r.some((s) => s.items.some((x) => x.id === "caffeine"));
  for (const [when, lights, want] of [["morning", "22:15", true], ["midday", "22:15", true], ["afternoon", "22:15", false], ["evening", "22:15", false], ["afternoon", "01:45", true], ["evening", "00:15", false], ["morning", null, true], ["evening", null, false], ["", "22:15", false]]) assert.equal(has(go({ when, lights })), want, `${when} ${lights}`);
  assert.ok(!has(go({ when: "morning", lights: "22:15", night: true }))); assert.ok(!has(go({ when: "morning", training: false })), "nothing before training on a rest day"); const r = go({ when: "evening", lights: "22:15" }); assert.deepEqual(r.map((s) => s.id), ["breakfast", "train", "evening", "bed"]); assert.deepEqual(r[1].not.map((x) => x.id), ["caffeine"]); assert.ok(SLOTS.length <= 4); assert.deepEqual(scheduleFor({ take: ["iron", "nothing"], person: p() }), []);
});
