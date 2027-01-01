// Progress: the Totem, levels, bests, weight and every past session.
import { closeSheet, esc, on, part, plural, sheet, toast } from "../ui.js";
import { drop, get } from "../log.js";
import { exercise } from "../data/exercises.js";
import { shortDay } from "../dates.js";
import { now } from "../state.js";
import { bestOf } from "../engine/records.js";
import { isCompound } from "../engine/programmes.js";
import { bestLine } from "./session.js";
import { totemSection } from "./totem.js";
import { weekLine } from "./wins.js";
import { drawPotential, onRefresh as onPotential, potentialSection } from "./potential.js";
import { drawWeight, weightSection } from "./weight.js";
import { drawTape, onRefresh as onTape, ratingCard, tapeSection } from "./tape.js";
import { movesSection, onMoves } from "./moves.js";
import { checkInsSection } from "./past.js";
import { healthSection } from "./health.js";
import { drawScans, onScans, scanSection } from "./scans.js";
import { onScanned } from "./scan.js";
import { feelWord, setLine } from "./words.js";

// Best clean sets on the big lifts and the bodyweight moves, strongest evidence first.
function bestsSection(s) {
  const ids = [...new Set(s.sessions.flatMap((x) => x.sets.map((y) => y.exerciseId)))].filter((id) => { const e = exercise(id); return e && isCompound(e); }), list = ids.map((id) => ({ ex: exercise(id), best: bestOf(id, s.sessions) })).filter((x) => x.best).sort((a, b) => (b.best.on > a.best.on ? 1 : -1)).slice(0, 6); if (!list.length) return "";
  return `<section><h2>Your bests</h2><p class="quiet">Only clean, full reps count.</p>${list.map(({ ex, best }) => `<button class="line-row" data-act="ex-open" data-id="${ex.id}"><span><b>${esc(ex.name)}</b><small>${shortDay(best.on)}</small></span><b>${bestLine(best, ex, s.profile.units)}</b></button>`).join("")}</section>`;
}
let more = false;
export function html() {
  const s = now(), all = [...s.sessions].reverse(); if (!all.length) return `<h1>Progress</h1><p class="lead">Two sessions from now, this page gets interesting.</p>${part(potentialSection, s)}${part(healthSection, s)}${part(weightSection, s)}${part(tapeSection, s)}${part(ratingCard, s)}${part(movesSection, s)}${part(scanSection, s)}`;
  return `<h1>Progress</h1>${part(totemSection, s)}${part(weekLine, s)}${part(potentialSection, s)}${part(healthSection, s)}
    ${part(bestsSection, s)}${part(weightSection, s)}${part(tapeSection, s)}${part(ratingCard, s)}${part(movesSection, s)}${part(scanSection, s)}
    <section><h2>Sessions</h2><p class="quiet">${plural(all.length, "session")}, ${plural(all.reduce((n, x) => n + x.sets.length, 0), "set")}</p>${(more ? all : all.slice(0, 12)).map((x) => `<button class="line-row" data-act="past-open" data-id="${esc(x.id)}"><span><b>${esc(x.title || "Session")}</b><small>${shortDay(x.on)}${x.express ? ", short version" : ""}</small></span><span class="quiet">${plural(x.sets.length, "set")}</span></button>`).join("")}${all.length > 12 && !more ? `<button class="btn plain wide" data-act="past-more">Show them all</button>` : ""}</section>${part(checkInsSection, s)}`;
}
export const draw = () => { const s = now(); part(drawWeight, s); part(drawTape, s); part(drawScans, s); part(drawPotential); };
let refresh = () => {}; export const onRefresh = (fn) => { refresh = fn; onPotential(fn); onMoves(fn); onTape(fn); onScans(fn); onScanned(fn); }; document.addEventListener("measured", () => { if (document.body.classList.contains("on-progress")) refresh(); });
function open(id) {
  const x = get("sessions", id), u = now().profile.units, ids = [...new Set(x.sets.map((y) => y.exerciseId))];
  sheet(`<h2>${esc(x.title || "Session")}</h2><p class="quiet">${shortDay(x.on)}${x.minutes ? `, ${plural(x.minutes, "minute")}` : ""}</p>${ids.map((i) => { const ex = exercise(i); return `<div class="past"><b>${esc(ex?.name || i)}</b>${x.sets.filter((y) => y.exerciseId === i).map((y) => `<span>${esc(setLine(y, ex || {}, u))} <small class="quiet">${esc(y.feel ? feelWord(ex || {}, y.feel) : "")}</small></span>`).join("")}</div>`; }).join("")}<button class="text-btn" data-act="past-drop" data-id="${esc(id)}">Delete this session</button>`, { label: "A past session" });
}
on({ "past-open": (d) => open(d.id), "past-more": () => { more = true; refresh(); },
  "past-drop": (d, b) => { if (b.dataset.sure) { drop("sessions", d.id); closeSheet(); refresh(); return toast("Deleted."); } b.dataset.sure = "1"; b.textContent = "Tap again to delete it for good"; } });
