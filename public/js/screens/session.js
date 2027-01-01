// Training: one move at a time, three buttons to log a set, rest, and a word at the end. The session is saved after every tap, so closing the app loses nothing.
import { $, addIcons, closeSheet, esc, icon, on, onChange, plural, sheet, toast } from "../ui.js";
import { read as saved, readJSON, remove, writeJSON } from "../keys.js";
import { all, keepForGood, put } from "../log.js";
import { MUSCLES } from "../../shared/muscles.js";
import { exercise } from "../data/exercises.js";
import { loadsJoint, swapsFor } from "../library.js";
import { afterSet, backOff, easeOff, feelFrom, feels, nextFor } from "../engine/progress.js";
import { loosen, rampsFor } from "../engine/ramp.js";
import { attempt, bestOf, newBests } from "../engine/records.js";
import { LIGHTER } from "../engine/readiness.js";
import { dose as doseFor, isCompound } from "../engine/programmes.js";
import { inWeek } from "../engine/today.js";
import { barIsFine, stepDown, stepUp } from "../engine/loads.js";
import { buildOf, now } from "../state.js";
import { hasMove, figure, move, paint, whenReady } from "../figure.js";
import { buzz, chime, clock, left, ring, setRing, stayAwake } from "../timer.js";
import { keepRest, restOf, skipped } from "../rest.js";
import { kgToLb, lbToKg, num, typed } from "../units.js";
import { totemArt } from "../totem.js";
import { JOINTS } from "./onboarding.js";
import { addPain, stopToday } from "./ready.js";
import { earned } from "./totem.js";
import { knowsBrace } from "./breathe.js";
import { build as follow, warmupFor } from "../engine/mobility.js";
import { drillSession } from "../engine/movement.js";
import { mobility } from "../data/mobility.js";
import { dose, feelWord, load, secs, setLine } from "./words.js";
addIcons({ flag: '<path d="M6 21V4M6 5h11l-2.500 4L17 13H6"/>' });

const sound = (a) => (Array.isArray(a?.items) && a.items.length && a.startedAt ? a : null);
let A = sound(readJSON("active")), goHome = () => {}, mover = null, drawn = "", held = null;
const save = () => (A ? writeJSON("active", A) : remove("active")), item = () => A.items[A.at], exOf = (it) => exercise(it.id);
export const active = () => (A && Date.now() - A.startedAt < 20 * 36e5 && A.items.every((i) => exercise(i.id)) ? A : null);
export const reloadActive = () => { A = sound(readJSON("active")); };
export const onLeave = (fn) => { goHome = fn; };

const where = () => ({ programmeId: A.programmeId, key: A.key, day: A.day });
const asItem = (it) => ({ id: it.id, type: it.type, sets: it.sets, lo: it.lo, hi: it.hi, minRir: it.minRir, rest: restOf(it, A?.express), kg: it.target.kg, reps: it.target.reps, goes: it.target.goes, why: it.target.why, log: [], clean: null, ...(it.back ? { back: it.back } : {}), ...(it.skill ? { skill: true } : {}) });
const heavyBar = (ex) => ["squat", "hinge"].includes(ex.pattern) && ex.equipment.includes("barbell"); document.addEventListener("braced", () => { if (active() && document.body.classList.contains("is-live")) { drawn = ""; render(); } });
const myDrills = () => { const s = now(), d = drillSession(s.moves, s.person); return d ? `<button class="btn wide" data-act="mob" data-id="drills">Your drills first, ${follow(d, s.person).minutes} minutes</button>` : ""; };
const resting = (it) => ({ id: it.id, total: it.rest, end: Date.now() + it.rest * 1000 });
const asks = (it) => isCompound(exOf(it)) || !!it.skill;                       // the big lifts and the skill steps get "Was it clean?"
const total = (it) => it.sets + (it.back?.sets || 0) + (it.shot ? 1 : 0), backing = (it) => !!it.back && it.log.length >= it.sets && it.log.length < it.sets + it.back.sets;      // shot: one go at a best, after the planned sets
export function begin(today) {
  tidyUp();
  A = { key: today.key, name: today.name, programmeId: today.programmeId, express: !!today.express, deload: !!today.deload, rough: !!today.rough, back: !!today.back, readiness: now().ready?.score ?? null, day: now().day, startedAt: Date.now(), at: 0, items: [], rest: null }; A.items = today.items.map(asItem);
  rampsFor(today.items, now().person, A.express).forEach((w, i) => { if (w.length) A.items[i].warm = w; }); A.loosen = A.express ? [] : loosen(today.items[0]?.ex, now().person).map((e) => e.id); if (A.loosen.length) A.items[0].warm ||= [];
  held = null; save(); open();
}
export function open() { if (!active()) return goHome(); drawn = ""; document.body.className = "is-live"; stayAwake(true); tick(); render(); scrollTo(0, 0); }

// What the card at the bottom is for right now.
const phase = () => { const it = item(); if (it.warm && !it.log.length) return "warm"; if (it.offer) return "offer"; if (it.log.length >= total(it)) return asks(it) && it.clean === null && !it.left ? "clean" : "done"; if (A.rest) return "rest"; if (A.hold) return "hold"; return it.type === "time" && held === null ? "ready" : "set"; };

function render() {
  const s = now(), it = item(), ex = exOf(it), key = A.at + it.id, n = A.items.length, top = $("#top"), base = $("#base");
  top.hidden = false; base.hidden = false;
  top.innerHTML = `<button class="icon-btn" data-act="live-home" aria-label="Back to Today. Your session stays open">${icon("back")}</button><div class="top-mid"><b>${esc(A.name)}</b><span class="quiet small">${A.deload ? "Easy week · " : A.back ? "Easing back in · " : A.rough ? "Lighter day · " : A.express ? "Short version · " : ""}Move ${A.at + 1} of ${n} · <span id="live-time">${clock((Date.now() - A.startedAt) / 1000)}</span></span></div><button class="text-btn" data-act="live-end">Finish</button>`;
  if (drawn !== key) {
    drawn = key;
    $("#main").innerHTML = `<div class="dots" role="img" aria-label="Move ${A.at + 1} of ${n}">${A.items.map((x, i) => `<i class="${x.log.length >= total(x) ? "on" : i === A.at ? "now" : ""}"></i>`).join("")}</div>
      ${figure("live-figure", `${ex.name}. ${ex.cues.join(" ")}`, "live")}<h1 tabindex="-1">${esc(ex.name)}</h1><div id="live-card"></div>
      <section class="how"><h3>How to do it</h3><ol class="steps">${ex.cues.map((c) => `<li>${esc(c)}</li>`).join("")}</ol><p class="quiet"><b>Feel it:</b> ${esc(ex.feel)}</p></section>
      <div class="row"><button class="btn" data-act="live-swap">${icon("swap", 20)} Swap it</button><button class="btn plain" data-act="live-hurt">This hurts</button></div>${A.at < n - 1 || it.log.length ? `<button class="text-btn" data-act="live-skip">Leave this one out</button>` : ""}`;
    const light = Object.fromEntries([...ex.muscles.helpers.map((m) => [m, 0.35]), ...ex.muscles.main.map((m) => [m, 1])]);
    whenReady("live-figure", (cv) => { mover = hasMove(it.id) ? move(cv, it.id, { build: buildOf(s.person), light }) : null; if (!mover) paint(cv, { build: buildOf(s.person), light, turn: MUSCLES.find((m) => m.id === ex.muscles.main[0])?.view === "back" ? 150 : -24 }); });
  }
  card(s, it, ex); dock(s, it, ex);
}

const stepper = (id, label, value, unit) => `<div class="stepper"><span class="field-name" id="${id}-l">${label}</span><div class="step-in"><button data-act="live-step" data-f="${id}" data-by="-1" aria-label="Less ${label.toLowerCase()}">−</button><input id="${id}" data-on="live-field" inputmode="decimal" autocomplete="off" aria-labelledby="${id}-l" value="${value}"><button data-act="live-step" data-f="${id}" data-by="1" aria-label="More ${label.toLowerCase()}">+</button></div><small class="quiet">${unit}</small></div>`;
function card(s, it, ex) {
  const u = s.profile.units, ph = phase(), n = it.log.length, loaded = !!ex.start, time = it.type === "time", kg = loaded ? num(u === "imperial" ? kgToLb(it.kg || 0) : it.kg || 0) : "";
  const logged = n ? `<ul class="logged">${it.log.map((x, i) => `<li><span>${x.kind === "backoff" ? "Lighter" : x.kind === "top" ? "Top set" : `Set ${i + 1}`}</span><b>${esc(setLine(x, ex, u))}</b><span class="quiet">${esc(feelWord(ex, x.feel))}</span></li>`).join("")}</ul>` : "";
  const nth = it.shot && n >= total(it) - 1 ? "One for a best" : backing(it) ? `Lighter set ${n - it.sets + 1} of ${it.back.sets}` : it.back ? (it.sets > 1 ? `Top set ${n + 1} of ${it.sets}` : "Top set") : `Set ${n + 1} of ${it.sets}`;
  const plan = `<p class="lead">${esc(dose({ ...it, ex }))}${loaded && it.kg ? ` · ${esc(load(ex, it.kg, u))}` : ""}</p><p class="quiet">${esc(n ? it.note || (ex.type === "load" && it.minRir ? `Keep ${plural(it.minRir, "rep")} in hand.` : "Same again, just as clean.") : it.why)}</p>`;
  let body = "";
  if (ph === "warm") body = `<h2>Warm up first</h2>${A.at === 0 && A.loosen?.length ? `<p class="quiet">Two easy minutes: ${A.loosen.map((id) => `<button class="link" data-act="ex-open" data-id="${id}">${esc(exercise(id).name.toLowerCase())}</button>`).join(", then ")}.</p>${myDrills()}<button class="text-btn left" data-act="mob" data-id="${warmupFor(ex)}">Or follow a full warm-up, ${mobility(warmupFor(ex)).minutes} minutes</button>` : ""}${it.warm.length ? `<p>${A.at ? "A lighter set first" : "Then work up to it"}:</p>` : ""}<ul class="ramp">${it.warm.map((w, i) => `<li><label class="pick"><input type="checkbox" data-on="live-warm" data-i="${i}"${w.done ? " checked" : ""}><span>${esc(load(ex, w.kg, u))} × ${w.reps}</span></label></li>`).join("")}</ul>${heavyBar(ex) && !knowsBrace() ? `<button class="text-btn left" data-act="brace">New to heavy lifts? Learn the brace first</button>` : ""}`;
  else if (ph === "offer") body = `<h2>Feeling good?</h2><p>One set for a best: <b>${esc(load(ex, it.offer.kg, u))} × ${it.offer.reps}</b>. Stop if a rep isn't clean. ${ex.equipment.includes("barbell") ? "Safety bars set, or someone watching." : ""}</p>`;
  else if (ph === "clean") body = `<h2>Was it clean?</h2><p>Full range, no bounce, nobody helped. Either answer is fine.</p>`;
  else if (ph === "rest") body = `<div class="resting">${ring("rest-ring", clock(left(A.rest.end)), "Rest")}<div><p class="quiet">Next: ${nth[0].toLowerCase() + nth.slice(1)}</p><p class="lead">${esc(time ? secs(it.reps) : `${it.reps} reps`)}${it.kg ? `, ${esc(load(ex, it.kg, u))}` : ""}</p><div class="pair tight"><button class="btn" data-act="rest-by" data-s="-15">−15 s</button><button class="btn" data-act="rest-by" data-s="15">+15 s</button></div></div></div>${A.rest.total >= 90 ? `<button class="text-btn left" data-act="breathe" data-id="between">Breathe with the rest</button>` : ""}`;
  else if (ph === "hold") body = `<div class="center">${ring("hold-ring", clock(left(A.hold.end)), ex.pattern === "mobility" && A.hold.total >= 120 ? "Walk" : "Hold")}</div>`;
  else if (ph === "ready") body = `${loaded ? `<div class="steppers one">${stepper("live-kg", ex.start.bodyweight ? "Added weight" : "Weight", kg, `${u === "imperial" ? "lb" : "kg"}${ex.perHand ? " each hand" : ""}`)}</div>` : ""}<p>${nth}. Aim for <b>${secs(it.reps)}</b>${ex.perSide ? " on each side" : ""}.</p>`;
  else if (ph === "set") body = `<div class="between"><h2>${nth}</h2>${ex.perSide ? '<span class="quiet">each side</span>' : ""}</div><div class="steppers${loaded ? "" : " one"}">${loaded ? stepper("live-kg", ex.start.bodyweight ? "Added weight" : "Weight", kg, `${u === "imperial" ? "lb" : "kg"}${ex.perHand ? " each hand" : ""}`) : ""}${time ? stepper("live-n", "Time", held ?? it.reps, "seconds") : stepper("live-n", "Reps", it.reps, ex.perSide ? "each side" : "done")}</div>`;
  $("#live-card").innerHTML = `${ph === "clean" || ph === "offer" ? `<div class="card">${body}</div>${logged}` : `${plan}${logged}<div class="card">${body}</div>`}${n && ph !== "clean" && ph !== "offer" ? `<button class="text-btn" data-act="live-undo">Undo the last set</button>` : ""}`;
}
function dock(s, it, ex) {
  const ph = phase(), say = (a, b) => `<div class="dock-txt"><b id="dock-big">${a}</b><span>${b}</span></div>`, say3 = feels(it.minRir);
  const effort = saved("effort"), from = it.minRir >= 3 ? 1 : 0, spare = [0, 1, 2, 3, 4, 5].map((i) => i + from);
  $("#dock").innerHTML = ph === "warm" ? `${say("Warm-up", esc(ex.name))}<button class="btn gold" data-act="warm-done">Warmed up</button>` : ph === "offer" ? `<button class="btn" data-act="shot" data-v="0">Not today</button><button class="btn gold grow" data-act="shot" data-v="1">Go for it</button>`
    : ph === "set" && effort ? `<div class="reps-left" role="group" aria-label="${effort === "rpe" ? "How hard was that, out of ten? Tapping logs it" : "How many reps were left? Tapping logs it"}"><small>${effort === "rpe" ? "RPE. Tap to log the set" : "Reps left. Tap to log the set"}</small><div>${(effort === "rpe" ? [...spare].reverse() : spare).map((v) => `<button data-act="live-left" data-v="${v}">${effort === "rpe" ? 10 - v : v}${v === spare.at(-1) && effort !== "rpe" ? "+" : ""}</button>`).join("")}</div></div>`
    : ph === "set" ? `<div class="feel" role="group" aria-label="How was that set? Tapping logs it">${["light", "spot", "heavy"].map((v) => `<button data-act="live-log" data-v="${v}" class="${v}"><b>${feelWord(ex, v)}</b><small>${say3[v].words}</small></button>`).join("")}</div>`
    : ph === "rest" ? `${say(clock(left(A.rest.end)), "Rest")}<button class="btn gold" data-act="rest-skip">Skip rest</button>` : ph === "hold" ? `${say(clock(left(A.hold.end)), esc(ex.name))}<button class="btn gold" data-act="hold-stop">Stop</button>`
      : ph === "clean" ? `<button class="btn" data-act="live-clean" data-v="0">Not quite</button><button class="btn gold grow" data-act="live-clean" data-v="1">Yes, clean</button>` : ph === "ready" ? `${say(secs(it.reps), esc(ex.name))}<button class="btn gold" data-act="hold-start">Start</button>` : `${say("Last one done", esc(ex.name))}`;
}

// ---- the clock, four times a second
let timer = 0;
function tick() {
  clearInterval(timer); timer = setInterval(() => {
    if (!A || !document.body.classList.contains("is-live")) return clearInterval(timer);
    const t = $("#live-time"); if (t) t.textContent = clock((Date.now() - A.startedAt) / 1000);
    for (const [k, id] of [["rest", "rest-ring"], ["hold", "hold-ring"]]) {
      if (!A[k]) continue; const n = left(A[k].end), big = $("#dock-big"); setRing($("#" + id), (A[k].end - Date.now()) / 1000 / A[k].total, clock(n)); if (big) big.textContent = clock(n);
      if (k === "rest" && n === 10 && A.rest.said !== 10) { A.rest.said = 10; $("#say").textContent = "Ten seconds of rest left"; }
      if (n <= 0) { const late = Date.now() - A[k].end > 90000; if (k === "rest") { A.rest = null; $("#say").textContent = "Rest is over"; } else { held = A.hold.total; A.hold = null; $("#say").textContent = "Time"; } if (!late) { chime(); buzz(); } save(); render(); }
    }
  }, 250);
}

// ---- taps
function read() {                                                              // whatever is typed in the two boxes right now
  const it = item(), ex = exOf(it), u = now().profile.units, k = $("#live-kg"), n = $("#live-n");
  if (k) { const v = typed(k.value); if (v != null && !Number.isNaN(v) && v >= 0 && v <= 600) it.kg = ex.start ? +(u === "imperial" ? lbToKg(v) : v).toFixed(2) : null; }
  if (n) { const v = typed(n.value); if (v != null && !Number.isNaN(v) && v >= 0 && v <= 7200) { if (it.type === "time") held = Math.round(v); else it.reps = Math.round(v); } }
}
function logSet(feel, leftOver) {
  read(); const it = item(), ex = exOf(it), s = now(), back = backing(it), set = { exerciseId: it.id, kind: back ? "backoff" : it.back || it.shot ? "top" : "work", feel, rir: leftOver ?? feels(it.minRir)[feel].rir, at: Date.now(), ...(ex.start ? { kg: it.kg || 0 } : {}), ...(it.type === "time" ? { seconds: held ?? it.reps } : { reps: it.reps }) };
  it.log.push(set); held = null; buzz(30);
  if (backing(it) && !back) { Object.assign(it, backOff({ ...it, ex }, it.kg || 0, s.profile.units), { note: "Lighter now. Same clean reps." }); A.rest = resting(it); save(); return render(); }
  if (it.log.length < total(it)) {
    Object.assign(it, afterSet({ ...it, ex }, it, feel, it.goes, s.profile.units, A.deload || A.rough));
    A.rest = resting(it); save(); return render();
  }
  if (asks(it)) { save(); return render(); }
  onward();
}
function onward() {                                                            // to the next move that still has sets to do, or to the end
  const it = item(), i = A.items.findIndex((x, k) => k !== A.at && x.log.length < total(x) && k > A.at), j = i < 0 ? A.items.findIndex((x) => x.log.length < total(x)) : i; held = null; A.hold = null;
  if (j < 0) return finish(); A.at = j; A.rest = it.log.length && !item().warm ? resting(it) : null; save(); render(); scrollTo(0, 0);
}
// Leaving a move early keeps what's been done and drops the rest of it.
const stopAt = (it) => { it.sets = it.log.length; delete it.back; delete it.shot; delete it.offer; };
function pickSwap() {
  const it = item(), s = now(), used = new Set(A.items.map((x) => x.id)), list = swapsFor(it.id, s.person).filter((e) => !used.has(e.id)).slice(0, 6);
  sheet(`<h2>Swap it for</h2><p class="quiet">These train the same muscles.</p>${list.map((e) => `<button class="pick-row" data-act="live-swap-to" data-id="${e.id}"><b>${esc(e.name)}</b><small>${"★".repeat(e.stars)} ${esc(e.feel)}</small></button>`).join("") || "<p>Nothing else fits your kit for this one.</p>"}`, { label: "Swap this move" });
}
// Puts another move in this one's place, keeping whatever sets were already done.
function replace(i, id) {
  const it = A.items[i], s = now(), ex = exercise(id), left = Math.max(1, total(it) - it.log.length), fresh = doseFor({ sets: left, lo: it.type === "load" ? it.lo : 8, hi: it.type === "load" ? it.hi : 12, minRir: it.minRir }, ex, s.person), aimed = { ...fresh, target: nextFor(fresh, s.person, s.sessions, where()) }, next = asItem(A.deload || A.rough ? { ...easeOff(aimed, s.person, A.rough ? LIGHTER : {}), sets: fresh.sets } : aimed);
  if (!it.log.length) { A.items[i] = next; return i; } stopAt(it); it.left = true; A.items.splice(i + 1, 0, next); return i + 1;
}
function swapTo(id) { A.at = replace(A.at, id); A.rest = null; A.hold = null; held = null; closeSheet(); save(); drawn = ""; render(); }

// Something hurts. This move changes now, and so does everything still to come that loads the same joint.
function askHurt() {
  const ex = exOf(item()), list = [...JOINTS].sort((a, b) => ex.flags.includes(b[0]) - ex.flags.includes(a[0]));
  sheet(`<h2>Where does it hurt?</h2><p class="quiet">We'll change this move, and anything else today that loads it.</p><div class="chips">${list.map(([v, n]) => `<button class="btn small" data-act="hurt" data-v="${v}">${n}</button>`).join("")}</div><button class="btn plain wide" data-act="hurt-chest">Chest pain, or feeling faint</button><p class="quiet">A muscle working hard is fine. Sharp, pinching or getting worse isn't.</p>`, { label: "Where does it hurt?" });
}
function hurts(joint) {
  addPain(joint); const s = now(), used = new Set(A.items.map((x) => x.id)), name = JOINTS.find(([v]) => v === joint)[1].toLowerCase(); let now1 = "";
  for (let i = A.at; i < A.items.length; i++) {
    const it = A.items[i]; if (it.log.length >= total(it) || (i !== A.at && !loadsJoint(exOf(it), [joint]))) continue;
    const to = swapsFor(it.id, s.person).find((e) => !used.has(e.id) && e.pattern !== "mobility" && (s.person.tried?.has(e.id) || barIsFine(e, s.person, it.hi)));
    if (to) { used.add(to.id); if (i === A.at) now1 = to.name; const at = replace(i, to.id); if (i === A.at) A.at = at; i = at; } else if (i === A.at) { if (it.log.length) stopAt(it); else if (A.items.length > 1) { A.items.splice(i, 1); if (A.at >= A.items.length) A.at--; i--; } } else { A.items.splice(i, 1); i--; }
  }
  A.rest = null; A.hold = null; held = null; closeSheet(); save(); drawn = ""; render(); toast(now1 ? `${now1} instead. Easy on your ${name}.` : `Left out. Easy on your ${name}.`);
}
function askEnd() {
  const sets = A.items.reduce((n, x) => n + x.log.length, 0);
  sheet(sets ? `<h2>Finish here?</h2><p>${plural(sets, "set")} done. It counts, and the rest will keep.</p><button class="btn gold wide" data-act="live-finish">Save it</button><button class="btn wide" data-act="close-sheet">Keep going</button><button class="text-btn" data-act="live-bin">Throw this session away</button>`
    : `<h2>Stop before you start?</h2><p>No sets logged yet. It'll be here when you're ready.</p><button class="btn gold wide" data-act="close-sheet">Keep going</button><button class="btn wide" data-act="live-bin">Stop for now</button>`, { label: "Finish this session" });
}
function leave() { A = null; save(); held = null; stayAwake(false); closeSheet(); }

// What goes in the log: everything that was done, and how it went.
const recordOf = (done, minutes) => ({ id: `${A.day}-${A.startedAt.toString(36)}`, version: 1, source: { kind: "user" }, on: A.day, programmeId: A.programmeId, sessionKey: A.key, title: A.name, minutes: Math.min(Math.max(1, Math.round(minutes)), 600), express: A.express, ...(A.deload ? { deload: true } : {}), ...(A.rough ? { roughDay: true } : {}), ...(A.readiness != null ? { readiness: A.readiness } : {}), startedAt: A.startedAt,
  sets: done.flatMap((x) => x.log.map((s) => (s.clean == null ? s : { ...s, fullRange: s.clean }))) });
// Saves the session and says what it changed.
function finish() {
  const done = A.items.filter((x) => x.log.length), first = !all("sessions").length; if (!done.length) { leave(); return goHome(); }
  const record = recordOf(done, (Date.now() - A.startedAt) / 60000), before = all("sessions"), r = put("sessions", record); if (!r.ok) return toast(r.problems[0].message); leave(); keepForGood(); summary(record, first, done, newBests(record, before));
}
// A session nobody finished. After twenty hours it can't be carried on, so whatever was logged is saved to the day it was done. now: save it straight away, whatever its age.
export function tidyUp(now = false) {
  if (!A || (active() && !now)) return null; const done = A.items.filter((x) => x.log?.length && exercise(x.id)), last = Math.max(A.startedAt, ...done.flatMap((x) => x.log.map((s) => s.at || 0)));
  if (done.length && !put("sessions", recordOf(done, (last - A.startedAt) / 60000)).ok) return null; const out = done.length ? { name: A.name, on: A.day, sets: done.reduce((n, x) => n + x.log.length, 0) } : null; A = null; save(); held = null; return out;
}
// "16 kg × 8", "12 reps", "45 s"
export const bestLine = (b, ex, u) => esc(setLine({ kg: b.kg, reps: b.reps, seconds: b.seconds }, ex, u));
function summary(record, first, done, bests) {
  const s = now(), u = s.profile.units, week = inWeek(s.sessions, s.day).length, per = s.plan?.perWeek || 3;
  document.body.className = "is-summary"; $("#top").hidden = true; $("#base").hidden = true; document.querySelectorAll(".toast").forEach((t) => t.remove());
  const next = done.map((x) => { const ex = exercise(x.id), t = nextFor({ ...x, ex }, s.person, s.sessions, { programmeId: record.programmeId, key: record.sessionKey }); return `<li><b>${esc(ex.name)}</b><span>${esc([load(ex, t.kg, u), ex.type === "time" ? secs(t.reps) : ""].filter(Boolean).join(", ") || `${t.reps} reps`)}</span><small class="quiet">${esc(t.why)}</small></li>`; }).join("");
  const won = earned(s, record.id), badge = won.block || won.level ? `<div class="won">${won.block ? totemArt(won.block.n, 0, { fresh: true, height: 250 }) : ""}<div><p class="kicker">${won.block ? "Your Totem's grown" : "New level"}</p><h2>${won.block ? won.block.now.name : won.level}</h2>${won.level ? `<p><b>You're ${won.level} now.</b> Three patterns, two clean days each. Nobody gave you that.</p>` : `<p>${won.block.next ? `Next: ${won.block.next.name}.` : "All twelve."} This one's yours for good.</p>`}</div></div>` : "";
  $("#main").innerHTML = `<section class="counts"><p class="kicker">${esc(record.title)}</p><h1 tabindex="-1">${first ? "First one done." : "That counts."}</h1><p class="lead">${plural(record.sets.length, "set")} in ${plural(record.minutes, "minute")}. ${week >= per ? "That's your week kept." : `${week} of ${per} this week.`}</p>${weekDots(week, per)}
    ${first ? "<p>You turned up, and you've got numbers to build on. That's the hardest one out of the way.</p>" : ""}${badge}${won.steps.length + won.milestones.length ? `<ul class="bests">${won.steps.map((x) => `<li>${icon("star", 20)}<b>${esc(x.ex.name)}</b><span>Step passed</span></li>`).join("")}${won.milestones.map((m) => `<li>${icon("flag", 20)}<b>${esc(m.name)}</b><span>Milestone</span></li>`).join("")}</ul>` : ""}${bests.length ? `<h2>${bests.length > 1 ? "New bests" : "New best"}</h2><ul class="bests">${bests.map((b) => `<li>${icon("star", 20)}<b>${esc(b.ex.name)}</b><span>${bestLine(b.now, b.ex, u)}</span></li>`).join("")}</ul>` : ""}<h2>Next time</h2><ul class="next">${next}</ul></section><div class="ask-foot"><button class="btn gold wide" data-act="live-close">Done</button><button class="btn plain wide" data-act="breathe" data-id="downshift">Wind down first, three minutes</button></div>`;
  $("h1").focus({ preventScroll: true }); scrollTo(0, 0);
}
export const weekDots = (done, per) => `<div class="week" role="img" aria-label="${done} of ${per} sessions this week">${Array.from({ length: Math.max(per, done) }, (_, i) => `<i class="${i < done ? "on" : ""}">${i < done ? icon("tick", 18) : ""}</i>`).join("")}</div>`;

on({
  "live-home": () => { stayAwake(false); goHome(); }, "live-end": askEnd, "live-finish": () => { closeSheet(); finish(); }, "live-bin": () => { leave(); goHome(); }, "live-close": () => goHome(),
  "live-log": (d) => logSet(d.v), "live-clean": (d) => {
    const it = item(), ex = exOf(it), ok = d.v === "1", s = now(), was = bestOf(it.id, s.sessions); it.clean = ok; for (const x of it.log) x.clean ??= ok; if (!ok) { toast("That's fine. Same weight next time."); return onward(); }
    const best = bestOf(it.id, [{ on: A.day, sets: it.log }]); if (was && best && best.worth > was.worth * 1.001) { it.best = true; toast(`New best. ${setLine(best, ex, s.profile.units)}.`); buzz([40, 60, 80]); }
    const shot = !it.shot && !A.shot && !it.best && !A.deload && !A.rough && !A.express && s.ready?.band === "go" ? attempt(ex, s.person, s.sessions, s.rules) : null; if (shot) { it.offer = shot; A.shot = true; save(); return render(); } onward();
  },
  "shot": (d) => { const it = item(), o = it.offer; delete it.offer; if (d.v === "0") { save(); return onward(); } Object.assign(it, { shot: true, clean: null, kg: o.kg, reps: o.reps, note: "Brace, and make every rep the same." }); A.rest = resting(it); save(); render(); },
  "warm-done": () => { delete item().warm; save(); render(); }, "live-left": (d) => logSet(feelFrom(+d.v, item().minRir), Math.min(5, +d.v)),
  "live-step": (d) => { read(); const it = item(), ex = exOf(it), u = now().profile.units, by = +d.by; if (d.f === "live-kg") it.kg = by > 0 ? stepUp(ex, it.kg || 0, u) : stepDown(ex, it.kg || 0, u); else if (it.type === "time") held = Math.max(0, (held ?? it.reps) + by * 5); else it.reps = Math.max(0, it.reps + by); save(); card(now(), it, ex); },
  "live-undo": () => { const it = item(); if (!it.log.length && A.at) A.at--; item().log.pop(); item().clean = null; for (const x of item().log) delete x.clean; A.rest = null; held = null; save(); drawn = ""; render(); },
  "live-hurt": askHurt, hurt: (d) => hurts(d.v), "hurt-chest": () => { closeSheet(); stopToday(); const any = A.items.some((x) => x.log.length); any ? finish() : leave(); goHome(); },
  "live-swap": pickSwap, "live-swap-to": (d) => swapTo(d.id), "live-skip": () => { const it = item(); if (it.log.length) { stopAt(it); if (phase() === "clean") { A.rest = null; save(); return render(); } return onward(); } A.items.splice(A.at, 1); if (A.at >= A.items.length) A.at = A.items.length - 1; A.rest = null; if (A.items.every((x) => x.log.length >= total(x))) return finish(); save(); drawn = ""; render(); },
  "rest-skip": () => { const r = skipped(A.cut || 0, { total: A.rest.total, left: left(A.rest.end) }); A.cut = r.run; A.rest = null; save(); render(); if (r.say) toast("Rest is part of the lift. Heavy sets go better with the full break."); },
  // the change is for the lift they're resting from, and it's remembered for next time
  "rest-by": (d) => { const it = A.items.find((x) => x.id === A.rest.id) || item(), was = it.rest; it.rest = A.express ? Math.max(15, was + +d.s) : keepRest(it, +d.s); A.rest.end += (it.rest - was) * 1000; A.rest.total = Math.max(A.rest.total + it.rest - was, 1); save(); },
  "hold-start": () => { read(); held = null; const it = item(); A.hold = { total: it.reps, start: Date.now(), end: Date.now() + it.reps * 1000 }; save(); render(); }, "hold-stop": () => { held = Math.max(1, Math.round((Date.now() - A.hold.start) / 1000)); A.hold = null; save(); render(); },
});
onChange({ "live-warm": (f, kind) => { if (kind === "change") { item().warm[+f.dataset.i].done = f.checked; save(); } }, "live-field": (f, kind) => { if (kind === "change") { read(); save(); } } });
document.addEventListener("visibilitychange", () => { if (!document.hidden && document.body.classList.contains("is-live")) stayAwake(true); });
