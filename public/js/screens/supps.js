// Supplements on Eat and Today. Honest about how little most of them do, and a few ticks a day for the ones someone takes.
import { closeSheet, esc, icon, on, onChange, sheet } from "../ui.js";
import { get, put } from "../log.js";
import { readJSON, writeJSON } from "../keys.js";
import { SOURCES, supplement, TIERS } from "../data/supplements.js";
import { doseFor, listFor, scheduleFor, stopFor, TRAIN } from "../engine/supplements.js";
import { bedtimes, tomorrowOf, upFor } from "../engine/sleep.js";
import { dayKind } from "../engine/week.js";
import { now } from "../state.js";

let refresh = () => {}; export const onSupps = (fn) => { refresh = fn; };
const saved = () => ({ take: [], ok: [], when: "", ...readJSON("supps") }), save = (change) => writeJSON("supps", { ...saved(), ...change });
const ctx = (s) => ({ person: s.person, food: s.profile.food, ok: saved().ok });
function today(s) { const d = dayKind(s), up = upFor(readJSON("sleep") || {}, s.profile, s.marks, tomorrowOf(s.day)); return scheduleFor({ ...saved(), ...ctx(s), lights: up ? bedtimes(up, { age: s.person.age }).lights : null, training: d.kind === "train" || d.kind === "done", night: !!d.facts?.night }); }
const dose = (x, s) => (s.rules.hideNumbers ? "" : doseFor(x, s.person.weight)), month = (s) => +s.day.slice(5, 7), short = (x, s) => (x.id === "vitamin_d" && month(s) > 3 && month(s) < 10 ? "Most people can stop until October" : dose(x, s) ? `About ${dose(x, s)} for you` : x.take.split(/[.,]/)[0]);

// A few ticks on Today, only for someone who takes something.
export function suppsToday(s) {
  const list = today(s); if (!list.length) return ""; const done = s.marks.find((m) => m.on === s.day)?.taken || {};
  return `<section class="wins supps"><div class="between"><h3>Supplements</h3><button class="text-btn" data-act="supp-list">Change</button></div>${list.map((g) => `<p class="slot">${g.name}</p>${g.items.map((x) => `<button class="tick-row" aria-pressed="${!!done[x.id]}" data-act="supp-tick" data-id="${x.id}"><i>${icon("tick", 20)}</i><span><b>${esc(x.name)}</b><small>${esc(short(x, s))}</small></span></button>`).join("")}${g.not.map((x) => `<p class="quiet small">No ${esc(x.name[0].toLowerCase() + x.name.slice(1))} today. ${saved().when ? "It would still be in you at bedtime." : "Tell us when you train, and we'll say when it's fine."}</p>`).join("")}`).join("")}</section>`;
}
export function suppsSection(s) {
  const mine = saved().take.map(supplement).filter(Boolean); return `<section><h2>Supplements</h2><p>Food, training and sleep do nearly all the work. These can help a little. Most people need two or three at most.</p>${mine.length ? `<p class="quiet">You take ${esc(mine.map((x) => x.name[0].toLowerCase() + x.name.slice(1)).join(", "))}.</p>` : ""}<button class="btn" data-act="supp-list">${mine.length ? "Change what you take" : "See what's worth it"}</button></section>`;
}
function list() {
  const s = now(), c = ctx(s), take = saved().take, all = listFor(c), row = (x) => { const no = stopFor(x, c).why; return `<button class="line-row${no ? " off" : ""}" data-act="supp-open" data-id="${x.id}"><span><b>${esc(x.name)}</b><small>${esc(no || x.for || x.why)}</small></span>${take.includes(x.id) && !no ? icon("tick", 22) : icon("next", 20)}</button>`; };
  sheet(`<h2>Supplements</h2><p class="quiet">Sixty of them, sorted by what they're worth. Tap one to see how to take it.</p>${Object.entries(TIERS).map(([t, [name, about]]) => `<h3>${name}</h3><p class="quiet small">${about}</p>${all.filter((x) => x.tier === t).map(row).join("")}`).join("")}<p class="note">If you take medicine, are pregnant or have a health condition, ask your pharmacist before you start any of them. None of them takes the place of a medicine. Tested in your sport? Only buy batch-tested products.</p>`, { label: "Supplements", kind: "tall" });
}
function open(id) {
  const s = now(), x = supplement(id), c = ctx(s), st = stopFor(x, c), mine = saved().take.includes(id) && !st.why, d = dose(x, s), train = x.slot === "train", takes = ["A", "B"].includes(x.tier);
  sheet(`<p class="kicker">${TIERS[x.tier][0]}</p><h2>${esc(x.name)}</h2>${takes ? `<p class="lead">${esc(x.for)}.</p><p>${esc(x.take)}</p>${d && !st.why ? `<p class="big">About ${d} <small>for you</small></p>` : ""}` : `<p class="lead">${esc(x.why)}</p>`}${st.why ? `<p class="note">${esc(st.why)}</p>${st.ask ? `<button class="btn wide" data-act="supp-ok" data-id="${id}">They say it's fine</button>` : ""}` : takes && x.slot ? `<label class="switch"><span><b>I take this</b><small>Adds a tick to Today</small></span><input type="checkbox" role="switch" data-on="supp-take" data-id="${id}"${mine ? " checked" : ""}></label>${train ? `<fieldset class="group"><legend>When do you usually train?</legend><div class="chips">${Object.entries(TRAIN).map(([k, [name]]) => `<button class="mini${saved().when === k ? " on" : ""}" aria-pressed="${saved().when === k}" data-act="supp-when" data-v="${k}" data-id="${id}">${name}</button>`).join("")}</div></fieldset>` : ""}` : ""}
    <p class="quiet small">Where this comes from: ${esc(x.src.map((k) => SOURCES[k]).join("; "))}.</p><button class="btn plain wide" data-act="supp-list">Back to the list</button>`, { label: x.name });
}
on({
  "supp-list": list, "supp-open": (d) => open(d.id), "supp-ok": (d) => { save({ ok: [...new Set([...saved().ok, d.id])] }); open(d.id); }, "supp-when": (d) => { save({ when: d.v }); open(d.id); refresh(); },
  "supp-tick": (d) => { const s = now(), old = get("dayLogs", s.day) || { id: s.day, version: 1, source: { kind: "user" }, on: s.day }; put("dayLogs", { ...old, taken: { ...old.taken, [d.id]: !old.taken?.[d.id] } }); refresh(); }, "supp-close": () => { closeSheet(); refresh(); },
});
onChange({ "supp-take": (f, kind) => { if (kind !== "change") return; const t = saved().take.filter((x) => x !== f.dataset.id); save({ take: f.checked ? [...t, f.dataset.id] : t }); refresh(); } });
