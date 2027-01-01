// How far the phone leans, on the two kinds of phone, which report it opposite ways round.
import test from "node:test";
import assert from "node:assert/strict";
import { leanOf } from "../js/scan/level.js";
import { take, upright } from "../js/engine/scan.js";
import { front, leaning, side } from "./bodies.js";

const rad = (d) => (d * Math.PI) / 180, close = (a, b, by, why) => assert.ok(Math.abs(a - b) <= by, `${why} ${a} should be about ${b}`);
// What the sensor says when a phone standing up is turned clockwise by lean, as you look at the screen, and tipped back by tip. Android points up, iPhones point down.
const android = (lean, tip = 0) => ({ x: -9.81 * Math.sin(rad(lean)) * Math.cos(rad(tip)), y: 9.81 * Math.cos(rad(lean)) * Math.cos(rad(tip)), z: 9.81 * Math.sin(rad(tip)) }), iphone = (lean, tip) => { const a = android(lean, tip); return { x: -a.x, y: -a.y, z: -a.z }; };
test("the same lean reads the same on either kind of phone", () => { for (const lean of [-20, -4, 0, 3, 15]) for (const tip of [0, 8, -12]) for (const phone of [android, iphone]) { const r = leanOf(phone(lean, tip)); close(r.lean, lean, 0.01, phone.name); close(r.tip, Math.abs(tip), 0.01, "tip"); assert.equal(r.flat, false); } });
test("a phone on its side or flat on the floor is noticed", () => { for (const phone of [android, iphone]) { assert.ok(leanOf(phone(85)).flat); assert.ok(leanOf(phone(0, 80)).flat); } });
// A phone turned clockwise, as you look at its screen, has a front camera that sees the world turned clockwise too: it looks the other way, and its picture isn't mirrored.
test("someone level in front of a leaning phone still reads as level", () => { for (const lean of [-6, 3, 9]) { const seen = Array.from({ length: 50 }, () => leaning(front({ jitter: 1 }), leanOf(android(lean)).lean)); close(take(seen, "front").shoulderTiltDeg, 0, 0.5, `phone at ${lean}`); const s = Array.from({ length: 50 }, () => leaning(side({ head: 12, jitter: 1 }), leanOf(iphone(lean)).lean)); close(take(s, "side").headForwardDeg, 12, 0.8, `side, phone at ${lean}`); } assert.equal(upright(front()).roll, 0); });
