// "Your body, your potential": who can see it, where the slider can and can't go, and whether the figure really matches the numbers.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PEOPLE } from "./people.js";
import { makeGoal } from "../js/engine/goal.js";
import { addDays } from "../js/dates.js";
import { bodyNow, canShow, FLOOR, FREE_STOPS, LIMIT, missing, path, startOf, STOPS, tapeThen } from "../js/engine/physique.js";

const person = (o = {}) => ({ sex: "male", age: 30, height: 180, weight: 82, waist: 88, neck: 39, job: "sitting", sessions: 3, level: "Beginner", goal: "shape", flags: [], ...o });
const GROWN = PEOPLE.filter((p) => canShow(p)), plan = (p) => { const g = makeGoal(p); return { mode: g.mode, rate: g.targets.expect ?? g.rate }; };

test("it's never shown to under-18s, in pregnancy, to anyone with a history of trouble with food, or with numbers hidden", () => {
  assert.ok(canShow(person())); assert.ok(!canShow(person({ age: 17 }))); assert.ok(canShow(person({ age: 18 }))); assert.ok(!canShow(person({ hideNumbers: true })));
  for (const f of ["pregnant", "breastfeeding", "foodHistory"]) assert.ok(!canShow(person({ flags: [f] })), f); assert.equal(GROWN.length, 12);
  assert.equal(missing(person({ sex: undefined })), "about"); assert.equal(missing(person({ age: undefined })), "about"); assert.equal(missing(person({ weight: undefined })), "size"); assert.equal(missing(person()), "");
});

test("now is exactly what they typed, and two stops are free", () => {
  for (const p of GROWN) { const [a] = path(p, plan(p)); assert.equal(a.id, "now"); assert.equal(a.kg, p.weight); if (p.want.fat != null) assert.ok(Math.abs(a.fatPct - p.want.fat) < 0.1, p.who); assert.ok(!a.guessed); }
  assert.deepEqual(STOPS.map((s) => s.weeks), [0, 12, 26, 52, null]); assert.equal(FREE_STOPS, 2); assert.ok(bodyNow(person({ waist: undefined })).guessed);
});

test("nobody is drawn below a healthy body-fat, past the natural limit, or losing muscle, whatever they start with", () => {
  let n = 0;
  for (const sex of ["male", "female"]) for (const age of [18, 35, 48, 72]) for (const weight of [48, 62, 80, 105, 140]) for (const goal of ["lean", "big", "shape", "strong", "health"]) for (const level of ["Beginner", "Intermediate", "Advanced", "Elite"]) for (const waist of [undefined, 70, 92]) for (const mode of ["deficit", "surplus", "recomp", "hold", "noNumbers"]) {
    const p = person({ sex, age, weight, goal, level, waist, neck: waist && 36, hips: waist && waist + 22 }), steps = path(p, { mode, rate: 0.7 }), a = steps[0]; n++;
    steps.slice(1).forEach((x, i) => {
      const who = JSON.stringify([sex, age, weight, goal, level, waist, mode, x.id]); assert.ok(Number.isFinite(x.kg) && Number.isFinite(x.fatPct), who); assert.ok(x.fatPct >= Math.min(FLOOR[sex], a.fatPct) - 1e-6, `too lean: ${who} ${x.fatPct}`);
      assert.ok(x.ffmi <= Math.max(LIMIT[sex], a.ffmi + 0.41) + 1e-6, `too big: ${who} ${x.ffmi}`); assert.ok(x.lean >= steps[i].lean - 1e-6, `lost muscle: ${who}`);
    });
    assert.ok(steps[3].lean - a.lean <= (sex === "male" ? 7 : 3.5), "a year's muscle stays in the natural range"); assert.ok(steps[1].kg >= a.kg * (1 - 0.007 * 12), "never faster than the plan");
    assert.ok(steps[4].fatPct >= FLOOR[sex] - 1e-6);
  }
  assert.equal(n, 12000);
});

test("the slider follows their own plan", () => {
  const at = (p) => path(p, plan(p)), by = (who) => at(PEOPLE.find((p) => p.who === who)), [now, w12, m6, y1, top] = by("Beginner woman leaning down");
  assert.ok(w12.kg < now.kg - 3 && w12.kg > now.kg - 7, `${w12.kg}`); assert.ok(y1.kg < m6.kg && y1.fatPct >= 24); assert.ok(top.lean > y1.lean);
  const s = by("Skinny beginner"); assert.ok(s[1].kg > s[0].kg && s[3].lean - s[0].lean > 3 && s[3].lean - s[0].lean < 7);
  const r = by("New lifter who wants shape"); assert.ok(Math.abs(r[1].kg - r[0].kg) < 0.1 && r[1].fatPct < r[0].fatPct, "recomp holds weight and swaps fat for muscle");
});

test("the waist falls about as fast as waists do", () => {
  for (const p of GROWN) { const s = path(p, plan(p)), a = s[0]; for (const x of s.slice(1, 4)) { const t = tapeThen(p, a, x), lost = a.kg - x.kg; if (lost > 4) { const each = (p.waist - t.waist) / lost; assert.ok(each > 0.6 && each < 1.7, `${p.who} ${x.id}: ${each.toFixed(2)} cm a kilo`); } assert.ok(t.waist > 55 && t.neck > 25, p.who); } }
  assert.deepEqual(tapeThen(person({ waist: undefined }), bodyNow(person({ waist: undefined })), {}), {});
});

test("the outline is where they started, once two weeks have passed and something has changed", () => {
  const day = "2027-03-20", m = (ago, weightKg, tapeCm) => ({ on: addDays(day, -ago), weightKg, tapeCm }), p = person({ weight: 78, waist: 84 });
  assert.equal(startOf(p, [], day), null); assert.equal(startOf(p, [m(10, 82, { waist: 88, neck: 39 })], day), null); assert.equal(startOf(p, [m(30, 78.2, { waist: 84.3, neck: 39 }), m(1, 78)], day), null);
  const s = startOf(p, [m(40, 85), m(30, 82, { waist: 88, neck: 39 }), m(1, 78, { waist: 84, neck: 39 })], day); assert.equal(s.on, addDays(day, -30)); assert.equal(s.kg, 82); assert.equal(s.tape.waist, 88); assert.ok(s.fatPct > bodyNow(p).fatPct);
  const bare = person({ weight: 78, waist: undefined, neck: undefined }), b = startOf(bare, [m(40, 85), m(1, 78)], day); assert.equal(b.kg, 85); assert.ok(b.fatPct > bodyNow(bare).fatPct);
});

// The real shapes, off the disk, with the pictures left out. Everything below is measured on the figure itself.
async function realKit() {
  globalThis.Image ||= class { decode() {} width = 1024; height = 4096; }; globalThis.document ||= { createElement: () => ({ getContext: () => ({ drawImage() {}, getImageData: () => ({ data: new Uint8Array(1024 * 4096 * 4) }) }) }) };
  globalThis.fetch = async (f) => { const name = f.replace("body/", ""), dir = name.startsWith("shape") ? "../body/" : "../../body/", b = await readFile(new URL(dir + name, import.meta.url)); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
  const mod = await import("../../js/figure3d.js"), body = await import("../js/body.js"); mod.Body3D.base = await mod.loadBody(await mod.fetchBody("body/")); return { body, K: await body.loadShapes(mod) };
}
test("the figure weighs and measures what they do, now and at every stop", async () => {
  const { body, K } = await realKit(), people = [...GROWN, person({ who: "no tape", waist: undefined, neck: undefined }), person({ who: "very heavy", weight: 150, waist: 140, neck: 47 }), person({ who: "tall and light", height: 196, weight: 68, waist: 76, neck: 36 }), person({ who: "small woman", sex: "female", height: 150, weight: 46, waist: 62, neck: 29, hips: 84 }), person({ who: "big woman", sex: "female", height: 168, weight: 125, waist: 124, neck: 41, hips: 138 })];
  for (const p of people) {
    const steps = path(p, plan(p)), tape = { waist: p.waist, hips: p.hips, neck: p.neck }; let keep = {};
    steps.forEach((x, i) => {
      const t = i ? tapeThen(p, steps[0], x) : tape, w = body.fit(K, p.sex, p.height, x, t, keep); if (!i) keep = w.tape; const who = `${p.who || "someone"} ${x.id}`;
      assert.ok(Math.abs(w.litres / w.wanted - 1) < 0.02, `${who}: ${w.litres.toFixed(1)} litres for ${w.wanted.toFixed(1)}`); for (const k of ["waist", "hips", "neck"]) if (t[k]) assert.ok(Math.abs(w.cm[k] - t[k]) < 2.5, `${who} ${k}: ${w.cm[k].toFixed(1)} for ${t[k].toFixed(1)}`);
    });
  }
});
test("arms, thighs and chest follow the tape too, and a reshaped body has no holes", async () => {
  const { body, K } = await realKit(), p = person({ weight: 84, waist: 84 }), w = body.fit(K, "male", 180, bodyNow(p), { waist: 84, chest: 110, arm: 40, thigh: 62 });
  for (const [k, v] of Object.entries({ waist: 84, chest: 110, arm: 40, thigh: 62 })) assert.ok(Math.abs(w.cm[k] - v) < 2, `${k} ${w.cm[k].toFixed(1)} for ${v}`);
  const X = body.shape(K, "male", w), N = body.normals(K, X.pos), at = new Map(); for (let i = 0; i < K.B.n; i++) { const k = K.id[i], a = at.get(k); if (a == null) at.set(k, i); else assert.ok(Math.hypot(...[0, 1, 2].map((c) => X.pos[i * 3 + c] - X.pos[a * 3 + c])) < 0.03, "a seam has opened"); }
  assert.ok(N.every(Number.isFinite) && X.bones.every((b) => b.h.every(Number.isFinite))); const mid = body.between(w, { ...w, m: w.m + 1, tape: {} }, 0.5); assert.ok(Math.abs(mid.m - w.m - 0.5) < 1e-9 && Math.abs(mid.tape.waist - (w.tape.waist + 1) / 2) < 1e-9);
});
