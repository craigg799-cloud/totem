import test from "node:test";
import assert from "node:assert/strict";
import { nameOrBlank } from "./helpers.js";
import { PEOPLE } from "./people.js";
import { goalRecord, makeGoal } from "../js/engine/goal.js";
import { whyThisNumber } from "../js/engine/why.js";
import { guideFor, KITCHEN, SOURCE } from "../js/data/kitchen.js";

test("the lines add up to the number on the screen, for everyone who sees one", () => {
  let shown = 0; for (const p of PEOPLE) { const g = makeGoal(p), saved = goalRecord(g, p.goal, "2027-01-04", p.weight), w = whyThisNumber(p, saved);
    if (!g.show.kcal) { assert.equal(w, null, `${p.who} keeps numbers hidden, or has none`); continue; } shown++; assert.equal(w.lines.reduce((n, [x]) => n + x, 0), saved.targets.kcal, p.who); assert.equal(w.kcal, saved.targets.kcal); assert.ok(w.lines.length >= 2 && w.lines.every(([n, a, b]) => Number.isInteger(n) && a && b && !/undefined|NaN/.test(a + b)), p.who); }
  assert.ok(shown >= 8, `${shown} of ${PEOPLE.length}`);
});

test("what the weekly checks changed gets its own line", () => {
  const p = PEOPLE[0], g = makeGoal(p, undefined, 100), saved = { ...goalRecord(g, p.goal, "2027-01-04", p.weight), learnedKcal: 100 }, w = whyThisNumber(p, saved); assert.equal(w.lines.at(-1)[0], saved.targets.kcal - makeGoal(p).targets.kcal); assert.match(w.lines.at(-1)[1], /Added since/); assert.equal(w.lines.reduce((n, [x]) => n + x, 0), saved.targets.kcal);
  const heavier = whyThisNumber({ ...p, weight: p.weight + 1.4 }, saved); assert.deepEqual(heavier.lines, w.lines, "it explains the number they have, not one from this morning's weight");
});

const words = (a) => guideFor(a).flatMap((k) => k.lines).join("\n"), ids = (a) => guideFor(a).map((k) => k.id);
test("the kitchen guide fits the person", () => {
  assert.match(words({}), /can be pink inside/); assert.ok(!/can be pink inside/.test(words({ flags: ["pregnant"] })) && /While you're pregnant/.test(words({ flags: ["pregnant"] }))); assert.ok(!/While you're pregnant/.test(words({ flags: ["pregnant"], diets: ["pescatarian"] })));
  assert.ok(!/chicken|fish|eggs|milk|skyr|meat/i.test(words({ diets: ["vegan"] })), words({ diets: ["vegan"] })); for (const [allergy, word] of [["fish", /fish co|flakes/i], ["eggs", /eggs/i], ["milk", /milk|skyr/i], ["soya", /tofu|soya/i], ["gluten", /oats|wholemeal/i]]) assert.ok(!word.test(words({ allergens: [allergy] })), allergy);
  for (const f of ["diabetes", "medicines", "heart", "pregnant", "breastfeeding", "foodHistory", "young"]) assert.ok(!/before breakfast is fine/.test(words({ flags: [f] })) && /Eat something before you train/.test(words({ flags: [f] })), f);
  assert.ok(!ids({ flags: ["kidney"] }).some((x) => ["protein", "basics"].includes(x)) && !/protein/i.test(words({ flags: ["kidney"] }))); assert.ok(!/drinks a day|drink a bit more/.test(words({ flags: ["heart"] }))); assert.ok(!/coffee/.test(words({ flags: ["young", "shifts"] })));
  assert.ok(!ids({}).includes("shifts") && ids({ flags: ["shifts"] }).includes("shifts"), "only people on shifts see the shift section");
});

test("every section has something to say to everyone who sees it, and no food is called good or bad", () => {
  assert.ok(nameOrBlank(SOURCE)); const diets = [[], ["vegan"], ["vegetarian"], ["pescatarian"], ["gluten_free", "dairy_free"]], flags = [[], ["pregnant"], ["kidney"], ["heart"], ["young"], ["diabetes", "shifts"], ["foodHistory"]], allergens = [[], ["fish", "eggs", "milk", "soya"]];
  for (const d of diets) for (const f of flags) for (const x of allergens) { const g = guideFor({ diets: d, flags: f, allergens: x }); assert.ok(g.every((k) => k.lines.length >= 2) && ["training", "leftovers"].every((id) => g.some((k) => k.id === id)), [...d, ...f, ...x].join()); }
  for (const k of KITCHEN) for (const [l] of k.lines) { assert.ok(l.length <= 130, l); assert.ok(!/\b(good|bad|junk|clean|cheat|guilt|treat yourself|naughty|sin)\b/i.test(l), l); }
});
