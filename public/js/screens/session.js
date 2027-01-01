// Training: one move at a time, three buttons to log a set, rest, and a word at the end. The session is saved after every tap, so closing the app loses nothing.
import { $, closeSheet, esc, icon, on, onChange, plural, sheet, toast } from "../ui.js";
import { readJSON, remove, writeJSON } from "../keys.js";
import { all, keepForGood, put } from "../log.js";
import { exercise } from "../data/exercises.js";
import { swapsFor } from "../library.js";
import { afterSet, easeOff, feels, nextFor } from "../engine/progress.js";
import { LIGHTER } from "../engine/readiness.js";
import { dose as doseFor, isCompound } from "../engine/programmes.js";
import { inWeek } from "../engine/today.js";
import { stepDown, stepUp } from "../engine/loads.js";
import { buildOf, now } from "../state.js";
import { hasMove, figure, move, paint, whenReady } from "../figure.js";
import { buzz, chime, clock, left, ring, setRing, stayAwake } from "../timer.js";
import { kgToLb, lbToKg, num, typed } from "../units.js";
import { dose, feelWord, load, secs, setLine } from "./words.js";

let A = readJSON("active") || null, goHome = () => {}, mover = null, drawn = "", held = null;
const save = () => (A ? writeJSON("active", A) : remove("active")), item = () => A.items[A.at], exOf = (it) => exercise(it.id);
export const active = () => (A && Date.now() - A.startedAt < 20 * 36e5 && A.items.every((i) => exercise(i.id)) ? A : null);
export const reloadActive = () => { A = readJSON("active") || null; };
export const onLeave = (fn) => { goHome = fn; };

const where = () => ({ programmeId: A.programmeId, key: A.key, day: A.day });
const asItem = (it) => ({ id: it.id, type: it.type, sets: it.sets, lo: it.lo, hi: it.hi, minRir: it.minRir, rest: it.rest, kg: it.target.kg, reps: it.target.reps, goes: it.target.goes, why: it.target.why, log: [], clean: null });
export function begin(today) {
  A = { key: today.key, name: today.name, programmeId: today.programmeId, express: !!today.express, deload: !!today.deload, rough: !!today.rough, back: !!today.back, readiness: now().ready?.score ?? null, day: now().day, startedAt: Date.now(), at: 0, items: today.items.map(asItem), rest: null };
  held = null; save(); open();
}
export function open() { if (!active()) return goHome(); drawn = ""; document.body.className = "is-live"; stayAwake(true); tick(); render(); scrollTo(0, 0); }

// What the card at the bottom is for right now.
const phase = () => { const it = item(); if (it.log.length >= it.sets) return isCompound(exOf(it)) && it.clean === null && !it.left ? "clean" : "done"; if (A.rest) return "rest"; if (A.hold) return "hold"; return it.type === "time" && held === null ? "ready" : "set"; };

function render() {
  const s = now(), it = item(), ex = exOf(it), key = A.at + it.id, n = A.items.length, top = $("#top"), base = $("#base");
  top.hidden = false; base.hidden = false;
  top.innerHTML = `<button class="icon-btn" data-act="live-home" aria-label="Back to Today. Your session stays open">${icon("back")}</button><div class="top-mid"><b>${esc(A.name)}</b><span class="quiet small">${A.deload ? "Easy week · " : A.back ? "Easing back in · " : A.rough ? "Lighter day · " : A.express ? "Short version · " : ""}Move ${A.at + 1} of ${n} · <span id="live-time">${clock((Date.now() - A.startedAt) / 1000)}</span></span></div><button class="text-btn" data-act="live-end">Finish</button>`;
  if (drawn !== key) {
    drawn = key;
    $("#main").innerHTML = `<div class="dots" role="img" aria-label="Move ${A.at + 1} of ${n}">${A.items.map((x, i) => `<i class="${x.log.length >= x.sets ? "on" : i === A.at ? "now" : ""}"></i>`).join("")}</div>
      ${figure("live-figure", `${ex.name}. ${ex.cues.join(" ")}`, "live")}<h1 tabindex="-1">${esc(ex.name)}</h1><div id="live-card"></div>
      <section class="how"><h3>How to do it</h3><ol class="steps">${ex.cues.map((c) => `<li>${esc(c)}</li>`).join("")}</ol><p class="quiet"><b>Feel it:</b> ${esc(ex.feel)}</p></section>
      <div class="row"><button class="btn" data-act="live-swap">${icon("swap", 20)} Swap this move</button>${A.at < n - 1 || it.log.length ? `<button class="btn plain" data-act="live-skip">Leave it out</button>` : ""}</div>`;
    const light = Object.fromEntries([...ex.muscles.helpers.map((m) => [m, 0.35]), ...ex.muscles.main.map((m) => [m, 1])]);
    whenReady("live-figure", (cv) => { mover = hasMove(it.id) ? move(cv, it.id, { build: buildOf(s.person), light }) : null; if (!mover) paint(cv, { build: buildOf(s.person), light, turn: ex.muscles.main.some((m) => ["lats", "upper_back", "traps", "rear_delts", "hamstrings", "glutes", "calves", "triceps", "lower_back"].includes(m)) ? 150 : -24 }); });
  }
  card(s, it, ex); dock(s, it, ex);
}

const stepper = (id, label, value, unit) => `<div class="stepper"><span class="field-name" id="${id}-l">${label}</span><div class="step-in"><button data-act="live-step" data-f="${id}" data-by="-1" aria-label="Less ${label.toLowerCase()}">−</button><input id="${id}" data-on="live-field" inputmode="decimal" autocomplete="off" aria-labelledby="${id}-l" value="${value}"><button data-act="live-step" data-f="${id}" data-by="1" aria-label="More ${label.toLowerCase()}">+</button></div><small class="quiet">${unit}</small></div>`;
function card(s, it, ex) {
  const u = s.profile.units, ph = phase(), n = it.log.length, loaded = !!ex.start, time = it.type === "time", kg = loaded ? num(u === "imperial" ? kgToLb(it.kg || 0) : it.kg || 0) : "";
  const logged = n ? `<ul class="logged">${it.log.map((x, i) => `<li><span>Set ${i + 1}</span><b>${esc(setLine(x, ex, u))}</b><span class="quiet">${esc(feelWord(ex, x.feel))}</span></li>`).join("")}</ul>` : "";
  const plan = `<p class="lead">${esc(dose({ ...it, ex }))}${loaded && it.kg ? ` · ${esc(load(ex, it.kg, u))}` : ""}</p><p class="quiet">${esc(n ? it.note || (ex.type === "load" && it.minRir ? `Keep ${plural(it.minRir, "rep")} in hand.` : "Same again, just as clean.") : it.why)}</p>`;
  let body = "";
  if (ph === "clean") body = `<h2>Was it clean?</h2><p>Full range, no bounce, nobody helped. Either answer is fine.</p>`;
  else if (ph === "rest") body = `<div class="resting">${ring("rest-ring", clock(left(A.rest.end)), "Rest")}<div><p class="quiet">Next, set ${n + 1}</p><p class="lead">${esc(time ? secs(it.reps) : `${it.reps} reps`)}${it.kg ? `, ${esc(load(ex, it.kg, u))}` : ""}</p><div class="pair tight"><button class="btn" data-act="rest-by" data-s="-15">−15 s</button><button class="btn" data-act="rest-by" data-s="15">+15 s</button></div></div></div>`;
  else if (ph === "hold") body = `<div class="center">${ring("hold-ring", clock(left(A.hold.end)), ex.pattern === "mobility" && A.hold.total >= 120 ? "Walk" : "Hold")}</div>`;
  else if (ph === "ready") body = `${loaded ? `<div class="steppers one">${stepper("live-kg", ex.start.bodyweight ? "Added weight" : "Weight", kg, `${u === "imperial" ? "lb" : "kg"}${ex.perHand ? " each hand" : ""}`)}</div>` : ""}<p>Set ${n + 1} of ${it.sets}. Aim for <b>${secs(it.reps)}</b>${ex.perSide ? " on each side" : ""}.</p>`;
  else if (ph === "set") body = `<div class="between"><h2>Set ${n + 1} of ${it.sets}</h2>${ex.perSide ? '<span class="quiet">each side</span>' : ""}</div><div class="steppers${loaded ? "" : " one"}">${loaded ? stepper("live-kg", ex.start.bodyweight ? "Added weight" : "Weight", kg, `${u === "imperial" ? "lb" : "kg"}${ex.perHand ? " each hand" : ""}`) : ""}${time ? stepper("live-n", "Time", held ?? it.reps, "seconds") : stepper("live-n", "Reps", it.reps, ex.perSide ? "each side" : "done")}</div>`;
  $("#live-card").innerHTML = `${ph === "clean" ? `<div class="card">${body}</div>${logged}` : `${plan}${logged}<div class="card">${body}</div>`}${n && ph !== "clean" ? `<button class="text-btn" data-act="live-undo">Undo the last set</button>` : ""}`;
}
function dock(s, it, ex) {
  const ph = phase(), say = (a, b) => `<div class="dock-txt"><b id="dock-big">${a}</b><span>${b}</span></div>`, say3 = feels(it.minRir);
  $("#dock").innerHTML = ph === "set" ? `<div class="feel" role="group" aria-label="How was that set? Tapping logs it">${["light", "spot", "heavy"].map((v) => `<button data-act="live-log" data-v="${v}" class="${v}"><b>${feelWord(ex, v)}</b><small>${say3[v].words}</small></button>`).join("")}</div>`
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
function logSet(feel) {
  read(); const it = item(), ex = exOf(it), s = now(), set = { exerciseId: it.id, kind: "work", feel, rir: feels(it.minRir)[feel].rir, at: Date.now(), ...(ex.start ? { kg: it.kg || 0 } : {}), ...(it.type === "time" ? { seconds: held ?? it.reps } : { reps: it.reps }) };
  it.log.push(set); held = null; buzz(30);
  if (it.log.length < it.sets) {
    Object.assign(it, afterSet({ ...it, ex }, it, feel, it.goes, s.profile.units, A.deload || A.rough));
    A.rest = { total: it.rest, end: Date.now() + it.rest * 1000 }; save(); return render();
  }
  if (isCompound(ex)) { save(); return render(); }
  onward();
}
function onward() {                                                            // to the next move that still has sets to do, or to the end
  const it = item(), i = A.items.findIndex((x, k) => k !== A.at && x.log.length < x.sets && k > A.at), j = i < 0 ? A.items.findIndex((x) => x.log.length < x.sets) : i; held = null; A.hold = null;
  if (j < 0) return finish(); A.at = j; A.rest = it.log.length ? { total: it.rest, end: Date.now() + it.rest * 1000 } : null; save(); render(); scrollTo(0, 0);
}
function pickSwap() {
  const it = item(), s = now(), used = new Set(A.items.map((x) => x.id)), list = swapsFor(it.id, s.person).filter((e) => !used.has(e.id)).slice(0, 6);
  sheet(`<h2>Swap it for</h2><p class="quiet">These train the same muscles.</p>${list.map((e) => `<button class="pick-row" data-act="live-swap-to" data-id="${e.id}"><b>${esc(e.name)}</b><small>${"★".repeat(e.stars)} ${esc(e.feel)}</small></button>`).join("") || "<p>Nothing else fits your kit for this one.</p>"}`, { label: "Swap this move" });
}
function swapTo(id) {
  const it = item(), s = now(), ex = exercise(id), fresh = doseFor({ sets: Math.max(1, it.sets - it.log.length), lo: it.type === "load" ? it.lo : 8, hi: it.type === "load" ? it.hi : 12, minRir: it.minRir }, ex, s.person), aimed = { ...fresh, target: nextFor(fresh, s.person, s.sessions, where()) }, next = asItem(A.deload || A.rough ? { ...easeOff(aimed, s.person, A.rough ? LIGHTER : {}), sets: fresh.sets } : aimed);
  if (it.log.length) { it.sets = it.log.length; it.left = true; A.items.splice(A.at + 1, 0, next); A.at++; } else A.items[A.at] = next; A.rest = null; A.hold = null; held = null; closeSheet(); save(); render();
}
function askEnd() {
  const sets = A.items.reduce((n, x) => n + x.log.length, 0);
  sheet(sets ? `<h2>Finish here?</h2><p>${plural(sets, "set")} done. It counts, and the rest will keep.</p><button class="btn gold wide" data-act="live-finish">Save it</button><button class="btn wide" data-act="close-sheet">Keep going</button><button class="text-btn" data-act="live-bin">Throw this session away</button>`
    : `<h2>Stop before you start?</h2><p>No sets logged yet. It'll be here when you're ready.</p><button class="btn gold wide" data-act="close-sheet">Keep going</button><button class="btn wide" data-act="live-bin">Stop for now</button>`, { label: "Finish this session" });
}
function leave() { A = null; save(); held = null; stayAwake(false); closeSheet(); }

// Saves the session and says what it changed.
function finish() {
  const done = A.items.filter((x) => x.log.length), on = A.day, name = A.name, minutes = Math.max(1, Math.round((Date.now() - A.startedAt) / 60000)), first = !all("sessions").length; if (!done.length) { leave(); return goHome(); }
  const record = { id: `${on}-${A.startedAt.toString(36)}`, version: 1, source: { kind: "user" }, on, programmeId: A.programmeId, sessionKey: A.key, title: name, minutes: Math.min(minutes, 600), express: A.express, ...(A.deload ? { deload: true } : {}), ...(A.rough ? { roughDay: true } : {}), ...(A.readiness != null ? { readiness: A.readiness } : {}), startedAt: A.startedAt,
    sets: done.flatMap((x) => x.log.map((s) => (isCompound(exOf(x)) && x.clean !== null ? { ...s, clean: x.clean, fullRange: x.clean } : s))) };
  const r = put("sessions", record); if (!r.ok) return toast(r.problems[0].message); leave(); keepForGood(); summary(record, first, done);
}
function summary(record, first, done) {
  const s = now(), u = s.profile.units, week = inWeek(s.sessions, s.day).length, per = s.plan?.perWeek || 3;
  document.body.className = "is-summary"; $("#top").hidden = true; $("#base").hidden = true;
  const next = done.map((x) => { const ex = exercise(x.id), t = nextFor({ ...x, ex }, s.person, s.sessions, { programmeId: record.programmeId, key: record.sessionKey }); return `<li><b>${esc(ex.name)}</b><span>${esc([load(ex, t.kg, u), ex.type === "time" ? secs(t.reps) : ""].filter(Boolean).join(", ") || `${t.reps} reps`)}</span><small class="quiet">${esc(t.why)}</small></li>`; }).join("");
  $("#main").innerHTML = `<section class="counts"><p class="kicker">${esc(record.title)}</p><h1 tabindex="-1">${first ? "First one done." : "That counts."}</h1><p class="lead">${plural(record.sets.length, "set")} in ${plural(record.minutes, "minute")}. ${week >= per ? "That's your week kept." : `${week} of ${per} this week.`}</p>${weekDots(week, per)}
    ${first ? "<p>You turned up, and you've got numbers to build on. That's the hardest one out of the way.</p>" : ""}<h2>Next time</h2><ul class="next">${next}</ul></section><div class="ask-foot"><button class="btn gold wide" data-act="live-close">Done</button></div>`;
  $("h1").focus({ preventScroll: true }); scrollTo(0, 0);
}
export const weekDots = (done, per) => `<div class="week" role="img" aria-label="${done} of ${per} sessions this week">${Array.from({ length: Math.max(per, done) }, (_, i) => `<i class="${i < done ? "on" : ""}">${i < done ? icon("tick", 18) : ""}</i>`).join("")}</div>`;

on({
  "live-home": () => { stayAwake(false); goHome(); }, "live-end": askEnd, "live-finish": () => { closeSheet(); finish(); }, "live-bin": () => { leave(); goHome(); }, "live-close": () => goHome(),
  "live-log": (d) => logSet(d.v), "live-clean": (d) => { item().clean = d.v === "1"; if (d.v === "0") toast("That's fine. Same weight next time."); onward(); },
  "live-step": (d) => { read(); const it = item(), ex = exOf(it), u = now().profile.units, by = +d.by; if (d.f === "live-kg") it.kg = by > 0 ? stepUp(ex, it.kg || 0, u) : stepDown(ex, it.kg || 0, u); else if (it.type === "time") held = Math.max(0, (held ?? it.reps) + by * 5); else it.reps = Math.max(0, it.reps + by); save(); card(now(), it, ex); },
  "live-undo": () => { const it = item(); if (!it.log.length && A.at) A.at--; item().log.pop(); item().clean = null; A.rest = null; held = null; save(); drawn = ""; render(); },
  "live-swap": pickSwap, "live-swap-to": (d) => swapTo(d.id), "live-skip": () => { const it = item(); if (it.log.length) { it.sets = it.log.length; if (phase() === "clean") { A.rest = null; save(); return render(); } return onward(); } A.items.splice(A.at, 1); if (A.at >= A.items.length) A.at = A.items.length - 1; A.rest = null; if (A.items.every((x) => x.log.length >= x.sets)) return finish(); save(); drawn = ""; render(); },
  "rest-skip": () => { A.rest = null; save(); render(); }, "rest-by": (d) => { A.rest.end += +d.s * 1000; A.rest.total = Math.max(A.rest.total + +d.s, 1); save(); },
  "hold-start": () => { read(); held = null; const it = item(); A.hold = { total: it.reps, start: Date.now(), end: Date.now() + it.reps * 1000 }; save(); render(); }, "hold-stop": () => { held = Math.max(1, Math.round((Date.now() - A.hold.start) / 1000)); A.hold = null; save(); render(); },
});
onChange({ "live-field": (f, kind) => { if (kind === "change") { read(); save(); } } });
document.addEventListener("visibilitychange", () => { if (!document.hidden && document.body.classList.contains("is-live")) stayAwake(true); });
