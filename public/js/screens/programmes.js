// Every programme, and a page for each: what it is, what a week looks like with your kit, and how to start it.
import { closeSheet, esc, on, plural, sheet, toast } from "../ui.js";
import { PROGRAMMES, programme } from "../data/programmes.js";
import { INSPIRED, NOTE, NOTE_TWO } from "../data/inspired.js";
import { allowed, fill, runs } from "../engine/programmes.js";
import { getPlan, savePlan } from "../profile.js";
import { perWeek, replan, ownPick } from "../onboarding.js";
import { hasPlus } from "../plus.js";
import { now } from "../state.js";
import { STARS, starLevel } from "../library.js";
import { canSee, tag } from "./plus.js";
import { stars } from "./train.js";
import { dose, join } from "./words.js";

let refresh = () => {}; export const onPlan = (fn) => { refresh = fn; };
const open = (g) => g.tier === "free" || hasPlus("programmes"), HIDDEN = ["return-ramp"];      // the Return Ramp starts by itself after time away
const STYLE = { linear: "Weight goes up each time", double: "Reps first, then weight", top_set: "One heavy set, then lighter ones", undulating: "Heavy, medium and light days", volume: "Sets climb, then an easy week", express: "Twenty minutes", gentle: "Walking and easy movement", skills: "Bodyweight, a step at a time" };
const days = (g) => (g.days.length > 1 ? `${g.days[0]} to ${g.days.at(-1)} days` : `${g.days[0]} days`);

function list() {
  const s = now(), plan = getPlan(), row = (g) => `<button class="line-row" data-act="prog-open" data-id="${g.id}"><span><b>${esc(g.name)}</b><small>${plan.programmeId === g.id ? "You're on this. " : plan.best === g.id ? "Our pick for you. " : ""}${STYLE[g.style]}, ${days(g)}</small></span>${open(g) ? "" : tag}${stars(g.stars)}</button>`;
  const all = PROGRAMMES.filter((g) => !HIDDEN.includes(g.id) && allowed(g.id, s.person) && runs(g.id, s.person) && (open(g) || canSee())), mine = all.filter((g) => [plan.programmeId, plan.best].includes(g.id)).sort((a) => (a.id === plan.programmeId ? -1 : 1)), rest = all.filter((g) => !mine.includes(g)).sort((a, b) => a.stars - b.stars);
  sheet(`<h2>Programmes</h2><p class="quiet">Every one works with your kit. Your log carries across, whichever you pick.</p>${mine.map(row).join("")}${rest.length ? `<h3>The rest</h3>${rest.map(row).join("")}` : ""}`, { label: "Programmes", kind: "tall" });
}
function page(id) {
  const s = now(), g = programme(id), plan = getPlan(), on = plan.programmeId === id, ins = INSPIRED[id], hard = g.stars > STARS[s.person.level], best = programme(plan.best);
  sheet(`<h2>${esc(g.name)}</h2><div class="between"><span class="quiet">${days(g)} a week, ${plural(g.weeks, "week")}</span>${stars(g.stars)}</div><p>${esc(g.about)}</p>
    ${hard && !on ? `<p class="note">Built for ${starLevel(g.stars).toLowerCase() === "elite" ? "elite" : starLevel(g.stars).toLowerCase()} lifters. ${best && best.id !== id ? `You'll get more from ${esc(best.name)} right now.` : "Go steady with it."}</p>` : ""}
    <h3>A week of it, with your kit</h3>${g.sessions.map((x) => { const f = fill(x, s.person, { mode: s.goal?.mode }); return `<div class="past"><b>${esc(f.name)}</b><small class="quiet">${esc(f.items.map((i) => `${i.ex.name} ${dose(i).replace(/ each side$/, "")}`).join(" · "))}</small></div>`; }).join("")}
    ${ins ? `<h3>Where it comes from</h3><p>${esc(ins.who)}. ${esc(ins.idea)}</p><p><b>How we run it:</b> ${esc(ins.ours)}</p><p class="quiet small">${ins.two ? NOTE_TWO : NOTE}</p>` : ""}
    ${on ? '<p class="quiet">You\'re on this one.</p>' : open(g) ? `<button class="btn gold wide" data-act="prog-start" data-id="${id}">Start this one</button>` : `<button class="btn wide" data-act="plus-open">${tag} Part of Plus</button>`}<button class="text-btn" data-act="prog-list">All programmes</button>`, { label: g.name, kind: "tall" });
}
// perWeek: their own days, kept inside what the programme is built for.
export function start(id) {
  const s = now(), g = programme(id), want = perWeek(s.person), old = getPlan(); savePlan({ programmeId: id, best: old.best, startedOn: s.day, perWeek: Math.max(g.days[0], Math.min(g.days.at(-1), want)), ...(id === old.best ? {} : { picked: true }) });
}
on({
  "prog-list": list, "prog-open": (d) => page(d.id), "prog-start": (d) => { start(d.id); closeSheet(); toast(`${programme(d.id).name} it is.`); refresh(); },
  "prog-best": () => { const p = getPlan(); savePlan({ ...p, picked: false }); replan(ownPick()); closeSheet(); toast(`Back on ${programme(getPlan().programmeId).name}.`); refresh(); },
});
export const names = (ids) => join(ids.map((id) => programme(id).name));
