// Sleep on Today: when to put the phone down tonight, and what helps around night shifts.
import { $, closeSheet, esc, on, sheet } from "../ui.js";
import { readJSON, writeJSON } from "../keys.js";
import { bedtimes, isTime, keepUp, NIGHTS, nightsFor, tipsFor, tomorrowOf, upFor } from "../engine/sleep.js";
import { now } from "../state.js";

let refresh = () => {}; export const onSleep = (fn) => { refresh = fn; };
const saved = () => readJSON("sleep") || {};
// Part of the evening card. Someone on nights gets their own card instead.
export function bedLines(s) {
  if (nightsFor(s.profile, s.marks, s.day) in NIGHTS && nightsFor(s.profile, s.marks, s.day) !== "after") return ""; const up = upFor(saved(), s.profile, s.marks, tomorrowOf(s.day)); if (!up) return '<button class="btn wide" data-act="sleep-up">When do you need to be up?</button>';
  const b = bedtimes(up, { age: s.person.age, coffee: s.rules.stimulants }); return `<div class="macros sleep">${[b.coffee && ["Last coffee", b.coffee], ["Phone down", b.down], ["Lights out", b.lights]].filter(Boolean).map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join("")}</div><p class="quiet small">That's ${String(b.hours).replace(".5", " and a half")} hours before you're up at ${up}. <button class="link" data-act="sleep-up">Change</button></p>`;
}
export function nightsCard(s) { const k = nightsFor(s.profile, s.marks, s.day); return k ? `<section class="card"><p class="kicker">${NIGHTS[k].title}</p><ul class="dotted">${tipsFor(k, s.rules.stimulants).map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>` : ""; }
on({
  "sleep-up": () => { const s = now(), day = tomorrowOf(s.day), up = upFor(saved(), s.profile, s.marks, day) || "07:00", recent = saved().recent || []; sheet(`<h2>Up at what time tomorrow?</h2>${recent.length > 1 ? `<div class="chips">${recent.map((t) => `<button class="btn small" data-act="sleep-set" data-t="${t}">${t}</button>`).join("")}</div>` : ""}<label class="field"><span class="field-name">Time</span><input class="date" type="time" id="up" step="300" value="${up}"></label><button class="btn gold wide" data-act="sleep-set">Save</button>`, { label: "When do you need to be up?" }); },
  "sleep-set": (d) => { const s = now(), t = d.t || $("#up")?.value?.slice(0, 5); if (!isTime(t)) return; writeJSON("sleep", keepUp(saved(), t, s.profile, s.marks, tomorrowOf(s.day))); closeSheet(); refresh(); },
});
