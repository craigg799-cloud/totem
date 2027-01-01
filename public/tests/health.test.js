import test from "node:test";
import assert from "node:assert/strict";
import { nameOrBlank } from "./helpers.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { addDays } from "../js/dates.js";
import { pressure, pressureFlag, pulseFlag, series, shift, summary, wins } from "../js/engine/health.js";
import * as W from "../js/data/health-words.js";

const D0 = "2027-01-04", day = (n, o) => ({ id: addDays(D0, n), on: addDays(D0, n), ...o }), me = { age: 50, flags: [], height: 180 };
test("one reading means little: it takes three at each end and three weeks between", () => {
  const few = [day(0, { bpm: 70 }), day(30, { bpm: 60 })]; assert.equal(shift(series(few, "bpm")), null); const six = [0, 1, 2, 28, 29, 30].map((n, i) => day(n, { bpm: i < 3 ? 70 : 64 })); assert.equal(shift(series(six, "bpm")).by, -6); assert.equal(shift(series(six.slice(0, 5).concat(day(19, { bpm: 60 })).filter((d) => d.on <= addDays(D0, 19)), "bpm")), null);
  const p = pressure([day(0, { bp: [{ sys: 150, dia: 95 }] }), day(20, { bp: [{ sys: 130, dia: 84 }, { sys: 134, dia: 80 }] }), day(24, { bp: [{ sys: 126, dia: 82 }] })]); assert.deepEqual([p.sys, p.dia, p.n], [130, 82, 3], "the last seven days with readings in them, averaged");
});

test("who to show, and when", () => {
  const f = (sys, dia, o = {}, avg = true) => pressureFlag({ sys, dia }, { ...me, ...o }, avg); assert.equal(f(180, 90, {}, false), "veryHigh"); assert.equal(f(150, 120, {}, false), "veryHigh"); assert.equal(f(150, 95, {}, false), null, "one high reading isn't news"); assert.equal(f(135, 80), "high"); assert.equal(f(130, 85), "high"); assert.equal(f(134, 84), null);
  assert.equal(f(142, 82, { age: 82 }), null); assert.equal(f(146, 82, { age: 82 }), "high"); assert.equal(f(88, 64), "low"); assert.equal(f(142, 85, { flags: ["pregnant"] }, false), "pregnant"); assert.equal(f(142, 88, { age: 17 }), null, "adult lines aren't for teenagers"); assert.equal(f(182, 88, { age: 17 }), "veryHigh");
  assert.equal(pulseFlag([{ y: 130 }]), "pulse"); assert.equal(pulseFlag([{ y: 38 }]), "pulse"); assert.equal(pulseFlag([{ y: 48 }]), null); assert.equal(pulseFlag([104, 106, 103].map((y) => ({ y }))), "fast"); assert.equal(pulseFlag([]), null);
  for (const id of ["veryHigh", "pregnant", "pulse"]) assert.ok(/999|straight away/.test(W.FLAGS[id].now) && W.FLAGS[id].call.length, id); for (const id of ["high", "low", "fast", "slow"]) assert.ok(W.FLAGS[id].calm && /GP/.test(W.FLAGS[id].say), id);
});

test("a win is real, and never for losing something nobody needs to lose", () => {
  const good = [0, 1, 2, 28, 29, 30].map((n, i) => day(n, { bpm: i < 3 ? 72 : 64, bp: [{ sys: i < 3 ? 146 : 130, dia: i < 3 ? 92 : 82 }] })), waist = { was: 104, now: 99, from: D0 }, ids = (o) => wins({ days: good, waist, person: me, mode: "deficit", ...o }).map((w) => w.id);
  assert.deepEqual(ids({}), ["waist", "bpm", "bp"]); assert.ok(!ids({ mode: "surplus" }).includes("waist")); assert.ok(!ids({ hide: true }).includes("waist")); assert.ok(!ids({ person: { ...me, flags: ["pregnant"] } }).includes("waist")); assert.deepEqual(wins({ days: [], person: me }), []);
  const fine = [0, 1, 2, 28, 29, 30].map((n, i) => day(n, { bp: [{ sys: i < 3 ? 124 : 112, dia: 76 }] })); assert.deepEqual(wins({ days: fine, person: me }), [], "ordinary blood pressure going down isn't a prize"); const still = [0, 1, 2, 28, 29, 30].map((n, i) => day(n, { bp: [{ sys: i < 3 ? 160 : 145, dia: 90 }] })); assert.deepEqual(wins({ days: still, person: me }), [], "still high isn't a win yet");
});

test("the page for a GP is facts, and leaves out what someone hides", () => {
  const o = { days: [day(0, { bpm: 70, sleepHours: 6, bp: [{ sys: 146, dia: 92 }] }), day(30, { bpm: 62, sleepHours: 7, bp: [{ sys: 131, dia: 83 }] })], measurements: [day(0, { weightKg: 95, tapeCm: { waist: 104 } }), day(30, { weightKg: 90, tapeCm: { waist: 98 } })], sessions: [0, 2, 4, 7, 9, 11].map((n) => day(n)), person: me, goal: { mode: "deficit", targets: { kcal: 1920 } }, supplements: ["Creatine"], day: addDays(D0, 30) }, all = summary(o), text = all.map((x) => x.text).join(" ");
  assert.deepEqual(all.map((x) => x.id), ["bp", "bpm", "waist", "weight", "sleep", "training", "food", "supps"]); assert.match(text, /131\/83 on average, 1 reading on 3 February 2027/); assert.match(text, /It was 146\/92 in the week from 4 January 2027/); assert.match(text, /104 cm on 4 January 2027, 98 cm on 3 February 2027/); assert.ok(!/should|better|worse|good|bad|too high|stop|undefined|NaN/i.test(text), text);
  const hidden = summary({ ...o, hide: true }); assert.ok(!hidden.some((x) => ["waist", "weight", "food"].includes(x.id))); assert.deepEqual(summary({ days: [], measurements: [], sessions: [], person: me, day: D0 }), []);
});

// The rule that matters most, held against every word in the app: never stop, cut or swap a medicine, and never a supplement in place of one.
const JS = fileURLToPath(new URL("../js", import.meta.url)), files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(path.join(d, f.name)) : f.name.endsWith(".js") ? [path.join(d, f.name)] : []));
const DRUG = "(medicines?|medication|meds|tablets?|pills?|prescriptions?|insulin|statins?|beta.?blockers?)", CUT = new RegExp(`\\b(stop|stopping|come off|coming off|quit|ditch|drop|skip|cut|cutting|halve|lower|reduce|reducing|wean|need less|need fewer|no longer need|don't need)\\b[^.!?"\`]{0,60}\\b${DRUG}\\b`, "i"), SWAP = new RegExp(`\\b(instead of|in place of|replaces?|replacing|alternative to|works? like|as good as|better than|takes? the place of|swap)\\b[^.!?"\`]{0,60}\\b${DRUG}\\b`, "i"), FINE = /\b(don't change|never|none of them|not stop)\b/i;
test("nothing in the app ever suggests changing a medicine", () => {
  const bad = (line) => (CUT.test(line) || SWAP.test(line)) && !FINE.test(line); for (const s of ["You could stop taking your tablets", "Magnesium instead of your medicine", "You may no longer need your medication", "Cut your statins"]) assert.ok(bad(s), `the check would catch: ${s}`);
  for (const f of files(JS)) for (const line of fs.readFileSync(f, "utf8").split(/[.!?"`\n]/)) assert.ok(!bad(line), `${path.basename(f)}: ${line.trim().slice(0, 160)}`);
  assert.match(W.MEDICINE, /Keep taking it just as you've been told/); assert.match(W.MEDICINE, /Any change is their decision/); assert.ok(nameOrBlank(W.SOURCE)); const words = JSON.stringify(W); assert.ok(!/hypertens|arrhythm|diagnos(e|is) you|you have high blood pressure|cure|heal\b|detox/i.test(words));
});
