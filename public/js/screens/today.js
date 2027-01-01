// Today: what to do now, and nothing else.
import { $, addIcons, esc, on, part, plural } from "../ui.js";
import { readJSON, writeJSON } from "../keys.js";
import { shortDay, addDays } from "../dates.js";
import { kitName } from "../data/equipment.js";
import { buildToday } from "../engine/today.js";
import { dayKind } from "../engine/week.js";
import { programme } from "../data/programmes.js";
import { buildOf, now } from "../state.js";
import { exercise } from "../data/exercises.js";
import { daysSinceBackup } from "../backup.js";
import { arrive, figure, paint, spin, whenReady } from "../figure.js";
import { movedCard } from "./backup.js";
import { active, begin, open } from "./session.js";
import { due } from "../checkin.js";
import { hasPlus } from "../plus.js";
import { onTaps, readyCard, stopCard } from "./ready.js";
import { onWins, weekLine, winsCard } from "./wins.js";
import { dose, join, load } from "./words.js";
import { lineFor } from "../data/lines.js";
import { suppsToday } from "./supps.js";
import { diaryToday } from "./diary.js";
import { nextMeal, packLine } from "./meals.js";
import { mobility } from "../data/mobility.js";
import { restDayPick } from "../engine/mobility.js";
import { bedLines, nightsCard, onSleep } from "./sleep.js";

addIcons({ swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>' });
let minutes = null, install = null, shown = "";
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); install = e; });
const REST = [["A walk", "Twenty minutes, any pace. It helps your legs more than sitting does."], ["Loosen up", "Put the phone on the floor and follow along.", "mob"], ["An early night", "Muscle gets built while you sleep. Give it half an hour more than usual."]];

// The session on offer right now, short or full.
// A very rough day starts from the 20-minute version, and the full one is a tap away.
const chosen = (s) => minutes ?? ((s.ready?.band === "swap" && s.ready.ease && s.person.minutes > 20) || dayKind(s).short ? 20 : null);
export const offer = (s = now()) => buildToday({ plan: s.plan, goal: s.goal, sessions: s.sessions, person: s.person, day: s.day, minutes: chosen(s) || undefined, readiness7: s.readiness7, ease: s.ready?.ease, skills: hasPlus("skills") });

const lifts = (t, u) => `<ol class="lifts">${t.items.map((it) => `<li><b>${esc(it.ex.name)}</b><span>${esc(dose(it))}${load(it.ex, it.target.kg, u) ? ` · ${esc(load(it.ex, it.target.kg, u))}` : ""}</span></li>`).join("")}</ol>`;
// Why this is an easy week, in a sentence or two.
const EASY = { planned: (n) => `${plural(n, "hard week")} in a row. Time to let it land.`, lifts: () => "A couple of your big lifts have dipped, which usually means you need a rest, not more work.", tired: () => "You've been running on empty, so this week gives some back." };
// Coming back after time away. Glad they're here, and no mention of what was missed.
const backCard = (t, s) => (!t.back || t.deload ? "" : `<section class="card"><p class="kicker">Good to have you back</p><p>${t.back.ramp ? `Two easy weeks first. ${plural(t.back.left, "session")} to go, then ${esc(programme(s.plan.was || s.plan.programmeId).name)} carries on where you left it.` : "Today's a touch lighter. You'll be back on track in no time."}</p></section>`);
const AWAY = { ill: ["Rest up", "Get better first. Your plan will wait."], holiday: ["Day off", "Enjoy it. Your plan will wait."], offgrid: ["Off-grid", "Your plan will wait."], busy: ["Not today", "You've got a lot on. Nothing's lost, and the next one's ready when you are."], week: ["Rest day", "You've done your sessions this week."], yesterday: ["Rest day", "You trained yesterday. This is when it pays off."] };
const easyCard = (t) => (t.deload ? `<section class="card"><p class="kicker">Easy week</p><p>${EASY[t.week.easy](t.week.hard)} Same lifts, fewer sets, lighter weights. It counts as a kept week, and you'll come back stronger for it.</p></section>` : "");
const times = (on) => `<div class="between timebar"><span class="quiet">Short on time?</span><div class="chips tight" role="group" aria-label="How long have you got?">${[10, 15, 20].map((m) => `<button class="mini${on === m ? " on" : ""}" aria-pressed="${on === m}" data-act="today-minutes" data-m="${m}">${m} min</button>`).join("")}</div></div>`;

function installCard(s) {
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone; if (standalone || !s.sessions.length || readJSON("install")?.no) return "";
  const apple = /iPhone|iPad/.test(navigator.userAgent); if (!install && !apple) return "";
  return `<section class="card"><h3>Keep it safe</h3><p>${apple ? 'Your phone can clear a website\'s data after a week without a visit. Add the app to your home screen and it won\'t. Tap the share button, then "Add to Home Screen".' : "Add the app to your home screen. It opens with no signal, and your phone won't clear your log."}</p><div class="pair">${install ? '<button class="btn" data-act="today-install">Add it</button>' : ""}<button class="btn plain" data-act="today-no-install">Not now</button></div></section>`;
}
function backupCard(s) {
  const days = daysSinceBackup(), hid = readJSON("nudge")?.on; if (s.sessions.length < 3 || (days !== null && days < 7) || hid === s.day) return "";
  return `<section class="card"><h3>Save a copy of your log</h3><p>${days === null ? "It only lives on this phone." : `Your last backup was ${plural(days, "day")} ago.`} One tap makes a file you can keep anywhere.</p><div class="pair"><button class="btn" data-act="backup">Save a backup</button><button class="btn plain" data-act="today-later">Later</button></div></section>`;
}

export function html() {
  const s = now(), A = active(), d = dayKind(s), t = offer(s), u = s.profile.units, per = s.plan.perWeek, date = `<p class="quiet">${shortDay(s.day)}</p>`;
  const hero = (title, meta, label) => `<section class="hero"><div>${date}<h1 style="--long:${Math.max(...title.split(/[\s/]+/).map((w) => w.length))}">${esc(title)}</h1><p class="lead">${meta}</p></div>${figure("hero", label)}</section>`;
  const week = part(weekLine, s), review = A ? null : part(due, s), check = review ? `<section class="card check-card"><p class="kicker">Weekly check-in</p><h3>Look back, then set up the next one</h3><button class="btn wide" data-act="ci-open" data-day="${review}">Start, about 90 seconds</button></section>` : "";
  let body;
  if (s.ready?.stop && !A) return `${hero("Not today", "Get checked first. Training can wait.", "Your figure, at rest")}${stopCard()}${week}`;
  if (A) body = `${hero(A.name, "Still open. Pick up where you left off.", `${A.name}, in progress`)}<section class="card"><p><b>${plural(A.items.reduce((n, x) => n + x.log.length, 0), "set")} done</b>, ${plural(A.items.filter((x) => x.log.length < x.sets + (x.back?.sets || 0)).length, "move")} to go.</p></section>`;
  else if (d.kind === "done") { const last = d.sessions.at(-1); body = `${hero("Done for today", `${esc(last.title || "Session")}, ${plural(last.sets.length, "set")}.`, "Your figure, with today's muscles lit")}<section class="card"><h3>Next up</h3><p>${esc(t.name)}. ${s.person.level === "Beginner" ? "Give yourself a day off first." : "It'll be here when you're ready."}</p></section>`; }
  else if (d.kind !== "train") { const [what, how, act] = REST[+s.day.slice(8) % REST.length], loose = act && mobility(restDayPick(s.day)); body = `${hero(...AWAY[d.why], "Your figure, at rest")}${d.why === "ill" ? "" : `<section class="card"><p class="kicker">One thing for today</p><h3>${what}</h3><p>${how}</p>${loose ? `<button class="btn wide" data-act="mob" data-id="${loose.id}">${esc(loose.name)}, ${loose.minutes} minutes</button>` : ""}</section>`}<section class="card"><h3>Next up: ${esc(t.name)}</h3>${lifts(t, u)}</section>`; }
  else body = `${hero(t.name, `${t.items.length} moves, about ${t.minutes} minutes`, `Today's muscles: ${join([...new Set(t.items.flatMap((i) => i.ex.muscles.main))].map((m) => m.replace("_", " ")))}`)}
    ${backCard(t, s)}${easyCard(t)}${readyCard(s, t.deload)}${times(chosen(s))}${chosen(s) ? `<p><b>A short one counts the same.</b> ${d.short === "night" && minutes == null ? "After a night shift, twenty minutes is plenty." : "The biggest moves first, and the rest will keep."}</p>` : ""}<section class="card">${lifts(t, u)}</section>
    ${d.first ? `<section class="first"><h2>Your log is empty. That's the point.</h2><p>${s.person.weight ? "First weights are light guesses." : "First weights are very light guesses, because we don't know your size yet."} Tell us if they're too light, spot on or too heavy, and we'll set the rest.</p></section>` : ""}`;
  return `${part(movedCard)}${body.replace("</section>", `</section>${check}${A ? "" : part(nightsCard, s)}`)}${part(winsCard, s)}${part(nextMeal, s)}${part(diaryToday, s)}${part(suppsToday, s)}${week}<p class="daily">${esc(lineFor(s.day))}</p>${part(tomorrowCard, s)}${part(installCard, s)}${part(backupCard, s)}`;
}

// The evening card. It opens by itself from four o'clock, and any time with a tap.
let ahead = false;
function tomorrowCard(s) {
  const evening = new Date().getHours() >= 16; if (!evening && !ahead) return `<button class="text-btn left" data-act="today-tomorrow">What's tomorrow?</button>`;
  const day = addDays(s.day, 1), d = dayKind({ ...s, day }), t = buildToday({ plan: s.plan, goal: s.goal, sessions: s.sessions, person: s.person, day, index: d.index, minutes: d.short ? 20 : undefined, readiness7: s.readiness7, skills: hasPlus("skills") }), kit = [...new Set(t.items.flatMap((i) => i.ex.equipment))].map(kitName);
  return `<section class="card" id="tomorrow"><p class="kicker">Tomorrow, ${shortDay(day)}</p>${d.kind !== "train" ? `<h3>${AWAY[d.why][0]}</h3><p>Nothing to pack. Next up is ${esc(d.next)}.</p>` : `<h3>${esc(t.name)}, about ${t.minutes} minutes</h3><p>${s.person.kit === "gym" ? "Training kit, shoes, water and a towel in the bag tonight." : kit.length ? `Have these handy: ${esc(join(kit).toLowerCase())}.` : "No kit needed. Just a bit of floor."}</p>`}${packLine(s, day) ? `<p>${esc(packLine(s, day))}</p>` : ""}${bedLines(s)}<button class="text-btn left" data-act="breathe" data-id="sleep">Five minutes to switch off before bed</button></section>`;
}

export function dock() {
  const s = now(), A = active(), d = dayKind(s), t = offer(s); if (s.ready?.stop && !A) return "";
  const row = (a, b, act, words, gold = true) => `<div class="dock-txt"><b>${esc(a)}</b><span>${esc(b)}</span></div><button class="btn${gold ? " gold" : ""}" data-act="${act}">${words}</button>`;
  if (A) return row(A.name, "In progress", "today-open", "Carry on");
  if (d.why === "ill") return ""; if (d.kind === "train") return row(t.name, `${t.minutes} min`, "today-start", "Start");
  return row(d.kind === "done" ? "Next: " + t.name : t.name, d.kind === "done" ? "When you're ready" : "Rest is part of it", "today-start", "Train anyway", false);
}

export function draw() {
  const s = now(), A = active(), d = dayKind(s), t = offer(s), build = buildOf(s.person, s.day), sig = `${build}${d.kind}${t.key}${minutes}${!!A}`;
  const lit = {}, plan = {}; if (d.kind === "done") for (const x of d.sessions) for (const set of x.sets) { for (const m of exercise(set.exerciseId)?.muscles.main || []) lit[m] = 1; }
  if (d.kind === "train") for (const it of t.items) { for (const m of it.ex.muscles.main) { plan[m] = 1; lit[m] = 0.55; } for (const m of it.ex.muscles.helpers) lit[m] ||= 0.12; }
  const o = { build, turn: -20, light: lit, plan }; whenReady("hero", (cv) => { if (shown === sig) paint(cv, o); else { shown = sig; arrive(cv, o, -30); } spin(cv, o); });
}
let refresh = () => {};
export const onRefresh = (fn) => { refresh = fn; };
on({
  "today-start": () => { const t = offer(); minutes = null; begin(t); }, "today-open": open, "today-minutes": (d) => { minutes = chosen(now()) === +d.m ? 0 : +d.m; refresh(); },
  "today-install": async () => { const e = install; install = null; await e?.prompt(); refresh(); }, "today-no-install": () => { writeJSON("install", { no: true }); refresh(); }, "today-tomorrow": () => { ahead = true; refresh(); $("#tomorrow")?.scrollIntoView({ block: "center" }); }, "today-later": () => { writeJSON("nudge", { on: now().day }); refresh(); },
});
document.addEventListener("backed-up", () => refresh()); onTaps(() => refresh()); onWins(() => refresh()); onSleep(() => refresh());
