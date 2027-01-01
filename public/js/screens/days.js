// "Your next seven days", and telling the app what a day is like. One tap moves everything after it. What's been done stays put.
import { closeSheet, esc, icon, on, plural, sheet } from "../ui.js";
import { drop, get, put } from "../log.js";
import { addDays, DAY_NAMES, shortDay, weekday } from "../dates.js";
import { nextDays } from "../engine/week.js";
import { now } from "../state.js";

const AWAY = { ill: "Ill", holiday: "Holiday", offgrid: "Off-grid" };
const label = (day, today) => (day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : shortDay(day));
function line(d) {
  const f = d.facts, shift = f.night ? "Night shift" : f.working === true ? "Working" : f.working === false ? "Day off" : "";
  const [main, small] = d.kind === "done" ? [d.sessions.at(-1).title || "Done", "Done"] : d.kind === "away" ? [AWAY[d.why], "Your plan waits"] : d.kind === "train" ? [d.name, d.short === "night" ? "20 minutes, after your night shift" : d.short ? "20 minutes" : `About ${d.minutes} minutes`] : ["Rest", d.why === "busy" ? "You've got a lot on" : ""];
  return { main, small: [small, shift].filter(Boolean).join(" · ") };
}
// minutes: how long today really takes, easy weeks and short days included.
export function daysSection(s, minutes) {
  return `<section><h2>Your next seven days</h2><p class="quiet">Tap a day to change it. Nothing is ever doubled up.</p><div class="days">${nextDays(s).map((d) => { const l = line(d.day === s.day && d.kind === "train" && minutes ? { ...d, minutes, short: undefined } : d); return `<button class="line-row day-row ${d.kind}" data-act="day-open" data-day="${d.day}"${d.kind === "done" ? " disabled" : ""}><span class="day-name">${label(d.day, s.day)}</span><span><b>${esc(l.main)}</b>${l.small ? `<small>${esc(l.small)}</small>` : ""}</span>${icon(d.kind === "done" ? "tick" : "next", 20)}</button>`; }).join("")}</div></section>`;
}

function open(day) {
  const s = now(), m = get("dayLogs", day) || {}, f = nextDays({ ...s, days: 14 }).find((d) => d.day === day)?.facts || {}, is = (v) => (v === "normal" ? !m.away && m.free == null : v === "short" ? m.free === 20 : v === "busy" ? !m.away && m.free === 0 : m.away === v);
  const row = (v, name, sub) => `<button class="pick-row${is(v) ? " on" : ""}" data-act="day-set" data-day="${day}" data-v="${v}"><b>${name}</b>${sub ? `<small>${sub}</small>` : ""}</button>`;
  sheet(`<h2>${day === s.day ? "Today" : `${DAY_NAMES[weekday(day)]}`}</h2>${row("normal", "A normal day")}${row("short", "Only twenty minutes", "The biggest moves, and it counts the same")}${row("busy", "Can't train", "The same session moves to the next free day")}
    <button class="pick-row${f.night ? " on" : ""}" data-act="day-night" data-day="${day}"><b>${f.night ? "On nights" : "Night shift"}</b><small>${f.night ? "Tap to take it off" : "The day after gets an easier session"}</small></button><h3>Away</h3><div class="chips">${Object.entries(AWAY).map(([v, n]) => `<button class="btn small${is(v) ? " on" : ""}" data-act="day-away" data-day="${day}" data-v="${v}">${n}</button>`).join("")}</div>`, { label: "What's this day like?" });
}
function mark(day, change) {                                                  // an empty mark is taken out again, so a normal day leaves nothing behind
  const old = get("dayLogs", day) || { id: day, version: 1, source: { kind: "user" }, on: day }, next = { ...old, ...change }; for (const k of ["away", "free", "night"]) if (next[k] == null) delete next[k];
  Object.keys(next).length > 4 ? put("dayLogs", next) : drop("dayLogs", day);
}
let refresh = () => {}; export const onDays = (fn) => { refresh = fn; };
const done = () => { closeSheet(); refresh(); };
on({
  "day-open": (d) => open(d.day),
  "day-set": (d) => { mark(d.day, { away: null, free: { normal: null, short: 20, busy: 0 }[d.v] }); done(); },
  "day-night": (d) => { const s = now(), f = nextDays({ ...s, days: 14 }).find((x) => x.day === d.day)?.facts; mark(d.day, { night: !f?.night }); done(); },
  "day-away": (d) => sheet(`<h2>${AWAY[d.v]}</h2><p>For how long, from ${d.day === now().day ? "today" : DAY_NAMES[weekday(d.day)]}? It won't count against anything.</p><div class="chips">${[1, 3, 7, 14].map((n) => `<button class="btn small" data-act="day-away-set" data-day="${d.day}" data-v="${d.v}" data-n="${n}">${n === 7 ? "A week" : n === 14 ? "Two weeks" : plural(n, "day")}</button>`).join("")}</div>`, { label: AWAY[d.v] }),
  "day-away-set": (d) => { for (let i = 0; i < +d.n; i++) mark(addDays(d.day, i), { away: d.v, free: null }); done(); },
});
