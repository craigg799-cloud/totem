// The pages professionals read before launch, and putting their names in afterwards.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { phone } from "./helpers.js";
phone(); const { pages } = await import("../../tools/review_pages.mjs"), made = await pages("1 January 2027"), by = (f) => made.find((p) => p.file === `${f}.html`), root = fileURLToPath(new URL("../../", import.meta.url));
const words = (p) => p.html.slice(p.html.indexOf("<body>")).replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

test("a page for everyone who has to read something, with nothing missing and no code in it", () => {
  assert.deepEqual(made.map((p) => p.file), ["dietitian-or-pharmacist.html", "physio-or-coach.html", "gp-nurse-or-pharmacist.html", "allergens-on-the-label.html", "recipes-to-cook.html", "for-testers.html"]);
  for (const p of made) { const t = words(p); for (const bad of ["undefined", "NaN", "[object", "null", "${", " , ", "..", "lower_back", "foodHistory", "bloodPressure", "gluten_free"]) assert.ok(!t.includes(bad), `${p.file} has "${bad}": ${t.slice(Math.max(0, t.indexOf(bad) - 80), t.indexOf(bad) + 40)}`); for (const s of p.sections) { assert.ok(s.rows.length, s.title); for (const r of s.rows) assert.ok(r[0] && [].concat(r[1]).some(Boolean), `${p.file}: ${s.title}: ${r[0]} says nothing`); } assert.equal(new Set(p.sections.map((s) => s.code)).size, p.sections.length); }
});

test("nobody signs what they can't see: every exercise, supplement, limit, food and recipe is on its page", async () => {
  const js = (f) => import(`../js/${f}.js`), { EXERCISES } = await js("data/exercises"), { SUPPLEMENTS } = await js("data/supplements"), { SAFETY } = await js("safety"), { FOODS } = await js("engine/foods"), { RECIPES } = await js("engine/recipes"), { KITCHEN } = await js("data/kitchen"), { MOVES } = await js("data/mobility"), H = await js("data/health-words"), { FLAGS } = await js("engine/flags");
  const rows = (f, code) => by(f).sections.find((s) => s.code === code).rows, limits = (who) => Object.values(SAFETY).filter((v) => v.reviewer === who).length; assert.equal(rows("physio-or-coach", "E").length, EXERCISES.length); assert.equal(rows("dietitian-or-pharmacist", "S").length, SUPPLEMENTS.length); assert.equal(rows("allergens-on-the-label", "F").length, FOODS.length); assert.equal(rows("recipes-to-cook", "R").length, RECIPES.length);
  assert.equal(rows("dietitian-or-pharmacist", "L").length, limits("dietitian")); assert.equal(rows("physio-or-coach", "L").length, limits("physio or coach")); assert.equal(rows("gp-nurse-or-pharmacist", "L").length, limits("GP, nurse or pharmacist"));
  const coach = words(by("physio-or-coach")), diet = words(by("dietitian-or-pharmacist")), gp = words(by("gp-nurse-or-pharmacist")); for (const e of EXERCISES) for (const c of e.cues) assert.ok(coach.includes(c), c); for (const m of Object.values(MOVES)) for (const c of m.cues) assert.ok(coach.includes(c), c); for (const s of SUPPLEMENTS) for (const t of [s.take, s.why].filter(Boolean)) assert.ok(diet.includes(t), t); for (const k of KITCHEN) for (const [t] of k.lines) assert.ok(diet.includes(t), t);
  for (const t of [H.MEDICINE, H.SHARE, H.FOOT, ...Object.values(H.ASK), ...Object.values(H.HOW), ...Object.values(H.WINS), ...Object.values(H.FLAGS).flatMap((f) => [f.say, f.now].filter(Boolean)), ...Object.values(FLAGS).map((f) => f.say)]) assert.ok(gp.includes(t), t); assert.match(gp, /short of breath, call 999 ?\. If not, call 111 today/);
});

test("the rules on the page are the ones the app runs", () => {
  const S = by("dietitian-or-pharmacist").sections.find((s) => s.code === "S").rows, rule = (name) => S.find(([n]) => n.startsWith(name))[1].find((x) => x?.rule)?.rule || ""; assert.match(rule("Caffeine"), /125 mg at 60 kg and 175 mg at 90 kg.*heart condition, high blood pressure or medicines/); assert.match(rule("Vitamin D"), /"Ask first" with a kidney problem\. Offered in pregnancy and breastfeeding\. Offered under 18\./); assert.match(rule("Creatine"), /Not offered with a kidney problem\.$/); assert.doesNotMatch(rule("Creatine"), /pregnancy|under 18/);
  const Q = by("gp-nurse-or-pharmacist").sections.find((s) => s.code === "Q").rows; assert.equal(Q.length, 8); assert.match(JSON.stringify(Q[0]), /No calorie gap\. Only walking, mobility and breathing\./); assert.match(JSON.stringify(Q[7]), /Weight and calories stay hidden\. No posture scan\./);
});

test("a name goes in with its date, only where that person looked, and the app still passes", { skip: spawnSync("python3", ["--version"]).status !== 0 }, () => {
  const copy = mkdtempSync(join(tmpdir(), "sign-")); try {
    mkdirSync(join(copy, "public")); mkdirSync(join(copy, "tools")); cpSync(join(root, "public/js"), join(copy, "public/js"), { recursive: true }); for (const f of ["sign_off.py", "make_foods.py"]) cpSync(join(root, "tools", f), join(copy, "tools", f));
    const run = (...a) => execFileSync("python3", [join(copy, "tools/sign_off.py"), ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }), file = (f) => readFileSync(join(copy, f), "utf8"), blank = () => readdirSync(join(copy, "public/js"), { recursive: true }).filter((f) => f.endsWith(".js")).reduce((n, f) => n + file(join("public/js", f)).split('checkedBy: ""').length - 1, 0);
    const before = blank(); assert.throws(() => run("plumber", "Sam Example")); assert.throws(() => run("gp", "Sam")); assert.throws(() => run("gp", 'Sam "x" Example')); assert.equal(blank(), before);
    assert.deepEqual(run("gp", "Sam  Example, GMC 0000000").trim().split("\n"), ["public/js/data/health-words.js", "public/js/safety.js"]); assert.equal(blank(), before - 2); assert.match(file("public/js/safety.js"), /const GP = \{ reviewer: "GP, nurse or pharmacist", checkedBy: "Sam Example, GMC 0000000", checkedOn: "\d{4}-\d\d-\d\d" \};/); assert.match(file("public/js/safety.js"), /const COACH = \{ reviewer: "physio or coach", checkedBy: "" \};/);
    assert.deepEqual(run("coach", "Ann Example", "skills").trim().split("\n"), ["public/js/data/skills.js"]); for (const p of ["dietitian", "coach", "labels", "recipes"]) run(p, "Ann Example"); assert.equal(blank(), 0); assert.ok(!file("tools/make_foods.py").includes('checkedBy: ""')); assert.match(run(), /coach: 0 of 14 waiting/);
  } finally { rmSync(copy, { recursive: true, force: true }); }
});
