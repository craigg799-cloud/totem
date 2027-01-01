// The scanner's sums, on bodies made of points. No camera, no model and no pictures.
import test from "node:test";
import assert from "node:assert/strict";
import { band, mayHelp, MEASURES, moved, postureScore, problem, record, scanScore, settle, SOURCE, squats, take, upright } from "../js/engine/scan.js";
import { exercise } from "../js/data/exercises.js";
import { problems } from "../js/schema.js";
import "../js/schemas.js";

const rad = (d) => (d * Math.PI) / 180;
// Someone standing 2.5 m away, 600 px tall. Everything is in pixels, and y goes down.
function front({ shoulder = 0, hip = 0, roll = 0, knee = 1, squat = 0, jitter = 0, seen = 0.95, turn = 1 } = {}) {
  const p = Array.from({ length: 33 }, () => ({ x: 300, y: 300, seen })), j = () => (Math.random() - 0.5) * jitter, put = (i, x, y) => { p[i] = { x: x + j(), y: y + j(), seen }; }, drop = squat * 170, s = 70 * turn * Math.tan(rad(shoulder)), h = 45 * Math.tan(rad(hip));
  put(0, 300, 130 + drop); put(7, 315, 135 + drop); put(8, 285, 135 + drop); put(11, 300 + 70 * turn, 200 + drop - s); put(12, 300 - 70 * turn, 200 + drop + s); put(23, 345, 380 + drop - h); put(24, 255, 380 + drop + h); put(27, 350, 700); put(28, 250, 700); put(25, 300 + 50 * knee, 540); put(26, 300 - 50 * knee, 540);
  const f = { points: p, roll: 0 }; if (!roll) return f; const t = upright({ ...f, roll: -roll }); return { points: t.points, roll };                  // the same person, seen by a phone that leans
}
function side({ head = 0, rounded = 0, way = 1, jitter = 0 } = {}) {
  const p = Array.from({ length: 33 }, () => ({ x: 300, y: 300, seen: 0.3 })), j = () => (Math.random() - 0.5) * jitter, put = (i, x, y, seen = 0.95) => { p[i] = { x: x + j(), y: y + j(), seen }; }, ear = { x: 300, y: 130 }, hip = { x: 300, y: 380 };
  const sh = { x: 300 + way * rounded * 1.8, y: 200 }; if (!rounded) { ear.x = sh.x + way * 70 * Math.tan(rad(head)); } put(23, hip.x, hip.y); put(24, hip.x + 4, hip.y, 0.5); put(11, sh.x, sh.y); put(12, sh.x + 4, sh.y, 0.5); put(7, ear.x, ear.y); put(8, ear.x + 2, ear.y, 0.4); put(0, ear.x + way * 30, ear.y + 5); return { points: p, roll: 0 };
}
const many = (fn, o, n = 50) => Array.from({ length: n }, () => fn(o)), close = (a, b, by, why) => assert.ok(Math.abs(a - b) <= by, `${why || ""} ${a} should be about ${b}`);

test("a lean is measured, whichever way, and the phone's own lean is taken out", () => {
  for (const d of [-9, -4, 0, 5, 12]) { close(take(many(front, { shoulder: d, jitter: 3 }), "front").shoulderTiltDeg, d, 0.8, "shoulders"); close(take(many(front, { hip: d, jitter: 3 }), "front").hipTiltDeg, d, 1.2, "hips"); }
  for (const roll of [-5, 2, 6]) { const t = take(many(front, { shoulder: 4, roll, jitter: 2 }), "front"); close(t.shoulderTiltDeg, 4, 0.9, `phone leaning ${roll}`); close(t.hipTiltDeg, 0, 0.9, `phone leaning ${roll}`); }
});

test("from the side: head and shoulders, facing either way", () => {
  for (const way of [1, -1]) { for (const d of [0, 8, 22]) close(take(many(side, { head: d, way, jitter: 2 }), "side").headForwardDeg, d, 1, `head, facing ${way}`); close(take(many(side, { rounded: 8, way, jitter: 2 }), "side").shouldersForwardPct, 8, 1, `shoulders, facing ${way}`); }
});

test("knees are read at the bottom of each squat", () => {
  const go = (knee, reps = 5) => Array.from({ length: reps * 20 + 5 }, (_, i) => front({ squat: Math.max(0, Math.sin((i / 20) * 2 * Math.PI - Math.PI / 2)), knee: 1 - (1 - knee) * Math.max(0, Math.sin((i / 20) * 2 * Math.PI - Math.PI / 2)), jitter: 1.5 })); close(squats(go(1.05)).kneeGapRatio, 1.05, 0.04); close(squats(go(0.75)).kneeGapRatio, 0.75, 0.05); assert.equal(squats(go(0.9)).reps, 5); assert.equal(squats(go(0.9, 2)), null, "two isn't enough to go on"); assert.equal(squats(many(front, {}, 60)), null, "standing still isn't a squat");
});

test("it asks for one thing at a time, and won't measure what it can't see", () => {
  assert.equal(problem(null, "front"), "nobody"); assert.equal(problem(front({ seen: 0.3 }), "front"), "hidden"); assert.equal(problem(front({ turn: 0.4 }), "front"), "turn"); assert.equal(problem(front(), "side"), "turn"); assert.equal(problem(front(), "front"), ""); assert.equal(problem(side(), "side"), ""); assert.equal(problem(front({ squat: 0.1 }), "front", front()), "still"); assert.equal(take(many(front, {}, 20), "front"), null, "too few good frames");
});

test("three takes that agree make a number, and three that don't make none", () => {
  const t = (...l) => l.map((shoulderTiltDeg) => ({ shoulderTiltDeg })); assert.deepEqual(settle(t(5, 6.2, 5.4), "shoulderTiltDeg"), { value: 5.4, spread: 1.2, trust: "fair" }); assert.equal(settle(t(2, 6, 4), "shoulderTiltDeg"), null); assert.equal(settle(t(5, 5), "shoulderTiltDeg"), null, "two takes aren't three");
  const r = record({ front: [0, 1, 2].map(() => take(many(front, { shoulder: 5, jitter: 2 }), "front")), side: [0, 1, 2].map(() => take(many(side, { head: 14, jitter: 2 }), "side")) }, { on: "2027-01-04", engine: "blazepose-full" }); assert.deepEqual(problems("totem:scan", r), []); assert.deepEqual(Object.keys(r.measures).sort(), ["headForwardDeg", "hipTiltDeg", "shoulderTiltDeg", "shouldersForwardPct"]); assert.ok(JSON.stringify(r).length < 600, "numbers only"); assert.equal(record({}, { on: "2027-01-04", engine: "x" }), null);
});

test("small leans are level, and a wobble is never called a change", () => {
  assert.equal(band("shoulderTiltDeg", -3.9), "line"); assert.equal(band("shoulderTiltDeg", -6), "slight"); assert.equal(band("hipTiltDeg", 9), "work"); assert.equal(band("headForwardDeg", -12), "line", "leaning back isn't head forward"); assert.equal(band("kneeGapRatio", 1.1), "line"); assert.equal(band("kneeGapRatio", 0.9), "slight"); assert.equal(band("kneeGapRatio", 0.7), "work");
  const v = (value, spread = 1) => ({ value, spread }); assert.equal(moved("shoulderTiltDeg", v(8), v(6)), "same"); assert.equal(moved("shoulderTiltDeg", v(8), v(4)), "closer"); assert.equal(moved("shoulderTiltDeg", v(8, 2.5), v(4)), "same", "their own takes wobble more than that"); assert.equal(moved("shoulderTiltDeg", v(-3), v(7)), "further"); assert.equal(moved("kneeGapRatio", v(0.8, 0.02), v(0.95, 0.02)), "closer"); assert.equal(moved("hipTiltDeg", null, v(3)), null);
});

test("the posture score is half camera, half tests, or whichever there is", () => {
  const scan = { measures: Object.fromEntries([["shoulderTiltDeg", 2], ["hipTiltDeg", 6], ["headForwardDeg", 22], ["kneeGapRatio", 1]].map(([k, value]) => [k, { value, spread: 1, trust: "fair" }])) }; assert.equal(scanScore(scan), 78); assert.equal(postureScore(scan, [2, 2, 2, 2]), 72); assert.equal(postureScore(null, [3, 3, 3, 3]), 100); assert.equal(postureScore(scan, []), 78); assert.equal(postureScore(null, [1]), null); assert.equal(SOURCE.checkedBy, ""); for (const m of Object.values(MEASURES)) assert.ok(!/bad|wrong|poor|deform|scolio|kypho/i.test(m.name));
});

test("moves that may help: three at most, the furthest off first, and only ones they can do", () => {
  const scan = { measures: Object.fromEntries([["shoulderTiltDeg", 5], ["hipTiltDeg", 1], ["headForwardDeg", 24], ["kneeGapRatio", 0.7]].map(([k, value]) => [k, { value, spread: 1, trust: "fair" }])) }, all = mayHelp(scan, () => true); assert.equal(all.length, 3); assert.ok(["headForwardDeg", "kneeGapRatio"].includes(all[0].for)); assert.ok(!all.some((h) => h.for === "hipTiltDeg")); assert.equal(new Set(all.map((h) => h.id)).size, 3); for (const h of all) assert.ok(exercise(h.id), h.id);
  assert.ok(!mayHelp(scan, (id) => id !== "goblet-squat").some((h) => h.id === "goblet-squat")); assert.deepEqual(mayHelp({ measures: {} }, () => true), []); assert.deepEqual(mayHelp(null, () => true), []);
});
