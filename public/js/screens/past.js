// Past check-ins on Progress: one line a week, and what was decided that week when you tap it.
import { esc, icon, on, plural, sheet } from "../ui.js";
import { all, get } from "../log.js";
import { shortDay } from "../dates.js";
import { now } from "../state.js";
import { kgToLb, num } from "../units.js";

const say = (kg, u) => (u === "imperial" ? `${num(kgToLb(kg))} lb` : `${num(kg)} kg`), FEW = 4; let more = false;
const week = (c) => `Week to ${shortDay(c.weekOf)}`, done = (c) => `${c.sessions.done} of ${plural(c.sessions.planned, "session")}`;
function rows(s, list) { return list.map((c) => `<button class="line-row" data-act="ci-past" data-id="${esc(c.id)}"><span><b>${week(c)}</b><small>${[done(c), !s.rules.hideNumbers && c.averageKg && `${say(c.averageKg, s.profile.units)} on average`].filter(Boolean).join(", ")}</small></span>${icon("next", 20)}</button>`).join(""); }
export function checkInsSection(s) { const list = [...all("checkIns")].reverse(); return list.length ? `<section id="past-checks"><h2>Check-ins</h2>${rows(s, more ? list : list.slice(0, FEW))}${list.length > FEW && !more ? '<button class="btn plain wide" data-act="ci-past-all">Show them all</button>' : ""}</section>` : ""; }
on({
  "ci-past-all": () => { more = true; document.querySelector("#past-checks").outerHTML = checkInsSection(now()); },
  "ci-past": (d) => {
    const c = get("checkIns", d.id), s = now(), u = s.profile.units, e = c.energy, r = c.readinessAverage, show = !s.rules.hideNumbers, kcal = (n) => `${n.toLocaleString("en-GB")} kcal`;
    sheet(`<h2>${week(c)}</h2><dl class="facts"><div><dt>Sessions</dt><dd>${done(c)}</dd></div>${show && c.averageKg ? `<div><dt>Average weight</dt><dd>${say(c.averageKg, u)}</dd></div>` : ""}${show && c.trendPctPerWeek != null ? `<div><dt>Trend</dt><dd>${Math.abs(c.trendPctPerWeek) < 0.05 ? "Steady" : `${c.trendPctPerWeek < 0 ? "Down" : "Up"} ${num(Math.abs(c.trendPctPerWeek), 1)}% a week`}</dd></div>` : ""}${show && e?.after ? `<div><dt>Food</dt><dd>${e.before && e.before !== e.after ? `${kcal(e.before)}, then ${kcal(e.after)}` : `${kcal(e.after)} a day`}</dd></div>` : ""}${r != null ? `<div><dt>How you felt</dt><dd>${r >= 70 ? "Good" : r >= 45 ? "Normal" : "Rough"}</dd></div>` : ""}</dl>${show && e?.why ? `<p class="quiet">${esc(e.why)}</p>` : ""}`, { label: "A past check-in" });
  },
});
