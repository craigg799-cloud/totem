// The posture scan on Progress: the way in, then the last scan in plain words, what's really changed, and moves that may help. It never sees a picture.
import { esc, on } from "../ui.js";
import { all } from "../log.js";
import { addDays, shortDay } from "../dates.js";
import { hasPlus } from "../plus.js";
import { chartBox, drawChart } from "../chart.js";
import { band, EVERY, mayHelp, MEASURES, moved } from "../engine/scan.js";
import { exercise } from "../data/exercises.js";
import { usable } from "../library.js";
import { num } from "../units.js";
import { SETTINGS } from "../settings.js";
import { PACK } from "../scan/pack.js";
import { hasCamera } from "../scan/camera.js";
import { canRun } from "../scan/engine.js";
import { tag } from "./plus.js";

let refresh = () => {}, picked = ""; export const onScans = (fn) => { refresh = fn; };
const WORDS = { line: "In line", slight: "Slightly off", work: "Worth some work" }, KNEES = { line: "Over your feet", slight: "Coming in a little", work: "Coming in" };
// Only a line that's off gets a number. Nobody is told they're two degrees out.
export function about(id, v) { const b = band(id, v); if (MEASURES[id].unit === "gap") return KNEES[b]; if (b === "line") return WORDS.line; const n = Math.round(Math.abs(v)); return `${WORDS[b]}, about ${MEASURES[id].unit === "pct" ? `${n}% forward` : id === "headForwardDeg" ? `${n}° forward` : `${n}° lower on your ${v > 0 ? "right" : "left"}`}`; }
const CHANGE = { same: "no real change since", closer: "closer than on", further: "a bit further than on" };
// Offered when this build has the scanner, the phone can run it, and nothing in their health answers rules it out.
export const canScan = (s) => !!PACK && SETTINGS.beta.scanner && s.rules.scanner && hasCamera() && canRun();
const button = (words, plain) => `<button class="${plain ? "text-btn left" : "btn wide"}" data-act="scan-open">${words}</button>`;
export function scanSection(s) {
  const list = all("scans"), last = list.at(-1), can = canScan(s); if (!s.rules.scanner) return ""; if (!last) return can ? `<section id="scans"><h2>Posture scan <span class="tag">Beta</span></h2><p>Your camera checks how level you stand, where your head and shoulders sit, and what your knees do in a squat. It takes two or three minutes, and no picture is ever kept.</p>${button("Scan my posture")}</section>` : ""; const was = list.at(-2)?.engine === last.engine ? list.at(-2) : undefined, due = addDays(last.on, EVERY), help = mayHelp(last, (id) => { const e = exercise(id); return e && usable(e, s.person); }), plus = hasPlus("scanHistory"), ids = Object.keys(last.measures).filter((id) => MEASURES[id]), now = ids.includes(picked) ? picked : ids[0], many = list.filter((x) => x.measures[now]).length > 2;
  return `<section id="scans"><h2>Posture scan <span class="tag">Beta</span></h2><p class="quiet">${shortDay(last.on)}. A rough camera reading, not a diagnosis. It can't judge muscle, body-fat, your spine, or whether something hurts.</p>${ids.map((id) => { const m = moved(id, was?.measures[id], last.measures[id]); return `<div class="line-row still-row"><span><b>${MEASURES[id].name}</b><small>${about(id, last.measures[id].value)}${m && plus ? `, ${CHANGE[m]} ${shortDay(was.on)}` : ""}</small></span></div>`; }).join("")}
    ${help.length ? `<h3>Moves that may help</h3><div class="pair">${help.map((h) => `<button class="btn small" data-act="ex-open" data-id="${h.id}">${esc(exercise(h.id).name)}</button>`).join("")}</div>` : ""}
    ${plus && many ? `<div class="chips" role="group" aria-label="Which line">${ids.map((id) => `<button class="mini${id === now ? " on" : ""}" aria-pressed="${id === now}" data-act="scan-line" data-id="${id}">${MEASURES[id].name}</button>`).join("")}</div>${chartBox("scan-chart", `${MEASURES[now].name} over ${list.length} scans`)}<p class="quiet small">The shaded part is how much your own readings wobble. A change inside it isn't a change.</p>` : !plus && was ? `<p class="quiet">Past scans and how they've changed ${tag}</p>` : ""}<p class="quiet">${due <= s.day ? "It's been four weeks. Scan again whenever suits you." : `Next one from ${shortDay(due)}. Bodies change slowly, so sooner won't tell you more.`}</p>${can ? button(due <= s.day ? "Scan again" : "Scan again now", due > s.day) : ""}</section>`;
}
export function drawScans(s) {
  const list = all("scans"), last = list.at(-1); if (!last || !hasPlus("scanHistory")) return; const ids = Object.keys(last.measures).filter((id) => MEASURES[id]), id = ids.includes(picked) ? picked : ids[0], l = list.filter((x) => x.measures[id]).map((x) => ({ on: x.on, ...x.measures[id] })); if (l.length < 3) return; const u = MEASURES[id].unit;
  drawChart("scan-chart", { line: l.map((x) => ({ on: x.on, y: x.value })), band: l.map((x) => ({ on: x.on, lo: x.value - x.spread, hi: x.value + x.spread })), show: (v) => (u === "gap" ? num(v, 2) : `${num(v)}${u === "pct" ? "%" : "°"}`) });
}
on({ "scan-line": (d) => { picked = d.id; refresh(); } });
