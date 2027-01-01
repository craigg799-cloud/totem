// What a feedback message says about a phone: enough to find a bug, not enough to find a person.
import test from "node:test";
import assert from "node:assert/strict";
globalThis.document ||= { addEventListener() {}, querySelector() {}, createElement: () => ({}) }; globalThis.addEventListener ||= () => {};
const { phoneName } = await import("../js/screens/feedback.js");
test("phones are named in a few plain words", () => {
  assert.equal(phoneName("Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36"), "Android 15, Chrome 141"); assert.equal(phoneName("Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36"), "Android 14, Samsung Internet 28");
  assert.equal(phoneName("Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1"), "iPhone iOS 18, Safari 18"); assert.equal(phoneName(""), "Other");
  assert.ok(!/Pixel|SM-S/.test(phoneName("Mozilla/5.0 (Linux; Android 15; Pixel 8) Chrome/141.0.0.0")), "no model names");
});
