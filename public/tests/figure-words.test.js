import test from "node:test";
import assert from "node:assert/strict";
import { nameOrBlank } from "./helpers.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHEER, DOUBTS, GETS, INVITE, ROOM, SLOW, SOURCE } from "../js/data/figure-words.js";
import { LIMIT, path as ahead, SLOWLY, STOPS } from "../js/engine/physique.js";
import { grown, proof } from "../js/engine/proof.js";
import { PEOPLE } from "./people.js";

test("the words are short, true and kind, and promise nobody a body", () => {
  assert.ok(nameOrBlank(SOURCE)); assert.equal(CHEER.length, STOPS.length); for (const l of [...INVITE, ...CHEER, SLOW, ...DOUBTS, ROOM, ...Object.values(GETS).flat()]) { assert.ok(l.length <= 130, l); assert.ok(!/\b(ugly|lazy|excuse|failure|shame|guilt|ideal|perfect body|beach|flab|skinny|transform|guarantee|promise|cure|deserve|no pain)\b/i.test(l), l); }
});

test("muscle that comes slowly still comes, and every other limit stays where it was", () => {
  for (const p of PEOPLE.filter((x) => x.age >= 18)) for (const [mode, rate] of [["deficit", 0.6], ["surplus", 0.3], ["hold", 0]]) { const a = ahead(p, { mode, rate }), b = ahead(p, { mode, rate, slow: true }); for (let i = 1; i < 4; i++) { const x = a[i].lean - a[0].lean, y = b[i].lean - b[0].lean; assert.ok(y >= 0 && y <= x + 0.3, `${p.who} ${mode} ${i}: ${x.toFixed(2)} ${y.toFixed(2)}`); assert.ok(b[i].ffmi <= Math.max(LIMIT[p.sex], b[0].ffmi) + 0.5); } } assert.equal(SLOWLY, 0.7);
});

const day = (on, ...sets) => ({ on, sets: sets.map(([exerciseId, kg, reps, more]) => ({ exerciseId, kind: "work", kg, reps, clean: true, ...more })) });
test("proof is only ever something they really did", () => {
  assert.deepEqual(proof({ sessions: [] }), []); const one = [day("2027-01-04", ["goblet-squat", 10, 8])]; assert.deepEqual(proof({ sessions: one }).map((x) => x.id), ["sessions"]);
  const more = [...one, day("2027-02-01", ["goblet-squat", 16, 8], ["push-up", undefined, 12]), day("2027-02-03", ["push-up", undefined, 12.5])]; assert.deepEqual([grown(more).ex.id, grown(more).from, grown(more).to], ["goblet-squat", 10, 16]); assert.equal(grown([...one, day("2027-02-01", ["goblet-squat", 10.5, 8])]), null, "a hair more isn't news"); assert.equal(grown([...one, day("2027-02-01", ["goblet-squat", 16, 8, { clean: false }])]), null, "nor is one that wasn't clean");
  const o = { sessions: more, kept: 4, start: { tape: { waist: 92 } }, waist: 88 }; assert.deepEqual(proof({ ...o, mode: "deficit" }).map((x) => x.id), ["sessions", "lift", "weeks", "waist"]); assert.ok(!proof({ ...o, mode: "surplus" }).some((x) => x.id === "waist")); assert.ok(!proof({ ...o, waist: 95, mode: "hold" }).some((x) => x.id === "waist"), "never bad news");
});

// The potential figure and health wins live on Progress and in Settings, and nowhere near a workout.
const JS = fileURLToPath(new URL("../js", import.meta.url)), reach = (f, seen = new Set()) => { const p = path.join(JS, f); if (seen.has(f) || !fs.existsSync(p)) return seen; seen.add(f); for (const m of fs.readFileSync(p, "utf8").matchAll(/(?:from|import)\s*\(?\s*"(\.[^"]+)"/g)) reach(path.relative(JS, path.join(path.dirname(p), m[1])), seen); return seen; };
test("no workout screen, and nothing that plans a workout, can reach them", () => {
  const apart = /potential|physique|figure-words|proof|health/; for (const f of ["screens/session.js", "screens/today.js", "screens/train.js", "screens/days.js", "screens/programmes.js", "screens/skills.js", "screens/mobility.js", "engine/today.js", "engine/week.js", "engine/programmes.js", "engine/progress.js", "onboarding.js", "state.js"]) { const s = [...reach(f)]; assert.ok(s.length > 3, f); assert.deepEqual(s.filter((x) => apart.test(x)), [], f); }
});
