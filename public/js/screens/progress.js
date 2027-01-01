// Progress: what's been done. Levels, strength lines and trends join it in later jobs.
import { closeSheet, esc, on, plural, sheet, toast } from "../ui.js";
import { drop, get } from "../log.js";
import { exercise } from "../data/exercises.js";
import { shortDay } from "../dates.js";
import { inWeek } from "../engine/today.js";
import { now } from "../state.js";
import { weekDots } from "./session.js";
import { drawWeight, weightSection } from "./weight.js";
import { feelWord, setLine } from "./words.js";

let more = false;
export function html() {
  const s = now(), all = [...s.sessions].reverse(), week = inWeek(s.sessions, s.day).length; if (!all.length) return `<h1>Progress</h1><p class="lead">Two sessions from now, this page gets interesting.</p>${weightSection(s)}`;
  return `<h1>Progress</h1><section class="card"><div class="between"><div><h3>This week</h3><p class="quiet">${week} of ${plural(s.plan.perWeek, "session")}</p></div>${weekDots(week, s.plan.perWeek)}</div></section>
    ${weightSection(s)}
    <section><h2>Sessions</h2><p class="quiet">${plural(all.length, "session")}, ${plural(all.reduce((n, x) => n + x.sets.length, 0), "set")}</p>${(more ? all : all.slice(0, 12)).map((x) => `<button class="line-row" data-act="past-open" data-id="${esc(x.id)}"><span><b>${esc(x.title || "Session")}</b><small>${shortDay(x.on)}${x.express ? ", short version" : ""}</small></span><span class="quiet">${plural(x.sets.length, "set")}</span></button>`).join("")}${all.length > 12 && !more ? `<button class="btn plain wide" data-act="past-more">Show them all</button>` : ""}</section>`;
}
export const draw = () => drawWeight(now());
let refresh = () => {}; export const onRefresh = (fn) => { refresh = fn; }; document.addEventListener("measured", () => { if (document.body.classList.contains("on-progress")) refresh(); });
function open(id) {
  const x = get("sessions", id), u = now().profile.units, ids = [...new Set(x.sets.map((y) => y.exerciseId))];
  sheet(`<h2>${esc(x.title || "Session")}</h2><p class="quiet">${shortDay(x.on)}${x.minutes ? `, ${plural(x.minutes, "minute")}` : ""}</p>${ids.map((i) => { const ex = exercise(i); return `<div class="past"><b>${esc(ex?.name || i)}</b>${x.sets.filter((y) => y.exerciseId === i).map((y) => `<span>${esc(setLine(y, ex || {}, u))} <small class="quiet">${esc(y.feel ? feelWord(ex || {}, y.feel) : "")}</small></span>`).join("")}</div>`; }).join("")}<button class="text-btn" data-act="past-drop" data-id="${esc(id)}">Delete this session</button>`, { label: "A past session" });
}
on({ "past-open": (d) => open(d.id), "past-more": () => { more = true; refresh(); },
  "past-drop": (d, b) => { if (b.dataset.sure) { drop("sessions", d.id); closeSheet(); refresh(); return toast("Deleted."); } b.dataset.sure = "1"; b.textContent = "Tap again to delete it for good"; } });
