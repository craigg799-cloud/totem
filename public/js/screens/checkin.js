// The weekly check-in: what went well first, one question about how you've been, and next week at the end. About 90 seconds.
import { $, closeSheet, esc, icon, on, plural, toast } from "../ui.js";
import { addDays, shortDay, weekday, DAY_NAMES } from "../dates.js";
import { finish, foodLine, gather, habitsNow } from "../checkin.js";
import { HABITS } from "../data/habits.js";
import { dueOn } from "../engine/movement.js";
import { programme } from "../data/programmes.js";
import { start } from "./programmes.js";
import { nextDays } from "../engine/week.js";
import { weekKind } from "../engine/today.js";
import { saveGoal } from "../profile.js";
import { measure, ownPick, replan } from "../onboarding.js";
import { hasPlus } from "../plus.js";
import { buildOf, now } from "../state.js";
import { arrive, figure, spin, whenReady } from "../figure.js";
import { cmToIn, inToCm, kgToLb, num, typed } from "../units.js";
import { weekDots } from "./session.js";
import { showFlags } from "./support.js";
import { load, secs } from "./words.js";

let g = null, at = 0, got = { off: [], odd: null, habit: null }, home = () => {}; export const onDone = (fn) => { home = fn; };
export function open(day) { g = gather(day); at = 0; got = { off: [], odd: null, habit: habitsNow()[0] }; draw(); scrollTo(0, 0); }

const u = () => now().profile.units, kgs = (kg) => (u() === "imperial" ? `${num(kgToLb(kg))} lb` : `${num(kg)} kg`);
const OFF = [["dizzy", "Dizzy or faint"], ["period", "Period stopped or irregular"], ["eating", "Eating felt out of control"], ["pain", "Pain that won't shift"]];
const CARDS = {
  week: () => { const s = g.streak, kept = g.done >= s.now.need, big = kept ? "Week kept." : g.away >= 3 ? "Away week." : g.done ? "That counts." : "New week.", words = kept ? `${g.done} of ${plural(g.planned, "session")}.${s.run > 1 ? ` That's ${plural(s.run, "week")} in a row.` : ""}` : g.away >= 3 ? "Nothing lost. Your run is on pause, and the plan is right where you left it." : g.done ? `${g.done} of ${plural(g.planned, "session")}. Every one of them is in the bank.` : "Nothing logged, and nothing lost. The next session is the same one you left.";
    return `<h1 tabindex="-1">${big}</h1><p class="lead">${words}</p>${weekDots(g.done, g.planned)}${g.done ? figure("ci-figure", "Your figure, with every muscle you trained this week lit", "lib") : ""}${s.kept ? `<p class="quiet">${plural(s.kept, "week")} kept in all. That number never goes down.</p>` : ""}`; },
  lifts: () => { const up = g.lifts.filter((l) => l.kind === "weight" || l.kind === "reps"), rest = g.lifts.filter((l) => l.kind === "held"), is = (l, x) => [l.ex.start && x.kg ? load(l.ex, x.kg, u()) : "", l.kind === "weight" ? "" : l.ex.type === "time" ? secs(x.n) : `${x.n} reps`].filter(Boolean).join(" × ");
    return `<h1 tabindex="-1">${up.length ? `${plural(up.length, "lift")} up.` : g.lifts.some((l) => l.kind === "new") ? "Base set." : "Held steady."}</h1><p class="lead">${up.length ? "You're stronger than last week, in writing." : g.lifts.some((l) => l.kind === "new") ? "Those are your numbers to build on." : "Some weeks hold. That's how the next step gets paid for."}</p><ul class="next">${[...up, ...g.lifts.filter((l) => l.kind === "new")].slice(0, 6).map((l) => `<li><b>${esc(l.ex.name)}</b><span>${esc(l.kind === "new" ? is(l, l.now) : `${is(l, l.was)} → ${is(l, l.now)}`)}</span></li>`).join("")}</ul>${rest.length && up.length ? `<p class="quiet">${plural(rest.length, "lift")} held.</p>` : ""}`; },
  weight: () => { const a = g.avg, c = g.check, d = a[1]?.n >= 2 ? a[0].kg - a[1].kg : null, fine = c && !c.by && !c.flag, goal = now().goal, ask = c?.ask && c.by && hasPlus("weeklyPlan");
    return `<h1 tabindex="-1">${kgs(a[0].kg)}</h1><p class="lead">${d == null ? "Your average this week." : Math.abs(d) < 0.1 ? "Steady on last week." : `${d < 0 ? "Down" : "Up"} ${kgs(Math.abs(d))} on last week.`}</p>${c ? `<p>${esc(c.why)}${fine || !c.by ? "" : hasPlus("weeklyPlan") || c.red ? ` That's ${Math.abs(c.by)} kcal ${c.by > 0 ? "more" : "less"} a day from tomorrow.` : ""}</p>` : ""}${c?.flag ? '<p class="quiet">One week on its own means very little, so nothing changes yet.</p>' : ""}
      ${ask ? `<h3>Anything different lately?</h3><p class="quiet">Fewer steps, more meals out, days you didn't log?</p><div class="pair"><button class="btn${got.odd === true ? " on" : ""}" data-act="ci-odd" data-v="1">Yes, an odd week</button><button class="btn${got.odd === false ? " on" : ""}" data-act="ci-odd" data-v="0">No, same as usual</button></div>` : ""}
      ${!hasPlus("weeklyPlan") && goal?.summedAtKg && Math.abs(a[0].kg - goal.summedAtKg) >= 2 ? `<p>You've moved ${kgs(Math.abs(a[0].kg - goal.summedAtKg))} since your food was worked out.</p><button class="btn" data-act="ci-again">Work it out again</button>` : ""}`; },
  you: () => `<h1 tabindex="-1">How've you been?</h1>${g.readiness != null ? `<p class="lead">${g.readiness >= 70 ? "Your taps say you've felt good this week." : g.readiness >= 45 ? "Your taps say a normal sort of week." : "Your taps say it's been a rough one. Next week can be easier."}</p>` : ""}<fieldset class="group"><legend>Anything feel off?</legend><div class="picks slim">${OFF.filter(([v]) => v !== "period" || now().person.cycle).map(([v, n]) => `<label class="pick"><input type="checkbox" name="off" value="${v}"${got.off.includes(v) ? " checked" : ""}><span>${n}</span></label>`).join("")}</div></fieldset><p class="quiet">Nothing to report? Just carry on.</p>`,
  tape: () => { const t = now().body.tapeCm, b = u() === "imperial", f = (k, n) => `<label class="field"><span class="field-name">${n}</span><span class="field-in"><input name="${k}" inputmode="decimal" autocomplete="off" placeholder="${t[k] ? num(b ? cmToIn(t[k]) : t[k]) : ""}"><i>${b ? "in" : "cm"}</i></span></label>`;
    return `<h1 tabindex="-1">Time for the tape</h1><p class="lead">Once a month. It sees what the scales can't.</p><p class="quiet">Waist halfway between your lowest rib and your hip bone. Breathe out, don't pull in.</p><div class="pair">${f("waist", "Waist")}${f("neck", "Neck")}</div>${now().person.sex === "male" ? "" : f("hips", "Hips, at the widest point")}<p class="note bad" id="bad" role="alert" hidden></p><p class="quiet">No tape handy? Leave it empty.</p>`; },
  next: () => { const s = now(), from = addDays(g.on, 1) > s.day ? addDays(g.on, 1) : s.day, days = nextDays({ ...s, day: from }).filter((d) => d.kind === "train"), w = weekKind({ plan: s.plan, sessions: s.sessions, person: s.person, day: from, readiness7: g.readiness }), list = HABITS.filter((h) => h.id !== "protein" || s.rules.proteinTarget);
    const offer = g.outgrown ? [`You've outgrown ${programme(s.plan.programmeId).name}. ${g.outgrown.name} is your next step: ${g.outgrown.about[0].toLowerCase()}${g.outgrown.about.slice(1)}`, "ci-move", "Move up"] : g.pause ? ["Twelve weeks of less food is a long stretch. Two weeks of eating at your normal level helps your body and your head.", "ci-pause", "Take two weeks"] : g.resume ? ["Your two weeks are up. Ready to lean down again?", "ci-resume", "Yes, carry on"] : g.moved ? ["Your numbers have moved enough to take a fresh look at how you're eating.", "ci-again", "Take a look"] : g.blockDone ? [`That's ${plural(g.blockDone.weeks, "week")} of ${g.blockDone.name}, a full block. Carry on with it, or see what's next.`, "prog-list", "See programmes"] : dueOn(s.moves) && dueOn(s.moves) <= s.day ? ["It's been four weeks since you checked how you move. Ten minutes, whenever suits you.", "moves-go", "Check now"] : null;
    return `<h1 tabindex="-1">Next week</h1>${w.easy ? '<p class="lead">An easy one. Same lifts, fewer sets, lighter weights. This is when it lands.</p>' : g.thin ? '<p class="lead">Let\'s run that one back. Same sessions, no catching up.</p>' : ""}<ul class="next">${days.slice(0, s.plan.perWeek).map((d) => `<li><b>${esc(d.name)}</b><span>${DAY_NAMES[weekday(d.day)]}</span><small class="quiet">About ${d.minutes} minutes</small></li>`).join("")}</ul>${foodLine(s) ? `<p><b>Food:</b> ${esc(foodLine(s).toLowerCase())}.</p>` : ""}
      ${offer ? `<div class="card"><p>${offer[0]}</p><button class="btn" data-act="${offer[1]}">${offer[2]}</button></div>` : ""}<fieldset class="group"><legend>One small thing for the week</legend><div class="chips">${list.map((h) => `<label class="chip"><input type="radio" name="habit" value="${h.id}"${got.habit === h.id ? " checked" : ""}><span>${esc(h.name)}</span></label>`).join("")}</div></fieldset>`; },
};
const steps = () => ["week", ...(g.lifts.length ? ["lifts"] : []), ...(g.avg[0].n >= 2 && !now().rules.hideNumbers ? ["weight"] : []), "you", ...(g.tapeDue ? ["tape"] : []), "next"];

function draw() {
  const list = steps(), name = list[at], last = at === list.length - 1; document.body.className = "is-summary"; $("#top").hidden = true; $("#base").hidden = true;
  $("#main").innerHTML = `<section class="check"><div class="ask-top"><button class="icon-btn" data-act="ci-back" aria-label="Back">${icon("back")}</button><div class="dots" role="img" aria-label="Card ${at + 1} of ${list.length}">${list.map((_, i) => `<i class="${i <= at ? "on" : ""}"></i>`).join("")}</div><span class="quiet small">${shortDay(g.on)}</span></div>${CARDS[name]()}</section><div class="ask-foot"><button class="btn gold wide" data-act="ci-next">${last ? "Looks good" : "Next"}</button></div>`;
  $("h1").focus({ preventScroll: true }); if (name === "week" && g.done) lightUp();
}
// Everything trained this week, lit on the figure.
function lightUp() { const s = now(), lit = {}; for (const l of g.lifts) { for (const m of l.ex.muscles.main) lit[m] = 1; for (const m of l.ex.muscles.helpers) lit[m] ||= 0.3; } whenReady("ci-figure", (cv) => { const o = { build: buildOf(s.person, s.day), turn: -20, light: lit }; arrive(cv, o); spin(cv, o); }); }
function leave() { g = null; home(); }
on({
  "ci-open": (d) => open(d.day), "ci-back": () => { if (!at) return leave(); at--; draw(); }, "ci-odd": (d) => { got.odd = d.v === "1"; draw(); },
  "ci-again": () => { replan(ownPick()); toast("Done. Your food's been worked out again."); g = { ...gather(g.on), moved: false }; draw(); },
  "ci-move": () => { start(g.outgrown.id); replan(ownPick()); toast(`${g.outgrown.name} it is.`); g.outgrown = null; draw(); },
  "ci-pause": () => { const rate = now().goal.ratePctPerWeek || 0.5; replan("hold"); saveGoal({ ...now().goal, pause: { on: now().day, rate } }); g.pause = false; toast("Two weeks at your normal level."); draw(); }, "ci-resume": () => { saveGoal({ ...now().goal, pause: null }); replan("deficit"); g.resume = false; toast("Back to leaning down, slowly."); draw(); },
  "ci-next": () => {
    const list = steps(), name = list[at]; if (name === "you") got.off = [...document.querySelectorAll("[name=off]:checked")].map((x) => x.value); if (name === "next") got.habit = document.querySelector("[name=habit]:checked")?.value || got.habit;
    if (name === "tape") { const out = {}, say = (t) => { const b = $("#bad"); b.textContent = t; b.hidden = false; }; for (const i of document.querySelectorAll(".check [name]")) { const v = typed(i.value); if (v == null) continue; if (Number.isNaN(v)) return say("Numbers only, please."); out[i.name] = +(u() === "imperial" ? inToCm(v) : v).toFixed(1); } if (out.waist && out.neck && out.neck >= out.waist) return say("Your neck can't be bigger than your waist. Check the two numbers."); if (Object.keys(out).length) { const r = measure({ tapeCm: out }); if (!r.ok) return say(r.problems[0].message); } }
    if (at < list.length - 1) { at++; draw(); return scrollTo(0, 0); }
    const r = finish(g, { off: got.off, odd: got.odd === true, habits: [got.habit, ...habitsNow().filter((x) => x !== got.habit)].filter(Boolean) }); if (!r.ok) return toast(r.problems[0].message); closeSheet(); leave(); if (r.flags.length) showFlags(r.flags, () => home()); else toast("Week set. See you in there.");
  },
});
