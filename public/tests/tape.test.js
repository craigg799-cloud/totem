import test from "node:test";
import assert from "node:assert/strict";
import { nameOrBlank } from "./helpers.js";
import { PEOPLE } from "./people.js";
import { change, gap, history, PARTS, sides } from "../js/engine/tape.js";
import { along, LINES, mixed, nameFor, parts, rating, SOURCE, WEIGHTS } from "../js/engine/build.js";
import { SETTINGS } from "../js/settings.js";

const on = (day, tapeCm) => ({ id: day, on: day, tapeCm }), part = (id) => PARTS.find((p) => p.id === id);
test("each part keeps its own line, oldest first", () => {
  const list = [on("2027-03-01", { waist: 84, armL: 36, armR: 37 }), on("2027-01-04", { waist: 88 }), on("2027-02-01", { armL: 35.5, armR: 36.5 }), { id: "x", on: "2027-02-10", weightKg: 80 }];
  assert.deepEqual(history(list, part("waist")), [{ on: "2027-01-04", y: 88 }, { on: "2027-03-01", y: 84 }]); assert.deepEqual(history(list, part("arms")), [{ on: "2027-02-01", y: 36 }, { on: "2027-03-01", y: 36.5 }]); assert.deepEqual(history(list, part("chest")), []);
  const right = [on("2027-01-04", { armR: 36 }), on("2027-02-01", { armL: 34, armR: 36.2 })]; assert.deepEqual(history(right, part("arms")).map((x) => x.y), [36, 36.2], "one side missing once, so the line follows the other and doesn't jump");
});

test("left against right only speaks up when a tape can really tell", () => {
  assert.equal(gap(36, 36.4).behind, null, "under half a centimetre"); assert.equal(gap(60, 60.6).behind, null, "under 1.5%"); assert.equal(gap(35, 36.5).behind, "left"); assert.equal(gap(58, 56).behind, "right");
  assert.equal(sides([on("2027-01-04", { armR: 36 })], part("arms")), null); assert.equal(sides([on("2027-01-04", { armL: 36, armR: 36 }), on("2027-02-01", { armR: 37 })], part("arms")).on, "2027-01-04"); assert.equal(sides([on("2027-01-04", { waist: 80 })], part("waist")), null);
});

test("nothing is called a change until three weeks have gone by", () => {
  assert.equal(change([]), null); assert.equal(change([{ on: "2027-01-04", y: 88 }]), null); assert.equal(change([{ on: "2027-01-04", y: 88 }, { on: "2027-01-20", y: 86 }]), null);
  const c = change([{ on: "2027-01-04", y: 88 }, { on: "2027-02-01", y: 85.5 }]); assert.equal(c.by, -2.5); assert.equal(c.same, false); assert.equal(change([{ on: "2027-01-04", y: 88 }, { on: "2027-02-01", y: 88.3 }]).same, true);
});

test("the three lines land on 50, 70 and 85, whichever way they run", () => {
  const all = [LINES.symmetry, LINES.proportion, LINES.size.male, LINES.size.female, LINES.waist, LINES.strength]; for (const l of all) assert.deepEqual(l.map((x) => Math.round(along(x, l))), [50, 70, 85]); for (const l of all) for (const x of [0, 0.001, 1000]) assert.ok(along(x, l) >= 0 && along(x, l) <= 100);
  for (const [goal, w] of Object.entries(WEIGHTS)) assert.equal(Math.round(Object.values(w).reduce((a, b) => a + b, 0) * 100), 100, goal); assert.deepEqual([49, 50, 70, 85].map(nameFor), ["Beginner", "Intermediate", "Advanced", "Elite"]);
});

const marcus = PEOPLE[1], tape = { shoulders: 126, waist: 83, armL: 39.2, armR: 40, thighL: 58.8, thighR: 60 }, moves = Object.fromEntries([2, 2, 2, 2, 2, 3].map((score, i) => ["t" + i, { score }]));
test("the worked example in the blueprint: 77, Advanced", () => {
  assert.equal(mixed({ size: 74, proportion: 80, symmetry: 80, posture: 72 }, "big"), 77); const p = parts({ person: marcus, tape, moves }); assert.deepEqual([p.size, p.proportion, p.symmetry, p.posture].map(Math.round), [74, 80, 80, 72]);
  const r = rating({ person: marcus, tape, moves }); assert.equal(r.score, 77); assert.equal(r.name, "Advanced"); assert.ok(r.parts.some((x) => x.id === r.win));
});

test("it asks for what's missing, and some people never see one", () => {
  assert.deepEqual(rating({ person: marcus, tape: { waist: 83 }, moves: {} }).missing, ["your shoulders and waist", "both arms and both thighs", "the movement checks"]);
  for (const o of [{ age: 16 }, { hideNumbers: true }, { flags: ["pregnant"] }, { flags: ["breastfeeding"] }, { flags: ["foodHistory"] }]) assert.equal(rating({ person: { ...marcus, ...o }, tape, moves }), null, JSON.stringify(o));
  assert.equal(SETTINGS.rating, false, "off until the scanner has passed its test"); assert.ok(nameOrBlank(SOURCE));
});
