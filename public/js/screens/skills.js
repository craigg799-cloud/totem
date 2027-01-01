// Skill trees on Train: five ladders, where they are on each, and a short practice to start.
import { addIcons, closeSheet, esc, icon, on, plural, sheet } from "../ui.js";
import { shortDay } from "../dates.js";
import { kitName } from "../data/equipment.js";
import { tree } from "../data/skills.js";
import { allTrees, DAYS, skillDay, treeState } from "../engine/skills.js";
import { nextFor } from "../engine/progress.js";
import { hasPlus } from "../plus.js";
import { now } from "../state.js";
import { active, begin, open } from "./session.js";
import { canSee, tag } from "./plus.js";
import { exerciseSheet } from "./train.js";
import { secs, stars } from "./words.js";

addIcons({ lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>' });
const plus = () => hasPlus("skills"), asks = (s) => `${s.standard.sets} × ${s.standard.seconds ? secs(s.need) : s.need}${s.ex.perSide ? " each side" : ""}`;
const state = (id, s = now()) => treeState(tree(id), s.sessions, s.person, plus());

export function skillsSection(s) {
  if (s.rules.gentle) return ""; return `<section><h2>Skill trees</h2><p class="quiet">Learn to move your own body. A step is yours after two clean days.</p><div class="trees">${allTrees(s.sessions, s.person, plus()).map((t) => `<button class="line-row" data-act="tree" data-id="${t.id}"><span><b>${t.name}</b><small>${t.now ? esc(t.now.ex.name) : t.passed === t.steps.length ? "All done" : "Every free step passed"}</small></span><span class="pips" role="img" aria-label="${t.passed} of ${t.steps.length} steps">${t.steps.map((x) => `<i class="${x.passed ? "on" : x.now ? "now" : ""}"></i>`).join("")}</span></button>`).join("")}</div></section>`;
}
function page(id) {
  const t = state(id), left = t.steps.some((x) => x.locked && !x.passed);
  sheet(`<h2>${t.name}</h2><p class="quiet">${esc(t.about)}.</p>${t.now ? `<button class="btn gold wide" data-act="skill-go" data-id="${id}">Practise ${esc(t.now.ex.name.toLowerCase())}</button>` : left ? `<p class="note">You've passed every free step.</p>` : '<p class="note">Every step passed. Go and show someone.</p>'}
    <ol class="ladder">${t.steps.map((x) => `<li class="${x.passed ? "on" : x.now ? "now" : ""}"><button data-act="step" data-id="${id}" data-n="${x.step}"><i>${x.passed ? icon("tick", 18) : x.locked ? icon("lock", 16) : x.step}</i><span><b>${esc(x.ex.name)}</b><small>${asks(x)}${x.passed ? (x.on ? `, passed ${shortDay(x.on)}` : "") : x.met.length ? `, ${x.met.length} of ${DAYS} days` : ""}</small></span>${x.locked && canSee() ? tag : stars(x.stars)}</button></li>`).join("")}</ol>`, { label: `${t.name} tree`, kind: "tall" });
}
function step(id, n) {
  const t = state(id), x = t.steps[n - 1], need = x.ex.equipment.filter((e) => e).map(kitName).join(", ").toLowerCase();
  const act = x.locked ? (canSee() ? `<button class="btn wide" data-act="plus-open">${tag} Part of Plus</button>` : "") : x.sore ? '<p class="quiet">This one loads a sore spot, so leave it for now.</p>' : !x.kit ? `<p class="quiet">You need: ${esc(need)}. Add it in Settings if you've got one.</p>` : !x.can ? '<p class="quiet">Work through the ones below first.</p>' : `<button class="btn gold wide" data-act="skill-go" data-id="${id}" data-n="${n}">Practise this one</button>`;
  exerciseSheet(x.ex.id, `<p class="lead">To pass: ${asks(x)}, clean, on ${plural(DAYS, "day")}.</p>${x.met.length === 1 && !x.passed ? '<p class="note">One day done. One more makes it yours.</p>' : ""}${act}`, `<button class="text-btn" data-act="tree" data-id="${id}">Back to ${t.name.toLowerCase()}</button>`);
}
on({
  tree: (d) => page(d.id), step: (d) => step(d.id, +d.n),
  "skill-go": (d) => { if (active()) { closeSheet(); return open(); } const s = now(), first = d.n ? state(d.id).steps[+d.n - 1] : undefined, day = skillDay(d.id, s.sessions, s.person, plus(), (it) => nextFor(it, s.person, s.sessions, { programmeId: "skills", key: d.id, day: s.day }), first); closeSheet(); begin(day); },
});
