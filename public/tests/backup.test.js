import test from "node:test";
import assert from "node:assert/strict";
import { phone } from "./helpers.js";
import { all, openLog, put } from "../js/log.js";
import { getProfile, saveProfile } from "../js/profile.js";
import { backupName, daysSinceBackup, makeBackup, noteBackup, readBackup, restoreBackup, undoInfo, undoRestore } from "../js/backup.js";
import { newAddress } from "../js/address.js";
import { SETTINGS } from "../js/settings.js";

const session = (on, sets = 3) => ({ id: on, version: 1, source: { kind: "user" }, on, programmeId: "foundations", sessionKey: "a", sets: Array.from({ length: sets }, () => ({ exerciseId: "goblet-squat", kind: "work", kg: 14, reps: 8 })) });
const fill = async () => { const m = phone(); await openLog(); saveProfile({ heightCm: 165, sex: "female" }); for (const d of ["2027-01-04", "2027-01-06", "2027-01-08"]) put("sessions", session(d)); return m; };

test("a backup goes to a new phone whole", async () => {
  await fill(); const text = JSON.stringify(makeBackup()), made = readBackup(text);
  assert.deepEqual([made.ok, made.counts.sessions, made.counts.sets, made.leftOut], [true, 3, 9, 0]);
  phone(); await openLog(); assert.equal(all("sessions").length, 0);
  assert.ok((await restoreBackup(made)).ok);
  assert.equal(all("sessions").length, 3); assert.equal(getProfile().heightCm, 165);
  await openLog(); assert.equal(all("sessions").length, 3);                                 // and it's still there next time
});

test("restoring can be undone, and the undo can be undone", async () => {
  const old = (await fill(), readBackup(JSON.stringify(makeBackup())));
  put("sessions", session("2027-01-11")); saveProfile({ heightCm: 166 });
  await restoreBackup(old); assert.deepEqual([all("sessions").length, getProfile().heightCm], [3, 165]);
  assert.equal((await undoInfo()).counts.sessions, 4);
  await undoRestore(); assert.deepEqual([all("sessions").length, getProfile().heightCm], [4, 166]);
  await undoRestore(); assert.deepEqual([all("sessions").length, getProfile().heightCm], [3, 165]);
});

test("a restore leaves saved things the file doesn't know about alone", async () => {
  const m = await fill(), file = makeBackup(); delete file.keys.profile; m.set("tp.newer", "from a later version");
  await restoreBackup(readBackup(JSON.stringify(file)));
  assert.equal(m.get("tp.newer"), "from a later version"); assert.equal(getProfile().heightCm, 165);
});

test("the wrong file is refused and nothing changes", async () => {
  await fill();
  for (const [text, words] of [["hello", /isn't a TOTEM backup/], ["[]", /isn't a TOTEM backup/], ['{"a":1}', /isn't a TOTEM backup/], ['{"app":"TOTEM","backupVersion":1,"data":{"sessions":[]}}', /a different app/],
    ['{"app":"tp","backupVersion":99,"records":{"sessions":[]}}', /newer TOTEM/], ['{"app":"tp","backupVersion":1}', /damaged/]]) { const r = readBackup(text); assert.equal(r.ok, false); assert.match(r.error, words); }
  assert.equal(all("sessions").length, 3);
});

test("a damaged record is left out and counted, and the rest comes back", async () => {
  await fill(); const file = makeBackup(); file.records.sessions[1].on = "Wednesday";
  const r = readBackup(JSON.stringify(file)); assert.deepEqual([r.ok, r.counts.sessions, r.leftOut], [true, 2, 1]);
});

test("the file holds no pictures and none of this phone's housekeeping", async () => {
  await fill(); noteBackup(); const text = JSON.stringify(makeBackup());
  assert.ok(!/data:image|base64/.test(text)); assert.ok(!Object.keys(makeBackup().keys).some((k) => ["queue", "backup", "testers"].includes(k)));
  assert.equal(daysSinceBackup(), 0); assert.match(backupName(new Date(2027, 0, 4)), /^totem-backup-2027-01-04$/);
});

test("people on an old address are told, and nobody else is", () => {
  const home = "https://totem-app.pages.dev/";
  assert.equal(newAddress("https://totem-app.pages.dev", home), null); assert.equal(newAddress("http://localhost:8770", home), null); assert.equal(newAddress("https://a1b2c3.totem-app.pages.dev", home), null);
  assert.equal(newAddress("https://old-place.netlify.app", home), home); assert.equal(newAddress("https://anything.example", ""), null);
  // typed without the slash at the end, and on Netlify, which names its test copies differently
  const netlify = "https://totem-app.netlify.app";
  assert.equal(newAddress("https://totem-app.netlify.app", netlify), null); assert.equal(newAddress("https://deploy-preview-7--totem-app.netlify.app", netlify), null); assert.equal(newAddress("https://old-place.pages.dev", netlify), netlify + "/"); assert.equal(newAddress("https://not-totem-app.netlify.app", netlify), netlify + "/");
});

test("the address in the settings is the one the app expects to be at", () => {
  assert.match(SETTINGS.address, /^https:\/\/[a-z0-9.-]+\/?$/); assert.equal(newAddress(new URL(SETTINGS.address).origin), null);
});
