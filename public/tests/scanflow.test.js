// The posture scan from start to finish, with made-up people in front of it.
import test from "node:test";
import assert from "node:assert/strict";
import { ASK, begin, COUNT, feed, place, skip, STEPS, takeNo, view } from "../js/engine/scanflow.js";
import { LIMITS, record } from "../js/engine/scan.js";
import { front, side } from "./bodies.js";

const SIZE = { w: 600, h: 800 }, shift = (f, x) => ({ ...f, points: f.points.map((p) => ({ ...p, x: p.x + x })) }), scale = (f, k) => ({ ...f, points: f.points.map((p) => ({ ...p, x: 300 + (p.x - 300) * k, y: 400 + (p.y - 400) * k })) });
// Someone who does as they're asked, half a second later. like: how they stand.
function person(like = {}) {
  let doing = "out", next = null, squatting = 0; const wants = { nobody: "front", front: "front", side: "side", hold: "", away: "out", squat: "squat", up: "", done: "" };
  return (s, t) => { const w = s.ask === "nobody" && view(s) === "side" ? "side" : wants[s.ask]; if (w && w !== doing && (!next || next.w !== w)) next = { w, t: t + 500 }; if (next && t >= next.t) { doing = next.w; squatting = t; next = null; }
    return doing === "out" ? null : doing === "side" ? side({ jitter: 1.5, ...like.side }) : doing === "squat" ? (() => { const down = Math.max(0, Math.sin(((t - squatting) / 3000) * 2 * Math.PI - Math.PI / 2)); return front({ jitter: 1.5, squat: down, knee: 1 - (1 - (like.knee ?? 1.05)) * down }); })() : front({ jitter: 1.5, ...like.front }); };
}
function run(s, who, { fps = 10, max = 300, until = () => false } = {}) { const said = []; let t = 0; for (; t < max * 1000 && s.phase !== "done" && !until(); t += 1000 / fps) { feed(s, who(s, t), t, SIZE); if (s.say) said.push([Math.round(t / 100) / 10, s.say]); } return { said, seconds: t / 1000 }; }

test("someone who follows along is done in about two minutes, with three takes of each view and five squats", () => {
  const s = begin(), { said, seconds } = run(s, person({ front: { shoulder: 7 }, side: { head: 14 }, knee: 0.8 })); assert.equal(s.phase, "done"); assert.ok(seconds > 30 && seconds < 130, `${seconds} seconds`); assert.deepEqual([s.takes.front.length, s.takes.side.length, s.takes.squat.length], [3, 3, 1]);
  const r = record(s.takes, { on: "2027-01-09", engine: "made-up" }).measures; assert.ok(Math.abs(r.shoulderTiltDeg.value - 7) < 1, JSON.stringify(r)); assert.ok(Math.abs(r.headForwardDeg.value - 14) < 1.5); assert.ok(Math.abs(r.kneeGapRatio.value - 0.8) < 0.06); assert.equal(said.at(-1)[1], ASK.done);
  assert.deepEqual(said.map((x) => x[1]).filter((x) => COUNT.includes(x)), COUNT.slice(1, 5), "it counts the squats, and the fifth ends it"); assert.equal(said.filter((x) => x[1] === ASK.away).length, 4, "they step out between takes, not between views");
});
test("a slow phone takes longer and still gets there, and a quick one never rushes a take", () => {
  const slow = begin(["front"]), quick = begin(["front"]); const a = run(slow, person(), { fps: 4 }), b = run(quick, person(), { fps: 30 }); assert.equal(slow.phase, "done"); assert.ok(a.seconds > 3 * 10, `${a.seconds}`); assert.equal(quick.phase, "done"); assert.ok(b.seconds > 3 * 3, `${b.seconds}`);
});
test("three takes are three separate stands: staying put doesn't count", () => {
  const s = begin(["front"]), { said } = run(s, (s, t) => (t < 500 ? null : front({ jitter: 1 })), { max: 60 }); assert.equal(s.takes.front.length, 1); assert.equal(s.ask, "away"); assert.ok(said.filter((x) => x[1] === ASK.away).length >= 5, "it says so again now and then"); assert.ok(s.trouble, "and offers a way past it");
});
test("it asks for what's needed, one thing at a time", () => {
  const p = (f, v = "front") => place(f, v, SIZE); assert.equal(p(null), "nobody"); assert.equal(p(front()), ""); assert.equal(p(side(), "side"), ""); assert.equal(p(front(), "side"), "side"); assert.equal(p(front({ turn: 0.4 })), "front"); assert.equal(p(front({ turn: 0.4 }), "squat"), "front"); assert.equal(p(scale(front(), 1.3)), "back"); assert.equal(p(scale(front(), 0.5)), "closer"); assert.equal(p(shift(front(), 160)), "middle"); assert.equal(p(shift(front(), -160)), "middle"); assert.equal(p(front({ seen: 0.3 })), "back"); assert.equal(p(side()), "front", "side-on is a turn to make, not bad light"); assert.equal(p(side(), "squat"), "front");
  const dim = front(); for (const i of [11, 23]) dim.points[i].seen = 0.3; assert.equal(p(dim), "hidden"); for (const k of ["nobody", "back", "closer", "middle", "hidden", "still", "front", "side", "hold", "away", "squat", "up", "done"]) assert.ok(ASK[k].length < 50, k);
});
test("moving spoils a take, and a flicker doesn't", () => {
  const s = begin(["front"]); let t = 0; const go = (f, n) => { for (let i = 0; i < n; i++) { feed(s, f(i), t, SIZE); t += 100; } }; go(() => front({ jitter: 1 }), 20); assert.equal(s.phase, "hold"); const had = s.frames.length; assert.ok(had > 5); go(() => null, 2); assert.equal(s.frames.length, had, "two missed frames are nothing"); go((i) => shift(front(), (i % 2) * 30), 14); assert.equal(s.phase, "find", "but fidgeting for a second starts it again"); assert.equal(s.takes.front.length, 0);
});
test("parts can be skipped, and what was done still counts", () => {
  const s = begin(); run(s, person(), { until: () => view(s) === "side" }); skip(s, 1e5); assert.equal(view(s), "squat"); skip(s, 1e5); assert.equal(s.phase, "done"); const r = record(s.takes, { on: "2027-01-09", engine: "made-up" }); assert.ok(r.measures.shoulderTiltDeg && !r.measures.headForwardDeg && !r.measures.kneeGapRatio); const none = begin(); for (const _ of STEPS) skip(none, 0); assert.equal(record(none.takes, { on: "2027-01-09", engine: "made-up" }), null, "nothing done, nothing kept");
});
test("the words on screen match where they are", () => { const s = begin(); assert.equal(takeNo(s), 1); s.takes.front.push({}); assert.equal(takeNo(s), 2); s.i = 2; assert.equal(takeNo(s), 1); assert.ok(LIMITS.takes === 3); });
