// Train: start the next session, see the programme, and every exercise with its moving figure.
import { $, addIcons, esc, icon, on, onChange, plural, sheet } from "../ui.js";
import { MUSCLES } from "../../shared/muscles.js";
import { exercise } from "../data/exercises.js";
import { programme } from "../data/programmes.js";
import { getPlan } from "../profile.js";
import { hasPlus } from "../plus.js";
import { kitName, kitOf } from "../data/equipment.js";
import { find, STARS, swapsFor } from "../library.js";
import { nextUp } from "../engine/today.js";
import { past } from "../engine/progress.js";
import { buildOf, now } from "../state.js";
import { hasMove, figure, move, paint, spin, whenReady } from "../figure.js";
import { shortDay } from "../dates.js";
import { feelWord, setLine, stars } from "./words.js";
import { offer } from "./today.js";
import { daysSection, onDays } from "./days.js";
import { onPlan } from "./programmes.js";
import { skillsSection } from "./skills.js";
import { onTrack, trackSection } from "./track.js";
import "./mobility.js";

addIcons({ turn: '<path d="M4 12a8 8 0 1 1 2.500 5.800"/><path d="M4 20v-4h4"/>' });
const label = (m) => MUSCLES.find((x) => x.id === m)?.label || m;
const look = { muscle: "", kit: "mine", stars: "", range: "", turn: -18, all: false }, SHOW = 10;
const list = (s) => find({ muscle: look.muscle, kit: look.kit === "mine" ? kitOf(s.person) : null, stars: look.stars === "mine" ? STARS[s.person.level] : null, range: look.range });
const rows = (s) => { const l = list(s); return `<p class="quiet" aria-live="polite">${plural(l.length, "exercise")}${look.muscle ? ` for ${esc(label(look.muscle).toLowerCase())}` : ""}</p>${(look.all ? l : l.slice(0, SHOW)).map((e) => `<button class="line-row" data-act="ex-open" data-id="${e.id}"><span><b>${esc(e.name)}</b><small>${esc(e.muscles.main.map(label).join(", "))}</small></span>${stars(e.stars)}</button>`).join("")}${l.length > SHOW && !look.all ? `<button class="btn plain wide" data-act="lib-all">Show all ${l.length}</button>` : ""}`; };
const select = (name, title, options) => `<label class="mini-sel"><span>${title}</span><select data-on="lib-filter" data-f="${name}">${options.map(([v, n]) => `<option value="${v}"${look[name] === v ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;

export function html() {
  const s = now(), up = nextUp(s.plan, s.sessions, s.person), g = up.programme, t = offer(s), saved = getPlan(), open = (id) => programme(id)?.tier === "free" || hasPlus("programmes");
  return `<h1>Train</h1>
    <section class="card"><p class="kicker">Your programme</p><h2>${esc(g.name)}</h2><p>${esc(g.about)}</p><p class="quiet">${up.done ? `${plural(up.done, "session")} done. ` : ""}Next: <b>${esc(t.name)}</b>, about ${t.minutes} minutes.</p>${t.deload ? `<p class="quiet">This is an easy week. Lighter on purpose.</p>` : t.week.hard ? `<p class="quiet">${plural(t.week.hard, "hard week")} behind you. ${t.week.until ? `Next easy week after ${t.week.until} more.` : "Next week is an easy one."}</p>` : ""}<button class="btn" data-act="prog-open" data-id="${g.id}">What's in it</button>${saved.picked && saved.best !== saved.programmeId && open(saved.best) ? '<button class="text-btn left" data-act="prog-best">Go back to our pick</button>' : ""}<button class="text-btn left" data-act="prog-list">See every programme</button></section>
    ${trackSection(s)}${daysSection(s, t.minutes)}
    ${skillsSection(s)}
    <section><h2>Recover</h2><button class="line-row" data-act="mob-list"><span><b>Loosen up</b><small>Follow-along mobility, 5 to 20 minutes</small></span>${icon("next", 20)}</button><button class="line-row" data-act="breathing-list"><span><b>Breathing</b><small>To calm down, lift steadier or fall asleep</small></span>${icon("next", 20)}</button></section>
    <section class="picker"><div class="between"><h2>Pick a muscle</h2><button class="btn small" data-act="lib-turn">${icon("turn", 20)} Turn round</button></div>${figure("lib-figure", "A bronze figure. Tap a muscle to see its exercises, or use the list below", "lib")}
      <label class="field"><span class="sr">Muscle</span><select data-on="lib-filter" data-f="muscle" id="lib-muscle"><option value="">Every muscle</option>${MUSCLES.map((m) => `<option value="${m.id}"${look.muscle === m.id ? " selected" : ""}>${esc(m.label)}</option>`).join("")}</select></label>
      <div class="filters">${select("kit", "Kit", [["mine", "My kit"], ["", "Any"]])}${select("stars", "Level", [["", "Any"], ["mine", "Up to mine"]])}${select("range", "Range", [["", "Any"], ["builds", "Builds it"], ["holds", "Holds it"]])}</div></section>
    <section id="lib-rows">${rows(s)}</section>`;
}
let refresh = () => {}; export const onRefresh = (fn) => { refresh = fn; }; onDays(() => refresh()); onPlan(() => refresh()); onTrack(() => refresh());
const shape = (s) => ({ build: buildOf(s.person, s.day), turn: look.turn, light: look.muscle ? { [look.muscle]: 1 } : {}, focus: look.muscle });
export function draw() { const s = now(); whenReady("lib-figure", (cv) => { const o = shape(s); paint(cv, o); spin(cv, o, (m) => choose(m === look.muscle ? "" : m)); cv._o = o; }); }
// Picking a muscle lights it and turns the figure to the side it shows on.
const facing = (m, turn) => { const back = MUSCLES.find((x) => x.id === m)?.view === "back", now = Math.cos((turn * Math.PI) / 180) < 0; return back === now ? turn : back ? 156 : -18; };
function choose(m) { look.muscle = m; look.all = false; const s = now(), cv = $("#lib-figure"), sel = $("#lib-muscle"); if (sel) sel.value = m; if (cv?._o) { Object.assign(cv._o, { light: m ? { [m]: 1 } : {}, focus: m, turn: m ? facing(m, cv._o.turn) : cv._o.turn }); paint(cv, cv._o); look.turn = cv._o.turn; } $("#lib-rows").innerHTML = rows(s); }

// One exercise, in full.
export function exerciseSheet(id, top = "", foot = "") {
  const ex = exercise(id), s = now(), u = s.profile.units, have = kitOf(s.person), before = past(id, s.sessions).slice(-5).reverse(), swaps = swapsFor(id, s.person).slice(0, 4);
  const d = sheet(`<h2>${esc(ex.name)}</h2><div class="between"><span class="quiet">${esc(ex.muscles.main.map(label).join(", "))}</span>${stars(ex.stars)}</div>${top}${figure("ex-figure", `${ex.name}. ${ex.cues.join(" ")}`, "lib")}
    <ol class="steps">${ex.cues.map((c) => `<li>${esc(c)}</li>`).join("")}</ol><p><b>Feel it:</b> ${esc(ex.feel)}</p>
    <p class="quiet">${ex.equipment.length ? `You need: ${esc(ex.equipment.map(kitName).join(", ").toLowerCase())}${ex.bag && !have.has("dumbbells") ? ". A loaded backpack works too" : ""}.` : "No kit needed."}${ex.range === "builds" ? " It builds range as well as muscle." : ""}</p>
    ${before.length ? `<h3>Your last few</h3>${before.map((b) => `<div class="past"><span class="quiet">${shortDay(b.on)}</span><b>${esc(b.sets.map((x) => setLine(x, ex, u)).join(", "))}</b><small class="quiet">${esc(feelWord(ex, b.sets.at(-1).feel) || "")}</small></div>`).join("")}` : ""}
    ${swaps.length ? `<h3>Instead of this</h3><div class="chips">${swaps.map((e) => `<button class="btn small" data-act="ex-open" data-id="${e.id}">${esc(e.name)}</button>`).join("")}</div>` : ""}${foot}`, { label: ex.name, kind: "tall" });
  const light = Object.fromEntries([...ex.muscles.helpers.map((m) => [m, 0.35]), ...ex.muscles.main.map((m) => [m, 1])]), build = buildOf(s.person, s.day);
  whenReady("ex-figure", (cv) => { if (hasMove(id)) move(cv, id, { build, light }); else { const o = { build, light, turn: -24 }; paint(cv, o); spin(cv, o); } }); return d;
}
on({ "ex-open": (d) => exerciseSheet(d.id), "lib-all": () => { look.all = true; $("#lib-rows").innerHTML = rows(now()); }, "lib-turn": () => { const cv = $("#lib-figure"); look.turn = (cv?._o?.turn ?? look.turn) + 180; if (cv?._o) { cv._o.turn = look.turn; paint(cv, cv._o); } } });
onChange({ "lib-filter": (f, kind) => { if (kind !== "change") return; if (f.dataset.f === "muscle") return choose(f.value); look[f.dataset.f] = f.value; look.all = false; $("#lib-rows").innerHTML = rows(now()); } });
