// The Totem on Progress: blocks carved so far, what the next one needs, and the five patterns behind it.
import { esc, icon, on, plural, sheet } from "../ui.js";
import { shortDay } from "../dates.js";
import { THREE } from "../engine/levels.js";
import { LEVELS, lines, loadFor, repLines } from "../engine/strength.js";
import { roundDown } from "../engine/loads.js";
import { exercise } from "../data/exercises.js";
import { TREES } from "../data/skills.js";
import { treeState } from "../engine/skills.js";
import { totemArt } from "../totem.js";
import { rank } from "../rank.js";
import { now } from "../state.js";
import { weight } from "../units.js";

const MAIN = { squat: "barbell-squat", hinge: "deadlift", push: "flat-barbell-bench", overhead: "barbell-press", pull: "barbell-row" }, REPS = { push: ["pushUps", "push-up"], pull: ["pullUps", "pull-up"] };
// "45 kg × 5", a weight most people would really do, rather than a one-rep max nobody needs to test
const five = (k, kg, p) => `${weight(roundDown(exercise(MAIN[k]), loadFor(kg, 5), p.units), p.units)} × 5`;
const row = (ok, text) => `<li class="${ok ? "ok" : ""}"><i>${ok ? icon("tick", 16) : ""}</i><span>${text}</span></li>`;
function strengthWords(r) {
  const t = r.totem, to = t.next, L = Math.floor(to.score / 100), up = r.patterns.filter((x) => x.score < to.score).sort((a, b) => b.score - a.score), short = THREE - (5 - up.length); if (t.needs.strength) return "Strong enough already";
  return to.score > 300 ? "One more pattern to Elite" : `${short === 1 ? "One more pattern" : `${short} more patterns`} ${to.score % 100 ? "a bit stronger" : `to ${LEVELS[L]}`}. ${up[0].name} is closest`;
}
export function totemSection(s) {
  const r = rank(s), t = r.totem, last = r.milestones.slice(-3).reverse();
  return `<section class="pole-card">${totemArt(t.n, t.share)}<div><p class="kicker">Your Totem</p><h2>${t.now ? t.now.name : "Nothing carved yet"}</h2>${t.next ? `<p><b>Next: ${t.next.name}</b></p><ul class="needs">${row(t.needs.strength, strengthWords(r))}${row(!t.needs.weeks, t.needs.weeks ? `${plural(r.kept, "week")} kept of ${t.next.weeks}` : `${plural(t.next.weeks, "week")} kept`)}</ul>` : "<p>All twelve. There's nothing left to carve.</p>"}<p class="quiet small">Strength says how high it can go. Weeks kept carve it. Nothing ever comes off.</p></div></section>
    <section><div class="between"><h2>${r.level}</h2><span class="quiet">${r.index < 3 ? `${r.at} of ${THREE} to ${LEVELS[r.index + 1]}` : "The top level"}</span></div><div class="patterns">${r.patterns.map((x) => `<button data-act="pattern" data-id="${x.id}"><b>${x.name}</b><span class="bar" role="img" aria-label="${x.level === 3 ? "Elite" : `${Math.round(x.score % 100)}% of the way to ${LEVELS[x.level + 1]}`}"><i style="width:${x.level === 3 ? 100 : Math.max(3, x.score % 100)}%"></i></span><small>${LEVELS[x.level]}</small></button>`).join("")}</div></section>
    ${last.length ? `<section><h2>Milestones</h2>${last.map((m) => `<div class="between past-row"><b>${esc(m.name)}</b><span class="quiet">${shortDay(m.on)}</span></div>`).join("")}${r.milestones.length > 3 ? `<button class="text-btn left" data-act="milestones">See all ${r.milestones.length}</button>` : ""}</section>` : ""}`;
}
on({
  pattern: (d) => { const s = now(), p = s.person, x = rank(s).patterns.find((y) => y.id === d.id), L = lines(d.id, p), reps = REPS[d.id] && repLines(REPS[d.id][0], p);
    sheet(`<h2>${x.name}</h2><p>Hit a line clean on two different days and it's yours for good.</p><dl class="facts">${L.map((kg, i) => `<div><dt>${LEVELS[i + 1]}</dt><dd>${x.level > i ? `${icon("tick", 18)} ` : ""}${five(d.id, kg, p)}${reps ? `, or ${reps[i]} ${REPS[d.id][1]}s` : ""}</dd></div>`).join("")}</dl><p class="quiet">${esc(exercise(MAIN[d.id]).name)}, full range. ${p.weight ? "The lines are set for your size and age." : "Add your weight in Settings and we'll set the lines for your size."} Close cousins count too, like dumbbells for the bar, for a little less.</p>${x.level < 3 && x.once >= (x.level + 1) * 100 ? `<p class="note">You've hit ${LEVELS[x.level + 1]} once. One more clean day makes it official.</p>` : ""}`, { label: x.name }); },
  milestones: () => sheet(`<h2>Milestones</h2>${[...rank(now()).milestones].reverse().map((m) => `<div class="between past-row"><b>${esc(m.name)}</b><span class="quiet">${shortDay(m.on)}</span></div>`).join("")}`, { label: "Milestones", kind: "tall" }),
});
// What a session just earned, compared with the moment before it: a block, a level or a milestone.
export function earned(s, id) {
  const a = rank(s, s.sessions.filter((x) => x.id !== id)), b = rank(s), out = {}; if (b.totem.n > a.totem.n && s.sessions.length > 1) out.block = b.totem; if (b.index > a.index) out.level = b.level;
  const was = s.sessions.filter((x) => x.id !== id); out.steps = TREES.flatMap((t) => { const x = treeState(t, was, s.person, true), y = treeState(t, s.sessions, s.person, true); return y.passed > x.passed ? [y.steps[y.passed - 1]] : []; });
  const had = new Set(a.milestones.map((m) => m.id)); out.milestones = b.milestones.filter((m) => !had.has(m.id) && m.id !== "one" && !m.id.startsWith("run")); return out;
}
