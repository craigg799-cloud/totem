// The posture scan's engine: exactly the files Google published, and nothing in them that reports back.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { PACK } from "../js/scan/pack.js";

const at = (f) => new URL(`../scan/${f}`, import.meta.url), plan = JSON.parse(readFileSync(at("files.json"), "utf8"));
test("each file is the one Google published, by size and fingerprint", () => {
  assert.ok(plan.files[plan.model], "the model is on the list"); assert.ok(plan.from.every((a) => a.startsWith("https://") && a.endsWith(`/${plan.model}`)));
  for (const [f, [size, sha]] of Object.entries(plan.files)) {
    if (f === plan.model && !existsSync(at(f))) continue;                       // it's added by tools/get_scan_model.py
    const data = readFileSync(at(f)); assert.equal(data.length, size, f); assert.equal(createHash("sha256").update(data).digest("hex"), sha, f);
  }
  const extra = readdirSync(at("")).filter((f) => !plan.files[f] && !["README.md", "files.json", "LICENSE.txt", "THIRD-PARTY.txt"].includes(f)); assert.deepEqual(extra, [], "nothing else lives in this folder");
  assert.match(readFileSync(at("LICENSE.txt"), "utf8"), /Apache License\s+Version 2\.0/);
});
test("nothing in the engine reports back to anyone", () => {
  for (const f of ["vision_bundle.js", "vision_wasm_internal.js", "vision_wasm_internal.wasm"]) { const text = readFileSync(at(f), "latin1"); for (const word of ["v1/log", "x-goog-api-key", "odml.pa", "clearcut", "google-analytics", "sendBeacon", "play.google"]) assert.ok(!text.toLowerCase().includes(word.toLowerCase()), `${f} mentions ${word}`); }
  assert.ok(!/https?:\/\//.test(readFileSync(at("vision_bundle.js"), "utf8")), "the part the app calls has no web address in it at all");
});
test("the code in git has no scanner switched on: only a build with every file in place turns it on", () => { assert.equal(PACK, null); });
