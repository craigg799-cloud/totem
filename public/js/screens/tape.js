// The tape on Progress: every part someone measures, drawn over time, and left against right. The build rating sits here too, behind its switch in settings.js.
import { esc, on, plural } from "../ui.js";
import { all } from "../log.js";
import { addDays, shortDay } from "../dates.js";
import { SETTINGS } from "../settings.js";
import { chartBox, drawChart } from "../chart.js";
import { change, history, PARTS, sides } from "../engine/tape.js";
import { rating } from "../engine/build.js";
import { latest } from "../engine/movement.js";
import { length } from "../units.js";
import { rank } from "../rank.js";
import { join } from "./words.js";

let picked = ""; let refresh = () => {}; export const onRefresh = (fn) => { refresh = fn; };
const measured = () => PARTS.map((p) => ({ ...p, list: history(all("measurements"), p) })).filter((p) => p.list.length), showing = (have) => have.find((p) => p.id === picked) || have[0];

export function tapeSection(s) {
  if (s.rules.hideNumbers) return ""; const add = '<button class="btn wide" data-act="tape">Add the tape</button>', have = measured(), u = s.profile.units; if (!have.length) return `<section><h2>The tape</h2><p class="quiet">Once a month is plenty. It sees what the scales can't.</p>${add}</section>`;
  const p = showing(have), end = p.list.at(-1), c = change(p.list), two = sides(all("measurements"), p), half = p.id === "waist" && s.rules.bodyRatings && s.person.height ? s.person.height / 2 : 0;
  return `<section><h2>The tape</h2>${have.length > 1 ? `<div class="chips" role="group" aria-label="Which part">${have.map((x) => `<button class="mini${x === p ? " on" : ""}" aria-pressed="${x === p}" data-act="tape-part" data-id="${x.id}">${x.name}</button>`).join("")}</div>` : ""}
    <p class="big">${length(end.y, u)} <small>${p.keys.length > 1 && two ? "average, " : ""}${shortDay(end.on)}</small></p>${c ? `<p>${c.same ? "About the same" : `${c.by < 0 ? "Down" : "Up"} ${length(Math.abs(c.by), u)}`} since ${shortDay(c.from)}.</p>` : `<p class="quiet">That's where you start from. Measure again in about a month.</p>`}
    ${p.list.length > 2 ? chartBox("tape-chart", `${p.name}, ${length(p.list[0].y, u)} on ${shortDay(p.list[0].on)} and ${length(end.y, u)} on ${shortDay(end.on)}`) : ""}
    ${half ? `<p class="quiet">${end.y < half ? "That's under half your height, right where you want it." : `Half your height is ${length(half, u)}. That's the line worth heading for.`}</p>` : ""}${two ? `<p class="quiet">Left ${length(two.left, u)}, right ${length(two.right, u)}. ${two.behind ? `Start ${p.lifts} sets with your ${two.behind} side, and match it on the other.` : "Level, as far as a tape can tell."}</p>` : ""}${add}</section>`;
}
export function drawTape(s) { if (s.rules.hideNumbers) return; const have = measured(), p = have.length && showing(have); if (p && p.list.length > 2) drawChart("tape-chart", { line: p.list, show: (cm) => length(cm, s.profile.units) }); }
on({ "tape-part": (d) => { picked = d.id; refresh(); } });

// ---- the build rating, as things stood on a given day
const NAMES = { size: "Size", proportion: "Shape", symmetry: "Left and right", posture: "How you move", waist: "Waist", strength: "Strength" };
const WIN = { size: "Size is your quickest win. Steady lifting and enough food do it.", proportion: "Your lats and side delts are the quickest win for your shape.", symmetry: "Starting one-sided sets with the smaller side is your quickest win.", posture: "Your movement drills are the quickest win.", waist: "Walking and steady lifting are your quickest win.", strength: "One more strong pattern is your quickest win." };
function asOf(s, day) {
  const list = all("measurements").filter((m) => m.on <= day), tape = Object.assign({}, ...list.map((m) => m.tapeCm || {})), weighed = list.filter((m) => m.weightKg), week = weighed.filter((m) => m.on > addDays(weighed.at(-1).on, -7));
  return rating({ person: { ...s.person, waist: tape.waist, neck: tape.neck, hips: tape.hips, ...(week.length ? { weight: week.reduce((n, m) => n + m.weightKg, 0) / week.length } : {}) }, tape, moves: latest(all("postureTests").filter((m) => m.on <= day)), scan: all("scans").filter((m) => m.on <= day).at(-1) || null, strength: rank(s, s.sessions.filter((x) => x.on <= day)).score });
}
export function ratingCard(s) {
  if (!SETTINGS.rating) return ""; const r = asOf(s, s.day); if (!r) return ""; if (r.missing.length) return `<section class="card"><p class="kicker">Your build</p><p>To see it, add ${esc(join(r.missing))}.</p></section>`;
  const days = [...new Set(all("measurements").filter((m) => m.tapeCm && m.on <= addDays(s.day, -21)).map((m) => m.on))].sort().reverse(), was = days.slice(0, 6).map((on) => ({ on, r: asOf(s, on) })).find((x) => x.r && !x.r.missing.length);
  return `<section class="card build"><p class="kicker">Your build</p><p class="big">${r.score} <small>out of 100, ${r.name}</small></p>${was ? `<p class="quiet">You were at ${was.r.score} on ${shortDay(was.on)}.</p>` : ""}<div class="patterns">${r.parts.map((p) => `<div><b>${NAMES[p.id]}</b><span class="bar" role="img" aria-label="${plural(p.score, "point")} out of 100"><i style="width:${Math.max(3, p.score)}%"></i></span><small>${p.score}</small></div>`).join("")}</div><p>${WIN[r.win]}</p><p class="quiet small">It's measured against your own goal, and only ever compared with you.</p></section>`;
}
