// The queue and the checks, without a browser. tests/browser/log.cjs tests the real database.
import test from "node:test";
import assert from "node:assert/strict";
import { phone } from "./helpers.js";
import { all, drop, get, openLog, put, waiting, STORES } from "../js/log.js";
import { SCHEMAS } from "../js/schemas.js";

export const session = (on, n = 1, sets = 3) => ({ id: `${on}-${n}`, version: 1, source: { kind: "user" }, on, programmeId: "foundations", sessionKey: "a",
  sets: Array.from({ length: sets }, (_, i) => ({ exerciseId: "goblet-squat", kind: "work", kg: 14, reps: 8, rir: 2, feel: "spot", at: i })) });

test("every store has a schema", () => { for (const s of Object.values(STORES)) assert.ok(SCHEMAS[s], s); });

test("records come back in date order, whatever order they went in", async () => {
  phone(); await openLog();
  for (const d of ["2027-01-08", "2027-01-04", "2027-01-06"]) assert.ok(put("sessions", session(d)).ok);
  assert.deepEqual(all("sessions").map((s) => s.on), ["2027-01-04", "2027-01-06", "2027-01-08"]);
  drop("sessions", "2027-01-06-1"); assert.equal(get("sessions", "2027-01-06-1"), null); assert.equal(all("sessions").length, 2);
});

test("a bad record is refused and nothing is saved", async () => {
  phone(); await openLog();
  const r = put("sessions", { ...session("2027-01-04"), on: "4 January" });
  assert.equal(r.ok, false); assert.match(r.problems[0].message, /isn't written the way/); assert.equal(all("sessions").length, 0);
  assert.equal(put("measurements", { id: "2027-01-04", version: 1, source: { kind: "user" }, on: "2027-01-04", weightKg: 7 }).problems[0].message, "Weight should be 30 or more.");
  assert.throws(() => put("photos", {}), /No store/);
});

test("with no database the log still survives closing the app", async () => {
  const m = phone(); assert.equal((await openLog()).where, "queue");
  put("sessions", session("2027-01-04")); put("measurements", { id: "2027-01-04", version: 1, source: { kind: "user" }, on: "2027-01-04", weightKg: 78 });
  assert.equal(waiting(), 2); assert.ok(m.has("tp.queue"));
  await openLog();                                                                          // the app opens again
  assert.equal(all("sessions").length, 1); assert.equal(get("measurements", "2027-01-04").weightKg, 78);
});

test("changing a record you were given doesn't change the log", async () => {
  phone(); await openLog(); const s = session("2027-01-04"); put("sessions", s); s.sets.push({ broken: true });
  assert.equal(get("sessions", s.id).sets.length, 3);
});

test("a scan can hold numbers and nothing else", async () => {
  phone(); await openLog();
  const scan = { id: "2027-01-04", version: 1, source: { kind: "scan" }, on: "2027-01-04", engine: "blazepose-full", takes: 3, measures: { shoulderTiltDeg: { value: 1.2, spread: 0.6, trust: "good" } } };
  assert.ok(put("scans", scan).ok);
  for (const extra of [{ image: "data:image/png;base64,AAAA" }, { measures: { shoulderTiltDeg: { value: 1.2, spread: 0.6, trust: "good", frame: "AAAA" } } }, { measures: { photo: { value: 1, spread: 0, trust: "low" } } }])
    assert.equal(put("scans", { ...scan, id: "x", ...extra }).ok, false, JSON.stringify(extra));
});
